import pytest
from starlette.websockets import WebSocketDisconnect


def rich(text, bold=False, italic=False):
    return [{"text": text, "bold": bold, "italic": italic}]


def text_of(rich_text):
    return "".join(segment["text"] for segment in rich_text)


def choice(prompt, right, wrong, question_type="single_choice"):
    options = [{"label": rich(label), "is_correct": True} for label in right]
    options += [{"label": rich(label)} for label in wrong]
    return {"prompt": rich(prompt), "question_type": question_type, "options": options}


PLAYLIST = {
    "id": 3,
    "title": "Démo",
    "timer_seconds": 45,
    "questions": [
        choice("Capitale ?", ["Canberra"], ["Sydney", "Perth"])
        | {"media": {"kind": "audio", "url": "/api/media/file/a.mp3"}, "answer_description": rich("Pas Sydney™ !", bold=True)},
        choice("Mammifères ?", ["Dauphin", "Chauve-souris"], ["Requin"], "multiple_choice"),
        {
            "prompt": rich("Dans l'ordre"),
            "question_type": "ordering",
            "options": [{"label": rich("Bastille"), "detail": "1789", "image_url": "/api/media/file/b.jpg"}, {"label": rich("Lune"), "detail": "1969"}],
        },
    ],
}


def choose_playlist(client, session, **changes):
    body = {"token": session["token"], "playlist": PLAYLIST | changes}
    return client.put(f"/games/{session['code']}/playlist", json=body)


def create_game(client, host_plays=False):
    body = {"host_name": "Coco", "host_plays": host_plays}
    response = client.post("/games", json=body)
    assert response.status_code == 201, response.text
    return response.json()


def connect(client, session):
    return client.websocket_connect(f"/games/{session['code']}/ws")


def wait_for(socket, condition):
    """States may be merged, so read until the expected one instead of counting messages."""
    for _ in range(20):
        message = socket.receive_json()
        if condition(message):
            return message
    raise AssertionError("Expected message never came")


def is_error(message):
    return message["type"] == "error"


def in_phase(phase):
    return lambda m: m.get("phase") == phase


def test_full_game_with_a_game_master(client):
    host = create_game(client)
    guest = client.post(f"/games/{host['code'].lower()}/players", json={"name": " Léa "}).json()
    right = {0: ["Canberra"], 1: ["Chauve-souris", "Dauphin"]}

    with connect(client, host) as host_ws, connect(client, guest) as guest_ws:
        host_ws.send_json({"type": "join", "token": host["token"]})
        guest_ws.send_json({"type": "join", "token": guest["token"]})
        lobby = wait_for(host_ws, lambda m: all(p["is_connected"] for p in m["players"]))
        assert [p["name"] for p in lobby["players"]] == ["Coco", "Léa"]
        assert lobby["question"] is None

        host_ws.send_json({"type": "advance", "step": 0})
        assert wait_for(host_ws, is_error)["message"] == "En attente de 1 joueur."
        guest_ws.send_json({"type": "ready", "is_ready": True})
        assert choose_playlist(client, guest).status_code == 409
        assert choose_playlist(client, host).status_code == 204
        lobby = wait_for(guest_ws, lambda m: m["playlist"] and m["start_blocker"] is None)
        assert lobby["playlist"] == {"id": 3, "title": "Démo"}
        assert lobby["timer"] == {"is_timed": True, "seconds": 45}
        assert lobby["players"][1]["is_ready"]
        assert lobby["is_shuffled"] is False
        host_ws.send_json({"type": "shuffle", "is_shuffled": True})
        wait_for(guest_ws, lambda m: m.get("is_shuffled"))
        # The rest of the test needs the order of the playlist.
        host_ws.send_json({"type": "shuffle", "is_shuffled": False})
        wait_for(guest_ws, lambda m: m.get("is_shuffled") is False)

        host_ws.send_json({"type": "advance", "step": lobby["step"]})
        state = wait_for(guest_ws, in_phase("question"))
        wait_for(host_ws, in_phase("question"))
        for index in range(3):
            question = state["question"]
            assert question["solution"] is None
            assert question["answer_description"] is None
            assert all(o["detail"] is None for o in question["options"])
            if index == 0:
                assert question["media"] == {"kind": "audio", "url": "/api/media/file/a.mp3"}
            if index == 2:
                images = {text_of(o["label"]): o["image_url"] for o in question["options"]}
                assert images == {"Bastille": "/api/media/file/b.jpg", "Lune": None}
            if index in right:
                picked = [o["id"] for o in question["options"] if text_of(o["label"]) in right[index]]
            else:
                picked = [o["id"] for o in question["options"]]  # shuffled, so wrong
            guest_ws.send_json({"type": "answer", "step": state["step"], "option_ids": picked})
            seen = wait_for(host_ws, lambda m: m["players"][1]["has_answered"])
            assert seen["question"]["your_answer"] is None

            host_ws.send_json({"type": "advance", "step": state["step"]})
            state = wait_for(guest_ws, in_phase("reveal"))
            assert state["players"][1]["gained"] == (12 if index in right else 0)
            assert state["question"]["solution"]
            expected = rich("Pas Sydney™ !", bold=True) if index == 0 else None
            assert state["question"]["answer_description"] == expected
            wait_for(host_ws, in_phase("reveal"))
            host_ws.send_json({"type": "advance", "step": state["step"]})
            state = wait_for(guest_ws, in_phase("finished" if index == 2 else "question"))
            wait_for(host_ws, in_phase(state["phase"]))

    assert state["players"][1]["score"] == 24
    assert state["players"][1]["rank"] == 1
    assert state["players"][0]["rank"] is None


def test_timer_reveals_the_answer_by_itself(client):
    host = create_game(client, host_plays=True)
    with connect(client, host) as ws:
        ws.send_json({"type": "join", "token": host["token"]})
        choose_playlist(client, host, timer_seconds=5)
        ws.send_json({"type": "advance", "step": 0})
        state = wait_for(ws, in_phase("question"))
        assert 4 < state["seconds_left"] <= 5
        # Nobody does anything: this blocks until the server moves on.
        state = wait_for(ws, in_phase("reveal"))
        assert (state["step"], state["seconds_left"]) == (2, None)


def test_player_reconnects_with_answer_kept(client):
    host = create_game(client, host_plays=True)
    with connect(client, host) as ws:
        ws.send_json({"type": "join", "token": host["token"]})
        choose_playlist(client, host)
        ws.send_json({"type": "advance", "step": 0})
        question = wait_for(ws, in_phase("question"))["question"]
        picked = [question["options"][0]["id"]]
        ws.send_json({"type": "answer", "step": 1, "option_ids": picked})
        wait_for(ws, lambda m: m["question"]["your_answer"] == picked)
    with connect(client, host) as ws:
        ws.send_json({"type": "join", "token": host["token"]})
        assert ws.receive_json()["question"]["your_answer"] == picked


def test_invalid_messages_get_an_error_and_keep_the_socket_open(client):
    host = create_game(client)
    with connect(client, host) as ws:
        ws.send_json({"type": "join", "token": host["token"]})
        ws.receive_json()
        for bad in (
            "not json",
            '{"type":"unknown"}',
            '{"type":"answer","step":0,"option_ids":[]}',
            '{"type":"timer","is_timed":true,"seconds":1}',
        ):
            ws.send_text(bad)
            assert wait_for(ws, is_error)["message"]
            assert wait_for(ws, lambda m: m["type"] == "state")


@pytest.mark.parametrize("code", ["real", "ZZZZZ"])
def test_wrong_token_or_code_is_rejected(client, code):
    host = create_game(client)
    code = host["code"] if code == "real" else code
    with client.websocket_connect(f"/games/{code}/ws") as ws:
        ws.send_json({"type": "join", "token": "wrong"})
        with pytest.raises(WebSocketDisconnect) as closed:
            ws.receive_json()
        assert closed.value.code == 4404


def test_http_errors(client):
    host = create_game(client)
    players = f"/games/{host['code']}/players"
    assert client.post(players, json={"name": "coco"}).status_code == 409
    assert client.post(players, json={"name": "  "}).status_code == 422
    assert client.get("/games/ZZZZZ").status_code == 404


def test_only_a_valid_playlist_from_a_player_is_accepted(client):
    host = create_game(client)
    assert choose_playlist(client, host | {"token": "wrong"}).status_code == 403
    assert choose_playlist(client, host, questions=[]).status_code == 409
    no_right_answer = [choice("Question", [], ["A", "B"])]
    refused = choose_playlist(client, host, questions=no_right_answer)
    assert refused.json()["detail"] == (
        "La question « Question » doit avoir exactement une bonne réponse."
    )
    # The limit is on the whole text, not on each formatted part.
    too_long = choice("", ["A"], ["B"]) | {"prompt": rich("a" * 600) + rich("b" * 600)}
    assert choose_playlist(client, host, questions=[too_long]).status_code == 422

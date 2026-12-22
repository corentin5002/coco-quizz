import uuid

import pytest
from starlette.websockets import WebSocketDisconnect

from app.database import SessionLocal
from app.models import Playlist
from app.seed import build_demo


@pytest.fixture
def media_id(tmp_path):
    file_id = uuid.uuid4()
    (tmp_path / f"{file_id}.mp3").write_bytes(b"0123456789")
    return file_id


@pytest.fixture
def playlist_id(client, media_id):
    playlist = build_demo()
    playlist.entries[0].question.media_file_id = media_id
    with SessionLocal() as session:
        session.add(playlist)
        session.commit()
        return playlist.id


def create_game(client, host_plays=False):
    body = {"host_name": "Coco", "host_plays": host_plays}
    response = client.post("/api/games", json=body)
    assert response.status_code == 201, response.text
    return response.json()


def connect(client, session):
    return client.websocket_connect(f"/ws/games/{session['code']}")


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


def test_full_game_with_a_game_master(client, playlist_id, media_id):
    playlists = client.get("/api/playlists").json()
    assert [(p["id"], p["question_count"], p["timer_seconds"]) for p in playlists] == [
        (0, 7, None),
        (-1, 7, 60),
        (playlist_id, 3, None),
    ]
    host = create_game(client)
    guest = client.post(f"/api/games/{host['code'].lower()}/players", json={"name": " Léa "}).json()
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
        host_ws.send_json({"type": "select_playlist", "playlist_id": playlist_id})
        lobby = wait_for(guest_ws, lambda m: m["playlist"] and m["start_blocker"] is None)
        assert lobby["playlist"] == {"id": playlist_id, "title": "Démo", "timer_seconds": None}
        assert lobby["players"][1]["is_ready"]

        state = lobby
        for index in range(3):
            host_ws.send_json({"type": "advance", "step": state["step"]})
            state = wait_for(guest_ws, in_phase("question"))
            wait_for(host_ws, in_phase("question"))
            question = state["question"]
            assert question["solution"] is None
            assert all(o["detail"] is None for o in question["options"])
            if index == 0:
                assert question["media"] == {"kind": "audio", "url": f"/api/media/{media_id}"}
            if index in right:
                picked = [o["id"] for o in question["options"] if o["label"] in right[index]]
            else:
                picked = [o["id"] for o in question["options"]]  # shuffled, so wrong
            guest_ws.send_json({"type": "answer", "step": state["step"], "option_ids": picked})
            seen = wait_for(host_ws, lambda m: m["players"][1]["has_answered"])
            assert seen["question"]["your_answer"] is None

            host_ws.send_json({"type": "advance", "step": state["step"]})
            state = wait_for(guest_ws, in_phase("reveal"))
            assert state["players"][1]["is_right"] is (index in right)
            assert state["question"]["solution"]
            wait_for(host_ws, in_phase("reveal"))
            host_ws.send_json({"type": "advance", "step": state["step"]})
            state = wait_for(guest_ws, in_phase("finished" if index == 2 else "leaderboard"))
            wait_for(host_ws, in_phase(state["phase"]))

    assert state["players"][1]["score"] == 2
    assert state["players"][1]["rank"] == 1
    assert state["players"][0]["rank"] is None


def test_timer_reveals_the_answer_by_itself(client, playlist_id):
    with SessionLocal() as session:
        playlist = session.get(Playlist, playlist_id)
        playlist.is_timed = True
        playlist.timer_seconds = 5
        session.commit()
    host = create_game(client, host_plays=True)
    with connect(client, host) as ws:
        ws.send_json({"type": "join", "token": host["token"]})
        ws.send_json({"type": "select_playlist", "playlist_id": playlist_id})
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
        ws.send_json({"type": "select_playlist", "playlist_id": 0})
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
            '{"type":"select_playlist","playlist_id":999}',
        ):
            ws.send_text(bad)
            assert wait_for(ws, is_error)["message"]
            assert wait_for(ws, lambda m: m["type"] == "state")


@pytest.mark.parametrize("code", ["real", "ZZZZZ"])
def test_wrong_token_or_code_is_rejected(client, code):
    host = create_game(client)
    code = host["code"] if code == "real" else code
    with client.websocket_connect(f"/ws/games/{code}") as ws:
        ws.send_json({"type": "join", "token": "wrong"})
        with pytest.raises(WebSocketDisconnect) as closed:
            ws.receive_json()
        assert closed.value.code == 4404


def test_http_errors(client):
    host = create_game(client)
    players = f"/api/games/{host['code']}/players"
    assert client.post(players, json={"name": "coco"}).status_code == 409
    assert client.post(players, json={"name": "  "}).status_code == 422
    assert client.get("/api/games/ZZZZZ").status_code == 404


def test_media_supports_seeking_and_refuses_other_files(client, media_id, tmp_path):
    response = client.get(f"/api/media/{media_id}", headers={"Range": "bytes=2-4"})
    assert (response.status_code, response.content) == (206, b"234")
    assert response.headers["content-type"] == "audio/mpeg"
    page = uuid.uuid4()
    (tmp_path / f"{page}.html").write_text("<script></script>")
    assert client.get(f"/api/media/{page}").status_code == 404
    assert client.get(f"/api/media/{uuid.uuid4()}").status_code == 404

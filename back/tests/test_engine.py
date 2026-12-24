import pytest

from app.game.engine import (
    Game,
    GameError,
    GameOption,
    GamePlaylist,
    GameQuestion,
    Phase,
    Player,
    QuestionType,
    TextSegment,
)


def make_question(question_type: QuestionType, *correct: int, count: int = 4) -> GameQuestion:
    options = [GameOption(label=[TextSegment(str(i))], is_correct=i in correct) for i in range(count)]
    return GameQuestion([TextSegment("Question")], question_type, options)


def make_game(*questions: GameQuestion, host_plays: bool = True) -> Game:
    game = Game("ABCD", "Host", host_plays=host_plays)
    game.select_playlist(game.host, GamePlaylist(1, "Playlist", list(questions)))
    return game


def add_guest(game: Game, name: str = "Guest", *, is_ready: bool = True) -> Player:
    guest = game.add_player(name)
    guest.is_connected = True
    guest.is_ready = is_ready
    return guest


@pytest.mark.parametrize(
    ("question", "picked", "expected"),
    [
        (make_question(QuestionType.SINGLE_CHOICE, 1), [1], 12),
        (make_question(QuestionType.SINGLE_CHOICE, 1), [0], 0),
        # Several picks allowed, with a single right answer.
        (make_question(QuestionType.MULTIPLE_CHOICE, 1), [1], 12),
        (make_question(QuestionType.MULTIPLE_CHOICE, 1), [0, 1], 0),
        (make_question(QuestionType.MULTIPLE_CHOICE, 0, 2), [2, 0], 12),
        (make_question(QuestionType.MULTIPLE_CHOICE, 0, 2), [0], 6),
        (make_question(QuestionType.MULTIPLE_CHOICE, 0, 1, 2), [0, 1], 8),
        (make_question(QuestionType.MULTIPLE_CHOICE, 0, 1, 2, 3), [3], 3),
        # A wrong pick cancels a right one, never more.
        (make_question(QuestionType.MULTIPLE_CHOICE, 0, 2), [0, 1, 2], 6),
        (make_question(QuestionType.MULTIPLE_CHOICE, 0, 2), [0, 1, 2, 3], 0),
        (make_question(QuestionType.MULTIPLE_CHOICE, 0, 2), [1, 3], 0),
        (make_question(QuestionType.ORDERING), [0, 1, 2, 3], 12),
        (make_question(QuestionType.ORDERING), [1, 0, 2, 3], 6),
        (make_question(QuestionType.ORDERING, count=7), [0, 1, 2, 3, 4, 5, 6], 12),
        (make_question(QuestionType.ORDERING, count=7), [0, 1, 2, 3, 4, 6, 5], 9),
    ],
)
def test_right_answers_share_the_points_of_the_question(question, picked, expected):
    game = make_game(question)
    game.advance(game.host, 0)
    game.answer(game.host, [question.options[i].id for i in picked], 1)
    game.advance(game.host, 1)
    assert game.phase == Phase.REVEAL
    assert game.host.score == expected


def test_goes_through_every_phase_and_clears_answers():
    questions = [make_question(QuestionType.SINGLE_CHOICE, 0) for _ in range(2)]
    game = make_game(*questions)
    phases = [game.phase]
    for step in range(5):
        if game.phase == Phase.QUESTION:
            assert game.host.answer is None
            game.answer(game.host, game.question.solution, step)
        game.advance(game.host, step)
        phases.append(game.phase)
    assert phases == ["lobby", "question", "reveal", "question", "reveal", "finished"]
    assert game.host.score == 24


def test_double_click_does_not_skip_a_phase():
    game = make_game(make_question(QuestionType.SINGLE_CHOICE, 0))
    game.advance(game.host, 0)
    game.advance(game.host, 0)
    assert game.phase == Phase.QUESTION


def test_only_the_host_advances_and_a_game_master_cannot_answer():
    question = make_question(QuestionType.SINGLE_CHOICE, 0)
    game = make_game(question, host_plays=False)
    guest = add_guest(game)
    with pytest.raises(GameError):
        game.advance(guest, 0)
    game.advance(game.host, 0)
    with pytest.raises(GameError):
        game.answer(game.host, question.solution, 1)
    game.answer(guest, question.solution, 1)


def test_answer_can_be_replaced_then_taken_back():
    question = make_question(QuestionType.MULTIPLE_CHOICE, 0, 1)
    game = make_game(question)
    game.advance(game.host, 0)
    ids = [option.id for option in question.options]
    game.answer(game.host, ids[:1], 1)
    game.answer(game.host, ids[:2], 1)
    assert game.host.answer == ids[:2]
    game.answer(game.host, [], 1)
    assert game.host.answer is None


def test_answer_after_the_reveal_is_refused():
    question = make_question(QuestionType.SINGLE_CHOICE, 0)
    game = make_game(question)
    game.advance(game.host, 0)
    game.advance(game.host, 1)
    with pytest.raises(GameError):
        game.answer(game.host, question.solution, 1)


@pytest.mark.parametrize(
    "question",
    [
        make_question(QuestionType.SINGLE_CHOICE),
        make_question(QuestionType.SINGLE_CHOICE, 0, 1),
        make_question(QuestionType.MULTIPLE_CHOICE),
        make_question(QuestionType.MULTIPLE_CHOICE, 0, count=5),
        make_question(QuestionType.ORDERING, count=1),
        make_question(QuestionType.ORDERING, count=8),
    ],
)
def test_badly_filled_questions_are_refused(question):
    with pytest.raises(GameError):
        make_game(question)


@pytest.mark.parametrize("count", range(2, 8))
def test_ordering_question_never_starts_with_an_item_at_its_place(count):
    for _ in range(50):
        question = make_question(QuestionType.ORDERING, count=count)
        displayed = [option.id for option in question.displayed_options]
        assert sorted(displayed) == sorted(question.solution)
        assert all(a != b for a, b in zip(displayed, question.solution, strict=True))


def test_equal_scores_share_a_rank_and_names_are_unique():
    game = make_game(make_question(QuestionType.SINGLE_CHOICE, 0))
    second, third = game.add_player("Second"), game.add_player("Third")
    game.host.score = second.score = 2
    assert [game.rank(p) for p in (game.host, second, third)] == [1, 1, 3]
    with pytest.raises(GameError):
        game.add_player("second")


def test_start_waits_for_connected_guests_and_a_playlist():
    game = Game("ABCD", "Host", host_plays=False)
    assert game.start_blocker == "Il faut au moins un joueur"
    first, second = add_guest(game, "A", is_ready=False), add_guest(game, "B", is_ready=False)
    assert game.start_blocker == "En attente de 2 joueurs"
    game.set_ready(first, True)
    assert game.start_blocker == "En attente de 1 joueur"
    second.is_connected = False
    assert game.start_blocker == "Aucune collection choisie"
    with pytest.raises(GameError):
        game.advance(game.host, 0)
    playlist = GamePlaylist(1, "Playlist", [make_question(QuestionType.SINGLE_CHOICE, 0)])
    with pytest.raises(GameError):
        game.select_playlist(first, playlist)
    game.select_playlist(game.host, playlist)
    game.advance(game.host, 0)
    assert game.phase == Phase.QUESTION
    with pytest.raises(GameError):
        game.set_ready(first, False)


def test_a_host_who_plays_can_start_alone():
    assert make_game(make_question(QuestionType.SINGLE_CHOICE, 0)).start_blocker is None


def test_would_you_rather_counts_votes_and_gives_no_point():
    question = make_question(QuestionType.WOULD_YOU_RATHER, count=2)
    game = make_game(question)
    guests = [add_guest(game, "A"), add_guest(game, "B")]
    game.advance(game.host, 0)
    first, second = (option.id for option in question.options)
    game.answer(game.host, [first], 1)
    game.answer(guests[0], [second], 1)
    game.answer(guests[1], [second], 1)
    with pytest.raises(GameError):
        game.answer(guests[1], [first, second], 1)
    game.advance(game.host, 1)
    assert [game.count_votes(first), game.count_votes(second)] == [1, 2]
    assert [player.score for player in game.players] == [0, 0, 0]


def test_timer_runs_during_questions_only():
    questions = [make_question(QuestionType.SINGLE_CHOICE, 0) for _ in range(2)]
    game = make_game(*questions)
    assert game.deadline is None
    game.advance(game.host, 0)
    assert game.deadline
    game.time_up()
    assert (game.phase, game.step, game.deadline) == (Phase.REVEAL, 2, None)
    # Too late: the host has already moved on.
    game.time_up()
    assert game.phase == Phase.REVEAL
    # A click made just before the end must not skip the reveal.
    game.advance(game.host, 1)
    assert game.phase == Phase.REVEAL


def test_the_host_decides_about_the_timer_in_the_lobby():
    questions = [make_question(QuestionType.SINGLE_CHOICE, 0)]
    game = Game("ABCD", "Host", host_plays=True)
    guest = add_guest(game)
    game.set_timer(game.host, is_timed=False, seconds=60)
    game.select_playlist(game.host, GamePlaylist(1, "Playlist", questions, timer_seconds=30))
    # Another playlist brings its own duration, without turning the timer back on.
    assert (game.is_timed, game.timer_seconds) == (False, 30)
    with pytest.raises(GameError):
        game.set_timer(guest, is_timed=True, seconds=10)
    game.advance(game.host, 0)
    assert game.deadline is None
    with pytest.raises(GameError):
        game.set_timer(game.host, is_timed=True, seconds=10)


@pytest.mark.parametrize("is_shuffled", [False, True])
def test_the_host_decides_about_the_order_of_the_questions(monkeypatch, is_shuffled):
    questions = [make_question(QuestionType.SINGLE_CHOICE, 0) for _ in range(3)]
    game = Game("ABCD", "Host", host_plays=True)
    guest = add_guest(game)
    monkeypatch.setattr("app.game.engine.random.shuffle", lambda items: items.reverse())
    game.set_shuffled(game.host, is_shuffled)
    # Choosing another playlist keeps the setting.
    game.select_playlist(game.host, GamePlaylist(1, "Playlist", questions))
    with pytest.raises(GameError):
        game.set_shuffled(guest, not is_shuffled)
    game.advance(game.host, 0)
    assert game.questions == (questions[::-1] if is_shuffled else questions)
    with pytest.raises(GameError):
        game.set_shuffled(game.host, not is_shuffled)

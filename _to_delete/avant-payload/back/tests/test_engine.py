import pytest

from app.game.engine import (
    Game,
    GameError,
    GameOption,
    GamePlaylist,
    GameQuestion,
    Phase,
    Player,
)
from app.models import QuestionType


def make_question(question_type: QuestionType, *correct: int, count: int = 4) -> GameQuestion:
    options = [GameOption(label=str(i), is_correct=i in correct) for i in range(count)]
    return GameQuestion("Question", question_type, options)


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
        (make_question(QuestionType.SINGLE_CHOICE, 1), [1], True),
        (make_question(QuestionType.SINGLE_CHOICE, 1), [0], False),
        (make_question(QuestionType.MULTIPLE_CHOICE, 0, 2), [2, 0], True),
        (make_question(QuestionType.MULTIPLE_CHOICE, 0, 2), [0], False),
        (make_question(QuestionType.MULTIPLE_CHOICE, 0, 2), [0, 1, 2], False),
        (make_question(QuestionType.ORDERING), [0, 1, 2, 3], True),
        (make_question(QuestionType.ORDERING), [1, 0, 2, 3], False),
    ],
)
def test_scores_one_point_only_for_a_fully_right_answer(question, picked, expected):
    game = make_game(question)
    game.advance(game.host, 0)
    game.answer(game.host, [question.options[i].id for i in picked], 1)
    game.advance(game.host, 1)
    assert game.phase == Phase.REVEAL
    assert game.host.score == int(expected)


def test_goes_through_every_phase_and_clears_answers():
    questions = [make_question(QuestionType.SINGLE_CHOICE, 0) for _ in range(2)]
    game = make_game(*questions)
    phases = [game.phase]
    for step in range(6):
        if game.phase == Phase.QUESTION:
            assert game.host.answer is None
            game.answer(game.host, game.question.solution, step)
        game.advance(game.host, step)
        phases.append(game.phase)
    assert phases == ["lobby", "question", "reveal", "leaderboard", "question", "reveal", "finished"]
    assert game.host.score == 2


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
    ],
)
def test_badly_filled_questions_are_refused(question):
    with pytest.raises(GameError):
        make_game(question)


def test_ordering_question_is_never_displayed_already_sorted():
    for _ in range(50):
        question = make_question(QuestionType.ORDERING, count=2)
        assert question.displayed_options != question.options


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
    game = Game("ABCD", "Host", host_plays=True)
    game.select_playlist(game.host, GamePlaylist(1, "Timed", questions, timer_seconds=60))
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

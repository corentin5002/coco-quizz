"""Hard-coded playlists, to play before real ones are written in Directus."""

from app.game.engine import GameOption, GamePlaylist, GameQuestion
from app.models import QuestionType


def _question(prompt: str, right: list[str], wrong: list[str]) -> GameQuestion:
    options = [GameOption(label, is_correct=True) for label in right]
    options += [GameOption(label) for label in wrong]
    question_type = (
        QuestionType.SINGLE_CHOICE if len(right) == 1 else QuestionType.MULTIPLE_CHOICE
    )
    return GameQuestion(prompt, question_type, sorted(options, key=lambda o: o.label))


def _would_you_rather(prompt: str, choices: list[str]) -> GameQuestion:
    options = [GameOption(label) for label in choices]
    return GameQuestion(prompt, QuestionType.WOULD_YOU_RATHER, options)


def _build_questions() -> list[GameQuestion]:
    return [
        _question(
            "Quelle est la capitale de l'Australie ?",
            ["Canberra"],
            ["Sydney", "Melbourne", "Perth"],
        ),
        _would_you_rather("Tu préfères fêter Noël…", ["À la plage", "À la montagne"]),
        _question(
            "Lesquels de ces animaux sont des mammifères ?",
            ["Dauphin", "Chauve-souris"],
            ["Requin", "Manchot"],
        ),
        _question(
            "En quelle année la tour Eiffel a-t-elle été inaugurée ?",
            ["1889"],
            ["1789", "1900", "1914"],
        ),
        _would_you_rather(
            "Tu préfères avoir…",
            ["Toujours trop chaud", "Toujours trop froid"],
        ),
        _question(
            "Quelles planètes ont des anneaux ?",
            ["Saturne", "Jupiter", "Uranus"],
            ["Mars"],
        ),
        _question("Combien de cordes a un violon ?", ["4"], ["5", "6"]),
    ]


def build_builtin_playlists() -> list[GamePlaylist]:
    """New question objects each time: a game must not share them with another one."""
    # Database ids start at 1.
    return [
        GamePlaylist(0, "Collection de test", _build_questions()),
        GamePlaylist(-1, "Collection de test avec timer", _build_questions(), timer_seconds=60),
    ]

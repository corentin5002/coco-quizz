"""Rules of a live game. No framework, network or database code here."""

import random
import secrets
import time
from dataclasses import dataclass, field
from enum import StrEnum

MAX_PLAYERS = 50
MAX_CHOICES = 4
MAX_ORDERED_ITEMS = 7
# Shared between the right answers of a question.
QUESTION_POINTS = 12
DEFAULT_TIMER_SECONDS = 60


class GameError(Exception):
    """A rule was broken. The message is in French: it is shown to the player."""


class QuestionType(StrEnum):
    SINGLE_CHOICE = "single_choice"
    MULTIPLE_CHOICE = "multiple_choice"
    ORDERING = "ordering"
    # A vote, without right answer nor points.
    WOULD_YOU_RATHER = "would_you_rather"


class Phase(StrEnum):
    LOBBY = "lobby"
    QUESTION = "question"
    REVEAL = "reveal"
    FINISHED = "finished"


def _opaque_id() -> str:
    return secrets.token_hex(4)


@dataclass(frozen=True)
class TextSegment:
    text: str
    bold: bool = False
    italic: bool = False


# Formatted text, without any HTML. Line breaks are "\n" characters.
RichText = list[TextSegment]


@dataclass
class GameOption:
    label: RichText
    is_correct: bool = False
    # Shown on the reveal: a date, a number of sales…
    detail: str | None = None
    image_url: str | None = None
    # Random on purpose: sequential ids would leak the expected order.
    id: str = field(default_factory=_opaque_id)


@dataclass
class GameQuestion:
    prompt: RichText
    question_type: QuestionType
    # For "ordering" questions, options are given in the expected order.
    options: list[GameOption]
    media_kind: str | None = None
    media_url: str | None = None
    # Shown under the answers on the reveal.
    answer_description: RichText | None = None
    displayed_options: list[GameOption] = field(init=False)

    def __post_init__(self) -> None:
        self.displayed_options = list(self.options)
        if self.question_type == QuestionType.ORDERING and len(self.options) > 1:
            # No item starts at its right place: a list with only two items swapped looks sorted.
            while any(a is b for a, b in zip(self.displayed_options, self.options, strict=True)):
                random.shuffle(self.displayed_options)

    @property
    def has_solution(self) -> bool:
        return self.question_type != QuestionType.WOULD_YOU_RATHER

    @property
    def solution(self) -> list[str]:
        if not self.has_solution:
            return []
        if self.question_type == QuestionType.ORDERING:
            return [option.id for option in self.options]
        return [option.id for option in self.options if option.is_correct]

    def validate(self) -> None:
        prompt = "".join(segment.text for segment in self.prompt)
        title = f"La question « {prompt} »"
        if len(self.options) < 2:
            raise GameError(f"{title} doit avoir au moins 2 réponses.")
        is_ordering = self.question_type == QuestionType.ORDERING
        max_options = MAX_ORDERED_ITEMS if is_ordering else MAX_CHOICES
        if len(self.options) > max_options:
            raise GameError(f"{title} doit avoir au maximum {max_options} réponses.")
        if self.question_type == QuestionType.SINGLE_CHOICE and len(self.solution) != 1:
            raise GameError(f"{title} doit avoir exactement une bonne réponse.")
        if self.question_type == QuestionType.MULTIPLE_CHOICE and not self.solution:
            raise GameError(f"{title} n'a pas de bonne réponse.")

    def check_answer(self, option_ids: list[str]) -> None:
        known = {option.id for option in self.options}
        if len(set(option_ids)) != len(option_ids) or not known.issuperset(option_ids):
            raise GameError("Réponse invalide.")
        single = (QuestionType.SINGLE_CHOICE, QuestionType.WOULD_YOU_RATHER)
        if self.question_type in single and len(option_ids) != 1:
            raise GameError("Une seule réponse est attendue.")
        if self.question_type == QuestionType.ORDERING and len(option_ids) != len(known):
            raise GameError("Tous les éléments doivent être classés.")

    def points(self, option_ids: list[str] | None) -> int:
        """Each right answer is worth an equal share of the points of the question.

        A wrong pick cancels a right one: ticking every box must not pay.
        """
        if not option_ids or not self.has_solution:
            return 0
        if self.question_type == QuestionType.ORDERING:
            found = sum(a == b for a, b in zip(option_ids, self.solution, strict=True))
        else:
            right = set(self.solution)
            found = sum(1 if option_id in right else -1 for option_id in option_ids)
        # Only "ordering" questions of 5 or 7 items need rounding.
        return round(QUESTION_POINTS * max(0, found) / len(self.solution))


@dataclass
class GamePlaylist:
    id: int
    title: str
    questions: list[GameQuestion]
    # Suggested by the author. The host has the last word, see Game.set_timer.
    timer_seconds: int = DEFAULT_TIMER_SECONDS


@dataclass
class Player:
    name: str
    is_host: bool = False
    # False only for a host acting as game master.
    is_playing: bool = True
    # Kept up to date by the room, from the open sockets.
    is_connected: bool = False
    # Set by each guest in the lobby. The host does not need it: starting the game says it all.
    is_ready: bool = False
    score: int = 0
    # Answer to the current question, replaceable until the reveal.
    answer: list[str] | None = None
    id: str = field(default_factory=_opaque_id)
    # Secret that identifies the player when (re)connecting.
    token: str = field(default_factory=lambda: secrets.token_urlsafe(24))


class Game:
    def __init__(self, code: str, host_name: str, *, host_plays: bool) -> None:
        self.code = code
        # Chosen by the host in the lobby.
        self.playlist: GamePlaylist | None = None
        self.questions: list[GameQuestion] = []
        # Without timer, only the host reveals the answers.
        self.is_timed = True
        self.timer_seconds = DEFAULT_TIMER_SECONDS
        # Off: the questions keep the order of the playlist.
        self.is_shuffled = False
        self.phase = Phase.LOBBY
        # Incremented on every phase change, so that a double click cannot skip a phase.
        self.step = 0
        self.question_index = 0
        # End of the current question, on the time.monotonic() clock. None without timer.
        self.deadline: float | None = None
        self.host = Player(name=host_name, is_host=True, is_playing=host_plays)
        self.players: list[Player] = [self.host]

    @property
    def question(self) -> GameQuestion:
        return self.questions[self.question_index]

    @property
    def start_blocker(self) -> str | None:
        """What the lobby is still waiting for, in French, or None when the game can start.

        Guests who are not connected are ignored: a closed tab must not block everyone,
        and they can still come back once the game has started.
        """
        guests = [p for p in self.players if p.is_connected and not p.is_host]
        if not guests and not self.host.is_playing:
            return "Il faut au moins un joueur"
        waiting = sum(not guest.is_ready for guest in guests)
        if waiting:
            return f"En attente de {waiting} joueur{'s' if waiting > 1 else ''}"
        if self.playlist is None:
            return "Aucune collection choisie"
        return None

    def add_player(self, name: str) -> Player:
        if self.phase == Phase.FINISHED:
            raise GameError("Cette partie est terminée.")
        if len(self.players) >= MAX_PLAYERS:
            raise GameError("Cette partie est complète.")
        if any(player.name.casefold() == name.casefold() for player in self.players):
            raise GameError("Ce pseudo est déjà pris dans cette partie.")
        player = Player(name=name)
        self.players.append(player)
        return player

    def find_player(self, token: str) -> Player | None:
        for player in self.players:
            if secrets.compare_digest(player.token.encode(), token.encode()):
                return player
        return None

    def set_ready(self, player: Player, is_ready: bool) -> None:
        self._check_in_lobby()
        player.is_ready = is_ready

    def select_playlist(self, player: Player, playlist: GamePlaylist) -> None:
        self.check_is_host(player)
        self._check_in_lobby()
        if not playlist.questions:
            raise GameError("Cette collection ne contient aucune question.")
        for question in playlist.questions:
            question.validate()
        self.playlist = playlist
        self.timer_seconds = playlist.timer_seconds
        self.questions = list(playlist.questions)

    def set_timer(self, player: Player, *, is_timed: bool, seconds: int) -> None:
        self.check_is_host(player)
        self._check_in_lobby()
        self.is_timed = is_timed
        self.timer_seconds = seconds

    def set_shuffled(self, player: Player, is_shuffled: bool) -> None:
        self.check_is_host(player)
        self._check_in_lobby()
        self.is_shuffled = is_shuffled

    def answer(self, player: Player, option_ids: list[str], step: int) -> None:
        """Save or replace the answer. An empty list takes it back."""
        if self.phase != Phase.QUESTION or step != self.step:
            raise GameError("Trop tard, cette question est terminée.")
        if not player.is_playing:
            raise GameError("Le maître du jeu ne répond pas aux questions.")
        if option_ids:
            self.question.check_answer(option_ids)
        player.answer = option_ids or None

    def advance(self, player: Player, step: int) -> None:
        """Move to the next phase. A request made from an outdated step is ignored."""
        self.check_is_host(player)
        if step != self.step or self.phase == Phase.FINISHED:
            return
        if self.phase == Phase.LOBBY and self.start_blocker:
            raise GameError(f"{self.start_blocker}.")
        self.step += 1
        match self.phase:
            case Phase.LOBBY:
                if self.is_shuffled:
                    random.shuffle(self.questions)
                self._ask_question()
            case Phase.QUESTION:
                self._reveal()
            case Phase.REVEAL if self.question_index == len(self.questions) - 1:
                self.phase = Phase.FINISHED
            case Phase.REVEAL:
                self.question_index += 1
                for each in self.players:
                    each.answer = None
                self._ask_question()

    def time_up(self) -> None:
        """Reveal the answer on behalf of the host. The caller watches `deadline`."""
        if self.phase == Phase.QUESTION:
            self.step += 1
            self._reveal()

    def count_votes(self, option_id: str) -> int:
        return sum(option_id in (player.answer or []) for player in self.players)

    def rank(self, player: Player) -> int:
        """Competition ranking: players with the same score share the same rank."""
        return 1 + sum(p.is_playing and p.score > player.score for p in self.players)

    @staticmethod
    def check_is_host(player: Player) -> None:
        if not player.is_host:
            raise GameError("Seul l'hôte peut faire ça.")

    def _check_in_lobby(self) -> None:
        if self.phase != Phase.LOBBY:
            raise GameError("La partie a déjà commencé.")

    def _ask_question(self) -> None:
        self.phase = Phase.QUESTION
        if self.is_timed:
            self.deadline = time.monotonic() + self.timer_seconds

    def _reveal(self) -> None:
        self.phase = Phase.REVEAL
        self.deadline = None
        for player in self.players:
            if player.is_playing:
                player.score += self.question.points(player.answer)

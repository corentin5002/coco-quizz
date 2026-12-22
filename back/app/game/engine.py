"""Rules of a live game. No framework, network or database code here."""

import random
import secrets
from dataclasses import dataclass, field
from enum import StrEnum

from app.models.question import QuestionType

MAX_PLAYERS = 50


class GameError(Exception):
    """A rule was broken. The message is in French: it is shown to the player."""


class Phase(StrEnum):
    LOBBY = "lobby"
    QUESTION = "question"
    REVEAL = "reveal"
    LEADERBOARD = "leaderboard"
    FINISHED = "finished"


def _opaque_id() -> str:
    return secrets.token_hex(4)


@dataclass
class GameOption:
    label: str
    is_correct: bool = False
    detail: str | None = None
    # Random on purpose: database ids are sequential and would leak the expected order.
    id: str = field(default_factory=_opaque_id)


@dataclass
class GameQuestion:
    prompt: str
    question_type: QuestionType
    # For "ordering" questions, options are given in the expected order.
    options: list[GameOption]
    media_kind: str | None = None
    media_url: str | None = None
    displayed_options: list[GameOption] = field(init=False)

    def __post_init__(self) -> None:
        self.displayed_options = list(self.options)
        if self.question_type == QuestionType.ORDERING and len(self.options) > 1:
            while self.displayed_options == self.options:
                random.shuffle(self.displayed_options)

    @property
    def solution(self) -> list[str]:
        if self.question_type == QuestionType.ORDERING:
            return [option.id for option in self.options]
        return [option.id for option in self.options if option.is_correct]

    def validate(self) -> None:
        title = f"La question « {self.prompt} »"
        if len(self.options) < 2:
            raise GameError(f"{title} doit avoir au moins 2 réponses.")
        if self.question_type == QuestionType.SINGLE_CHOICE and len(self.solution) != 1:
            raise GameError(f"{title} doit avoir exactement une bonne réponse.")
        if self.question_type == QuestionType.MULTIPLE_CHOICE and not self.solution:
            raise GameError(f"{title} n'a pas de bonne réponse.")

    def check_answer(self, option_ids: list[str]) -> None:
        known = {option.id for option in self.options}
        if len(set(option_ids)) != len(option_ids) or not known.issuperset(option_ids):
            raise GameError("Réponse invalide.")
        if self.question_type == QuestionType.SINGLE_CHOICE and len(option_ids) != 1:
            raise GameError("Une seule réponse est attendue.")
        if self.question_type == QuestionType.MULTIPLE_CHOICE and not option_ids:
            raise GameError("Choisis au moins une réponse.")
        if self.question_type == QuestionType.ORDERING and len(option_ids) != len(known):
            raise GameError("Tous les éléments doivent être classés.")

    def is_right(self, option_ids: list[str] | None) -> bool:
        if option_ids is None:
            return False
        if self.question_type == QuestionType.ORDERING:
            return option_ids == self.solution
        return set(option_ids) == set(self.solution)


@dataclass
class Player:
    name: str
    is_host: bool = False
    # False only for a host acting as game master.
    is_playing: bool = True
    score: int = 0
    # Answer to the current question, replaceable until the reveal.
    answer: list[str] | None = None
    id: str = field(default_factory=_opaque_id)
    # Secret that identifies the player when (re)connecting.
    token: str = field(default_factory=lambda: secrets.token_urlsafe(24))


class Game:
    def __init__(
        self,
        code: str,
        questions: list[GameQuestion],
        host_name: str,
        *,
        host_plays: bool,
        shuffle: bool = False,
    ) -> None:
        if not questions:
            raise GameError("Cette playlist ne contient aucune question.")
        for question in questions:
            question.validate()
        self.code = code
        self.questions = random.sample(questions, len(questions)) if shuffle else questions
        self.phase = Phase.LOBBY
        # Incremented on every phase change, so that a double click cannot skip a phase.
        self.step = 0
        self.question_index = 0
        self.host = Player(name=host_name, is_host=True, is_playing=host_plays)
        self.players: list[Player] = [self.host]

    @property
    def question(self) -> GameQuestion:
        return self.questions[self.question_index]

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

    def answer(self, player: Player, option_ids: list[str], step: int) -> None:
        if self.phase != Phase.QUESTION or step != self.step:
            raise GameError("Trop tard, cette question est terminée.")
        if not player.is_playing:
            raise GameError("Le maître du jeu ne répond pas aux questions.")
        self.question.check_answer(option_ids)
        player.answer = option_ids

    def advance(self, player: Player, step: int) -> None:
        """Move to the next phase. A request made from an outdated step is ignored."""
        if not player.is_host:
            raise GameError("Seul l'hôte peut faire avancer la partie.")
        if step != self.step or self.phase == Phase.FINISHED:
            return
        self.step += 1
        match self.phase:
            case Phase.LOBBY:
                self.phase = Phase.QUESTION
            case Phase.QUESTION:
                self._score_answers()
                self.phase = Phase.REVEAL
            case Phase.REVEAL:
                is_last = self.question_index == len(self.questions) - 1
                self.phase = Phase.FINISHED if is_last else Phase.LEADERBOARD
            case Phase.LEADERBOARD:
                self.question_index += 1
                for each in self.players:
                    each.answer = None
                self.phase = Phase.QUESTION

    def rank(self, player: Player) -> int:
        """Competition ranking: players with the same score share the same rank."""
        return 1 + sum(p.is_playing and p.score > player.score for p in self.players)

    def _score_answers(self) -> None:
        for player in self.players:
            if player.is_playing and self.question.is_right(player.answer):
                player.score += 1

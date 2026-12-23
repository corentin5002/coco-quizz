"""WebSocket contract with interface/src/game/types.ts. Keep vault-quizz/20-domaines/temps-reel.md in sync."""

import time
from typing import Annotated, Literal

from pydantic import BaseModel, Field, TypeAdapter

from app.game.engine import Game, Phase, Player, QuestionType, RichText


TimerSeconds = Annotated[int, Field(ge=5, le=600)]


class JoinCommand(BaseModel):
    """Must be the first message sent on the socket."""

    type: Literal["join"]
    token: str = Field(max_length=100)


class AnswerCommand(BaseModel):
    type: Literal["answer"]
    step: int
    option_ids: list[Annotated[str, Field(max_length=20)]] = Field(max_length=50)


class AdvanceCommand(BaseModel):
    type: Literal["advance"]
    step: int


class ReadyCommand(BaseModel):
    type: Literal["ready"]
    is_ready: bool


class TimerCommand(BaseModel):
    type: Literal["timer"]
    is_timed: bool
    seconds: TimerSeconds


class ShuffleCommand(BaseModel):
    type: Literal["shuffle"]
    is_shuffled: bool


# Choosing the playlist is not a command: see PUT /games/{code}/playlist.
Command = ReadyCommand | TimerCommand | ShuffleCommand | AnswerCommand | AdvanceCommand

command_adapter: TypeAdapter[Command] = TypeAdapter(
    Annotated[Command, Field(discriminator="type")]
)


class OptionView(BaseModel):
    id: str
    label: RichText
    image_url: str | None
    # Always null before the reveal.
    detail: str | None
    # Only on the reveal of a "would you rather" question.
    votes: int | None


class MediaView(BaseModel):
    kind: Literal["image", "audio"]
    url: str


class QuestionView(BaseModel):
    prompt: RichText
    question_type: QuestionType
    media: MediaView | None
    options: list[OptionView]
    your_answer: list[str] | None
    # Always null before the reveal. In the expected order for "ordering" questions.
    solution: list[str] | None
    # Always null before the reveal, and when the author left it empty.
    answer_description: RichText | None


class PlayerView(BaseModel):
    id: str
    name: str
    is_host: bool
    is_playing: bool
    is_connected: bool
    is_ready: bool
    score: int
    rank: int | None
    has_answered: bool
    # Points earned with this question. Null outside of the reveal phase, and for a vote.
    gained: int | None


class PlaylistView(BaseModel):
    id: int
    title: str


class TimerView(BaseModel):
    is_timed: bool
    seconds: int


class StateMessage(BaseModel):
    type: Literal["state"] = "state"
    code: str
    phase: Phase
    step: int
    # Null until the host has chosen one.
    playlist: PlaylistView | None
    timer: TimerView
    # The host wants the questions in a random order.
    is_shuffled: bool
    # Lobby only: what is missing to start, in French. Null when the host can start.
    start_blocker: str | None
    question_number: int
    question_count: int
    # Time left to answer, null without timer. A duration and not a date: phone clocks differ.
    seconds_left: float | None
    your_id: str
    players: list[PlayerView]
    question: QuestionView | None


class ErrorMessage(BaseModel):
    type: Literal["error"] = "error"
    message: str


def build_state(game: Game, viewer: Player) -> StateMessage:
    """Everything `viewer` is allowed to see. Nobody gets the solution before the reveal."""
    is_reveal = game.phase == Phase.REVEAL
    has_right_answer = is_reveal and game.question.has_solution
    question = None
    if game.phase in (Phase.QUESTION, Phase.REVEAL):
        current = game.question
        question = QuestionView(
            prompt=current.prompt,
            question_type=current.question_type,
            media=MediaView(kind=current.media_kind, url=current.media_url)
            if current.media_url
            else None,
            options=[
                OptionView(
                    id=o.id,
                    label=o.label,
                    image_url=o.image_url,
                    detail=o.detail if is_reveal else None,
                    votes=game.count_votes(o.id)
                    if is_reveal and not current.has_solution
                    else None,
                )
                for o in current.displayed_options
            ],
            your_answer=viewer.answer,
            solution=current.solution if is_reveal else None,
            answer_description=current.answer_description if is_reveal else None,
        )
    return StateMessage(
        code=game.code,
        phase=game.phase,
        step=game.step,
        playlist=PlaylistView(id=game.playlist.id, title=game.playlist.title)
        if game.playlist
        else None,
        timer=TimerView(is_timed=game.is_timed, seconds=game.timer_seconds),
        is_shuffled=game.is_shuffled,
        start_blocker=game.start_blocker if game.phase == Phase.LOBBY else None,
        question_number=0 if game.phase == Phase.LOBBY else game.question_index + 1,
        question_count=len(game.questions),
        seconds_left=max(0, game.deadline - time.monotonic()) if game.deadline else None,
        your_id=viewer.id,
        players=[
            PlayerView(
                id=p.id,
                name=p.name,
                is_host=p.is_host,
                is_playing=p.is_playing,
                is_connected=p.is_connected,
                is_ready=p.is_ready,
                score=p.score,
                rank=game.rank(p) if p.is_playing else None,
                has_answered=question is not None and p.answer is not None,
                gained=game.question.points(p.answer)
                if has_right_answer and p.is_playing
                else None,
            )
            for p in game.players
        ],
        question=question,
    )

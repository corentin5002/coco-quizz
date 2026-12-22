"""WebSocket contract with the front. Keep vault-quizz/20-domaines/temps-reel.md in sync."""

from typing import Annotated, Literal

from pydantic import BaseModel, Field, TypeAdapter

from app.game.engine import Game, Phase, Player
from app.models.question import QuestionType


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


command_adapter: TypeAdapter[AnswerCommand | AdvanceCommand] = TypeAdapter(
    Annotated[AnswerCommand | AdvanceCommand, Field(discriminator="type")]
)


class OptionView(BaseModel):
    id: str
    label: str
    # Always null before the reveal.
    detail: str | None


class MediaView(BaseModel):
    kind: Literal["image", "audio"]
    url: str


class QuestionView(BaseModel):
    prompt: str
    question_type: QuestionType
    media: MediaView | None
    options: list[OptionView]
    your_answer: list[str] | None
    # Always null before the reveal. In the expected order for "ordering" questions.
    solution: list[str] | None


class PlayerView(BaseModel):
    id: str
    name: str
    is_host: bool
    is_playing: bool
    is_connected: bool
    score: int
    rank: int | None
    has_answered: bool
    # Null outside of the reveal phase.
    is_right: bool | None


class StateMessage(BaseModel):
    type: Literal["state"] = "state"
    code: str
    phase: Phase
    step: int
    question_number: int
    question_count: int
    your_id: str
    players: list[PlayerView]
    question: QuestionView | None


class ErrorMessage(BaseModel):
    type: Literal["error"] = "error"
    message: str


def build_state(game: Game, viewer: Player, connected_ids: set[str]) -> StateMessage:
    """Everything `viewer` is allowed to see. Nobody gets the solution before the reveal."""
    is_reveal = game.phase == Phase.REVEAL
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
                OptionView(id=o.id, label=o.label, detail=o.detail if is_reveal else None)
                for o in current.displayed_options
            ],
            your_answer=viewer.answer,
            solution=current.solution if is_reveal else None,
        )
    return StateMessage(
        code=game.code,
        phase=game.phase,
        step=game.step,
        question_number=0 if game.phase == Phase.LOBBY else game.question_index + 1,
        question_count=len(game.questions),
        your_id=viewer.id,
        players=[
            PlayerView(
                id=p.id,
                name=p.name,
                is_host=p.is_host,
                is_playing=p.is_playing,
                is_connected=p.id in connected_ids,
                score=p.score,
                rank=game.rank(p) if p.is_playing else None,
                has_answered=question is not None and p.answer is not None,
                is_right=game.question.is_right(p.answer) if is_reveal and p.is_playing else None,
            )
            for p in game.players
        ],
        question=question,
    )

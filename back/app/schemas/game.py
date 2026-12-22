from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

from app.game.engine import GameOption, GamePlaylist, GameQuestion, Phase, QuestionType
from app.game.protocol import TimerSeconds

PlayerName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=20)]


class GameCreate(BaseModel):
    host_name: PlayerName
    # True: the host also answers. False: the host is only the game master.
    host_plays: bool


class PlayerCreate(BaseModel):
    name: PlayerName


class PlayerSession(BaseModel):
    """Returned once. The front stores the token to be able to reconnect."""

    code: str
    player_id: str
    token: str


class GameSummary(BaseModel):
    code: str
    phase: Phase
    host_name: str
    player_count: int


class OptionInput(BaseModel):
    label: str = Field(max_length=300)
    is_correct: bool = False
    detail: str | None = Field(default=None, max_length=300)
    image_url: str | None = None


class MediaInput(BaseModel):
    kind: Literal["image", "audio"]
    url: str


class QuestionInput(BaseModel):
    prompt: str = Field(max_length=1000)
    question_type: QuestionType
    media: MediaInput | None = None
    # In the expected order for "ordering" questions.
    options: list[OptionInput] = Field(max_length=50)


class PlaylistInput(BaseModel):
    id: int
    title: str
    timer_seconds: TimerSeconds
    questions: list[QuestionInput]

    def to_game(self) -> GamePlaylist:
        return GamePlaylist(
            id=self.id,
            title=self.title,
            timer_seconds=self.timer_seconds,
            questions=[
                GameQuestion(
                    prompt=q.prompt,
                    question_type=q.question_type,
                    options=[
                        GameOption(o.label, o.is_correct, o.detail, o.image_url)
                        for o in q.options
                    ],
                    media_kind=q.media.kind if q.media else None,
                    media_url=q.media.url if q.media else None,
                )
                for q in self.questions
            ],
        )


class PlaylistChoice(BaseModel):
    # Proves that the request comes from the host.
    token: str = Field(max_length=100)
    playlist: PlaylistInput
    shuffle: bool = False

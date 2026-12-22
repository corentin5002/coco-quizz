from typing import Annotated

from pydantic import BaseModel, StringConstraints

from app.game.engine import Phase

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

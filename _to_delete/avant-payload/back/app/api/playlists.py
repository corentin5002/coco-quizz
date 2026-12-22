from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_session
from app.schemas.playlist import PlaylistSummary
from app.services import playlists

router = APIRouter(prefix="/api/playlists", tags=["playlists"])


@router.get("")
def list_playlists(session: Annotated[Session, Depends(get_session)]) -> list[PlaylistSummary]:
    """Playlists that can be played. Their questions stay secret."""
    return playlists.list_playlists(session)

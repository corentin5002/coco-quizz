from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_session
from app.models import Playlist, PlaylistQuestion
from app.schemas.playlist import PlaylistSummary

router = APIRouter(prefix="/api/playlists", tags=["playlists"])


@router.get("")
def list_playlists(session: Annotated[Session, Depends(get_session)]) -> list[PlaylistSummary]:
    """Playlists that can be played. Their questions stay secret."""
    question_count = func.count(PlaylistQuestion.id)
    rows = session.execute(
        select(Playlist, question_count)
        .join(Playlist.entries)
        .group_by(Playlist.id)
        .order_by(Playlist.title)
    )
    return [
        PlaylistSummary(
            id=playlist.id,
            title=playlist.title,
            description=playlist.description,
            question_count=count,
        )
        for playlist, count in rows
    ]

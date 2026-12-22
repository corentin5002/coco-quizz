from datetime import datetime

from sqlalchemy import DateTime, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base
from app.models.playlist_question import PlaylistQuestion


class Playlist(Base):
    __tablename__ = "playlists"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(120))
    description: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    entries: Mapped[list[PlaylistQuestion]] = relationship(
        cascade="all, delete-orphan",
        order_by=(PlaylistQuestion.position.nulls_last(), PlaylistQuestion.id),
    )

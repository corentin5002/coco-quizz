from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, String, Text, false, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base
from app.models.playlist_question import PlaylistQuestion


class Playlist(Base):
    __tablename__ = "playlists"
    __table_args__ = (CheckConstraint("timer_seconds BETWEEN 5 AND 600", name="timer_seconds"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(120))
    description: Mapped[str | None] = mapped_column(Text)
    # False: the host reveals each answer. True: it is revealed after `timer_seconds`.
    is_timed: Mapped[bool] = mapped_column(server_default=false())
    timer_seconds: Mapped[int] = mapped_column(server_default="60")
    created_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    entries: Mapped[list[PlaylistQuestion]] = relationship(
        cascade="all, delete-orphan",
        order_by=(PlaylistQuestion.position.nulls_last(), PlaylistQuestion.id),
    )

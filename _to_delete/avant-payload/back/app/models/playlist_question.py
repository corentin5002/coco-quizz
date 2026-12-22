from sqlalchemy import ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base
from app.models.question import Question


class PlaylistQuestion(Base):
    __tablename__ = "playlist_questions"
    __table_args__ = (UniqueConstraint("playlist_id", "question_id"),)

    # Surrogate key: Directus does not support composite primary keys.
    id: Mapped[int] = mapped_column(primary_key=True)
    playlist_id: Mapped[int] = mapped_column(ForeignKey("playlists.id", ondelete="CASCADE"))
    question_id: Mapped[int] = mapped_column(
        ForeignKey("questions.id", ondelete="CASCADE"), index=True
    )
    position: Mapped[int | None]

    question: Mapped[Question] = relationship()

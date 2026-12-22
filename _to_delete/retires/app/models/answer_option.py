from sqlalchemy import ForeignKey, String, false
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class AnswerOption(Base):
    __tablename__ = "answer_options"

    id: Mapped[int] = mapped_column(primary_key=True)
    question_id: Mapped[int] = mapped_column(
        ForeignKey("questions.id", ondelete="CASCADE"), index=True
    )
    label: Mapped[str] = mapped_column(String(255))
    # Ignored for "ordering" and "would you rather" questions.
    is_correct: Mapped[bool] = mapped_column(server_default=false())
    # Display order for choices, expected order for "ordering" questions.
    position: Mapped[int | None]
    # Shown on reveal only, e.g. a release date or a number of sales.
    detail: Mapped[str | None] = mapped_column(String(255))

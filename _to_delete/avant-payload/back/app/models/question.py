import uuid
from datetime import datetime
from enum import StrEnum

from sqlalchemy import CheckConstraint, DateTime, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.answer_option import AnswerOption
from app.models.base import Base


class QuestionType(StrEnum):
    SINGLE_CHOICE = "single_choice"
    MULTIPLE_CHOICE = "multiple_choice"
    ORDERING = "ordering"
    # A vote, without right answer nor points.
    WOULD_YOU_RATHER = "would_you_rather"


class Question(Base):
    __tablename__ = "questions"
    __table_args__ = (
        CheckConstraint(
            "question_type IN "
            "('single_choice', 'multiple_choice', 'ordering', 'would_you_rather')",
            name="question_type",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    prompt: Mapped[str] = mapped_column(Text)
    question_type: Mapped[str] = mapped_column(String(20), server_default=QuestionType.SINGLE_CHOICE)
    # Image or sound, id of a file in Directus, which adds the foreign key to its own table.
    media_file_id: Mapped[uuid.UUID | None]
    created_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    options: Mapped[list[AnswerOption]] = relationship(
        cascade="all, delete-orphan",
        order_by=(AnswerOption.position.nulls_last(), AnswerOption.id),
    )

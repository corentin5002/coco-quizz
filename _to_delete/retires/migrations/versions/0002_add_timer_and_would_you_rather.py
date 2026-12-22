"""add playlist timer and "would you rather" questions

Revision ID: 0002
Revises: 0001
"""

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None

CONSTRAINT = op.f("ck_questions_question_type")


def upgrade() -> None:
    op.add_column(
        "playlists", sa.Column("is_timed", sa.Boolean(), server_default=sa.false(), nullable=False)
    )
    op.add_column(
        "playlists", sa.Column("timer_seconds", sa.Integer(), server_default="60", nullable=False)
    )
    op.create_check_constraint(
        op.f("ck_playlists_timer_seconds"), "playlists", "timer_seconds BETWEEN 5 AND 600"
    )
    op.drop_constraint(CONSTRAINT, "questions", type_="check")
    op.create_check_constraint(
        CONSTRAINT,
        "questions",
        "question_type IN ('single_choice', 'multiple_choice', 'ordering', 'would_you_rather')",
    )


def downgrade() -> None:
    op.execute("DELETE FROM questions WHERE question_type = 'would_you_rather'")
    op.drop_constraint(CONSTRAINT, "questions", type_="check")
    op.create_check_constraint(
        CONSTRAINT,
        "questions",
        "question_type IN ('single_choice', 'multiple_choice', 'ordering')",
    )
    op.drop_constraint(op.f("ck_playlists_timer_seconds"), "playlists", type_="check")
    op.drop_column("playlists", "timer_seconds")
    op.drop_column("playlists", "is_timed")

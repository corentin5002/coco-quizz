from pydantic import BaseModel


class PlaylistSummary(BaseModel):
    id: int
    title: str
    question_count: int
    # Null in manual mode.
    timer_seconds: int | None

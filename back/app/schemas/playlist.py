from pydantic import BaseModel


class PlaylistSummary(BaseModel):
    id: int
    title: str
    description: str | None
    question_count: int

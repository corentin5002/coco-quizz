"""Turn database rows into the questions of a live game."""

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.game.engine import GameOption, GameQuestion
from app.models import Playlist, PlaylistQuestion, Question, QuestionType
from app.services.media import find_media, media_kind


def load_questions(session: Session, playlist_id: int) -> list[GameQuestion] | None:
    playlist = session.scalar(
        select(Playlist)
        .where(Playlist.id == playlist_id)
        .options(
            selectinload(Playlist.entries)
            .joinedload(PlaylistQuestion.question)
            .selectinload(Question.options)
        )
    )
    if playlist is None:
        return None
    return [_to_game_question(entry.question) for entry in playlist.entries]


def _to_game_question(question: Question) -> GameQuestion:
    path = find_media(question.media_file_id) if question.media_file_id else None
    kind = media_kind(path) if path else None
    return GameQuestion(
        prompt=question.prompt,
        question_type=QuestionType(question.question_type),
        options=[
            GameOption(label=o.label, is_correct=o.is_correct, detail=o.detail)
            for o in question.options
        ],
        media_kind=kind,
        media_url=f"/api/media/{question.media_file_id}" if kind else None,
    )

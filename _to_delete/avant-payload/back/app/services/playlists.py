"""Playlists that can be played: the built-in ones, then those written in Directus."""

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.game.engine import GameOption, GamePlaylist, GameQuestion
from app.models import Playlist, PlaylistQuestion, Question, QuestionType
from app.schemas.playlist import PlaylistSummary
from app.services.builtin_playlist import build_builtin_playlists
from app.services.media import find_media, media_kind


def list_playlists(session: Session) -> list[PlaylistSummary]:
    question_count = func.count(PlaylistQuestion.id)
    rows = session.execute(
        select(Playlist, question_count)
        .join(Playlist.entries)
        .group_by(Playlist.id)
        .order_by(Playlist.title)
    )
    return [
        *(
            PlaylistSummary(
                id=playlist.id,
                title=playlist.title,
                question_count=len(playlist.questions),
                timer_seconds=playlist.timer_seconds,
            )
            for playlist in build_builtin_playlists()
        ),
        *(
            PlaylistSummary(
                id=playlist.id,
                title=playlist.title,
                question_count=count,
                timer_seconds=_timer_seconds(playlist),
            )
            for playlist, count in rows
        ),
    ]


def load_playlist(session: Session, playlist_id: int) -> GamePlaylist | None:
    for builtin in build_builtin_playlists():
        if builtin.id == playlist_id:
            return builtin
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
    return GamePlaylist(
        id=playlist.id,
        title=playlist.title,
        questions=[_to_game_question(entry.question) for entry in playlist.entries],
        timer_seconds=_timer_seconds(playlist),
    )


def _timer_seconds(playlist: Playlist) -> int | None:
    return playlist.timer_seconds if playlist.is_timed else None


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

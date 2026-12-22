from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from fastapi.concurrency import run_in_threadpool
from sqlalchemy.orm import Session

from app.database import get_session
from app.game.engine import Player
from app.game.room import Room, registry
from app.schemas.game import GameCreate, GameSummary, PlayerCreate, PlayerSession
from app.services.question_loader import load_questions

router = APIRouter(prefix="/api/games", tags=["games"])

# These endpoints are async on purpose: live games may only be touched from the event loop.


async def get_room(code: str) -> Room:
    room = registry.get(code)
    if room is None:
        raise HTTPException(404, "Aucune partie avec ce code.")
    return room


def _session_for(room: Room, player: Player) -> PlayerSession:
    return PlayerSession(code=room.game.code, player_id=player.id, token=player.token)


@router.post("", status_code=201)
async def create_game(
    body: GameCreate, session: Annotated[Session, Depends(get_session)]
) -> PlayerSession:
    questions = await run_in_threadpool(load_questions, session, body.playlist_id)
    if questions is None:
        raise HTTPException(404, "Cette playlist n'existe pas.")
    room = registry.create(
        questions, body.host_name, host_plays=body.host_plays, shuffle=body.shuffle
    )
    return _session_for(room, room.game.host)


@router.get("/{code}")
async def get_game(room: Annotated[Room, Depends(get_room)]) -> GameSummary:
    game = room.game
    return GameSummary(code=game.code, phase=game.phase, player_count=len(game.players))


@router.post("/{code}/players", status_code=201)
async def join_game(
    body: PlayerCreate, room: Annotated[Room, Depends(get_room)]
) -> PlayerSession:
    player = room.game.add_player(body.name)
    room.broadcast()
    return _session_for(room, player)

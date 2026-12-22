from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException

from app.game.engine import Player
from app.game.room import Room, registry
from app.schemas.game import GameCreate, GameSummary, PlayerCreate, PlayerSession, PlaylistChoice

# Called by the interface server only, never by a browser: see interface/src/game/gameService.ts.
router = APIRouter(prefix="/games", tags=["games"])

# These endpoints are async on purpose: live games may only be touched from the event loop.


async def get_room(code: str) -> Room:
    room = registry.get(code)
    if room is None:
        raise HTTPException(404, "Aucune partie avec ce code.")
    return room


def _session_for(room: Room, player: Player) -> PlayerSession:
    return PlayerSession(code=room.game.code, player_id=player.id, token=player.token)


@router.post("", status_code=201)
async def create_game(body: GameCreate) -> PlayerSession:
    room = registry.create(body.host_name, host_plays=body.host_plays)
    return _session_for(room, room.game.host)


@router.get("/{code}")
async def get_game(room: Annotated[Room, Depends(get_room)]) -> GameSummary:
    game = room.game
    return GameSummary(
        code=game.code,
        phase=game.phase,
        host_name=game.host.name,
        player_count=len(game.players),
    )


@router.post("/{code}/players", status_code=201)
async def join_game(
    body: PlayerCreate, room: Annotated[Room, Depends(get_room)]
) -> PlayerSession:
    player = room.game.add_player(body.name)
    room.broadcast()
    return _session_for(room, player)


@router.put("/{code}/playlist", status_code=204)
async def choose_playlist(
    body: PlaylistChoice, room: Annotated[Room, Depends(get_room)]
) -> None:
    """The interface owns the questions and sends them whole: no database here."""
    player = room.game.find_player(body.token)
    if player is None:
        raise HTTPException(403, "Tu ne fais pas partie de cette partie.")
    room.game.select_playlist(player, body.playlist.to_game(), shuffle=body.shuffle)
    room.broadcast()

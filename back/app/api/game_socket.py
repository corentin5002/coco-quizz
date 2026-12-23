import asyncio

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import ValidationError

from app.game.engine import GameError, Player
from app.game.protocol import (
    AdvanceCommand,
    AnswerCommand,
    Command,
    JoinCommand,
    ReadyCommand,
    ShuffleCommand,
    TimerCommand,
    command_adapter,
)
from app.game.room import Connection, Room, registry

router = APIRouter()

JOIN_TIMEOUT_SECONDS = 10
# Application close code: unknown game or token. The front must not try to reconnect.
CLOSE_REJECTED = 4404


@router.websocket("/games/{code}/ws")
async def game_socket(websocket: WebSocket, code: str) -> None:
    await websocket.accept()
    room = registry.get(code)
    try:
        player = await _authenticate(websocket, room)
    except WebSocketDisconnect:
        return
    if room is None or player is None:
        await websocket.close(CLOSE_REJECTED)
        return

    connection = Connection(websocket, player)
    room.connect(connection)
    sender = asyncio.create_task(connection.send_updates(room))
    try:
        await _receive_commands(websocket, room, connection)
    except WebSocketDisconnect:
        pass
    finally:
        # No await here: the cleanup must be complete even if this handler is being cancelled.
        sender.cancel()
        room.disconnect(connection)


async def _authenticate(websocket: WebSocket, room: Room | None) -> Player | None:
    """The token comes in the first message, not in the URL: URLs get logged and shared."""
    try:
        async with asyncio.timeout(JOIN_TIMEOUT_SECONDS):
            command = JoinCommand.model_validate_json(await websocket.receive_text())
    except (TimeoutError, ValidationError):
        return None
    return room.game.find_player(command.token) if room else None


async def _receive_commands(websocket: WebSocket, room: Room, connection: Connection) -> None:
    while True:
        text = await websocket.receive_text()
        try:
            _run_command(command_adapter.validate_json(text), room, connection.player)
        except ValidationError:
            connection.notify("Message invalide.")
        except GameError as error:
            connection.notify(str(error))
        else:
            room.broadcast()


def _run_command(command: Command, room: Room, player: Player) -> None:
    game = room.game
    match command:
        case ReadyCommand(is_ready=is_ready):
            game.set_ready(player, is_ready)
        case TimerCommand(is_timed=is_timed, seconds=seconds):
            game.set_timer(player, is_timed=is_timed, seconds=seconds)
        case ShuffleCommand(is_shuffled=is_shuffled):
            game.set_shuffled(player, is_shuffled)
        case AnswerCommand(step=step, option_ids=option_ids):
            game.answer(player, option_ids, step)
        case AdvanceCommand(step=step):
            room.advance(player, step)

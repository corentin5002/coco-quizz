"""Live games and their connected players, kept in the memory of a single process."""

import asyncio
import secrets
import time

from fastapi import WebSocket, WebSocketDisconnect

from app.game.engine import Game, GameError, Player
from app.game.protocol import ErrorMessage, build_state

# No I, L or O: the code is read aloud or typed from another screen.
CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ"
CODE_LENGTH = 4
MAX_GAMES = 200
IDLE_SECONDS = 6 * 3600


class Connection:
    """One open socket. A player may have several (two tabs, phone and laptop)."""

    def __init__(self, websocket: WebSocket, player: Player) -> None:
        self.player = player
        self._websocket = websocket
        self._wake_up = asyncio.Event()
        self._errors: list[str] = []

    def notify(self, error: str | None = None) -> None:
        if error:
            self._errors.append(error)
        self._wake_up.set()

    async def send_updates(self, room: Room) -> None:
        """Always send the latest state: a slow client skips states and delays nobody."""
        while True:
            await self._wake_up.wait()
            self._wake_up.clear()
            errors, self._errors = self._errors, []
            messages = [ErrorMessage(message=error).model_dump_json() for error in errors]
            try:
                for message in (*messages, room.state_for(self.player)):
                    await self._websocket.send_text(message)
            except WebSocketDisconnect:
                return


class Room:
    def __init__(self, game: Game) -> None:
        self.game = game
        self.connections: set[Connection] = set()
        self.last_activity = time.monotonic()
        self._timer: asyncio.TimerHandle | None = None

    def state_for(self, player: Player) -> str:
        return build_state(self.game, player).model_dump_json()

    def connect(self, connection: Connection) -> None:
        self.connections.add(connection)
        connection.player.is_connected = True
        self.broadcast()

    def disconnect(self, connection: Connection) -> None:
        self.connections.discard(connection)
        player = connection.player
        player.is_connected = any(other.player is player for other in self.connections)
        self.broadcast()

    def advance(self, player: Player, step: int) -> None:
        self.game.advance(player, step)
        if self._timer:
            self._timer.cancel()
            self._timer = None
        if self.game.deadline:
            delay = self.game.deadline - time.monotonic()
            self._timer = asyncio.get_running_loop().call_later(delay, self._on_time_up)

    def _on_time_up(self) -> None:
        self.game.time_up()
        self.broadcast()

    def broadcast(self) -> None:
        self.last_activity = time.monotonic()
        for connection in self.connections:
            connection.notify()


class RoomRegistry:
    def __init__(self) -> None:
        self._rooms: dict[str, Room] = {}

    def create(self, host_name: str, *, host_plays: bool) -> Room:
        self._purge_idle()
        if len(self._rooms) >= MAX_GAMES:
            raise GameError("Trop de parties en cours, réessaie plus tard.")
        room = Room(Game(self._new_code(), host_name, host_plays=host_plays))
        self._rooms[room.game.code] = room
        return room

    def get(self, code: str) -> Room | None:
        return self._rooms.get(code.upper())

    def _new_code(self) -> str:
        while True:
            code = "".join(secrets.choice(CODE_ALPHABET) for _ in range(CODE_LENGTH))
            if code not in self._rooms:
                return code

    def _purge_idle(self) -> None:
        limit = time.monotonic() - IDLE_SECONDS
        self._rooms = {
            code: room
            for code, room in self._rooms.items()
            if room.connections or room.last_activity > limit
        }


registry = RoomRegistry()

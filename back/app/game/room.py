"""Live games and their connected players, kept in the memory of a single process."""

import asyncio
import secrets
import time

from fastapi import WebSocket, WebSocketDisconnect

from app.game.engine import Game, GameError, GameQuestion, Player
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

    def state_for(self, player: Player) -> str:
        connected_ids = {connection.player.id for connection in self.connections}
        return build_state(self.game, player, connected_ids).model_dump_json()

    def broadcast(self) -> None:
        self.last_activity = time.monotonic()
        for connection in self.connections:
            connection.notify()


class RoomRegistry:
    def __init__(self) -> None:
        self._rooms: dict[str, Room] = {}

    def create(
        self, questions: list[GameQuestion], host_name: str, *, host_plays: bool, shuffle: bool
    ) -> Room:
        self._purge_idle()
        if len(self._rooms) >= MAX_GAMES:
            raise GameError("Trop de parties en cours, réessaie plus tard.")
        room = Room(
            Game(self._new_code(), questions, host_name, host_plays=host_plays, shuffle=shuffle)
        )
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

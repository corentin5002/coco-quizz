from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.api import game_socket, games, media, playlists
from app.game.engine import GameError

app = FastAPI(title="quizz")
app.include_router(playlists.router)
app.include_router(games.router)
app.include_router(media.router)
app.include_router(game_socket.router)


@app.exception_handler(GameError)
async def handle_game_error(_: Request, error: GameError) -> JSONResponse:
    return JSONResponse({"detail": str(error)}, status_code=409)


@app.get("/api/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "ok"}

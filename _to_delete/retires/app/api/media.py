import uuid

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from app.services.media import find_media, media_kind

router = APIRouter(prefix="/api/media", tags=["media"])


@router.get("/{file_id}")
def get_media(file_id: uuid.UUID) -> FileResponse:
    path = find_media(file_id)
    if path is None or media_kind(path) is None:
        raise HTTPException(404, "Fichier introuvable.")
    return FileResponse(path, headers={"X-Content-Type-Options": "nosniff"})

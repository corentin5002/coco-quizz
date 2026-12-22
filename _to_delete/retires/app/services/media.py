"""Read the files uploaded through Directus, stored on disk as `<file id>.<extension>`."""

import mimetypes
import uuid
from pathlib import Path

from app.config import settings


def find_media(file_id: uuid.UUID) -> Path | None:
    return next(settings.media_dir.glob(f"{file_id}.*"), None)


def media_kind(path: Path) -> str | None:
    mime_type, _ = mimetypes.guess_type(path.name)
    kind = (mime_type or "").partition("/")[0]
    # An SVG opened directly can run scripts on our domain, so it is not served.
    return kind if kind in ("image", "audio") and mime_type != "image/svg+xml" else None

"""Tests run against a real PostgreSQL database, emptied each time: never use the dev one."""

import os

import pytest

os.environ["DATABASE_URL"] = os.environ.get(
    "TEST_DATABASE_URL", "postgresql+psycopg://quizz:quizz@127.0.0.1:5433/quizz_test"
)


@pytest.fixture
def client(tmp_path, monkeypatch):
    from fastapi.testclient import TestClient

    from app.config import settings
    from app.database import engine
    from app.main import app
    from app.models import Base

    monkeypatch.setattr(settings, "media_dir", tmp_path)
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    # One event loop for every request and socket, as in production.
    with TestClient(app) as test_client:
        yield test_client

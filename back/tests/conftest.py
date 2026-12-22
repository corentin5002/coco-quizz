import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture
def client():
    # One event loop for every request and socket, as in production.
    with TestClient(app) as test_client:
        yield test_client

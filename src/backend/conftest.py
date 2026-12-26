import os
import tempfile

# init_database() は接続先の全データを削除するため、import より前に必ず一時DBへ切り替える
_tmp_dir = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_dir.name}/test.db"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from database import engine  # noqa: E402
from init_db import init_database  # noqa: E402
from main import app  # noqa: E402


@pytest.fixture(scope="session")
def client():
    init_database()
    yield TestClient(app)
    engine.dispose()

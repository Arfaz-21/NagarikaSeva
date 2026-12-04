"""Shared pytest fixtures and test helpers."""

from __future__ import annotations

from datetime import date, timedelta
from io import BytesIO
from pathlib import Path
from typing import Any

import pytest
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient
from PIL import Image
from PIL.PngImagePlugin import PngInfo
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings
from app.core.database import Base, get_db
from app.core.security import hash_password
from app.db.seed import seed_sample_data
from app.main import create_app
from app.modules.auth.models import User


@pytest.fixture()
def test_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_path = tmp_path / "test.db"
    storage_dir = tmp_path / "encrypted_uploads"
    storage_dir.mkdir(parents=True, exist_ok=True)

    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_path}")
    monkeypatch.setenv("JWT_SECRET_KEY", "test-only-jwt-secret-key-at-least-32-chars")
    monkeypatch.setenv("FILE_ENCRYPTION_KEY", Fernet.generate_key().decode("ascii"))
    monkeypatch.setenv("UPLOAD_STORAGE_DIR", str(storage_dir))
    monkeypatch.setenv("MAX_UPLOAD_SIZE_BYTES", "1048576")
    monkeypatch.setenv("OCR_PROVIDER", "mock")
    monkeypatch.setenv("OCR_LOW_CONFIDENCE_THRESHOLD", "0.70")
    monkeypatch.setenv("EXPIRY_ALERT_DAYS", "30")
    monkeypatch.setenv("ENABLE_SCHEDULER", "false")
    monkeypatch.setenv("OTP_PROVIDER", "mock")
    monkeypatch.setenv("ASSISTANT_PROVIDER", "mock")
    monkeypatch.setenv("STT_PROVIDER", "mock")
    monkeypatch.setenv("TTS_PROVIDER", "mock")
    monkeypatch.setenv("EXPLAINER_PROVIDER", "mock")
    monkeypatch.setenv("INTEGRATION_MODE", "mock")

    get_settings.cache_clear()
    yield {
        "db_path": db_path,
        "storage_dir": storage_dir,
    }
    get_settings.cache_clear()


@pytest.fixture()
def db_session_factory(test_env):
    engine = create_engine(
        f"sqlite:///{test_env['db_path']}",
        connect_args={"check_same_thread": False},
        future=True,
    )
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(
        bind=engine, autoflush=False, autocommit=False, expire_on_commit=False
    )
    with TestingSessionLocal() as db:
        seed_sample_data(db)
    yield TestingSessionLocal
    engine.dispose()


@pytest.fixture()
def client(test_env, db_session_factory):
    app = create_app(init_db_on_startup=False)

    def _override_get_db():
        db = db_session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as c:
        yield c


def make_png_bytes(
    width: int = 200,
    height: int = 120,
    color: tuple[int, int, int] = (240, 240, 240),
    metadata: dict[str, str] | None = None,
) -> bytes:
    img = Image.new("RGB", (width, height), color=color)
    pnginfo = PngInfo()
    if metadata:
        for k, v in metadata.items():
            pnginfo.add_text(k, v)
    buf = BytesIO()
    img.save(buf, format="PNG", pnginfo=pnginfo)
    return buf.getvalue()


def make_pdf_bytes(text: str = "Dummy prototype certificate") -> bytes:
    return f"%PDF-1.4\n% {text}\n%%EOF\n".encode("ascii")


def register_and_login(
    client: TestClient,
    email: str,
    password: str = "StrongPass123!",
    full_name: str = "Test Citizen",
    dob: date | None = None,
) -> tuple[str, dict[str, Any]]:
    dob_val = dob or (date.today() - timedelta(days=21 * 365))
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": password,
            "full_name": full_name,
            "date_of_birth": dob_val.isoformat(),
        },
    )
    assert reg.status_code == 201, reg.text
    login = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert login.status_code == 200, login.text
    data = login.json()
    return data["access_token"], data["user"]


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def create_admin_and_login(
    client: TestClient,
    db_session_factory,
    email: str = "admin@example.org",
    password: str = "AdminPass123!",
) -> tuple[str, dict[str, Any]]:
    with db_session_factory() as db:
        admin = User(
            email=email,
            password_hash=hash_password(password),
            full_name="Platform Admin",
            date_of_birth=date(1990, 1, 1),
            role="admin",
        )
        db.add(admin)
        db.commit()
    login = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert login.status_code == 200, login.text
    data = login.json()
    return data["access_token"], data["user"]

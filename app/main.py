"""FastAPI modular monolith application entrypoint."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI, Request

from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.core.logging_utils import configure_logging
from app.core.scheduler import DailyScheduler
from app.db import base as _db_models  # noqa: F401
from app.db.seed import seed_sample_data
from app.modules.admin.router import router as admin_router
from app.modules.applications.router import router as applications_router
from app.modules.assistant.router import router as assistant_router
from app.modules.auth.router import router as auth_router
from app.modules.certificates.router import router as certificates_router
from app.modules.consent.router import router as consent_router
from app.modules.documents.router import router as documents_router
from app.modules.eligibility.router import eligibility_router
from app.modules.form_fill.router import router as form_fill_router
from app.modules.integrations.router import router as integrations_router
from app.modules.notifications.router import router as notifications_router
from app.modules.scholarships.router import router as scholarships_router
from app.modules.schemes.router import router as schemes_router
from app.modules.users.router import router as users_router


def create_app(init_db_on_startup: bool = True) -> FastAPI:
    """Create and configure the modular FastAPI application."""
    settings = get_settings()
    scheduler = DailyScheduler()

    @asynccontextmanager
    async def _lifespan(_app: FastAPI):
        configure_logging()
        if init_db_on_startup:
            Base.metadata.create_all(bind=engine)
            with SessionLocal() as db:
                seed_sample_data(db)
        scheduler.start()
        try:
            yield
        finally:
            await scheduler.stop()

    app = FastAPI(
        title=settings.app_name,
        version="0.2.0",
        description=(
            "Modular prototype backend for AI-powered citizen services. "
            "Deterministic 3-state JSON eligibility rules, privacy-first Aadhaar masking, "
            "background OCR & daily expiry jobs, bilingual assistant, and mock adapters."
        ),
        lifespan=_lifespan,
    )

    @app.middleware("http")
    async def _security_headers_middleware(request: Request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        path = request.url.path
        if path.startswith(f"{settings.api_v1_prefix}/auth") or path.startswith(
            f"{settings.api_v1_prefix}/documents"
        ):
            response.headers.setdefault("Cache-Control", "no-store")
        return response

    api_v1 = APIRouter(prefix=settings.api_v1_prefix)

    @api_v1.get("/health", tags=["health"])
    def health_check() -> dict[str, str]:
        return {
            "status": "ok",
            "mode": settings.integration_mode,
            "ocr_provider": settings.ocr_provider,
            "assistant_provider": settings.assistant_provider,
        }

    api_v1.include_router(auth_router)
    api_v1.include_router(users_router)
    api_v1.include_router(consent_router)
    api_v1.include_router(documents_router)
    api_v1.include_router(scholarships_router)
    api_v1.include_router(certificates_router)
    api_v1.include_router(schemes_router)
    api_v1.include_router(eligibility_router)
    api_v1.include_router(form_fill_router)
    api_v1.include_router(assistant_router)
    api_v1.include_router(notifications_router)
    api_v1.include_router(applications_router)
    api_v1.include_router(integrations_router)
    api_v1.include_router(admin_router)

    app.include_router(api_v1)
    return app


app = create_app()

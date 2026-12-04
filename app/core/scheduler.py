"""Lightweight in-process periodic scheduler for daily document expiry checks."""

from __future__ import annotations

import asyncio
import contextlib
import logging

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.modules.notifications.service import run_daily_expiry_check

logger = logging.getLogger(__name__)


async def _expiry_loop(interval_seconds: int) -> None:
    while True:
        try:
            with SessionLocal() as db:
                result = run_daily_expiry_check(db)
                logger.info(
                    "Daily expiry check complete: checked=%d created=%d",
                    result.checked_documents,
                    result.notifications_created,
                )
        except Exception:  # noqa: BLE001
            logger.exception("Error during scheduled daily expiry check.")
        await asyncio.sleep(interval_seconds)


class DailyScheduler:
    """Lifespan-managed asyncio background scheduler."""

    def __init__(self) -> None:
        self._task: asyncio.Task[None] | None = None

    def start(self) -> None:
        settings = get_settings()
        if not settings.enable_scheduler or self._task is not None:
            return
        self._task = asyncio.create_task(
            _expiry_loop(settings.expiry_check_interval_seconds)
        )

    async def stop(self) -> None:
        if self._task is None:
            return
        self._task.cancel()
        with contextlib.suppress(asyncio.CancelledError):
            await self._task
        self._task = None

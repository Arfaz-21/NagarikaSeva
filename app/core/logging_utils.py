"""Privacy-preserving logging utilities that scrub full Aadhaar numbers and tokens."""

from __future__ import annotations

import logging
import re
from typing import Any

# Matches 12-digit Aadhaar-style numbers with optional spaces or hyphens
_AADHAAR_REGEX = re.compile(r"(?<!\d)(\d{4})[\s-]?(\d{4})[\s-]?(\d{4})(?!\d)")
_BEARER_REGEX = re.compile(r"(Bearer\s+)[A-Za-z0-9\-_=]+\.[A-Za-z0-9\-_=]+\.[A-Za-z0-9\-_=]+", re.IGNORECASE)
_API_KEY_QUERY_REGEX = re.compile(r"([?&]key=)[^&\s]+", re.IGNORECASE)


def redact_aadhaar_text(text: str) -> str:
    """Replace any 12-digit Aadhaar-like sequence with XXXX-XXXX-<last4> and scrub tokens."""
    if not text:
        return text
    cleaned = _AADHAAR_REGEX.sub(r"XXXX-XXXX-\3", text)
    cleaned = _BEARER_REGEX.sub(r"\1[REDACTED]", cleaned)
    cleaned = _API_KEY_QUERY_REGEX.sub(r"\1[REDACTED]", cleaned)
    return cleaned


def _scrub_arg(value: Any) -> Any:
    if isinstance(value, str):
        return redact_aadhaar_text(value)
    if isinstance(value, dict):
        return {k: _scrub_arg(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_scrub_arg(v) for v in value]
    if isinstance(value, tuple):
        return tuple(_scrub_arg(v) for v in value)
    return value


class AadhaarRedactingFilter(logging.Filter):
    """Logging filter ensuring full Aadhaar numbers and bearer tokens never reach logs."""

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = redact_aadhaar_text(record.msg)
        if record.args:
            record.args = _scrub_arg(record.args)
        if isinstance(record.exc_text, str):
            record.exc_text = redact_aadhaar_text(record.exc_text)
        return True


def configure_logging() -> None:
    """Configure root and uvicorn loggers with the Aadhaar/secret redacting filter."""
    root = logging.getLogger()
    if not root.handlers:
        handler = logging.StreamHandler()
        formatter = logging.Formatter(
            "%(asctime)s [%(levelname)s] %(name)s: %(message)s"
        )
        handler.setFormatter(formatter)
        root.addHandler(handler)
    root.setLevel(logging.INFO)
    redactor = AadhaarRedactingFilter()

    for logger_name in ("", "uvicorn", "uvicorn.error", "uvicorn.access"):
        target_logger = logging.getLogger(logger_name)
        if not any(isinstance(f, AadhaarRedactingFilter) for f in target_logger.filters):
            target_logger.addFilter(redactor)
        for handler in target_logger.handlers:
            if not any(isinstance(f, AadhaarRedactingFilter) for f in handler.filters):
                handler.addFilter(redactor)

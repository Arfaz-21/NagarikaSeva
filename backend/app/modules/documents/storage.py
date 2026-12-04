"""Validated, encrypted local file storage for uploaded citizen documents."""

from __future__ import annotations

import re
import uuid
import warnings
from io import BytesIO
from pathlib import Path

from fastapi import HTTPException, UploadFile, status
from PIL import Image, UnidentifiedImageError

from app.core.config import get_settings
from app.core.security import FileEncryptor
from app.modules.documents.masking import MAX_IMAGE_PIXELS

ALLOWED_EXTENSIONS_BY_MIME: dict[str, set[str]] = {
    "image/png": {".png"},
    "image/jpeg": {".jpg", ".jpeg"},
    "application/pdf": {".pdf"},
}

_SAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._-]+")


class FileValidationError(HTTPException):
    """Raised when uploaded file fails type or size validation."""

    def __init__(self, status_code: int, detail: str) -> None:
        super().__init__(status_code=status_code, detail=detail)


def sanitize_filename(filename: str | None) -> str:
    """Strip path components and unsafe header characters from an uploaded filename."""
    base = Path(filename or "document").name
    cleaned = _SAFE_FILENAME_RE.sub("_", base).lstrip(".")
    if not cleaned:
        return "document"
    return cleaned[:255]


async def read_upload_bounded(file: UploadFile, max_bytes: int | None = None) -> bytes:
    """Read an UploadFile in chunks, aborting early before exceeding max_bytes."""
    limit = max_bytes if max_bytes is not None else get_settings().max_upload_size_bytes
    chunks: list[bytes] = []
    total = 0
    chunk_size = 64 * 1024

    while True:
        chunk = await file.read(chunk_size)
        if not chunk:
            break
        total += len(chunk)
        if total > limit:
            raise FileValidationError(
                status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                f"File exceeds maximum allowed size of {limit} bytes.",
            )
        chunks.append(chunk)

    return b"".join(chunks)


def detect_mime_from_magic_bytes(data: bytes) -> str | None:
    """Detect supported MIME type strictly from file header magic bytes."""
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data.startswith(b"%PDF-"):
        return "application/pdf"
    return None


def _verify_image_structure(raw_bytes: bytes) -> None:
    prev_limit = Image.MAX_IMAGE_PIXELS
    Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(BytesIO(raw_bytes)) as img:
                img.verify()
    except (Image.DecompressionBombError, Image.DecompressionBombWarning) as exc:
        raise FileValidationError(
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            "Image dimensions exceed safe processing limits.",
        ) from exc
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise FileValidationError(
            status.HTTP_400_BAD_REQUEST,
            "Uploaded file is not a valid PNG or JPEG image.",
        ) from exc
    finally:
        Image.MAX_IMAGE_PIXELS = prev_limit


def validate_uploaded_file(
    raw_bytes: bytes,
    filename: str,
    declared_content_type: str | None = None,
) -> str:
    """Validate file size, magic bytes, extension, and image structure."""
    settings = get_settings()
    if not raw_bytes:
        raise FileValidationError(
            status.HTTP_400_BAD_REQUEST, "Uploaded file is empty."
        )
    if len(raw_bytes) > settings.max_upload_size_bytes:
        raise FileValidationError(
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            f"File exceeds maximum allowed size of {settings.max_upload_size_bytes} bytes.",
        )

    detected_mime = detect_mime_from_magic_bytes(raw_bytes)
    if detected_mime is None:
        raise FileValidationError(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            "Unsupported file type. Allowed formats: PNG, JPEG, PDF.",
        )

    ext = Path(filename or "").suffix.lower()
    allowed_exts = ALLOWED_EXTENSIONS_BY_MIME[detected_mime]
    if ext not in allowed_exts:
        raise FileValidationError(
            status.HTTP_400_BAD_REQUEST,
            f"File extension '{ext}' does not match detected file content ({detected_mime}).",
        )

    if declared_content_type and declared_content_type != "application/octet-stream":
        normalized = declared_content_type.split(";")[0].strip().lower()
        if normalized == "image/jpg":
            normalized = "image/jpeg"
        if normalized not in ALLOWED_EXTENSIONS_BY_MIME or normalized != detected_mime:
            raise FileValidationError(
                status.HTTP_400_BAD_REQUEST,
                f"Declared content-type '{declared_content_type}' does not match file content.",
            )

    if detected_mime in {"image/png", "image/jpeg"}:
        _verify_image_structure(raw_bytes)

    return detected_mime


def save_encrypted_file(user_id: str, payload: bytes) -> str:
    """Encrypt bytes with Fernet and write to user-scoped encrypted storage."""
    settings = get_settings()
    storage_dir = Path(settings.upload_storage_dir) / user_id
    storage_dir.mkdir(parents=True, exist_ok=True)

    target_path = storage_dir / f"{uuid.uuid4().hex}.enc"
    encryptor = FileEncryptor()
    ciphertext = encryptor.encrypt(payload)
    target_path.write_bytes(ciphertext)
    return str(target_path)


def read_encrypted_file(encrypted_path: str) -> bytes:
    """Read and decrypt a stored document file."""
    path = Path(encrypted_path)
    if not path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Encrypted document file not found.",
        )
    encryptor = FileEncryptor()
    return encryptor.decrypt(path.read_bytes())


def delete_encrypted_file(encrypted_path: str) -> bool:
    """Delete an encrypted file from disk if it exists."""
    path = Path(encrypted_path)
    if path.exists() and path.is_file():
        path.unlink(missing_ok=True)
        return True
    return False

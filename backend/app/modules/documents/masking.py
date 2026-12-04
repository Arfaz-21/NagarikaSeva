"""Aadhaar image masking and PII redaction utilities.

Guarantees:
- Never stores or logs a full 12-digit Aadhaar number.
- Masks Aadhaar digits on image bytes BEFORE saving to encrypted storage.
- Fails closed (raises MaskingError) if masking or post-mask verification fails.
"""

from __future__ import annotations

import re
import warnings
from dataclasses import dataclass
from io import BytesIO
from typing import TYPE_CHECKING, Any

from PIL import Image, ImageDraw, UnidentifiedImageError

if TYPE_CHECKING:
    from app.modules.documents.ocr import OCRProvider

MAX_IMAGE_PIXELS = 25_000_000
_FULL_AADHAAR_RE = re.compile(r"(?<!\d)(\d{4})[\s-]?(\d{4})[\s-]?(\d{4})(?!\d)")
_FORBIDDEN_AADHAAR_KEYS = {"aadhaar", "aadhaar_number", "full_aadhaar", "uid"}


class MaskingError(Exception):
    """Raised when Aadhaar masking cannot be completed or verified."""


@dataclass
class AadhaarMaskPlan:
    success: bool
    last4: str | None = None
    mask_boxes: list[tuple[int, int, int, int]] | None = None
    error: str | None = None


def _is_12_digit_int(value: Any) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and 10**11 <= abs(value) < 10**12


def contains_full_aadhaar(text: str) -> bool:
    """Return True if text contains an unmasked 12-digit Aadhaar-like number."""
    return bool(_FULL_AADHAAR_RE.search(text or ""))


def assert_no_full_aadhaar(obj: Any) -> None:
    """Recursively reject any forbidden Aadhaar key, 12-digit string, or 12-digit int."""
    if isinstance(obj, dict):
        for k, v in obj.items():
            if str(k).lower() in _FORBIDDEN_AADHAAR_KEYS:
                raise ValueError("Full Aadhaar numbers are strictly prohibited.")
            assert_no_full_aadhaar(v)
    elif isinstance(obj, list):
        for item in obj:
            assert_no_full_aadhaar(item)
    elif isinstance(obj, str):
        if contains_full_aadhaar(obj):
            raise ValueError("Input must not contain a full 12-digit Aadhaar number.")
    elif _is_12_digit_int(obj):
        raise ValueError("Input must not contain a full 12-digit Aadhaar number.")


def extract_aadhaar_last4(text: str) -> str | None:
    """Extract only the last 4 digits of a 12-digit Aadhaar sequence if present."""
    match = _FULL_AADHAAR_RE.search(text or "")
    if not match:
        return None
    return match.group(3)


def redact_aadhaar_string(text: str) -> str:
    """Replace full 12-digit Aadhaar numbers with XXXX-XXXX-<last4>."""
    return _FULL_AADHAAR_RE.sub(r"XXXX-XXXX-\3", text or "")


def _redact_item(value: Any) -> Any:
    if isinstance(value, str):
        return redact_aadhaar_string(value)
    if _is_12_digit_int(value):
        return f"XXXX-XXXX-{str(abs(value))[-4:]}"
    if isinstance(value, dict):
        return redact_aadhaar_in_dict(value)
    if isinstance(value, list):
        return [_redact_item(item) for item in value]
    return value


def redact_aadhaar_in_dict(data: dict[str, Any]) -> dict[str, Any]:
    """Scrub any full Aadhaar numbers or forbidden Aadhaar keys from a dictionary."""
    cleaned: dict[str, Any] = {}
    for key, value in data.items():
        if str(key).lower() in _FORBIDDEN_AADHAAR_KEYS:
            if isinstance(value, str):
                last4 = extract_aadhaar_last4(value)
                if last4:
                    cleaned["aadhaar_last4"] = last4
                    cleaned["masked_aadhaar"] = f"XXXX-XXXX-{last4}"
            elif _is_12_digit_int(value):
                last4 = str(abs(value))[-4:]
                cleaned["aadhaar_last4"] = last4
                cleaned["masked_aadhaar"] = f"XXXX-XXXX-{last4}"
            continue
        cleaned[key] = _redact_item(value)
    return cleaned


def mask_aadhaar_image(
    raw_bytes: bytes,
    content_type: str,
    ocr_provider: OCRProvider,
) -> tuple[bytes, str]:
    """Mask first 8 digits of Aadhaar on an image in memory and verify masking.

    Returns (masked_image_bytes, aadhaar_last4).
    Raises MaskingError if masking cannot be performed or verified.
    """
    if content_type not in {"image/png", "image/jpeg"}:
        raise MaskingError(
            "Aadhaar documents must be PNG or JPEG images so visual masking can be verified."
        )

    try:
        prev_limit = Image.MAX_IMAGE_PIXELS
        Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS
        try:
            with warnings.catch_warnings():
                warnings.simplefilter("error", Image.DecompressionBombWarning)
                with Image.open(BytesIO(raw_bytes)) as img:
                    img.verify()
                with Image.open(BytesIO(raw_bytes)) as img:
                    rgb_img = img.convert("RGB")
        finally:
            Image.MAX_IMAGE_PIXELS = prev_limit
    except (UnidentifiedImageError, Image.DecompressionBombError, Image.DecompressionBombWarning, OSError, ValueError) as exc:
        raise MaskingError("Invalid, oversized, or corrupted Aadhaar image.") from exc

    plan = ocr_provider.detect_aadhaar_for_masking(raw_bytes)
    if not plan.success:
        raise MaskingError(plan.error or "Aadhaar masking plan failed.")
    if not plan.last4 or not re.fullmatch(r"\d{4}", plan.last4):
        raise MaskingError("Could not extract valid last 4 digits during Aadhaar masking.")
    if not plan.mask_boxes:
        raise MaskingError("No Aadhaar masking region was identified.")

    width, height = rgb_img.size
    draw = ImageDraw.Draw(rgb_img)
    drawn_any = False
    for box in plan.mask_boxes:
        x0, y0, x1, y1 = box
        x0 = max(0, min(x0, width - 1))
        y0 = max(0, min(y0, height - 1))
        x1 = max(x0 + 1, min(x1, width))
        y1 = max(y0 + 1, min(y1, height))
        if x1 > x0 and y1 > y0:
            draw.rectangle([x0, y0, x1, y1], fill=(0, 0, 0))
            drawn_any = True

    if not drawn_any:
        raise MaskingError("Aadhaar mask region had zero effective area.")

    # Serialize WITHOUT original metadata/tEXt/EXIF chunks so unmasked hints are stripped
    out_buf = BytesIO()
    fmt = "PNG" if content_type == "image/png" else "JPEG"
    rgb_img.save(out_buf, format=fmt)
    masked_bytes = out_buf.getvalue()

    if not ocr_provider.verify_aadhaar_masked(masked_bytes, plan.mask_boxes):
        raise MaskingError(
            "Post-masking verification failed; unmasked Aadhaar content may remain."
        )

    return masked_bytes, plan.last4

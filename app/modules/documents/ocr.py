"""OCR provider interface and Mock / Tesseract / PaddleOCR implementations."""

from __future__ import annotations

import json
import re
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import date, timedelta
from io import BytesIO
from typing import Any

from PIL import Image, UnidentifiedImageError

from app.core.config import get_settings
from app.modules.documents.masking import (
    AadhaarMaskPlan,
    contains_full_aadhaar,
    extract_aadhaar_last4,
    redact_aadhaar_in_dict,
)


@dataclass
class OCRExtractionResult:
    fields: dict[str, Any] = field(default_factory=dict)
    field_confidences: dict[str, float] = field(default_factory=dict)
    overall_confidence: float = 0.0
    issue_date: date | None = None
    expiry_date: date | None = None


class OCRProvider(ABC):
    """Abstract OCR provider interface."""

    provider_name: str

    @abstractmethod
    def extract_with_confidence(
        self, raw_bytes: bytes, document_type: str, content_type: str
    ) -> OCRExtractionResult:
        """Extract candidate fields, per-field confidence scores, and dates."""

    def extract_fields(
        self, raw_bytes: bytes, document_type: str, content_type: str
    ) -> dict[str, Any]:
        """Convenience wrapper returning extracted fields dictionary."""
        return self.extract_with_confidence(raw_bytes, document_type, content_type).fields

    @abstractmethod
    def detect_aadhaar_for_masking(self, raw_bytes: bytes) -> AadhaarMaskPlan:
        """Locate Aadhaar number regions to mask and return last 4 digits."""

    @abstractmethod
    def verify_aadhaar_masked(
        self, masked_bytes: bytes, expected_boxes: list[tuple[int, int, int, int]]
    ) -> bool:
        """Verify that masked image contains no unmasked 12-digit Aadhaar."""


class MockOCRProvider(OCRProvider):
    """Offline mock OCR provider requiring zero external binaries or API keys."""

    provider_name = "mock"

    def _read_image_meta(self, raw_bytes: bytes) -> tuple[tuple[int, int], dict[str, Any]]:
        try:
            with Image.open(BytesIO(raw_bytes)) as img:
                return img.size, dict(img.info)
        except (UnidentifiedImageError, OSError, ValueError):
            return (0, 0), {}

    def detect_aadhaar_for_masking(self, raw_bytes: bytes) -> AadhaarMaskPlan:
        size, info = self._read_image_meta(raw_bytes)
        w, h = size
        if w <= 0 or h <= 0:
            return AadhaarMaskPlan(success=False, error="Unreadable image for Aadhaar masking.")

        if str(info.get("mock_mask_fail", "")).lower() == "true":
            return AadhaarMaskPlan(
                success=False,
                error="Aadhaar masking failed; please upload a clearer Aadhaar image again.",
            )

        mock_aadhaar = str(info.get("mock_aadhaar", "")).strip()
        if mock_aadhaar:
            last4 = extract_aadhaar_last4(mock_aadhaar)
            if not last4:
                return AadhaarMaskPlan(
                    success=False,
                    error="Detected invalid Aadhaar pattern during masking.",
                )
        else:
            last4 = "0000"

        box = (
            max(0, int(w * 0.05)),
            max(0, int(h * 0.35)),
            max(1, int(w * 0.75)),
            max(1, int(h * 0.85)),
        )
        return AadhaarMaskPlan(success=True, last4=last4, mask_boxes=[box])

    def verify_aadhaar_masked(
        self, masked_bytes: bytes, expected_boxes: list[tuple[int, int, int, int]]
    ) -> bool:
        size, info = self._read_image_meta(masked_bytes)
        if size[0] <= 0 or size[1] <= 0:
            return False
        if "mock_aadhaar" in info:
            return False

        try:
            with Image.open(BytesIO(masked_bytes)) as img:
                rgb = img.convert("RGB")
                for x0, y0, x1, y1 in expected_boxes:
                    cx = min(rgb.width - 1, max(0, (x0 + x1) // 2))
                    cy = min(rgb.height - 1, max(0, (y0 + y1) // 2))
                    r, g, b = rgb.getpixel((cx, cy))
                    if r > 20 or g > 20 or b > 20:
                        return False
        except (OSError, ValueError):
            return False
        return True

    def extract_with_confidence(
        self, raw_bytes: bytes, document_type: str, content_type: str
    ) -> OCRExtractionResult:
        info: dict[str, Any] = {}
        if content_type in {"image/png", "image/jpeg"}:
            _, info = self._read_image_meta(raw_bytes)

        low_conf = str(info.get("mock_low_confidence", "")).lower() == "true"

        if "mock_ocr_json" in info:
            try:
                parsed = json.loads(str(info["mock_ocr_json"]))
                if isinstance(parsed, dict):
                    clean = redact_aadhaar_in_dict(parsed)
                    conf_val = float(info.get("mock_confidence", 0.42 if low_conf else 0.91))
                    confs = {k: conf_val for k in clean}
                    return OCRExtractionResult(
                        fields=clean,
                        field_confidences=confs,
                        overall_confidence=conf_val,
                    )
            except (json.JSONDecodeError, ValueError):
                pass

        today = date.today()
        defaults: dict[str, tuple[dict[str, Any], date | None, date | None]] = {
            "aadhaar": (
                {
                    "aadhaar_last4": extract_aadhaar_last4(str(info.get("mock_aadhaar", ""))) or "0000",
                    "masked_aadhaar": f"XXXX-XXXX-{extract_aadhaar_last4(str(info.get('mock_aadhaar', ''))) or '0000'}",
                    "state": "Karnataka",
                },
                None,
                None,
            ),
            "income_certificate": (
                {
                    "annual_family_income": 180000,
                    "state": "Karnataka",
                    "district": "Bengaluru Urban",
                },
                today - timedelta(days=180),
                today + timedelta(days=185),
            ),
            "caste_certificate": (
                {"category": "OBC", "state": "Karnataka"},
                today - timedelta(days=365),
                None,
            ),
            "domicile_certificate": (
                {"state": "Karnataka", "district": "Bengaluru Urban"},
                today - timedelta(days=200),
                None,
            ),
            "sslc_marksheet": (
                {"education_level": "sslc", "sslc_percentage": 86.4, "percentage": 86.4},
                today - timedelta(days=730),
                None,
            ),
            "puc_marksheet": (
                {"education_level": "puc", "puc_percentage": 84.0, "percentage": 84.0},
                today - timedelta(days=365),
                None,
            ),
            "marksheet": (
                {"education_level": "undergraduate", "percentage": 82.5},
                today - timedelta(days=180),
                None,
            ),
            "sbi_passbook": (
                {"bank_name": "SBI", "account_holder_verified": True},
                None,
                None,
            ),
            "bank_passbook": (
                {"bank_name": "Canara Bank", "account_holder_verified": True},
                None,
                None,
            ),
        }

        fields_raw, issue_dt, expiry_dt = defaults.get(document_type, ({}, None, None))
        fields = redact_aadhaar_in_dict(fields_raw)
        conf_score = float(info.get("mock_confidence", 0.45 if low_conf else 0.92))
        confs = {k: conf_score for k in fields}

        if "mock_issue_date" in info:
            issue_dt = date.fromisoformat(str(info["mock_issue_date"]))
        if "mock_expiry_date" in info:
            expiry_dt = date.fromisoformat(str(info["mock_expiry_date"]))

        return OCRExtractionResult(
            fields=fields,
            field_confidences=confs,
            overall_confidence=conf_score,
            issue_date=issue_dt,
            expiry_date=expiry_dt,
        )


class TesseractOCRProvider(OCRProvider):
    """Tesseract OCR adapter using pytesseract (requires tesseract binary)."""

    provider_name = "tesseract"

    def _require_pytesseract(self):
        import pytesseract  # noqa: PLC0415

        return pytesseract

    def detect_aadhaar_for_masking(self, raw_bytes: bytes) -> AadhaarMaskPlan:
        pytesseract = self._require_pytesseract()
        from pytesseract import Output  # noqa: PLC0415

        try:
            with Image.open(BytesIO(raw_bytes)) as img:
                data = pytesseract.image_to_data(img, output_type=Output.DICT)
        except Exception as exc:  # noqa: BLE001
            return AadhaarMaskPlan(success=False, error=f"Tesseract OCR failed: {exc}")

        words = data.get("text", [])
        tokens: list[tuple[str, tuple[int, int, int, int]]] = []
        for idx, raw_word in enumerate(words):
            word = (raw_word or "").strip()
            if not word:
                continue
            x = int(data["left"][idx])
            y = int(data["top"][idx])
            w = int(data["width"][idx])
            h = int(data["height"][idx])
            tokens.append((word, (x, y, x + w, y + h)))

        # Collect ALL 12-digit tokens or 3 consecutive 4-digit token groups
        found_boxes: list[tuple[int, int, int, int]] = []
        last4_found: str | None = None
        for idx, (word, box) in enumerate(tokens):
            digits = re.sub(r"\D", "", word)
            if len(digits) == 12:
                x0, y0, x1, y1 = box
                mask_x1 = x0 + int((x1 - x0) * 0.68)
                found_boxes.append((x0, y0, mask_x1, y1))
                last4_found = digits[-4:]
            elif (
                len(digits) == 4
                and idx + 2 < len(tokens)
                and re.fullmatch(r"\d{4}", tokens[idx + 1][0])
                and re.fullmatch(r"\d{4}", tokens[idx + 2][0])
            ):
                found_boxes.extend([box, tokens[idx + 1][1]])
                last4_found = tokens[idx + 2][0]

        if found_boxes and last4_found:
            return AadhaarMaskPlan(
                success=True,
                last4=last4_found,
                mask_boxes=found_boxes,
            )

        return AadhaarMaskPlan(
            success=False,
            error="Tesseract could not detect a 12-digit Aadhaar number to mask.",
        )

    def verify_aadhaar_masked(
        self, masked_bytes: bytes, expected_boxes: list[tuple[int, int, int, int]]
    ) -> bool:
        pytesseract = self._require_pytesseract()
        try:
            with Image.open(BytesIO(masked_bytes)) as img:
                text = pytesseract.image_to_string(img)
        except Exception:  # noqa: BLE001
            return False
        return not contains_full_aadhaar(text)

    def extract_with_confidence(
        self, raw_bytes: bytes, document_type: str, content_type: str
    ) -> OCRExtractionResult:
        if content_type not in {"image/png", "image/jpeg"}:
            return OCRExtractionResult(overall_confidence=0.0)
        pytesseract = self._require_pytesseract()
        from pytesseract import Output  # noqa: PLC0415

        with Image.open(BytesIO(raw_bytes)) as img:
            data = pytesseract.image_to_data(img, output_type=Output.DICT)
            text = pytesseract.image_to_string(img)

        confs = [float(c) / 100.0 for c in data.get("conf", []) if str(c).lstrip("-").isdigit() and int(c) >= 0]
        avg_conf = round(sum(confs) / len(confs), 3) if confs else 0.0

        extracted: dict[str, Any] = {}
        if document_type == "aadhaar":
            last4 = extract_aadhaar_last4(text)
            if last4:
                extracted["aadhaar_last4"] = last4
                extracted["masked_aadhaar"] = f"XXXX-XXXX-{last4}"
        elif document_type == "income_certificate":
            m = re.search(r"income[^\d]*(\d[\d,]{3,})", text, re.IGNORECASE)
            if m:
                extracted["annual_family_income"] = int(m.group(1).replace(",", ""))
        elif document_type in {"marksheet", "sslc_marksheet", "puc_marksheet"}:
            m = re.search(r"(\d{2,3}(?:\.\d{1,2})?)\s*%", text)
            if m:
                pct = float(m.group(1))
                extracted["percentage"] = pct
                if document_type == "sslc_marksheet":
                    extracted["sslc_percentage"] = pct
                elif document_type == "puc_marksheet":
                    extracted["puc_percentage"] = pct

        clean = redact_aadhaar_in_dict(extracted)
        return OCRExtractionResult(
            fields=clean,
            field_confidences={k: avg_conf for k in clean},
            overall_confidence=avg_conf,
        )


class PaddleOCRProvider(OCRProvider):
    """PaddleOCR adapter (requires paddleocr optional package)."""

    provider_name = "paddleocr"

    def _get_engine(self):
        try:
            from paddleocr import PaddleOCR  # noqa: PLC0415
        except ImportError as exc:
            raise RuntimeError(
                "PaddleOCR is not installed. Install paddleocr or use OCR_PROVIDER=mock."
            ) from exc
        return PaddleOCR(use_angle_cls=True, lang="en", show_log=False)

    def detect_aadhaar_for_masking(self, raw_bytes: bytes) -> AadhaarMaskPlan:
        import numpy as np  # noqa: PLC0415

        engine = self._get_engine()
        with Image.open(BytesIO(raw_bytes)) as img:
            arr = np.array(img.convert("RGB"))
        result = engine.ocr(arr, cls=True) or []
        found_boxes: list[tuple[int, int, int, int]] = []
        last4_found: str | None = None
        for page in result:
            for line in page or []:
                points, (text, _conf) = line
                last4 = extract_aadhaar_last4(text)
                if last4:
                    xs = [int(p[0]) for p in points]
                    ys = [int(p[1]) for p in points]
                    x0, x1 = min(xs), max(xs)
                    y0, y1 = min(ys), max(ys)
                    mask_x1 = x0 + int((x1 - x0) * 0.68)
                    found_boxes.append((x0, y0, mask_x1, y1))
                    last4_found = last4
        if found_boxes and last4_found:
            return AadhaarMaskPlan(
                success=True,
                last4=last4_found,
                mask_boxes=found_boxes,
            )
        return AadhaarMaskPlan(
            success=False,
            error="PaddleOCR could not detect a 12-digit Aadhaar number to mask.",
        )

    def verify_aadhaar_masked(
        self, masked_bytes: bytes, expected_boxes: list[tuple[int, int, int, int]]
    ) -> bool:
        import numpy as np  # noqa: PLC0415

        engine = self._get_engine()
        with Image.open(BytesIO(masked_bytes)) as img:
            arr = np.array(img.convert("RGB"))
        result = engine.ocr(arr, cls=True) or []
        for page in result:
            for line in page or []:
                _, (text, _conf) = line
                if contains_full_aadhaar(text):
                    return False
        return True

    def extract_with_confidence(
        self, raw_bytes: bytes, document_type: str, content_type: str
    ) -> OCRExtractionResult:
        if content_type not in {"image/png", "image/jpeg"}:
            return OCRExtractionResult(overall_confidence=0.0)
        import numpy as np  # noqa: PLC0415

        engine = self._get_engine()
        with Image.open(BytesIO(raw_bytes)) as img:
            arr = np.array(img.convert("RGB"))
        result = engine.ocr(arr, cls=True) or []
        lines: list[str] = []
        confs: list[float] = []
        for page in result:
            for line in page or []:
                text, conf = line[1]
                lines.append(text)
                confs.append(float(conf))
        joined = "\n".join(lines)
        avg_conf = round(sum(confs) / len(confs), 3) if confs else 0.0
        extracted: dict[str, Any] = {}
        if document_type == "aadhaar":
            last4 = extract_aadhaar_last4(joined)
            if last4:
                extracted["aadhaar_last4"] = last4
                extracted["masked_aadhaar"] = f"XXXX-XXXX-{last4}"
        clean = redact_aadhaar_in_dict(extracted)
        return OCRExtractionResult(
            fields=clean,
            field_confidences={k: avg_conf for k in clean},
            overall_confidence=avg_conf,
        )


def get_ocr_provider(provider_name: str | None = None) -> OCRProvider:
    """Instantiate configured OCR provider."""
    selected = (provider_name or get_settings().ocr_provider).lower()
    if selected == "mock":
        return MockOCRProvider()
    if selected == "tesseract":
        return TesseractOCRProvider()
    if selected == "paddleocr":
        return PaddleOCRProvider()
    raise ValueError(f"Unsupported OCR provider: {selected}")

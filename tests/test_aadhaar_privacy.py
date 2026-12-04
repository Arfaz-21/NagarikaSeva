"""Tests for Aadhaar privacy: masking before saving, last-4 only, delete-on-failure, log redaction."""

from __future__ import annotations

import logging
from io import BytesIO
from pathlib import Path

from PIL import Image

from app.core.logging_utils import AadhaarRedactingFilter, redact_aadhaar_text
from app.modules.documents.models import Document
from tests.conftest import (
    auth_headers,
    make_pdf_bytes,
    make_png_bytes,
    register_and_login,
)


def _grant_adult_consent(client, token: str):
    r = client.post(
        "/api/v1/consents",
        json={"purpose": "document_processing", "accepted_terms": True},
        headers=auth_headers(token),
    )
    assert r.status_code == 201


def test_aadhaar_masked_before_saving_and_only_last4_stored(
    client, test_env, db_session_factory
):
    token, user = register_and_login(client, "aadhaar_ok@example.com")
    _grant_adult_consent(client, token)

    # Synthetic PNG with dummy Aadhaar metadata (never persisted unmasked)
    png = make_png_bytes(
        width=200,
        height=120,
        color=(255, 255, 255),
        metadata={"mock_aadhaar": "9999 8888 4321"},
    )
    resp = client.post(
        "/api/v1/documents",
        data={"document_type": "aadhaar"},
        files={"file": ("aadhaar.png", png, "image/png")},
        headers=auth_headers(token),
    )
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["aadhaar_masked"] is True
    assert body["aadhaar_last4"] == "4321"
    assert "9999" not in str(body)
    assert "8888" not in str(body)

    # Verify DB row stores no full Aadhaar anywhere
    with db_session_factory() as db:
        doc = db.get(Document, body["id"])
        assert doc is not None
        assert doc.aadhaar_last4 == "4321"
        assert "9999" not in str(doc.extracted_fields)
        enc_path = Path(doc.encrypted_path)
        assert enc_path.exists()
        raw_disk_bytes = enc_path.read_bytes()
        # Encrypted on disk (not a raw PNG)
        assert not raw_disk_bytes.startswith(b"\x89PNG")

    # Download returns decrypted MASKED image with blackout box and stripped metadata
    dl = client.get(f"/api/v1/documents/{body['id']}/download", headers=auth_headers(token))
    assert dl.status_code == 200
    with Image.open(BytesIO(dl.content)) as masked_img:
        assert "mock_aadhaar" not in masked_img.info
        # Center of masked band should be black (0, 0, 0)
        r, g, b = masked_img.convert("RGB").getpixel((80, 72))
        assert (r, g, b) == (0, 0, 0)


def test_aadhaar_masking_failure_deletes_file_and_returns_error(
    client, test_env, db_session_factory
):
    token, user = register_and_login(client, "aadhaar_fail@example.com")
    _grant_adult_consent(client, token)

    storage_dir: Path = test_env["storage_dir"]
    user_dir = storage_dir / user["id"]

    # Case 1: Simulated masking failure
    bad_png = make_png_bytes(metadata={"mock_mask_fail": "true"})
    resp = client.post(
        "/api/v1/documents",
        data={"document_type": "aadhaar"},
        files={"file": ("bad_aadhaar.png", bad_png, "image/png")},
        headers=auth_headers(token),
    )
    assert resp.status_code == 422
    assert "masking failed" in resp.json()["detail"].lower()

    # Case 2: PDF uploaded as Aadhaar (cannot be pixel-masked -> must fail)
    pdf = make_pdf_bytes()
    resp_pdf = client.post(
        "/api/v1/documents",
        data={"document_type": "aadhaar"},
        files={"file": ("aadhaar.pdf", pdf, "application/pdf")},
        headers=auth_headers(token),
    )
    assert resp_pdf.status_code == 422

    # Zero files retained on disk, zero documents in DB
    files_on_disk = list(user_dir.glob("*")) if user_dir.exists() else []
    assert files_on_disk == []
    with db_session_factory() as db:
        assert db.query(Document).filter(Document.user_id == user["id"]).count() == 0


def test_full_aadhaar_rejected_in_profile_and_confirm_and_redacted_in_logs(client):
    token, _ = register_and_login(client, "reject_aadhaar@example.com")
    _grant_adult_consent(client, token)

    # Profile update rejects >4 digit aadhaar_last4 and full aadhaar in extra_attributes
    bad_prof = client.put(
        "/api/v1/users/me/profile",
        json={"aadhaar_last4": "123456789012"},
        headers=auth_headers(token),
    )
    assert bad_prof.status_code == 422

    bad_extra = client.put(
        "/api/v1/users/me/profile",
        json={"extra_attributes": {"aadhaar_number": "1234 5678 9012"}},
        headers=auth_headers(token),
    )
    assert bad_extra.status_code == 422

    # Upload an income certificate and try confirming with a full Aadhaar string
    up = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate"},
        files={"file": ("inc.png", make_png_bytes(), "image/png")},
        headers=auth_headers(token),
    )
    assert up.status_code == 201
    doc_id = up.json()["id"]

    bad_confirm = client.post(
        f"/api/v1/documents/{doc_id}/confirm",
        json={"confirmed_fields": {"notes": "1234 5678 9012"}},
        headers=auth_headers(token),
    )
    assert bad_confirm.status_code == 422

    # Logging redaction
    assert redact_aadhaar_text("User Aadhaar 1234 5678 9012") == "User Aadhaar XXXX-XXXX-9012"
    assert redact_aadhaar_text("UID: 123456789012") == "UID: XXXX-XXXX-9012"

    filt = AadhaarRedactingFilter()
    record = logging.LogRecord(
        name="test",
        level=logging.INFO,
        pathname=__file__,
        lineno=1,
        msg="Testing Aadhaar %s",
        args=("1234-5678-9012",),
        exc_info=None,
    )
    filt.filter(record)
    assert record.args == ("XXXX-XXXX-9012",)

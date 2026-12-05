"""Tests for file validation, encryption at rest, OCR confirmation, and data deletion."""

from __future__ import annotations

from pathlib import Path

from app.modules.documents.models import Document
from tests.conftest import (
    auth_headers,
    make_pdf_bytes,
    make_png_bytes,
    register_and_login,
)


def _setup_consented_user(client, email: str):
    token, user = register_and_login(client, email)
    r = client.post(
        "/api/v1/consents",
        json={"purpose": "document_processing", "accepted_terms": True},
        headers=auth_headers(token),
    )
    assert r.status_code == 201
    return token, user


def test_file_type_and_size_validation(client):
    token, _ = _setup_consented_user(client, "files@example.com")

    # Empty file
    empty = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate"},
        files={"file": ("empty.png", b"", "image/png")},
        headers=auth_headers(token),
    )
    assert empty.status_code == 400

    # Oversized (> 1 MiB in test_env)
    big = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate"},
        files={"file": ("big.pdf", b"%PDF-1.4" + b"0" * 1_100_000, "application/pdf")},
        headers=auth_headers(token),
    )
    assert big.status_code == 413

    # Spoofed extension / bad magic bytes
    spoof = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate"},
        files={"file": ("malware.png", b"MZ\x90\x00notapng", "image/png")},
        headers=auth_headers(token),
    )
    assert spoof.status_code == 415

    # Mismatched extension (PNG bytes with .jpg filename)
    png = make_png_bytes()
    mismatch = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate"},
        files={"file": ("wrong.jpg", png, "image/png")},
        headers=auth_headers(token),
    )
    assert mismatch.status_code == 400


def test_encryption_at_rest_and_user_data_deletion(client, db_session_factory):
    token, user = _setup_consented_user(client, "delete_me@example.com")
    pdf_bytes = make_pdf_bytes("Secret Dummy Income Certificate")

    up = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate"},
        files={"file": ("income.pdf", pdf_bytes, "application/pdf")},
        headers=auth_headers(token),
    )
    assert up.status_code == 201
    doc_id = up.json()["id"]

    with db_session_factory() as db:
        doc = db.get(Document, doc_id)
        assert doc is not None
        enc_path = Path(doc.encrypted_path)
        assert enc_path.exists()
        # Plaintext must not appear in encrypted file
        assert b"Secret Dummy Income Certificate" not in enc_path.read_bytes()

    # Download returns decrypted original PDF
    dl = client.get(f"/api/v1/documents/{doc_id}/download", headers=auth_headers(token))
    assert dl.status_code == 200
    assert dl.content == pdf_bytes

    # Full account deletion removes files and DB records
    del_resp = client.delete("/api/v1/users/me", headers=auth_headers(token))
    assert del_resp.status_code == 200
    assert del_resp.json()["deleted"] is True
    assert del_resp.json()["deleted_files_count"] == 1
    assert not enc_path.exists()

    # Token is no longer valid after deletion
    me_resp = client.get("/api/v1/auth/me", headers=auth_headers(token))
    assert me_resp.status_code == 401


def test_sslc_ocr_confidence_dates_and_profile_sync(client):
    token, _ = _setup_consented_user(client, "sslc_sync@example.com")

    up = client.post(
        "/api/v1/documents",
        data={"document_type": "sslc_marksheet"},
        files={"file": ("sslc.png", make_png_bytes(), "image/png")},
        headers=auth_headers(token),
    )
    assert up.status_code == 201
    doc_id = up.json()["id"]

    ext = client.get(
        f"/api/v1/documents/{doc_id}/extraction",
        headers=auth_headers(token),
    ).json()
    assert ext["ocr_status"] == "PENDING_CONFIRMATION"
    assert ext["low_confidence"] is False
    assert ext["overall_confidence"] >= 0.70
    assert ext["extracted_fields"]["sslc_percentage"] == 86.4
    assert "sslc_percentage" in ext["field_confidences"]

    conf = client.put(
        f"/api/v1/documents/{doc_id}/confirm",
        json={
            "confirmed_fields": {"education_level": "sslc", "sslc_percentage": 88.5},
            "issue_date": "2022-05-20",
            "expiry_date": None,
            "sync_to_profile": True,
        },
        headers=auth_headers(token),
    )
    assert conf.status_code == 200
    assert conf.json()["confirmed"] is True
    assert conf.json()["issue_date"] == "2022-05-20"

    prof = client.get("/api/v1/users/me/profile", headers=auth_headers(token)).json()
    assert prof["sslc_percentage"] == 88.5
    assert prof["education_level"] == "sslc"

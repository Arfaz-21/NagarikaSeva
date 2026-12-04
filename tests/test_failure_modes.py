"""Explicit failure-handling tests for all 4 required failure modes."""

from __future__ import annotations

from pathlib import Path

from app.core.config import get_settings
from app.modules.documents.models import Document
from tests.conftest import auth_headers, make_png_bytes, register_and_login


def _setup_consented(client, email: str):
    token, user = register_and_login(client, email)
    r = client.post(
        "/api/v1/consents",
        json={"purpose": "document_processing", "accepted_terms": True},
        headers=auth_headers(token),
    )
    assert r.status_code == 201
    return token, user


def test_failure_1_aadhaar_masking_fails_deletes_file_and_asks_reupload(
    client, test_env, db_session_factory
):
    token, user = _setup_consented(client, "fail_mask@example.com")
    bad_png = make_png_bytes(metadata={"mock_mask_fail": "true"})

    resp = client.post(
        "/api/v1/documents",
        data={"document_type": "aadhaar"},
        files={"file": ("blurry_aadhaar.png", bad_png, "image/png")},
        headers=auth_headers(token),
    )
    assert resp.status_code == 422
    detail = resp.json()["detail"].lower()
    assert "deleted" in detail
    assert "upload" in detail

    user_dir: Path = test_env["storage_dir"] / user["id"]
    files = list(user_dir.glob("*")) if user_dir.exists() else []
    assert files == []
    with db_session_factory() as db:
        assert db.query(Document).filter(Document.user_id == user["id"]).count() == 0


def test_failure_2_low_ocr_confidence_prompts_clearer_upload_or_manual_entry(client):
    token, _ = _setup_consented(client, "low_conf@example.com")
    low_png = make_png_bytes(metadata={"mock_low_confidence": "true", "mock_confidence": "0.42"})

    up = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate"},
        files={"file": ("blurry_income.png", low_png, "image/png")},
        headers=auth_headers(token),
    )
    assert up.status_code == 201
    doc_id = up.json()["id"]

    ext = client.get(
        f"/api/v1/documents/{doc_id}/extraction",
        headers=auth_headers(token),
    )
    assert ext.status_code == 200
    data = ext.json()
    assert data["ocr_status"] == "LOW_CONFIDENCE"
    assert data["low_confidence"] is True
    assert data["overall_confidence"] == 0.42
    warning = data["low_confidence_warning"].lower()
    assert "clearer" in warning
    assert "manually" in warning

    # User can still manually enter & confirm fields
    manual = client.put(
        f"/api/v1/documents/{doc_id}/confirm",
        json={"confirmed_fields": {"annual_family_income": 140000}},
        headers=auth_headers(token),
    )
    assert manual.status_code == 200
    assert manual.json()["ocr_status"] == "CONFIRMED"


def test_failure_3_missing_profile_field_returns_more_info_needed_not_not_eligible(client):
    token, _ = _setup_consented(client, "missing_field@example.com")

    # Profile is empty except age (derived from DOB)
    elig = client.get("/api/v1/scholarships/eligible", headers=auth_headers(token))
    assert elig.status_code == 200
    payload = elig.json()

    # Should NOT be marked not_eligible when required fields are merely missing
    assert payload["not_eligible"] == []
    assert len(payload["more_info_needed"]) >= 2
    for item in payload["more_info_needed"]:
        assert item["status"] == "MORE_INFO_NEEDED"
        assert len(item["missing_fields"]) >= 1
        assert any("more information needed" in r.lower() for r in item["reasons"])


def test_failure_4_ai_service_down_keeps_eligibility_and_checklists_working(
    client, monkeypatch
):
    token, _ = _setup_consented(client, "ai_down@example.com")
    client.put(
        "/api/v1/users/me/profile",
        json={
            "annual_family_income": 150000,
            "puc_percentage": 88.0,
            "bank_name": "SBI",
        },
        headers=auth_headers(token),
    )

    # Simulate external AI services (Gemini/Bhashini) being down / unconfigured
    monkeypatch.setenv("ASSISTANT_PROVIDER", "gemini")
    monkeypatch.setenv("STT_PROVIDER", "bhashini")
    monkeypatch.setenv("TTS_PROVIDER", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "")
    monkeypatch.setenv("BHASHINI_API_KEY", "")
    get_settings.cache_clear()

    # Deterministic eligibility and checklists MUST still work
    elig = client.get("/api/v1/scholarships/eligible", headers=auth_headers(token))
    assert elig.status_code == 200
    assert len(elig.json()["eligible"]) >= 1
    sch_id = elig.json()["eligible"][0]["scholarship"]["id"]

    checklist = client.get(
        f"/api/v1/scholarships/{sch_id}/checklist",
        headers=auth_headers(token),
    )
    assert checklist.status_code == 200
    assert "sbi_passbook" in checklist.json()["missing_documents"]

    # Assistant degrades gracefully with fallback rather than crashing
    assist = client.post(
        "/api/v1/assistant/ask",
        json={
            "question": "Which scholarships am I eligible for?",
            "language": "en",
            "include_audio": True,
        },
        headers=auth_headers(token),
    )
    assert assist.status_code == 200
    assist_data = assist.json()
    assert assist_data["ai_service_available"] is False
    assert assist_data["fallback_used"] is True
    assert assist_data["audio_base64"] is None
    assert "SBI" in assist_data["answer_text"]

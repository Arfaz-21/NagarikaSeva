"""Tests for certificates, Central/Karnataka schemes questionnaire, manual tracking, assistant (en/kn), and daily expiry job."""

from __future__ import annotations

import base64
from datetime import date, timedelta

from app.modules.notifications.service import run_daily_expiry_check
from tests.conftest import auth_headers, make_png_bytes, register_and_login


def test_certificates_schemes_questionnaire_and_manual_tracking(client):
    token, _ = register_and_login(client, "farmer@example.com")

    # Search certificates
    certs = client.get("/api/v1/certificates?q=income", headers=auth_headers(token))
    assert certs.status_code == 200
    assert len(certs.json()) >= 1
    cert_id = certs.json()[0]["id"]

    cert_detail = client.get(f"/api/v1/certificates/{cert_id}", headers=auth_headers(token))
    assert cert_detail.status_code == 200
    assert len(cert_detail.json()["renewal_steps"]) >= 1

    # Submit questionnaire (Karnataka farmer + dairy)
    q_resp = client.post(
        "/api/v1/schemes/questionnaire",
        json={
            "state": "Karnataka",
            "occupation": "Farmer",
            "annual_family_income": 120000,
            "is_farmer": True,
            "owns_dairy": True,
            "is_business_owner": False,
            "land_acres": 2.5,
        },
        headers=auth_headers(token),
    )
    assert q_resp.status_code == 200
    rec = q_resp.json()
    ka_codes = [item["scheme"]["code"] for item in rec["karnataka_eligible"]]
    assert "SAMPLE-KA-AGRI-002" in ka_codes

    # Manual application status tracking
    ka_scheme_id = rec["karnataka_eligible"][0]["scheme"]["id"]
    manual_create = client.post(
        "/api/v1/applications/manual",
        json={
            "target_type": "scheme",
            "target_id": ka_scheme_id,
            "status": "SUBMITTED",
            "external_reference": "KA-MANUAL-9001",
            "notes": "Submitted at GramaOne center.",
        },
        headers=auth_headers(token),
    )
    assert manual_create.status_code == 201
    app_id = manual_create.json()["id"]
    assert manual_create.json()["tracking_mode"] == "manual"

    manual_upd = client.patch(
        f"/api/v1/applications/{app_id}/status",
        json={"status": "APPROVED", "notes": "Approved per portal check."},
        headers=auth_headers(token),
    )
    assert manual_upd.status_code == 200
    assert manual_upd.json()["status"] == "APPROVED"


def test_bilingual_voice_assistant_english_and_kannada(client):
    token, _ = register_and_login(client, "voice@example.com")

    # English audio STT + TTS roundtrip
    audio_in = base64.b64encode(b"Which scholarships am I eligible for?").decode("ascii")
    en_resp = client.post(
        "/api/v1/assistant/ask",
        json={"audio_base64": audio_in, "language": "en", "include_audio": True},
        headers=auth_headers(token),
    )
    assert en_resp.status_code == 200
    assert en_resp.json()["language"] == "en"
    assert en_resp.json()["transcript"] == "Which scholarships am I eligible for?"
    assert en_resp.json()["audio_base64"] is not None

    # Kannada text + TTS
    kn_resp = client.post(
        "/api/v1/assistant/ask",
        json={
            "question": "ನನಗೆ ಅರ್ಹತೆ ಇರುವ ವಿದ್ಯಾರ್ಥಿವೇತನಗಳು ಯಾವುವು?",
            "language": "kn",
            "include_audio": True,
        },
        headers=auth_headers(token),
    )
    assert kn_resp.status_code == 200
    assert kn_resp.json()["language"] == "kn"
    assert kn_resp.json()["audio_base64"] is not None


def test_daily_expiry_job_creates_idempotent_notifications(client, db_session_factory):
    token, user = register_and_login(client, "expiry@example.com")
    client.post(
        "/api/v1/consents",
        json={"purpose": "document_processing", "accepted_terms": True},
        headers=auth_headers(token),
    )

    soon = (date.today() + timedelta(days=7)).isoformat()
    up = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate", "expiry_date": soon},
        files={"file": ("income.png", make_png_bytes(), "image/png")},
        headers=auth_headers(token),
    ).json()
    client.put(
        f"/api/v1/documents/{up['id']}/confirm",
        json={"confirmed_fields": {"annual_family_income": 150000}},
        headers=auth_headers(token),
    )

    # First run creates 1 EXPIRING_SOON notification
    with db_session_factory() as db:
        first_run = run_daily_expiry_check(db)
        assert first_run.notifications_created == 1
        # Second run same day is idempotent -> 0 new duplicates
        second_run = run_daily_expiry_check(db)
        assert second_run.notifications_created == 0

    notifs = client.get("/api/v1/notifications?unread_only=true", headers=auth_headers(token)).json()
    expiring = [n for n in notifs if n["notification_type"] == "EXPIRING_SOON"]
    assert len(expiring) == 1

    # Certificate renewal alerts endpoint also catches it
    alerts = client.get("/api/v1/certificates/my-alerts", headers=auth_headers(token)).json()
    assert len(alerts) == 1
    assert alerts[0]["alert_status"] == "EXPIRING_SOON"

    # Mark notification read
    read_resp = client.patch(
        f"/api/v1/notifications/{expiring[0]['id']}/read",
        headers=auth_headers(token),
    )
    assert read_resp.status_code == 200
    assert read_resp.json()["is_read"] is True

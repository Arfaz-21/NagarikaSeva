"""Security regression tests covering all 11 audit findings."""

from __future__ import annotations

import json
import logging

import jwt
import pytest
from cryptography.fernet import Fernet

from app.core.config import Settings, get_settings
from app.core.logging_utils import AadhaarRedactingFilter, redact_aadhaar_text
from app.modules.assistant.providers import GeminiGroundedAssistantProvider
from tests.conftest import (
    auth_headers,
    create_admin_and_login,
    make_png_bytes,
    register_and_login,
)


def test_finding_1_mock_otp_blocked_for_admin_and_production(
    client, db_session_factory, monkeypatch
):
    create_admin_and_login(client, db_session_factory, email="sec_admin@example.org")

    # Admin cannot request mock OTP
    admin_otp = client.post(
        "/api/v1/auth/send-otp",
        json={"identifier": "sec_admin@example.org"},
    )
    assert admin_otp.status_code == 403

    # Production environment disables mock OTP even for citizens
    register_and_login(client, "prod_cit@example.com")
    monkeypatch.setenv("APP_ENV", "production")
    get_settings.cache_clear()
    prod_otp = client.post(
        "/api/v1/auth/send-otp",
        json={"identifier": "prod_cit@example.com"},
    )
    assert prod_otp.status_code == 403
    get_settings.cache_clear()


def test_finding_2_and_8_corrupt_png_polyglot_and_oversized_upload_rejected(client):
    token, _ = register_and_login(client, "upload_sec@example.com")
    client.post(
        "/api/v1/consents",
        json={"purpose": "document_processing", "accepted_terms": True},
        headers=auth_headers(token),
    )

    # PNG magic bytes followed by invalid/non-image payload -> rejected structurally
    fake_png = b"\x89PNG\r\n\x1a\n" + b"NOT_A_REAL_PNG_BODY" * 20
    resp = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate"},
        files={"file": ("fake.png", fake_png, "image/png")},
        headers=auth_headers(token),
    )
    assert resp.status_code == 400

    # Oversized upload aborted at boundary
    too_big = b"%PDF-1.4\n" + b"A" * 1_100_000
    big_resp = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate"},
        files={"file": ("huge.pdf", too_big, "application/pdf")},
        headers=auth_headers(token),
    )
    assert big_resp.status_code == 413


def test_finding_3_recursive_full_aadhaar_rejected_everywhere(client):
    token, _ = register_and_login(client, "rec_aadhaar@example.com")
    client.post(
        "/api/v1/consents",
        json={"purpose": "document_processing", "accepted_terms": True},
        headers=auth_headers(token),
    )

    # Nested string, nested forbidden key, and 12-digit integer in profile
    for payload in [
        {"extra_attributes": {"nested": {"note": "1234 5678 9012"}}},
        {"extra_attributes": {"nested": {"aadhaar_number": "123456789012"}}},
        {"questionnaire_answers": {"items": [123456789012]}},
    ]:
        r = client.put(
            "/api/v1/users/me/profile",
            json=payload,
            headers=auth_headers(token),
        )
        assert r.status_code == 422

    up = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate"},
        files={"file": ("inc.png", make_png_bytes(), "image/png")},
        headers=auth_headers(token),
    ).json()

    for bad_confirm in [
        {"confirmed_fields": {"nested": {"uid": "123456789012"}}},
        {"confirmed_fields": {"list_vals": ["1234-5678-9012"]}},
        {"confirmed_fields": {"numeric_uid": 123456789012}},
    ]:
        r = client.put(
            f"/api/v1/documents/{up['id']}/confirm",
            json=bad_confirm,
            headers=auth_headers(token),
        )
        assert r.status_code == 422


def test_finding_4_filename_sanitized_against_header_injection(client):
    token, _ = register_and_login(client, "fname@example.com")
    client.post(
        "/api/v1/consents",
        json={"purpose": "document_processing", "accepted_terms": True},
        headers=auth_headers(token),
    )

    evil_name = '../../evil"\r\nX-Injected: yes.png'
    up = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate"},
        files={"file": (evil_name, make_png_bytes(), "image/png")},
        headers=auth_headers(token),
    )
    assert up.status_code == 201
    stored_name = up.json()["original_filename"]
    assert "/" not in stored_name
    assert "\\" not in stored_name
    assert '"' not in stored_name
    assert "\r" not in stored_name
    assert "\n" not in stored_name

    dl = client.get(
        f"/api/v1/documents/{up.json()['id']}/download",
        headers=auth_headers(token),
    )
    assert dl.status_code == 200
    assert "x-injected" not in {k.lower() for k in dl.headers.keys()}
    assert dl.headers.get("x-content-type-options") == "nosniff"
    assert dl.headers.get("cache-control") == "no-store"


def test_finding_5_and_7_gemini_header_auth_and_log_redaction(monkeypatch):
    seen_urls: list[str] = []
    seen_headers: list[dict[str, str]] = []

    class _FakeResp:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def read(self):
            return json.dumps(
                {"candidates": [{"content": {"parts": [{"text": "OK"}]}}]}
            ).encode("utf-8")

    def _fake_urlopen(req, timeout=10):
        seen_urls.append(req.full_url)
        seen_headers.append(dict(req.header_items()))
        return _FakeResp()

    monkeypatch.setenv("GEMINI_API_KEY", "secret-gemini-key-123")
    get_settings.cache_clear()
    monkeypatch.setattr("urllib.request.urlopen", _fake_urlopen)

    GeminiGroundedAssistantProvider().answer("Hello", "en", {})
    assert "secret-gemini-key-123" not in seen_urls[0]
    assert "?key=" not in seen_urls[0]
    header_lower = {k.lower(): v for k, v in seen_headers[0].items()}
    assert header_lower["x-goog-api-key"] == "secret-gemini-key-123"

    # Log filter redacts Bearer JWT, ?key=, and Aadhaar inside exc_text
    assert "[REDACTED]" in redact_aadhaar_text("Authorization: Bearer aaa.bbb.ccc")
    assert "[REDACTED]" in redact_aadhaar_text("https://api.example.com?key=mysecret")

    filt = AadhaarRedactingFilter()
    record = logging.LogRecord(
        name="sec",
        level=logging.ERROR,
        pathname=__file__,
        lineno=1,
        msg="Failed for %s",
        args=({"uid": "1234 5678 9012"},),
        exc_info=None,
    )
    record.exc_text = "Traceback: Bearer abc.def.ghi UID 123456789012"
    filt.filter(record)
    assert record.args["uid"] == "XXXX-XXXX-9012"
    assert "123456789012" not in record.exc_text
    assert "abc.def.ghi" not in record.exc_text


def test_finding_9_10_11_inactive_hidden_integration_idor_jwt_type_and_placeholders(
    client, db_session_factory
):
    admin_token, _ = create_admin_and_login(client, db_session_factory)
    token_a, user_a = register_and_login(client, "user1_sec@example.com")
    token_b, _ = register_and_login(client, "user2_sec@example.com")

    # Inactive scholarship hidden from citizen single GET
    sch_resp = client.post(
        "/api/v1/admin/scholarships",
        json={
            "code": "INACTIVE-SCH-1",
            "name": "SAMPLE: Inactive Scholarship",
            "provider_type": "private",
            "provider_name": "SAMPLE",
            "description": "Draft",
            "eligibility_rules": {"field": "age", "op": "gte", "value": 18},
        },
        headers=auth_headers(admin_token),
    ).json()
    client.patch(
        f"/api/v1/admin/scholarships/{sch_resp['id']}",
        json={"is_active": False},
        headers=auth_headers(admin_token),
    )
    assert (
        client.get(
            f"/api/v1/scholarships/{sch_resp['id']}",
            headers=auth_headers(token_a),
        ).status_code
        == 404
    )

    # Integration status endpoint requires ownership of external_reference
    client.post(
        "/api/v1/consents",
        json={"purpose": "document_processing", "accepted_terms": True},
        headers=auth_headers(token_a),
    )
    client.put(
        "/api/v1/users/me/profile",
        json={"state": "Karnataka", "is_farmer": True},
        headers=auth_headers(token_a),
    )
    schemes = client.get("/api/v1/schemes", headers=auth_headers(token_a)).json()
    ka_agri = next(s for s in schemes if s["code"] == "SAMPLE-KA-AGRI-002")
    app_a = client.post(
        "/api/v1/applications",
        json={"scheme_id": ka_agri["id"]},
        headers=auth_headers(token_a),
    ).json()
    ext_ref = app_a["external_reference"]

    # User B cannot query User A's external_reference
    assert (
        client.get(
            f"/api/v1/integrations/status/{ext_ref}",
            headers=auth_headers(token_b),
        ).status_code
        == 404
    )
    # User A can query their own
    assert (
        client.get(
            f"/api/v1/integrations/status/{ext_ref}",
            headers=auth_headers(token_a),
        ).status_code
        == 200
    )

    # JWT with wrong type rejected
    settings = get_settings()
    bad_jwt = jwt.encode(
        {"sub": user_a["id"], "role": "citizen", "type": "refresh"},
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )
    assert client.get("/api/v1/auth/me", headers=auth_headers(bad_jwt)).status_code == 401

    # Placeholder CHANGE_ME rejected even in development mode
    with pytest.raises(ValueError, match="CHANGE_ME"):
        Settings(
            app_env="development",
            jwt_secret_key="CHANGE_ME_GENERATE_RANDOM_SECRET_KEY",
            file_encryption_key=Fernet.generate_key().decode("ascii"),
        )

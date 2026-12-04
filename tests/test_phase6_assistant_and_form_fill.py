"""Phase 6 tests: voice assistant providers (Mock/Gemini/Bhashini), PII scrubbing, and form-fill demo."""

from __future__ import annotations

import json

from app.modules.assistant.providers import (
    BhashiniGroundedAssistantProvider,
    BhashiniSTTProvider,
    BhashiniTTSProvider,
    GeminiGroundedAssistantProvider,
    GeminiSTTProvider,
    GeminiTTSProvider,
    MockGroundedAssistantProvider,
    MockSTTProvider,
    MockTTSProvider,
    get_assistant_provider,
    get_stt_provider,
    get_tts_provider,
)
from tests.conftest import auth_headers, make_png_bytes, register_and_login


def test_assistant_provider_factory_and_gemini_pii_scrubbing(monkeypatch):
    assert isinstance(get_stt_provider("mock"), MockSTTProvider)
    assert isinstance(get_stt_provider("gemini"), GeminiSTTProvider)
    assert isinstance(get_stt_provider("bhashini"), BhashiniSTTProvider)

    assert isinstance(get_assistant_provider("mock"), MockGroundedAssistantProvider)
    assert isinstance(get_assistant_provider("gemini"), GeminiGroundedAssistantProvider)
    assert isinstance(get_assistant_provider("bhashini"), BhashiniGroundedAssistantProvider)

    assert isinstance(get_tts_provider("mock"), MockTTSProvider)
    assert isinstance(get_tts_provider("gemini"), GeminiTTSProvider)
    assert isinstance(get_tts_provider("bhashini"), BhashiniTTSProvider)

    # Verify GeminiGroundedAssistantProvider scrubs 12-digit Aadhaar before sending outbound request
    captured_payloads: list[str] = []

    class _FakeResponse:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def read(self):
            return json.dumps(
                {"candidates": [{"content": {"parts": [{"text": "Grounded mock reply."}]}}]}
            ).encode("utf-8")

    def _fake_urlopen(req, timeout=10):
        captured_payloads.append(req.data.decode("utf-8"))
        return _FakeResponse()

    monkeypatch.setenv("GEMINI_API_KEY", "dummy-test-key")
    from app.core.config import get_settings

    get_settings.cache_clear()
    monkeypatch.setattr("urllib.request.urlopen", _fake_urlopen)

    provider = GeminiGroundedAssistantProvider()
    text, uncertain = provider.answer(
        question="My Aadhaar is 1234 5678 9012, am I eligible?",
        language="en",
        db_context={"target_record": {"name": "SAMPLE Scholarship"}},
    )
    assert text == "Grounded mock reply."
    assert uncertain is False
    assert len(captured_payloads) == 1
    assert "1234 5678 9012" not in captured_payloads[0]
    assert "XXXX-XXXX-9012" in captured_payloads[0]


def test_assistant_kannada_uncertainty_and_form_fill_confirmation_gate(client):
    token, _ = register_and_login(client, "phase6@example.com")
    client.post(
        "/api/v1/consents",
        json={"purpose": "document_processing", "accepted_terms": True},
        headers=auth_headers(token),
    )

    scholarships = client.get("/api/v1/scholarships", headers=auth_headers(token)).json()
    sbi = next(s for s in scholarships if s["code"] == "SAMPLE-PRIV-SBI-002")

    # Kannada assistant asked about unrecorded deadline -> uncertain=True
    kn_dl = client.post(
        "/api/v1/assistant/ask",
        json={
            "question": "ಕೊನೆಯ ದಿನಾಂಕ ಯಾವಾಗ?",
            "language": "kn",
            "scholarship_id": sbi["id"],
        },
        headers=auth_headers(token),
    )
    assert kn_dl.status_code == 200
    assert kn_dl.json()["uncertain"] is True
    assert "ತಿಳಿದಿಲ್ಲ" in kn_dl.json()["answer_text"]

    # Upload income certificate WITHOUT confirming -> form-fill must NOT map unconfirmed income
    up = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate"},
        files={"file": ("inc.png", make_png_bytes(), "image/png")},
        headers=auth_headers(token),
    ).json()

    ff_before = client.post(
        f"/api/v1/form-fill/scholarships/{sbi['id']}/preview",
        headers=auth_headers(token),
    ).json()
    assert "annual_family_income" not in ff_before["mapped_fields"]
    assert "annual_family_income" in ff_before["missing_form_fields"]

    # Confirm income certificate -> form-fill now maps annual_family_income
    client.put(
        f"/api/v1/documents/{up['id']}/confirm",
        json={"confirmed_fields": {"annual_family_income": 180000}, "sync_to_profile": True},
        headers=auth_headers(token),
    )
    ff_after = client.post(
        f"/api/v1/form-fill/scholarships/{sbi['id']}/preview",
        headers=auth_headers(token),
    ).json()
    assert ff_after["mapped_fields"]["annual_family_income"] == 180000
    assert ff_after["is_mock_demo"] is True

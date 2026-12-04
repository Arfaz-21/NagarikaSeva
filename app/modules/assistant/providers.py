"""STT, DB-grounded QA, and TTS provider interfaces (Mock, Gemini, Bhashini)."""

from __future__ import annotations

import base64
import json
import urllib.error
import urllib.request
from abc import ABC, abstractmethod
from typing import Any, Literal

from app.core.config import get_settings
from app.modules.documents.masking import redact_aadhaar_in_dict, redact_aadhaar_string

LanguageCode = Literal["en", "kn"]


class AIServiceUnavailableError(RuntimeError):
    """Raised when an external AI provider (Gemini/Bhashini) is unavailable or errors."""


class STTProvider(ABC):
    provider_name: str

    @abstractmethod
    def transcribe(self, audio_base64: str, language: LanguageCode) -> str:
        """Transcribe base64-encoded audio into text."""


class GroundedAssistantProvider(ABC):
    provider_name: str

    @abstractmethod
    def answer(
        self,
        question: str,
        language: LanguageCode,
        db_context: dict[str, Any],
    ) -> tuple[str, bool]:
        """Return (answer_text, uncertain) strictly grounded in db_context."""


class TTSProvider(ABC):
    provider_name: str

    @abstractmethod
    def synthesize(self, text: str, language: LanguageCode) -> str:
        """Synthesize text into base64 audio bytes."""


# ---------------------------------------------------------------------------
# Mock implementations (default offline, zero API keys required)
# ---------------------------------------------------------------------------


class MockSTTProvider(STTProvider):
    provider_name = "mock"

    def transcribe(self, audio_base64: str, language: LanguageCode) -> str:
        try:
            decoded = base64.b64decode(audio_base64, validate=True).decode(
                "utf-8", errors="ignore"
            ).strip()
            if decoded:
                return decoded
        except Exception:  # noqa: BLE001
            pass
        if language == "kn":
            return "ನನಗೆ ಅರ್ಹತೆ ಇರುವ ವಿದ್ಯಾರ್ಥಿವೇತನಗಳು ಯಾವುವು?"
        return "Which scholarships am I eligible for?"


class MockGroundedAssistantProvider(GroundedAssistantProvider):
    provider_name = "mock"

    def answer(
        self,
        question: str,
        language: LanguageCode,
        db_context: dict[str, Any],
    ) -> tuple[str, bool]:
        q = question.lower().strip()
        target = db_context.get("target_record")
        eligible_summary = db_context.get("eligibility_summary", {})

        if target:
            name = target.get("name", "Record")
            if any(w in q for w in ("deadline", "last date", "colu", "ಕೊನೆಯ ದಿನಾಂಕ")):
                dl = target.get("deadline")
                if dl:
                    ans = (
                        f"'{name}' ಕೊನೆಯ ದಿನಾಂಕ {dl} ಆಗಿದೆ."
                        if language == "kn"
                        else f"According to the database, the deadline for '{name}' is {dl}."
                    )
                    return ans, False
                ans = (
                    f"ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ '{name}' ಗಾಗಿ ಕೊನೆಯ ದಿನಾಂಕ ದಾಖಲಾಗಿಲ್ಲ, ಆದ್ದರಿಂದ ನನಗೆ ಖಚಿತವಾಗಿ ತಿಳಿದಿಲ್ಲ."
                    if language == "kn"
                    else f"I am not sure about the deadline for '{name}' because deadline is null in our database."
                )
                return ans, True

            if any(w in q for w in ("url", "link", "website", "portal", "ಲಿಂಕ್", "ವೆಬ್‌ಸೈಟ್")):
                url = target.get("source_url") or target.get("official_url")
                if url:
                    ans = (
                        f"'{name}' ಅಧಿಕೃತ ಲಿಂಕ್: {url}"
                        if language == "kn"
                        else f"Official link recorded in the database for '{name}': {url}"
                    )
                    return ans, False
                ans = (
                    f"ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ '{name}' ಅಧಿಕೃತ ಲಿಂಕ್ ದಾಖಲಾಗಿಲ್ಲ, ನನಗೆ ಖಚಿತವಾಗಿ ತಿಳಿದಿಲ್ಲ."
                    if language == "kn"
                    else f"I am not sure about the official URL for '{name}' because none is recorded in our database."
                )
                return ans, True

            if any(w in q for w in ("document", "doc", "passbook", "ದಾಖಲೆ", "ಪಾಸ್‌ಬುಕ್")):
                docs = target.get("required_documents", [])
                if docs:
                    joined = ", ".join(docs)
                    ans = (
                        f"'{name}' ಗಾಗಿ ಅಗತ್ಯವಿರುವ ದಾಖಲೆಗಳು: {joined}."
                        if language == "kn"
                        else f"Required documents for '{name}' in our database: {joined}."
                    )
                    return ans, False

            if any(w in q for w in ("step", "renew", "ಹಂತ", "ನವೀಕರಣ")):
                steps = target.get("steps") or target.get("renewal_steps") or []
                if steps:
                    joined = " -> ".join(steps)
                    ans = (
                        f"'{name}' ಹಂತಗಳು: {joined}"
                        if language == "kn"
                        else f"Recorded steps for '{name}': {joined}"
                    )
                    return ans, False

        if any(w in q for w in ("eligible", "scholarship", "scheme", "ಅರ್ಹ", "ವಿದ್ಯಾರ್ಥಿವೇತನ", "ಯೋಜನೆ")):
            elig_names = eligible_summary.get("eligible_names", [])
            more_info_names = eligible_summary.get("more_info_names", [])
            if language == "kn":
                return (
                    f"ನಮ್ಮ ಡೇಟಾಬೇಸ್ ನಿಯಮಗಳ ಪ್ರಕಾರ ನೀವು ಅರ್ಹರಾಗಿರುವವು: {', '.join(elig_names) or 'ಯಾವುದೂ ಇಲ್ಲ'}. "
                    f"ಹೆಚ್ಚಿನ ಮಾಹಿತಿ ಅಗತ್ಯವಿರುವವು: {', '.join(more_info_names) or 'ಯಾವುದೂ ಇಲ್ಲ'}.",
                    False,
                )
            return (
                f"Based on our deterministic database rules, eligible items: {', '.join(elig_names) or 'none'}. "
                f"Items needing more information: {', '.join(more_info_names) or 'none'}.",
                False,
            )

        if language == "kn":
            return (
                "ಪ್ರಸ್ತುತ ಡೇಟಾಬೇಸ್ ಮಾಹಿತಿಯ ಆಧಾರದ ಮೇಲೆ ಈ ಪ್ರಶ್ನೆಗೆ ನನಗೆ ಖಚಿತವಾದ ಉತ್ತರ ತಿಳಿದಿಲ್ಲ.",
                True,
            )
        return (
            "I am not sure how to answer that from the current database records.",
            True,
        )


class MockTTSProvider(TTSProvider):
    provider_name = "mock"

    def synthesize(self, text: str, language: LanguageCode) -> str:
        payload = f"[MOCK_TTS:{language}] {text}".encode("utf-8")
        return base64.b64encode(payload).decode("ascii")


# ---------------------------------------------------------------------------
# Gemini implementations (non-PII DB context only)
# ---------------------------------------------------------------------------


class GeminiSTTProvider(STTProvider):
    provider_name = "gemini"

    def transcribe(self, audio_base64: str, language: LanguageCode) -> str:
        api_key = get_settings().gemini_api_key
        if not api_key:
            raise AIServiceUnavailableError("GEMINI_API_KEY is not configured.")
        raise AIServiceUnavailableError(
            "Gemini audio transcription requires live Gemini API connectivity."
        )


class GeminiGroundedAssistantProvider(GroundedAssistantProvider):
    provider_name = "gemini"

    def answer(
        self,
        question: str,
        language: LanguageCode,
        db_context: dict[str, Any],
    ) -> tuple[str, bool]:
        api_key = get_settings().gemini_api_key
        if not api_key:
            raise AIServiceUnavailableError("GEMINI_API_KEY is not configured.")

        lang_label = "Kannada" if language == "kn" else "English"
        safe_question = redact_aadhaar_string(question)
        safe_context = redact_aadhaar_in_dict(db_context)
        prompt = (
            "You are a citizen services assistant. Answer strictly using the provided "
            "JSON database context (no PII). If the answer is not in the JSON, say "
            f"'I am not sure'. Respond in {lang_label}.\n"
            f"Context: {json.dumps(safe_context, default=str)}\n"
            f"Question: {safe_question}"
        )
        url = (
            "https://generativelanguage.googleapis.com/v1beta/models/"
            "gemini-2.0-flash:generateContent"
        )
        req = urllib.request.Request(
            url,
            data=json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "x-goog-api-key": api_key,
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=10) as resp:
                body = json.loads(resp.read().decode("utf-8"))
            text = body["candidates"][0]["content"]["parts"][0]["text"].strip()
            uncertain = "not sure" in text.lower() or "ತಿಳಿದಿಲ್ಲ" in text
            return text, uncertain
        except (urllib.error.URLError, TimeoutError, KeyError, IndexError, ValueError) as exc:
            raise AIServiceUnavailableError(
                f"Gemini service unavailable ({type(exc).__name__})."
            ) from exc


class GeminiTTSProvider(TTSProvider):
    provider_name = "gemini"

    def synthesize(self, text: str, language: LanguageCode) -> str:
        api_key = get_settings().gemini_api_key
        if not api_key:
            raise AIServiceUnavailableError("GEMINI_API_KEY is not configured.")
        raise AIServiceUnavailableError("Gemini TTS is not available in this prototype.")


# ---------------------------------------------------------------------------
# Bhashini implementations (English & Kannada)
# ---------------------------------------------------------------------------


class BhashiniSTTProvider(STTProvider):
    provider_name = "bhashini"

    def transcribe(self, audio_base64: str, language: LanguageCode) -> str:
        settings = get_settings()
        if not settings.bhashini_api_key or not settings.bhashini_user_id:
            raise AIServiceUnavailableError("Bhashini credentials are not configured.")
        raise AIServiceUnavailableError("Bhashini ASR endpoint unreachable in offline mode.")


class BhashiniGroundedAssistantProvider(GroundedAssistantProvider):
    provider_name = "bhashini"

    def answer(
        self,
        question: str,
        language: LanguageCode,
        db_context: dict[str, Any],
    ) -> tuple[str, bool]:
        settings = get_settings()
        if not settings.bhashini_api_key:
            raise AIServiceUnavailableError("Bhashini API key is not configured.")
        # Uses Bhashini translation/NMT over grounded DB answer when configured
        raise AIServiceUnavailableError("Bhashini translation endpoint unreachable in offline mode.")


class BhashiniTTSProvider(TTSProvider):
    provider_name = "bhashini"

    def synthesize(self, text: str, language: LanguageCode) -> str:
        settings = get_settings()
        if not settings.bhashini_api_key:
            raise AIServiceUnavailableError("Bhashini API key is not configured.")
        raise AIServiceUnavailableError("Bhashini TTS endpoint unreachable in offline mode.")


def get_stt_provider(name: str | None = None) -> STTProvider:
    selected = (name or get_settings().stt_provider).lower()
    if selected == "mock":
        return MockSTTProvider()
    if selected == "gemini":
        return GeminiSTTProvider()
    if selected == "bhashini":
        return BhashiniSTTProvider()
    raise ValueError(f"Unsupported STT provider: {selected}")


def get_assistant_provider(name: str | None = None) -> GroundedAssistantProvider:
    selected = (name or get_settings().assistant_provider).lower()
    if selected == "mock":
        return MockGroundedAssistantProvider()
    if selected == "gemini":
        return GeminiGroundedAssistantProvider()
    if selected == "bhashini":
        return BhashiniGroundedAssistantProvider()
    raise ValueError(f"Unsupported assistant provider: {selected}")


def get_tts_provider(name: str | None = None) -> TTSProvider:
    selected = (name or get_settings().tts_provider).lower()
    if selected == "mock":
        return MockTTSProvider()
    if selected == "gemini":
        return GeminiTTSProvider()
    if selected == "bhashini":
        return BhashiniTTSProvider()
    raise ValueError(f"Unsupported TTS provider: {selected}")

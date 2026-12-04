"""Voice & text assistant service (DB-grounded, non-PII, resilient fallback)."""

from __future__ import annotations

import logging
from typing import Any

from sqlalchemy.orm import Session

from app.modules.assistant.providers import (
    AIServiceUnavailableError,
    MockGroundedAssistantProvider,
    get_assistant_provider,
    get_stt_provider,
    get_tts_provider,
)
from app.modules.assistant.schemas import AssistantAskRequest, AssistantAskResponse
from app.modules.auth.models import User
from app.modules.certificates.models import Certificate
from app.modules.eligibility.models import Scheme
from app.modules.scholarships.models import Scholarship
from app.modules.scholarships.service import evaluate_all_scholarships_for_user
from app.modules.schemes.service import get_scheme_recommendations

logger = logging.getLogger(__name__)


def _build_non_pii_db_context(
    db: Session,
    user: User,
    payload: AssistantAskRequest,
) -> tuple[dict[str, Any], str | None]:
    """Assemble strictly non-PII DB context + optional sample/unverified disclaimer."""
    target_record: dict[str, Any] | None = None
    disclaimer: str | None = None

    if payload.scholarship_id:
        sch = db.get(Scholarship, payload.scholarship_id)
        if sch and sch.is_active:
            target_record = {
                "type": "scholarship",
                "code": sch.code,
                "name": sch.name,
                "provider_type": sch.provider_type,
                "description": sch.description,
                "required_documents": sch.required_documents,
                "custom_requirements": sch.custom_requirements,
                "deadline": sch.deadline.isoformat() if sch.deadline else None,
                "source_url": sch.source_url,
                "is_sample": sch.is_sample,
                "last_verified": sch.last_verified.isoformat() if sch.last_verified else None,
            }
            if sch.is_sample or sch.last_verified is None:
                disclaimer = (
                    f"Notice: '{sch.name}' is marked {sch.data_status} with last_verified=null."
                )
    elif payload.scheme_id:
        sc = db.get(Scheme, payload.scheme_id)
        if sc and sc.is_active:
            target_record = {
                "type": "scheme",
                "code": sc.code,
                "name": sc.name,
                "jurisdiction": sc.jurisdiction,
                "description": sc.description,
                "required_documents": sc.required_documents,
                "deadline": sc.deadline.isoformat() if sc.deadline else None,
                "source_url": sc.source_url,
                "is_sample": sc.is_sample,
                "last_verified": sc.last_verified.isoformat() if sc.last_verified else None,
            }
            if sc.is_sample or sc.last_verified is None:
                disclaimer = (
                    f"Notice: '{sc.name}' is marked {sc.data_status} with last_verified=null."
                )
    elif payload.certificate_id:
        cert = db.get(Certificate, payload.certificate_id)
        if cert and cert.is_active:
            target_record = {
                "type": "certificate",
                "code": cert.code,
                "name": cert.name,
                "official_url": cert.official_url,
                "required_documents": cert.required_documents,
                "steps": cert.steps,
                "renewal_steps": cert.renewal_steps,
                "is_sample": cert.is_sample,
                "last_verified": cert.last_verified.isoformat() if cert.last_verified else None,
            }
            if cert.is_sample or cert.last_verified is None:
                disclaimer = (
                    f"Notice: '{cert.name}' is marked {cert.data_status} with last_verified=null."
                )

    sch_eval = evaluate_all_scholarships_for_user(db, user)
    scheme_rec = get_scheme_recommendations(db, user)

    eligible_names = [
        item.scholarship.name for item in sch_eval.eligible
    ] + [
        item.scheme.name for item in (scheme_rec.central_eligible + scheme_rec.karnataka_eligible)
    ]
    more_info_names = [
        item.scholarship.name for item in sch_eval.more_info_needed
    ] + [
        item.scheme.name for item in scheme_rec.more_info_needed
    ]

    context = {
        "target_record": target_record,
        "eligibility_summary": {
            "eligible_names": eligible_names,
            "more_info_names": more_info_names,
        },
    }
    return context, disclaimer


def ask_assistant(
    db: Session, user: User, payload: AssistantAskRequest
) -> AssistantAskResponse:
    """Process STT -> DB-grounded QA -> TTS with graceful fallback if AI is down."""
    stt = get_stt_provider()
    qa = get_assistant_provider()
    tts = get_tts_provider()

    ai_available = True
    fallback_used = False
    providers_used = {
        "stt": stt.provider_name if payload.audio_base64 else "none",
        "assistant": qa.provider_name,
        "tts": tts.provider_name if payload.include_audio else "none",
    }

    transcript = (payload.question or "").strip()
    if not transcript and payload.audio_base64:
        try:
            transcript = stt.transcribe(payload.audio_base64, payload.language)
        except AIServiceUnavailableError as exc:
            logger.warning("STT provider unavailable: %s", exc)
            ai_available = False
            fallback_used = True
            transcript = (
                "Which scholarships am I eligible for?"
                if payload.language == "en"
                else "ನನಗೆ ಅರ್ಹತೆ ಇರುವ ವಿದ್ಯಾರ್ಥಿವೇತನಗಳು ಯಾವುವು?"
            )
            providers_used["stt"] = "fallback"

    db_context, disclaimer = _build_non_pii_db_context(db, user, payload)

    try:
        answer_text, uncertain = qa.answer(transcript, payload.language, db_context)
    except AIServiceUnavailableError as exc:
        logger.warning("Assistant AI provider unavailable: %s", exc)
        ai_available = False
        fallback_used = True
        providers_used["assistant"] = "deterministic_fallback"
        answer_text, uncertain = MockGroundedAssistantProvider().answer(
            transcript, payload.language, db_context
        )
        prefix = (
            "AI ಸೇವೆ ಪ್ರಸ್ತುತ ಲಭ್ಯವಿಲ್ಲ; ಡೇಟಾಬೇಸ್ ಆಧಾರಿತ ಮಾಹಿತಿ ನೀಡಲಾಗುತ್ತಿದೆ: "
            if payload.language == "kn"
            else "AI service is currently unavailable; using grounded database fallback: "
        )
        answer_text = prefix + answer_text

    audio_out: str | None = None
    if payload.include_audio:
        try:
            audio_out = tts.synthesize(answer_text, payload.language)
        except AIServiceUnavailableError as exc:
            logger.warning("TTS provider unavailable: %s", exc)
            ai_available = False
            fallback_used = True
            providers_used["tts"] = "unavailable"
            audio_out = None

    return AssistantAskResponse(
        language=payload.language,
        transcript=transcript,
        answer_text=answer_text,
        audio_base64=audio_out,
        grounded_in_db=True,
        uncertain=uncertain,
        ai_service_available=ai_available,
        fallback_used=fallback_used,
        providers_used=providers_used,
        disclaimer=disclaimer,
    )

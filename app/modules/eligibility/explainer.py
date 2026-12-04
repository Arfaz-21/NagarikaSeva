"""DB-grounded explanation provider for deterministic eligibility results.

Design rules:
- The LLM/explainer ONLY explains results using content from our database.
- If unsure or information is missing from the DB record, it explicitly says so.
- Runs offline without external API keys using MockExplainerProvider.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from datetime import datetime

from pydantic import BaseModel

from app.core.config import get_settings
from app.modules.eligibility.models import EligibilityEvaluation, Scheme


class ExplanationOut(BaseModel):
    evaluation_id: str
    scheme_id: str
    scheme_name: str
    eligible: bool
    provider: str
    grounded_in_db: bool = True
    uncertain: bool
    is_sample: bool
    data_status: str
    last_verified: datetime | None
    summary: str
    question_answer: str | None = None
    disclaimer: str | None = None


class ExplainerProvider(ABC):
    """Interface for explaining eligibility evaluations strictly from DB state."""

    provider_name: str

    @abstractmethod
    def explain(
        self,
        scheme: Scheme,
        evaluation: EligibilityEvaluation,
        question: str | None = None,
    ) -> ExplanationOut:
        """Generate a grounded explanation without inventing rules, deadlines, or URLs."""


class MockExplainerProvider(ExplainerProvider):
    """Deterministic, DB-grounded mock explainer requiring zero API keys."""

    provider_name = "mock"

    def explain(
        self,
        scheme: Scheme,
        evaluation: EligibilityEvaluation,
        question: str | None = None,
    ) -> ExplanationOut:
        status_word = "ELIGIBLE" if evaluation.eligible else "NOT ELIGIBLE"
        parts: list[str] = [
            f"Based strictly on our database record for '{scheme.name}' ({scheme.code}), "
            f"your deterministic rule evaluation result is {status_word}."
        ]

        if evaluation.matched_conditions:
            matched_reasons = "; ".join(
                c.get("reason", "") for c in evaluation.matched_conditions
            )
            parts.append(f"Matched criteria: {matched_reasons}.")

        if evaluation.failed_conditions:
            failed_reasons = "; ".join(
                c.get("reason", "") for c in evaluation.failed_conditions
            )
            parts.append(f"Unmet criteria: {failed_reasons}.")

        if evaluation.missing_fields:
            parts.append(
                "Missing confirmed fields needed to evaluate completely: "
                + ", ".join(evaluation.missing_fields)
                + "."
            )

        if scheme.required_documents:
            parts.append(
                "Required documents listed in database: "
                + ", ".join(scheme.required_documents)
                + "."
            )

        uncertain = False
        qa_answer: str | None = None
        if question and question.strip():
            q = question.strip().lower()
            if "deadline" in q or "last date" in q or "due" in q:
                if scheme.deadline is not None:
                    qa_answer = f"According to the database record, the deadline is {scheme.deadline.isoformat()}."
                else:
                    uncertain = True
                    qa_answer = (
                        "I am not sure about the application deadline because it is not "
                        "recorded in our database (deadline is null)."
                    )
            elif "url" in q or "link" in q or "website" in q or "portal" in q:
                if scheme.source_url:
                    qa_answer = f"According to the database record, the source URL is {scheme.source_url}."
                else:
                    uncertain = True
                    qa_answer = (
                        "I am not sure about the official portal URL because no verified "
                        "source URL is recorded in our database (source_url is null)."
                    )
            elif "document" in q:
                if scheme.required_documents:
                    qa_answer = (
                        "Required documents recorded in the database: "
                        + ", ".join(scheme.required_documents)
                        + "."
                    )
                else:
                    uncertain = True
                    qa_answer = (
                        "I am not sure which documents are required because none are "
                        "listed in our database record."
                    )
            elif "why" in q or "reason" in q or "eligible" in q:
                qa_answer = " ".join(parts)
            else:
                uncertain = True
                qa_answer = (
                    "I am not sure how to answer that from the current database record. "
                    "I can only explain the stored scheme description, required documents, "
                    "recorded deadline/URL (if verified), and the deterministic rule results."
                )

        disclaimer: str | None = None
        if scheme.is_sample or scheme.last_verified is None:
            disclaimer = (
                f"Notice: This scheme record is marked '{scheme.data_status}' with "
                "last_verified = null. It has not yet been verified by a human reviewer."
            )

        return ExplanationOut(
            evaluation_id=evaluation.id,
            scheme_id=scheme.id,
            scheme_name=scheme.name,
            eligible=evaluation.eligible,
            provider=self.provider_name,
            grounded_in_db=True,
            uncertain=uncertain,
            is_sample=scheme.is_sample,
            data_status=scheme.data_status,
            last_verified=scheme.last_verified,
            summary=" ".join(parts),
            question_answer=qa_answer,
            disclaimer=disclaimer,
        )


def get_explainer_provider(provider_name: str | None = None) -> ExplainerProvider:
    """Return configured DB-grounded explainer provider."""
    selected = (provider_name or get_settings().explainer_provider).lower()
    if selected == "mock":
        return MockExplainerProvider()
    raise ValueError(f"Unsupported explainer provider: {selected}")

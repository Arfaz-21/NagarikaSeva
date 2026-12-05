"""Mock integration adapters (no scraping, no CAPTCHA bypass, no live portals)."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from app.modules.integrations.interfaces import (
    ApplicationStatusAdapter,
    DigiLockerAdapter,
    ScholarshipPortalAdapter,
)
from app.modules.integrations.schemas import (
    ApplicationStatusResult,
    DigiLockerFetchResult,
    MockDigiLockerDoc,
    MockPortalScholarshipItem,
    MockSubmissionResult,
    ScholarshipPortalListResult,
)


class MockDigiLockerAdapter(DigiLockerAdapter):
    """Simulated DigiLocker adapter returning dummy sample metadata only."""

    is_mock = True
    provider_label = "MOCK_DIGILOCKER"

    def fetch_documents(self, user_id: str) -> DigiLockerFetchResult:
        return DigiLockerFetchResult(
            is_mock=True,
            provider=self.provider_label,
            mock_notice=(
                "MOCK ADAPTER (MOCK_DIGILOCKER): Simulated response using dummy data only. "
                "No external DigiLocker API was contacted."
            ),
            documents=[
                MockDigiLockerDoc(
                    doc_type="aadhaar",
                    title="SAMPLE Masked Aadhaar Card",
                    issuer="SAMPLE_ISSUER",
                    is_sample=True,
                    dummy_fields={
                        "aadhaar_last4": "9999",
                        "masked_aadhaar": "XXXX-XXXX-9999",
                        "state": "Karnataka",
                    },
                ),
                MockDigiLockerDoc(
                    doc_type="income_certificate",
                    title="SAMPLE Income Certificate",
                    issuer="SAMPLE_REVENUE_DEPT",
                    is_sample=True,
                    dummy_fields={
                        "annual_family_income": 180000,
                        "state": "Karnataka",
                        "district": "Bengaluru Urban",
                    },
                ),
            ],
        )


class MockBuddy4StudyAdapter(ScholarshipPortalAdapter):
    """Simulated Buddy4Study adapter. Never scrapes portals or invents deadlines/URLs."""

    is_mock = True
    provider_label = "MOCK_BUDDY4STUDY"

    def list_sample_opportunities(self) -> ScholarshipPortalListResult:
        return ScholarshipPortalListResult(
            is_mock=True,
            provider=self.provider_label,
            mock_notice=(
                "MOCK ADAPTER (MOCK_BUDDY4STUDY): No scraping performed. "
                "Items are marked SAMPLE with last_verified=null, deadline=null, source_url=null."
            ),
            items=[
                MockPortalScholarshipItem(
                    code="SAMPLE-B4S-001",
                    title="SAMPLE: Mock Portal Post-Matric Scholarship",
                    provider_name="MOCK_BUDDY4STUDY",
                    is_sample=True,
                    data_status="SAMPLE",
                    last_verified=None,
                    deadline=None,
                    source_url=None,
                    note="SAMPLE entry only. Deadline and URL intentionally omitted until human verification.",
                )
            ],
        )


class MockApplicationStatusAdapter(ApplicationStatusAdapter):
    """Simulated external application submission & status polling adapter."""

    is_mock = True
    provider_label = "MOCK_APPLICATION_STATUS"

    def submit_application(
        self, scheme_code: str, payload: dict[str, Any]
    ) -> MockSubmissionResult:
        ref = f"MOCK-{scheme_code}-{uuid.uuid4().hex[:8].upper()}"
        return MockSubmissionResult(
            is_mock=True,
            provider=self.provider_label,
            external_reference=ref,
            status="MOCK_SUBMITTED",
            mock_notice=(
                "MOCK ADAPTER (MOCK_APPLICATION_STATUS): Application recorded in prototype mock adapter only. "
                "No government or scholarship portal submission occurred."
            ),
        )

    def check_status(self, external_reference: str) -> ApplicationStatusResult:
        return ApplicationStatusResult(
            is_mock=True,
            provider=self.provider_label,
            external_reference=external_reference,
            status="MOCK_UNDER_REVIEW",
            checked_at=datetime.now(UTC),
            mock_notice=(
                "MOCK ADAPTER (MOCK_APPLICATION_STATUS): Status simulated locally; "
                "not fetched from any external portal."
            ),
        )


def get_digilocker_adapter() -> DigiLockerAdapter:
    return MockDigiLockerAdapter()


def get_scholarship_portal_adapter() -> ScholarshipPortalAdapter:
    return MockBuddy4StudyAdapter()


def get_application_status_adapter() -> ApplicationStatusAdapter:
    return MockApplicationStatusAdapter()

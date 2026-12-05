"""Abstract interfaces for external citizen service integrations."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any

from app.modules.integrations.schemas import (
    ApplicationStatusResult,
    DigiLockerFetchResult,
    MockSubmissionResult,
    ScholarshipPortalListResult,
)


class DigiLockerAdapter(ABC):
    """Interface for DigiLocker document fetch."""

    is_mock: bool
    provider_label: str

    @abstractmethod
    def fetch_documents(self, user_id: str) -> DigiLockerFetchResult:
        """Fetch available documents for a citizen."""


class ScholarshipPortalAdapter(ABC):
    """Interface for scholarship discovery portals (e.g., Buddy4Study)."""

    is_mock: bool
    provider_label: str

    @abstractmethod
    def list_sample_opportunities(self) -> ScholarshipPortalListResult:
        """Return scholarship catalog items without scraping."""


class ApplicationStatusAdapter(ABC):
    """Interface for external application submission and status tracking."""

    is_mock: bool
    provider_label: str

    @abstractmethod
    def submit_application(
        self, scheme_code: str, payload: dict[str, Any]
    ) -> MockSubmissionResult:
        """Submit application to portal adapter."""

    @abstractmethod
    def check_status(self, external_reference: str) -> ApplicationStatusResult:
        """Check current status of an application."""

"""Imports all ORM models so SQLAlchemy Base.metadata & Alembic see every table."""

from app.core.database import Base  # noqa: F401
from app.modules.applications.models import Application  # noqa: F401
from app.modules.auth.models import OTPChallenge, User  # noqa: F401
from app.modules.certificates.models import Certificate  # noqa: F401
from app.modules.consent.models import ConsentRecord  # noqa: F401
from app.modules.documents.models import Document  # noqa: F401
from app.modules.eligibility.models import EligibilityEvaluation, Scheme  # noqa: F401
from app.modules.notifications.models import Notification  # noqa: F401
from app.modules.scholarships.models import Scholarship  # noqa: F401
from app.modules.users.models import CitizenProfile  # noqa: F401

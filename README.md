# Citizen Services Platform

The platform brings together scholarships, certificate services and government schemes for Indian citizens. ScholarEase helps students shortlist scholarships, check requirements and prepare documents before applying through the provider's portal.

**[Run ScholarEase locally](docs/Quickstart.md)** · [Architecture, catalogue review and tests](docs/ScholarEase.md)

## Student workflow

1. Open `/scholarship` as a guest. Enter study details and compare up to three awards. Unanswered conditions stay unknown.
2. Choose **Apply now** to sign in and prepare an application. Review any answers you import into your profile.
3. Check extracted values against the original documents. Correct errors and review expiry warnings before confirming.
4. Save and validate your draft. Preview it, confirm the simulation and find your receipt in Applications. See the [vault walkthrough](docs/ScholarEase.md#vault-and-simulated-applications).
5. Verify deadlines and eligibility with the provider. The workspace does not submit a government application.

## Where to make changes

| Area | Starting point |
| --- | --- |
| React navigation and student sessions | `frontend/src/pages/ScholarEase.jsx` |
| Document review and award components | `frontend/src/features/scholar/` |
| FastAPI routes and storage | `backend/scholar_api.py` |
| Eligibility and document comparisons | `backend/scholar_rules.py` and `backend/scholar_review.py` |
| OCR and field extraction | `backend/scholar_extract.py` and `backend/scholar_layout.py` |

The [platform API reference](docs/API_DOCUMENTATION.md) covers the broader project. For current ScholarEase endpoints and limitations, use the [ScholarEase guide](docs/ScholarEase.md).

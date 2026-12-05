# AI-Powered Citizen Services Platform (Backend Prototype)

A modular FastAPI monolith prototype for citizen service discovery, consent-gated document processing, Aadhaar masking, deterministic 3-state eligibility evaluation, bilingual voice assistant, and expiry notifications.

## Modules (All Routes Under `/api/v1`)

- `app/modules/auth`: Registration, password login, mock OTP login (`POST /api/v1/auth/send-otp`, `POST /api/v1/auth/verify-otp`), JWT, `citizen` & `admin` roles.
- `app/modules/users`: Citizen profile (`income`, `category`, SSLC/PUC marks, `occupation`, `bank_name`, farming/dairy/business answers) and full data deletion (`DELETE /api/v1/users/me`).
- `app/modules/consent`: Consent gating (`POST /api/v1/consents`) and mandatory parental consent for users under 18 (`POST /api/v1/consents/parental`).
- `app/modules/documents`: Upload (`POST /api/v1/documents`), synchronous in-memory Aadhaar masking before saving (deletes and rejects on failure; stores only `aadhaar_last4`), Fernet encryption at rest, FastAPI `BackgroundTasks` OCR extraction (`mock`, `tesseract`, `paddleocr`), confidence scoring (`GET /api/v1/documents/{id}/extraction`), `issue_date`/`expiry_date`, and mandatory user confirmation (`PUT /api/v1/documents/{id}/confirm`).
- `app/modules/eligibility`: Deterministic 3-state JSON rule engine (`ELIGIBLE`, `MORE_INFO_NEEDED`, `NOT_ELIGIBLE`) and DB-grounded explainer.
- `app/modules/scholarships`: Government & private scholarships (`GET /api/v1/scholarships/eligible`) and per-scholarship missing/expiring document checklists (`GET /api/v1/scholarships/{id}/checklist`, e.g., `sbi_passbook`).
- `app/modules/certificates`: Searchable certificate guides, official links, steps, and renewal/expiry alerts (`GET /api/v1/certificates`, `GET /api/v1/certificates/my-alerts`).
- `app/modules/schemes`: Central & Karnataka scheme questionnaire (`POST /api/v1/schemes/questionnaire`), recommendations (`GET /api/v1/schemes/recommendations`), and details.
- `app/modules/applications`: Mock adapter submissions and manual application status tracking (`POST /api/v1/applications/manual`, `PATCH /api/v1/applications/{id}/status`).
- `app/modules/assistant`: Bilingual (`en` / `kn`) STT -> DB-grounded QA -> TTS (`POST /api/v1/assistant/ask`) with `Mock`, `Gemini`, and `Bhashini` provider interfaces and resilient fallback when AI services are down.
- `app/modules/form_fill`: Maps confirmed profile & document attributes to a mock scholarship form (`POST /api/v1/form-fill/scholarships/{id}/preview`).
- `app/modules/notifications`: Daily expiry check scheduler ([app/core/scheduler.py](file:///c:/PBL/app/core/scheduler.py)) and in-app reminders (`GET /api/v1/notifications`).
- `app/modules/integrations`: Mock adapters (`MOCK_DIGILOCKER`, `MOCK_BUDDY4STUDY`, `MOCK_APPLICATION_STATUS`).
- `app/modules/admin`: Admin-only CRUD, rule management, verification (`last_verified`), and manual expiry check trigger (`POST /api/v1/admin/jobs/run-expiry-check`).

## Quickstart (Runs Offline Without API Keys)

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

## Running Tests

```powershell
.\.venv\Scripts\python.exe -m pytest -v
```

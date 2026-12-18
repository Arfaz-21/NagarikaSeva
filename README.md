# NagarikaSeva (ನಾಗರಿಕ ಸೇವೆ) — AI-Powered Citizen Services Platform

A unified bilingual (**English + ಕನ್ನಡ**, plus **Hindi** in the Voice Assistant) React platform that helps Indian citizens — with a focus on **Karnataka State** and **Central Government** services — discover **Government Schemes**, explore **Government Exams & Recruitments**, find **Scholarships** via **ScholarEase** (OCR & auto-fill), track **Certificates**, and interact using the **SevaMitra Voice Assistant**.

**[Run ScholarEase locally](docs/Quickstart.md)** · **[ScholarEase Architecture & Tests](docs/ScholarEase.md)** · **[API Reference](docs/API_DOCUMENTATION.md)**

---

## Opening UI & Platform Flow

When you open the app at `/`, the layout (`frontend/src/components/layout/Layout.jsx`) presents a clean blue-themed workspace:

- **Left Sidebar Navigation**:
  - **Home** (`/`)
  - **Scholarships** (`/scholarship`)
  - **Certificates** (`/certificates`)
  - **Gov Schemes** (`/schemes`)
  - **Government Job** (`/jobs`)
- **Top Header Bar**:
  - **English / ಕನ್ನಡ** language toggle synced across the app (`AppContext`)
  - User profile avatar
- **Floating Assistant**:
  - **SevaMitra Voice Assistant** (`VoiceChat.jsx`) available across all dashboards

---

## Modules Integrated

### Module 1: Government Schemes (`frontend/src/schemes/`)
- **Browser-Only Execution**: Runs 100% in the browser from `frontend/src/schemes/data/schemes.json` and `matchSchemes.js`; answers stay in `localStorage` on your device.
- **Explore Screen (`/schemes`)**: Featured carousel, instant search, dynamic totals (see `schemes.json`), and Categories / Ministries / Departments tabs.
- **6-Step Wizard (`/schemes/find`) & Update Answers**: Guided profile flow with **Update Answers** (`/schemes/find?step=6`) on `/schemes/results`.
- **Results & Details Modal (`/schemes/results`)**: Transparent `met / to check / failed` criterion counts, 4-tab modal, and **Get Certificate →** links redirecting to `/certificates?doc=<name>`.

### Module 2: Government Exams & Recruitments (`frontend/src/jobs/`)
- **Browser-Only Execution**: Single-source `frontend/src/jobs/data/jobs.json` and `matchJobs.js`.
- **Central (`/jobs/central`) & Karnataka (`/jobs/karnataka`)**: Minimal cards (Exam Name, Organizer, Open/Close Dates), category dropdowns, and current-date expiry separation (`isJobExpired` + `todayIST()`).
- **4-Tab Job Details Modal (`JobDetailsModal.jsx`)**: Overview (Posts & Salary rowwise), Qualification & Age Limit, Required Documents (`Get Certificate →` to `/certificates?doc=<name>`), and How to Apply.
- **6-Step Job Eligibility Checker (`/jobs/eligibility` → `/jobs/results`)**: Evaluates eligibility locally and keeps an **Update Answers** shortcut.

### Module 3: Certificates & Document Redirects (`frontend/src/certificates/` + `backend/certificates/`)
- **18 Bilingual Services**: English + ಕನ್ನಡ titles, processing times, validity, required documents, and Online/Offline steps with offline fallback (`FALLBACK_CERTIFICATES`).
- **Deep-Linked Guide (`?doc=<name>`)**: Redirecting from any Scheme or Govt Exam opens that certificate's popup modal with an **Apply Here — Official Portal** CTA (`findMatchingCertificates()`).
- **Certificate reminders** use dates confirmed in ScholarEase and start one calendar month before expiry. Open a reminder to see the matching certificate guide. Visiting an official portal does not create a record.

### Module 4: Scholarships — ScholarEase (`frontend/src/features/scholar/` + FastAPI `backend/`)
- **Student Workflow (`/scholarship/*`, `/onboarding`)**:
  1. Open `/scholarship` and register or sign in to browse the catalogue. Select **Check my eligibility** beside Search to filter by education, family income range and category.
  2. Use Document Vault to upload documents (Aadhaar, Income & Caste Certificate, Marks Card), review OCR-extracted fields, and track expiry/renewal alerts.
  3. Choose **Apply now** to prepare, validate, and save a draft application before visiting the official scholarship portal.
- Powered by the Python FastAPI backend (`backend/main.py`, `backend/scholar_api.py`, `backend/scholar_extract.py`, `backend/scholar_rules.py`) on port `8000`.

### Module 5: SevaMitra Voice Assistant (`frontend/src/components/voice/` + `services/voice/` + `backend/src/`)
- Supports **English (`en`)**, **Kannada (`kn`)**, and **Hindi (`hi`)** with browser Speech-to-Text, Text-to-Speech, and audio barge-in (`AudioBargeInDetector.js`).
- Context-aware Q&A (`WebsiteContext`) backed by Express (`backend/src/server.js`, port `3000`), domain guardrails + PII redaction (`domainGuard.js`), safe UI navigation/field highlighting (`actionExecutor.js`), and local Ollama (`qwen3:4b`).

---

## Project Structure

```text
NagarikaSeva/
├── frontend/                        # React 18 + Vite + Tailwind CSS application
│   ├── src/
│   │   ├── components/              # common, layout, scholarship, voice (VoiceChat)
│   │   ├── context/                 # AppContext, ToastContext, WebsiteContext
│   │   ├── features/scholar/        # ScholarEase Finder, Vault, Expiry, & Autofill
│   │   ├── schemes/                 # Browser-only Government Schemes module
│   │   ├── jobs/                    # Browser-only Government Exams module
│   │   ├── certificates/            # Certificates catalog, ?doc= guide, & renewal tracker
│   │   ├── pages/                   # Home, ScholarEase, Onboarding, CertificateDashboard, SchemesDashboard
│   │   ├── services/                # api.js (Express :3000 + FastAPI :8000) & voice/
│   │   └── App.jsx                  # Combined router (/scholarship/*, /certificates, /schemes/*, /jobs/*)
│   ├── vitest.config.js             # Unit tests (.test.js & .test.jsx)
│   └── package.json
├── backend/
│   ├── certificates/                # Certificates REST endpoints (Express :3000)
│   ├── src/                         # SevaMitra Voice Assistant Express API (:3000) + Ollama
│   ├── main.py                      # ScholarEase FastAPI server (:8000)
│   ├── scholar_*.py / ocr.py        # ScholarEase OCR, rules engine, & autofill
│   └── package.json / requirements.txt
├── demo/                            # Sample PDFs and ScholarEase demo guide
├── docs/                            # Quickstart.md, ScholarEase.md, API_DOCUMENTATION.md
└── README.md
```

---

## Quick Start

### 1. Frontend (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```
Schemes, Govt Exams, and Certificates (offline catalog fallback) run immediately in the browser.

### 2. Voice Assistant & Certificates Backend (`http://127.0.0.1:3000`)
```bash
cd backend
npm install
npm start
```
*(For live Voice Assistant replies, start Ollama locally with `qwen3:4b`.)*

### 3. ScholarEase / Scholarships FastAPI Backend (`http://localhost:8000`)
See [docs/Quickstart.md](docs/Quickstart.md) for Python virtual environment setup, seeding (`backend/seed.py`), and running `uvicorn backend.main:app --port 8000`.

### 4. Validation, Tests & Production Build
```bash
cd frontend
npm run validate:jobs   # Validates officialDomains.js & schema for jobs.json
npm test -- --run       # Runs all Vitest unit tests (Schemes, Jobs, & ScholarEase)
npm run build           # Builds production bundle into frontend/dist/
```

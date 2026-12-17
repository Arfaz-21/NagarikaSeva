# NagarikaSeva (ನಾಗರಿಕ ಸೇವೆ) — AI-Powered Citizen Services Platform

A unified bilingual (**English + ಕನ್ನಡ**) React platform that helps Indian citizens — with a focus on **Karnataka State** and **Central Government** services — discover **Government Schemes**, explore **Government Exams & Recruitments**, check **Scholarships** via document OCR, and track **Certificates**.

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
- **Home Page (`frontend/src/pages/Home.jsx`)**:
  - Blue hero banner (`Citizen Services Platform`) with **Get Started →** and **Voice Assistant** actions
  - Highlight pills (**AI-Powered**, **Secure**, **Voice Assistant**)
  - Four dashboard cards linking directly to **Scholarship Dashboard**, **Certificate Dashboard**, **Government Schemes**, and **Government Jobs**

---

## Module 1: Government Schemes (`frontend/src/schemes/`)

Clicking **Gov Schemes** in the sidebar or **Open Dashboard →** on the Home page launches the **Government Schemes** module (`/schemes`), inspired by `myscheme.gov.in` and styled in NagarikaSeva's blue primary design system.

**Privacy & Execution Model:** Schemes runs **100% in the browser** from a single data and engine source (`frontend/src/schemes/data/schemes.json` and `frontend/src/schemes/engine/matchSchemes.js`). Wizard answers (gender, age, caste, minority status, disability, BPL status, income) stay in `localStorage` on your device and are never sent to a server.

### 1. Opening Explore Screen (`/schemes` — `ExplorePage.jsx`)
- **Featured Scheme Carousel**: Blue gradient banner rotating through featured Central & Karnataka schemes (`featured: true` in `schemes.json`).
- **Hero Search & CTA Card**:
  - **Find Schemes For You →** CTA leading to the 6-step eligibility wizard (`/schemes/find`)
  - Instant keyword/ministry/tag search input with autocomplete and full search submission (`/schemes/results?q=...`)
- **Summary Stat Cards** (computed dynamically from `schemes.json`):
  - **Total Schemes**, **Central Schemes**, and **Karnataka Schemes** (see `schemes.json`)
- **3 Explorer Tabs**: **Categories** (15 categories), **Central Ministries**, and **Karnataka Departments**.

### 2. Personalized Eligibility Wizard (`/schemes/find` — `WizardPage.jsx`)
A 6-step guided questionnaire (`schemes.profile.v2` in `profileStorage.js`) with progress dots, step validation, **Reset Form**, and automatic `localStorage` persistence:
1. **Personal Information**: Gender cards, Age (`5`–`100` years), conditional Marital Status when `Female` is selected.
2. **Location**: All 36 states & union territories + Rural/Urban area.
3. **Category, Minority & Disability**: Social Category (`General`, `OBC`, `SC`, `ST`, `EWS`), Minority status, Disability status + conditional Disability `%` (`1%`–`100%`).
4. **Student & Occupation**: Student status, Occupation (with Dairy Ownership when `Farmer`), optional qualification level.
5. **BPL & Income**: BPL ration card status + conditional family/guardian annual income.
6. **Review Summary**: Section edit shortcuts and **Show my schemes →**.

### 3. Scheme Results & Details Modal (`/schemes/results` — `ResultsPage.jsx`)
- **Search & Multi-Filter Bar**: Filter by keyword, Level, Category, Ministry, Sort, and toggle **Show not eligible schemes** (12 cards per page).
- **Eligibility Cards**: Shows Central/Karnataka badge, category, ministry, benefits summary, **Eligible / Partially Eligible / Not Eligible** status with transparent **`met / to check / failed`** criterion counts and a 3-color indicator bar (so unknown criteria are shown as *to check* rather than failed misses), **View Details**, and **Apply**.
- **4-Tab Scheme Details Modal**: **Overview**, **Eligibility** (Matched / Failed / Unknown criteria), **Documents** (`Get Certificate →` redirects to `/certificates?doc=<name>` with that certificate's guide popup), and **Apply**.
- **Update Answers**: Clicking **Update Answers** at the top of `/schemes/results` reopens `/schemes/find?step=6` (or any completed step dot) with saved answers preserved so criteria can be modified anytime.

---

## Module 2: Government Exams & Recruitments (`frontend/src/jobs/`)

Clicking **Government Job** in the sidebar or **Open Dashboard →** on the Home page launches the **Government Exams & Recruitments** module (`/jobs`).

**Privacy & Execution Model:** Like Schemes, Govt Exams runs **100% in the browser** from a single data and engine source (`frontend/src/jobs/data/jobs.json` and `frontend/src/jobs/engine/matchJobs.js`), so candidate answers never leave the device and no extra Express server is required.

### 1. Central & Karnataka Recruitment Dashboards (`/jobs/central`, `/jobs/karnataka`)
- **Dual Portals**: Dedicated dashboards for **Central Government** and **Karnataka State Government** recruitments (see `frontend/src/jobs/data/jobs.json`).
- **Clean Recruitment Cards**: Each card displays **Exam Name**, **Organizing Body**, **Opening & Closing Dates**, **View Details**, and **Apply** (linking directly to verified official portals).
- **Search, Category & Date Expiry Filters**:
  - Category dropdown tailored to Central (`Banking`, `Railways`, `Defence`, `Sports Quota`) and Karnataka (`Fire & Emergency`, `Forest Department`, `School Education`, `Judiciary / Courts`, `Power / KPTCL`).
  - Current-date expiry separation (`isJobExpired(job, todayIST())`) with **All Dates**, **Active & Upcoming**, and **Already Expired** filters, plus a separate **Already Expired Exams** section.

### 2. Tabbed Job Details Modal (`JobDetailsModal.jsx`)
- **Overview**: Posts & Vacancies (rowwise), Expected Salary / Stipend (rowwise), Open & Close Dates, Apply Mode & Fee, and Selection Process.
- **Qualification & Age Limit**: Educational qualification summary, minimum level, age range, cutoff date, and category-wise relaxations.
- **Required Documents**: Document checklist with **Get Certificate →** links navigating to `/certificates?doc=<name>` so the matching certificate popup and **Apply Here** guide open directly.
- **How to Apply**: Step-by-step instructions plus official portal/notification footer links.

### 3. Step-by-Step Job Eligibility Checker (`/jobs/eligibility` → `/jobs/results`)
1. **Personal**: Gender (3 icon cards — required) and Date of Birth (past dates only — required).
2. **Location**: All 28 states dropdown (required) + optional Kannada (read/write) check when `Karnataka` is selected.
3. **Category**: Social Category (`General`, `OBC`, `SC`, `ST`, `EWS` — required), optional Disability Yes/No, and conditional Disability `%` (`1%`–`100%`).
4. **Education**: Highest qualification (`Below 10th` to `Postgraduate or above` — required) and optional Stream text field.
5. **Sports (Optional)**: Conditional sport (23 sports), highest level, best result, and year (last 15 years).
6. **Review & Matching Results**: Summary review with edit links leading to `/jobs/results` with active/expired date filtering.

All notification and application URLs use `https://` and are validated against `frontend/src/jobs/config/officialDomains.js`.

---

## Module 3: Certificates & Document Redirects (`frontend/src/certificates/` + `backend/certificates/`)

Clicking **Certificates** in the sidebar or **Get Certificate →** inside any Scheme or Govt Exam opens the **Certificate Dashboard** (`/certificates`).

- **Deep-Linked Document Guide (`?doc=<name>`)**: Navigating from a required document (e.g., *Aadhaar Card*, *Income Certificate*, *Caste Certificate*, *PwBD / Disability Certificate*, *Ration Card*, *Domicile*) automatically matches the catalog service via `findMatchingCertificates()`, pops open its **Application Guide Modal** with Online/Offline steps and an **Apply Here — Official Portal** button, and highlights/expands the matching card.
- **18 Government Certificate & ID Services**: Bilingual names (English + ಕನ್ನಡ), processing times, validity, required document lists, and step-by-step online/offline procedures with local fallback data (`FALLBACK_CERTIFICATES`) when offline.
- **Renewal Tracking**: Tracks user certificates (`MyCertificatesList`), highlights expiring/expired certificates (`<= 30 days`), auto-tracks certificates when visiting portals, and lets users add/delete tracked certificates (`AddCertificateModal`).

---

## Project Structure

```text
NagarikaSeva/
├── frontend/                        # React 18 + Vite + Tailwind CSS application
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/              # Button, Card, Input, Modal, Spinner, Skeleton, ErrorBoundary
│   │   │   ├── layout/              # Layout.jsx (sidebar + top bar)
│   │   │   ├── scholarship/         # Document upload, OCR display, eligibility & auto-fill PoC
│   │   │   └── voice/               # VoiceButton, VoiceChat, Waveform
│   │   ├── context/                 # AppContext (language/user) & ToastContext
│   │   ├── pages/
│   │   │   ├── Home.jsx             # Opening landing dashboard
│   │   │   ├── ScholarshipDashboard.jsx
│   │   │   ├── CertificateDashboard.jsx
│   │   │   └── SchemesDashboard.jsx # Nested <Outlet /> wrapper for /schemes/*
│   │   ├── schemes/                 # Single-source browser-only Government Schemes module
│   │   │   ├── data/                # schemes.json, categories.json, states.json, VERIFY.md
│   │   │   ├── engine/              # matchSchemes.js & matchSchemes.test.js
│   │   │   ├── i18n/                # en.js, kn.js, useT.js
│   │   │   ├── pages/               # ExplorePage.jsx, WizardPage.jsx, ResultsPage.jsx, TrackerPage.jsx
│   │   │   ├── services/            # schemesService.js, profileStorage.js, trackerService.js
│   │   │   └── styles/              # tokens.js
│   │   ├── jobs/                    # Single-source browser-only Government Exams module
│   │   │   ├── components/          # JobDetailsModal.jsx
│   │   │   ├── config/              # officialDomains.js
│   │   │   ├── data/                # jobs.json, categories.json, VERIFY.md
│   │   │   ├── engine/              # matchJobs.js & matchJobs.test.js
│   │   │   ├── i18n/                # en.js, kn.js, useJobT.js
│   │   │   ├── pages/               # JobsHome, JobsDashboard, EligibilityChooser, JobsResults, JobsTracker
│   │   │   ├── scripts/             # validateJobs.js
│   │   │   └── services/            # jobsService.js, jobsApi.js, profileStorage.js, trackerService.js
│   │   ├── certificates/            # Certificates UI, fallback catalog, & tracking modals
│   │   │   ├── components/          # CertificateCard, MyCertificatesList, AddCertificateModal
│   │   │   ├── CertificateDashboard.jsx
│   │   │   └── certificateApi.js    # API client, offline fallback, & ?doc= matcher
│   │   ├── services/api.js          # Axios API client (http://localhost:3000/api)
│   │   └── App.jsx                  # Router configuration (/schemes/*, /jobs/*, /certificates)
│   └── package.json
├── backend/                         # Express API server for Certificates
│   ├── certificates/                # certificateData, certificateController, certificateRoutes
│   ├── src/server.js                # Express server (port 3000, /api/certificates & /api/user-certificates)
│   └── package.json
├── docs/
│   └── API_DOCUMENTATION.md         # REST API contract reference
├── CLAUDE.md                        # Project context summary
└── README.md
```

---

## Quick Start

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Runs at `http://localhost:5173` (Schemes, Govt Exams, and Certificates offline fallback work immediately).

### Certificates Backend Setup (Optional — for persistent API tracking)
```bash
cd backend
npm install
npm start
```
Runs at `http://localhost:3000` (`/api/health`, `/api/certificates`, `/api/certificates/search`, `/api/user-certificates`).

### Validation, Tests & Production Build
```bash
cd frontend
npm run validate:jobs   # Validates officialDomains.js allowlist & schema for jobs.json
npm test -- --run       # Runs Vitest unit tests (matchSchemes.test.js + matchJobs.test.js)
npm run build           # Builds production bundle into frontend/dist/
```

# NagarikaSeva (ನಾಗರಿಕ ಸೇವೆ) — AI-Powered Citizen Services Platform

A unified bilingual (**English + ಕನ್ನಡ**) React platform that helps Indian citizens — with a focus on **Karnataka State** and **Central Government** services — discover **Government Schemes**, check **Scholarships** via document OCR, and track **Certificates**.

---

## Opening UI & Platform Flow

When you open the app at `/`, the layout (`frontend/src/components/layout/Layout.jsx`) presents a clean blue-themed workspace:

- **Left Sidebar Navigation**:
  - **Home** (`/`)
  - **Scholarships** (`/scholarship`)
  - **Certificates** (`/certificates`)
  - **Gov Schemes** (`/schemes`)
- **Top Header Bar**:
  - **English / ಕನ್ನಡ** language toggle synced across the app (`AppContext`)
  - User profile avatar
- **Home Page (`frontend/src/pages/Home.jsx`)**:
  - Blue hero banner (`Citizen Services Platform`) with **Get Started →** and **Voice Assistant** actions
  - Highlight pills (**AI-Powered**, **Secure**, **Voice Assistant**)
  - Three dashboard cards linking directly to **Scholarship Dashboard**, **Certificate Dashboard**, and **Government Schemes**

---

## Government Schemes Module (`frontend/src/schemes/`)

Clicking **Gov Schemes** in the sidebar or **Open Dashboard →** on the Home page launches the **Government Schemes** module (`/schemes`), inspired by `myscheme.gov.in` and styled in NagarikaSeva's blue primary design system.

**Privacy & Execution Model:** Schemes runs **100% in the browser** from a single data and engine source (`frontend/src/schemes/data/schemes.json` and `frontend/src/schemes/engine/matchSchemes.js`). Wizard answers (gender, age, caste, minority status, disability, BPL status, income) stay in `localStorage` on your device and are never sent to a server.

### 1. Opening Explore Screen (`/schemes` — `ExplorePage.jsx`)
- **Featured Scheme Carousel**: A blue gradient banner rotating through featured Central & Karnataka schemes (`featured: true` in `schemes.json`), showing scheme title, benefits summary, level badge (`Central Scheme` / `Karnataka State`), and a **View Details** button.
- **Hero Search & CTA Card**:
  - `#GOVERNMENTSCHEMES / #FINDSCHEMESFORYOU` badge
  - **Find Schemes For You →** primary CTA button leading to the 6-step eligibility wizard (`/schemes/find`)
  - Instant keyword/ministry/tag search input with live autocomplete dropdown (up to 6 results) and full search submission (`/schemes/results?q=...`)
- **Summary Stat Cards** (computed dynamically from `schemes.json`):
  - **Total Schemes** (see `schemes.json`) → opens `/schemes/results`
  - **Central Schemes** (see `schemes.json`) → opens `/schemes/results?level=central`
  - **Karnataka Schemes** (see `schemes.json`) → opens `/schemes/results?level=state`
- **3 Explorer Tabs**:
  1. **Categories**: 15 categories (`Agriculture`, `Banking, Financial Services & Insurance`, `Business & Entrepreneurship`, `Education & Learning`, `Health & Wellness`, `Housing & Shelter`, `Public Safety, Law & Justice`, `Science, IT & Communications`, `Skills & Employment`, `Social Welfare & Empowerment`, `Sports & Culture`, `Transport & Infrastructure`, `Travel & Tourism`, `Utility & Sanitation`, `Women and Child`) with dynamic scheme counts.
  2. **Central Ministries**: Cards grouped by Central Ministry with **View All / Show Less** toggle.
  3. **Karnataka Departments**: Cards grouped by Karnataka State department with **View All / Show Less** toggle.

### 2. Personalized Eligibility Wizard (`/schemes/find` — `WizardPage.jsx` — Updated v2 Flow)
A 6-step guided questionnaire (`schemes.profile.v2` in `profileStorage.js`) with progress dots, step validation, **Reset Form**, and automatic `localStorage` persistence:

1. **Personal Information**:
   - Gender cards (`Male`, `Female`, `Transgender`)
   - Age `<select>` (`5`–`100` years)
   - Conditional **Marital Status** `<select>` when `Female` is selected (`Single / Unmarried`, `Married`, `Widow`, `Divorced / Separated`)
2. **Location**:
   - State / UT dropdown with **all 36 states and union territories** (alphabetical)
   - Area of Residence MCQ (`Rural`, `Urban`) (District field removed)
3. **Category, Minority & Disability** (Progressive reveal):
   - Social Category select (`General`, `OBC`, `SC`, `ST`, `EWS`)
   - **Are you from a minority community?** (`Yes` | `No` MCQ)
   - **Do you have a disability?** (`Yes` | `No` MCQ) + conditional **Percentage of disability** dropdown (`1%` to `100%`) when Yes
4. **Student & Occupation**:
   - **Are you a student?** (`Yes` | `No` MCQ)
   - If **No**: Occupation `<select>` (`Farmer`, `Self-Employed / Business`, `Employed`, `Unemployed`, `Homemaker`, `Retired` — student option excluded). If **Yes**, occupation is automatically set to student.
   - Optional qualification level question.
   - Conditional **Dairy Ownership** (`Yes` / `No`) when `Farmer` is selected.
5. **BPL & Income**:
   - **Do you belong to the BPL category (BPL ration card)?** (`Yes` | `No` MCQ)
   - If **No**: Typed numeric family annual income input (`₹` prefix, Indian number formatting `2,50,000`).
   - If **Yes** and **Student = Yes**: Typed numeric parent/guardian annual income input.
   - If **Yes** and **Student = No**: Income not required.
6. **Review Summary**:
   - Read-only profile summary grouped by step with **Edit** shortcuts per section and **Show my schemes →** submission (preferred category question removed).

### 3. Scheme Results & Details Modal (`/schemes/results` — `ResultsPage.jsx`)
- **Search & Multi-Filter Bar**: Filter by keyword, Level (`All Levels`, `Central Schemes`, `Karnataka Schemes`), Category, Ministry, Sort (`Best Match`, `A - Z`), and toggle **Show not eligible schemes** (paginated at 12 cards per page).
- **Non-Karnataka State Notice**: If a user selects another state, shows a banner: *"State schemes for [State] are not available yet. Showing Central schemes."*
- **Eligibility Cards**: Shows Central/Karnataka badge, category, ministry, benefits summary, **Eligible / Partially Eligible / Not Eligible** status with transparent **`met / to check / failed`** criterion counts and segmented indicator bar (so skipped/unknown questions are clearly shown as *to check* rather than failed misses), **View Details** button, and **Apply** button.
- **4-Tab Scheme Details Modal**:
  - **Overview**: Scheme tag & bilingual title (`LEVEL · category · Name (ಕನ್ನಡ ಹೆಸರು)`), Benefits Summary, Ministry / Department, Key Coverage & Highlights (Coverage, Age Limit, Documents count, Apply Mode, `#tags`), and Source Note & Helpline / Official Portal link.
  - **Eligibility**: Criteria-by-criteria breakdown (**Matched**, **Failed**, **Unknown**) comparing expected rule values against your wizard answers.
  - **Documents**: Required document checklist where **certificates and Aadhaar cards** include a **Get Certificate →** button navigating to `/certificates`.
  - **Apply**: Numbered step-by-step instructions + **Apply Now** / **Apply on Official Portal** action linking to `apply_url`.

### 4. Matching Engine, Data & Bilingual Support
- **Matching Engine (`frontend/src/schemes/engine/matchSchemes.js`)**: Pure JavaScript rule evaluator running locally in the browser across Central & Karnataka (`KA`) schemes checking gender, age, area, social category, minority status, disability percentage, student status, occupation, BPL status, and typed annual income (`maxAnnualIncome`). Unit-tested in `matchSchemes.test.js` (`7` test suites).
- **Schemes Dataset (`frontend/src/schemes/data/schemes.json`)**: Central & Karnataka State schemes dataset (see `schemes.json` for exact current entries and counts), including **VB–G RAM G Act**, **Bidaai (Shaadi Bhagya) Scheme**, **Anna Bhagya** (`ahara.karnataka.gov.in`, helpline `1967 / 1800-425-9339`), **Gruha Lakshmi**, **Gruha Jyothi**, **Shakti**, **Yuva Nidhi**, **PM-KISAN**, and **Ayushman Bharat PM-JAY**.
- **Translations (`frontend/src/schemes/i18n/`)**: English (`en.js`), Kannada (`kn.js`), and `useT.js` hook synced with `AppContext`.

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
│   │   ├── services/api.js          # Axios API client
│   │   └── App.jsx                  # Router configuration
│   └── package.json
├── backend/                         # Shared backend workspace package manifest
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
Runs at `http://localhost:5173`.

### Run Tests & Production Build
```bash
cd frontend
npm test        # Runs Vitest unit tests (matchSchemes.test.js)
npm run build   # Builds production bundle into frontend/dist/
```

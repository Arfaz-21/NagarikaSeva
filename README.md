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
  - Blue hero banner (`ನಾಗರಿಕ ಸೇವೆ — AI-Powered Citizen Services Platform`) with **Get Started →** and **Voice Assistant** actions
  - Highlight pills (**AI-Powered**, **Secure**, **Voice Assistant**)
  - Three dashboard cards linking directly to **Scholarship Dashboard**, **Certificate Dashboard**, and **Government Schemes**

---

## Government Schemes Module (`frontend/src/schemes/`)

Clicking **Gov Schemes** in the sidebar or **Open Dashboard →** on the Home page launches the **Government Schemes** module (`/schemes`), inspired by `myscheme.gov.in` and styled in NagarikaSeva's blue primary design system.

### 1. Opening Explore Screen (`/schemes` — `ExplorePage.jsx`)
- **Featured Scheme Carousel**: A blue gradient banner rotating through featured Central & Karnataka schemes (`featured: true` in `schemes.json`), showing scheme title, benefits summary, level badge (`Central Scheme` / `Karnataka State`), and a **View Details** button.
- **Hero Search & CTA Card**:
  - `#GOVERNMENTSCHEMES / #FINDSCHEMESFORYOU` badge
  - **Find Schemes For You →** primary CTA button leading to the 6-step eligibility wizard (`/schemes/find`)
  - Instant keyword/ministry/tag search input with live autocomplete dropdown (up to 6 results) and full search submission (`/schemes/results?q=...`)
- **Summary Stat Cards** (live counts from `schemes.json`):
  - **Total Schemes (80)** → opens `/schemes/results`
  - **Central Schemes (24)** → opens `/schemes/results?level=central`
  - **Karnataka Schemes (56)** → opens `/schemes/results?level=state`
- **3 Explorer Tabs**:
  1. **Categories**: 15 categories (`Agriculture`, `Banking, Financial Services & Insurance`, `Business & Entrepreneurship`, `Education & Learning`, `Health & Wellness`, `Housing & Shelter`, `Public Safety, Law & Justice`, `Science, IT & Communications`, `Skills & Employment`, `Social Welfare & Empowerment`, `Sports & Culture`, `Transport & Infrastructure`, `Travel & Tourism`, `Utility & Sanitation`, `Women and Child`) with dynamic scheme counts.
  2. **Central Ministries**: Cards grouped by Central Ministry with **View All / Show Less** toggle.
  3. **Karnataka Departments**: Cards grouped by Karnataka State department with **View All / Show Less** toggle.

### 2. Personalized Eligibility Wizard (`/schemes/find` — `WizardPage.jsx`)
A 6-step guided questionnaire using clean `<select>` dropdowns, step validation, **Reset Form**, and automatic `localStorage` persistence (`schemes.profile.v1` in `profileStorage.js`):

1. **Personal Information**:
   - Gender cards (`Male`, `Female`, `Transgender`)
   - Age `<select>` (`5`–`100` years)
   - Conditional **Marital Status** `<select>` when `Female` is selected (`Single / Unmarried`, `Married`, `Widow`, `Divorced / Separated`, `Prefer not to say`)
2. **Location & Residence**:
   - State / UT (`Karnataka`, `Other State / UT`)
   - Area of Residence (`Rural`, `Urban`)
   - Optional Karnataka District `<select>` (30 districts)
3. **Social Category & Disability**:
   - Social Category (`General`, `OBC`, `SC`, `ST`, `EWS`)
   - Minority Community (`None`, `Muslim`, `Christian`, `Sikh`, `Buddhist`, `Jain`, `Parsi`)
   - Disability Status (`No`, `Yes`) + conditional **Disability Percentage** (`40% - 59%`, `60% - 79%`, `80% and above`)
4. **Education & Occupation**:
   - Student Status (`No`, `School`, `Undergraduate / Diploma`, `Postgraduate / PhD`)
   - Occupation (`Farmer`, `Student`, `Self-Employed / Business`, `Employed`, `Unemployed`, `Homemaker`, `Retired`)
   - Conditional **Dairy Ownership** (`Yes` / `No`) when `Farmer` is selected
5. **Ration Card & Income**:
   - Ration Card Type (`No Ration Card`, `APL`, `BPL`, `Antyodaya / AAY`)
   - Annual Family Income Band (`Below 1 lakh`, `1 - 2.5 lakh`, `2.5 - 5 lakh`, `5 - 8 lakh`, `Above 8 lakh`)
6. **Preferred Category & Review**:
   - Optional preferred category ranking boost
   - Read-only profile summary with **Edit** shortcuts per section and **Show my schemes →** submission

### 3. Scheme Results & Details Modal (`/schemes/results` — `ResultsPage.jsx`)
- **Search & Multi-Filter Bar**: Filter by keyword, Level (`All Levels`, `Central Schemes`, `Karnataka Schemes`), Category, Ministry, Sort (`Best Match`, `A - Z`), and toggle **Show not eligible schemes** (paginated at 12 cards per page).
- **Eligibility Cards**: Shows Central/Karnataka badge, category, ministry, benefits summary, **Eligible / Partially Eligible / Not Eligible** status with **Match %** progress bar, **View Details** button, and **Apply** button (opens modal on the `Apply` tab).
- **4-Tab Scheme Details Modal**:
  - **Overview**: Scheme tag & bilingual title (`LEVEL · category · Name (ಕನ್ನಡ ಹೆಸರು)`), Benefits Summary, Ministry / Department, Verification Status, Key Coverage & Highlights (Coverage, Age Limit, Documents count, Apply Mode, `#tags`), and Source Note & Helpline / Official Portal link.
  - **Eligibility**: Criteria-by-criteria breakdown (**Matched**, **Failed**, **Unknown**) comparing expected rule values against your wizard answers.
  - **Documents**: Required document checklist where **every document** includes a **Get Certificate →** button navigating to `/certificates`.
  - **Apply**: Numbered step-by-step instructions + **Apply Now** / **Apply on Official Portal** action linking to `apply_url` (or fallback `sevasindhu.karnataka.gov.in` / `myscheme.gov.in`).

### 4. Matching Engine, Data & Bilingual Support
- **Matching Engine (`frontend/src/schemes/engine/matchSchemes.js`)**: Pure JavaScript rule evaluator checking Central & Karnataka (`KA`) schemes across gender, age, area, social category, minority, disability & percentage, student status, occupation, dairy ownership, ration card/BPL, and income band. Unit-tested in `matchSchemes.test.js`.
- **Schemes Dataset (`frontend/src/schemes/data/schemes.json`)**: **80 unique schemes** (**24 Central** + **56 Karnataka State**), including **VB–G RAM G Act** (125 days rural employment, replaced MGNREGA in 2026), **Bidaai (Shaadi Bhagya) Scheme**, **Anna Bhagya** (`ahara.karnataka.gov.in`, helpline `1967 / 1800-425-9339`), **Gruha Lakshmi**, **Gruha Jyothi**, **Shakti**, **Yuva Nidhi**, **PM-KISAN**, and **Ayushman Bharat PM-JAY**.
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
│   │   ├── schemes/                 # Government Schemes module
│   │   │   ├── data/                # schemes.json (80 schemes), categories.json, states.json, VERIFY.md
│   │   │   ├── engine/              # matchSchemes.js & matchSchemes.test.js
│   │   │   ├── i18n/                # en.js, kn.js, useT.js
│   │   │   ├── pages/               # ExplorePage.jsx, WizardPage.jsx, ResultsPage.jsx, TrackerPage.jsx
│   │   │   ├── services/            # schemesService.js, profileStorage.js, trackerService.js
│   │   │   └── styles/              # tokens.js
│   │   ├── services/api.js          # Axios API client
│   │   └── App.jsx                  # Router configuration
│   └── package.json
├── backend/                         # Backend package workspace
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

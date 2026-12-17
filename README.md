# NagarikaSeva — Government Exams & Recruitments Dashboard

A frontend-only module in **NagarikaSeva** to help citizens discover **Central Government** and **Karnataka State Government** recruitment notifications, evaluate personalized eligibility locally in the browser, separate active vs. expired applications by date, inspect structured notification details, and apply directly on verified official government portals.

---

## Key Features

### 1. Central & Karnataka Recruitment Dashboards (`/jobs/central`, `/jobs/karnataka`)
- **Dual Portals**: Dedicated dashboards for **Central Government** (`10` recruitments) and **Karnataka State Government** (`6` recruitments) accessible from `/jobs`.
- **Clean Recruitment Cards**: Each card shows only **Exam Name**, **Organizing Body**, **Opening & Closing Dates**, **View Details**, and **Apply** (linking directly to the official portal).
- **Search & Category Dropdown**:
  - **Central Categories**: `All`, `Banking`, `Railways`, `Defence`, `Sports Quota`
  - **Karnataka Categories**: `All`, `Fire & Emergency`, `Forest Department`, `School Education`, `Judiciary / Courts`, `Power / KPTCL`
- **Current-Date Expiry Separation**:
  - Uses `isJobExpired(job, todayIST())` to compare each recruitment's `lastDate` against today's date (IST).
  - Status dropdown provides **All Dates**, **Active & Upcoming**, and **Already Expired** filters; when viewing **All Dates**, past-date notifications are separated under an **Already Expired Exams** section.

### 2. Tabbed Details Modal (`JobDetailsModal`)
Clicking **View Details** opens a 4-tab modal so information stays organized:
- **Overview**: Posts & Vacancies (rowwise), Expected Salary / Stipend (rowwise), Open & Close Dates, Apply Mode & Fee, and Selection Process.
- **Qualification & Age Limit**: Educational qualification summary, minimum qualification level, age range, cutoff date, and category-wise age relaxations.
- **Required Documents**: Document checklist with direct **Get Certificate →** navigation to `/certificates`.
- **How to Apply**: Step-by-step application instructions plus footer links to the **Official Apply Portal** and **Notification**.

### 3. Step-by-Step Eligibility Checker (`/jobs/eligibility` → `/jobs/results`)
Interactive 6-step assessment wizard that evaluates all eligibility checks locally in the browser (`localStorage` + `matchJobs.js` — answers never leave the device):
1. **Step 1 — Personal**: Gender (`Male`, `Female`, `Transgender` icon cards — required) and Date of Birth (past dates only — required).
2. **Step 2 — Location**: State dropdown across all **28 states** (required); conditionally asks **Do you know Kannada (read and write)?** (`Yes / No`, optional) when `Karnataka` is selected.
3. **Step 3 — Category**: Social category (`General`, `OBC`, `SC`, `ST`, `EWS` — required), **Do you have a disability?** (`Yes / No`, optional), and conditional **Percentage of disability** (`1%`–`100%`, optional).
4. **Step 4 — Education**: Highest qualification (`Below 10th`, `10th pass`, `12th pass`, `ITI/Diploma`, `Graduate`, `Postgraduate or above` — required) and Stream text input (optional).
5. **Step 5 — Sports (Optional)**: **Do you have sports achievements?** (`Yes / No`); when `Yes`, displays dropdowns for **Which sport?** (23 sports), **Highest level played?**, **Your best result?**, and **Year of that achievement?** (last 15 years).
6. **Step 6 — Review**: Summary cards for all 5 steps with quick **Edit** links before evaluating eligibility locally on `/jobs/results`.

---

## Recruitment Data (`16` Verified Entries)

Single source of truth in `frontend/src/jobs/data/jobs.json` (no backend sync or duplicate copy required):

- **Central Government (`10`)**:
  - RBI Grade 'A' (DR) — General (CSG Cadre) (`opportunities.rbi.org.in`)
  - Bank of Maharashtra — Generalist Officer (Scale II) (`bankofmaharashtra.bank.in`)
  - MCC Bank Mangaluru — Manager & Assistant Cadres (`mcc.bank.in`)
  - Konkan Railway Apprentices (`nats.education.gov.in` / `konkanrailway.com`)
  - RRB NTPC Graduate — CEN 06/2026 (`rrbapply.gov.in`)
  - RRB NTPC Undergraduate — CEN 07/2026 (`rrbapply.gov.in`)
  - CGST & Customs, Pune Zone — Sports Quota (`cbic.gov.in`)
  - RRC Northern Railway — Sports Quota (`rrcnr.org`)
  - Indian Army — Direct Entry Sports Quota (`joinindianarmy.nic.in`)
  - RRC Eastern Railway — Sports Quota (`rrcer.org`)
- **Karnataka State Government (`6`)**:
  - KSFES via KEA — Fire Fighter & Fire Station Officer (`cetonline.karnataka.gov.in/kea/`)
  - KFD via KEA — Beat Forester / Forest Guard (`cetonline.karnataka.gov.in/kea/`)
  - Dept. of School Education (Pre-University) via KEA — PU Lecturer (`cetonline.karnataka.gov.in/kea/`)
  - High Court of Karnataka — Civil Judge (`karnatakajudiciary.kar.nic.in`)
  - KPTCL & ESCOMs — Junior Powerman & Junior Station Attendant (`kptcl.karnataka.gov.in`)
  - Raichur District Court — Typist & Peon (`raichur.dcourts.gov.in`)

All notification and application URLs use `https://` and are validated against the official domain allowlist in `frontend/src/jobs/config/officialDomains.js`.

---

## Tech Stack

- **Frontend**: React 18, Vite, React Router v6, Tailwind CSS, Lucide Icons, Vitest
- **Execution Model**: 100% browser-based data loading and eligibility evaluation (`frontend/src/jobs/`) — no separate backend server required for Government Exams.

---

## Project Structure (Govt Exam Module)

```text
NagarikaSeva/
├── frontend/
│   ├── package.json
│   └── src/
│       ├── App.jsx                          # /jobs/* route definitions
│       └── jobs/
│           ├── components/JobDetailsModal.jsx
│           ├── config/officialDomains.js
│           ├── data/jobs.json               # Single-source recruitment dataset
│           ├── engine/
│           │   ├── matchJobs.js             # Local eligibility & expiry engine
│           │   └── matchJobs.test.js
│           ├── i18n/                        # English & Kannada translations
│           ├── pages/
│           │   ├── JobsHome.jsx
│           │   ├── JobsDashboard.jsx
│           │   ├── EligibilityChooser.jsx
│           │   ├── JobsResults.jsx
│           │   └── JobsTracker.jsx
│           ├── scripts/validateJobs.js      # Official domain & schema validator
│           └── services/
│               ├── jobsApi.js
│               ├── jobsService.js           # Reads local jobs.json & matchJobs.js
│               └── profileStorage.js        # Local device storage
│
└── README.md
```

---

## Frontend Routes (`http://localhost:5173`)

- `/jobs` — Government Exams & Recruitments landing page
- `/jobs/central` — Central Government jobs dashboard
- `/jobs/karnataka` — Karnataka State Government jobs dashboard
- `/jobs/eligibility` — 6-step eligibility questionnaire
- `/jobs/results` — Personalized matching results with active/expired date filtering
- `/jobs/tracker` — Saved application tracker

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm

### Run the Govt Exam Dashboard
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173/jobs`.

---

## Validation, Tests & Build

```powershell
# Validate official domains and required fields in jobs.json
node frontend/src/jobs/scripts/validateJobs.js

# Run frontend eligibility engine tests
cd frontend
npm test -- --run

# Build production bundle
npm run build
```

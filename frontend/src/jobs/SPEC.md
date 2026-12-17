# Government Jobs Module Specification (frontend/job & backend/job)

## Core Architecture
- **Frontend (`frontend/job/`)**: Complete React module with Explore home, Central & Karnataka dashboards, Eligibility Chooser, General & Sports Wizards, Results page, Details Modal, Application Tracker, i18n dictionaries (English & Kannada), services, and pure matching engine.
- **Backend (`backend/job/`)**: Express controllers, routes, config, validators, and pure matching engine mirroring the frontend data layer (`jobs.json`, `categories.json`, `states.json`).

## Feature Breakdown
1. **Explore Home (`/jobs`)**: Entry cards for Central and Karnataka, live counters, closing soon list, stat cards, search & official NCS link-out.
2. **Dashboards (`/jobs/central`, `/jobs/karnataka`)**: Category tabs, status filters, qualification filters, sports quota toggle, and job cards.
3. **Eligibility Checkers (`/jobs/eligibility/*`)**:
   - General Wizard (Personal, Location, Category/Minority/Disability, Education/Occupation, BPL/Income, Review).
   - Sports Wizard (Sports profile, level, achievement year, recognized federation).
4. **Matching Engine (`matchJobs.js`, `jobStatus.js`)**: Pure functions computing age cutoff relaxations, qualification levels, domicile, language, sports achievements, and job statuses using IST date-only logic.
5. **Tracker & Reminders (`/jobs/tracker`)**: Stage management, registration numbers, notes, and calendar `.ics` generation.
6. **Data & Validator (`jobs.json`, `validateJobs.js`)**: Official domain checks (`.gov.in`, `.nic.in`, `ibps.in`, `sbi.co.in`) and stub records.

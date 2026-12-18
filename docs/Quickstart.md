# Run ScholarEase locally

Use Python 3.12, Node.js 22 and Tesseract with English language data on your PATH. Use fictional student details and synthetic documents for testing. Ollama is optional.

Open two PowerShell terminals at the repository root. Run the dependency installation commands on first setup and when dependencies change.

## 1. Start the API

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
$env:SCHOLAR_LOCAL = '1'
.\.venv\Scripts\python.exe main.py
```

Leave the API running. Local mode allows HTTP on loopback for development.

## 2. Start the frontend

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Open [Scholarships](http://localhost:5173/scholarship). If Vite chooses another port, append `/scholarship` to the URL it prints.

## 3. Check the finder

Register or sign in with a practice account. Select Check my eligibility beside Search. Try UG, B.Tech / BE, year 1, income up to ₹1 lakh and category II-A. Select Show matching scholarships, inspect a scholarship’s criteria and clear the filter to return to the catalogue. This check leaves your saved profile unchanged.

If the catalogue fails to load, check the API terminal and confirm that `VITE_API_BASE_URL` points to `http://localhost:8000/api/v1` if set.

See the [development guide](ScholarEase.md#reproduce-the-checks) for automated tests and OCR benchmarks.

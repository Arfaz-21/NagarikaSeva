# SevaMitra (NagarikaSeva) — AI Voice Assistant Guide

## 1. Architecture Overview
- **Frontend (`frontend/`)**: React + Vite + Tailwind CSS.
  - `VoiceButton.jsx`, `Waveform.jsx`, `VoiceChat.jsx`: Floating voice assistant UI with live state indicators (`idle`, `listening`, `processing`, `speaking`, `interrupted`, `error`, `disconnected`), mute/end/interrupt controls, and text fallback.
  - `SpeechRecognitionProvider.js` & `SpeechSynthesisProvider.js`: Browser Web Speech API wrappers with explicit microphone permission checks, bounded auto-restart, and per-language (`en-IN`, `kn-IN`, `hi-IN`) capability detection.
  - `WebsiteContext.jsx`, `actionValidator.js`, `actionExecutor.js`: Syncs page/form/field context and independently validates all 11 approved website actions before execution.
- **Backend (`backend/`)**: Express server bound to local loopback (`127.0.0.1` and `::1`).
  - `ollamaProvider.js`: Connects strictly to local Ollama (`LLM_PROVIDER=ollama`, `OLLAMA_MODEL=qwen3:4b`) with structured JSON output and **no cloud LLM fallback**.
  - `domainGuard.js`: Enforces SevaMitra domain restriction, blocks prompt-injection, and redacts Aadhaar-like 12-digit IDs, OTPs, passwords, PINs, CVVs, and IFSCs before LLM calls or history storage.
  - `serviceKnowledgeRepository.js` & `karnatakaServices.json`: Grounded Karnataka service knowledge (Income, Caste, Residence, EWS) with verified official portals (`nadakacheri.karnataka.gov.in`, `sevasindhu.karnataka.gov.in`) and explicit `unverifiedFields` (`applicableFees`, `processingTime`).
  - `scholarshipAdapter.js`: Clean adapter (`setEngine(fn)`) for connecting the real scholarship eligibility engine; uses clearly labelled `mock_development` data until connected.
  - `formKnowledge.js` & `featureAdapters.js`: Smart form explanations, consent-based autofill previews, evidence-based document checklists, application tracker separation, and district/taluk service centre lookup.

## 2. Local Development Setup
1. **Install Ollama & pull Qwen3 4B**:
   ```powershell
   ollama pull qwen3:4b
   ```
2. **Configure `backend/.env`** (already gitignored; copy from `.env.example`):
   ```env
   PORT=3000
   NODE_ENV=development
   FRONTEND_ORIGIN=http://localhost:5173
   LLM_PROVIDER=ollama
   OLLAMA_BASE_URL=http://127.0.0.1:11434
   OLLAMA_MODEL=qwen3:4b
   OLLAMA_TIMEOUT_MS=65000
   ```
3. **Start Backend & Frontend** (in separate terminals):
   ```powershell
   Set-Location backend; npm run dev
   ```
   ```powershell
   Set-Location frontend; npm run dev
   ```
4. Open `http://localhost:5173` in **Chrome** or **Edge**.

## 3. Production Deployment Requirements
- **Never expose Ollama publicly**: `OLLAMA_BASE_URL` must point to a private, project-controlled server or localhost behind the Express backend.
- **Authentication & Data Isolation**: When merging with teammate auth/database branches (`dev-backend`, `dev-integration`), attach authenticated student middleware to `/api/voice/*` so profile/document/application records are strictly scoped to the signed-in student.
- **Browser Speech Privacy**: Browser `SpeechRecognition` may use the browser/OS vendor's external speech service. The UI displays a privacy warning and provides text input for sensitive details.

## 4. Remaining External Dependencies
- Teammate backend database models, authentication, OCR pipeline, and live scholarship eligibility engine (`dev-backend` / `dev-integration`).
- Live official Karnataka government portal APIs (if/when authorized) for real-time application status tracking, exact fees, and Sakala SLA days.
- OS/browser-installed Kannada (`kn-IN`) and Hindi (`hi-IN`) TTS voices on the user's device.

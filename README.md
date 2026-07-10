# GrowEasy AI CSV Importer

AI-powered CSV importer for GrowEasy CRM. Upload any CSV format — Facebook leads, Google Ads exports, real estate sheets, or custom spreadsheets — and the AI intelligently maps and extracts CRM fields automatically.

**Live Demo**: https://grow-easy-assignment-iota.vercel.app/  
**GitHub**: https://github.com/2arnav4/GrowEasy-Assignment

---

## Features

- **Gemini AI extraction** — intelligently maps messy CSVs to CRM format, in configurable batches
- **Redux state management** — clean, predictable UI state
- **Server-Sent Events** — real-time progress updates during batch processing
- **Live CSV preview** — sticky-header table with horizontal + vertical scroll, before any AI call
- **CRM validation** — enforces allowed `crm_status`/`data_source` enums, validates `created_at` is parseable, escapes stray line breaks so every record stays one CSV row
- **CSV export** — download extracted leads in GrowEasy format
- **Responsive layout** — collapsible off-canvas sidebar on narrow viewports, sticky table headers, no horizontal page overflow
- **GrowEasy-inspired UI** — light dashboard shell, coral accent, premium design

---

## Tech Stack

| Layer     | Technology                                         |
| --------- | -------------------------------------------------- |
| Frontend  | Next.js 16, TypeScript, Redux Toolkit, Vanilla CSS |
| Backend   | Node.js, Express, ES Modules                       |
| AI        | Google Gemini (2.5 Flash, with fallback models)    |
| State     | Redux Toolkit + RTK                                |
| Streaming | Server-Sent Events (SSE)                           |

---

## Setup Instructions

### Prerequisites

- Node.js v18+
- npm v9+

### 1. Clone the repo

```bash
git clone https://github.com/2arnav4/GrowEasy-Assignment.git
cd GrowEasy-Assignment
```

### 2. Install dependencies

```bash
# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install
```

### 3. Configure environment

#### Backend (`backend/.env`)

```env
PORT=8000
GEMINI_API_KEY=your_key_here   # Required — the API errors without it, there is no rule-based fallback
```

Get a free Gemini API key (no credit card required):

1. Go to https://aistudio.google.com/app/apikey
2. Sign in with Google
3. Click "Create API Key"
4. Copy and paste into `backend/.env`

#### Frontend (`frontend/.env.local`) — only needed if backend isn't on `localhost:8000`

```env
NEXT_PUBLIC_API_URL=https://your-backend-host.example.com
```

Next.js proxies `/api/*` to this URL at build/server time (see `next.config.ts`). Not required for local dev, since it defaults to `http://localhost:8000`.

### 4. Start both servers

**Terminal 1 — Backend:**

```bash
cd backend
npm run dev
# Running on http://localhost:8000
```

**Terminal 2 — Frontend:**

```bash
cd frontend
npm run dev
# Running on http://localhost:3000
```

Open **http://localhost:3000** in your browser.

### 5. Run backend tests

```bash
cd backend
npm test
```

---

## How It Works

```
Upload CSV → Preview Table → Confirm Import → AI Batch Processing → CRM Results
```

1. **Upload** — Drag & drop or click to select a `.csv` file (max 10MB)
2. **Preview** — See raw data in a sticky-header, scrollable table. No AI call happens yet.
3. **Confirm** — Click "Confirm Import" to start AI processing
4. **Processing** — Backend processes the CSV in batches of 20 rows via Gemini, streaming progress back in real time over SSE. A batch that fails after retries is marked skipped instead of aborting the whole import.
5. **Results** — View imported/skipped records in a tabbed view, with totals and success rate, and download the result as a GrowEasy-format CSV.

---

## API Endpoints

| Method | Endpoint      | Description                                                     |
| ------ | ------------- | --------------------------------------------------------------- |
| GET    | `/api/health` | Check server + AI mode status                                   |
| POST   | `/api/upload` | Parse CSV, return preview + all rows (no AI)                    |
| POST   | `/api/import` | SSE stream: AI batch processing, returns parsed/skipped records |

---

## CRM Fields Extracted

`created_at` · `name` · `email` · `country_code` · `mobile_without_country_code` · `company` · `city` · `state` · `country` · `lead_owner` · `crm_status` · `crm_note` · `data_source` · `possession_time` · `description`

### AI extraction rules enforced

- `crm_status` restricted to `GOOD_LEAD_FOLLOW_UP` / `DID_NOT_CONNECT` / `BAD_LEAD` / `SALE_DONE` — anything else is blanked
- `data_source` restricted to the 5 allowed GrowEasy sources — anything else is blanked
- `created_at` is validated with `new Date(created_at)`; unparseable dates are blanked rather than passed through
- Real line breaks in any field are escaped to literal `\n` so a record always stays a single CSV row
- Records with neither an email nor a mobile number are skipped (enforced by both the AI prompt and a server-side check, so a non-compliant AI response can't slip through)
- Extra emails/phone numbers beyond the first are appended to `crm_note`

---

## Bonus points implemented

- Drag & drop upload
- Progress indicators during AI processing (SSE + progress bar + live log)
- Streaming processing (SSE, not polling)
- Retry mechanism for failed batches (per-model retry with backoff, 3-model fallback, and per-batch failure isolation so one bad batch doesn't kill the import)
- Deployed on Vercel (frontend) with a public GitHub repo
- Backend unit tests (`backend/tests/sanitization.test.js`)

Not implemented (out of scope for this pass): virtualized table for very large CSVs, dark mode, Docker setup, frontend tests.

---

## Project Structure

```
GrowEasy-Assignment/
├── backend/
│   ├── index.js              # Express server
│   ├── routes/
│   │   ├── uploadRoute.js    # CSV upload + parse
│   │   └── importRoute.js    # SSE import + AI processing
│   ├── services/
│   │   ├── aiService.js      # Gemini AI integration + record sanitization
│   │   └── csvService.js     # CSV parsing + batching utilities
│   ├── tests/
│   │   └── sanitization.test.js
│   └── .env
├── frontend/
│   └── src/
│       ├── app/
│       │   ├── page.tsx      # Main importer page
│       │   ├── layout.tsx
│       │   └── globals.css
│       ├── components/
│       │   ├── ui/
│       │   │   ├── Sidebar.tsx        # Nav sidebar, off-canvas on mobile
│       │   │   └── ToastContainer.tsx
│       │   ├── views/
│       │   │   └── LeadSourcesView.tsx
│       │   └── steps/
│       │       ├── CSVImportModal.tsx # Upload + preview + confirm modal
│       │       ├── UploadStep.tsx
│       │       ├── PreviewStep.tsx
│       │       ├── ImportingStep.tsx
│       │       └── ResultStep.tsx
│       ├── store/
│       │   ├── index.ts
│       │   ├── csvSlice.ts
│       │   ├── importSlice.ts
│       │   ├── toastSlice.ts
│       │   └── hooks.ts
│       └── lib/
│           ├── api.ts
│           └── providers.tsx
└── README.md
```

---

## Position Applied For

**Software Developer (Intern)**

---

_Built for GrowEasy — https://groweasy.ai_

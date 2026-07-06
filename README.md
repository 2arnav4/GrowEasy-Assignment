# GrowEasy AI CSV Importer 🌱

AI-powered CSV importer for GrowEasy CRM. Upload any CSV format — Facebook leads, Google Ads exports, real estate sheets, or custom spreadsheets — and the AI intelligently maps and extracts CRM fields automatically.

**Live Demo**: [Deployed URL]  
**GitHub**: https://github.com/2arnav4/GrowEasy-Assignment

---

## Features

- 🤖 **Gemini AI extraction** — intelligently maps messy CSVs to CRM format
- 🔧 **Demo mode** — works instantly with zero configuration (no API key needed)
- 📦 **Redux state management** — clean, predictable UI state
- 📡 **Server-Sent Events** — real-time progress updates during batch processing
- 📋 **Live CSV preview** — sticky-header scrollable table before import
- ✅ **CRM validation** — enforces allowed status & source values
- ⬇️ **CSV export** — download extracted leads in GrowEasy format
- 🎨 **GrowEasy-inspired UI** — dark sidebar, coral accent, premium design

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15, TypeScript, Redux Toolkit, Vanilla CSS |
| Backend | Node.js, Express, ES Modules |
| AI | Google Gemini 1.5 Flash (free tier) |
| State | Redux Toolkit + RTK |
| Streaming | Server-Sent Events (SSE) |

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
PORT=5000
GEMINI_API_KEY=your_key_here   # Optional — leave blank for Demo Mode
```

#### Get a FREE Gemini API key (no credit card required):
1. Go to https://aistudio.google.com/app/apikey
2. Sign in with Google
3. Click "Create API Key"
4. Copy and paste into `backend/.env`

> **No key? No problem!** Leave `GEMINI_API_KEY` blank and the app runs in **Demo Mode** using a smart rule-based field mapper.

### 4. Start both servers

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
# ✅ Running on http://localhost:5000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# ✅ Running on http://localhost:3000
```

Open **http://localhost:3000** in your browser.

---

## How It Works

```
Upload CSV → Preview Table → Confirm Import → AI Batch Processing → CRM Results
```

1. **Upload** — Drag & drop or click to select any valid CSV
2. **Preview** — See raw data in a sticky-header table (first 20 rows)
3. **Confirm** — Click "Confirm Import" to start AI processing
4. **Processing** — Backend processes CSV in batches of 30 rows via Gemini AI, streaming progress back in real-time via SSE
5. **Results** — View imported/skipped records in tabbed view, download as GrowEasy CSV

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check server + AI mode status |
| POST | `/api/upload` | Parse CSV, return preview + all rows |
| POST | `/api/import` | SSE stream: AI batch processing |

---

## CRM Fields Extracted

`created_at` · `name` · `email` · `country_code` · `mobile_without_country_code` · `company` · `city` · `state` · `country` · `lead_owner` · `crm_status` · `crm_note` · `data_source` · `possession_time` · `description`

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
│   │   ├── aiService.js      # Gemini AI integration
│   │   ├── csvService.js     # CSV parsing utilities
│   │   └── demoMapper.js     # Fallback rule-based mapper
│   └── .env
├── frontend/
│   └── src/
│       ├── app/
│       │   ├── page.tsx      # Main importer page
│       │   ├── layout.tsx
│       │   └── globals.css
│       ├── components/
│       │   ├── ui/Sidebar.tsx
│       │   └── steps/
│       │       ├── UploadStep.tsx
│       │       ├── PreviewStep.tsx
│       │       ├── ImportingStep.tsx
│       │       └── ResultStep.tsx
│       ├── store/
│       │   ├── index.ts
│       │   ├── csvSlice.ts
│       │   ├── importSlice.ts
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

*Built for GrowEasy — https://groweasy.ai*

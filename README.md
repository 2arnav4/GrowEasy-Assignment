# LeadFlow CRM — AI-Powered CSV Importer

LeadFlow CRM CSV Importer is a production-ready, AI-driven CSV utility that enables intelligent extraction and mapping of customer leads from any CSV format—such as Facebook Ads, Google Ads exports, real estate spreadsheets, or customized datasets—directly into clean CRM-compatible records. 

Powered by **Google Gemini API**, LeadFlow handles messy column naming, performs schema validation, cleans phone/email structures, and streams status updates in real time.

---

## Key Features

- **AI-Powered Field Mapping & Extraction** — Uses Google Gemini to intelligently parse arbitrary CSV formats and map columns to target CRM fields.
- **Robust Real-Time Streaming** — Employs Server-Sent Events (SSE) to stream batch status, success counts, logs, and progress bars from server to client.
- **Resilient AI Retry & Fallback Mechanism** — Implements per-model rate limit retries with backoff, multi-model fallback sequences, and batch-level error isolation.
- **Full Live CSV Preview** — Responsive spreadsheet preview with sticky table headers and custom scrollbars before triggering any API or AI workflows.
- **Lead Cleanliness & Validation** — Enforces validation logic to filter out records missing contact information, parse/format dates, clean and escape invalid carriage breaks, and ensure strict enum compliance (`GOOD_LEAD_FOLLOW_UP`, `DID_NOT_CONNECT`, `BAD_LEAD`, `SALE_DONE`).
- **CRM Export** — Clean downloading of parsed leads in a unified CRM format.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 16 (App Router), TypeScript, Redux Toolkit, Vanilla CSS |
| **Backend** | Node.js, Express, ES Modules |
| **AI Layer** | Google Gemini SDK (`gemini-2.5-flash`, `gemini-2.5-flash-lite`, `gemini-flash-latest`) |
| **State & Sync** | Redux State + Server-Sent Events (SSE) streaming |
| **CSV Engine** | `csv-parser` + fast-csv serialization |
| **Testing** | Node.js native assert framework |

---

## Architecture Flow

```
+------------------+     File Upload     +------------------+
|                  | ------------------> |                  |
|  CSV Drag-Drop   |                     | CSV Parser (BE)  |
|  Upload (Client) | <------------------ |                  |
|                  |     JSON Preview    +------------------+
+------------------+                               |
         |                                         |
         | Confirm Import                          |
         v                                         v
+------------------+    Import Request   +------------------+
|                  | ------------------> |                  |
|  SSE Client Connection                 |   Import Controller
|   (Live Progress)|                     |   (Express BE)   |
|                  | <------------------ |                  |
+------------------+    Real-time SSE    +------------------+
                            Events                 |
                                                   | 20-Lead Batches
                                                   v
                                         +------------------+
                                         |                  |
                                         | Google Gemini AI |
                                         |   (Extraction)   |
                                         |                  |
                                         +------------------+
```

---

## Installation & Local Setup

### Prerequisites

- **Node.js** v18.0.0 or higher
- **npm** v9.0.0 or higher
- **Gemini API Key** (Get one free at [Google AI Studio](https://aistudio.google.com/))

### 1. Clone the Repository

```bash
git clone https://github.com/2arnav4/GrowEasy-Assignment.git LeadFlow-CRM
cd LeadFlow-CRM
```

### 2. Install Project Dependencies

Run the installation script in the root directory to set up both frontend and backend modules concurrently:

```bash
npm run install:all
```

Alternatively, install manually in each folder:

```bash
# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install
```

### 3. Configure the Environment

#### Backend (`backend/.env`)

Create a `.env` file in the `backend` directory:

```env
PORT=8000
GEMINI_API_KEY=your_gemini_api_key_here
```

#### Frontend (`frontend/.env.local` - Optional)

By default, the frontend proxies API requests on local dev. If your backend host is hosted elsewhere, configure:

```env
NEXT_PUBLIC_API_URL=https://your-custom-backend.com
```

### 4. Running the Application

To run both services simultaneously using the root launcher:

```bash
npm start
```

Or run each service individually:

**Backend Server:**
```bash
cd backend
npm run dev
# Server running at http://localhost:8000
```

**Frontend Client:**
```bash
cd frontend
npm run dev
# Web client running at http://localhost:3000
```

---

## Usage Guide

1. **Upload Dataset** — Drag and drop your `.csv` file or browse files. The app checks formatting and verifies the CSV size limit (max 10MB).
2. **Review Lead Headers** — Use the scrollable interactive preview sheet to examine how fields are arranged in the raw document.
3. **Execute AI Import** — Click **Confirm Import**. The system will chunk the CSV into batches, request structured JSON extractions from the Gemini API, and stream progress to the UI.
4. **Export Clean Leads** — View the summary results showing imported and skipped records. Click **Download Leads CSV** to download a standardized CSV ready for CRM systems.

---

## CRM Fields Extracted

Every record is mapped dynamically into the following database schema:

| Field Name | Description | Rules & Sanitization |
| :--- | :--- | :--- |
| `created_at` | Lead Creation Timestamp | Validated via `Date.parse()`; cleared if invalid. |
| `name` | Contact Full Name | Extracted and normalized. |
| `email` | Primary Email Address | Validated format. Secondary emails are moved to notes. |
| `country_code` | Telephone Country Code | Extracted separately (e.g. `+91`). |
| `mobile_without_country_code` | Primary Mobile Number | Cleaned from country codes and spacing. |
| `company` | Organization Name | Normalized string. |
| `city` / `state` / `country` | Address Fields | Standardized geographical locations. |
| `lead_owner` | Assigned Agent Email | Default assigned CRM agent. |
| `crm_status` | Status Category | Mapped to: `GOOD_LEAD_FOLLOW_UP` / `DID_NOT_CONNECT` / `BAD_LEAD` / `SALE_DONE`. |
| `crm_note` | CRM Activity Logs | Stores secondary emails, secondary phones, and fuzzy logs. |
| `data_source` | Lead Channel | Mapped to active pipelines. |
| `possession_time` | Handover Schedule | Custom description field. |
| `description` | Lead Narrative | Summarized client requirements. |

---

## API Endpoints

### 1. Health Status
Check backend connectivity and verify Gemini API key configuration.
- **Endpoint**: `/api/health`
- **Method**: `GET`
- **Response**:
  ```json
  {
    "status": "ok",
    "mode": "gemini-ai"
  }
  ```

### 2. Parse CSV (Preview Mode)
Parses a multipart form CSV file and returns column headers and early rows for review without hitting Gemini.
- **Endpoint**: `/api/upload`
- **Method**: `POST`
- **Payload**: Form data with key `file`.

### 3. Stream & Process (AI Extraction)
Establishes a Server-Sent Event (SSE) connection that processes the CSV records in batches and pushes live JSON progress events to the client.
- **Endpoint**: `/api/import`
- **Method**: `POST`
- **Payload**: `{ "headers": [...], "rows": [...] }`

---

## Directory Structure

```
leadflow-crm/
├── backend/
│   ├── index.js              # Express app bootstrap
│   ├── routes/
│   │   ├── uploadRoute.js    # CSV file upload & parsing endpoint
│   │   └── importRoute.js    # SSE server-sent events stream endpoint
│   ├── services/
│   │   ├── aiService.js      # Google Gemini integration & sanitization rules
│   │   └── csvService.js     # Fast CSV parser & batch chunks engine
│   └── tests/
│       └── sanitization.test.js # Backend unit tests
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx    # App viewport configuration
│   │   │   ├── page.tsx      # Core Lead Importer View
│   │   │   └── globals.css   # Main stylesheet
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   │   ├── Sidebar.tsx        # Navigation sidebar
│   │   │   │   └── ToastContainer.tsx # System toast notifications
│   │   │   ├── views/
│   │   │   │   └── LeadSourcesView.tsx # Lead Channel list
│   │   │   └── steps/
│   │   │       ├── CSVImportModal.tsx # Upload/Preview/Import overlay
│   │   │       ├── UploadStep.tsx     # Step 1: Drag & drop
│   │   │       ├── PreviewStep.tsx    # Step 2: Interactive review grid
│   │   │       ├── ImportingStep.tsx  # Step 3: SSE Streaming logs
│   │   │       └── ResultStep.tsx     # Step 4: Outcome summaries
│   │   └── store/
│   │       ├── index.ts      # Redux store configuration
│   │       ├── csvSlice.ts   # CSV upload state slice
│   │       └── importSlice.ts# SSE progress tracker state slice
└── sample_leads.csv          # Standard mock dataset for testing
```

---

## Future Enhancements & Roadmap

- [ ] **Virtual Screen rendering for large datasets** — Integrate virtual window viewports to render datasets > 50,000 rows without layout lag.
- [ ] **Custom Field Schema mapping** — Allow users to map and create custom CRM fields dynamically from the preview screen.
- [ ] **User Account Authentication** — Add secure auth layer to track histories per team member.
- [ ] **Dark Mode Styling** — Full theme system support in stylesheet.
- [ ] **Docker containerization** — Create a `docker-compose.yml` orchestrator for localized containers.

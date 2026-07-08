// services/aiService.js
// Handles AI-based CRM field extraction using Google Gemini (free tier).

import { GoogleGenerativeAI } from '@google/generative-ai';

const ALLOWED_STATUS = ['GOOD_LEAD_FOLLOW_UP', 'DID_NOT_CONNECT', 'BAD_LEAD', 'SALE_DONE'];
const ALLOWED_SOURCES = ['leads_on_demand', 'meridian_tower', 'eden_park', 'varah_swamy', 'sarjapur_plots'];

const CRM_FIELDS = [
  'created_at', 'name', 'email', 'country_code', 'mobile_without_country_code',
  'company', 'city', 'state', 'country', 'lead_owner', 'crm_status', 'crm_note',
  'data_source', 'possession_time', 'description',
];

// Models to try in order of preference (free-tier compatible)
const MODEL_PRIORITY = [
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-1.5-flash',
];

const CRM_FIELDS_DESC = `
CRM Fields to extract:
- created_at: Lead creation date (ISO format parseable by JS new Date())
- name: Full name of the lead
- email: Primary email (put extra emails into crm_note)
- country_code: Country phone code (e.g. +91)
- mobile_without_country_code: Primary mobile number without country code (extra numbers go to crm_note)
- company: Company name
- city: City
- state: State or province
- country: Country name
- lead_owner: Email of lead owner/assigned agent
- crm_status: MUST be exactly one of: ${ALLOWED_STATUS.join(', ')}
- crm_note: Remarks, follow-up notes, extra emails/phones, additional info
- data_source: MUST be exactly one of: ${ALLOWED_SOURCES.join(', ')} — leave blank string "" if none match
- possession_time: Property possession/handover time
- description: Any other useful description

Strict Rules:
1. crm_status MUST be one of the 4 exact values above. Map fuzzy values: "Interested/Hot/Good" → GOOD_LEAD_FOLLOW_UP, "Not reachable/Busy/No answer" → DID_NOT_CONNECT, "Not interested/Wrong/Junk" → BAD_LEAD, "Sold/Won/Closed" → SALE_DONE. Empty string if no match.
2. data_source MUST be one of the 5 exact values above or empty string "".
3. created_at MUST be a valid ISO date string parseable by new Date(). Convert DD-MM-YYYY → ISO if needed.
4. If a record has NO email AND NO mobile, skip it: set "_skip": true and "_skip_reason": "No contact info".
5. Multiple emails: use first in email field, append rest to crm_note with label "Extra emails:".
6. Multiple phones: use first in mobile_without_country_code field, append rest to crm_note with label "Extra phones:".
7. Do NOT put country code digits inside mobile_without_country_code.
8. Do NOT add any text that would introduce line breaks inside a JSON string value.
`;

// ── Validation helpers ──────────────────────────────────────────────────────

/** Returns true if status is one of the 4 allowed CRM status values. */
export function isAllowedStatus(value) {
  return ALLOWED_STATUS.includes(value);
}

/** Returns true if source is one of the 5 allowed data source values. */
export function isAllowedSource(value) {
  return ALLOWED_SOURCES.includes(value);
}

/**
 * Returns true when the record must be skipped:
 * no email AND no mobile_without_country_code.
 */
export function shouldSkipRecord(rec) {
  const email = (rec.email || '').trim();
  const mobile = (rec.mobile_without_country_code || '').trim();
  return email === '' && mobile === '';
}

/**
 * Sanitizes one AI-returned record:
 * - Ensures all CRM fields exist and are strings.
 * - Forces crm_status to allowed enum or "".
 * - Forces data_source to allowed enum or "".
 * - Normalises null/undefined to "".
 */
export function sanitizeRecord(raw) {
  const rec = {};
  for (const field of CRM_FIELDS) {
    const val = raw[field];
    rec[field] = val === null || val === undefined ? '' : String(val).trim();
  }
  if (!isAllowedStatus(rec.crm_status)) rec.crm_status = '';
  if (rec.data_source !== '' && !isAllowedSource(rec.data_source)) rec.data_source = '';
  return rec;
}

// ── AI client helpers ───────────────────────────────────────────────────────

function buildPrompt(headers, rows) {
  const rowsJson = JSON.stringify(rows, null, 2);
  return `You are a CRM data extraction assistant for GrowEasy CRM.

Given the following CSV data (as JSON objects), intelligently extract and transform each record into the GrowEasy CRM format.
The column names may be in any format — map them intelligently to CRM fields.

CSV Column Headers: ${headers.join(', ')}

${CRM_FIELDS_DESC}

Input Records:
${rowsJson}

IMPORTANT INSTRUCTIONS:
- Respond ONLY with a valid JSON array — no markdown, no code fences, no explanation before or after.
- Each element must be a JSON object with EXACTLY these keys:
  created_at, name, email, country_code, mobile_without_country_code, company, city, state, country, lead_owner, crm_status, crm_note, data_source, possession_time, description
- For records to skip: include all fields as empty strings but add "_skip": true and "_skip_reason": "reason".
- All values must be strings (never null or undefined — use "" for missing fields).`;
}

let genAI = null;
let workingModel = null; // cache the first model that works

function getGenAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') return null;
  if (!genAI) genAI = new GoogleGenerativeAI(apiKey);
  return genAI;
}

/** Sleep for ms milliseconds. */
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Try to generate content with automatic model fallback and rate-limit retry. */
async function generateWithFallback(prompt) {
  const ai = getGenAI();
  if (!ai) throw new Error('NO_API_KEY');

  const modelsToTry = workingModel ? [workingModel] : MODEL_PRIORITY;
  let lastErrorMsg = '';

  for (const modelName of modelsToTry) {
    let retries = 4; // Increase to 4 retries for more rate-limit resilience
    while (retries >= 0) {
      try {
        const model = ai.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(prompt);
        workingModel = modelName;
        return result.response.text();
      } catch (err) {
        const msg = err.message || '';
        lastErrorMsg = msg;
        const isRateLimit =
          msg.includes('429') ||
          msg.includes('Too Many Requests') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('exhausted') ||
          msg.includes('Quota');

        if (isRateLimit) {
          if (retries > 0) {
            // Exponential backoff: 5s, 10s, 15s, 20s
            const waitTime = (4 - retries + 1) * 5000;
            console.log(`Rate limit on ${modelName}: ${msg.slice(0, 100)}. Retrying in ${waitTime / 1000}s... (${retries} retries left)`);
            await sleep(waitTime);
            retries--;
            continue;
          }
          console.log(`Rate limit exhausted on ${modelName}, trying next model...`);
          break;
        }
        const isNotFound = msg.includes('404') || msg.includes('not found') || msg.includes('500');
        if (isNotFound) {
          console.log(`Model ${modelName} not available or failed (${msg.slice(0, 100)}), trying next...`);
          break;
        }
        throw err;
      }
    }
  }

  throw new Error(`All Gemini models failed or rate limited. Last error: ${lastErrorMsg}`);
}

// ── Public API ──────────────────────────────────────────────────────────────

/**
 * Process a batch of rows with Gemini AI.
 * Returns { parsed: CRMRecord[], skipped: { original, reason }[] }
 */
export async function processWithAI(headers, rows) {
  if (!isAIAvailable()) throw new Error('NO_API_KEY');

  const prompt = buildPrompt(headers, rows);
  let responseText = await generateWithFallback(prompt);

  // Strip markdown code fences if model wraps response anyway
  responseText = responseText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let records;
  try {
    records = JSON.parse(responseText);
  } catch {
    throw new Error(`Failed to parse AI response as JSON. Raw response: ${responseText.slice(0, 300)}`);
  }

  if (!Array.isArray(records)) {
    throw new Error('AI response is not a JSON array');
  }

  const parsed = [];
  const skipped = [];

  for (const rec of records) {
    const { _skip, _skip_reason, ...raw } = rec;

    // Sanitize and validate every field
    const clean = sanitizeRecord(raw);

    // Skip if AI flagged it OR if contact info is missing after sanitization
    if (_skip || shouldSkipRecord(clean)) {
      skipped.push({ original: clean, reason: _skip_reason || 'No contact info' });
    } else {
      parsed.push(clean);
    }
  }

  return { parsed, skipped };
}

export function isAIAvailable() {
  const apiKey = process.env.GEMINI_API_KEY;
  return !!(apiKey && apiKey !== 'your_gemini_api_key_here');
}

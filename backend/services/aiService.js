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
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-flash-latest',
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
 * Escapes real line breaks into literal "\n" so a record always stays
 * a single physical CSV row, even if the AI slips one in despite the prompt.
 */
function escapeLineBreaks(value) {
  return value.replace(/\r\n|\r|\n/g, '\\n');
}

/** Returns true when value is a date string that new Date() can parse. */
export function isValidDate(value) {
  return value !== '' && !isNaN(new Date(value).getTime());
}

/**
 * Sanitizes one AI-returned record:
 * - Ensures all CRM fields exist and are strings.
 * - Escapes real line breaks so the record stays a single CSV row.
 * - Forces crm_status to allowed enum or "".
 * - Forces data_source to allowed enum or "".
 * - Blanks created_at if it isn't parseable by `new Date()`.
 * - Normalises null/undefined to "".
 */
export function sanitizeRecord(raw) {
  const rec = {};
  for (const field of CRM_FIELDS) {
    const val = raw[field];
    rec[field] = val === null || val === undefined ? '' : escapeLineBreaks(String(val).trim());
  }
  if (!isAllowedStatus(rec.crm_status)) rec.crm_status = '';
  if (rec.data_source !== '' && !isAllowedSource(rec.data_source)) rec.data_source = '';
  if (!isValidDate(rec.created_at)) rec.created_at = '';
  return rec;
}

// ── AI client helpers ───────────────────────────────────────────────────────

function buildPrompt(headers, rows) {
  const rowsJson = JSON.stringify(rows, null, 2);
  return `You are a CRM data extraction assistant for GrowEasy CRM.

Given the following CSV data (as JSON objects), intelligently extract and transform each record into the GrowEasy CRM format.
The column names may be in any format — map them intelligently to CRM fields based on both header names AND actual values.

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

/**
 * Try to generate content with automatic model fallback and rate-limit retry.
 * NOTE: does NOT cache a "workingModel" across calls — a model that worked
 * once can still get rate-limited later (free tier: 15 req/min), so every
 * call is free to fall through the full MODEL_PRIORITY list.
 */
async function generateWithFallback(prompt) {
  const ai = getGenAI();
  if (!ai) throw new Error('NO_API_KEY');

  let lastErrorMsg = '';

  for (const modelName of MODEL_PRIORITY) {
    let retries = 2; // fewer retries per model since we now have 3 fallback layers
    while (retries >= 0) {
      try {
        const model = ai.getGenerativeModel({ model: modelName });
        const result = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            maxOutputTokens: 8192,
            temperature: 0.2,
          },
        });

        const candidate = result.response.candidates?.[0];
        const finishReason = candidate?.finishReason;

        if (finishReason === 'MAX_TOKENS') {
          throw new Error('TRUNCATED_RESPONSE: hit maxOutputTokens before completing JSON array');
        }
        if (finishReason === 'SAFETY') {
          throw new Error(`SAFETY_BLOCK: ${JSON.stringify(candidate.safetyRatings)}`);
        }

        const text = result.response.text();
        if (!text || !text.trim()) {
          throw new Error(`EMPTY_RESPONSE: finishReason=${finishReason || 'unknown'}`);
        }

        return text;
      } catch (err) {
        const msg = err.message || '';
        lastErrorMsg = msg;

        const isRateLimit =
          msg.includes('429') ||
          msg.includes('Too Many Requests') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('exhausted') ||
          msg.includes('Quota');

        const isTransient =
          isRateLimit ||
          msg.includes('TRUNCATED_RESPONSE') ||
          msg.includes('EMPTY_RESPONSE') ||
          msg.includes('500');

        if (isTransient) {
          if (retries > 0) {
            const waitTime = (3 - retries) * 5000 + 5000; // 5s, 10s
            console.log(`Transient issue on ${modelName}: ${msg.slice(0, 120)}. Retrying in ${waitTime / 1000}s... (${retries} retries left)`);
            await sleep(waitTime);
            retries--;
            continue;
          }
          console.log(`${modelName} exhausted retries (${msg.slice(0, 120)}), trying next model...`);
          break;
        }

        const isNotFound = msg.includes('404') || msg.includes('not found');
        if (isNotFound) {
          console.log(`Model ${modelName} not available (${msg.slice(0, 100)}), trying next...`);
          break;
        }

        // Unknown/non-recoverable error — don't burn retries on it, just move to next model
        console.log(`Unrecoverable error on ${modelName}: ${msg.slice(0, 150)}, trying next model...`);
        break;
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

  // Strip markdown code fences defensively, even though responseMimeType
  // should prevent them — some model/SDK versions still add them occasionally.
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
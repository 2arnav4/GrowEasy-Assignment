// services/aiService.js
// Handles AI-based CRM field extraction using Google Gemini (free tier).
// Falls back to demo mode if no API key is configured.

import { GoogleGenerativeAI } from '@google/generative-ai';

const ALLOWED_STATUS = ['GOOD_LEAD_FOLLOW_UP', 'DID_NOT_CONNECT', 'BAD_LEAD', 'SALE_DONE'];
const ALLOWED_SOURCES = ['leads_on_demand', 'meridian_tower', 'eden_park', 'varah_swamy', 'sarjapur_plots'];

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

/**
 * Sleep for ms milliseconds.
 */
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Try to generate content with automatic model fallback and rate-limit retry.
 */
async function generateWithFallback(prompt) {
  const ai = getGenAI();
  if (!ai) throw new Error('NO_API_KEY');

  // If we already found a working model, use it directly
  const modelsToTry = workingModel ? [workingModel] : MODEL_PRIORITY;

  for (const modelName of modelsToTry) {
    let retries = 2;
    while (retries >= 0) {
      try {
        const model = ai.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(prompt);
        workingModel = modelName; // Cache success
        return result.response.text();
      } catch (err) {
        const msg = err.message || '';
        if (msg.includes('429') || msg.includes('Too Many Requests')) {
          if (retries > 0) {
            console.log(`Rate limit on ${modelName}, retrying in 5s... (${retries} retries left)`);
            await sleep(5000);
            retries--;
            continue;
          }
          console.log(`Rate limit exhausted on ${modelName}, trying next model...`);
          break; // try next model
        }
        if (msg.includes('404') || msg.includes('not found')) {
          console.log(`Model ${modelName} not available, trying next...`);
          break; // try next model
        }
        // Other errors — rethrow
        throw err;
      }
    }
  }

  throw new Error('All Gemini models failed or rate limited. Falling back to demo mapper.');
}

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
    // Strip internal _skip fields
    // eslint-disable-next-line no-unused-vars
    const { _skip, _skip_reason, ...clean } = rec;

    // Ensure all values are strings
    for (const key of Object.keys(clean)) {
      if (clean[key] === null || clean[key] === undefined) clean[key] = '';
      else clean[key] = String(clean[key]);
    }

    if (_skip) {
      skipped.push({ original: clean, reason: _skip_reason || 'Skipped by AI' });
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

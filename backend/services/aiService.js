// services/aiService.js
// Handles AI-based CRM field extraction using Google Gemini (free tier).
// Falls back to demo mode if no API key is configured.

import { GoogleGenerativeAI } from '@google/generative-ai';

const ALLOWED_STATUS = ['GOOD_LEAD_FOLLOW_UP', 'DID_NOT_CONNECT', 'BAD_LEAD', 'SALE_DONE'];
const ALLOWED_SOURCES = ['leads_on_demand', 'meridian_tower', 'eden_park', 'varah_swamy', 'sarjapur_plots'];

const CRM_FIELDS_DESC = `
CRM Fields to extract:
- created_at: Lead creation date (must be parseable by JS new Date())
- name: Full name of the lead
- email: Primary email (put extra emails into crm_note)
- country_code: Country phone code (e.g. +91)
- mobile_without_country_code: Primary mobile number without country code (put extra numbers into crm_note)
- company: Company name
- city: City
- state: State or province
- country: Country name
- lead_owner: Email of lead owner/agent
- crm_status: MUST be one of: ${ALLOWED_STATUS.join(', ')}
- crm_note: Remarks, follow-up notes, extra emails/phones, additional info
- data_source: MUST be one of: ${ALLOWED_SOURCES.join(', ')} (leave blank if none match)
- possession_time: Property possession/handover time
- description: Any other useful description

Rules:
1. crm_status must ONLY use the allowed values listed above.
2. data_source must ONLY use the allowed values listed above, or be empty.
3. created_at must be a valid date string parseable by JavaScript new Date().
4. If a record has NO email AND NO mobile, skip it (set _skip: true in the record).
5. Multiple emails: use first in email field, append rest to crm_note.
6. Multiple phones: use first in mobile field, append rest to crm_note.
7. Do NOT introduce line breaks inside CSV field values.
`;

function buildPrompt(headers, rows) {
  const rowsJson = JSON.stringify(rows, null, 2);
  return `You are a CRM data extraction assistant for GrowEasy CRM.

Given the following CSV data (as JSON objects), extract and transform each record into the GrowEasy CRM format.

CSV Column Headers: ${headers.join(', ')}

${CRM_FIELDS_DESC}

Input Records:
${rowsJson}

IMPORTANT: Respond ONLY with a valid JSON array of CRM records (no markdown, no explanation, no code blocks). 
Each element must be a JSON object with these exact keys: created_at, name, email, country_code, mobile_without_country_code, company, city, state, country, lead_owner, crm_status, crm_note, data_source, possession_time, description.
For records to skip, include all fields but add "_skip": true and "_skip_reason": "reason".`;
}

let genAI = null;
let model = null;

function getModel() {
  if (!model) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your_gemini_api_key_here') return null;
    genAI = new GoogleGenerativeAI(apiKey);
    model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  }
  return model;
}

/**
 * Process a batch of rows with Gemini AI.
 * Returns { parsed: CRMRecord[], skipped: { original, reason }[] }
 */
export async function processWithAI(headers, rows) {
  const m = getModel();
  if (!m) throw new Error('NO_API_KEY');

  const prompt = buildPrompt(headers, rows);

  let responseText = '';
  try {
    const result = await m.generateContent(prompt);
    responseText = result.response.text();
  } catch (err) {
    throw new Error(`Gemini API error: ${err.message}`);
  }

  // Strip markdown code blocks if present
  responseText = responseText
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  let records;
  try {
    records = JSON.parse(responseText);
  } catch {
    throw new Error(`Failed to parse AI response as JSON: ${responseText.slice(0, 200)}`);
  }

  const parsed = [];
  const skipped = [];

  for (const rec of records) {
    if (rec._skip) {
      const { _skip, _skip_reason, ...rest } = rec;
      skipped.push({ original: rest, reason: _skip_reason || 'Skipped by AI' });
    } else {
      // eslint-disable-next-line no-unused-vars
      const { _skip, _skip_reason, ...clean } = rec;
      parsed.push(clean);
    }
  }

  return { parsed, skipped };
}

export function isAIAvailable() {
  const apiKey = process.env.GEMINI_API_KEY;
  return !!(apiKey && apiKey !== 'your_gemini_api_key_here');
}

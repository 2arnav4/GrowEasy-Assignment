// services/demoMapper.js
// Smart rule-based CRM field mapper used as fallback when no AI key is provided.

const ALLOWED_STATUS = [
  'GOOD_LEAD_FOLLOW_UP',
  'DID_NOT_CONNECT',
  'BAD_LEAD',
  'SALE_DONE',
];

const ALLOWED_SOURCES = [
  'leads_on_demand',
  'meridian_tower',
  'eden_park',
  'varah_swamy',
  'sarjapur_plots',
];

// STATUS_FUZZY_MAP — maps common non-standard status strings → CRM status
const STATUS_FUZZY_MAP = [
  { patterns: [/good|follow.?up|interested|prospect|hot/i], value: 'GOOD_LEAD_FOLLOW_UP' },
  { patterns: [/not.?reach|no.?connect|did.?not|busy|call.?back|dnc|unreachable/i], value: 'DID_NOT_CONNECT' },
  { patterns: [/bad|cold|lost|not.?interest|junk|invalid|wrong/i], value: 'BAD_LEAD' },
  { patterns: [/sale|sold|won|closed|deal|success/i], value: 'SALE_DONE' },
];

// Field name patterns — ORDER MATTERS: more specific first, broad last
// Each entry: [crmFieldKey, regexArray]
// The first match wins, so put narrow patterns before broad ones.
const FIELD_PATTERNS = [
  // Date — must NOT match "Status", so avoid bare /at/i; use specific patterns
  ['created_at',                    [/created.?at/i, /^date$/i, /date.?added/i, /date.?created/i, /timestamp/i, /creat/i, /added.?at/i]],
  // Name
  ['name',                          [/^name$/i, /full.?name/i, /lead.?name/i, /contact.?name/i, /client.?name/i, /person.?name/i]],
  // Email — before country_code so "email" matches first
  ['email',                         [/^e.?mail$/i, /email.?address/i, /e.?mail/i]],
  // Country code — must be before generic "country"
  ['country_code',                  [/country.?code/i, /isd/i, /dial.?code/i, /phone.?code/i, /^code$/i]],
  // Mobile
  ['mobile_without_country_code',   [/mobile/i, /phone.?number/i, /phone.?no/i, /contact.?no/i, /cell/i, /mob/i, /^phone$/i]],
  // Company
  ['company',                       [/company/i, /organisation/i, /organization/i, /^firm$/i, /business/i, /employer/i]],
  // City — exact to avoid matching "Location City"
  ['city',                          [/^city$/i, /^town$/i, /location.?city/i, /\bcity\b/i]],
  // State
  ['state',                         [/^state$/i, /^province$/i, /^region$/i, /location.?state/i, /\bstate\b/i]],
  // Country — after country_code
  ['country',                       [/^country$/i, /^nation$/i, /location.?country/i]],
  // Lead owner / agent
  ['lead_owner',                    [/lead.?owner/i, /owner/i, /assigned.?to/i, /agent/i, /^rep$/i, /manager/i]],
  // CRM Status
  ['crm_status',                    [/^status$/i, /crm.?status/i, /lead.?status/i]],
  // Notes
  ['crm_note',                      [/note/i, /remark/i, /comment/i, /info/i, /detail/i, /message/i]],
  // Data source
  ['data_source',                   [/^source$/i, /lead.?source/i, /^origin$/i, /channel/i, /platform/i, /campaign/i]],
  // Possession time
  ['possession_time',               [/possession/i, /handover/i, /delivery.?date/i]],
  // Description — last resort broad field
  ['description',                   [/description/i, /extra/i, /^other$/i, /misc/i, /additional/i]],
];

/**
 * Detects which CRM field a CSV column corresponds to.
 * Returns the first match; null if no match.
 */
function detectField(header) {
  const h = header.trim();
  for (const [crmField, patterns] of FIELD_PATTERNS) {
    for (const pattern of patterns) {
      if (pattern.test(h)) {
        return crmField;
      }
    }
  }
  return null;
}

/**
 * Normalise date strings to ISO format compatible with new Date()
 */
function normaliseDate(val) {
  if (!val) return '';
  // Try common DD-MM-YYYY HH:MM format (e.g. "28-06-2026 9:00")
  const ddmmyyyy = val.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (ddmmyyyy) {
    const [, dd, mm, yyyy, hh = '0', min = '0'] = ddmmyyyy;
    const d = new Date(`${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}T${hh.padStart(2, '0')}:${min.padStart(2, '0')}:00`);
    if (!isNaN(d.getTime())) return d.toISOString();
  }
  const d = new Date(val);
  if (!isNaN(d.getTime())) return d.toISOString();
  return val; // Return as-is if unparseable
}

/**
 * Fuzzy-maps a status string to an allowed CRM status value.
 */
function normaliseStatus(val) {
  if (!val) return '';
  const trimmed = val.trim();
  // Exact match first (uppercase)
  const upper = trimmed.toUpperCase().replace(/\s+/g, '_');
  if (ALLOWED_STATUS.includes(upper)) return upper;
  // Fuzzy match
  for (const { patterns, value } of STATUS_FUZZY_MAP) {
    if (patterns.some((p) => p.test(trimmed))) return value;
  }
  return ''; // Unknown status — leave blank
}

function normaliseSource(val) {
  if (!val) return '';
  const lower = val.toLowerCase().replace(/\s+/g, '_');
  // Exact match
  if (ALLOWED_SOURCES.includes(lower)) return lower;
  // Partial match — check if any source keyword appears in the value
  for (const src of ALLOWED_SOURCES) {
    const keyword = src.split('_')[0]; // e.g. "leads", "meridian", "eden"
    if (lower.includes(keyword)) return src;
  }
  return '';
}

/**
 * Map a single CSV row to a CRM record using heuristics.
 * headerMapping: { csvColumnName -> crmFieldKey }
 */
function mapRow(row, headerMapping) {
  const crm = {
    created_at: '',
    name: '',
    email: '',
    country_code: '',
    mobile_without_country_code: '',
    company: '',
    city: '',
    state: '',
    country: '',
    lead_owner: '',
    crm_status: '',
    crm_note: '',
    data_source: '',
    possession_time: '',
    description: '',
  };

  const extraNotes = [];

  for (const [header, crmField] of Object.entries(headerMapping)) {
    const val = (row[header] || '').toString().trim();
    if (!val) continue;

    if (crmField === 'email') {
      // Support multiple emails separated by ; , |
      const emails = val.split(/[;,|]+/).map((e) => e.trim()).filter(Boolean);
      if (!crm.email) crm.email = emails[0] || '';
      if (emails.length > 1) {
        extraNotes.push(`Extra emails: ${emails.slice(1).join(', ')}`);
      }
    } else if (crmField === 'mobile_without_country_code') {
      const numbers = val.split(/[;,|]+/).map((n) => n.trim()).filter(Boolean);
      if (!crm.mobile_without_country_code) {
        crm.mobile_without_country_code = numbers[0] || '';
      }
      if (numbers.length > 1) {
        extraNotes.push(`Extra phones: ${numbers.slice(1).join(', ')}`);
      }
    } else if (crmField === 'created_at') {
      crm.created_at = normaliseDate(val);
    } else if (crmField === 'crm_status') {
      crm.crm_status = normaliseStatus(val);
    } else if (crmField === 'data_source') {
      crm.data_source = normaliseSource(val);
    } else if (crm[crmField] !== undefined) {
      crm[crmField] = val;
    }
  }

  // Append collected extra notes to crm_note
  if (extraNotes.length > 0) {
    crm.crm_note = [crm.crm_note, ...extraNotes].filter(Boolean).join(' | ');
  }

  return crm;
}

/**
 * Process all rows using demo mapper.
 * Returns { parsed: CRMRecord[], skipped: { original, reason }[] }
 */
export function demoMapRows(headers, rows) {
  // Build header → crmField mapping (each header maps to at most one CRM field)
  const headerMapping = {};
  const usedFields = new Set(); // prevent two columns mapping to same CRM field

  for (const h of headers) {
    const field = detectField(h);
    if (field && !usedFields.has(field)) {
      headerMapping[h] = field;
      usedFields.add(field);
    }
  }

  const parsed = [];
  const skipped = [];

  for (const row of rows) {
    const crm = mapRow(row, headerMapping);
    const hasContact = crm.email || crm.mobile_without_country_code;
    if (!hasContact) {
      skipped.push({ original: row, reason: 'No email or mobile number found' });
    } else {
      parsed.push(crm);
    }
  }

  return { parsed, skipped };
}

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

// Field name patterns mapped to CRM field keys
const FIELD_PATTERNS = {
  created_at: [/creat/i, /date/i, /timestamp/i, /time/i, /added/i, /at/i],
  name: [/^name$/i, /full.?name/i, /lead.?name/i, /contact.?name/i, /person/i, /client.?name/i],
  email: [/e.?mail/i, /email.?address/i],
  country_code: [/country.?code/i, /isd/i, /dial/i, /phone.?code/i],
  mobile_without_country_code: [/mobile/i, /phone/i, /contact.?no/i, /cell/i, /number/i, /mob/i],
  company: [/company/i, /organisation/i, /organization/i, /firm/i, /business/i, /employer/i],
  city: [/^city$/i, /^town$/i],
  state: [/^state$/i, /^province$/i, /^region$/i],
  country: [/^country$/i, /^nation$/i],
  lead_owner: [/lead.?owner/i, /owner/i, /assigned/i, /agent/i, /manager/i, /rep/i],
  crm_status: [/status/i, /crm.?status/i, /lead.?status/i],
  crm_note: [/note/i, /remark/i, /comment/i, /description/i, /info/i, /detail/i, /message/i],
  data_source: [/source/i, /lead.?source/i, /origin/i, /channel/i, /platform/i, /campaign/i],
  possession_time: [/possession/i, /handover/i, /delivery/i],
  description: [/extra/i, /other/i, /misc/i, /additional/i],
};

/**
 * Detects which CRM field a CSV column corresponds to.
 */
function detectField(header) {
  for (const [crmField, patterns] of Object.entries(FIELD_PATTERNS)) {
    for (const pattern of patterns) {
      if (pattern.test(header.trim())) {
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
  const d = new Date(val);
  if (!isNaN(d.getTime())) return d.toISOString();
  return val;
}

function normaliseStatus(val) {
  if (!val) return '';
  const upper = val.toUpperCase().replace(/\s+/g, '_');
  return ALLOWED_STATUS.find((s) => s === upper || upper.includes(s.split('_')[0])) || '';
}

function normaliseSource(val) {
  if (!val) return '';
  const lower = val.toLowerCase().replace(/\s+/g, '_');
  return ALLOWED_SOURCES.find((s) => lower.includes(s.split('_')[0])) || '';
}

/**
 * Map a single CSV row to a CRM record using heuristics.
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
      const emails = val.split(/[;,|]+/).map((e) => e.trim()).filter(Boolean);
      if (!crm.email) crm.email = emails[0] || '';
      if (emails.length > 1) extraNotes.push(`Extra emails: ${emails.slice(1).join(', ')}`);
    } else if (crmField === 'mobile_without_country_code') {
      const numbers = val.split(/[;,|]+/).map((n) => n.trim()).filter(Boolean);
      if (!crm.mobile_without_country_code) crm.mobile_without_country_code = numbers[0] || '';
      if (numbers.length > 1) extraNotes.push(`Extra phones: ${numbers.slice(1).join(', ')}`);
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

  // Append extra notes
  if (extraNotes.length > 0) {
    crm.crm_note = [crm.crm_note, ...extraNotes].filter(Boolean).join(' | ');
  }

  return crm;
}

/**
 * Process all rows using demo mapper.
 * Returns { parsed, skipped }
 */
export function demoMapRows(headers, rows) {
  // Build header → crmField mapping
  const headerMapping = {};
  for (const h of headers) {
    const field = detectField(h);
    if (field) headerMapping[h] = field;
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

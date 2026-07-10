import assert from 'assert';
import {
  isAllowedStatus,
  isAllowedSource,
  shouldSkipRecord,
  sanitizeRecord,
  isValidDate,
} from '../services/aiService.js';

console.log('🧪 Running backend sanitization and validation tests...');

try {
  // Test 1: isAllowedStatus
  assert.strictEqual(isAllowedStatus('GOOD_LEAD_FOLLOW_UP'), true);
  assert.strictEqual(isAllowedStatus('BAD_LEAD'), true);
  assert.strictEqual(isAllowedStatus('JUNK_STATUS'), false);
  assert.strictEqual(isAllowedStatus(''), false);
  console.log('✅ Test 1 passed: isAllowedStatus correctly filters status enums.');

  // Test 2: isAllowedSource
  assert.strictEqual(isAllowedSource('eden_park'), true);
  assert.strictEqual(isAllowedSource('leads_on_demand'), true);
  assert.strictEqual(isAllowedSource('unknown_source'), false);
  assert.strictEqual(isAllowedSource(''), false);
  console.log('✅ Test 2 passed: isAllowedSource correctly filters source enums.');

  // Test 3: shouldSkipRecord
  assert.strictEqual(
    shouldSkipRecord({ email: 'test@groweasy.ai', mobile_without_country_code: '' }),
    false
  );
  assert.strictEqual(
    shouldSkipRecord({ email: '', mobile_without_country_code: '9876543210' }),
    false
  );
  assert.strictEqual(
    shouldSkipRecord({ email: '', mobile_without_country_code: '' }),
    true
  );
  console.log('✅ Test 3 passed: shouldSkipRecord correctly identifies records without contact info.');

  // Test 4: sanitizeRecord - Normalisation of missing/null fields
  const rawRecord = {
    name: 'John Doe',
    email: null,
    crm_status: 'GOOD_LEAD_FOLLOW_UP',
    data_source: 'eden_park',
  };
  const clean = sanitizeRecord(rawRecord);
  assert.strictEqual(clean.name, 'John Doe');
  assert.strictEqual(clean.email, ''); // null -> ""
  assert.strictEqual(clean.country_code, ''); // missing -> ""
  assert.strictEqual(clean.crm_status, 'GOOD_LEAD_FOLLOW_UP');
  assert.strictEqual(clean.data_source, 'eden_park');
  console.log('✅ Test 4 passed: sanitizeRecord correctly normalises nulls and missing fields.');

  // Test 5: sanitizeRecord - Validation of enums
  const badRecord = {
    name: 'Alice',
    crm_status: 'BAD_STATUS_VALUE',
    data_source: 'BAD_SOURCE_VALUE',
  };
  const sanitizedBad = sanitizeRecord(badRecord);
  assert.strictEqual(sanitizedBad.crm_status, ''); // bad enum -> ""
  assert.strictEqual(sanitizedBad.data_source, ''); // bad enum -> ""
  console.log('✅ Test 5 passed: sanitizeRecord correctly rejects and empties invalid enums.');

  // Test 6: isValidDate
  assert.strictEqual(isValidDate('2026-05-13 14:20:48'), true);
  assert.strictEqual(isValidDate('2026-05-13'), true);
  assert.strictEqual(isValidDate('not a date'), false);
  assert.strictEqual(isValidDate(''), false);
  console.log('✅ Test 6 passed: isValidDate correctly validates parseable dates.');

  // Test 7: sanitizeRecord - blanks unparseable created_at
  const badDateRecord = { name: 'Bob', created_at: 'not a date' };
  assert.strictEqual(sanitizeRecord(badDateRecord).created_at, '');
  const goodDateRecord = { name: 'Bob', created_at: '2026-05-13 14:20:48' };
  assert.strictEqual(sanitizeRecord(goodDateRecord).created_at, '2026-05-13 14:20:48');
  console.log('✅ Test 7 passed: sanitizeRecord blanks unparseable created_at values.');

  // Test 8: sanitizeRecord - escapes real line breaks so a record stays one CSV row
  const multilineRecord = { name: 'Alice', crm_note: 'Line one\nLine two\r\nLine three' };
  assert.strictEqual(sanitizeRecord(multilineRecord).crm_note, 'Line one\\nLine two\\nLine three');
  console.log('✅ Test 8 passed: sanitizeRecord escapes real line breaks in field values.');

  console.log('🎉 All backend tests passed successfully!');
  process.exit(0);
} catch (error) {
  console.error('❌ Test suite failed:', error);
  process.exit(1);
}

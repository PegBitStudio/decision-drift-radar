const test = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeProjectKey,
  normalizeIssueKey,
  normalizeLabels,
  validateSourceUrl,
  validateDecisionFields
} = require('../src/validation');

test('normalizeProjectKey accepts valid Jira project keys and rejects injection strings', () => {
  assert.equal(normalizeProjectKey('kan'), 'KAN');
  assert.equal(normalizeProjectKey('PROJ_2'), 'PROJ_2');
  assert.equal(normalizeProjectKey('KAN" OR 1=1'), '');
  assert.equal(normalizeProjectKey('123BAD'), '');
  assert.equal(normalizeProjectKey(''), '');
});

test('normalizeIssueKey enforces strict PROJECT-123 format', () => {
  assert.equal(normalizeIssueKey('kan-42'), 'KAN-42');
  assert.equal(normalizeIssueKey('KAN-'), '');
  assert.equal(normalizeIssueKey('-42'), '');
  assert.equal(normalizeIssueKey('KAN-42 extra'), '');
});

test('validateSourceUrl allows empty and http/https URLs and blocks javascript: URIs', () => {
  assert.deepEqual(validateSourceUrl(''), { ok: true, value: '' });
  const httpsRes = validateSourceUrl('https://confluence.example.com/adr-1');
  assert.equal(httpsRes.ok, true);
  assert.equal(httpsRes.value, 'https://confluence.example.com/adr-1');

  const jsRes = validateSourceUrl('javascript:alert(1)');
  assert.equal(jsRes.ok, false);

  const badRes = validateSourceUrl('not-a-url');
  assert.equal(badRes.ok, false);
});

test('normalizeLabels trims and deduplicates case-insensitively', () => {
  assert.deepEqual(normalizeLabels(' api, API , v1, , webhooks '), ['api', 'v1', 'webhooks']);
});

test('validateDecisionFields enforces required fields and length caps', () => {
  assert.equal(validateDecisionFields({ title: '', statement: 'abc' }).ok, false);
  assert.equal(validateDecisionFields({ title: 'x'.repeat(201), statement: 'abc' }).ok, false);
  assert.equal(
    validateDecisionFields({
      title: 'Valid title',
      statement: 'Valid statement',
      sourceUrl: 'https://example.com/doc'
    }).ok,
    true
  );
});

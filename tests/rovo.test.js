const test = require('node:test');
const assert = require('node:assert/strict');
const {
  checkIssueDrift,
  listProjectDecisions,
  recordDecision
} = require('../src/rovo');

test('checkIssueDrift validates missing or malformed issueKey', async () => {
  const resEmpty = await checkIssueDrift({});
  assert.equal(resEmpty.ok, false);
  assert.match(resEmpty.message, /valid Jira issue key/i);

  const resBad = await checkIssueDrift({ issueKey: 'KAN' });
  assert.equal(resBad.ok, false);
  assert.match(resBad.message, /valid Jira issue key/i);
});

test('listProjectDecisions validates missing projectKey', async () => {
  const res = await listProjectDecisions({});
  assert.equal(res.ok, false);
  assert.match(res.message, /project key/i);
});

test('recordDecision validates required fields', async () => {
  const res = await recordDecision({ projectKey: 'KAN', title: 'Only title' });
  assert.equal(res.ok, false);
  assert.match(res.message, /required/i);
});

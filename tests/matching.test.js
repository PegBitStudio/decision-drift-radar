const test = require('node:test');
const assert = require('node:assert/strict');
const {
  extractAdfText,
  evaluateDecisionAgainstIssue,
  matchDecisionsForIssue
} = require('../src/matching/engine');
const { buildSampleDecisions } = require('../src/data/sampleDecisions');

test('extractAdfText extracts nested text from Jira ADF documents', () => {
  const adf = {
    type: 'doc',
    version: 1,
    content: [
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Implement public GraphQL endpoint' },
          { type: 'text', text: 'for v1 mobile clients.' }
        ]
      }
    ]
  };
  assert.equal(
    extractAdfText(adf),
    'Implement public GraphQL endpoint for v1 mobile clients.'
  );
});

test('flags a possible conflict when decision excludes GraphQL and issue implements GraphQL', () => {
  const samples = buildSampleDecisions('PROJ', 'Ada');
  const issue = {
    key: 'PROJ-12',
    summary: 'Implement public GraphQL endpoint for v1',
    description: 'Add a GraphQL schema and endpoint for the v1 API.',
    labels: ['api', 'v1'],
    components: []
  };

  const matches = matchDecisionsForIssue(samples, issue);
  assert.equal(matches.length >= 1, true);
  assert.equal(matches[0].decisionId, 'dec-PROJ-graphql-freeze');
  assert.equal(matches[0].classification, 'possible_conflict');
  assert.equal(matches[0].conflictSignals.length > 0, true);
  assert.deepEqual(matches[0].matchedLabels, ['api', 'v1']);
});

test('flags relevant non-conflict when issue aligns with webhook retry decision', () => {
  const samples = buildSampleDecisions('PROJ', 'Ada');
  const issue = {
    key: 'PROJ-18',
    summary: 'Add idempotency key header to webhook delivery worker',
    description: 'Ensure outbound webhook retries use exponential backoff.',
    labels: ['webhooks'],
    components: []
  };

  const matches = matchDecisionsForIssue(samples, issue);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].decisionId, 'dec-PROJ-webhook-retries');
  assert.equal(matches[0].classification, 'relevant');
  assert.equal(matches[0].conflictSignals.length, 0);
});

test('does not match unrelated issues', () => {
  const samples = buildSampleDecisions('PROJ', 'Ada');
  const issue = {
    key: 'PROJ-99',
    summary: 'Update footer copyright year to 2026',
    description: 'Minor CSS tweak on the marketing landing page.',
    labels: ['frontend'],
    components: []
  };

  const matches = matchDecisionsForIssue(samples, issue);
  assert.equal(matches.length, 0);
});

test('superseded decisions stay relevant for context without flagging conflicts', () => {
  const decision = {
    id: 'dec-1',
    title: 'Exclude GraphQL in v1',
    statement: 'Do not ship GraphQL endpoints in v1.',
    labels: ['api'],
    status: 'superseded'
  };
  const issue = {
    key: 'PROJ-20',
    summary: 'Implement GraphQL endpoint',
    description: 'Add GraphQL support.',
    labels: ['api'],
    components: []
  };

  const match = evaluateDecisionAgainstIssue(decision, issue);
  assert.ok(match);
  assert.equal(match.classification, 'relevant');
  assert.equal(match.conflictSignals.length, 0);
});

test('archived decisions are excluded from matching', () => {
  const decision = {
    id: 'dec-2',
    title: 'Exclude GraphQL in v1',
    statement: 'Do not ship GraphQL endpoints in v1.',
    labels: ['api'],
    status: 'archived'
  };
  const issue = {
    key: 'PROJ-21',
    summary: 'Implement GraphQL endpoint',
    description: 'Add GraphQL support.',
    labels: ['api'],
    components: []
  };

  const match = evaluateDecisionAgainstIssue(decision, issue);
  assert.equal(match, null);
});

test('detects competing technology pair (postgres vs mongodb) even with brief issue summary', () => {
  const samples = buildSampleDecisions('PROJ', 'Ada');
  const issue = {
    key: 'PROJ-33',
    summary: 'Store billing entitlements in MongoDB',
    description: 'Create MongoDB collection for user billing records.',
    labels: ['billing'],
    components: []
  };

  const matches = matchDecisionsForIssue(samples, issue);
  assert.equal(matches.length >= 1, true);
  assert.equal(matches[0].decisionId, 'dec-PROJ-postgres-primary');
  assert.equal(matches[0].classification, 'possible_conflict');
});

test('uses parentSummary epic context when matching child issues', () => {
  const samples = buildSampleDecisions('PROJ', 'Ada');
  const issue = {
    key: 'PROJ-44',
    summary: 'Add resolver schema',
    description: 'Wire up query resolvers.',
    labels: [],
    components: [],
    parentSummary: 'Implement public GraphQL v1 API'
  };

  const matches = matchDecisionsForIssue(samples, issue);
  assert.equal(matches.length >= 1, true);
  assert.equal(matches[0].decisionId, 'dec-PROJ-graphql-freeze');
  assert.equal(matches[0].classification, 'possible_conflict');
});

test('does not false-positive conflict when decision restricts MongoDB in a separate clause and issue adds Postgres index', () => {
  const samples = buildSampleDecisions('PROJ', 'Ada');
  const issue = {
    key: 'PROJ-55',
    summary: 'Add database index on Postgres billing table',
    description: 'Create composite index on Postgres billing entitlement records.',
    labels: ['database', 'billing'],
    components: []
  };

  const matches = matchDecisionsForIssue(samples, issue);
  const pgMatch = matches.find((m) => m.decisionId === 'dec-PROJ-postgres-primary');
  assert.ok(pgMatch);
  assert.equal(pgMatch.classification, 'relevant');
  assert.equal(pgMatch.conflictSignals.length, 0);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

function createHarness({ jiraHandler, canManage = true } = {}) {
  const memoryStorage = new Map();
  const definedResolvers = new Map();

  const mockForgeApi = {
    storage: {
      async get(key) {
        return memoryStorage.has(key) ? memoryStorage.get(key) : undefined;
      },
      async set(key, value) {
        memoryStorage.set(key, value);
      },
      async delete(key) {
        memoryStorage.delete(key);
      },
      query() {
        let prefix = '';
        let limit = 100;
        let start = 0;
        const builder = {
          where(_field, predicate) {
            prefix = predicate.value;
            return builder;
          },
          limit(n) {
            limit = n;
            return builder;
          },
          cursor(c) {
            start = Number(c);
            return builder;
          },
          async getMany() {
            const all = [...memoryStorage.entries()]
              .filter(([key]) => key.startsWith(prefix))
              .sort(([a], [b]) => a.localeCompare(b));
            const results = all.slice(start, start + limit).map(([key, value]) => ({ key, value }));
            const next = start + limit;
            return { results, nextCursor: next < all.length ? String(next) : undefined };
          }
        };
        return builder;
      }
    },
    startsWith(value) {
      return { condition: 'STARTS_WITH', value };
    },
    route(strings, ...values) {
      return strings.reduce((acc, str, i) => acc + str + (values[i] ?? ''), '');
    },
    asUser() {
      return {
        async requestJira(path) {
          if (path.includes('/rest/api/3/mypermissions')) {
            return {
              ok: true,
              status: 200,
              async json() {
                return {
                  permissions: {
                    ADMINISTER_PROJECTS: { havePermission: canManage },
                    ADMINISTER: { havePermission: false }
                  }
                };
              }
            };
          }
          if (jiraHandler) return jiraHandler(path);
          return {
            ok: true,
            status: 200,
            async json() {
              return { displayName: 'Oluwadamilola' };
            }
          };
        }
      };
    }
  };

  class MockResolver {
    define(name, fn) {
      definedResolvers.set(name, fn);
    }
    getDefinitions() {
      return Object.fromEntries(definedResolvers.entries());
    }
  }

  const originalLoad = Module._load;
  Module._load = function (request, parent, isMain) {
    if (request === '@forge/api') return mockForgeApi;
    if (request === '@forge/resolver') return { default: MockResolver };
    return originalLoad.call(this, request, parent, isMain);
  };

  try {
    // Clear cached modules so each test gets a clean harness
    for (const key of Object.keys(require.cache)) {
      if (key.includes('decision-drift-radar\\src\\') || key.includes('decision-drift-radar/src/')) {
        delete require.cache[key];
      }
    }
    const indexModule = require('../src/index');
    const rovoModule = require('../src/rovo');
    return {
      resolvers: indexModule.handler,
      rovo: rovoModule,
      memoryStorage
    };
  } finally {
    Module._load = originalLoad;
  }
}

test('getIssuePanelData returns missing_context when issue/project context is absent', async () => {
  const { resolvers } = createHarness();
  const res = await resolvers.getIssuePanelData({ context: {} });
  assert.equal(res.ok, false);
  assert.equal(res.errorType, 'missing_context');
});

test('getIssuePanelData handles 403 permission_denied from Jira cleanly', async () => {
  const { resolvers } = createHarness({
    jiraHandler: async () => ({ ok: false, status: 403, async json() { return {}; } })
  });
  const res = await resolvers.getIssuePanelData({
    context: { extension: { issue: { key: 'KAN-1' }, project: { key: 'KAN' } } }
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorType, 'permission_denied');
});

test('seedSampleDecisions, getIssuePanelData, and submitReview end-to-end flow', async () => {
  const { resolvers } = createHarness({
    jiraHandler: async (path) => {
      if (path.includes('/rest/api/3/myself')) {
        return { ok: true, status: 200, async json() { return { displayName: 'Oluwadamilola' }; } };
      }
      if (path.includes('/rest/api/3/issue/KAN-5')) {
        return {
          ok: true,
          status: 200,
          async json() {
            return {
              key: 'KAN-5',
              fields: {
                summary: 'Implement public GraphQL endpoint for v1',
                description: 'Add GraphQL API schema and resolver.',
                labels: ['api', 'v1'],
                components: [],
                issuetype: { name: 'Task' },
                status: { name: 'To Do' }
              }
            };
          }
        };
      }
      return { ok: false, status: 404, async json() { return {}; } };
    }
  });

  const ctx = { extension: { issue: { key: 'KAN-5' }, project: { key: 'KAN' } } };

  const seedRes = await resolvers.seedSampleDecisions({ payload: { projectKey: 'KAN' }, context: ctx });
  assert.equal(seedRes.ok, true);
  assert.equal(seedRes.addedCount, 3);

  const panelRes = await resolvers.getIssuePanelData({ context: ctx });
  assert.equal(panelRes.ok, true);
  assert.equal(panelRes.decisionsCount, 3);
  assert.equal(panelRes.matches.length >= 1, true);
  assert.equal(panelRes.matches[0].classification, 'possible_conflict');

  const reviewRes = await resolvers.submitReview({
    payload: {
      projectKey: 'KAN',
      issueKey: 'KAN-5',
      decisionId: panelRes.matches[0].decisionId,
      state: 'confirmed',
      note: 'Needs architecture review'
    },
    context: ctx
  });
  assert.equal(reviewRes.ok, true);
  assert.equal(reviewRes.review.state, 'confirmed');
  assert.equal(reviewRes.review.note, 'Needs architecture review');

  const panelAfter = await resolvers.getIssuePanelData({ context: ctx });
  assert.equal(panelAfter.reviews[panelRes.matches[0].decisionId].state, 'confirmed');
});

test('createDecision, updateDecision, and submitReview supersede updates decision status', async () => {
  const { resolvers } = createHarness();
  const ctx = { extension: { issue: { key: 'KAN-9' }, project: { key: 'KAN' } } };

  const created = await resolvers.createDecision({
    payload: {
      projectKey: 'KAN',
      title: 'Avoid Redis caching',
      statement: 'Do not add Redis in MVP.',
      labels: 'cache, infra'
    },
    context: ctx
  });
  assert.equal(created.ok, true);
  assert.deepEqual(created.decision.labels, ['cache', 'infra']);

  const updated = await resolvers.updateDecision({
    payload: {
      projectKey: 'KAN',
      decisionId: created.decision.id,
      title: 'Avoid Redis caching in v1',
      statement: 'Do not add Redis in v1.',
      labels: 'cache'
    },
    context: ctx
  });
  assert.equal(updated.ok, true);

  const superseded = await resolvers.submitReview({
    payload: {
      projectKey: 'KAN',
      issueKey: 'KAN-9',
      decisionId: created.decision.id,
      state: 'superseded'
    },
    context: ctx
  });
  assert.equal(superseded.ok, true);

  const radar = await resolvers.getProjectRadarData({ context: ctx });
  assert.equal(radar.ok, true);
  assert.equal(radar.decisions[0].status, 'superseded');
});

test('Rovo actions recordDecision, listProjectDecisions, and checkIssueDrift work together', async () => {
  const { rovo } = createHarness({
    jiraHandler: async (path) => {
      if (path.includes('/rest/api/3/issue/KAN-2')) {
        return {
          ok: true,
          status: 200,
          async json() {
            return {
              key: 'KAN-2',
              fields: {
                summary: 'Implement MongoDB billing store',
                description: 'Store billing records in MongoDB.',
                labels: ['billing'],
                components: []
              }
            };
          }
        };
      }
      if (path.includes('/rest/api/3/project/KAN')) {
        return { ok: true, status: 200, async json() { return { key: 'KAN' }; } };
      }
      return { ok: false, status: 404, async json() { return {}; } };
    }
  });

  const rec = await rovo.recordDecision({
    projectKey: 'KAN',
    title: 'Use Postgres for billing',
    statement: 'Keep billing data in Postgres; avoid MongoDB.',
    labels: 'billing, database'
  });
  assert.equal(rec.ok, true);

  const listed = await rovo.listProjectDecisions({ projectKey: 'KAN' });
  assert.equal(listed.ok, true);
  assert.equal(listed.total, 1);

  const drift = await rovo.checkIssueDrift({ issueKey: 'KAN-2' });
  assert.equal(drift.ok, true);
  assert.equal(drift.matches.length, 1);
  assert.equal(drift.matches[0].classification, 'possible_conflict');
  assert.equal(drift.matches[0].reviewState, 'unreviewed');
});

test('host context projectKey takes precedence over spoofed payload projectKey and blocks unsafe URLs', async () => {
  const { resolvers } = createHarness();
  const ctx = { extension: { project: { key: 'KAN' } } };

  const badUrl = await resolvers.createDecision({
    payload: {
      projectKey: 'OTHER',
      title: 'Test decision',
      statement: 'Some statement',
      sourceUrl: 'javascript:alert(1)'
    },
    context: ctx
  });
  assert.equal(badUrl.ok, false);

  const valid = await resolvers.createDecision({
    payload: {
      projectKey: 'OTHER',
      title: 'Test decision',
      statement: 'Some statement',
      sourceUrl: 'https://example.com/adr'
    },
    context: ctx
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.decision.projectKey, 'KAN');
});

const deniedJira = async () => ({ ok: false, status: 404, async json() { return {}; } });

test('Rovo listProjectDecisions refuses projects the user cannot access', async () => {
  const { rovo, memoryStorage } = createHarness({ jiraHandler: deniedJira });
  memoryStorage.set('decisions:SECRET', [{ id: 'd1', title: 'Hidden', status: 'active' }]);
  const res = await rovo.listProjectDecisions({ projectKey: 'SECRET' });
  assert.equal(res.ok, false);
  assert.match(res.message, /do not have access/i);
  assert.equal(res.decisions, undefined);
});

test('Rovo recordDecision refuses to write to projects the user cannot access', async () => {
  const { rovo, memoryStorage } = createHarness({ jiraHandler: deniedJira });
  const res = await rovo.recordDecision({
    projectKey: 'SECRET',
    title: 'Injected decision',
    statement: 'Should never be stored'
  });
  assert.equal(res.ok, false);
  assert.match(res.message, /do not have access/i);
  assert.equal([...memoryStorage.keys()].some((k) => k.includes('SECRET')), false);
});

test('Rovo checkIssueDrift reveals nothing about decisions when the issue is not visible', async () => {
  const { rovo, memoryStorage } = createHarness({ jiraHandler: deniedJira });
  memoryStorage.set('decisions:SECRET', [{ id: 'd1', title: 'Hidden', status: 'active' }]);
  const res = await rovo.checkIssueDrift({ issueKey: 'SECRET-1' });
  assert.equal(res.ok, false);
  assert.match(res.message, /do not have access/i);
  assert.equal(res.decisionsCount, undefined);
});

test('Rovo listProjectDecisions and recordDecision work when the user can access the project', async () => {
  const { rovo } = createHarness();
  const created = await rovo.recordDecision({
    projectKey: 'KAN',
    title: 'Use REST for public API',
    statement: 'Public API stays REST, not GraphQL.'
  });
  assert.equal(created.ok, true);
  const listed = await rovo.listProjectDecisions({ projectKey: 'KAN' });
  assert.equal(listed.ok, true);
  assert.equal(listed.total, 1);
});

test('non-admins cannot create, edit, archive, seed, or supersede decisions', async () => {
  const { resolvers, rovo, memoryStorage } = createHarness({ canManage: false });
  const ctx = { extension: { project: { key: 'KAN' }, issue: { key: 'KAN-1' } } };
  memoryStorage.set('decisions:KAN', [{ id: 'd1', title: 'Keep REST', status: 'active' }]);

  const results = [
    await resolvers.createDecision({ context: ctx, payload: { title: 'T', statement: 'S' } }),
    await resolvers.updateDecision({
      context: ctx,
      payload: { decisionId: 'd1', title: 'T2', statement: 'S2' }
    }),
    await resolvers.updateDecisionStatus({
      context: ctx,
      payload: { decisionId: 'd1', status: 'archived' }
    }),
    await resolvers.seedSampleDecisions({ context: ctx, payload: {} }),
    await resolvers.submitReview({
      context: ctx,
      payload: { decisionId: 'd1', state: 'superseded' }
    })
  ];
  for (const res of results) {
    assert.equal(res.ok, false);
    assert.match(res.errorMessage, /only project admins/i);
  }

  const rovoRes = await rovo.recordDecision({ projectKey: 'KAN', title: 'T', statement: 'S' });
  assert.equal(rovoRes.ok, false);
  assert.match(rovoRes.message, /only project admins/i);

  const stored = await resolvers.getProjectRadarData({ context: ctx });
  assert.equal(stored.decisions.length, 1);
  assert.equal(stored.decisions[0].status, 'active');
  assert.equal(stored.decisions[0].title, 'Keep REST');
});

test('non-admins can still confirm or dismiss a match on an issue', async () => {
  const { resolvers, memoryStorage } = createHarness({ canManage: false });
  const ctx = { extension: { project: { key: 'KAN' }, issue: { key: 'KAN-1' } } };
  memoryStorage.set('decisions:KAN', [{ id: 'd1', title: 'Keep REST', status: 'active' }]);

  const confirmed = await resolvers.submitReview({
    context: ctx,
    payload: { decisionId: 'd1', state: 'confirmed' }
  });
  assert.equal(confirmed.ok, true);
  const dismissed = await resolvers.submitReview({
    context: ctx,
    payload: { decisionId: 'd1', state: 'dismissed' }
  });
  assert.equal(dismissed.ok, true);
  assert.equal(memoryStorage.get('decision:KAN:d1').status, 'active');
  assert.equal(memoryStorage.get('review:KAN:KAN-1:d1').state, 'dismissed');
});

test('panel and project page tell the UI whether the user can manage decisions', async () => {
  const issueJira = async (path) => ({
    ok: true,
    status: 200,
    async json() {
      return path.includes('/search/jql')
        ? { issues: [] }
        : { key: 'KAN-1', fields: { summary: 'Something' } };
    }
  });
  for (const canManage of [true, false]) {
    const { resolvers } = createHarness({ canManage, jiraHandler: issueJira });
    const ctx = { extension: { project: { key: 'KAN' }, issue: { key: 'KAN-1' } } };
    const panel = await resolvers.getIssuePanelData({ context: ctx });
    assert.equal(panel.ok, true);
    assert.equal(panel.canManage, canManage);
    const page = await resolvers.getProjectRadarData({ context: ctx });
    assert.equal(page.canManage, canManage);
  }
});

test('old single-list storage is moved to one key per decision and review', async () => {
  const { resolvers, memoryStorage } = createHarness({
    jiraHandler: async () => ({ ok: true, status: 200, async json() { return { issues: [] }; } })
  });
  memoryStorage.set('decisions:KAN', [
    { id: 'd1', title: 'Old', status: 'active', createdAt: '2026-01-01T00:00:00Z' },
    { id: 'd2', title: 'Newer', status: 'active', createdAt: '2026-02-01T00:00:00Z' }
  ]);
  memoryStorage.set('reviews:KAN:KAN-1', { d1: { decisionId: 'd1', state: 'confirmed' } });

  const ctx = { extension: { project: { key: 'KAN' }, issue: { key: 'KAN-1' } } };
  const page = await resolvers.getProjectRadarData({ context: ctx });
  assert.deepEqual(page.decisions.map((d) => d.id), ['d2', 'd1']);
  assert.equal(memoryStorage.has('decisions:KAN'), false);
  assert.equal(memoryStorage.get('decision:KAN:d1').title, 'Old');

  // Reviewing d2 must not touch the migrated review for d1.
  const res = await resolvers.submitReview({
    context: ctx,
    payload: { decisionId: 'd2', state: 'dismissed' }
  });
  assert.equal(res.ok, true);
  assert.equal(memoryStorage.has('reviews:KAN:KAN-1'), false);
  assert.equal(memoryStorage.get('review:KAN:KAN-1:d1').state, 'confirmed');
  assert.equal(memoryStorage.get('review:KAN:KAN-1:d2').state, 'dismissed');
});

test('saving two decisions at the same time keeps both', async () => {
  const { resolvers } = createHarness();
  const ctx = { extension: { project: { key: 'KAN' } } };
  const [a, b] = await Promise.all([
    resolvers.createDecision({ context: ctx, payload: { title: 'A', statement: 'First' } }),
    resolvers.createDecision({ context: ctx, payload: { title: 'B', statement: 'Second' } })
  ]);
  assert.equal(a.ok && b.ok, true);
  const page = await resolvers.getProjectRadarData({ context: ctx });
  assert.deepEqual(page.decisions.map((d) => d.title).sort(), ['A', 'B']);
});

test('project scan pages past the first batch and reports when it hits the limit', async () => {
  const makeIssue = (n) => ({
    key: `KAN-${n}`,
    fields: { summary: `Add public GraphQL endpoint ${n}`, labels: ['api', 'v1'], status: { name: 'To Do' } }
  });
  const pagesSeen = [];
  const { resolvers } = createHarness({
    jiraHandler: async (path) => {
      if (path.includes('/search/jql')) {
        const token = /nextPageToken=([^&]+)/.exec(path)?.[1];
        const pageNo = token ? Number(token) : 0;
        pagesSeen.push(pageNo);
        const issues = Array.from({ length: 50 }, (_, i) => makeIssue(pageNo * 50 + i + 1));
        return {
          ok: true,
          status: 200,
          async json() {
            return { issues, nextPageToken: String(pageNo + 1) };
          }
        };
      }
      return { ok: true, status: 200, async json() { return { displayName: 'Tester' }; } };
    }
  });
  const ctx = { extension: { project: { key: 'KAN' } } };
  await resolvers.seedSampleDecisions({ context: ctx, payload: {} });
  const page = await resolvers.getProjectRadarData({ context: ctx });
  assert.deepEqual(pagesSeen, [0, 1]);
  assert.equal(page.scannedCount, 100);
  assert.equal(page.scanTruncated, true);
  assert.equal(page.radarItems.length, 100);
});

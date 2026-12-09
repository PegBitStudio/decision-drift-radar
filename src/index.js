const resolverMod = require('@forge/resolver');
const Resolver =
  typeof resolverMod === 'function'
    ? resolverMod
    : typeof resolverMod?.default === 'function'
      ? resolverMod.default
      : typeof resolverMod?.default?.default === 'function'
        ? resolverMod.default.default
        : null;

const makeResolverFn = resolverMod?.makeResolver || resolverMod?.default?.makeResolver;
const api = require('@forge/api');
const { route } = api;
const { extractAdfText, matchDecisionsForIssue } = require('./matching/engine');
const { buildSampleDecisions } = require('./data/sampleDecisions');
const {
  isValidId,
  getDecisions,
  getDecision,
  saveDecision,
  getIssueReviews,
  saveIssueReview
} = require('./storage/store');
const {
  normalizeProjectKey,
  normalizeIssueKey,
  normalizeLabels,
  validateDecisionFields
} = require('./validation');
const { canManageDecisions, MANAGE_DENIED_MESSAGE } = require('./permissions');

const SCAN_LIMIT = 100;
const SCAN_PAGE_SIZE = 50;
const SCAN_FIELDS = 'summary,description,labels,components,issuetype,status,parent';

const definitions = {};
const resolver = Resolver ? new Resolver() : {
  define(key, fn) {
    definitions[key] = fn;
  },
  getDefinitions() {
    return makeResolverFn(definitions);
  }
};

function mapJiraIssue(raw) {
  const fields = raw.fields || {};
  return {
    key: raw.key,
    summary: fields.summary || '',
    descriptionText: extractAdfText(fields.description),
    description: fields.description || '',
    labels: Array.isArray(fields.labels) ? fields.labels : [],
    components: Array.isArray(fields.components)
      ? fields.components.map((c) => c.name).filter(Boolean)
      : [],
    issueType: fields.issuetype ? fields.issuetype.name : '',
    statusName: fields.status ? fields.status.name : '',
    parentSummary: fields.parent?.fields?.summary || ''
  };
}

async function fetchCurrentUserDisplayName() {
  try {
    const res = await api.asUser().requestJira(route`/rest/api/3/myself`);
    if (!res.ok) return 'Team Member';
    const user = await res.json();
    return user.displayName || user.emailAddress || 'Team Member';
  } catch (_err) {
    return 'Team Member';
  }
}

function resolveProjectKey(context, payload) {
  return normalizeProjectKey(context?.extension?.project?.key || payload?.projectKey);
}

function resolveIssueKey(context, payload) {
  return normalizeIssueKey(context?.extension?.issue?.key || payload?.issueKey);
}

resolver.define('getIssuePanelData', async ({ context }) => {
  const issueKey = normalizeIssueKey(context?.extension?.issue?.key);
  const projectKey = normalizeProjectKey(context?.extension?.project?.key);

  if (!issueKey || !projectKey) {
    return {
      ok: false,
      errorType: 'missing_context',
      errorMessage: 'Could not read current Jira issue or project context.'
    };
  }

  try {
    const issueRes = await api
      .asUser()
      .requestJira(
        route`/rest/api/3/issue/${issueKey}?fields=summary,description,labels,components,issuetype,status,parent`
      );

    if (issueRes.status === 403 || issueRes.status === 401) {
      return {
        ok: false,
        errorType: 'permission_denied',
        errorMessage: 'You do not have permission to view this Jira issue.'
      };
    }

    if (!issueRes.ok) {
      return {
        ok: false,
        errorType: 'jira_error',
        errorMessage: `Jira returned status ${issueRes.status} while loading ${issueKey}.`
      };
    }

    const rawIssue = await issueRes.json();
    const issue = mapJiraIssue(rawIssue);
    const decisions = await getDecisions(projectKey);
    const activeCount = decisions.filter((d) => d.status !== 'archived').length;
    const reviews = await getIssueReviews(projectKey, issueKey);
    const matches = matchDecisionsForIssue(decisions, issue);
    const canManage = await canManageDecisions(projectKey);

    return {
      ok: true,
      projectKey,
      canManage,
      issue,
      decisionsCount: activeCount,
      matches,
      reviews
    };
  } catch (err) {
    return {
      ok: false,
      errorType: 'unexpected_error',
      errorMessage: err.message || 'Unexpected error loading Decision Drift Radar.'
    };
  }
});

resolver.define('createDecision', async ({ payload, context }) => {
  const projectKey = resolveProjectKey(context, payload);
  if (!projectKey) {
    return { ok: false, errorMessage: 'Missing or invalid project context.' };
  }

  if (!(await canManageDecisions(projectKey))) {
    return { ok: false, errorMessage: MANAGE_DENIED_MESSAGE };
  }

  const check = validateDecisionFields({
    title: payload?.title,
    statement: payload?.statement,
    sourceUrl: payload?.sourceUrl
  });
  if (!check.ok) {
    return { ok: false, errorMessage: check.errorMessage };
  }

  const owner = String(payload?.owner || '').trim().slice(0, 100) || (await fetchCurrentUserDisplayName());
  const now = new Date().toISOString();

  const newDecision = {
    id: `dec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    projectKey,
    title: check.title,
    statement: check.statement,
    labels: normalizeLabels(payload?.labels),
    owner,
    sourceUrl: check.sourceUrl,
    status: 'active',
    createdAt: now,
    updatedAt: now
  };

  await saveDecision(projectKey, newDecision);

  return { ok: true, decision: newDecision };
});

resolver.define('updateDecisionStatus', async ({ payload, context }) => {
  const projectKey = resolveProjectKey(context, payload);
  const decisionId = String(payload?.decisionId || '').trim();
  const status = payload?.status;

  if (!projectKey || !isValidId(decisionId) || !['active', 'superseded', 'archived'].includes(status)) {
    return { ok: false, errorMessage: 'Invalid decision update parameters.' };
  }

  if (!(await canManageDecisions(projectKey))) {
    return { ok: false, errorMessage: MANAGE_DENIED_MESSAGE };
  }

  const existing = await getDecision(projectKey, decisionId);
  if (!existing) {
    return { ok: false, errorMessage: 'Decision not found.' };
  }

  await saveDecision(projectKey, { ...existing, status, updatedAt: new Date().toISOString() });
  return { ok: true };
});

resolver.define('updateDecision', async ({ payload, context }) => {
  const projectKey = resolveProjectKey(context, payload);
  const decisionId = String(payload?.decisionId || '').trim();

  if (!projectKey || !isValidId(decisionId)) {
    return { ok: false, errorMessage: 'Project and decision ID are required.' };
  }

  if (!(await canManageDecisions(projectKey))) {
    return { ok: false, errorMessage: MANAGE_DENIED_MESSAGE };
  }

  const check = validateDecisionFields({
    title: payload?.title,
    statement: payload?.statement,
    sourceUrl: payload?.sourceUrl
  });
  if (!check.ok) {
    return { ok: false, errorMessage: check.errorMessage };
  }

  const existing = await getDecision(projectKey, decisionId);
  if (!existing) {
    return { ok: false, errorMessage: 'Decision not found.' };
  }

  await saveDecision(projectKey, {
    ...existing,
    title: check.title,
    statement: check.statement,
    labels: normalizeLabels(payload?.labels),
    sourceUrl: check.sourceUrl,
    updatedAt: new Date().toISOString()
  });
  return { ok: true };
});

resolver.define('submitReview', async ({ payload, context }) => {
  const projectKey = resolveProjectKey(context, payload);
  const issueKey = resolveIssueKey(context, payload);
  const decisionId = String(payload?.decisionId || '').trim();
  const state = payload?.state;
  const note = String(payload?.note || '').trim().slice(0, 500);

  if (!projectKey || !issueKey || !isValidId(decisionId)) {
    return { ok: false, errorMessage: 'Missing project, issue, or decision identifier.' };
  }

  if (!['confirmed', 'dismissed', 'superseded'].includes(state)) {
    return { ok: false, errorMessage: 'Invalid review state.' };
  }

  // Superseding retires the decision for the whole project, not just this issue.
  if (state === 'superseded' && !(await canManageDecisions(projectKey))) {
    return { ok: false, errorMessage: MANAGE_DENIED_MESSAGE };
  }

  const decision = await getDecision(projectKey, decisionId);
  if (!decision) {
    return { ok: false, errorMessage: 'Decision not found.' };
  }

  const reviewer = await fetchCurrentUserDisplayName();
  const review = {
    decisionId,
    issueKey,
    state,
    reviewer,
    reviewedAt: new Date().toISOString(),
    note
  };

  await saveIssueReview(projectKey, issueKey, review);

  if (state === 'superseded') {
    await saveDecision(projectKey, {
      ...decision,
      status: 'superseded',
      updatedAt: new Date().toISOString()
    });
  }

  return { ok: true, review };
});

resolver.define('seedSampleDecisions', async ({ payload, context }) => {
  const projectKey = resolveProjectKey(context, payload);
  if (!projectKey) {
    return { ok: false, errorMessage: 'Missing or invalid project context.' };
  }

  if (!(await canManageDecisions(projectKey))) {
    return { ok: false, errorMessage: MANAGE_DENIED_MESSAGE };
  }

  const owner = await fetchCurrentUserDisplayName();
  const existing = await getDecisions(projectKey);
  const existingIds = new Set(existing.map((d) => d.id));
  const samples = buildSampleDecisions(projectKey, owner).filter((s) => !existingIds.has(s.id));

  await Promise.all(samples.map((s) => saveDecision(projectKey, s)));

  return { ok: true, addedCount: samples.length };
});

resolver.define('getProjectRadarData', async ({ context }) => {
  const projectKey = normalizeProjectKey(context?.extension?.project?.key);
  if (!projectKey) {
    return {
      ok: false,
      errorMessage: 'Could not determine Jira project context.'
    };
  }

  const decisions = await getDecisions(projectKey);
  const canManage = await canManageDecisions(projectKey);
  const jql = `project = "${projectKey}" AND statusCategory != Done ORDER BY updated DESC`;

  let radarItems = [];
  let scanError = '';
  let scannedCount = 0;
  let scanTruncated = false;

  try {
    const rawIssues = [];
    let nextPageToken;
    let denied = false;
    let failedStatus = 0;

    // Page through open issues, up to SCAN_LIMIT, newest first.
    while (rawIssues.length < SCAN_LIMIT) {
      const pageSize = Math.min(SCAN_PAGE_SIZE, SCAN_LIMIT - rawIssues.length);
      const searchRes = await api
        .asUser()
        .requestJira(
          nextPageToken
            ? route`/rest/api/3/search/jql?jql=${jql}&maxResults=${pageSize}&fields=${SCAN_FIELDS}&nextPageToken=${nextPageToken}`
            : route`/rest/api/3/search/jql?jql=${jql}&maxResults=${pageSize}&fields=${SCAN_FIELDS}`
        );

      if (!searchRes.ok) {
        if (searchRes.status === 403) denied = true;
        else failedStatus = searchRes.status;
        break;
      }

      const page = await searchRes.json();
      const issues = Array.isArray(page.issues) ? page.issues : [];
      rawIssues.push(...issues);
      nextPageToken = page.nextPageToken;
      if (!nextPageToken || page.isLast || issues.length === 0) break;
    }

    scannedCount = rawIssues.length;
    scanTruncated = rawIssues.length >= SCAN_LIMIT && Boolean(nextPageToken);

    if (denied) {
      scanError = 'You do not have permission to search issues in this project.';
    } else if (failedStatus && rawIssues.length === 0) {
      scanError = `Could not scan project issues (Jira status ${failedStatus}).`;
    } else if (failedStatus) {
      scanError = `Only part of the project could be scanned (Jira status ${failedStatus}).`;
    }

    const matched = rawIssues
      .map(mapJiraIssue)
      .map((issue) => ({ issue, matches: matchDecisionsForIssue(decisions, issue) }))
      .filter((entry) => entry.matches.length > 0);

    radarItems = await Promise.all(
      matched.map(async ({ issue, matches }) => {
        const reviews = await getIssueReviews(projectKey, issue.key);
        const enrichedMatches = matches.map((m) => ({
          ...m,
          reviewState: reviews[m.decisionId]?.state || 'unreviewed',
          reviewNote: reviews[m.decisionId]?.note || ''
        }));
        return {
          issueKey: issue.key,
          summary: issue.summary,
          statusName: issue.statusName,
          hasConflict: enrichedMatches.some(
            (m) => m.classification === 'possible_conflict' && m.reviewState !== 'dismissed'
          ),
          matches: enrichedMatches
        };
      })
    );

    radarItems.sort((a, b) => Number(b.hasConflict) - Number(a.hasConflict));
  } catch (err) {
    scanError = err.message || 'Failed to scan project issues.';
  }

  return {
    ok: true,
    projectKey,
    canManage,
    decisions,
    radarItems,
    scannedCount,
    scanTruncated,
    scanLimit: SCAN_LIMIT,
    scanError
  };
});

const { checkIssueDrift, listProjectDecisions, recordDecision } = require('./rovo');

exports.handler = resolver.getDefinitions();
exports.checkIssueDrift = checkIssueDrift;
exports.listProjectDecisions = listProjectDecisions;
exports.recordDecision = recordDecision;

const api = require('@forge/api');
const { route } = api;
const { extractAdfText, matchDecisionsForIssue } = require('./matching/engine');
const { getDecisions, saveDecision, getIssueReviews } = require('./storage/store');
const {
  normalizeProjectKey,
  normalizeIssueKey,
  normalizeLabels,
  validateDecisionFields
} = require('./validation');
const { canManageDecisions, MANAGE_DENIED_MESSAGE } = require('./permissions');

const ACCESS_DENIED_MESSAGE =
  'You do not have access to that Jira project, or it does not exist.';

/**
 * Confirms the calling user can see the Jira project before any decision
 * data for it is read or written. App storage is shared across all users,
 * so Jira's own permission check is what keeps projects private.
 */
async function canAccessProject(projectKey) {
  try {
    const res = await api.asUser().requestJira(route`/rest/api/3/project/${projectKey}`);
    return res.ok;
  } catch (_err) {
    return false;
  }
}

/**
 * Rovo action: checks a Jira issue against recorded project decisions.
 */
async function checkIssueDrift(payload) {
  const issueKey = normalizeIssueKey(payload?.issueKey);
  if (!issueKey) {
    return {
      ok: false,
      message: 'Please provide a valid Jira issue key (for example, KAN-1).'
    };
  }

  try {
    const res = await api
      .asUser()
      .requestJira(
        route`/rest/api/3/issue/${issueKey}?fields=summary,description,labels,components,issuetype,status,parent`
      );

    if (res.status === 401 || res.status === 403 || res.status === 404) {
      return {
        ok: false,
        message: 'You do not have access to that Jira issue, or it does not exist.'
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        message: `Could not read Jira issue ${issueKey} (status ${res.status}).`
      };
    }

    const raw = await res.json();
    const fields = raw.fields || {};
    // Use the key Jira returns: a moved issue may now live in another project.
    const projectKey = String(raw.key || issueKey).split('-')[0];
    const issue = {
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

    const decisions = await getDecisions(projectKey);
    const activeDecisions = decisions.filter((d) => d.status !== 'archived');

    if (activeDecisions.length === 0) {
      return {
        ok: true,
        issueKey: issue.key,
        summary: issue.summary,
        projectKey,
        decisionsCount: 0,
        matches: [],
        message: `No active project decisions are recorded for ${projectKey} yet.`
      };
    }

    const rawMatches = matchDecisionsForIssue(activeDecisions, issue);
    const reviews = await getIssueReviews(projectKey, issue.key);
    const matches = rawMatches.map((m) => ({
      ...m,
      reviewState: reviews[m.decisionId]?.state || 'unreviewed',
      reviewedBy: reviews[m.decisionId]?.reviewer || '',
      reviewNote: reviews[m.decisionId]?.note || ''
    }));

    return {
      ok: true,
      issueKey: issue.key,
      summary: issue.summary,
      projectKey,
      decisionsCount: activeDecisions.length,
      matches
    };
  } catch (err) {
    return {
      ok: false,
      message: err.message || `Failed to inspect ${issueKey}.`
    };
  }
}

/**
 * Rovo action: lists active and superseded decisions for a Jira project.
 */
async function listProjectDecisions(payload) {
  const projectKey = normalizeProjectKey(payload?.projectKey);
  if (!projectKey) {
    return {
      ok: false,
      message: 'Please provide a valid Jira project key (for example, KAN).'
    };
  }

  if (!(await canAccessProject(projectKey))) {
    return { ok: false, message: ACCESS_DENIED_MESSAGE };
  }

  const decisions = await getDecisions(projectKey);
  const visible = decisions.filter((d) => d.status !== 'archived');
  return {
    ok: true,
    projectKey,
    total: visible.length,
    decisions: visible
  };
}

/**
 * Rovo action: records a new project decision.
 */
async function recordDecision(payload) {
  const projectKey = normalizeProjectKey(payload?.projectKey);
  if (!projectKey) {
    return {
      ok: false,
      message: 'A valid Jira projectKey (for example, KAN) is required.'
    };
  }

  const check = validateDecisionFields({
    title: payload?.title,
    statement: payload?.statement,
    sourceUrl: payload?.sourceUrl
  });
  if (!check.ok) {
    return {
      ok: false,
      message: check.errorMessage
    };
  }

  if (!(await canAccessProject(projectKey))) {
    return { ok: false, message: ACCESS_DENIED_MESSAGE };
  }

  if (!(await canManageDecisions(projectKey))) {
    return { ok: false, message: MANAGE_DENIED_MESSAGE };
  }

  let owner = 'Rovo Assistant';
  try {
    const res = await api.asUser().requestJira(route`/rest/api/3/myself`);
    if (res.ok) {
      const user = await res.json();
      if (user?.displayName) owner = `${user.displayName} (via Rovo)`;
    }
  } catch (_err) {
    // fallback to Rovo Assistant
  }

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

  return {
    ok: true,
    decision: newDecision
  };
}

module.exports = {
  checkIssueDrift,
  listProjectDecisions,
  recordDecision
};

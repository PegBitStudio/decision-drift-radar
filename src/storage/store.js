const api = require('@forge/api');

const { storage } = api;

// Each decision and each review lives under its own key, so two people saving
// different decisions (or reviewing different matches) never overwrite each other.
const decisionPrefix = (projectKey) => `decision:${projectKey}:`;
const reviewPrefix = (projectKey, issueKey) => `review:${projectKey}:${issueKey}:`;

// Older versions stored one list per project and one map per issue.
const legacyDecisionsKey = (projectKey) => `decisions:${projectKey}`;
const legacyReviewsKey = (projectKey, issueKey) => `reviews:${projectKey}:${issueKey}`;

const ID_PATTERN = /^[A-Za-z0-9._-]{1,100}$/;

function isValidId(id) {
  return typeof id === 'string' && ID_PATTERN.test(id);
}

async function queryByPrefix(prefix) {
  const values = [];
  let cursor;
  do {
    let q = storage.query().where('key', api.startsWith(prefix)).limit(100);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany();
    for (const item of page?.results || []) values.push(item.value);
    cursor = page?.nextCursor;
  } while (cursor);
  return values;
}

async function migrateLegacyDecisions(projectKey) {
  const legacy = await storage.get(legacyDecisionsKey(projectKey));
  if (legacy === undefined || legacy === null) return;
  if (Array.isArray(legacy)) {
    await Promise.all(
      legacy
        .filter((d) => d && isValidId(d.id))
        .map((d) => storage.set(decisionPrefix(projectKey) + d.id, d))
    );
  }
  await storage.delete(legacyDecisionsKey(projectKey));
}

async function migrateLegacyReviews(projectKey, issueKey) {
  const legacy = await storage.get(legacyReviewsKey(projectKey, issueKey));
  if (legacy === undefined || legacy === null) return;
  if (typeof legacy === 'object') {
    await Promise.all(
      Object.values(legacy)
        .filter((r) => r && isValidId(r.decisionId))
        .map((r) => storage.set(reviewPrefix(projectKey, issueKey) + r.decisionId, r))
    );
  }
  await storage.delete(legacyReviewsKey(projectKey, issueKey));
}

/** All decisions for a project, newest first. */
async function getDecisions(projectKey) {
  if (!projectKey) return [];
  await migrateLegacyDecisions(projectKey);
  const decisions = await queryByPrefix(decisionPrefix(projectKey));
  return decisions.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

async function getDecision(projectKey, decisionId) {
  if (!projectKey || !isValidId(decisionId)) return null;
  await migrateLegacyDecisions(projectKey);
  return (await storage.get(decisionPrefix(projectKey) + decisionId)) || null;
}

async function saveDecision(projectKey, decision) {
  if (!projectKey || !decision || !isValidId(decision.id)) {
    throw new Error('Invalid decision.');
  }
  // Move old data first so it can never overwrite this newer write later.
  await migrateLegacyDecisions(projectKey);
  await storage.set(decisionPrefix(projectKey) + decision.id, decision);
}

/** Reviews for one issue, as a map of decisionId -> review. */
async function getIssueReviews(projectKey, issueKey) {
  if (!projectKey || !issueKey) return {};
  await migrateLegacyReviews(projectKey, issueKey);
  const reviews = await queryByPrefix(reviewPrefix(projectKey, issueKey));
  return Object.fromEntries(reviews.filter((r) => r?.decisionId).map((r) => [r.decisionId, r]));
}

async function saveIssueReview(projectKey, issueKey, review) {
  if (!projectKey || !issueKey || !review || !isValidId(review.decisionId)) {
    throw new Error('Invalid review.');
  }
  // Move old data first so it can never overwrite this newer write later.
  await migrateLegacyReviews(projectKey, issueKey);
  await storage.set(reviewPrefix(projectKey, issueKey) + review.decisionId, review);
}

module.exports = {
  isValidId,
  getDecisions,
  getDecision,
  saveDecision,
  getIssueReviews,
  saveIssueReview
};

const PROJECT_KEY_RE = /^[A-Z][A-Z0-9_]{0,19}$/;
const ISSUE_KEY_RE = /^[A-Z][A-Z0-9_]{0,19}-\d+$/;

function normalizeProjectKey(raw) {
  const key = String(raw || '').trim().toUpperCase();
  return PROJECT_KEY_RE.test(key) ? key : '';
}

function normalizeIssueKey(raw) {
  const key = String(raw || '').trim().toUpperCase();
  return ISSUE_KEY_RE.test(key) ? key : '';
}

function normalizeLabels(input) {
  const rawList = Array.isArray(input)
    ? input
    : typeof input === 'string'
      ? input.split(',')
      : [];

  const seen = new Set();
  const result = [];
  for (const item of rawList) {
    const clean = String(item || '').trim().slice(0, 40);
    if (!clean) continue;
    const lower = clean.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    result.push(clean);
    if (result.length >= 15) break;
  }
  return result;
}

function validateSourceUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return { ok: true, value: '' };
  if (trimmed.length > 500) {
    return { ok: false, errorMessage: 'Source URL must be 500 characters or fewer.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { ok: false, errorMessage: 'Source URL must start with https:// or http://.' };
    }
    return { ok: true, value: parsed.toString() };
  } catch (_err) {
    return { ok: false, errorMessage: 'Source URL must be a valid https:// or http:// link.' };
  }
}

function validateDecisionFields({ title, statement, sourceUrl }) {
  const cleanTitle = String(title || '').trim();
  const cleanStatement = String(statement || '').trim();

  if (!cleanTitle || !cleanStatement) {
    return { ok: false, errorMessage: 'Title and decision statement are required.' };
  }
  if (cleanTitle.length > 200) {
    return { ok: false, errorMessage: 'Decision title must be 200 characters or fewer.' };
  }
  if (cleanStatement.length > 2000) {
    return { ok: false, errorMessage: 'Decision statement must be 2,000 characters or fewer.' };
  }

  const urlCheck = validateSourceUrl(sourceUrl);
  if (!urlCheck.ok) {
    return urlCheck;
  }

  return {
    ok: true,
    title: cleanTitle,
    statement: cleanStatement,
    sourceUrl: urlCheck.value
  };
}

module.exports = {
  normalizeProjectKey,
  normalizeIssueKey,
  normalizeLabels,
  validateSourceUrl,
  validateDecisionFields
};

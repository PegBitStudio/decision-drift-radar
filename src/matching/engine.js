const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'by', 'can',
  'could', 'did', 'do', 'does', 'for', 'from', 'had', 'has', 'have', 'how',
  'if', 'in', 'into', 'is', 'it', 'its', 'may', 'might', 'more', 'most',
  'must', 'new', 'of', 'on', 'only', 'or', 'our', 'out', 'over', 'should',
  'so', 'some', 'such', 'than', 'that', 'the', 'their', 'them', 'then',
  'there', 'these', 'they', 'this', 'those', 'to', 'up', 'was', 'we',
  'were', 'what', 'when', 'where', 'which', 'while', 'who', 'will', 'with',
  'would', 'you', 'your', 'issue', 'ticket', 'task', 'story', 'project',
  'team', 'work', 'decision', 'decided', 'using', 'via'
]);

const SHORT_ALLOWED_TERMS = new Set(['ai', 'db', 'ui', 'ux', 'v1', 'v2', 'v3', 'ci', 'cd', 'qa', 'ip', 'id', 's3']);

const RESTRICTIVE_CUES = [
  'do not', 'don\'t', 'exclude', 'excluded', 'excluding', 'avoid', 'never',
  'forbid', 'forbidden', 'prohibit', 'prohibited', 'deprecate', 'deprecated',
  'remove', 'removing', 'disable', 'disabled', 'block', 'blocked', 'reject',
  'rejected', 'without', 'defer', 'deferred', 'postpone', 'postponed', 'ban'
];

const AFFIRMATIVE_CUES = [
  'implement', 'implementing', 'add', 'adding', 'enable', 'enabling',
  'build', 'building', 'create', 'creating', 'introduce', 'introducing',
  'support', 'supporting', 'migrate', 'migrating', 'adopt', 'adopting',
  'ship', 'shipping', 'allow', 'allowing', 'require', 'requiring', 'expose'
];

const COMPETING_PAIRS = [
  ['rest', 'graphql'],
  ['postgres', 'mongodb'],
  ['postgresql', 'mysql'],
  ['client-side', 'server-side'],
  ['synchronous', 'asynchronous'],
  ['sync', 'async'],
  ['monolith', 'microservice'],
  ['polling', 'webhook'],
  ['oauth', 'api-key']
];

/**
 * Recursively extracts plain text from Jira Atlassian Document Format (ADF) or strings.
 */
function extractAdfText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) {
    return node.map(extractAdfText).filter(Boolean).join(' ');
  }
  if (typeof node === 'object') {
    const parts = [];
    if (typeof node.text === 'string') {
      parts.push(node.text);
    }
    if (Array.isArray(node.content)) {
      parts.push(extractAdfText(node.content));
    }
    return parts.filter(Boolean).join(' ');
  }
  return '';
}

function normalizeToken(token) {
  let t = token.toLowerCase().trim();
  if (t.length > 4 && t.endsWith('ing')) {
    t = t.slice(0, -3);
  } else if (t.length > 4 && t.endsWith('ed')) {
    t = t.slice(0, -2);
  } else if (t.length > 4 && t.endsWith('ies')) {
    t = `${t.slice(0, -3)}y`;
  } else if (t.length > 3 && t.endsWith('s') && !t.endsWith('ss')) {
    t = t.slice(0, -1);
  }
  return t;
}

function tokenize(text) {
  if (!text || typeof text !== 'string') return [];
  const raw = text
    .toLowerCase()
    .replace(/[^a-z0-9\-_]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const tokens = [];
  for (const word of raw) {
    if (STOP_WORDS.has(word)) continue;
    if (word.length < 3 && !SHORT_ALLOWED_TERMS.has(word)) continue;
    tokens.push(word);
  }
  return tokens;
}

function uniqueNormalizedMap(tokens) {
  const map = new Map();
  for (const raw of tokens) {
    const norm = normalizeToken(raw);
    if (!map.has(norm)) {
      map.set(norm, raw);
    }
  }
  return map;
}

function findMatchingCues(text, cues) {
  const lower = (text || '').toLowerCase();
  const found = [];
  for (const cue of cues) {
    const escaped = cue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(lower)) {
      found.push(cue);
    }
  }
  return found;
}

const CUE_TOKEN_SET = new Set(
  [...RESTRICTIVE_CUES, ...AFFIRMATIVE_CUES]
    .flatMap((c) => c.toLowerCase().split(/\s+/))
    .map((w) => normalizeToken(w))
);

function splitIntoClauses(text) {
  if (!text || typeof text !== 'string') return [];
  return text
    .split(/[.;!?\n]+|\b(?:but|while|whereas|however|instead of)\b/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

function topicNormsForClause(clause) {
  const norms = new Set();
  for (const tok of tokenize(clause)) {
    const norm = normalizeToken(tok);
    if (!CUE_TOKEN_SET.has(norm)) {
      norms.add(norm);
    }
  }
  return norms;
}

function clausesShareTopic(clauseA, clauseB) {
  const normsA = topicNormsForClause(clauseA);
  const normsB = topicNormsForClause(clauseB);
  for (const n of normsA) {
    if (normsB.has(n)) return true;
  }
  return false;
}

function detectConflictSignals(decisionText, issueText) {
  const signals = [];
  const decisionClauses = splitIntoClauses(decisionText);
  const issueClauses = splitIntoClauses(issueText);

  let directiveSignal = null;

  for (const dClause of decisionClauses) {
    const dRes = findMatchingCues(dClause, RESTRICTIVE_CUES);
    const dAff = findMatchingCues(dClause, AFFIRMATIVE_CUES);
    if (dRes.length === 0 && dAff.length === 0) continue;

    for (const iClause of issueClauses) {
      if (!clausesShareTopic(dClause, iClause)) continue;

      const iAff = findMatchingCues(iClause, AFFIRMATIVE_CUES);
      const iRes = findMatchingCues(iClause, RESTRICTIVE_CUES);

      if (dRes.length > 0 && iAff.length > 0) {
        directiveSignal = `Decision uses restrictive language ("${dRes[0]}") while issue proposes action ("${iAff[0]}") on overlapping topics.`;
        break;
      }
      if (dAff.length > 0 && iRes.length > 0) {
        directiveSignal = `Decision uses affirmative language ("${dAff[0]}") while issue uses restrictive language ("${iRes[0]}") on overlapping topics.`;
        break;
      }
    }
    if (directiveSignal) break;
  }

  if (directiveSignal) {
    signals.push(directiveSignal);
  }

  const dLower = decisionText.toLowerCase();
  const iLower = issueText.toLowerCase();

  for (const [termA, termB] of COMPETING_PAIRS) {
    const dHasA = new RegExp(`\\b${termA}\\b`, 'i').test(dLower);
    const dHasB = new RegExp(`\\b${termB}\\b`, 'i').test(dLower);
    const iHasA = new RegExp(`\\b${termA}\\b`, 'i').test(iLower);
    const iHasB = new RegExp(`\\b${termB}\\b`, 'i').test(iLower);

    if ((dHasA && !dHasB && iHasB && !iHasA) || (dHasB && !dHasA && iHasA && !iHasB)) {
      const decTerm = dHasA ? termA : termB;
      const issTerm = iHasA ? termA : termB;
      signals.push(
        `Decision references "${decTerm}" while issue references competing approach "${issTerm}".`
      );
    }
  }

  return signals;
}

/**
 * Evaluates a single decision against a Jira issue.
 * Returns null if below the relevance threshold, or a structured match object with evidence.
 */
function evaluateDecisionAgainstIssue(decision, issue) {
  if (!decision || !issue) return null;
  if (decision.status === 'archived') return null;

  const decisionLabels = Array.isArray(decision.labels)
    ? decision.labels.map((l) => String(l).trim().toLowerCase()).filter(Boolean)
    : [];
  const issueLabels = [
    ...(Array.isArray(issue.labels) ? issue.labels : []),
    ...(Array.isArray(issue.components) ? issue.components : [])
  ]
    .map((l) => String(l).trim().toLowerCase())
    .filter(Boolean);

  const issueLabelSet = new Set(issueLabels);
  const matchedLabels = decisionLabels.filter((l) => issueLabelSet.has(l));

  const decisionFullText = `${decision.title || ''} ${decision.statement || ''}`.trim();
  const issueDescription = typeof issue.description === 'string'
    ? issue.description
    : extractAdfText(issue.description);
  const parentContext = issue.parentSummary ? ` ${issue.parentSummary}` : '';
  const issueFullText = `${issue.summary || ''} ${issueDescription}${parentContext}`.trim();

  const decisionMap = uniqueNormalizedMap(tokenize(decisionFullText));
  const issueMap = uniqueNormalizedMap(tokenize(issueFullText));

  const matchedTerms = [];
  for (const [norm, displayWord] of decisionMap.entries()) {
    if (issueMap.has(norm)) {
      matchedTerms.push(displayWord);
    }
  }

  const titleMap = uniqueNormalizedMap(tokenize(decision.title || ''));
  const summaryMap = uniqueNormalizedMap(tokenize(issue.summary || ''));
  let titleSummaryHits = 0;
  for (const norm of titleMap.keys()) {
    if (summaryMap.has(norm)) titleSummaryHits += 1;
  }

  let score = 0;
  score += Math.min(matchedLabels.length * 30, 50);
  score += Math.min(matchedTerms.length * 10, 40);
  score += Math.min(titleSummaryHits * 10, 20);
  score = Math.min(score, 100);

  const isRelevant = matchedLabels.length > 0 || matchedTerms.length >= 2;
  if (!isRelevant) return null;

  const conflictSignals = decision.status === 'superseded'
    ? []
    : detectConflictSignals(decisionFullText, issueFullText);

  const classification = conflictSignals.length > 0 ? 'possible_conflict' : 'relevant';

  const evidenceParts = [];
  if (matchedLabels.length > 0) {
    evidenceParts.push(`Shared labels: ${matchedLabels.join(', ')}`);
  }
  if (matchedTerms.length > 0) {
    evidenceParts.push(`Shared terms: ${matchedTerms.slice(0, 6).join(', ')}`);
  }

  const explanation = classification === 'possible_conflict'
    ? `Possible conflict — ${conflictSignals[0]} (${evidenceParts.join('; ')}). Please review before proceeding.`
    : `Relevant project decision (${evidenceParts.join('; ')}).`;

  return {
    decisionId: decision.id,
    decisionTitle: decision.title,
    decisionStatement: decision.statement,
    decisionStatus: decision.status || 'active',
    decisionOwner: decision.owner || 'Project Lead',
    decisionSourceUrl: decision.sourceUrl || '',
    classification,
    score,
    matchedLabels,
    matchedTerms: matchedTerms.slice(0, 8),
    conflictSignals,
    explanation
  };
}

/**
 * Ranks all matching decisions for a Jira issue:
 * possible conflicts first, then relevant decisions, ordered by score descending.
 */
function matchDecisionsForIssue(decisions, issue) {
  if (!Array.isArray(decisions) || !issue) return [];

  const matches = [];
  for (const decision of decisions) {
    const result = evaluateDecisionAgainstIssue(decision, issue);
    if (result) {
      matches.push(result);
    }
  }

  return matches.sort((a, b) => {
    if (a.classification !== b.classification) {
      return a.classification === 'possible_conflict' ? -1 : 1;
    }
    return b.score - a.score;
  });
}

module.exports = {
  extractAdfText,
  tokenize,
  evaluateDecisionAgainstIssue,
  matchDecisionsForIssue
};

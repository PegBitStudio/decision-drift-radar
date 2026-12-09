# Product and MVP

## Product description

Decision Drift Radar is a Jira Forge app that associates project decisions with active issues and surfaces candidate conflicts in the issue view. A teammate reviews the evidence and records the outcome.

## Core workflow

1. A project lead records a decision: title, statement, date, owner, optional labels, and source URL.
2. A user opens a Jira issue.
3. The app retrieves decisions for that project and compares them with issue summary, description, labels, and optionally selected fields.
4. The panel shows relevant decisions with a plain explanation of the match. If signals suggest opposing direction, it marks the item as a **possible conflict**.
5. A user reviews linked evidence and chooses **Confirm conflict**, **Dismiss**, or **Mark decision superseded**.
6. The app retains review status and reviewer/time metadata.

## MVP scope

### Include

- One Jira Cloud project per installation for the demo.
- Jira issue panel as the main experience.
- Create, list, edit, and archive project decisions.
- Transparent matching based on project, labels, and shared terms in decision text and issue summary/description.
- Explainable results: show the decision, issue fields that matched, and a short reason.
- Human review actions and stored review status.
- Empty, loading, error, and permission-denied states.
- A small realistic demo dataset.

### Exclude from MVP

- Automatic crawling/indexing of all Confluence pages.
- Monitoring every Jira project in the background.
- Cross-tenant data or a separately hosted backend.
- Automatic edits to Jira issues or decisions.
- Treating semantic similarity alone as proof of contradiction.
- Teamwork Graph, Rovo agent, or Marketplace bonus work until the core submission works.

## User stories

- As a project lead, I can record a decision so that it remains visible during implementation.
- As an issue owner, I can see project decisions relevant to the issue I am viewing.
- As a reviewer, I can inspect source evidence behind a possible conflict.
- As a teammate, I can dismiss a false positive or confirm a real conflict, leaving a useful review trail.
- As a new project member, I can follow links to the underlying decision and issue to understand context.

## Acceptance criteria

- A decision can be created and remains available after navigating away and back.
- The panel uses current Jira issue/project context rather than a hardcoded demo issue.
- Candidate matches show the decision and why it matched.
- A user can distinguish a relevant decision from a possible conflict.
- Review state persists and is visible after reload.
- Missing decisions and inaccessible issue data produce helpful states, not a blank panel.
- The demo includes a true positive and a relevant non-conflict / false-positive case.

## Matching approach

Start with deterministic, explainable scoring:

- Same Jira project is required.
- Shared decision and issue labels are a strong relevance signal.
- Meaningful shared terms in decision title/statement and issue summary/description are supporting signals.
- Opposite-direction phrases (for example, “exclude X” versus “implement X”) can suggest a conflict, never establish a final judgment.

Show the factors. Keep thresholds configurable in code and tune them with sample cases. Avoid broad opaque similarity scoring in the first version.

## Initial data model

**Decision:** `id`, `projectId`, `title`, `statement`, `createdAt`, `updatedAt`, `ownerAccountId` or permitted display name, `labels[]`, `sourceUrl`, `status` (`active` or `superseded`).

**Review:** `id`, `decisionId`, `issueId`, `state` (`candidate`, `confirmed`, `dismissed`), `reasonCodes[]`, `reviewerAccountId`, `reviewedAt`, optional note.

Store only what the workflow needs. Do not copy complete comments or issue histories into app storage.

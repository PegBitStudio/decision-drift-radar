# Decision Drift Radar

An Atlassian Forge app for **Codegeist 2026** (**Apps for Software Teams** + **Best Agents – Rovo**) that helps Jira software teams catch active work drifting from recorded project decisions—with inspectable evidence, a human review trail, and a Rovo Agent.

## Architecture & Modules

- **Jira Issue Panel (`jira:issuePanel` — [issue-panel.jsx](src/frontend/issue-panel.jsx)):** Evaluates the active Jira issue (summary, ADF description, labels, components, and parent Epic summary) against project decisions, surfacing **Possible conflicts** and **Relevant decisions** with matched evidence and review controls (`Confirm conflict`, `Dismiss`, `Supersede decision`, plus reviewer notes).
- **Jira Project Page (`jira:projectPage` — [project-page.jsx](src/frontend/project-page.jsx)):** Project-level **Drift Radar** (JQL scan across open issues) and **Decision Log** (create, edit, supersede, restore, archive, and one-click sample decision seeding).
- **Rovo Agent & Actions (`rovo:agent` + `action` — [rovo.js](src/rovo.js)):** Conversational agent (`Decision Drift Radar Agent`) with `check-issue-drift`, `list-project-decisions`, and `record-decision` actions.
- **Clause-Scoped Matching Engine ([engine.js](src/matching/engine.js)):** Pure, deterministic matching engine with ADF text extraction, normalized term & label scoring, clause-level directive polarity detection, and competing technology pair checks.
- **Validation & Storage ([validation.js](src/validation.js), [store.js](src/storage/store.js), [index.js](src/index.js)):** Project-scoped Forge Storage (`storage:app`) and user-scoped Jira REST reads (`read:jira-work`, `read:jira-user`) with zero external egress (**Runs on Atlassian** eligible).

## Project Documentation

- [Devpost Submission Package](docs/devpost-submission.md): Ready-to-paste Devpost story, judge installation/testing instructions, and 3.5-minute demo video script.
- [Submission Checklist](docs/submission-checklist.md): Pre-submission verification checklist.
- [Competition Brief](docs/competition-brief.md): Codegeist 2026 requirements, categories, and judging criteria.
- [Why Build This](docs/why-build-this.md): Problem statement, target audience, and product principles.
- [Product and MVP](docs/product-and-mvp.md): Core workflow, user stories, and acceptance criteria.
- [Build Plan](docs/build-plan.md): Milestones and risk mitigations.

## Local Verification & Deployment

```powershell
# Run the automated test suite (matching engine, resolvers, Rovo actions, validation, and UI Kit imports)
npm test

# Validate Forge manifest and scopes
forge lint

# Deploy to development and production
forge deploy
forge deploy -e production
```

## Product Guardrail

Decision Drift Radar reports **possible conflicts** with supporting evidence. A human teammate confirms, dismisses, or supersedes every finding—the app never auto-edits Jira issues or presents a similarity match as a proven contradiction.

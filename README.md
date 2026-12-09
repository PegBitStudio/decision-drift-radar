# Decision Drift Radar

An Atlassian Forge app for **Codegeist 2026** (**Apps for Software Teams** + **Best Agents – Rovo**) that helps Jira software teams catch active work drifting from recorded project decisions—with inspectable evidence, a human review trail, and a Rovo Agent.

## Quick Install (Codegeist 2026 Judges)

- **Install Decision Drift Radar on Jira Cloud:** [Install via Atlassian Developer Console](https://developer.atlassian.com/console/install/7c00555b-78ae-45b0-9ab2-dc1f05496cd6?signature=AYABeMK8%2BeJNBuFwmDnkl51Of3EAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB1G7xQ6kndzzTQzL7w7Dn2QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDLu86I5c4FY5x1BXagIBEIA7dkPiEdpmiwRtQ4C5eMJVO6%2BcA2vFMMUPFP4NErlizHLrvkNytv1wng5bI8EnXEp7oJcmuQCjyrDmydkAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGsGdetSOZ9pkgpwB0heb7DAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQM%2F7Sc4PxZEzyXkalGAgEQgDtwC8cTUVEzEbjlu4qkc6dMrZhQ5ujBx6ZProvD9V4zKuGN37e2BIZBo%2BBcP4mnFZU59NbAlShwsjlwzwAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEASeYYqVohSyGTtB%2FAFkREIwAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwnEJE%2FJ4JsOav5bnICARCAO%2F%2Ff4ERD4z0EnjqAhpQVgo5Vte44ryGQHeR7982hjgO2T1RApY0CYPEF%2FPNtvQuru2BOQGPpTuNR9j0qAgAAAAAMAAAQAAAAAAAAAAAAAAAAADgGlpHD9zOP3p3quPv70Fj%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLRIKsivfYU%2FtdcDLrxpWHG7mhlw9s5ch2kWlP2LX%2FmpxKLLsRCVxvOVOGKRUcw236JCOZ3UV8IMAwheww5%2BYpmrvw%3D&product=jira)
- **Privacy Policy:** [docs/privacy-policy.md](docs/privacy-policy.md)

## Architecture & Modules

- **Jira Issue Panel (`jira:issuePanel` — [issue-panel.jsx](src/frontend/issue-panel.jsx)):** Evaluates the active Jira issue (summary, ADF description, labels, components, and parent Epic summary) against project decisions, surfacing **Possible conflicts** and **Relevant decisions** with matched evidence and review controls (`Confirm conflict` and `Dismiss` for anyone who can see the issue; `Supersede for whole project` for project admins; plus reviewer notes).
- **Jira Project Page (`jira:projectPage` — [project-page.jsx](src/frontend/project-page.jsx)):** Project-level **Drift Radar** (JQL scan of up to the 100 most recently updated open issues) and **Decision Log** (create, edit, supersede, restore, archive, and one-click sample decision seeding — project admins only).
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

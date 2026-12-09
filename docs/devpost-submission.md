# Codegeist 2026 — Devpost Submission Package

Use this document to complete your Devpost form, generate your judge installation link, and record your under-5-minute demo video.

---

## 1. Basic Info

- **Project Name:** Decision Drift Radar
- **Elevator Pitch / Tagline:** Catch Jira work drifting from recorded project decisions—with inspectable evidence, human review, and a Rovo Agent.
- **Main Category:** Apps for Software Teams
- **Bonus Category:** Best Agents – Rovo / Assignable agents
- **Runs on Atlassian Eligible:** Yes (zero external egress; 100% Forge-hosted compute and storage).
- **Source Code Repository:** https://github.com/PegBitStudio/decision-drift-radar
- **Privacy Policy URL:** https://github.com/PegBitStudio/decision-drift-radar/blob/main/docs/privacy-policy.md
- **Production Judge Installation Link:** https://developer.atlassian.com/console/install/7c00555b-78ae-45b0-9ab2-dc1f05496cd6?signature=AYABeGv2xBXf7dhGsGzpB0WnGwMAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB8xjoJ3OS1%2FL3xKhQiDJtMAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDOlNbfaTqs7fTn5UngIBEIA7FMhWL9NjeCuAwWX0RS79ozCIRe9Kh2uMl9CKO7d6EYZVHauwwuz7fHPzjItbIHJD2gVpwZH5szI3hN0AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHSoFzRT2lXu8gksx1fGz4CAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMyCnwGEeyz2RVyfO9AgEQgDtf92k4SYPDFNeVKlzvr3qx6WuLR%2BPRlXpyqOsr8PnEr7jKLvPjmrrRX7HLrOFLo0KG0Znb%2F9vGshNFHwAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAZYdX44icBuGCwtW%2Bb7%2FD9QAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyPWi66TyD8QMdfp4UCARCAOznLikRzBe5jbnHBpNW2%2B8WZDQUfzfl2uiYOgarF9G4yoLOL%2Bf2VKFjaYrIrN4JaunQ5mDwz85zo7O8bAgAAAAAMAAAQAAAAAAAAAAAAAAAAAKTwJc81i4ygAT6654zDrab%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJTxTQiT%2FlM7gx9jChHPxBSC6AodHSgTIPjRL365czFCwBSEO%2BXkf%2Foks2q5MKCB9MCtv6cMRZfoOrP4s18sfTRdl4%3D&product=jira

---

## 2. Built With (Devpost Tags)

`atlassian-forge`, `jira`, `rovo`, `forge-ui-kit`, `forge-storage`, `react`, `nodejs`, `javascript`

---

## 3. Project Story (Copy-Paste into Devpost Description)

### Inspiration
Software teams make critical architectural and product decisions in planning meetings, ADRs, and issue threads—such as *"Exclude public GraphQL in v1"* or *"Keep billing transactional records in Postgres."* Weeks later, someone picks up a Jira ticket or creates a child task under a new epic that quietly heads in a ruled-out direction. The decision exists, just disconnected from the place where implementation happens. The result is avoidable rework, contradictory PRs, and repeated debates.

We built **Decision Drift Radar** to bring project decisions directly to the point of work in Jira—surfacing candidate conflicts early while keeping a human firmly in charge of the verdict.

### What it does
**Decision Drift Radar** extends Jira and Rovo across three integrated surfaces:

1. **In-Issue Radar (`jira:issuePanel`):**
   - Automatically compares the active Jira issue (summary, ADF description, labels, components, and parent Epic summary) against recorded project decisions.
   - Distinguishes between **Possible conflicts** (opposing directives on shared topics or competing architecture choices) and **Relevant decisions** (helpful context that aligns with the ticket).
   - Displays **inspectable evidence**—exact matched labels, matched terms, and opposing-direction signals—plus a one-click source link.
   - Enables **human-in-the-loop review**: teammates can **Confirm conflict** or **Dismiss** false positives, and project admins can **Supersede for whole project**, each with an optional reviewer note and timestamped audit trail.
   - Includes a one-click **Load sample decisions** action (project admins) so new teams (and hackathon judges) can test the workflow immediately.

2. **Project Command Center (`jira:projectPage`):**
   - **Drift Radar tab:** Scans up to the 100 most recently updated active (non-Done) issues in the project via JQL against active decisions, ranking unreviewed and confirmed conflicts at the top with direct issue links and review statuses.
   - **Decision Log tab:** Full lifecycle management to record, edit, supersede, restore, or archive project decisions.

3. **Conversational Drift Checks (`rovo:agent` + Forge `action`s):**
   - **Decision Drift Radar Agent** lets teammates ask Rovo in natural language to check any issue key for decision drift (`check-issue-drift`), list active project decisions (`list-project-decisions`), or capture a new decision (`record-decision`) without leaving chat.

### How we built it
- **Platform & Runtime:** Built natively on **Atlassian Forge** (`nodejs22.x`) using `@forge/react` (UI Kit), `@forge/bridge`, `@forge/resolver`, and `@forge/api`.
- **Zero External Dependencies (Runs on Atlassian):** All persistence uses project-scoped **Forge Storage** (`storage:app`), and all Jira reads execute as the current user (`api.asUser().requestJira`) with least-privilege read scopes (`read:jira-work`, `read:jira-user`), respecting Jira's permission model. Anyone who can browse a project can see decisions and confirm or dismiss matches; only project admins can add, edit, archive, or supersede decisions, and the Rovo agent only acts on projects the user can see.
- **Clause-Scoped Deterministic Matching Engine:** Rather than passing issue text to an opaque black-box scorer—or falsely flagging every ticket that shares a keyword—we built a pure-function matching engine (`src/matching/engine.js`) that parses Jira ADF documents, normalizes tokens, checks clause-level directive polarity (`exclude`/`avoid` vs `implement`/`add` on shared topic nouns), and detects competing technology pairs (`REST` vs `GraphQL`, `Postgres` vs `MongoDB`, `polling` vs `webhooks`).
- **Automated Verification:** Covered by 34 automated unit, security, permission, storage, and static UI Kit verification tests using Node's built-in test runner (`npm test`), plus live end-to-end verification in Jira Cloud.

### Challenges we ran into
- **Restraint against false positives:** Early whole-document polarity matching could falsely flag an aligned ticket (like *"Add index on Postgres billing table"*) if a decision contained a restrictive word in a separate clause (*"Keep Postgres for billing; avoid introducing MongoDB"*). Splitting text into clauses and requiring shared non-cue topic terms between opposing clauses eliminated those false positives.
- **Bundler & UI Kit nuances:** Forge's bundler wraps CommonJS default exports differently at runtime than raw Node, and `@forge/react` uses strict component casing (`Textfield` vs `TextField`). We added bundler-safe resolver initialization and a static test (`tests/uikit.test.js`) that verifies every JSX import against `@forge/react`'s TypeScript definitions on every `npm test` run.

### Accomplishments that we're proud of
- **Evidence before assertion:** The app never auto-edits Jira issues or claims a similarity match is a proven contradiction. Every flag explains *why* it matched and leaves final judgment to the team.
- **Unified context across Jira UI and Rovo:** Decisions and human review states recorded in the Jira Issue Panel are immediately reflected in the Project Drift Radar and in Rovo Agent responses.
- **Eligible for Runs on Atlassian:** Zero data egress outside Atlassian's cloud.

### What we learned
- Designing AI and context tools around **human review trails** (`confirmed`, `dismissed`, `superseded` + reviewer notes) builds far more trust than automated verdicts.
- Combining fast, deterministic, explainable matching inside Jira views with conversational Rovo actions gives software teams both passive guardrails and on-demand lookup.

### What's next for Decision Drift Radar
- Linking Confluence ADR pages automatically via Teamwork Graph so updates to a Confluence decision page suggest superseding older Jira project decisions.
- Pull-request drift checks in Bitbucket so code reviews also surface linked project decisions.

---

## 4. Judge Installation & Testing Instructions (Paste into Devpost Testing Field)

> **Important:** If you run `forge deploy -e production` again later, remember to click **Generate new link** on https://developer.atlassian.com/console/myapps/7c00555b-78ae-45b0-9ab2-dc1f05496cd6/manage/distribution because Forge ties each signed link to the current production deployment timestamp.

### Ready-to-Paste Instructions for Judges
1. **Install the app:** Open the Production installation link below, select your **Jira Cloud** test site, and grant the requested read/storage scopes (`read:jira-work`, `read:jira-user`, `storage:app`):
   https://developer.atlassian.com/console/install/7c00555b-78ae-45b0-9ab2-dc1f05496cd6?signature=AYABeGv2xBXf7dhGsGzpB0WnGwMAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB8xjoJ3OS1%2FL3xKhQiDJtMAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDOlNbfaTqs7fTn5UngIBEIA7FMhWL9NjeCuAwWX0RS79ozCIRe9Kh2uMl9CKO7d6EYZVHauwwuz7fHPzjItbIHJD2gVpwZH5szI3hN0AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHSoFzRT2lXu8gksx1fGz4CAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMyCnwGEeyz2RVyfO9AgEQgDtf92k4SYPDFNeVKlzvr3qx6WuLR%2BPRlXpyqOsr8PnEr7jKLvPjmrrRX7HLrOFLo0KG0Znb%2F9vGshNFHwAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAZYdX44icBuGCwtW%2Bb7%2FD9QAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyPWi66TyD8QMdfp4UCARCAOznLikRzBe5jbnHBpNW2%2B8WZDQUfzfl2uiYOgarF9G4yoLOL%2Bf2VKFjaYrIrN4JaunQ5mDwz85zo7O8bAgAAAAAMAAAQAAAAAAAAAAAAAAAAAKTwJc81i4ygAT6654zDrab%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJTxTQiT%2FlM7gx9jChHPxBSC6AodHSgTIPjRL365czFCwBSEO%2BXkf%2Foks2q5MKCB9MCtv6cMRZfoOrP4s18sfTRdl4%3D&product=jira
2. **Seed sample decisions in 1 click:**
   - Open any Jira software project and click **Decision Drift Radar** in the project header/navigation (or open any Jira issue and click the **Decision Drift Radar** panel button).
   - Click **Load sample decisions** to add 3 realistic architecture decisions to that project. (Adding or changing decisions needs project admin rights; the site admin who installs the app has them.)
3. **Test a Possible Conflict + Human Review:**
   - Create or open a Jira issue in that project with Summary: `Implement public GraphQL endpoint for v1` and Label: `api`.
   - Open **Decision Drift Radar** on the issue → observe `Possible conflict` with matched labels, terms, and opposing-direction evidence.
   - Enter an optional review note and click **Confirm conflict** (reload to verify persistence).
4. **Test a Relevant Non-Conflict (Restraint):**
   - Create or open an issue with Summary: `Add idempotency key header to webhook delivery worker` and Label: `webhooks`.
   - Open **Decision Drift Radar** → observe `Relevant decision` without a false conflict alert.
5. **Test Project Drift Radar & Rovo Agent:**
   - Open **Decision Drift Radar** from the project navigation to view all scanned open issues on the **Drift Radar** tab and manage decisions on the **Decision Log** tab.
   - Open **Rovo Chat**, select **Decision Drift Radar Agent**, and ask: `Check if <YOUR-ISSUE-KEY> conflicts with any project decisions`.

---

## 5. 3.5-Minute Demo Video Script (Under 5-Minute Limit)

> **Film on your Rovo-enabled Production demo site:** `https://one-atlas-ykyu.atlassian.net/jira/software/projects/DEMO` (`DEMO-1` and the 3 sample decisions are already set up in **Production** with **Ask Rovo** enabled—create one aligned ticket `DEMO-2` titled `Add idempotency key header to webhook delivery worker` with label `webhooks` right before recording).

- **0:00 – 0:35 | Problem & Audience:**
  - Show your `Decision Drift Demo` (`DEMO`) Jira board on `https://one-atlas-ykyu.atlassian.net`. Explain how important team decisions (*"No public GraphQL in v1"*, *"Keep billing in Postgres"*) get buried in old docs while new tickets quietly drift—causing rework. Introduce **Decision Drift Radar** for Jira software teams.
- **0:35 – 1:15 | Decision Log & Project Drift Radar:**
  - Open **Decision Drift Radar** in the `DEMO` project navigation.
  - Show the **Decision Log** tab (the 3 recorded architecture decisions, inline editing, status controls, and **Load sample decisions** onboarding).
  - Switch to the **Drift Radar** tab showing active project issues ranked by conflict risk.
- **1:15 – 2:10 | In-Issue Conflict Detection & Human Review (`DEMO-1`):**
  - Click into `DEMO-1` (*"Implement public GraphQL endpoint for v1"*).
  - Highlight the **Possible conflict** lozenge and the **Evidence** box (shared label `api`, shared terms, and opposing `"exclude"` vs `"implement"` signal).
  - Emphasize the guardrail: the app presents evidence, not an automated verdict. Add a short review note and click **Confirm conflict** (or show how **Dismiss** clears false positives).
- **2:10 – 2:45 | Restraint on Aligned Work (`DEMO-2`):**
  - Open `DEMO-2` (*"Add idempotency key header to webhook delivery worker"*, label `webhooks`).
  - Show that Decision Drift Radar surfaces the webhook decision as **Relevant decision** context *without* raising a false conflict alarm.
- **2:45 – 3:25 | Rovo Agent Integration & Wrap-Up:**
  - Click **Ask Rovo** in the top navigation bar, select **Decision Drift Radar Agent**, and ask: `Check if DEMO-1 conflicts with any project decisions` and `List active project decisions for DEMO`.
  - Close with why it helps software teams build with context and ship with confidence on Atlassian Forge (**Runs on Atlassian** eligible, zero external data egress).

# Build Plan

Plan date: December 5, 2026 (WAT). Competition deadline: December 22, 2026, 12:00 p.m. PST / 9:00 p.m. WAT. Seventeen calendar days remain on the plan date.

## Technical direction

- **Platform:** Atlassian Forge.
- **Primary product:** Jira Cloud.
- **Main UI:** `jira:issuePanel`, likely modern UI Kit for the fastest native Jira experience.
- **Context:** issue and project context supplied to the module; Jira REST calls use Forge bridge `requestJira` as the current user unless backend behavior is required.
- **Persistence:** Forge hosted storage. Start with key-value storage for a small demo; move to Custom Entity Store if querying decisions/reviews requires it.
- **Permissions:** request minimum Jira scopes for issue reads and project context; respect the current user's Jira permissions. Avoid write scopes unless needed.
- **Matching:** local deterministic text/label rules initially; no external AI dependency.

References: [Issue panel](https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-issue-panel/), [requestJira](https://developer.atlassian.com/platform/forge/apis-reference/ui-api-bridge/requestJira/), [Forge storage](https://developer.atlassian.com/platform/forge/storage/), [Jira scopes](https://developer.atlassian.com/platform/forge/manifest-reference/scopes-product-jira/).

## Milestones

| Dates (WAT) | Focus | Exit condition |
|---|---|---|
| **Dec 5–6** | Environment and Forge proof | Forge CLI works; app created; issue panel installs on a test Jira site and reads current issue key/project. Go/no-go checkpoint. |
| **Dec 7–9** | Decision capture | Create/list/edit/archive decisions; persistence confirmed; project scope enforced. |
| **Dec 10–12** | Context and matching | Panel loads actual issue fields; relevant decisions are ranked with visible reasons; no hardcoded issue path. |
| **Dec 13–15** | Review workflow | Confirm, dismiss, supersede states persist with reviewer/time; false positives can be dismissed. |
| **Dec 16–17** | Product polish | Useful empty/loading/error states, readable evidence links, coherent visual hierarchy, realistic demo content. |
| **Dec 18–19** | Submission assets | Rehearse workflow, record public YouTube demo under five minutes, prepare install/access instructions and Devpost copy. |
| **Dec 20–21** | Final verification and submission | Test install link in a clean session if possible; check video visibility, rules, category, and submit before deadline. |

## Suggested work sequence

1. Check Node and Forge CLI availability, authenticate, create the Jira app, and install a minimal panel.
2. Prove the panel receives current issue/project context and can fetch needed Jira fields.
3. Define the decision data shape and a small decision management experience.
4. Implement persistence and project filtering.
5. Implement matching as a pure function so sample cases can be tuned independently of UI.
6. Display matches with evidence, source links, and cautious language.
7. Add review state plus useful error and empty states.
8. Create a scripted demo dataset with one true conflict and one relevant non-conflict.
9. Complete installation instructions, video, Devpost description, and submission.

## Risks and responses

| Risk | Response |
|---|---|
| Forge setup or Jira site access consumes the first days | Validate install by Dec 6; resolve account/site access immediately and keep a local matching prototype moving. |
| Issue panel permissions limit who sees its button | Check module behavior with demo user/admin and document required permissions. |
| Jira scopes and user permissions produce 403s | Start with narrow read scopes, handle denied access visibly, and test with intended demo account. |
| False positives undermine trust | Show match reasons, label “possible conflict,” and require human confirmation. |
| Confluence/AI/bonus work expands scope | Keep these out until Jira flow, persistence, and review states work. |
| Demo data is inconsistent | Maintain a setup checklist and fixed test project with explicit issue keys. |
| Recording and submission get left to the end | Reserve Dec 18–21 for demo and submission work. |

## Definition of done

- Forge app is installed and judges have clear access instructions.
- Real Jira issue context appears in the panel.
- A project decision can be created and persisted.
- Relevant decisions and possible conflicts show evidence and source links.
- Reviewer can confirm or dismiss a finding and see it persist.
- Public demo video is under five minutes and demonstrates the workflow end to end.
- Devpost entry is complete and submitted by Dec 22, 9:00 p.m. WAT.

## Stretch goal gate

Only after the core definition of done, investigate Teamwork Graph integration as a bonus. Atlassian documents this API as Preview and recommends curated or persisted queries for new apps. Confirm access, effort, and stable demo behavior before adding it; bonus work must not jeopardize the core deadline.

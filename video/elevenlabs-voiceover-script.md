# ElevenLabs Voiceover Script — Decision Drift Radar (`02:56` Total)

Video file: `video/decision-drift-radar-demo.mp4` (`1920x1080`, `30fps`, `02:56` / `176.0s`).

---

## Option A — Single-Pass Copy-Paste Script (ElevenLabs Text-to-Speech)

> **Recommended ElevenLabs settings:** Standard conversational speed (`1.0x`), Stability `55–65%`, Clarity/Similarity `75%`. The `...` and paragraph breaks below are timed to align with the 6 scenes in `decision-drift-radar-demo.mp4`.

```text
Software teams make critical architecture decisions in planning meetings and design docs — like freezing public GraphQL in v1, or standardizing webhook retries. Weeks later, new Jira tickets quietly drift in a ruled-out direction, causing expensive rework. Decision Drift Radar brings those decisions straight to the point of work.

...

Inside the Jira project page, the Drift Radar tab scans active issues against recorded decisions and ranks candidate conflicts at the top. ... Switching to the Decision Log tab, project admins can load sample decisions in one click, record new decisions with labels and source links, or edit, supersede, and archive existing ones as architecture evolves — giving the entire team one living reference.

...

Let's open DEMO-1, a ticket proposing a public GraphQL endpoint for v1. ... Decision Drift Radar flags a Possible conflict with a score of ninety, and shows inspectable evidence: shared API labels, overlapping terms, and opposing directive language — where the decision says exclude, while the ticket says implement. ... Crucially, the app never auto-edits tickets or claims a proven contradiction. A teammate reviews the evidence, adds an architecture exception note, and clicks Confirm conflict — persisting a timestamped human audit trail right on the issue.

...

Restraint matters just as much as detection. On DEMO-2, a ticket adding idempotency keys and exponential backoff to our webhook worker, Decision Drift Radar surfaces the matching webhook policy as a Relevant decision — giving the developer helpful context without raising a false conflict alarm.

...

Decision Drift Radar also extends into Atlassian Rovo. Opening Ask Rovo and selecting the Decision Drift Radar Agent, anyone can ask whether DEMO-1 conflicts with project decisions. ... The agent invokes our Forge action, reports the GraphQL conflict alongside the team's confirmed review note, and reminds the user that humans own the final call. ... Teammates can also ask Rovo to list active decisions for DEMO — or record a brand-new decision directly from chat.

...

Back on the project Drift Radar, refreshing the scan shows every issue's latest review status in one view. Built one hundred percent natively on Atlassian Forge with zero external egress, Decision Drift Radar helps teams build with context and ship with confidence.
```

---

## Option B — Scene-by-Scene Timestamped Breakdown (ElevenLabs Studio / Video Editor)

| Timestamp | Duration | On-Screen Action | Voiceover Line |
|---|---|---|---|
| **`00:00 – 00:20`** | `20s` | `DEMO` Kanban Board showing `DEMO-1`, `DEMO-2`, and project nav | *"Software teams make critical architecture decisions in planning meetings and design docs—like freezing public GraphQL in v1, or standardizing webhook retries. Weeks later, new Jira tickets quietly drift in a ruled-out direction, causing expensive rework. Decision Drift Radar brings those decisions straight to the point of work."* |
| **`00:20 – 00:52`** | `32s` | Project Page: `Drift Radar` tab → `Decision Log 3` scroll → inline `Edit` preview | *"Inside the Jira project page, the Drift Radar tab scans active issues against recorded decisions and ranks candidate conflicts at the top. Switching to the Decision Log tab, project admins can load sample decisions in one click, record new decisions with labels and source links, or edit, supersede, and archive existing ones as architecture evolves—giving the entire team one living reference."* |
| **`00:52 – 01:36`** | `44s` | `DEMO-1` Issue Panel: `Possible conflict` + `Evidence` (`00:52–01:17`) → typing note (`01:17–01:21`) → `Confirmed conflict` (`01:21–01:36`) | *"Let's open DEMO-1, a ticket proposing a public GraphQL endpoint for v1. Decision Drift Radar flags a Possible conflict with a score of ninety, and shows inspectable evidence: shared API labels, overlapping terms, and opposing directive language—where the decision says exclude, while the ticket says implement. Crucially, the app never auto-edits tickets or claims a proven contradiction. A teammate reviews the evidence, adds an architecture exception note, and clicks Confirm conflict—persisting a timestamped human audit trail right on the issue."* |
| **`01:36 – 02:00`** | `24s` | `DEMO-2` Issue Panel: `Relevant decision · Score: 90` (no false conflict) | *"Restraint matters just as much as detection. On DEMO-2, a ticket adding idempotency keys and exponential backoff to our webhook worker, Decision Drift Radar surfaces the matching webhook policy as a Relevant decision—giving the developer helpful context without raising a false conflict alarm."* |
| **`02:00 – 02:40`** | `40s` | `Ask Rovo` → `Decision Drift Radar Agent`: `Check if DEMO-1 conflicts...` + `List active project decisions for DEMO` | *"Decision Drift Radar also extends into Atlassian Rovo. Opening Ask Rovo and selecting the Decision Drift Radar Agent, anyone can ask whether DEMO-1 conflicts with project decisions. The agent invokes our Forge action, reports the GraphQL conflict alongside the team's confirmed review note, and reminds the user that humans own the final call. Teammates can also ask Rovo to list active decisions for DEMO—or record a brand-new decision directly from chat."* |
| **`02:40 – 02:56`** | `16s` | Project `Drift Radar` `Refresh scan` showing `DEMO-1` (`confirmed` + note) and `DEMO-2` (`Relevant context`) | *"Back on the project Drift Radar, refreshing the scan shows every issue's latest review status in one view. Built one hundred percent natively on Atlassian Forge with zero external egress, Decision Drift Radar helps teams build with context and ship with confidence."* |

---

## How to Merge Your ElevenLabs Audio in 1 Command

Save your downloaded ElevenLabs audio as `video/voiceover.mp3` (or pass its path) and run:

```powershell
.\video\merge-voiceover.ps1
```

Or drop the `.mp3` into `video/` and ask me in chat—I will align and merge it into `video/decision-drift-radar-youtube-final.mp4` for you!

# Why Build Decision Drift Radar

## The problem

Teams make decisions in planning meetings, issue discussions, and project documents. As work changes, those decisions can be hard to find when someone edits or picks up an issue. A Jira ticket can quietly head in a direction the team had already ruled out, or rely on an assumption that has since changed.

The cost is practical: rework, delayed delivery, contradictory implementation, repeated debate, and reduced confidence in the plan. The information may exist, but is disconnected from the work where a teammate needs it.

## Who it is for

The first audience is software teams using Jira that have active project decisions worth preserving: product and engineering leads, issue owners, reviewers, and teammates joining an ongoing project.

## Why this is worth building

1. **It acts at the point of work.** A Jira issue panel puts context beside the ticket instead of asking teammates to search many pages and discussions.
2. **It connects decisions to outcomes.** A recorded choice becomes a useful reference during implementation and review.
3. **It can reduce avoidable rework.** Early visibility into a possible mismatch gives the team a chance to correct course while an issue is still in progress.
4. **It makes context inspectable.** The app can show the decision, the Jira issue, and why they were matched. Users can judge the evidence themselves.
5. **It fits the competition brief.** Codegeist asks for Forge apps that use Atlassian context to help teams ship with confidence. This is a focused software-team workflow built into Jira.

## Product thesis

If a team can record important project decisions and see relevant decisions beside Jira work, it can spot possible drift earlier and resolve it with less context hunting.

## How we will know the MVP is useful

In a short demo, a teammate should be able to record a decision, open a related Jira issue and see why that decision is relevant, identify a plausible conflict from visible evidence, then confirm or dismiss the finding.

We should not claim measured reductions in rework without user data. For the hackathon, demonstrate the workflow end to end and explain expected impact honestly.

## Product principles

- **Evidence before assertion:** show the matching decision and issue details.
- **Human review:** matching creates a candidate, not an automated verdict.
- **Source links:** keep original Jira material one click away.
- **Narrow by default:** start with project-level scope and explicit filtering.
- **Useful without AI:** begin with transparent matching rules; add AI only if it improves quality and can be grounded in sources.

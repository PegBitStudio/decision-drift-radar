# Privacy Policy — Decision Drift Radar

**Effective Date:** December 9, 2026  
**Contact:** oluwadamilola.oladunni001@gmail.com

## Overview

Decision Drift Radar is an Atlassian Forge application built for Jira Cloud and Rovo. It helps software teams compare active Jira issues against recorded project decisions and track human review outcomes.

## Data Processing & Storage

- **Hosted 100% on Atlassian Forge (Runs on Atlassian):** All compute and persistence run exclusively inside Atlassian's Forge infrastructure (`storage:app`). Decision Drift Radar has **zero external network egress** and does **not** transmit data to any third-party servers, external databases, or external AI providers.
- **Data Accessed:** With user authorization (`read:jira-work`, `read:jira-user`), the app reads Jira issue fields (summary, description, labels, components, status, parent summary) and the current user's display name at request time to display matching project decisions and attribute reviews. It also asks Jira whether the current user can see a project and whether they administer it, so it only shows decisions to people who can see the project and only lets project admins change them.
- **Data Stored in Forge Storage:** The app stores project-scoped decision records (title, statement, labels, optional source URL, status, timestamps, and creator display name) and issue review records (review state, optional note, timestamp, and reviewer display name) within your Jira site's isolated Forge app storage.

## Data Sharing

We do not sell, export, or share any customer or personal data outside your Atlassian Cloud instance.

## Data Retention & Deletion

Project decisions can be edited or archived at any time within the app's **Decision Log** tab. Uninstalling the Forge app removes access to your Jira site in accordance with Atlassian Forge platform data retention policies.

## Contact

For support or privacy inquiries, contact: `oluwadamilola.oladunni001@gmail.com`.

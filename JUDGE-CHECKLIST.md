# ReadyCheck judge checklist — 11 December 2026

- [ ] Install the judge copy using [INSTALL.md](INSTALL.md) on a Jira Cloud test site and open **ReadyCheck Board**.
- [ ] Check compatibility before setup: **ReadyCheck's hosted browser** (zero infra, 6 free runs) is for static public HTTPS previews and the 1-click Demo Shop; **Your own runner** (GitHub Actions one-shot CI via `runner/own/github-action.yml` or Docker, outbound HTTPS only) is recommended for React/Next.js/Vue SPAs or private networks.
- [ ] Save the demo shop preview (`Use the ReadyCheck demo shop`), pick an existing QA status, and connect ReadyCheck's browser (`Runs left on this Jira site: 6 of 6`).
- [ ] **Ticket A — Fresh fully covered pass with complete step-by-step Replay:** Create a ticket describing the Field Supply filter & clear-filter behaviors, add all 4 checks (`See "3 products".`, `From "3 products", click "Available only", then see "2 products".`, `From "3 products", click "Available only", then no longer see "Camp Mug".`, `From "2 products", click "Clear filter", then see "3 products".`), save, tick both approval and coverage confirmation checkboxes, approve, and run in the configured QA status. Confirm interactive step-by-step Replay screenshots, per-check page diffs, and green **Passed** on both ticket and Board.
- [ ] **Ticket B — Deliberate failure for diagnostic value:** Create a second ticket with a check that intentionally fails on the demo shop (for example `From "3 products", click "Available only", then see "1 product".`), approve, and run. Confirm red **Failed**, exact `Expected` vs `Saw` evidence, Replay frames showing the divergence, and `Fix preview & rerun` on the Board.
- [ ] **Coverage gap mapping & reapproval:** Confirm multi-sentence ticket requirements split into individual behaviors mapped against saved checks (showing specific gaps such as `... — not checked` with one-click `Add check`), and verify approvals without explicit coverage confirmation stay **Coverage unreviewed** rather than green **Passed**.
- [ ] Edit a ticket's Jira description and confirm the approval and result automatically become **Out of date** on both the ticket and the Board.
- [ ] Inspect the Release Board (summary bar with interactive legend, status pills + search/QA/Done/Sprint/Release filters when populated, independent color-coded Checks/Coverage/Approval facts, per-ticket Next action, Export tests with Copy & `.spec.ts` download, and Build ID footer) and administrator Privacy inspector (`0 Needs support review`).
- [ ] Optionally inspect the four Atlassian MCP tools ([MCP-READONLY.md](MCP-READONLY.md)): three read-only plus one suggest-only; none can approve or start a run.
- [ ] Optionally run the offline test suite (`npm test`, `cd hosted && npm test`, `python3 -m unittest discover -s runner/vps -p "test_*.py"`).

## Live status & scope

Hosted runs in ReadyCheck's browser are **enabled** for the Codegeist judging period (until 5 February 2027 01:00 UTC), with **6 free runs per installing Jira site**. Jira approval of exact checks remains mandatory before every run. Hosted browser runs target static public HTTPS previews (with `/readycheck-fixture.json`); dynamic SPAs (React/Next.js/Vue) and private networks use **Your own runner**.

Category: Apps for Software Teams. Bonus focus: Best app with Atlassian MCP. No claim to Runs on Atlassian eligibility.

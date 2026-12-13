# Hosted runner: operator setup and current boundary

Updated 9 December 2026. This is setup documentation for the production app. The judging allowance covers up to **10 new Jira sites** with **6 free hosted runs per site**, subject to a shared budget, until 5 February 2027 at 01:00 UTC.

## Verified architecture

Jira stores criteria, exact-version approval and evidence in Forge. The approved Jira button dispatches one GitHub Actions job to a fixed public repository/workflow/ref. The hosted runner resolves the issue-linked GitHub branch and matching Vercel preview, verifies the pinned synthetic build and obtains site/global leases. Playwright runs in GitHub, not on the publisher laptop. Sonnet requests travel over a restricted, host-pinned SSH connection to the private VPS gateway, which rechecks Jira approval and the global lease before reserving money and invoking the provider. Results return through authenticated Forge endpoints.

## Required private configuration

The operator must separately configure:

1. Exact Forge installation and issue binding, preview repository/team/project and accepted status. Existing-site registration does not authorize another installation.
2. Encrypted Jira/global Forge connections and a repository-limited GitHub dispatch token. Never place credentials in this ZIP, a ticket, a public log or source control.
3. A restricted VPS SSH key with a forced judge gateway command and pinned host key, plus private provider credentials on the VPS. The gateway bundle includes `gateway.py`, `guard.py`, `judge_gateway.py` and `system.json`. Run the asset/status preflight while disabled; it checks presence/template integrity, not provider credential validity.
4. The existing authoritative lifetime ledger. Never initialize a replacement or reset prior reservations. The operator enforces a lifetime cap and conservative per-request reservations; at most four requests are allowed per authorized job. The current balance is private and must be checked before any separately authorized run. Provider budgets, no-retry/no-fallback settings and credential cleanup remain enforced.
5. The disabled workflow template in `judge-execution/readycheck-judge.disabled.yml`. Its historical pinned runtime is the version used in the saved test. Current gateway source includes the repaired asset checks. No secrets or enabled workflow are shipped in this package.

Before any run, an operator needs current Jira approval for the exact mission, a verified build, one new immutable site/global slot, matching private connections and a bounded VPS expiry. Site/global cumulative ceilings retain prior reservations. A one-time repeat is allowed only when explicitly configured for an exact completed inconclusive job with matching approval/mission/build. It preserves that job and consumes a new reservation; it never automatically retries.

## Current state

Hosted runs in ReadyCheck's browser are on, with 6 free runs per new Jira site until 5 February 2027 (up to 10 new sites, within a shared budget). Paid plans and licensing are not active during the Codegeist judging period. A person must approve the exact saved checks in Jira before every run. Neither installation, saving checks, an MCP call nor this guide starts a run. The GitHub workflow and VPS gateway described above are the historical legacy judge path; they are not the customer flow.

The historical judge test of the legacy path passed 6/6 criteria using three Sonnet requests. [Run](https://github.com/simandebvu/readycheck/actions/runs/47661503711). It is historical evidence and does not cover the current customer flow. The earlier Gemini adapter and evidence are historical alternatives; they are not the provider used in this passing judge run.

Any run on the legacy judge path must disable all gates afterward and preserve reservations on failure. Public privacy wording must accurately cover the selected processing path. This documentation refresh performs no deployments, approvals, dispatches, provider calls or budget changes.

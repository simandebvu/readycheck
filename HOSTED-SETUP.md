# Hosted runner — operator setup and current boundary

Updated 6 December 2026 for production 5.10.0. This is setup documentation, not authorization to enable execution.

## Verified architecture

Jira stores criteria, exact-version approval and evidence in Forge. The approved Jira button dispatches one GitHub Actions job to a fixed public repository/workflow/ref. The hosted runner resolves the issue-linked GitHub branch and matching Vercel preview, verifies the pinned synthetic build and obtains site/global leases. Playwright runs in GitHub, not on the publisher laptop. Sonnet requests travel over a restricted, host-pinned SSH connection to the private VPS gateway, which rechecks Jira approval and the global lease before reserving money and invoking the provider. Results return through authenticated Forge endpoints.

## Required private configuration

The operator must separately configure:

1. Exact Forge installation and issue binding, preview repository/team/project and accepted status. Existing-site registration does not authorize another installation.
2. Encrypted Jira/global Forge connections and a repository-limited GitHub dispatch token. Never place credentials in this ZIP, a ticket, a public log or source control.
3. A restricted VPS SSH key with a forced judge gateway command and pinned host key, plus private provider credentials on the VPS. The gateway bundle includes `gateway.py`, `guard.py`, `judge_gateway.py` and `system.json`. Run the asset/status preflight while disabled; it checks presence/template integrity, not provider credential validity.
4. The existing authoritative lifetime ledger. Never initialize a replacement or reset prior reservations. The operator enforces a lifetime cap and conservative per-request reservations; at most four requests are allowed per authorized job. The current balance is private and must be checked before any separately authorized run. Provider budgets, no-retry/no-fallback settings and credential cleanup remain enforced.
5. The disabled workflow template in `judge-execution/readycheck-judge.disabled.yml`. Its historical pinned runtime is the version used in the saved test. Current gateway source includes the repaired asset checks. No secrets or enabled workflow are shipped in this package.

Before any future live run, an operator needs explicit authorization, current Jira approval for the exact mission, a verified build, one new immutable site/global slot, matching private connections and a bounded VPS expiry. Site/global cumulative ceilings retain prior reservations. A one-time repeat is allowed only when explicitly configured for an exact completed inconclusive job with matching approval/mission/build. It preserves that job and consumes a new reservation; it never automatically retries.

## Current state

Production browser allowance zero; judge dispatch false; global execution false; GitHub workflow disabled; VPS disabled with no active window. Jira approval remains mandatory. Neither installation, saving criteria, an MCP call nor this guide enables execution.

The single configured judge test passed 6/6 criteria using three Sonnet requests. [Run](https://github.com/simandebvu/readycheck/actions/runs/47661503711). New-site live execution and access arrangements are not verified by that test. The earlier Gemini adapter and evidence are historical alternatives; they are not the provider used in this passing judge run.

Any future run must disable all gates afterward and preserve reservations on failure. Public privacy wording must accurately cover the selected processing path. This refresh performs no deployments, approvals, dispatches, provider calls or budget changes.

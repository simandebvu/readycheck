# Free hosted scripted verification

This mode runs fixed Playwright catalogue checks on standard GitHub-hosted Ubuntu runners in the public `simandebvu/readycheck` repository. It makes no model calls and does not run Codex or Rovo. It proves transport, approval, deployment discovery, reset, browser execution and evidence return without the publisher's laptop. It does not prove AI interpretation of arbitrary tickets.

The workflow is `.github/workflows/readycheck-scripted.yml` on GitHub. It starts manually or on successful deployment status. It checks Jira approval before opening a browser, discovers the open same-repository PR whose branch contains the issue key, pins its verified Vercel commit, starts a fresh browser context, runs the exact supported criteria, and returns a signed result to Forge.

The scripted ledger is separate from the unchanged agent ledger. Development allows at most two scripted reservations. Repeated runs on the same mission/build cannot consume another reservation. All reported results carry SCRIPTED_BROWSER; the Jira UI labels them Scripted Playwright / no agent. Unsupported criteria are rejected, not silently ignored.

The workflow has read-only GitHub permissions, a ten-minute timeout, no paid runner selection, no artifact upload or cache storage, and no model credentials. The connection secret lives in GitHub's encrypted Actions secrets. Only the configured synthetic issue can be read through it. Do not add real customer data to this public demo workflow.

GitHub documents standard hosted runner usage in public repositories as free: https://docs.github.com/en/actions/concepts/billing-and-usage . Forge calls still use the existing app allowance; this small rehearsal does not enable an unbounded polling loop or alter billing settings.

One-time setup in this rehearsal used the publisher laptop to configure the services. Actual runs execute under `/home/runner/work/readycheck/readycheck` on GitHub, not on that laptop.

## Verified live, 4 December 2026

- Before Jira confirmation: GitHub run 47377806120 stopped at WAITING_FOR_JIRA_APPROVAL; no browser check began.
- The user explicitly approved the four-criterion mission; confirmation was saved through Jira as revision 5.
- GitHub run 47378671714 executed Chromium on the verified Vercel preview for commit 7460a3e31950194bda789bf8e75a8220533125d2. All four scripted criteria passed.
- The signed result was read back from Forge and visibly verified in the Jira ReadyCheck panel, labelled Scripted Playwright / no agent, with approval revision 5 and the exact build.
- Scripted allowance: one of two consumed. Agent allowance: zero additional; legacy ledger remains 8 / 8.
- One earlier post-approval attempt failed before reservation because the configured Vercel team was missing. Correcting the exact team fixed that failure; it did not consume a check. Initial deployment-event jobs before secret setup also failed without execution.

Proof: https://github.com/simandebvu/readycheck/actions/runs/47378671714
Approval gate: https://github.com/simandebvu/readycheck/actions/runs/47377806120
Machine-readable record: ../../evidence/hosted-scripted-verification.json

There is no local worker or tunnel in this execution path. Use GitHub's Run workflow control for an already-approved mission, or let a successful deployment status trigger the workflow. Jira approval alone does not dispatch GitHub. Duplicate mission/build reservations are blocked. The current allowance is deliberately bounded, not an unlimited service.

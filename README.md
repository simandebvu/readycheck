# ReadyCheck

Turn approved Jira criteria into browser evidence that stays tied to the work.

For small software teams, moving a ticket to QA starts another handoff: find the preview, translate requirements, try the journey and repeat it after a fix. ReadyCheck keeps the approved mission and the resulting evidence together, and marks changed requirements stale.

Start with [INSTALL.md](INSTALL.md). The Flight Deck panel handles draft → edit → save → approve; the Board surfaces evidence and blockers. Three read-only Atlassian MCP tools let an assistant inspect context, results and readiness while approval stays in Jira.

## Verified hosted journey

On 6 December 2026, the Jira button started one approved synthetic catalogue check on the configured judge site. GitHub Actions ran Playwright; Sonnet selected actions through the private guarded VPS. The browser observed three products, filtered to two, then cleared back to three. All six criteria passed with three model requests, two clicks and zero retries. [Evidence](evidence/judge-live-repaired/RESULTS.md).

Product 6.0.0 / Forge production 5.10.0. Execution is disabled again. The passing test is recorded evidence, not permission for another run. A new installation receives no private runner credentials, allowance or seeded result; follow the guide for the currently available review workflow and access boundary.

## Development and rehearsal

Node.js 22+, Python 3. Install locked dependencies with `npm ci --ignore-scripts --no-audit --no-fund`, then run `npm run judge:rehearse`. Additional offline gateway checks: `python3 -m unittest discover -s runner/vps -p 'test_*.py'` and `node --test runner/vps/package.test.mjs`. No model calls are required.

See [HOSTED-SETUP.md](HOSTED-SETUP.md) for the operator-only architecture and [MCP-READONLY.md](MCP-READONLY.md) for optional read-only access. [Privacy](https://readycheck-two.vercel.app/privacy.html). Support: info@simakk.co.za.

Supported proof is bounded to synthetic previews and explicit observable criteria. Import from ticket copies text. CAPTCHA, email verification, payments and broad usability claims are outside the verified journey. Customer impact has not yet been measured.

# ReadyCheck judge runner — disabled

This is the minimal hosted runtime and its offline gate tests. Jira supplies the exact approved mission; Playwright operates only on a verified synthetic preview. Every model request requires fresh Jira authorization and a permit from the shared Forge budget.

The installed workflow is manual-only and unconditionally skipped. Both execution flags are false; allowance is zero; the model is unset. Development-only connection secrets are referenced; no production connection is used. No run should be dispatched until the operator separately authorizes activation and the mission is approved in Jira.

Run `npm test` locally for recorded-response gate tests; they forbid external HTTP. `npm run agent:hosted` exits without network activity by default. The existing Gemini secret is not accessed while the job is skipped. Do not put connection JSON, delivery artifacts, or tokens in Git.

Initial candidate: simakk-dev UNT-14, exact synthetic build 7460a3e31950194bda789bf8e75a8220533125d2. Its current Jira revision must be reviewed again before activation. The canonical global ledger is the separate development installation on simakk-readycheck-fresh. Budget remains zero.

GitHub Actions standard runner and verified unbilled Gemini Free Tier are prerequisites for any later activation. No paid fallback. First activation proposal: one global run, at most four requests, no automatic retries.

The Jira-to-GitHub dispatch token must be separately stored encrypted in development. Its absence leaves dispatch unavailable. The root Vercel build-skip guard prevents this workflow-only installation commit from redeploying the production website.

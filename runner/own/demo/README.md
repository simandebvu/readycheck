# Authenticated dynamic application rehearsal

This local support desk uses an external JavaScript bundle, an asynchronous API read, a form submission, and an HttpOnly sign-in cookie. All data and accounts are synthetic. It demonstrates the own-runner execution path; it is not a production authentication example or a hosted-browser target.

Run from the repository root:

```sh
node --test runner/own/demo/authenticated-browser.check.mjs
```

The rehearsal signs in through the real browser form, gives the saved session to the own-runner executor, catches a broken resolution workflow, repairs it and verifies the same checks pass, then expires the session and verifies a safe inconclusive result. No model key, hosted allowance, Jira writes, or real customer credentials are used. The repaired run also goes through the real pairing, approval checks, signed job claims and result delivery in process. Jira storage, ticket data and the network transport are simulated. The project permits full evidence while a stricter local policy returns only six numbered verdicts and generic steps. A live staging pilot is still needed to validate your network and sign-in.

To inspect the demo manually:

```sh
node runner/own/demo/server.mjs
# Broken version:
DEMO_BROKEN=1 node runner/own/demo/server.mjs
```

Open http://127.0.0.1:8773/login and use `reviewer` / `demo-only`. Open request RC-42, enter a resolution note, and resolve it. The broken version leaves the status Open. Do not expose this local-only fixture publicly.

For a customer pilot, use a dedicated project with a QA status such as Ready for QA. Follow ../README.md to build, pair, and test the runner connection. Save a test-account session locally, allow only the target and required asset/API origins, approve the equivalent checks, then inspect both the failed and repaired results in Jira. Enable form submissions on both sides only for this synthetic workflow. Own-runner results contain text or verdicts, not screenshots.

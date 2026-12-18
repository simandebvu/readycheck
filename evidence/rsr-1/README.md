# Three products came back. Was the mug one of them?

On 18 December 2026 we ran the same four approved checks on two live Field Supply builds from Jira Cloud. **Look at the middle product in the final replay frames.** Both shops restored the count. Only the repair restored Camp Mug.

| Original · 3 of 4 passed | Repair · 4 of 4 passed |
| --- | --- |
| ![After Clear filter, Hiking Flask replaces Camp Mug](04-flask.jpg) | ![After Clear filter, Camp Mug is back](12-mug.jpg) |
| Run 3 · `ba52dd7d41` · 75 seconds | Run 4 · `23125e81a4` · 76 seconds |
| ![Jira reports that Camp Mug did not appear](06-original-verdict.jpg) | ![Jira reports all four checks passed](11-repair-verdict.jpg) |

The hosted Playwright browser checked the initial count of three, selected **Available only** and checked for two, then selected **Clear filter** once and checked both the count and product identity. Each run reported zero AI calls.

We changed the project's preview URL and reconnected the browser. The synthetic story RSR-1 stayed in To Do with checks version 1. The board went from zero to one reviewed pass out of one open ticket.

These are our own tests in an isolated project on the existing Forge judge installation, captured on UI 9.67.0 before the setup and preview-switching improvements. The screenshots show the Jira panel and its saved replay. The shops use fictional products.

[Try both shops without signing in](https://qa.simakk.co.za/#compare-builds) · [Repeat the test in Jira or local Chromium](../../JUDGE-CHECKLIST.md#test-both-shops)

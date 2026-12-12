# ReadyCheck

[![CI](https://github.com/simandebvu/readycheck/actions/workflows/ci.yml/badge.svg)](https://github.com/simandebvu/readycheck/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)
[![Latest release](https://img.shields.io/github/v/release/simandebvu/readycheck?label=release&color=1d4ed8)](https://github.com/simandebvu/readycheck/releases/latest)
[![Jira Cloud](https://img.shields.io/badge/Jira-Cloud-0052CC?logo=jira&logoColor=white)](https://www.atlassian.com/software/jira)
[![Built on Atlassian Forge](https://img.shields.io/badge/built%20on-Atlassian%20Forge-0052CC?logo=atlassian&logoColor=white)](https://developer.atlassian.com/platform/forge/)
[![Codegeist 2026](https://img.shields.io/badge/Codegeist-2026-6554C0)](https://readycheck-two.vercel.app/)
[![Website](https://img.shields.io/badge/website-readycheck--two.vercel.app-16a34a)](https://readycheck-two.vercel.app/)

**Know when a passing test stops proving what the Jira ticket asks for.**

ReadyCheck flags outdated evidence when a ticket changes. Review the checks, approve a version and inspect the browser result alongside the requirement. [Try the two-run walkthrough](JUDGE-CHECKLIST.md).

**Three checks passed. The wrong products came back.** A count check missed a flask replacing a mug. In Jira, open **ReadyCheck Board → Explore a working demo**. You can also [reproduce the substitution in local Chromium](JUDGE-CHECKLIST.md) without a hosted run.

![ReadyCheck walkthrough: a Jira ticket's three approved checks run in a browser on the Field Supply demo shop and all pass](docs/images/readycheck-walkthrough.png)

<sub>The hosted shop exercise shows the correct catalogue. The [illustrated walkthrough](https://readycheck-two.vercel.app/) compares the broken and repaired builds.</sub>

ReadyCheck is a Jira Cloud app built on Atlassian Forge. It is a Codegeist 2026 entry.

It does one job cleanly:

1. **Draft checks once:** Ticket acceptance criteria are auto-drafted deterministically into structured checks (with optional AI drafting or coding-agent suggestions via MCP).
2. **Approve in Jira:** A person reviews obligation-level coverage gaps and approves that exact version (approvals without explicit coverage confirmation remain labeled **Coverage unreviewed** rather than green **Passed**). Agents can never approve or start a run.
3. **Score deterministically in Playwright (0 AI calls per run):** ReadyCheck opens the preview in a real Chromium browser and executes every approved check directly against privileged browser state—visible text, clicks, typed inputs, anchored hide/keep assertions, URL navigation (`URL contains`), zero JS console errors (`No console errors`), and zero HTTP 4xx/5xx responses (`No failed requests`)—with continuous milestone progress (`e.g. 8/8 · 100%`) and automatic failure diagnostics.
4. **Review evidence and export checks.** Hosted runs without sign-in can include Replay screenshots. Signed-in and own-runner runs keep screenshots out of Jira. Refresh an open panel after editing the ticket to see **Out of date** while keeping earlier evidence. Select **Export Playwright test** to copy or download the saved checks as a Playwright spec, even before the first run.

Facts on this page are as of 12 December 2026.

## What a judge gets

- Install on any Jira Cloud site where you are an administrator.
- Every Jira site that installs gets 6 free runs in ReadyCheck's hosted browser. This lasts for the Codegeist judging period, until 5 February 2027 01:00 UTC.
- The count is shown on the ticket panel and in the board's Setup: "Runs left on this Jira site: N of 6".
- No terminal, no API key and no payment details are needed for this path.

## Try the hosted demo shop

This exercise checks that Camp Mug disappears when filtering. The separate substitution experiment checks that it returns after clearing the filter. The hosted demo shop does not intentionally replace products.

[Install ReadyCheck in Jira](https://developer.atlassian.com/console/install/83212451-da57-4dad-8dff-67739c26869d?signature=AYABeO%2FIBL6J3GQuZXO3d2tTjL8AAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBijLmbhMa8wr2z5vcLMnytwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDITqKUy3LzM1lI8ZhAIBEIA7aPTGGzH3PWomqhCOa5EXwNI2xj0%2Bbu%2B6AvObVWJ6tAMxvEfkbatBxgNinpwvX53gSACV3%2BbFBUE0EpIAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEGicFQdYUXIr9z8ccABaAxAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMUWad8YhIpTm33ibUAgEQgDvifDmDBoxc%2BWmyRyWo%2BSQYVI98mFRJGlDLOPtntqSVA96kJJLFBAWuKVXCLbMD2TF5XoGfuiUM%2BBR3EwAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEATDNDcc73LUQUv%2BY3YgsS1YAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyh1JKZ0NXKnVLyuMECARCAO1m3T13QhaA4%2Ffs9KQyEAs%2FnDF6m%2BjsOoEChK60VuRv9QVr%2BOslM%2F3OpzYZ2Qag52eYIEH5SS345r0EGAgAAAAAMAAAQAAAAAAAAAAAAAAAAALlRNBlbWt2SxQ6kMF64je%2F%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJ7RFrwD0RUuSCXA%2FCuJMpnjFJMxLvBBj7Ou%2FGE918eot1RWwkPAFID3Ri0PBLlIagOIih0Lz0Fj7zBpsnFVwdkcYY%3D&product=jira)

1. Install with the link above. Open a Jira project, then open **ReadyCheck Board** in the project's Apps menu.
2. In Setup, click **Use the ReadyCheck demo shop**. It fills in a public sample catalogue called Field Supply. Click **Save preview**.
3. Under **Ticket status for QA**, pick the status that means ready for QA. Click **Save status**.
4. Click **Connect ReadyCheck's browser**.
5. Create the synthetic Ticket A in [the judge checklist](JUDGE-CHECKLIST.md). Copy its description and open ReadyCheck.
6. Choose **Review four sample checks** if offered. Compare the draft with the four checks listed there. Add any missing checks, including the disappearance of Camp Mug and the return to three products after clearing the filter.
7. Save all four checks. Read them and confirm coverage only if they cover the ticket. Approve the saved version in Jira.
8. Move the ticket to the QA status you picked in step 3. Click **Run browser check**, then **Start the check**.
9. Inspect the four outcomes and Replay. The two assertions on Available only share one click.

For a deliberate failure on a second ticket and a requirement edit that invalidates the first approval, continue with [the judge checklist](JUDGE-CHECKLIST.md).

## Limits to know

- Each run uses one of the 6, even if it is interrupted. A refusal that says "Nothing was started" uses no run.
- A hosted run in progress blocks duplicates. Confirm a same-build rerun explicitly after a completed result. A retry after an unconfirmed run or a stop before checks can also be offered. Each accepted run uses one credit.
- A run stops if the browser cannot start in 30 seconds or the run takes more than 10 minutes. The ticket then says the run stopped.
- Hosted runs are for up to 10 new Jira sites in total, within a shared budget. If it is used up, the app says so and nothing is started.
- When 2 or fewer runs are left, a "Need more runs? Ask for more" line appears. It shows a ready-made request with your site's installation id. Send it to info@simakk.co.za. The team answers by email.

## What a run sends where

- For hosted runs, Jira sends the approved checks, the ticket and site identifiers, the approval details and the preview address to ReadyCheck's hosted service.
- ReadyCheck's browser opens the preview and executes approved structured checks **deterministically in Playwright with 0 LLM calls**, verifying DOM text, clicks, typed values, URL paths, console errors, and HTTP 4xx/5xx responses directly from browser state. (Optional AI-assisted drafting or free-text fallback uses Claude Sonnet only when enabled, and never decides pass or fail.)
- For private apps or dynamic SPAs (React/Next.js/Vue), teams can run [runner/own](runner/own/README.md) on-demand in **GitHub Actions CI** ([runner/own/github-action.yml](runner/own/github-action.yml) with `READYCHECK_ONCE=1`, no always-on server) or in Docker with `READYCHECK_MODEL_KIND=deterministic`—**zero LLM API key required**, zero screenshots leaving the network, and strict Jira privacy policies (`VERDICT_ONLY`, `REDACTED_LINES`, or `FULL`).
- Use test sites and test accounts only. No real customer data. Full detail: [PRIVACY.md](PRIVACY.md).

## Coding agents (MCP)

The app has an Atlassian MCP server. A coding agent can read a ticket's checks and results, and can suggest checks. A suggestion is not saved, approved or run until a person does that in the ReadyCheck panel. See [MCP-READONLY.md](MCP-READONLY.md).

## Open source

The Jira app (`forge/`), the browser runner (`runner/`) and the Rovo agent (`rovo/`) are open source under the [Apache License 2.0](LICENSE).

    npm ci
    npm test                      # unit tests for the Forge app, runner and Rovo
    node forge/scripts/build.mjs  # builds the Forge bundles

To run your own copy:

1. Register your own Forge app with `forge register` and give it your own name.
2. Run checks with your own runner (`runner/own`, see [INSTALL.md](INSTALL.md)).

ReadyCheck's hosted browser service, which gives each site its free runs, is run by Simakk and is not in this repository. The name "ReadyCheck" is a trademark; see [TRADEMARKS.md](TRADEMARKS.md). Contributions are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## Links

- [INSTALL.md](INSTALL.md): install, setup, your own site, your own runner, troubleshooting.
- [JUDGE-CHECKLIST.md](JUDGE-CHECKLIST.md): tick list for judges.
- [REVIEWER-GUIDE.md](REVIEWER-GUIDE.md): what to look at for each judging criterion.
- [PRIVACY.md](PRIVACY.md): privacy notice.
- Support: info@simakk.co.za

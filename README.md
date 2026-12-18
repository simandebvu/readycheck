# ReadyCheck

[See both live Jira verdicts and replay frames](evidence/rsr-1/) · Original 3/4 → repair 4/4

[Short requirements benchmark](evidence/benchmark-v6/) · [Display wording benchmark](evidence/benchmark-v5/)

[![CI](https://github.com/simandebvu/readycheck/actions/workflows/ci.yml/badge.svg)](https://github.com/simandebvu/readycheck/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)
[![Latest release](https://img.shields.io/github/v/release/simandebvu/readycheck?label=release&color=1d4ed8)](https://github.com/simandebvu/readycheck/releases/latest)
[![Jira Cloud](https://img.shields.io/badge/Jira-Cloud-0052CC?logo=jira&logoColor=white)](https://www.atlassian.com/software/jira)
[![Built on Atlassian Forge](https://img.shields.io/badge/built%20on-Atlassian%20Forge-0052CC?logo=atlassian&logoColor=white)](https://developer.atlassian.com/platform/forge/)
[![Codegeist 2026](https://img.shields.io/badge/Codegeist-2026-6554C0)](https://qa.simakk.co.za/)
[![Website](https://img.shields.io/badge/website-qa.simakk.co.za-16a34a)](https://qa.simakk.co.za/)

**Three checks passed. Would you ship?**

ReadyCheck helps software teams see which Jira requirements their browser tests missed. It keeps the approved checks, the tested build and the result together on the issue.

**[Try the five-step simulation](https://qa.simakk.co.za/#walkthrough)** · [Watch the 2:08 demo](https://www.youtube.com/watch?v=cd7OuHlWR2g) · [See the Jira panel](https://qa.simakk.co.za/#how-it-works)

**[Try both live shops](https://qa.simakk.co.za/#compare-builds)** or [run the four checks yourself](JUDGE-CHECKLIST.md#test-both-shops). The same count passes on both builds. Only one restores Camp Mug.

Start with [six short practice lessons](https://qa.simakk.co.za/#learn) or try the demo without a Jira account. Review a changed Jira ticket, approve the missing check and compare the original and repaired builds. The simulation runs in your browser with fictional data. It makes no Jira changes, calls no assistant and uses no hosted runs.

| Your situation | Where to start |
| --- | --- |
| New to Jira or seeing “You aren’t currently an admin of any sites” | [Read the beginner guide](https://qa.simakk.co.za/#new). An account alone does not give you a site to administer. |
| Your team has installed ReadyCheck | [Find it in your project](https://qa.simakk.co.za/#team). Open **ReadyCheck Board** or choose **View app actions → ReadyCheck** on an issue. |
| You administer a Jira Cloud site | [Install the judge copy](INSTALL.md#1-install-on-a-jira-cloud-site) and follow the [setup checklist](https://qa.simakk.co.za/#try-it). |
| Evaluating the implementation | [Run the two-ticket exercise](JUDGE-CHECKLIST.md) or [verify the MCP tools](MCP-READONLY.md). |

## How it works in Jira

ReadyCheck is a Jira Cloud app built on Atlassian Forge for Codegeist 2026.

1. **Draft checks.** Turn the ticket’s acceptance criteria into browser checks. Write them yourself or review suggestions from optional AI drafting or an MCP assistant.
2. **Approve a version.** A person reviews the checks and approves that version in Jira. If all checks pass with no known gaps and nobody has confirmed coverage, the board shows **Coverage unreviewed**. Manual requirements stay visible as gaps. Only a person can approve checks or start a run.
3. **Run the checks.** Playwright executes structured checks in Chromium without a model call. A pass only applies to what was checked on that build.
4. **Compare evidence.** A ticket edit marks previous approval out of date. Review the new requirement and export the approved checks as Playwright code. Supported hosted runs can include replay screenshots. Signed-in runs and team-operated runners keep screenshots out of Jira.

## What a judge gets

- Choose a Jira Cloud site where you can install apps. To save settings or connect the browser, the same account needs both **Administer Jira** and **Administer Projects** for the chosen project.
- The judging allowance covers up to **10 new Jira sites** with **6 free hosted runs per site**, subject to a shared budget, until 5 February 2027 at 01:00 UTC. If capacity is exhausted, use the recorded replay or local experiment above.
- The count is shown on the ticket panel and in the board's Setup: "Runs left on this Jira site: N of 6".
- No terminal, no API key and no payment details are needed for this path.

## Try the hosted demo shop

The default shop is fixed. Check the three counts, then add the missing mug requirement in Jira. The earlier pass goes out of date. Replay the recorded example to see the original bug.

[Install ReadyCheck in Jira](https://developer.atlassian.com/console/install/83212451-da57-4dad-8dff-67739c26869d?signature=AYABeO%2FIBL6J3GQuZXO3d2tTjL8AAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBijLmbhMa8wr2z5vcLMnytwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDITqKUy3LzM1lI8ZhAIBEIA7aPTGGzH3PWomqhCOa5EXwNI2xj0%2Bbu%2B6AvObVWJ6tAMxvEfkbatBxgNinpwvX53gSACV3%2BbFBUE0EpIAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEGicFQdYUXIr9z8ccABaAxAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMUWad8YhIpTm33ibUAgEQgDvifDmDBoxc%2BWmyRyWo%2BSQYVI98mFRJGlDLOPtntqSVA96kJJLFBAWuKVXCLbMD2TF5XoGfuiUM%2BBR3EwAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEATDNDcc73LUQUv%2BY3YgsS1YAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyh1JKZ0NXKnVLyuMECARCAO1m3T13QhaA4%2Ffs9KQyEAs%2FnDF6m%2BjsOoEChK60VuRv9QVr%2BOslM%2F3OpzYZ2Qag52eYIEH5SS345r0EGAgAAAAAMAAAQAAAAAAAAAAAAAAAAALlRNBlbWt2SxQ6kMF64je%2F%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJ7RFrwD0RUuSCXA%2FCuJMpnjFJMxLvBBj7Ou%2FGE918eot1RWwkPAFID3Ri0PBLlIagOIih0Lz0Fj7zBpsnFVwdkcYY%3D&product=jira)

1. A site administrator installs once. Open **ReadyCheck Board** in project navigation. Choose the **Judge copy** if two versions appear.
2. Choose **Use the ReadyCheck demo shop** in manual setup for the three-count exercise. Save the Field Supply preview.
3. Under **Setup → Workflow & More**, choose an existing Jira status for QA and click **Save status**.
4. Click **Connect ReadyCheck's browser**.
5. Create the synthetic Ticket A in [the judge checklist](JUDGE-CHECKLIST.md). Copy its description and open ReadyCheck.
6. Choose **Review three sample checks** if offered. Confirm that the counts are 3, 2 and 3.
7. Save all three checks. Read them and confirm coverage only if they cover the ticket. Approve the saved version in Jira.
8. Move the ticket to the QA status you picked in step 3. Click **Run browser check**, then **Start the check**.
9. Inspect the three outcomes and Replay. Add “Clearing the filter also restores Camp Mug.” to the description. Look for **Out of date** and review the missing fourth check.

For a deliberate failure on a second ticket and a requirement edit that invalidates the first approval, continue with [the judge checklist](JUDGE-CHECKLIST.md).

## Limits to know

- Each run uses one of the 6, even if it is interrupted. A refusal that says "Nothing was started" uses no run.
- A hosted run in progress blocks duplicates. Confirm a same-build rerun explicitly after a completed result. A retry after an unconfirmed run or a stop before checks can also be offered. Each accepted run uses one credit.
- A run stops if the browser cannot start in 30 seconds or the run takes more than 10 minutes. The ticket then says the run stopped.
- When 2 or fewer runs are left, a "Need more runs? Ask for more" line appears. It shows a ready-made request with your site's installation id. Send it to info@simakk.co.za. The team answers by email.

## What a run sends where

[See the data flow diagram and judge app permission audit](DATA-FLOW.md). Use synthetic data and dedicated test accounts. ReadyCheck uses external services and does not qualify for the Runs on Atlassian badge.

| Path | What leaves Jira | What comes back |
| --- | --- | --- |
| Hosted browser | Simakk receives approved checks, notes, identifiers, approval and preview details, plus any configured test sign-in. Structured checks run in Playwright without a model. Assisted checks can send instructions, visible text and controls to Anthropic. | Results and observations. Public runs may include images. Signed-in runs omit them. |
| Private runner | Your machine receives the ticket key, approved checks, revision, target and policy. Optional model assistance can send observations to your chosen provider. | Results limited by the stricter local or Jira setting. New setups default to verdicts only. Sessions and screenshots stay local. |
| Optional AI drafting | Simakk receives ticket and setup identifiers, summary and acceptance criteria. Anthropic processes the ticket text, preview text and controls. | Suggested checks for review. A person must approve the plan. |

For private staging and dynamic apps, follow the [Docker and GitHub Actions quickstart](runner/own/QUICKSTART.md). Try the [authenticated local rehearsal](runner/own/demo/README.md) without customer credentials.

**Retention and removal**. Saved Forge evidence has no automatic expiry. Hosted job payloads are scheduled for cleanup 30 days after expiry and delivery records 30 days after staging. Disconnecting keeps history. Jira administrators can inspect storage on the release board and coordinate installation-wide removal with support. See the [privacy notice](PRIVACY.md) for usage records, backups and external copies.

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

ReadyCheck's hosted browser service, which provides the limited judging allowance, is run by Simakk and is not in this repository. The name "ReadyCheck" is a trademark; see [TRADEMARKS.md](TRADEMARKS.md). Contributions are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## Links

- [INSTALL.md](INSTALL.md): install, setup, your own site, your own runner, troubleshooting.
- [JUDGE-CHECKLIST.md](JUDGE-CHECKLIST.md): tick list for judges.
- [REVIEWER-GUIDE.md](REVIEWER-GUIDE.md): what to look at for each judging criterion.
- [PRIVACY.md](PRIVACY.md): privacy notice.
- Support: info@simakk.co.za

# ReadyCheck — install and testing guide

[Live Jira evidence · 3/4 → 4/4](evidence/rsr-1/) · [Data flow and permissions](DATA-FLOW.md)

Updated 18 December 2026.

**[Try ReadyCheck without an account](https://qa.simakk.co.za/#walkthrough)** · [Watch the video](https://www.youtube.com/watch?v=cd7OuHlWR2g)

**[Try both live shops](https://qa.simakk.co.za/#compare-builds)** or [run the four checks yourself](JUDGE-CHECKLIST.md#test-both-shops). The same count passes on both builds. Only one restores Camp Mug.

## Do you need to install anything?

- **Just exploring?** The five-step Jira simulation works without Jira. It uses sample data and consumes no runs.
- **Already invited?** Open the Jira project and select **ReadyCheck Board**. On a ticket, choose **View app actions → ReadyCheck**. There is no separate desktop app.
- **Seeing “You aren’t currently an admin of any sites”?** The link is for site administrators. Ask your team to install ReadyCheck and invite you to their project. If you want your own test workspace, [create a Jira Cloud site](https://www.atlassian.com/software/jira/free) first.
- **Site administrator?** [Install once for your team](#1-install-on-a-jira-cloud-site). Use the [interactive setup checklist](https://qa.simakk.co.za/#try-it) alongside this guide.

The judging allowance covers up to **10 new Jira sites** with **6 free hosted runs per site**, subject to a shared budget, until 5 February 2027 at 01:00 UTC. Hosted runs require no terminal, API key or payment details. Human approval in Jira remains mandatory before every run.

## Choose your pilot

| Target | Who sets it up | What Jira receives |
|---|---|---|
| Demo shop or compatible public static HTTPS preview | Jira administrator with project administration permission connects the browser | Results and replay when captured |
| React, Vue, Next.js or private staging | An engineer pairs and maintains a runner with network access | Verdicts or selected observations. Screenshots and sessions stay on the runner |

Open the remaining-run count for quota details. On the judge allowance, hosted runs pause at zero. With two or fewer remaining you can request more by email. Additional runs require manual review.

## 1. Install on a Jira Cloud site

To save settings or connect the browser, the same account needs both **Administer Jira** and **Administer Projects** for the chosen project. To edit or approve checks, you also need permission to edit the issue. If hosted capacity is unavailable, use the recorded replay below.

[Install ReadyCheck in Jira (judge copy)](https://developer.atlassian.com/console/install/83212451-da57-4dad-8dff-67739c26869d?signature=AYABeO%2FIBL6J3GQuZXO3d2tTjL8AAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBijLmbhMa8wr2z5vcLMnytwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDITqKUy3LzM1lI8ZhAIBEIA7aPTGGzH3PWomqhCOa5EXwNI2xj0%2Bbu%2B6AvObVWJ6tAMxvEfkbatBxgNinpwvX53gSACV3%2BbFBUE0EpIAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEGicFQdYUXIr9z8ccABaAxAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMUWad8YhIpTm33ibUAgEQgDvifDmDBoxc%2BWmyRyWo%2BSQYVI98mFRJGlDLOPtntqSVA96kJJLFBAWuKVXCLbMD2TF5XoGfuiUM%2BBR3EwAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEATDNDcc73LUQUv%2BY3YgsS1YAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyh1JKZ0NXKnVLyuMECARCAO1m3T13QhaA4%2Ffs9KQyEAs%2FnDF6m%2BjsOoEChK60VuRv9QVr%2BOslM%2F3OpzYZ2Qag52eYIEH5SS345r0EGAgAAAAAMAAAQAAAAAAAAAAAAAAAAALlRNBlbWt2SxQ6kMF64je%2F%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJ7RFrwD0RUuSCXA%2FCuJMpnjFJMxLvBBj7Ou%2FGE918eot1RWwkPAFID3Ri0PBLlIagOIih0Lz0Fj7zBpsnFVwdkcYY%3D&product=jira)

1. Use any Jira Cloud site (including Jira Free) where you are an administrator.
2. Open the link, choose your site, and review the requested permissions (`read:jira-work`, `write:jira-work`, `storage:app`, `report:personal-data`).
3. Open **ReadyCheck** from the issue’s **View app actions** menu. Open **ReadyCheck Board** from project navigation. If the board is missing or the issue panel’s release board link returns a 404, open the Jira project and select **+** in the project tabs. Scroll past the built-in views to **Apps → ReadyCheck Board (Judge copy) → Add to navigation**. Reload the **project**. Ask a project administrator if you cannot add views.

## Replay the example after installation

Use **ReadyCheck Board (Judge copy)** and **ReadyCheck (Judge copy)** on sites with both installations. Open **ReadyCheck Board → Replay the missing mug**. Decide whether the three passing counts are enough. Select **See the Jira edit**, tick **Include check 4 in draft**, then select **Compare recorded runs**. The same four checks go from 3/4 to 4/4. Use **Inspect failure frames → Replay from start** for the evidence or **Explore examples → MCP suggestions** for the illustrated tool sequence. The walkthrough uses recorded Chromium evidence and an illustrated MCP handoff. It changes no Jira data, calls no assistant and spends no runs.

On a new project, **Set up a live Jira test** opens a guide with a sample ticket and four checks. It starts with the original shop. After the 3/4 result, choose **Setup → Site & Runner → Use repaired shop**, save, reconnect, refresh the ticket and rerun for 4/4. Use a disposable project. Saving, connecting, approving and starting a run are separate actions. **Test your own application** takes you to the runner and preview settings.

## 2. Live walkthrough (repaired demo store)

Before starting, confirm which runner fits your app: **ReadyCheck's hosted browser** is for static public HTTPS previews with `/readycheck-fixture.json` and no external `<script src>` files—plus the 1-click Demo Shop below. **React, Next.js, Vue, SPAs, and private networks** require **Your own runner** (GitHub Actions or Docker, no model key for structured checks).

1. Open **ReadyCheck Board** in a Jira project.
2. In the setup card, click **Use the ReadyCheck demo shop** (fills the public Field Supply sample catalogue), then click **Save preview**.
3. Click **Connect ReadyCheck's browser**. Connecting never starts a run. Check the remaining allowance before running both tickets.
4. Open **Setup → Workflow & More**, pick an existing Jira status for QA (for example `Ready for QA` or `In Progress`), and click **Save status**. ReadyCheck never changes a ticket's Jira status.
5. Create Ticket A using the [judge checklist](JUDGE-CHECKLIST.md). Open ReadyCheck, choose **Review three sample checks**, confirm the counts are 3, 2 and 3, then save.
6. Read the saved checks, tick the explicit approval confirmation (and optionally confirm full requirement coverage), and click **Approve**. Approval is separate from saving and never starts a run.
7. Ensure the ticket is in your chosen QA status, click **Run browser check**, and confirm **Start the check**.
8. Wait ~1–2 minutes: the panel auto-updates with per-check observations, interactive step-by-step Replay screenshots, and **What the browser did**. The Release Board updates automatically with a clear **Next action** per ticket.
9. **Deliberate failure (diagnostic demo):** On a second ticket, approve a check that intentionally mismatches the demo shop (such as `From "3 products", click "Available only", then see "1 product".`) and run it to see red **Failed**, the expectation and observation, and step-by-step Replay where the page diverged.
10. **Verify drift detection:** Edit a ticket's Jira description and save. Returning to the panel (or clicking **Refresh**) marks the prior approval and result **Out of date** on both the ticket and the Board.

## 3. Using your own site or dynamic app

- **Hosted browser (static public HTTPS previews):** Host `/readycheck-fixture.json` at the site root with no external `<script src>` files on the home page. Sites outside `*.vercel.app` also add the project's site token from Setup under `owners` and verify via **Check site**. Optional **Sign-in** supports a test account (with optional 6-digit authenticator key) or sign-in link.
- **Your own runner (dynamic SPAs & private networks):** For React, Next.js, Vue, or private staging apps, switch **Where checks run** to **Your own runner** in Setup and [pair your runner](runner/own/README.md). Use the downloadable GitHub Actions workflow on a runner with network access to your site, or keep a Docker runner online. Deterministic checks need no model key.

## 4. Coverage states and repeat-build rules

- Only checks whose requirement coverage was explicitly confirmed during approval (with no recorded omissions and not demo-only checks) count toward green **Passed** and `HIGH` release confidence.
- **Coverage gaps** includes tickets with uncovered requirements, even when a check also failed. Older passes with no known gaps and no explicit confirmation show **Coverage unreviewed**. Check approval expiry separately.
- A same-build rerun requires explicit confirmation and consumes a run. You can retain the approved checks when they are still correct. When the ticket changes, review and approve the new version.

## 5. Offline tests and MCP tools

Run the full automated test suite locally without credentials or model calls:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
(cd hosted && npm ci --ignore-scripts --no-audit --no-fund && npm test)
python3 -m unittest discover -s runner/vps -p "test_*.py"
```

- **Atlassian MCP (Rovo):** See [MCP-READONLY.md](MCP-READONLY.md) for the four tools (three read-only + one suggest-only; none can save, approve, or run).
- **Privacy & data removal:** Jira administrators can inspect stored records and freeze/remove ReadyCheck data from the bottom of **ReadyCheck Board**. [Privacy notice](https://readycheck-two.vercel.app/privacy.html). Support: info@simakk.co.za.

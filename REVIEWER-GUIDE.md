# ReadyCheck reviewer guide

[Live Jira evidence · 3/4 → 4/4](evidence/rsr-1/) · [Data flow and permissions](DATA-FLOW.md)

18 December 2026 · UI 9.69.0 · [Install](INSTALL.md) · [Try the workflow](JUDGE-CHECKLIST.md)

**Can I still trust yesterday’s passing test after someone changes the Jira ticket?** ReadyCheck keeps the approved checks, tested build and browser evidence on the issue. Changing the description flags earlier approval and evidence as **Out of date**. Read the missing requirement beside the previous build and select **View previous evidence** to inspect the historical run. For a current pass, compare the build with your release candidate before making a decision.

**[Try the no-login simulation](https://qa.simakk.co.za/#walkthrough)** · [Watch the demo](https://www.youtube.com/watch?v=cd7OuHlWR2g) · [See the three Jira panel examples](https://qa.simakk.co.za/#how-it-works)

**[Try both live shops](https://qa.simakk.co.za/#compare-builds)** or [run the four checks yourself](JUDGE-CHECKLIST.md#test-both-shops). The same count passes on both builds. Only one restores Camp Mug.

The simulation uses sample data. To verify the Forge app, use the installed Jira workflow below. Only a site administrator needs the [installation link](INSTALL.md#1-install-on-a-jira-cloud-site). If your team already installed it, [find the app in Jira](https://qa.simakk.co.za/#team).

## What to try first

If the board is missing or the issue panel’s release board link returns a 404, open the Jira project and select **+** in the project tabs. Scroll past the built-in views to **Apps → ReadyCheck Board (Judge copy) → Add to navigation**. Reload the **project**. Ask a project administrator if you cannot add views.

Use **ReadyCheck Board (Judge copy)** and **ReadyCheck (Judge copy)** on sites with both installations. Open **ReadyCheck Board → Replay the missing mug**. Decide whether the three passing counts are enough. Select **See the Jira edit**, tick **Include check 4 in draft**, then select **Compare recorded runs**. The same four checks go from 3/4 to 4/4. Use **Inspect failure frames → Replay from start** for the evidence or **Explore examples → MCP suggestions** for the illustrated tool sequence. The walkthrough shows a recorded Jira Cloud proposal from an earlier installation. The interactive draft and tool sequence are illustrative. The recorded Chromium runs are separate. It changes no Jira data, calls no assistant and spends no runs. For a side-by-side summary, return to the project and select **See workflow example** (under **What counts as ready?** on configured boards). Select **Compare the same four checks on both builds**. Three products came back, but a flask replaced the mug. See which assertion caught the substitution. The second example shows a signed-in support desk. This example uses no run. To test the app yourself, use the [two-run checklist](JUDGE-CHECKLIST.md) with your own Jira test tickets.

## Technological implementation

- A Forge issue panel, project page and issue-update trigger share versioned review history. Saving, approving and running are separate actions. Jira permissions, target, approval and workflow status are checked before execution. A same-build rerun requires explicit confirmation.
- Playwright executes supported structured checks using browser observations. It reads visible text, actions, URL changes and browser diagnostics without asking a language model to score them. Several assertions can share one click.
- Test the mapper with two different actions that have the same effect. A check that clicks Delete and hides Draft should leave a requirement to click Archive unresolved. The coverage map is a review aid. Human review remains essential.
- [Atlassian MCP](MCP-READONLY.md) provides context, explanations, project readiness and draft suggestions. No MCP tool can approve or run checks.

## Design

Inspect **Checks**, **Coverage** and **Approval** separately. An earlier pass can coexist with expired approval or missing coverage. For outdated results, the board leads with the reason and labels the old run **Previous result**. Find the status bar under **What counts as ready?**. Filters include all applicable gaps and expirations, so their counts can overlap. Completed tickets are hidden by default.

In **Version history**, compare the current plan with its superseded approval. Use the arrows in the editor to move a check and verify its page state. **Export Playwright test** works before the first run.

On a failure, compare the expectation and browser observation. Select **Show failed step** for the first failure when a result frame exists. For other checks, select **See result** when available to inspect the outcome and use Zoom in for small text. A frame can reference multiple check numbers. Use **Edit** beside a check to change a draft. For a recorded omission with an existing match, review that match before saving a new version. Historical reviews stay intact.

## Potential impact

QA reviewers and engineers can check a changed preview against the same agreed requirements and inspect failures without searching chat for old screenshots. Teams keep release decisions and Jira status changes. Our evidence uses synthetic applications. Customer time savings and adoption have yet to be measured.

## Innovation

The unit of review is a Jira requirement tied to a specific set of checks and evidence. Agents can suggest checks, a person owns approval, and a browser supplies the observation. Try editing the ticket after a pass. Watch the old evidence lose its current status while remaining inspectable.

**Export tests** defaults to currently approved, coverage-confirmed tickets matching the filters. Inspect the included tickets and their last results. An approved test may still fail. Broader export scopes are available for regression work. Review the target and sign-in requirements before using generated Playwright tests in CI.

## Where the browser runs

| Path | What you need | Evidence |
|---|---|---|
| Demo Shop or compatible static preview | Public HTTPS site, fixture manifest and no external script bundles | Per-check observations and replay when available on unsigned runs |
| [GitHub Actions](runner/own/github-action.yml) | Pair once, configure repository secrets and use a runner that can reach staging | Verdict or evidence lines under your selected policy |
| [Docker](runner/own/README.md) | Machine with network access to the app and outbound HTTPS | Same evidence choices, with screenshots kept off Jira |

Use synthetic data. To save settings or connect the browser, the same account needs both **Administer Jira** and **Administer Projects** for the chosen project. The judging allowance covers up to **10 new Jira sites** with **6 free hosted runs per site**, subject to a shared budget, until 5 February 2027 at 01:00 UTC. Read [Privacy](PRIVACY.md) for optional AI drafting, sign-in, data handling and retention. Support is available at info@simakk.co.za.

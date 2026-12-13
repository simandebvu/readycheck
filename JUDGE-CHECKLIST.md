# ReadyCheck | Two-run judge checklist

13 December 2026 · UI 9.62.0 · [Reviewer guide](REVIEWER-GUIDE.md)

**[Try the no-login simulation](https://qa.simakk.co.za/#walkthrough)** · [Watch the demo](https://www.youtube.com/watch?v=Pwy5kN16j0k) · [See the three Jira panel examples](https://qa.simakk.co.za/#how-it-works)

The simulation uses sample data. To verify the Forge app, use the installed Jira workflow below. Only a site administrator needs the [installation link](INSTALL.md#1-install-on-a-jira-cloud-site). If your team already installed it, [find the app in Jira](https://qa.simakk.co.za/#team).

## Start here · Three checks passed on the wrong products

Use a test project with one ReadyCheck installation. If two panels appear, use the one labelled **Judge copy** throughout. Each installation keeps its own settings and results.

If the board is missing or the issue panel’s release board link returns a 404, open the Jira project and select **Add to navigation (+) → Apps → ReadyCheck Board → Add to navigation**. Ask a project administrator if you cannot add views.

Use **ReadyCheck Board (Judge copy)** and **ReadyCheck (Judge copy)** on sites with both installations. Open **ReadyCheck Board → Replay the missing mug → Follow the three checks**. Follow **See the Jira edit → Review the proposed outcome → Explain results → Show suggestions → Review in Jira**. Three checks leave Camp Mug unresolved. Tick **Include check 4 in draft**, then choose **See recorded failure after approval → Compare repair**. The same four checks go from 3/4 to 4/4. Select **Replay from start** to inspect the frames. The walkthrough uses recorded Chromium evidence and an illustrated MCP handoff. It changes no Jira data, calls no assistant and spends no runs. The original build returned three items, but Hiking Flask replaced Camp Mug. For the original three-check plan, return to the project and select **See workflow example** (under **What counts as ready?** on configured boards).

The installed replay uses archived frames. The local experiment hashes its own HTML, so its build IDs can differ. Compare the failed assertion and verify that the first two runs share a build.

To reproduce the substitution independently with Node 22 or newer, run these commands from the repository root.

```sh
npm ci --ignore-scripts
npx playwright install chromium
node runner/search-fixture/wrong-three.mjs
```

The local browser first passes three checks, then fails on the missing mug on the same build. On the repaired build all four pass. The hosted shop below has the correct products. It lets you test the Jira approval and change history yourself.

## Get ready

To save settings or connect the browser, the same account needs both **Administer Jira** and **Administer Projects** for the chosen project. The judging allowance covers up to **10 new Jira sites** with **6 free hosted runs per site**, subject to a shared budget, until 5 February 2027 at 01:00 UTC. Check the allowance for two available runs before trying both tickets.

1. [Install the judge copy](INSTALL.md) on a Jira Cloud test site. Open **ReadyCheck Board**. For guided setup in a new project, select **Set up a live Jira test**.
2. Save the prefilled preview, or select **Use the ReadyCheck demo shop** in manual setup. Connect ReadyCheck’s browser and save an existing QA status. Use synthetic data throughout.
3. Create two test issues in that status. Open the ReadyCheck panel on each. Use the text below to make the results reproducible. Review any drafted checks before saving.

## Ticket A · Verify a pass with Replay

Give the first ticket this description.

> The page shows “3 products”. Clicking “Available only” shows “2 products”. Clicking “Clear filter” shows “3 products” again.

Choose **Review three sample checks**. Compare each line with the ticket before saving. If the starter is unavailable, choose **Or write checks in your own words** and paste these lines.

```text
See "3 products".
From "3 products", click "Available only", then see "2 products".
From "2 products", click "Clear filter", then see "3 products".
```

Save, review all three checks, confirm coverage if accurate, approve and start the browser. Match the tested build to the release candidate. Select **View full evidence** and use **Next** to compare frames, or select **View replay** for the screenshots. A pass without explicit coverage confirmation appears as **Coverage unreviewed** when no missing requirements were detected. These checks prove only the counts of 3, 2 and 3.

## Change the requirement without spending another run

Return to the first test ticket and add “Clearing the filter also restores Camp Mug.” to its Jira description. Save the description, refresh if needed and check for **Out of date** on the panel and board. Choose **View previous evidence** to see why the earlier result no longer applies. A person must review the updated checks before another run.

Select **Compare with previous checks** to see each current requirement beside its earlier check. Select **Add missing outcome**. If several requirements changed, select **Review the checks** and **Build a check** beside the missing requirement. Confirm the shared click and choose **Add verification**. The new check should read `From "2 products", click "Clear filter", then see "Camp Mug".` The two Clear filter outcomes should share one action. Save the revised plan and inspect **Version history**. Approve only after review. Select **Export Playwright test** to inspect it without another hosted run.

## Try a weak check without running it

On a separate synthetic ticket, enter `Only administrators can see "Delete account".` as the description. Save `See "Delete account".` and inspect coverage. The role restriction should stay open because one visible label cannot prove what an excluded user sees. No browser run is needed.

## Ticket B · Deliberate failure

Give the second ticket this deliberately incorrect requirement.

> Clicking “Available only” from “3 products” shows “1 product”.

Use the following check.

```text
From "3 products", click "Available only", then see "1 product".
```

Review, save, approve and run. Compare **1 product** with the newly visible **2 products**. Select **View failure** to see the outcome, then **Back** to inspect the action. Confirm that the board directs you to the failure.

For your own React, Vue or private staging app, use GitHub Actions or Docker. The hosted Demo Shop path is for compatible static previews.

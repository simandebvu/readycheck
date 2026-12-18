# ReadyCheck | Two-run judge checklist

[Live Jira evidence · 3/4 → 4/4](evidence/rsr-1/) · [Data flow and permissions](DATA-FLOW.md)

18 December 2026 · UI 9.68.0 · [Reviewer guide](REVIEWER-GUIDE.md)

**[Try the no-login simulation](https://qa.simakk.co.za/#walkthrough)** · [Watch the demo](https://www.youtube.com/watch?v=cd7OuHlWR2g) · [See the three Jira panel examples](https://qa.simakk.co.za/#how-it-works)

The simulation uses sample data. To verify the Forge app, use the installed Jira workflow below. Only a site administrator needs the [installation link](INSTALL.md#1-install-on-a-jira-cloud-site). If your team already installed it, [find the app in Jira](https://qa.simakk.co.za/#team).

## Test both shops

**No login or setup.** Open the [original shop](https://readycheck-8qxa73mdg-simandebvus-projects.vercel.app/) and [repaired shop](https://readycheck-8wnusv2ir-simandebvus-projects.vercel.app/) in separate tabs. In each, select **Available only** and then **Clear filter**. Both return three products. The original replaces Camp Mug with Hiking Flask. The repair restores Camp Mug. Reload before repeating.

**Run the actual checks from a terminal** with Node 22 or newer from the repository root. This uses local Chromium against the two public sites and spends no hosted runs.

```sh
npm ci --ignore-scripts
npx playwright install chromium
node runner/search-fixture/live-comparison.mjs
```

Expect 3/3 on the original, 3/4 on that same build, then 4/4 on the repair. The command exits successfully only if it reproduces the intended failure and the repair. The fourth assertion shares the Clear filter click.

**Optional Jira test using two hosted runs.** Use a disposable test project with permission to change its preview. This is an alternative to tickets A and B below. Leave shared project settings alone.

1. Open **ReadyCheck Board (Judge copy) → Set up a live Jira test** in a new project. Save the original shop, connect the browser and choose a QA status in **Setup → Workflow & More**. Copy the guide’s ticket description into a synthetic ticket in that status.
2. Open ReadyCheck and choose **Review four sample checks** or enter the four lines below. Save, review, approve and run. Inspect the failed Camp Mug check and the observed product list.
3. Choose **Setup → Site & Runner → Use repaired shop**, save the preview, reconnect the browser and refresh the issue. Review the target and approve again if requested. Run the unchanged four checks. Compare the two results and their build IDs in history.

```text
See "3 products".
From "3 products", click "Available only", then see "2 products".
From "2 products", click "Clear filter", then see "3 products".
From "2 products", click "Clear filter", then see "Camp Mug".
```

## Start here · Three checks passed on the wrong products

Use a test project with one ReadyCheck installation. If two panels appear, use the one labelled **Judge copy** throughout. Each installation keeps its own settings and results.

If the board is missing or the issue panel’s release board link returns a 404, open the Jira project and select **+** in the project tabs. Scroll past the built-in views to **Apps → ReadyCheck Board (Judge copy) → Add to navigation**. Reload the **project**. Ask a project administrator if you cannot add views.

Use **ReadyCheck Board (Judge copy)** and **ReadyCheck (Judge copy)** on sites with both installations. Open **ReadyCheck Board → Replay the missing mug**. Decide whether the three passing counts are enough. Select **See the Jira edit**, tick **Include check 4 in draft**, then select **Compare recorded runs**. The same four checks go from 3/4 to 4/4. Use **Inspect failure frames → Replay from start** for the evidence or **Explore examples → MCP suggestions** for the illustrated tool sequence. The walkthrough uses recorded Chromium evidence and an illustrated MCP handoff. It changes no Jira data, calls no assistant and spends no runs. The original build returned three items, but Hiking Flask replaced Camp Mug. For the original three-check plan, return to the project and select **See workflow example** (under **What counts as ready?** on configured boards).

The installed replay uses archived frames. The local experiment hashes its own HTML, so its build IDs can differ. Compare the failed assertion and verify that the first two runs share a build.

To reproduce the substitution independently with Node 22 or newer, run these commands from the repository root.

```sh
npm ci --ignore-scripts
npx playwright install chromium
node runner/search-fixture/wrong-three.mjs
```

The local browser first passes three checks, then fails on the missing mug on the same build. On the repaired build all four pass. The manual demo shop below has the correct products. It lets you test the Jira approval and change history yourself.

## Get ready

To save settings or connect the browser, the same account needs both **Administer Jira** and **Administer Projects** for the chosen project. The judging allowance covers up to **10 new Jira sites** with **6 free hosted runs per site**, subject to a shared budget, until 5 February 2027 at 01:00 UTC. Check the allowance for two available runs before trying both tickets.

1. [Install the judge copy](INSTALL.md) on a Jira Cloud test site. Open **ReadyCheck Board**. For the two-ticket exercise below, use manual setup.
2. Select **Use the ReadyCheck demo shop** and save the preview. Connect ReadyCheck’s browser and save an existing QA status. Use synthetic data throughout.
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

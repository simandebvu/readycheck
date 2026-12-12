# ReadyCheck | Two-run judge checklist

12 December 2026 · UI 9.49.0 · [Reviewer guide](REVIEWER-GUIDE.md)

## Get ready

1. [Install the judge copy](INSTALL.md) on a Jira Cloud test site. Open **ReadyCheck Board**. For a recorded example without consuming a run, select **See workflow example**.
2. Select **Use the ReadyCheck demo shop**, save an existing QA status and connect ReadyCheck’s browser. Check the allowance before starting. Use synthetic data throughout.
3. Create two test issues in that status. Open the ReadyCheck panel on each. Use the text below to make the results reproducible. Review any drafted checks before saving.

## Ticket A · Verify a pass with Replay

Give the first ticket this description.

> The page shows “3 products”. Clicking “Available only” shows “2 products” and hides “Camp Mug”. Clicking “Clear filter” shows “3 products” again.

Use these checks in order.

```text
See "3 products".
From "3 products", click "Available only", then see "2 products".
From "3 products", click "Available only", then no longer see "Camp Mug".
From "2 products", click "Clear filter", then see "3 products".
```

Save, review all four checks, confirm coverage if accurate, approve and start the browser. Inspect Replay. A pass without explicit coverage confirmation appears as **Coverage unreviewed** when no missing requirements were detected. Two outcomes share the Available only click.

## Ticket B · Deliberate failure

Give the second ticket this deliberately incorrect requirement.

> Clicking “Available only” from “3 products” shows “1 product”.

Use the following check.

```text
From "3 products", click "Available only", then see "1 product".
```

Review, save, approve and run. Compare **1 product** with the newly visible **2 products**. Open the frame and advance to the result. Confirm that the board directs you to the failure.

## Change the requirement without spending another run

Return to the first test ticket and add “Clearing the filter also restores Camp Mug.” to its Jira description. Save the description, refresh if needed and check for **Out of date** on the panel and board. Inspect the earlier result. A person must review the updated checks before another run.

For your own React, Vue or private staging app, use GitHub Actions or Docker. The hosted Demo Shop path is for compatible static previews. During the judging window each eligible installation starts with 6 free hosted runs, subject to shared capacity, through 5 February 2027 at 01:00 UTC.

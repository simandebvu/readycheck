# ReadyCheck: setup and review guide

ReadyCheck keeps browser evidence connected to the Jira criteria your team approved. The current private Marketplace candidate supports review and saved evidence; browser execution is paused. Installation or approval does not enable a run or create a paid subscription.

## Set up inside Jira

1. Install the approved ReadyCheck version on your Jira test site. Open **ReadyCheck Board** in your project.
2. A Jira administrator with project administration permission saves the supported public synthetic preview URL and QA status.
3. Select **Connect hosted service**. ReadyCheck sets up and verifies the result callback automatically. You do not need a terminal, GitHub token or personal model key.
4. Confirm the saved connection. A paused state is expected while publisher execution is disabled.

## Review a requirement

1. Open the issue and its ReadyCheck panel. Import the ticket text or draft observable criteria, edit them and save. Importing copies text; it does not generate criteria using AI.
2. Select **Review & approve** and confirm the exact saved revision. Saving a draft is not approval.
3. Inspect saved evidence in the panel and the project's Release Board. Approval and Jira workflow status do not establish a test pass.
4. Change a tracked requirement to see earlier clearance become stale. The revised mission needs fresh human approval.

## Browser checks when service access is enabled

A check requires the exact Jira approval, a supported target, an eligible installation, an available attempt and separately enabled publisher capacity. The current candidate does not grant fresh installations live execution. Do not buy model services or send us secrets to work around a paused state.

Supported targets are self-contained public static Vercel previews with fictional test data and the fresh-browser-context reset contract. Private sign-ins, real customer data, production transactions and arbitrary application testing are outside this release.

Use one observable criterion per line. For a transition, identify its starting state:

```text
See "Appointment Desk".
See "No appointment booked".
From "No appointment booked", click "Book appointment", then see "Booking confirmed: Tuesday 10:00".
From "Booking confirmed: Tuesday 10:00", click "Clear booking", then see "No appointment booked".
```

These explicit evidence forms are supported. HTTP/title observations do not verify clicks or other browser behavior. A failed, interrupted or inconclusive reserved attempt consumes an attempt; rejection before reservation does not. No automatic model retries or paid overages are included. Reconnection never resets history.

## License synchronization and shared attempts

For an eligible paid single-site license, ReadyCheck synchronizes the site allowance from Marketplace reporting. It does not trust a user-entered seat count. A missing, stale or unsupported license report shows **Billing synchronization pending** and grants no new attempts. A successful billing sync still cannot exceed separately funded publisher capacity or enable execution. Reports may lag a billing change.

Attempts are shared across projects on the licensed site. Upgrades and downgrades retain used attempts; monthly rollover does not erase results. Multi-instance subscription pooling is not supported in this candidate. The current review build has zero funded runs and paused execution, regardless of any calculated commercial allowance.

## Privacy and assistance

Data leaves Atlassian during authorized hosted processing. Read the [privacy notice](https://readycheck-two.vercel.app/privacy.html) before connecting. Optional [read-only MCP](MCP-READONLY.md) requires separate site/client authorization and cannot approve or execute missions.

[Contact support](SUPPORT.md). Your team retains the release decision; ReadyCheck does not deploy code or automatically mark the issue Done.

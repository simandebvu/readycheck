# ReadyCheck: setup and review guide

ReadyCheck keeps browser evidence connected to the Jira criteria your team approved. The judging allowance covers up to **10 new Jira sites** with **6 free hosted runs per site**, subject to a shared budget, until 5 February 2027 at 01:00 UTC. A person must approve the exact saved checks in Jira before every run. Installing, saving checks or an MCP call never starts a run, and nothing here creates a paid subscription.

## Set up inside Jira

1. Install ReadyCheck on your Jira test site. Open **ReadyCheck Board** in your project.
2. A Jira administrator with project administration permission saves the supported public synthetic preview URL and QA status.
3. Select **Connect ReadyCheck's browser**. ReadyCheck sets up and verifies the result callback automatically. You do not need a terminal, GitHub token or personal model key. Setup also has a checklist and a **Check site** button.
4. Confirm the saved connection. The ticket panel and Setup show "Runs left on this Jira site: N of 6", and "Need more runs? Ask for more" (info@simakk.co.za).

## Review a requirement

1. Open the issue and its ReadyCheck panel. Import the ticket text or draft observable criteria, edit them and save. Importing copies text; it does not generate criteria using AI.
2. Select **Review & approve** and confirm the exact saved revision. Saving a draft is not approval.
3. Inspect saved evidence in the panel and the project's Release Board. Approval and Jira workflow status do not establish a test pass.
4. Edit the ticket description and refresh the open panel to see the prior approval marked **Out of date**. The revised mission needs fresh human approval.

## Browser checks

A check requires the exact Jira approval, a supported target and an available run. Do not buy model services or send us secrets to get more runs. Ask for more at info@simakk.co.za.

For hosted execution use the Demo Shop or a static public HTTPS test site with fictional data, no external script bundles and a `/readycheck-fixture.json` manifest declaring the fresh-browser-context reset contract. Vercel previews waive only the ownership token. Other sites must include the per-project site token in the manifest. Hosted runs without sign-in may include Replay screenshots. Sign-in disables screenshots. If the site asks for a sign-in, Setup has **Test sign-in** for a test account, with an optional authenticator code. Real customer data and production transactions are outside this release. For dynamic apps or private staging, use **Your own runner** through GitHub Actions or Docker. Structured checks need no model key. Screenshots stay off Jira. Choose which verdict or evidence lines to return in [runner setup](runner/own/README.md).

Use one observable criterion per line. For a transition, identify its starting state:

```text
See "Appointment Desk".
See "No appointment booked".
From "No appointment booked", click "Book appointment", then see "Booking confirmed: Tuesday 10:00".
From "Booking confirmed: Tuesday 10:00", click "Clear booking", then see "No appointment booked".
```

These explicit evidence forms are supported. HTTP/title observations do not verify clicks or other browser behavior. A failed, interrupted or inconclusive run uses one of the 6 free runs; a refusal before the run starts does not. No automatic model retries or paid overages are included. Reconnection never resets history.

## License synchronization and shared attempts

Paid plans are not active during the Codegeist judging period. The app is not sold through Marketplace during the hackathon and licensing is off, so the 6 free runs apply instead. The text below describes the planned paid behaviour.

For an eligible paid single-site license, ReadyCheck synchronizes the site allowance from Marketplace reporting. It does not trust a user-entered seat count. A missing, stale or unsupported license report shows **Billing synchronization pending** and grants no new attempts. Reports may lag a billing change.

Attempts are shared across projects on the licensed site. Upgrades and downgrades retain used attempts; monthly rollover does not erase results. Multi-instance subscription pooling is not supported.

## Privacy and assistance

Data leaves Atlassian during authorized hosted processing. Read the [privacy notice](https://readycheck-two.vercel.app/privacy.html) before connecting. Optional [Rovo MCP](MCP-READONLY.md) has four tools (read ticket and checks, explain results, project readiness, suggest checks). It requires separate site/client authorization and can never approve checks or start a run.

[Contact support](SUPPORT.md). Your team retains the release decision; ReadyCheck does not deploy code or automatically mark the issue Done.

# ReadyCheck: reviewer guide

As of 9 December 2026, for the production app. This page lists what to look at for each judging criterion. Facts only.

To try the app first, follow [JUDGE-CHECKLIST.md](JUDGE-CHECKLIST.md). It takes about 5 minutes plus one run of about a minute and a half. Every Jira site that installs gets 6 free runs in ReadyCheck's hosted browser until 5 February 2027 01:00 UTC.

## What the app does

A person writes what a ticket should do as checks. A person approves them in Jira. ReadyCheck opens the preview site in a real browser. An AI model (Anthropic Claude Sonnet) judges each check against the visible page. The result is saved beside the ticket.

## Technological Implementation

What to look at:

1. **Forge modules.** A Jira issue panel named "ReadyCheck", a Jira project page named "ReadyCheck Board", a trigger on issue updates, and an Atlassian MCP server (`rovo:mcp`) with four tools.
2. **Approval is tied to exact checks.** Approve a ticket's checks, then edit the ticket's description. The panel says "Out of date" and "The ticket changed after approval". The old approval and result no longer count.
3. **Approval is checked again before a run.** An approval lasts 24 hours. The run confirmation box says "The approval is checked again before it starts."
4. **A run needs the right ticket status.** Try a run on a ticket that is not in the status chosen in Setup. It is refused with "Move the ticket to the QA status ... before starting a run. Nothing was started."
5. **Duplicate runs are refused.** A ticket cannot be run twice on the same build and checks, unless the run stopped without trying any check. The refusal uses no run.
6. **Run limits.** A run stops if the browser cannot start in 30 seconds or takes more than 10 minutes. The ticket then says the run stopped. Runs are not retried.
7. **Evidence.** After a run, open "What the browser saw", "Screenshot of the last page" and "What the browser did". Each result names the version of the checks it counts for.
8. **History.** Open "Version history". Every saved version and every approval is listed. Entries are never edited or removed.
9. **Site consent.** ReadyCheck only opens a site that serves the marker file `/readycheck-fixture.json`. A site outside `*.vercel.app` must also publish the project's site token in that file.
10. **Sign-in secrets.** A test password and authenticator key are kept in the app's encrypted secret storage in Jira. They are never sent to the AI model.

## Design

What to look at:

1. **Three fixed steps on the ticket panel:** "Write checks", "Approve", "Run in a browser". The header says where you are.
2. **The check picker.** "Add a check" has three types: "Page shows", "Click, then shows" and "Type, then shows". It shows "Will be saved as:" with the finished sentence.
3. **The approval box.** A tick box, "I have read these 3 checks and they describe what this ticket should do.", then one button, "Approve these 3 checks".
4. **One Run button.** When it cannot be pressed, it shows one reason and one next step.
5. **Plain refusals.** Each refusal says whether anything was started. Stopped runs show a line that starts with "What to do:".
6. **The Setup checklist on the board.** Five steps: Preview site, Sign-in, Where checks run, Ticket status, First check. Each step that is not done links to its control.
7. **The board.** Counts for Failed, Out of date, Needs approval, Approved, not run yet, No checks yet and Passed. Tickets that need work are listed first.
8. **Runs left.** The count is on the ticket panel and in Setup. "Need more runs? Ask for more" appears when 2 or fewer are left.

## Potential Impact

What to look at:

1. **Who it is for.** Software teams that track work in Jira and deploy a preview site before QA.
2. **What it replaces.** Opening the preview by hand and checking each acceptance line, then repeating that after a fix.
3. **What stays with people.** A person approves the checks. A person moves the ticket to Done. ReadyCheck never changes a ticket's status.
4. **What is checked today.** Text visible on a page, a click followed by visible text, and typing into a field followed by visible text. Sites must be public https test sites with the marker file, or reached through your own runner.
5. **What is not claimed.** Customer time savings have not been measured. A bare "Must not see" check cannot be confirmed by a browser run; text disappearing is confirmed only as part of an action ("From "A", click "B", then no longer see "X"."), where X must be on the page before the click and gone from the same page after it. Real customer data is not supported in the hosted browser.
6. **Access during judging.** Hosted runs are for up to 10 new Jira sites in total within a shared budget. If it is used up the app says so and nothing is started.

## Innovation

What to look at:

1. **A person's approval gates every AI run.** The model only judges checks that a person read and approved, on the version they approved.
2. **Results expire with the requirement.** When the ticket text changes, the earlier approval and result are marked out of date.
3. **Agents suggest, people approve.** Through MCP a coding agent can read a ticket's checks and suggest up to 12 checks. Suggested checks appear in the panel with a "Suggested by agent" tag. No MCP tool can save a version, approve or start a run.
4. **Your own runner.** Where it is offered, the browser runs inside your own network with your own model key. Jira receives only the result, at the level you chose.

## Presentation

What to look at:

1. [README.md](README.md): what the app is and the 5-minute path.
2. [JUDGE-CHECKLIST.md](JUDGE-CHECKLIST.md): a tick list with what you should see at each step.
3. [INSTALL.md](INSTALL.md): install, setup, your own site, your own runner and the app's refusal messages.
4. [MCP-READONLY.md](MCP-READONLY.md): the MCP tools and how to connect a client.
5. [PRIVACY.md](PRIVACY.md): what data goes where.
6. In the app: the first-time card on the board, and the example checks on the ticket panel, let a new site reach a first result without writing anything.

## What a run sends where

- Jira sends the approved checks, the ticket and site identifiers, the approval details and the preview address to ReadyCheck's hosted service.
- ReadyCheck's browser reads the visible page text and the names of buttons, links and fields on the preview.
- That text is sent to an AI model (Anthropic Claude Sonnet). The result is saved in Jira.
- Full detail: [PRIVACY.md](PRIVACY.md).

Support: info@simakk.co.za

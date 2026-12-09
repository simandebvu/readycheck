# ReadyCheck: judge checklist

As of 9 December 2026, for the production app. The whole list takes about 5 minutes plus one run of about a minute and a half.

You need a Jira Cloud site where you are an administrator, and one project with at least one ticket.

## Install and set up

- [ ] **Install.** Use the installation link in [INSTALL.md](INSTALL.md).
  You should see: **ReadyCheck Board** in the project's Apps menu. Opening the board adds the **ReadyCheck** panel to the project's tickets. On a ticket created later, open the board once, or click the app icon under the ticket title and choose ReadyCheck.
- [ ] **Open ReadyCheck Board.**
  You should see: a card titled "Get started with ReadyCheck" with a **Preview site** field.
- [ ] **Click "Use the ReadyCheck demo shop", then "Save preview".**
  You should see: the address of the demo shop (a public sample catalogue, Field Supply) in the field, then "Preview saved. One step left: connect ReadyCheck's browser."
- [ ] **Under "Ticket status for QA", pick the status that means ready for QA. Click "Save status".**
  You should see: "Saved." beside the button. If the project has no QA status, pick any existing status and use that one in the later step.
- [ ] **Click "Connect ReadyCheck's browser".**
  You should see: "Connected to ReadyCheck's browser. Nothing runs from this page." Setup also shows "Runs left on this Jira site: 6 of 6".

## Write and approve checks

- [ ] **Open a ticket. Open its ReadyCheck panel.**
  You should see: three steps named "Write checks", "Approve" and "Run in a browser".
- [ ] **Click "Try it with example checks".**
  You should see three checks:
  - See "Pack for your next adventure."
  - See "3 products"
  - From "3 products", click "Available only", then see "2 products".
- [ ] **Click "Save 3 checks".**
  You should see: "3 checks are waiting for your approval" and "Nothing runs until someone approves these exact checks."
- [ ] **Read the checks. Tick "I have read these 3 checks and they describe what this ticket should do." Click "Approve these 3 checks".**
  You should see: "Approved. Ready to run in a browser". The approval is recorded under your Jira name. Only a person can approve. Agents cannot.

## Run

- [ ] **Move the ticket to the status you picked in Setup.**
  If you skip this, the run is refused with: "Move the ticket to the QA status ... before starting a run. Nothing was started."
- [ ] **Click "Run browser check".**
  You should see: a box titled "Start one browser check?" with the preview address and "This uses 1 of your 6 remaining runs."
- [ ] **Click "Start the check".**
  You should see: "The browser check is running". You can leave the page. The result is saved on the ticket.
- [ ] **Wait about a minute and a half.**
  You should see: "All 3 checks passed", a section named "What the browser saw", and the folds "Screenshot of the last page" and "What the browser did".
- [ ] **Go back to ReadyCheck Board.**
  You should see: the ticket listed as "Passed", and one fewer run in Setup.

## Optional, no run needed

- [ ] **Edit the ticket's description after approval.**
  You should see: the panel says "Out of date" and "The ticket changed after approval". The old approval and result no longer count for the new ticket text.
- [ ] **Open "Version history" in the panel.**
  You should see: every saved version and every approval. Entries are never edited or removed.
- [ ] **In the panel editor, try "Add a check".**
  You should see three types: "Page shows", "Click, then shows" and "Type, then shows".
- [ ] **Coding agents.** With an MCP client connected (see [MCP-READONLY.md](MCP-READONLY.md)), an agent can read a ticket's checks and suggest checks. Suggested checks show in the tick list with a "Suggested by agent" tag. They still need a person to save and approve them.

## If something stops you

- A run on the same ticket, same checks and same build is refused as a duplicate. It uses no run. The demo shop does not change, so to run again use another ticket or different checks.
- A run that stopped before trying any check can be run again. It uses another run.
- A run stops if the browser cannot start in 30 seconds or the run takes more than 10 minutes. The ticket then says the run stopped.
- With 2 or fewer runs left, "Need more runs? Ask for more" appears. It shows a request with your site's installation id. Send it to info@simakk.co.za. The team answers by email.
- Hosted runs are for up to 10 new Jira sites in total, within a shared budget, until 5 February 2027 01:00 UTC. If the budget is used up the app says so and nothing is started. See "Your own runner" in [INSTALL.md](INSTALL.md).
- Other messages are listed under Troubleshooting in [INSTALL.md](INSTALL.md).

Support: info@simakk.co.za

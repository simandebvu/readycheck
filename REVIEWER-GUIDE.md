# ReadyCheck: reviewer guide

As of 11 December 2026 (UI `9.48.0`). This page lists what to look at for each judging criterion. Facts only.

To try the app first, follow [JUDGE-CHECKLIST.md](JUDGE-CHECKLIST.md). Every Jira site that installs gets 6 free runs in ReadyCheck's hosted browser until 5 February 2027 01:00 UTC.

## What the app does

A person drafts and approves exact acceptance checks in Jira (auto-drafted from ticket prose, suggested by coding agents via MCP, or built in the check picker). ReadyCheck executes those approved checks in a real Playwright Chromium browser—**deterministically from privileged browser state (DOM, URL, console errors, HTTP 4xx/5xx responses) with 0 AI calls per run**—saves milestone progress, step-by-step Replay screenshots, and failure diagnostics beside the ticket, marks proof **Out of date** whenever the ticket changes, and exports approved checks to runnable Playwright `.spec.ts` tests in one click.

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

1. **Three clear workflow steps & independent readiness facts:** Fresh tickets guide you through "Write checks", "Approve", and "Run in a browser". Saved tickets surface **Checks**, **Coverage**, and **Approval** as three independent, color-coded facts so a pass with coverage gaps or expired approval never reads as a green reviewed pass.
2. **The check picker.** "Add a check" leads with three core types ("Page shows text", "Click something", "Type something") plus an expandable section for anchored hide/keep assertions, URL assertions, zero JS errors, and zero HTTP 4xx/5xx requests. It previews the exact check sentence live ("Check: ...") before adding to the draft.
3. **The approval box.** An explicit confirmation checkbox ("I have read these N checks and they describe what this ticket should do.") plus coverage confirmation, then one button ("Approve these N checks").
4. **One Run button.** When it cannot be pressed, it shows one reason and one next step.
5. **Plain refusals.** Each refusal says whether anything was started. Stopped runs show plain-language guidance starting with "What to do:", keeping raw technical strings folded under Technical details.
6. **The Setup drawer on the board.** Tabbed Setup (`Checklist`, `Site & Runner`, `Sign-in`, `Workflow & More`) covering Preview site, Sign-in, Where checks run (Hosted vs. Your own runner with Docker or GitHub Actions CI), Ticket status, Approval validity (24h, 3d, 7d recommended for active sprints, or no time expiry), and First check.
7. **The board.** Interactive breakdown bar with legend and filter counts (`Failed`, `Out of date`, `Coverage gaps`, `Approval expired`, `Reviewed pass`, etc.). Open tickets that need attention are listed first; completed Jira tickets are hidden by default with a toggle to inspect them.
8. **Runs left & Export.** The allowance count is shown on the ticket panel and in Setup ("Need more runs? Ask for more" appears at 2 or fewer remaining). Tickets and the Board support 1-click Copy and `.spec.ts` download for Playwright CI export.

## Potential Impact

What to look at:

1. **Who it is for.** Software teams that track work in Jira and deploy a preview site before QA.
2. **What it replaces.** Opening the preview by hand and checking each acceptance line, then repeating that after a fix.
3. **What stays with people.** A person approves the checks. A person moves the ticket to Done. ReadyCheck never changes a ticket's status.
4. **What is checked today.** Eleven deterministic check shapes: visible text, click/type followed by visible text, anchored disappear/persist assertions (`no longer see` / `still see`), URL path assertions (`URL contains`, `Click opens URL`), zero JS console errors (`No console errors`), and zero HTTP 4xx/5xx responses (`No failed requests`). Static public HTTPS previews run in ReadyCheck's hosted browser; dynamic SPAs (React/Next.js/Vue) and private staging run via your own runner (GitHub Actions one-shot CI or Docker).
5. **What is not claimed.** Customer time savings have not been measured. A bare "Must not see" check cannot be confirmed by a browser run; text disappearing is confirmed only as part of an action ("From "A", click "B", then no longer see "X"."), where X must be on the page before the click and gone from the same page after it. Real customer data is not supported in the hosted browser.
6. **Access during judging.** Hosted runs are for up to 10 new Jira sites in total within a shared budget. If it is used up the app says so and nothing is started.

## Innovation

What to look at:

1. **Compile/approve once, score deterministically from browser state (0 AI calls per run).** Instead of asking an LLM to judge every QA run (slow, expensive, prone to false passes), ReadyCheck separates authoring from scoring: humans approve exact observable checks once, and Playwright scores every build deterministically from privileged browser state (DOM transitions, anchored hide/keep continuity, URL navigation, JS console errors, and HTTP 4xx/5xx telemetry) with continuous milestone progress (`e.g. 8/8 · 100%`).
2. **Requirement-drift staleness & obligation-level coverage mapping.** Ticket descriptions are split into individual obligations mapped live against saved checks (flagging exact gaps), and editing the ticket immediately invalidates prior approvals and results (`Out of date`).
3. **Closed-loop coding agent workflow via Atlassian MCP.** Through four Rovo MCP tools, coding agents read ticket checks and exportable Playwright specs, inspect structured milestone progress and captured HTTP 4xx/5xx / JS console failure diagnostics (`rc-mcp-explain`), and propose draft checks (`rc-mcp-suggest-checks`). No MCP tool can approve or start a run—the agent writing code can never grade its own homework.
4. **Zero-API-key own runner & 1-click Playwright `.spec.ts` export.** Teams testing private staging apps or SPAs can run `runner/own` inside Docker with `READYCHECK_MODEL_KIND=deterministic` (no LLM API key, zero page text egress) and export any approved ticket—or the entire Release Board—straight into CI-ready Playwright `.spec.ts` regression tests.

## Presentation

What to look at:

1. [README.md](README.md): what the app is and the 5-minute path.
2. [JUDGE-CHECKLIST.md](JUDGE-CHECKLIST.md): a tick list with what you should see at each step.
3. [INSTALL.md](INSTALL.md): install, setup, your own site, your own runner and the app's refusal messages.
4. [MCP-READONLY.md](MCP-READONLY.md): the MCP tools and how to connect a client.
5. [PRIVACY.md](PRIVACY.md): what data goes where.
6. In the app: the first-time card on the board, and the example checks on the ticket panel, let a new site reach a first result without writing anything.

## What a run sends where

- Jira sends the approved checks, the ticket and site identifiers, the approval details, and the preview address to ReadyCheck's hosted service (or queues them for your own runner over outbound-only HTTPS).
- **Deterministic structured checks (default, 0 AI calls):** Playwright executes and scores every approved check directly from privileged browser state (DOM text, controls, URL, console errors, and HTTP 4xx/5xx status codes). No page text is sent to any LLM.
- **Optional AI drafting or free-text fallback:** Only when a user explicitly invokes AI drafting (or runs an unstructured free-text check on a model-enabled runner) does ticket/page text go to Claude Sonnet (Anthropic). Even then, browser observations still decide the verdict, and credentials/secrets are never sent to any model.
- **Your own runner (GitHub Actions CI or Docker):** Runs entirely inside your network with `READYCHECK_MODEL_KIND=deterministic` (0 LLM API keys), zero screenshots uploaded to Jira by design, and strict egress policies (`VERDICT_ONLY`, `REDACTED_LINES`, or `FULL`).
- Full detail: [PRIVACY.md](PRIVACY.md).

Support: info@simakk.co.za

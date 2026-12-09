# ReadyCheck: install and setup

As of 9 December 2026, for the production app.

ReadyCheck is a Jira Cloud app. A person writes what a ticket should do as checks. A person approves them in Jira. ReadyCheck then opens the preview site in a real browser, an AI model (Anthropic Claude Sonnet) chooses the approved clicks and typed values, the browser confirms each check by finding its exact text on the page, and the result is saved beside the ticket.

## 1. Install

[Install ReadyCheck in Jira](https://developer.atlassian.com/console/install/83212451-da57-4dad-8dff-67739c26869d?signature=AYABeO%2FIBL6J3GQuZXO3d2tTjL8AAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBijLmbhMa8wr2z5vcLMnytwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDITqKUy3LzM1lI8ZhAIBEIA7aPTGGzH3PWomqhCOa5EXwNI2xj0%2Bbu%2B6AvObVWJ6tAMxvEfkbatBxgNinpwvX53gSACV3%2BbFBUE0EpIAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEGicFQdYUXIr9z8ccABaAxAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMUWad8YhIpTm33ibUAgEQgDvifDmDBoxc%2BWmyRyWo%2BSQYVI98mFRJGlDLOPtntqSVA96kJJLFBAWuKVXCLbMD2TF5XoGfuiUM%2BBR3EwAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEATDNDcc73LUQUv%2BY3YgsS1YAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyh1JKZ0NXKnVLyuMECARCAO1m3T13QhaA4%2Ffs9KQyEAs%2FnDF6m%2BjsOoEChK60VuRv9QVr%2BOslM%2F3OpzYZ2Qag52eYIEH5SS345r0EGAgAAAAAMAAAQAAAAAAAAAAAAAAAAALlRNBlbWt2SxQ6kMF64je%2F%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJ7RFrwD0RUuSCXA%2FCuJMpnjFJMxLvBBj7Ou%2FGE918eot1RWwkPAFID3Ri0PBLlIagOIih0Lz0Fj7zBpsnFVwdkcYY%3D&product=jira)

1. Use a Jira Cloud site where you are an administrator.
2. Open the link, choose the site and review the requested permissions.
3. After install, tickets have a **ReadyCheck** panel and each project has **ReadyCheck Board** in its Apps menu.

Every Jira site that installs gets 6 free runs in ReadyCheck's hosted browser. This lasts for the Codegeist judging period, until 5 February 2027 01:00 UTC. No terminal, API key or payment details are needed.

## 2. Set up a project (demo shop)

Setup needs a Jira administrator with project administration access.

1. Open the project's **ReadyCheck Board**.
2. Click **Use the ReadyCheck demo shop**. It fills in a public sample catalogue called Field Supply. Click **Save preview**.
3. Under **Ticket status for QA**, pick the status that means ready for QA. Click **Save status**. Checks can run when a ticket is in this status. ReadyCheck never changes a ticket's status.
4. Click **Connect ReadyCheck's browser**. Connecting does not start a run.

Setup shows a checklist of five steps: Preview site, Sign-in, Where checks run, Ticket status, First check. It also shows "Runs left on this Jira site: N of 6".

## 3. Write, approve and run

1. Open a ticket and its **ReadyCheck** panel.
2. Click **Try it with example checks**. These three checks describe the demo shop:
   - See "Pack for your next adventure."
   - See "3 products"
   - From "3 products", click "Available only", then see "2 products".
3. Click **Save 3 checks**.
4. Read the checks. Tick "I have read these 3 checks and they describe what this ticket should do." Click **Approve these 3 checks**. Only a person can approve. Approving needs the Edit Issues permission on the ticket.
5. Move the ticket to the status you picked in Setup.
6. Click **Run browser check**. A box asks "Start one browser check?". Click **Start the check**.
7. Wait about a minute and a half. The result appears on the ticket on its own.

### Writing your own checks

The panel's **Add a check** picker writes three types:

| Type in the picker | Saved as |
| --- | --- |
| Page shows | `See "TEXT".` |
| Click, then shows | `From "BEFORE", click "CONTROL", then see "AFTER".` |
| Type, then shows | `From "BEFORE", fill "FIELD" with "VALUE", then see "AFTER".` |

- Use the exact text as it appears on the page.
- A ticket can have up to 12 checks.
- **Draft from the ticket** drafts checks from the quoted text in the ticket, without AI.
- A fill check is refused if the field name looks like a password, card, key, secret or token field.
- You can also write checks in your own words. A browser run may not be able to confirm those.

### Rules for approvals and runs

- An approval lasts 24 hours. After that the panel asks you to approve again.
- If the checks or the ticket change, the approval is cancelled and the panel says "Out of date".
- Each run uses one run, even if it is interrupted. Runs are not retried or refunded.
- A ticket cannot be run twice on the same build and checks. The exception is a run that stopped before trying any check. That one can be run again, and it uses another run.
- A run stops if the browser cannot start in 30 seconds or the run takes more than 10 minutes. The ticket then says the run stopped.
- ReadyCheck never moves a ticket to Done.

## 4. Use your own site instead of the demo shop

You can check any public https test site that serves the ReadyCheck marker file. No real customer data. Test accounts only.

1. Add a file named `readycheck-fixture.json` at the top level of the site, so it opens at `/readycheck-fixture.json`. Setup shows the exact content under **How to add the marker file**. Without a site token it is:

   ```json
   {"protocol":"readycheck-browser-v1","synthetic":true,"reset":"fresh-browser-context","persistence":"browser-only"}
   ```

2. In Setup, enter the home address of the site in **Preview site**, with nothing after the slash. Click **Save preview**.
3. If the site is not on `*.vercel.app`: under **Site token** click **Create**, then **Copy marker file**. Publish that file on the site. It lists the token under `owners`. Serve it as `application/json`. Then click **Check site**. Check site does not start a run.
4. Click **Connect ReadyCheck's browser** again. The connection is tied to the preview address.

Rules from Setup:

- The home page must not load script files.
- The address cannot be an IP address and cannot use a port.
- The site token shows that the owner of the site agreed to these checks. It is not a password. **Replace** makes a new token and the old one stops working at once.
- Optional: add `"build":"your-build-name"` to the marker file to show a build name on the ticket.

### Optional test sign-in

Only needed if the site asks visitors to sign in.

1. In Setup, under **Sign-in (optional)**, choose **Test account (username and password)**.
2. Enter the **Sign-in page** (for example `/login`), **Test username** and **Test password**. The **Authenticator setup key** is optional, for sites that ask for a 6-digit code.
3. Click **Save test account**.
4. Click **Test sign-in** to check that the account can sign in. A test is not counted as a run.

The password and authenticator key are kept in the app's encrypted secret storage in Jira. The username and password are sent to ReadyCheck's browser to sign in. The key stays in Jira and only a 6-digit code is sent. The password, key and code are never sent to the AI model. Use test accounts only, never a real person's login.

## 5. Your own runner

"Your own runner" is the fallback when hosted runs are used up, and the option for sites that are not public. The browser runs inside your network. These runs do not use the site's hosted runs.

Where it is offered, Setup shows two choices under **Where checks run**: **ReadyCheck's browser** and **Your own runner**.

1. Choose **Your own runner**. Enter the **Site to check**. Choose **What the result shows in Jira**: "Pass or fail only", "Short lines, sensitive text hidden" or "Full evidence lines". Click **Save**. Changing this means approving checks again.
2. Click **Pair runner**. Jira shows a pairing code once. It is valid for 10 minutes.
3. Follow the three steps Jira shows with the code: build the runner image with Docker from the ReadyCheck source folder, put the shown lines in a file named `runner.env` with your own model name and model key, then start the runner.
4. Click **Test connection** to see whether the runner has checked in.
5. Approve checks and run from the ticket as usual.

What to know:

- You need Docker, the ReadyCheck source folder and your own model key. The model key is never entered in Jira.
- The runner connects out to Jira. ReadyCheck never receives a password and never contacts your site.
- Page content goes to your model endpoint, not to ReadyCheck. Jira receives only the result, at the level you chose. The ticket shows it as "Verified by your runner".
- One runner per Jira project.

## 6. What a run sends where

- Jira sends the approved checks, the ticket and site identifiers, the approval details and the preview address to ReadyCheck's hosted service.
- ReadyCheck's browser opens the preview and reads the visible page text and the names of its buttons, links and fields.
- An AI model (Anthropic Claude Sonnet) reads that text to choose the next approved click or typed value. It does not decide pass or fail: a check passes only when the browser itself finds the exact approved text on the page after the action. The result is saved in Jira.
- Full detail, including storage and deletion: [PRIVACY.md](PRIVACY.md).

## 7. Coding agents (MCP)

The app has an Atlassian MCP server with four tools. Three read a ticket's checks, its results and a project summary. One lets an agent suggest up to 12 checks for a ticket. A suggestion appears in the panel's tick list. Only a person can save and approve it. No tool can approve or start a run. See [MCP-READONLY.md](MCP-READONLY.md).

## 8. Troubleshooting

These are the app's own messages. A refusal that says "Nothing was started" uses no run.

### Runs left

| Message | What to do |
| --- | --- |
| "This Jira site has used all its free hosted runs. Ask for more runs, or use your own runner to keep testing. Nothing was started and no run was used." | Click **Ask for more** under the Run button or in Setup. Send the shown request to info@simakk.co.za. |
| "The free hosted runs for this review period are all taken. Ask for more runs, or use your own runner to keep testing. Nothing was started and no run was used." | The shared budget for new sites is used up. Ask for more runs by email, or use your own runner. |
| "No runs are left on this Jira site. Nothing was started." | Same as the first row. |
| "ReadyCheck's browser has no runs available right now. Try again later, or use your own runner. Nothing was started and no run was used." | Try again later, or use your own runner. |
| "ReadyCheck's browser is paused. Nothing was started and no run was used." | Wait until ReadyCheck's browser is switched back on, then run again. |
| "ReadyCheck's browser is not taking runs right now. Nothing was started and no run was used." | Try again later or contact support. |
| "This Jira site is not enabled for ReadyCheck's browser. Use your own runner, or contact support to have this site enabled. Nothing was started and no run was used." | Email info@simakk.co.za, or use your own runner. |

"Need more runs? Ask for more" appears when 2 or fewer runs are left, or after a run was refused for lack of runs. It opens a box with a ready-made request that holds your site's installation id. **Copy request** copies it. **Open email** opens your email program. Nothing is sent from Jira. The team answers by email.

### Starting a run

| Message | What to do |
| --- | --- |
| "Move the ticket to the QA status ... before starting a run. Nothing was started." | Move the ticket to the status named in the message, then run again. |
| "These checks need a current approval before they can run. An approval lasts 24 hours. Approve the checks in the ReadyCheck panel, then start the run again." | Approve the checks again, then run again. |
| "You need the Edit Issues permission on this ticket to start a run. Nothing was started." | Ask a project admin for the Edit Issues permission. |
| "This project is not connected to ReadyCheck's browser yet. A Jira admin can connect it on the ReadyCheck release board." | In Setup, click **Connect ReadyCheck's browser**. |
| "This project needs connecting to ReadyCheck's browser again in ReadyCheck Setup. Nothing was started and no run was used." | In Setup, connect again. This happens after the preview address changes. |
| "ReadyCheck could not confirm that its browser is ready. Try again in a minute. Nothing was started and no run was used." | Wait a minute and run again. Contact support if it keeps happening. |
| "These checks already ran on this build. No run was started and none was used. Deploy a new build to the preview, then run again." | Deploy a new build, or use another ticket or different checks. |
| "The approved checks changed, or the run was not confirmed. Refresh, read the approved checks and start the run again." | Refresh the ticket and start again. |
| "The saved preview address changed. Refresh, check the address and start the run again." | Refresh the ticket and start again. |
| "The saved test account belongs to another preview site. Save it again on the ReadyCheck release board. Nothing was started." | Save the test account again in Setup. |

### During a run

When a run stops or cannot be confirmed, the ticket shows the reason and a line that starts with "What to do:". Examples:

| What to do line | Cause |
| --- | --- |
| "The run stopped before it reached a result. Run again, and contact support if it keeps happening." | The run stopped, for example because the browser could not start in 30 seconds or the run took more than 10 minutes. |
| "The run did not report back, so nothing was checked. Run it again. If you use your own runner, first check that it is still running on its machine." | No result arrived. A hosted run that does not report back within 15 minutes is marked as not confirmed. |
| "The page did not respond to that control. Open the preview and try it by hand, then run again." | A click or typed value had no effect in time. |
| "The preview page could not be opened or has changed. Check that the preview is up and has not changed, then run again." | The preview was down or changed during the run. |
| "The run is not allowed to leave the approved preview or send form posts to a server. Keep the checks on the preview pages, or ask an admin to allow form submissions for test accounts in Setup." | A check led off the preview site or tried to submit a form. |
| "The page opened a new window, which a run cannot follow. Change the check so it stays on one page, then run again." | Pop-up or new tab. |
| "The test account was not accepted. Check its email and password in ReadyCheck Setup, then run again." | Sign-in failed. |
| "The site asked for a 6-digit code. Ask a project admin to save the authenticator setup key in ReadyCheck Setup, then run again." | The site needs an authenticator key. |
| "Ask a project admin to open ReadyCheck Setup, copy the marker file with the site token to the site, and press Check site. Then run again." | A site outside `*.vercel.app` could not be verified. |
| "The approval or the checks changed during the run. Approve the current checks, then run again." | The ticket, checks or approval changed while the run was in progress. |

### Your own runner

| Message | What to do |
| --- | --- |
| "No runner is paired with this project. A Jira admin can pair one on the ReadyCheck release board. Nothing was started." | Pair a runner in Setup. |
| "Own-runner checks are not switched on for this site. Nothing was started." | Your own runner is not available on this Jira site. Contact support. |
| "A run is already waiting for your runner. Nothing was started." | Wait for it to finish, then run again. |
| "Runner paired but not seen for N min. Start it." | Start the runner on its machine. |
| "Daily limit for your own runner reached. Nothing was started." | Try again tomorrow. |

## Support

Email info@simakk.co.za. Never send passwords, API keys or model keys.

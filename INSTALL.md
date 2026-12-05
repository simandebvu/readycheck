> Flight Deck release — 5 December 2026: product 6.0.0 / Forge production 5.4.0. Execution remains disabled and Jira approval mandatory. Three read-only MCP tools were verified earlier on production 5.1.0; MCP code and access are unchanged by this UI refresh.

# ReadyCheck 6.0.0 — judge setup

## Install and inspect in Jira

[Install ReadyCheck in Jira](https://developer.atlassian.com/console/install/e4b6a6ad-e7b2-4eba-a31d-9c95e8f8c947?signature=AYABeBDyxQuEUQrgEmPRkb5kOzMAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBEHCVEtmajVEb969bLtizzgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDPGRW5caLhflEJb%2BUgIBEIA7L%2B%2FnL8vlrOG1GXqQ5obYgUa8sevuMHaHd2dNRzKgMJe5vKRascoH0JusdB0FiP4RptrW63lbLT8mdcoAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHr8tca8P%2FMEJi446raGhf5AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMG4Ape2bQnDm7uWKVAgEQgDuhJXul3Tynplkv9VNWhnE%2FLDSxvt4e1i4gOaklfD2zmQ9JByuDZ1Y7Bjd0g3Ewgi73%2B%2FCBS9yCmsv9OgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAe6M62CYN3YH8uGXZMar4dIAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyn6Zuf8jZm9uhzraECARCAO2H0wreublk%2BIeTgsszukW1iStU3VjyTJrlHj6ftQANcTRi9Qu3DjGrpYYOZzDjVCYhRft%2FE5TzvQ4S4AgAAAAAMAAAQAAAAAAAAAAAAAAAAAHVfOxJDfUmCO6vl7CC4p6T%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLlXyDBGePfK91ADdBGWCYqyD7YuDsjmUfouclS0YW3xOE%2Ftux%2B1NUTz%2BQe69%2BVeETX9Dthmii8z6ZpnnOAMpiaPMY%3D&product=jira)

This existing production sharing link belongs to the promoted app. Product 6.0.0 uses Forge version 5.4.0. Earlier production upgrades were verified on existing Free judge installations; a brand-new installation before this Flight Deck refresh passed rehearsal on simakk-readycheck-six on 5 December 2026. No publisher account is required for installing on your own eligible Jira site.

1. Use a Jira Free test site where you are an administrator. Review the installation permissions. Stop if a paid plan, trial or payment details are required.
2. Open a fictional issue and add/open its ReadyCheck panel. Draft and save criteria in Jira. Approval is a separate explicit confirmation, tied to the saved revision. Editing requires renewed approval.
3. Expect **Paused in judge build** and **zero additional runs authorized**. Installation, saved criteria and approval do not activate a runner. Do not add keys, runner credentials or execution allowances for judging.
4. Open **ReadyCheck Board** in the project navigation. A new site has no historical results: UNVERIFIED, NOT STARTED or AWAITING APPROVAL is expected, not an error or pass.
5. Optionally follow [MCP-READONLY.md](MCP-READONLY.md). Site administrators must explicitly authorize tool exposure and users must consent to their client. No model conversation is needed.

Shared preview/repository/QA settings require both global Jira administrator and project administration permissions. The board reads up to 25 accessible issues and declines a score for incomplete results. Readiness measures evidence coverage, not permission to ship.

## Fresh-install rehearsal — completed 5 December 2026

ReadyCheck was installed through the public sharing link on **simakk-readycheck-six**, after Atlassian confirmed Jira **Free**. The Free signup unexpectedly provisioned a Premium trial; it was explicitly downgraded to Free before app installation. No payment details were supplied. Verify the actual plan rather than relying on the signup URL.

- The fresh board loaded without a 404 and showed **UNVERIFIED**, zero tickets and zero passes.
- Synthetic KAN-1 saved three criteria as revision 1; the same revision survived a full Jira page refresh.
- **Review & approve** opened a separate exact-revision confirmation. We selected **Go back** and left the mission unapproved.
- The board then showed **1 Awaiting approval**, **0 Verified passed**, and three saved criteria.
- Both execution paths stayed disabled. MCP was not enabled on this site. No model or browser test was run.

The installing account was both the site administrator and app publisher; this is a fresh-site test, not independent non-publisher validation. The fixture is private to authorized site users.

**Ticket import:** production 5.4.0 preserves Jira paragraph, list-item and hard-break boundaries. Import from ticket remains literal text for your review: remove setup prose/headings before saving criteria. The correction passed 240 offline tests and live development and production import checks. Source formatting corrections may mark older missions stale; review and approve a fresh revision rather than reusing an old approval.

## Inspect the saved judge fixture

Existing authorized users of simakk-readycheck-judges can inspect KAN-1: saved revision 1, three criteria, DRAFT/unapproved, no test result. Its project board shows one awaiting approval and zero passes. This site is evidence of verification, not a promise of anonymous access. On your own site substitute your own issue/project keys; historical results are not seeded automatically.

## Inspect the archive offline

Extract the ZIP, enter `readycheck-release`, and use Node.js 22+:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run judge:rehearse
```

npm may download ordinary dependencies; use `--offline` if cached. Rehearsal blocks external HTTP, builds locally, runs recorded/mocked tests and verifies the disabled entry point. No Jira account, token or model key is required. One test needs a localhost listener. Historical live evidence is labelled separately.

## Optional: independently install source in development

This creates your own development app, separate from the production sharing-link route. Use only a free developer/test site and stop if a paid trial or billing is required.

1. Install dependencies and run the offline rehearsal above. Install the Forge CLI using Atlassian's getting-started instructions and sign in privately. Never put tokens in this package.
2. In `forge/`, run `forge register` to obtain **your own app ID** before deploying. Do not deploy against the packaged publisher registration. Run `npm ci --ignore-scripts --no-audit --no-fund` in `forge/` as well.
3. Set development variables with `forge variables set --environment development READYCHECK_MAX_RUNS 0` and the same command for `READYCHECK_SCRIPTED_MAX_RUNS 0`. Set `READYCHECK_EXECUTION_MODE BROWSER_AGENT`. Do not configure a runner secret, Gemini key, positive allowance or repeat permission.
4. Run `forge lint`, then `forge deploy --environment development`, then `forge install --environment development --product jira --site YOUR-SITE.atlassian.net`. Review permissions before installation. This guide does not authorize changes to the publisher's app or production.
5. Open a synthetic ticket → ReadyCheck. Draft, edit and save criteria in the panel. Review & approve requires explicit confirmation; edits invalidate approval. Keep execution paused. A new installation has no saved results, so an empty board is expected.
6. Use your new app ID and own test site in the MCP guide. Optional public preview mapping is documented in HOSTED-SETUP.md; it is unnecessary for read-only mission inspection.


## Permissions and privacy

Forge scopes remain read:jira-work, write:jira-work, storage:app, broader than one issue. MCP client consent is read-only but does not remove the installed app's write scope. Data is stored in installation-scoped Forge storage; the approved privacy notice explains project reads, stale-event processing and MCP client sharing.

[Public privacy notice](https://readycheck-two.vercel.app/privacy.html) · Support: info@simakk.co.za.

## Scoped preview checks — production 5.4.0

Preview checks verify only HTTP response status and document title. The panel labels supported checks separately from criteria requiring browser evidence. Preview-only passes never count as verified browser passes on the Board. Execution remains disabled; approval is mandatory and cannot enable a run. The refreshed archive passes 248 offline tests, including a second synthetic appointment app whose broken booking action remains unverified. Tests use local mocked responses, not a live deployment of that second app.

## Flight Deck UI refresh — production 5.4.0

The panel uses Criteria → Approval → Test evidence. Use Import from ticket, Save criteria, then Review & approve. Confirmation concerns an exact criteria revision; it does not accept a release or enable execution. HTTP/title checks and browser journeys remain separate. The Flight Recorder identifies the earlier browser-agent pilot separately from hosted Gemini evidence.

The Board uses a browser-evidence coverage gauge and clickable status tiles. Project & preview settings opens shared mappings; saving them never grants approval. A fresh project normally shows Awaiting first verification. The gauge uses SVG dimensions to render correctly under Forge restrictions without new permissions. Both execution allowances remain zero.

# ReadyCheck — judge installation and testing

Product 6.0.0 · Forge production 5.10.0 · updated 6 December 2026.

ReadyCheck connects a Jira requirement, a person's approval, the matching preview and browser evidence. Start with the review workflow below. Live execution is currently disabled; installing or approving a mission does not enable it.

## Install and review on your own Jira site

[Install ReadyCheck in Jira](https://developer.atlassian.com/console/install/e4b6a6ad-e7b2-4eba-a31d-9c95e8f8c947?signature=AYABeBDyxQuEUQrgEmPRkb5kOzMAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBEHCVEtmajVEb969bLtizzgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDPGRW5caLhflEJb%2BUgIBEIA7L%2B%2FnL8vlrOG1GXqQ5obYgUa8sevuMHaHd2dNRzKgMJe5vKRascoH0JusdB0FiP4RptrW63lbLT8mdcoAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHr8tca8P%2FMEJi446raGhf5AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMG4Ape2bQnDm7uWKVAgEQgDuhJXul3Tynplkv9VNWhnE%2FLDSxvt4e1i4gOaklfD2zmQ9JByuDZ1Y7Bjd0g3Ewgi73%2B%2FCBS9yCmsv9OgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAe6M62CYN3YH8uGXZMar4dIAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyn6Zuf8jZm9uhzraECARCAO2H0wreublk%2BIeTgsszukW1iStU3VjyTJrlHj6ftQANcTRi9Qu3DjGrpYYOZzDjVCYhRft%2FE5TzvQ4S4AgAAAAAMAAAQAAAAAAAAAAAAAAAAAHVfOxJDfUmCO6vl7CC4p6T%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLlXyDBGePfK91ADdBGWCYqyD7YuDsjmUfouclS0YW3xOE%2Ftux%2B1NUTz%2BQe69%2BVeETX9Dthmii8z6ZpnnOAMpiaPMY%3D&product=jira)

1. Use a Jira Free test site where you are an administrator. Review the requested permissions. No paid trial or payment details are needed for this review workflow.
2. Open a fictional ticket and its ReadyCheck panel. Import ticket text, edit observable acceptance criteria and save them. Import copies text; it does not generate criteria with AI.
3. Choose Review & approve. Confirm only the exact saved criteria you intend to approve, or cancel. Approval is separate from saving and remains mandatory for every live browser mission.
4. Open the ReadyCheck Release Board. A new installation has no browser evidence; unverified or awaiting-approval states are expected. Approval alone is not a pass.
5. Edit tracked requirements to inspect drift invalidation. A changed mission needs fresh approval; old evidence must not certify it.

Fresh installations do not receive our private GitHub/VPS credentials, registered runner installation, or execution allowance. Keep execution disabled. Do not create paid accounts or add provider keys for the review steps above.

## Inspect the passing judge test

On 6 December, one explicitly authorized test started through the Jira button on our configured judge site. The hosted Playwright browser used Sonnet decisions and returned a signed result to Jira: **6/6 criteria passed**, with three observations and two actual clicks. The catalogue began with three products, Available only showed two, and Clear filter restored three. It used three of four permitted requests, with zero automatic retries. The prior inconclusive attempt remains in history.

- [GitHub run and diagnostic log](https://github.com/simandebvu/readycheck/actions/runs/47661503711)
- [Saved result and explanation](https://github.com/simandebvu/readycheck/blob/main/evidence/judge-live-repaired/RESULTS.md)
- Bundled evidence: `evidence/judge-live-repaired/result.json`.
- Existing authorized users of `simakk-readycheck-judges` can inspect KAN-1: approval event revision 3, six criteria, latest result PASSED and execution disabled. This site is not anonymous or automatically accessible to new judges.

This is a recorded live synthetic success, not a newly executed check when you open these files. It does not establish general reliability or customer time savings.

## Live access boundary

The passing test proves the configured publisher-hosted path. It does not make every fresh installation runnable. Access to the configured site must be arranged with the project owner, and any further run requires both current Jira approval and separate operator authorization within the remaining lifetime budget. No further run is authorized by this guide. Contact **info@simakk.co.za** for access questions; do not email credentials.

An operator would need to bind the exact installation, issue, repository, deployment, approved mission and private connections, verify the existing budget, then authorize a bounded window. See HOSTED-SETUP.md. Do not reset, refund or copy the authoritative ledger. Approval is never inferred from a chat, a deployment or a passing prior run.

## Offline rehearsal — no model calls

Download the source/evidence ZIP from [the release](https://github.com/simandebvu/readycheck/releases/tag/readycheck-6.0.0), extract it and enter `readycheck-release`. Use Node.js 22+ and Python 3:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run judge:rehearse
python3 -m unittest discover -s runner/vps -p 'test_*.py'
node --test runner/vps/package.test.mjs
```

Dependency installation may fetch public packages; with a populated cache, use `npm ci --offline --ignore-scripts --no-audit --no-fund`. The rehearsal blocks external HTTP, uses synthetic fixtures/recorded responses and checks the disabled entry point. One test uses a loopback listener. It does not call Jira or a model. Rebuilding creates local artifacts only; it does not deploy.

The archive includes the deployed Forge artifacts, matching backend source, guarded runner source, the repaired VPS instruction template and sanitized saved evidence. No private connections, keys, authoritative money ledger or installed dependencies are included. `FILES.sha256.json` covers the payload and `SHA256SUMS.txt` verifies the ZIP. The stored passing result is separate from the offline test results.

## Read-only MCP and preview checks

Optional [MCP setup](MCP-READONLY.md) requires separate site/client consent. The three tools expose context, saved-result explanations and project readiness; they cannot approve or run a mission. Existing access is unchanged. Recorded production MCP verification is historical, not a new MCP test in this refresh.

HTTP/title preview checks are distinct from interactive browser evidence. They do not prove clicks or behavior, and remain disabled. Human release acceptance stays in Jira; ReadyCheck never marks the issue Done or merges code.

## Privacy and support

[Privacy notice](https://readycheck-two.vercel.app/privacy.html) covers Forge, GitHub Actions, private VPS and Anthropic processing for explicitly enabled runs. Use synthetic data. Support: info@simakk.co.za.

Earlier fresh-install verification on 5 December remains historical. This refresh is a source/package rehearsal and a saved configured-site result; it is not a new-site execution test.

# ReadyCheck judge installation

[Install ReadyCheck in Jira](https://developer.atlassian.com/console/install/e4b6a6ad-e7b2-4eba-a31d-9c95e8f8c947?signature=AYABeBDyxQuEUQrgEmPRkb5kOzMAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBEHCVEtmajVEb969bLtizzgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDPGRW5caLhflEJb%2BUgIBEIA7L%2B%2FnL8vlrOG1GXqQ5obYgUa8sevuMHaHd2dNRzKgMJe5vKRascoH0JusdB0FiP4RptrW63lbLT8mdcoAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHr8tca8P%2FMEJi446raGhf5AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMG4Ape2bQnDm7uWKVAgEQgDuhJXul3Tynplkv9VNWhnE%2FLDSxvt4e1i4gOaklfD2zmQ9JByuDZ1Y7Bjd0g3Ewgi73%2B%2FCBS9yCmsv9OgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAe6M62CYN3YH8uGXZMar4dIAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyn6Zuf8jZm9uhzraECARCAO2H0wreublk%2BIeTgsszukW1iStU3VjyTJrlHj6ftQANcTRi9Qu3DjGrpYYOZzDjVCYhRft%2FE5TzvQ4S4AgAAAAAMAAAQAAAAAAAAAAAAAAAAAHVfOxJDfUmCO6vl7CC4p6T%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLlXyDBGePfK91ADdBGWCYqyD7YuDsjmUfouclS0YW3xOE%2Ftux%2B1NUTz%2BQe69%2BVeETX9Dthmii8z6ZpnnOAMpiaPMY%3D&product=jira)

Use a Jira test-site administrator. Review `read:jira-work`, `write:jira-work` and `storage:app`. The current release saves drafts, approvals and evidence in Forge storage. Existing installations must accept the production upgrade before the new review panel is available.

## First visit — no model calls

1. Open a synthetic Jira issue and choose **View app actions → ReadyCheck**. Reload the issue after installation if needed.
2. A fresh issue opens **What should this ticket deliver?** with an editable criteria form. No local worker or pasted JSON is required.
3. Choose **Start from ticket** (copies text, no AI), or enter `See "3 products".` and **Save draft**.
4. Check the saved revision. **Review & approve** opens a confirmation; only the reviewer should confirm. Editing afterward invalidates approval. You can test saving without approving anything.
5. **Browser checks paused** remains visible. Neither installation nor approval starts execution. Agent and scripted allowances are zero.

## Download and replay locally

[Download the current source package](https://github.com/simandebvu/readycheck/releases/download/readycheck-judge-2026-12-04/ReadyCheck-clean-install.zip).

Extract `readycheck-release`, then follow README.md: Node.js 22+, `npm ci --ignore-scripts --no-audit --no-fund`, and `npm run judge:rehearse`. This is labelled offline verification, not new inference. Optional browser replay uses localhost and recorded responses. No credentials, paid services or publisher workspace are needed.

[Latest verified live evidence](https://github.com/simandebvu/readycheck/actions/runs/47415781079) is a recorded publisher test, not a new run on your site. Six criteria passed with three requests and two observed actions. The complete result is included in the package. Live testing is separate and remains disabled; see HOSTED-SETUP.md.

The explicit criterion format verifies observable text and action transitions, not arbitrary natural language or spatial layout. A human retains the acceptance decision. Rovo is not part of this production release.

Privacy: https://readycheck-two.vercel.app/privacy.html
Support: info@simakk.co.za
App ID: e4b6a6ad-e7b2-4eba-a31d-9c95e8f8c947

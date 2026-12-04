# ReadyCheck judge installation

[Install ReadyCheck in Jira](https://developer.atlassian.com/console/install/e4b6a6ad-e7b2-4eba-a31d-9c95e8f8c947?signature=AYABeBDyxQuEUQrgEmPRkb5kOzMAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBEHCVEtmajVEb969bLtizzgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDPGRW5caLhflEJb%2BUgIBEIA7L%2B%2FnL8vlrOG1GXqQ5obYgUa8sevuMHaHd2dNRzKgMJe5vKRascoH0JusdB0FiP4RptrW63lbLT8mdcoAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHr8tca8P%2FMEJi446raGhf5AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMG4Ape2bQnDm7uWKVAgEQgDuhJXul3Tynplkv9VNWhnE%2FLDSxvt4e1i4gOaklfD2zmQ9JByuDZ1Y7Bjd0g3Ewgi73%2B%2FCBS9yCmsv9OgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAe6M62CYN3YH8uGXZMar4dIAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyn6Zuf8jZm9uhzraECARCAO2H0wreublk%2BIeTgsszukW1iStU3VjyTJrlHj6ftQANcTRi9Qu3DjGrpYYOZzDjVCYhRft%2FE5TzvQ4S4AgAAAAAMAAAQAAAAAAAAAAAAAAAAAHVfOxJDfUmCO6vl7CC4p6T%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLlXyDBGePfK91ADdBGWCYqyD7YuDsjmUfouclS0YW3xOE%2Ftux%2B1NUTz%2BQe69%2BVeETX9Dthmii8z6ZpnnOAMpiaPMY%3D&product=jira)

ReadyCheck 3.1.0 replaces Untangle in the existing Forge app. A Jira site administrator chooses a test site and reviews read:jira-work and write:jira-work. Open a Jira issue and its ReadyCheck panel.

The panel requires a separately configured local worker to publish mission snapshots and run tests. Installation alone does not execute browser tests. Jira approval of the exact mission remains mandatory, and a pass waits for human acceptance.

The clean-install source package includes configuration instructions, locked dependencies, 61 passing tests, an offline rehearsal and recorded bug/fix evidence. The package starts with zero model-run and drafting allowances. [Download the complete clean-install package](downloads/ReadyCheck-clean-install.zip). Extract it, open a terminal in readycheck-release, and follow README.md. SHA-256: `1c5eea7da223a4475f2305b409635656e57f18f3d753dca70d2021fd8c155098`. Do not purchase credits or enable paid services to evaluate the offline rehearsal.

[Privacy notice](https://readycheck-two.vercel.app/privacy.html)

Verified on 4 December 2026: production deployment, upgrade of the publisher Jira site, and the sharing page showing ReadyCheck, both permissions, support and privacy. The public sharing link was successfully installed on a newly created second Jira Free site in a separate organization (same administrator account). The production panel loaded on synthetic issue KAN-1. No runner, credentials or mission were configured on that site; no live browser test was run there. No additional agent runs were used for this release.


### First opening on a fresh site

Open a Jira issue, choose **View app actions → ReadyCheck** (the apps icon beside the issue title). Reload the issue if the menu has not updated immediately after installation.

A ticket without a mission displays **Setup needed — Turn this ticket into a test**, a three-step setup guide, **Open setup guide**, and **Refresh**. Get the package, configure the local worker using its README, prepare criteria and publish the mission, then refresh the panel. No approval or execution control is offered before a mission exists. Keep both usage allowances at zero for the free offline rehearsal. Live tests additionally require an explicitly authorized allowance and approval of the exact mission in Jira.

Access failures and Jira outages are reported separately with a retry action; they are not treated as missing missions. Installation success does not establish that the full worker-to-result flow has been run on your site.

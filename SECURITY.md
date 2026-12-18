# Security

## Report a vulnerability

Please report a vulnerability privately. Use GitHub's "Report a vulnerability" button on this repository's Security tab, which opens a private advisory. Do not open a public issue.

Use a synthetic example. Omit tokens, callback URLs, pairing codes, personal data and screenshots from real tickets. If a credential was exposed, revoke or rotate it before reporting.

Include what you found, how to reproduce it, and what an attacker could do with it. We aim to reply within 5 working days.

This repository holds the open parts of ReadyCheck: the Forge app, the browser runner and the Rovo agent. ReadyCheck's hosted browser service is run by Simakk and is not in this repository, but reports about it are welcome through the same channel.

## Before connecting a runner

Read the [data flow diagram and permission audit](DATA-FLOW.md). Use a disposable project and dedicated test accounts. For private staging, pair a runner on your own network and start with verdicts only. Keep credentials out of issues and workflow logs. Review the [privacy notice](PRIVACY.md) for stored data and deletion options.

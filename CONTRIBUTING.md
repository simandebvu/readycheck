# Contributing

Thank you for helping. Issues and pull requests are welcome.

## Before you start

- For anything bigger than a small fix, open an issue first, so we can agree on the approach.
- Report security problems privately, as SECURITY.md says, not in a public issue.

## Developer Certificate of Origin

Every commit must be signed off, which certifies the [Developer Certificate of Origin](https://developercertificate.org/): you wrote the change, or have the right to submit it under the project's license. Add the sign-off with `git commit -s`. It adds this line, with your real name:

    Signed-off-by: Your Name <you@example.com>

Contributions are accepted under the Apache License 2.0, the same as the rest of the code.

## Working on the code

    npm ci
    npm test                      # every unit test: Forge app, runner, Rovo
    node forge/scripts/build.mjs  # rebuilds the Forge bundles; commit them with your change

CI runs the same tests on every pull request.

Rules the code keeps, and the tests check:

- A check passes only when the browser finds the exact approved text on the page. An AI model may choose the next approved click or typed value, but it never decides whether a check passed.
- A person approves checks before any run. Nothing approves or runs a check on its own.
- No password, card number or other secret field is ever filled from a check.
- A change to the Forge manifest's scopes, modules or egress also updates `ops/forge/live-manifests/`, so it shows in review.

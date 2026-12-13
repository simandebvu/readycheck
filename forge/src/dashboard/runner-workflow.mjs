// Keep byte-identical to runner/own/github-action.yml. Verified by the runner tests.
export const runnerWorkflow=`# Drop-in one-shot GitHub Actions runner for React, Next.js, Vue, SPAs, and private staging.
# Processes one queued approved ReadyCheck job from Jira with 0 AI calls, then exits automatically.
#
# Required repository secrets:
#   READYCHECK_URL              - Your project's ReadyCheck runner web-trigger URL (from Jira Setup)
#   READYCHECK_PAIRING_JSON     - Contents of the runner.json created on first local pair
#   READYCHECK_ALLOWED_ORIGINS  - Exact staging origin, e.g. https://staging.example.com
name: ReadyCheck Staging Runner

on:
  workflow_dispatch:
  deployment_status:

permissions:
  contents: read

concurrency:
  group: readycheck-staging
  cancel-in-progress: false

jobs:
  readycheck-verify:
    if: github.event_name == 'workflow_dispatch' || github.event.deployment_status.state == 'success'
    runs-on: ubuntu-latest
    timeout-minutes: 45
    steps:
      - name: Checkout ReadyCheck runner
        uses: actions/checkout@v4
        with:
          persist-credentials: false
          repository: simandebvu/readycheck
          ref: 02fe7923b8cc4e80816815ec1ceed0d1f1bf373b
          path: readycheck-runner

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "22"

      - name: Install runner dependencies and Chromium
        working-directory: readycheck-runner
        run: |
          npm ci --ignore-scripts
          npx playwright install --with-deps chromium

      - name: Run queued checks with a temporary pairing
        working-directory: readycheck-runner
        shell: bash
        env:
          READYCHECK_PAIRING_JSON: \${{ secrets.READYCHECK_PAIRING_JSON }}
          READYCHECK_URL: \${{ secrets.READYCHECK_URL }}
          READYCHECK_ALLOWED_ORIGINS: \${{ secrets.READYCHECK_ALLOWED_ORIGINS }}
          READYCHECK_MODEL_KIND: deterministic
          READYCHECK_EVIDENCE: VERDICT_ONLY
          READYCHECK_ONCE_MINUTES: "10"
        run: |
          umask 077
          state=\$(mktemp -d "\$RUNNER_TEMP/readycheck.XXXXXXXX")
          export READYCHECK_STATE_DIR="\$state"
          trap 'rm -f "\$state/runner.json" "\$state/pending.json" "\$state/started.json"' EXIT
          printf '%s' "\$READYCHECK_PAIRING_JSON" > "\$state/runner.json"
          unset READYCHECK_PAIRING_JSON
          node runner/own/start.mjs --once
`;

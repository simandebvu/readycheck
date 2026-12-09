# ReadyCheck runner for your own network

Run ReadyCheck's browser checks inside your network, against sites only you can reach, signed in your way.

- The runner connects **out** to Jira. Nothing connects in to you.
- ReadyCheck never receives a password, a one-time code, a cookie or a session.
- Page content goes to **your** model endpoint with **your** key. It does not go to ReadyCheck.
- Jira receives only the result, at the evidence level you choose.
- A person still approves the checks in Jira. The runner re-checks that approval before sign-in, before every model request and action, and before it reports.

Status: first cut (v0.1.0). One runner per Jira project.

## Quick start (about 5 minutes)

1. In Jira, open the board's **Setup**, choose **Your own runner**, enter the **Site to check**, choose **Save**, then **Pair runner**. Jira shows the one-time code (valid for 10 minutes, shown once) and the lines for your settings file with the runner address filled in.
2. Build the image from the repository root:

   ```sh
   docker build -f runner/own/Dockerfile -t readycheck-runner .
   ```

3. Put your settings in a file, for example `runner.env`. Keep it private (`chmod 600 runner.env`).

   ```sh
   READYCHECK_URL=<runner address from Jira>
   READYCHECK_PAIRING_CODE=<one-time code; only needed for the first start>
   READYCHECK_ALLOWED_ORIGINS=https://staging.example.com
   READYCHECK_MODEL_KIND=anthropic
   READYCHECK_MODEL_NAME=<model name>
   READYCHECK_MODEL_KEY=<your model key>
   READYCHECK_STORAGE_STATE=/signin/state.json
   ```

4. Start it:

   ```sh
   docker run --rm --read-only --tmpfs /tmp \
     --env-file runner.env \
     -v readycheck-state:/state \
     -v "$PWD/signin:/signin:ro" \
     readycheck-runner
   ```

   The first start pairs the runner and saves its secret in `/state/runner.json` (readable only by the runner's user). Later starts do not need the pairing code; remove it from the file.
5. In Jira, approve the checks on a ticket and choose **Run**. The runner picks the run up within about 20 seconds.

Without Docker: Node 20 or later, `npm ci`, `npx playwright install chromium`, then `node runner/own/start.mjs` with the same settings in the environment (or `node --env-file=runner.env runner/own/start.mjs`).

## Settings

| Setting | Needed | Meaning |
|---|---|---|
| `READYCHECK_URL` | yes | The runner address shown in Jira Setup. |
| `READYCHECK_STATE_DIR` | yes (set to `/state` in the image) | Private folder for the pairing and for a result waiting to be delivered. |
| `READYCHECK_PAIRING_CODE` | first start | One-time code from Jira. |
| `READYCHECK_ALLOWED_ORIGINS` | yes | Comma-separated sites this runner may test, for example `https://staging.example.com,http://10.0.0.5:8080`. A run for any other site is refused. Jira cannot widen this list. |
| `READYCHECK_EXTRA_ORIGINS` | no | Other origins the page may read from (GET and HEAD only), for example an API or asset host. The browser never navigates to them or writes to them. |
| `READYCHECK_STORAGE_STATE` | no | Path to a signed-in session file (see below). |
| `READYCHECK_SIGNIN_CMD` | no | A command that signs in and writes the session file before each run (see below). Used instead of `READYCHECK_STORAGE_STATE` when both are set. |
| `READYCHECK_SIGNED_IN_TEXT` | no (recommended) | Text that only a signed-in page shows, for example `Signed in as`. Checked on the target page before the model sees anything; if it is missing the run stops as "sign-in no longer valid" instead of reporting failed checks. |
| `READYCHECK_SIGNED_OUT_PATH` | no (recommended) | The path your site sends signed-out visitors to, for example `/login`. Landing there at the start or during a run stops the run the same way. |
| `READYCHECK_DEBUG` | no | Set to `1` to print why a run stopped, on this machine only. Nothing extra is sent to Jira. |
| `READYCHECK_MODEL_KIND` | no | `anthropic` (default) or `openai-compatible`. |
| `READYCHECK_MODEL_URL` | for `openai-compatible` | Full address of the endpoint, for example `https://llm.example.internal/v1/chat/completions`. Defaults to the Anthropic Messages API for `anthropic`. |
| `READYCHECK_MODEL_KEY` | yes | Your key for that endpoint. |
| `READYCHECK_MODEL_NAME` | yes | The model to use. |
| `READYCHECK_MODEL_ALLOW_HTTP` | no | `true` to allow a plain-HTTP model gateway inside your network. |
| `READYCHECK_EVIDENCE` | no | `VERDICT_ONLY`, `REDACTED_LINES` or `FULL`. Can only make the Jira setting stricter. |
| `READYCHECK_ALLOW_SUBMISSIONS` | no | `true` to let checks submit forms to the target site (at most 3 per run). Needs the Jira setting switched on as well. Default: the browser only reads. |
| `READYCHECK_POLL_SECONDS` | no | How often to ask Jira for work. Default 20 (10 to 300). Backs off to 5 minutes when Jira cannot be reached. |
| `READYCHECK_MAX_STEPS` | no | Model decisions per run. Default 4 (1 to 8). |
| `READYCHECK_ONCE_MINUTES` | no | With `--once`: how long to wait for a run. Default 10 (1 to 60). |

## In CI (`--once`)

`--once` waits for one run, reports it and exits: `0` passed, `1` failed, `2` inconclusive, blocked, or no run arrived in time. (`3`: the runner was disconnected in Jira, or replaced by a newly paired one; `64`: a setting is wrong.)

```yaml
# .github/workflows/readycheck.yml
name: ReadyCheck
on: workflow_dispatch
jobs:
  check:
    runs-on: [self-hosted, staging]   # a machine that can reach your staging site
    steps:
      - uses: actions/checkout@v4
      - run: docker build -f runner/own/Dockerfile -t readycheck-runner .
      - run: |
          docker run --rm --read-only --tmpfs /tmp \
            -e READYCHECK_URL -e READYCHECK_ALLOWED_ORIGINS -e READYCHECK_MODEL_KEY \
            -e READYCHECK_MODEL_NAME -e READYCHECK_STORAGE_STATE=/signin/state.json \
            -v /var/lib/readycheck:/state -v /var/lib/readycheck-signin:/signin:ro \
            readycheck-runner --once
        env:
          READYCHECK_URL: ${{ secrets.READYCHECK_URL }}
          READYCHECK_ALLOWED_ORIGINS: https://staging.example.com
          READYCHECK_MODEL_KEY: ${{ secrets.READYCHECK_MODEL_KEY }}
          READYCHECK_MODEL_NAME: ${{ vars.READYCHECK_MODEL_NAME }}
```

The state folder must persist between jobs (it holds the pairing). Use one state folder per runner; two runners cannot share one.

## Signing in

The runner does not sign in. You do, in whatever way your site needs (SSO, any kind of MFA, a vault), and hand the runner the result: a Playwright `storageState` JSON file holding the cookies and local storage of a signed-in browser.

**Static file.** Set `READYCHECK_STORAGE_STATE` to the file's path. Refresh the file yourself before the session expires. The runner reads it and never deletes it.

**Command.** Set `READYCHECK_SIGNIN_CMD`. Before each run the runner starts it and waits up to 120 seconds.

- It receives three environment variables: `TARGET_URL` (the address being tested), `JOB_ID`, and `OUT` (where to write the file).
- It must write the `storageState` JSON to `$OUT` and exit with status 0.
- Run details are passed only as environment variables, never as part of the command line.
- Its output is discarded. `READYCHECK_MODEL_KEY` and `READYCHECK_PAIRING_CODE` are not passed to it; the rest of the runner's environment is, so it can reach your vault.
- The file it writes is deleted when the run ends.

Example (`signin.mjs`, used as `READYCHECK_SIGNIN_CMD="node /signin/signin.mjs"`):

```js
import {chromium} from 'playwright';
import {authenticator} from 'otplib';            // or your own source of one-time codes
const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();
await page.goto(new URL('/login', process.env.TARGET_URL).href);
await page.getByLabel('Email').fill(process.env.QA_USER);
await page.getByLabel('Password').fill(process.env.QA_PASSWORD);
await page.getByRole('button', {name: 'Sign in'}).click();
await page.getByLabel('Code').fill(authenticator.generate(process.env.QA_TOTP_SEED));
await page.getByRole('button', {name: 'Verify'}).click();
await page.waitForURL(u => !u.pathname.startsWith('/login'));
await context.storageState({path: process.env.OUT});
await browser.close();
```

Checks on the file: valid JSON, at most 1 MB, and every cookie and storage entry must belong to the target site (the target host, a parent domain of it, or a sub-domain of it). Anything else is refused and the run is reported as inconclusive.

Every cookie value and local-storage value of 8 or more characters is hidden from what the model sees and from the result.

If the session has expired and the site sends the browser to another origin (usually your identity provider), the run stops as inconclusive with `SIGN_IN_EXPIRED`. Use a dedicated, least-privileged test account.

## What leaves your network

To **your model endpoint**: the approved checks, the visible page text, and the names of the controls on the page.

To **Jira**: one result per run. Never page observations, the action history, pictures, cookies or keys.

| Evidence level | Result contains |
|---|---|
| `VERDICT_ONLY` | The verdict, counts, one line per check (`PASSED: check 1`), and step kinds without names (`Clicked a control`). No page text. |
| `REDACTED_LINES` (default) | The verdict, counts, one evidence line per check (the check text and the short quote from the page that settled it, at most 300 characters), and steps with control names (at most 80 characters). Email addresses, runs of 6 or more digits, and token-like strings of 24 or more characters are replaced with `[hidden]`. |
| `FULL` | As above without masking; lines up to 2000 characters. Session values and keys are still removed. |

A run that could not finish is reported as inconclusive with one fixed reason code (for example `SIGN_IN_EXPIRED`, `TARGET_NOT_ALLOWED`, `MODEL_UNAVAILABLE`). Error text from your site, your model or your sign-in command is never sent.

Runner logs (standard output) contain event names, the run id and the ticket key. They do not contain page text or secrets.

A result reported by your runner is your own attestation: Jira can verify that it came from your paired runner, not what the runner did.

## Stopping and disconnecting

- **Disconnect runner** in Jira Setup stops the runner immediately: Jira refuses its requests and the runner exits with status 3. Pairing a new runner does the same to the old one.
- If Jira does not accept a request for another reason (most often this machine's clock is more than a minute out), the runner tries again with a fresh request, then keeps retrying with a growing delay. It does not exit, and a finished result stays saved until it is delivered.
- A run interrupted by a crash or restart is reported as inconclusive. It is not run again.
- A result that could not be delivered is kept in the state folder and sent on the next start.
- To move the runner, disconnect it in Jira Setup, delete the state folder and pair again.

## Not supported in this version

- Signing in inside the runner, typing passwords or one-time codes, or solving MFA. Sign-in is yours.
- Sessions that live only in `sessionStorage`, client certificates, HTTP basic authentication, and attaching to an already-open browser.
- Sites that need several origins to navigate between (for example a checkout hosted elsewhere). One target origin per run; extra origins are read-only.
- Screenshots, downloads, pop-up windows, browser dialogs, WebSockets and service workers.
- More than one runner per project, and automatic hand-over of a claimed run to another runner.
- Model endpoints other than the Anthropic Messages API and OpenAI-compatible chat completions.

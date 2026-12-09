# Current judge release — 4 December 2026

The hosted Gemini path passed six explicit synthetic criteria in [run 47415781079](https://github.com/simandebvu/readycheck/actions/runs/47415781079), with 3 requests, 2 clicks and observed counts 3 → 2 → 3. Execution is disabled. See ../../README.md and ../../HOSTED-SETUP.md for current setup and ACTION-EVIDENCE.md for supported criteria and finish gates. The sections below are historical implementation notes; their earlier “unverified” and credential-staging statements are superseded by this checkpoint. They do not authorize more execution.

# Approval-gated Gemini browser runner

Verified on 4 December 2026: the approval flow is deployed to Forge development; GitHub-hosted recorded-response tests passed (142 protocol/integration tests and 4 Chromium replay tests). Production is unchanged. [GitHub run](https://github.com/simandebvu/readycheck/actions/runs/47384135535). The replay workflow lives on `ci/readycheck-recorded-replay`, not the default branch. **Live inference is disabled. No Gemini API request or additional agent run was made.**

## What changed

The native worker no longer launches `unattended.mjs`, checks a local Codex login, or requires a Jira approval comment. It uses a Forge-reserved job and calls the signed `authorize` operation before opening the browser, before every decision, after every decision and before accepting a final result. Reservations bind the mission version and commit; the preview is reverified at completion.

The browser loop contains no catalogue/invoice selector map or expected product names. It observes visible page text and supported controls, asks the decision provider for one action, executes a permitted click or fill, then observes again. A final decision must cover every criterion and cite an exact quote from a numbered observation. Unsupported controls, fabricated citations, partial passes, revoked approval and exhausted budgets cannot become a pass. These checks validate provenance and structure, **not the semantic correctness of a model's judgement**.

`gemini.mjs` implements Google's generateContent REST request with structured JSON output, a fixed four-call default (maximum eight), bounded context/output, request timeout, strict response validation and no automatic retry or provider/model fallback. There are no tool definitions, grounding services or model-generated JavaScript execution. The model sees only criteria, assumptions, observations and action history—not the Forge secret, job token, Jira actor or API key.

## Approval applies to the execution mode

New approvals record a server-selected mode: REVIEW_ONLY, SCRIPTED_BROWSER or BROWSER_AGENT. Changing modes gives MODE_CHANGED and requires a new Jira confirmation. Old approvals without a mode are not accepted by the updated execution service. A scripted approval cannot authorize future Gemini calls. The panel explains the need to reconfirm. No existing live approval was edited or silently upgraded by these tests.

## Replay evidence

- 142 unit/integration tests passed, including mocked Gemini responses, native Forge authorization, mode changes, quota errors, invalid replies, evidence grounding and interruption handling.
- Four isolated real-browser tests passed using installed headless Chrome: a preferences journey with click/fill/save; replay of saved real catalogue click decisions; rejection of an ungrounded recorded pass on a broken catalogue; and blocked external/sensitive/stale controls.
- `fixtures/saved-catalogue-clicks.json` contains two actual saved decisions from the earlier Codex pilot. Only their visible click choices are migrated. Their old final verdicts are not reused as new evidence.
- `fixtures/preferences-responses.json` is a clearly labelled **synthetic response tape**, not Gemini output. Gemini-format envelopes in transport tests are also synthetic.
- `./fixtures/recorded/gemini-recorded-replay.json` records the real-browser replay outcomes. These are not new agent results and were not uploaded to Jira.

## Scope of the first general loop

Supported: visible native buttons, same-origin links and labelled text/search/email inputs or textareas; browser-local synthetic state; fresh isolated browser context. The host allows GET/HEAD on the exact approved origin and blocks external navigation, server mutations, service workers, uploads, new windows and downloads. No accounts, passwords, payments, CAPTCHA handling, arbitrary JavaScript, cross-origin journeys, iframe interactions or server-side reset are supported yet.

A new static app can expose `readycheck-fixture.json` with:

```json
{"protocol":"readycheck-browser-v1","synthetic":true,"reset":"fresh-browser-context","persistence":"browser-only"}
```

This declares setup, not test assertions. The contract and root HTML must match the pinned repository commit. Existing synthetic catalogue/invoice contracts remain compatible, but their product-specific reset and completion assertions are not used by this runner. This is still a static-preview pilot, not a verifier for arbitrary backend applications or all deployed assets.

## Entry points and tests

From the release directory:

- `npm test`: deterministic protocol, provider and authorization tests. The existing localhost transport test requires permission to bind a local test port.
- `npm run test:agent-browser`: replay tests in isolated Chromium, using saved responses only. Install the pinned Playwright browser first if needed. `READYCHECK_TEST_CHROME=1` uses existing Chrome for this test command.
- `npm run start:native`: remains off by default; the explicitly enabled path uses the existing private ledger and lock with the new Forge executor.
- `npm run agent:hosted`: prepared standalone hosted entry point. Defaults to an immediate exit with no model, browser, Forge or GitHub requests. It needs no laptop file, Codex login or Jira API token.

A separate manual-only hosted workflow is prepared on `ci/readycheck-recorded-replay`. Its job has `if: ${{ false }}`, inference is false, allowance is zero, and no secrets are referenced. No live hosted workflow, API key or secret was activated. The already verified scripted workflow is separate and was not changed.

## Before any future live activation

A person must separately authorize agent usage; verify an eligible Gemini Free Tier project with billing unlinked; choose a currently free supported model; store its API key privately; and supply the private Forge **agent** endpoint and exact preview policy. `READYCHECK_ENABLE_GEMINI`, `READYCHECK_GEMINI_FREE_TIER_CONFIRMED`, an explicit model and a positive local run cap must be deliberately configured. Forge's separate agent cap and fresh mode-bound Jira approval are also required. Defaults remain off/zero; no model is silently selected.

The Free Tier confirmation flag records an operator's check; it cannot query or enforce Google's billing status. No code-only toggle guarantees free billing if an operator supplies a paid-project key. Quota or provider errors stop rather than falling back. The hosted entry point uses Forge's persistent reservation ledger across ephemeral machines; it cannot refund a failed job. Its private delivery file contains a job token until completion and must never be published as a public CI artifact.

Live Gemini authentication, free quota, model availability, decision quality and cloud execution of this new agent path remain **unverified**, in accordance with the no-more-agent-runs instruction. Recorded-response tests cannot establish those properties.

Official API references consulted: https://aistudio.google.com/api-reference/generate-content and https://aistudio.google.com/docs/structured-output .

## Disabled hosted pilot preparation — 4 December 2026

[GitHub verification](https://github.com/simandebvu/readycheck/actions/runs/47385134358) covers 147 protocol/integration tests plus four Chromium replay tests. The workflow template is `hosted-disabled.workflow.yml`; the branch copy is `.github/workflows/readycheck-gemini-disabled.yml`. It is intentionally not dispatchable from the default branch and remains doubly disabled. No repository secrets were added.

Prepared Forge source now shares `executionConfiguration`: explicit `READYCHECK_EXECUTION_MODE` selects a mode and zeroes the other executor's allowance. Invalid modes or ambiguous legacy dual allowances resolve to REVIEW_ONLY. Selecting agent mode does not create a run allowance. Mode changes require fresh Jira confirmation, and a reapproval cannot revive an old reserved job. These additional safeguards are deployed to development as **6.5.0**, with Forge lint passing. Production is unchanged and agent allowance remains zero.

Future activation still requires reviewed deployment, private credentials for a verified unbilled project, a confirmed model ID supporting structured output, an explicitly approved run budget, and fresh Jira mission approval. Do not enable by changing repository variables: activation requires a reviewed workflow edit. Do not upload the private delivery file as a public artifact.

## Private credential staging

Use the verified unbilled Gemini project in AI Studio. Save its key from your own terminal with `gh secret set READYCHECK_GEMINI_API_KEY --repo simandebvu/readycheck`; enter the value only at the interactive prompt, never as a shell argument or in chat. GitHub CLI encrypts it locally before uploading. Verify only its name with `gh secret list --repo simandebvu/readycheck`.

This staged secret is deliberately not referenced by either workflow. Adding it does not enable Gemini, select a model, raise a quota, dispatch a job, or approve a Jira mission. Keep the workflow skip condition, false enable flag and zero allowance unchanged. Live credential validity is not tested during staging.

## First live Gemini attempt — 4 December 2026

The [single approved GitHub run](https://github.com/simandebvu/readycheck/actions/runs/47392197633) attempted **one** Gemini request (maximum four), stopped on a request failure/timeout, and recorded **INCONCLUSIVE** in Forge for UNT-14 approval revision 7. No automatic retry occurred. GitHub job success means result delivery completed, not that the mission passed. No model decision quality was established.

Afterward the workflow was disabled and Forge development 6.8.0 restored agent allowance to zero. Exactly one immutable cloud reservation remains recorded. Existing private connection and Gemini credentials remain encrypted GitHub secrets; neither can override the disabled workflow or exhausted/zero allowance. Production and billing settings were unchanged.

Known reporting issue: the Forge headline substitutes a generic reset/preview failure whenever integrity is false. The evidence correctly preserves the actual Gemini request failure. Inspect evidence when diagnosing this result; do not claim the reset was the root cause.

## Transport diagnosis without inference — 4 December 2026

[Diagnostic CI](https://github.com/simandebvu/readycheck/actions/runs/47393488286) passed 157 protocol tests and four Chromium replays. A credential-free TLS handshake to Google's API host succeeded in 29 ms with TLS 1.3 and certificate verification; it sent no HTTP request and made no model call. This establishes current connectivity, not the cause of the historical failure.

The original fetch catch discarded its cause before any HTTP response was available. That distinction cannot be reconstructed. The adapter now reports allowlisted categories (deadline, DNS, connection, TLS, headers/body timeout), phase and elapsed time without raw error messages. Body-read failures receive the same sanitization. No timeout, retry, provider fallback or call allowance was increased.

Development 6.9.0 fixes result reporting: an inconclusive execution keeps its actual reason, while revoked/expired approval takes precedence. The panel labels specific legacy evidence without rewriting the immutable result. Verified in UNT-14: revision 7, INCONCLUSIVE, actual Gemini failure visible, execution disabled with zero allowance. Production is unchanged. Details: `evidence/gemini-transport-diagnosis.json`.

No further model test is authorized. The network failure itself is not proven fixed; another explicitly authorised attempt would be needed to observe a real Gemini response.

## Explicit controlled repeat — 4 December 2026

The user authorised one additional attempt after diagnosis. Current Jira approval revision 7 was checked first. A server-configured `READYCHECK_REPEAT_OF` allowed exactly one new immutable reservation linked to the prior completed inconclusive job, for the same mission/build/approval. It could not target a pending/successful job, change the build, bypass zero allowance, create concurrent extra reservations or form a repeat chain. 160 local tests and hosted replay CI passed.

[Repeat run](https://github.com/simandebvu/readycheck/actions/runs/47394599825) made one Gemini request (cap four), with zero automatic retries. It received HTTP success and parsed JSON, but the envelope validator rejected it: “Gemini did not return one complete text decision.” The outcome is INCONCLUSIVE, preserved in Forge beside the original failure. The precise rejected envelope field was not captured; do not assume it was truncation, safety filtering or metadata.

Development 6.11.0 restored zero allowance and removed the one-time repeat setting. The workflow was disabled and its disabling run skipped. Live Forge read verified execution disabled, remaining zero, two preserved jobs. No further model run is authorised. The next work is offline inspection/testing of response-envelope compatibility and safe envelope diagnostics.

## Offline Gemini response compatibility fix

The generateContent response parser previously required exactly one part with only a `text` field. Google's documented Content/Part format permits ordered parts and `thought`, `thoughtSignature`, and `partMetadata`. Synthetic signed text reproduces the old rejection and passes the corrected parser. The real rejected response was not retained, so this proves a compatibility defect, not the exact cause of the historical failure.

The parser now combines ordered final text chunks, excludes thought summaries, accepts typed documented metadata and signature-only parts, and still requires exactly one candidate with STOP plus a complete strictly validated decision. Tools, code, media, unknown part keys, blocked/truncated output, ambiguous JSON and invalid evidence remain rejected. Requests are stateless with the full approved mission and observations; signatures are not reused as conversation state.

Safe response diagnostics expose only fixed categories, allowlisted finish reasons and counts. They never contain model text, thought summaries, opaque signatures, metadata values, or finish messages. No token budget, request cap, timeout, retry or approval gate changed. The TLS probe is no longer part of routine replay CI. All response tests use synthetic fixtures, not newly generated Gemini output.

Reference: https://aistudio.google.com/api-reference/generate-content (Content/Part, finishReason and prompt feedback). The live workflow remains disabled; no new model run is authorised by this parser fix.

Offline parser verification completed: [GitHub run](https://github.com/simandebvu/readycheck/actions/runs/47401993791), 170 protocol tests plus four browser replays. Changes are on `ci/readycheck-recorded-replay`; no Forge deployment was necessary because only the runner/parser changed. Live workflow remains disabled. Zero new model requests; no Jira edits or approvals.

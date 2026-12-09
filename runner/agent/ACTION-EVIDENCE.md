# Action and result evidence

A live Gemini pilot reported a pass for clearing a filter without performing that action. Its result cited the initial page. The saved counterexample remains unchanged in `runner/agent/fixtures/recorded/gemini-clear-filter-false-positive.json`.

The runner now reviews every reported PASSED criterion against a requirement derived only from its approved text. It does not trust the model's explanation as execution evidence. Unsupported criteria become INCONCLUSIVE, with a per-criterion reason. This deliberately narrows what can pass; it is not general natural-language verification.

Supported criterion forms (case and punctuation follow these examples):

- `See "3 products".` — an exact visible text line; no claim of interaction.
- `From "2 products", click "Clear filter", then see "3 products".`
- `From "Name: empty", fill "Name" with "Ada", then see "Name: Ada".`
- `From "3 products", click "Available only", then no longer see "Camp Mug".` (and the fill form ending `then no longer see "X".`)
- `From "3 products", click "Available only", then still see "Trail Backpack".` (and the fill form ending `then still see "X".`)

The last two are decided by the runner alone (`anchoredEvidence`), whatever status the model reports. Both need the same completed action from the starting line as a transition, and X as a whole line before it. "No longer see" passes only when the read straight after the action is settled (the browser saw the same text on two reads about 300 ms apart, waiting at most about 3 s; otherwise `AFTER_STATE_UNSETTLED`), has the same origin and path as the read before (query and hash ignored; otherwise `AFTER_STATE_UNRELATED`), is not blank, is not cut at the 14000-character limit, contains X in no form (case and spacing ignored, inside longer lines too), and keeps at least half, and at least 2, of the before-read's lines, not counting X or lines that changed only in numbers (`AFTER_STATE_UNRELATED`: a site header alone is also on loading and error pages). X still a whole line after, or in a later read reached without another completed action, is FAILED. "Still see" passes when X is a whole line in a settled read on the same path and the page changed; X missing from a complete, settled read on the same path is FAILED. Anything else is INCONCLUSIVE with a code. X cannot be quoted after it is gone, so the saved line names the read before that showed it. An unanchored `Must not see "X".` is still unsupported.

A transition requires the starting line, a unique matching control supporting the action, a successfully completed runner action, and the expected line in the immediately following observation. The result must not already appear in the starting observation. Fill values must match. The model cannot invent a history entry: the runner appends it only after `browser.act` succeeds. Approval is still checked before observation, model decision, action and final result.

Editing a criterion changes the mission version and invalidates the old approval through the existing Jira review workflow. No live criteria or approvals were edited during this offline change. Do not reuse revision 7 as approval for rewritten criteria.

This is deliberately not a promise that quotes prove all semantics. “Beside the filter” is a layout assertion and is not equivalent to `See "2 products"`; it must remain unsupported until a suitable evidence mechanism exists. A click followed by an observed change is trace evidence, not proof of every causal explanation.

Validation: 181 offline protocol/safety tests and four local browser replays; zero model requests. The exact false-positive trace is rejected both with its original vague criteria and with explicit transition criteria. Synthetic successful traces and the real local browser replay pass only after the clear action. Execution remains disabled; no deployment was performed.

## Finish control and summaries

The revised live trace (`runner/agent/fixtures/recorded/revised-mission-incomplete-trace.json`) stopped at the initial observation. Its structured outcomes correctly left both transitions inconclusive, but its reason incorrectly said all criteria were met.

The runner now computes progress from approved requirements, observed controls and completed actions. When an unattempted transition is currently available and more than one decision remains, the request schema omits `finish` and the prompt identifies the pending work. A no-op transition is considered attempted, not automatically retried. Missing/ambiguous controls, unavailable starting states and the final budget slot allow an honest terminal result.

A provider that nevertheless returns an early finish stops with `PREMATURE_FINISH` and INCONCLUSIVE (or preserves a separately reported FAILED outcome). It does not trigger a corrective request, force a click, reset state or refund budget. This is not an inference retry loop.

Terminal summaries are generated from reviewed outcome counts. The model's reason cannot override or contradict the displayed verdict. Original saved traces remain unchanged. Live-model willingness to follow the revised request contract has not been tested.

Offline validation: 189 protocol/safety tests, four local browser replays, both builds successful, zero new model calls. No deployment, workflow activation, Jira edits or approval changes.

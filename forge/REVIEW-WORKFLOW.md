# Jira-native review workflow

Updated 8 December 2026 for the plain-language panel. Earlier versions of this document used “mission”, “criteria”, “revision” and “stale”; the app now says **checks**, **version** and **out of date**. Stored field names and keys are unchanged.

ReadyCheck has a Forge backend and app-owned storage for checks and their approval history. The panel on a Jira ticket supports drafting, editing, saving, reopening and approving. No local worker or terminal is needed for review.

## Review journey

1. Open the ReadyCheck panel on a ticket you can access. With nothing saved yet, the panel drafts checks from the ticket straight away.
2. Drafting is deterministic and uses no AI. It reads only text the ticket puts in double quotes (straight or curly):
   - A line with quoted text and no action becomes one check per quoted string: `The catalogue lists "Camp Mug" and "3 products".` → `See "Camp Mug".` and `See "3 products".`
   - A line with one click, select, press, choose or tap on a quoted control followed by a quoted outcome becomes `From "3 products", click "Available only", then see "2 products".` — but only when a line stated the same label, with a different number, as visible on the initial page, which is how the starting text is known. A value that an earlier click line produced is never used as the starting text. Without a known starting text the click line is kept exactly as written; it is never reduced to a plain `See` of its outcome.
   - A line with no quoted text, a question, more than one action or more than one outcome is kept exactly as written. So is any line with a negation (not, n’t, no longer, never, without, hidden, removed, gone, dropped, stop, instead of…) or with change or fix wording (fix, bug, replace, rename, change, previously, used to, from … to, broken, wrongly…): `Replace "Buy" with "Add to cart"` and `"Sold out" must be hidden` never become checks. The panel lists such lines unticked and tags them “No exact text — a browser run may not be able to confirm this”.
   - Duplicates are removed. Exact checks are listed first, then lines kept as written, and at most 12 are drafted, so prose cannot crowd out an exact check.
3. Untick drafted checks that are wrong, add checks with the picker (“The page shows…”, “Clicking… then shows…”), or switch to writing in your own words. Assumptions and open questions are in a collapsed section.
4. **Save N checks.** Saving never approves. The version number counts saves: saved, approved, saved, approved reads version 1, version 1 approved, version 2, version 2 approved.
5. If open questions were saved, answer or remove them and save again; a version with open questions cannot be approved.
6. Tick “I have read these checks…” and choose **Approve these N checks**. This records the exact saved checks under the signed-in Jira account.
7. Editing the checks creates a new version that needs its own approval. Changing the ticket title or description marks the checks out of date on the next load, save or approval, and an issue-updated trigger records when the change was noticed.
8. An approval allows a run for 24 hours. After that the panel shows “Approval expired — approve again to run”. The same happens, with “Where checks run changed — approve again to run”, when a Jira admin saves different run settings for the project after the approval, whichever way the checks run. **Approve again** asks for the tick and approval of the same checks in this panel; nothing needs saving again. Identical checks keep the same content fingerprint, and a second run of the same checks on the same preview build is refused as a duplicate (it uses no run), so the panel says which build already has a run.

Coding agents can leave suggested checks through the MCP suggest tool (see `../MCP-READONLY.md`). They appear in the tick list tagged “Suggested by agent: NAME”; a `Must not see` suggestion arrives unticked. A suggestion is not a version; the one that was shown is cleared once a reviewer saves while it is shown, never when a save fails, and a newer suggestion that arrived meanwhile is kept.

## What the panel shows

The header says where the ticket is (draft, needs approval, approved, running, passed, failed, out of date) and three steps stay visible: Write checks, Approve, Run in a browser. Below the main action are “Earlier runs” and “Version history”, and one collapsed **Setup and details** section holding saved quick page check results (the quick page check itself cannot be started in this release, so it is not offered), links found on the ticket, the ticket text, setup and a recorded example. Setup is shown outside **More** only when an approved version cannot run because something in setup is missing.

## Trust boundary

Every resolver reads the Jira issue from the trusted issue-panel context, checks access as the current user, and uses that context's account ID. Save and approve require Jira Edit Issues permission. Client-supplied issue IDs and actor names are not used. Any eligible issue editor can approve; this is not an independent two-person approval policy.

Storage is scoped to the Forge app installation and environment. Scopes: storage:app, read:jira-work and write:jira-work. The review resolver does not change issue status; a Jira comment is written only when a person asks for a quick-page-check summary to be posted.

History entries use immutable consecutive keys and FAIL_IF_EXISTS writes. A concurrent save or approval cannot overwrite another entry. The position of an entry in the history (`revision` in payloads) is the consistency token for saving and approving; it is not the version number shown to people. History is capped at 50 entries per ticket and further writes are refused rather than deleting history. After an unclear network failure the reviewer is told to refresh before retrying.

Approval is bound to the saved checks and the ticket fingerprint. New versions and a changed ticket need a fresh approval. The ticket is read again just before a write, and status is re-evaluated whenever the panel loads.

## Running is deliberately separate

The review backend cannot start a run, call a model, reset a fixture or alter run allowances. Approval is a review record. Whether an approved version can run is decided separately, by site-level settings and allowances described in `../EXECUTION.md` and `../HOSTED-SETUP.md`, and the approval is checked again when a run starts.

Results of earlier versions are listed under “Earlier runs” and do not count for the current version. The panel never moves a ticket to Done.

## Rovo integration

The Rovo assistant has a draft-only save action using the same storage and validation path. It requires source quotes, the current source hash, the current review revision and Jira edit permission. It cannot approve. Rovo was unavailable on the development site's agent surface when this was built; that integration has not been validated live.

## Privacy

App storage contains checks, assumptions, questions, issue title/key, source hash, authenticated account ID and timestamps, and one optional agent suggestion per ticket (checks, agent name, suggesting user's account ID, time). See `../PRIVACY.md`.

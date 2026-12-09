> Development 6.1.0: Explain saved results now reads native execution records when a native review exists, and excludes evidence from older review revisions. Rovo invocation/availability is still unverified; no agent was invoked.

# ReadyCheck Rovo assistant

Deployed to development version 5.3.0 on simakk-dev; never invoked. End-user availability is currently blocked: Studio says the organization does not yet have Rovo. No new agent runs, credits, or video changes.

Four capabilities are supplied as Forge Rovo actions:

- **Read selected ticket:** loads its title, description and status using the current user's Jira access.
- **Check criteria proposal:** validates Rovo's proposed observable criteria, exact supporting quotes and ticket fingerprint. Returns a reviewable JSON draft, assumptions and open questions.
- **Save review draft:** saves the checked proposal into the same Forge history as the Jira panel; never approves or runs it.
- **Explain saved results:** explains the last two results for the current mission, with commit and observations. Flags stale tickets, excluded historical runs and missing evidence. Does not run a test.

The model drafts language; local handlers validate structure, source quotes and freshness. Exact source quotes do not establish semantic correctness. Humans still review the proposed criteria. The offline rehearsal uses a hand-authored proposal and cannot establish Rovo response quality.

## Approval and handoff

The assistant has no approval, execution, reset, comment-writing or issue-transition action. Its adapter contains only `asUser().requestJira(..., GET)` calls. The combined app retains the existing Jira scopes and adds storage:app for app-owned drafts/history. The new review flow records approvals in Forge storage; it does not write comments. The assistant can save drafts but has no approval action.

Ask the assistant to save the checked draft, then open ReadyCheck DEV on the Jira issue to review, edit and explicitly approve. The save action requires Jira Edit Issues permission and rejects stale source hashes and conflicting revisions. No JSON copying or terminal is required for the new review workflow. Rovo access is still blocked on this site, so this path is implemented but not live-verified.

The Jira panel itself supports the whole review workflow without invoking Rovo: **Start from ticket → Edit → Save draft → Review & approve**. Its starting draft is copied ticket text, not model-generated criteria. See `../forge/REVIEW-WORKFLOW.md`.

The existing worker protocol remains separate. Its state and run allowance were not changed. New Forge review approvals do not dispatch that worker.

## Local verification (no credentials or model calls)

From the release root:

```sh
npm test
npm run rovo:rehearse
```

`REHEARSAL.json` shows the copyable draft, prior recorded FAILED → PASSED observations, and STALE after a synthetic ticket edit. It is an offline replay, not a new Jira/Rovo run.

To rebuild the optional extension, install the pinned dependencies in `rovo/package.json`, build the existing panel, then run `npm run rovo:build`. The build creates `rovo/app`, a combined panel + Rovo app with the same app registration. It does not overwrite `forge/manifest.yml` or deploy anything. Local verification reused the workspace's already installed Forge toolchain through an ignored node_modules symlink; no package purchase was needed.

## Live enablement remains pending

Do not deploy this extension to production or invoke it under the current no-additional-agent-runs constraint. The simakk-dev site was verified on 4 December 2026: Rovo Free, 300 included monthly credits with 0 used, pay-as-you-go disabled, and access enabled. See VERIFICATION.md. Recheck before future live usage; this does not establish access for other sites. Atlassian currently documents Rovo access for eligible Standard/Premium/Enterprise plans and no monthly Rovo credits on Free plans. We did not start a trial, upgrade a plan or enable pay-as-you-go.

Once permitted and covered by a verified included allowance, validate the combined app in development first: selected-issue context, criteria proposal quality, stale-source rejection and saved-result explanation. The existing public installation zip and production app are unchanged. The development deployment succeeded, but the live agent listing did not: Studio reports no Rovo entitlement despite the billing indicators. See VERIFICATION.md. Do not claim live Rovo verification or prize eligibility from these offline tests alone.

## Data handling

Only explicitly selected issues are requested; no project search, comments, attachments or external preview URLs are fetched by the assistant. Jira permissions still apply. The read scope itself is broader than one issue. Drafts are returned in chat, not persisted by the actions. Jira property reads are projected to a limited evidence summary; approval challenges and actor details are omitted. Ticket content and observations enter Rovo context when live, subject to Atlassian's policies and chat retention settings; this is not local-only processing. Saved issue properties are reported evidence, not cryptographically authenticated results.

## References

- [Rovo agent module](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-agent/)
- [Rovo actions and input/context boundaries](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-action/)
- [Rovo plans, allowances and usage](https://www.atlassian.com/licensing/rovo)

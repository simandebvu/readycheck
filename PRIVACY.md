# ReadyCheck privacy notice — 6.0.0

Updated 6 December 2026. ReadyCheck is a synthetic-testing prototype from Simakk. Contact: info@simakk.co.za. This notice describes ReadyCheck 6.0.0, including its production 5.6.0 Forge package and the configured, disabled judge runner. Execution remains disabled. Publishing this notice does not authorize or start a test. MCP client access requires separate site authorization.

## Jira data and permissions

The Forge app reads selected Jira issues, including title, description, status and project identity, and linked URLs. The project board queries accessible project issues, including assignee display names, to summarize saved verification coverage. It refuses a readiness score when results exceed its single-page limit of 25 issues. Jira user permissions govern interactive reads.

An issue-update listener receives Jira events. It checks for an existing ReadyCheck review before reading updated issue content as the app and recording stale evidence notices. This background processing does not run a browser or model.

The app requests read:jira-work, write:jira-work and storage:app. These scopes are broader than selected issues. Saving or approving criteria requires Jira Edit Issues permission. Shared project settings require global Jira administrator (ADMINISTER) and Administer Projects permission for the target project, checked server-side. Explicit user-requested evidence comments use the user's Jira permissions. MCP does not remove the Forge app's write scope.

## Storage and retention

Installation-scoped Forge storage holds draft criteria, assumptions, questions, issue identifiers and fingerprints, reviewer account IDs, timestamps, approvals and verification results. It also holds project repository/preview/QA mappings and stale notices, including previous and current ticket titles. Approval binds an exact mission revision; changed requirements require renewed review. Approval alone cannot enable execution.

ReadyCheck has no automatic time-based expiry or in-app bulk deletion control. Contact support for data requests. Uninstallation and recovery follow Atlassian's hosted storage lifecycle; uninstalling does not promise immediate deletion. Legacy Jira comments, properties and attachments follow the site's controls. Local copies remain until their operator deletes them. Service limits on record counts are not time-based deletion promises.

## Read-only MCP and external clients

The app exposes three MCP tools: ticket context, saved-result explanation and project evidence coverage. Context may return title, description, criteria, questions and linked URLs. Explanation returns saved verification evidence. Project coverage returns counts, blockers and ticket summaries. No MCP tool can save a draft, approve a mission or execute a check. Draft editing and approval remain in Jira.

A site administrator must enable MCP exposure and users must authorize their client. The verified client consent uses read:me, read:account, offline_access and read:jira-work. offline_access allows refresh tokens. The connected client receives tool responses and processes them under its own terms; a client using an AI model may send those responses to its model provider. Direct MCP calls do not inherently require model inference. Keep credentials in private client storage and revoke access when no longer required. Use fictional data only.

## Network diagnostics and optional execution

Manifest backend destinations are api.github.com, raw.githubusercontent.com and *.vercel.app. Read-only diagnostics retrieve public repository, preview contract and HTML data; they do not send ticket descriptions or criteria. They do not test the browser journey. Instant HTML execution remains hard-disabled. Both hosted browser and scripted run allowances remain zero.

## Optional GitHub, private VPS and Anthropic processing

The configured judge path uses GitHub Actions to run Playwright against an explicitly allowed, pinned synthetic Vercel preview. A human must approve the exact criteria revision inside Jira, and an operator must separately enable a bounded run. Neither installation, saving criteria, Jira approval, MCP access nor this privacy notice enables execution by itself. The current judge workflow, Forge allowance and VPS gateway remain disabled.

When a run is separately authorized, GitHub receives the approved mission (including criteria, assumptions, questions and associated ticket metadata), issue and installation identifiers, approval/reviewer identifiers, timestamps, preview URL and build identifiers. Its runner reads the synthetic preview and collects visible page text, control labels, action history and observed outcomes. Browser observations can contain any information shown by the allowed page; use fictional data only. GitHub can also process workflow inputs, execution logs and returned results. This repository is public, so logged synthetic evidence and any deliberately published artifacts may be publicly accessible. Do not place confidential information in criteria, previews, logs or evidence.

The runner sends the bounded mission, browser observations, action history, decision schema and authorization bindings over a restricted SSH connection to Simakk's operator-managed private VPS. The VPS gateway verifies the Jira approval and shared run allowance, records a spending reservation, and passes the mission/observation prompt to the configured Anthropic Claude Sonnet API route through the VPS model service. Anthropic processes the prompt and returns a proposed browser action or verdict. ReadyCheck's authorization tokens and signing secrets are checked by the gateway; they are not intentionally included in the model prompt. User-entered secrets in ticket or page content would still be part of that content, so must not be supplied.

The VPS and runner process the model response. Playwright performs allowed browser actions, and host-side evidence checks assess the reported outcomes before signed evidence returns to Forge. This is external processing outside Atlassian's Forge storage boundary. GitHub, the VPS hosting infrastructure and Anthropic are separate processing environments; this prototype does not promise that all data stays in a Jira site's chosen region. Historical Gemini test evidence may remain in saved results, but the configured judge path uses Sonnet and does not send a run to Gemini as a fallback. The optional conversational Rovo assistant source is not a verified production feature.

Operator-managed credentials are stored as encrypted Forge variables and GitHub secrets, and in access-restricted VPS configuration files. The VPS holds the provider credentials; the GitHub runner receives a restricted transport credential rather than the provider master key. GitHub makes selected secrets available to authorized workflow jobs. Authentication and permission controls reduce access risk but do not make application content anonymous or remove retention obligations.

## External retention and data requests

Forge retains returned review and execution records as described above. GitHub workflow logs and any uploaded artifacts follow the repository's retention and access settings. Local evidence exports remain until their operator removes them. The private VPS retains connection/configuration files and an append-only spending reservation history containing job identifiers, request sequence, model route and reserved amount. Operational/model-service logs and operator-saved traces may include request or response information. ReadyCheck does not currently provide an automatic deletion schedule or user-facing deletion control for these external copies. Temporary per-request provider credentials are intended to be revoked after each request; revoking a credential does not delete provider-held data or existing logs.

Anthropic's applicable commercial API terms and retention policy govern its processing, including exceptions and any account-specific agreement. ReadyCheck does not claim a zero-data-retention arrangement. Atlassian, GitHub, the VPS host, Vercel and separately authorized MCP clients also process ordinary service data under their policies. Contact info@simakk.co.za for access or deletion requests and identification of the applicable hosting arrangements. Deletion is subject to provider capabilities, legal obligations and records needed to enforce the shared budget; uninstalling the Jira app does not automatically delete external logs or exports. ReadyCheck adds no separate analytics service.

## Offline inspection and human control

The judge rehearsal uses mocked/recorded responses, no credentials, no Jira writes and no model calls. Dependency installation downloads npm packages unless cached; optional browser replay uses localhost. No pass automatically marks a ticket Done, merges code or publishes anything. Do not connect customer information, production accounts, payment flows or private application previews.

## Provider references

- Forge storage lifecycle: https://developer.atlassian.com/platform/forge/storage-reference/hosted-storage-data-lifecycle/
- GitHub Actions secrets: https://docs.github.com/en/actions/concepts/security/secrets
- Anthropic commercial API retention: https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data
- Anthropic commercial terms: https://www.anthropic.com/legal/commercial-terms

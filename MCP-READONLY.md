> Updated 9 December 2026. The app has four MCP tools: read ticket and checks, explain results, project readiness, and suggest checks. The three read tools were verified directly on production on 5 December 2026 (historical record below). An assistant can never approve checks or start a run, and Jira approval by a person is mandatory before every run.

# ReadyCheck MCP: three read tools and one suggest-only tool

An assistant connected through Atlassian's MCP endpoint can read a ticket's checks and results, and can leave suggested checks for a person to review. It cannot save a version, approve anything or start a run. Those stay in the ReadyCheck panel on the Jira ticket, done by a person.

## The tools

| Tool | What it does | Changes anything? |
| --- | --- | --- |
| `rc-mcp-context` | Reads the ticket, its linked specs, pull requests and previews, the current version of its checks, whether that version is approved, and the four sentence shapes to use when suggesting checks. | No |
| `rc-mcp-explain` | Explains the latest quick page check and browser check results for the ticket, and says when the checks are out of date because the ticket changed. | No |
| `rc-mcp-project-readiness` | Counts the tickets in a project that passed, failed, are out of date, or still need approval or a run. Not a release guarantee. | No |
| `rc-mcp-suggest-checks` | Leaves up to 12 suggested checks on a ticket for a person to review. | Stores one suggestion per ticket. Nothing else. |

### What `rc-mcp-suggest-checks` can and cannot do

- It needs the invoking user to have Jira **Edit Issues** permission on the ticket, checked as that user.
- Each check must be one of these sentence shapes, which `rc-mcp-context` returns as `checkShapes`:
  - `See "TEXT".`
  - `Must not see "TEXT".` (a browser run cannot confirm this one yet)
  - `From "BEFORE", click "CONTROL", then see "AFTER".`
  - `From "BEFORE", fill "FIELD" with "VALUE", then see "AFTER".` For example `From "Total $80.00", fill "Promo code" with "SAVE10", then see "Code ready: SAVE10".`
  - `From "BEFORE", click "CONTROL", then no longer see "TEXT".` and `From "BEFORE", fill "FIELD" with "VALUE", then no longer see "TEXT".` TEXT must be on the page before the action and gone, in any form, after it. This is the way to check that something disappears.
  - `From "BEFORE", click "CONTROL", then still see "TEXT".` and `From "BEFORE", fill "FIELD" with "VALUE", then still see "TEXT".` TEXT must be on the page before and after the action, and the action must change the page.
  - `URL contains "PATH".` and `From "BEFORE", click "CONTROL", then URL contains "PATH".` Confirm the browser address path or query directly from Playwright URL state.
  - `No console errors.` and `No failed requests.` Confirm zero browser console/page errors and zero HTTP 4xx/5xx responses across the entire run from privileged Playwright telemetry.
- The value in a fill check is typed into the preview page and stored as part of the check, so use harmless test data. A fill whose field name looks like a password, card, security code, API key, secret or token field is refused with “Remove this fill check. A run never types into a password, card, key, secret or token field.” The browser runner applies the same name pattern and never offers such fields to a run.
- A new suggestion replaces the previous one for that ticket. A suggestion written for an older version of the ticket text is not shown to the reviewer.
- In the panel, suggested checks appear in the tick list with a “Suggested by agent: NAME” tag. A `Must not see` suggestion arrives unticked, because a browser run cannot confirm it yet. The reviewer keeps or unticks each one, saves a version and approves it. Only an approved version can run.
- A suggestion is not a version. It is not in the version history, it changes no status, and there is no path from this tool to save, approve or run.
- Stored with a suggestion: the check sentences, the agent name supplied, the invoking user's Atlassian account ID, the time and the ticket fingerprint. The account ID is not returned to MCP clients or shown in the panel. See PRIVACY.md.

### Version numbers in tool output

`rc-mcp-context` returns `version`: the number people see in Jira. It counts how many times checks were saved, so saved, approved, saved, approved reads version 1, 1, 2, 2. `reviewRevision` is the raw position in the history, used only as a consistency token. `versionStatus` is a plain sentence such as “Version 2 is approved.”

## Set up on your own Free test site

1. Install ReadyCheck through INSTALL.md. In site administration → Connected apps → **ReadyCheck** (production), confirm the site and app. A site administrator must approve **Expose tools to MCP-compatible apps**. Development exposure does not enable production.
2. Use endpoint `https://mcp.atlassian.com/forge/e4b6a6ad-e7b2-4eba-a31d-9c95e8f8c947` in a free MCP client. A separately registered source app must use its own app ID.
3. Authorize only your intended site. Scopes: `read:me`, `read:account`, `offline_access`, `read:jira-work`. Identity scopes identify you; offline_access permits credential refresh. The consent should show **Read and Search**, not Jira writes. Keep credentials in your client's private store.
4. Discover tools/list. Production names have no development suffix. Expect `rc-mcp-context`, `rc-mcp-explain`, `rc-mcp-project-readiness` and `rc-mcp-suggest-checks`. Stop if approval or run tools appear.
5. Invoke tools directly without starting a model turn. If the client requires payment, use the bundled recorded JSON instead. Jira text, criteria and evidence are returned to the client; an AI-enabled client may process them under its provider's terms. Use fictional data only.

### Verified optional Codex CLI login

```sh
codex mcp login readycheck-prod \
  -c 'mcp_servers.readycheck-prod.url="https://mcp.atlassian.com/forge/e4b6a6ad-e7b2-4eba-a31d-9c95e8f8c947"' \
  --scopes read:me,read:account,offline_access,read:jira-work \
  --oauth-client-registration dcr
```

The override is per command; login alone does not create a permanent server configuration. Reuse the endpoint/alias and four-tool allowlist in your chosen client. Do not start an agent conversation merely to test connectivity.

## Verified production results (historical)

Direct calls on the three read tools on simakk-readycheck-judges, 5 December 2026. `rc-mcp-suggest-checks` is not part of this record:

| Tool | Arguments | Expected fixture result |
| --- | --- | --- |
| rc-mcp-context | `{"issueKey":"KAN-1"}` | DRAFT revision 1; three saved criteria |
| rc-mcp-explain | `{"issueKey":"KAN-1"}` | NOT_TESTED; asks for human Jira approval |
| rc-mcp-project-readiness | `{"projectKey":"KAN"}` | UNVERIFIED; one awaiting approval; zero passes |

These issue keys refer to the publisher's synthetic judge site. On your own installation use your own keys; an empty or unsaved review is expected. No MCP tool can approve checks or start a run. The suggest-checks tool offers up to 12 checks, which appear in the ticket panel tagged "Suggested by agent". It needs Jira Edit Issues permission on the ticket, and a person must still save and approve them. The read tools never change anything.

Historical evidence: `evidence/mcp-production-readonly-2026-12-05.json` and `evidence/6.0.0-PRODUCTION-MCP-VERIFICATION.md`. Prior development and historical live-browser records are retained with their original provenance. No new inference was performed for this verification.

## Troubleshooting

- No tools: check installed version, correct site, production exposure and client authorization. Development names end in _development; do not use them for this production walkthrough.
- OAuth invalid_request: check the four scopes including offline_access; never add write scopes as a workaround.
- Permission denied: use an account with access to the fictional issue; do not broaden project permissions for the demonstration.
- To disconnect: revoke the client authorization and disable exposure using site-admin controls if no longer needed.

Production verification covers the existing judge installation and saved draft/no-result case. Fresh installation, non-admin MCP isolation and inaccessible-ticket rejection were not tested in this verification.

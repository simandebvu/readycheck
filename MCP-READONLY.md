> 12 December 2026 · All four tools verified directly on the judge copy installed on a Rovo-enabled Codegeist site. Three read Jira and ReadyCheck data. One stores a suggestion for human review.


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
- In the panel, suggested checks appear in the tick list with a “Suggested by agent: NAME” tag. For an existing plan, new agent checks start unticked. Select **Review 1 agent suggestion** and tick **Include in draft** to add the outcome. A `Must not see` suggestion arrives unticked, because a browser run cannot confirm it yet. The reviewer keeps or unticks each one, saves a version and approves it. Only an approved version can run.
- A suggestion is not a version. It is not in the version history, it changes no status, and there is no path from this tool to save, approve or run.
- Stored with a suggestion: the check sentences, the agent name supplied, the invoking user's Atlassian account ID, the time and the ticket fingerprint. The account ID is not returned to MCP clients or shown in the panel. See PRIVACY.md.

### Version numbers in tool output

`rc-mcp-context` returns `version`: the number people see in Jira. It counts how many times checks were saved, so saved, approved, saved, approved reads version 1, 1, 2, 2. `reviewRevision` is the raw position in the history, used only as a consistency token. `versionStatus` is a plain sentence such as “Version 2 is approved.”

## Connect the Codegeist judge copy

1. Install the [judge copy](INSTALL.md) on your Jira test site. For a Rovo-enabled development site, follow the [Codegeist setup instructions](https://codegeist2026.devpost.com/resources). In Atlassian Administration → Apps → Sites → your site → Connected apps → ReadyCheck → View app details, confirm the installation. A site administrator must approve **Expose tools to MCP-compatible apps**. Development exposure does not enable production.
2. Use endpoint `https://mcp.atlassian.com/forge/83212451-da57-4dad-8dff-67739c26869d` in a free MCP client. A separately registered source app must use its own app ID.
3. Authorize only your intended site. Scopes: `read:me`, `read:account`, `offline_access`, `read:jira-work`. Identity scopes identify you; offline_access permits credential refresh. The consent should show **Read and Search**, not Jira writes. Keep credentials in your client's private store.
4. Discover tools/list. Production names have no development suffix. Expect `rc-mcp-context`, `rc-mcp-explain`, `rc-mcp-project-readiness` and `rc-mcp-suggest-checks`. Stop if approval or run tools appear.
5. Invoke tools directly without starting a model turn. If the client requires payment, use the bundled recorded JSON instead. Jira text, criteria and evidence are returned to the client; an AI-enabled client may process them under its provider's terms. Use fictional data only.

### Optional Codex CLI login for the judge copy

```sh
codex mcp login readycheck-judge \
  -c 'mcp_servers.readycheck-judge.url="https://mcp.atlassian.com/forge/83212451-da57-4dad-8dff-67739c26869d"' \
  --scopes read:me,read:account,offline_access,read:jira-work \
  --oauth-client-registration dcr
```

The override is per command; login alone does not create a permanent server configuration. Reuse the endpoint/alias and four-tool allowlist in your chosen client. Do not start an agent conversation merely to test connectivity.

## Review a changed requirement

Use a synthetic issue with the three saved Field Supply count checks. Append “Clearing the filter also restores Camp Mug.” to the Jira description. Ask your connected assistant to use `rc-mcp-context` and `rc-mcp-explain` for the issue. Look for `STALE`, the uncovered sentence in `gaps` and a proposed fourth check on the same Clear filter action. The proposal is a hint for human review. Ambiguous actions may have no proposal.

To try the handoff on a test issue, open the editor with **Add missing outcome** or **Review the checks**, then expand **Suggest checks with Atlassian MCP**. The prompt asks the assistant to explain the gap and suggest a check. A suggestion replaces any earlier pending proposal. Use **Check for suggestions** and inspect the proposed check in Jira before saving. The intended line is `From "2 products", click "Clear filter", then see "Camp Mug".` The assistant cannot approve or execute it.

The board’s recorded MCP scenario illustrates the steps without contacting an assistant. The live tool verification below covers the earlier installation. The new gap response has separate local regression coverage.

## Reproduce the four-tool verification

Use a new synthetic Jira task with this description.

> The page shows “3 products”. Clicking “Available only” shows “2 products”.

Replace EX-1 and EX with your own issue and project keys. In a connected MCP client, call each tool with the corresponding JSON arguments.

| Tool | Arguments | Expected on a new task in an otherwise empty project |
| --- | --- | --- |
| `rc-mcp-context` | `{"issueKey":"EX-1"}` | EMPTY, version 0, approved false |
| `rc-mcp-explain` | `{"issueKey":"EX-1"}` | NOT_TESTED |
| `rc-mcp-project-readiness` | `{"projectKey":"EX"}` | UNVERIFIED, one not started and zero verified passes |
| `rc-mcp-suggest-checks` | Use the object below | SUGGESTED, two checks accepted |

```json
{
  "issueKey": "EX-1",
  "agent": "ReadyCheck verification",
  "checks": "[{\"kind\": \"SEE\", \"text\": \"See \\\"3 products\\\".\"}, {\"kind\": \"CLICK_THEN_SEE\", \"text\": \"From \\\"3 products\\\", click \\\"Available only\\\", then see \\\"2 products\\\".\"}]"
}
```

Call `rc-mcp-context` again. The suggestions appear under `pendingSuggestion`, while version stays 0, `approved` stays false and `currentCriteria` stays empty. If the issue was already open, reload the Jira page and open ReadyCheck from **View app actions**. Look for two **Suggested by agent** labels and **Save 2 checks**. Stop here to verify the review boundary without saving, approving or consuming a browser run.

On 12 December we verified this flow through the judge endpoint using a direct MCP client and a new installation. We opened Rovo Chat to confirm availability. The calls came from the MCP client. We did not test non-admin isolation or inaccessible issues.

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

The 5 December record covers the older production installation. The 12 December exercise covers a fresh judge-copy installation.

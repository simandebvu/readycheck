> Updated 9 December 2026. The app has four MCP tools: read ticket and checks, explain results, project readiness, and suggest checks. The three read tools were verified directly on production on 5 December 2026 (historical record below). An assistant can never approve checks or start a run, and Jira approval by a person is mandatory before every run.

# Production MCP: four tools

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

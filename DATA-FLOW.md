# Where ReadyCheck sends data

**Codegeist judge installation · Forge 2.66.0 · 18 December 2026** · [Judge checklist](JUDGE-CHECKLIST.md#test-both-shops) · [Privacy and retention](PRIVACY.md) · [Report a security issue](SECURITY.md)

Use synthetic tickets, public test shops and dedicated test accounts. **Replay the missing mug** shows recorded evidence without starting a browser job. A live hosted test sends approved checks outside Atlassian. Both [RSR-1 runs](evidence/rsr-1/) used Playwright with zero model calls. Simakk still processed the checks and browser evidence.

## One hosted run

```mermaid
flowchart TD
  A["Reviewer in Jira"] -->|"Save, approve and confirm a run"| F["Forge app and installation storage"]
  F -->|"Inspect saved Vercel preview"| P["Public test site"]
  F -->|"Setup, preflight and queue request"| H["Simakk hosted service"]
  H -->|"Signed request for approved job"| F
  F -->|"Checks, target and authorization"| H
  H -->|"Playwright browser actions"| P
  P -->|"Page content"| H
  H -->|"Signed result and eligible replay frames"| F
  F -->|"Verdict, coverage and history"| A
  H -.->|"Optional AI drafting or assisted checks"| M["Anthropic"]
```

1. **Connect.** An administrator saves a preview. Forge sends the project key, setup revision, URL and callback details to Simakk. The service verifies the Forge invocation. Connecting does not start a browser run. On supported non-Vercel sites, the hosted service checks a site marker and project token.
2. **Review.** The reviewer compares checks with the Jira ticket. A saved draft or MCP suggestion cannot authorize a run. The reviewer approves the revision and confirms the target. Forge checks the issue, approval, QA status, target and allowance before dispatch. A reserved attempt can count even if dispatch later fails.
3. **Execute.** The queue request identifies a job. The service retrieves the approved checks, assumptions, questions, identifiers, approval and build details through the signed callback. It can retrieve configured test credentials for sign-in. Anyone with access to the preview or its logs may see browser requests. Keep sensitive values out of URLs and test content.
4. **Return evidence.** Forge verifies the callback signature, timestamp and project connection. The browser returns verdicts and observations. Public runs can include screenshots. Signed-in hosted runs omit screenshots but can still return text. A changed preview moves the prior result into history. A pass does not change Jira status.

## Other paths

| Choice | Who receives what | Control |
| --- | --- | --- |
| Paired runner | The team’s Docker or GitHub Actions runner receives approved checks, ticket key, revision, target and policy. Browser sessions and screenshots stay with the runner. | Pair with a one-time code. Subsequent requests use a signature, timestamp and single-use nonce. The stricter local or Jira evidence policy limits the return. Start with verdicts only. |
| AI draft | Simakk receives ticket text and identifiers. Anthropic can process ticket text, visible page text and controls. | Separate request before approval. Review the proposed checks. No browser run is authorized by drafting. |
| Assisted execution | Hosted assistance can send instructions and observations to Anthropic. A paired runner can use its configured provider. | Use structured checks for deterministic execution. Check the provenance on each result. |
| MCP | The connected client can receive authorized Jira context and result summaries. | Three read tools and one suggestion tool. No approval or run tool. Review client retention before connecting. |

## Permission audit

The [base manifest](forge/manifest.yml) supports several deployments. The judge package removes the two GitHub fetch destinations and three legacy gateways from that base. These removals apply only to the judge installation. They do not control which services a team-operated runner can reach.

| Judge capability | Reason and boundary |
| --- | --- |
| Backend fetch to `https://*.vercel.app` | Forge inspects saved previews and build markers. The wildcard covers changing deployment hosts beyond the two sample shops. It is not an allowlist of just those shops. |
| Forge Remote `readycheck-api.simakk.co.za` | Simakk runs setup, queueing, browser execution, delivery and cleanup. The remote declares compute and storage of in-scope end-user data. |
| Dynamic `readycheck-customer-callback` | Hosted job authorization, test sign-in, drafts and result delivery need per-request responses. |
| Dynamic `readycheck-own-runner` | Pairing, claiming work, authorization and completion require job-specific replies. Treat pairing codes and runner secrets as credentials. |
| Jira read and write, app storage and personal data reporting | Read ticket and project context, post requested comments, write issue properties, store checks and evidence, and handle privacy reporting. |

**Removed from the judge package** — `api.github.com` and `raw.githubusercontent.com` served legacy repository diagnostics and workflow dispatch. The `readycheck-global-budget`, `readycheck-scripted` and `readycheck-runner` web triggers served the older workflow. Hosted allowances and the paired runner use separate paths. The private runner can still be launched by your own GitHub Actions workflow.

The remote, preview access and two dynamic triggers mean this installation does not qualify for the [Runs on Atlassian badge](https://developer.atlassian.com/platform/forge/runs-on-atlassian/).

## After testing

Disconnecting stops the project connection and keeps history. Forge evidence has no automatic expiry. Hosted cleanup clears terminal job payloads and results 30 days after job expiry and delivery records 30 days after staging. This does not guarantee physical erasure or delete provider records, backups or exports. See [retention and removal](PRIVACY.md#storage-and-retention) before testing. For a data request, contact info@simakk.co.za with the site and project identifiers. Never send credentials or callback URLs.

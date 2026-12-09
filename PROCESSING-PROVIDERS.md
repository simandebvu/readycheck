# ReadyCheck processing providers

Updated 7 December 2026. Provider: Shingirayi Mandebvu, operating under the Simakk brand. Contact: info@simakk.co.za.

ReadyCheck uses the following processing environments. This list describes the current hosted customer flow and retained legacy testing evidence. Execution is paused; installation, saving criteria and Jira approval do not independently enable a model or browser run.

| Provider | Purpose and data | Location boundary |
| --- | --- | --- |
| Atlassian | Jira integration, Forge application/storage, criteria, approval identities, saved results and project settings; Marketplace license reporting for site/entitlement matching and bounded attempt allowances. | Atlassian's service locations and applicable customer arrangements. ReadyCheck does not offer an independent residency selection. |
| Hetzner Online GmbH | Operator-managed VPS hosting for connection metadata, encrypted job payloads/results, callback delivery, operational records and spending controls. | Current VPS is in Helsinki, Finland. Hetzner Finland Oy provides local infrastructure/support services. This location does not constrain other providers below. |
| Cloudflare | DNS and gateway edge protection/proxying; network requests and associated traffic/security metadata. | Global network. No ReadyCheck-specific EEA-only processing restriction is represented. |
| Anthropic | During an explicitly enabled run, the Claude API processes bounded approved criteria, browser observations and action history and returns proposed actions/results. Where AI drafting is switched on and a person presses "Draft checks with AI", it also processes the ticket summary, acceptance-criteria lines and the preview page's visible text and control names, and returns suggested checks. | External API processing under the applicable commercial terms and provider locations; ReadyCheck does not promise EU-only processing or zero retention. |
| GitHub | Source/distribution hosting and the separate legacy Actions runner, including approved synthetic missions, workflow logs and deliberately published evidence. The current hosted customer runner operates on the VPS. | External cloud processing; no ReadyCheck-selected residency restriction. Public repository content and published artifacts are public. |
| Vercel | Public synthetic preview applications, documentation/privacy pages, request and deployment metadata. | External hosting/edge processing; no claim that all traffic remains in Finland or the Jira site's region. |

Separately authorized MCP clients receive read-only Jira context and saved evidence. They are selected by the customer and may use further providers under their own terms. They cannot approve or execute ReadyCheck missions through the three read-only tools.

The operator is based in South Africa. Support and administration can involve access from South Africa. Hosting a database in Finland is not a claim that all processing remains inside the EEA.

## Retention and requests

Hosted terminal job payloads/results are cleared after 30 days measured from job expiration; delivery records expire 30 days after staging. Received uninstall revocations remove the installation's hosted content as described in the privacy notice. Minimal accounting/replay-prevention records remain. Outages or an undelivered uninstall callback can delay cleanup.

Forge records, historical logs, exports and recovery copies have separate lifecycles. There is no single maximum deletion deadline covering every system, and some records currently have no automatic expiry. Provider-held copies follow applicable provider terms. Contact support for access/removal; requests require verification of authority and coordinated handling of external copies. Deletion does not reset consumed attempts or the shared spending ledger.

## Billing report minimisation

Read-only Marketplace synchronization receives license reports that may contain contact fields. ReadyCheck discards those contacts and caches only installation/site/entitlement identifiers and calculated limits in app memory for five minutes, with an expiry sweep within approximately one further minute. The cache is not written to a billing database or disk backup. Reports are not sent to the browser-testing model. Reading a report does not authorize execution or replenish the spending ledger.

## References

- [ReadyCheck privacy notice](https://readycheck-two.vercel.app/privacy.html)
- [Hetzner data protection](https://docs.hetzner.com/general/company-and-policy/data-protection-at-hetzner/)
- [Cloudflare DPA](https://www.cloudflare.com/cloudflare-customer-dpa/)
- [Anthropic commercial DPA guidance](https://privacy.claude.com/en/articles/7996862-how-do-i-view-and-sign-your-data-processing-addendum-dpa)
- [Support](SUPPORT.md)

Provider agreements do not constitute independent certification of ReadyCheck. This list does not grant new permissions or authorize execution.

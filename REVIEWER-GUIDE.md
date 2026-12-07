# ReadyCheck: reviewer walkthrough

Updated 7 December 2026. Marketplace candidate: Forge 8.1.0, build 8001000. [Review ticket](https://ecosystem.atlassian.net/browse/ECOHELP-194590). The listing is pending review, not published. Existing test sites can run earlier installed versions; they are not proof of a fresh licensed 8.1.0 installation.

## Start here

ReadyCheck keeps browser evidence attached to the exact Jira criteria a person approved. When the requirements change, the old clearance becomes stale. The Release Board and read-only MCP tools expose that evidence to people and coding assistants.

For the configured review site, open [KAN-1](https://simakk-readycheck-judges.atlassian.net/browse/KAN-1) using an account with access. This is a permissioned Jira site, not an anonymous demo. Contact **info@simakk.co.za** if review access is needed; no terminal, API key or private workspace should be requested from reviewers. Do not use another person's login.

## Five-minute review

1. Open the ReadyCheck issue panel. Inspect the saved criteria revision, approval and recorded results. A historical pass applies to its recorded mission/build, not every later change.
2. On a separate synthetic ticket, import ticket text, edit observable criteria and save. Review the approval dialog; approval records the exact saved version and does not itself run a browser.
3. Change a requirement after approving that synthetic ticket. Refresh after the Jira update is processed. The previous clearance must no longer authorize the changed mission. Preserve KAN-1's demonstration evidence.
4. Open ReadyCheck Release Board. Compare ticket readiness with the panel. Missing behavioral evidence stays unverified; an HTTP/title check is not a browser journey pass.
5. With an already authorized MCP client, inspect `rc-mcp-context`, `rc-mcp-explain`, and `rc-mcp-project-readiness`. See [MCP setup](MCP-READONLY.md). These tools neither approve nor execute missions; new OAuth access requires separate consent.

## Execution is paused

This review configuration grants no new browser attempts. A paused button is expected. A live run requires an eligible connected installation, current Jira approval, customer/global allowance and separately enabled execution. Reviewers should not bypass these gates or add personal model credentials.

The production customer-flow test on 6 December started from Jira, passed all six synthetic catalogue criteria and returned its signed result to Jira. It used three model requests, no retry, and took 1m37s. Earlier GitHub runner and MCP recordings are historical evidence from their identified versions/sites, not a new run of the Marketplace candidate.

## Installation and commercial status

Marketplace review must resolve the licensed-installation path before we can promise a public install-and-use experience. [INSTALL.md](INSTALL.md) contains historical sharing/package instructions; its older archive is not the 8.1.0 Marketplace binary. The submitted listing identifies the reviewed version. Assistance: **info@simakk.co.za**.

The accepted entry allowance is eight shared attempts per UTC month, with larger price-linked pools and two lifetime trial attempts per installation. These apply when the service is activated, not while paused. See [customer terms](CUSTOMER-TERMS.md) and [customer guide](CUSTOMER-GUIDE.md).

Use fictional preview data. Demonstrated browser support is bounded to public static synthetic previews meeting the reset/criteria contract, not arbitrary authenticated applications or production transactions. [Privacy notice](https://readycheck-two.vercel.app/privacy.html). Customer ROI and broad reliability remain unmeasured.

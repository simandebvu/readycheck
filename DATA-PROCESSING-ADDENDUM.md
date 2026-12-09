# ReadyCheck Data Processing Addendum

Provider-completed agreement form, version 7 December 2026. This form is not a signed customer agreement. Complete the customer record and have both parties execute it before relying on it for restricted transfers. Publishing or installing ReadyCheck does not sign this form or enable execution.

## Agreement and parties

By executing this cover page, the parties incorporate the [Bonterms Data Protection Addendum Version 2.0 (Cover Page Version)](https://bonterms.com/standard/dpa-v2-cover-page-version), including its Exhibits A and B, with the processing details and additional terms below. The standard's order of precedence applies. Its transfer safeguards take precedence over inconsistent commercial terms.

| Key term | ReadyCheck terms |
| --- | --- |
| Provider / data importer | Shingirayi Mandebvu, individual, trading as Simakk |
| Provider address | 2 Mushroom Road, Midrand, Gauteng, South Africa, 1686 |
| Provider privacy contact | info@simakk.co.za |
| Main Agreement | The customer's ReadyCheck Marketplace order incorporating the Bonterms Standard End User Agreement v1.0 and ReadyCheck Customer Terms dated 7 December 2026; record the order and acceptance date in the customer record below. |
| DPA effective date | Date of the last signature on this cover page; no retroactive signature or transfer authorization is implied. |
| Service | Versioned Jira criteria, human approval, saved verification evidence and release readiness; optional bounded browser checks when separately enabled. |
| Subprocessor list | [Processing providers](PROCESSING-PROVIDERS.md), together with the allocation of roles below. Save the version supplied at execution with the signed agreement. |
| Subprocessor notice | Email to the customer's nominated privacy or administrator contact, at least 30 days before a new subprocessor processes its personal data. Updating a web page alone is not notice. |
| Designated EU law / member state | Ireland / Ireland, for the EU SCCs only. This does not replace the Main Agreement's South African law for other matters. |

### Customer record — completed separately for each customer

Record the customer's full legal name, main address, registration number if applicable, privacy contact name and email, Jira installation identifier, Marketplace order reference and Main Agreement acceptance date. Record its relevant activities (software development and release quality assurance, with any different activity specified), and whether it acts as controller or processor for the supplied data. If it is a processor, identify its instructing controller and authority for the subprocessing. These customer-specific facts must not be inferred from a Jira display name.

Record the competent EU supervisory authority under SCC Clause 13 when relevant, using the customer's establishment, representative or applicable data-subject location. Do not default this to Ireland merely because Irish law governs the SCCs.

## Processing details — SCC Annex I

**People:** customer staff, contractors, Jira reviewers and administrators; support contacts. The supported preview uses fictional people and transactions. The service is not intended to process a customer's end-user database, children’s data or special-category/criminal-offence data.

**Data:** Jira account identifiers, issue/project/installation identifiers, approval actors and timestamps, customer-supplied ticket titles and criteria, revisions, preview URLs, browser observations and screenshots, result summaries, support communications, and security/usage metadata such as IP addresses and request timestamps. Free text and screenshots can contain incidental personal data despite the synthetic-data restriction; those data remain covered by this DPA.

**Operations and purpose:** retrieve selected Jira context; store and revise criteria; record approval; detect requirement changes; admit a separately authorized check; send bounded observations to the model processor; collect evidence; deliver results to Jira; provide read-only customer-authorized MCP context; administer security, support and allowance enforcement. No sale, advertising use or independent model-training purpose is authorized by the customer's instructions.

**Frequency:** on installation, user requests and Jira events; only during separately enabled, approved runs for browser/model processing. Support and security administration are episodic. Approval must match the exact criteria revision and does not override the service execution switch.

**Locations:** Forge/Atlassian service locations; the current VPS in Helsinki, Finland; operator access from South Africa; global edge/API locations as stated in the provider list. No exclusive EEA residency is promised. Plaintext must be available to authorized runtime processing, so storage encryption does not prevent all lawful-access exposure.

**Duration and deletion:** for the service term, then in accordance with section 8 of the incorporated DPA. Hosted terminal job payloads/results expire 30 days after job expiration; staged delivery content expires after 30 days. Received uninstall revocations initiate hosted content cleanup. Forge content, recovery copies and historical records require coordinated handling; there is no assertion that uninstall instantly erases every copy. The customer may request return or deletion through the privacy contact. Retained personal data must have a documented purpose and justified duration, remain protected, and must not be restored to ordinary use. Indefinite retention merely because a cleanup is inconvenient is not authorized. Minimal non-content accounting may remain to prevent replay and preserve consumed allowances; unnecessary identifiers must be removed when no longer justified. A deletion certificate, if requested, must accurately identify any lawful exceptions and outstanding copies.

## Security measures — SCC Annex II

The following describes the implemented boundary, rather than a certification:

- Jira permissions and authenticated Forge context bind reviews and approvals to the relevant installation. Settings require administrator authorization; approval remains a Jira human action. MCP tools provide read-only context and cannot approve or execute.
- The hosted gateway checks installation identity, signed connection/callback messages, approved revision and admission limits. Global and installation budgets are independent gates. Execution is currently disabled; no DPA signature turns it on.
- HTTPS protects service traffic. Hosted job/result and callback content use application-level encryption with authenticated tenant bindings. Active ReadyCheck service directories, private configurations and retained staging files use the existing encrypted VPS volume. Recovery key material is kept separately and is never included in customer evidence.
- Dedicated service identities, filesystem restrictions, restricted publisher access and fail-closed mount checks protect the service. Hosted services have swap and core dumps disabled; browser temporary files and service logs target the encrypted service storage.
- Storage coverage is not a claim that the entire shared VPS, shared database volumes, historical freed blocks or every provider copy is encrypted. The shared model proxy is configured not to store prompt/response bodies in spending logs. Minimal operational records can remain outside the dedicated volume. Customers needing universal encrypted-at-rest coverage must not treat this document as evidence of that guarantee.
- Recovery preparation checks database integrity and authenticated content and stops queued work. Operators must reconcile later deletion/revocation requests before activating a recovered copy. The spending ledger must not be restored or reset as part of customer data recovery.
- The provider operates the monitored privacy/security mailbox and keeps incident, request and change records. There is no ReadyCheck ISO/SOC certification or independent penetration-test claim. Evidence and proportionate audit cooperation follow the incorporated DPA.

## Provider roles and onward processing

Hetzner hosts the operator-managed service. Cloudflare provides the gateway edge/network service. Anthropic processes bounded observations only for separately enabled runs, and ticket text with preview page text only for AI drafts a person requests where AI drafting is switched on. Atlassian processes the app's Forge content; its direct relationship with the customer's Jira service also remains applicable. Vercel hosts the documented synthetic previews and public documents; GitHub hosts distribution and retained legacy test evidence, with the legacy Actions route separate from the current customer VPS runner. Where a provider processes Customer Personal Data on ReadyCheck's behalf, the DPA's subprocessor duties apply. A provider list entry alone is not proof of a signed onward-transfer agreement.

A customer-selected MCP client or preview provider is governed by the customer's separate selection and instructions; it is not automatically appointed as a ReadyCheck subprocessor. No customer ticket/evidence is to be placed in the public GitHub repository as a normal service operation. Authorized support disclosure is limited to what is necessary.

## Transfers and regional terms

Exhibit A of the incorporated DPA supplies the EU SCC framework (Decision 2021/914), including Module 2 when the customer is controller and Module 3 when it is processor, the UK Addendum and Swiss adaptations. The parties and processing details above complete the corresponding annex information once the customer record and signatures are completed. The applicable transfer mechanism must be confirmed for each onward route; ReadyCheck does not claim DPF certification or South African adequacy.

The parties must complete the applicable transfer assessment and any necessary supplementary measures before relying on those clauses. If sufficient protection cannot be established, the affected transfer must not commence, or must be suspended. A signed form alone does not establish that assessment. The current disabled execution gate must remain in place unless separately authorized.

## Additional terms

1. For this DPA, Customer Data includes the customer-supplied Jira content and service-generated review/evidence data described above. This clarifies the relationship to the existing Marketplace end-user agreement; it does not replace it.
2. Access, return and deletion requests may be made to info@simakk.co.za. Verify the requester's authority and scope; a request concerning one person does not authorize deletion of the whole installation. Support-assisted handling is available; no automated universal deletion capability is represented.
3. The incorporated incident, subprocessor notice, audit and assistance provisions are not removed by the absence of a general support SLA. Security incident notification remains without undue delay and within the standard's 48-hour maximum after awareness.
4. Where POPIA applies, the provider acts on the customer's authorization, maintains confidentiality and appropriate safeguards, and notifies the customer of unauthorized access or acquisition as required by applicable law. Mandatory statutory duties and applicable transfer safeguards prevail over conflicting contractual limitations.
5. This agreement does not increase run allowances, authorize publication or production transactions, or change the global spending budget.

## Execution record

Customer authorized representative: legal name, title, signature and date, together with the completed customer record above.

Provider authorized signatory: Shingirayi Mandebvu, individual; signature and date to be supplied on execution.

No signature is supplied by this file. Retain the completed version and incorporated standard with both parties' records.

Bonterms DPA v2.0 is © 2026 Bonterms, Inc., available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This ReadyCheck cover page supplies product-specific details and additional terms; the linked standard is incorporated, not represented as an unmodified ReadyCheck-authored agreement. The standard is not a certification or legal opinion about ReadyCheck.

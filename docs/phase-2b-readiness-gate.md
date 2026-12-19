# Phase 2B readiness gate — seller-reviewed order requests

**As-of date:** 19 December 2026  
**Status:** PREPARATORY DOCUMENTATION ONLY — Phase 2B is blocked  
**Stack position:** Documentation-only follow-up to PR #33 (Phase 2A)  
**Production effect:** None. This document does not create or enable an order API, database schema, Supabase migration, Edge Function, seller dashboard, customer-data write, or production deployment.

## 1. Decision

Phase 2A is the completed domain-contract slice: it validates a request containing product IDs and quantities and defines a pure seller-review state policy. It is not an authenticated order system. The combined Phase 0–2A code snapshot passed the latest aggregate quality workflow, but that validation does not clear the separate owner, legal, infrastructure, or security gates below.

**Do not start Phase 2B implementation or accept live customer order data until every mandatory gate in Sections 2–5 has an evidence-backed owner sign-off.** Do not fill unknown business details with placeholders or inferred values.

## 2. Business-owner evidence required

The repository's business-information register currently records these items as requiring owner confirmation. Each needs a named responsible owner and documentary or otherwise verifiable evidence:

| Gate | Evidence required | Current state |
|---|---|---|
| Seller identity and role | Exact individual/legal-entity seller identity; whether the actual model is independent seller, direct seller, marketplace, inventory-led e-commerce entity, or another structure | BLOCKED — owner confirmation |
| Seller / brand authorisation | Written authority for any claim of AWPL affiliation, authorisation, or direct-seller status; confirm permissions for names, logos and brand assets | BLOCKED — documentary proof |
| Public business details | Actual business address/display decision, monitored customer-care and grievance contacts, and responsible complaint handler | BLOCKED — owner confirmation |
| Product and regulatory classification | SKU-by-SKU label, category, licence/registration, ingredients, permitted claims and seller role; separately assess food, health, cosmetic and other regulated categories | BLOCKED — evidence/legal review |
| Tax and registrations | Applicability of GST, FSSAI and any other registration/invoice obligations to the actual seller and transaction flow | BLOCKED — role-specific review |
| Fulfilment | Who owns stock, confirms availability, packs, dispatches, delivers and handles failed deliveries | BLOCKED — operating process |
| Customer terms | Actual delivery coverage/timelines, cancellation, return, replacement and refund conditions and responsible contact | BLOCKED — owner confirmation |
| Customer-data governance | Data controller/fiduciary role, purposes, notices, lawful basis/consent where applicable, data recipients, retention, deletion, grievance route and WhatsApp hand-off | BLOCKED — owner and legal review |
| Pricing and incentives | Verified source and permission for any DP/SP or other non-MRP price/incentive display; keep out of the order schema until verified | BLOCKED — documentary proof |

The current public site is a static catalogue with a customer-reviewed WhatsApp enquiry flow. The current repository documentation describes customer profile data stored in browser local storage and included in a WhatsApp draft only when the customer chooses that hand-off. It does not describe an active server-side order database or seller order console. Do not describe an enquiry or a future request receipt as an accepted order.

## 3. Regulatory issue-spotting as of 18 December 2026

This is a technical readiness checklist, not a legal opinion or a determination that a particular law applies to this business. Applicability depends on the actual seller, product categories, transaction path and role. Obtain a qualified India-specific legal/compliance review and check the latest official notifications before launch.

### 3.1 Consumer Protection (E-Commerce) Amendment Rules, 2026

The Department of Consumer Affairs' 2026 amendment notification states that the amendments take effect on **1 January 2027**. The implementation review must therefore treat this as an upcoming effective date as of this document's date, not as an already-effective rule on 18 December 2026.

Before any online transaction launch, have counsel map the actual business model to the amended rules and verify the applicable requirements. The amendment addresses e-commerce disclosures and consumer-care/grievance handling, including seller/business identity and contact information, complaint acknowledgement and resolution expectations, convergence with the National Consumer Helpline, treatment and disclosure of sponsored/ranked listings, price-reduction representations and recurring dark-pattern review obligations. Do not assume every marketplace-specific provision applies identically to an independent inventory-led seller; document the classification and each applicable provision.

Official sources:
- Gazette notification, Consumer Protection (E-Commerce) (Amendment) Rules, 2026: https://egazette.gov.in/WriteReadData/2026/276125.pdf
- Department of Consumer Affairs-hosted Gazette copy: https://consumeraffairs.gov.in/public/upload/files/E%20Commerce%20Amendment%20Rules%202026_1789128659.pdf

Before the effective date, prepare a clause-by-clause applicability matrix that cites the official Gazette text, identifies the site component/process affected, assigns an owner and records the evidence of implementation. Do not use generic, unverified public policy text to satisfy an owner-disclosure requirement.

### 3.2 Digital Personal Data Protection Act, 2023 — staged commencement

The Central Government's commencement notification dated **13 November 2025** uses a staged timeline. As of **19 December 2026**, the notification's one-year tranche — Sections 6(9) and 27(1)(d) — reached its commencement date on **13 November 2026**. The larger group of operational provisions, including Sections 3–17 and most of the remaining substantive provisions listed in the notification, is scheduled to commence eighteen months after publication — **13 May 2027**. Certain institutional and enabling provisions commenced on publication.

This is a date-based reading of the published commencement notification, not a determination of how any provision applies to this business. Confirm the current law and any later instruments with qualified counsel before launch.

Do not state that the whole Act became operative at once in November 2025 or November 2026. Before collecting data through a new order flow, counsel must confirm the provisions and Rules actually in force on the launch date, including any later corrigenda, notifications and applicable transitional requirements.

The Digital Personal Data Protection Rules, 2025 also use staged commencement. The MeitY publication page records publication on 14 November 2025: Rules 1, 2 and 17–21 commenced on publication; Rule 4 reached its one-year commencement date on **14 November 2026**; and Rules 3, 5–16, 22 and 23 are scheduled to commence eighteen months after publication (**14 May 2027**). Review the 16 December 2025 corrigendum and any later instruments before relying on this schedule.

Design the future system to support clear notices, purpose limitation, data minimisation, secure handling, controlled processor/third-party sharing, retention and deletion workflows, user requests/withdrawal where applicable, and auditable incident handling. These are design controls to prepare for the applicable regime; this document does not certify that the current static site or any future provider configuration is compliant.

Official source:
- MeitY, Gazette notification G.S.R. 843(E) on commencement of the Digital Personal Data Protection Act, 2023 (13 November 2025): https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf
- MeitY, Digital Personal Data Protection Rules, 2025 (G.S.R. 846(E)): https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf
- MeitY, enforcement timeline and corrigendum index: https://www.meity.gov.in/documents/act-and-policies/enforcement-timeline-for-the-dpdp-act-2025-gDOxUjMtQWa

### 3.3 FSSAI and food e-commerce role

FSSAI issued an order dated **18 March 2026** addressing licensing for e-commerce food business activities. The order states that an e-commerce entity which lists food business operators/food products and facilitates orders or transactions on its website is within the central-licence direction described there, subject to the order's scope and stated exceptions/role distinctions.

Do not assume that every AWPL product is a food product, that the storefront is automatically an e-commerce food business operator, or that a WhatsApp enquiry is equivalent to a website checkout. Classify each SKU from its actual label and legal category, map the actual facilitation/transaction flow, and obtain written role-specific guidance from the relevant FSSAI authority or qualified counsel before making any food product available for online transaction.

Official source:
- FSSAI order dated 18 March 2026 — e-commerce food business licensing: https://fssai.gov.in/upload/advisories/2026/03/69baca7e9787aCompliance%20Obligation%20ONDC%20Model.pdf

### 3.4 Direct selling and product/advertising claims

Review the Consumer Protection (Direct Selling) Rules, 2021 together with the 2023 amendment and the actual contractual/operating arrangement. Do not infer direct-seller status or authorisation from a product catalogue, brand name or informal relationship. Do not publish unsupported health, therapeutic, ingredient, certification, stock, delivery, income or savings claims. Product statements must be traceable to the applicable product label, official source and an approved claim basis.

Official starting point:
- Department of Consumer Affairs — Direct Selling Rules and amendment: https://consumeraffairs.gov.in/public/upload/files/232214_1732704293.pdf and https://consumeraffairs.gov.in/public/upload/admin/cmsfiles/whatsnews/The_Consumer_Protection_Direct_Selling_Amendment_Rules%2C_2023_whatsnews.pdf

## 4. Dedicated backend environment and security-design gate

Before writing a migration or deploying a function, the project owner must explicitly approve and make available an **active, dedicated development/test Supabase project**. Record the project owner, region, billing responsibility, access method, backup/restore arrangement, retention/deletion approach and incident contact. Do not use production customer data for testing. Use synthetic fixtures only.

**Environment discovery — 19 December 2026:** the connected Supabase project `hari-ram-awpl-store` (ref `arugzsebrhmkbswbrwtj`) was subsequently checked read-only in PR #41 on 19 December 2026 and reported `ACTIVE_HEALTHY` (Free plan, `ap-northeast-1`, PostgreSQL 17.11). The preflight recorded no application migrations, Edge Functions, development branches, public application tables/views or RLS policies; health/performance advisors returned no lints. The security advisor still reports two warnings concerning the existing `public.rls_auto_enable()` helper attached to `ensure_rls`; these remain for platform-owner review. This health check does not establish that the project is a dedicated development/test environment or approve its use. Project owner, purpose, billing responsibility, quota/cost, backup/restore, incident ownership, region suitability and explicit test-environment approval remain outstanding. No application SQL, migration, deployment, branch, API, Auth user or customer-data mutation was performed. Do not begin database work until the owner explicitly approves the environment and G1–G3 are closed.

The backend design must be reviewed and approved before implementation. At minimum:

1. Keep the public storefront static unless a separate trusted server architecture is formally selected. All privileged writes must pass through a trusted backend.
2. Keep service-role keys and other privileged secrets in backend secret storage only. Never commit them, expose them through `NEXT_PUBLIC_*`, or include them in a static client bundle.
3. Use a private/non-exposed schema for privileged tables where practicable. Enable RLS for every table reachable through exposed schemas and grant the minimum table/column privileges.
4. Customer reads must be constrained to the authenticated customer's own records. Seller/owner access must come from a trusted server-side role source, not client fields or editable user metadata.
5. Prefer invoker functions. If a definer function is necessary, keep it private, pin an empty search path, schema-qualify references, revoke default PUBLIC/anon execution, and grant execution only to the intended role.
6. Validate and normalise all inputs at the backend. Resolve product IDs against the authoritative catalogue and calculate all amounts on the server. Ignore client-provided price, discount, total, stock, ownership, seller role and status.
7. Use an idempotency key and one transaction for request, line snapshot and initial status event. Make the submitted snapshot immutable and audit every state change with actor, UTC timestamp, previous/new status and reason.
8. Add rate limiting, abuse protection, secure seller authentication (MFA where supported), CSRF protection for cookie-authenticated state-changing routes, and safe public error responses.
9. Keep names, phone numbers, addresses, access tokens and opaque tracking secrets out of URLs, analytics and routine logs. Define access, retention, deletion and backup policy before collecting live data.
10. Add database tests for permitted and denied access paths, verify RLS and grants, run provider security advisors, and test backup restoration and failure recovery before any pilot.

## 5. Phase 2B acceptance matrix

Phase 2B is not accepted until the following tests pass on a dedicated test environment and are reviewed against the approved business process:

| ID | Acceptance test | Required result |
|---|---|---|
| P2B-01 | Submit malformed, empty, duplicate, over-limit and invalid-quantity requests | Backend rejects safely; no partial row writes |
| P2B-02 | Add client price, subtotal, discount, stock, seller role, owner ID or status fields | All untrusted fields ignored/rejected; authoritative server values used |
| P2B-03 | Submit unknown, inactive or non-orderable product IDs | Request rejected with no order record |
| P2B-04 | Replay the same idempotency key | Exactly one request/snapshot is recorded |
| P2B-05 | Interrupt the transaction during request creation | Atomic rollback; no orphan order, line or event |
| P2B-06 | Customer A reads Customer B's request; anonymous user attempts a read | Denied at the database/API layer |
| P2B-07 | Customer attempts seller transition or sets seller metadata | Denied; seller authority derived from trusted server-side role |
| P2B-08 | Concurrent seller state updates | Invalid transition or stale version rejected; audit history remains consistent |
| P2B-09 | Inspect client bundle, static export, logs, analytics and URLs | No privileged secrets or unnecessary PII |
| P2B-10 | Exercise rate limits, restore backup and follow deletion/retention workflow | Documented and verified operational controls |
| P2B-11 | Verify seller disclosures, product restrictions, customer-care and return/refund text | Matches owner evidence and applicable legal review |
| P2B-12 | Test the customer and seller journeys end-to-end with synthetic data | Request receipt is clearly not an acceptance; seller must explicitly accept after review |

A passing unit or Playwright suite alone is not proof of database security. The SQL/RLS tests and negative authorization tests are mandatory.

## 6. Work sequence after gates clear

1. **Owner evidence:** close Section 2 with verified values and a signed decision on the actual business and seller model.
2. **Regulatory review:** complete the SKU/category, e-commerce, direct-selling, consumer-care, privacy, tax and fulfilment applicability matrix.
3. **Environment approval:** provision the dedicated development/test project and assign its technical and billing owner.
4. **Security design review:** approve schema, grants, RLS predicates, server-side role source, API contract, data retention and threat model.
5. **Phase 2B implementation:** build only against synthetic data in the approved test environment.
6. **Independent verification:** run the complete type, lint, build, browser, API, SQL/RLS, negative-access, backup/restore and security checks.
7. **Seller-only pilot:** test with authorised seller accounts and synthetic requests; no public customer data.
8. **Release decision:** only after documented owner/legal/security sign-off, perform a separately approved controlled customer pilot. Production rollout is a later explicit gate.

## 7. Current completion ledger

| Work item | State | Evidence / remaining action |
|---|---|---|
| Phase 0 WhatsApp cart and performance work | Implemented; latest parent workflow passed | PR #31 / run #50326773967; preserve exact head when synchronising |
| Phase 1 Hindi product descriptions and English product names | Implemented in stack; combined snapshot passed | PR #32; branch is 3 commits behind PR #31 and needs sync + its own target-branch validation |
| Phase 2A request contract and pure state policy | Implemented in stack; combined snapshot passed | PR #33; branch is 3 commits behind PR #32 and needs sync + its own target-branch validation |
| Combined Phase 0–2A validation | Passed | PR #34; run #50326831706 (pull-request event) on commit `979f9ccf2ddb236eb829378a6d7dc2c2fbd59fdb`; PR #34 reports 56 Playwright tests and Lighthouse gates passed |
| Phase 2B readiness requirements | Documented here; legal dates rechecked 19 Dec 2026 | Owner evidence and legal applicability review remain blocked; Supabase reports ACTIVE_HEALTHY in the PR #41 read-only preflight, but dedicated test-environment approval remains outstanding |
| Supabase development/test environment | Active candidate found, not approved | PR #41 read-only preflight reports `ACTIVE_HEALTHY`; confirm owner, purpose, dedicated test designation, region, billing/quota, backup/restore and security-warning disposition before any application database work |
| Backend schema, migration, Edge Function/API, seller dashboard | Not started | Do not implement until Sections 2–4 are approved |
| Live customer-data writes or production deployment | Not performed | Explicitly out of scope for this PR |

## 8. Release discipline

- Keep all product PRs unmerged until the entire approved project scope is complete and the final stack has been synchronised and validated.
- PR #34 is validation-only; do not merge it. Close it only after the product PR stack has its own final validation evidence and the release sequence has been approved.
- Before the eventual merge, update/rebase the stack in dependency order, inspect every changed file and rerun the required checks on the exact final heads. A green combined snapshot on a separate branch does not substitute for checks on the final PR heads.
- Merge product PRs in dependency order only at the final release gate. Then verify the production deployment and smoke tests against the resulting `main` commit.
- Never treat a mergeable flag, a draft PR, a documentation checklist, or a unit test as owner, legal, security or production approval.

**Next concrete action:** the business owner must supply and verify the outstanding Section 2 evidence and approve the dedicated test-environment owner/budget. Until then, Phase 2B remains blocked.

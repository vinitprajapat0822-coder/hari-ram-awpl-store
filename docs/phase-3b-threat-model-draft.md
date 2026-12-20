# P3B — Seller-reviewed order backend threat model (DRAFT)

**Artifact:** P3B-SEC-0  
**Date:** 19 December 2026  
**Parent:** P3B readiness handoff in PR #38; environment evidence in PR #41  
**Status:** Draft for owner, backend and security review — NOT APPROVED  
**Data policy:** Synthetic data only; no production customer/order data  
**Implementation status:** No database schema, migration, API, Edge Function, seller UI or policy is implemented by this document.

## 1. Decision boundary

This threat model converts the existing Phase 2A and Phase 3A contracts into reviewable security requirements. It is not a penetration test, legal opinion, compliance certification, or approval to collect customer data.

The following facts are verified in the repository or current connected project:

- The public storefront is a Next.js static export hosted on GitHub Pages. It must not contain privileged server credentials or make client-side seller authorization decisions.
- Phase 2A `src/lib/order-workflow.ts` accepts only product IDs and quantities and defines a seller-reviewed state graph.
- Phase 3A `src/lib/seller-order-management.ts` defines queue/detail/transition contracts, queue redaction, bounded filters, client-command allow-listing and an optimistic version field. Its comments explicitly state that the contract does not authenticate or authorize a seller.
- The business information register records operating model C (catalogue/enquiry plus future seller-reviewed requests), but seller/legal identity, authority, fulfilment, customer terms, contacts, product compliance and data lifecycle are still marked for owner confirmation.
- The restored Supabase project is `ACTIVE_HEALTHY`. The 19 December 2026 read-only preflight found no recorded migrations, no Edge Functions, no development branches, and no application tables/views or RLS policies in `public`.
- The project is in `ap-northeast-1` on the Free organization plan. Region approval, backup/recovery, remaining quota and operational ownership are not established.
- The security advisor reports anonymous and authenticated execution warnings for `public.rls_auto_enable()`. Catalog inspection found it attached to the enabled `ensure_rls` event trigger. Supabase documents an `rls_auto_enable()` SECURITY DEFINER event-trigger example with `search_path = pg_catalog`; this makes the observed pattern consistent with a documented RLS-enforcement mechanism, but it does not erase the advisor result or establish whether a REST RPC exposure path is reachable in this project. Record it as **platform-owner review required**, not as resolved or as proof of exploitability.

Source code does not show a running order backend. A TypeScript contract or synthetic preview page is not an authorization boundary.

## 2. Assets and security objectives

| Asset | Security objective |
|---|---|
| Customer identity and fulfilment fields | Collect only what the approved process needs; restrict access; define retention and deletion before collection |
| Request header, line snapshot and status history | Integrity, confidentiality, atomic writes and auditable changes |
| Catalogue facts, MRP and stock availability | Resolve from an approved authoritative source; never trust browser-supplied amounts or stock |
| Seller membership and permissions | Grant only through a trusted owner-controlled process; never from client-editable profile fields |
| Customer ownership and tracking reference | Prevent BOLA/IDOR and guessing; status lookup must not disclose seller-only or unrelated customer data |
| Authentication tokens and privileged keys | Keep out of static assets, URLs, logs and source control; rotate/revoke through an accountable operator |
| Idempotency keys and concurrency versions | Prevent accidental duplicate requests and stale status transitions |
| Backups, audit evidence and operational logs | Preserve recovery and accountability without retaining unnecessary PII |

## 3. Actors and trust boundaries

**Actors in scope**

- Anonymous website visitor.
- Authenticated customer A and a different authenticated customer B.
- Authenticated account that is not an approved seller.
- Approved seller, once the real seller identity and authorization source are verified.
- Store owner/administrator responsible for granting and revoking seller membership.
- Malicious or compromised browser session, including a seller session.
- Backend operator and hosting/provider administrator.

**Trust boundaries**

1. Browser/static bundle → trusted API. Treat all browser data as attacker-controlled, including product ID, quantity, price, discount, totals, owner, seller role, actor and requested status.
2. Trusted API → Supabase Auth. Validate the token/session server-side and use the verified subject; do not trust client-supplied identity.
3. Trusted API → database. Enforce least privilege, RLS, constraints and transaction invariants independently of frontend checks.
4. API → seller membership source. Membership must be owner-controlled, auditable and unavailable for self-service escalation.
5. Service/operator → backups, logs and configuration. Restrict access and document recovery, deletion, incident ownership and key rotation.

The actual hosting provider and seller-membership mechanism remain undecided. Any design below is a proposal for review, not an accepted deployment choice.

## 4. Threat register

| ID | Threat / abuse case | Impact | Required control before release | Evidence / test |
|---|---|---|---|---|
| T-01 | Anonymous visitor or customer A changes an identifier to read customer B's request (BOLA/IDOR) | Customer data disclosure | Verify authenticated subject and request ownership on every lookup; deny by default in API and database; avoid public sequential IDs | P3B-01, P3B-02, P3B-13 |
| T-02 | Customer changes `user_metadata`, request body or local storage to become a seller | Unauthorized access to all seller requests and actions | Seller authority comes from a trusted server-controlled membership source; never authorize from editable user metadata, client role fields or UI state | P3B-03, P3B-04 |
| T-03 | Browser modifies price, subtotal, discount, currency, stock, item name or seller identity | Incorrect request snapshot, financial dispute or inventory mismatch | Backend resolves product IDs against an approved catalogue and recomputes integer-paise values; reject unavailable or non-orderable products | P2B-02, P2B-03; P3B-07 |
| T-04 | Request replay or retry creates multiple request records | Duplicate fulfilment work and customer confusion | Require scoped idempotency key; unique constraint and atomic request/snapshot/event transaction; same key with a different payload must conflict | P2B-04, P3B-05; P3B-08 |
| T-05 | Failure between request header, lines, idempotency record and initial event | Orphaned or inconsistent records | Single database transaction; all writes commit or roll back together; no partial success response | P2B-05; P3B-11 |
| T-06 | Stale or concurrent seller action overwrites a newer status | Invalid lifecycle and misleading customer status | Compare expected version and current status atomically; validate the state graph server-side; append event in same transaction | P3B-08, P3B-09, P3B-10 |
| T-07 | Seller queue leaks phone, name, address, item details or internal DB IDs | Unnecessary PII exposure | Use the P3A redacted queue projection; detail access is separate, individually authorized and minimum necessary | P3B-05, P3B-06 |
| T-08 | Customer reference is guessed, enumerated or leaked in analytics/logs | Unauthorized status lookup | Use a cryptographically secure, high-entropy reference; rate-limit lookups; use proof-of-possession or authenticated ownership; never use a sequential ID as a bearer secret | P3B-01, P3B-02, P3B-12 |
| T-09 | Privileged key is bundled into JavaScript, source maps or public build environment | Full database compromise | Keep service-role/secret keys server-side only; do not use `NEXT_PUBLIC_*` for secrets; audit built output and CI logs | P3B-12 |
| T-10 | Customer PII or opaque reference is written to URLs, routine logs or third-party analytics | Persistent disclosure beyond the intended recipient | Redact identifiers and request bodies; keep sensitive values out of URLs; minimize analytics; restrict log access and retention | P3B-12 |
| T-11 | Public grants, unsafe views or SECURITY DEFINER functions bypass intended row checks | Unauthorized table/function access | Explicit grants, RLS on every exposed table, security-invoker views where supported, private schema for privileged objects, deny PUBLIC/anon execution for app definer functions; review advisors | P3B-13 |
| T-12 | Seller account is compromised or membership remains after departure | Unauthorized detail access and status changes | MFA where supported, short session lifetime appropriate to risk, documented revocation/offboarding, audit each seller action, least-privilege roles | P3B-04, P3B-06; operational review |
| T-13 | Automated submissions or status lookups exhaust resources or enumerate references | Availability loss and privacy probing | Rate limits, bounded request sizes/page sizes, per-account and network abuse controls, safe generic errors and monitoring | P2B-01; P3B-01, P3B-14 |
| T-14 | Backup, test data or old logs retain customer data beyond the approved period | Long-lived data exposure and inability to honour deletion | Define retention/deletion schedule and backup expiry; test synthetic-data restore; restrict backup access; record accountable owner | P2B-10; P3B-14 |
| T-15 | Malicious or mistaken operator grants seller access or edits order state | Unauthorized privilege and weak accountability | Owner-controlled membership changes, dual review for high-impact access where feasible, append-only audit history and periodic access review | P3B-03, P3B-13; owner sign-off |
| T-16 | Test branch or CI uses real customer data, secrets or production credentials | Cross-environment disclosure and production mutation | Dedicated approved test environment, synthetic fixtures only, isolated secrets and least-privilege credentials | P3B-12, P3B-14; G2 approval |

## 5. Proposed minimum architecture controls

These controls are proposed defaults for review. The backend provider and actual schema still require approval.

### Identity and authorization

- Authenticate customers on every API request; derive the subject from a verified server-side token, not a body field.
- Keep customer authentication distinct from seller authorization.
- Use a server-controlled seller-membership record with explicit active/revoked state, scope and audit metadata. Only a designated owner/admin process may create or revoke membership. The exact owner identity and operational approval path are unknown.
- Do not use `user_metadata`, a browser Zustand/local-storage value, a URL parameter or a hidden UI control as authorization.
- Seller queue, detail and transition calls each perform their own seller authorization check. A previously loaded dashboard page is not ongoing authorization.

### Database and API

- Prefer a non-exposed schema for request headers, line snapshots, idempotency records, seller membership and status events. Do not rely on obscurity of table names.
- If any table is exposed through the Data API, enable RLS and grant only the minimum roles/operations. Customer access must include an ownership predicate; `TO authenticated` alone is not ownership authorization.
- Use security-invoker views where views are needed. Prefer invoker functions. Any app-owned SECURITY DEFINER function requires a written justification, private schema, empty search path, schema-qualified references, restricted EXECUTE grants, an explicit identity check and advisor review.
- Keep privileged credentials server-side. The browser may use only a public/publishable key with a narrowly defined grant/RLS surface.
- Validate product IDs and quantities with the existing Phase 2A normalizer, then load authoritative catalogue facts on the backend and calculate money amounts there.
- Create the request header, immutable product snapshot, idempotency outcome and initial status event in one transaction.
- Treat the customer acknowledgement as "request received", never "order accepted". Only a verified seller may accept after the real stock/price/fulfilment policy is established.
- Keep queue and detail DTOs separate. The existing P3A queue projection excludes customer name, phone, address, line items and private database ID; preserve and enforce that separation at the API and database layer.

### Operations and privacy

- No real customer data in development, previews, CI artifacts or test environments.
- Define the data controller/processor roles, purpose, lawful basis/notice, data recipients, retention, deletion and grievance channel with the owner and qualified India-specific counsel before collection.
- Define backup recovery, key rotation, incident response, audit-log access and seller offboarding before pilot.
- Return stable but non-revealing API errors. Do not disclose whether another customer's request exists.

## 6. Supabase-specific review notes

Supabase's current guidance distinguishes Postgres grants (whether a role can reach a table/function) from RLS (which rows a role can access). RLS does not control function execution. Its guidance also warns that editable user metadata must not be used for authorization and that exposed SECURITY DEFINER functions need careful handling.

The preflight's `public.rls_auto_enable()` helper appears to follow Supabase's documented `ensure_rls` event-trigger example. The two advisor warnings remain visible. This project should not have the platform helper changed merely to silence a linter. The platform/security owner must confirm the managed function's intended Data API exposure and ACL. Separately, the application must create no SECURITY DEFINER function in an exposed schema without a reviewed reason and exact restricted grants.

No Supabase mutation is requested or performed by this threat model.

## 7. Traceability to current work

| Requirement | Existing component | Test / evidence | Owner needed |
|---|---|---|---|
| P3B-G1 business authority and lawful flow | Business information register | Verified owner evidence and qualified legal review | Business owner / counsel |
| P3B-G2 isolated environment | Supabase project and test branch/project | ACTIVE_HEALTHY, region, quota, backup/restore, cost and operator evidence | Project owner |
| P3B-G3 seller/customer threat model | This draft + PR #38 API handoff | Review and explicit acceptance of each residual risk | Security reviewer + business owner |
| P3B-I1 private schema, grants and RLS | Proposed backend persistence | SQL/RLS positive and negative tests; advisors | Backend owner + security reviewer |
| P3B-I2 submit/list/detail/transition API | `SellerOrderManagementPort` | P3B-01 through P3B-11, integration and concurrency tests | Backend owner |
| P3B-I3 seller admin UI | Future static UI behind trusted API | Seller/non-seller access and PII redaction tests | Frontend owner + QA |
| P3B-I4 privacy/recovery | Operations and data lifecycle | P3B-12 through P3B-14, backup restore and deletion rehearsal | Operations owner + QA |

## 8. Open decisions — must not be guessed

1. Exact seller/legal-entity identity, authority and operating model.
2. Who owns the store's seller membership list and can approve/revoke accounts.
3. Whether seller accounts are individual, shared or organization-managed; the permitted roles and scope.
4. Customer authentication requirements and whether a separate guest-request model is legally and operationally acceptable.
5. Which product catalogue is authoritative for orderability, MRP, stock and allowed quantities.
6. Which customer fields are truly required for the approved fulfilment process.
7. Actual delivery/service area, acceptance criteria, cancellation, return/refund, grievance and customer-care workflows.
8. Data retention/deletion period, backup expiry and responsible data owner.
9. Region approval, backup/restore evidence, monthly usage/quota and billing owner.
10. Backend provider and hosting boundary; the current static GitHub Pages frontend cannot itself host a trusted order API.
11. Platform-owner disposition of the `public.rls_auto_enable()` security advisor warnings.

## 9. Acceptance and approval checklist

This artifact is ready for review, not final approval. G3 may be marked approved only when a named security reviewer and the business/project owners have reviewed the identity source, threat register, data model, API, retention and operational controls.

- [ ] Business owner confirms seller identity, authority and real transaction/fulfilment model (G1).
- [ ] Qualified India-specific counsel reviews applicable consumer, privacy, product-category and tax obligations (G1).
- [ ] Project owner confirms region, billing responsibility, quota, backups, restore and operational contact (G2).
- [ ] Project owner explicitly approves a dedicated test environment and its exact cost (G2).
- [ ] Security reviewer approves seller-membership source and customer ownership model (G3).
- [ ] Security reviewer approves schema exposure, grants, RLS, function privileges and API authorization (G3).
- [ ] Platform/security owner records disposition of the existing `rls_auto_enable()` advisor warning.
- [ ] P3B-01 through P3B-14 pass against synthetic data on the approved isolated environment.
- [ ] Business owner and release owner approve a seller-only synthetic pilot; public customer collection remains disabled until a later release decision.

**Current decision:** P3B security design remains **DRAFT / NOT APPROVED**. No backend implementation or successor phase that depends on live order persistence may begin until G1–G3 close. P3B-ENV-1 (healthy-state preflight) is complete; P3B implementation is not.

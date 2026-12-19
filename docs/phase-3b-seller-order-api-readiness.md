# Phase 3B — Seller order API and dashboard implementation handoff

**Status:** Readiness/architecture handoff only — implementation blocked by mandatory approvals.  
**Stack parent:** PR #37, P3A seller order-management contracts.  
**Source snapshot:** PR #37 head f69bec3e4aaf3a947b084874d9de981b9f49864f.  
**Production effect:** None. No database, API, seller account, customer-data write or deployment is created by this document.

## 1. Observable goal

Deliver a real seller-reviewed order-request service that can receive a customer request, persist a server-calculated snapshot, expose a privacy-minimised seller queue, allow only an authorised seller to inspect relevant details and transition the request through the approved workflow, and keep an auditable history.

A submission acknowledgement must continue to mean **request received**, not **order accepted**. Seller acceptance must be an explicit, separately authorised action after stock, final price and fulfilment are checked.

## 2. Grounded source snapshot and accepted decisions

Repository evidence at the parent revision:

- The public storefront is a Next.js static export hosted on GitHub Pages. It cannot host private server processes or privileged seller sessions.
- The current experience supports catalogue browsing, local cart/profile and customer-reviewed WhatsApp enquiry. It does not provide an active private order database or seller administration service.
- The repository records operating model C: independent catalogue, customer-initiated WhatsApp enquiries and seller-reviewed website order requests.
- Phase 2A (src/lib/order-workflow.ts) accepts only product IDs and quantities and defines the seller-reviewed state graph.
- Phase 3A (src/lib/seller-order-management.ts) defines seller queue/detail/transition contracts, queue PII redaction, bounded query validation, command allow-listing and optimistic version field.
- docs/order-platform-architecture.md, docs/phase-2-secure-order-requests.md, docs/phase-2b-readiness-gate.md and docs/business-information-requirements.md define the target boundaries and outstanding owner evidence.
- Historical environment discovery found the connected `hari-ram-awpl-store` project paused. This was superseded by the 19 December 2026 PR #41 P3B-ENV-1 read-only preflight: the project now reports `ACTIVE_HEALTHY` on PostgreSQL 17.11 in `ap-northeast-1`, with no migrations, branches, Edge Functions, public application tables/views or public RLS policies. Project owner, dedicated test purpose, region suitability, quota, billing, backup/recovery and operational approval remain unconfirmed.

Accepted technical constraints:
1. Keep the public catalogue static unless a separately approved hosting change is made.
2. Keep all privileged order writes and seller operations behind a trusted backend.
3. Never expose service-role credentials or seller authorization decisions to the browser.
4. Calculate prices and totals from trusted catalogue data on the backend.
5. Use immutable order snapshots and append-only status events.
6. Keep customer PII out of the seller queue projection and disclose detail only after an individually authorised request.
7. Keep this work synthetic-only until a separate pilot approval.

## 3. Decisions still awaiting evidence or approval

| Decision | Required decision/evidence | Current state |
|---|---|---|
| Backend provider | Supabase Edge Functions/private PostgreSQL or another maintained server runtime; compare cost, operations, region and access controls | Not approved |
| Supabase environment | Owner confirms purpose, project authority, billing owner, region, backup/restore and incident owner; dedicated test environment must be active | Project ACTIVE_HEALTHY; approval remains blocked until G2 owner evidence and a dedicated test-environment decision are recorded |
| Seller identity | Exact seller/legal-entity identity and authority to operate the store | Owner evidence required |
| Seller authorisation | Trusted source of seller membership and permission; separate from customer sign-in and never based on client-editable user metadata | Not approved |
| Fulfilment policy | Stock owner, final price confirmation, service coverage, dispatch/delivery and failed-delivery handling | Owner evidence required |
| Customer terms | Privacy notice, purpose/retention, cancellation, returns/refunds, support and grievance channels | Owner/legal evidence required |
| Product scope | SKU categories, applicable registrations/licences, restrictions and substantiated product claims | Owner/legal review required |
| Operational controls | Named system owner, on-call contact, backup recovery, deletion process and incident response | Not assigned |

Do not substitute placeholders, inferred identity data or generic legal copy for these decisions.

## 4. Proposed component boundary

The final provider remains open. The implementation should preserve these logical boundaries regardless of provider:

- **Static customer frontend:** cart and final review; sends only product IDs, quantities and the minimum customer-supplied fulfilment fields required by the approved process.
- **Trusted order API:** authenticates the customer, validates the request, resolves catalogue facts, recalculates money values, enforces idempotency and creates the request atomically.
- **Private relational persistence:** order header, immutable line snapshot, idempotency record and status-event history. Private tables must not be directly writable from the public browser.
- **Seller authentication/authorisation:** verifies the seller independently on every queue, detail and transition request using the approved trusted role source.
- **Seller administration frontend:** static UI is acceptable only when every data operation is protected by the trusted API; no role decision or privileged secret can be bundled into it.
- **Audit/operations:** records actor, state change, version and UTC time without copying unnecessary customer PII into logs.

The static site cannot be the authority for price, stock, seller identity, order state or permission.

## 5. API contract proposal (not yet approved)

The exact path and hosting provider are open. These operations map to the Phase 3A SellerOrderManagementPort:

| Operation | Required behaviour | Contract reference |
|---|---|---|
| Submit request | Authenticated customer; product ID/quantity allow-list; server recalculation; idempotency; atomic header/items/initial event | Phase 2A normalizeOrderRequestPayload |
| List seller queue | Seller authorisation on every call; bounded filters/cursor; redacted projection only | normalizeSellerQueueQuery, SellerOrderQueueItem |
| Read request detail | Seller authorisation and request-scope check; minimum necessary customer detail; never reveal private DB ID as tracking secret | OrderRequestDetailRecord |
| Transition status | Trusted actor derived by backend; validate state graph; compare expected version atomically; write status event in same transaction | normalizeSellerOrderTransitionCommand, isSellerOrderTransitionAllowed |
| Customer status lookup | Separate proof-of-possession or authenticated ownership check; opaque random reference; rate-limited; never rely on sequential IDs | Existing architecture proposal |

Do not expose a public endpoint that returns the seller detail type without seller authorisation. The queue read model is intentionally less sensitive than the detail model.

## 6. Data and transaction invariants

Before a schema is approved, the design review must settle table names, private/exposed schema boundaries, constraints, indexes and retention. The implementation must preserve these invariants:

1. A request header, its immutable item/price snapshot, idempotency record and initial status event are created atomically.
2. Duplicate idempotency submissions produce one request, not multiple orders.
3. The browser cannot supply authoritative prices, totals, discounts, stock, seller ID, role, owner ID, status, actor or approval.
4. Currency amounts use integer paise; all line and subtotal values are recalculated by the backend from the approved catalogue source.
5. Every status change checks both the allowed state graph and the expected version in one transaction. Stale versions return a conflict and create no event.
6. The state update and append-only status event commit or roll back together.
7. Customer reads are ownership-scoped. Seller reads/actions require trusted seller authorisation. Anonymous and unrelated customer access is denied.
8. Public queue projections do not contain customer name, phone, address, line-level details or private database identifiers.
9. Opaque customer references are generated by a cryptographically secure server-side source and are not sequential database IDs.
10. PII, opaque references, session tokens and request bodies are excluded from URLs, routine logs and analytics. Retention/deletion and backup handling are defined before live collection.

## 7. Security verification matrix

The implementation is not complete after a happy-path browser test. A dedicated test environment must prove each negative path:

| ID | Test | Required result |
|---|---|---|
| P3B-01 | Anonymous user calls seller queue/detail/transition | Denied |
| P3B-02 | Customer A requests Customer B's order | Denied at API and database layers |
| P3B-03 | Customer attempts to set seller role, actor, owner or status | Ignored/rejected; no privilege escalation |
| P3B-04 | Authenticated non-seller calls seller endpoint | Denied |
| P3B-05 | Authorised seller reads queue | Only redacted queue fields returned |
| P3B-06 | Seller opens an authorised detail record | Minimum approved details returned; other records denied |
| P3B-07 | Browser submits altered price, subtotal, discount or stock | Server recalculates; tampered values are not trusted |
| P3B-08 | Same idempotency key is replayed | Exactly one request and one initial event |
| P3B-09 | Two sellers/requests race on the same version | One valid transition; stale update rejected without duplicate event |
| P3B-10 | Invalid or skipped state transition | Rejected; no state/event mutation |
| P3B-11 | Transaction fails between header, lines and event | Full rollback; no partial request |
| P3B-12 | Inspect static bundle, source maps, logs, URLs and analytics | No service-role secret or unnecessary PII |
| P3B-13 | RLS/grants and database security advisors | Positive and negative access cases pass |
| P3B-14 | Backup restore and retention/deletion process | Recovery and lifecycle controls demonstrated with synthetic data |

Passing TypeScript, ESLint, build and Playwright tests does not prove RLS or backend authorisation. SQL/RLS negative tests and provider security review are mandatory.

## 8. Ordered implementation tasks after readiness approval

| Requirement | Owner | Work item | Acceptance |
|---|---|---|---|
| P3B-G1 | Business owner | Confirm seller identity, authority, operating model, support, fulfilment and customer-data decisions | Evidence register completed; no invented values |
| P3B-G2 | Project owner | Approve provider/project, billing, region, backup/restore and operational responsibility | Dedicated test environment is active and approved |
| P3B-G3 | Security reviewer + backend owner | Approve threat model, seller identity source, schema, grants, RLS, API and retention | Signed design review and threat-model closure |
| P3B-I1 | Backend implementer | Add migrations, constraints, indexes, RLS/grants and rollback strategy | Migration and SQL/RLS tests pass on test DB |
| P3B-I2 | Backend implementer | Implement customer submit, seller list/detail and transition endpoints | API contract and all negative security tests pass |
| P3B-I3 | Frontend implementer | Add seller-only queue/detail/transition UI using the trusted API | No PII leakage; accessible responsive UI |
| P3B-I4 | QA + security reviewer | Run integration, concurrency, idempotency, privacy and recovery tests | Full matrix P3B-01 through P3B-14 passes |
| P3B-R1 | Business owner + release owner | Approve synthetic seller-only pilot | Written approval; no public customer data before next gate |

No migration, function, UI or production endpoint should be implemented before P3B-G1 through P3B-G3 are closed.

## 9. Release and recovery boundary

- First implementation target: isolated development/test environment with synthetic accounts and records only.
- Do not copy production customer information into test.
- Do not enable public customer submission during the seller-only test stage.
- Keep the current WhatsApp enquiry route as the user-facing path until a separately reviewed pilot replaces or supplements it.
- Before pilot, record backup/restore evidence, deletion procedure, incident contact and a rollback/disable switch for new order endpoints.
- Production activation requires a separate release decision after owner, legal, security and operational sign-off.

## 10. Completion ledger

| Item | State | Evidence / remaining action |
|---|---|---|
| Phase 2A request validator and state graph | Implemented in stack | src/lib/order-workflow.ts |
| Phase 3A seller order-management contracts | Implemented and CI-validated | PR #37; run #50445942353; 73 Playwright tests passed |
| P3B architecture handoff | Drafted in this document | Provider-neutral logical boundary, API proposal, transaction invariants and test matrix |
| Supabase active-state preflight | Complete (read-only) | PR #41 records ACTIVE_HEALTHY, zero migrations/branches/Edge Functions/public application tables and two security-advisor warnings requiring platform-owner review; dedicated test purpose, region, cost, backup and operational-owner approval remain open |
| Seller identity and business/legal evidence (G1) | Blocked | Owner evidence register remains open; active infrastructure does not supply seller/legal identity, authority, fulfilment, support, customer terms, product compliance or data-lifecycle decisions |
| Migrations, RLS, backend APIs and seller UI | Not started | Begin only after gates P3B-G1 through P3B-G3 |
| Production order acceptance | Not enabled | Separate pilot/release approval required |

**Next action:** obtain the evidence-backed business and environment approvals listed in Section 3. Once they are recorded and the approved test environment is active, implement the P3B migration/API slice against synthetic data.

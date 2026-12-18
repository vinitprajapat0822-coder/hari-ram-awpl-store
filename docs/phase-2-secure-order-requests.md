# Phase 2 — Secure seller-reviewed order requests

**Implementation slice:** Phase 2A — domain contract and automated tests  
**Status:** Implemented on the Phase 2 feature branch; backend integration is not enabled.  
**Base:** Phase 1 review branch. This document is not a production approval.

## 1. Goal and current boundary

The storefront currently provides catalogue browsing, a local cart/profile and a customer-reviewed WhatsApp enquiry. It does not have a trusted order API, a private order database or a seller-only order console.

Phase 2 is intended to introduce a seller-reviewed *order request* flow. A request being submitted or recorded must never be described as an accepted order. A seller must explicitly confirm availability, final price and fulfilment before acceptance.

This first slice adds a reusable, pure TypeScript contract for the data a browser may submit and a state-transition policy for the future trusted backend. It does not connect the cart to a database.

## 2. Phase 2A delivered

### Request payload contract

`src/lib/order-workflow.ts` provides `normalizeOrderRequestPayload`. It accepts only a product-ID/quantity list and returns a new object containing only:

- `product_id`
- `quantity`

Validation currently enforces:
- at least one and at most 50 product lines;
- canonical lowercase catalogue IDs;
- no repeated product IDs;
- integer quantity from 1 through 99.

Unknown client fields are not copied into the normalized payload. In particular, the browser does not get to provide a price, discount, subtotal, grand total, stock assertion, order status or seller decision. A future server must load current catalogue rows and calculate all financial values from the trusted source.

### Seller-review lifecycle

The pure transition policy allows:

`SUBMITTED → RECEIVED → UNDER_REVIEW → ACCEPTED` or `REJECTED`

After acceptance:

`ACCEPTED → DISPATCHED → DELIVERED`

The system may acknowledge a submission as received. Seller-only transitions require the seller actor. The policy rejects skipped states and changes from terminal states. It is a domain check, not authentication: a real backend must independently derive the actor from a verified server-side session and enforce the same rule in database/API permissions.

Cancellation, refunds, payment, automatic acceptance, inventory reservations and DP/SP pricing are intentionally absent until the real seller policies and owner approvals exist.

### Automated coverage

`e2e/order-workflow.spec.ts` covers valid/invalid payloads, quantity and line limits, duplicate IDs, field whitelisting, the allowed lifecycle and prohibited role/state transitions.

## 3. Target architecture for Phase 2B

Keep the public Next.js/GitHub Pages storefront static. Put privileged writes behind a trusted backend, for example a Supabase Edge Function or an independently hosted API, and persist data in a private PostgreSQL schema.

Proposed sequence:

1. Authenticate the customer and validate the request at the backend boundary.
2. Resolve every product ID against the current authoritative catalogue; verify it is orderable and that the current MRP/pack data is available.
3. Ignore all client-supplied prices and totals. Calculate the order snapshot on the server.
4. Record an immutable request and line-item snapshot, an opaque customer reference and an initial status event in one transaction. Use an idempotency key to prevent duplicate submissions.
5. Permit a customer to read only their own requests. Permit owner/seller actions only after a trusted role lookup. Never accept a role, ownership claim or approval decision from client-editable metadata.
6. Record every status change with actor, time, prior state, new state and relevant reason.
7. Notify third parties only on an explicit, approved event and only with an appropriate notice and lawful basis.

Do not place customer names, phone numbers, street addresses or request secrets in URLs, analytics or public error messages. Do not store service-role keys or other privileged secrets in the browser, repository or GitHub Pages artifact.

## 4. Database and RLS security requirements

Before any migration is authored or applied:

- keep privileged tables/functions in a non-exposed schema where practicable;
- enable RLS on every table reachable through exposed schemas;
- grant only the minimum table/column privileges needed by each role;
- use ownership predicates for customer reads, not merely `TO authenticated`;
- derive owner authorization from a trusted, non-user-editable role source;
- prefer invoker functions; where a definer function is genuinely necessary, keep it private, pin an empty search path, schema-qualify references, revoke default PUBLIC/anon execution and grant execution only to the intended role;
- never trust `user_metadata` or client-supplied role flags for authorization;
- write SQL tests for both allowed and denied access paths and run Supabase database advisors/security checks.

## 5. Release prerequisites still open

The repository's business-information register still marks owner confirmations as pending. Before Phase 2B can accept real customer data or orders, the responsible business owner must verify the seller identity, fulfilment responsibilities, customer support, actual delivery/return/refund/cancellation terms, data-controller and retention details, the approved contact/WhatsApp destination, and applicable product/category requirements.

A connected Supabase project, owner-authorized access, development/test database, approved region/backup and operational ownership are also required. A live database has not been changed by this Phase 2A branch.

## 6. Explicit exclusions

This branch does not add or activate:
- a live order API, database migration or Supabase Edge Function;
- customer order submission, tracking or a seller dashboard;
- payment processing, refunds or wallet/UPI flows;
- live stock availability or fulfilment promises;
- public DP/SP or estimated profit/earnings;
- customer review/photo uploads;
- production deployment or changes to the `main` branch.

The old open PR #8 is historical implementation material only. It is not merged or used as a release baseline; its broad migration needs a fresh security review rather than blind reuse.

## 7. Validation evidence — 18 December 2026

The updated combined Phase 0–2A snapshot was checked on the validation-only branch at commit `979f9ccf2ddb236eb829378a6d7dc2c2fbd59fdb`.

- Combined GitHub Actions run [#50326819503](https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/actions/runs/50326819503): **success**.
- TypeScript, ESLint, production build, static-export/basePath checks and product image HTTP/MIME audit: passed; image audit had **0 failed checks**.
- Playwright: **56 passed**.
- Mobile Lighthouse: median Performance **98** across sequential samples **98/98/98**; Accessibility **100**, Best Practices **100**, SEO **100**.
- Desktop Lighthouse: Performance **93**, Accessibility **96**, Best Practices **100**, SEO **100**.

The parent Phase 0 PR [#31](https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/pull/31) also passed its refreshed head workflow [#50326773967](https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/actions/runs/50326773967): **39 Playwright tests passed**, mobile samples **82/98/98** (median **98**), and desktop Performance **92** with Accessibility **96**, Best Practices **100**, SEO **100**.

The mobile workflow now uses a median of three sequential Lighthouse samples and retains the **90** Performance threshold. This reduces sensitivity to one noisy run without lowering the release requirement. These runs validate code snapshots only: they do not activate an order API, customer-data writes or a live database. Phase 2B prerequisites remain open.

## 7. Completion ledger

| Work item | Phase 2A status | Evidence |
|---|---|---|
| Whitelisted request payload contract | Implemented | `src/lib/order-workflow.ts` |
| Input and state-transition tests | Validated in the combined snapshot; 56 Playwright tests passed overall | `e2e/order-workflow.spec.ts`, run #50326819503 |
| Backend/RLS architecture and release gates | Documented | This document |
| Supabase migration and SQL RLS tests | Not started | Requires supported CLI and test database |
| Seller console and customer order tracking | Not started | Requires approved backend and owner role model |
| Live data writes or production deployment | Not performed | Explicitly excluded |

**Next gate:** run TypeScript, lint, production build and the full browser suite on this branch. Phase 2B starts only after owner prerequisites, a dedicated Supabase development/test environment and a security-reviewed schema are available.

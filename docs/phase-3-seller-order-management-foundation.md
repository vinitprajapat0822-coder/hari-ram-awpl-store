# Phase 3A — Seller order-management contract foundation

**Status:** P3A implementation and CI validation complete; synthetic-only; draft PR.  
**Branch:** `feat/phase-3-seller-order-management-foundation`  
**Parent:** Phase 2 routing PR #36.  
**Production effect:** None.

## 1. Current verified system

- The public storefront remains a Next.js static export hosted on GitHub Pages.
- Customer sign-in uses a browser-side Supabase Auth client when the public project URL/key are configured.
- The existing customer login is not seller authentication and is not evidence of an administrator role.
- Phase 2A supplies a pure request payload validator and seller-reviewed status-transition policy. It does not persist orders.
- The connected `hari-ram-awpl-store` Supabase project now reports `ACTIVE_HEALTHY` (19 December 2026 read-only preflight). It has no application tables, migrations, Edge Functions, development branches or public RLS policies. Its development/test purpose, owner approval, billing responsibility, quota/backup posture and region suitability have not been confirmed.
- No order API, private order database, seller console or customer order writes are active.

## 2. P3A scope delivered

This slice establishes a backend-independent TypeScript contract for the eventual seller order queue:

| Requirement | Implementation | Verification |
|---|---|---|
| P3A-01 | Typed order detail snapshot with server-calculated integer-paise amounts | TypeScript + synthetic fixtures |
| P3A-02 | Redacted seller queue projection excludes customer name, phone, delivery address and private database ID | Queue-redaction test |
| P3A-03 | Validated queue filters: known statuses, explicit-timezone timestamps, bounded page size, opaque cursor | Query validation tests |
| P3A-04 | Transition command whitelists request ID, expected version, next state and optional reason; actor/role/owner fields are never accepted | Command normalization tests |
| P3A-05 | Seller transition predicate reuses Phase 2A's seller-only state graph | Allowed/denied transition tests |
| P3A-06 | Repository port describes list/detail/transition operations without implementing network or persistence | Type-level contract + review |

Source: `src/lib/seller-order-management.ts`  
Tests: `e2e/seller-order-management.spec.ts`

## 2A. P3A validation evidence

The P3A source head `28ac4365da2c52b5fe3222a7e4cf71576151df56` is the direct parent of validation commit `5ecf71a956403f3653c7e4f6269c39ebec19de9b`. The validation ref adds only `docs/phase-3a-validation-ref.md`; no application or test source differs from the PR head.

- GitHub Actions run: [#50445942353](https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/actions/runs/50445942353) — **success**.
- TypeScript, ESLint, production build, static export/basePath checks, catalogue image HTTP/MIME audit and final Lighthouse thresholds: passed.
- Playwright end-to-end and accessibility suite: **73 passed**.
- Mobile Lighthouse: Performance median **98** (97/98/98), Accessibility **100**, Best Practices **100**, SEO **100**, CLS **0**, LCP **1802 ms**.
- Desktop Lighthouse: Performance **94**, Accessibility **96**, Best Practices **100**, SEO **100**, CLS **0**, LCP **1647 ms**.

This validates the P3A contract code on the same source tree. It does not validate live Supabase authorization, RLS, database transactions or seller authentication; those remain P3B gates.

## 3. Security and data boundaries

### Queue and detail separation

The queue projection is deliberately limited to an opaque reference, submission time, order state, item count, server-calculated subtotal, currency and version. It does not include customer name, phone, address, line-level details or the private database ID.

The detailed record type includes personal information only to define the future authorized detail response. It is not used in the public storefront or persisted in this PR. A future backend must authorize every detail lookup and disclose the minimum information required to the verified seller.

### Trust boundaries

- The browser must never choose a seller identity, owner ID, role, authorization flag, current status or actor.
- The server must derive the authenticated seller identity and permission from a trusted session/role source on each request.
- The `expectedVersion` is an optimistic concurrency guard. The backend must compare and update the version atomically.
- The backend must write the state update and immutable status event in one transaction. It must reject stale versions and invalid transitions.
- All amounts in the detail snapshot must be calculated from authoritative catalogue data on the server. The client must not provide trusted prices, line totals, discounts or subtotal values.
- An opaque customer reference must be generated server-side with cryptographically secure randomness. Never use a sequential database ID as the customer tracking secret.
- Avoid names, phone numbers, addresses, opaque references, auth tokens and full request bodies in logs, analytics, URLs and public errors.
- Public schema tables require RLS and minimum grants. Customer reads need an ownership predicate. Seller access must be checked by a trusted role source; `TO authenticated` by itself is insufficient.
- Prefer invoker database functions. Any justified definer function must be private, set an empty search path, schema-qualify objects, revoke default PUBLIC/anon execution and explicitly grant only the intended role.

The TypeScript functions in this PR are validation/domain helpers. They do **not** authenticate a seller or enforce authorization at runtime.

## 4. Explicit exclusions

- No Supabase project restore, new project or paid development branch.
- No SQL migration, database schema/table, RLS policy, Edge Function or API deployment.
- No seller login, seller dashboard route, admin UI or live data adapter.
- No real customer data, orders, phone numbers, addresses or seller credentials.
- No production deployment or PR merge.

The repository port interface is a contract for a future trusted server adapter; it is not a functioning repository implementation.

## 5. P3B prerequisites

P3B (real database and seller operations) remains blocked until:

1. The business owner confirms in writing that the existing Supabase project is intended for AWPL Store development/testing, or identifies the approved alternative.
2. Project owner, billing responsibility, region, cost, backup/restore and operational owner are confirmed. No project should be restored or a paid branch created by assumption.
3. The owner evidence register is completed for seller identity, seller authority, fulfilment, support/grievance, customer terms, regulated product classifications, data governance and retention.
4. A qualified India-specific legal/compliance review approves the actual seller and transaction model.
5. Seller authentication and authorization are designed separately from customer sign-in, with a trusted non-user-editable role source and MFA where supported.
6. Database schema, private/exposed schema boundaries, grants, RLS policies, idempotency, audit events, rate limits and data lifecycle are security-reviewed.

Only after those gates are approved should P3B add migrations against a dedicated test database, SQL/RLS negative tests, Edge Functions/API, and a seller-only dashboard. Test only with synthetic fixtures until the pilot is separately approved.

## 6. Acceptance and release discipline

- Validation passed on the exact P3A source tree via a validation ref whose only additional commit adds a documentation marker; the run reported TypeScript, ESLint, production build/static export, image audits, Lighthouse thresholds and 73 Playwright tests green.
- Tests must prove redaction, bounded filters, safe input normalization, actor-field stripping and invalid transition rejection.
- Passing unit/browser tests does not prove database RLS security or seller authorization.
- Keep this PR draft and stacked on PR #36. Do not merge PR #31–#37 individually.
- The validation-only PR #34 remains non-mergeable by project policy; close it only at final release review.
- The separate mobile Add-to-Cart PR #30 remains outside this stack and needs a final compatibility/release decision before the eventual merge.

## 7. Completion ledger

| Item | State | Evidence / next action |
|---|---|---|
| P2 source/test foundation | Validated | PR #36 exact source/test head run #50444573857; latest docs-only head run #50444933440 |
| P2 live store routing | Blocked | Verified branches, stock source, opening hours, capacity and approved policy required |
| P2B readiness documentation | Draft complete | PR #35; owner/legal/environment gates remain |
| P3A seller order-management contracts | Implemented and CI-validated | PR source head `28ac4365da2c52b5fe3222a7e4cf71576151df56`; validation run [#50445942353](https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/actions/runs/50445942353); 73 Playwright tests passed |
| P3B database + seller dashboard | Not started | Dedicated approved test environment and owner/security gates required |
| Production orders/customer-data writes | Not enabled | Explicitly excluded |

**Next action:** obtain the owner's written environment approval and business-evidence decisions before implementing P3B. Until that happens, keep this contract-only slice non-operational.

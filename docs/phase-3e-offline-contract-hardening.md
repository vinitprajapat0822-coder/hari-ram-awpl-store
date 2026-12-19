# Phase 3E — Offline seller-contract boundary hardening

**Status:** Implementation draft; CI validation pending.  
**Parent:** PR #41, P3B environment preflight and threat-model draft.  
**Scope:** Pure TypeScript contract validation and synthetic tests only.  
**Production effect:** None. No database, API, Auth, customer data or seller access is enabled.

## 1. Why this slice is safe to advance

P3B still requires business-owner, environment-owner and security approval (G1–G3). This phase does not implement the blocked backend and does not depend on Supabase. It hardens input-normalisation code that can be tested offline while preserving the static storefront and existing WhatsApp enquiry path.

## 2. Changes

- Queue timestamp validation now verifies month/day combinations, leap years, hours, minutes, seconds and timezone bounds before calling `Date.parse`. JavaScript can normalize impossible dates (for example, February 30) into a different calendar date; the previous validator accepted that normalization.
- Seller action reasons are bounded using the original input length and reject ASCII control characters, reducing the chance of malformed audit text or log-line injection.
- Existing cursor/page-size guards now have explicit boundary tests for maximum length, control characters, zero and fractional limits.
- Tests prove a valid leap-day timestamp is accepted, while impossible dates and out-of-range time components are rejected.

## 3. Acceptance matrix

| ID | Test | Required result |
|---|---|---|
| P3E-01 | Valid leap-day ISO instant | Accepted |
| P3E-02 | Impossible month/day and time components | Rejected |
| P3E-03 | Cursor over 256 characters or containing control characters | Rejected |
| P3E-04 | Zero or fractional queue page size | Rejected |
| P3E-05 | Seller reason at 500 characters | Accepted; 501 or control characters rejected |
| P3E-06 | Existing order state graph and PII-redacted queue projection | No behaviour regression |

## 4. Verification boundary

The new tests are added to the existing Playwright suite. CI must still pass the repository's TypeScript, ESLint, production build/static export, catalogue audit, full Playwright and Lighthouse checks on the exact PR head before this phase can be marked complete.

These are domain/input-validation tests, not API authorization or database-security tests. They do not prove seller authentication, ownership, RLS, grants, idempotency, transaction atomicity or production readiness.

## 5. Explicit exclusions

- No Supabase SQL, migration, branch, Edge Function, table, view, policy or grant.
- No service-role key, Auth user or seller-membership record.
- No live customer data, order submission or status mutation.
- No change to product pricing, catalogue data, order state transitions or checkout behaviour.
- No production deployment or release approval.

## 6. Remaining gates

P3B G1 (verified business/seller process), G2 (approved dedicated test environment, region, quota, cost, backups and operational owner) and G3 (named security review and sign-off) remain open. The connected project is ACTIVE_HEALTHY, but active status alone is not permission to use it as an approved test or production backend. The threat model in PR #41 remains DRAFT / NOT APPROVED.

**Current decision:** P3E can be validated as an offline contract-hardening slice. The real P3B backend and any phase requiring live order persistence remain blocked until G1–G3 close.

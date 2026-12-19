# Phase 3C — Seller workspace interface prototype

**Status:** UI prototype implementation slice; synthetic-only; CI validation pending.  
**Parent:** Phase 3B readiness handoff PR #38.  
**Route:** `/seller-preview/` (not linked from the storefront navigation).  
**Production effect:** No seller access, order API or customer-data processing is activated.

## 1. Goal

Prepare the visual and interaction layer for a future seller-reviewed request queue without depending on an active database, real seller credentials or customer records.

## 2. Included

- Responsive seller request overview with summary metrics.
- Read-only synthetic request queue with status filters and reference search.
- Synthetic detail panel containing only fabricated product-line examples and subtotal values.
- Explicit demo-only warning; all sample references are prefixed with `DEMO-`.
- Page metadata uses `noindex,nofollow`.
- No seller mutations or real personal data are represented.
- Playwright coverage for the warning, disabled operational scope, filters, search, detail redaction and responsive overflow.

## 3. Trust boundary

This route is a public, non-operational prototype. It must not be mistaken for a seller portal. It has no sign-in, no backend adapter, no Supabase client, no live request data and no state-changing controls. The queue and detail data are hard-coded synthetic fixtures.

The future operational console must be a separate reviewed implementation. It may expose only redacted queue fields to a verified seller and must authorize every detail request and transition on a trusted backend. The P3A TypeScript contract does not authenticate or authorize users.

## 4. Explicit exclusions

- No seller login or seller role/permission implementation.
- No order submission, acceptance, rejection, dispatch or delivery action.
- No API endpoint, migration, SQL, RLS policy, Edge Function or database connection.
- No customer name, phone, address, credential or real order data.
- No change to the WhatsApp enquiry route.
- No production release approval.

## 5. Traceability

| Requirement | Component | Verification |
|---|---|---|
| P3C-01 Clear demo-only status | `SellerWorkspacePreview` banner and route metadata | Demo warning and noindex test |
| P3C-02 Queue summary and read-only list | Synthetic fixture read model | Six fixture rows visible |
| P3C-03 Status filters and reference search | Local component state only | Filter/search test |
| P3C-04 Redacted synthetic details | Detail preview without customer fields | Detail/redaction test |
| P3C-05 Small-screen layout | Responsive Tailwind layout | 320/390/768/1440 px overflow test |
| P3C-06 No operational mutations | No API or mutation controls | Assert operational action buttons absent |

## 6. Completion gates

The prototype slice is complete only when TypeScript, ESLint, production static export, existing test suite, P3C Playwright tests and Lighthouse thresholds pass on its exact source tree.

This does not close P3B. Real seller operations remain blocked until the owner, legal, security and dedicated backend environment gates in PR #38 are approved.

## 7. Completion ledger

| Item | State | Evidence / next action |
|---|---|---|
| P3A seller contracts | Implemented and validated | PR #37; run #50445942353 |
| P3B API/backend implementation | Blocked | PR #38 documents prerequisites; Supabase project remains INACTIVE |
| P3C read-only seller workspace prototype | Implemented in this branch | Run CI before marking validated |
| Live seller portal | Not implemented | Requires approved seller auth and backend |
| Production order processing | Not enabled | Separate pilot/release approval required |

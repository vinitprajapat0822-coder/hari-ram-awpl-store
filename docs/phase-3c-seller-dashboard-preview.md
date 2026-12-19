# Phase 3C — Seller workspace interface prototype

**Status:** Implemented and CI-validated UI prototype; synthetic-only; draft PR.  
**Parent:** Phase 3B readiness handoff PR #38.  
**Route:** `/seller-preview/` (not linked from the storefront navigation).  
**Production effect:** No seller access, order API or customer-data processing is activated.

## 1. Goal

Prepare the visual and interaction layer for a future seller-reviewed request queue without depending on an active database, real seller credentials or customer records.

## 2. Included

- Responsive seller request overview with summary metrics.
- Read-only synthetic request queue with filters covering all seven order states and reference search.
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
| P3C-02 Queue summary and read-only list | Synthetic fixture read model | Seven fixture rows visible |
| P3C-03 Status filters and reference search | Local component state only | Filter/search test |
| P3C-04 Redacted synthetic details | Detail preview without customer fields | Detail/redaction test |
| P3C-05 Small-screen layout | Responsive Tailwind layout | 320/390/768/1440 px overflow test |
| P3C-06 No operational mutations | No API or mutation controls | Assert operational action buttons absent |

## 6. Completion gates

The prototype slice passed TypeScript, ESLint, production static export, image audits, the full Playwright suite and mobile/desktop Lighthouse thresholds. Evidence is recorded below.

This does not close P3B. Real seller operations remain blocked until the owner, legal, security and dedicated backend environment gates in PR #38 are approved.

## 7. Validation evidence — 19 December 2026

The final P3C application/test source tree at PR source head `bb0d6edb32aca856dbe4219270c25aa94510269d` was validated by commit `d099f30dbf963f2926bca0ed35672f87c7212f86`. The validation commit adds only `docs/phase-3c-validation-ref.md`; no application, component, route or test source differs from the PR source head.

- GitHub Actions run [#50448613323](https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/actions/runs/50448613323): **success**.
- Catalogue audit generation and official image discovery: passed.
- Product image HTTP/MIME audit: passed.
- TypeScript, ESLint, production build and static export/basePath checks: passed.
- Playwright end-to-end and accessibility suite: **78 passed** (including all five P3C tests).
- Mobile Lighthouse: Performance median **98** (98/98/98), Accessibility **100**, Best Practices **100**, SEO **100**, CLS **0**, LCP **1802 ms**.
- Desktop Lighthouse: Performance **94**, Accessibility **96**, Best Practices **100**, SEO **100**, CLS **0**, LCP **1636 ms**.
- Final mobile/desktop Lighthouse threshold gate: passed.

This validates the final seven-state filter, seven synthetic sample rows, redacted demo detail panel and responsive layout. The final PR source tree was tested before this evidence section was updated; the only later change on the PR branch is this documentation-only validation record.

This validates a public, static, synthetic-only preview. It does not validate or implement real seller authentication, backend authorisation, database RLS, live order processing or production operations.

## 8. Completion ledger

| Item | State | Evidence / next action |
|---|---|---|
| P3A seller contracts | Implemented and validated | PR #37; run #50445942353 |
| P3B API/backend implementation | Blocked | PR #41 records ACTIVE_HEALTHY and read-only preflight; G1 business, G2 environment approval and G3 security review remain open. No migrations, application tables, Edge Functions or live API exist |
| P3C read-only seller workspace prototype | Implemented and CI-validated | Final validation run #50448613323; 78 Playwright tests passed; mobile Performance 98 median (98/98/98), desktop Performance 94 |
| Live seller portal | Not implemented | Requires approved seller auth and backend |
| Production order processing | Not enabled | Separate pilot/release approval required |

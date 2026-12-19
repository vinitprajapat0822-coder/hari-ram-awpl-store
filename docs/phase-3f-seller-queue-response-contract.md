# Phase 3F — Seller queue response-contract hardening

**Status:** Implemented and CI-validated; offline response-contract slice complete.  
**Parent:** PR #42, validated Phase 3E offline contract hardening.  
**Scope:** Runtime validation and data minimisation for seller queue response payloads.  
**Production effect:** None. No backend/API/database, customer data or seller access is enabled.

## 1. Problem

Phase 3A defines TypeScript types for seller queue rows and details. TypeScript types disappear at runtime. A future API response can contain malformed fields, unsafe numeric values, duplicate rows, or unintended extra properties such as internal identifiers and customer PII. A typed interface alone does not validate JSON received over the network.

## 2. Changes

- Add `normalizeSellerQueuePage(input: unknown)` as a runtime parser for an untrusted queue response.
- Rebuild each queue row from an explicit allow-list: opaque reference, timestamp, status, item count, integer-paise subtotal, INR currency and positive version.
- Validate explicit-timezone ISO timestamps using the strict calendar validator delivered in P3E.
- Bound opaque references, page size, item count and pagination cursor; reject control characters, duplicate references, malformed statuses, fractional/unsafe money values and invalid versions.
- Discard unrecognised properties rather than forwarding them to the UI. Customer names, phone numbers, addresses, internal IDs, debug payloads and tokens are not part of the normalized seller queue DTO.
- Add synthetic tests for PII/property stripping, empty pages, invalid envelope/cursor, malformed row fields, numeric boundaries and duplicate references.

## 3. Acceptance matrix

| ID | Test | Required result |
|---|---|---|
| P3F-01 | Valid queue response with extra backend-only/PII fields | Accept; return only the allow-listed DTO |
| P3F-02 | Non-object envelope, missing cursor, oversized page or invalid cursor | Reject |
| P3F-03 | Invalid reference, timestamp, status or currency | Reject |
| P3F-04 | Invalid item count, subtotal or version | Reject |
| P3F-05 | Duplicate opaque references in one page | Reject |
| P3F-06 | Empty terminal page with `nextCursor: null` | Accept |

## 4. Trust boundary

This parser is defence-in-depth at the client response boundary. It does **not** prove who is allowed to call the seller API, does not authenticate or authorize a seller, does not establish customer ownership, and does not replace server-side validation, database grants or RLS. Backend responses must still be authorized and minimized before leaving the trusted service.

The opaque-reference format check validates bounded URL-safe syntax only. It cannot prove cryptographic entropy, proof of possession or non-enumerability. Those remain backend/security requirements in P3B.

## 5. Explicit exclusions

- No database tables, migrations, RLS, grants, Edge Functions or API routes.
- No Supabase client or secret added to the static storefront.
- No customer data, seller credentials or production order processing.
- No changes to pricing logic, catalogue records, cart/WhatsApp behaviour or lifecycle transitions.
- No deployment or production release approval.

## 6. Verification boundary

Exact corrected product source head `e8131d69b16e369361d8b34d1ff028aba1bc2663` passed full GitHub Actions run [#50455785871](https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/actions/runs/50455785871), triggered by validation-only PR #46. TypeScript, ESLint, production build/static export, catalogue generation, official-image discovery, image URL/MIME audit, full Playwright/accessibility and mobile/desktop Lighthouse all passed. Playwright: **94 passed**. Mobile Lighthouse median: Performance **98**, Accessibility **100**, Best Practices **100**, SEO **100**, CLS **0**, LCP **1802 ms** (all three performance samples scored 98). Desktop Lighthouse: Performance **93**, Accessibility **96**, Best Practices **100**, SEO **100**, CLS **0**, LCP **1782 ms**. The final workflow threshold gate passed.

P3B G1 business-owner evidence, G2 dedicated test-environment approval and G3 security review remain open. This phase may be completed independently as an offline data-contract guard, but it does not unblock a real seller portal or order backend.

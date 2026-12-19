# Phase 3H — Customer status response contract

**Status:** Implementation and exact application/test-tree CI validation complete; draft pending human review and wider release gates.  
**Parent:** PR #47, P3G seller order-detail response contract.  
**Scope:** Offline validation and data minimisation for a future customer status-history response.  
**Production effect:** None. No public tracking endpoint, database lookup, customer identity flow or live shipment data is enabled.

## 1. Goal

Phase 3D established a synthetic customer status timeline, but a future backend response still needs runtime validation. The response must expose only a public opaque reference, current order status and a bounded history of valid lifecycle events.

## 2. Implementation

- Add `normalizeCustomerOrderStatusResponse(input: unknown)`.
- Rebuild the response from an explicit allow-list: `reference`, `status` and `history` containing only `status` and `occurredAt`.
- Require a bounded URL-safe opaque reference; internal sequential IDs are not accepted as customer tracking secrets.
- Require 1–7 history events, beginning with `SUBMITTED`.
- Validate every status against the existing seven-state order lifecycle.
- Validate each timestamp as a real ISO instant with an explicit timezone.
- Require strictly increasing event timestamps and valid adjacent transitions using the existing workflow policy: system records SUBMITTED → RECEIVED; seller moves RECEIVED → UNDER_REVIEW → ACCEPTED/REJECTED → DISPATCHED → DELIVERED.
- Require the final event to match the top-level current status.
- Drop customer name, phone, address, product/item data, seller/internal metadata, carrier tracking URLs, ETA, debug fields and tokens.

## 3. Acceptance matrix

| ID | Test | Required result |
|---|---|---|
| P3H-01 | Valid response with extra private fields | Return only reference, current status and minimal history |
| P3H-02 | Invalid envelope/reference/current status | Reject |
| P3H-03 | Empty, oversized or malformed history | Reject |
| P3H-04 | Impossible, unzoned or malformed event timestamp | Reject |
| P3H-05 | History does not start at SUBMITTED | Reject |
| P3H-06 | Invalid transition, repeated/reversed timestamps or illegal terminal path | Reject |
| P3H-07 | Current status differs from last history event | Reject |
| P3H-08 | Valid REJECTED and DELIVERED terminal examples | Accept |

## 4. Security boundary

This parser is not proof of customer ownership and does not make a public lookup endpoint safe. Any future endpoint must use a separate high-entropy proof-of-possession design, protect secrets from logs/referrers, rate-limit and monitor lookups, avoid enumeration, return only this minimised DTO, and receive a named security review. A sequential database ID must never be used as a public tracking credential.

No customer PII, delivery address, item list, seller identity, carrier URL, precise location or ETA is included in this response contract. No customer-provided reference alone should authorize access.

## 5. Explicit exclusions

- No API route, public tracking endpoint or Supabase/database query.
- No auth, OTP, proof-of-possession, rate limiting or secrets implementation.
- No RLS, grants, migrations, Edge Functions or schema changes.
- No live order/customer/carrier data.
- No status mutation or changes to the existing lifecycle rules.
- No production tracking or release approval.

## 6. Verification boundary

**Validation — PASS:** GitHub Actions run [#50518991287](https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/actions/runs/50518991287) completed successfully on validation mirror commit `1966d0fcffa5cd1a3a0834474ed68dbe5d1f63cf`. Every required job step passed: TypeScript, ESLint, production build, static export/basePath checks, catalogue and official-image discovery/HTTP/MIME audits, Playwright/accessibility, and mobile/desktop Lighthouse thresholds. The mirror adds documentation only; its application and test tree matches product PR #51 source head `a1dabaa378dd11ad7d71b3af329a2f16a6f5a31c`. No application/test source changed between the tested tree and PR #51's product head. P3H implementation and its defined offline CI slice are complete; keep the PR draft/unmerged pending human review and the wider release gates.

P3B G1 business-owner evidence, G2 dedicated test-environment approval and G3 named security review remain open. P3H does not unblock live customer tracking or order processing.

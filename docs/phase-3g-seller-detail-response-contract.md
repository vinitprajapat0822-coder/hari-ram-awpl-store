# Phase 3G — Seller order-detail response contract

**Status:** Implementation draft; exact-head CI validation pending.  
**Parent:** PR #44, P3F seller-queue response contract.  
**Scope:** Offline validation of a seller detail payload after it has already been authorized by a trusted backend.  
**Production effect:** None. No database, API, seller session or live customer data is enabled.

## 1. Problem

The Phase 3A detail type contains customer contact/address fields and immutable product-line values. A TypeScript type cannot validate a runtime JSON response. The UI must not accept arbitrary extra fields, inconsistent line totals, unsafe money values or an internally inconsistent subtotal.

## 2. Changes

- Add `normalizeSellerOrderDetailRecord(input: unknown)`.
- Rebuild the detail response from an allow-list: private internal ID, opaque reference, submission timestamp, known status, positive version, INR currency, the three approved customer detail fields and approved product-line snapshot fields.
- Bound customer name/phone/address, product name/pack size, item count and quantity; normalize whitespace and reject control characters. Phone values must use a bounded phone-character set and contain at least one digit.
- Validate all amounts as safe integer paise; each line total must equal unit MRP × quantity, with overflow protection.
- Require the subtotal to equal the sum of validated line totals.
- Drop unrecognized fields including tokens, debug properties, internal cost and supplier references.
- Add synthetic coverage for response minimisation, malformed identity/status/currency, customer fields, item boundaries, money arithmetic and subtotal mismatches.

## 3. Acceptance matrix

| ID | Test | Required result |
|---|---|---|
| P3G-01 | Valid detail response with unapproved extra fields | Return only allow-listed detail/customer/item fields |
| P3G-02 | Missing/invalid identity, timestamp, status, version or currency | Reject |
| P3G-03 | Missing or malformed customer fields, control characters or excess length | Reject |
| P3G-04 | Empty/oversized item list, invalid product ID or quantity | Reject |
| P3G-05 | Negative/fractional/unsafe paise values or line multiplication overflow | Reject |
| P3G-06 | Line total differs from unit MRP × quantity | Reject |
| P3G-07 | Subtotal differs from the sum of line totals | Reject |

## 4. Security boundary

This parser is not an authorization mechanism. It may be used only after the trusted backend has authenticated the caller, verified seller membership and checked access to the specific request. Client-side validation cannot prevent a malicious caller from invoking an unprotected API directly.

Customer name, phone and address are included in this seller-detail DTO because the detail contract currently models them. They must remain restricted to a verified seller's individually authorized detail operation; the list/queue DTO remains separately redacted. This parser does not make the data safe to expose publicly.

## 5. Explicit exclusions

- No migrations, SQL, RLS, grants, Edge Functions, API routes or Auth changes.
- No customer data copied to tests beyond fabricated fixtures.
- No seller login, membership source or operational detail page.
- No changes to pricing/catalogue source or order lifecycle rules.
- No production release or customer-data collection approval.

## 6. Verification boundary

The exact PR head must pass TypeScript, ESLint, production build/static export, catalogue and product-image audits, Playwright/accessibility and mobile/desktop Lighthouse. Until the exact-head run passes, P3G remains incomplete.

P3B G1 business-owner evidence, G2 dedicated test-environment approval and G3 named security review remain open. P3G does not unblock real order storage or live seller operations.

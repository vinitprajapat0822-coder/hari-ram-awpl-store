# Phase 3L — Seller stock confirmation and order-decision preview

**Status:** Interactive synthetic preview and pure decision policy implemented; exact-head CI and human review pending.  
**Parent:** Phase 3K customer notification, consent and delivery contract (PR #57).  
**Priority:** First operational workflow after the current catalogue/enquiry prototype: review a request, confirm every requested item, verify the current sealed pack label/MRP, then decide accept or reject.  
**Production effect:** None. This phase creates no live inventory feed, stock reservation, seller identity, order write, payment, delivery integration or customer notification.

## 1. Current verified gap

The current repository already contains:
- P2A request payload validation and the seller-reviewed lifecycle policy in `src/lib/order-workflow.ts`.
- P3A seller queue/detail contracts and a seller transition command in `src/lib/seller-order-management.ts`.
- P3C's read-only synthetic seller workspace at `/seller-preview/`.
- P3F/P3G response validators for queue and seller-detail payloads.

Those components validate shapes and define allowed transitions. They do not provide an item-by-item stock confirmation experience or prove that stock and current pack-label MRP were checked before acceptance. The P3C preview explicitly has no seller actions.

## 2. P3L delivered

### Pure seller stock-review decision contract

New file: `src/lib/seller-stock-review.ts`.

The helper `evaluateSellerStockReview(input: unknown)` validates and evaluates:
- A known order status; only `UNDER_REVIEW` is eligible for a seller decision.
- A non-empty, bounded list of unique catalogue product IDs.
- Requested quantities as positive safe integers within the existing Phase 2A limit.
- Exactly one availability value per line: `UNCHECKED`, `AVAILABLE` or `UNAVAILABLE`.
- Explicit boolean confirmation for current sealed pack-label and MRP verification.

The helper returns only a minimal decision result. Unknown fields such as actor, seller ID, prices, client approval flags or internal metadata are not copied into the result.

### Decision policy

| Condition | Result | Existing order status outcome |
|---|---|---|
| Not in `UNDER_REVIEW` | Block | No transition |
| Any line is `UNCHECKED` | Block | No transition |
| Every line is checked and any requested line is unavailable | Reject the entire request | `REJECTED` |
| Every line is available but pack-label/MRP confirmation is missing | Block | No transition |
| Every line is available and current pack-label/MRP is verified | Eligible to accept | `ACCEPTED` |

Partial acceptance, silent quantity reduction, substitutions, price editing and automatic acceptance are not supported. An unavailable line rejects the complete request so the seller can contact the customer through a separately approved process. The policy does not calculate or display a price.

Stock checking is a precondition within `UNDER_REVIEW`, not a new persisted order status. The existing P2A status graph remains unchanged.

### Interactive synthetic preview

New route: `/seller-stock-review-preview/`.

The preview contains:
- Two fabricated demo requests and synthetic product lines.
- Per-line Available/Unavailable selection.
- Explicit current sealed pack-label/MRP confirmation.
- A visible blocked/eligible decision and simulated accept/reject result.
- Responsive layout and `noindex,nofollow` metadata.

The preview is local-only. It does not call the Supabase client, submit an order, persist an event, alter the P3C preview records or change a live order. It must not be represented to customers or sellers as an operational dashboard.

## 3. Acceptance matrix

| ID | Scenario | Required result |
|---|---|---|
| P3L-01 | All requested lines checked available and pack-label/MRP verified | Eligible for `ACCEPTED` |
| P3L-02 | At least one line remains unchecked | Block; no decision |
| P3L-03 | One requested line is unavailable | Reject the complete request |
| P3L-04 | All lines available but pack-label/MRP is not confirmed | Block acceptance |
| P3L-05 | Attempt review from any status other than `UNDER_REVIEW` | Block |
| P3L-06 | Duplicate product IDs | Reject input |
| P3L-07 | Fractional, zero, negative or over-limit quantity | Reject input |
| P3L-08 | Empty, malformed or oversized line list | Reject input |
| P3L-09 | Unknown availability value | Reject input |
| P3L-10 | Client injects actor, seller ID, price or approval metadata | Unknown fields never appear in decision output |
| P3L-11 | One line unavailable and remaining lines available | No partial acceptance |
| P3L-12 | Change selected request in preview | Reset pack-label/MRP confirmation and previous simulated result |
| P3L-13 | Preview action is clicked | Only local simulated result changes; no network/order write |
| P3L-14 | Preview rendered at 320, 390, 768 and 1440 px | No horizontal overflow |

Automated tests are in `e2e/seller-stock-review.spec.ts`. Passing browser/unit tests validate the pure policy and the local preview only; they do not prove real inventory, seller authority or database enforcement.

## 4. Trusted backend requirements before real acceptance

A real seller workflow must not be enabled until G1/G2/G3 are approved and all of the following exist:

1. A trusted server verifies seller identity and seller-to-store/order permission on every action. Browser-supplied role, actor, seller ID or store ID is never authoritative.
2. A trusted inventory source or owner-approved manual stock-confirmation process records who checked each item, when it was checked, the requested quantity, the verified available quantity and the relevant store.
3. The backend re-resolves product identity, current pack size and current pack-label MRP from the approved authoritative source. It must not rely on a customer or browser price.
4. Stock confirmation and the accept/reject transition are bound to the current order version. The backend must reject stale versions and perform the status write plus immutable audit event atomically.
5. If inventory can be reserved, the owner must define reservation expiry, concurrency and oversell prevention. P3L does not reserve stock.
6. Customer-facing final price, delivery terms and customer acceptance of any change must be separately defined before an accepted order is treated as payable or ready for fulfilment.
7. Seller actions, customer PII access, audit retention and support procedures must pass the independent security/privacy review.

The existing lifecycle remains `SUBMITTED → RECEIVED → UNDER_REVIEW → ACCEPTED/REJECTED → DISPATCHED → DELIVERED`. P3L adds no payment or inventory lifecycle states.

## 5. Explicit exclusions

- No live Supabase/API/Edge Function, table, migration, RLS, grant, secret or database write.
- No seller authentication, role provisioning, admin login or authorization bypass.
- No live stock count, stock reservation, warehouse/store synchronization or inventory guarantee.
- No customer price quote, discount, DP/SP, payment capture, refund or cancellation flow.
- No dispatch, courier, Rapido/Porter, delivery ETA, live map or tracking integration.
- No WhatsApp Business automation, SMS/email provider, outbound message or customer contact.
- No modification to the existing storefront catalogue, cart, WhatsApp enquiry or current P3C/P3D preview behavior.
- No production deployment or PR merge.

## 6. Decisions and approval gates

- **G1 — Business/legal:** identify the responsible business owner and seller operating model; approve who can check stock, which store fulfils, current-MRP source, customer price/quote process, rejection/support policy, delivery/returns terms and applicable product/category compliance.
- **G2 — Environment/operations:** approve the isolated test environment, named project/billing/operations owner, backup/recovery, inventory source, stock update procedure and incident owner.
- **G3 — Security/privacy:** approve seller authentication and store scoping, customer PII access, atomic version checks, inventory concurrency/reservation policy, audit logging, retention and negative authorization tests.

P2B/P3B approvals remain open. Do not enable the real workflow, accept customer orders or write inventory/order data until evidence-backed G1/G2/G3 approvals are recorded.

## 7. Completion ledger

| Work item | Status | Evidence |
|---|---|---|
| Existing P2A/P3A/P3C/P3F/P3G scope inspected | Confirmed | PRs #33, #37, #39, #44 and #47; existing source/docs |
| Pure stock review decision policy | Implemented | `src/lib/seller-stock-review.ts` |
| Separate synthetic stock review route | Implemented | `src/app/seller-stock-review-preview/page.tsx` and `src/components/SellerStockReviewPreview.tsx` |
| Decision and browser tests | Added | `e2e/seller-stock-review.spec.ts` |
| Documentation and phase register | Drafted | This document and `docs/phase-roadmap-register.md` |
| TypeScript/lint/build/Playwright/Lighthouse exact-head CI | Pending | Validation-only mirror run required |
| Real backend, inventory and seller authorization | Blocked | G1/G2/G3 evidence required |

**Completion statement:** P3L supplies a testable stock-confirmation policy and a synthetic seller decision preview. It does not accept, reject or reserve any real order. Real operations remain blocked by missing approvals and trusted backend capabilities.

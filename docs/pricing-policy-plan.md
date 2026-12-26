# MRP / DP / SP pricing architecture proposal

**Current implementation:** official MRP remains unchanged; a separate deterministic customer-facing `offerPrice` is derived from MRP.  
**DP/SP status:** NOT IMPLEMENTED — OWNER CONFIRMATION REQUIRED.

## 1. Customer offer-price layer

`offerPrice` is a separate derived customer-facing price and is not an AWPL DP/SP value. Official `mrp` source records remain untouched and are retained in cart/order audit payloads and `unit_mrp` / `mrp_total` database fields.

The tier schedule is deterministic: MRP below ₹100 uses factor `1.00`; MRP ₹100–₹199 uses `0.98`; MRP ₹200 and above uses `0.97`. Select the highest integer price at or below `floor(mrp * tierFactor)`, strictly below MRP, whose unit digit is `9` or `1`. MRP ₹1 remains ₹1. Examples: ₹60 → ₹59; ₹125 → ₹121; ₹229 → ₹221.

No DP/SP amount, formula, eligibility rule or distributor price is displayed or inferred. `offerPrice` is a storefront discount layer only; it must never be labeled as DP or SP.

## 2. Current safe boundary

Keep current MRP values and evidence as they are. Do not derive DP or SP by applying a guessed discount or percentage. Do not expose distributor-only prices to public customers unless the seller has a documented right and clear eligibility rules to do so.

## 3. Evidence required before implementation

For each price type, obtain:
- current authorised price list or written company communication;
- effective-from/effective-to dates;
- exact product/SKU and pack-size mapping;
- seller/distributor eligibility rules;
- conditions, tax treatment and any applicable restrictions;
- permission for public display and use in a public calculator;
- process for updates, superseded lists and corrections.

A company website showing an MRP does not by itself establish public permission to publish DP/SP or how those prices should be calculated.

## 4. Proposed distributor price data model (not enabled)

A future price record should carry:

- productId
- priceType (MRP, DP, SP)
- amount
- currency
- effectiveFrom
- effectiveTo
- sourceDocumentReference
- sourceUrl (when public and stable)
- verifiedAt
- verifiedBy
- eligibility
- publicDisplayPermission
- status (VERIFIED, REVIEW_REQUIRED, EXPIRED, WITHDRAWN)

Retain a history rather than overwriting old values without an audit trail. A missing or expired price must not silently fall back to a guessed value.

## 5. Calculator behaviour (future)

- Show only price types that are verified, current and authorised for the viewing user.
- Clearly label MRP, DP and SP; do not imply that they are interchangeable.
- Show effective date and source/verification information where appropriate.
- Explain eligibility and applicable conditions in plain language.
- Never describe SP or the difference between price types as guaranteed profit, income or earnings.
- Revalidate the price server-side before any future order acceptance.
- Keep the customer offer-price view operational when DP/SP data is absent.

## 6. Distributor-price release gate

No DP/SP fields, values, formulas, toggles or calculator UI should ship until the source, currentness, eligibility and display permission have been verified and approved by the owner.

# Phase 3M — Inventory snapshot and atomic reservation contract

**Status:** Pure inventory-snapshot evaluator and design contract validated by exact-head workflow #50582139102; human review and G1/G2/G3 approvals remain pending.  
**Parent:** Phase 3L seller stock-confirmation and order-decision preview (PR #59).  
**Goal:** Define how the trusted backend calculates sellable quantity, rejects stale stock and reserves every order line atomically before accepting a real seller-reviewed order.  
**Production effect:** None. No inventory provider, stock record, reservation, API, database object, migration, seller credential, customer data or deployment is created.

## 1. Why P3M follows P3L

P3L adds an item-by-item seller review and pack-label/MRP confirmation gate. Its decisions are deliberately synthetic. A seller's manual click or a stale stock count is not enough to prevent two concurrent requests from claiming the same units.

The existing P3B architecture already requires authoritative backend stock facts, atomic order writes, seller authorization and version checks. P3M makes the previously open inventory-specific rules explicit: quantity buckets, stock freshness, all-lines reservation, conflict behavior, reservation release and the owner decisions needed before implementation.

P3M does not replace P3B. P3B remains the trusted order API/backend and security approval boundary.

## 2. Inventory source-of-truth decision remains open

The system must use one owner-approved authoritative source per fulfilment location and catalogue item. Possible approaches requiring G1/G2 review include an approved inventory/ERP provider, a controlled store stock ledger, or an explicitly governed manual-count process.

The repository must not assume:
- That the public AWPL catalogue is an inventory source.
- That a product page or browser cart shows live store availability.
- That a seller's unverified click is a stock count.
- That one store's stock applies to another store.
- That a manual spreadsheet, WhatsApp message or customer-submitted value is authoritative without an owner-approved reconciliation process.

The source identity, update cadence, correction process, count responsibility, store scope, audit owner and outage/fallback policy are unresolved until G1/G2 sign-off. Do not connect a new provider or import real stock before then.

## 3. Stock quantity model

A snapshot is scoped to one exact store and one exact catalogue product/pack variant. Each physical unit must be accounted for in mutually exclusive stock buckets:

| Quantity | Meaning | Available to promise? |
|---|---|---|
| `onHandQuantity` | Total physical units included in the count at the location | Starting quantity |
| `reservedQuantity` | Units held for an accepted order but not yet committed to fulfilment | No |
| `committedQuantity` | Units allocated to fulfilment work and not yet removed from the physical on-hand count | No |
| `quarantinedQuantity` | Units physically present but not eligible for sale under the approved quality/operations process | No |

The derived quantity is:

[
ATP = onHand - reserved - committed - quarantined
]

The authoritative source must ensure the buckets are mutually exclusive. A unit cannot simultaneously be reserved and quarantined, or committed and still shown as free stock. If a physical dispatch removes stock from on-hand, the corresponding commitment must be consumed in the same authoritative stock operation.

All quantities are whole, non-negative safe integers in the product's approved sellable unit. Product IDs must resolve to an exact catalogue SKU/pack variant; a different pack size or variant is a different stock identity.

The pure evaluator in `src/lib/inventory-snapshot.ts` validates the snapshot invariants and calculates ATP. It never fetches, writes, reserves or authenticates stock.

## 4. Snapshot version and freshness

Every authoritative snapshot must carry:
- Exact store reference and exact product/pack reference.
- A monotonically increasing or otherwise unambiguously comparable source version.
- Observation timestamp with an explicit timezone.
- On-hand, reserved, committed and quarantined quantities.
- Source identity and reconciliation metadata in the trusted backend's private record.

The trusted backend must evaluate freshness against a G1/G2-approved maximum age. No universal duration is hard-coded in this phase. A stale snapshot fails closed: do not accept or reserve based on it; request a fresh read/count through the approved source.

A future timestamp, invalid version, negative/fractional quantity or allocation total above on-hand is invalid evidence and must not be treated as available stock.

The pure helper receives `nowEpochMs` and `maxSnapshotAgeMs` explicitly so unit tests can be deterministic. The real backend must supply these values from its trusted clock and approved policy, never from browser-controlled fields.

## 5. Required backend acceptance transaction

When real seller acceptance is approved, inventory validation and the order transition must be one all-or-nothing trusted backend operation:

1. Authenticate the seller on the server and derive the seller/store scope from an owner-controlled membership source.
2. Load the current order version and confirm it is in `UNDER_REVIEW`.
3. Resolve each order line against the authoritative catalogue and approved store inventory source.
4. Re-check exact product/pack identity, quantity, snapshot freshness, current sealed pack-label MRP and the approved customer price/terms.
5. Acquire a database transaction/row lock or an equivalent conditional-write mechanism over all relevant stock rows.
6. Recalculate ATP for every line under the lock/current version.
7. Confirm every line has ATP greater than or equal to its requested quantity. Do not permit partial acceptance, silent quantity reduction or substitution.
8. Create all stock reservations, transition the order to `ACCEPTED`, append the immutable status event, and record the idempotency outcome in the same transaction.
9. Commit all changes together. If any item is insufficient, stale, changed or conflicting, roll back every reservation and do not transition the order to `ACCEPTED`.
10. Return only the approved P3G seller detail contract; never expose the stock ledger's private identifiers or another store's inventory.

This is an implementation contract, not a claim that the current GitHub Pages application has a trusted server or database. Client-side calculation is for display only and never protects against concurrent requests or overselling.

## 6. Reservation lifecycle and recovery

The eventual trusted service must distinguish a reservation from a final stock movement. The following is a proposed lifecycle for review:

| State | Meaning | Constraint |
|---|---|---|
| `RESERVED` | Units are held for one accepted request | Removed from ATP; linked to one order line and idempotency reference |
| `COMMITTED` | Units are assigned to the approved fulfilment/packing process | Still not available to another order |
| `RELEASED` | A permitted cancellation/rejection/operational recovery released the held units | Release must be attributable and auditable |
| `CONSUMED` | The physical stock movement was recorded under the approved dispatch process | On-hand is decremented exactly once |

The business owner must approve which events release a reservation, when a reservation expires, who may override it, and how cancellation/payment/fulfilment failures are handled. Payment is not implemented in P3M; this contract does not invent a payment timeout or make a reservation indefinitely valid.

Release, commit and consume operations must be idempotent and version-checked. A replay must not restore stock twice, decrement on-hand twice or move a terminal reservation backwards. A provider or seller retry must produce one durable outcome.

## 7. Pure evaluator delivered

New file: `src/lib/inventory-snapshot.ts`.

`evaluateInventorySnapshot(input: unknown)`:
- Validates canonical store/product references and a positive snapshot version.
- Requires a valid zoned ISO observation time.
- Validates non-negative safe-integer stock buckets and the stock-balance invariant.
- Validates the requested quantity against the existing Phase 2A maximum.
- Calculates ATP from on-hand less reserved, committed and quarantined quantities.
- Returns `AVAILABLE`, `INSUFFICIENT` or `STALE` using an explicitly supplied policy age.
- Returns only a minimal evaluation; ignores browser-supplied seller IDs, prices, approval flags and other unknown fields.

It is intentionally not an atomic reservation function. The trusted backend must repeat every check and perform the actual conditional stock write and order transition in a database transaction.

## 8. Acceptance matrix

| ID | Scenario | Required result |
|---|---|---|
| P3M-01 | Valid fresh snapshot; ATP equals requested quantity | `AVAILABLE` |
| P3M-02 | Valid fresh snapshot; ATP exceeds requested quantity | `AVAILABLE` |
| P3M-03 | ATP is below requested quantity | `INSUFFICIENT` |
| P3M-04 | Snapshot age exceeds approved maximum | `STALE`; fail closed |
| P3M-05 | Snapshot age is within supplied approved maximum | Evaluate against ATP |
| P3M-06 | Reserved units reduce ATP | Never count reserved units as free |
| P3M-07 | Committed units reduce ATP | Never count committed units as free |
| P3M-08 | Quarantined units reduce ATP | Never count quarantined units as free |
| P3M-09 | Allocated buckets exceed on-hand | Reject invalid snapshot |
| P3M-10 | Negative, fractional, unsafe or malformed quantities | Reject invalid snapshot |
| P3M-11 | Future or unzoned observation timestamp | Reject invalid snapshot |
| P3M-12 | Duplicate/concurrent order attempts for the last units | At most one atomic reservation succeeds |
| P3M-13 | One line is insufficient in a multi-line order | No line is reserved and no order is accepted |
| P3M-14 | Stock changes between preview and acceptance | Re-read/recheck under transaction; stale decision conflicts |
| P3M-15 | Reservation request is replayed | Idempotent; no duplicate reservation |
| P3M-16 | Reservation release is replayed | Stock is released once only |
| P3M-17 | Commit/consume transition is replayed | No duplicate stock decrement |
| P3M-18 | Browser sends stock, seller, price or approval fields | Backend ignores/rejects untrusted fields; helper does not copy them |
| P3M-19 | Stock source or store mapping is not approved | No live acceptance |
| P3M-20 | Freshness policy is undefined | No live acceptance; do not invent a freshness threshold |

Automated pure-policy tests are added in `e2e/inventory-snapshot.spec.ts`. They do not prove a database lock, RLS policy, provider consistency, physical stock count or concurrent transaction. Those require trusted-backend integration tests and independent security/operations review.

## 9. Decisions and approvals

- **G1 — Business/legal/operations:** select the actual inventory source per store; define who counts/reconciles stock; approve exact SKU/pack mapping, quality/quarantine rules, sellable units, stock correction process, reservation duration, release events, fulfilment/dispatch proof, customer price confirmation and support process.
- **G2 — Environment/operations:** approve the isolated database/test environment, region, backup/restore, provider connectivity, sync schedule, monitoring, quota/billing, incident owner and stock-source outage procedure.
- **G3 — Security/privacy:** approve seller/store authorization, stock mutation privileges, transaction locking/conditional writes, idempotency, audit history, stale-data handling, concurrency tests, log minimisation and negative authorization tests.

P2B/P3B approvals remain open. The current Supabase project's `ACTIVE_HEALTHY` status is not approval to use it for inventory or order data. Do not add a migration, table, RLS policy, grant, API route, Edge Function, service credential or real stock row before the owners sign off and a dedicated test environment is approved.

## 10. Explicit exclusions

- No live inventory/ERP/provider integration or manual stock ledger.
- No database, table, migration, RLS, grant, RPC, Edge Function or API endpoint.
- No real reservation, stock adjustment, purchase order, warehouse transfer or multi-store routing.
- No price/discount/DP/SP computation, payment, refund, delivery, courier or live tracking.
- No customer data, real order or seller account.
- No production deployment or PR merge.

**Completion statement:** P3M's offline contract scope is implemented and exact-head CI validated by workflow #50582139102. It adds a deterministic stock-snapshot evaluation rule and documents atomic reservation requirements. It does not read or mutate real inventory. Live order acceptance remains blocked until P2B/P3B G1/G2/G3 approvals and the trusted backend are complete.

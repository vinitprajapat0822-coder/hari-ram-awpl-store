# Phase 5 — Manual delivery setup

Phase 5 adds store-entered rider and delivery metadata. The active provider is `manual`; no third-party delivery partner, booking service, map or live rider API is configured.

## Apply migrations

After the Phase 3 orders schema and Phase 4 Realtime migrations:

```sh
supabase link --project-ref <your-project-ref>
supabase db push
```

Phase 5 migration: `supabase/migrations/20261222110000_phase5_manual_delivery.sql`.

It adds delivery columns and an additive column-level update grant. Existing order RLS policies remain intact. Store operator writes remain scoped by the trusted `app_metadata.store_id` claim; customers retain access only to their own orders under the existing customer policy.

## Manual workflow

1. A store operator opens an order in `ready_for_pickup`.
2. Enter rider name, phone and vehicle details, then select Assign Rider.
3. Select Mark Out for Delivery when the rider leaves.
4. Optionally record a delivery OTP and note/photo reference when marking Delivered.
5. Use the EN or HI WhatsApp link to notify the customer at assignment, dispatch or completion.

The customer tracking page displays rider name, tap-to-call phone, vehicle details, optional delivery note and delivery timestamps.

## Provider boundary

`src/lib/delivery/provider.ts` defines the adapter interface. `ManualDeliveryProvider` is the only active implementation. A future contracted delivery integration can implement the same interface after current API access and credentials are verified. No Rapido public API or partner credentials are assumed.

The delivery note may contain a text/photo reference; no photo upload is added. This phase does not add payments, maps, automatic rider booking or live rider location.

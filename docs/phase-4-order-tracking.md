# Phase 4 — Order tracking setup

The order tracking page is a static-export-safe client route: `/orders/?code=AWPL-XXXXXX`.
It uses the signed-in customer's Supabase browser session and existing Row Level Security policies.
No service-role or secret key is sent to the browser.

## Apply the Realtime migration

After applying the Phase 3 orders schema migration, apply this Phase 4 migration:

```sh
supabase link --project-ref <your-project-ref>
supabase db push
```

Migration: `supabase/migrations/20261222100000_phase4_order_realtime.sql`

The migration idempotently adds `public.orders` to the existing Supabase `supabase_realtime` publication. It fails clearly if that publication is missing rather than silently leaving Realtime inactive.

## Runtime behavior

- A customer must be authenticated; RLS scopes the order lookup to that customer's own orders.
- The browser subscribes to order-row changes and refreshes status history when a change arrives.
- A 15-second polling fallback remains active if Realtime is disabled or its connection cannot be established.
- Local browser examples are labelled DEMO and are not real orders.
- A missing store assignment or delivery estimate is displayed explicitly; the timeline does not imply a delivery ETA.
- Status labels are bilingual (English and Hindi).

No payment processing, rider assignment, maps, or live location tracking are part of this phase.

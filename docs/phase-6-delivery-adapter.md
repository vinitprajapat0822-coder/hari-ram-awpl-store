# Phase 6 — Delivery adapter and map preview foundation

## Provider architecture

- `DeliveryProvider` remains the store's manual status-update contract.
- `ExternalHyperlocalAdapter` provides a generic, credential-injected booking boundary for Porter Enterprise, Shiprocket Quick or Borzo.
- `DeliveryRouter` falls back to `ManualDeliveryProvider` when credentials are missing, HTTPS configuration is invalid, distance/weight eligibility does not match, provider-specific transport is not wired, or a booking attempt fails.
- No partner endpoint, authentication format, payload, service area or account entitlement is assumed. No real request is made until the owner supplies current official API documentation, enabled account access and credentials, and a provider-specific transport is implemented.
- Never import the external adapter into client components or expose its configuration to the browser. The Supabase Edge Function reads secrets only at runtime.

## Edge Functions

Deploy with:

```sh
supabase functions deploy book-delivery
supabase functions deploy delivery-webhook
```

`book-delivery` uses the Supabase user wrapper to validate the bearer JWT, requires trusted `app_metadata.store_id`, and checks that the target order belongs to that store. It returns `fallback_to_manual: true` for missing credentials, ineligible service rules or an unwired provider-specific API adapter.

Potential server-side secret names (set only after official onboarding):

- `DELIVERY_PROVIDER` — `porter_enterprise`, `shiprocket_quick` or `borzo`
- `DELIVERY_PROVIDER_API_KEY`
- `DELIVERY_PROVIDER_BASE_URL`
- `DELIVERY_MIN_DISTANCE_KM`, `DELIVERY_MAX_DISTANCE_KM`, `DELIVERY_MAX_WEIGHT_KG`
- `DELIVERY_WEBHOOK_SECRET`

No secret values belong in Git, browser environment variables, or client storage. Credentials alone do not activate booking; a reviewed provider-specific request/response mapping is still required.

`delivery-webhook` verifies an HMAC-SHA256 signature from `x-delivery-signature` using `DELIVERY_WEBHOOK_SECRET`. It deliberately does not mutate orders until provider event mapping, replay protection and authorized status transitions are implemented.

## Map preview

The order page renders a route card only when both pickup and drop-off coordinates are present and valid. Coordinates are demo/unverified by default. The component labels those values `Demo / Preview` and does not load a map iframe. A lazy OpenStreetMap embed is rendered only when the record explicitly carries `coordinates_verified: true` and is not marked demo. This is a store-to-drop-off map preview, not rider GPS, location sharing or a delivery ETA. The component is used only on the order-tracking page; no map bundle is added to the homepage.

No database migration is included: the coordinate fields are optional application data pending a future verified store/customer geocoding workflow.

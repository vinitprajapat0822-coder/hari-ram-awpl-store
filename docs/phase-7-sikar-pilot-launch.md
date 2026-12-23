# Phase 7 — Sikar COD pilot launch checklist

This release configures a Sikar, Rajasthan pilot only. Payment is COD only and is paid directly to the main seller. Orders remain requests until the seller confirms stock, final MRP, serviceability and acceptance. Dispatch remains a seller-managed manual rider process.

## Owner checklist

1. **Confirm the real outlet location**
   - Replace `PILOT_STORE_ADDRESS` and `PILOT_STORE_COORDINATES` in `src/config/pilot.ts` only with the actual outlet address and owner-verified coordinates.
   - Confirm that the outlet is inside the Sikar pilot area. Until then, keep both values `null`; the application marks its location as awaiting owner confirmation.
   - Add `NEXT_PUBLIC_SELLER_WHATSAPP_NUMBER` as a GitHub repository Actions Variable using the seller-authorised destination in international format with the India country prefix. Do not put the destination in source files, README, public documentation or UI copy. `NEXT_PUBLIC_` values are included in the public client build and are not secrets; they are kept out of visible copy and must be sourced from deployment configuration only.

2. **Link Supabase and apply existing order/delivery migrations once**
   ```sh
   supabase link --project-ref <PROJECT_REF>
   supabase db push
   ```
   This applies any pending Phase 3–5 migrations in timestamp order. Check the linked project and migration history before running it; do not manually re-run SQL files already recorded as applied.

3. **Deploy the create-order Edge Function**
   ```sh
   supabase functions deploy create-order
   ```
   Confirm the function is enabled and reachable from the deployed storefront.

4. **Assign the main seller's trusted store claim**
   - In Supabase Auth, set the main seller account's `app_metadata.store_id` to the actual UUID of that seller's row in `public.stores`.
   - Do not put this value in `user_metadata`, browser storage or a public environment variable.
   - Sign out and back in after changing claims, then verify the seller can see only that assigned store's orders in the dashboard.

5. **Verify GitHub Pages build environment**
   - In the repository's GitHub Actions configuration, ensure the Pages build receives:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - Use the correct Supabase project values. Never use a service-role key as a public build variable.
   - Redeploy Pages and verify the published site can create an order request and the seller dashboard can authenticate.

6. **Run a controlled Sikar pilot acceptance test**
   - Test a Sikar/सीकर address and a valid 332-prefixed PIN.
   - Test a non-Sikar address; confirm the warning appears but WhatsApp enquiry remains available.
   - Confirm the main seller receives the enquiry, checks current stock and final MRP, accepts or rejects the request, and collects payment directly via COD.
   - Confirm the seller manually assigns the rider and updates dispatch/delivery status in the store dashboard.

## Explicitly not configured

- No online payment gateway or prepaid checkout.
- No automatic partner rider booking, GPS tracking or delivery ETA.
- No verified outlet address/coordinates until owner confirmation.
- Inventory is requestable in the Sikar pilot, not guaranteed or live-synced; seller confirmation is required before dispatch.

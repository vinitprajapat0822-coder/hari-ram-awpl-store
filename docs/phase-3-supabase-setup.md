# Phase 3 Supabase setup

The Phase 3 storefront keeps GitHub Pages static. It uses the browser's public/anon key only; privileged order creation runs in the Supabase Edge Function.

## 1. Apply the database migration

From the repository root, link the Supabase CLI to the intended project and apply the migration:

\`\`\`sh
supabase link --project-ref <your-project-ref>
supabase db push
\`\`\`

Migration: \`supabase/migrations/20261222000000_phase3_orders.sql\`

The migration intentionally does not seed the Phase 2 demo stores. Add only verified store records to \`public.stores\`; demo fixture IDs are not valid store foreign keys.

## 2. Deploy the order Edge Function

\`\`\`sh
supabase functions deploy create-order
\`\`\`

The function reads the current Supabase-managed `SUPABASE_SECRET_KEYS` JSON map and uses its `default` key. Older projects are supported through the injected legacy `SUPABASE_SERVICE_ROLE_KEY`. Confirm the managed keys are present in Edge Functions > Secrets. Do not create a custom secret with the reserved `SUPABASE_` prefix. Never add a secret key to GitHub Pages, a `NEXT_PUBLIC_*` variable, source code, or the browser.

The function requires a valid signed-in Supabase user. Without the public project URL/key, a signed-in session, or the deployed function, the storefront deliberately falls back to a clearly marked browser-local demo request.

## 3. Configure the storefront

Set the public project URL and publishable key in the GitHub Pages build environment:

- \`NEXT_PUBLIC_SUPABASE_URL\`
- \`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY\`

For projects that still use the legacy public anon key, \`NEXT_PUBLIC_SUPABASE_ANON_KEY\` remains supported. A public key is safe to ship only with the included RLS policies enabled.

## 4. Assign a store operator

Insert a real store row first, then set the operator's server-managed Auth \`app_metadata.store_id\` to that store row's UUID. Do not put this value in editable \`user_metadata\`.

The dashboard shows real store orders only when a signed-in user has a valid \`app_metadata.store_id\` claim. All other users see either fabricated demo samples or a role-required message; they cannot read real customer orders.

## Operational boundaries

- Customer order creation requires authentication and is recorded as \`pending\`.
- Store status transitions are logged by a database trigger into \`order_status_history\`.
- A selected Phase 2 mock store is kept as an explicit note; \`orders.store_id\` stays null until a real verified store is assigned.
- The MRP total is a request snapshot, not a final charge. Store staff must confirm current MRP, stock and delivery before acceptance.
- No payment, rider dispatch, or live delivery tracking is included.

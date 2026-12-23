-- Phase 5 manual delivery metadata. Existing order RLS policies are unchanged.
alter table public.orders
  add column if not exists delivery_provider text default 'manual',
  add column if not exists rider_name text,
  add column if not exists rider_phone text,
  add column if not exists vehicle_details text,
  add column if not exists delivery_otp text,
  add column if not exists delivery_note text,
  add column if not exists rider_assigned_at timestamptz,
  add column if not exists out_for_delivery_at timestamptz,
  add column if not exists delivered_at timestamptz;

-- Additive column UPDATE grants; orders_update_assigned_store RLS still scopes
-- every changed row to the trusted auth.jwt().app_metadata.store_id claim.
grant update (
  status, updated_at, delivery_provider, rider_name, rider_phone, vehicle_details,
  delivery_otp, delivery_note, rider_assigned_at, out_for_delivery_at, delivered_at
) on public.orders to authenticated;

comment on column public.orders.delivery_provider is 'Provider adapter id; Phase 5 uses manual only.';
comment on column public.orders.delivery_otp is 'Optional delivery proof OTP recorded on completion.';
comment on column public.orders.delivery_note is 'Optional delivery note or photo reference; no upload is implied.';

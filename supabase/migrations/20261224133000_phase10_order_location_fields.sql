-- Phase 10: optional delivery pin and landmark metadata.
-- Nullable-only additions preserve existing orders and the create-order v2 contract.
-- Existing RLS policies and grants are intentionally unchanged.
alter table public.orders
  add column if not exists customer_lat double precision,
  add column if not exists customer_lng double precision,
  add column if not exists customer_landmark text,
  add column if not exists maps_url text,
  add column if not exists customer_city text,
  add column if not exists customer_pin_code text,
  add column if not exists customer_locality text;

comment on column public.orders.customer_lat is 'Optional customer-provided delivery latitude; only exact GPS readings are stored.';
comment on column public.orders.customer_lng is 'Optional customer-provided delivery longitude; only exact GPS readings are stored.';
comment on column public.orders.customer_landmark is 'Optional customer-entered house number or nearest landmark.';
comment on column public.orders.maps_url is 'Optional Google Maps query URL generated from a validated coordinate pair.';
comment on column public.orders.customer_city is 'Optional city captured or manually selected during checkout.';
comment on column public.orders.customer_pin_code is 'Optional six-digit PIN captured or manually selected during checkout.';
comment on column public.orders.customer_locality is 'Optional locality captured or manually entered during checkout.';

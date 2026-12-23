-- Phase 9: customer ENQ workflow, owner-scoped order inserts, and realtime.
-- Dealer access is trusted only when the server-managed app_metadata.store_id claim exists.

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  enquiry_code text not null unique default (
    'ENQ-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))
  ),
  customer_id uuid not null references auth.users(id) on delete cascade,
  customer_name text not null check (length(btrim(customer_name)) between 1 and 120),
  customer_phone text not null check (length(btrim(customer_phone)) between 7 and 32),
  product_id text,
  topic text not null check (length(btrim(topic)) between 1 and 160),
  message text not null check (length(btrim(message)) between 1 and 4000),
  language text not null default 'en' check (language in ('en', 'hi')),
  status text not null default 'new'
    check (status in ('new', 'replied', 'converted_to_order', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists enquiries_customer_created_idx
  on public.enquiries (customer_id, created_at desc);
create index if not exists enquiries_status_created_idx
  on public.enquiries (status, created_at desc);

alter table public.enquiries enable row level security;
revoke all on public.enquiries from public, anon;
grant select, insert on public.enquiries to authenticated;
grant update (status) on public.enquiries to authenticated;

drop policy if exists enquiries_select_owner_or_assigned_dealer on public.enquiries;
create policy enquiries_select_owner_or_assigned_dealer
  on public.enquiries for select to authenticated
  using (
    customer_id = (select auth.uid())
    or nullif((select auth.jwt() -> 'app_metadata' ->> 'store_id'), '') is not null
  );

drop policy if exists enquiries_insert_customer_owned on public.enquiries;
create policy enquiries_insert_customer_owned
  on public.enquiries for insert to authenticated
  with check (customer_id = (select auth.uid()) and status = 'new');

drop policy if exists enquiries_update_assigned_dealer on public.enquiries;
create policy enquiries_update_assigned_dealer
  on public.enquiries for update to authenticated
  using (nullif((select auth.jwt() -> 'app_metadata' ->> 'store_id'), '') is not null)
  with check (nullif((select auth.jwt() -> 'app_metadata' ->> 'store_id'), '') is not null);

-- Authenticated customers may create only rows whose customer_id is their own.
-- Customer reads and assigned-store reads are distinct RLS policies.
drop policy if exists orders_select_customer_or_assigned_store on public.orders;
drop policy if exists orders_select_customer_owner on public.orders;
create policy orders_select_customer_owner
  on public.orders for select to authenticated
  using (customer_id = (select auth.uid()));

drop policy if exists orders_select_assigned_store on public.orders;
create policy orders_select_assigned_store
  on public.orders for select to authenticated
  using (store_id::text = coalesce((select auth.jwt() -> 'app_metadata' ->> 'store_id'), ''));

drop policy if exists orders_insert_customer_owned on public.orders;
create policy orders_insert_customer_owned
  on public.orders for insert to authenticated
  with check (customer_id = (select auth.uid()));

grant insert on public.order_items to authenticated;
drop policy if exists order_items_insert_order_owner on public.order_items;
create policy order_items_insert_order_owner
  on public.order_items for insert to authenticated
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and o.customer_id = (select auth.uid())
    )
  );

drop policy if exists orders_update_assigned_store on public.orders;
create policy orders_update_assigned_store
  on public.orders for update to authenticated
  using (store_id::text = coalesce((select auth.jwt() -> 'app_metadata' ->> 'store_id'), ''))
  with check (store_id::text = coalesce((select auth.jwt() -> 'app_metadata' ->> 'store_id'), ''));

-- Idempotently add enquiries to the existing Realtime publication.
do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    raise exception 'Required Supabase publication "supabase_realtime" does not exist.';
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'enquiries'
  ) then
    execute 'alter publication supabase_realtime add table public.enquiries';
  end if;
end;
$$;

comment on table public.enquiries is
  'Private customer product questions and support enquiries. Independent of AWPL customer orders.';
comment on column public.enquiries.enquiry_code is
  'Customer enquiry identifier with ENQ- prefix; never an AWPL order code.';

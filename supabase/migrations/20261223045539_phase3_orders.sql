-- Phase 3: order requests, store assignment and status history.
-- All public-schema tables have RLS enabled. No anonymous access is granted.
-- Store authorization is based on the server-managed auth.users.app_metadata.store_id claim.
-- Never place a Supabase secret/service-role key in browser code.

create type public.order_status as enum (
  'pending',
  'confirmed',
  'packed',
  'ready_for_pickup',
  'out_for_delivery',
  'delivered',
  'cancelled'
);

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  lat numeric(10, 7),
  lng numeric(10, 7),
  city text not null,
  state text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint stores_latitude_range check (lat is null or lat between -90 and 90),
  constraint stores_longitude_range check (lng is null or lng between -180 and 180)
);

create table public.store_inventory (
  store_id uuid not null references public.stores(id) on delete cascade,
  product_id text not null,
  is_available boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (store_id, product_id)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  customer_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  delivery_address text not null,
  store_id uuid references public.stores(id) on delete set null,
  mrp_total numeric(12, 2) not null check (mrp_total >= 0),
  status public.order_status not null default 'pending',
  language text not null default 'en' check (language in ('en', 'hi')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text not null,
  product_name text not null,
  pack_size text not null,
  qty integer not null check (qty between 1 and 99),
  unit_mrp numeric(12, 2) not null check (unit_mrp >= 0)
);

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status public.order_status not null,
  note text,
  changed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index orders_customer_created_idx on public.orders (customer_id, created_at desc);
create index orders_store_status_created_idx on public.orders (store_id, status, created_at desc);
create index order_items_order_idx on public.order_items (order_id);
create index order_status_history_order_created_idx on public.order_status_history (order_id, created_at);

create or replace function public.set_order_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger orders_set_updated_at
before update on public.orders
for each row execute function public.set_order_updated_at();

create trigger store_inventory_set_updated_at
before update on public.store_inventory
for each row execute function public.set_order_updated_at();

-- Persist every status transition in the same transaction as the order write.
-- SECURITY INVOKER is intentional: the caller's RLS policies still apply.
create or replace function public.capture_order_status_history()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_history (order_id, status, note, changed_by)
    values (new.id, new.status, 'Order request created', auth.uid());
  elsif new.status is distinct from old.status then
    insert into public.order_status_history (order_id, status, note, changed_by)
    values (new.id, new.status, null, auth.uid());
  end if;
  return new;
end;
$$;

create trigger orders_capture_status_history
after insert or update of status on public.orders
for each row execute function public.capture_order_status_history();

alter table public.stores enable row level security;
alter table public.store_inventory enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;

-- Remove default anonymous access explicitly; RLS is not a replacement for grants.
revoke all on public.stores, public.store_inventory, public.orders,
  public.order_items, public.order_status_history from public, anon;

grant select on public.stores, public.store_inventory to authenticated;
grant insert, update on public.store_inventory to authenticated;
grant select, insert on public.orders to authenticated;
grant update (status, updated_at) on public.orders to authenticated;
grant select on public.order_items, public.order_status_history to authenticated;
grant insert on public.order_status_history to authenticated;

-- An assigned store is identified only by a trusted app_metadata claim.
-- Do not use user_metadata: customers can edit that value themselves.
create policy "stores_select_assigned_store"
on public.stores for select to authenticated
using (id::text = coalesce(auth.jwt() -> 'app_metadata' ->> 'store_id', ''));

create policy "inventory_select_assigned_store"
on public.store_inventory for select to authenticated
using (store_id::text = coalesce(auth.jwt() -> 'app_metadata' ->> 'store_id', ''));

create policy "inventory_insert_assigned_store"
on public.store_inventory for insert to authenticated
with check (store_id::text = coalesce(auth.jwt() -> 'app_metadata' ->> 'store_id', ''));

create policy "inventory_update_assigned_store"
on public.store_inventory for update to authenticated
using (store_id::text = coalesce(auth.jwt() -> 'app_metadata' ->> 'store_id', ''))
with check (store_id::text = coalesce(auth.jwt() -> 'app_metadata' ->> 'store_id', ''));

create policy "orders_select_customer_or_assigned_store"
on public.orders for select to authenticated
using (
  customer_id = (select auth.uid())
  or store_id::text = coalesce(auth.jwt() -> 'app_metadata' ->> 'store_id', '')
);

create policy "orders_update_assigned_store"
on public.orders for update to authenticated
using (store_id::text = coalesce(auth.jwt() -> 'app_metadata' ->> 'store_id', ''))
with check (store_id::text = coalesce(auth.jwt() -> 'app_metadata' ->> 'store_id', ''));

create policy "order_items_select_order_owner_or_store"
on public.order_items for select to authenticated
using (
  exists (
    select 1
    from public.orders o
    where o.id = order_items.order_id
      and (
        o.customer_id = (select auth.uid())
        or o.store_id::text = coalesce(auth.jwt() -> 'app_metadata' ->> 'store_id', '')
      )
  )
);

create policy "order_history_select_order_owner_or_store"
on public.order_status_history for select to authenticated
using (
  exists (
    select 1
    from public.orders o
    where o.id = order_status_history.order_id
      and (
        o.customer_id = (select auth.uid())
        or o.store_id::text = coalesce(auth.jwt() -> 'app_metadata' ->> 'store_id', '')
      )
  )
);

-- Dashboard status changes are allowed only for a user assigned to that order's store.
-- The trigger inserts the history row as the same authenticated caller.
create policy "order_history_insert_assigned_store"
on public.order_status_history for insert to authenticated
with check (
  changed_by = (select auth.uid())
  and exists (
    select 1
    from public.orders o
    where o.id = order_status_history.order_id
      and o.store_id::text = coalesce(auth.jwt() -> 'app_metadata' ->> 'store_id', '')
  )
);

-- Permit the customer-side initial event only for a pending order they own.
create policy "order_history_insert_customer_pending"
on public.order_status_history for insert to authenticated
with check (
  changed_by = (select auth.uid())
  and status = 'pending'
  and exists (
    select 1
    from public.orders o
    where o.id = order_status_history.order_id
      and o.customer_id = (select auth.uid())
      and o.status = 'pending'
  )
);

comment on table public.stores is 'Verified store records only; never seed with demo locations.';
comment on table public.store_inventory is 'Store-maintained availability flags; not a stock quantity ledger.';
comment on table public.orders is 'Private customer order requests. Stock and MRP must be reconfirmed by the store.';
comment on column public.orders.store_id is 'Null until a real, verified store is assigned.';
comment on table public.order_status_history is 'Append-only order status transition audit trail.';

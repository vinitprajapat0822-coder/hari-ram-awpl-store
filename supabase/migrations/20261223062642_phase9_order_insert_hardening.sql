-- Phase 9 follow-up: customers may create only unassigned pending AWPL requests.
-- Dealer assignment and status transitions remain exclusively app_metadata.store_id scoped.
drop policy if exists orders_insert_customer_owned on public.orders;
create policy orders_insert_customer_owned
  on public.orders for insert to authenticated
  with check (
    customer_id = (select auth.uid())
    and status = 'pending'
    and store_id is null
  );

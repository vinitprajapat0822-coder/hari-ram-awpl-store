-- Add separate customer offer totals; keep all original MRP audit fields intact.
alter table public.orders add column offer_total numeric(12, 2);
alter table public.order_items add column unit_offer_price numeric(12, 2);
alter table public.orders add constraint orders_offer_total_check
  check (offer_total is null or (offer_total >= 0 and offer_total <= mrp_total and offer_total = trunc(offer_total)));
alter table public.order_items add constraint order_items_unit_offer_price_check
  check (unit_offer_price is null or (
    unit_offer_price >= 1 and unit_offer_price = trunc(unit_offer_price)
    and ((unit_mrp = 1 and unit_offer_price = 1)
      or (unit_mrp > 1 and unit_offer_price < unit_mrp and mod(unit_offer_price,10) in (1,9)))
  ));
comment on column public.orders.offer_total is
  'Customer offer-price total; mrp_total remains the unchanged official MRP audit total.';
comment on column public.order_items.unit_offer_price is
  'Derived customer-facing offer price per unit; unit_mrp remains the unchanged official MRP audit value.';

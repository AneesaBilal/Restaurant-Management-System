-- ============================================================
-- DineFlow - functions & triggers
-- ============================================================

create or replace function restaurantmanagement_get_role(uid uuid)
returns restaurantmanagement_role
language sql stable security definer set search_path = public
as $$
  select coalesce((select role from restaurantmanagement_profiles where id = uid), 'cashier');
$$;

create or replace function restaurantmanagement_has_role(allowed restaurantmanagement_role[])
returns boolean
language sql stable security definer set search_path = public
as $$
  select restaurantmanagement_get_role(auth.uid()) = any(allowed);
$$;

-- Order numbering with atomic sequence increment.
create or replace function restaurantmanagement_next_order_number(b uuid)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  seq bigint;
  prefix text;
begin
  insert into restaurantmanagement_counters (branch_id) values (b) on conflict (branch_id) do nothing;
  update restaurantmanagement_counters set order_seq = order_seq + 1 where branch_id = b returning order_seq into seq;
  select coalesce((select order_prefix from restaurantmanagement_settings where branch_id = b), 'ORD') into prefix;
  return prefix || '-' || to_char(now(), 'YYYY') || '-' || lpad(seq::text, 5, '0');
end;
$$;

-- Totals are recomputed server-side; the client never controls money.
create or replace function restaurantmanagement_recompute_order_totals(o uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  sub numeric(12,2);
  br restaurantmanagement_branches%rowtype;
  ord restaurantmanagement_orders%rowtype;
begin
  select * into ord from restaurantmanagement_orders where id = o;
  select * into br from restaurantmanagement_branches where id = ord.branch_id;
  select coalesce(sum((oi.unit_price + (select coalesce(sum((m->>'price')::numeric), 0) from jsonb_array_elements(oi.modifiers) m)) * oi.quantity), 0)
    into sub from restaurantmanagement_order_items oi where oi.order_id = o;
  update restaurantmanagement_orders set
    subtotal = sub,
    service_charge = round((sub - discount) * br.service_rate, 2),
    tax = round((sub - discount) * br.tax_rate, 2),
    total = round(sub - discount + service_charge + tax + delivery_fee + tip, 2),
    updated_at = now()
  where id = o;
end;
$$;

-- Deduct recipe ingredients when an order completes (transactional).
create or replace function restaurantmanagement_consume_recipes(o uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  oi record;
  ri record;
begin
  for oi in select * from restaurantmanagement_order_items where order_id = o loop
    for ri in
      select rii.ingredient_id, rii.quantity * oi.quantity as qty
      from restaurantmanagement_recipes r
      join restaurantmanagement_recipe_items rii on rii.recipe_id = r.id
      where r.menu_item_id = oi.menu_item_id
    loop
      update restaurantmanagement_ingredients
        set stock = greatest(0, stock - ri.qty), updated_at = now()
        where id = ri.ingredient_id;
      insert into restaurantmanagement_stock_movements (branch_id, ingredient_id, quantity, type, reason)
        select ord.branch_id, ri.ingredient_id, -ri.qty, 'sale', 'Order ' || ord.number
        from restaurantmanagement_orders ord where ord.id = o;
    end loop;
  end loop;
end;
$$;

create or replace function restaurantmanagement_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_orders_touch before update on restaurantmanagement_orders
  for each row execute function restaurantmanagement_touch_updated_at();
create trigger trg_items_touch before update on restaurantmanagement_menu_items
  for each row execute function restaurantmanagement_touch_updated_at();
create trigger trg_ingredients_touch before update on restaurantmanagement_ingredients
  for each row execute function restaurantmanagement_touch_updated_at();

-- Realtime
alter publication supabase_realtime add table restaurantmanagement_orders;
alter publication supabase_realtime add table restaurantmanagement_kitchen_tickets;
alter publication supabase_realtime add table restaurantmanagement_tables;
alter publication supabase_realtime add table restaurantmanagement_notifications;

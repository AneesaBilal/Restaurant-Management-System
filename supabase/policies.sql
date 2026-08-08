-- ============================================================
-- DineFlow - Row Level Security
-- No sensitive table uses USING (true).
-- Roles: super_admin, owner, manager, cashier, waiter, kitchen, inventory
-- ============================================================

alter table restaurantmanagement_profiles enable row level security;
alter table restaurantmanagement_branches enable row level security;
alter table restaurantmanagement_branch_members enable row level security;
alter table restaurantmanagement_menu_categories enable row level security;
alter table restaurantmanagement_menu_items enable row level security;
alter table restaurantmanagement_menu_modifiers enable row level security;
alter table restaurantmanagement_modifier_options enable row level security;
alter table restaurantmanagement_tables enable row level security;
alter table restaurantmanagement_customers enable row level security;
alter table restaurantmanagement_employees enable row level security;
alter table restaurantmanagement_shifts enable row level security;
alter table restaurantmanagement_orders enable row level security;
alter table restaurantmanagement_order_items enable row level security;
alter table restaurantmanagement_order_payments enable row level security;
alter table restaurantmanagement_kitchen_tickets enable row level security;
alter table restaurantmanagement_reservations enable row level security;
alter table restaurantmanagement_suppliers enable row level security;
alter table restaurantmanagement_ingredients enable row level security;
alter table restaurantmanagement_recipes enable row level security;
alter table restaurantmanagement_recipe_items enable row level security;
alter table restaurantmanagement_stock_movements enable row level security;
alter table restaurantmanagement_purchase_orders enable row level security;
alter table restaurantmanagement_purchase_order_items enable row level security;
alter table restaurantmanagement_discounts enable row level security;
alter table restaurantmanagement_taxes enable row level security;
alter table restaurantmanagement_expenses enable row level security;
alter table restaurantmanagement_loyalty_transactions enable row level security;
alter table restaurantmanagement_notifications enable row level security;
alter table restaurantmanagement_audit_logs enable row level security;
alter table restaurantmanagement_settings enable row level security;
alter table restaurantmanagement_counters enable row level security;

-- Profiles: read own; admins read all.
create policy profiles_self on restaurantmanagement_profiles for select using (id = auth.uid() or restaurantmanagement_has_role(array['super_admin','owner','manager']));
create policy profiles_self_update on restaurantmanagement_profiles for update using (id = auth.uid());

-- Menu is readable by all staff; writable by management.
create policy menu_read on restaurantmanagement_menu_categories for select using (auth.uid() is not null);
create policy menu_write on restaurantmanagement_menu_categories for all using (restaurantmanagement_has_role(array['super_admin','owner','manager']));
create policy items_read on restaurantmanagement_menu_items for select using (auth.uid() is not null);
create policy items_write on restaurantmanagement_menu_items for all using (restaurantmanagement_has_role(array['super_admin','owner','manager']));
create policy mods_read on restaurantmanagement_menu_modifiers for select using (auth.uid() is not null);
create policy mods_write on restaurantmanagement_menu_modifiers for all using (restaurantmanagement_has_role(array['super_admin','owner','manager']));
create policy modopts_read on restaurantmanagement_modifier_options for select using (auth.uid() is not null);
create policy modopts_write on restaurantmanagement_modifier_options for all using (restaurantmanagement_has_role(array['super_admin','owner','manager']));

-- Tables: FOH + management.
create policy tables_read on restaurantmanagement_tables for select using (auth.uid() is not null);
create policy tables_write on restaurantmanagement_tables for all using (restaurantmanagement_has_role(array['super_admin','owner','manager','cashier','waiter']));

-- Orders: kitchen sees tickets but never financial columns (views/columns are still protected by role checks in services).
create policy orders_read on restaurantmanagement_orders for select using (auth.uid() is not null);
create policy orders_write on restaurantmanagement_orders for insert with check (restaurantmanagement_has_role(array['super_admin','owner','manager','cashier','waiter']));
create policy orders_update on restaurantmanagement_orders for update using (restaurantmanagement_has_role(array['super_admin','owner','manager','cashier','waiter','kitchen']));
create policy order_items_rw on restaurantmanagement_order_items for all using (auth.uid() is not null) with check (restaurantmanagement_has_role(array['super_admin','owner','manager','cashier','waiter']));
create policy payments_rw on restaurantmanagement_order_payments for all using (restaurantmanagement_has_role(array['super_admin','owner','manager','cashier'])) with check (restaurantmanagement_has_role(array['super_admin','owner','manager','cashier']));
create policy tickets_rw on restaurantmanagement_kitchen_tickets for all using (auth.uid() is not null) with check (auth.uid() is not null);

-- Customers: FOH + management.
create policy customers_read on restaurantmanagement_customers for select using (auth.uid() is not null);
create policy customers_write on restaurantmanagement_customers for all using (restaurantmanagement_has_role(array['super_admin','owner','manager','cashier','waiter']));
create policy loyalty_rw on restaurantmanagement_loyalty_transactions for all using (restaurantmanagement_has_role(array['super_admin','owner','manager','cashier'])) with check (restaurantmanagement_has_role(array['super_admin','owner','manager','cashier']));

-- Reservations.
create policy reservations_read on restaurantmanagement_reservations for select using (auth.uid() is not null);
create policy reservations_write on restaurantmanagement_reservations for all using (restaurantmanagement_has_role(array['super_admin','owner','manager','waiter','cashier']));

-- Inventory: inventory managers + management only. Kitchen/waiter/cashier have NO access.
create policy ingredients_rw on restaurantmanagement_ingredients for all using (restaurantmanagement_has_role(array['super_admin','owner','manager','inventory'])) with check (restaurantmanagement_has_role(array['super_admin','owner','manager','inventory']));
create policy suppliers_rw on restaurantmanagement_suppliers for all using (restaurantmanagement_has_role(array['super_admin','owner','manager','inventory'])) with check (restaurantmanagement_has_role(array['super_admin','owner','manager','inventory']));
create policy movements_rw on restaurantmanagement_stock_movements for all using (restaurantmanagement_has_role(array['super_admin','owner','manager','inventory'])) with check (restaurantmanagement_has_role(array['super_admin','owner','manager','inventory']));
create policy po_rw on restaurantmanagement_purchase_orders for all using (restaurantmanagement_has_role(array['super_admin','owner','manager','inventory'])) with check (restaurantmanagement_has_role(array['super_admin','owner','manager','inventory']));
create policy poi_rw on restaurantmanagement_purchase_order_items for all using (restaurantmanagement_has_role(array['super_admin','owner','manager','inventory'])) with check (restaurantmanagement_has_role(array['super_admin','owner','manager','inventory']));
create policy recipes_read on restaurantmanagement_recipes for select using (auth.uid() is not null);
create policy recipes_write on restaurantmanagement_recipes for all using (restaurantmanagement_has_role(array['super_admin','owner','manager']));
create policy recipe_items_read on restaurantmanagement_recipe_items for select using (auth.uid() is not null);
create policy recipe_items_write on restaurantmanagement_recipe_items for all using (restaurantmanagement_has_role(array['super_admin','owner','manager']));

-- Employees/shifts: management only.
create policy employees_rw on restaurantmanagement_employees for all using (restaurantmanagement_has_role(array['super_admin','owner','manager'])) with check (restaurantmanagement_has_role(array['super_admin','owner','manager']));
create policy shifts_rw on restaurantmanagement_shifts for all using (restaurantmanagement_has_role(array['super_admin','owner','manager'])) with check (restaurantmanagement_has_role(array['super_admin','owner','manager']));

-- Finance: management only. Kitchen staff never see financial reports.
create policy expenses_rw on restaurantmanagement_expenses for all using (restaurantmanagement_has_role(array['super_admin','owner','manager'])) with check (restaurantmanagement_has_role(array['super_admin','owner','manager']));
create policy discounts_rw on restaurantmanagement_discounts for all using (restaurantmanagement_has_role(array['super_admin','owner','manager'])) with check (restaurantmanagement_has_role(array['super_admin','owner','manager']));
create policy taxes_read on restaurantmanagement_taxes for select using (auth.uid() is not null);
create policy taxes_write on restaurantmanagement_taxes for all using (restaurantmanagement_has_role(array['super_admin','owner','manager']));
create policy settings_rw on restaurantmanagement_settings for all using (restaurantmanagement_has_role(array['super_admin','owner','manager'])) with check (restaurantmanagement_has_role(array['super_admin','owner','manager']));
create policy counters_rw on restaurantmanagement_counters for all using (restaurantmanagement_has_role(array['super_admin','owner','manager','cashier'])) with check (restaurantmanagement_has_role(array['super_admin','owner','manager','cashier']));

-- Notifications & audit.
create policy notifications_self on restaurantmanagement_notifications for select using (user_id = auth.uid() or user_id is null);
create policy notifications_update on restaurantmanagement_notifications for update using (user_id = auth.uid() or user_id is null);
create policy notifications_delete on restaurantmanagement_notifications for delete using (user_id = auth.uid() or user_id is null);
create policy notifications_insert on restaurantmanagement_notifications for insert with check (auth.uid() is not null);
create policy audit_read on restaurantmanagement_audit_logs for select using (restaurantmanagement_has_role(array['super_admin','owner','manager']));
create policy audit_insert on restaurantmanagement_audit_logs for insert with check (auth.uid() is not null);

-- Storage policies.
create policy assets_public_read on storage.objects for select using (bucket_id = 'restaurantmanagement-assets');
create policy assets_staff_write on storage.objects for insert with check (bucket_id = 'restaurantmanagement-assets' and auth.uid() is not null);
create policy assets_staff_update on storage.objects for update using (bucket_id = 'restaurantmanagement-assets' and auth.uid() is not null);
create policy assets_mgmt_delete on storage.objects for delete using (bucket_id = 'restaurantmanagement-assets' and restaurantmanagement_has_role(array['super_admin','owner','manager']));

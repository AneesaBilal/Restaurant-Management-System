-- ============================================================
-- DineFlow - demo seed (run after schema/functions/policies)
-- ============================================================

insert into restaurantmanagement_branches (id, name, address, phone, email, currency, tax_rate, service_rate)
values ('11111111-1111-1111-1111-111111111111', 'DineFlow Downtown', '12 Harbor Street, Springfield', '+1 555 010 2030', 'downtown@dineflow.app', '$', 0.08, 0.05)
on conflict (id) do nothing;

insert into restaurantmanagement_settings (branch_id, restaurant_name)
values ('11111111-1111-1111-1111-111111111111', 'DineFlow Downtown')
on conflict (branch_id) do nothing;

insert into restaurantmanagement_counters (branch_id) values ('11111111-1111-1111-1111-111111111111') on conflict (branch_id) do nothing;

insert into restaurantmanagement_menu_categories (branch_id, name, display_order) values
 ('11111111-1111-1111-1111-111111111111', 'Starters', 1),
 ('11111111-1111-1111-1111-111111111111', 'Main Course', 2),
 ('11111111-1111-1111-1111-111111111111', 'Pizza', 3),
 ('11111111-1111-1111-1111-111111111111', 'Burgers', 4),
 ('11111111-1111-1111-1111-111111111111', 'Desserts', 5),
 ('11111111-1111-1111-1111-111111111111', 'Drinks', 6);

insert into restaurantmanagement_tables (branch_id, name, section, capacity, shape) values
 ('11111111-1111-1111-1111-111111111111', 'T1', 'Main Hall', 2, 'square'),
 ('11111111-1111-1111-1111-111111111111', 'T2', 'Main Hall', 4, 'square'),
 ('11111111-1111-1111-1111-111111111111', 'T3', 'Main Hall', 4, 'square'),
 ('11111111-1111-1111-1111-111111111111', 'T4', 'Window', 2, 'circle'),
 ('11111111-1111-1111-1111-111111111111', 'T5', 'Window', 4, 'square'),
 ('11111111-1111-1111-1111-111111111111', 'T6', 'Patio', 6, 'rectangle');

insert into restaurantmanagement_suppliers (branch_id, company_name, contact_person, phone, email) values
 ('11111111-1111-1111-1111-111111111111', 'Fresh Foods Ltd', 'Amelia Hart', '+1 555 210 8890', 'sales@freshfoods.example'),
 ('11111111-1111-1111-1111-111111111111', 'Ocean Harvest', 'Noah Reed', '+1 555 480 2211', 'orders@oceanharvest.example');

insert into restaurantmanagement_ingredients (branch_id, name, unit, stock, min_stock, max_stock, unit_cost) values
 ('11111111-1111-1111-1111-111111111111', 'Chicken Breast', 'kg', 18, 10, 50, 7.20),
 ('11111111-1111-1111-1111-111111111111', 'Burger Buns', 'pcs', 120, 40, 300, 0.45),
 ('11111111-1111-1111-1111-111111111111', 'Beef Patty', 'pcs', 80, 30, 200, 2.10);

-- NOTE: The bundled frontend ships with a rich local demo dataset.
-- Extend this file with menu items, customers, employees and historical
-- orders for your Supabase environment as needed.

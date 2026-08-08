-- ============================================================
-- DineFlow - Restaurant Management System
-- PostgreSQL schema for Supabase
-- Table names are project-specific (restaurantmanagement_*).
-- Run order: schema.sql -> functions.sql -> policies.sql -> seed.sql
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- ENUMS ----------
create type restaurantmanagement_role as enum ('super_admin','owner','manager','cashier','waiter','kitchen','inventory');
create type restaurantmanagement_order_type as enum ('dine-in','takeaway','delivery');
create type restaurantmanagement_order_status as enum ('draft','confirmed','preparing','ready','served','out-for-delivery','delivered','completed','cancelled');
create type restaurantmanagement_pay_method as enum ('cash','card','bank','online');
create type restaurantmanagement_table_status as enum ('available','occupied','reserved','cleaning','out_of_service');
create type restaurantmanagement_reservation_status as enum ('pending','confirmed','arrived','seated','completed','cancelled','no_show');
create type restaurantmanagement_movement_type as enum ('purchase','sale','adjustment','waste','transfer');
create type restaurantmanagement_po_status as enum ('draft','ordered','partially_received','received','cancelled');

-- ---------- IDENTITY / CORE ----------
create table restaurantmanagement_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role restaurantmanagement_role not null default 'cashier',
  email text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table restaurantmanagement_branches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null default '',
  phone text not null default '',
  email text,
  opening_hours text,
  currency text not null default '$',
  timezone text not null default 'UTC',
  tax_rate numeric(6,4) not null default 0.08,
  service_rate numeric(6,4) not null default 0.05,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table restaurantmanagement_branch_members (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id) on delete cascade,
  user_id uuid not null references restaurantmanagement_profiles(id) on delete cascade,
  unique (branch_id, user_id)
);

create table restaurantmanagement_counters (
  branch_id uuid primary key references restaurantmanagement_branches(id) on delete cascade,
  order_seq bigint not null default 0,
  invoice_seq bigint not null default 0,
  po_seq bigint not null default 0,
  reservation_seq bigint not null default 0
);

-- ---------- MENU ----------
create table restaurantmanagement_menu_categories (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id) on delete cascade,
  name text not null,
  description text not null default '',
  image_url text,
  display_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (branch_id, name)
);

create table restaurantmanagement_menu_items (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id) on delete cascade,
  category_id uuid not null references restaurantmanagement_menu_categories(id),
  name text not null,
  sku text not null,
  description text not null default '',
  price numeric(10,2) not null check (price >= 0),
  cost_price numeric(10,2) not null default 0 check (cost_price >= 0),
  image_url text,
  prep_time_min int not null default 10,
  calories int,
  available boolean not null default true,
  featured boolean not null default false,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (branch_id, sku)
);

create table restaurantmanagement_menu_modifiers (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id) on delete cascade,
  category_id uuid references restaurantmanagement_menu_categories(id),
  name text not null,
  required boolean not null default false,
  max_select int not null default 1 check (max_select >= 1),
  created_at timestamptz not null default now()
);

create table restaurantmanagement_modifier_options (
  id uuid primary key default gen_random_uuid(),
  modifier_id uuid not null references restaurantmanagement_menu_modifiers(id) on delete cascade,
  name text not null,
  price_adjustment numeric(10,2) not null default 0
);

-- ---------- FLOOR ----------
create table restaurantmanagement_tables (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id) on delete cascade,
  name text not null,
  section text not null default 'Main',
  capacity int not null check (capacity > 0),
  shape text not null default 'square',
  pos_x int not null default 0,
  pos_y int not null default 0,
  status restaurantmanagement_table_status not null default 'available',
  created_at timestamptz not null default now(),
  unique (branch_id, name)
);

-- ---------- PEOPLE ----------
create table restaurantmanagement_customers (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id) on delete cascade,
  full_name text not null,
  phone text not null default '',
  email text,
  address text,
  date_of_birth date,
  notes text not null default '',
  loyalty_points int not null default 0,
  total_orders int not null default 0,
  total_spent numeric(12,2) not null default 0,
  last_order_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table restaurantmanagement_employees (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id) on delete cascade,
  user_id uuid references restaurantmanagement_profiles(id),
  employee_code text not null,
  full_name text not null,
  email text,
  phone text,
  role restaurantmanagement_role not null default 'waiter',
  department text not null default 'Service',
  hire_date date not null default current_date,
  salary numeric(12,2) not null default 0,
  active boolean not null default true,
  photo_url text,
  created_at timestamptz not null default now(),
  unique (branch_id, employee_code)
);

create table restaurantmanagement_shifts (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id) on delete cascade,
  employee_id uuid not null references restaurantmanagement_employees(id) on delete cascade,
  shift_date date not null,
  start_time time not null,
  end_time time not null,
  role restaurantmanagement_role not null default 'waiter'
);

-- ---------- ORDERS ----------
create table restaurantmanagement_orders (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id),
  number text not null,
  type restaurantmanagement_order_type not null,
  status restaurantmanagement_order_status not null default 'draft',
  table_id uuid references restaurantmanagement_tables(id),
  customer_id uuid references restaurantmanagement_customers(id),
  waiter_id uuid references restaurantmanagement_employees(id),
  notes text not null default '',
  subtotal numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  discount_code text,
  tax numeric(12,2) not null default 0,
  service_charge numeric(12,2) not null default 0,
  delivery_fee numeric(12,2) not null default 0,
  tip numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  paid boolean not null default false,
  invoice_no text,
  delivery_name text, delivery_phone text, delivery_address text, delivery_notes text,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (branch_id, number)
);

create table restaurantmanagement_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references restaurantmanagement_orders(id) on delete cascade,
  menu_item_id uuid not null references restaurantmanagement_menu_items(id),
  item_name text not null,
  unit_price numeric(10,2) not null,
  quantity int not null check (quantity > 0),
  modifiers jsonb not null default '[]',
  notes text not null default ''
);

create table restaurantmanagement_order_payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references restaurantmanagement_orders(id) on delete cascade,
  method restaurantmanagement_pay_method not null,
  amount numeric(12,2) not null check (amount >= 0),
  created_at timestamptz not null default now()
);

create table restaurantmanagement_kitchen_tickets (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references restaurantmanagement_orders(id) on delete cascade,
  status restaurantmanagement_order_status not null default 'confirmed',
  accepted_at timestamptz,
  ready_at timestamptz,
  created_at timestamptz not null default now()
);

create table restaurantmanagement_reservations (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id) on delete cascade,
  number text not null,
  customer_id uuid references restaurantmanagement_customers(id),
  customer_name text not null,
  phone text not null default '',
  reservation_date date not null,
  reservation_time time not null,
  guests int not null check (guests > 0),
  table_id uuid references restaurantmanagement_tables(id),
  status restaurantmanagement_reservation_status not null default 'pending',
  special_request text not null default '',
  created_at timestamptz not null default now()
);

-- ---------- INVENTORY ----------
create table restaurantmanagement_suppliers (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id) on delete cascade,
  company_name text not null,
  contact_person text, phone text, email text, address text,
  tax_number text, notes text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table restaurantmanagement_ingredients (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id) on delete cascade,
  supplier_id uuid references restaurantmanagement_suppliers(id),
  name text not null,
  unit text not null,
  stock numeric(12,3) not null default 0,
  min_stock numeric(12,3) not null default 0,
  max_stock numeric(12,3) not null default 0,
  unit_cost numeric(10,2) not null default 0,
  storage_location text,
  expiry_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (branch_id, name)
);

create table restaurantmanagement_recipes (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references restaurantmanagement_menu_items(id) on delete cascade,
  unique (menu_item_id)
);

create table restaurantmanagement_recipe_items (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references restaurantmanagement_recipes(id) on delete cascade,
  ingredient_id uuid not null references restaurantmanagement_ingredients(id),
  quantity numeric(12,3) not null check (quantity > 0)
);

create table restaurantmanagement_stock_movements (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id) on delete cascade,
  ingredient_id uuid not null references restaurantmanagement_ingredients(id) on delete cascade,
  quantity numeric(12,3) not null,
  type restaurantmanagement_movement_type not null,
  reason text not null default '',
  reference text,
  user_id uuid references restaurantmanagement_profiles(id),
  created_at timestamptz not null default now()
);

create table restaurantmanagement_purchase_orders (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id) on delete cascade,
  number text not null,
  supplier_id uuid not null references restaurantmanagement_suppliers(id),
  order_date date not null default current_date,
  expected_delivery date,
  status restaurantmanagement_po_status not null default 'draft',
  tax numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique (branch_id, number)
);

create table restaurantmanagement_purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  po_id uuid not null references restaurantmanagement_purchase_orders(id) on delete cascade,
  ingredient_id uuid not null references restaurantmanagement_ingredients(id),
  quantity numeric(12,3) not null check (quantity > 0),
  unit_cost numeric(10,2) not null default 0,
  received_qty numeric(12,3) not null default 0
);

-- ---------- FINANCE ----------
create table restaurantmanagement_discounts (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id) on delete cascade,
  name text not null,
  code text not null,
  discount_type text not null check (discount_type in ('percent','fixed')),
  value numeric(10,2) not null,
  min_order numeric(10,2) not null default 0,
  max_discount numeric(10,2),
  starts_at timestamptz, ends_at timestamptz,
  usage_limit int, usage_count int not null default 0,
  active boolean not null default true,
  unique (branch_id, code)
);

create table restaurantmanagement_taxes (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id) on delete cascade,
  name text not null,
  rate numeric(6,4) not null,
  included boolean not null default false,
  active boolean not null default true
);

create table restaurantmanagement_expenses (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id) on delete cascade,
  title text not null,
  category text not null,
  amount numeric(12,2) not null check (amount >= 0),
  expense_date date not null default current_date,
  payment_method text not null default 'cash',
  description text not null default '',
  attachment_url text,
  created_by uuid references restaurantmanagement_profiles(id),
  created_at timestamptz not null default now()
);

create table restaurantmanagement_loyalty_transactions (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id) on delete cascade,
  customer_id uuid not null references restaurantmanagement_customers(id) on delete cascade,
  delta int not null,
  reason text not null,
  created_at timestamptz not null default now()
);

-- ---------- SYSTEM ----------
create table restaurantmanagement_notifications (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references restaurantmanagement_branches(id) on delete cascade,
  user_id uuid references restaurantmanagement_profiles(id) on delete cascade,
  title text not null,
  body text not null default '',
  kind text not null default 'info',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table restaurantmanagement_audit_logs (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid references restaurantmanagement_branches(id) on delete set null,
  user_id uuid references restaurantmanagement_profiles(id) on delete set null,
  action text not null,
  module text not null,
  record_id uuid,
  previous_value jsonb,
  new_value jsonb,
  meta jsonb,
  created_at timestamptz not null default now()
);

create table restaurantmanagement_settings (
  branch_id uuid primary key references restaurantmanagement_branches(id) on delete cascade,
  restaurant_name text not null default 'DineFlow',
  logo_url text,
  order_prefix text not null default 'ORD',
  default_order_type restaurantmanagement_order_type not null default 'dine-in',
  auto_print boolean not null default false,
  low_stock_alerts boolean not null default true,
  reservation_reminders boolean not null default true,
  order_alerts boolean not null default true,
  kitchen_warn_min int not null default 15,
  kitchen_urgent_min int not null default 30,
  loyalty_earn_per numeric(10,2) not null default 10,
  loyalty_redeem_value numeric(10,2) not null default 5,
  updated_at timestamptz not null default now()
);

-- ---------- STORAGE BUCKETS ----------
insert into storage.buckets (id, name, public) values
  ('restaurantmanagement-assets', 'restaurantmanagement-assets', true)
on conflict (id) do nothing;

-- ---------- INDEXES ----------
create index idx_rm_orders_branch_created on restaurantmanagement_orders (branch_id, created_at desc);
create index idx_rm_orders_status on restaurantmanagement_orders (status);
create index idx_rm_order_items_order on restaurantmanagement_order_items (order_id);
create index idx_rm_items_category on restaurantmanagement_menu_items (category_id);
create index idx_rm_ingredients_branch on restaurantmanagement_ingredients (branch_id);
create index idx_rm_movements_ingredient on restaurantmanagement_stock_movements (ingredient_id);
create index idx_rm_reservations_date on restaurantmanagement_reservations (reservation_date);
create index idx_rm_expenses_branch_date on restaurantmanagement_expenses (branch_id, expense_date);
create index idx_rm_notifications_user on restaurantmanagement_notifications (user_id, read);
create index idx_rm_audit_created on restaurantmanagement_audit_logs (created_at desc);

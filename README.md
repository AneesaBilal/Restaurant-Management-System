# DineFlow - Restaurant Management System

A production-style Restaurant POS + ERP + Inventory + CRM + Analytics platform.
DineFlow covers branches, tables, reservations, customers, menu management,
modifiers, recipes, orders (dine-in / takeaway / delivery), kitchen display,
inventory, suppliers, purchase orders, expenses, loyalty, discounts, taxes,
payments, invoices, employees, shifts, notifications, reports, analytics,
audit logs and role-based settings.

## Quick start

    npm install
    npm run dev

Open http://localhost:5173 and sign in with a demo account.

🖥️ Application Screens

1. Login Page

![Login Page](./Screenshots/Screenshot%20%28513%29.png)

URL:localhost:5173/login

The login page uses a split-screen authentication layout.

Left Marketing Panel

Includes:

DineFlow branding
Product headline
POS capabilities
Real-time KDS
Inventory tracking
Live analytics
Right Authentication Panel

Includes:

Email
Password
Show/hide password
Remember me
Forgot password
Sign in button
Demo account quick-fill buttons
Demo Roles
Super Admin
Restaurant Owner
Manager
Cashier
Waiter
Kitchen Staff
2. Super Admin Dashboard

![Super Admin Dashboard](./Screenshots/Screenshot%20%28514%29.png)

URL:

localhost:5173/dashboard

Example user:

Alex Morgan
Super Admin

Dashboard includes:

Revenue KPIs
Order statistics
Active tables
Pending orders
Low stock alerts
Reservations
Customer count
Revenue chart
Order breakdown chart

Example metrics:

Today's Revenue: $480.35
Today's Orders: 13
Average Order Value: $48.03
Active Tables: 2 / 16
Pending Orders: 3
Low Stock Items: 1
Reservations Today: 2
Customer Count: 12
3. Restaurant Owner Dashboard

![Restaurant Owner Dashboard](./Screenshots/Screenshot%20%28515%29.png)

URL:

localhost:5173/dashboard

Example user:

Sofia Rossi
Restaurant Owner

The Restaurant Owner receives the same core management dashboard while data visibility and permissions are controlled by the user's role.

4. Manager Dashboard

![Manager Dashboard](./Screenshots/Screenshot%20%28516%29.png)

URL:

localhost:5173/dashboard

Example user:

Daniel Kim
Manager

The Manager dashboard provides an operational overview of the restaurant with appropriate role-based access.

5. Point of Sale

![Sale](./Screenshots/Screenshot%20%28517%29.png)

URL:

localhost:5173/pos

Example user:

Emma Wilson
Cashier

The POS uses a three-column layout:

Sidebar
   +
Menu Categories / Items
   +
Current Order / Checkout

Supported functionality:

Menu browsing
Category filters
Item selection
Table selection
Customer selection
Dine-In
Takeaway
Delivery
Discounts
Notes
Tax
Payment
Draft orders
6. Orders Management
 
![Order Management](./Screenshots/Screenshot%20%28518%29.png)

URL:

localhost:5173/orders

Example user:

Liam Chen
Waiter

The Orders page contains:

Search
Order type filters
Status filters
Date filters
Order table
Payment status
Fulfillment status

Example order:

ORD-2026-00441

Order table columns include:

Order Number
Customer
Type
Items
Total
Payment Status
Fulfillment Status
Timestamp
7. Kitchen Display System

![Kitchen ](./Screenshots/Screenshot%20%28519%29.png)

URL:

localhost:5173/kitchen

Example user:

Marco Bianchi
Kitchen Staff

The KDS uses four workflow columns:

New
Preparing
Ready
Completed

Kitchen tickets display:

Order number
Table/order type
Elapsed time
Items
Quantities
Modifiers
Preparation instructions

Example ticket:

ORD-2026-00439

Chicken Alfredo Pizza
Extra Mozzarella
New York Cheesecake

Kitchen actions include:

Start Preparing
Mark Ready
Complete

## How the data layer works

The generated app ships with a fully functional local data engine
(src/lib/db.ts + src/lib/seed.ts) that is seeded with ~35 days of realistic
orders, customers, employees, inventory, suppliers, purchase orders,
reservations and expenses. Every number on the dashboard, reports and
analytics screens is computed live from those records - nothing is hardcoded.

All business rules live in the service layer (src/services):

- orders.service.ts - order lifecycle, totals recomputation, payments,
  invoice numbering, recipe-based inventory deduction, loyalty awards,
  table release.
- inventory.service.ts - stock adjustments, movements, PO receiving.
- menu / people / system / reports / auth services for each domain.

This mirrors the Supabase integration contract 1:1, so swapping the local
engine for Supabase (PostgreSQL + Auth + Realtime + Storage) only requires
re-implementing these services against the SQL provided in /supabase.

## Supabase integration

1. Create a Supabase project.
2. In the SQL editor run, in order: supabase/schema.sql, supabase/functions.sql,
   supabase/policies.sql, supabase/seed.sql.
3. Copy .env.example to .env and fill:

       VITE_SUPABASE_URL=https://your-project.supabase.co
       VITE_SUPABASE_ANON_KEY=your-anon-key

4. Replace the service implementations with supabase-js queries.
   Never put the service-role key in frontend environment variables.

All tables use the restaurantmanagement_ prefix (never generic names), use
UUID primary keys, foreign keys, check constraints, timestamps and indexes.
Row Level Security is enabled on every table with role-aware policies -
there is no USING (true) on sensitive tables. Totals, order numbers and
inventory consumption are enforced by database functions so the client can
never invent prices or stock quantities.

## The complete workflow

1. Cashier opens POS, selects Dine-In and Table T12.
2. Adds Classic Beef Burger (chooses Extra Cheese modifier), fries, lemonade.
3. Attaches a customer, applies discount code WELCOME10, adds a note.
4. Clicks "Send to Kitchen" - order number ORD-2026-XXXXX is created.
5. Kitchen Display shows the ticket in "New" with a live timer.
6. Kitchen accepts, starts preparing, marks ready (status colors escalate at
   the configured warn/urgent thresholds).
7. Waiter serves; cashier takes payment (cash, card, bank, online or split).
8. Invoice INV-2026-XXXXX is generated with print/PDF support.
9. Recipes deduct ingredients, low-stock alerts fire, loyalty points are
   awarded, the customer profile updates, the table frees up, and dashboard
   revenue updates instantly.

## Tech stack

- React 18 + TypeScript + Vite
- Tailwind CSS (class-based dark mode, warm premium palette)
- React Router v6 with role-guarded routes
- Lucide React icons
- Supabase (PostgreSQL, Auth, Realtime, Storage) - schema included

## Project structure

    src/
      components/
        ui.tsx                Button, Input, Modal, Confirm, DataTable primitives...
        common/               Toast, Charts (SVG), DataTable
        layout/               Sidebar + Header + Global search + Notifications
        orders/               PaymentModal, InvoiceModal
      pages/                  One file per module (POS, Kitchen, Inventory...)
      services/               auth, orders, menu, inventory, people, system, reports
      stores/                 AppContext (session, theme, branch, sidebar)
      hooks/                  useDB reactive subscription
      lib/                    db engine, seed data, utilities
      types/                  Full domain model
    supabase/                 schema.sql, functions.sql, policies.sql, seed.sql

## Feature checklist

- Authentication with remember-me, forgot-password, per-role routing
- Dashboard with 8 live KPIs + revenue/orders/category/popular/recent charts
- POS with categories, search, modifiers, discounts, order types, tips,
  split payments, invoice printing
- Kitchen Display System with timers and escalation colors
- Table floor with statuses, open/reserve/seat/transfer/settle actions
- Reservations with status flow and table assignment
- Menu CRUD: categories, items, modifiers, recipes
- Inventory: ingredients, adjustments, movements, suppliers, purchase orders
  (receiving increases stock automatically)
- Customers CRM with loyalty, favorites and full history
- Employees + shift scheduling with conflict detection
- Expenses with category analytics and CSV export
- Reports (sales, products, categories, payments, inventory, expenses,
  employees) with date filters and CSV export
- Analytics: trends, peak hours, profit estimation, utilization
- Global search across 7 entity types
- Notification center (read/unread/delete/mark all)
- Dark/light mode, fully responsive, accessible labels and focus states
- Audit log trail written by every service mutation

## Future improvements

- Supabase Edge Functions for privileged operations (refunds, payroll)
- Drag-and-drop floor plan editor, table merge & bill split
- Week/month calendar views for reservations and shifts
- PDF generation server-side and email delivery of invoices
- Multi-currency and per-branch tax profiles

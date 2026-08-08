import {
  AppNotification, AuditLog, Branch, Category, Customer, DB, Discount, Employee, Expense, Ingredient,
  LoyaltyTx, MenuItem, ModifierGroup, MovementType, Order, OrderItem, PayMethod, OrderType,
  PurchaseOrder, Recipe, Reservation, Shift, StockMovement, Supplier, TableInfo, User
} from '../types';
import { computeTotals, round2, startOfDay, todayISO, addDaysISO, uid } from './utils';

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const TAX = 0.08, SVC = 0.05, DELFEE = 3.5, EARN = { taxRate: TAX, serviceRate: SVC, deliveryFee: DELFEE };
const PALETTE = ['bg-amber-100 dark:bg-amber-500/10', 'bg-orange-100 dark:bg-orange-500/10', 'bg-rose-100 dark:bg-rose-500/10', 'bg-emerald-100 dark:bg-emerald-500/10', 'bg-sky-100 dark:bg-sky-500/10', 'bg-violet-100 dark:bg-violet-500/10', 'bg-lime-100 dark:bg-lime-500/10'];

export function buildSeed(): DB {
  const r = makeRng(20260807);
  const pick = <T>(arr: T[]): T => arr[Math.floor(r() * arr.length)];
  const ri = (min: number, max: number) => min + Math.floor(r() * (max - min + 1));
  const now = Date.now();
  const branchId = 'br-1';

  const users: User[] = [
    { id: 'u-admin', name: 'Alex Morgan', email: 'admin@dineflow.app', password: 'admin123', role: 'super_admin', color: 'bg-violet-500' },
    { id: 'u-owner', name: 'Sofia Rossi', email: 'owner@dineflow.app', password: 'owner123', role: 'owner', color: 'bg-amber-500' },
    { id: 'u-manager', name: 'Daniel Kim', email: 'manager@dineflow.app', password: 'manager123', role: 'manager', color: 'bg-sky-500' },
    { id: 'u-cashier', name: 'Emma Wilson', email: 'cashier@dineflow.app', password: 'cashier123', role: 'cashier', color: 'bg-emerald-500' },
    { id: 'u-waiter', name: 'Liam Chen', email: 'waiter@dineflow.app', password: 'waiter123', role: 'waiter', color: 'bg-rose-500' },
    { id: 'u-kitchen', name: 'Marco Bianchi', email: 'kitchen@dineflow.app', password: 'kitchen123', role: 'kitchen', color: 'bg-orange-500' },
    { id: 'u-stock', name: 'Priya Patel', email: 'inventory@dineflow.app', password: 'stock123', role: 'inventory', color: 'bg-teal-500' }
  ];

  const branches: Branch[] = [
    { id: branchId, name: 'DineFlow Downtown', address: '12 Harbor Street, Springfield', phone: '+1 555 010 2030', active: true },
    { id: 'br-2', name: 'DineFlow Riverside', address: '88 River Road, Springfield', phone: '+1 555 010 4411', active: true }
  ];

  const categories: Category[] = [
    { id: 'cat-starters', name: 'Starters', emoji: '🥗', sortOrder: 1, active: true },
    { id: 'cat-mains', name: 'Main Course', emoji: '🍝', sortOrder: 2, active: true },
    { id: 'cat-pizza', name: 'Pizza', emoji: '🍕', sortOrder: 3, active: true },
    { id: 'cat-burgers', name: 'Burgers', emoji: '🍔', sortOrder: 4, active: true },
    { id: 'cat-desserts', name: 'Desserts', emoji: '🍰', sortOrder: 5, active: true },
    { id: 'cat-drinks', name: 'Drinks', emoji: '🥤', sortOrder: 6, active: true }
  ];

  let skuSeq = 100;
  const mkItem = (name: string, categoryId: string, price: number, cost: number, emoji: string, prepTime: number, featured = false): MenuItem => {
    skuSeq += 1;
    return { id: 'mi-' + skuSeq, name, sku: 'SKU-' + skuSeq, categoryId, description: '', price, cost, emoji, color: PALETTE[skuSeq % PALETTE.length], prepTime, available: true, featured };
  };
  const items: MenuItem[] = [
    mkItem('Crispy Calamari', 'cat-starters', 9.5, 3.1, '🦑', 12),
    mkItem('Bruschetta', 'cat-starters', 7.0, 1.8, '🥖', 8),
    mkItem('Caesar Salad', 'cat-starters', 8.5, 2.6, '🥗', 7),
    mkItem('Soup of the Day', 'cat-starters', 6.5, 1.7, '🍲', 6),
    mkItem('Chicken Alfredo Pasta', 'cat-mains', 16.5, 5.2, '🍝', 18, true),
    mkItem('Grilled Salmon', 'cat-mains', 21.0, 9.8, '🐟', 20),
    mkItem('Ribeye Steak', 'cat-mains', 28.5, 13.5, '🥩', 25, true),
    mkItem('Grilled Chicken', 'cat-mains', 17.5, 6.0, '🍗', 18),
    mkItem('Margherita Pizza', 'cat-pizza', 12.0, 3.4, '🍕', 15, true),
    mkItem('Pepperoni Pizza', 'cat-pizza', 14.0, 4.2, '🍕', 15),
    mkItem('BBQ Chicken Pizza', 'cat-pizza', 15.5, 4.9, '🍕', 16),
    mkItem('Veggie Supreme Pizza', 'cat-pizza', 13.5, 3.9, '🍕', 15),
    mkItem('Classic Beef Burger', 'cat-burgers', 13.0, 4.1, '🍔', 14, true),
    mkItem('Smash Double Burger', 'cat-burgers', 15.0, 5.3, '🍔', 14),
    mkItem('Crispy Chicken Burger', 'cat-burgers', 12.5, 3.9, '🍔', 13),
    mkItem('Veggie Burger', 'cat-burgers', 11.5, 3.2, '🍔', 12),
    mkItem('Chocolate Lava Cake', 'cat-desserts', 7.5, 2.1, '🍫', 10, true),
    mkItem('Tiramisu', 'cat-desserts', 6.5, 1.9, '🍰', 5),
    mkItem('New York Cheesecake', 'cat-desserts', 7.0, 2.2, '🍰', 5),
    mkItem('Gelato Trio', 'cat-desserts', 5.5, 1.4, '🍨', 4),
    mkItem('Fresh Lemonade', 'cat-drinks', 4.0, 0.8, '🍋', 4),
    mkItem('Iced Tea', 'cat-drinks', 3.5, 0.6, '🧋', 3),
    mkItem('Espresso', 'cat-drinks', 2.5, 0.4, '☕', 3),
    mkItem('Craft Root Beer', 'cat-drinks', 4.5, 1.1, '🍺', 2),
    mkItem('Sparkling Water', 'cat-drinks', 3.0, 0.5, '💧', 1)
  ];

  const suppliers: Supplier[] = [
    { id: 'sup-1', name: 'Fresh Foods Ltd', contact: 'Amelia Hart', phone: '+1 555 210 8890', email: 'sales@freshfoods.example', address: '4 Market Way, Springfield', notes: 'Produce and meat, Mon-Fri deliveries', active: true },
    { id: 'sup-2', name: 'Bella Italia Imports', contact: 'Luca Moretti', phone: '+1 555 344 1200', email: 'luca@bellaitalia.example', address: '19 Commerce Blvd', notes: 'Dry goods, flour, cheese', active: true },
    { id: 'sup-3', name: 'Ocean Harvest', contact: 'Noah Reed', phone: '+1 555 480 2211', email: 'orders@oceanharvest.example', address: 'Pier 7, Harbor District', notes: 'Seafood, Tue and Fri', active: true },
    { id: 'sup-4', name: 'Sweet Supply Co', contact: 'Grace Liu', phone: '+1 555 702 5566', email: 'hello@sweetsupply.example', address: '310 Baker Street', notes: 'Bakery and dessert ingredients', active: true }
  ];

  const ingredients: Ingredient[] = [
    { id: 'ing-bun', name: 'Burger Buns', unit: 'pcs', stock: 120, min: 40, max: 300, cost: 0.45, supplierId: 'sup-4', location: 'Bakery Shelf', expiry: null },
    { id: 'ing-beef', name: 'Beef Patty', unit: 'pcs', stock: 80, min: 30, max: 200, cost: 2.1, supplierId: 'sup-1', location: 'Cold Room A', expiry: addDaysISO(6) },
    { id: 'ing-chicken', name: 'Chicken Breast', unit: 'kg', stock: 18, min: 10, max: 50, cost: 7.2, supplierId: 'sup-1', location: 'Cold Room A', expiry: addDaysISO(5) },
    { id: 'ing-cheese', name: 'Cheese Slices', unit: 'pcs', stock: 150, min: 50, max: 400, cost: 0.35, supplierId: 'sup-2', location: 'Cold Room B', expiry: addDaysISO(20) },
    { id: 'ing-lettuce', name: 'Lettuce', unit: 'kg', stock: 6, min: 3, max: 20, cost: 2.4, supplierId: 'sup-1', location: 'Veg Prep', expiry: addDaysISO(3) },
    { id: 'ing-tomato', name: 'Tomatoes', unit: 'kg', stock: 9, min: 4, max: 25, cost: 1.8, supplierId: 'sup-1', location: 'Veg Prep', expiry: addDaysISO(4) },
    { id: 'ing-dough', name: 'Pizza Dough', unit: 'pcs', stock: 45, min: 20, max: 120, cost: 0.8, supplierId: 'sup-2', location: 'Bakery Shelf', expiry: addDaysISO(2) },
    { id: 'ing-mozz', name: 'Mozzarella', unit: 'kg', stock: 12, min: 5, max: 30, cost: 6.5, supplierId: 'sup-2', location: 'Cold Room B', expiry: addDaysISO(12) },
    { id: 'ing-pasta', name: 'Pasta', unit: 'kg', stock: 14, min: 6, max: 40, cost: 2.2, supplierId: 'sup-2', location: 'Dry Store', expiry: null },
    { id: 'ing-cream', name: 'Cooking Cream', unit: 'l', stock: 8, min: 4, max: 24, cost: 3.1, supplierId: 'sup-2', location: 'Cold Room B', expiry: addDaysISO(9) },
    { id: 'ing-salmon', name: 'Salmon Fillet', unit: 'kg', stock: 11, min: 5, max: 25, cost: 12.5, supplierId: 'sup-3', location: 'Fish Fridge', expiry: addDaysISO(2) },
    { id: 'ing-steak', name: 'Ribeye Steak', unit: 'kg', stock: 9, min: 5, max: 22, cost: 18.0, supplierId: 'sup-1', location: 'Cold Room A', expiry: addDaysISO(5) },
    { id: 'ing-lemon', name: 'Lemons', unit: 'pcs', stock: 60, min: 20, max: 150, cost: 0.25, supplierId: 'sup-1', location: 'Veg Prep', expiry: addDaysISO(10) },
    { id: 'ing-coffee', name: 'Coffee Beans', unit: 'kg', stock: 4, min: 2, max: 12, cost: 14.0, supplierId: 'sup-2', location: 'Bar Station', expiry: null },
    { id: 'ing-choc', name: 'Chocolate', unit: 'kg', stock: 2, min: 3, max: 15, cost: 8.5, supplierId: 'sup-4', location: 'Pastry Shelf', expiry: addDaysISO(60) },
    { id: 'ing-flour', name: 'Flour', unit: 'kg', stock: 25, min: 10, max: 60, cost: 0.9, supplierId: 'sup-2', location: 'Dry Store', expiry: null }
  ];

  const byName = (n: string): MenuItem => items.find(i => i.name === n)!;
  const mkRecipe = (itemId: string, lines: Array<[string, number]>): Recipe => ({ menuItemId: itemId, lines: lines.map(l => ({ ingredientId: l[0], qty: l[1] })) });
  const recipes: Recipe[] = [
    mkRecipe(byName('Classic Beef Burger').id, [['ing-bun', 1], ['ing-beef', 1], ['ing-cheese', 1], ['ing-lettuce', 0.02], ['ing-tomato', 0.03]]),
    mkRecipe(byName('Smash Double Burger').id, [['ing-bun', 1], ['ing-beef', 2], ['ing-cheese', 2], ['ing-lettuce', 0.02]]),
    mkRecipe(byName('Crispy Chicken Burger').id, [['ing-bun', 1], ['ing-chicken', 0.18], ['ing-lettuce', 0.02]]),
    mkRecipe(byName('Veggie Burger').id, [['ing-bun', 1], ['ing-lettuce', 0.03], ['ing-tomato', 0.04]]),
    mkRecipe(byName('Margherita Pizza').id, [['ing-dough', 1], ['ing-mozz', 0.15], ['ing-tomato', 0.08]]),
    mkRecipe(byName('Pepperoni Pizza').id, [['ing-dough', 1], ['ing-mozz', 0.15], ['ing-beef', 1]]),
    mkRecipe(byName('BBQ Chicken Pizza').id, [['ing-dough', 1], ['ing-mozz', 0.15], ['ing-chicken', 0.15]]),
    mkRecipe(byName('Veggie Supreme Pizza').id, [['ing-dough', 1], ['ing-mozz', 0.13], ['ing-lettuce', 0.03], ['ing-tomato', 0.06]]),
    mkRecipe(byName('Chicken Alfredo Pasta').id, [['ing-pasta', 0.18], ['ing-chicken', 0.2], ['ing-cream', 0.12]]),
    mkRecipe(byName('Grilled Salmon').id, [['ing-salmon', 0.25], ['ing-lettuce', 0.04]]),
    mkRecipe(byName('Ribeye Steak').id, [['ing-steak', 0.35]]),
    mkRecipe(byName('Grilled Chicken').id, [['ing-chicken', 0.25], ['ing-lettuce', 0.04]]),
    mkRecipe(byName('Chocolate Lava Cake').id, [['ing-choc', 0.09], ['ing-flour', 0.05]]),
    mkRecipe(byName('Fresh Lemonade').id, [['ing-lemon', 2]]),
    mkRecipe(byName('Espresso').id, [['ing-coffee', 0.018]]),
    mkRecipe(byName('Caesar Salad').id, [['ing-lettuce', 0.12]]),
    mkRecipe(byName('Bruschetta').id, [['ing-tomato', 0.08], ['ing-flour', 0.06]]),
    mkRecipe(byName('Tiramisu').id, [['ing-coffee', 0.01], ['ing-cream', 0.06]]),
    mkRecipe(byName('New York Cheesecake').id, [['ing-cheese', 2], ['ing-flour', 0.04]]),
    mkRecipe(byName('Gelato Trio').id, [['ing-cream', 0.08]]),
    mkRecipe(byName('Crispy Calamari').id, [['ing-flour', 0.08]]),
    mkRecipe(byName('Soup of the Day').id, [['ing-tomato', 0.1], ['ing-cream', 0.05]])
  ];

  const modifiers: ModifierGroup[] = [
    { id: 'mod-burger', name: 'Burger Options', categoryIds: ['cat-burgers'], required: false, maxSelect: 5, options: [
      { id: 'mo-1', name: 'Extra Cheese', price: 1.0 }, { id: 'mo-2', name: 'Extra Patty', price: 3.5 },
      { id: 'mo-3', name: 'Bacon', price: 2.0 }, { id: 'mo-4', name: 'No Onions', price: 0 }, { id: 'mo-5', name: 'Spicy Sauce', price: 0.5 } ] },
    { id: 'mod-pizza', name: 'Pizza Options', categoryIds: ['cat-pizza'], required: false, maxSelect: 4, options: [
      { id: 'mo-6', name: 'Extra Mozzarella', price: 1.5 }, { id: 'mo-7', name: 'Gluten Free Base', price: 2.0 }, { id: 'mo-8', name: 'Stuffed Crust', price: 2.5 } ] },
    { id: 'mod-drink', name: 'Drink Size', categoryIds: ['cat-drinks'], required: false, maxSelect: 1, options: [
      { id: 'mo-9', name: 'Large', price: 1.0 }, { id: 'mo-10', name: 'No Ice', price: 0 } ] }
  ];

  const tables: TableInfo[] = [];
  const sections = ['Main Hall', 'Window', 'Patio'];
  for (let i = 1; i <= 16; i++) {
    tables.push({ id: 'tbl-' + i, name: 'T' + i, capacity: i % 5 === 0 ? 6 : i % 3 === 0 ? 4 : 2, shape: i % 4 === 0 ? 'circle' : i % 3 === 0 ? 'rect' : 'square', section: sections[i % 3], status: 'available', orderId: null, since: null });
  }
  tables[11].status = 'cleaning';

  const firstNames = ['John', 'Olivia', 'Marcus', 'Isabella', 'Ethan', 'Mia', 'Lucas', 'Ava', 'Henry', 'Chloe', 'Nathan', 'Zoe'];
  const lastNames = ['Smith', 'Doe', 'Lee', 'Brown', 'Garcia', 'Miller', 'Davis', 'Martinez', 'Lopez', 'Taylor', 'Anderson', 'White'];
  const customers: Customer[] = [];
  for (let i = 0; i < 12; i++) {
    customers.push({ id: 'cus-' + (i + 1), name: firstNames[i] + ' ' + lastNames[i], phone: '+1 555 ' + pad3(100 + i * 37), email: firstNames[i].toLowerCase() + '.' + lastNames[i].toLowerCase() + '@mail.example', address: (10 + i * 7) + ' Oak Avenue, Springfield', notes: i === 0 ? 'Prefers window seat' : '', loyalty: 0, totalSpent: 0, orderCount: 0, lastOrder: null, createdAt: now - ri(10, 200) * 86400000 });
  }
  function pad3(n: number): string { let s = String(n); while (s.length < 4) s = '0' + s; return s; }

  const employees: Employee[] = [
    { id: 'emp-1', code: 'EMP-001', name: 'Daniel Kim', email: 'manager@dineflow.app', phone: '+1 555 100 0001', role: 'manager', department: 'Management', hireDate: '2023-02-01', salary: 5200, active: true },
    { id: 'emp-2', code: 'EMP-002', name: 'Emma Wilson', email: 'cashier@dineflow.app', phone: '+1 555 100 0002', role: 'cashier', department: 'Cashier', hireDate: '2023-06-15', salary: 2900, active: true },
    { id: 'emp-3', code: 'EMP-003', name: 'Liam Chen', email: 'waiter@dineflow.app', phone: '+1 555 100 0003', role: 'waiter', department: 'Service', hireDate: '2024-01-10', salary: 2400, active: true },
    { id: 'emp-4', code: 'EMP-004', name: 'Nora Fields', email: 'nora.f@mail.example', phone: '+1 555 100 0004', role: 'waiter', department: 'Service', hireDate: '2024-03-22', salary: 2400, active: true },
    { id: 'emp-5', code: 'EMP-005', name: 'Marco Bianchi', email: 'kitchen@dineflow.app', phone: '+1 555 100 0005', role: 'kitchen', department: 'Kitchen', hireDate: '2022-11-05', salary: 3400, active: true },
    { id: 'emp-6', code: 'EMP-006', name: 'Yuki Tanaka', email: 'yuki.t@mail.example', phone: '+1 555 100 0006', role: 'kitchen', department: 'Kitchen', hireDate: '2023-09-01', salary: 3200, active: true },
    { id: 'emp-7', code: 'EMP-007', name: 'Priya Patel', email: 'inventory@dineflow.app', phone: '+1 555 100 0007', role: 'inventory', department: 'Inventory', hireDate: '2023-04-18', salary: 3100, active: true },
    { id: 'emp-8', code: 'EMP-008', name: 'Omar Haddad', email: 'omar.h@mail.example', phone: '+1 555 100 0008', role: 'waiter', department: 'Delivery', hireDate: '2024-05-30', salary: 2500, active: true }
  ];
  const waiterIds = ['emp-3', 'emp-4', 'emp-8'];

  const shifts: Shift[] = [
    { id: 'sh-1', employeeId: 'emp-3', date: todayISO(), start: '10:00', end: '18:00' },
    { id: 'sh-2', employeeId: 'emp-4', date: todayISO(), start: '14:00', end: '22:00' },
    { id: 'sh-3', employeeId: 'emp-5', date: todayISO(), start: '09:00', end: '17:00' },
    { id: 'sh-4', employeeId: 'emp-2', date: addDaysISO(1), start: '09:00', end: '17:00' },
    { id: 'sh-5', employeeId: 'emp-8', date: addDaysISO(1), start: '16:00', end: '23:00' }
  ];

  // ---- Historical + today orders ----
  const orders: Order[] = [];
  const methods: PayMethod[] = ['cash', 'card', 'card', 'cash', 'bank', 'online'];
  let orderSeq = 0;
  let invSeq = 0;
  const mkOrder = (createdAt: number, forcedStatus?: string): Order => {
    orderSeq += 1;
    const tRoll = r();
    const type: OrderType = tRoll < 0.6 ? 'dine-in' : tRoll < 0.85 ? 'takeaway' : 'delivery';
    const nItems = ri(1, 4);
    const oItems: OrderItem[] = [];
    for (let k = 0; k < nItems; k++) {
      const mi = pick(items);
      const mods = [];
      if (mi.categoryId === 'cat-burgers' && r() < 0.45) mods.push({ name: 'Extra Cheese', price: 1 });
      if (mi.categoryId === 'cat-pizza' && r() < 0.3) mods.push({ name: 'Extra Mozzarella', price: 1.5 });
      oItems.push({ id: uid(), menuItemId: mi.id, name: mi.name, price: mi.price, qty: ri(1, 2), mods, notes: '' });
    }
    const status = forcedStatus || (r() < 0.06 ? 'cancelled' : 'completed');
    const totals = computeTotals(oItems, null, EARN, type);
    const customer = r() < 0.55 ? pick(customers) : null;
    const created = Math.floor(createdAt);
    const o: Order = {
      id: 'ord-' + orderSeq, number: 'ORD-2026-' + padN(orderSeq, 5), type, status: status as Order['status'], items: oItems,
      tableId: null, customerId: customer ? customer.id : null, waiterId: type === 'dine-in' ? pick(waiterIds) : null,
      notes: '', subtotal: totals.subtotal, discount: 0, discountCode: null, tax: totals.tax, serviceCharge: totals.serviceCharge,
      deliveryFee: totals.deliveryFee, tip: status === 'completed' && r() < 0.5 ? round2(totals.subtotal * 0.05) : 0,
      total: 0, payments: [], paid: false, invoiceNo: null, createdAt: created, completedAt: null,
      delivery: type === 'delivery' && customer ? { name: customer.name, phone: customer.phone, address: customer.address, notes: '' } : null,
      branchId
    };
    o.total = round2(totals.subtotal + totals.serviceCharge + totals.tax + totals.deliveryFee + o.tip);
    if (type === 'dine-in' && o.status !== 'cancelled') o.tableId = 'tbl-' + ri(1, 16);
    if (o.status === 'completed') {
      o.paid = true;
      o.completedAt = created + ri(20, 55) * 60000;
      invSeq += 1;
      o.invoiceNo = 'INV-2026-' + padN(invSeq, 5);
      o.payments = [{ method: pick(methods), amount: o.total }];
    }
    return o;
  };
  function padN(n: number, len: number): string { let s = String(n); while (s.length < len) s = '0' + s; return s; }

  const dayMs = 86400000;
  const today0 = startOfDay(now);
  for (let d = 34; d >= 1; d--) {
    const day0 = today0 - d * dayMs;
    const count = ri(7, 18);
    for (let i = 0; i < count; i++) orders.push(mkOrder(day0 + ri(11, 21) * 3600000 + ri(0, 59) * 60000));
  }
  const elapsedToday = Math.max(3600000, Math.min(now - today0, 10 * 3600000));
  const todayCount = Math.max(4, Math.floor(elapsedToday / 3600000));
  for (let i = 0; i < todayCount; i++) orders.push(mkOrder(today0 + (elapsedToday / todayCount) * i + ri(0, 15) * 60000));

  // Two live kitchen orders so the KDS is populated on first launch.
  const live1 = mkOrder(now - 6 * 60000, 'confirmed');
  live1.type = 'dine-in'; live1.tableId = 'tbl-3'; live1.customerId = customers[2].id;
  const live2 = mkOrder(now - 14 * 60000, 'preparing');
  live2.type = 'dine-in'; live2.tableId = 'tbl-7'; live2.customerId = customers[5].id;
  const live3 = mkOrder(now - 3 * 60000, 'confirmed');
  live3.type = 'takeaway'; live3.tableId = null;
  orders.push(live1, live2, live3);
  const t3 = tables.find(t => t.id === 'tbl-3')!; t3.status = 'occupied'; t3.orderId = live1.id; t3.since = live1.createdAt;
  const t7 = tables.find(t => t.id === 'tbl-7')!; t7.status = 'occupied'; t7.orderId = live2.id; t7.since = live2.createdAt;

  orders.sort((a, b) => b.createdAt - a.createdAt);

  // Customer rollups + loyalty from completed orders.
  const loyaltyTxs: LoyaltyTx[] = [];
  for (const o of orders) {
    if (o.status !== 'completed' || !o.customerId) continue;
    const c = customers.find(x => x.id === o.customerId)!;
    c.orderCount += 1; c.totalSpent = round2(c.totalSpent + o.total);
    if (!c.lastOrder || o.completedAt! > c.lastOrder) c.lastOrder = o.completedAt;
    const pts = Math.floor(o.total / 10);
    if (pts > 0) { c.loyalty += pts; loyaltyTxs.push({ id: uid(), customerId: c.id, delta: pts, reason: 'Order ' + o.number, date: o.completedAt! }); }
  }

  const reservations: Reservation[] = [
    { id: 'res-1', number: 'RES-2026-00001', customerName: customers[0].name, phone: customers[0].phone, date: todayISO(), time: '19:00', guests: 4, tableId: 'tbl-5', status: 'confirmed', notes: 'Window seat if possible', createdAt: now - 2 * dayMs },
    { id: 'res-2', number: 'RES-2026-00002', customerName: customers[3].name, phone: customers[3].phone, date: todayISO(), time: '20:30', guests: 2, tableId: null, status: 'pending', notes: '', createdAt: now - dayMs },
    { id: 'res-3', number: 'RES-2026-00003', customerName: customers[6].name, phone: customers[6].phone, date: addDaysISO(1), time: '18:30', guests: 6, tableId: 'tbl-15', status: 'confirmed', notes: 'Birthday dinner', createdAt: now - dayMs },
    { id: 'res-4', number: 'RES-2026-00004', customerName: customers[8].name, phone: customers[8].phone, date: addDaysISO(2), time: '13:00', guests: 3, tableId: null, status: 'pending', notes: '', createdAt: now - 3600000 },
    { id: 'res-5', number: 'RES-2026-00005', customerName: customers[10].name, phone: customers[10].phone, date: addDaysISO(-1), time: '19:30', guests: 2, tableId: 'tbl-4', status: 'completed', notes: '', createdAt: now - 3 * dayMs }
  ];
  const t5 = tables.find(t => t.id === 'tbl-5')!; t5.status = 'reserved';

  const expenses: Expense[] = [];
  const expCats = ['Rent', 'Utilities', 'Marketing', 'Supplies', 'Maintenance'];
  for (let m = 2; m >= 0; m--) {
    const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() - m);
    const ymd = base.getFullYear() + '-' + pad2(base.getMonth() + 1) + '-';
    expenses.push({ id: uid(), title: 'Monthly Rent', category: 'Rent', amount: 4200, date: ymd + '01', method: 'Bank Transfer', notes: 'Downtown location', createdBy: 'Sofia Rossi', createdAt: base.getTime() });
    expenses.push({ id: uid(), title: 'Electricity & Water', category: 'Utilities', amount: round2(520 + r() * 240), date: ymd + '05', method: 'Bank Transfer', notes: '', createdBy: 'Daniel Kim', createdAt: base.getTime() + 4 * dayMs });
    expenses.push({ id: uid(), title: 'Staff Salaries', category: 'Salaries', amount: 12500, date: ymd + '28', method: 'Bank Transfer', notes: '', createdBy: 'Sofia Rossi', createdAt: base.getTime() + 27 * dayMs });
    expenses.push({ id: uid(), title: 'Social Media Ads', category: 'Marketing', amount: round2(250 + r() * 450), date: ymd + pad2(ri(8, 20)), method: 'Card', notes: '', createdBy: 'Daniel Kim', createdAt: base.getTime() + 10 * dayMs });
    if (r() < 0.8) expenses.push({ id: uid(), title: 'Kitchen Supplies', category: expCats[3], amount: round2(120 + r() * 260), date: ymd + pad2(ri(3, 26)), method: 'Cash', notes: '', createdBy: 'Priya Patel', createdAt: base.getTime() + 12 * dayMs });
  }
  function pad2(n: number): string { return n < 10 ? '0' + n : String(n); }

  const movements: StockMovement[] = [
    { id: uid(), ingredientId: 'ing-chicken', qty: 20, type: 'purchase', reason: 'PO-2026-00001 received', user: 'Priya Patel', date: now - 6 * dayMs },
    { id: uid(), ingredientId: 'ing-beef', qty: 60, type: 'purchase', reason: 'PO-2026-00001 received', user: 'Priya Patel', date: now - 6 * dayMs },
    { id: uid(), ingredientId: 'ing-lettuce', qty: -1.2, type: 'waste', reason: 'Spoilage', user: 'Marco Bianchi', date: now - 2 * dayMs },
    { id: uid(), ingredientId: 'ing-mozz', qty: -0.5, type: 'adjustment', reason: 'Stock count correction', user: 'Priya Patel', date: now - dayMs },
    { id: uid(), ingredientId: 'ing-dough', qty: 30, type: 'purchase', reason: 'PO-2026-00001 received', user: 'Priya Patel', date: now - 6 * dayMs }
  ];

  const purchaseOrders: PurchaseOrder[] = [
    { id: 'po-1', number: 'PO-2026-00001', supplierId: 'sup-1', date: now - 7 * dayMs, expected: addDaysISO(-6), status: 'received', lines: [ { ingredientId: 'ing-chicken', qty: 20, cost: 7.2 }, { ingredientId: 'ing-beef', qty: 60, cost: 2.1 }, { ingredientId: 'ing-lettuce', qty: 8, cost: 2.4 } ], notes: 'Weekly fresh delivery' },
    { id: 'po-2', number: 'PO-2026-00002', supplierId: 'sup-3', date: now - dayMs, expected: addDaysISO(1), status: 'ordered', lines: [ { ingredientId: 'ing-salmon', qty: 12, cost: 12.5 }, { ingredientId: 'ing-chicken', qty: 10, cost: 7.1 } ], notes: '' },
    { id: 'po-3', number: 'PO-2026-00003', supplierId: 'sup-4', date: now - 3600000, expected: addDaysISO(3), status: 'draft', lines: [ { ingredientId: 'ing-choc', qty: 6, cost: 8.5 }, { ingredientId: 'ing-bun', qty: 100, cost: 0.42 } ], notes: 'Chocolate is below minimum' }
  ];

  const discounts: Discount[] = [
    { id: 'dis-1', name: 'Welcome 10%', code: 'WELCOME10', type: 'percent', value: 10, minOrder: 20, active: true },
    { id: 'dis-2', name: '$5 off', code: 'SAVE5', type: 'fixed', value: 5, minOrder: 30, active: true },
    { id: 'dis-3', name: 'Weekend Treat', code: 'WEEKEND15', type: 'percent', value: 15, minOrder: 50, active: false }
  ];

  const notifications: AppNotification[] = [
    { id: uid(), title: 'Low stock: Chocolate', body: 'Chocolate is below minimum (2 kg left, min 3 kg).', kind: 'inventory', read: false, date: now - 20 * 60000 },
    { id: uid(), title: 'New order ' + live1.number, body: live1.items.length + ' items - dine-in Table T3', kind: 'order', read: false, date: live1.createdAt },
    { id: uid(), title: 'Reservation tonight 19:00', body: customers[0].name + ' - party of 4 (Table T5)', kind: 'reservation', read: false, date: now - 2 * 3600000 },
    { id: uid(), title: 'PO-2026-00001 received', body: 'Fresh Foods Ltd delivery checked in by Priya Patel', kind: 'inventory', read: true, date: now - 6 * dayMs },
    { id: uid(), title: 'Order delayed', body: 'Ticket over 25 minutes in kitchen yesterday evening', kind: 'order', read: true, date: now - dayMs }
  ];

  const auditLogs: AuditLog[] = [
    { id: uid(), user: 'Priya Patel', action: 'Adjusted stock for Mozzarella (-0.5 kg)', module: 'inventory', date: now - dayMs },
    { id: uid(), user: 'Daniel Kim', action: 'Updated discount WELCOME10', module: 'discounts', date: now - 2 * dayMs },
    { id: uid(), user: 'Sofia Rossi', action: 'Received PO-2026-00001', module: 'purchase-orders', date: now - 6 * dayMs }
  ];

  return {
    users, branches, categories, items, modifiers, recipes, tables, customers, employees, shifts,
    ingredients, suppliers, purchaseOrders, movements, orders, reservations, expenses, notifications,
    discounts, loyaltyTxs, auditLogs,
    settings: {
      restaurantName: 'DineFlow Downtown', address: '12 Harbor Street, Springfield', phone: '+1 555 010 2030', currency: '$',
      taxRate: TAX, serviceRate: SVC, deliveryFee: DELFEE, orderPrefix: 'ORD',
      lowStockAlerts: true, reservationReminders: true, orderAlerts: true,
      kitchenWarnMin: 15, kitchenUrgentMin: 30, loyaltyEarnPer: 10, loyaltyRedeemValue: 5
    },
    counters: { order: orderSeq, po: 3, res: 5, inv: invSeq }
  };
}

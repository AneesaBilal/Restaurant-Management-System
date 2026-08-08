import { getDB, mutate, resetDB } from '../lib/db';
import { uid } from '../lib/utils';
import { AppNotification, AppSettings, Customer, DB, Employee, Expense, Ingredient, MenuItem, Order, Reservation, Supplier } from '../types';

export const systemService = {
  saveSettings(s: AppSettings): void { mutate(db => { db.settings = s; }); },
  saveExpense(e: Expense): void { mutate(db => { const i = db.expenses.findIndex(x => x.id === e.id); if (i >= 0) db.expenses[i] = e; else db.expenses.unshift(e); }); },
  deleteExpense(id: string): void { mutate(db => { db.expenses = db.expenses.filter(e => e.id !== id); }); },
  markRead(id: string): void { mutate(db => { const n = db.notifications.find(x => x.id === id); if (n) n.read = true; }); },
  markAllRead(): void { mutate(db => { db.notifications.forEach(n => { n.read = true; }); }); },
  deleteNotification(id: string): void { mutate(db => { db.notifications = db.notifications.filter(n => n.id !== id); }); },
  notify(title: string, body: string, kind: string): void {
    mutate(db => { db.notifications.unshift({ id: uid(), title, body, kind, read: false, date: Date.now() }); });
  },
  resetData(): void { resetDB(); },
  globalSearch(db: DB, q: string) {
    const query = q.trim().toLowerCase();
    const empty = { customers: [] as Customer[], orders: [] as Order[], items: [] as MenuItem[], ingredients: [] as Ingredient[], suppliers: [] as Supplier[], employees: [] as Employee[], reservations: [] as Reservation[] };
    if (query.length < 2) return empty;
    const has = (s: string | null | undefined) => (s || '').toLowerCase().indexOf(query) >= 0;
    return {
      customers: db.customers.filter(c => has(c.name) || has(c.phone) || has(c.email)).slice(0, 4),
      orders: db.orders.filter(o => has(o.number)).slice(0, 4),
      items: db.items.filter(i => has(i.name) || has(i.sku)).slice(0, 4),
      ingredients: db.ingredients.filter(i => has(i.name)).slice(0, 4),
      suppliers: db.suppliers.filter(s => has(s.name)).slice(0, 4),
      employees: db.employees.filter(e => has(e.name) || has(e.code)).slice(0, 4),
      reservations: db.reservations.filter(rv => has(rv.customerName) || has(rv.number)).slice(0, 4)
    };
  },
  unreadCount(): number { return getDB().notifications.filter(n => !n.read).length; }
};

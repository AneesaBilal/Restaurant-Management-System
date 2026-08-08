import { pad, round2, startOfDay } from '../lib/utils';
import { DB, Order, PayMethod } from '../types';

const DONE = ['completed', 'delivered'];

export const reportsService = {
  paidOrders(db: DB, from?: number, to?: number): Order[] {
    return db.orders.filter(o => {
      if (!o.paid || DONE.indexOf(o.status) < 0) return false;
      const t = o.completedAt || o.createdAt;
      if (from !== undefined && t < from) return false;
      if (to !== undefined && t > to) return false;
      return true;
    });
  },
  salesSummary(orders: Order[]) {
    const gross = round2(orders.reduce((s, o) => s + o.subtotal, 0));
    const discounts = round2(orders.reduce((s, o) => s + o.discount, 0));
    const tax = round2(orders.reduce((s, o) => s + o.tax, 0));
    const net = round2(orders.reduce((s, o) => s + o.total, 0));
    const count = orders.length;
    return { gross, discounts, tax, net, count, aov: count ? round2(net / count) : 0 };
  },
  byCategory(db: DB, orders: Order[]) {
    const map = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const o of orders) for (const it of o.items) {
      const mi = db.items.find(x => x.id === it.menuItemId);
      const cat = mi ? db.categories.find(c => c.id === mi.categoryId) : null;
      const key = cat ? cat.name : 'Other';
      const cur = map.get(key) || { name: key, qty: 0, revenue: 0 };
      cur.qty += it.qty;
      cur.revenue = round2(cur.revenue + it.price * it.qty);
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  },
  topItems(db: DB, orders: Order[], limit = 8) {
    const map = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const o of orders) for (const it of o.items) {
      const cur = map.get(it.name) || { name: it.name, qty: 0, revenue: 0 };
      cur.qty += it.qty;
      cur.revenue = round2(cur.revenue + it.price * it.qty);
      map.set(it.name, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty).slice(0, limit);
  },
  paymentBreakdown(orders: Order[]) {
    const map: Record<PayMethod, number> = { cash: 0, card: 0, bank: 0, online: 0 };
    for (const o of orders) for (const p of o.payments) map[p.method] = round2(map[p.method] + p.amount);
    return map;
  },
  dailySeries(orders: Order[], days: number) {
    const out: Array<{ label: string; value: number }> = [];
    const today0 = startOfDay(Date.now());
    for (let d = days - 1; d >= 0; d--) {
      const s = today0 - d * 86400000;
      const e = s + 86400000;
      const rev = orders.filter(o => { const t = o.completedAt || o.createdAt; return t >= s && t < e; }).reduce((sum, o) => sum + o.total, 0);
      const dt = new Date(s);
      out.push({ label: dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), value: round2(rev) });
    }
    return out;
  },
  ordersPerDay(db: DB, days: number) {
    const out: Array<{ label: string; value: number }> = [];
    const today0 = startOfDay(Date.now());
    for (let d = days - 1; d >= 0; d--) {
      const s = today0 - d * 86400000;
      const e = s + 86400000;
      out.push({ label: new Date(s).toLocaleDateString(undefined, { weekday: 'short' }), value: db.orders.filter(o => o.createdAt >= s && o.createdAt < e).length });
    }
    return out;
  },
  monthlySeries(orders: Order[], months: number) {
    const out: Array<{ label: string; value: number }> = [];
    const now = new Date();
    for (let m = months - 1; m >= 0; m--) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const next = new Date(now.getFullYear(), now.getMonth() - m + 1, 1);
      const rev = orders.filter(o => { const t = o.completedAt || o.createdAt; return t >= d.getTime() && t < next.getTime(); }).reduce((s, o) => s + o.total, 0);
      out.push({ label: d.toLocaleDateString(undefined, { month: 'short' }), value: round2(rev) });
    }
    return out;
  },
  hourly(orders: Order[]) {
    const buckets = new Array(24).fill(0) as number[];
    for (const o of orders) buckets[new Date(o.createdAt).getHours()] += 1;
    const out: Array<{ label: string; value: number }> = [];
    for (let h = 8; h <= 23; h++) out.push({ label: pad(h, 2) + ':00', value: buckets[h] });
    return out;
  },
  ordersByStatus(db: DB) {
    const active = db.orders.filter(o => o.status !== 'completed' && o.status !== 'cancelled' && o.status !== 'delivered');
    const counts: Record<string, number> = { confirmed: 0, preparing: 0, ready: 0, served: 0, 'out-for-delivery': 0 };
    for (const o of active) counts[o.status] = (counts[o.status] || 0) + 1;
    return counts;
  }
};

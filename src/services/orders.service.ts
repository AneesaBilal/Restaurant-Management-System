import { mutate } from '../lib/db';
import { computeTotals, pad, round2, money, uid } from '../lib/utils';
import { DB, Discount, Order, OrderItem, OrderStatus, OrderType, Payment, DeliveryInfo } from '../types';

export interface NewOrderInput {
  type: OrderType; items: OrderItem[]; tableId: string | null; customerId: string | null;
  waiterId: string | null; notes: string; discountCode: string | null; delivery: DeliveryInfo | null;
  status: OrderStatus; branchId: string;
}

function padN(n: number): string { return pad(n, 5); }
function nextOrderNumber(db: DB): string { db.counters.order += 1; return db.settings.orderPrefix + '-2026-' + padN(db.counters.order); }
function nextInvoice(db: DB): string { db.counters.inv += 1; return 'INV-2026-' + padN(db.counters.inv); }

function notify(db: DB, title: string, body: string, kind: string): void {
  db.notifications.unshift({ id: uid(), title, body, kind, read: false, date: Date.now() });
}
function audit(db: DB, user: string, action: string, module: string): void {
  db.auditLogs.unshift({ id: uid(), user, action, module, date: Date.now() });
  if (db.auditLogs.length > 400) db.auditLogs.pop();
}
function releaseTable(db: DB, o: Order): void {
  if (!o.tableId) return;
  const t = db.tables.find(x => x.id === o.tableId);
  if (t && t.orderId === o.id) { t.status = 'available'; t.orderId = null; t.since = null; }
}
function deductInventory(db: DB, o: Order): void {
  for (const item of o.items) {
    const recipe = db.recipes.find(rc => rc.menuItemId === item.menuItemId);
    if (!recipe) continue;
    for (const line of recipe.lines) {
      const ing = db.ingredients.find(x => x.id === line.ingredientId);
      if (!ing) continue;
      const used = round2(line.qty * item.qty);
      const before = ing.stock;
      ing.stock = Math.max(0, round2(ing.stock - used));
      db.movements.unshift({ id: uid(), ingredientId: ing.id, qty: -used, type: 'sale', reason: 'Order ' + o.number, user: 'POS', date: Date.now() });
      if (db.settings.lowStockAlerts && before > ing.min && ing.stock <= ing.min) {
        notify(db, 'Low stock: ' + ing.name, ing.stock + ' ' + ing.unit + ' left (minimum ' + ing.min + ' ' + ing.unit + ').', 'inventory');
      }
    }
  }
}
function awardLoyalty(db: DB, o: Order): void {
  if (!o.customerId) return;
  const c = db.customers.find(x => x.id === o.customerId);
  if (!c) return;
  c.totalSpent = round2(c.totalSpent + o.total);
  c.orderCount += 1;
  c.lastOrder = o.completedAt || Date.now();
  const pts = Math.floor(o.total / db.settings.loyaltyEarnPer);
  if (pts > 0) {
    c.loyalty += pts;
    db.loyaltyTxs.unshift({ id: uid(), customerId: c.id, delta: pts, reason: 'Order ' + o.number, date: Date.now() });
  }
}
function finalizeOrder(db: DB, o: Order): void {
  o.status = 'completed';
  o.completedAt = o.completedAt || Date.now();
  deductInventory(db, o);
  awardLoyalty(db, o);
  releaseTable(db, o);
  notify(db, 'Payment received - ' + o.number, money(o.total, db.settings.currency) + ' - ' + o.type, 'payment');
}

export const ordersService = {
  createOrder(input: NewOrderInput): Order {
    return mutate(db => {
      const s = db.settings;
      let disc: Discount | null = null;
      if (input.discountCode) {
        disc = db.discounts.find(d => d.active && d.code.toLowerCase() === (input.discountCode || '').toLowerCase()) || null;
      }
      const totals = computeTotals(input.items, disc, s, input.type);
      const order: Order = {
        id: uid(), number: nextOrderNumber(db), type: input.type, status: input.status, items: input.items,
        tableId: input.tableId, customerId: input.customerId, waiterId: input.waiterId, notes: input.notes,
        subtotal: totals.subtotal, discount: totals.discount, discountCode: disc && totals.discount > 0 ? disc.code : null,
        tax: totals.tax, serviceCharge: totals.serviceCharge, deliveryFee: totals.deliveryFee, tip: 0, total: totals.total,
        payments: [], paid: false, invoiceNo: null, createdAt: Date.now(), completedAt: null, delivery: input.delivery, branchId: input.branchId
      };
      db.orders.unshift(order);
      if (input.tableId && input.status !== 'draft') {
        const t = db.tables.find(x => x.id === input.tableId);
        if (t) { t.status = 'occupied'; t.orderId = order.id; t.since = Date.now(); }
      }
      if (input.status !== 'draft' && s.orderAlerts) notify(db, 'New order ' + order.number, order.items.length + ' items - ' + order.type, 'order');
      audit(db, 'System', 'Created order ' + order.number, 'orders');
      return order;
    });
  },
  setStatus(id: string, status: OrderStatus, byUser: string): void {
    mutate(db => {
      const o = db.orders.find(x => x.id === id);
      if (!o) return;
      o.status = status;
      if (status === 'completed' && !o.completedAt) o.completedAt = Date.now();
      if (status === 'cancelled') releaseTable(db, o);
      audit(db, byUser, 'Order ' + o.number + ' -> ' + status, 'orders');
    });
  },
  cancelOrder(id: string, reason: string, byUser: string): void {
    mutate(db => {
      const o = db.orders.find(x => x.id === id);
      if (!o) return;
      o.status = 'cancelled';
      if (reason) o.notes = (o.notes ? o.notes + ' | ' : '') + 'Cancelled: ' + reason;
      releaseTable(db, o);
      notify(db, 'Order cancelled - ' + o.number, reason || 'No reason given', 'order');
      audit(db, byUser, 'Cancelled order ' + o.number, 'orders');
    });
  },
  payOrder(id: string, payments: Payment[], tip: number): Order | null {
    return mutate(db => {
      const o = db.orders.find(x => x.id === id);
      if (!o) return null;
      o.payments = payments;
      o.tip = tip;
      o.total = round2(o.subtotal - o.discount + o.serviceCharge + o.tax + o.deliveryFee + tip);
      o.paid = true;
      o.invoiceNo = nextInvoice(db);
      if (o.type === 'delivery') {
        o.status = 'out-for-delivery';
        notify(db, 'Payment received - ' + o.number, 'Order is out for delivery', 'payment');
      } else {
        finalizeOrder(db, o);
      }
      audit(db, 'Cashier', 'Payment recorded for ' + o.number + ' (' + money(o.total, db.settings.currency) + ')', 'payments');
      return o;
    });
  },
  markDelivered(id: string): void {
    mutate(db => {
      const o = db.orders.find(x => x.id === id);
      if (!o) return;
      o.status = 'delivered';
      finalizeOrder(db, o);
      o.status = 'delivered';
      audit(db, 'System', 'Order ' + o.number + ' delivered', 'orders');
    });
  },
  updateTable(id: string, tableId: string | null): void {
    mutate(db => {
      const o = db.orders.find(x => x.id === id);
      if (!o) return;
      releaseTable(db, o);
      o.tableId = tableId;
      if (tableId) { const t = db.tables.find(x => x.id === tableId); if (t) { t.status = 'occupied'; t.orderId = o.id; t.since = o.createdAt; } }
    });
  }
};

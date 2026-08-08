import { mutate } from '../lib/db';
import { pad, round2, uid } from '../lib/utils';
import { DB, Ingredient, MovementType, PurchaseOrder, Supplier } from '../types';

function notify(db: DB, title: string, body: string, kind: string): void {
  db.notifications.unshift({ id: uid(), title, body, kind, read: false, date: Date.now() });
}

export const inventoryService = {
  saveIngredient(ing: Ingredient): void {
    mutate(db => { const i = db.ingredients.findIndex(x => x.id === ing.id); if (i >= 0) db.ingredients[i] = ing; else db.ingredients.push(ing); });
  },
  deleteIngredient(id: string): void {
    mutate(db => { db.ingredients = db.ingredients.filter(x => x.id !== id); });
  },
  adjustStock(ingredientId: string, delta: number, type: MovementType, reason: string, user: string): void {
    mutate(db => {
      const ing = db.ingredients.find(x => x.id === ingredientId);
      if (!ing) return;
      ing.stock = Math.max(0, round2(ing.stock + delta));
      db.movements.unshift({ id: uid(), ingredientId, qty: delta, type, reason, user, date: Date.now() });
      if (db.settings.lowStockAlerts && ing.stock <= ing.min) {
        notify(db, 'Low stock: ' + ing.name, ing.stock + ' ' + ing.unit + ' left (minimum ' + ing.min + ').', 'inventory');
      }
    });
  },
  saveSupplier(s: Supplier): void {
    mutate(db => { const i = db.suppliers.findIndex(x => x.id === s.id); if (i >= 0) db.suppliers[i] = s; else db.suppliers.push(s); });
  },
  deleteSupplier(id: string): void { mutate(db => { db.suppliers = db.suppliers.filter(s => s.id !== id); }); },
  savePO(po: PurchaseOrder): void {
    mutate(db => {
      if (!po.number) { db.counters.po += 1; po.number = 'PO-2026-' + pad(db.counters.po, 5); }
      const i = db.purchaseOrders.findIndex(x => x.id === po.id);
      if (i >= 0) db.purchaseOrders[i] = po; else db.purchaseOrders.unshift(po);
    });
  },
  deletePO(id: string): void { mutate(db => { db.purchaseOrders = db.purchaseOrders.filter(p => p.id !== id); }); },
  receivePO(id: string, user: string): void {
    mutate(db => {
      const po = db.purchaseOrders.find(x => x.id === id);
      if (!po || po.status === 'received' || po.status === 'cancelled') return;
      po.status = 'received';
      for (const line of po.lines) {
        const ing = db.ingredients.find(x => x.id === line.ingredientId);
        if (!ing) continue;
        ing.stock = round2(ing.stock + line.qty);
        ing.cost = line.cost;
        db.movements.unshift({ id: uid(), ingredientId: ing.id, qty: line.qty, type: 'purchase', reason: po.number + ' received', user, date: Date.now() });
      }
      notify(db, po.number + ' received', 'Stock updated from ' + (db.suppliers.find(s => s.id === po.supplierId)?.name || 'supplier'), 'inventory');
    });
  },
  cancelPO(id: string): void { mutate(db => { const po = db.purchaseOrders.find(x => x.id === id); if (po) po.status = 'cancelled'; }); }
};

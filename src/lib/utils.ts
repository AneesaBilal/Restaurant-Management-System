import { Discount, Ingredient, OrderItem, OrderType } from '../types';

export const NL = String.fromCharCode(10);

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
export function round2(n: number): number { return Math.round(n * 100) / 100; }
export function money(n: number, cur?: string): string { return (cur || '$') + n.toFixed(2); }
export function pad(n: number, len: number): string { let s = String(n); while (s.length < len) s = '0' + s; return s; }
export function uid(): string { return 'id-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }
export function fmtDate(ts: number): string { return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); }
export function fmtTime(ts: number): string { return new Date(ts).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }); }
export function fmtDateTime(ts: number): string { return fmtDate(ts) + ' ' + fmtTime(ts); }
export function minutesSince(ts: number): number { return Math.max(0, Math.floor((Date.now() - ts) / 60000)); }
export function timeAgo(ts: number): string {
  const m = minutesSince(ts);
  if (m < 1) return 'just now';
  if (m < 60) return m + 'm ago';
  const h = Math.floor(m / 60);
  if (h < 24) return h + 'h ago';
  return Math.floor(h / 24) + 'd ago';
}
export function startOfDay(ts: number): number { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
export function todayISO(): string { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2); }
export function addDaysISO(days: number): string { const d = new Date(Date.now() + days * 86400000); return d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2); }
export function initials(name: string): string { return name.split(' ').map(p => p.charAt(0)).slice(0, 2).join('').toUpperCase(); }
export function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 18) return 'Good Afternoon';
  return 'Good Evening';
}
export function downloadCSV(filename: string, rows: Array<Array<string | number>>): void {
  const text = rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join(NL);
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
export function computeTotals(items: OrderItem[], discount: Discount | null, s: { taxRate: number; serviceRate: number; deliveryFee: number }, type: OrderType = 'dine-in', tip: number = 0) {
  const subtotal = round2(items.reduce((sum, i) => sum + (i.price + i.mods.reduce((m, x) => m + x.price, 0)) * i.qty, 0));
  let disc = 0;
  if (discount && subtotal >= discount.minOrder) {
    disc = discount.type === 'percent' ? round2(subtotal * discount.value / 100) : Math.min(discount.value, subtotal);
  }
  const base = round2(subtotal - disc);
  const serviceCharge = round2(base * s.serviceRate);
  const tax = round2((base + serviceCharge) * s.taxRate);
  const deliveryFee = type === 'delivery' ? s.deliveryFee : 0;
  const total = round2(base + serviceCharge + tax + deliveryFee + tip);
  return { subtotal, discount: disc, serviceCharge, tax, deliveryFee, tip, total };
}
export function ingredientStatus(ing: Ingredient): 'in' | 'low' | 'out' | 'expired' {
  if (ing.expiry && ing.expiry < todayISO()) return 'expired';
  if (ing.stock <= 0) return 'out';
  if (ing.stock <= ing.min) return 'low';
  return 'in';
}
export function orderIsActive(status: string): boolean {
  return ['draft', 'confirmed', 'preparing', 'ready', 'served', 'out-for-delivery'].indexOf(status) >= 0;
}

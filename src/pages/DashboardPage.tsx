import React, { useMemo, useState } from 'react';
import { AlertTriangle, Armchair, CalendarDays, Clock, DollarSign, Receipt, TrendingUp, Users } from 'lucide-react';
import { useApp } from '../stores/AppContext';
import { useDB } from '../hooks/useDB';
import { Card, StatCard, StatusBadge } from '../components/ui';
import { BarChart, Donut, LineChart } from '../components/common/Charts';
import { reportsService } from '../services/reports.service';
import { fmtTime, greeting, ingredientStatus, money, startOfDay } from '../lib/utils';
import { Order } from '../types';

const RANGES = [ { key: 'today', label: 'Today' }, { key: '7d', label: '7 Days' }, { key: '30d', label: '30 Days' }, { key: '12m', label: '12 Months' } ];
const STATUS_COLORS: Array<{ key: string; label: string; color: string }> = [
  { key: 'completed', label: 'Completed', color: '#10b981' },
  { key: 'confirmed', label: 'Pending', color: '#0ea5e9' },
  { key: 'preparing', label: 'Preparing', color: '#8b5cf6' },
  { key: 'ready', label: 'Ready', color: '#f59e0b' },
  { key: 'cancelled', label: 'Cancelled', color: '#ef4444' }
];

export default function DashboardPage() {
  const db = useDB();
  const { user } = useApp();
  const [range, setRange] = useState('7d');
  const s = db.settings;

  const today0 = startOfDay(Date.now());
  const yesterday0 = today0 - 86400000;

  const stats = useMemo(() => {
    const paidToday = db.orders.filter(o => o.paid && (o.completedAt || o.createdAt) >= today0);
    const paidYesterday = db.orders.filter(o => o.paid && (o.completedAt || o.createdAt) >= yesterday0 && (o.completedAt || o.createdAt) < today0);
    const revenue = paidToday.reduce((a, o) => a + o.total, 0);
    const revenuePrev = paidYesterday.reduce((a, o) => a + o.total, 0);
    const ordersToday = db.orders.filter(o => o.createdAt >= today0 && o.status !== 'cancelled').length;
    const ordersPrev = db.orders.filter(o => o.createdAt >= yesterday0 && o.createdAt < today0 && o.status !== 'cancelled').length;
    const aov = paidToday.length ? revenue / paidToday.length : 0;
    const aovPrev = paidYesterday.length ? revenuePrev / paidYesterday.length : 0;
    const pct = (cur: number, prev: number) => (prev > 0 ? ((cur - prev) / prev) * 100 : cur > 0 ? 100 : 0);
    return {
      revenue, revenueDelta: pct(revenue, revenuePrev),
      ordersToday, ordersDelta: pct(ordersToday, ordersPrev),
      aov, aovDelta: pct(aov, aovPrev),
      activeTables: db.tables.filter(t => t.status === 'occupied').length,
      pending: db.orders.filter(o => ['confirmed', 'preparing', 'ready'].indexOf(o.status) >= 0).length,
      lowStock: db.ingredients.filter(i => ingredientStatus(i) !== 'in').length,
      reservationsToday: db.reservations.filter(rv => rv.date === isoToday() && rv.status !== 'cancelled' && rv.status !== 'no_show').length,
      customers: db.customers.length
    };
  }, [db, today0, yesterday0]);

  function isoToday(): string { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  const series = useMemo(() => {
    const paid = reportsService.paidOrders(db);
    if (range === 'today') {
      const hours: Array<{ label: string; value: number }> = [];
      for (let h = 8; h <= 23; h++) {
        const s0 = today0 + h * 3600000;
        hours.push({ label: String(h) + ':00', value: paid.filter(o => { const t = o.completedAt || o.createdAt; return t >= s0 && t < s0 + 3600000; }).reduce((a, o) => a + o.total, 0) });
      }
      return hours;
    }
    if (range === '12m') return reportsService.monthlySeries(paid, 12);
    return reportsService.dailySeries(paid, range === '30d' ? 30 : 7);
  }, [db, range, today0]);

  const statusMix = useMemo(() => {
    const recent = db.orders.filter(o => o.createdAt >= Date.now() - 7 * 86400000);
    return STATUS_COLORS.map(sc => ({ label: sc.label, value: recent.filter(o => o.status === sc.key).length, color: sc.color })).filter(x => x.value > 0);
  }, [db]);

  const catSales = useMemo(() => reportsService.byCategory(db, reportsService.paidOrders(db, Date.now() - 30 * 86400000)).slice(0, 6), [db]);
  const popular = useMemo(() => reportsService.topItems(db, reportsService.paidOrders(db, Date.now() - 30 * 86400000), 5), [db]);
  const popularMax = Math.max(1, ...popular.map(p => p.qty));
  const recent = db.orders.slice(0, 8);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{greeting()}, {user ? user.name.split(' ')[0] : 'Admin'} 👋</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Here&apos;s what&apos;s happening at your restaurant today.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<DollarSign className="h-5 w-5" />} label="Today's Revenue" value={money(stats.revenue, s.currency)} delta={stats.revenueDelta} deltaLabel="vs yesterday" tone="amber" />
        <StatCard icon={<Receipt className="h-5 w-5" />} label="Today's Orders" value={String(stats.ordersToday)} delta={stats.ordersDelta} deltaLabel="vs yesterday" tone="sky" />
        <StatCard icon={<TrendingUp className="h-5 w-5" />} label="Avg Order Value" value={money(stats.aov, s.currency)} delta={stats.aovDelta} deltaLabel="vs yesterday" tone="violet" />
        <StatCard icon={<Armchair className="h-5 w-5" />} label="Active Tables" value={stats.activeTables + ' / ' + db.tables.length} tone="green" />
        <StatCard icon={<Clock className="h-5 w-5" />} label="Pending Orders" value={String(stats.pending)} tone="orange" />
        <StatCard icon={<AlertTriangle className="h-5 w-5" />} label="Low Stock Items" value={String(stats.lowStock)} tone="red" />
        <StatCard icon={<CalendarDays className="h-5 w-5" />} label="Reservations Today" value={String(stats.reservationsToday)} tone="teal" />
        <StatCard icon={<Users className="h-5 w-5" />} label="Customer Count" value={String(stats.customers)} tone="rose" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Revenue Overview" action={
          <div className="flex gap-1 rounded-lg bg-stone-100 p-1 dark:bg-slate-800">
            {RANGES.map(rg => (
              <button key={rg.key} onClick={() => setRange(rg.key)} className={'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ' + (range === rg.key ? 'bg-white text-amber-700 shadow-sm dark:bg-slate-700 dark:text-amber-300' : 'text-slate-500 dark:text-slate-400')}>{rg.label}</button>
            ))}
          </div>
        }>
          <LineChart data={series} height={230} />
        </Card>
        <Card title="Orders - Last 7 Days">
          {statusMix.length ? <Donut data={statusMix} centerLabel={String(statusMix.reduce((a, x) => a + x.value, 0)) + ' orders'} /> : <p className="py-8 text-center text-sm text-slate-400">No orders this week.</p>}
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card title="Sales by Category (30 days)">
          <BarChart data={catSales.map(c => ({ label: c.name, value: c.revenue }))} format={v => money(v, s.currency)} />
        </Card>
        <Card title="Popular Menu Items (30 days)">
          <ul className="space-y-3">
            {popular.map(p => (
              <li key={p.name}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700 dark:text-slate-200">{p.name}</span>
                  <span className="text-xs text-slate-400">{p.qty} orders - {money(p.revenue, s.currency)}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className="h-full rounded-full bg-amber-500" style={{ width: Math.round((p.qty / popularMax) * 100) + '%' }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Recent Orders" padded={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800">
                  <th className="px-4 py-2.5 font-semibold">Order</th><th className="px-2 py-2.5 font-semibold">Type</th><th className="px-2 py-2.5 font-semibold">Total</th><th className="px-2 py-2.5 font-semibold">Status</th><th className="px-4 py-2.5 text-right font-semibold">Time</th>
                </tr>
              </thead>
              <tbody>
                {recent.map(o => (
                  <tr key={o.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800/70">
                    <td className="px-4 py-2.5 font-semibold text-slate-700 dark:text-slate-200">{o.number}</td>
                    <td className="px-2 py-2.5 capitalize text-slate-500 dark:text-slate-400">{o.type}</td>
                    <td className="px-2 py-2.5 font-medium">{money(o.total, s.currency)}</td>
                    <td className="px-2 py-2.5"><StatusBadge kind="order" value={o.status} /></td>
                    <td className="px-4 py-2.5 text-right text-xs text-slate-400">{fmtTime(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}

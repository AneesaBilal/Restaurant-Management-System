import React, { useMemo } from 'react';
import { Activity, TrendingUp } from 'lucide-react';
import { useDB } from '../hooks/useDB';
import { Card, PageHeader, StatCard } from '../components/ui';
import { BarChart, Donut, LineChart } from '../components/common/Charts';
import { reportsService } from '../services/reports.service';
import { money, round2, startOfDay } from '../lib/utils';

export default function AnalyticsPage() {
  const db = useDB();
  const cur = db.settings.currency;
  const paid = useMemo(() => reportsService.paidOrders(db), [db]);
  const last30 = useMemo(() => reportsService.paidOrders(db, Date.now() - 30 * 86400000), [db]);
  const revenue30 = last30.reduce((a, o) => a + o.total, 0);
  const cogs30 = useMemo(() => last30.reduce((a, o) => a + o.items.reduce((x, it) => { const mi = db.items.find(m => m.id === it.menuItemId); return x + (mi ? mi.cost : 0) * it.qty; }, 0), 0), [db, last30]);
  const monthPrefix = new Date().toISOString().slice(0, 7);
  const expensesMonth = db.expenses.filter(e => e.date.startsWith(monthPrefix)).reduce((a, e) => a + e.amount, 0);
  const profit = round2(revenue30 - cogs30 - expensesMonth);
  const utilization = db.tables.length ? Math.round((db.tables.filter(t => t.status === 'occupied').length / db.tables.length) * 100) : 0;
  const top = reportsService.topItems(db, last30, 6);
  const cats = reportsService.byCategory(db, last30);
  const pays = reportsService.paymentBreakdown(last30);

  return (
    <div>
      <PageHeader title="Analytics" subtitle="Deep insight into revenue, customers and operations." />
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={<TrendingUp className="h-5 w-5" />} label="Revenue (30 days)" value={money(revenue30, cur)} tone="amber" />
        <StatCard icon={<Activity className="h-5 w-5" />} label="Orders (30 days)" value={String(last30.length)} tone="sky" />
        <StatCard icon={<Activity className="h-5 w-5" />} label="Est. Profit (30 days)" value={money(profit, cur)} tone={profit >= 0 ? 'green' : 'red'} />
        <StatCard icon={<Activity className="h-5 w-5" />} label="Table Utilization (now)" value={utilization + '%'} tone="violet" />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title="Revenue Trend - 30 Days"><LineChart data={reportsService.dailySeries(paid, 30)} /></Card>
        <Card title="Orders per Day - 14 Days"><BarChart data={reportsService.ordersPerDay(db, 14)} /></Card>
        <Card title="Peak Ordering Hours"><BarChart data={reportsService.hourly(db.orders)} color="bg-sky-500" /></Card>
        <Card title="Sales by Category (30 days)">
          <Donut data={cats.map((c, i) => ({ label: c.name, value: c.revenue, color: ['#d97706', '#0ea5e9', '#8b5cf6', '#10b981', '#ef4444', '#f43f5e'][i % 6] }))} format={v => money(v, cur)} />
        </Card>
        <Card title="Payment Breakdown (30 days)">
          <Donut data={[
            { label: 'Cash', value: pays.cash, color: '#10b981' },
            { label: 'Card', value: pays.card, color: '#0ea5e9' },
            { label: 'Bank', value: pays.bank, color: '#8b5cf6' },
            { label: 'Online', value: pays.online, color: '#f59e0b' }
          ].filter(x => x.value > 0)} format={v => money(v, cur)} />
        </Card>
        <Card title="Top Products (30 days)">
          <ul className="space-y-2.5">
            {top.map((t, i) => (
              <li key={t.name} className="flex items-center gap-3 text-sm">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">{i + 1}</span>
                <span className="flex-1 font-medium">{t.name}</span>
                <span className="text-slate-400">{t.qty} sold</span>
                <span className="w-24 text-right font-semibold">{money(t.revenue, cur)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

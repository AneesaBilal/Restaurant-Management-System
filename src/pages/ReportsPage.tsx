import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useDB } from '../hooks/useDB';
import { Button, Card, PageHeader, StatCard, Tabs } from '../components/ui';
import { BarChart, Donut, LineChart } from '../components/common/Charts';
import { reportsService } from '../services/reports.service';
import { addDaysISO, downloadCSV, money, todayISO } from '../lib/utils';
import { ingredientStatus } from '../lib/utils';

const TABS = [
  { key: 'sales', label: 'Sales' }, { key: 'products', label: 'Products' }, { key: 'categories', label: 'Categories' },
  { key: 'payments', label: 'Payments' }, { key: 'inventory', label: 'Inventory' }, { key: 'expenses', label: 'Expenses' }, { key: 'employees', label: 'Employees' }
];

export default function ReportsPage() {
  const db = useDB();
  const [tab, setTab] = useState('sales');
  const [from, setFrom] = useState(addDaysISO(-30));
  const [to, setTo] = useState(todayISO());
  const cur = db.settings.currency;

  const fromTs = new Date(from + 'T00:00:00').getTime();
  const toTs = new Date(to + 'T23:59:59').getTime();
  const orders = useMemo(() => reportsService.paidOrders(db, fromTs, toTs), [db, fromTs, toTs]);
  const summary = useMemo(() => reportsService.salesSummary(orders), [orders]);
  const products = useMemo(() => reportsService.topItems(db, orders, 200), [db, orders]);
  const cats = useMemo(() => reportsService.byCategory(db, orders), [db, orders]);
  const pays = useMemo(() => reportsService.paymentBreakdown(orders), [orders]);
  const topRevenue = Math.max(1, ...products.map(p => p.revenue));

  return (
    <div>
      <PageHeader title="Reports" subtitle="Accurate financial, product and operational reports." actions={
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" value={from} onChange={e => setFrom(e.target.value)} aria-label="From date" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100" />
          <span className="text-slate-400">to</span>
          <input type="date" value={to} onChange={e => setTo(e.target.value)} aria-label="To date" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100" />
        </div>
      } />
      <div className="mb-5"><Tabs tabs={TABS} active={tab} onChange={setTab} /></div>

      {tab === 'sales' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
            <StatCard label="Gross Sales" value={money(summary.gross, cur)} tone="amber" icon={<span className="text-sm font-bold">$</span>} />
            <StatCard label="Discounts" value={'-' + money(summary.discounts, cur)} tone="red" icon={<span className="text-sm font-bold">%</span>} />
            <StatCard label="Tax Collected" value={money(summary.tax, cur)} tone="sky" icon={<span className="text-sm font-bold">T</span>} />
            <StatCard label="Net Sales" value={money(summary.net, cur)} tone="green" icon={<span className="text-sm font-bold">N</span>} />
            <StatCard label="Orders" value={String(summary.count)} tone="violet" icon={<span className="text-sm font-bold">#</span>} />
            <StatCard label="Avg Order" value={money(summary.aov, cur)} tone="orange" icon={<span className="text-sm font-bold">A</span>} />
          </div>
          <Card title="Daily Net Sales" action={<Button size="sm" variant="secondary" onClick={() => downloadCSV('dineflow-sales.csv', [['Date', 'Revenue'], ...reportsService.dailySeries(orders, 30).map(d => [d.label, String(d.value)])])}><Download className="h-3.5 w-3.5" /> CSV</Button>}>
            <LineChart data={reportsService.dailySeries(orders, Math.max(2, Math.round((toTs - fromTs) / 86400000) + 1))} />
          </Card>
        </div>
      )}

      {tab === 'products' && (
        <Card title="Product Performance" action={<Button size="sm" variant="secondary" onClick={() => downloadCSV('dineflow-products.csv', [['Item', 'Qty Sold', 'Revenue'], ...products.map(p => [p.name, String(p.qty), String(p.revenue)])])}><Download className="h-3.5 w-3.5" /> CSV</Button>} padded={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-slate-200 bg-stone-50 text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800 dark:bg-slate-950/40"><th className="px-4 py-2.5 font-semibold">Item</th><th className="px-4 py-2.5 font-semibold">Qty Sold</th><th className="px-4 py-2.5 font-semibold">Revenue</th><th className="px-4 py-2.5 font-semibold">Share</th></tr></thead>
              <tbody>
                {products.map(p => (
                  <tr key={p.name} className="border-b border-slate-100 last:border-0 dark:border-slate-800/70">
                    <td className="px-4 py-2.5 font-medium">{p.name}</td>
                    <td className="px-4 py-2.5">{p.qty}</td>
                    <td className="px-4 py-2.5 font-semibold">{money(p.revenue, cur)}</td>
                    <td className="px-4 py-2.5"><div className="h-1.5 w-32 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full bg-amber-500" style={{ width: Math.round((p.revenue / topRevenue) * 100) + '%' }} /></div></td>
                  </tr>
                ))}
                {products.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">No sales in this period.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'categories' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card title="Revenue by Category"><BarChart data={cats.map(c => ({ label: c.name, value: c.revenue }))} format={v => money(v, cur)} /></Card>
          <Card title="Breakdown" padded={false}>
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-slate-200 bg-stone-50 text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800 dark:bg-slate-950/40"><th className="px-4 py-2.5 font-semibold">Category</th><th className="px-4 py-2.5 font-semibold">Qty</th><th className="px-4 py-2.5 font-semibold">Revenue</th></tr></thead>
              <tbody>{cats.map(c => <tr key={c.name} className="border-b border-slate-100 last:border-0 dark:border-slate-800/70"><td className="px-4 py-2.5 font-medium">{c.name}</td><td className="px-4 py-2.5">{c.qty}</td><td className="px-4 py-2.5 font-semibold">{money(c.revenue, cur)}</td></tr>)}</tbody>
            </table>
          </Card>
        </div>
      )}

      {tab === 'payments' && (
        <Card title="Payment Method Breakdown">
          <Donut data={[
            { label: 'Cash', value: pays.cash, color: '#10b981' },
            { label: 'Card', value: pays.card, color: '#0ea5e9' },
            { label: 'Bank Transfer', value: pays.bank, color: '#8b5cf6' },
            { label: 'Online', value: pays.online, color: '#f59e0b' }
          ].filter(x => x.value > 0)} format={v => money(v, cur)} centerLabel={money(summary.net, cur)} />
        </Card>
      )}

      {tab === 'inventory' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Stock Value" value={money(db.ingredients.reduce((a, i) => a + i.stock * i.cost, 0), cur)} tone="amber" icon={<span className="text-sm font-bold">V</span>} />
            <StatCard label="Low Stock Items" value={String(db.ingredients.filter(i => ingredientStatus(i) === 'low').length)} tone="red" icon={<span className="text-sm font-bold">!</span>} />
            <StatCard label="Out of Stock" value={String(db.ingredients.filter(i => ingredientStatus(i) === 'out').length)} tone="orange" icon={<span className="text-sm font-bold">0</span>} />
            <StatCard label="Waste (units)" value={String(Math.abs(db.movements.filter(m => m.type === 'waste').reduce((a, m) => a + m.qty, 0)).toFixed(1))} tone="violet" icon={<span className="text-sm font-bold">W</span>} />
          </div>
          <Card title="Current Stock" action={<Button size="sm" variant="secondary" onClick={() => downloadCSV('dineflow-inventory.csv', [['Ingredient', 'Stock', 'Unit', 'Unit Cost', 'Status'], ...db.ingredients.map(i => [i.name, String(i.stock), i.unit, String(i.cost), ingredientStatus(i)])])}><Download className="h-3.5 w-3.5" /> CSV</Button>} padded={false}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead><tr className="border-b border-slate-200 bg-stone-50 text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800 dark:bg-slate-950/40"><th className="px-4 py-2.5 font-semibold">Ingredient</th><th className="px-4 py-2.5 font-semibold">Stock</th><th className="px-4 py-2.5 font-semibold">Min/Max</th><th className="px-4 py-2.5 font-semibold">Value</th><th className="px-4 py-2.5 font-semibold">Status</th></tr></thead>
                <tbody>
                  {db.ingredients.map(i => {
                    const st = ingredientStatus(i);
                    return <tr key={i.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800/70">
                      <td className="px-4 py-2.5 font-medium">{i.name}</td><td className="px-4 py-2.5">{i.stock} {i.unit}</td><td className="px-4 py-2.5 text-slate-400">{i.min}/{i.max}</td>
                      <td className="px-4 py-2.5 font-semibold">{money(i.stock * i.cost, cur)}</td>
                      <td className="px-4 py-2.5 capitalize">{st === 'in' ? 'In Stock' : st === 'low' ? 'Low Stock' : st === 'out' ? 'Out of Stock' : 'Expired'}</td>
                    </tr>;
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'expenses' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card title="Expenses by Category"><BarChart data={CATEGORIES().map(c => ({ label: c, value: db.expenses.filter(e => e.category === c && e.date >= from && e.date <= to).reduce((a, e) => a + e.amount, 0) })).filter(x => x.value > 0)} color="bg-red-400" format={v => money(v, cur)} /></Card>
          <Card title="Summary">
            <p className="text-sm text-slate-500 dark:text-slate-400">Total expenses in period</p>
            <p className="mt-1 text-3xl font-bold text-red-500">{money(db.expenses.filter(e => e.date >= from && e.date <= to).reduce((a, e) => a + e.amount, 0), cur)}</p>
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Entry count</p>
            <p className="text-xl font-bold">{db.expenses.filter(e => e.date >= from && e.date <= to).length}</p>
          </Card>
        </div>
      )}

      {tab === 'employees' && (
        <Card title="Employee Performance (orders handled as waiter)" padded={false}>
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-slate-200 bg-stone-50 text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800 dark:bg-slate-950/40"><th className="px-4 py-2.5 font-semibold">Employee</th><th className="px-4 py-2.5 font-semibold">Department</th><th className="px-4 py-2.5 font-semibold">Orders</th><th className="px-4 py-2.5 font-semibold">Sales Generated</th></tr></thead>
            <tbody>
              {db.employees.map(e => {
                const handled = db.orders.filter(o => o.waiterId === e.id && o.paid && (o.completedAt || o.createdAt) >= fromTs && (o.completedAt || o.createdAt) <= toTs);
                return <tr key={e.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800/70">
                  <td className="px-4 py-2.5 font-medium">{e.name}</td><td className="px-4 py-2.5">{e.department}</td><td className="px-4 py-2.5">{handled.length}</td>
                  <td className="px-4 py-2.5 font-semibold">{money(handled.reduce((a, o) => a + o.total, 0), cur)}</td>
                </tr>;
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
function CATEGORIES(): string[] { return ['Rent', 'Utilities', 'Salaries', 'Marketing', 'Maintenance', 'Supplies', 'Transportation', 'Other']; }

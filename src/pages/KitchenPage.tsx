import React, { useEffect, useState } from 'react';
import { AlertTriangle, Armchair, Check, ChefHat, Clock, Flame, Package, Truck } from 'lucide-react';
import { useApp } from '../stores/AppContext';
import { useDB } from '../hooks/useDB';
import { Badge } from '../components/ui';
import { ordersService } from '../services/orders.service';
import { cx, minutesSince, money } from '../lib/utils';
import { Order } from '../types';
import { useToast } from '../components/common/Toast';

const COLS: Array<{ status: Order['status']; label: string; accent: string }> = [
  { status: 'confirmed', label: 'New', accent: 'border-sky-400' },
  { status: 'preparing', label: 'Preparing', accent: 'border-violet-400' },
  { status: 'ready', label: 'Ready', accent: 'border-emerald-400' },
  { status: 'served', label: 'Completed', accent: 'border-slate-300 dark:border-slate-600' }
];

export default function KitchenPage() {
  const db = useDB();
  const { user } = useApp();
  const toast = useToast();
  const [, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick(x => x + 1), 30000); return () => clearInterval(t); }, []);
  const warn = db.settings.kitchenWarnMin, urgent = db.settings.kitchenUrgentMin;
  const userName = user ? user.name : 'Kitchen';

  const act = (o: Order, next: Order['status'], msg: string) => { ordersService.setStatus(o.id, next, userName); toast.push(o.number + ' ' + msg + '.'); };

  const servedRecent = db.orders.filter(o => o.status === 'served' && Date.now() - o.createdAt < 3 * 3600000);

  return (
    <div>
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400"><ChefHat className="h-5 w-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">Kitchen Display System</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Live tickets update automatically - no refresh needed.</p>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLS.map(col => {
          const list = col.status === 'served' ? servedRecent : db.orders.filter(o => o.status === col.status).sort((a, b) => a.createdAt - b.createdAt);
          return (
            <div key={col.status} className="rounded-xl bg-slate-200/50 p-3 dark:bg-slate-900/60">
              <div className="mb-3 flex items-center justify-between px-1">
                <h2 className="text-sm font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">{col.label}</h2>
                <Badge tone={col.status === 'ready' ? 'green' : col.status === 'preparing' ? 'violet' : col.status === 'confirmed' ? 'blue' : 'gray'}>{list.length}</Badge>
              </div>
              <div className="space-y-3">
                {list.length === 0 && <p className="rounded-lg border border-dashed border-slate-300 py-6 text-center text-xs text-slate-400 dark:border-slate-700">No tickets</p>}
                {list.map(o => {
                  const mins = minutesSince(o.createdAt);
                  const tone = mins >= urgent ? 'red' : mins >= warn ? 'amber' : 'green';
                  const table = o.tableId ? db.tables.find(t => t.id === o.tableId) : null;
                  const customer = o.customerId ? db.customers.find(c => c.id === o.customerId) : null;
                  return (
                    <div key={o.id} className={cx('rounded-xl border-t-4 bg-white p-3 shadow-sm dark:bg-slate-800', col.accent)}>
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{o.number}</p>
                        <Badge tone={tone}><Clock className="h-3 w-3" /> {mins} min</Badge>
                      </div>
                      <div className="mb-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        {o.type === 'dine-in' && <span className="inline-flex items-center gap-1"><Armchair className="h-3.5 w-3.5" /> {table ? table.name : 'Table'}</span>}
                        {o.type === 'takeaway' && <span className="inline-flex items-center gap-1"><Package className="h-3.5 w-3.5" /> Takeaway</span>}
                        {o.type === 'delivery' && <span className="inline-flex items-center gap-1"><Truck className="h-3.5 w-3.5" /> Delivery</span>}
                        {customer && <span>- {customer.name}</span>}
                      </div>
                      <ul className="mb-2 space-y-1 border-t border-dashed border-slate-200 pt-2 text-sm dark:border-slate-700">
                        {o.items.map(it => (
                          <li key={it.id}>
                            <p className="font-semibold text-slate-700 dark:text-slate-200"><span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded bg-amber-100 text-xs font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">{it.qty}</span>{it.name}</p>
                            {it.mods.map((m, i) => <p key={i} className="ml-7 text-xs text-slate-400">+ {m.name}</p>)}
                            {it.notes && <p className="ml-7 text-xs font-medium italic text-amber-600 dark:text-amber-400">{it.notes}</p>}
                          </li>
                        ))}
                      </ul>
                      {o.notes && <p className="mb-2 rounded-lg bg-amber-50 px-2 py-1.5 text-xs font-medium text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"><AlertTriangle className="mr-1 inline h-3.5 w-3.5" />{o.notes}</p>}
                      {col.status === 'confirmed' && <button onClick={() => act(o, 'preparing', 'accepted')} className="w-full rounded-lg bg-violet-600 py-2 text-sm font-semibold text-white hover:bg-violet-700"><Flame className="mr-1.5 inline h-4 w-4" />Start Preparing</button>}
                      {col.status === 'preparing' && <button onClick={() => act(o, 'ready', 'marked ready')} className="w-full rounded-lg bg-emerald-600 py-2 text-sm font-semibold text-white hover:bg-emerald-700"><Check className="mr-1.5 inline h-4 w-4" />Mark Ready</button>}
                      {col.status === 'ready' && (o.type === 'dine-in'
                        ? <button onClick={() => act(o, 'served', 'served')} className="w-full rounded-lg bg-slate-700 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-slate-600">Serve / Complete</button>
                        : <button onClick={() => act(o, 'served', 'picked up')} className="w-full rounded-lg bg-slate-700 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-slate-600">Picked Up</button>)}
                      {col.status === 'served' && <p className="text-center text-xs text-slate-400">Awaiting payment - {money(o.total, db.settings.currency)}</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

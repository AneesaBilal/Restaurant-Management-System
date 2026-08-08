import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Armchair, Users } from 'lucide-react';
import { useApp } from '../stores/AppContext';
import { useDB } from '../hooks/useDB';
import { Badge, Button, Field, Modal, PageHeader, Select, StatusBadge } from '../components/ui';
import { useToast } from '../components/common/Toast';
import { mutate } from '../lib/db';
import { cx, minutesSince, money } from '../lib/utils';
import { TableInfo } from '../types';

const STATUS_STYLE: Record<string, string> = {
  available: 'border-emerald-300 bg-emerald-50/60 dark:border-emerald-500/40 dark:bg-emerald-500/5',
  occupied: 'border-red-300 bg-red-50/60 dark:border-red-500/40 dark:bg-red-500/5',
  reserved: 'border-amber-300 bg-amber-50/60 dark:border-amber-500/40 dark:bg-amber-500/5',
  cleaning: 'border-sky-300 bg-sky-50/60 dark:border-sky-500/40 dark:bg-sky-500/5',
  out: 'border-slate-300 bg-slate-100/60 opacity-70 dark:border-slate-600 dark:bg-slate-800/40'
};

export default function TablesPage() {
  const db = useDB();
  const nav = useNavigate();
  const toast = useToast();
  const { user } = useApp();
  const [selected, setSelected] = useState<TableInfo | null>(null);
  const [transferTo, setTransferTo] = useState('');
  const isMgr = !!user && ['super_admin', 'owner', 'manager'].indexOf(user.role) >= 0;

  const setTable = (id: string, patch: Partial<TableInfo>, msg?: string) => {
    mutate(d => { const t = d.tables.find(x => x.id === id); if (t) Object.assign(t, patch); });
    if (msg) toast.push(msg);
  };
  const counts = {
    available: db.tables.filter(t => t.status === 'available').length,
    occupied: db.tables.filter(t => t.status === 'occupied').length,
    reserved: db.tables.filter(t => t.status === 'reserved').length,
    cleaning: db.tables.filter(t => t.status === 'cleaning').length
  };
  const sections = Array.from(new Set(db.tables.map(t => t.section)));

  return (
    <div>
      <PageHeader title="Tables" subtitle="Live floor status - open, reserve, transfer and settle tables." />
      <div className="mb-5 flex flex-wrap gap-2">
        <Badge tone="green">Available {counts.available}</Badge>
        <Badge tone="red">Occupied {counts.occupied}</Badge>
        <Badge tone="amber">Reserved {counts.reserved}</Badge>
        <Badge tone="blue">Cleaning {counts.cleaning}</Badge>
      </div>
      {sections.map(sec => (
        <div key={sec} className="mb-6">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-400">{sec}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
            {db.tables.filter(t => t.section === sec).map(t => {
              const order = t.orderId ? db.orders.find(o => o.id === t.orderId) : null;
              return (
                <button key={t.id} onClick={() => { setSelected(t); setTransferTo(''); }}
                  className={cx('rounded-xl border-2 p-3.5 text-left shadow-sm transition-transform hover:-translate-y-0.5', STATUS_STYLE[t.status], t.shape === 'circle' && 'rounded-full aspect-square flex flex-col items-center justify-center')}>
                  <div className="flex w-full items-center justify-between">
                    <span className="text-base font-bold text-slate-800 dark:text-slate-100">{t.name}</span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400"><Users className="h-3.5 w-3.5" />{t.capacity}</span>
                  </div>
                  <div className="mt-1.5"><StatusBadge kind="table" value={t.status} /></div>
                  {order && (
                    <div className="mt-2 w-full rounded-lg bg-white/70 px-2 py-1.5 text-[11px] text-slate-600 shadow-sm dark:bg-slate-900/60 dark:text-slate-300">
                      <p className="font-semibold">{order.number}</p>
                      <p>{minutesSince(t.since || order.createdAt)} min - {money(order.total, db.settings.currency)}</p>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {selected && (
        <Modal open onClose={() => setSelected(null)} title={'Table ' + selected.name + ' (' + selected.section + ')'} footer={<Button variant="secondary" onClick={() => setSelected(null)}>Close</Button>}>
          <div className="mb-4 flex items-center justify-between">
            <StatusBadge kind="table" value={selected.status} />
            <span className="text-sm text-slate-500 dark:text-slate-400">Seats {selected.capacity}</span>
          </div>
          {selected.orderId && (() => {
            const order = db.orders.find(o => o.id === selected.orderId);
            return order ? (
              <div className="mb-4 rounded-xl bg-stone-50 p-3 text-sm dark:bg-slate-950/50">
                <p className="font-semibold text-slate-700 dark:text-slate-200">{order.number} - {money(order.total, db.settings.currency)}</p>
                <p className="text-xs text-slate-400">{order.items.reduce((a, i) => a + i.qty, 0)} items - open {minutesSince(selected.since || order.createdAt)} min</p>
              </div>
            ) : null;
          })()}
          <div className="grid grid-cols-2 gap-2">
            {selected.status === 'available' && <>
              <Button onClick={() => nav('/pos?table=' + selected.id)}><Armchair className="h-4 w-4" /> Open Table (POS)</Button>
              <Button variant="secondary" onClick={() => setTable(selected.id, { status: 'reserved' }, 'Table ' + selected.name + ' reserved.')}>Mark Reserved</Button>
              <Button variant="secondary" onClick={() => setTable(selected.id, { status: 'cleaning' }, 'Table ' + selected.name + ' marked for cleaning.')}>Mark Cleaning</Button>
              <Button variant="secondary" onClick={() => setTable(selected.id, { status: 'out' }, 'Table ' + selected.name + ' is out of service.')}>Out of Service</Button>
            </>}
            {selected.status === 'occupied' && <>
              <Button onClick={() => nav('/orders?focus=' + selected.orderId)}>View / Settle Order</Button>
              <div className="col-span-2 mt-1 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Transfer table</p>
                <div className="flex gap-2">
                  <Select value={transferTo} onChange={e => setTransferTo(e.target.value)} aria-label="Transfer to table">
                    <option value="">Choose free table...</option>
                    {db.tables.filter(t => t.status === 'available').map(t => <option key={t.id} value={t.id}>{t.name} ({t.section})</option>)}
                  </Select>
                  <Button variant="secondary" onClick={() => {
                    if (!transferTo || !selected.orderId) { toast.push('Choose a destination table.', 'error'); return; }
                    mutate(d => {
                      const from = d.tables.find(t => t.id === selected.id);
                      const to = d.tables.find(t => t.id === transferTo);
                      const o = d.orders.find(x => x.id === selected.orderId);
                      if (from && to && o) {
                        to.status = 'occupied'; to.orderId = o.id; to.since = from.since;
                        from.status = 'available'; from.orderId = null; from.since = null;
                        o.tableId = to.id;
                      }
                    });
                    toast.push('Order moved to table ' + db.tables.find(t => t.id === transferTo)?.name + '.');
                    setSelected(null);
                  }}>Transfer</Button>
                </div>
              </div>
            </>}
            {selected.status === 'reserved' && <>
              <Button onClick={() => { setTable(selected.id, { status: 'occupied', since: Date.now() }, 'Guests seated at ' + selected.name + '.'); setSelected(null); }}>Seat Guests</Button>
              <Button variant="secondary" onClick={() => setTable(selected.id, { status: 'available' }, 'Reservation released.')}>Release</Button>
            </>}
            {(selected.status === 'cleaning' || selected.status === 'out') && <>
              <Button onClick={() => setTable(selected.id, { status: 'available', orderId: null, since: null }, 'Table ' + selected.name + ' is available again.')}>Mark Available</Button>
            </>}
            {isMgr && (
              <div className="col-span-2 mt-1 grid grid-cols-3 gap-2 border-t border-slate-200 pt-3 dark:border-slate-700">
                <Field label="Capacity"><input type="number" min={1} defaultValue={selected.capacity} onBlur={e => setTable(selected.id, { capacity: Math.max(1, parseInt(e.target.value || '2', 10)) })} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900" /></Field>
                <Field label="Section"><input defaultValue={selected.section} onBlur={e => setTable(selected.id, { section: e.target.value })} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900" /></Field>
                <Field label="Shape">
                  <Select value={selected.shape} onChange={e => setTable(selected.id, { shape: e.target.value as TableInfo['shape'] })}>
                    <option value="square">Square</option><option value="rect">Rectangle</option><option value="circle">Circle</option>
                  </Select>
                </Field>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

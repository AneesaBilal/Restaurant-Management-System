import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Gift, Mail, MapPin, Pencil, Phone, Plus, Search, Trash2 } from 'lucide-react';
import { useDB } from '../hooks/useDB';
import { Badge, Button, Card, Confirm, Field, Input, Modal, PageHeader, StatusBadge, Textarea } from '../components/ui';
import { DataTable, Column } from '../components/common/DataTable';
import { useToast } from '../components/common/Toast';
import { peopleService } from '../services/people.service';
import { fmtDate, fmtDateTime, initials, money, round2, uid } from '../lib/utils';
import { Customer } from '../types';

export function CustomersPage() {
  const db = useDB();
  const toast = useToast();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Customer | null>(null);
  const [del, setDel] = useState<Customer | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const rows = db.customers.filter(c => {
    const hay = (c.name + ' ' + c.phone + ' ' + c.email).toLowerCase();
    return !q.trim() || hay.indexOf(q.toLowerCase()) >= 0;
  });
  const blank = (): Customer => ({ id: uid(), name: '', phone: '', email: '', address: '', notes: '', loyalty: 0, totalSpent: 0, orderCount: 0, lastOrder: null, createdAt: Date.now() });
  const save = () => {
    if (!editing) return;
    const errs: Record<string, string> = {};
    if (!editing.name.trim()) errs.name = 'Full name is required.';
    if (editing.email && editing.email.indexOf('@') < 0) errs.email = 'Enter a valid email.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    peopleService.saveCustomer(editing);
    toast.push('Customer "' + editing.name + '" saved.');
    setEditing(null);
  };
  const cols: Array<Column<Customer>> = [
    { key: 'name', label: 'Customer', render: c => (
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">{initials(c.name)}</div>
        <div><p className="font-semibold">{c.name}</p><p className="text-xs text-slate-400">{c.email || c.phone}</p></div>
      </div>
    ), sortValue: c => c.name },
    { key: 'phone', label: 'Phone' },
    { key: 'orderCount', label: 'Orders', sortValue: c => c.orderCount },
    { key: 'totalSpent', label: 'Total Spent', render: c => <span className="font-semibold">{money(c.totalSpent, db.settings.currency)}</span>, sortValue: c => c.totalSpent },
    { key: 'loyalty', label: 'Loyalty', render: c => <Badge tone="amber"><Gift className="h-3 w-3" /> {c.loyalty} pts</Badge>, sortValue: c => c.loyalty },
    { key: 'lastOrder', label: 'Last Order', render: c => c.lastOrder ? fmtDate(c.lastOrder) : '-', sortValue: c => c.lastOrder || 0 },
    { key: 'act', label: '', render: c => (
      <div className="flex gap-1.5">
        <Button size="sm" variant="secondary" onClick={e => { e.stopPropagation(); setErrors({}); setEditing(c); }}><Pencil className="h-3.5 w-3.5" /></Button>
        <Button size="sm" variant="ghost" onClick={e => { e.stopPropagation(); setDel(c); }}><Trash2 className="h-3.5 w-3.5 text-red-400" /></Button>
      </div>
    ) }
  ];
  return (
    <div>
      <PageHeader title="Customers" subtitle="CRM, order history and loyalty in one place." actions={<Button onClick={() => { setErrors({}); setEditing(blank()); }}><Plus className="h-4 w-4" /> Add Customer</Button>} />
      <div className="mb-4 w-full sm:w-80">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name, phone or email..." aria-label="Search customers" className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/25 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100" />
        </div>
      </div>
      <DataTable columns={cols} rows={rows} onRowClick={c => nav('/customers/' + c.id)} emptyTitle="No customers found" emptyDescription="Add your first customer to start tracking loyalty and order history." />
      {editing && (
        <Modal open onClose={() => setEditing(null)} title={editing.name ? 'Edit Customer' : 'New Customer'} footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save}>Save customer</Button></>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Full name" required error={errors.name}><Input value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} /></Field>
            <Field label="Phone"><Input value={editing.phone} onChange={e => setEditing({ ...editing, phone: e.target.value })} /></Field>
            <Field label="Email" error={errors.email}><Input value={editing.email} onChange={e => setEditing({ ...editing, email: e.target.value })} /></Field>
            <Field label="Address"><Input value={editing.address} onChange={e => setEditing({ ...editing, address: e.target.value })} /></Field>
            <div className="sm:col-span-2"><Field label="Notes"><Textarea value={editing.notes} onChange={e => setEditing({ ...editing, notes: e.target.value })} /></Field></div>
          </div>
        </Modal>
      )}
      <Confirm open={!!del} onClose={() => setDel(null)} onConfirm={() => { if (del) { peopleService.deleteCustomer(del.id); toast.push('Customer deleted.'); } }} title="Delete customer?" message={'"' + (del ? del.name : '') + '" and their loyalty balance will be removed.'} />
    </div>
  );
}

export function CustomerDetailPage() {
  const { id } = useParams();
  const db = useDB();
  const nav = useNavigate();
  const c = db.customers.find(x => x.id === id);
  const orders = useMemo(() => db.orders.filter(o => o.customerId === id).sort((a, b) => b.createdAt - a.createdAt), [db, id]);
  const reservations = db.reservations.filter(r => r.customerName === (c ? c.name : ''));
  const loyaltyTxs = db.loyaltyTxs.filter(l => l.customerId === id).slice(0, 8);
  if (!c) return <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-400 dark:border-slate-700">Customer not found. <button className="font-semibold text-amber-600" onClick={() => nav('/customers')}>Back to customers</button></div>;
  const aov = c.orderCount ? round2(c.totalSpent / c.orderCount) : 0;
  const favoriteMap = new Map<string, number>();
  for (const o of orders) for (const it of o.items) favoriteMap.set(it.name, (favoriteMap.get(it.name) || 0) + it.qty);
  const favorites = Array.from(favoriteMap.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return (
    <div>
      <button onClick={() => nav('/customers')} className="mb-4 text-sm font-medium text-amber-600 hover:underline dark:text-amber-400">&larr; All customers</button>
      <div className="mb-5 flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-orange-600 text-xl font-bold text-white">{initials(c.name)}</div>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">{c.name}</h1>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500 dark:text-slate-400">
            {c.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{c.phone}</span>}
            {c.email && <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{c.email}</span>}
            {c.address && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{c.address}</span>}
          </div>
        </div>
        <Badge tone="amber" className="px-3 py-1.5 text-sm"><Gift className="h-4 w-4" /> {c.loyalty} loyalty points</Badge>
      </div>
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card><p className="text-xs text-slate-400">Total Orders</p><p className="mt-1 text-2xl font-bold">{c.orderCount}</p></Card>
        <Card><p className="text-xs text-slate-400">Total Spent</p><p className="mt-1 text-2xl font-bold">{money(c.totalSpent, db.settings.currency)}</p></Card>
        <Card><p className="text-xs text-slate-400">Avg Order Value</p><p className="mt-1 text-2xl font-bold">{money(aov, db.settings.currency)}</p></Card>
        <Card><p className="text-xs text-slate-400">Last Order</p><p className="mt-1 text-2xl font-bold">{c.lastOrder ? fmtDate(c.lastOrder) : '-'}</p></Card>
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title="Order History" padded={false}>
          <div className="max-h-96 overflow-y-auto">
            {orders.length === 0 ? <p className="p-6 text-center text-sm text-slate-400">No orders yet.</p> : orders.map(o => (
              <div key={o.id} className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-sm last:border-0 dark:border-slate-800/70">
                <div><p className="font-semibold">{o.number}</p><p className="text-xs text-slate-400">{fmtDateTime(o.createdAt)} - {o.items.reduce((a, i) => a + i.qty, 0)} items</p></div>
                <div className="text-right"><p className="font-semibold">{money(o.total, db.settings.currency)}</p><StatusBadge kind="order" value={o.status} /></div>
              </div>
            ))}
          </div>
        </Card>
        <div className="space-y-4">
          <Card title="Favorite Items">
            {favorites.length === 0 ? <p className="text-sm text-slate-400">No order history yet.</p> : (
              <ul className="space-y-2 text-sm">
                {favorites.map(f => <li key={f[0]} className="flex justify-between"><span>{f[0]}</span><span className="font-semibold text-slate-500">x{f[1]}</span></li>)}
              </ul>
            )}
          </Card>
          <Card title="Loyalty Activity">
            {loyaltyTxs.length === 0 ? <p className="text-sm text-slate-400">No loyalty activity yet.</p> : (
              <ul className="space-y-2 text-sm">
                {loyaltyTxs.map(l => <li key={l.id} className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">{l.reason}</span><span className="font-semibold text-emerald-600 dark:text-emerald-400">+{l.delta} pts</span></li>)}
              </ul>
            )}
          </Card>
          <Card title="Reservations">
            {reservations.length === 0 ? <p className="text-sm text-slate-400">No reservations.</p> : (
              <ul className="space-y-2 text-sm">
                {reservations.map(r => <li key={r.id} className="flex items-center justify-between"><span>{r.date} {r.time} - {r.guests} guests</span><StatusBadge kind="res" value={r.status} /></li>)}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

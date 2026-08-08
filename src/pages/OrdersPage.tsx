import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChefHat, CreditCard, Printer, Truck, X } from 'lucide-react';
import { useApp } from '../stores/AppContext';
import { useDB } from '../hooks/useDB';
import { Button, Confirm, Field, Input, Modal, PageHeader, SearchInput, Select, StatusBadge } from '../components/ui';
import { DataTable, Column } from '../components/common/DataTable';
import PaymentModal from '../components/orders/PaymentModal';
import InvoiceModal from '../components/orders/InvoiceModal';
import { useToast } from '../components/common/Toast';
import { ordersService } from '../services/orders.service';
import { fmtDateTime, money } from '../lib/utils';
import { Order } from '../types';

export default function OrdersPage() {
  const db = useDB();
  const { user } = useApp();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [type, setType] = useState('all');
  const [status, setStatus] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [detail, setDetail] = useState<Order | null>(null);
  const [payTarget, setPayTarget] = useState<Order | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  useEffect(() => {
    const f = params.get('focus');
    if (f) {
      const o = db.orders.find(x => x.id === f);
      if (o) setDetail(o);
    }
  }, [params, db.orders]);

  const userName = user ? user.name : 'Staff';
  const cur = db.settings.currency;

  const rows = useMemo(() => db.orders.filter(o => {
    if (q.trim()) {
      const customer = o.customerId ? db.customers.find(c => c.id === o.customerId) : null;
      const hay = (o.number + ' ' + (customer ? customer.name : '')).toLowerCase();
      if (hay.indexOf(q.toLowerCase()) < 0) return false;
    }
    if (type !== 'all' && o.type !== type) return false;
    if (status !== 'all' && o.status !== status) return false;
    if (from && o.createdAt < new Date(from + 'T00:00:00').getTime()) return false;
    if (to && o.createdAt > new Date(to + 'T23:59:59').getTime()) return false;
    return true;
  }), [db, q, type, status, from, to]);

  const columns: Array<Column<Order>> = [
    { key: 'number', label: 'Order #', render: o => <span className="font-semibold">{o.number}</span>, sortValue: o => o.number },
    { key: 'customer', label: 'Customer', render: o => { const c = o.customerId ? db.customers.find(x => x.id === o.customerId) : null; return c ? c.name : o.delivery ? o.delivery.name : 'Walk-in'; } },
    { key: 'type', label: 'Type', render: o => <span className="capitalize">{o.type}</span>, sortValue: o => o.type },
    { key: 'items', label: 'Items', render: o => o.items.reduce((a, i) => a + i.qty, 0) + ' items' },
    { key: 'total', label: 'Total', render: o => <span className="font-semibold">{money(o.total, cur)}</span>, sortValue: o => o.total },
    { key: 'paid', label: 'Payment', render: o => o.paid ? <StatusBadge kind="order" value="completed" /> : <span className="text-xs text-slate-400">Unpaid</span>, sortValue: o => o.paid ? 1 : 0 },
    { key: 'status', label: 'Status', render: o => <StatusBadge kind="order" value={o.status} />, sortValue: o => o.status },
    { key: 'createdAt', label: 'Time', render: o => <span className="text-xs text-slate-400">{fmtDateTime(o.createdAt)}</span>, sortValue: o => o.createdAt }
  ];

  const advance = (o: Order, next: Order['status'], label: string) => {
    ordersService.setStatus(o.id, next, userName);
    toast.push(o.number + ': ' + label + '.');
    setDetail(d => (d && d.id === o.id ? { ...d, status: next } : d));
  };

  return (
    <div>
      <PageHeader title="Orders" subtitle="Track, manage and complete all restaurant orders." />
      <div className="mb-4 grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2 lg:grid-cols-5">
        <SearchInput value={q} onChange={setQ} placeholder="Search order # or customer..." />
        <Select value={type} onChange={e => setType(e.target.value)} aria-label="Order type filter">
          <option value="all">All types</option><option value="dine-in">Dine-In</option><option value="takeaway">Takeaway</option><option value="delivery">Delivery</option>
        </Select>
        <Select value={status} onChange={e => setStatus(e.target.value)} aria-label="Status filter">
          <option value="all">All statuses</option>
          {['draft','confirmed','preparing','ready','served','out-for-delivery','delivered','completed','cancelled'].map(st => <option key={st} value={st}>{st.replace(/-/g, ' ')}</option>)}
        </Select>
        <Input type="date" value={from} onChange={e => setFrom(e.target.value)} aria-label="From date" />
        <Input type="date" value={to} onChange={e => setTo(e.target.value)} aria-label="To date" />
      </div>
      <DataTable columns={columns} rows={rows} pageSize={12} onRowClick={o => setDetail(o)} emptyTitle="No orders found" emptyDescription="Try adjusting your filters, or create a new order from the POS." />

      {detail && (
        <Modal open onClose={() => { setDetail(null); if (params.get('focus')) setParams({}); }} title={'Order ' + detail.number} wide footer={
          <>
            {detail.paid && <Button variant="secondary" onClick={() => setInvoiceOrder(detail)}><Printer className="h-4 w-4" /> Invoice</Button>}
            {!detail.paid && ['confirmed','preparing','ready','served','draft'].indexOf(detail.status) >= 0 && <Button onClick={() => setPayTarget(detail)}><CreditCard className="h-4 w-4" /> Take Payment</Button>}
            {detail.status === 'confirmed' && <Button variant="secondary" onClick={() => advance(detail, 'preparing', 'now preparing')}><ChefHat className="h-4 w-4" /> Start Preparing</Button>}
            {detail.status === 'preparing' && <Button variant="secondary" onClick={() => advance(detail, 'ready', 'marked ready')}>Mark Ready</Button>}
            {detail.status === 'ready' && detail.type === 'dine-in' && <Button variant="secondary" onClick={() => advance(detail, 'served', 'marked served')}>Mark Served</Button>}
            {detail.status === 'out-for-delivery' && <Button variant="secondary" onClick={() => { ordersService.markDelivered(detail.id); toast.push(detail.number + ' delivered.'); setDetail(null); }}><Truck className="h-4 w-4" /> Mark Delivered</Button>}
            {['draft','confirmed','preparing','ready','served'].indexOf(detail.status) >= 0 && <Button variant="danger" onClick={() => setCancelTarget(detail)}><X className="h-4 w-4" /> Cancel Order</Button>}
          </>
        }>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 text-sm">
              <p><span className="text-slate-400">Status:</span> <StatusBadge kind="order" value={detail.status} /></p>
              <p><span className="text-slate-400">Type:</span> <span className="capitalize">{detail.type}</span></p>
              <p><span className="text-slate-400">Table:</span> {detail.tableId ? db.tables.find(t => t.id === detail.tableId)?.name || '-' : '-'}</p>
              <p><span className="text-slate-400">Customer:</span> {detail.customerId ? db.customers.find(c => c.id === detail.customerId)?.name || '-' : detail.delivery ? detail.delivery.name + ' - ' + detail.delivery.phone : 'Walk-in'}</p>
              {detail.delivery && <p><span className="text-slate-400">Address:</span> {detail.delivery.address}</p>}
              <p><span className="text-slate-400">Placed:</span> {fmtDateTime(detail.createdAt)}</p>
              {detail.notes && <p className="italic text-amber-600 dark:text-amber-400">&quot;{detail.notes}&quot;</p>}
            </div>
            <div className="rounded-xl bg-stone-50 p-3 text-sm dark:bg-slate-950/50">
              {detail.items.map(it => (
                <div key={it.id} className="flex justify-between border-b border-slate-200/70 py-1.5 last:border-0 dark:border-slate-800">
                  <div><span className="font-medium">{it.qty} x {it.name}</span>
                    {it.mods.map((m, i) => <span key={i} className="block text-xs text-slate-400">+ {m.name}</span>)}
                  </div>
                  <span>{money((it.price + it.mods.reduce((a, m) => a + m.price, 0)) * it.qty, cur)}</span>
                </div>
              ))}
              <div className="mt-2 space-y-0.5 text-xs">
                <div className="flex justify-between text-slate-500"><span>Subtotal</span><span>{money(detail.subtotal, cur)}</span></div>
                {detail.discount > 0 && <div className="flex justify-between text-emerald-600"><span>Discount</span><span>-{money(detail.discount, cur)}</span></div>}
                <div className="flex justify-between text-slate-500"><span>Service</span><span>{money(detail.serviceCharge, cur)}</span></div>
                <div className="flex justify-between text-slate-500"><span>Tax</span><span>{money(detail.tax, cur)}</span></div>
                {detail.deliveryFee > 0 && <div className="flex justify-between text-slate-500"><span>Delivery</span><span>{money(detail.deliveryFee, cur)}</span></div>}
                {detail.tip > 0 && <div className="flex justify-between text-slate-500"><span>Tip</span><span>{money(detail.tip, cur)}</span></div>}
                <div className="flex justify-between pt-1 text-sm font-bold text-slate-800 dark:text-slate-100"><span>Total</span><span>{money(detail.total, cur)}</span></div>
                {detail.payments.map((p, i) => <div key={i} className="flex justify-between capitalize text-slate-400"><span>Paid ({p.method})</span><span>{money(p.amount, cur)}</span></div>)}
              </div>
            </div>
          </div>
        </Modal>
      )}
      {payTarget && <PaymentModal order={payTarget} onClose={() => setPayTarget(null)} onPaid={o => { setPayTarget(null); setDetail(null); setInvoiceOrder(o); }} />}
      {invoiceOrder && <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />}
      {cancelTarget && (
        <Modal open onClose={() => setCancelTarget(null)} title={'Cancel ' + cancelTarget.number} footer={
          <>
            <Button variant="secondary" onClick={() => setCancelTarget(null)}>Keep order</Button>
            <Button variant="danger" onClick={() => { ordersService.cancelOrder(cancelTarget.id, cancelReason, userName); toast.push('Order ' + cancelTarget.number + ' cancelled.'); setCancelTarget(null); setDetail(null); }}>Cancel order</Button>
          </>
        }>
          <Field label="Reason (optional)"><Input value={cancelReason} onChange={e => setCancelReason(e.target.value)} placeholder="Customer changed their mind..." /></Field>
        </Modal>
      )}
    </div>
  );
}

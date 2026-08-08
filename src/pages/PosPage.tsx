import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Armchair, ChefHat, CreditCard, Minus, Package, Plus, Search, Star, StickyNote, Trash2, Truck, UserPlus, X } from 'lucide-react';
import { useApp } from '../stores/AppContext';
import { useDB } from '../hooks/useDB';
import { Badge, Button, Confirm, Field, Input, Modal, Select, Textarea } from '../components/ui';
import { useToast } from '../components/common/Toast';
import PaymentModal from '../components/orders/PaymentModal';
import InvoiceModal from '../components/orders/InvoiceModal';
import { ordersService } from '../services/orders.service';
import { peopleService } from '../services/people.service';
import { computeTotals, cx, money, uid } from '../lib/utils';
import { DeliveryInfo, Discount, MenuItem, Order, OrderItem, OrderType } from '../types';

const TYPES: Array<{ key: OrderType; label: string; icon: any }> = [
  { key: 'dine-in', label: 'Dine-In', icon: Armchair },
  { key: 'takeaway', label: 'Takeaway', icon: Package },
  { key: 'delivery', label: 'Delivery', icon: Truck }
];

export default function PosPage() {
  const db = useDB();
  const { user, branchId } = useApp();
  const toast = useToast();
  const nav = useNavigate();
  const [params] = useSearchParams();

  const [cart, setCart] = useState<OrderItem[]>([]);
  const [orderType, setOrderType] = useState<OrderType>('dine-in');
  const [tableId, setTableId] = useState<string>('');
  const [customerId, setCustomerId] = useState('');
  const [notes, setNotes] = useState('');
  const [discountCode, setDiscountCode] = useState('');
  const [applied, setApplied] = useState<Discount | null>(null);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('all');
  const [modItem, setModItem] = useState<MenuItem | null>(null);
  const [payTarget, setPayTarget] = useState<Order | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [delivery, setDelivery] = useState<DeliveryInfo>({ name: '', phone: '', address: '', notes: '' });
  const [clearAsk, setClearAsk] = useState(false);
  const [quickCustomer, setQuickCustomer] = useState(false);
  const [qcName, setQcName] = useState('');
  const [qcPhone, setQcPhone] = useState('');

  useEffect(() => {
    const t = params.get('table');
    if (t) { setTableId(t); setOrderType('dine-in'); }
  }, [params]);

  const cats = db.categories.filter(c => c.active).sort((a, b) => a.sortOrder - b.sortOrder);
  const visible = db.items.filter(i => i.available && (cat === 'all' || i.categoryId === cat) && (search.trim() === '' || i.name.toLowerCase().indexOf(search.toLowerCase()) >= 0));
  const groupsFor = (item: MenuItem) => db.modifiers.filter(g => g.categoryIds.indexOf(item.categoryId) >= 0);

  const pushLine = (item: MenuItem, mods: OrderItem['mods'], lineNotes: string) => {
    setCart(prev => {
      if (mods.length === 0 && !lineNotes) {
        const existing = prev.find(l => l.menuItemId === item.id && l.mods.length === 0 && !l.notes);
        if (existing) return prev.map(l => l.id === existing.id ? { ...l, qty: l.qty + 1 } : l);
      }
      return [...prev, { id: uid(), menuItemId: item.id, name: item.name, price: item.price, qty: 1, mods, notes: lineNotes }];
    });
  };
  const addSimple = (item: MenuItem) => { if (groupsFor(item).length > 0) setModItem(item); else pushLine(item, [], ''); };
  const bump = (id: string, d: number) => setCart(prev => prev.flatMap(l => l.id === id ? (l.qty + d <= 0 ? [] : [{ ...l, qty: l.qty + d }]) : [l]));
  const removeLine = (id: string) => setCart(prev => prev.filter(l => l.id !== id));

  const totals = useMemo(() => computeTotals(cart, applied, db.settings, orderType), [cart, applied, db.settings, orderType]);

  const applyDiscount = () => {
    const code = discountCode.trim();
    if (!code) return;
    const d = db.discounts.find(x => x.active && x.code.toLowerCase() === code.toLowerCase());
    if (!d) { toast.push('Invalid or inactive discount code.', 'error'); return; }
    if (totals.subtotal < d.minOrder) { toast.push('This code requires a minimum order of ' + money(d.minOrder, db.settings.currency) + '.', 'error'); return; }
    setApplied(d);
    toast.push('Discount ' + d.code + ' applied.');
  };

  const validate = (): string | null => {
    if (cart.length === 0) return 'The cart is empty.';
    if (orderType === 'dine-in' && !tableId) return 'Please select a table for dine-in orders.';
    if (orderType === 'delivery' && (!delivery.phone.trim() || !delivery.address.trim())) return 'Delivery orders require a phone number and address.';
    return null;
  };
  const waiterId = user ? (db.employees.find(e => e.email.toLowerCase() === user.email.toLowerCase())?.id || null) : null;
  const buildInput = (status: 'draft' | 'confirmed') => ({
    type: orderType, items: cart, tableId: orderType === 'dine-in' ? tableId || null : null,
    customerId: customerId || null, waiterId, notes, discountCode: applied ? applied.code : null,
    delivery: orderType === 'delivery' ? delivery : null, status, branchId
  });
  const resetCart = () => { setCart([]); setNotes(''); setDiscountCode(''); setApplied(null); setDelivery({ name: '', phone: '', address: '', notes: '' }); };

  const sendToKitchen = () => {
    const err = validate(); if (err) { toast.push(err, 'error'); return; }
    const o = ordersService.createOrder(buildInput('confirmed'));
    toast.push('Order ' + o.number + ' sent to kitchen.');
    resetCart(); setTableId('');
  };
  const saveDraft = () => {
    if (cart.length === 0) { toast.push('The cart is empty.', 'error'); return; }
    const o = ordersService.createOrder(buildInput('draft'));
    toast.push('Order saved as draft (' + o.number + ').');
    resetCart(); setTableId('');
  };
  const startPayment = () => {
    const err = validate(); if (err) { toast.push(err, 'error'); return; }
    const o = ordersService.createOrder(buildInput('confirmed'));
    setPayTarget(o);
  };

  const tableOptions = db.tables.filter(t => t.status === 'available' || t.id === tableId).sort((a, b) => a.name.localeCompare(b.name));
  const cur = db.settings.currency;

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[220px_1fr_360px]">
      {/* Categories */}
      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:h-[calc(100vh-140px)] xl:overflow-y-auto">
        <button onClick={() => setCat('all')} className={cx('mb-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium', cat === 'all' ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800')}>
          <span>🍽️</span> All Items
        </button>
        {cats.map(c => (
          <button key={c.id} onClick={() => setCat(c.id)} className={cx('mb-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium', cat === c.id ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800')}>
            <span>{c.emoji}</span> {c.name}
          </button>
        ))}
      </div>

      {/* Items grid */}
      <div>
        <div className="relative mb-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search menu items..." aria-label="Search menu items"
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/25 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100" />
        </div>
        {visible.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-400 dark:border-slate-700">No menu items match your search.</div>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-4">
            {visible.map(item => (
              <button key={item.id} onClick={() => addSimple(item)} className={cx('group rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-500')}>
                <div className={cx('mb-2.5 flex h-20 items-center justify-center rounded-lg text-4xl', item.color)}>{item.emoji}</div>
                <div className="flex items-start justify-between gap-1">
                  <p className="text-sm font-semibold leading-tight text-slate-800 dark:text-slate-100">{item.name}</p>
                  {item.featured && <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" />}
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-sm font-bold text-amber-600 dark:text-amber-400">{money(item.price, cur)}</span>
                  <span className="text-[10px] text-slate-400">{item.prepTime} min</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Cart */}
      <div className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:h-[calc(100vh-140px)]">
        <div className="border-b border-slate-200 p-3 dark:border-slate-800">
          <div className="mb-2.5 grid grid-cols-3 gap-1.5">
            {TYPES.map(t => (
              <button key={t.key} onClick={() => setOrderType(t.key)} aria-pressed={orderType === t.key}
                className={cx('flex flex-col items-center gap-1 rounded-lg border px-2 py-2 text-xs font-semibold transition-colors', orderType === t.key ? 'border-amber-600 bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' : 'border-slate-200 text-slate-500 hover:bg-stone-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800')}>
                <t.icon className="h-4 w-4" />{t.label}
              </button>
            ))}
          </div>
          {orderType === 'dine-in' && (
            <Select value={tableId} onChange={e => setTableId(e.target.value)} aria-label="Select table">
              <option value="">Select table...</option>
              {tableOptions.map(t => <option key={t.id} value={t.id}>{t.name} - seats {t.capacity} ({t.section})</option>)}
            </Select>
          )}
          {orderType === 'delivery' && (
            <div className="grid gap-2">
              <Input placeholder="Customer name" value={delivery.name} onChange={e => setDelivery({ ...delivery, name: e.target.value })} aria-label="Delivery customer name" />
              <Input placeholder="Phone *" value={delivery.phone} onChange={e => setDelivery({ ...delivery, phone: e.target.value })} aria-label="Delivery phone" />
              <Input placeholder="Address *" value={delivery.address} onChange={e => setDelivery({ ...delivery, address: e.target.value })} aria-label="Delivery address" />
              <Input placeholder="Delivery notes" value={delivery.notes} onChange={e => setDelivery({ ...delivery, notes: e.target.value })} aria-label="Delivery notes" />
            </div>
          )}
          <div className="mt-2 flex gap-2">
            <Select value={customerId} onChange={e => setCustomerId(e.target.value)} aria-label="Customer">
              <option value="">Walk-in customer</option>
              {db.customers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.loyalty} pts)</option>)}
            </Select>
            <Button variant="secondary" size="sm" onClick={() => setQuickCustomer(true)} aria-label="Add customer"><UserPlus className="h-4 w-4" /></Button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {cart.length === 0 ? (
            <div className="flex h-full min-h-[120px] flex-col items-center justify-center text-center text-sm text-slate-400">
              <StickyNote className="mb-2 h-8 w-8" />
              Cart is empty.<br />Tap menu items to add them.
            </div>
          ) : cart.map(line => (
            <div key={line.id} className="mb-2 rounded-lg border border-slate-200 p-2.5 dark:border-slate-700">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">{line.name}</p>
                  {line.mods.map((m, i) => <p key={i} className="text-[11px] text-slate-400">+ {m.name}{m.price > 0 ? ' ' + money(m.price, cur) : ''}</p>)}
                  {line.notes && <p className="mt-0.5 text-[11px] italic text-amber-600 dark:text-amber-400">&quot;{line.notes}&quot;</p>}
                </div>
                <button onClick={() => removeLine(line.id)} aria-label={'Remove ' + line.name} className="rounded p-1 text-slate-300 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <button onClick={() => bump(line.id, -1)} aria-label="Decrease quantity" className="rounded-md border border-slate-300 p-1 hover:bg-stone-100 dark:border-slate-600 dark:hover:bg-slate-800"><Minus className="h-3 w-3" /></button>
                  <span className="w-7 text-center text-sm font-bold">{line.qty}</span>
                  <button onClick={() => bump(line.id, 1)} aria-label="Increase quantity" className="rounded-md border border-slate-300 p-1 hover:bg-stone-100 dark:border-slate-600 dark:hover:bg-slate-800"><Plus className="h-3 w-3" /></button>
                </div>
                <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{money((line.price + line.mods.reduce((a, m) => a + m.price, 0)) * line.qty, cur)}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          <div className="mb-2 flex gap-2">
            <Input placeholder="Discount code" value={discountCode} onChange={e => setDiscountCode(e.target.value)} aria-label="Discount code" />
            <Button variant="secondary" size="sm" onClick={applyDiscount}>Apply</Button>
          </div>
          <Input placeholder="Order note (kitchen / allergies)" value={notes} onChange={e => setNotes(e.target.value)} aria-label="Order note" />
          <div className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between text-slate-500 dark:text-slate-400"><span>Subtotal</span><span>{money(totals.subtotal, cur)}</span></div>
            {totals.discount > 0 && <div className="flex justify-between text-emerald-600 dark:text-emerald-400"><span>Discount ({applied ? applied.code : ''})</span><span>-{money(totals.discount, cur)}</span></div>}
            <div className="flex justify-between text-slate-500 dark:text-slate-400"><span>Service ({Math.round(db.settings.serviceRate * 100)}%)</span><span>{money(totals.serviceCharge, cur)}</span></div>
            <div className="flex justify-between text-slate-500 dark:text-slate-400"><span>Tax ({Math.round(db.settings.taxRate * 100)}%)</span><span>{money(totals.tax, cur)}</span></div>
            {totals.deliveryFee > 0 && <div className="flex justify-between text-slate-500 dark:text-slate-400"><span>Delivery Fee</span><span>{money(totals.deliveryFee, cur)}</span></div>}
            <div className="flex justify-between border-t border-slate-200 pt-1.5 text-base font-bold text-slate-800 dark:border-slate-700 dark:text-slate-100"><span>Total</span><span>{money(totals.total, cur)}</span></div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="secondary" size="sm" onClick={saveDraft}>Hold / Draft</Button>
            <Button variant="secondary" size="sm" onClick={() => cart.length && setClearAsk(true)}>Cancel</Button>
            <Button variant="secondary" size="sm" onClick={sendToKitchen}><ChefHat className="h-4 w-4" /> Send to Kitchen</Button>
            <Button size="sm" onClick={startPayment}><CreditCard className="h-4 w-4" /> Pay</Button>
          </div>
        </div>
      </div>

      {modItem && <ModifierPicker item={modItem} onClose={() => setModItem(null)} onAdd={(mods, n) => { pushLine(modItem, mods, n); setModItem(null); toast.push(modItem.name + ' added to order.', 'info'); }} />}
      {payTarget && <PaymentModal order={payTarget} onClose={() => setPayTarget(null)} onPaid={o => { setPayTarget(null); setInvoiceOrder(o); resetCart(); setTableId(''); }} />}
      {invoiceOrder && <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />}
      <Confirm open={clearAsk} onClose={() => setClearAsk(false)} onConfirm={resetCart} title="Clear current order?" message="All items in the cart will be removed. This cannot be undone." confirmLabel="Clear cart" />
      <Modal open={quickCustomer} onClose={() => setQuickCustomer(false)} title="Quick add customer" footer={
        <>
          <Button variant="secondary" onClick={() => setQuickCustomer(false)}>Cancel</Button>
          <Button onClick={() => {
            if (!qcName.trim()) { toast.push('Customer name is required.', 'error'); return; }
            peopleService.saveCustomer({ id: uid(), name: qcName.trim(), phone: qcPhone.trim(), email: '', address: '', notes: '', loyalty: 0, totalSpent: 0, orderCount: 0, lastOrder: null, createdAt: Date.now() });
            toast.push('Customer ' + qcName.trim() + ' created.');
            setQuickCustomer(false); setQcName(''); setQcPhone('');
          }}>Save customer</Button>
        </>
      }>
        <div className="space-y-3">
          <Field label="Full name" required><Input value={qcName} onChange={e => setQcName(e.target.value)} placeholder="Jane Cooper" /></Field>
          <Field label="Phone"><Input value={qcPhone} onChange={e => setQcPhone(e.target.value)} placeholder="+1 555 000 0000" /></Field>
        </div>
      </Modal>
    </div>
  );
}

function ModifierPicker({ item, onClose, onAdd }: { item: MenuItem; onClose: () => void; onAdd: (mods: OrderItem['mods'], notes: string) => void }) {
  const db = useDB();
  const groups = db.modifiers.filter(g => g.categoryIds.indexOf(item.categoryId) >= 0);
  const [sel, setSel] = useState<Record<string, string[]>>({});
  const [notes, setNotes] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const toggle = (gid: string, oid: string, maxSelect: number) => {
    setSel(prev => {
      const cur = prev[gid] || [];
      if (cur.indexOf(oid) >= 0) return { ...prev, [gid]: cur.filter(x => x !== oid) };
      if (maxSelect === 1) return { ...prev, [gid]: [oid] };
      if (cur.length >= maxSelect) return prev;
      return { ...prev, [gid]: [...cur, oid] };
    });
  };
  const confirm = () => {
    for (const g of groups) {
      if (g.required && !(sel[g.id] || []).length) { setErr('Please choose an option for "' + g.name + '".'); return; }
    }
    const mods: OrderItem['mods'] = [];
    for (const g of groups) for (const oid of sel[g.id] || []) {
      const opt = g.options.find(o => o.id === oid);
      if (opt) mods.push({ name: opt.name, price: opt.price });
    }
    onAdd(mods, notes);
  };
  return (
    <Modal open onClose={onClose} title={'Customize - ' + item.name} footer={
      <>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button onClick={confirm}>Add to order</Button>
      </>
    }>
      {err && <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600 dark:bg-red-500/10 dark:text-red-400">{err}</p>}
      <div className="space-y-4">
        {groups.map(g => (
          <div key={g.id}>
            <p className="mb-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
              {g.name} {g.required ? <Badge tone="amber">Required</Badge> : <span className="text-xs font-normal text-slate-400">(optional, max {g.maxSelect})</span>}
            </p>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {g.options.map(o => {
                const on = (sel[g.id] || []).indexOf(o.id) >= 0;
                return (
                  <button key={o.id} onClick={() => toggle(g.id, o.id, g.maxSelect)} aria-pressed={on}
                    className={cx('flex items-center justify-between rounded-lg border px-3 py-2 text-sm transition-colors', on ? 'border-amber-600 bg-amber-50 font-medium text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' : 'border-slate-200 text-slate-600 hover:bg-stone-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800')}>
                    <span>{o.name}</span>
                    <span className="text-xs">{o.price > 0 ? '+' + money(o.price) : 'Free'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <Field label="Item note"><Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="e.g. sauce on the side, well done..." /></Field>
      </div>
    </Modal>
  );
}

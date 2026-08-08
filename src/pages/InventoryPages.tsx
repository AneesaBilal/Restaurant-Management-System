import React, { useState } from 'react';
import { Boxes, Pencil, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../stores/AppContext';
import { useDB } from '../hooks/useDB';
import { Badge, Button, Confirm, Field, Input, Modal, PageHeader, SearchInput, Select, StatusBadge, Textarea } from '../components/ui';
import { DataTable, Column } from '../components/common/DataTable';
import { useToast } from '../components/common/Toast';
import { inventoryService } from '../services/inventory.service';
import { ingredientStatus, money, round2, todayISO, uid } from '../lib/utils';
import { Ingredient, MovementType, PurchaseOrder, Supplier, Unit } from '../types';

const UNITS: Unit[] = ['kg', 'g', 'l', 'ml', 'pcs', 'boxes', 'packs'];

export function IngredientsPage() {
  const db = useDB();
  const toast = useToast();
  const { user } = useApp();
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editing, setEditing] = useState<Ingredient | null>(null);
  const [adjusting, setAdjusting] = useState<Ingredient | null>(null);
  const [adjQty, setAdjQty] = useState('');
  const [adjDir, setAdjDir] = useState<'add' | 'remove'>('add');
  const [adjType, setAdjType] = useState<MovementType>('adjustment');
  const [adjReason, setAdjReason] = useState('');
  const [del, setDel] = useState<Ingredient | null>(null);
  const userName = user ? user.name : 'Inventory';

  const rows = db.ingredients.filter(i => {
    if (q.trim() && i.name.toLowerCase().indexOf(q.toLowerCase()) < 0) return false;
    if (statusFilter !== 'all' && ingredientStatus(i) !== statusFilter) return false;
    return true;
  });
  const blank = (): Ingredient => ({ id: uid(), name: '', unit: 'kg', stock: 0, min: 0, max: 0, cost: 0, supplierId: null, location: '', expiry: null });

  const save = () => {
    if (!editing) return;
    if (!editing.name.trim()) { toast.push('Ingredient name is required.', 'error'); return; }
    if (editing.stock < 0 || editing.min < 0 || editing.max < 0) { toast.push('Quantities cannot be negative.', 'error'); return; }
    if (editing.cost < 0) { toast.push('Cost cannot be negative.', 'error'); return; }
    inventoryService.saveIngredient(editing);
    toast.push('Ingredient "' + editing.name + '" saved.');
    setEditing(null);
  };
  const applyAdjust = () => {
    if (!adjusting) return;
    const qty = parseFloat(adjQty);
    if (!qty || qty <= 0) { toast.push('Enter a valid quantity.', 'error'); return; }
    if (!adjReason.trim()) { toast.push('A reason is required for stock movements.', 'error'); return; }
    inventoryService.adjustStock(adjusting.id, adjDir === 'add' ? qty : -qty, adjType, adjReason, userName);
    toast.push('Stock updated for ' + adjusting.name + '.');
    setAdjusting(null); setAdjQty(''); setAdjReason('');
  };

  const cols: Array<Column<Ingredient>> = [
    { key: 'name', label: 'Ingredient', render: i => <div><p className="font-semibold">{i.name}</p><p className="text-xs text-slate-400">{i.location || 'No location'}</p></div>, sortValue: i => i.name },
    { key: 'stock', label: 'Stock', render: i => <span className="font-semibold">{i.stock} {i.unit}</span>, sortValue: i => i.stock },
    { key: 'range', label: 'Min / Max', render: i => <span className="text-slate-400">{i.min} / {i.max} {i.unit}</span> },
    { key: 'cost', label: 'Unit Cost', render: i => money(i.cost, db.settings.currency) + '/' + i.unit, sortValue: i => i.cost },
    { key: 'supplier', label: 'Supplier', render: i => db.suppliers.find(s => s.id === i.supplierId)?.name || '-' },
    { key: 'expiry', label: 'Expiry', render: i => i.expiry || '-' , sortValue: i => i.expiry || 'zzz' },
    { key: 'status', label: 'Status', render: i => <StatusBadge kind="stock" value={ingredientStatus(i)} />, sortValue: i => ingredientStatus(i) },
    { key: 'act', label: 'Actions', render: i => (
      <div className="flex gap-1.5">
        <Button size="sm" variant="secondary" onClick={e => { e.stopPropagation(); setAdjusting(i); }}>Adjust</Button>
        <Button size="sm" variant="ghost" onClick={e => { e.stopPropagation(); setEditing(i); }}><Pencil className="h-3.5 w-3.5" /></Button>
        <Button size="sm" variant="ghost" onClick={e => { e.stopPropagation(); setDel(i); }}><Trash2 className="h-3.5 w-3.5 text-red-400" /></Button>
      </div>
    ) }
  ];

  return (
    <div>
      <PageHeader title="Ingredients" subtitle="Track stock levels, costs, expiry and suppliers." actions={<Button onClick={() => setEditing(blank())}><Plus className="h-4 w-4" /> Add Ingredient</Button>} />
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="w-full sm:w-72"><SearchInput value={q} onChange={setQ} placeholder="Search ingredients..." /></div>
        <Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-auto" aria-label="Stock status filter">
          <option value="all">All statuses</option><option value="in">In Stock</option><option value="low">Low Stock</option><option value="out">Out of Stock</option><option value="expired">Expired</option>
        </Select>
      </div>
      <DataTable columns={cols} rows={rows} emptyTitle="No ingredients found" />

      {editing && (
        <Modal open onClose={() => setEditing(null)} title={editing.name ? 'Edit Ingredient' : 'New Ingredient'} wide footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save}>Save ingredient</Button></>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name" required><Input value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} /></Field>
            <Field label="Unit"><Select value={editing.unit} onChange={e => setEditing({ ...editing, unit: e.target.value as Unit })}>{UNITS.map(u => <option key={u} value={u}>{u}</option>)}</Select></Field>
            <Field label="Current stock"><Input type="number" min="0" step="0.001" value={editing.stock} onChange={e => setEditing({ ...editing, stock: parseFloat(e.target.value || '0') })} /></Field>
            <Field label={'Unit cost (' + db.settings.currency + ')'}><Input type="number" min="0" step="0.01" value={editing.cost} onChange={e => setEditing({ ...editing, cost: parseFloat(e.target.value || '0') })} /></Field>
            <Field label="Minimum stock"><Input type="number" min="0" step="0.001" value={editing.min} onChange={e => setEditing({ ...editing, min: parseFloat(e.target.value || '0') })} /></Field>
            <Field label="Maximum stock"><Input type="number" min="0" step="0.001" value={editing.max} onChange={e => setEditing({ ...editing, max: parseFloat(e.target.value || '0') })} /></Field>
            <Field label="Supplier"><Select value={editing.supplierId || ''} onChange={e => setEditing({ ...editing, supplierId: e.target.value || null })}><option value="">No supplier</option>{db.suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
            <Field label="Storage location"><Input value={editing.location} onChange={e => setEditing({ ...editing, location: e.target.value })} placeholder="Cold Room A" /></Field>
            <Field label="Expiry date"><Input type="date" value={editing.expiry || ''} onChange={e => setEditing({ ...editing, expiry: e.target.value || null })} /></Field>
          </div>
        </Modal>
      )}

      {adjusting && (
        <Modal open onClose={() => setAdjusting(null)} title={'Adjust Stock - ' + adjusting.name} footer={<><Button variant="secondary" onClick={() => setAdjusting(null)}>Cancel</Button><Button onClick={applyAdjust}>Apply adjustment</Button></>}>
          <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">Current stock: <strong className="text-slate-700 dark:text-slate-200">{adjusting.stock} {adjusting.unit}</strong></p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Direction"><Select value={adjDir} onChange={e => setAdjDir(e.target.value as 'add' | 'remove')}><option value="add">Add stock (+)</option><option value="remove">Remove stock (-)</option></Select></Field>
            <Field label={'Quantity (' + adjusting.unit + ')'} required><Input type="number" min="0" step="0.001" value={adjQty} onChange={e => setAdjQty(e.target.value)} /></Field>
            <Field label="Movement type"><Select value={adjType} onChange={e => setAdjType(e.target.value as MovementType)}><option value="adjustment">Adjustment</option><option value="waste">Waste</option><option value="transfer">Transfer</option></Select></Field>
            <Field label="Reason" required><Input value={adjReason} onChange={e => setAdjReason(e.target.value)} placeholder="Stock count correction..." /></Field>
          </div>
        </Modal>
      )}
      <Confirm open={!!del} onClose={() => setDel(null)} onConfirm={() => { if (del) { inventoryService.deleteIngredient(del.id); toast.push('Ingredient deleted.'); } }} title="Delete ingredient?" message={'"' + (del ? del.name : '') + '" will be removed from inventory and recipes may break.'} />
    </div>
  );
}

export function StockMovementsPage() {
  const db = useDB();
  const [q, setQ] = useState('');
  const rows = db.movements.filter(m => {
    const ing = db.ingredients.find(i => i.id === m.ingredientId);
    const hay = ((ing ? ing.name : '') + ' ' + m.reason + ' ' + m.user).toLowerCase();
    return !q.trim() || hay.indexOf(q.toLowerCase()) >= 0;
  });
  const cols: Array<Column<typeof db.movements[0]>> = [
    { key: 'date', label: 'Date', render: m => new Date(m.date).toLocaleString(), sortValue: m => m.date },
    { key: 'ingredient', label: 'Ingredient', render: m => <span className="font-medium">{db.ingredients.find(i => i.id === m.ingredientId)?.name || 'Unknown'}</span> },
    { key: 'qty', label: 'Quantity', render: m => <span className={'font-semibold ' + (m.qty >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500')}>{m.qty >= 0 ? '+' : ''}{m.qty}</span>, sortValue: m => m.qty },
    { key: 'type', label: 'Type', render: m => <StatusBadge kind="move" value={m.type} />, sortValue: m => m.type },
    { key: 'reason', label: 'Reason' },
    { key: 'user', label: 'By' }
  ];
  return (
    <div>
      <PageHeader title="Stock Movements" subtitle="Complete history of purchases, usage, waste and adjustments." />
      <div className="mb-4 w-full sm:w-80"><SearchInput value={q} onChange={setQ} placeholder="Search movements..." /></div>
      <DataTable columns={cols} rows={rows} pageSize={14} emptyTitle="No stock movements yet" />
    </div>
  );
}

export function SuppliersPage() {
  const db = useDB();
  const toast = useToast();
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [del, setDel] = useState<Supplier | null>(null);
  const blank = (): Supplier => ({ id: uid(), name: '', contact: '', phone: '', email: '', address: '', notes: '', active: true });
  const save = () => {
    if (!editing) return;
    if (!editing.name.trim()) { toast.push('Supplier company name is required.', 'error'); return; }
    if (editing.email && editing.email.indexOf('@') < 0) { toast.push('Enter a valid email address.', 'error'); return; }
    inventoryService.saveSupplier(editing);
    toast.push('Supplier "' + editing.name + '" saved.');
    setEditing(null);
  };
  const cols: Array<Column<Supplier>> = [
    { key: 'name', label: 'Supplier', render: s => <div><p className="font-semibold">{s.name}</p><p className="text-xs text-slate-400">{s.contact}</p></div>, sortValue: s => s.name },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'pos', label: 'Purchase Orders', render: s => db.purchaseOrders.filter(p => p.supplierId === s.id).length + ' POs' },
    { key: 'spend', label: 'Total Purchases', render: s => money(db.purchaseOrders.filter(p => p.supplierId === s.id && p.status === 'received').reduce((a, p) => a + p.lines.reduce((x, l) => x + l.qty * l.cost, 0), 0), db.settings.currency) },
    { key: 'status', label: 'Status', render: s => s.active ? <Badge tone="green">Active</Badge> : <Badge tone="gray">Inactive</Badge> },
    { key: 'act', label: 'Actions', render: s => (
      <div className="flex gap-1.5">
        <Button size="sm" variant="secondary" onClick={e => { e.stopPropagation(); setEditing(s); }}><Pencil className="h-3.5 w-3.5" /></Button>
        <Button size="sm" variant="ghost" onClick={e => { e.stopPropagation(); setDel(s); }}><Trash2 className="h-3.5 w-3.5 text-red-400" /></Button>
      </div>
    ) }
  ];
  return (
    <div>
      <PageHeader title="Suppliers" subtitle="Vendors, contacts and purchasing history." actions={<Button onClick={() => setEditing(blank())}><Plus className="h-4 w-4" /> Add Supplier</Button>} />
      <DataTable columns={cols} rows={db.suppliers} onRowClick={s => setEditing(s)} emptyTitle="No suppliers yet" />
      {editing && (
        <Modal open onClose={() => setEditing(null)} title={editing.name ? 'Edit Supplier' : 'New Supplier'} footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save}>Save supplier</Button></>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Company name" required><Input value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} /></Field>
            <Field label="Contact person"><Input value={editing.contact} onChange={e => setEditing({ ...editing, contact: e.target.value })} /></Field>
            <Field label="Phone"><Input value={editing.phone} onChange={e => setEditing({ ...editing, phone: e.target.value })} /></Field>
            <Field label="Email"><Input value={editing.email} onChange={e => setEditing({ ...editing, email: e.target.value })} /></Field>
            <div className="sm:col-span-2"><Field label="Address"><Input value={editing.address} onChange={e => setEditing({ ...editing, address: e.target.value })} /></Field></div>
            <div className="sm:col-span-2"><Field label="Notes"><Textarea value={editing.notes} onChange={e => setEditing({ ...editing, notes: e.target.value })} /></Field></div>
          </div>
        </Modal>
      )}
      <Confirm open={!!del} onClose={() => setDel(null)} onConfirm={() => { if (del) { inventoryService.deleteSupplier(del.id); toast.push('Supplier deleted.'); } }} title="Delete supplier?" message={'"' + (del ? del.name : '') + '" will be removed. Purchase orders remain for history.'} />
    </div>
  );
}

export function PurchaseOrdersPage() {
  const db = useDB();
  const toast = useToast();
  const { user } = useApp();
  const [editing, setEditing] = useState<PurchaseOrder | null>(null);
  const [del, setDel] = useState<PurchaseOrder | null>(null);
  const userName = user ? user.name : 'Inventory';
  const blank = (): PurchaseOrder => ({ id: uid(), number: '', supplierId: db.suppliers[0]?.id || '', date: Date.now(), expected: todayISO(), status: 'draft', lines: [{ ingredientId: '', qty: 1, cost: 0 }], notes: '' });
  const poTotal = (po: PurchaseOrder) => round2(po.lines.reduce((a, l) => a + l.qty * l.cost, 0));
  const save = (status: 'draft' | 'ordered') => {
    if (!editing) return;
    if (!editing.supplierId) { toast.push('Select a supplier.', 'error'); return; }
    if (editing.lines.some(l => !l.ingredientId || l.qty <= 0 || l.cost < 0)) { toast.push('Each line needs an ingredient, positive quantity and cost.', 'error'); return; }
    inventoryService.savePO({ ...editing, status });
    toast.push(status === 'ordered' ? 'Purchase order placed with supplier.' : 'Purchase order saved as draft.');
    setEditing(null);
  };
  const cols: Array<Column<PurchaseOrder>> = [
    { key: 'number', label: 'PO #', render: p => <span className="font-semibold">{p.number}</span>, sortValue: p => p.number },
    { key: 'supplier', label: 'Supplier', render: p => db.suppliers.find(s => s.id === p.supplierId)?.name || '-', sortValue: p => db.suppliers.find(s => s.id === p.supplierId)?.name || '' },
    { key: 'expected', label: 'Expected', render: p => p.expected, sortValue: p => p.expected },
    { key: 'items', label: 'Lines', render: p => p.lines.length + ' items' },
    { key: 'total', label: 'Total', render: p => <span className="font-semibold">{money(poTotal(p), db.settings.currency)}</span>, sortValue: p => poTotal(p) },
    { key: 'status', label: 'Status', render: p => <StatusBadge kind="po" value={p.status} />, sortValue: p => p.status },
    { key: 'act', label: 'Actions', render: p => (
      <div className="flex gap-1.5" onClick={e => e.stopPropagation()}>
        {p.status === 'draft' && <Button size="sm" onClick={() => { inventoryService.savePO({ ...p, status: 'ordered' }); toast.push(p.number + ' sent to supplier.'); }}>Order</Button>}
        {p.status === 'ordered' && <Button size="sm" onClick={() => { inventoryService.receivePO(p.id, userName); toast.push(p.number + ' received - inventory increased.'); }}>Receive</Button>}
        {(p.status === 'draft' || p.status === 'ordered') && <Button size="sm" variant="ghost" onClick={() => { inventoryService.cancelPO(p.id); toast.push(p.number + ' cancelled.'); }}>Cancel</Button>}
        {p.status === 'draft' && <Button size="sm" variant="ghost" onClick={() => setDel(p)}><Trash2 className="h-3.5 w-3.5 text-red-400" /></Button>}
      </div>
    ) }
  ];
  return (
    <div>
      <PageHeader title="Purchase Orders" subtitle="Order from suppliers and receive stock into inventory." actions={<Button onClick={() => setEditing(blank())}><Plus className="h-4 w-4" /> New Purchase Order</Button>} />
      <DataTable columns={cols} rows={db.purchaseOrders} onRowClick={p => p.status === 'draft' && setEditing(p)} emptyTitle="No purchase orders" />
      {editing && (
        <Modal open onClose={() => setEditing(null)} title="New Purchase Order" wide footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button variant="secondary" onClick={() => save('draft')}>Save Draft</Button>
            <Button onClick={() => save('ordered')}>Place Order</Button>
          </>
        }>
          <div className="mb-3 grid gap-3 sm:grid-cols-3">
            <Field label="Supplier" required><Select value={editing.supplierId} onChange={e => setEditing({ ...editing, supplierId: e.target.value })}>{db.suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
            <Field label="Expected delivery"><Input type="date" value={editing.expected} onChange={e => setEditing({ ...editing, expected: e.target.value })} /></Field>
            <Field label="Total"><div className="rounded-lg border border-slate-200 bg-stone-50 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-950/50">{money(poTotal(editing), db.settings.currency)}</div></Field>
          </div>
          <div className="space-y-2">
            {editing.lines.map((l, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Select value={l.ingredientId} onChange={e => setEditing({ ...editing, lines: editing.lines.map((x, i) => i === idx ? { ...x, ingredientId: e.target.value } : x) })} aria-label="Ingredient">
                  <option value="">Select ingredient...</option>
                  {db.ingredients.map(ing => <option key={ing.id} value={ing.id}>{ing.name} ({ing.unit})</option>)}
                </Select>
                <Input type="number" min="0" step="0.001" className="w-24" value={l.qty} onChange={e => setEditing({ ...editing, lines: editing.lines.map((x, i) => i === idx ? { ...x, qty: parseFloat(e.target.value || '0') } : x) })} aria-label="Quantity" />
                <Input type="number" min="0" step="0.01" className="w-28" value={l.cost} onChange={e => setEditing({ ...editing, lines: editing.lines.map((x, i) => i === idx ? { ...x, cost: parseFloat(e.target.value || '0') } : x) })} aria-label="Unit cost" />
                <button onClick={() => setEditing({ ...editing, lines: editing.lines.filter((_, i) => i !== idx) })} aria-label="Remove line" className="rounded-lg p-2 text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between">
            <Button size="sm" variant="secondary" onClick={() => setEditing({ ...editing, lines: [...editing.lines, { ingredientId: '', qty: 1, cost: 0 }] })}><Plus className="h-3.5 w-3.5" /> Add line</Button>
            <div className="w-64"><Field label="Notes"><Input value={editing.notes} onChange={e => setEditing({ ...editing, notes: e.target.value })} /></Field></div>
          </div>
        </Modal>
      )}
      <Confirm open={!!del} onClose={() => setDel(null)} onConfirm={() => { if (del) { inventoryService.deletePO(del.id); toast.push('Purchase order deleted.'); } }} title="Delete purchase order?" message={'Draft ' + (del ? del.number : '') + ' will be permanently removed.'} />
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Trash2, Wallet } from 'lucide-react';
import { useApp } from '../stores/AppContext';
import { useDB } from '../hooks/useDB';
import { Button, Card, Confirm, Field, Input, Modal, PageHeader, Select, StatCard, Textarea } from '../components/ui';
import { DataTable, Column } from '../components/common/DataTable';
import { BarChart } from '../components/common/Charts';
import { useToast } from '../components/common/Toast';
import { systemService } from '../services/system.service';
import { downloadCSV, money, todayISO, uid } from '../lib/utils';
import { Expense } from '../types';

const CATEGORIES = ['Rent', 'Utilities', 'Salaries', 'Marketing', 'Maintenance', 'Supplies', 'Transportation', 'Other'];
const METHODS = ['Cash', 'Card', 'Bank Transfer', 'Online'];

export default function ExpensesPage() {
  const db = useDB();
  const toast = useToast();
  const { user } = useApp();
  const [editing, setEditing] = useState<Expense | null>(null);
  const [del, setDel] = useState<Expense | null>(null);
  const blank = (): Expense => ({ id: uid(), title: '', category: 'Supplies', amount: 0, date: todayISO(), method: 'Cash', notes: '', createdBy: user ? user.name : 'Staff', createdAt: Date.now() });
  const save = () => {
    if (!editing) return;
    if (!editing.title.trim()) { toast.push('Expense title is required.', 'error'); return; }
    if (editing.amount <= 0) { toast.push('Amount must be greater than zero.', 'error'); return; }
    if (!editing.date) { toast.push('Date is required.', 'error'); return; }
    systemService.saveExpense(editing);
    toast.push('Expense "' + editing.title + '" saved.');
    setEditing(null);
  };
  const monthPrefix = todayISO().slice(0, 7);
  const monthTotal = db.expenses.filter(e => e.date.startsWith(monthPrefix)).reduce((a, e) => a + e.amount, 0);
  const yearTotal = db.expenses.filter(e => e.date.startsWith(monthPrefix.slice(0, 4))).reduce((a, e) => a + e.amount, 0);
  const byCat = useMemo(() => CATEGORIES.map(c => ({ label: c, value: db.expenses.filter(e => e.category === c).reduce((a, e) => a + e.amount, 0) })).filter(x => x.value > 0), [db]);
  const cols: Array<Column<Expense>> = [
    { key: 'date', label: 'Date', sortValue: e => e.date },
    { key: 'title', label: 'Title', render: e => <div><p className="font-semibold">{e.title}</p><p className="text-xs text-slate-400">{e.notes}</p></div>, sortValue: e => e.title },
    { key: 'category', label: 'Category', sortValue: e => e.category },
    { key: 'method', label: 'Method' },
    { key: 'createdBy', label: 'Created By' },
    { key: 'amount', label: 'Amount', render: e => <span className="font-semibold text-red-500">-{money(e.amount, db.settings.currency)}</span>, sortValue: e => e.amount },
    { key: 'act', label: 'Actions', render: e => (
      <div className="flex gap-1.5">
        <Button size="sm" variant="secondary" onClick={ev => { ev.stopPropagation(); setEditing(e); }}><Pencil className="h-3.5 w-3.5" /></Button>
        <Button size="sm" variant="ghost" onClick={ev => { ev.stopPropagation(); setDel(e); }}><Trash2 className="h-3.5 w-3.5 text-red-400" /></Button>
      </div>
    ) }
  ];
  return (
    <div>
      <PageHeader title="Expenses" subtitle="Track operating costs across the restaurant." actions={
        <>
          <Button variant="secondary" onClick={() => downloadCSV('dineflow-expenses.csv', [['Date', 'Title', 'Category', 'Method', 'Amount'], ...db.expenses.map(e => [e.date, e.title, e.category, e.method, String(e.amount)])])}><Download className="h-4 w-4" /> Export CSV</Button>
          <Button onClick={() => setEditing(blank())}><Plus className="h-4 w-4" /> Add Expense</Button>
        </>
      } />
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={<Wallet className="h-5 w-5" />} label="This Month" value={money(monthTotal, db.settings.currency)} tone="red" />
        <StatCard icon={<Wallet className="h-5 w-5" />} label="This Year" value={money(yearTotal, db.settings.currency)} tone="orange" />
        <Card title="By Category"><BarChart data={byCat} height={110} color="bg-red-400" format={v => money(v, db.settings.currency)} /></Card>
      </div>
      <DataTable columns={cols} rows={db.expenses} onRowClick={e => setEditing(e)} emptyTitle="No expenses recorded" />
      {editing && (
        <Modal open onClose={() => setEditing(null)} title={editing.title ? 'Edit Expense' : 'New Expense'} footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save}>Save expense</Button></>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Title" required><Input value={editing.title} onChange={e => setEditing({ ...editing, title: e.target.value })} /></Field>
            <Field label="Category"><Select value={editing.category} onChange={e => setEditing({ ...editing, category: e.target.value })}>{CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</Select></Field>
            <Field label={'Amount (' + db.settings.currency + ')'} required><Input type="number" min="0" step="0.01" value={editing.amount} onChange={e => setEditing({ ...editing, amount: parseFloat(e.target.value || '0') })} /></Field>
            <Field label="Date" required><Input type="date" value={editing.date} onChange={e => setEditing({ ...editing, date: e.target.value })} /></Field>
            <Field label="Payment method"><Select value={editing.method} onChange={e => setEditing({ ...editing, method: e.target.value })}>{METHODS.map(m => <option key={m} value={m}>{m}</option>)}</Select></Field>
            <div className="sm:col-span-2"><Field label="Description"><Textarea value={editing.notes} onChange={e => setEditing({ ...editing, notes: e.target.value })} /></Field></div>
          </div>
        </Modal>
      )}
      <Confirm open={!!del} onClose={() => setDel(null)} onConfirm={() => { if (del) { systemService.deleteExpense(del.id); toast.push('Expense deleted.'); } }} title="Delete expense?" message={'"' + (del ? del.title : '') + '" will be permanently removed.'} />
    </div>
  );
}

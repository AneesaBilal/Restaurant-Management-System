import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../stores/AppContext';
import { useDB } from '../hooks/useDB';
import { Badge, Button, Confirm, Field, Input, Modal, PageHeader, Select, StatusBadge } from '../components/ui';
import { DataTable, Column } from '../components/common/DataTable';
import { useToast } from '../components/common/Toast';
import { peopleService } from '../services/people.service';
import { fmtDate, money, todayISO, uid } from '../lib/utils';
import { Employee, Role, ROLE_LABELS, Shift } from '../types';

const DEPARTMENTS = ['Management', 'Kitchen', 'Service', 'Cashier', 'Delivery', 'Inventory'];
const STAFF_ROLES: Role[] = ['manager', 'cashier', 'waiter', 'kitchen', 'inventory'];

export function EmployeesPage() {
  const db = useDB();
  const toast = useToast();
  const [editing, setEditing] = useState<Employee | null>(null);
  const [del, setDel] = useState<Employee | null>(null);
  const blank = (): Employee => ({ id: uid(), code: 'EMP-' + String(db.employees.length + 1).padStart(3, '0'), name: '', email: '', phone: '', role: 'waiter', department: 'Service', hireDate: todayISO(), salary: 0, active: true });
  const save = () => {
    if (!editing) return;
    if (!editing.name.trim()) { toast.push('Employee name is required.', 'error'); return; }
    if (editing.email && editing.email.indexOf('@') < 0) { toast.push('Enter a valid email.', 'error'); return; }
    if (editing.salary < 0) { toast.push('Salary cannot be negative.', 'error'); return; }
    peopleService.saveEmployee(editing);
    toast.push('Employee "' + editing.name + '" saved.');
    setEditing(null);
  };
  const cols: Array<Column<Employee>> = [
    { key: 'name', label: 'Employee', render: e => <div><p className="font-semibold">{e.name}</p><p className="text-xs text-slate-400">{e.code}</p></div>, sortValue: e => e.name },
    { key: 'role', label: 'Role', render: e => <Badge tone="blue">{ROLE_LABELS[e.role]}</Badge>, sortValue: e => e.role },
    { key: 'department', label: 'Department', sortValue: e => e.department },
    { key: 'phone', label: 'Phone' },
    { key: 'hireDate', label: 'Hired', render: e => fmtDate(new Date(e.hireDate + 'T00:00:00').getTime()), sortValue: e => e.hireDate },
    { key: 'salary', label: 'Salary', render: e => money(e.salary, db.settings.currency) + '/mo', sortValue: e => e.salary },
    { key: 'active', label: 'Status', render: e => e.active ? <Badge tone="green">Active</Badge> : <Badge tone="gray">Inactive</Badge>, sortValue: e => e.active ? 1 : 0 },
    { key: 'act', label: 'Actions', render: e => (
      <div className="flex gap-1.5">
        <Button size="sm" variant="secondary" onClick={ev => { ev.stopPropagation(); setEditing(e); }}><Pencil className="h-3.5 w-3.5" /></Button>
        <Button size="sm" variant="ghost" onClick={ev => { ev.stopPropagation(); setDel(e); }}><Trash2 className="h-3.5 w-3.5 text-red-400" /></Button>
      </div>
    ) }
  ];
  return (
    <div>
      <PageHeader title="Employees" subtitle="Staff records, roles, departments and compensation." actions={<Button onClick={() => setEditing(blank())}><Plus className="h-4 w-4" /> Add Employee</Button>} />
      <DataTable columns={cols} rows={db.employees} emptyTitle="No employees yet" />
      {editing && (
        <Modal open onClose={() => setEditing(null)} title={editing.name ? 'Edit Employee' : 'New Employee'} wide footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save}>Save employee</Button></>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Full name" required><Input value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} /></Field>
            <Field label="Employee ID"><Input value={editing.code} onChange={e => setEditing({ ...editing, code: e.target.value })} /></Field>
            <Field label="Email"><Input value={editing.email} onChange={e => setEditing({ ...editing, email: e.target.value })} /></Field>
            <Field label="Phone"><Input value={editing.phone} onChange={e => setEditing({ ...editing, phone: e.target.value })} /></Field>
            <Field label="Role"><Select value={editing.role} onChange={e => setEditing({ ...editing, role: e.target.value as Role })}>{STAFF_ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</Select></Field>
            <Field label="Department"><Select value={editing.department} onChange={e => setEditing({ ...editing, department: e.target.value })}>{DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}</Select></Field>
            <Field label="Hire date"><Input type="date" value={editing.hireDate} onChange={e => setEditing({ ...editing, hireDate: e.target.value })} /></Field>
            <Field label={'Monthly salary (' + db.settings.currency + ')'}><Input type="number" min="0" step="0.01" value={editing.salary} onChange={e => setEditing({ ...editing, salary: parseFloat(e.target.value || '0') })} /></Field>
          </div>
        </Modal>
      )}
      <Confirm open={!!del} onClose={() => setDel(null)} onConfirm={() => { if (del) { peopleService.deleteEmployee(del.id); toast.push('Employee removed.'); } }} title="Delete employee?" message={'"' + (del ? del.name : '') + '" and their shifts will be removed.'} />
    </div>
  );
}

export function ShiftsPage() {
  const db = useDB();
  const toast = useToast();
  const [editing, setEditing] = useState<Shift | null>(null);
  const [del, setDel] = useState<Shift | null>(null);
  const blank = (): Shift => ({ id: uid(), employeeId: db.employees[0]?.id || '', date: todayISO(), start: '09:00', end: '17:00' });
  const conflict = (s: Shift) => db.shifts.some(x => x.id !== s.id && x.employeeId === s.employeeId && x.date === s.date && x.start < s.end && s.start < x.end);
  const save = () => {
    if (!editing) return;
    if (!editing.employeeId) { toast.push('Select an employee.', 'error'); return; }
    if (editing.start >= editing.end) { toast.push('Shift end must be after start.', 'error'); return; }
    peopleService.saveShift(editing);
    toast.push(conflict(editing) ? 'Shift saved, but it overlaps another shift for this employee.' : 'Shift scheduled.');
    setEditing(null);
  };
  const byDate = db.shifts.slice().sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  return (
    <div>
      <PageHeader title="Staff Shifts" subtitle="Weekly scheduling with conflict detection." actions={<Button onClick={() => setEditing(blank())}><Plus className="h-4 w-4" /> Schedule Shift</Button>} />
      <DataTable pageSize={12} columns={[
        { key: 'date', label: 'Date', render: s => <span className="font-semibold">{s.date}</span>, sortValue: s => s.date },
        { key: 'employee', label: 'Employee', render: s => db.employees.find(e => e.id === s.employeeId)?.name || '-', sortValue: s => db.employees.find(e => e.id === s.employeeId)?.name || '' },
        { key: 'time', label: 'Time', render: s => s.start + ' - ' + s.end },
        { key: 'conflict', label: 'Conflict', render: s => conflict(s) ? <Badge tone="red">Overlapping</Badge> : <Badge tone="green">OK</Badge> },
        { key: 'act', label: 'Actions', render: s => (
          <div className="flex gap-1.5">
            <Button size="sm" variant="secondary" onClick={() => setEditing(s)}><Pencil className="h-3.5 w-3.5" /></Button>
            <Button size="sm" variant="ghost" onClick={() => setDel(s)}><Trash2 className="h-3.5 w-3.5 text-red-400" /></Button>
          </div>
        ) }
      ] as Array<Column<Shift>>} rows={byDate} emptyTitle="No shifts scheduled" />
      {editing && (
        <Modal open onClose={() => setEditing(null)} title="Schedule Shift" footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={save}>Save shift</Button></>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Employee" required><Select value={editing.employeeId} onChange={e => setEditing({ ...editing, employeeId: e.target.value })}>{db.employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</Select></Field>
            <Field label="Date" required><Input type="date" value={editing.date} onChange={e => setEditing({ ...editing, date: e.target.value })} /></Field>
            <Field label="Start time" required><Input type="time" value={editing.start} onChange={e => setEditing({ ...editing, start: e.target.value })} /></Field>
            <Field label="End time" required><Input type="time" value={editing.end} onChange={e => setEditing({ ...editing, end: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
      <Confirm open={!!del} onClose={() => setDel(null)} onConfirm={() => { if (del) { peopleService.deleteShift(del.id); toast.push('Shift removed.'); } }} title="Delete shift?" message="This shift will be removed from the schedule." />
    </div>
  );
}

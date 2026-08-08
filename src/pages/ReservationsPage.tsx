import React, { useMemo, useState } from 'react';
import { CalendarDays, Phone, Plus, Users } from 'lucide-react';
import { useApp } from '../stores/AppContext';
import { useDB } from '../hooks/useDB';
import { Button, Confirm, Field, Input, Modal, PageHeader, Select, StatusBadge, Textarea } from '../components/ui';
import { DataTable, Column } from '../components/common/DataTable';
import { useToast } from '../components/common/Toast';
import { peopleService } from '../services/people.service';
import { todayISO, uid } from '../lib/utils';
import { Reservation, ResStatus } from '../types';

const EMPTY = (): Reservation => ({ id: uid(), number: '', customerName: '', phone: '', date: todayISO(), time: '19:00', guests: 2, tableId: null, status: 'pending', notes: '', createdAt: Date.now() });

export default function ReservationsPage() {
  const db = useDB();
  const toast = useToast();
  const { user } = useApp();
  const [editing, setEditing] = useState<Reservation | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<Reservation | null>(null);
  const [day, setDay] = useState(todayISO());
  const userName = user ? user.name : 'Staff';

  const rows = useMemo(() => db.reservations.filter(r => !day || r.date === day).sort((a, b) => a.time.localeCompare(b.time)), [db, day]);

  const save = () => {
    if (!editing) return;
    const errs: Record<string, string> = {};
    if (!editing.customerName.trim()) errs.customerName = 'Customer name is required.';
    if (!editing.phone.trim()) errs.phone = 'Phone number is required.';
    if (!editing.date) errs.date = 'Date is required.';
    if (!editing.time) errs.time = 'Time is required.';
    if (editing.guests < 1) errs.guests = 'Guests must be at least 1.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    peopleService.saveReservation({ ...editing, tableId: editing.tableId || null });
    toast.push((editing.number ? 'Reservation ' + editing.number : 'Reservation') + ' saved.');
    setEditing(null);
  };
  const setStatus = (r: Reservation, s: ResStatus, msg: string) => { peopleService.setReservationStatus(r.id, s); toast.push(r.number + ' ' + msg + '.'); };
  const columns: Array<Column<Reservation>> = [
    { key: 'number', label: 'Ref', render: r => <span className="font-semibold">{r.number}</span>, sortValue: r => r.number },
    { key: 'customerName', label: 'Customer', render: r => <div><p className="font-medium">{r.customerName}</p><p className="flex items-center gap-1 text-xs text-slate-400"><Phone className="h-3 w-3" />{r.phone}</p></div>, sortValue: r => r.customerName },
    { key: 'when', label: 'Date & Time', render: r => <span>{r.date} <strong>{r.time}</strong></span>, sortValue: r => r.date + r.time },
    { key: 'guests', label: 'Guests', render: r => <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5 text-slate-400" />{r.guests}</span>, sortValue: r => r.guests },
    { key: 'table', label: 'Table', render: r => r.tableId ? db.tables.find(t => t.id === r.tableId)?.name || '-' : <span className="text-slate-400">Unassigned</span> },
    { key: 'status', label: 'Status', render: r => <StatusBadge kind="res" value={r.status} />, sortValue: r => r.status },
    { key: 'actions', label: 'Actions', render: r => (
      <div className="flex gap-1.5" onClick={e => e.stopPropagation()}>
        {r.status === 'pending' && <Button size="sm" variant="secondary" onClick={() => setStatus(r, 'confirmed', 'confirmed')}>Confirm</Button>}
        {(r.status === 'confirmed' || r.status === 'arrived') && <Button size="sm" variant="secondary" onClick={() => setStatus(r, 'seated', 'seated')}>Seat</Button>}
        {r.status === 'seated' && <Button size="sm" variant="secondary" onClick={() => setStatus(r, 'completed', 'completed')}>Complete</Button>}
        {(r.status === 'pending' || r.status === 'confirmed') && <>
          <Button size="sm" variant="ghost" onClick={() => setStatus(r, 'cancelled', 'cancelled')}>Cancel</Button>
          <Button size="sm" variant="ghost" onClick={() => setStatus(r, 'no_show', 'marked no-show')}>No-show</Button>
        </>}
      </div>
    ) }
  ];

  return (
    <div>
      <PageHeader title="Reservations" subtitle="Manage bookings, table assignments and guest arrivals." actions={
        <>
          <Input type="date" value={day} onChange={e => setDay(e.target.value)} aria-label="Filter by date" className="w-auto" />
          <Button variant="ghost" size="sm" onClick={() => setDay('')}>All dates</Button>
          <Button onClick={() => { setErrors({}); setEditing(EMPTY()); }}><Plus className="h-4 w-4" /> New Reservation</Button>
        </>
      } />
      <DataTable columns={columns} rows={rows} onRowClick={r => { setErrors({}); setEditing(r); }} emptyTitle="No reservations found" emptyDescription="You don't have any reservations for this date. Create one to get started." />

      {editing && (
        <Modal open onClose={() => setEditing(null)} title={editing.number ? 'Edit ' + editing.number : 'New Reservation'} footer={
          <>
            {editing.number && <Button variant="danger" onClick={() => { setDeleteTarget(editing); setEditing(null); }}>Delete</Button>}
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={save}>Save reservation</Button>
          </>
        }>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Customer name" required error={errors.customerName}><Input value={editing.customerName} onChange={e => setEditing({ ...editing, customerName: e.target.value })} /></Field>
            <Field label="Phone" required error={errors.phone}><Input value={editing.phone} onChange={e => setEditing({ ...editing, phone: e.target.value })} /></Field>
            <Field label="Date" required error={errors.date}><Input type="date" value={editing.date} onChange={e => setEditing({ ...editing, date: e.target.value })} /></Field>
            <Field label="Time" required error={errors.time}><Input type="time" value={editing.time} onChange={e => setEditing({ ...editing, time: e.target.value })} /></Field>
            <Field label="Guests" required error={errors.guests}><Input type="number" min={1} value={editing.guests} onChange={e => setEditing({ ...editing, guests: parseInt(e.target.value || '1', 10) })} /></Field>
            <Field label="Table">
              <Select value={editing.tableId || ''} onChange={e => setEditing({ ...editing, tableId: e.target.value || null })}>
                <option value="">Unassigned</option>
                {db.tables.filter(t => t.capacity >= editing.guests && (t.status === 'available' || t.id === editing.tableId)).map(t => <option key={t.id} value={t.id}>{t.name} - seats {t.capacity} ({t.section})</option>)}
              </Select>
            </Field>
            <div className="sm:col-span-2"><Field label="Special request"><Textarea value={editing.notes} onChange={e => setEditing({ ...editing, notes: e.target.value })} placeholder="Allergies, occasion, seating preference..." /></Field></div>
          </div>
        </Modal>
      )}
      <Confirm open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={() => { if (deleteTarget) { peopleService.deleteReservation(deleteTarget.id); toast.push('Reservation deleted.'); } }} title="Delete reservation?" message={'This will permanently remove ' + (deleteTarget ? deleteTarget.number : '') + '.'} />
    </div>
  );
}

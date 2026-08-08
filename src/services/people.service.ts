import { mutate } from '../lib/db';
import { pad, uid } from '../lib/utils';
import { Customer, DB, Employee, Reservation, ResStatus, Shift } from '../types';

function notify(db: DB, title: string, body: string, kind: string): void {
  db.notifications.unshift({ id: uid(), title, body, kind, read: false, date: Date.now() });
}

export const peopleService = {
  saveCustomer(c: Customer): void {
    mutate(db => { const i = db.customers.findIndex(x => x.id === c.id); if (i >= 0) db.customers[i] = c; else { db.customers.push(c); notify(db, 'New customer', c.name + ' was added to the CRM', 'customer'); } });
  },
  deleteCustomer(id: string): void { mutate(db => { db.customers = db.customers.filter(c => c.id !== id); }); },
  saveEmployee(e: Employee): void {
    mutate(db => { const i = db.employees.findIndex(x => x.id === e.id); if (i >= 0) db.employees[i] = e; else db.employees.push(e); });
  },
  deleteEmployee(id: string): void { mutate(db => { db.employees = db.employees.filter(e => e.id !== id); db.shifts = db.shifts.filter(s => s.employeeId !== id); }); },
  saveShift(s: Shift): void { mutate(db => { const i = db.shifts.findIndex(x => x.id === s.id); if (i >= 0) db.shifts[i] = s; else db.shifts.push(s); }); },
  deleteShift(id: string): void { mutate(db => { db.shifts = db.shifts.filter(s => s.id !== id); }); },
  saveReservation(rv: Reservation): void {
    mutate(db => {
      if (!rv.number) { db.counters.res += 1; rv.number = 'RES-2026-' + pad(db.counters.res, 5); }
      const i = db.reservations.findIndex(x => x.id === rv.id);
      if (i >= 0) db.reservations[i] = rv; else db.reservations.unshift(rv);
    });
  },
  deleteReservation(id: string): void { mutate(db => { db.reservations = db.reservations.filter(r => r.id !== id); }); },
  setReservationStatus(id: string, status: ResStatus): void {
    mutate(db => {
      const rv = db.reservations.find(x => x.id === id);
      if (!rv) return;
      rv.status = status;
      if (status === 'cancelled' || status === 'no_show' || status === 'completed') {
        if (rv.tableId) { const t = db.tables.find(x => x.id === rv.tableId); if (t && t.status === 'reserved') { t.status = 'available'; } }
      }
      if (status === 'confirmed' && rv.tableId) {
        const t = db.tables.find(x => x.id === rv.tableId);
        if (t && t.status === 'available') t.status = 'reserved';
      }
      if (status === 'seated' && rv.tableId) {
        const t = db.tables.find(x => x.id === rv.tableId);
        if (t) { t.status = 'occupied'; t.since = Date.now(); }
      }
    });
  }
};

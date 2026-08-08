import React, { useState } from 'react';
import { RefreshCw, Save, Trash2 } from 'lucide-react';
import { useApp } from '../stores/AppContext';
import { useDB } from '../hooks/useDB';
import { Button, Card, Confirm, Field, Input, PageHeader, Tabs, Toggle } from '../components/ui';
import { useToast } from '../components/common/Toast';
import { systemService } from '../services/system.service';
import { authService } from '../services/auth.service';
import { AppSettings } from '../types';

const TABS = [
  { key: 'restaurant', label: 'Restaurant' }, { key: 'orders', label: 'Orders & POS' }, { key: 'kitchen', label: 'Kitchen' },
  { key: 'notifications', label: 'Notifications' }, { key: 'loyalty', label: 'Loyalty' }, { key: 'security', label: 'Security' }, { key: 'data', label: 'Data' }
];

export default function SettingsPage() {
  const db = useDB();
  const { user, dark, toggleDark } = useApp();
  const toast = useToast();
  const [tab, setTab] = useState('restaurant');
  const [s, setS] = useState<AppSettings>({ ...db.settings });
  const [pwCurrent, setPwCurrent] = useState('');
  const [pwNext, setPwNext] = useState('');
  const [resetAsk, setResetAsk] = useState(false);

  const save = () => {
    if (s.taxRate < 0 || s.taxRate > 1) { toast.push('Tax rate must be between 0 and 1 (e.g. 0.08).', 'error'); return; }
    if (s.serviceRate < 0 || s.serviceRate > 1) { toast.push('Service charge must be between 0 and 1.', 'error'); return; }
    if (s.deliveryFee < 0) { toast.push('Delivery fee cannot be negative.', 'error'); return; }
    systemService.saveSettings(s);
    toast.push('Settings saved.');
  };

  const numField = (label: string, key: keyof AppSettings, step = '0.01') => (
    <Field label={label}><Input type="number" step={step} min="0" value={s[key] as number} onChange={e => setS({ ...s, [key]: parseFloat(e.target.value || '0') })} /></Field>
  );

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Settings" subtitle="Configure how DineFlow behaves for your restaurant." />
      <div className="mb-5"><Tabs tabs={TABS} active={tab} onChange={setTab} /></div>

      {tab === 'restaurant' && (
        <Card title="Restaurant Profile">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Restaurant name"><Input value={s.restaurantName} onChange={e => setS({ ...s, restaurantName: e.target.value })} /></Field>
            <Field label="Currency symbol"><Input value={s.currency} onChange={e => setS({ ...s, currency: e.target.value })} /></Field>
            <Field label="Address"><Input value={s.address} onChange={e => setS({ ...s, address: e.target.value })} /></Field>
            <Field label="Phone"><Input value={s.phone} onChange={e => setS({ ...s, phone: e.target.value })} /></Field>
            <div className="flex items-center gap-2 sm:col-span-2"><Toggle checked={dark} onChange={() => toggleDark()} label="Dark mode" /><span className="text-sm text-slate-500 dark:text-slate-300">Dark mode interface</span></div>
          </div>
          <Button className="mt-4" onClick={save}><Save className="h-4 w-4" /> Save changes</Button>
        </Card>
      )}

      {tab === 'orders' && (
        <Card title="Order & POS Settings">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Order number prefix"><Input value={s.orderPrefix} onChange={e => setS({ ...s, orderPrefix: e.target.value })} /></Field>
            {numField('Tax rate (0.08 = 8%)', 'taxRate')}
            {numField('Service charge rate (0.05 = 5%)', 'serviceRate')}
            {numField('Delivery fee', 'deliveryFee')}
          </div>
          <p className="mt-3 text-xs text-slate-400">Totals are always recomputed by the service layer - the UI never sends money values it invented.</p>
          <Button className="mt-4" onClick={save}><Save className="h-4 w-4" /> Save changes</Button>
        </Card>
      )}

      {tab === 'kitchen' && (
        <Card title="Kitchen Display Settings">
          <div className="grid gap-3 sm:grid-cols-2">
            {numField('Delayed after (minutes)', 'kitchenWarnMin', '1')}
            {numField('Urgent after (minutes)', 'kitchenUrgentMin', '1')}
          </div>
          <Button className="mt-4" onClick={save}><Save className="h-4 w-4" /> Save changes</Button>
        </Card>
      )}

      {tab === 'notifications' && (
        <Card title="Notification Preferences">
          <div className="space-y-4">
            <div className="flex items-center justify-between"><div><p className="text-sm font-medium">Low stock alerts</p><p className="text-xs text-slate-400">Notify when an ingredient falls below its minimum.</p></div><Toggle checked={s.lowStockAlerts} onChange={v => setS({ ...s, lowStockAlerts: v })} label="Low stock alerts" /></div>
            <div className="flex items-center justify-between"><div><p className="text-sm font-medium">Reservation reminders</p><p className="text-xs text-slate-400">Notify about upcoming reservations.</p></div><Toggle checked={s.reservationReminders} onChange={v => setS({ ...s, reservationReminders: v })} label="Reservation reminders" /></div>
            <div className="flex items-center justify-between"><div><p className="text-sm font-medium">New order alerts</p><p className="text-xs text-slate-400">Notify the team when a new order is placed.</p></div><Toggle checked={s.orderAlerts} onChange={v => setS({ ...s, orderAlerts: v })} label="Order alerts" /></div>
          </div>
          <Button className="mt-4" onClick={save}><Save className="h-4 w-4" /> Save changes</Button>
        </Card>
      )}

      {tab === 'loyalty' && (
        <Card title="Loyalty Program">
          <div className="grid gap-3 sm:grid-cols-2">
            {numField('Earn: $ spent per point', 'loyaltyEarnPer', '1')}
            {numField('Redeem value per 100 points', 'loyaltyRedeemValue', '0.5')}
          </div>          
          <p className="mt-3 text-xs text-slate-400">{'Example: every ' + s.currency + s.loyaltyEarnPer + ' spent earns 1 point. Points are awarded automatically when orders complete.'}</p>
          <Button className="mt-4" onClick={save}><Save className="h-4 w-4" /> Save changes</Button>
        </Card>
      )}

      {tab === 'security' && (
        <Card title="Password & Sessions">
          <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">Signed in as <strong>{user ? user.email : ''}</strong>. Sessions persist according to the &quot;Remember me&quot; choice at login.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Current password"><Input type="password" value={pwCurrent} onChange={e => setPwCurrent(e.target.value)} /></Field>
            <Field label="New password"><Input type="password" value={pwNext} onChange={e => setPwNext(e.target.value)} /></Field>
            <div className="flex items-end"><Button onClick={() => {
              if (!user) return;
              const err = authService.updatePassword(user.id, pwCurrent, pwNext);
              if (err) { toast.push(err, 'error'); return; }
              toast.push('Password changed successfully.');
              setPwCurrent(''); setPwNext('');
            }}>Update password</Button></div>
          </div>
        </Card>
      )}

      {tab === 'data' && (
        <Card title="Demo Data">
          <p className="text-sm text-slate-500 dark:text-slate-400">This build runs on a fully functional local data engine seeded with realistic restaurant data. Reset it any time - all orders, inventory and CRM data will return to the initial demo state.</p>
          <Button variant="danger" className="mt-4" onClick={() => setResetAsk(true)}><RefreshCw className="h-4 w-4" /> Reset demo data</Button>
          <Confirm open={resetAsk} onClose={() => setResetAsk(false)} onConfirm={() => { systemService.resetData(); toast.push('Demo data reset to initial state.'); }} title="Reset all demo data?" message="Every order, customer, stock level and setting will be restored to the original seed. This cannot be undone." confirmLabel="Reset data" />
        </Card>
      )}
    </div>
  );
}

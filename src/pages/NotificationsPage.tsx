import React, { useState } from 'react';
import { AlertTriangle, Bell, CalendarDays, Check, CheckCircle2, Package, ShoppingCart, Trash2 } from 'lucide-react';
import { useDB } from '../hooks/useDB';
import { Button, EmptyState, PageHeader } from '../components/ui';
import { systemService } from '../services/system.service';
import { cx, timeAgo } from '../lib/utils';

function kindIcon(kind: string) {
  if (kind === 'order' || kind === 'payment') return <ShoppingCart className="h-4 w-4" />;
  if (kind === 'inventory') return <Package className="h-4 w-4" />;
  if (kind === 'reservation') return <CalendarDays className="h-4 w-4" />;
  if (kind === 'alert') return <AlertTriangle className="h-4 w-4" />;
  return <Bell className="h-4 w-4" />;
}

export default function NotificationsPage() {
  const db = useDB();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const rows = db.notifications.filter(n => filter === 'all' || !n.read);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Notifications" subtitle="Order events, inventory alerts and system messages." actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => setFilter(filter === 'all' ? 'unread' : 'all')}>{filter === 'all' ? 'Show unread only' : 'Show all'}</Button>
          <Button variant="secondary" size="sm" onClick={() => systemService.markAllRead()}><Check className="h-4 w-4" /> Mark all as read</Button>
        </>
      } />
      {rows.length === 0 ? (
        <EmptyState icon={<CheckCircle2 className="h-10 w-10" />} title="You're all caught up" description="No notifications match this filter." />
      ) : (
        <ul className="space-y-2">
          {rows.map(n => (
            <li key={n.id} className={cx('flex items-start gap-3 rounded-xl border p-4 shadow-sm', n.read ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900' : 'border-amber-300 bg-amber-50/60 dark:border-amber-500/40 dark:bg-amber-500/5')}>
              <div className={cx('mt-0.5 rounded-lg p-2', n.read ? 'bg-slate-100 text-slate-400 dark:bg-slate-800' : 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400')}>{kindIcon(n.kind)}</div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{n.title}</p>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{n.body}</p>
                <p className="mt-1 text-xs text-slate-400">{timeAgo(n.date)}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                {!n.read && <button onClick={() => systemService.markRead(n.id)} aria-label="Mark as read" title="Mark as read" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-emerald-500 dark:hover:bg-slate-800"><Check className="h-4 w-4" /></button>}
                <button onClick={() => systemService.deleteNotification(n.id)} aria-label="Delete notification" title="Delete" className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

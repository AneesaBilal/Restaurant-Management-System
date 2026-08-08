import React, { useEffect } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Inbox, Loader2, Search, TrendingDown, TrendingUp, X } from 'lucide-react';
import { cx } from '../lib/utils';

export type Tone = 'gray' | 'green' | 'red' | 'amber' | 'blue' | 'violet';
const TONES: Record<Tone, string> = {
  gray: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  green: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  red: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  amber: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  blue: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  violet: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300'
};

export function Badge({ tone = 'gray', children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap', TONES[tone], className)}>{children}</span>;
}

const STATUS_MAPS: Record<string, Record<string, { label: string; tone: Tone }>> = {
  order: {
    draft: { label: 'Draft', tone: 'gray' }, confirmed: { label: 'Confirmed', tone: 'blue' }, preparing: { label: 'Preparing', tone: 'violet' },
    ready: { label: 'Ready', tone: 'green' }, served: { label: 'Served', tone: 'blue' }, 'out-for-delivery': { label: 'Out for Delivery', tone: 'amber' },
    delivered: { label: 'Delivered', tone: 'green' }, completed: { label: 'Completed', tone: 'green' }, cancelled: { label: 'Cancelled', tone: 'red' }
  },
  table: {
    available: { label: 'Available', tone: 'green' }, occupied: { label: 'Occupied', tone: 'red' }, reserved: { label: 'Reserved', tone: 'amber' },
    cleaning: { label: 'Cleaning', tone: 'blue' }, out: { label: 'Out of Service', tone: 'gray' }
  },
  res: {
    pending: { label: 'Pending', tone: 'amber' }, confirmed: { label: 'Confirmed', tone: 'blue' }, arrived: { label: 'Arrived', tone: 'violet' },
    seated: { label: 'Seated', tone: 'green' }, completed: { label: 'Completed', tone: 'gray' }, cancelled: { label: 'Cancelled', tone: 'red' }, no_show: { label: 'No Show', tone: 'red' }
  },
  po: { draft: { label: 'Draft', tone: 'gray' }, ordered: { label: 'Ordered', tone: 'blue' }, received: { label: 'Received', tone: 'green' }, cancelled: { label: 'Cancelled', tone: 'red' } },
  move: { purchase: { label: 'Purchase', tone: 'green' }, sale: { label: 'Sale Usage', tone: 'blue' }, adjustment: { label: 'Adjustment', tone: 'amber' }, waste: { label: 'Waste', tone: 'red' }, transfer: { label: 'Transfer', tone: 'violet' } },
  stock: { 'in': { label: 'In Stock', tone: 'green' }, low: { label: 'Low Stock', tone: 'amber' }, out: { label: 'Out of Stock', tone: 'red' }, expired: { label: 'Expired', tone: 'red' } }
};
export function StatusBadge({ kind, value }: { kind: string; value: string }) {
  const m = (STATUS_MAPS[kind] || {})[value] || { label: value, tone: 'gray' as Tone };
  return <Badge tone={m.tone}>{m.label}</Badge>;
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cx('h-4 w-4 animate-spin', className)} aria-label="Loading" />;
}

interface BtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  loading?: boolean;
}
export function Button({ variant = 'primary', size = 'md', loading, className, children, disabled, ...rest }: BtnProps) {
  const v = variant === 'primary' ? 'bg-amber-600 text-white hover:bg-amber-700 shadow-sm'
    : variant === 'danger' ? 'bg-red-600 text-white hover:bg-red-700 shadow-sm'
    : variant === 'ghost' ? 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
    : 'border border-slate-300 bg-white text-slate-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800';
  const s = size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm';
  return (
    <button className={cx('inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50 disabled:pointer-events-none disabled:opacity-50', v, s, className)} disabled={disabled || loading} {...rest}>
      {loading && <Spinner />}
      {children}
    </button>
  );
}

const inputBase = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400 outline-none transition-colors focus:border-amber-500 focus:ring-2 focus:ring-amber-500/25 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';
export function Input({ className, ...rest }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(inputBase, className)} {...rest} />;
}
export function Select({ className, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cx(inputBase, 'pr-8', className)} {...rest}>{children}</select>;
}
export function Textarea({ className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(inputBase, 'min-h-[80px]', className)} {...rest} />;
}
export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input className={cx(inputBase, 'pl-9')} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder || 'Search...'} aria-label={placeholder || 'Search'} />
    </div>
  );
}
export function Field({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-600 dark:text-slate-300">{label}{required && <span className="text-red-500"> *</span>}</span>
      {children}
      {error && <span className="mt-1 block text-xs font-medium text-red-500" role="alert">{error}</span>}
    </label>
  );
}
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cx('relative h-6 w-11 rounded-full transition-colors', checked ? 'bg-amber-600' : 'bg-slate-300 dark:bg-slate-700')}>
      <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
    </button>
  );
}

export function Card({ title, action, children, className, padded = true }: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; padded?: boolean }) {
  return (
    <section className={cx('rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900', className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">{title}</h3>
          {action}
        </div>
      )}
      <div className={padded ? 'p-4' : ''}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div role="dialog" aria-modal="true" aria-label={title} className={cx('relative flex max-h-[92vh] w-full flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900', wide ? 'max-w-3xl' : 'max-w-lg')}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100">{title}</h3>
          <button onClick={onClose} aria-label="Close dialog" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"><X className="h-4.5 w-4.5 h-5 w-5" /></button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3.5 dark:border-slate-800">{footer}</div>}
      </div>
    </div>
  );
}

export function Confirm({ open, onClose, onConfirm, title, message, confirmLabel = 'Delete' }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; message: string; confirmLabel?: string }) {
  return (
    <Modal open={open} onClose={onClose} title={title} footer={
      <>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="danger" onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</Button>
      </>
    }>
      <div className="flex items-start gap-3">
        <div className="rounded-full bg-red-100 p-2 text-red-600 dark:bg-red-500/15 dark:text-red-400"><AlertTriangle className="h-5 w-5" /></div>
        <p className="pt-1.5 text-sm text-slate-600 dark:text-slate-300">{message}</p>
      </div>
    </Modal>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: React.ReactNode; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 px-6 py-12 text-center dark:border-slate-700">
      <div className="mb-3 text-slate-300 dark:text-slate-600">{icon || <Inbox className="h-10 w-10" />}</div>
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function StatCard({ icon, label, value, delta, deltaLabel, tone = 'amber' }: { icon: React.ReactNode; label: string; value: string; delta?: number; deltaLabel?: string; tone?: 'amber' | 'green' | 'sky' | 'violet' | 'red' | 'rose' | 'teal' | 'orange' }) {
  const tones: Record<string, string> = {
    amber: 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    green: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    sky: 'bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400',
    violet: 'bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400',
    red: 'bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-400',
    rose: 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
    teal: 'bg-teal-100 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400',
    orange: 'bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400'
  };
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-1 truncate text-xl font-bold text-slate-800 dark:text-slate-100">{value}</p>
        </div>
        <div className={cx('shrink-0 rounded-lg p-2.5', tones[tone])}>{icon}</div>
      </div>
      {delta !== undefined && (
        <p className={cx('mt-2 flex items-center gap-1 text-xs font-medium', delta >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400')}>
          {delta >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
          {Math.abs(delta).toFixed(1)}%{deltaLabel && <span className="font-normal text-slate-400 dark:text-slate-500">{deltaLabel}</span>}
        </p>
      )}
    </div>
  );
}

export function Tabs({ tabs, active, onChange }: { tabs: Array<{ key: string; label: string }>; active: string; onChange: (k: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-slate-900" role="tablist">
      {tabs.map(t => (
        <button key={t.key} role="tab" aria-selected={active === t.key} onClick={() => onChange(t.key)}
          className={cx('rounded-lg px-3 py-1.5 text-sm font-medium transition-colors', active === t.key ? 'bg-amber-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800')}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

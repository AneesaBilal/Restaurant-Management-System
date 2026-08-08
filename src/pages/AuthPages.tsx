import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, BarChart3, Boxes, ChefHat, Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck, ShoppingCart, Store } from 'lucide-react';
import { useApp } from '../stores/AppContext';
import { useDB } from '../hooks/useDB';
import { Button, Field, Input } from '../components/ui';
import { useToast } from '../components/common/Toast';
import { authService } from '../services/auth.service';
import { ROLE_LABELS, Role } from '../types';

export function homeFor(role?: Role): string {
  switch (role) {
    case 'kitchen': return '/kitchen';
    case 'inventory': return '/inventory/ingredients';
    case 'cashier': return '/pos';
    case 'waiter': return '/tables';
    default: return '/dashboard';
  }
}

function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-stone-100 dark:bg-slate-950">
      <div className="hidden w-[46%] flex-col justify-between bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950 p-10 lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-xl shadow-lg">🍽️</div>
          <div><p className="text-xl font-bold text-white">DineFlow</p><p className="text-[11px] font-medium uppercase tracking-widest text-amber-400">Restaurant OS</p></div>
        </div>
        <div>
          <h2 className="text-3xl font-bold leading-tight text-white">Run your restaurant like a<br />modern SaaS business.</h2>
          <ul className="mt-8 space-y-4 text-sm text-slate-300">
            <li className="flex items-center gap-3"><ShoppingCart className="h-5 w-5 text-amber-400" /> Full POS with dine-in, takeaway and delivery</li>
            <li className="flex items-center gap-3"><ChefHat className="h-5 w-5 text-amber-400" /> Real-time kitchen display system</li>
            <li className="flex items-center gap-3"><Boxes className="h-5 w-5 text-amber-400" /> Recipes, inventory and purchase orders</li>
            <li className="flex items-center gap-3"><BarChart3 className="h-5 w-5 text-amber-400" /> Live dashboards, reports and analytics</li>
          </ul>
        </div>
        <p className="text-xs text-slate-500">DineFlow Restaurant Management System</p>
      </div>
      <div className="flex flex-1 items-center justify-center p-6">{children}</div>
    </div>
  );
}

export function LoginPage() {
  const { login } = useApp();
  const db = useDB();
  const nav = useNavigate();
  const [email, setEmail] = useState('admin@dineflow.app');
  const [password, setPassword] = useState('admin123');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) { setError('Email is required.'); return; }
    if (!password) { setError('Password is required.'); return; }
    setLoading(true);
    setTimeout(() => {
      const err = login(email, password, remember);
      setLoading(false);
      if (err) { setError(err); return; }
      const u = authService.getSessionUser();
      nav(homeFor(u?.role), { replace: true });
    }, 350);
  };

  return (
    <AuthShell>
      <div className="w-full max-w-md">
        <div className="mb-8 lg:hidden">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-xl text-white">🍽️</div>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Welcome back</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Sign in to your DineFlow workspace.</p>
        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-medium text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">{error}</div>}
          <Field label="Email" required>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input type="email" autoComplete="email" className="pl-9" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@restaurant.com" />
            </div>
          </Field>
          <Field label="Password" required>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input type={show ? 'text' : 'password'} autoComplete="current-password" className="pl-9 pr-10" value={password} onChange={e => setPassword(e.target.value)} placeholder="Your password" />
              <button type="button" onClick={() => setShow(s => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>
          <div className="flex items-center justify-between text-sm">
            <label className="flex cursor-pointer items-center gap-2 text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} className="h-4 w-4 rounded border-slate-300 accent-amber-600" />
              Remember me
            </label>
            <Link to="/forgot-password" className="font-medium text-amber-600 hover:underline dark:text-amber-400">Forgot password?</Link>
          </div>
          <Button type="submit" loading={loading} className="w-full py-2.5">Sign in</Button>
        </form>
        <div className="mt-7">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-400">Demo accounts (click to fill)</p>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {db.users.slice(0, 6).map(u => (
              <button key={u.id} onClick={() => { setEmail(u.email); setPassword(u.password); setError(null); }}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-left text-xs hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-amber-500">
                <span className="block font-semibold text-slate-700 dark:text-slate-200">{ROLE_LABELS[u.role]}</span>
                <span className="block truncate text-[10px] text-slate-400">{u.email}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </AuthShell>
  );
}

export function ForgotPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || email.indexOf('@') < 0) { setError('Enter a valid email address.'); return; }
    setError(null);
    setSent(true);
  };
  return (
    <AuthShell>
      <div className="w-full max-w-md">
        <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"><KeyRound className="h-5 w-5" /></div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Reset your password</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Enter your email and we will send you a reset link.</p>
        {sent ? (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
            If an account exists for <strong>{email}</strong>, a password reset link has been sent. Check your inbox.
            <Link to="/login" className="mt-3 flex items-center gap-1.5 font-semibold text-amber-600 hover:underline dark:text-amber-400"><ArrowLeft className="h-4 w-4" /> Back to sign in</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-medium text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">{error}</div>}
            <Field label="Email" required><Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@restaurant.com" /></Field>
            <Button type="submit" className="w-full py-2.5">Send reset link</Button>
            <Link to="/login" className="flex items-center justify-center gap-1.5 text-sm font-medium text-amber-600 hover:underline dark:text-amber-400"><ArrowLeft className="h-4 w-4" /> Back to sign in</Link>
          </form>
        )}
      </div>
    </AuthShell>
  );
}

export function UnauthorizedPage() {
  const nav = useNavigate();
  const { user } = useApp();
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 rounded-full bg-red-100 p-4 text-red-500 dark:bg-red-500/15"><ShieldCheck className="h-10 w-10" /></div>
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Access restricted</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
        Your role ({user ? ROLE_LABELS[user.role] : 'unknown'}) does not have permission to view this page. Contact your restaurant administrator if you believe this is a mistake.
      </p>
      <Button className="mt-6" onClick={() => nav(homeFor(user?.role))}>Go to my workspace</Button>
    </div>
  );
}

export function ProfilePage() {
  const { user } = useApp();
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  if (!user) return null;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (next !== confirm) { toast.push('New passwords do not match.', 'error'); return; }
    const err = authService.updatePassword(user.id, current, next);
    if (err) { toast.push(err, 'error'); return; }
    toast.push('Password updated successfully.');
    setCurrent(''); setNext(''); setConfirm('');
  };
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-5 text-xl font-bold text-slate-800 dark:text-slate-100">My Profile</h1>
      <div className="mb-5 flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className={'flex h-14 w-14 items-center justify-center rounded-full text-lg font-bold text-white ' + user.color}>{user.name.split(' ').map(p => p.charAt(0)).join('')}</div>
        <div>
          <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">{user.name}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{user.email}</p>
          <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-amber-600 dark:text-amber-400">{ROLE_LABELS[user.role]}</p>
        </div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-200">Change password</h2>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-3">
          <Field label="Current password" required><Input type="password" value={current} onChange={e => setCurrent(e.target.value)} /></Field>
          <Field label="New password" required><Input type="password" value={next} onChange={e => setNext(e.target.value)} /></Field>
          <Field label="Confirm new password" required><Input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} /></Field>
          <div className="sm:col-span-3"><Button type="submit">Update password</Button></div>
        </form>
      </div>
    </div>
  );
}

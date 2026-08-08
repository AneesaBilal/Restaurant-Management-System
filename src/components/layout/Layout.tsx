import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Armchair, BarChart3, Bell, Boxes, Building2, CalendarClock, CalendarDays, ChefHat, ChevronDown,
  ClipboardList, LayoutDashboard, Layers, LogOut, Menu, Moon, Pizza, Search, Settings, ShoppingCart,
  Sun, UserCog, Users, UtensilsCrossed, Wallet, X
} from 'lucide-react';
import { useApp } from '../../stores/AppContext';
import { useDB } from '../../hooks/useDB';
import { Role, ROLE_LABELS } from '../../types';
import { cx, initials, timeAgo } from '../../lib/utils';
import { systemService } from '../../services/system.service';
import { Badge } from '../ui';

const ADMINS: Role[] = ['super_admin', 'owner'];
const MGMT: Role[] = ['super_admin', 'owner', 'manager'];
const POSROLES: Role[] = ['super_admin', 'owner', 'manager', 'cashier'];
const FOH: Role[] = ['super_admin', 'owner', 'manager', 'cashier', 'waiter'];
const INV: Role[] = ['super_admin', 'owner', 'manager', 'inventory'];
const ALL: Role[] = ['super_admin', 'owner', 'manager', 'cashier', 'waiter', 'kitchen', 'inventory'];

interface NavItem { to: string; label: string; icon: any; roles: Role[]; }
export const NAV: Array<{ section: string; items: NavItem[] }> = [
  { section: 'Overview', items: [ { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: MGMT } ] },
  { section: 'Operations', items: [
    { to: '/pos', label: 'POS', icon: ShoppingCart, roles: POSROLES },
    { to: '/orders', label: 'Orders', icon: ClipboardList, roles: ALL },
    { to: '/kitchen', label: 'Kitchen', icon: ChefHat, roles: ALL },
    { to: '/tables', label: 'Tables', icon: Armchair, roles: FOH },
    { to: '/reservations', label: 'Reservations', icon: CalendarDays, roles: FOH }
  ] },
  { section: 'Menu', items: [
    { to: '/menu/categories', label: 'Categories', icon: Layers, roles: MGMT },
    { to: '/menu/items', label: 'Menu Items', icon: Pizza, roles: MGMT },
    { to: '/menu/modifiers', label: 'Modifiers', icon: UtensilsCrossed, roles: MGMT },
    { to: '/menu/recipes', label: 'Recipes', icon: ChefHat, roles: MGMT }
  ] },
  { section: 'Inventory', items: [
    { to: '/inventory/ingredients', label: 'Ingredients', icon: Boxes, roles: INV },
    { to: '/inventory/stock', label: 'Stock Movements', icon: ClipboardList, roles: INV },
    { to: '/inventory/suppliers', label: 'Suppliers', icon: Building2, roles: INV },
    { to: '/inventory/purchase-orders', label: 'Purchase Orders', icon: ShoppingCart, roles: INV }
  ] },
  { section: 'People', items: [
    { to: '/customers', label: 'Customers', icon: Users, roles: FOH },
    { to: '/employees', label: 'Employees', icon: UserCog, roles: MGMT },
    { to: '/shifts', label: 'Shifts', icon: CalendarClock, roles: MGMT }
  ] },
  { section: 'Finance', items: [
    { to: '/expenses', label: 'Expenses', icon: Wallet, roles: MGMT },
    { to: '/reports', label: 'Reports', icon: BarChart3, roles: MGMT },
    { to: '/analytics', label: 'Analytics', icon: BarChart3, roles: ADMINS }
  ] },
  { section: 'System', items: [
    { to: '/notifications', label: 'Notifications', icon: Bell, roles: ALL },
    { to: '/settings', label: 'Settings', icon: Settings, roles: MGMT }
  ] }
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, collapsed, logout } = useApp();
  const nav = NAV.map(s => ({ ...s, items: s.items.filter(i => user && i.roles.indexOf(user.role) >= 0) })).filter(s => s.items.length > 0);
  return (
    <div className="flex h-full flex-col">
      <div className={cx('flex h-16 shrink-0 items-center gap-2.5 border-b border-slate-200 dark:border-slate-800', collapsed ? 'justify-center px-2' : 'px-5')}>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-lg text-white shadow">🍽️</div>
        {!collapsed && <div className="min-w-0"><p className="truncate text-base font-bold tracking-tight text-slate-800 dark:text-white">DineFlow</p><p className="-mt-0.5 text-[10px] font-medium uppercase tracking-widest text-amber-600 dark:text-amber-400">Restaurant OS</p></div>}
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {nav.map(sec => (
          <div key={sec.section} className="mb-4">
            {!collapsed && <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">{sec.section}</p>}
            <ul className="space-y-0.5">
              {sec.items.map(item => (
                <li key={item.to}>
                  <NavLink to={item.to} onClick={onNavigate} title={item.label}
                    className={({ isActive }) => cx('flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors', collapsed && 'justify-center',
                      isActive ? 'bg-amber-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800')}>
                    <item.icon className="h-[18px] w-[18px] shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      {user && (
        <div className={cx('border-t border-slate-200 p-3 dark:border-slate-800', collapsed && 'flex justify-center')}>
          <div className={cx('flex items-center gap-2.5', collapsed && 'flex-col')}>
            <div className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white', user.color)}>{initials(user.name)}</div>
            {!collapsed && (
              <>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">{user.name}</p><p className="truncate text-[11px] text-slate-400">{ROLE_LABELS[user.role]}</p></div>
                <button onClick={logout} aria-label="Log out" title="Log out" className="rounded-lg p-2 text-slate-400 hover:bg-slate-200/60 hover:text-red-500 dark:hover:bg-slate-800"><LogOut className="h-4 w-4" /></button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function GlobalSearch() {
  const db = useDB();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const results = useMemo(() => systemService.globalSearch(db, q), [db, q]);
  useEffect(() => {
    const f = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', f);
    return () => document.removeEventListener('mousedown', f);
  }, []);
  const groups: Array<{ label: string; rows: Array<{ id: string; title: string; sub: string; to: string }> }> = [
    { label: 'Customers', rows: results.customers.map(c => ({ id: c.id, title: c.name, sub: c.phone, to: '/customers/' + c.id })) },
    { label: 'Orders', rows: results.orders.map(o => ({ id: o.id, title: o.number, sub: o.status, to: '/orders?focus=' + o.id })) },
    { label: 'Menu Items', rows: results.items.map(i => ({ id: i.id, title: i.name, sub: i.sku, to: '/menu/items' })) },
    { label: 'Ingredients', rows: results.ingredients.map(i => ({ id: i.id, title: i.name, sub: i.stock + ' ' + i.unit, to: '/inventory/ingredients' })) },
    { label: 'Suppliers', rows: results.suppliers.map(s => ({ id: s.id, title: s.name, sub: s.contact, to: '/inventory/suppliers' })) },
    { label: 'Employees', rows: results.employees.map(e => ({ id: e.id, title: e.name, sub: e.code, to: '/employees' })) },
    { label: 'Reservations', rows: results.reservations.map(rv => ({ id: rv.id, title: rv.number + ' - ' + rv.customerName, sub: rv.date + ' ' + rv.time, to: '/reservations' })) }
  ].filter(g => g.rows.length > 0);
  const go = (to: string) => { setOpen(false); setQ(''); nav(to); };
  return (
    <div ref={ref} className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input value={q} onChange={e => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
        placeholder="Search orders, customers, menu..." aria-label="Global search"
        className="w-full rounded-lg border border-slate-300 bg-stone-50 py-2 pl-9 pr-3 text-sm outline-none transition-colors focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/25 dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-100 dark:focus:bg-slate-900" />
      {open && q.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-[60vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          {groups.length === 0 && <p className="px-3 py-4 text-sm text-slate-400">No results for &quot;{q}&quot;</p>}
          {groups.map(g => (
            <div key={g.label} className="mb-1">
              <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">{g.label}</p>
              {g.rows.map(row => (
                <button key={g.label + row.id} onClick={() => go(row.to)} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-stone-100 dark:hover:bg-slate-800">
                  <span className="font-medium text-slate-700 dark:text-slate-200">{row.title}</span>
                  <span className="text-xs capitalize text-slate-400">{row.sub}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function NotificationsBell() {
  const db = useDB();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const unread = db.notifications.filter(n => !n.read).length;
  useEffect(() => {
    const f = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', f);
    return () => document.removeEventListener('mousedown', f);
  }, []);
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(o => !o)} aria-label={'Notifications, ' + unread + ' unread'} className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800">
        <Bell className="h-5 w-5" />
        {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 dark:border-slate-700">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Notifications</p>
            <button onClick={() => systemService.markAllRead()} className="text-xs font-medium text-amber-600 hover:underline dark:text-amber-400">Mark all read</button>
          </div>
          <div className="max-h-80 overflow-y-auto p-1.5">
            {db.notifications.slice(0, 8).map(n => (
              <button key={n.id} onClick={() => systemService.markRead(n.id)} className={cx('block w-full rounded-lg px-3 py-2 text-left hover:bg-stone-100 dark:hover:bg-slate-800', !n.read && 'bg-amber-50 dark:bg-amber-500/5')}>
                <p className="flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">{!n.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />}{n.title}</p>
                <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">{n.body}</p>
                <p className="mt-0.5 text-[10px] text-slate-400">{timeAgo(n.date)}</p>
              </button>
            ))}
          </div>
          <button onClick={() => { setOpen(false); nav('/notifications'); }} className="block w-full border-t border-slate-200 py-2 text-center text-xs font-semibold text-amber-600 hover:bg-stone-50 dark:border-slate-700 dark:text-amber-400 dark:hover:bg-slate-800">View all</button>
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const { user, logout } = useApp();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const f = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', f);
    return () => document.removeEventListener('mousedown', f);
  }, []);
  if (!user) return null;
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(o => !o)} className="flex items-center gap-2 rounded-lg px-1.5 py-1.5 hover:bg-slate-200/60 dark:hover:bg-slate-800" aria-label="User menu">
        <div className={cx('flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white', user.color)}>{initials(user.name)}</div>
        <div className="hidden text-left md:block"><p className="text-sm font-semibold leading-4 text-slate-700 dark:text-slate-200">{user.name}</p><p className="text-[11px] leading-3 text-slate-400">{ROLE_LABELS[user.role]}</p></div>
        <ChevronDown className="hidden h-4 w-4 text-slate-400 md:block" />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <button onClick={() => { setOpen(false); nav('/profile'); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-600 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800">My Profile</button>
          <button onClick={() => { setOpen(false); nav('/settings'); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-600 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800">Settings</button>
          <button onClick={logout} className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10">Logout</button>
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const { collapsed, toggleCollapsed, mobileNav, setMobileNav, dark, toggleDark, branchId, setBranchId } = useApp();
  const db = useDB();
  return (
    <div className="flex h-screen overflow-hidden bg-stone-100 text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <aside className={cx('hidden shrink-0 border-r border-slate-200 bg-white transition-all dark:border-slate-800 dark:bg-slate-900 lg:block', collapsed ? 'w-[74px]' : 'w-64')}>
        <SidebarContent />
      </aside>
      {mobileNav && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setMobileNav(false)} aria-hidden="true" />
          <aside className="absolute left-0 top-0 h-full w-72 bg-white shadow-2xl dark:bg-slate-900">
            <button onClick={() => setMobileNav(false)} aria-label="Close menu" className="absolute right-3 top-4 z-10 rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-5 w-5" /></button>
            <SidebarContent onNavigate={() => setMobileNav(false)} />
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-900 lg:px-6">
          <button onClick={() => { setMobileNav(true); }} aria-label="Open menu" className="rounded-lg p-2 text-slate-500 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"><Menu className="h-5 w-5" /></button>
          <button onClick={toggleCollapsed} aria-label="Toggle sidebar" className="hidden rounded-lg p-2 text-slate-500 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800 lg:block"><Menu className="h-5 w-5" /></button>
          <GlobalSearch />
          <div className="ml-auto flex items-center gap-1.5">
            <div className="hidden items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1.5 dark:border-slate-700 md:flex">
              <Building2 className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <select value={branchId} onChange={e => setBranchId(e.target.value)} aria-label="Branch" className="bg-transparent text-sm font-medium text-slate-600 outline-none dark:text-slate-300">
                {db.branches.filter(b => b.active).map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <button onClick={toggleDark} aria-label="Toggle dark mode" className="rounded-lg p-2 text-slate-500 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800">
              {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <NotificationsBell />
            <UserMenu />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 lg:p-6"><Outlet /></main>
      </div>
    </div>
  );
}

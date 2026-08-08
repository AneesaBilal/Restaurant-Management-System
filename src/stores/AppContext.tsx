import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '../types';
import { getDB } from '../lib/db';
import { authService } from '../services/auth.service';

interface AppCtx {
  user: User | null;
  dark: boolean;
  collapsed: boolean;
  mobileNav: boolean;
  branchId: string;
  login: (email: string, password: string, remember: boolean) => string | null;
  logout: () => void;
  toggleDark: () => void;
  toggleCollapsed: () => void;
  setMobileNav: (v: boolean) => void;
  setBranchId: (id: string) => void;
}
const Ctx = createContext<AppCtx>(null as any);
export function useApp() { return useContext(Ctx); }

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => authService.getSessionUser());
  const [dark, setDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('dineflow_theme');
    if (saved) return saved === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [branchId, setBranchIdState] = useState<string>(() => localStorage.getItem('dineflow_branch') || getDB().branches[0].id);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('dineflow_theme', dark ? 'dark' : 'light');
  }, [dark]);

  const login = (email: string, password: string, remember: boolean): string | null => {
    const err = authService.login(email, password, remember);
    if (!err) setUser(authService.getSessionUser());
    return err;
  };
  const logout = () => { authService.logout(); setUser(null); };
  const setBranchId = (id: string) => { setBranchIdState(id); localStorage.setItem('dineflow_branch', id); };

  return (
    <Ctx.Provider value={{ user, dark, collapsed, mobileNav, branchId, login, logout, toggleDark: () => setDark(d => !d), toggleCollapsed: () => setCollapsed(c => !c), setMobileNav, setBranchId }}>
      {children}
    </Ctx.Provider>
  );
}

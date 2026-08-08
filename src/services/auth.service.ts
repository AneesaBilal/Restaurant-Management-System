import { getDB, mutate } from '../lib/db';
import { User } from '../types';

const SKEY = 'dineflow_session';

export const authService = {
  login(email: string, password: string, remember: boolean): string | null {
    const u = getDB().users.find(x => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u) return 'No account found with that email address.';
    if (u.password !== password) return 'Incorrect password. Please try again.';
    if (remember) { localStorage.setItem(SKEY, u.id); sessionStorage.removeItem(SKEY); }
    else { sessionStorage.setItem(SKEY, u.id); localStorage.removeItem(SKEY); }
    return null;
  },
  getSessionUser(): User | null {
    const id = localStorage.getItem(SKEY) || sessionStorage.getItem(SKEY);
    if (!id) return null;
    return getDB().users.find(u => u.id === id) || null;
  },
  logout(): void { localStorage.removeItem(SKEY); sessionStorage.removeItem(SKEY); },
  updatePassword(userId: string, current: string, next: string): string | null {
    const db = getDB();
    const u = db.users.find(x => x.id === userId);
    if (!u) return 'User not found.';
    if (u.password !== current) return 'Current password is incorrect.';
    if (next.length < 6) return 'New password must be at least 6 characters.';
    mutate(d => { const uu = d.users.find(x => x.id === userId); if (uu) uu.password = next; });
    return null;
  }
};

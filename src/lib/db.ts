import { DB } from '../types';
import { buildSeed } from './seed';

const KEY = 'dineflow_db_v1';
let cache: DB | null = null;

export function getDB(): DB {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { cache = JSON.parse(raw) as DB; return cache; }
  } catch (e) { /* corrupted storage: reseed */ }
  cache = buildSeed();
  persist();
  return cache;
}
export function persist(): void {
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) { /* storage full */ }
}
export function mutate<T>(fn: (db: DB) => T): T {
  const db = getDB();
  const out = fn(db);
  persist();
  window.dispatchEvent(new CustomEvent('dineflow-db'));
  return out;
}
export function resetDB(): void {
  cache = buildSeed();
  persist();
  window.dispatchEvent(new CustomEvent('dineflow-db'));
}

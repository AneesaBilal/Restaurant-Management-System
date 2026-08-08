import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastKind = 'success' | 'error' | 'info';
interface ToastItem { id: number; title: string; kind: ToastKind; }
const ToastCtx = createContext<{ push: (title: string, kind?: ToastKind) => void }>(null as any);
export function useToast() { return useContext(ToastCtx); }

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((title: string, kind: ToastKind = 'success') => {
    const id = Date.now() + Math.random();
    setItems(list => [...list, { id, title, kind }]);
    setTimeout(() => setItems(list => list.filter(t => t.id !== id)), 4200);
  }, []);
  const dismiss = (id: number) => setItems(list => list.filter(t => t.id !== id));
  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(92vw,340px)] flex-col gap-2" aria-live="polite">
        {items.map(t => (
          <div key={t.id} className="pointer-events-auto flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-lg dark:border-slate-700 dark:bg-slate-900">
            {t.kind === 'success' && <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 h-5 w-5 shrink-0 text-emerald-500" />}
            {t.kind === 'error' && <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />}
            {t.kind === 'info' && <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-500" />}
            <p className="flex-1 text-sm font-medium text-slate-700 dark:text-slate-200">{t.title}</p>
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"><X className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

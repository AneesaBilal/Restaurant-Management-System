import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Inbox } from 'lucide-react';
import { cx } from '../../lib/utils';
import { EmptyState } from '../ui';

export interface Column<T> {
  key: string;
  label: string;
  render?: (row: T) => React.ReactNode;
  sortValue?: (row: T) => string | number;
  className?: string;
}

export function DataTable<T extends { id: string }>({ columns, rows, pageSize = 10, onRowClick, emptyTitle = 'No records found', emptyDescription }: { columns: Array<Column<T>>; rows: T[]; pageSize?: number; onRowClick?: (row: T) => void; emptyTitle?: string; emptyDescription?: string }) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [dir, setDir] = useState<1 | -1>(1);
  const [page, setPage] = useState(0);

  const sorted = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find(c => c.key === sortKey);
    if (!col || !col.sortValue) return rows;
    const sv = col.sortValue;
    return [...rows].sort((a, b) => { const va = sv(a); const vb = sv(b); return (va < vb ? -1 : va > vb ? 1 : 0) * dir; });
  }, [rows, sortKey, dir, columns]);

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const cur = Math.min(page, pages - 1);
  const slice = sorted.slice(cur * pageSize, cur * pageSize + pageSize);

  const toggleSort = (key: string) => {
    if (sortKey === key) setDir(d => (d === 1 ? -1 : 1));
    else { setSortKey(key); setDir(1); }
  };

  if (rows.length === 0) return <EmptyState icon={<Inbox className="h-10 w-10" />} title={emptyTitle} description={emptyDescription} />;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-stone-50 dark:border-slate-800 dark:bg-slate-950/40">
              {columns.map(c => (
                <th key={c.key} className={cx('whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400', c.className)}>
                  {c.sortValue ? (
                    <button onClick={() => toggleSort(c.key)} className="inline-flex items-center gap-1 hover:text-slate-700 dark:hover:text-slate-200">
                      {c.label}
                      {sortKey === c.key ? (dir === 1 ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : <ChevronDown className="h-3 w-3 opacity-30" />}
                    </button>
                  ) : c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slice.map(row => (
              <tr key={row.id} onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cx('border-b border-slate-100 last:border-0 dark:border-slate-800/70', onRowClick && 'cursor-pointer hover:bg-stone-50 dark:hover:bg-slate-800/50')}>
                {columns.map(c => (
                  <td key={c.key} className={cx('whitespace-nowrap px-4 py-2.5 text-slate-700 dark:text-slate-200', c.className)}>
                    {c.render ? c.render(row) : String((row as any)[c.key] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span>Showing {cur * pageSize + 1}-{Math.min(sorted.length, (cur + 1) * pageSize)} of {sorted.length}</span>
          <div className="flex items-center gap-1">
            <button disabled={cur === 0} onClick={() => setPage(cur - 1)} aria-label="Previous page" className="rounded-md p-1.5 hover:bg-slate-100 disabled:opacity-40 dark:hover:bg-slate-800"><ChevronLeft className="h-4 w-4" /></button>
            <span className="px-2 font-medium">{cur + 1} / {pages}</span>
            <button disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} aria-label="Next page" className="rounded-md p-1.5 hover:bg-slate-100 disabled:opacity-40 dark:hover:bg-slate-800"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}
    </div>
  );
}

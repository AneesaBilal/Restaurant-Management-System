import { cx } from '../../lib/utils';

export function BarChart({ data, color = 'bg-amber-500', height = 170, format }: { data: Array<{ label: string; value: number }>; color?: string; height?: number; format?: (v: number) => string }) {
  const max = Math.max(1, ...data.map(d => d.value));
  const labelEvery = Math.max(1, Math.ceil(data.length / 8));
  return (
    <div>
      <div className="flex items-end gap-1" style={{ height }}>
        {data.map((d, i) => (
          <div key={i} className="flex h-full flex-1 flex-col justify-end" title={d.label + ': ' + (format ? format(d.value) : String(d.value))}>
            <div className={cx('w-full rounded-t transition-all hover:opacity-80', color)} style={{ height: Math.max(3, Math.round((d.value / max) * (height - 8))) + 'px' }} />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1">
        {data.map((d, i) => (
          <div key={i} className="flex-1 truncate text-center text-[10px] text-slate-400 dark:text-slate-500">{i % labelEvery === 0 ? d.label : ''}</div>
        ))}
      </div>
    </div>
  );
}

export function LineChart({ data, height = 200, color = '#d97706' }: { data: Array<{ label: string; value: number }>; height?: number; color?: string }) {
  const w = 600, h = 200, padX = 6, padY = 14;
  const max = Math.max(1, ...data.map(d => d.value));
  const stepX = data.length > 1 ? (w - padX * 2) / (data.length - 1) : 0;
  const pts = data.map((d, i) => [padX + i * stepX, h - padY - (d.value / max) * (h - padY * 2)] as Array<number>);
  const line = pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  let area = '';
  if (pts.length) area = 'M' + pts[0][0].toFixed(1) + ' ' + (h - 2) + ' L' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L') + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (h - 2) + ' Z';
  return (
    <div>
      <svg viewBox={'0 0 ' + w + ' ' + h} className="w-full" style={{ height }} preserveAspectRatio="none" role="img" aria-label="Line chart">
        {[0.25, 0.5, 0.75].map(f => <line key={f} x1={padX} x2={w - padX} y1={padY + f * (h - padY * 2)} y2={padY + f * (h - padY * 2)} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeWidth="1" />)}
        <path d={area} fill={color} opacity="0.12" />
        <polyline points={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-slate-400 dark:text-slate-500">
        {data.length > 0 && <span>{data[0].label}</span>}
        {data.length > 1 && <span>{data[data.length - 1].label}</span>}
      </div>
    </div>
  );
}

export function Donut({ data, centerLabel, format }: { data: Array<{ label: string; value: number; color: string }>; centerLabel?: string; format?: (v: number) => string }) {
  const total = Math.max(0.0001, data.reduce((s, d) => s + d.value, 0));
  const r = 58, c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg viewBox="0 0 160 160" width="150" height="150" role="img" aria-label="Donut chart">
        <circle cx="80" cy="80" r={r} fill="none" strokeWidth="20" className="stroke-slate-100 dark:stroke-slate-800" />
        {data.map((d, i) => {
          const dash = (d.value / total) * c;
          const el = <circle key={i} cx="80" cy="80" r={r} fill="none" stroke={d.color} strokeWidth="20" strokeDasharray={dash.toFixed(2) + ' ' + (c - dash).toFixed(2)} strokeDashoffset={(-offset).toFixed(2)} transform="rotate(-90 80 80)" />;
          offset += dash;
          return el;
        })}
        {centerLabel && <text x="80" y="85" textAnchor="middle" fontSize="14" fontWeight="700" className="fill-slate-700 dark:fill-slate-200">{centerLabel}</text>}
      </svg>
      <ul className="space-y-1.5 text-sm">
        {data.map((d, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
            <span className="text-slate-600 dark:text-slate-300">{d.label}</span>
            <span className="ml-auto pl-4 font-semibold text-slate-800 dark:text-slate-100">{format ? format(d.value) : d.value}</span>
            <span className="w-11 text-right text-xs text-slate-400">{((d.value / total) * 100).toFixed(0)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

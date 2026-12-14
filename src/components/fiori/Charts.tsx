/** Small SVG charts in the look of sap.viz: grouped columns, line, donut, micro bar. */
import type { ReactNode } from 'react';
import { fmtNum } from '../../format';

export const CHART = ['#168eff', '#c87b00', '#75980b', '#dc0d0e', '#8b47d7', '#049f9a'];

/** Korean short scale as the Fiori launchpad shows it: 6,335.8만 / 23.8억. */
export const fmtShort = (n: number) => {
  const a = Math.abs(n);
  const cut = (v: number) => String(Math.round(v * 100) / 100);
  return a >= 1e8 ? `${cut(n / 1e8)}억` : a >= 1e4 ? `${cut(n / 1e4)}만` : fmtNum(n, 0);
};

const niceMax = (v: number) => {
  const p = 10 ** Math.floor(Math.log10(v || 1));
  return [1, 2, 2.5, 4, 5, 8, 10].map((m) => m * p).find((m) => m >= v) ?? v;
};

export const Legend = ({ items }: { items: string[] }) => (
  <div className="chart-leg">{items.map((t, i) => <span key={t}><i style={{ background: CHART[i] }} />{t}</span>)}</div>
);

/** Grouped columns with value labels and grid lines; `onPick` makes a category selectable. */
export function ColumnChart({ data, series, unit, axis, h = 250 }: {
  data: { label: string; v: number[] }[]; series: string[]; unit: string; axis: string; h?: number;
}) {
  const W = 1000, L = 52, B = 40, T = 18;
  const max = niceMax(Math.max(1, ...data.flatMap((d) => d.v)));
  const y = (v: number) => T + (h - T - B) * (1 - v / max);
  const gw = (W - L) / Math.max(1, data.length);
  const bw = Math.min(62, (gw * 0.78) / series.length);
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${h}`} role="img" aria-label={`${axis}별 ${series.join(', ')}`}>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => <g key={t}><line x1={L} x2={W} y1={y(max * t)} y2={y(max * t)} /><text className="ax" x={L - 8} y={y(max * t) + 4} textAnchor="end">{fmtShort(max * t)}</text></g>)}
        {data.map((d, i) => {
          const x0 = L + gw * i + (gw - bw * series.length) / 2;
          return (
            <g key={d.label}>
              {d.v.map((v, j) => (
                <g key={j}>
                  <rect x={x0 + bw * j + 2} y={y(v)} width={bw - 4} height={Math.max(v ? 2 : 0, y(0) - y(v))} fill={CHART[j]}><title>{`${d.label} · ${series[j]}: ${fmtNum(v)} ${unit}`}</title></rect>
                  <text x={x0 + bw * (j + 0.5)} y={y(v) - 5} textAnchor="middle" style={{ fontSize: 10 }}>{fmtShort(v)}</text>
                </g>
              ))}
              <text x={L + gw * (i + 0.5)} y={h - B + 17} textAnchor="middle">{d.label}</text>
            </g>
          );
        })}
        <text x={L + (W - L) / 2} y={h - 6} textAnchor="middle">{axis}</text>
      </svg>
      <Legend items={series.map((s) => `${s} (${unit})`)} />
    </div>
  );
}

export function LineChart({ data, label, fmt = String, h = 190 }: { data: { x: string; v: number }[]; label: string; fmt?: (n: number) => string; h?: number }) {
  const W = 290, L = 34, B = 24, T = 10;
  const max = niceMax(Math.max(1, ...data.map((d) => d.v)));
  const y = (v: number) => T + (h - T - B) * (1 - v / max);
  const x = (i: number) => L + ((W - L) / data.length) * (i + 0.5);
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${h}`} role="img" aria-label={label}>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => <g key={t}><line x1={L} x2={W} y1={y(max * t)} y2={y(max * t)} /><text className="ax" x={L - 6} y={y(max * t) + 4} textAnchor="end">{fmt(max * t)}</text></g>)}
        <polyline points={data.map((d, i) => `${x(i)},${y(d.v)}`).join(' ')} fill="none" stroke={CHART[0]} strokeWidth="1.6" />
        {data.map((d, i) => <g key={d.x + i}><circle cx={x(i)} cy={y(d.v)} r="3.2" fill={CHART[0]} stroke="#fff"><title>{`${d.x}: ${fmt(d.v)}`}</title></circle><text x={x(i)} y={h - 8} textAnchor="middle" style={{ fontSize: 10 }}>{d.x}</text></g>)}
      </svg>
      <Legend items={[label]} />
    </div>
  );
}

export function DonutChart({ data }: { data: { label: string; v: number }[] }) {
  const sum = data.reduce((a, d) => a + d.v, 0) || 1;
  const R = 46, C = 2 * Math.PI * R;
  let off = 0;
  return (
    <div className="chart">
      <svg viewBox="0 0 290 150" role="img" aria-label={data.map((d) => `${d.label} ${d.v}`).join(', ')}>
        {data.map((d, i) => {
          const len = (d.v / sum) * C, mid = ((off + len / 2) / C) * 2 * Math.PI - Math.PI / 2;
          const el = (
            <g key={d.label}>
              <circle cx="145" cy="75" r={R} fill="none" stroke={CHART[i]} strokeWidth="30" strokeDasharray={`${Math.max(0, len - 1)} ${C}`} strokeDashoffset={-off} transform="rotate(-90 145 75)"><title>{`${d.label}: ${d.v}`}</title></circle>
              {d.v > 0 && <text x={145 + Math.cos(mid) * 72} y={75 + Math.sin(mid) * 68 + 4} textAnchor="middle">{d.v}</text>}
            </g>
          );
          off += len;
          return el;
        })}
      </svg>
      <Legend items={data.map((d) => d.label)} />
    </div>
  );
}

/** Comparison micro bar of list cards. */
export const MicroBar = ({ pct, tone = '' }: { pct: number; tone?: '' | 'warn' | 'bad' }) => <span className="bar"><i className={tone} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} /></span>;

export interface OvpCard { title: string; sub: string; count?: string; view?: ReactNode; rows?: ReactNode[][]; chart?: ReactNode; onClick?: () => void }

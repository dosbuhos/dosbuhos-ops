// Plain SVG charts for Reportes: real axes, labeled ticks, a legend, and a value on hover/tap.
// Drawn at the container's pixel width (ResizeObserver), so text stays sharp and legible on a phone.
import { useEffect, useRef, useState, type ReactNode } from 'react';

function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T | null>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(e => setW(Math.floor(e[0]!.contentRect.width)));
    ro.observe(el); setW(Math.floor(el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/** A round step (1, 2, 2.5 or 5 × 10^k) at or above v. */
const niceUp = (v: number) => { const p = 10 ** Math.floor(Math.log10(v)), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
/** The tightest round axis: 3 to 5 equal steps of a round size that reach at least v. */
export function niceAxis(v: number): { max: number; step: number } {
  if (v <= 0) return { max: 1, step: 0.25 };
  let best = { max: Infinity, step: 0 };
  for (const n of [3, 4, 5]) { const step = niceUp(v / n), max = step * n; if (max < best.max - 1e-9) best = { max, step }; }
  return best;
}
export const niceMax = (v: number) => niceAxis(v).max;
const ticks = (max: number) => { const { step } = niceAxis(max); const out: number[] = []; for (let t = 0; t <= max + step / 1000; t += step) out.push(t); return out; };

export interface Series { name: string; color: string; values: (number | null)[] }
export function Legend({ items }: { items: { name: string; color: string; line?: boolean }[] }) {
  return <div className="legend">{items.map(i => <span key={i.name}><i className={i.line ? 'line' : ''} style={{ background: i.color }} />{i.name}</span>)}</div>;
}

const css = (n: string) => (typeof document === 'undefined' ? '#888' : getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888');

/**
 * Vertical bars per period (stacked when there is more than one series, or side by side with `grouped`), with an
 * optional line on its own right-hand axis. `labels` name each period on the x axis.
 */
export function BarChart({ labels, bars, line, grouped = false, fmtBar, fmtLine, fmtTip, height = 240, title }: {
  labels: string[]; bars: Series[]; line?: Series; grouped?: boolean; height?: number; title: string;
  fmtBar: (v: number) => string; fmtLine?: (v: number) => string; fmtTip?: (v: number) => string;
}) {
  const tipFmt = fmtTip ?? fmtBar;
  const [ref, W] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const n = labels.length;
  const padL = 64, padT = 10, padB = 26;
  const lineVals = line ? line.values.filter((v): v is number => v !== null) : [];
  if (!lineVals.length) line = undefined;   // no data for the line: no right-hand axis either
  const padR = line ? 40 : 10;
  const iw = Math.max(0, W - padL - padR), ih = height - padT - padB;
  const totals = labels.map((_, i) => grouped ? Math.max(0, ...bars.map(b => b.values[i] ?? 0)) : bars.reduce((a, b) => a + (b.values[i] ?? 0), 0));
  const maxB = niceMax(Math.max(0, ...totals));
  const maxL = niceMax(Math.max(4, ...lineVals));   // counts: at least 0–4 so every tick is a whole number
  const slot = n ? iw / n : 0, bw = Math.max(3, Math.min(34, slot * (grouped ? 0.78 : 0.6)));
  const x0 = (i: number) => padL + slot * i + (slot - bw) / 2;
  const yB = (v: number) => padT + ih - (v / maxB) * ih, yL = (v: number) => padT + ih - (v / maxL) * ih;
  const every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(iw / 56))));   // x labels that fit
  const muted = css('--muted'), grid = css('--grid'), ink = css('--ink');
  const tip = hover === null ? null : (
    <div className="ctip" style={{ left: Math.min(Math.max(padL + slot * hover + slot / 2, 90), W - 90) }}>
      <b>{labels[hover]}</b>
      {bars.map(b => <div key={b.name}><i style={{ background: b.color }} />{b.name}: {b.values[hover] === null || b.values[hover] === undefined ? 'sin dato' : tipFmt(b.values[hover]!)}</div>)}
      {line && fmtLine && <div><i className="line" style={{ background: line.color }} />{line.name}: {line.values[hover] === null ? 'sin dato' : fmtLine(line.values[hover]!)}</div>}
    </div>);
  return (
    <div ref={ref} className="svgchart" onMouseLeave={() => setHover(null)}>
      {W > 0 && (
        <svg width={W} height={height} role="img" aria-label={title}>
          {ticks(maxB).map(t => <g key={t}>
            <line x1={padL} x2={W - padR} y1={yB(t)} y2={yB(t)} stroke={grid} />
            <text x={padL - 6} y={yB(t) + 4} textAnchor="end" fontSize={11} fill={muted}>{fmtBar(t)}</text>
          </g>)}
          {line && fmtLine && ticks(maxL).map(t => <text key={t} x={W - padR + 6} y={yL(t) + 4} fontSize={11} fill={muted}>{fmtLine(t)}</text>)}
          {labels.map((l, i) => {
            let acc = 0;
            return <g key={l + i}>
              {grouped
                ? bars.map((b, j) => { const v = b.values[i]; if (v === null || v === undefined) return null; const w = bw / bars.length; return <rect key={b.name} x={x0(i) + j * w} y={yB(v)} width={Math.max(1, w - 2)} height={Math.max(0, padT + ih - yB(v))} rx={2} fill={b.color} />; })
                : bars.map(b => { const v = b.values[i] ?? 0; const y = yB(acc + v), h = yB(acc) - y; acc += v; return h > 0 ? <rect key={b.name} x={x0(i)} y={y} width={bw} height={h} fill={b.color} rx={2} /> : null; })}
              {i % every === 0 && <text x={padL + slot * i + slot / 2} y={height - 8} textAnchor="middle" fontSize={11} fill={muted}>{l}</text>}
              <rect x={padL + slot * i} y={padT} width={slot} height={ih} fill={hover === i ? ink : 'transparent'} opacity={hover === i ? 0.06 : 1}
                onMouseEnter={() => setHover(i)} onClick={() => setHover(hover === i ? null : i)} />
            </g>;
          })}
          {line && (() => {
            const pts = line.values.map((v, i) => (v === null ? null : [padL + slot * i + slot / 2, yL(v)] as const));
            const segs: string[] = []; let cur = '';
            pts.forEach(p => { if (!p) { if (cur) segs.push(cur); cur = ''; return; } cur += `${cur ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; });
            if (cur) segs.push(cur);
            return <g pointerEvents="none">
              {segs.map((d, k) => <path key={k} d={d} fill="none" stroke={line.color} strokeWidth={2.2} strokeLinejoin="round" />)}
              {pts.map((p, k) => p && <circle key={k} cx={p[0]} cy={p[1]} r={3} fill={line.color} />)}
            </g>;
          })()}
        </svg>)}
      {tip}
    </div>
  );
}

/** Horizontal bars, one row per item, with the value written at the end of each bar and an optional reference line. */
export function HBarChart({ rows, fmt, refValue, refLabel, title }: {
  rows: { label: string; value: number | null; color: string; note?: ReactNode }[]; fmt: (v: number) => string; refValue?: number; refLabel?: string; title: string;
}) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const max = niceMax(Math.max(refValue ?? 0, ...rows.map(r => r.value ?? 0)));
  const labelW = Math.min(220, Math.max(110, W * 0.36)), valW = 70, rowH = 34;
  const iw = Math.max(0, W - labelW - valW);
  const H = rows.length * rowH + 22, muted = css('--muted'), grid = css('--grid'), ink = css('--ink');
  const x = (v: number) => labelW + (v / max) * iw;
  const clip = (s: string) => { const room = Math.floor(labelW / 6.6); return s.length > room ? `${s.slice(0, room - 1)}…` : s; };
  return (
    <div ref={ref} className="svgchart">
      {W > 0 && (
        <svg width={W} height={H} role="img" aria-label={title}>
          {ticks(max).map(t => <g key={t}><line x1={x(t)} x2={x(t)} y1={0} y2={rows.length * rowH} stroke={grid} /><text x={x(t)} y={H - 6} textAnchor="middle" fontSize={11} fill={muted}>{fmt(t)}</text></g>)}
          {rows.map((r, i) => <g key={r.label}>
            <text x={labelW - 8} y={i * rowH + rowH / 2 + 4} textAnchor="end" fontSize={12} fill={ink}><title>{r.label}</title>{clip(r.label)}</text>
            {r.value !== null && <rect x={labelW} y={i * rowH + 8} width={Math.max(2, x(r.value) - labelW)} height={rowH - 16} rx={3} fill={r.color} />}
            <text x={r.value === null ? labelW + 4 : x(r.value) + 6} y={i * rowH + rowH / 2 + 4} fontSize={12} fill={r.value === null ? muted : ink}>{r.value === null ? 'sin reservaciones' : fmt(r.value)}</text>
          </g>)}
          {refValue !== undefined && <g>
            <line x1={x(refValue)} x2={x(refValue)} y1={0} y2={rows.length * rowH} stroke={css('--warn')} strokeDasharray="4 3" strokeWidth={1.5} />
            {refLabel && <text x={Math.min(x(refValue) + 4, W - 4)} y={10} textAnchor={x(refValue) > W - 120 ? 'end' : 'start'} fontSize={11} fill={css('--warn')}>{refLabel}</text>}
          </g>}
        </svg>)}
    </div>
  );
}

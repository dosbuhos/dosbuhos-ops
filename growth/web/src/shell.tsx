// The house layout pieces shared by every page: the dark band with the page's key numbers, a stat, the period
// arrows, verdict chips and the phone sheet. Spanish for staff; every number is real data or a dash.
import { useEffect, type ReactNode } from 'react';

export function Band({ title, sub, prev, next, right, children }: { title: string; sub?: string; prev?: (() => void) | null; next?: (() => void) | null; right?: ReactNode; children?: ReactNode }) {
  return (
    <section className="band">
      <div className="band-in">
        <div className="period">
          {prev !== undefined && <button className="arrow" aria-label="Periodo anterior" onClick={prev ?? undefined} disabled={!prev}>‹</button>}
          <h1>{title}{sub && <small>· {sub}</small>}</h1>
          {next !== undefined && <button className="arrow" aria-label="Periodo siguiente" onClick={next ?? undefined} disabled={!next}>›</button>}
          {right}
        </div>
        {children && <div className="stats">{children}</div>}
      </div>
    </section>
  );
}

export function Stat({ label, value, note, tone, children }: { label: string; value: ReactNode; note?: ReactNode; tone?: 'up' | 'down'; children?: ReactNode }) {
  return (
    <div className="stat">
      <div className="l">{label}</div>
      <div className="v">{value}</div>
      {children}
      {note && <div className={`n${tone ? ` ${tone}` : ''}`}>{note}</div>}
    </div>
  );
}

const V: Record<string, [string, string]> = {
  rinde: ['v-good', 'Rinde'], vigilar: ['v-watch', 'Vigilar'], pierde: ['v-bad', 'Pierde dinero'], sin_datos: ['v-none', 'Sin medir'], pausada: ['v-none', 'En pausa'],
};
export function VerdictChip({ k, label }: { k: string; label?: string }) {
  const [cls, l] = V[k] ?? ['v-none', label ?? k];
  return <span className={`verdict ${cls}`}><i aria-hidden="true" />{label ?? l}</span>;
}

/** A bottom sheet for phones; closes with Escape or the scrim. */
export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', k); const o = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', k); document.body.style.overflow = o; };
  }, [onClose]);
  return (
    <>
      <div className="sheet-scrim" onClick={onClose} />
      <section className="sheet" role="dialog" aria-modal="true" aria-label={label}><div className="grab" />{children}</section>
    </>
  );
}

/** True when the screen is wide enough for a side panel (matches the CSS breakpoint). */
export const wide = () => typeof matchMedia === 'function' && matchMedia('(min-width: 1024px)').matches;

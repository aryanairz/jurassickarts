import { useRef, useState, type KeyboardEvent } from 'react'
import { DAYS, longDay, MONTHS, now, parts, plus, ymd, type Ymd } from '../lib/time'
import { cx } from './kit'
/** One month at a time. Arrow keys move between days. */
export function Calendar({ value, onChange, free, ahead = 90 }: { value: Ymd | null; onChange: (d: Ymd) => void; free: (d: Ymd) => boolean; ahead?: number }) {
  const today = now().day, last = plus(today, ahead), t = parts(value ?? today), [view, setView] = useState({ y: t.y, m: t.m }), grid = useRef<HTMLTableElement>(null)
  // whole weeks, running on into the next month; weeks that are already over are left out
  const first = ymd(view.y, view.m, 1), n = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate(), rows = Math.ceil((parts(first).wd + n) / 7), from = plus(first, -parts(first).wd), all = Array.from({ length: rows * 7 }, (_, i) => plus(from, i)), weeks = Array.from({ length: rows }, (_, w) => all.slice(w * 7, w * 7 + 7)).filter(w => w[6] >= today), cells = weeks.flat()
  const can = (d: Ymd) => d >= today && d <= last && free(d), here = cells.filter(can), tab = value && here.includes(value) ? value : here[0], prev = first > today, next = ymd(view.y, view.m + 1, 1) <= last, move = (n: number) => { const p = parts(ymd(view.y, view.m + n, 1)); setView({ y: p.y, m: p.m }) }
  const key = (e: KeyboardEvent, d: Ymd) => { const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!n) return; e.preventDefault(); let q = plus(d, n); for (let i = 0; i < 14 && q >= today && q <= last && !can(q); i++) q = plus(q, Math.sign(n)); if (!can(q)) return; const p = parts(q); if (!cells.includes(q)) setView({ y: p.y, m: p.m }); requestAnimationFrame(() => grid.current?.querySelector<HTMLButtonElement>(`[data-d="${q}"]`)?.focus()) }
  const Arrow = ({ d, on, l }: { d: number; on: boolean; l: string }) => <button type="button" aria-label={l} disabled={!on} onClick={() => move(d)} className="step"><svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true" style={d < 0 ? { transform: 'scaleX(-1)' } : undefined}><path d="m1.5 1.5 6.5 6.5-6.5 6.5" stroke="currentColor" strokeWidth="2.4" fill="none" /></svg></button>
  return (
    <div>
      <div className="flex items-center justify-between"><p className="text-[18px] font-[700]" aria-live="polite">{MONTHS[view.m]} {view.y}</p><div className="flex gap-1.5"><Arrow d={-1} on={prev} l="Previous month" /><Arrow d={1} on={next} l="Next month" /></div></div>
      <table ref={grid} className="mt-3 w-full table-fixed border-separate border-spacing-1"><thead><tr>{DAYS.map(d => <th key={d} scope="col" className="pb-1 text-[13px] font-[500] text-mute"><abbr title={d} className="no-underline">{d.slice(0, 2)}</abbr></th>)}</tr></thead>
        <tbody>{weeks.map(w => <tr key={w[0]}>{w.map(d => { const p = parts(d), out = p.m !== view.m; return <td key={d} className="p-0">{(can(d) || !out) && <button type="button" data-d={d} tabIndex={d === tab ? 0 : -1} disabled={!can(d)} aria-pressed={d === value} aria-label={longDay(d)} onClick={() => onChange(d)} onKeyDown={e => key(e, d)} className={cx('pick !min-h-[46px] w-full !no-underline tabular-nums', d === today && 'shadow-[inset_0_-3px_0_var(--orange)]')}>{out && <span className="mr-1 text-[12.5px]">{MONTHS[p.m].slice(0, 3)}</span>}{p.d}</button>}</td> })}</tr>)}</tbody></table>
    </div>
  )
}

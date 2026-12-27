import { useEffect, useRef, type CSSProperties } from 'react'
import { calm, world } from '../world/store'
import { pic } from '../lib/file'
import { MARK } from '../lib/mark'
import { ROAD_D, spot, STOP_AT } from '../lib/road'
import { REX } from '../lib-sil'
export const cx = (...a: (string | false | undefined | null)[]) => a.filter(Boolean).join(' ')
/** The road texture and leafy edge live next to the page, or packed inside it in the one-file version. */
const abs = (p: string) => `url(${new URL(pic(p), document.baseURI).href})` // written out in full, because the style sheet lives in another folder
export const paintVars = { '--grain': abs('tex/road-a.webp'), '--leaf': abs('img/edge.webp') } as CSSProperties
export const Icon = ({ s, className, flip }: { s: { d: string; w: number; h: number }; className?: string; flip?: boolean }) => <svg viewBox={`0 0 ${s.w} ${s.h}`} className={className} aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}><path d={s.d} fill="currentColor" fillRule="evenodd" /></svg>
export const Mark = ({ className }: { className?: string }) => <Icon s={MARK} className={className} />
/** The yellow diamond with our running T. rex. The tail is long and light, so the animal is centred by weight, not by its outline. */
export const Diamond = ({ size = 44 }: { size?: number }) => <span className="relative inline-block shrink-0" style={{ width: size, height: size }} aria-hidden="true"><span className="absolute inset-[14%] rotate-45 rounded-[9%] bg-yellow" style={{ boxShadow: `inset 0 0 0 ${size * 0.03}px var(--yellow), inset 0 0 0 ${size * 0.055}px var(--ink)` }} /><Icon s={REX} flip className="absolute left-[20.5%] top-[41%] w-[66%] text-ink" /></span>
/** Diamond and name together. The letters' middle is below the middle of their box (the dot of the i), so they are lifted to sit level with the sign. */
export const Logo = ({ size = 48, className }: { size?: number; className?: string }) => <span className="flex shrink-0 items-center" style={{ gap: size * 0.24 }}><Diamond size={size} /><Mark className={cx('-translate-y-[9%] text-paper', className)} /></span>
/** Plants along the top of a solid section, cut from our own 3D ferns and palms. */
export const Leaves = ({ color, flip, down }: { color: string; flip?: boolean; down?: boolean }) => <span aria-hidden="true" className="pointer-events-none absolute -inset-x-px block h-[clamp(64px,7.4vw,118px)]" style={{ background: color, [down ? 'top' : 'bottom']: 'calc(100% - 3px)', transform: `${flip ? 'scaleX(-1)' : ''} ${down ? 'scaleY(-1)' : ''}`, WebkitMask: 'var(--leaf) 50% 100% / auto 100% repeat-x', mask: 'var(--leaf) 50% 100% / auto 100% repeat-x' }} />
/** Plus and minus, for counting people. */
export function Count({ value, min = 0, max = 99, label, onChange }: { value: number; min?: number; max?: number; label: string; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label={label}>
      <button type="button" className="step" aria-label={'One fewer: ' + label} disabled={value <= min} onClick={() => onChange(value - 1)}><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M1 7h12" stroke="currentColor" strokeWidth="2.4" /></svg></button>
      <output className="w-[44px] text-center text-[20px] font-[700] tabular-nums" aria-live="polite">{value}</output>
      <button type="button" className="step" aria-label={'One more: ' + label} disabled={value >= max} onClick={() => onChange(value + 1)}><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="2.4" /></svg></button>
    </div>
  )
}
/** The road from the 3D world, seen from above. It shows how far along the page you are, and each dot jumps to that stop. */
export function TrackMap({ stage, names, onGo, className }: { stage: number; names: string[]; onGo: (k: number) => void; className?: string }) {
  const kart = useRef<SVGCircleElement>(null), gone = useRef<SVGPathElement>(null)
  useEffect(() => {
    let raf = 0, last = ''; const L = gone.current!.getTotalLength()
    const draw = () => { if (!kart.current || !gone.current) return; raf = requestAnimationFrame(draw); const k = world.kart, key = k.toFixed(1); if (key === last) return; last = key; const [x, y] = spot(k); kart.current.setAttribute('cx', String(x)); kart.current.setAttribute('cy', String(y)); gone.current.style.strokeDashoffset = String(L * (1 - Math.max(0, Math.min(1, k / 310.5)))) }
    gone.current!.style.strokeDasharray = String(L); draw(); return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <nav aria-label="Page sections" className={cx('relative aspect-[132/85]', className)}>
      <svg viewBox="-8 -8 132 85" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
        <path d={ROAD_D} fill="none" stroke="var(--paper)" strokeOpacity=".45" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /><path ref={gone} d={ROAD_D} fill="none" stroke="var(--paper)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        {STOP_AT.map((s, k) => { const [x, y] = spot(s); return <circle key={k} cx={x} cy={y} r="2.7" fill="var(--paper)" /> })}
        <circle ref={kart} r="4.4" fill="var(--orange)" />
      </svg>
      {STOP_AT.map((s, k) => { const [x, y] = spot(s); return <button key={k} type="button" onClick={() => onGo(k)} aria-label={names[k]} title={names[k]} aria-current={k === stage ? 'step' : undefined} className="absolute h-[28px] w-[28px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: ((x + 8) / 132) * 100 + '%', top: ((y + 8) / 85) * 100 + '%' }} /> })}
    </nav>
  )
}
/** Headline that slides in, one span per line. */
export const Drift = ({ lines, as: T = 'h2', className, id }: { lines: string[]; as?: 'h1' | 'h2'; className?: string; id?: string }) => <T id={id} className={cx('drift', className)}>{lines.map((l, i) => <span key={i}>{l}{i < lines.length - 1 ? ' ' : ''}</span>)}</T>
export { calm }

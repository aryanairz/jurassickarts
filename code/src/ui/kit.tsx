import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { go, SITE } from '../data'
import type { Link } from '../content'
import { calm, world } from '../world/store'
import { pic } from '../lib/file'
import { MARK } from '../lib/mark'
import { ROAD_D, spot } from '../lib/road'
import { REX } from '../lib-sil'
export const cx = (...a: (string | false | undefined | null)[]) => a.filter(Boolean).join(' ')
/** The road texture and leafy edge live next to the page, or packed inside it in the one-file version. */
const abs = (p: string) => `url(${new URL(pic(p), document.baseURI).href})` // written out in full, because the style sheet lives in another folder
export const paintVars = { '--grain': abs('tex/road-a.webp'), '--leaf': abs('img/edge.webp') } as CSSProperties
export const Icon = ({ s, className, flip }: { s: { d: string; w: number; h: number }; className?: string; flip?: boolean }) => <svg viewBox={`0 0 ${s.w} ${s.h}`} className={className} aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}><path d={s.d} fill="currentColor" fillRule="evenodd" /></svg>
export const Mark = ({ className }: { className?: string }) => <Icon s={MARK} className={className} />
/** The yellow diamond with our running T. rex. The tail is long and light, so the body sits over the middle, the same as on the road sign in the 3D scene. */
export const Diamond = ({ size = 44 }: { size?: number }) => <span className="relative inline-block shrink-0" style={{ width: size, height: size }} aria-hidden="true"><span className="absolute inset-[14%] rotate-45 rounded-[9%] bg-yellow" style={{ boxShadow: `inset 0 0 0 ${size * 0.022}px var(--yellow), inset 0 0 0 ${size * 0.045}px var(--ink)` }} /><Icon s={REX} flip className="absolute left-[22.6%] top-[40.9%] w-[61%] text-ink" /></span>
/** Diamond and name together. The letters' middle is below the middle of their box (the dot of the i), so they are lifted to sit level with the sign. */
export const Logo = ({ size = 48, className }: { size?: number; className?: string }) => <span className="flex shrink-0 items-center" style={{ gap: size * 0.24 }}><Diamond size={size} /><Mark className={cx('-translate-y-[9%] text-paper', className)} /></span>
/** Plants along the top of a solid section, cut from our own 3D ferns and palms. */
export const Leaves = ({ color }: { color: string }) => <span aria-hidden="true" className="pointer-events-none absolute -inset-x-px block h-[clamp(64px,7.4vw,118px)]" style={{ background: color, bottom: 'calc(100% - 3px)', WebkitMask: 'var(--leaf) 50% 100% / auto 100% repeat-x', mask: 'var(--leaf) 50% 100% / auto 100% repeat-x' }} />
/** Booking happens on the track's own booking page, in a new tab. */
export const BookLink = ({ children = SITE.bookLabel, className }: { children?: ReactNode; className?: string }) => <a className={cx('btn', className)} href={SITE.book} target="_blank" rel="noopener">{children}</a>
/** A link from the content file. Booking opens in a new tab. A phone or email link without words shows the number or address. */
export const Go = ({ link, className }: { link?: Link; className?: string }) => link?.to ? <a className={className} href={go(link.to)} {...(link.to === 'book' && { target: '_blank', rel: 'noopener' })}>{link.label || (link.to === 'phone' ? SITE.phone : link.to === 'email' ? SITE.email : 'Open')}</a> : null
/** A small track map. The kart on it shows how far along the page you are, and each dot goes to that stop. */
export function TrackMap({ stage, names, at, onGo, className }: { stage: number; names: string[]; /** where in the 3D world each stop is */ at: number[]; onGo: (k: number) => void; className?: string }) {
  const kart = useRef<SVGCircleElement>(null), gone = useRef<SVGPathElement>(null), along = (k: number) => 24 + (k / (names.length - 1)) * 262
  useEffect(() => {
    let raf = 0, last = ''; const L = gone.current!.getTotalLength()
    const draw = () => { if (!kart.current || !gone.current) return; raf = requestAnimationFrame(draw); let j = 0; while (j < at.length - 2 && world.at > at[j + 1]) j++; const s = along(j + (world.at - at[j]) / (at[j + 1] - at[j])), key = s.toFixed(1); if (key === last) return; last = key; const [x, y] = spot(s); kart.current.setAttribute('cx', String(x)); kart.current.setAttribute('cy', String(y)); gone.current.style.strokeDashoffset = String(L * (1 - Math.max(0, Math.min(1, s / 310.5)))) }
    gone.current!.style.strokeDasharray = String(L); draw(); return () => cancelAnimationFrame(raf)
  }, [])
  const dots = names.map((n, k) => [n, ...spot(along(k))] as const)
  return (
    <nav aria-label="Page sections" className={cx('relative aspect-[132/85]', className)}>
      <svg viewBox="-8 -8 132 85" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
        <path d={ROAD_D} fill="none" stroke="var(--paper)" strokeOpacity=".45" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /><path ref={gone} d={ROAD_D} fill="none" stroke="var(--paper)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        {dots.map(([n, x, y]) => <circle key={n} cx={x} cy={y} r="2.7" fill="var(--paper)" />)}
        <circle ref={kart} r="4.4" fill="var(--orange)" />
      </svg>
      {dots.map(([n, x, y], k) => <button key={n} type="button" onClick={() => onGo(k)} aria-label={n} title={n} aria-current={k === stage ? 'step' : undefined} className="absolute h-[28px] w-[28px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: ((x + 8) / 132) * 100 + '%', top: ((y + 8) / 85) * 100 + '%' }} />)}
    </nav>
  )
}
/** Headline that slides in, one span per line. */
export const Drift = ({ lines, as: T = 'h2', className, id }: { lines: string[]; as?: 'h1' | 'h2'; className?: string; id?: string }) => <T id={id} className={cx('drift', className)}>{lines.map((l, i) => <span key={i}>{l}{i < lines.length - 1 ? ' ' : ''}</span>)}</T>
export { calm }

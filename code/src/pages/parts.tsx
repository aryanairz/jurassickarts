import { useEffect, useRef, type ReactNode } from 'react'
import { LINK } from '../data'
import { world } from '../world/store'
import { cx, Drift, Leaves } from '../ui/kit'
type Off = [number, number, number]
type Pane = { stage: number; off: Off; bar?: number; size?: number }
/** Which openings on to the 3D world are on screen right now, and how much of each. */
const seen = new Map<Element, { h: number; get: () => Pane }>()
let was: Element | null = null
function settle() {
  let best: Element | null = null, h = 0; for (const [e, v] of seen) if (v.h > h) { best = e; h = v.h }
  const had = world.show; world.show = !!best || seen.size === 0; if (!best) return
  const p = seen.get(best)!.get(), far = Math.abs(world.tp - p.stage) > 0.01; world.off = p.off; world.size = p.size; if (best !== was || far) { was = best; world.bar = p.bar ?? -1; world.tp = p.stage; world.stage = p.stage; if (had) world.cut = true; world.emit() }
}
/** An opening on to the 3D world. The world behind it goes to the given moment of the race. */
export function View({ stage, off, bar, size, className, children, label }: Pane & { className?: string; children?: ReactNode; label?: string }) {
  const root = useRef<HTMLElement>(null), pane = useRef<Pane>({ stage, off, bar, size }); pane.current = { stage, off, bar, size }
  useEffect(() => { const e = root.current!, io = new IntersectionObserver(x => { const r = x[x.length - 1]; seen.set(e, { h: r.isIntersecting ? r.intersectionRect.height : 0, get: () => pane.current }); settle() }, { threshold: [0, 0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1] }); seen.set(e, { h: e.getBoundingClientRect().top < innerHeight ? 1 : 0, get: () => pane.current }); settle(); io.observe(e); return () => { io.disconnect(); seen.delete(e); if (was === e) was = null; if (!seen.size) { world.show = true; world.bar = -1; world.size = undefined } } }, [])
  useEffect(settle, [stage, off[0], off[1], off[2], size])
  return <section ref={root} aria-label={label} className={cx('relative', className)}>{children}</section>
}
/** Dark fade at the foot of a scene so text stays readable. */
export const Fade = () => <div className="pointer-events-none absolute -inset-x-px inset-y-0 bg-[linear-gradient(to_top,rgb(12_16_8/.90),rgb(12_16_8/.62)_44%,rgb(12_16_8/.30)_66%,transparent_84%)] sm:bg-[linear-gradient(to_top,rgb(12_16_8/.88),rgb(12_16_8/.46)_32%,transparent_62%)]" />
export const H2 = ({ lines, className }: { lines: string[]; className?: string }) => <Drift lines={lines} className={cx('text-[clamp(48px,7vw,116px)]', className)} />
/** Page opener: the title over the live scene. `split` puts the children beside the title on a phone held sideways. */
export function Hero({ lines, text, children, short, split, ...pane }: Pane & { lines: string[]; text?: ReactNode; children?: ReactNode; short?: boolean; split?: boolean }) {
  return (
    <View {...pane} className={cx('flex items-end', short ? 'min-h-[80svh]' : 'min-h-[100svh]')}>
      <Fade /><div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(12_16_8/.55),transparent_46%)] max-sm:hidden" /><div className="pointer-events-none absolute inset-x-0 top-0 h-[170px] bg-[linear-gradient(to_bottom,rgb(12_16_8/.6),transparent)]" />
      <div className={cx('wide pointer-events-none relative pb-[clamp(96px,11vw,170px)] pt-40 low:pb-[76px] low:pt-[68px]', split && 'low:grid low:grid-cols-[minmax(0,1fr)_minmax(0,350px)] low:items-end low:gap-x-8')}><div><Drift as="h1" lines={lines} className="cast text-[clamp(48px,15.8vw,60px)] sm:text-[clamp(60px,9.6vw,164px)] !leading-[.94] low:text-[48px]" />{text && <div className="shade mt-5 low:mt-2 max-w-[46ch] text-[clamp(18px,1.4vw,21px)] font-[500] leading-[1.5]">{text}</div>}</div>{children && <div className={cx('pointer-events-auto mt-7', split ? 'low:mt-0' : 'low:mt-4')}>{children}</div>}</div>
    </View>
  )
}
/** The solid part of a page, under its scene. Plants grow over the edge between them. */
export const Solid = ({ children }: { children: ReactNode }) => <section data-solid className="solid relative z-10"><Leaves color="var(--ground)" /><div className="wide relative pb-[clamp(36px,3.5vw,56px)] pt-[clamp(56px,7vw,112px)]">{children}</div></section>
type Row = [string, ReactNode]
export const WAIVER: Row = ['Waiver', <>Every racer signs one online. A parent or guardian signs for anyone under 18. <a className="link whitespace-nowrap font-[700]" href={LINK.waiver}>Sign the waiver</a></>]
/** A heading and a short table of plain facts. */
export const Facts = ({ lines, rows }: { lines: string[]; rows: Row[] }) => <Solid><div className="grid gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-16"><H2 lines={lines} /><dl className="border-b">{rows.map(([a, b]) => <div key={a} className="grid gap-x-6 gap-y-1 border-t py-5 sm:grid-cols-[110px_1fr]"><dt className="text-[19px] font-[700]">{a}</dt><dd className="text-[18px]">{b}</dd></div>)}</dl></div></Solid>

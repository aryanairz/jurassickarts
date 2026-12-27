import { useEffect, useRef, type ReactNode } from 'react'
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
export const Fade = () => <div className="pointer-events-none absolute -inset-x-px inset-y-0 bg-[linear-gradient(to_top,rgb(12_16_8/.88),rgb(12_16_8/.46)_32%,transparent_62%)]" />
export const H2 = ({ lines, className }: { lines: string[]; className?: string }) => <Drift lines={lines} className={cx('text-[clamp(48px,7vw,116px)]', className)} />
/** Page opener: the title over the live scene. */
export function Hero({ lines, text, children, aside, short, ...pane }: Pane & { lines: string[]; text?: ReactNode; children?: ReactNode; aside?: ReactNode; short?: boolean }) {
  return (
    <View {...pane} className={cx('flex items-end', short ? 'min-h-[80svh]' : 'min-h-[100svh]')}>
      <Fade /><div className="pointer-events-none absolute inset-x-0 top-0 h-[170px] bg-[linear-gradient(to_bottom,rgb(12_16_8/.6),transparent)]" />
      <div className="wide pointer-events-none relative grid gap-8 pb-[clamp(96px,11vw,170px)] pt-40 lg:grid-cols-[1.15fr_.85fr] lg:items-end"><div><Drift as="h1" lines={lines} className="cast text-[clamp(48px,15.8vw,60px)] sm:text-[clamp(60px,9.6vw,164px)] !leading-[.94]" />{text && <div className="shade mt-5 max-w-[46ch] text-[clamp(18px,1.4vw,21px)] font-[500] leading-[1.5]">{text}</div>}{children && <div className="pointer-events-auto mt-7">{children}</div>}</div>{aside && <div className="pointer-events-auto">{aside}</div>}</div>
    </View>
  )
}
/** A scene in the middle of a page, with a heading and something to do. */
export const Scene = ({ lines, text, children, label, ...pane }: Pane & { lines: string[]; text?: ReactNode; children?: ReactNode; label: string }) => <View {...pane} label={label} className="flex min-h-[100svh] items-end"><Fade /><div className="wide pointer-events-none relative pb-[clamp(96px,11vw,170px)] pt-32"><Drift lines={lines} className="cast text-[clamp(52px,8.2vw,140px)] !leading-[.94]" />{text && <p className="shade mt-5 max-w-[46ch] text-[clamp(18px,1.4vw,21px)] font-[500] leading-[1.5]">{text}</p>}<div className="pointer-events-auto mt-7">{children}</div></div></View>
/** A solid part of the page. Plants grow over the edges it shares with a scene above and below. */
export const Solid = ({ children, below = true }: { children: ReactNode; below?: boolean }) => <section data-solid className="solid relative z-10"><Leaves color="var(--ground)" />{below && <Leaves color="var(--ground)" down flip />}<div className={cx('wide relative pt-[clamp(56px,7vw,112px)]', below ? 'pb-[clamp(56px,7vw,112px)]' : 'pb-[clamp(36px,3.5vw,56px)]')}>{children}</div></section>

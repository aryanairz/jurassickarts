import { useEffect, useRef, type ReactNode } from 'react'
import type { Block, Fact, Info, Note } from '../content'
import { pricesOf } from '../data'
import { pic } from '../lib/file'
import { world } from '../world/store'
import { cx, Drift, Go, Leaves } from '../ui/kit'
type Off = [number, number, number]
type Pane = { stage: number; off: Off; bar?: number }
/** Which openings on to the 3D world are on screen right now, and how much of each. */
const seen = new Map<Element, { h: number; get: () => Pane }>()
let was: Element | null = null
function settle() {
  let best: Element | null = null, h = 0; for (const [e, v] of seen) if (v.h > h) { best = e; h = v.h }
  const had = world.show; world.show = !!best || seen.size === 0; if (!best) return
  const p = seen.get(best)!.get(), far = Math.abs(world.tp - p.stage) > 0.01; world.off = p.off; if (best !== was || far) { was = best; world.bar = p.bar ?? -1; world.tp = p.stage; world.stage = p.stage; if (had) world.cut = true; world.emit() }
}
/** An opening on to the 3D world. The world behind it goes to the given moment of the race. */
export function View({ stage, off, bar, className, children, label }: Pane & { className?: string; children?: ReactNode; label?: string }) {
  const root = useRef<HTMLElement>(null), pane = useRef<Pane>({ stage, off, bar }); pane.current = { stage, off, bar }
  useEffect(() => { const e = root.current!, io = new IntersectionObserver(x => { const r = x[x.length - 1]; seen.set(e, { h: r.isIntersecting ? r.intersectionRect.height : 0, get: () => pane.current }); settle() }, { threshold: [0, 0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1] }); seen.set(e, { h: e.getBoundingClientRect().top < innerHeight ? 1 : 0, get: () => pane.current }); settle(); io.observe(e); return () => { io.disconnect(); seen.delete(e); if (was === e) was = null; if (!seen.size) { world.show = true; world.bar = -1 } } }, [])
  useEffect(settle, [stage, off[0], off[1], off[2]])
  return <section ref={root} aria-label={label} className={cx('relative', className)}>{children}</section>
}
/** Dark fade at the foot of a scene so text stays readable. */
export const Fade = () => <div className="pointer-events-none absolute -inset-x-px inset-y-0 bg-[linear-gradient(to_top,rgb(12_16_8/.90),rgb(12_16_8/.62)_44%,rgb(12_16_8/.30)_66%,transparent_84%)] sm:bg-[linear-gradient(to_top,rgb(12_16_8/.88),rgb(12_16_8/.46)_32%,transparent_62%)]" />
export const H2 = ({ lines, className, as }: { lines: string[]; className?: string; as?: 'h1' | 'h2' }) => <Drift as={as} lines={lines} className={cx('text-[clamp(48px,7vw,116px)]', className)} />
/** Page opener: the title over the live scene. `split` puts the children beside the title on a phone held sideways. */
export function Hero({ lines, text, children, split, ...pane }: Pane & { lines: string[]; text?: ReactNode; children?: ReactNode; split?: boolean }) {
  return (
    <View {...pane} className={"flex min-h-[100svh] items-end"}>
      <Fade /><div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(12_16_8/.55),transparent_46%)] max-sm:hidden" /><div className="pointer-events-none absolute inset-x-0 top-0 h-[170px] bg-[linear-gradient(to_bottom,rgb(12_16_8/.6),transparent)]" />
      <div className={cx('wide pointer-events-none relative pb-[clamp(96px,11vw,170px)] pt-40 low:pb-[76px] low:pt-[68px]', split && 'low:grid low:grid-cols-[minmax(0,1fr)_minmax(0,350px)] low:items-end low:gap-x-8')}><div><Drift as="h1" lines={lines} className="cast text-[clamp(48px,15.8vw,60px)] sm:text-[clamp(60px,9.6vw,164px)] !leading-[.94] low:text-[48px]" />{text && <div className="shade mt-5 low:mt-2 max-w-[46ch] text-[clamp(18px,1.4vw,21px)] font-[500] leading-[1.5]">{text}</div>}</div>{children && <div className={cx('pointer-events-auto mt-7', split ? 'low:mt-0' : 'low:mt-4')}>{children}</div>}</div>
    </View>
  )
}
/** The solid part of a page, under its scene. Plants grow over the edge between them. */
export const Solid = ({ children }: { children: ReactNode }) => <section data-solid className="solid relative z-10"><Leaves color="var(--ground)" /><div className="wide relative pb-[clamp(36px,3.5vw,56px)] pt-[clamp(56px,7vw,112px)]">{children}</div></section>
/** Blocks of facts, one short line each, with prices lined up on the right. */
export const Blocks = ({ list, className = 'sm:grid-cols-2 lg:grid-cols-3' }: { list: Fact[]; className?: string }) => (
  <ul className={cx('grid gap-x-12', className)}>{list.map((r, i) => (
    <li key={i} className="border-t border-current/25 pb-8 pt-5 text-[19px] leading-[1.45]">
      <h3 className="text-[24px]">{r.name}</h3>{r.text && <p className="mt-1 opacity-75">{r.text}</p>}
      {r.lines && <ul className="mt-2.5 grid gap-1.5">{r.lines.map((l, k) => <li key={k}>{l}</li>)}</ul>}
      {pricesOf(r).length > 0 && <dl className="mt-2.5 grid content-start gap-1.5">{pricesOf(r).map((p, k) => <div key={k} className="flex justify-between gap-6"><dt>{p.name}</dt><dd className="font-[700] tabular-nums">{p.price}</dd></div>)}</dl>}
      <Go link={r.link} className="link mt-2.5 inline-block font-[700] pointer-coarse:py-2" />
    </li>))}</ul>
)
const NAME = 'big text-[clamp(34px,3vw,46px)]'
/** Everything about a race or a party: what is the same at both locations, then a light panel for each location with what is different there. */
export const Facts = ({ info, children }: { info: Info; children?: ReactNode }) => (
  <Solid>
    <H2 lines={[info.title]} className="!text-[clamp(48px,6vw,96px)]" />
    {info.both.length > 0 && <section aria-label={info.bothTitle} className="mt-10"><h3 className={NAME}>{info.bothTitle}</h3><div className="mt-5"><Blocks list={info.both} className="sm:grid-cols-2 xl:grid-cols-4" /></div></section>}
    <div className={cx('mt-6 grid items-start gap-6', info.groups.length > 1 && 'md:grid-cols-2')}>{info.groups.map((p, i) => (
      <section key={i} aria-label={p.name} className="rounded-[4px] bg-paper px-[clamp(20px,2.6vw,40px)] pt-[clamp(24px,2.6vw,36px)] text-ink"><h3 className={NAME}>{p.name}</h3><div className="mt-5"><Blocks list={p.list} className={info.groups.length > 1 ? '' : 'sm:grid-cols-2'} /></div></section>))}</div>
    {children}
  </Solid>
)
/** One line of text that ends in a link. */
export const NoteLine = ({ note, className }: { note?: Note; className?: string }) => note?.text || note?.link ? <p className={cx('max-w-[68ch] text-[19px]', className)}>{note.text} <Go link={note.link} className="link whitespace-nowrap font-[700]" /></p> : null
/** Sections someone added: any of a heading, text, a picture and a button. */
export const Sections = ({ list }: { list: Block[] }) => <>{list.map((b, i) => (
  <section key={i} className={cx('grid items-center gap-x-16 gap-y-7', b.image && (b.heading || b.text || b.button) && 'md:grid-cols-2')}>
    {(b.heading || b.text || b.button) && <div>
      {b.heading && <h2 className="text-[clamp(34px,3.6vw,56px)]">{b.heading}</h2>}
      {b.text && <div className={cx('grid max-w-[68ch] gap-4 text-[19px]', b.heading && 'mt-5')}>{b.text.split(/\n\s*\n/).map((p, k) => <p key={k} className="whitespace-pre-line">{p}</p>)}</div>}
      {b.button && <p className="mt-6"><Go link={b.button} className="btn" /></p>}</div>}
    {b.image && <img src={pic(b.image)} alt={b.alt || ''} loading="lazy" className="max-h-[70vh] w-full rounded-[4px] object-cover" />}
  </section>))}</>
/** The added sections of a page with a scene. */
export const Extra = ({ list }: { list: Block[] }) => list.length > 0 ? <section data-solid className="solid relative z-10"><div className="wide grid gap-y-20 border-t pb-20 pt-16 max-sm:gap-y-14">{<Sections list={list} />}</div></section> : null

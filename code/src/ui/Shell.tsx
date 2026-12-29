import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import anime from 'animejs'
import { AnimatePresence, motion } from 'motion/react'
import { isText, visit, type Page } from '../lib/router'
import { calm, world } from '../world/store'
import { C, EMAIL, go, PHONE, PLACES, SITE } from '../data'
import { pic } from '../lib/file'
import { ask } from '../world/start'
import { status } from '../lib/time'
import { KART, REX } from '../lib-sil'
import { BookLink, cx, Go, Icon, Logo } from './kit'
const NAV: [string, Page][] = [...(['race', 'parties', 'rides', 'games', 'visit'] as const).map((id): [string, Page] => [C.menu[id], id]), ...C.pages.filter(p => p.inMenu).map((p): [string, Page] => [p.title, p.slug])]
/** Loading: the T. rex chases the kart across a road, and the kart's position is the real progress. */
function Loading() {
  const [gone, setGone] = useState(world.ready || world.flat), run = useRef<HTMLDivElement>(null), num = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const v = { n: 0 }, paint = () => { if (run.current) run.current.style.left = `calc(${v.n}% - ${v.n * 0.9}px)`; if (num.current) num.current.textContent = Math.round(v.n) + '%' }
    const sync = () => { if (world.flat) { setGone(true); return } anime.remove(v); anime({ targets: v, n: world.ready ? 100 : Math.max(v.n, world.pct * 0.97), duration: world.ready ? 420 : 600, easing: 'easeOutQuad', update: paint, complete: () => { if (world.ready) setGone(true) } }) }
    sync(); const off = world.on(sync)
    const bob = calm || !run.current ? null : anime({ targets: run.current.querySelectorAll('svg'), translateY: [0, -5], rotate: [0, -1.5], duration: 150, direction: 'alternate', loop: true, easing: 'easeInOutSine', delay: (_: unknown, i: number) => i * 70 })
    return () => { off(); bob?.pause() }
  }, [])
  return <AnimatePresence>{!gone && (
    <motion.div className="fixed inset-0 z-[70] flex flex-col justify-center bg-ground" exit={{ y: calm ? 0 : '-100%' }} transition={{ duration: calm ? 0 : 0.6, ease: [0.7, 0, 0.2, 1] }} role="status" aria-label="Loading">
      <div className="wide"><div className="-ml-[var(--g)] overflow-hidden pl-[var(--g)]"><div className="relative h-[120px]"><div ref={run} className="absolute bottom-0 left-0 w-[90px]"><Icon s={KART} className="absolute bottom-0 left-0 w-[64px] text-orange" /><Icon s={REX} className="absolute bottom-0 right-[104px] w-[250px] max-w-none text-paper" /></div></div></div><p className="mt-3 flex justify-between border-t-2 border-paper pt-4 text-[18px] font-[600]"><span>Loading</span><span ref={num} className="tabular-nums">0%</span></p></div>
    </motion.div>)}</AnimatePresence>
}
/** True once page content can slide under the header, so the header gets its own background. On pages with a pinned 3D scene that is when the pinned 3D scene lets go. */
function useSolid(page: Page) {
  const [on, set] = useState(false)
  useEffect(() => { let raf = 0; const look = () => { raf = 0; const pin = document.querySelector('[data-pin]'); set(!pin ? scrollY > 24 : pin.getBoundingClientRect().bottom < innerHeight - 2) }, ask = () => { raf ||= requestAnimationFrame(look) }; const t = setTimeout(ask, 420); ask(); addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); return () => { clearTimeout(t); cancelAnimationFrame(raf); removeEventListener('scroll', ask); removeEventListener('resize', ask) } }, [page]); return on
}
/** Added pages or longer names can make the menu too wide for the screen. Then the menu button takes over, as on a phone. */
function useRoom(row: RefObject<HTMLDivElement | null>) {
  const [fits, set] = useState(true)
  useLayoutEffect(() => {
    const look = () => { const e = row.current; if (!e) return; const [logo, side] = e.children as unknown as HTMLElement[], [nav, book] = side.children as unknown as HTMLElement[], pad = parseFloat(getComputedStyle(e).paddingLeft) * 2; set(!nav.offsetWidth || logo.offsetWidth + nav.offsetWidth + book.offsetWidth + pad + 48 <= e.offsetWidth) }
    look(); let on = true; document.fonts?.ready.then(() => on && look()); addEventListener('resize', look); return () => { on = false; removeEventListener('resize', look) }
  }, []); return fits
}
function Menu({ page, room }: { page: Page; room: boolean }) {
  const box = useRef<HTMLDialogElement>(null), close = () => box.current?.close()
  useEffect(close, [page])
  return (
    <>
      <button type="button" className={cx('pointer-events-auto -mr-2.5 flex h-[44px] w-[44px] items-center justify-center', room && 'lg:hidden')} aria-label="Open the menu" onClick={() => box.current?.showModal()}><svg width="24" height="18" viewBox="0 0 24 18" aria-hidden="true"><path d="M0 1.5h24M0 9h24M0 16.5h24" stroke="currentColor" strokeWidth="2.4" /></svg></button>
      <dialog ref={box} aria-label="Menu" className="pointer-events-auto m-0 h-dvh max-h-none w-full max-w-none overscroll-contain bg-ground px-[var(--g)] pb-[clamp(16px,4svh,32px)] text-paper backdrop:bg-transparent">
        <div className="flex min-h-full flex-col">
          <div className="flex h-[72px] shrink-0 items-center justify-between low:h-14"><Logo size={44} className="h-[20px]" /><button type="button" onClick={close} aria-label="Close the menu" className="-mr-2.5 flex h-[44px] w-[44px] items-center justify-center"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 2l16 16M18 2 2 18" stroke="currentColor" strokeWidth="2.4" /></svg></button></div>
          <div className="flex flex-1 flex-col low:flex-row low:gap-10"><nav aria-label="All pages" className="mt-[clamp(8px,3svh,24px)] low:mt-0 low:flex-1"><ul>{([['Home', 'home'], ...NAV] as [string, Page][]).map(([l, id]) => <li key={id} className="border-t"><a href={'#' + id} onClick={close} aria-current={page === id ? 'page' : undefined} className={cx('big block py-[clamp(11px,2.3svh,16px)] text-[clamp(40px,12vw,58px)] low:py-2.5 low:text-[34px]', page === id && 'text-orange')}>{l}</a></li>)}</ul></nav>
          <div className="mt-auto grid gap-[clamp(8px,2.6svh,20px)] pt-6 low:mt-0 low:flex-1 low:content-start low:pt-3"><p className="text-[16px]">{PLACES.map((p, i) => <span key={p.city} className="block"><b className="font-[700]">{p.city}</b> {status(i).text}</span>)}</p><a className="inline-flex min-h-[44px] items-center justify-self-start text-[20px] font-[700]" href={go('phone')}>{PHONE}</a><BookLink /></div></div>
        </div>
      </dialog>
    </>
  )
}
export function Header({ page }: { page: Page }) {
  const [, tick] = useState(0), solid = useSolid(page), tall = useTall(), row = useRef<HTMLDivElement>(null), room = useRoom(row); useEffect(() => world.on(() => tick(n => n + 1)), [])
  const hide = page === 'home' && world.stage === 0 && (!world.flat || tall) && !solid
  return (
    <>
      {!isText(page) && <Loading />}
      <header className={cx('pointer-events-none fixed inset-x-0 top-0 z-40 transition-colors duration-200', solid && 'bg-ground')}>
        <div ref={row} className="wide flex h-[72px] items-center justify-between gap-4 low:h-14">
          <a href="#home" onClick={() => page === 'home' && visit('home')} aria-label="Jurassic Karts, home" className="pointer-events-auto">{([[48, 'max-sm:hidden', 'h-[23px]'], [42, 'sm:hidden', 'h-[17px] max-[369px]:hidden']] as const).map(([size, on, mark]) => <span key={size} className={cx('block', on)}><Logo size={size} className={cx('transition-opacity duration-300', mark, hide && 'opacity-0')} /></span>)}</a>
          <div className="flex shrink-0 items-center gap-2 sm:gap-4 lg:gap-8">
            <nav aria-label="Pages" className={cx('pointer-events-auto hidden items-center gap-8 whitespace-nowrap text-[16px] font-[600] lg:flex', !solid && 'shade', !room && 'invisible absolute right-0')}>{NAV.map(([l, id]) => <a key={id} href={'#' + id} aria-current={page === id ? 'page' : undefined} className={cx('py-2 underline-offset-[7px] hover:underline', page === id && 'underline decoration-orange decoration-2')}>{l}</a>)}</nav>
            <BookLink className="sm pointer-events-auto" />
            <Menu page={page} room={room} />
          </div>
        </div>
      </header>
      {world.flat && <Still tall={tall} />}
    </>
  )
}
/** Taller than wide: the same limit the 3D view uses to place the name. */
const TALL = matchMedia('(max-aspect-ratio: 21/20)')
function useTall() { const [v, set] = useState(TALL.matches); useEffect(() => { const on = () => set(TALL.matches); TALL.addEventListener('change', on); return () => TALL.removeEventListener('change', on) }, []); return v }
/** The simple version: a picture of each moment, shown while the 3D is on its way or instead of it. The old picture stays until the next one has arrived. */
function Still({ tall }: { tall: boolean }) {
  const want = pic(tall ? `img/p${world.stage}.webp` : `img/s${world.stage}.jpg`), [src, setSrc] = useState('')
  useEffect(() => { let on = true; const im = new Image(); im.onload = () => { if (on) setSrc(want) }; im.src = want; return () => { on = false } }, [want])
  return <div className={cx('fixed inset-0 z-[1] bg-ground bg-cover', tall ? 'bg-top' : 'bg-center')} style={{ backgroundImage: src ? `url(${src})` : undefined }} aria-hidden="true" />
}
/** For anyone who was given pictures and wants the 3D anyway. */
function Load3D() {
  const [, tick] = useState(0), [on, setOn] = useState(false); useEffect(() => world.on(() => tick(n => n + 1)), [])
  if (!world.flat || world.why === 'none' || (world.run && !on)) return null
  return <p className="mt-10">{world.run ? <span role="status" className="btn line sm tabular-nums">Loading 3D {world.pct}%</span> : <button type="button" className="btn line sm" onClick={() => { setOn(true); ask() }}>Load 3D</button>}</p>
}
/** Footer links: plain text for a mouse, with a finger-sized area on touch screens. */
const TAP = 'inline-block hover:underline pointer-coarse:py-2.5'
export function Footer({ page }: { page: Page }) {
  return (
    <footer data-solid className="solid relative z-10 text-[16px]">
      <div className="wide pb-8 pt-14">
        <div className={cx('grid gap-x-10 gap-y-10 sm:grid-cols-2', page !== 'visit' && 'lg:grid-cols-[1.3fr_1fr_1.2fr_.7fr]', page !== 'home' && page !== 'rides' && page !== 'visit' && 'border-t pt-14')}>
          <div><a href="#home" aria-label="Jurassic Karts, home" className="inline-block"><Logo size={52} className="h-[24px]" /></a>
            <p className="mt-5 grid justify-items-start gap-1 pointer-coarse:mt-3 pointer-coarse:gap-0"><a className={cx(TAP, 'text-[20px] font-[700]')} href={go('phone')}>{PHONE}</a><a className={TAP} href={'mailto:' + EMAIL}>{EMAIL}</a><span className="mt-2 grid grid-cols-[auto_auto] gap-x-6 gap-y-1 pointer-coarse:mt-0 pointer-coarse:gap-y-0">{SITE.socials.map((l, i) => <Go key={i} link={l} className={cx(TAP, 'justify-self-start')} />)}</span></p></div>
          {page !== 'visit' && PLACES.map((p, i) => <div key={p.city}><h2 className="!font-sans !text-[17px] !font-[700] !leading-[1.3] !tracking-normal !normal-case" style={{ fontStretch: '100%' }}>{p.city}</h2><address className="mt-2 not-italic">{[p.name, ...p.address].map(l => <span key={l} className="block">{l}</span>)}</address><p className="mt-2">{status(i).text}</p><a className="link mt-2 inline-block pointer-coarse:mt-0 pointer-coarse:py-2.5" href={p.map}>Directions</a></div>)}
          <ul className={cx('grid content-start gap-2 max-sm:grid-cols-2 pointer-coarse:gap-y-0', page === 'visit' && 'gap-x-10 sm:grid-cols-2')}>{NAV.map(([l, id]) => <li key={id}><a className={TAP} href={'#' + id}>{l}</a></li>)}{SITE.footer.map((l, i) => <li key={'f' + i}><Go link={l} className={TAP} /></li>)}</ul>
        </div>
        <Load3D />
        <div className="mt-14 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 text-[14px] text-paper/70 pointer-coarse:gap-y-0"><p>{SITE.smallPrint}</p><p className="flex flex-wrap gap-x-6">{[...C.pages.filter(p => !p.inMenu).map(p => [p.slug, p.title]), ['privacy', C.privacy.title], ['terms', C.terms.title]].map(([id, l]) => <a key={id} className={TAP} href={go('#' + id)}>{l}</a>)}</p></div>
      </div>
    </footer>
  )
}

import { useEffect, useRef, useState } from 'react'
import anime from 'animejs'
import { AnimatePresence, motion } from 'motion/react'
import { visit, type Page } from '../lib/router'
import { calm, world } from '../world/store'
import { EMAIL, LINK, PHONE, PLACES, TEL } from '../data'
import { pic } from '../lib/file'
import { edit, useBooking } from '../lib/booking'
import { clock, nearDay, status } from '../lib/time'
import { KART, REX } from '../lib-sil'
import { cx, Icon, Logo } from './kit'
const NAV: [string, Page][] = [['Racing', 'race'], ['Parties', 'parties'], ['Locations', 'visit']]
/** Loading: the T. rex chases the kart across a road, and the kart's position is the real progress. */
function Loading() {
  const [gone, setGone] = useState(world.ready), run = useRef<HTMLDivElement>(null), num = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const v = { n: 0 }, paint = () => { if (run.current) run.current.style.left = `calc(${v.n}% - ${v.n * 0.9}px)`; if (num.current) num.current.textContent = Math.round(v.n) + '%' }
    const sync = () => { anime.remove(v); anime({ targets: v, n: world.ready ? 100 : Math.max(v.n, world.pct * 0.97), duration: world.ready ? 420 : 600, easing: 'easeOutQuad', update: paint, complete: () => { if (world.ready) setGone(true) } }) }
    sync(); const off = world.on(sync)
    const bob = calm || !run.current ? null : anime({ targets: run.current.querySelectorAll('svg'), translateY: [0, -5], rotate: [0, -1.5], duration: 150, direction: 'alternate', loop: true, easing: 'easeInOutSine', delay: (_: unknown, i: number) => i * 70 })
    return () => { off(); bob?.pause() }
  }, [])
  return <AnimatePresence>{!gone && (
    <motion.div className="fixed inset-0 z-[70] flex flex-col justify-center bg-ground" exit={{ opacity: 0 }} transition={{ duration: 0.7 }} role="status" aria-label="Loading">
      <div className="wide"><div className="-ml-[var(--g)] overflow-hidden pl-[var(--g)]"><div className="relative h-[120px]"><div ref={run} className="absolute bottom-0 left-0 w-[90px]"><Icon s={KART} className="absolute bottom-0 left-0 w-[64px] text-orange" /><Icon s={REX} className="absolute bottom-0 right-[104px] w-[250px] max-w-none text-paper" /></div></div></div><p className="mt-3 flex justify-between border-t-2 border-paper pt-4 text-[18px] font-[600]"><span>Loading</span><span ref={num} className="tabular-nums">0%</span></p></div>
    </motion.div>)}</AnimatePresence>
}
/** True once page content can slide under the header, so the header gets its own background. On the home page that is when the pinned 3D scene lets go. */
function useSolid(page: Page) {
  const [on, set] = useState(false)
  useEffect(() => { let raf = 0; const look = () => { raf = 0; const pin = page === 'home' && document.querySelector('[data-pin]'); set(page !== 'home' ? scrollY > 24 : !!pin && pin.getBoundingClientRect().bottom < innerHeight - 2) }, ask = () => { raf ||= requestAnimationFrame(look) }; const t = setTimeout(ask, 420); ask(); addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); return () => { clearTimeout(t); cancelAnimationFrame(raf); removeEventListener('scroll', ask); removeEventListener('resize', ask) } }, [page]); return on
}
function Menu({ page }: { page: Page }) {
  const box = useRef<HTMLDialogElement>(null), { pass } = useBooking(), close = () => box.current?.close()
  useEffect(close, [page])
  return (
    <>
      <button type="button" className="pointer-events-auto -mr-2.5 flex h-[44px] w-[44px] items-center justify-center lg:hidden" aria-label="Open the menu" onClick={() => box.current?.showModal()}><svg width="24" height="18" viewBox="0 0 24 18" aria-hidden="true"><path d="M0 1.5h24M0 9h24M0 16.5h24" stroke="currentColor" strokeWidth="2.4" /></svg></button>
      <dialog ref={box} aria-label="Menu" className="pointer-events-auto m-0 h-dvh max-h-none w-full max-w-none bg-ground px-[var(--g)] pb-8 text-paper backdrop:bg-transparent">
        <div className="flex h-full flex-col">
          <div className="flex h-[72px] shrink-0 items-center justify-between"><Logo size={44} className="h-[20px]" /><button type="button" onClick={close} aria-label="Close the menu" className="-mr-2.5 flex h-[44px] w-[44px] items-center justify-center"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 2l16 16M18 2 2 18" stroke="currentColor" strokeWidth="2.4" /></svg></button></div>
          <nav aria-label="All pages" className="mt-6"><ul>{([['Home', 'home'], ...NAV] as [string, Page][]).map(([l, id]) => <li key={id} className="border-t"><a href={'#' + id} onClick={close} aria-current={page === id ? 'page' : undefined} className={cx('big block py-4 text-[clamp(40px,12vw,58px)]', page === id && 'text-orange')}>{l}</a></li>)}</ul></nav>
          <div className="mt-auto grid gap-5 pt-8"><p className="text-[16px]">{PLACES.map((p, i) => <span key={p.city} className="block"><b className="font-[700]">{p.city}</b> {status(i).text}</span>)}</p><a className="text-[20px] font-[700]" href={TEL}>{PHONE}</a><a href="#book" onClick={close} className="btn">{pass ? 'See your booking' : 'Book a race'}</a></div>
        </div>
      </dialog>
    </>
  )
}
export function Header({ page }: { page: Page }) {
  const [, tick] = useState(0), { pass } = useBooking(), solid = useSolid(page); useEffect(() => world.on(() => tick(n => n + 1)), [])
  const hide = page === 'home' && world.stage === 0 && !world.failed && !solid
  return (
    <>
      <Loading />
      <header className={cx('pointer-events-none fixed inset-x-0 top-0 z-40 transition-colors duration-200', solid && 'bg-ground')}>
        <div className="wide flex h-[72px] items-center justify-between gap-4">
          <a href="#home" onClick={() => page === 'home' && visit('home')} aria-label="Jurassic Karts, home" className="pointer-events-auto">{([[48, 'max-sm:hidden', 'h-[23px]'], [42, 'sm:hidden', 'h-[17px] max-[369px]:hidden']] as const).map(([size, on, mark]) => <span key={size} className={cx('block', on)}><Logo size={size} className={cx('transition-opacity duration-300', mark, hide && 'opacity-0')} /></span>)}</a>
          <div className="flex shrink-0 items-center gap-2 sm:gap-4 lg:gap-8">
            <nav aria-label="Pages" className={cx('pointer-events-auto hidden items-center gap-8 text-[16px] font-[600] lg:flex', !solid && 'shade')}>{NAV.map(([l, id]) => <a key={id} href={'#' + id} aria-current={page === id ? 'page' : undefined} className={cx('py-2 underline-offset-[7px] hover:underline', page === id && 'underline decoration-orange decoration-2')}>{l}</a>)}</nav>
            {pass && page !== 'book' && <a href="#book" className="btn alt sm pointer-events-auto max-[1199px]:!hidden">Your {pass.kind}: {nearDay(pass.day!)}, {clock(pass.time!)}</a>}
            {page !== 'book' && <a href="#book" onClick={() => edit({ kind: page === 'parties' ? 'party' : 'race' })} className="btn sm pointer-events-auto">Book<span className="max-sm:hidden">&nbsp;a {page === 'parties' ? 'party' : 'race'}</span></a>}
            <Menu page={page} />
          </div>
        </div>
      </header>
      {world.failed && <Still />}
    </>
  )
}
/** Without WebGL, each moment falls back to a picture of itself. */
function Still() { const [note, setNote] = useState(true); useEffect(() => { const t = setTimeout(() => setNote(false), 9000); return () => clearTimeout(t) }, []); return <><div className="fixed inset-0 z-[1] bg-cover bg-center max-sm:bg-[position:64%_50%]" style={{ backgroundImage: `url(${pic(`img/m${world.stage}.jpg`)})` }} aria-hidden="true" />{note && <p data-solid role="status" className="fixed bottom-3 left-1/2 z-50 w-max max-w-[90%] -translate-x-1/2 rounded-[3px] bg-ink/90 px-3 py-1.5 text-center text-[14px]">3D could not load, so these are still images.</p>}</> }
export function Footer({ page }: { page: Page }) {
  return (
    <footer data-solid className="solid relative z-10 text-[16px]">
      <div className="wide pb-8 pt-14">
        <div className={cx('grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1.2fr_.7fr]', page !== 'home' && page !== 'book' && 'border-t pt-14')}>
          <div><a href="#home" aria-label="Jurassic Karts, home" className="inline-block"><Logo size={52} className="h-[24px]" /></a>
            <p className="mt-5 grid justify-items-start gap-1"><a className="text-[20px] font-[700] hover:underline" href={TEL}>{PHONE}</a><a className="hover:underline" href={'mailto:' + EMAIL}>{EMAIL}</a><a className="hover:underline" href={LINK.insta}>Instagram</a></p></div>
          {PLACES.map((p, i) => <div key={p.city}><h2 className="!font-sans !text-[17px] !font-[700] !leading-[1.3] !tracking-normal !normal-case" style={{ fontStretch: '100%' }}>{p.city}</h2><address className="mt-2 not-italic">{p.name}<br />{p.lines[0]}<br />{p.lines[1]}</address><p className="mt-2">{status(i).text}</p><a className="link mt-2 inline-block" href={p.map}>Directions</a></div>)}
          <ul className="grid content-start gap-2">{NAV.map(([l, id]) => <li key={id}><a className="hover:underline" href={'#' + id}>{l}</a></li>)}<li><a className="hover:underline" href="#book">Book a race</a></li><li><a className="hover:underline" href={LINK.waiver}>Waiver</a></li><li><a className="hover:underline" href={LINK.loyalty}>Loyalty rewards</a></li></ul>
        </div>
        <p className="mt-14 text-[14px] text-paper/70">Concept site, not affiliated with Jurassic Karts. Bookings are a demo.</p>
      </div>
    </footer>
  )
}

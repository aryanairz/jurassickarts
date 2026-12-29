import { useEffect, useRef, useState, type ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { AnimatePresence, motion } from 'motion/react'
import { calm, world } from '../world/store'
import { PLACES } from '../data'
import { edit } from '../lib/booking'
import { status } from '../lib/time'
import { visit } from '../lib/router'
import { WORD_A, WORD_B } from '../lib/mark'
import { cx, Drift, Icon, TrackMap } from '../ui/kit'
import { PriceList } from '../ui/Signs'
gsap.registerPlugin(ScrollTrigger)
/** The moments of the race where the page stops. The ride passes through 1 and 3 on the way. */
const AT = [0, 2, 4, 5], N = AT.length - 1, NAMES = ['Home', 'Prices', 'Locations', 'Parties']
const ride = (progress: number) => { const f = progress * N, k = Math.min(N - 1, Math.floor(f)); return AT[k] + (AT[k + 1] - AT[k]) * (f - k) }
const P = ({ children, short }: { children: ReactNode; short?: boolean }) => <p className={cx(short && 'short-hide', 'shade mt-4 low:mt-2 max-w-[42ch] text-[clamp(18px,1.4vw,21px)] font-[500] leading-[1.5]')}>{children}</p>
const H = ({ lines }: { lines: string[] }) => <Drift lines={lines} className="short-sm cast text-[clamp(52px,min(8.2vw,18svh),140px)] !leading-[.96]" />
const Tracks = () => (
  <ul className="pointer-events-auto mt-7 grid w-full max-w-[860px] gap-x-12 gap-y-5 sm:grid-cols-2 low:mt-4 low:gap-x-5">
    {PLACES.map((p, i) => (
      <li key={p.city} className="shade border-t border-paper/50 pt-4"><h3 className="big text-[clamp(32px,3.4vw,52px)]">{p.city}</h3><p className="short-hide mt-2 font-[600]">{p.name}</p><p>{status(i).text}</p>
        <p className="mt-4 flex items-center gap-6 low:mt-3 low:gap-3"><button type="button" className="btn sm" onClick={() => { edit({ kind: 'race', place: i }); visit('book') }}>Book {p.city}</button><a className="link inline-flex min-h-[44px] items-center font-[600] low:text-[15px]" href={p.map}>Directions</a></p></li>))}
  </ul>
)
export default function Home() {
  const root = useRef<HTMLDivElement>(null), [i, setI] = useState(0), [flat, setFlat] = useState(world.failed)
  useEffect(() => {
    world.show = true; world.off = null; world.bar = -1; world.words = true; world.cut = true; const off = world.on(() => setFlat(world.failed))
    const st = ScrollTrigger.create({ trigger: root.current, start: 'top top', end: 'bottom bottom', snap: calm ? undefined : { snapTo: 1 / N, duration: { min: 0.35, max: 1.0 }, delay: 0.10, ease: 'power2.inOut' }, onUpdate: s => { world.tp = ride(s.progress); const k = Math.round(s.progress * N); if (AT[k] !== world.stage) { world.stage = AT[k]; world.emit() } setI(k) } })
    const k0 = Math.round(st.progress * N); world.tp = ride(st.progress); world.stage = AT[k0]; setI(k0); world.emit(); return () => { st.kill(); off(); world.words = false }
  }, [])
  const go = (k: number) => { const el = root.current!; window.scrollTo({ top: el.offsetTop + (k / N) * (el.offsetHeight - innerHeight), behavior: calm ? 'auto' : 'smooth' }) }
  const STOP: ReactNode[] = [
    <>{flat && <span className="mb-6 flex w-full max-w-[1100px] flex-wrap items-end gap-x-[3%] gap-y-3 max-sm:mb-0"><Icon s={WORD_A} className="flat-a shade w-[56%]" /><Icon s={WORD_B} className="flat-b shade w-[38%]" /></span>}<Icon s={WORD_B} className="tall mb-5 w-full drop-shadow-[0_2px_18px_rgb(10_14_6/.6)]" /><p className="shade big text-[clamp(34px,4.6vw,78px)]">Indoor drift karts</p><P short>Dinosaur-themed racing for toddlers, kids and adults. Tracks in McAllen and Mercedes, Texas.</P><p className="pointer-events-auto mt-6 flex flex-wrap gap-3 low:mt-4"><a className="btn" href="#book">Book a race</a><a className="btn alt" href="#race">Prices</a></p></>,
    <><H lines={['Races from $15']} /><P short>Prices are per racer.</P><PriceList className="pointer-events-auto mt-6 w-full max-w-[560px] low:mt-4" /></>,
    <><H lines={['Two locations']} /><Tracks /></>,
    <><H lines={['Bring the', 'whole pack.']} /><P>Birthdays, teams, or just a very big family. Pick the day and what you want to do.</P><p className="pointer-events-auto mt-6 flex flex-wrap gap-3 low:mt-4"><a className="btn" href="#parties">Plan a party</a><a className="btn alt" href="#race">Prices and rules</a></p></>,
  ]
  return (
    <div ref={root} data-pin className="relative h-[480svh]"><h1 className="sr-only">Jurassic Karts, indoor drift karts in McAllen and Mercedes, Texas</h1>
      <div className="pointer-events-none sticky top-0 h-[100svh] overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(12_16_8/.84),rgb(12_16_8/.52)_38%,rgb(12_16_8/.20)_58%,transparent_74%)] sm:bg-[linear-gradient(to_top,rgb(12_16_8/.74),rgb(12_16_8/.20)_34%,transparent_56%)]" /><div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(12_16_8/.5),transparent_46%)] transition-opacity duration-500 max-sm:hidden" style={{ opacity: i === 0 ? 0 : 1 }} /><div className="absolute inset-x-0 top-0 h-[150px] bg-[linear-gradient(to_bottom,rgb(12_16_8/.6),transparent)]" />
        <AnimatePresence mode="wait">
          <motion.div key={i} className="absolute inset-x-[var(--g)] bottom-[116px] top-[80px] flex flex-col items-start justify-end sm:bottom-10 sm:right-[230px] low:bottom-5 low:right-[152px] low:top-[60px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>{STOP[i]}</motion.div>
        </AnimatePresence>
        <TrackMap stage={i} stops={AT} names={NAMES} onGo={go} className="pointer-events-auto !absolute bottom-5 right-[var(--g)] w-[116px] sm:bottom-10 sm:w-[164px] low:bottom-5 low:w-[116px]" />
        <p className="shade absolute bottom-6 left-[var(--g)] text-[15px] font-[600] transition-opacity duration-300 sm:hidden" style={{ opacity: i === 0 ? 1 : 0 }}>Scroll</p>
      </div>
    </div>
  )
}

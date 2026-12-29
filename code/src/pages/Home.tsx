import { useEffect, useState, type ReactNode } from 'react'
import { world } from '../world/store'
import { C, PLACES, slug } from '../data'
import { status } from '../lib/time'
import { WORD_A, WORD_B } from '../lib/mark'
import { BookLink, cx, Drift, Go, Icon, TrackMap } from '../ui/kit'
import { PriceList } from '../ui/Signs'
import { Extra } from './parts'
import { Pinned } from './Pinned'
const T = C.home, NAMES = ['Home', 'Prices', C.menu.visit, T.lastTitle], AT = [0, 1, 2, 3], LEGS = [1.4, 2.2, 1.6]
const P = ({ children, short }: { children: ReactNode; short?: boolean }) => <p className={cx(short && 'short-hide', 'shade mt-4 low:mt-2 max-w-[42ch] whitespace-pre-line text-[clamp(18px,1.4vw,21px)] font-[500] leading-[1.5]')}>{children}</p>
const H = ({ lines }: { lines: string[] }) => <Drift lines={lines} className="short-sm cast text-[clamp(52px,min(8.2vw,18svh),140px)] !leading-[.96]" />
const Row = ({ children }: { children: ReactNode }) => <p className="pointer-events-auto mt-6 flex flex-wrap gap-3 low:mt-4">{children}</p>
const Tracks = () => (
  <ul className="pointer-events-auto mt-7 grid w-full max-w-[860px] gap-x-12 gap-y-5 max-sm:mt-3 max-sm:gap-y-3 sm:grid-cols-2 low:mt-3 low:gap-x-5">
    {PLACES.map((p, i) => (
      <li key={p.city} className="shade flex flex-col border-t border-paper/50 pt-4 max-sm:pt-2.5 low:pt-2"><h3 className="big text-[clamp(32px,3.4vw,52px)]">{p.city}</h3><p className="mt-2 font-[600] max-sm:mt-1"><span className="short-hide block">{p.name}</span>{status(i).text}</p><p className="max-w-[36ch] low:text-[15px]">{PLACES.length < 3 && p.short}</p>
        <p className="mt-auto flex flex-wrap gap-2.5 pt-4 max-sm:pt-2.5 low:pt-2"><a className="btn alt sm [text-shadow:none]" href={'#games/' + slug(p.city)}>Games and prices</a><a className="btn line sm [text-shadow:none]" href={p.map}>Directions</a></p></li>))}
  </ul>
)
export default function Home() {
  const [flat, setFlat] = useState(world.flat); useEffect(() => world.on(() => setFlat(world.flat)), [])
  const stops: ReactNode[] = [
    <>{flat && <span className="mb-6 flex w-full max-w-[1100px] flex-wrap items-end gap-x-[3%] gap-y-3 max-sm:mb-0 [@media(max-aspect-ratio:21/20)]:hidden"><Icon s={WORD_A} className="flat-a shade w-[56%]" /><Icon s={WORD_B} className="flat-b shade w-[38%]" /></span>}<Icon s={WORD_B} className="tall mb-5 w-full drop-shadow-[0_2px_18px_rgb(10_14_6/.6)]" /><p className="shade big text-[clamp(34px,4.6vw,78px)]">{T.tagline}</p>{T.intro && <P short>{T.intro}</P>}<Row><BookLink /><Go link={T.button} className="btn alt" /></Row></>,
    <><H lines={[T.pricesTitle]} />{T.pricesText && <P short>{T.pricesText}</P>}<PriceList className="mt-6 w-full max-w-[560px] low:mt-3 low:max-w-[320px]" /><Row><BookLink /></Row></>,
    <><H lines={[T.placesTitle]} /><Tracks /></>,
    <><H lines={[T.lastTitle]} />{T.lastText && <P>{T.lastText}</P>}<Row>{T.lastButtons.map((b, k) => <Go key={k} link={b} className="btn" />)}</Row></>,
  ]
  return <><Pinned at={AT} legs={LEGS} title="Jurassic Karts, indoor drift karts in McAllen and Mercedes, Texas" stops={stops} words>{(i, go) => <>
    <TrackMap stage={i} names={NAMES} at={AT} onGo={go} className="pointer-events-auto !absolute bottom-5 right-[var(--g)] w-[116px] sm:bottom-10 sm:w-[164px] low:bottom-5 low:w-[116px]" />
    {i === 0 && <p className="shade absolute bottom-6 left-[var(--g)] text-[15px] font-[600] sm:hidden">Scroll</p>}</>}</Pinned><Extra list={T.extra} /></>
}

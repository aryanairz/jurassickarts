import { useEffect, useRef, useState } from 'react'
import { ACTS, GAMES, PHONE, PLACES, TEL } from '../data'
import { calm, world } from '../world/store'
import { H2, Hero, Solid } from './parts'
const id = (city: string) => 'games-' + city.toLowerCase()
const jump = (city: string) => document.getElementById(id(city))?.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior })
/** Every game gets five seconds at the top of the page, over and over. Below it: what each location has, with prices. */
export default function Games() {
  const [k, setK] = useState(0), on = useRef(0), step = (d: number) => { on.current = 0; setK(n => (n + d + ACTS.length) % ACTS.length) }
  useEffect(() => { // the clock only runs while the scene is on screen
    if (calm) return; const tick = 250
    const t = setInterval(() => { if (!(world.ready || world.flat) || !world.show || document.hidden) return; on.current += tick; if (on.current >= 5000) step(1) }, tick); return () => clearInterval(t)
  }, [])
  // #games/mercedes opens the page at Mercedes
  useEffect(() => { const go = () => { const p = PLACES.find(q => location.hash === '#games/' + q.city.toLowerCase()); if (p) jump(p.city) }; const t = setTimeout(go); addEventListener('hashchange', go); return () => { clearTimeout(t); removeEventListener('hashchange', go) } }, [])
  return (
    <>
      <Hero stage={ACTS[k][1]} off={[0.17, ACTS[k][1] > 10 ? -0.06 : 0, -0.17]} lines={['Games']} text={<span className="flex items-center gap-4"><span className="pointer-events-auto flex shrink-0 gap-2">{([[-1, 'Previous game', 'M13 4 6 11l7 7'], [1, 'Next game', 'm9 4 7 7-7 7']] as const).map(([d, label, path]) => <button key={d} type="button" aria-label={label} onClick={() => step(d)} className="btn line !min-h-[46px] !w-[46px] !px-0"><svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true"><path d={path} /></svg></button>)}</span><span data-game className="text-[clamp(20px,2vw,30px)] font-[700] leading-[1.15]">{ACTS[k][0]}</span></span>}>
        <nav aria-label="Games by location" className="flex flex-wrap gap-3">{PLACES.map(p => <a key={p.city} href={'#games/' + p.city.toLowerCase()} onClick={() => jump(p.city)} className="btn alt">{p.city}</a>)}</nav>
      </Hero>
      <Solid>
        <div className="grid gap-y-20 max-sm:gap-y-14">{PLACES.map((p, i) => (
          <section key={p.city} id={id(p.city)} aria-label={p.city}>
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5"><div><H2 lines={[p.city]} className="!text-[clamp(48px,6vw,96px)]" /><p className="mt-3 text-[20px] font-[700]">{p.name}</p></div><a className="btn alt" href={p.map}>Directions</a></div>
            <ul className="mt-8 grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">{GAMES[i].list.map(r => (
              <li key={r.name} className="border-t py-5">
                <h3 className="text-[21px]">{r.name}</h3>{r.text && <p className="mt-1 text-paper/85">{r.text}</p>}
                {r.prices && <dl className="mt-2.5 grid content-start gap-1 text-[18px]">{r.prices.map(([a, b]) => <div key={a} className="flex justify-between gap-6"><dt>{a}</dt><dd className="font-[700] tabular-nums">{b}</dd></div>)}</dl>}
              </li>))}</ul>
          </section>))}</div>
        <p className="mt-12 max-w-[60ch] border-t pt-6 text-[18px]">Laser tag, the shooting gallery and flash pads depend on the location. Call <a className="link whitespace-nowrap font-[700]" href={TEL}>{PHONE}</a> to check.</p>
      </Solid>
    </>
  )
}

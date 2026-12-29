import { useEffect, useRef, useState } from 'react'
import { ACTS, C, PLACES, slug } from '../data'
import { calm, world } from '../world/store'
import { Blocks, Extra, H2, Hero, NoteLine, Solid } from './parts'
const id = (city: string) => 'games-' + slug(city)
const jump = (city: string) => document.getElementById(id(city))?.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior })
/** Every game gets five seconds at the top of the page, over and over. Below it: what each location has, with prices. */
export default function Games() {
  const [k, setK] = useState(0), on = useRef(0), step = (d: number) => { on.current = 0; setK(n => (n + d + ACTS.length) % ACTS.length) }
  useEffect(() => { // the clock only runs while the scene is on screen
    if (calm) return; const tick = 250
    const t = setInterval(() => { if (!(world.ready || world.flat) || !world.show || document.hidden) return; on.current += tick; if (on.current >= 5000) step(1) }, tick); return () => clearInterval(t)
  }, [])
  // #games/mercedes opens the page at Mercedes
  useEffect(() => { const go = () => { const p = PLACES.find(q => location.hash === '#games/' + slug(q.city)); if (p) jump(p.city) }; const t = setTimeout(go); addEventListener('hashchange', go); return () => { clearTimeout(t); removeEventListener('hashchange', go) } }, [])
  return (
    <>
      <Hero stage={ACTS[k][1]} off={[0.17, ACTS[k][1] > 10 ? -0.06 : 0, -0.17]} lines={[C.games.title]} text={<span className="flex items-center gap-4"><span className="pointer-events-auto flex shrink-0 gap-2">{([[-1, 'Previous game', 'M13 4 6 11l7 7'], [1, 'Next game', 'm9 4 7 7-7 7']] as const).map(([d, label, path]) => <button key={d} type="button" aria-label={label} onClick={() => step(d)} className="btn line !min-h-[46px] !w-[46px] !px-0"><svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true"><path d={path} /></svg></button>)}</span><span data-game className="text-[clamp(20px,2vw,30px)] font-[700] leading-[1.15]">{ACTS[k][0]}</span></span>}>
        <nav aria-label="Games by location" className="flex flex-wrap gap-3">{PLACES.map(p => <a key={p.city} href={'#games/' + slug(p.city)} onClick={() => jump(p.city)} className="btn alt">{p.city}</a>)}</nav>
      </Hero>
      <Solid>
        <div className="grid gap-y-20 max-sm:gap-y-14">{PLACES.map(p => (
          <section key={p.city} id={id(p.city)} aria-label={p.city}>
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5"><div><H2 lines={[p.city]} className="!text-[clamp(48px,6vw,96px)]" /><p className="mt-3 text-[20px] font-[700]">{p.name}</p></div><a className="btn alt" href={p.map}>Directions</a></div>
            <div className="mt-8"><Blocks list={p.games} /></div>
          </section>))}</div>
        <NoteLine note={C.games.note} className="mt-12" />
      </Solid>
      <Extra list={C.games.extra} />
    </>
  )
}

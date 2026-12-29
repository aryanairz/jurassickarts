import { useEffect, useState } from 'react'
import { GAMES, PLACES } from '../data'
import { cx } from '../ui/kit'
import { H2, Hero, Solid } from './parts'
const read = () => (location.hash === '#games/mercedes' ? 1 : 0)
/** What each location has, with prices. The two locations offer different things, so you pick one first. */
export default function Games() {
  const [i, setI] = useState(read), g = GAMES[i], other = PLACES[1 - i].city
  useEffect(() => { const on = () => location.hash.startsWith('#games') && setI(read()); addEventListener('hashchange', on); return () => removeEventListener('hashchange', on) }, [])
  return (
    <>
      <Hero stage={9 + i} off={[0.17, 0, -0.17]} lines={['Games']} text={<span className="block sm:min-h-[3em]">{g.text}</span>}>
        <nav aria-label="Choose a location" className="flex flex-wrap gap-3">{PLACES.map((p, k) => <a key={p.city} href={'#games/' + p.city.toLowerCase()} aria-current={k === i ? 'true' : undefined} className={cx('btn', k === i ? 'alt' : 'line')}>{p.city}</a>)}</nav>
      </Hero>
      <Solid>
        <div className="grid gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-16">
          <div><H2 lines={[PLACES[i].city]} /><p className="mt-5 text-[20px] font-[700]">{PLACES[i].name}</p><p className="mt-6 flex flex-wrap gap-3"><a className="btn alt" href={PLACES[i].map}>Directions</a></p></div>
          <div>
            <ul className="border-b">{g.list.map(r => (
              <li key={r.name} className="grid gap-x-8 gap-y-3 border-t py-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
                <div><h3 className="text-[21px]">{r.name}</h3>{r.text && <p className="mt-1 max-w-[44ch] text-paper/85">{r.text}</p>}</div>
                {r.prices && <dl className="grid content-start gap-1.5 text-[18px]">{r.prices.map(([a, b]) => <div key={a} className="flex justify-between gap-6"><dt>{a}</dt><dd className="font-[700] tabular-nums">{b}</dd></div>)}</dl>}
              </li>))}</ul>
            <p className="mt-6"><a className="link inline-block py-2" href={'#games/' + other.toLowerCase()} onClick={() => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })}>See games in {other}</a></p>
          </div>
        </div>
      </Solid>
    </>
  )
}

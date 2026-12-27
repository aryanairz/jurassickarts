import { useState } from 'react'
import { INFO, LINK, PLACES, PRICES } from '../data'
import { booking, edit, MAX } from '../lib/booking'
import { visit } from '../lib/router'
import { Count } from '../ui/kit'
import { DriftBar, SizeSwitch } from '../ui/Signs'
import { H2, Hero, Scene, Solid } from './parts'
/** The price board, multiplied by however many are racing. */
function Prices() {
  const d = booking().draft, [n, setN] = useState(Math.max(1, d.crew[1] + d.crew[2]))
  return (
    <div className="grid gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-16">
      <div><H2 lines={['Prices']} /><p className="mt-5 max-w-[34ch]">Kid and adult karts are the same price. Ask at the track about toddler karts.</p><div className="dark mt-7 flex items-center gap-5"><span className="text-[18px] font-[600]">Racers</span><Count label="racers" value={n} min={1} max={MAX} onChange={setN} /></div></div>
      <ul className="border-b">{PRICES.map(p => (
        <li key={p.min} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 whitespace-nowrap border-t py-5 sm:gap-x-9 sm:py-6"><span className="big text-[clamp(28px,8vw,32px)] sm:text-[clamp(32px,4.6vw,72px)]">{p.min} minutes</span><span className="text-right"><span className="big block text-[clamp(28px,8vw,32px)] sm:text-[clamp(32px,4.6vw,72px)] tabular-nums" aria-live="polite">${p.usd * n}</span>{n > 1 && <span className="mt-1 block text-[15px] text-paper/75">${p.usd} each</span>}</span><button type="button" className="btn max-sm:!px-4" aria-label={`Book ${p.min} minutes`} onClick={() => { edit({ kind: 'race', min: p.min, crew: [0, 0, n], crewOk: false }); visit('book') }}>Book</button></li>))}</ul>
    </div>
  )
}
export default function Race() {
  const [bar, setBar] = useState(35), [size, setSize] = useState(1)
  return (
    <>
      <Hero stage={1} off={[0.13, -0.02, -0.2]} bar={bar / 100} lines={['Racing']} text="Electric drift karts on an indoor track. Races are 5, 10 or 15 minutes." aside={<DriftBar v={bar} set={setBar} className="lg:ml-auto lg:max-w-[420px]" />}><a className="btn" href="#book">Book a race</a></Hero>
      <Solid><Prices /></Solid>
      <Scene stage={3} off={[0.13, -0.04, -0.12]} size={size} label="Kart sizes" lines={['Karts for', 'all ages']}><SizeSwitch value={size} onChange={setSize} /></Scene>
      <Solid><div className="grid gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-16"><div><H2 lines={['Before', 'you race']} /><a className="btn mt-8" href={LINK.waiver}>Sign the waiver</a></div><dl className="border-b">{INFO.map(([a, b]) => <div key={a} className="grid gap-x-6 gap-y-1 border-t py-5 sm:grid-cols-[150px_1fr]"><dt className="text-[19px] font-[700]">{a}</dt><dd className="text-[18px]">{b}</dd></div>)}</dl></div></Solid>
      <Scene stage={2} off={[0.15, 0, -0.14]} label="Book" lines={['Book a race']}><p className="flex flex-wrap gap-3">{PLACES.map((p, i) => <button key={p.city} type="button" className={i ? 'btn alt' : 'btn'} onClick={() => { edit({ kind: 'race', place: i }); visit('book') }}>{p.city}</button>)}</p></Scene>
    </>
  )
}

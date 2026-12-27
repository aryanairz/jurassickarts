import { useEffect, useState } from 'react'
import { FOOD, FUN, LINK, PHONE, TEL } from '../data'
import { booking, edit } from '../lib/booking'
import { visit } from '../lib/router'
import { world } from '../world/store'
import { cx } from '../ui/kit'
import { H2, Hero, Scene, Solid } from './parts'
const Group = ({ title, list, on, flip, className, cols }: { title: string; list: string[]; on: string[]; flip: (x: string) => void; className?: string; cols?: string }) => <fieldset className={cx('min-w-0', className)}><legend className="mb-3 text-[16px] text-paper/75">{title}</legend><div className={cx('grid border-b', cols)}>{list.map(x => <label key={x} className="tick border-t"><input type="checkbox" checked={on.includes(x)} onChange={() => flip(x)} />{x}</label>)}</div></fieldset>
export default function Parties() {
  const d = booking().draft, [star, setStar] = useState(d.star), [picks, setPicks] = useState(d.picks), [sent, setSent] = useState(''), name = star.trim()
  useEffect(() => { world.racers = [1, 1, 1, 1, 1, 1, 1, 1]; world.lamps = 0 }, []); useEffect(() => { world.sign = name ? 'GO ' + name : 'PARTY TIME' }, [name])
  const go = () => { edit({ kind: 'party', star, picks, picksOk: picks.length > 1 }); visit('book') }, flip = (x: string) => setPicks(p => (p.includes(x) ? p.filter(y => y !== x) : [...p, x]))
  const copy = () => { const no = () => setSent('Could not copy. Open the waiver and copy its address.'), p = navigator.clipboard?.writeText(LINK.waiver); if (p) p.then(() => setSent('Copied'), no); else no() }
  return (
    <>
      <Hero stage={6} off={[0.15, 0.09, -0.2]} lines={['Whose party', 'is it?']} text="Type a name and look at the sign over the track.">
        <form onSubmit={e => { e.preventDefault(); go() }} className="flex w-full max-w-[540px] gap-2 max-sm:flex-col"><input className="field flex-1" aria-label="Who is the party for?" value={star} maxLength={16} autoComplete="off" placeholder="Name" onChange={e => setStar(e.target.value)} /><button type="submit" className="btn">Plan the party</button></form>
      </Hero>
      <Solid>
        <div className="grid gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-16">
          <div><H2 lines={['Add food', 'and games']} /><p className="mt-5 max-w-[40ch]">Options and prices depend on the location. The track confirms both when you book.</p></div>
          <div><div className="grid gap-x-6 gap-y-9 sm:grid-cols-3"><Group title="Games" list={FUN} on={picks} flip={flip} className="sm:col-span-2" cols="sm:grid-cols-2 sm:gap-x-6" /><Group title="Food" list={FOOD} on={picks} flip={flip} /></div>
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4"><button type="button" className="btn" onClick={go}>Book a party</button><p>Or call <a className="link whitespace-nowrap font-[700]" href={TEL}>{PHONE}</a></p></div></div>
        </div>
      </Solid>
      <Scene stage={5} off={[0.16, 0.04, -0.15]} label="Waivers" lines={['Waivers']} text="Every racer needs a signed waiver. A parent or guardian signs for anyone under 18."><div className="flex flex-wrap items-center gap-3"><a className="btn" href={LINK.waiver}>Sign the waiver</a><button type="button" className="btn alt" onClick={copy}>Copy link for guests</button><p role="status" className="shade ml-2 font-[600]">{sent}</p></div></Scene>
    </>
  )
}

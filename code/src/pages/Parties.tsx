import { useEffect } from 'react'
import { C, go, PHONE } from '../data'
import { world } from '../world/store'
import { BookLink } from '../ui/kit'
import { Extra, Facts, Hero, NoteLine } from './parts'
/** Parties: one button to book, one to call. Everything else is short blocks of facts. */
export default function Parties() {
  useEffect(() => { world.racers = [1, 1, 1, 1, 1, 1, 1, 1]; world.lamps = 0; world.sign = 'PARTY TIME' }, [])
  const { title, text, bookLabel, details, note, extra } = C.parties
  return (
    <>
      <Hero stage={4} off={[0.15, 0.09, -0.2]} lines={[title]} text={text}><p className="flex flex-wrap gap-3"><BookLink>{bookLabel}</BookLink><a className="btn alt" href={go('phone')}>Call {PHONE}</a></p></Hero>
      <Facts info={details}><NoteLine note={note} className="mt-10" /></Facts>
      <Extra list={extra} />
    </>
  )
}

import { useEffect } from 'react'
import { PARTY, PHONE, TEL } from '../data'
import { world } from '../world/store'
import { BookLink } from '../ui/kit'
import { Facts, Hero, WAIVER } from './parts'
/** Parties: one button to book, one to call. Everything else is one short table. */
export default function Parties() {
  useEffect(() => { world.racers = [1, 1, 1, 1, 1, 1, 1, 1]; world.lamps = 0; world.sign = 'PARTY TIME' }, [])
  return (
    <>
      <Hero stage={4} off={[0.15, 0.09, -0.2]} lines={['Parties']} text="Birthdays, teams and groups. $40 per player, 10 players or more."><p className="flex flex-wrap gap-3"><BookLink>Book a party</BookLink><a className="btn alt" href={TEL}>Call {PHONE}</a></p></Hero>
      <Facts lines={['Party', 'details']} rows={[...PARTY, WAIVER]} />
    </>
  )
}

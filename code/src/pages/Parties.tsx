import { useEffect } from 'react'
import { PARTY, PHONE, TEL } from '../data'
import { edit } from '../lib/booking'
import { visit } from '../lib/router'
import { world } from '../world/store'
import { Facts, Hero, WAIVER } from './parts'
/** Parties: one button to book, one to call. Everything else is one short table. */
export default function Parties() {
  useEffect(() => { world.racers = [1, 1, 1, 1, 1, 1, 1, 1]; world.lamps = 0; world.sign = 'PARTY TIME' }, [])
  return (
    <>
      <Hero stage={6} off={[0.15, 0.09, -0.2]} lines={['Parties']} text="Birthdays, teams and groups. Add games and food when you book."><p className="flex flex-wrap gap-3"><button type="button" className="btn" onClick={() => { edit({ kind: 'party' }); visit('book') }}>Book a party</button><a className="btn alt" href={TEL}>Call {PHONE}</a></p></Hero>
      <Facts lines={['Party', 'details']} rows={[...PARTY, WAIVER]} />
    </>
  )
}

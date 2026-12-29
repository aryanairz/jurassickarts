import { INFO } from '../data'
import { PriceList } from '../ui/Signs'
import { Facts, Hero, WAIVER } from './parts'
/** Racing: pick a race and book it. Everything else is one short table. */
export default function Race() {
  return (
    <>
      <Hero split stage={1} off={[0.13, -0.02, -0.2]} bar={0.35} lines={['Racing']} text="Electric drift karts on an indoor track. Prices are per racer."><PriceList buttons className="w-full max-w-[560px]" /></Hero>
      <Facts lines={['Before', 'you race']} rows={[WAIVER, ...INFO]} />
    </>
  )
}

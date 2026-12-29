import { INFO } from '../data'
import { BookLink } from '../ui/kit'
import { PriceList } from '../ui/Signs'
import { Facts, Hero, WAIVER } from './parts'
/** Racing: the prices and one button. Everything else is one short table. */
export default function Race() {
  return (
    <>
      <Hero split stage={5} off={[0.13, -0.02, -0.2]} bar={0.35} lines={['Racing']} text="Electric drift karts on an indoor track. Prices are per racer."><PriceList className="w-full max-w-[560px]" /><p className="mt-6 low:mt-3"><BookLink /></p></Hero>
      <Facts lines={['Before', 'you race']} rows={[WAIVER, ...INFO]} />
    </>
  )
}

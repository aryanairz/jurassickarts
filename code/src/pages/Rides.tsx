import { C } from '../data'
import { BookLink, cx, Drift } from '../ui/kit'
import { Extra } from './parts'
import { Pinned } from './Pinned'
const RIDES = C.karts.list
/** The karts, one at a time. Each drives up, turns so you can see all of it, and drives off when you scroll on. */
export default function Rides() {
  return (
    <><Pinned at={[6, 7, 8]} legs={[1.2, 1.2]} title="Karts: the T. Rex, Velociraptor and Triceratops karts" shadeAll stops={RIDES.map(r => <>
      <Drift lines={[r.name]} className="short-sm cast text-[clamp(52px,min(8.2vw,18svh),140px)] !leading-[.96]" />
      <p className="shade mt-4 max-w-[36ch] text-[clamp(18px,1.4vw,21px)] font-[500] leading-[1.5] low:mt-2">{r.text}</p>
      <p className="shade mt-3 text-[clamp(20px,1.7vw,26px)] font-[700] low:mt-1">Max weight: {r.max} lb</p>
      <p className="pointer-events-auto mt-6 low:mt-3"><BookLink /></p>
    </>)}>{(i, go) => (
      <nav aria-label="Karts" className="pointer-events-auto absolute bottom-6 left-[calc(var(--g)-8px)] flex text-[16px] font-[600] sm:bottom-10 sm:left-auto sm:right-[calc(var(--g)-8px)] sm:flex-col sm:items-end low:bottom-4">
        {RIDES.map((r, k) => <button key={r.name} type="button" onClick={() => go(k)} aria-current={k === i ? 'step' : undefined} className={cx('shade min-h-[44px] px-2 underline-offset-[7px] hover:underline', k === i && 'underline decoration-orange decoration-2')}>{r.name}</button>)}
      </nav>)}
    </Pinned><Extra list={C.karts.extra} /></>
  )
}

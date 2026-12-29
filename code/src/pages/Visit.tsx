import { C, PLACES } from '../data'
import { now, parts, status, week } from '../lib/time'
import { Extra, H2, View } from './parts'
/** Locations: address, hours and directions for both, on the first screen. */
export default function Visit() {
  const wd = parts(now().day).wd
  return (
    <><View stage={2} off={[0.02, 0.1, -0.16]} className="flex min-h-[100svh] items-end">
      <div className="pointer-events-none absolute -inset-x-px inset-y-0 bg-[rgb(12_16_8/.74)] sm:bg-transparent sm:bg-[linear-gradient(to_top,rgb(12_16_8/.94),rgb(12_16_8/.80)_55%,rgb(12_16_8/.45)_82%,rgb(12_16_8/.55))]" />
      <div className="wide relative pb-10 pt-[104px] sm:pb-14 low:pb-8 low:pt-[76px]">
        <h1 className="sr-only">{C.menu.visit}</h1>
        <div className="grid gap-x-16 gap-y-14 sm:grid-cols-2 low:gap-x-8">{PLACES.map((p, i) => (
          <article key={p.city} className="flex flex-col">
            <H2 lines={[p.city]} className="!text-[clamp(48px,6vw,96px)] low:!text-[44px]" />
            <p className="mt-4 text-[20px] font-[700] leading-tight low:mt-2">{p.name}</p><address className="mt-1.5 text-[18px] not-italic leading-snug">{p.address.map(l => <span key={l} className="block">{l}</span>)}</address>
            <p className="mt-4 text-[18px] font-[700] low:mt-2">{status(i).text}</p>
            <table className="mt-2 w-full max-w-[560px] text-[17px]"><caption className="sr-only">{p.city} opening hours</caption><tbody>{week(i).map(r => <tr key={r.label} className={r.days.includes(wd) ? 'font-[700]' : 'font-[450]'}><th scope="row" className="py-1 text-left [font-weight:inherit]">{r.label}</th><td className="whitespace-nowrap py-1 pl-3 text-right tabular-nums">{r.text}</td></tr>)}</tbody></table>
            <p className="mt-6 low:mt-4"><a className="btn alt" href={p.map}>Directions</a></p>
          </article>))}</div>
        {C.visit.note && <p className="mt-8 whitespace-pre-line text-[16px] text-paper/80">{C.visit.note}</p>}
      </div>
    </View><Extra list={C.visit.extra} /></>
  )
}

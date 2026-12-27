import { PHONE, PLACES, TEL } from '../data'
import { edit } from '../lib/booking'
import { now, parts, status, week } from '../lib/time'
import { visit } from '../lib/router'
import { cx } from '../ui/kit'
import { H2, Hero, Solid } from './parts'
export default function Visit() {
  const wd = parts(now().day).wd
  return (
    <>
      <Hero short stage={4} off={[0.10, -0.05, -0.16]} lines={['Locations']} text={<>Both tracks are indoors. Call <a className="link pointer-events-auto whitespace-nowrap font-[700]" href={TEL}>{PHONE}</a> with any questions.</>} />
      <Solid below={false}>
        <div className="grid gap-x-16 gap-y-20 lg:grid-cols-2">{PLACES.map((p, i) => (
          <article key={p.city} id={'at-' + p.city} className="flex flex-col">
            <H2 lines={[p.city]} />
            <div className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-[1fr_auto]"><div><p className="text-[20px] font-[700] leading-tight">{p.name}</p><address className="mt-1.5 text-[18px] not-italic leading-snug">{p.lines[0]}<br />{p.lines[1]}</address></div><p className="text-[18px] font-[600]">{status(i).text}</p></div>
            <table className="mt-7 w-full border-b text-[17px]"><caption className="sr-only">{p.city} opening hours</caption><tbody>{week(i).map(r => { const on = r.days.includes(wd); return <tr key={r.label} className={cx('border-t', on ? 'font-[700]' : 'text-paper/85')}><th scope="row" className={cx('py-3.5 text-left', on ? 'font-[700]' : 'font-[450]')}>{r.label}</th><td className="whitespace-nowrap py-3.5 pl-3 text-right tabular-nums">{r.text}</td></tr> })}</tbody></table>
            <p className="mt-8 flex flex-wrap gap-3"><button type="button" className="btn" onClick={() => { edit({ kind: 'race', place: i }); visit('book') }}>Book {p.city}</button><a className="btn alt" href={p.map}>Directions</a></p>
          </article>))}</div>
        <p className="mt-12 text-[16px] text-paper/75">Holiday hours may vary.</p>
      </Solid>
    </>
  )
}

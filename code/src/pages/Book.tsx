import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { FOOD, FUN, LINK, PLACES, PRICES } from '../data'
import { cancel, change, crewText, edit, field, firstDay, heads, issue, MAX, nextStep, ok, slots, steps, total, useBooking, type Draft, type Pass, type Step } from '../lib/booking'
import { clock, longDay, shortDay, status } from '../lib/time'
import { SIZES } from '../lib/racers'
import { ROAD_D, spot, STOP_AT } from '../lib/road'
import { calm, world } from '../world/store'
import { Count, cx, Drift } from '../ui/kit'
import { Calendar } from '../ui/Calendar'
import { View } from './parts'
const TITLE: Record<Step, string> = { place: 'Location', crew: 'Racers', min: 'Race length', when: 'Day and time', name: 'Name', guests: 'Racers', picks: 'Food and games' }
/** Until a step is answered its row asks the question; after that it shows the short title and the answer. */
const ASK: Record<Step, string> = { place: 'Which location?', crew: 'How many racers?', min: 'How many minutes?', when: 'What day and time?', name: 'What is your name?', guests: 'How many racers?', picks: 'Food and games?' }
/** What each kind of booking is, in a few words, under its tab. */
const KIND: Record<Draft['kind'], string> = { race: `Up to ${MAX} racers`, party: 'Up to 60, with food and games' }
const NEXT: Record<Step, string> = { place: 'location', crew: 'racers', min: 'race length', when: 'day and time', name: 'your name', guests: 'racers', picks: 'food and games' }, NEED: Record<Step, string> = { place: 'Pick a location', crew: 'Add a racer', min: 'Pick a length', when: 'Pick a time', name: 'Add your name', guests: 'Add racers', picks: 'Pick something' }
const say = (d: Draft, s: Step): string => (s === 'place' ? PLACES[d.place!].city : s === 'crew' ? crewText(d.crew) : s === 'min' ? `${d.min} minutes` : s === 'when' ? `${shortDay(d.day!)}, ${clock(d.time!)}` : s === 'guests' ? `${d.guests} racers` : s === 'picks' ? d.picks.join(', ') : d.kind === 'party' && d.star.trim() ? `${d.name.trim()}, for ${d.star.trim()}` : d.name.trim())
/** What you see inside each step when it is open. */
function Body({ s, d, next }: { s: Step; d: Draft; next: (d?: Partial<Draft>) => void }) {
  if (s === 'place') return <fieldset className="grid gap-2 sm:grid-cols-2"><legend className="sr-only">Which location?</legend>{PLACES.map((p, i) => <label key={p.city} className="pick flex-col !items-start !justify-start px-4 py-3.5 text-left"><input type="radio" name="place" checked={d.place === i} onChange={() => next({ place: i })} onClick={() => d.place === i && next()} /><span className="text-[20px] font-[700]">{p.city}</span><span className="mt-0.5 text-[15px] font-[500]">{p.name}</span><span className="mt-1.5 text-[15px] font-[500]">{status(i).text}</span></label>)}</fieldset>
  if (s === 'crew') { const n = heads(d); return <div><p className="text-[15px] text-mute">Up to {MAX} racers.</p><div className="mt-2 grid">{SIZES.map((z, i) => <div key={z.id} className="flex items-center justify-between gap-3 border-t py-2.5 first:border-t-0"><span className="inline-block font-[600] first-letter:uppercase">{z.many}</span><Count label={z.many} value={d.crew[i]} max={d.crew[i] + MAX - n} onChange={v => edit({ crew: d.crew.map((x, k) => (k === i ? v : x)) as Draft['crew'] })} /></div>)}</div>{d.crew[0] > 0 && <p className="mt-2 text-[15px]">Toddler karts are priced at the track and are not in this total.</p>}</div> }
  if (s === 'min') return <fieldset><legend className="sr-only">How long?</legend><div className="grid grid-cols-3 gap-2">{PRICES.map(p => <label key={p.min} className="pick flex-col px-2 py-3.5"><input type="radio" name="min" checked={d.min === p.min} onChange={() => next({ min: p.min })} onClick={() => d.min === p.min && next()} /><span className="text-[20px] font-[700]">{p.min} min</span><span className="mt-0.5 text-[16px] font-[500]">${p.usd}</span></label>)}</div><p className="mt-3 text-[15px] text-mute">Per racer.</p></fieldset>
  if (s === 'guests') return <div><div className="flex items-center justify-between gap-4"><span className="text-[15px] text-mute">2 to 60 racers.</span><Count label="racers" value={d.guests} min={2} max={60} onChange={v => edit({ guests: v })} /></div><div className="mt-3 grid grid-cols-6 gap-1.5">{[6, 8, 10, 15, 20, 30].map(n => <button key={n} type="button" aria-pressed={d.guests === n} aria-label={`${n} racers`} onClick={() => edit({ guests: n })} className="pick tabular-nums">{n}</button>)}</div></div>
  if (s === 'picks') { const T = ({ x, lock }: { x: string; lock?: boolean }) => { const on = d.picks.includes(x); return <label className="pick px-3 py-2 text-[15.5px]"><input type="checkbox" checked={on} disabled={lock} onChange={() => edit({ picks: on ? d.picks.filter(y => y !== x) : [...d.picks, x] })} />{x}</label> }; return <div><fieldset><legend className="text-[15px] text-mute">Games</legend><div className="mt-2 grid grid-cols-2 gap-1.5">{['Drift karts', ...FUN].map(x => <T key={x} x={x} />)}</div></fieldset><fieldset className="mt-4"><legend className="text-[15px] text-mute">Food</legend><div className="mt-2 grid grid-cols-3 gap-1.5">{FOOD.map(x => <T key={x} x={x} />)}</div></fieldset><p className="mt-3 text-[15px] text-mute">Options depend on the location.</p></div> }
  if (s === 'when') {
    if (d.place === null) return <p>Pick a location first.</p>
    const day = d.day ?? firstDay(d.place), list = slots(d.place, day, 30), half = (a: number, b: number) => list.filter(x => x.at >= a && x.at < b), set = [['Morning', half(0, 720)], ['Afternoon', half(720, 1020)], ['Evening', half(1020, 1440)]] as const
    return <div><Calendar value={d.day} onChange={x => edit({ day: x, time: null })} free={x => slots(d.place!, x).some(q => !q.full)} /><div className="mt-4 border-t pt-4"><h3>{longDay(day)}</h3>{set.map(([l, xs]) => xs.length > 0 && <fieldset key={l} className="mt-2.5"><legend className="text-[15px] text-mute">{l}</legend><div className="mt-1 grid grid-cols-4 gap-1.5">{xs.map(x => <label key={x.at} className="pick !min-h-[44px] text-[15.5px] tabular-nums"><input type="radio" name="time" disabled={x.full} aria-label={clock(x.at, true) + (x.full ? ', taken' : '')} checked={d.time === x.at && d.day === day} onChange={() => next({ day, time: x.at })} onClick={() => d.time === x.at && next()} />{clock(x.at, true).replace(' am', '').replace(' pm', '')}</label>)}</div></fieldset>)}<p className="mt-3 text-[15px] text-mute">Crossed out times are taken.</p></div></div>
  }
  const party = d.kind === 'party', send = (e: FormEvent) => { e.preventDefault(); if (d.name.trim()) next() }
  return <form onSubmit={send} className="grid gap-3"><label className="grid gap-1.5"><span className={party ? 'text-[16px] font-[600]' : 'sr-only'}>Your name</span><input className="field" value={d.name} maxLength={40} autoComplete="name" onChange={e => edit({ name: e.target.value })} /></label>{party && <label className="grid gap-1.5"><span className="text-[16px] font-[600]">Who is the party for?</span><input className="field" value={d.star} maxLength={16} autoComplete="off" onChange={e => edit({ star: e.target.value })} /></label>}</form>
}
function Panel({ d, onGo }: { d: Draft; onGo: () => void }) {
  const [open, setOpen] = useState<Step | null>(() => nextStep(d)), list = steps(d.kind), left = nextStep(d), sum = total(d), each = d.kind === 'race' && !d.crewOk && open !== 'crew' ? PRICES.find(p => p.min === d.min)?.usd : undefined, paid = d.crew[1] + d.crew[2], box = useRef<HTMLDivElement>(null)
  const show = (q: Step | null) => requestAnimationFrame(() => { const area = box.current?.querySelector<HTMLElement>('[data-steps]'), e = q && area?.querySelector<HTMLElement>('#s-' + q); if (!area || !e) return; const r = e.getBoundingClientRect(), a = area.getBoundingClientRect(), behavior = calm ? 'auto' : 'smooth'; if (getComputedStyle(area).overflowY === 'auto') { if (r.top < a.top || r.height > a.height) area.scrollBy({ top: r.top - a.top - 2, behavior }); else if (r.bottom > a.bottom) area.scrollBy({ top: r.bottom - a.bottom + 6, behavior }) } else { const under = (document.querySelector('header')?.offsetHeight ?? 72) + 10; if (r.top < under || r.bottom > innerHeight - 110) window.scrollBy({ top: r.top - under, behavior }) } })
  const next = (x?: Partial<Draft>) => { if (x) edit(x); const q = nextStep({ ...d, ...x }); setOpen(q); show(q) }
  const fits = (s: Step) => (s === 'crew' ? heads(d) > 0 : s === 'guests' ? d.guests > 0 : s === 'picks' ? d.picks.length > 0 : ok(d, s)), press: Partial<Draft> = open === 'crew' ? { crewOk: true } : open === 'guests' ? { guestsOk: true } : open === 'picks' ? { picksOk: true } : {}
  const at = open ?? left, good = !at || fits(at), then = nextStep({ ...d, ...press }), act = () => { if (!good) { setOpen(at); show(at); const e = box.current?.querySelector<HTMLElement>(`#s-${at}`); e?.querySelector<HTMLElement>('.field, .pick input:not(:disabled), .pick:not(:disabled)')?.focus({ preventScroll: true }); return } if (then) next(press); else { edit(press); onGo() } }
  const kind = (k: Draft['kind']) => { edit({ kind: k }); setOpen(nextStep({ ...d, kind: k })) }
  return (
    <motion.div ref={box} data-solid className="on-paper pointer-events-auto relative self-start rounded-[4px] bg-paper text-ink lg:sticky lg:top-[84px] lg:flex lg:max-h-[calc(100svh-108px)] lg:flex-col lg:overflow-hidden low:static low:max-h-none low:overflow-visible" exit={{ opacity: 0, x: calm ? 0 : 60 }} transition={{ duration: 0.28 }}>
      <div className="shrink-0">
        <fieldset className="grid grid-cols-2 overflow-hidden rounded-t-[4px]"><legend className="sr-only">What are you booking?</legend>{(['race', 'party'] as const).map(k => <label key={k} className={cx('relative flex min-h-[76px] cursor-pointer flex-col items-center px-3 py-3.5 low:min-h-0 low:px-1.5 low:py-2.5 text-center transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:-outline-offset-[3px] has-[:focus-visible]:outline-orange', d.kind === k ? 'bg-ink text-paper' : 'bg-well text-ink hover:bg-rule')}><input type="radio" name="kind" className="absolute inset-0 cursor-pointer opacity-0" checked={d.kind === k} onChange={() => kind(k)} /><span className="text-[20px] font-[700] capitalize leading-tight">{k}</span><span className="mt-0.5 text-[15px] font-[500] leading-snug low:text-[14px]">{KIND[k]}</span></label>)}</fieldset>
      </div>
      <div data-steps className="scrolls px-4 sm:px-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain low:overflow-visible">
        <div>{list.map(s => { const done = ok(d, s), on = open === s; return (
          <section key={d.kind + s} id={'s-' + s} className="border-b last:border-b-0">
            <h2 className="!font-sans !text-[length:inherit] !leading-[1.4] !tracking-normal" style={{ fontStretch: '100%' }}><button type="button" aria-expanded={on} aria-controls={'b-' + s} onClick={() => { setOpen(on ? null : s); if (!on) show(s) }} className="group flex min-h-[64px] w-full items-center gap-3.5 py-3 text-left"><span className="flex min-w-0 flex-1 flex-col gap-x-4 sm:flex-row sm:items-center sm:justify-between"><span className="whitespace-nowrap text-[17px] font-[700] min-[380px]:text-[19px]">{done && !on ? TITLE[s] : ASK[s]}</span>{done && !on && <span className="min-w-0 truncate text-[16px] font-[500] sm:text-right">{say(d, s)}</span>}</span>{done && <span className="sr-only">, done</span>}{done && !on && <span className="link shrink-0 text-[15px] font-[500]">Change</span>}{!done && !on && <span className="choose">{s === 'name' ? 'Add' : 'Choose'}<svg viewBox="0 0 12 8" aria-hidden="true" className="w-[11px]"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" /></svg></span>}</button></h2>
            <div id={'b-' + s} hidden={!on} className="pb-5">{on && <Body s={s} d={d} next={next} />}</div>
          </section>) })}</div>
      </div>
      <div id="ready" className="sticky bottom-0 z-10 shrink-0 border-t bg-paper px-4 py-3 sm:px-6 lg:pt-4 low:py-2">
        <div className="flex items-center justify-between gap-4"><div className="min-w-0" aria-live="polite">{d.kind === 'race' ? <><span className="block text-[28px] font-[800] low:text-[22px] leading-none tabular-nums">{each ? '$' + each : d.min && !paid && d.crew[0] ? 'Ask' : '$' + (sum ?? 0)}</span><span className="mt-1.5 block text-[15px] leading-tight low:mt-0.5">{!d.min ? 'Total' : each ? `Per racer, ${d.min} minutes` : !paid && d.crew[0] ? 'Priced at the track' : `${paid} ${paid === 1 ? 'racer' : 'racers'}, ${d.min} minutes${d.crew[0] ? `, plus ${d.crew[0]} toddler` : ''}`}</span></> : <span className="block text-[15px] leading-snug">{d.guestsOk ? `${d.guests} racers. ` : ''}The track confirms the price.</span>}</div>
          <button type="button" className="btn shrink-0" aria-disabled={!good} onClick={act}>{!good ? NEED[at!] : then ? <>Next<span className="max-sm:sr-only">: {NEXT[then]}</span></> : d.kind === 'race' ? 'Book this race' : 'Send the request'}</button></div>
      </div>
      <p className="shrink-0 px-4 pb-4 text-[14px] text-mute sm:px-6">Demo. Nothing is booked or charged.</p>
    </motion.div>
  )
}
const Fact = ({ t, children }: { t: string; children: ReactNode }) => <div className="border-t py-3.5"><dt className="text-[15px] text-mute">{t}</dt><dd className="text-[18px] font-[600] leading-snug">{children}</dd></div>
/** The pass at the end of a booking. */
function Ticket({ p }: { p: Pass }) {
  const at = PLACES[p.place!], head = useRef<HTMLHeadingElement>(null), race = p.kind === 'race', [x, y] = spot(STOP_AT[5]), who = !race && p.star.trim() ? p.star.trim() + (/s$/i.test(p.star.trim()) ? '’ party' : '’s party') : p.name.trim()
  useEffect(() => { head.current?.focus({ preventScroll: true }) }, [])
  return (
    <motion.article data-solid aria-label={race ? 'Race pass' : 'Party request'} className="on-paper pointer-events-auto relative w-full max-w-[860px] overflow-hidden rounded-[4px] bg-paper text-ink min-[860px]:grid min-[860px]:grid-cols-[250px_1fr]" initial={calm ? false : { y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}>
      <div className="flex items-center justify-between gap-5 bg-orange p-5 sm:p-7 low:py-4 min-[860px]:flex-col min-[860px]:items-start">
        <div><h1 ref={head} tabIndex={-1} className="text-[clamp(46px,5vw,64px)] outline-none">{race ? 'Race pass' : 'Party plan'}</h1><p className="mt-2 text-[19px] font-[600] leading-tight">{who}</p></div>
        <svg viewBox="-8 -8 132 85" className="w-[34%] max-w-[210px] low:max-w-[120px] min-[860px]:w-full" aria-hidden="true"><path d={ROAD_D} fill="none" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><circle cx={x} cy={y} r="6" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2.4" /></svg>
        <p className="text-[16px] font-[600] max-[859px]:hidden">No. {p.no}</p>
      </div>
      <div className="p-6 sm:p-8">
        <p className="big text-[clamp(52px,6vw,80px)] tabular-nums">{clock(p.time!, true)}</p><p className="mt-1.5 text-[20px] font-[600]">{longDay(p.day!)}</p>
        <dl className="mt-6 grid gap-x-8 sm:grid-cols-2">
          <Fact t="Location">{at.name}<span className="block text-[16px] font-[450]">{at.lines[0]}<br />{at.lines[1]}</span></Fact><Fact t="Arrive by">{clock(p.time! - 15, true)}</Fact>
          <Fact t="Racers">{race ? <span className="inline-block first-letter:uppercase">{crewText(p.crew)}</span> : p.guests}</Fact>
          {race ? <Fact t="Total">{total(p) ? `$${total(p)} for ${p.min} minutes` : `${p.min} minutes`}{p.crew[0] > 0 && <span className="block text-[16px] font-[450]">Toddler karts are priced at the track.</span>}</Fact> : <Fact t="Food and games">{p.picks.join(', ')}</Fact>}
        </dl>
        <div className="mt-5 flex flex-wrap gap-3"><a className="btn" href={LINK.waiver}>Sign the waiver</a><a className="btn alt" href={at.map}>Directions</a></div>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-[16px]"><button type="button" className="link" onClick={() => { change(); window.scrollTo({ top: 0 }) }}>Change booking</button><button type="button" className="link" onClick={() => { cancel(); window.scrollTo({ top: 0 }) }}>Cancel booking</button><span className="text-[14px] text-mute">Demo. Nothing was booked.</span></div>
      </div>
    </motion.article>
  )
}
export default function Book() {
  const { draft: d, pass } = useBooking(), [run, setRun] = useState(false), n = heads(d)
  useEffect(() => { world.racers = field(d); world.lamps = steps(d.kind).filter(s => ok(d, s)).length; const who = d.kind === 'party' ? d.star.trim() : d.name.trim().split(/\s+/)[0].slice(0, 14); world.sign = who ? 'GO ' + who : 'START' }, [d])
  const finish = () => { world.go = 0; world.done = null; issue(); setRun(false); window.scrollTo({ top: 0 }) }
  const go = () => { window.scrollTo({ top: 0, behavior: 'smooth' }); if (world.failed || calm || !world.ready) return finish(); setRun(true); world.lamps = 5; world.done = finish; world.go = performance.now() + 260 }
  useEffect(() => () => { world.go = 0; world.done = null }, [])
  return (
    <View stage={pass ? 0 : 6} off={pass ? [0.27, 0.04, -0.24] : run ? [0, 0.07, -0.03] : [-0.18, 0.095, -0.21]} className="min-h-[100svh]" label="Booking">
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(12_16_8/.86),rgb(12_16_8/.5)_18%,transparent_44%)] max-lg:hidden" /><div className="pointer-events-none absolute inset-x-0 top-0 h-[150px] bg-[linear-gradient(to_bottom,rgb(12_16_8/.5),transparent)]" /><div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,transparent_8svh,rgb(12_16_8/.5)_32svh)] sm:hidden" />
      <AnimatePresence mode="wait">
        {pass ? <motion.div key="pass" className="pointer-events-none relative flex min-h-[100svh] items-center px-3 pb-10 pt-[104px] max-lg:items-end max-lg:justify-center max-lg:pt-[42svh] sm:px-[var(--g)] low:!pt-[68px]" exit={{ opacity: 0 }} transition={{ duration: 0.2 }}><Ticket p={pass} /></motion.div>
          : run ? <motion.div key="run" className="pointer-events-none absolute inset-0"><button type="button" onClick={finish} className="btn alt sm pointer-events-auto fixed bottom-6 right-6 z-20">Skip</button><p role="status" className="sr-only">Starting the race.</p></motion.div>
          : <motion.div key="form" className="pointer-events-none relative grid grid-cols-[minmax(0,1fr)] gap-6 px-3 pb-6 pt-[84px] sm:px-[var(--g)] lg:min-h-[100svh] lg:grid-cols-[1fr_minmax(440px,520px)] lg:pb-6 low:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] low:pt-[68px]" exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <div className="flex min-h-[calc(34svh-84px)] flex-col justify-end px-2 pb-1 sm:min-h-[calc(44svh-84px)] sm:px-0 lg:sticky lg:top-0 lg:-mt-[84px] lg:h-[100svh] lg:self-start lg:pb-10 low:sticky low:top-0 low:-mt-[68px] low:h-[100svh] low:self-start low:pb-6"><Drift key={d.kind} as="h1" lines={[d.kind === 'race' ? 'Book a race' : 'Book a party']} className="cast text-[clamp(48px,6.6vw,104px)] low:text-[clamp(38px,6vw,56px)]" /></div>
            <Panel d={d} onGo={go} />
          </motion.div>}
      </AnimatePresence>
    </View>
  )
}

import { useSyncExternalStore } from 'react'
import { PLACES, PRICES } from '../data'
import { hoursOn, now, plus, type Ymd } from './time'
import { SIZES } from './racers'
/** A working model of booking. It lives in this browser only: nothing is sent anywhere, and the real thing happens on the track's own booking page. */
export type Kind = 'race' | 'party'
export type Draft = { kind: Kind; place: number | null; crew: [number, number, number]; crewOk: boolean; min: number | null; guests: number; guestsOk: boolean; picks: string[]; picksOk: boolean; day: Ymd | null; time: number | null; name: string; star: string }
export type Pass = Draft & { no: string }
export const MAX = 8, blank = (kind: Kind = 'race'): Draft => ({ kind, place: null, crew: [0, 0, 2], crewOk: false, min: null, guests: 10, guestsOk: false, picks: ['Drift karts'], picksOk: false, day: null, time: null, name: '', star: '' })
type State = { draft: Draft; pass: Pass | null }
const KEY = 'jurassic-karts-demo', subs = new Set<() => void>()
const fresh = (d: Draft): Draft => { const n = now(); if (d.day && (d.day < n.day || (d.day === n.day && d.time !== null && d.time <= n.min))) return { ...d, day: d.day < n.day ? null : d.day, time: null }; return d }
const read = (): State => { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s?.draft) return { draft: fresh({ ...blank(), ...s.draft }), pass: s.pass && s.pass.day >= now().day ? s.pass : null } } catch { /* storage can be off */ } return { draft: blank(), pass: null } }
let state = read()
const put = (s: State) => { state = s; try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* fine, it just will not be remembered */ } subs.forEach(f => f()) }
export const booking = () => state
export const useBooking = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => state)
export const edit = (d: Partial<Draft>) => { const next = { ...state.draft, ...d }; if (next.place !== null && next.day && next.time !== null && !slots(next.place, next.day).some(s => s.at === next.time && !s.full)) next.time = null; put({ ...state, draft: next }) }
export const issue = () => { const d = state.draft, k = [...(d.name + d.day + d.time)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); put({ draft: d, pass: { ...d, no: String(1000 + (k % 9000)) } }) }
export const change = () => put({ draft: state.pass ? (({ no: _no, ...d }) => d)(state.pass) : state.draft, pass: null })
export const cancel = () => put({ draft: blank(state.draft.kind), pass: null })
export const heads = (d: Draft) => (d.kind === 'race' ? d.crew[0] + d.crew[1] + d.crew[2] : d.guests)
/** Who is on the start line, smallest karts at the front. */
export const field = (d: Draft): number[] => (d.kind === 'race' ? [0, 1, 2].flatMap(i => Array(d.crew[i]).fill(i) as number[]) : (Array(Math.min(MAX, d.guests)).fill(1) as number[]))
/** Price of the kid and adult karts. The toddler price is not on the board, so it stays out of the sum. */
export const total = (d: Draft) => { const p = PRICES.find(x => x.min === d.min); return p ? p.usd * (d.crew[1] + d.crew[2]) : null }
export const crewText = (c: number[]) => SIZES.map((s, i) => (c[i] ? `${c[i]} ${c[i] === 1 ? s.one : s.many}` : '')).filter(Boolean).join(', ')
/** Sample start times every quarter hour inside the opening hours. A few are shown as taken, so the owner can see what that looks like. */
export function slots(place: number, day: Ymd, step = 15): { at: number; full: boolean }[] {
  const [o, c] = hoursOn(place, day), n = now(), out: { at: number; full: boolean }[] = []
  for (let m = o; m <= c - 30; m += step) { if (day === n.day && m < n.min + 20) continue; let h = 2166136261; for (const ch of `${PLACES[place].city}${day}${m}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; out.push({ at: m, full: h % 6 === 0 }) } return out
}
/** The first day that still has a start time. */
export const firstDay = (place: number) => { let d = now().day; for (let i = 0; i < 7; i++, d = plus(d, 1)) if (slots(place, d).some(s => !s.full)) return d; return now().day }
export type Step = 'place' | 'crew' | 'min' | 'when' | 'name' | 'guests' | 'picks'
export const steps = (k: Kind): Step[] => (k === 'race' ? ['place', 'crew', 'min', 'when', 'name'] : ['place', 'guests', 'picks', 'when', 'name'])
export const ok = (d: Draft, s: Step): boolean => (s === 'place' ? d.place !== null : s === 'crew' ? d.crewOk && heads(d) > 0 : s === 'min' ? d.min !== null : s === 'when' ? d.day !== null && d.time !== null : s === 'guests' ? d.guestsOk : s === 'picks' ? d.picksOk : d.name.trim().length > 0)
export const nextStep = (d: Draft) => steps(d.kind).find(s => !ok(d, s)) ?? null

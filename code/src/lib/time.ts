import { PLACES } from '../data'
/** Everything about time is worked out in the tracks' own time zone, wherever the visitor is. */
const TZ = 'America/Chicago'
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export type Ymd = string
const pad = (n: number) => String(n).padStart(2, '0')
export const ymd = (y: number, m: number, d: number): Ymd => { const t = new Date(Date.UTC(y, m, d)); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}` }
export const parts = (s: Ymd) => { const [y, m, d] = s.split('-').map(Number); return { y, m: m - 1, d, wd: new Date(Date.UTC(y, m - 1, d)).getUTCDay() } }
export const plus = (s: Ymd, n: number) => { const p = parts(s); return ymd(p.y, p.m, p.d + n) }
/** The date and the minutes since midnight at the tracks right now. */
export function now(): { day: Ymd; min: number } {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date()).map(x => [x.type, x.value])); return { day: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute }
}
/** 990 becomes "4:30 pm"; whole hours lose the zeros unless asked for. */
export const clock = (m: number, full = false) => { const h = Math.floor(m / 60) % 24, k = m % 60; return `${h % 12 || 12}${k || full ? ':' + pad(k) : ''} ${h < 12 ? 'am' : 'pm'}` }
export const longDay = (s: Ymd) => { const p = parts(s); return `${DAYS[p.wd]}, ${MONTHS[p.m]} ${p.d}` }
export const shortDay = (s: Ymd) => { const p = parts(s); return `${DAYS[p.wd].slice(0, 3)}, ${MONTHS[p.m].slice(0, 3)} ${p.d}` }
/** "Today", "Tomorrow", or the short date. */
export const nearDay = (s: Ymd) => { const t = now().day; return s === t ? 'Today' : s === plus(t, 1) ? 'Tomorrow' : shortDay(s) }
/** Is this track open at this moment, going by its listed hours? */
export function status(place: number) {
  const n = now(), H = PLACES[place].hours, [o, c] = H[parts(n.day).wd]
  if (n.min >= o && n.min < c) return { open: true, text: `Open until ${clock(c)}` }
  if (n.min < o) return { open: false, text: `Closed, opens at ${clock(o)}` }
  const t = plus(n.day, 1); return { open: false, text: `Closed, opens ${clock(H[parts(t).wd][0])} tomorrow` }
}
export const hoursOn = (place: number, d: Ymd) => PLACES[place].hours[parts(d).wd]
/** Weekly hours, with neighbouring days that match folded into one line. */
export function week(place: number) {
  const H = PLACES[place].hours, order = [1, 2, 3, 4, 5, 6, 0], out: { days: number[]; text: string }[] = []
  for (const d of order) { const text = `${clock(H[d][0])} to ${clock(H[d][1])}`, l = out[out.length - 1]; if (l && l.text === text) l.days.push(d); else out.push({ days: [d], text }) }
  return out.map(r => ({ ...r, label: r.days.length > 2 ? `${DAYS[r.days[0]]} to ${DAYS[r.days[r.days.length - 1]]}` : r.days.map(d => DAYS[d]).join(' and ') }))
}

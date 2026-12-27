type Fn = () => void
const subs = new Set<Fn>()
/** Shared between the page (which sets where we are in the race) and the 3D world (which draws it). */
export const world = {
  p: 0, tp: 0, stage: 0, show: true, pct: 0, ready: false, failed: false, bar: -1,
  /** how far to slide the picture so the words have room: [desktop x, desktop y, phone y]; null follows the home page's own list */
  off: null as [number, number, number] | null,
  /** true: get to the next place through a cloud of dust instead of racing the whole way there */
  cut: false,
  /** the giant name behind the T. rex, and where the header ends */
  words: false, top: 96,
  /** kart size being shown: 0 toddler, 1 kid, 2 adult */
  size: undefined as number | undefined,
  /** the start line used for booking: one entry per racer, lamps lit, words on the sign, and the moment the race was started */
  racers: [2, 2] as number[], lamps: 0, sign: 'START', go: 0, done: null as Fn | null,
  /** where the hero kart and the T. rex are along the road, for the track map */
  kart: 62.3, rex: 55.7,
  on(f: Fn) { subs.add(f); return () => { subs.delete(f) } }, emit() { subs.forEach(f => f()) },
}
export const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

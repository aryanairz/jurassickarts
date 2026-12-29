type Fn = () => void
const subs = new Set<Fn>()
/** Shared between the page (which sets where we are in the scene) and the 3D world (which draws it). */
export const world = {
  p: 0, tp: 0, stage: 0, show: true, pct: 0, ready: false, bar: -1,
  /** flat: pictures are showing instead of the 3D. run: 0 when the 3D is off, otherwise which start of it this is. why: what turned it off */
  flat: false, run: 1, why: '' as '' | 'none' | 'weak' | 'slow',
  /** where the camera is right now, for the track map */
  at: 0,
  /** how far to slide the picture so the words have room: [desktop x, desktop y, phone y]; null follows the 3D world's own list */
  off: null as [number, number, number] | null,
  /** true: go straight to the next place instead of travelling there */
  cut: false,
  /** the giant name behind the T. rex, and where the header ends */
  words: false, top: 96,
  /** the start line: one entry per kart, lamps lit, and the words on the sign */
  racers: [2, 2] as number[], lamps: 0, sign: 'START',
  on(f: Fn) { subs.add(f); return () => { subs.delete(f) } }, emit() { subs.forEach(f => f()) },
}
export const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

import { world } from './store'
/**
 * Decides who gets the 3D and who gets pictures of it. Pictures are the simple version: same pages, prices and buttons, about 0.1 MB instead of 6.
 * When in doubt it is the 3D. On a slow connection the pictures only stand in until the 3D has loaded behind them.
 */
type Net = { saveData?: boolean; effectiveType?: string }
const nav = navigator as Navigator & { connection?: Net; deviceMemory?: number }
const TRY = 'jk-3d-try', WEAK = 'jk-3d-weak', DAY = 864e5
const store = (s: 'localStorage' | 'sessionStorage', k: string, v?: string | null) => { try { if (v === undefined) return window[s].getItem(k); if (v === null) window[s].removeItem(k); else window[s].setItem(k, v) } catch { /* private mode */ } return null }
/** Phones and tablets show the page straight away and add the 3D when it is ready. Computers show the loading screen. */
export const phone = matchMedia('(pointer: coarse)').matches
/** Seconds a computer shows the loading screen. After that the pictures show and the 3D takes over when it is ready. */
export const PATIENCE = 8
/** A download that would take longer than this many seconds is stopped. */
export const LIMIT = 120
let asked = false, strike = false, redone = false
function gpu(): '' | 'none' | 'weak' {
  try {
    const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return 'none'
    const x = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension('WEBGL_lose_context')?.loseContext()
    return /swiftshader|llvmpipe|softpipe|basic render/i.test(name) ? 'weak' : '' // no graphics chip: the processor would have to draw everything
  } catch { return 'none' }
}
function judge(): typeof world.why {
  if (/[?&]preview\b/.test(location.search)) return 'none' // the admin page's preview
  const g = gpu(); if (g === 'none') return g
  // The page went down last time while the 3D was starting. A phone gets pictures after that. A computer gets one more try, because it may only have been closed or restarted.
  const mark = store('sessionStorage', TRY); if (mark) { store('sessionStorage', TRY, null); if (phone || mark === '2') store('localStorage', WEAK, String(Date.now())); else strike = true }
  if (g || Date.now() - Number(store('localStorage', WEAK) || 0) < DAY * (phone ? 7 : 1)) return 'weak'
  if (nav.deviceMemory && (nav.deviceMemory <= 2 || nav.hardwareConcurrency <= 2)) return 'weak' // only Chrome and its relatives say how much memory there is
  // "3g" is not a reason: Chrome says that on good Wi-Fi too whenever replies are a little late. The real download decides.
  const c = nav.connection; return c && (c.saveData || /2g/.test(c.effectiveType || '')) ? 'slow' : ''
}
world.why = judge(); world.run = world.why ? 0 : 1; world.flat = phone || !!world.why
/** Show pictures while the 3D keeps loading behind them. */
export const meanwhile = () => { if (!world.ready && !world.flat) { world.flat = true; world.emit() } }
if (!world.flat) { setTimeout(() => { if (world.pct < 87) meanwhile() }, PATIENCE * 1000); setTimeout(meanwhile, PATIENCE * 1500) } // from 87 on it is nearly there, so it gets a little longer
/** Stop the 3D and show pictures. `keep` remembers it, for a week on a phone and a day on a computer. Someone who asked for the 3D keeps it, unless it broke. */
export function quit(why: typeof world.why, o: { keep?: boolean; broke?: boolean } = {}) {
  if (asked && !o.broke) return false
  if (o.keep) store('localStorage', WEAK, String(Date.now())); trying(false); world.why = why; world.run = 0; world.ready = false; world.flat = true; world.emit(); return true
}
/** The graphics chip dropped the page, which happens when something else, like a game, needs its memory. A computer starts the 3D again once, with pictures meanwhile. */
export function dropped() {
  if (phone || redone) { quit('weak', { broke: true }); return }
  redone = true; trying(false); world.run = 0; world.ready = false; world.flat = true; world.emit(); setTimeout(() => { if (!world.run && !world.why) { world.pct = 0; world.run = Date.now(); world.emit() } }, 2000)
}
/** The "Load 3D" button. */
export function ask() { asked = true; store('localStorage', WEAK, null); world.why = ''; world.pct = 0; world.run = Date.now(); world.emit() }
/** A mark that is only still there on the next load if the browser gave up on the page. */
export const trying = (on: boolean) => { store('sessionStorage', TRY, on ? (strike ? '2' : '1') : null) }

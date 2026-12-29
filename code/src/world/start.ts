import { world } from './store'
/** Decides who gets the 3D and who gets pictures of it. Pictures are the simple version: same pages, prices and buttons, about 0.1 MB instead of 6. */
type Net = { saveData?: boolean; effectiveType?: string }
const nav = navigator as Navigator & { connection?: Net; deviceMemory?: number }
const TRY = 'jk-3d-try', WEAK = 'jk-3d-weak', WEEK = 7 * 864e5
const store = (s: 'localStorage' | 'sessionStorage', k: string, v?: string | null) => { try { if (v === undefined) return window[s].getItem(k); if (v === null) window[s].removeItem(k); else window[s].setItem(k, v) } catch { /* private mode */ } return null }
/** Phones and tablets show the page straight away and add the 3D when it is ready. Computers show the loading screen. */
export const phone = matchMedia('(pointer: coarse)').matches
/** Seconds the 3D may take to download before we stop waiting for it. */
export const PATIENCE = 8
let asked = false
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
  if (store('sessionStorage', TRY)) { store('sessionStorage', TRY, null); store('localStorage', WEAK, String(Date.now())) } // the page went down last time while the 3D was starting
  if (g || Date.now() - Number(store('localStorage', WEAK) || 0) < WEEK) return 'weak'
  if (nav.deviceMemory && (nav.deviceMemory <= 2 || nav.hardwareConcurrency <= 2)) return 'weak' // only Chrome and its relatives say how much memory there is
  const c = nav.connection; return c && (c.saveData || /2g|3g/.test(c.effectiveType || '')) ? 'slow' : ''
}
world.why = judge(); world.run = world.why ? 0 : 1; world.flat = phone || !!world.why
/** Stop the 3D and show pictures. `keep` remembers it for a week. Someone who asked for the 3D keeps it, unless it broke. */
export function quit(why: typeof world.why, o: { keep?: boolean; broke?: boolean } = {}) {
  if (asked && !o.broke) return false
  if (o.keep) store('localStorage', WEAK, String(Date.now())); trying(false); world.why = why; world.run = 0; world.ready = false; world.flat = true; world.emit(); return true
}
/** The "Load 3D" button. */
export function ask() { asked = true; store('localStorage', WEAK, null); world.why = ''; world.pct = 0; world.run = Date.now(); world.emit() }
/** A mark that is only still there on the next load if the browser gave up on the page. */
export const trying = (on: boolean) => { store('sessionStorage', TRY, on ? '1' : null) }

import { useEffect, useRef } from 'react'
import { CLOSE, FAR, GAMES, GRID, LAST, Race, SHOW } from './world/race'
import { U } from './world/env'
import { Title } from './world/title'
import { calm, world } from './world/store'
import { dropped, LIMIT, meanwhile, PATIENCE, phone, quit, trying } from './world/start'
import { meter } from './lib/file'
import * as THREE from 'three'
const LABEL = ['A kart racing towards you with a T. rex right behind it', 'The T. rex leaning over the kart it is chasing', 'Three long-necked dinosaurs in a misty valley', 'Two karts under the finish sign with the T. rex standing behind', 'Karts lined up at the start line, with the T. rex waiting behind them', 'A kart sliding sideways through a hairpin', 'The T. rex kart, with the T. rex standing behind it', 'The Velociraptor kart, with three raptors around it', 'The Triceratops kart, with a real Triceratops behind it', 'A raptor doing flips on a bungee trampoline while the T. rex watches', 'Three raptors taking turns on a playground slide', 'Two raptors playing laser tag while the T. rex hides behind a small crate', 'Two raptors and the T. rex wearing virtual reality headsets', 'Raptors at a claw machine and arcade games while the T. rex watches', 'Three raptors shooting at meteor targets', 'Three raptors jumping on pads that light up']
// How far to slide the picture so the words have room: [desktop x, desktop y, phone y]
const SHIFT = [[0.098, 0.035, -0.16], [0.08, 0.0, -0.16], [0.17, -0.07, -0.27], [0.16, 0.06, -0.12], [-0.17, 0.06, -0.20], [0.13, 0.03, -0.17], [0.17, 0.0, -0.17], [0.17, 0.0, -0.20], [0.17, 0.0, -0.20], [0.17, 0.0, -0.17], [0.17, 0.0, -0.17], ...Array(5).fill([0.17, 0.0, -0.17])]
const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** The one 3D canvas behind every page. Pages only say where in the race we are; this draws it and lets you look around. */
export default function World() {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current!, weak = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4; let race: Race
    try { race = new Race(weak) } catch { quit('none', { broke: true }); return }
    world.ready = false; world.pct = 0; trying(true); const halt = new AbortController(), off = () => trying(false), away = () => { if (document.hidden) trying(false); else if (!world.ready) trying(true) }; addEventListener('pagehide', off); document.addEventListener('visibilitychange', away)
    const eng = race.eng, cv = eng.r.domElement; el.appendChild(cv); Object.assign(cv.style, { width: '100%', height: '100%', display: 'block' })
    let dpr = Math.min(window.devicePixelRatio || 1, weak ? 1.25 : 1.5), W = 1, H = 1, dead = false, raf = 0
    const size = () => { W = el.clientWidth; H = el.clientHeight; if (W && H) eng.size(W, H, dpr) }; size(); let redraw = () => {}; const ro = new ResizeObserver(() => { size(); redraw() }); ro.observe(el)
    const look = { az: 0, el: 0, va: 0, ve: 0 }; let down = false, lx = 0, ly = 0, touch = false
    let fdt = 1, snap = true, back = 0, spin = 0, seen = false, title: Title | null = null, tk = '', tin = 0, asked = false, lift = -0.16; const hv = new THREE.Vector3(); let t = 0, last = performance.now(), since = -1, still = 0, vel = 0, pp = world.p, slow = 0, n = 0, probe = 0, gap = 1, capped = false, ref = 0, good = dpr, dull = 0, bad = 0, settled = false, creep = 0, idle = 0
    const shift = (p: number) => { const q = world.off; if (!q && world.words && p < CLOSE && eng.cam.aspect <= 1.05) return [0, mix(lift, SHIFT[1][2], p * p * (3 - 2 * p))]; if (q) return W >= 1024 && eng.cam.aspect > 1.05 ? [q[0], q[1]] : [0, eng.cam.aspect > 1.05 ? 0 : q[2]]; const i = Math.floor(p), f = p - i, e = f * f * (3 - 2 * f), a = SHIFT[i], b = SHIFT[Math.min(LAST, i + 1)], wide = eng.cam.aspect > 1.05; return wide ? [mix(a[0], b[0], e), mix(a[1], b[1], e)] : [0, mix(a[2], b[2], e)] }
    // the name stands behind the T. rex on the first screen and is pushed apart as the race starts
    const white = new THREE.Color(3.0, 2.95, 2.75), smooth = (x: number, a: number, b: number) => { const q = Math.max(0, Math.min(1, (x - a) / (b - a))); return q * q * (3 - 2 * q) }
    const words = (p: number) => {
      const k = world.words && p < 0.5 ? 1 : 0; if (k <= 0) { eng.words({ tex: null, k: 0 }); if (!world.words) tin = 0; return }
      title ??= new Title(); const key = [W, H, dpr, world.top].join(); if (key !== tk) { tk = key; title.draw(W, H, Math.min(dpr, 1.5), world.top) } const s = title.spot; if (since > 0.35 || calm) tin += (1 - tin) * (calm ? 1 : 1 - Math.exp(-fdt * 4.2))
      const far = 6.2, near = 7.8, part = s.wide ? (1 - tin) * 0.9 + 1.1 * smooth(p, 0, 0.24) : 0; eng.words({ tex: title.tex, k: k * (s.wide ? 1 : tin), x: (Math.sin(look.az) * far) / ((near + far) * Math.tan((eng.cam.fov * Math.PI) / 360) * 2 * eng.cam.aspect), y: s.wide ? 0 : (1 - tin) * -0.05 + p * (1 - (W > H ? 56 : 72) / H), s: 1 + (s.wide ? p * 0.5 : 0), part, cx: s.cx, hw: s.hw, low: s.bottom, mid: 13, edge: 4, color: white })
    }
    let sx = 0, sy = 0, rest = false; const frame = (p: number, smear: number, k = 1) => { const q = shift(p); if (Number.isNaN(sx)) { sx = q[0]; sy = q[1] } sx += (q[0] - sx) * k; sy += (q[1] - sy) * k; race.pose({ p, t, creep, az: look.az, el: look.el, aspect: W / H, shiftX: sx, shiftY: sy, vel, bar: world.bar, dt: fdt, snap: calm || snap, racers: world.racers, lamps: world.lamps, sign: world.sign, spin, back: 0.22 * back }); world.at = p; words(world.words && p === world.p ? world.tp : p); if (world.words && p < 0.02 && title && !title.spot.wide && Math.abs(look.az) + Math.abs(look.el) < 0.01) { // on tall screens, keep the crown of his head just under the first word
        race.rex.bone.head.getWorldPosition(hv); hv.y += 0.62; hv.applyMatrix4(eng.cam.matrixWorldInverse); lift = Math.max(-0.32, Math.min(0.12, title.spot.bottom - 0.022 - (0.5 - hv.y / -hv.z / Math.tan((eng.cam.fov * Math.PI) / 360) / 2))) } race.draw({ smear, rest }) }
    let moved = 0; const scrolled = () => { moved = performance.now() }; addEventListener('scroll', scrolled, { passive: true })
    ;(async () => {
      let phase: 'slow' | 'weak' = 'slow', work = 0, from = 0
      // how long the download will take at the speed so far. Slow: show pictures and carry on. Hopeless, judged over a longer stretch: stop it.
      const need = weak ? 6.9e6 : 9.1e6, had = meter.got; let wait = 0; const watch = setInterval(() => { if (document.hidden) return; wait += 0.4; const all = (wait * need) / Math.max(1, meter.got - had); if (wait >= 2.4 && all > PATIENCE) meanwhile(); if ((wait > 15 && all > LIMIT) || wait > LIMIT) quit('slow') }, 400)
      try {
        await Promise.all([document.fonts.load('900 100px "Anybody Variable"').catch(() => {}), race.load((d, a) => { world.pct = Math.round((d / a) * 70); world.emit() }, halt.signal)]); clearInterval(watch); if (dead) return; phase = 'weak'
        // a pause between steps; while someone is already reading the page, wait until they stop scrolling. Too much work in total means a weak device.
        const nap = async () => { work += performance.now() - from; if (work > (phone ? 10000 : 25000) && quit('weak', { keep: true })) return; await new Promise(r => setTimeout(r, world.flat ? 30 : 0)); for (let i = 0; i < 20 && world.flat && performance.now() - moved < 250; i++) await new Promise(r => setTimeout(r, 100)); from = performance.now() }; let k = 0; from = performance.now()
        for (const _ of race.build()) { if (dead) return; world.pct = 70 + Math.min(16, ++k * 2); world.emit(); await nap() }
        size(); await eng.r.compileAsync(eng.scene, eng.cam).catch(() => {}); from = performance.now()
        // look at every moment once while the loading screen is up, so nothing stutters later
        for (let i = 0; i <= LAST; i++) { if (dead) return; frame(i, 0); world.pct = 87 + Math.round((i / LAST) * 12); world.emit(); await nap() }
        if (dead) return; since = 0; if (world.flat) { tin = 1; since = 99 } /* it takes over from a picture of the same moment, so nothing slides in */ world.flat = false; world.pct = 100; world.ready = true; world.p = pp = world.tp; setTimeout(off, 5000); last = performance.now(); world.emit(); redraw = () => { if (!dead && world.show) frame(world.p, 0) }; raf = requestAnimationFrame(loop)
      } catch (e) { if (!dead) { console.error(e); quit(phase, { broke: true }) } } finally { clearInterval(watch) }
    })()
    const free = (x: EventTarget | null) => !(x as HTMLElement)?.closest?.('a,button,input,select,textarea,[data-solid]')
    const pd = (e: PointerEvent) => { if (free(e.target) && world.show && e.button === 0) { down = true; touch = e.pointerType !== 'mouse'; lx = e.clientX; ly = e.clientY; if (!touch) document.body.style.userSelect = 'none' } }
    const pm = (e: PointerEvent) => { if (!down) return; look.va -= (e.clientX - lx) * 0.0011; if (!touch) look.ve += (e.clientY - ly) * 0.0007; lx = e.clientX; ly = e.clientY }
    const pu = () => { down = false; document.body.style.userSelect = '' }
    const kd = (e: KeyboardEvent) => { if (!free(e.target)) return; if (e.key === 'ArrowLeft') look.va += 0.02; if (e.key === 'ArrowRight') look.va -= 0.02 }
    addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu); addEventListener('pointercancel', pu); addEventListener('keydown', kd)
    function loop(now: number) {
      raf = requestAnimationFrame(loop); const real = Math.max(0, Math.min(0.5, (now - last) / 1000)), dt = Math.min(0.05, real); last = now; if (document.hidden || !world.show || !W || (window as any).__karts?.hold) { seen = false; return }
      fdt = dt; if (!asked && (world.tp === GRID || (!weak && t > 9))) { asked = true; void race.field() } snap = !seen; if (!seen) { seen = true; world.cut = false; back = 0; world.p = pp = world.tp; look.az = look.el = 0 }
      // Frame governor: if frames stay slow, lower the resolution in steps, then drop the road mirror and multisampling (last, because that one freezes the picture for a moment).
      // If two steps in a row change nothing, pixels are not the problem: put the resolution back and leave it alone.
      // Before the first step it skips drawing for a few frames: if they are just as far apart, the browser itself is holding the rate down (battery saver does this) and lower quality would not help.
      if (probe > 0) { gap = Math.min(gap, dt); if (--probe) return; capped = gap > 0.027; slow = n = 0 }
      if (++n > 0) slow += real; if (n === 45 || slow > 2.5) {
        const avg = slow / n; slow = n = 0; if (avg <= 0.027) ref = dull = 0
        else if (!capped) {
          if (gap === 1) { probe = 7; return }
          // under 8 frames a second, or under 20 (15 on a computer) with nothing left to turn down: pictures are better. A computer has to stay that slow for a while, because it may only be busy for a moment.
          if (avg > 0.12 || (settled && avg > (phone ? 0.05 : 0.067))) { if (++bad >= (phone ? (avg > 0.12 ? 1 : 2) : 4) && quit('weak', { keep: true })) return } else bad = 0
          if (!settled && (!ref || avg < ref * 0.93)) { ref = avg; good = dpr; dull = 0 } else if (!settled && ++dull === 2) { settled = true; if (dpr !== good) { dpr = good; size() } }
          if (!settled) { n = -5; if (dpr > 1.01) { dpr = Math.max(1, dpr - 0.25); size() } else if (eng.dry()) size(); else if (dpr > 0.85) { dpr = 0.85; size() } else if (eng.samples) { eng.drop(); size() } else if (dpr > 0.7) { dpr = 0.7; size() } else settled = true }
        }
      }
      if (!calm) t += dt; if (since >= 0) since += dt; U.uT.value = t
      // another page is another place: go straight there, and let the camera roll the last metre
      if (world.cut) { world.cut = false; if (Math.abs(world.tp - world.p) > 0.7) { world.p = pp = world.tp; vel = 0; sx = NaN; snap = true; spin = 0; back = calm ? 0 : 1; look.az = look.el = look.va = look.ve = 0 } }
      back = back < 0.002 ? 0 : back * Math.exp(-dt * 3.2); const to = world.tp - world.p; world.p += calm ? to : to * (1 - Math.exp(-dt * 11)); if (Math.abs(world.tp - world.p) < 0.0004) world.p = world.tp // stays with the scroll, only rounding off the steps of a mouse wheel
      const v = Math.abs(world.p - pp) / Math.max(dt, 0.001); pp = world.p; vel += (Math.min(1, v * 1.1) - vel) * 0.16; still = v < 0.02 ? still + dt : 0; idle += ((still ? 0.55 : 0) - idle) * (calm ? 0 : 1 - Math.exp(-dt * (still ? 0.16 : 1.2)))
      // The race slows to a crawl when nothing moves it: full speed on arrival, nearly frozen a moment later.
      creep = calm ? 0 : -9.5 * Math.exp(-Math.max(0, since) * 1.35) * (since < 7 ? 1 : 0) + idle
      look.az += look.va; look.el += look.ve; look.va *= 0.88; look.ve *= 0.88; const games = world.p > GAMES - 0.5, show = world.p > SHOW - 0.5 && !games, near = Math.abs(world.p - Math.round(world.p)); if (show) { if (near > 0.3) spin = 0; else if (!calm || down) spin += look.va * 2.2 + (down || calm ? 0 : dt * 0.42 * (1 - near / 0.3)); look.az = 0 } const far = Math.round(world.p) === FAR, line = Math.round(world.p) === GRID, lim = far ? 0.2 : line ? 0.32 : games ? 0.4 : 0.6; look.az = Math.max(-lim, Math.min(lim, look.az)); look.el = Math.max(far ? -0.05 : line ? -0.1 : -0.14, Math.min(far ? 0.07 : line ? 0.12 : 0.34, look.el)); if (v > 0.05) { look.az *= 0.92; look.el *= 0.92 }
      rest = !show && !games && !back && still > 0.6 && !down && Math.abs(look.va) + Math.abs(look.ve) < 0.0004; frame(world.p, calm ? 0 : Math.max(0, vel - 0.5) * 0.2, calm ? 1 : 1 - Math.exp(-dt * 6))
    }
    const lost = (e: Event) => { e.preventDefault(); if (!dead) dropped() }; cv.addEventListener('webglcontextlost', lost)
    ;(window as any).__karts = { race, eng, frame, world, THREE, still: () => { tin = 1; snap = true; fdt = 9; frame(world.tp, 0) }, stats: () => ({ calls: eng.info[0], triangles: eng.info[1], dpr, samples: eng.samples }) }
    return () => { dead = true; halt.abort(); off(); removeEventListener('pagehide', off); document.removeEventListener('visibilitychange', away); removeEventListener('scroll', scrolled); cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('pointerdown', pd); removeEventListener('pointermove', pm); removeEventListener('pointerup', pu); removeEventListener('pointercancel', pu); removeEventListener('keydown', kd); eng.dispose(); cv.remove() }
  }, [])
  const label = useRef<HTMLDivElement>(null)
  useEffect(() => world.on(() => { label.current?.setAttribute('aria-label', LABEL[world.stage] + '. Drag, or use the left and right arrow keys, to look around.') }), [])
  return <aside aria-label="3D view"><div ref={n => { (box as any).current = n; (label as any).current = n }} className="fixed inset-0 z-0 cursor-grab touch-pan-y active:cursor-grabbing" role="img" aria-label={LABEL[0]} /></aside>
}

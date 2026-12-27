import * as THREE from 'three'
import { RACERS, SIZES } from '../lib/racers'
import { patch } from './env'
import { at } from './track'
import { REFLECT } from './jungle'
import { Kart, type KartKit } from './kart'
import { Rider, type RiderTex } from './rider'
import type { Dino, DinoPack } from './dino'
import type { Smoke } from './fx'
import { stride, REX_RUN } from './gait'
const V3 = THREE.Vector3, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, sm = (x: number, a: number, b: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
export type GridLook = { t: number; dt: number; racers: number[]; go: number; lamps: number; snap: boolean }
/** Distance and speed after t seconds of pulling away. */
const pull = (t: number, a: number, top: number): [number, number] => { if (t <= 0) return [0, 0]; const e = top / a; return t < e ? [0.5 * a * t * t, a * t] : [0.5 * a * e * e + top * (t - e), top] }
const LATE = [0.05, 0.16, 0, 0.22, 0.10, 0.26, 0.14, 0.30], REX_AT = 11.2
/** The start line: painted boxes, five lamps, a sign you can write on, and one kart for every racer in the booking. */
export class Grid {
  gate = new THREE.Group(); plate = new THREE.Group(); paint: THREE.Mesh; line: THREE.Mesh; lens: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>[] = []; slot = RACERS.map(() => ({ in: 0, k: 1 })); private word = ''; private c = document.createElement('canvas'); private ct: THREE.CanvasTexture; private v = new V3()
  constructor(public s0: number, public karts: { k: Kart; r: Rider }[], G: Record<string, THREE.BufferGeometry>, mat: THREE.Material, scene: THREE.Scene) {
    const q = at(s0, 0); this.gate.position.copy(q.p); this.gate.position.y = 0; this.gate.rotation.y = q.h; scene.add(this.gate)
    const M = (g: THREE.BufferGeometry, to: THREE.Object3D) => { const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; o.layers.enable(REFLECT); to.add(o); return o }
    M(G.lamps, this.gate).position.set(0.30, 4.42, 0); const lg = new THREE.SphereGeometry(0.168, 20, 10, 0, Math.PI * 2, 0, 0.75).rotateZ(-Math.PI / 2)
    for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: 0 })); o.position.set(0.30, 4.42, 1.04 - i * 0.52); o.layers.enable(REFLECT); this.gate.add(o); this.lens.push(o) }
    this.plate.position.set(0.30, 4.58, 0); this.gate.add(this.plate); M(G.plate, this.plate).position.set(0, -0.92, 0)
    this.c.width = 1024; this.c.height = 192; this.ct = new THREE.CanvasTexture(this.c); this.ct.colorSpace = THREE.SRGBColorSpace; this.ct.anisotropy = 8
    const tx = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.58).rotateY(Math.PI / 2), patch(new THREE.MeshStandardMaterial({ map: this.ct, transparent: true, roughness: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), { key: 'word' })); tx.position.set(0.021, -0.92, 0); this.plate.add(tx)
    // worn white paint: a chequered line, and a box for each kart
    const wear = patch(new THREE.MeshStandardMaterial({ color: 0xe6e2d4, roughness: 0.7, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), { key: 'wear', color: 'float wr=texture2D(uNoi,vWp.xz*1.3).r*.55+texture2D(uNoi,vWp.xz*7.1).g*.55;diffuseColor.a*=smoothstep(.36,.60,wr)*.92;' })
    const quad = (list: [number, number, number, number][]) => { const p: number[] = [], ix: number[] = []; for (const [a, b, l, r] of list) { const n = p.length / 3; for (const [s, o] of [[a, l], [a, r], [b, r], [b, l]]) { const w = at(s0 + s, o).p; p.push(w.x, 0.014, w.z) } ix.push(n, n + 1, n + 2, n, n + 2, n + 3) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const o = new THREE.Mesh(g, wear); o.receiveShadow = true; o.renderOrder = 0.5; scene.add(o); return o }
    const sq: [number, number, number, number][] = []; for (let i = 0; i < 20; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) sq.push([-0.5 + j * 0.33, -0.5 + (j + 1) * 0.33, -3.3 + i * 0.33, -3.3 + (i + 1) * 0.33]); this.line = quad(sq)
    const bx: typeof sq = []; for (let i = 0; i < 8; i++) { const [s, o] = this.spot(i), f = s + 1.10; bx.push([f, f + 0.09, o - 0.86, o + 0.86], [f - 0.55, f, o - 0.86, o - 0.77], [f - 0.55, f, o + 0.77, o + 0.86]) } this.paint = quad(bx); this.write('START')
  }
  /** Where kart number i waits: distance from the line, and how far off the middle of the road. */
  spot(i: number): [number, number] { const side = i & 1; return [-1.85 - (i >> 1) * 2.25 - side * 1.0, side ? 1.28 : -1.28] }
  /** Puts words on the yellow sign, squeezed to fit. */
  write(w: string) {
    w = (w || 'START').toUpperCase().slice(0, 28); if (w === this.word) return; this.word = w; const g = this.c.getContext('2d')!, { width: W, height: H } = this.c; g.clearRect(0, 0, W, H); g.fillStyle = '#17180f'; g.textAlign = 'center'; g.textBaseline = 'middle'
    let px = 150; g.font = `900 ${px}px "Anybody Variable", "Overpass Variable", sans-serif`; const m = g.measureText(w).width, k = Math.min(1, (W * 0.93) / m), sx = Math.max(0.62, k); px *= k / sx; g.font = g.font.replace(/\d+px/, px.toFixed(0) + 'px'); g.setTransform(sx, 0, 0, 1, W / 2, H / 2 + px * 0.05); g.fillText(w, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); this.ct.needsUpdate = true
  }
  /** Builds the rest of the field the first time someone needs it. */
  fill(kit: KartKit, pack: DinoPack, tex: RiderTex, scene: THREE.Scene, max: number) {
    while (this.karts.length < max) { const i = this.karts.length, c = RACERS[i], k = new Kart(kit, i, new THREE.Color(c.seat).getHex()), r = new Rider(pack, tex, k.hub, k.ax, new THREE.Color(c.top).getHex(), new THREE.Color(c.hat).getHex(), new THREE.Color(c.spike).getHex()); k.lean.add(r.root); k.root.visible = false; k.root.traverse(q => q.layers.enable(REFLECT)); scene.add(k.root); this.karts.push({ k, r }) }
  }
  show(on: boolean) { this.gate.visible = this.paint.visible = on; if (!on) for (let i = 3; i < this.karts.length; i++) this.karts[i].k.root.visible = false }
  pose(o: GridLook, rex: Dino, smoke: Smoke) {
    const { t, go, racers } = o, v = this.v, ease = (r: number) => (o.snap ? 1 : 1 - Math.exp(-o.dt * r)), out: [THREE.Vector3, number][] = []
    this.karts.forEach(({ k, r }, i) => {
      const S = this.slot[i], on = i < racers.length; S.in += ((on ? 1 : 0) - S.in) * ease(on ? 5 : 9); if (on) S.k += (SIZES[racers[i]].k - S.k) * ease(9)
      k.root.visible = S.in > 0.03; if (!k.root.visible) return
      const [s, off] = this.spot(i), T = go - LATE[i], [d, sp] = pull(T, 7.6 - (i % 3) * 0.5, 15), back = (1 - S.in) * 2.6, wag = T > 0 ? 0.13 * Math.sin(T * 8 + i * 1.7) * Math.exp(-T * 1.5) * Math.min(1, T * 5) : 0, q = at(this.s0 + s - back + d - (1 - S.k) * 0.25, off + wag * 1.2, v)
      k.root.position.copy(q.p); k.root.rotation.set(0, q.h + wag + (i & 1 ? 0.02 : -0.02) * (1 - Math.min(1, sp)), 0); k.root.scale.setScalar(S.k * (0.55 + 0.45 * S.in)); k.lean.rotation.set(0, 0, T > 0 ? 0.045 * Math.exp(-T * 1.4) * Math.min(1, T * 8) : 0)
      const st = T > 0 ? -wag * 3 : 0.05 * Math.sin(t * 0.6 + i * 2.1); k.set(st, (s + d - back) / 0.118, wag * 2, t + i); r.pose(st, -wag * 0.8, 0.10 + 0.14 * clamp(T * 3, 0, 1), T > 0 ? 0 : 0.42 * Math.sin(t * 0.37 + i * 2.6) * sm(Math.sin(t * 0.21 + i), -0.2, 0.6), 0.03 * Math.sin(t * 0.9 + i)); if (T > 0) out.push([k.root.position.clone(), T])
    })
    // the T. rex waits behind the field, leans in as the lamps come on, then gives chase
    const T = go - 0.42, [d, sp] = pull(T, 6.2, 10), lit = o.lamps / 5, run = sm(sp, 0, 4), G = (REX_RUN.front + REX_RUN.back) / REX_RUN.duty, q = at(this.s0 - REX_AT + d, 0.35 * (1 - run), v), roar = go >= 0 ? sm(go, 0, 0.22) * (1 - sm(go, 0.9, 1.5)) + 0.55 * sm(go, 1.9, 2.5) : 0
    rex.root.visible = true; rex.root.position.copy(q.p); rex.root.position.y = 0; rex.root.rotation.set(0, q.h, 0); stride(rex, REX_RUN, 0.12 + d / G, { jaw: 0.10 + 0.05 * lit + 0.04 * Math.sin(t * 0.6) + 0.38 * roar, head: lerp(-0.30 - 0.22 * lit, -0.95, run) + 0.25 * roar * (1 - run), look: (0.16 * Math.sin(t * 0.33) - 0.05) * (1 - run), turn: -0.08 * (1 - run), idle: t, amp: lerp(0.16, 1, run) })
    // his head catches the hanging sign on the way through
    const hit = go - 2.02, sw = hit > 0 ? 1.25 * Math.exp(-hit * 1.1) * Math.sin(Math.min(hit * 7, 9)) : 0; this.plate.rotation.z = sw + 0.012 * Math.sin(t * 0.8)
    this.lens.forEach((l, i) => { const c = l.material.color; if (go >= 0) c.setRGB(0.25, 5.2, 0.9); else if (i < o.lamps) c.setRGB(6.5, 0.34, 0.12); else c.setRGB(0.055, 0.012, 0.010) })
    // tyre smoke off the line, then dirt from his feet
    const n = smoke.n, nk = Math.floor(n * 0.66); for (let i = 0; i < n; i++) {
      if (i < nk && out.length) { const [p, T0] = out[i % out.length], k = ((i / nk) * 7.3) % 1, a = at(this.s0 + this.spot(i % out.length)[0] - 0.7 + k * k * Math.min(2.6, T0 * 3), this.spot(i % out.length)[1] + Math.sin(i * 12.9) * 0.45, v); void p; a.p.y = 0.16 + k * 0.7 + T0 * 0.25; smoke.set(i, a.p, 0.5 + T0 * 1.0 + k * 0.6, 0.26 * Math.exp(-T0 * 0.9) * sm(T0, 0, 0.12) * (1 - k * 0.4), 0.15) }
      else if (i >= nk && run > 0.02) { const j = i - nk, k = j / (n - nk), a = j * 2.4; rex.bone[j % 2 ? 'toeL' : 'toeR'].getWorldPosition(v); const low = sm(v.y, 1.2, 0.2); v.x += Math.cos(a) * (0.3 + k * 1.3); v.z += Math.sin(a) * (0.3 + k * 1.3); v.y = 0.12 + k * 0.5; smoke.set(i, v, 0.7 + k * 1.5, 0.20 * (1 - k) * low * run, 0.9) }
      else smoke.set(i, v.set(0, -5, 0), 0.01, 0) } smoke.done()
  }
}

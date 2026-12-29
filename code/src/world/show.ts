import * as THREE from 'three'
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js'
import { RAPTOR, REX } from '../lib-sil'
import { patch } from './env'
import { at } from './track'
import { ground, REFLECT } from './jungle'
import { Kart, KartKit, type KartPack } from './kart'
import type { Dino } from './dino'
import type { Smoke } from './fx'
import { stride, REX_RUN, RAPTOR_RUN } from './gait'
import { makeTrike } from './trike'
import { Tops } from './tops'
const V3 = THREE.Vector3, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, sm = (x: number, a: number, b: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
/** The words and the animal on the side of a kart. */
function badge(word: string, s: { d: string; w: number; h: number }, top: string, foot: string) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 480; const g = c.getContext('2d')!, k = 5.6, fill = g.createLinearGradient(0, 40, 0, 440); fill.addColorStop(0, top); fill.addColorStop(1, foot); g.lineJoin = 'round'
  g.save(); g.setTransform(-k, 0, 0, k, 384 + (s.w * k) / 2, 22); g.fillStyle = fill; g.fill(new Path2D(s.d), 'evenodd'); g.restore()
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; let px = 230; g.font = `900 ${px}px "Anybody Variable", sans-serif`; px *= Math.min(1, 700 / g.measureText(word).width); g.font = `900 ${px}px "Anybody Variable", sans-serif`; g.strokeStyle = '#0d0d0c'; g.lineWidth = 26; g.strokeText(word, 384, 440); g.fillStyle = fill; g.fillText(word, 384, 440)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
/** A copy of the kart shape whose frame and floor take the kart's own colour. */
function painted(kit: KartKit): KartKit {
  const src = kit.geo[0], g = src.clone(), p = g.attributes.position, c = g.attributes.pc.array as Uint8Array, x = g.attributes.px.array as Uint8Array, cs = g.attributes.pc.itemSize
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = Math.abs(p.getZ(i)), dark = c[i * cs] < 45 && x[i * 4 + 2] < 40; if ((dark && Y < 0.30 && (Z > 0.235 || X < -0.46 || X > 0.80)) || (x[i * 4 + 1] > 128 && Y < 0.13)) { c[i * cs] = c[i * cs + 1] = c[i * cs + 2] = 223; x[i * 4 + 1] = 0; x[i * 4 + 2] = 255 } }
  return Object.assign(Object.create(KartKit.prototype), { d: kit.d, geo: [g, ...kit.geo.slice(1)] })
}
export type ShowLook = { q: number; t: number; spin: number; creep: number }
/** The three karts on the Rides page. Each one drifts up the road, turns on the spot while you look at it, and drives off past the camera. */
export class Show {
  karts: { root: THREE.Group; set: (steer: number, roll: number, slip: number, t: number) => void }[] = []; tops: Tops; private v = new V3()
  constructor(kit: KartKit, private s0: number, scene: THREE.Scene, weak: boolean) {
    const decal = (k: Kart, map: THREE.Texture) => { const m = patch(new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.34, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), { key: 'badge' }), b = new THREE.Mesh((k.lean.children[0] as THREE.Mesh).geometry); b.updateMatrixWorld(); for (const s of [1, -1]) { const d = new THREE.Mesh(new DecalGeometry(b, new V3(0.548, 0.395, 0.16 * s), new THREE.Euler(0, s > 0 ? 0 : Math.PI, 0), new V3(0.235, 0.152, 0.16)), m); d.renderOrder = 1; k.lean.add(d) } }
    const sign = (k: Kart, s: { d: string; w: number; h: number }) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!; g.setTransform(2.3, 0, 0, 2.3, 128 - s.w * 1.15, 128 - s.h * 1.15); g.fillStyle = '#15160f'; g.fill(new Path2D(s.d), 'evenodd'); const o = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.115), patch(new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), { key: 'badge' })), n = new V3(0.80, 0.60, 0), u = new V3(-0.60, 0.80, 0); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u.clone().cross(n), u, n)); o.position.set(0.683, 0.417, 0).addScaledVector(n, 0.004); o.renderOrder = 1; k.lean.add(o) }
    const rex = new Kart(kit, -1, 0x15161a, 0xd8331a), rap = new Kart(painted(kit), -1, 0x15161a, 0xc4201a); decal(rex, badge('T. REX', REX, '#ffd84a', '#ff7a1c')); decal(rap, badge('RAPTOR', RAPTOR, '#f7f2df', '#b4e06a')); sign(rex, REX); sign(rap, RAPTOR); rex.u.uGr.value = rap.u.uGr.value = 0.10
    for (const k of [rex, rap]) this.karts.push({ root: k.root, set: (a, b, c, t) => k.set(a, b, c, t) }); this.karts.push(this.trike(kit, weak)); this.tops = new Tops(weak); this.tops.root.scale.setScalar(0.92); this.tops.root.visible = false; this.tops.root.traverse(o => o.layers.enable(REFLECT)); scene.add(this.tops.root); this.karts.forEach(k => { k.root.visible = false; k.root.traverse(o => o.layers.enable(REFLECT)); scene.add(k.root) })
  }
  private trike(kit: KartKit, weak: boolean) {
    const P = makeTrike(weak), root = new THREE.Group(), wheel = new THREE.Group(), mat = patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }), { paint: true, uniforms: { uTb: { value: new THREE.Color(0) }, uTa: { value: new THREE.Color(0) }, uGr: { value: 0.05 }, uGl: { value: 0 } } }), add = (g: THREE.BufferGeometry, to: THREE.Object3D) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; to.add(m); return m }
    add(P.shell, root); add(P.trim, root); wheel.position.copy(P.hub); add(P.wheel, wheel).position.copy(P.hub).negate(); root.add(wheel, new Kart(kit, -1).root.children[1]); const c0 = new V3(...(kit.d.casters[0] as [number, number, number])), cast = [[-0.50, -0.30], [-0.50, 0.30], [0.54, -0.30], [0.54, 0.30]].map(([x, z]) => { const g = new THREE.Group(); g.position.set(x, c0.y, z); add(kit.geo[3], g).position.copy(c0).negate(); root.add(g); return g })
    return { root, set: (a: number, _: number, slip: number) => { wheel.quaternion.setFromAxisAngle(P.ax, a); for (const g of cast) g.rotation.y = slip } }
  }
  hide() { for (const k of this.karts) k.root.visible = false; this.tops.root.visible = false }
  /** q: 0, 1, 2 is the kart being shown; between them one leaves while the next arrives. */
  pose({ q, t, spin, creep }: ShowLook, rex: Dino, raptors: Dino[], smoke: Smoke) {
    const { s0, v } = this, puff: [THREE.Vector3, number][] = []; void creep
    this.karts.forEach((k, i) => {
      const u = q - i; k.root.visible = Math.abs(u) < 0.98; if (!k.root.visible) return
      const inn = u < 0 ? sm(-u, 0, 1) : 0, out = u > 0 ? sm(u, 0.02, 0.8) : 0, hold = 1 - sm(Math.abs(u), 0, 0.3), w = Math.atan2(Math.sin(spin), Math.cos(spin)), s = s0 - 17 * inn + 9 * out, off = 1.9 * Math.sin(Math.min(1, inn * 1.25) * Math.PI) - 1.75 * sm(out, 0, 0.7), p = at(s, off, v)
      const yaw = lerp(-0.62, 0.04, out) + w * hold + inn * Math.PI * 2 * (1 - inn * 0.35) * sm(1 - inn, 0, 0.6), slide = sm(inn, 0.02, 0.2) * sm(1 - inn, 0, 0.3); k.root.position.copy(p.p); k.root.rotation.set(0, p.h + yaw, 0)
      k.set(0.55 * hold * (Math.abs(spin) > 0.001 ? 1 : 0.5) + 1.1 * slide - 0.2 * out, s / 0.118 + spin * 5, 1.2 * hold + 1.6 * slide, t); if (slide > 0.02 || out > 0.02) puff.push([k.root.position.clone(), Math.max(slide, sm(out, 0, 0.1) * sm(1 - out, 0, 0.6))])
    })
    // the T. rex stands behind his kart, then runs after it
    const a = sm(q, 0.06, 0.94), G = (REX_RUN.front + REX_RUN.back) / REX_RUN.duty, d = 24 * a, run = sm(q, 0.03, 0.16), roar = sm(Math.sin(t * 0.42), 0.55, 0.95), r = at(s0 - 9.4 + d, lerp(-0.15, -1.15, sm(a, 0, 0.35)), v); rex.root.visible = q < 0.97; rex.root.position.copy(r.p); rex.root.position.y = 0; rex.root.rotation.set(0, r.h, 0)
    stride(rex, REX_RUN, 0.12 + d / G, { jaw: 0.08 + 0.05 * Math.sin(t * 0.6) + 0.34 * roar * (1 - run) + 0.2 * run, head: lerp(-0.52 + 0.16 * roar, -0.8, run), look: (0.14 * Math.sin(t * 0.33) + 0.05) * (1 - run), turn: -0.08 * (1 - run), idle: t, amp: lerp(0.16, 1, run) })
    // the raptors come up behind theirs, wait, and go
    const c = sm(q, 0.12, 0.98), e = sm(q, 1.05, 1.95), H = (RAPTOR_RUN.front + RAPTOR_RUN.back) / RAPTOR_RUN.duty; raptors.forEach((o, i) => { const [ds, f, z] = [[-3.3, -1.05, 1.12], [-4.6, 1.75, 1], [-6.6, 0.15, 1.05]][i], go = Math.max(1 - sm(c, 0.86, 1), sm(e, 0, 0.12)), D = -24 * (1 - c) + 19 * e, m = at(s0 + ds + D, lerp(f, [-1.7, -0.9, -1.5][i], sm(e, 0, 0.4)), v); o.root.visible = q > 0.14 && q < 1.97; o.root.position.copy(m.p); o.root.rotation.set(0, m.h + [0.10, -0.16, 0][i] * (1 - go), 0)
      stride(o, RAPTOR_RUN, 0.10 + D / (H * z) + i * 0.37 * go, { jaw: 0.05 + 0.10 * Math.max(0, Math.sin(t * 0.8 + i * 2.2)), head: -0.5 + 0.1 * Math.sin(t * 0.5 + i), look: (0.30 * Math.sin(t * 0.55 + i * 2)) * (1 - go), idle: t * 1.3 + i * 5, amp: lerp(0.14, 1, go) }) })
    // the Triceratops trots up behind its kart, scrapes the ground, and every few seconds makes a short charge at it
    const T = this.tops, come = sm(q, 1.10, 1.97), hold = sm(q, 1.90, 2), w = (t * 0.9) % 9, hill = (a: number, b: number, s: number) => sm(w, a, a + s) * (1 - sm(w, b - s, b)); T.root.visible = q > 1.12
    if (T.root.visible) { const rush = (sm(w, 4.5, 5.3) - sm(w, 6.7, 8.7)) * hold, dd = -23 * (1 - come) + 1.5 * rush, r2 = at(s0 - 9.3 + dd, lerp(-0.1, -0.55, come), v); T.root.position.copy(r2.p); T.root.position.y = 0; T.root.rotation.set(0, r2.h + 0.16 * come, 0)
      T.pose({ dist: dd / 0.92, run: Math.max(1 - sm(come, 0.9, 1), hold * Math.max(hill(4.4, 5.4, 0.25), 0.7 * hill(6.6, 8.8, 0.35))), t, paw: hold * hill(0.6, 4.3, 0.5), low: lerp(0.25, 0.25 + 0.75 * Math.max(hill(1.0, 5.6, 0.7), 0) - 0.9 * hill(5.5, 6.7, 0.35), hold), look: 0.12 * Math.sin(t * 0.5) * hold, jaw: 0.05 + 0.28 * hill(5.5, 6.8, 0.3) * hold }) }
    const n = smoke.n; for (let i = 0; i < n; i++) { const [p, k] = puff.length ? puff[i % puff.length] : [v, 0]; if (k > 0.02) { const m = (i * 0.618) % 1, x = p.x + Math.sin(i * 12.9) * (0.35 + m * 0.9) - m * 1.4, z = p.z + Math.cos(i * 7.7) * (0.35 + m * 0.9); smoke.set(i, new V3(x, Math.max(0, ground(x, z)) + 0.12 + m * 0.55, z), 0.5 + m * 1.3, 0.24 * k * (1 - m * 0.8), 0.25) } else smoke.set(i, new V3(0, -5, 0), 0.01, 0) } smoke.done()
  }
}
export type { KartPack }

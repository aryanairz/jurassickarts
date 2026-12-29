import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { patch } from './env'
import { at } from './track'
import { ground, REFLECT } from './jungle'
import { horn, type Dino } from './dino'
import { stride, RAPTOR_RUN, REX_RUN } from './gait'
import { dye, type Paint } from './trike'
import { ACT, Acts } from './acts'
/** The scenes on the Games page. The bungee trampoline and the playground are built here, the shorter ones in acts.ts. Sizes are metres. */
const V3 = THREE.Vector3, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp
export const sm = (x: number, a: number, b: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
export type P3 = [number, number, number]
const Y = new V3(0, 1, 0)
export const STEEL: Paint = { c: '#2b2e31', rough: 0.42, metal: 0.7 }, YELLOW: Paint = { c: '#f2b41c', rough: 0.34 }, BLACK: Paint = { c: '#17181a', rough: 0.7 }, ORANGE: Paint = { c: '#e8661c', rough: 0.4 }, TEAL: Paint = { c: '#1f7f86', rough: 0.36 }, WOOD: Paint = { c: '#8a5a33', rough: 0.78 }, PLANK: Paint = { c: '#a87446', rough: 0.8 }, CREAM: Paint = { c: '#efe8d2', rough: 0.4 }, GREEN: Paint = { c: '#4f8a3a', rough: 0.42 }, ROPE: Paint = { c: '#c9b182', rough: 0.9 }
/** A bar between two points: round, or square when `sq` is given. */
export const bar = (a: P3, b: P3, r: number, p: Paint, r2 = r, seg = 10) => { const A = new V3(...a), d = new V3(...b).sub(A), L = d.length(), g = new THREE.CylinderGeometry(r2, r, L, seg); g.applyMatrix4(new THREE.Matrix4().compose(A.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(Y, d.normalize()), new V3(1, 1, 1))); return dye(g, p) }
export const slab = (c: P3, s: P3, p: Paint, tilt = 0) => dye(new THREE.BoxGeometry(...s).rotateZ(tilt).translate(...c), p)
export const ball = (c: P3, r: number, p: Paint) => dye(new THREE.SphereGeometry(r, 14, 10).translate(...c), p)

const MAT_Y = 0.92, MAST: P3[] = [[0, 6.1, -2.75], [0, 6.1, 2.75]], KID = 0.84, UP = 2.5, AIR = 1.75, LAND = 0.55
function trampoline() {
  const g: THREE.BufferGeometry[] = [], R = 1.72
  g.push(dye(new THREE.TorusGeometry(R + 0.24, 0.045, 10, 56).rotateX(Math.PI / 2).translate(0, MAT_Y - 0.03, 0), STEEL))
  for (let i = 0; i < 12; i++) { const s = new THREE.RingGeometry(R - 0.02, R + 0.30, 8, 1, (i / 12) * Math.PI * 2 + 0.012, Math.PI / 6 - 0.024).rotateX(-Math.PI / 2), under = s.clone().rotateX(Math.PI).translate(0, 0, 0); for (const [q, y] of [[s, MAT_Y + 0.035], [under, MAT_Y - 0.01]] as const) g.push(dye(q.translate(0, y, 0), i % 2 ? YELLOW : BLACK)); g.push(dye(new THREE.CylinderGeometry(R + 0.30, R + 0.30, 0.05, 8, 1, true, (i / 12) * Math.PI * 2 + 0.012 + Math.PI / 2, Math.PI / 6 - 0.024).translate(0, MAT_Y + 0.012, 0), i % 2 ? YELLOW : BLACK)) }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3, c = Math.cos(a) * (R + 0.24), s = Math.sin(a) * (R + 0.24); g.push(bar([c, MAT_Y - 0.04, s], [c * 1.04, 0, s * 1.04], 0.035, STEEL)) }
  g.push(dye(new THREE.TorusGeometry(R + 0.31, 0.03, 8, 56).rotateX(Math.PI / 2).translate(0, 0.05, 0), STEEL))
  // two leaning masts, each on a wide foot, with a pulley at the top
  for (const m of MAST) { const s = Math.sign(m[2]); g.push(bar([0, 0, s * 2.45], m, 0.085, YELLOW, 0.055, 14), bar([-1.15, 0.06, s * 2.45], [1.15, 0.06, s * 2.45], 0.055, STEEL), bar([-0.95, 0.06, s * 2.45], [0, 2.1, s * 2.555], 0.035, STEEL), bar([0.95, 0.06, s * 2.45], [0, 2.1, s * 2.555], 0.035, STEEL), dye(new THREE.TorusGeometry(0.10, 0.035, 8, 20).translate(m[0], m[1] - 0.06, m[2] - s * 0.07), STEEL), ball([m[0], m[1] + 0.05, m[2]], 0.085, ORANGE)); for (const h of [0.30, 0.62]) g.push(dye(new THREE.CylinderGeometry(0.098, 0.098, 0.34, 14).translate(0, 6.1 * h, s * lerp(2.45, 2.75, h)), BLACK)) }
  return mergeGeometries(g)!
}
/** The jumping mat, one metre deep; it is squashed to however far it is pushed down right now. */
function bed() { const g = new THREE.CircleGeometry(1.74, 56).rotateX(-Math.PI / 2), r = new THREE.RingGeometry(0.001, 1.74, 48, 12).rotateX(-Math.PI / 2), p = r.attributes.position; g.dispose(); for (let i = 0; i < p.count; i++) { const q = Math.min(1, Math.hypot(p.getX(i), p.getZ(i)) / 1.74); p.setY(i, -((1 - q) ** 1.5)) } r.computeVertexNormals(); const o = dye(r, BLACK); return o }

/** The playground stands with its front to +x. Tower A is tall, with the slide; tower B is lower, with the climbing wall in front and the steps behind. */
const A = { z: -1.45, d: 2.0, h: 4.45 }, B = { z: 1.75, d: 1.35, h: 3.7 }, W = 0.85, SLIDE: P3[] = [[0.80, A.d, A.z], [1.15, A.d - 0.03, A.z], [1.9, 1.52, A.z], [2.9, 0.78, A.z], [3.65, 0.34, A.z], [4.35, 0.26, A.z]]
function playground() {
  const g: THREE.BufferGeometry[] = []
  for (const [t, roof] of [[A, TEAL], [B, GREEN]] as const) {
    for (const x of [-W, W]) for (const z of [-W, W]) g.push(bar([x, -0.5, t.z + z], [x, t.h - 1.0, t.z + z], 0.075, WOOD, 0.07, 12))
    for (let i = 0; i < 7; i++) g.push(slab([-W + 0.12 + i * 0.243, t.d - 0.04, t.z], [0.225, 0.07, W * 2 + 0.16], PLANK)); for (const s of [-1, 1]) g.push(slab([0, t.d - 0.13, t.z + s * W], [W * 2, 0.12, 0.07], WOOD), slab([s * W, t.d - 0.13, t.z], [0.07, 0.12, W * 2], WOOD))
    // a four-sided roof with a row of plates along it, like a stegosaurus
    const e = t.h - 1.05; g.push(dye(new THREE.ConeGeometry(1.62, 1.15, 4, 1).rotateY(Math.PI / 4).translate(0, e + 0.575, t.z), roof)); g.push(dye(new THREE.BoxGeometry(2.3, 0.07, 2.3).translate(0, e, t.z), WOOD))
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const k = 0.14 + i * 0.22, x = 1.145 * (1 - k), h = 0.30 - 0.03 * i, y = e + 1.15 * k; g.push(dye(horn([[x, y - 0.05, t.z + s * x], [x + 0.05, y + h * 0.6, t.z + s * (x + 0.05)], [x - 0.02, y + h, t.z + s * (x - 0.02)]], [0.10, 0.06, 0.004], 10), CREAM)) }
    g.push(dye(horn([[0, e + 1.05, t.z], [0, e + 1.35, t.z], [0.02, e + 1.6, t.z]], [0.13, 0.08, 0.004], 12), CREAM))
  }
  const rail = (a: P3, b: P3) => { g.push(bar([a[0], a[1] + 0.72, a[2]], [b[0], b[1] + 0.72, b[2]], 0.035, WOOD)); const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.2)); for (let i = 1; i < n; i++) { const k = i / n, x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k), z = lerp(a[2], b[2], k); g.push(bar([x, y, z], [x, y + 0.72, z], 0.018, YELLOW, 0.018, 6)) } }
  rail([-W, A.d, A.z - W], [W, A.d, A.z - W]); rail([-W, A.d, A.z - W], [-W, A.d, A.z + W]); rail([W, B.d, B.z - W], [W, B.d, B.z + W]); rail([-W, B.d, B.z + W], [W, B.d, B.z + W]); rail([W, A.d, A.z - W], [W, A.d, A.z - 0.52]); rail([W, A.d, A.z + 0.52], [W, A.d, A.z + W])
  // the bridge: loose planks between the towers, with ropes to hold
  const z0 = A.z + W, z1 = B.z - W, by = (k: number) => lerp(A.d, B.d, k) - 0.16 * Math.sin(Math.PI * k); for (let i = 0; i < 8; i++) { const k = (i + 0.5) / 8; g.push(dye(new THREE.BoxGeometry(1.05, 0.05, 0.16).rotateX(0.42).translate(0, by(k) - 0.03, lerp(z0, z1, k)), PLANK)) }
  for (const x of [-0.6, 0.6]) for (const h of [0.02, 0.75]) g.push(dye(horn(Array.from({ length: 9 }, (_, i) => [x, by(i / 8) + h, lerp(z0, z1, i / 8)]), Array(9).fill(0.022), 8), ROPE)); for (const x of [-0.6, 0.6]) for (let i = 1; i < 7; i++) g.push(bar([x, by(i / 7), lerp(z0, z1, i / 7)], [x, by(i / 7) + 0.75, lerp(z0, z1, i / 7)], 0.011, ROPE, 0.011, 5))
  // the slide: a trough with rolled edges
  const c = new THREE.CatmullRomCurve3(SLIDE.map(p => new V3(...p))), n = 40, prof: [number, number][] = [[-0.47, 0.24], [-0.43, 0.27], [-0.38, 0.22], [-0.33, 0.05], [-0.22, 0], [0.22, 0], [0.33, 0.05], [0.38, 0.22], [0.43, 0.27], [0.47, 0.24], [0.44, 0.02], [0.28, -0.05], [-0.28, -0.05], [-0.44, 0.02]], pos: number[] = [], ix: number[] = [], m = prof.length
  for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n), t = c.getTangent(i / n), up = new V3(-t.y, t.x, 0); for (const [z, y] of prof) pos.push(p.x + up.x * y, p.y + up.y * y, p.z + z); if (i) for (let j = 0; j < m; j++) { const a = (i - 1) * m + j, b = (i - 1) * m + ((j + 1) % m), d = i * m + j, e = i * m + ((j + 1) % m); ix.push(a, b, d, b, e, d) } }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.setIndex(ix); s.computeVertexNormals(); g.push(dye(s, YELLOW)); for (const x of [2.3, 3.5]) for (const z of [-0.36, 0.36]) { const y = x < 3 ? 1.10 : 0.24; g.push(bar([x, -0.4, A.z + z], [x, y, A.z + z], 0.035, STEEL)) }
  // the climbing wall
  g.push(slab([W + 0.32, B.d / 2 - 0.02, B.z], [0.07, 1.52, 1.62], TEAL, 0.42)); const hold = [YELLOW, ORANGE, CREAM, GREEN]; for (let i = 0; i < 15; i++) { const k = (Math.floor(i / 3) + 0.5) / 5, z = ((i % 3) - 1) * 0.48 + (Math.floor(i / 3) % 2 ? 0.14 : -0.12), u = (k - 0.5) * 1.4; g.push(dye(new THREE.SphereGeometry(0.075, 12, 8).scale(0.8, 0.75, 1.1).translate(W + 0.37 - Math.sin(0.42) * u, B.d / 2 + Math.cos(0.42) * u, B.z + z), hold[(i * 7) % 4])) }
  // steps up the back
  for (let i = 0; i < 6; i++) g.push(slab([-W - 0.22 - i * 0.30, B.d - 0.2 - i * 0.215, B.z], [0.30, 0.06, 1.15], PLANK)); for (const z of [-0.6, 0.6]) g.push(bar([-W, B.d - 0.1, B.z + z], [-W - 1.95, -0.05, B.z + z], 0.05, WOOD), bar([-W, B.d + 0.7, B.z + z], [-W - 1.85, 0.72, B.z + z], 0.03, WOOD), bar([-W - 1.85, -0.2, B.z + z], [-W - 1.85, 0.75, B.z + z], 0.04, WOOD))
  return mergeGeometries(g)!
}
/** Once round for a young raptor: up the steps, over the bridge, down the slide, and back round the side. [x, y, z, metres a second, how much it is sliding] */
const ROUND: [number, number, number, number, number][] = [[-2.95, 0, B.z, 1.5, 0], [-W, B.d, B.z, 1.3, 0], [-0.05, B.d, B.z - 0.25, 1.4, 0], [0, B.d - 0.08, B.z - W, 1.4, 0], [0, (A.d + B.d) / 2 - 0.16, (A.z + B.z) / 2, 1.4, 0], [0, A.d, A.z + W, 1.2, 0], [0.18, A.d, A.z + 0.12, 0.9, 0], [0.95, A.d, A.z, 1.5, 0.5], [1.9, 1.52, A.z, 2.8, 1], [2.9, 0.78, A.z, 3.4, 1], [3.65, 0.34, A.z, 2.6, 1], [4.5, 0.22, A.z, 1.8, 0.4], [5.0, 0, A.z - 0.35, 1.8, 0], [4.7, 0, -2.9, 2.2, 0], [3.3, 0, -3.6, 2.6, 0], [0, 0, -3.6, 2.8, 0], [-2.6, 0, -3.0, 2.8, 0], [-4.2, 0, -1.0, 2.6, 0], [-4.4, 0, 0.9, 2.2, 0], [-3.8, 0, B.z - 0.1, 1.8, 0]]
export type GamesLook = { q: number; t: number }
export class Games {
  rig = new THREE.Group(); park = new THREE.Group(); private mat: THREE.Mesh; private cord: THREE.InstancedMesh; private belt: THREE.Mesh; private path: THREE.CatmullRomCurve3; private when: number[] = [0]; private dist: number[] = [0]; private gone = 0; private acts: Acts; private was = -1; private t0 = 0; private v = new V3()
  constructor(public s1: number, public s2: number, scene: THREE.Scene, private kids: Dino[], rex: Dino) {
    const paint = () => patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }), { paint: true, uniforms: { uTb: { value: new THREE.Color(0) }, uTa: { value: new THREE.Color(0) }, uGr: { value: 0.12 }, uGl: { value: 0 } } }), m = paint(), both = paint(); both.side = THREE.DoubleSide
    const add = (g: THREE.BufferGeometry, to: THREE.Object3D, k = m) => { const o = new THREE.Mesh(g, k); o.castShadow = o.receiveShadow = true; to.add(o); return o }
    add(trampoline(), this.rig); this.mat = add(bed(), this.rig, both); this.mat.position.y = MAT_Y; add(playground(), this.park, both)
    const cg = dye(new THREE.CylinderGeometry(0.017, 0.017, 1, 6).translate(0, 0.5, 0), ORANGE); this.cord = new THREE.InstancedMesh(cg, m, 6); this.cord.frustumCulled = false; this.cord.castShadow = true; this.rig.add(this.cord)
    this.belt = add(mergeGeometries([dye(new THREE.TorusGeometry(0.245, 0.035, 10, 32).rotateY(Math.PI / 2), ORANGE), ball([0, 0, 0.27], 0.05, STEEL), ball([0, 0, -0.27], 0.05, STEEL)])!, kids[0].bone.hips); this.belt.visible = false
    for (const [o, s, turn] of [[this.rig, s1, -0.50], [this.park, s2, -0.42]] as const) { const q = at(s, 0); o.position.copy(q.p); o.rotation.y = q.h + turn; o.visible = false; o.traverse(k => k.layers.enable(REFLECT)); scene.add(o); o.updateMatrixWorld(true) }
    this.acts = new Acts(scene, { p: at(s1, 0).p.clone(), h: at(s1, 0).h }, both, kids, rex)
    this.path = new THREE.CatmullRomCurve3(ROUND.map(p => new V3(p[0], p[1], p[2])), true, 'centripetal'); ROUND.forEach((p, i) => { const n = ROUND[(i + 1) % ROUND.length]; let L = 0; const a = this.spot(i, new V3()), b = new V3(); for (let k = 1; k <= 8; k++) { this.spot(i + k / 8, b); L += a.distanceTo(b); a.copy(b) } this.dist.push(this.dist[i] + L); this.when.push(this.when[i] + (L * 2) / (p[3] + n[3])) })
  }
  private spot(i: number, out: THREE.Vector3) { return this.path.getPoint((((i / ROUND.length) % 1) + 1) % 1, out) }
  hide() { if (!this.gone) for (const o of [this.rig, this.park, this.belt]) o.visible = false; this.acts.hide(); this.was = -1; this.gone = 1; this.kids[0].root.scale.setScalar(1.12); this.kids[1].root.scale.setScalar(1); this.kids[2].root.scale.setScalar(1.05); for (const k of this.kids) k.root.rotation.order = 'XYZ' }
  /** q 0 is the trampoline, 1 the playground, and from 2 on the short scenes. */
  pose({ q, t }: GamesLook, rex: Dino) { this.gone = 0; q = Math.round(q); if (q !== this.was) { this.was = q; this.t0 = t } const one = q === 0, u = t - this.t0; this.rig.visible = this.belt.visible = one; this.park.visible = q === 1; if (q > 1) { this.acts.pose(q - 2, u % ACT, t); return } this.acts.hide(); for (const k of this.kids) { k.root.visible = true; k.root.rotation.order = 'YXZ' } if (one) this.jump(u, rex); else this.play(t, rex) }
  private legs(d: Dino, a: number, b: number, c: number) { for (const s of ['L', 'R']) { d.bone['femur' + s].rotation.z += a; d.bone['tibia' + s].rotation.z += b; d.bone['meta' + s].rotation.z += c } }
  private jump(t: number, rex: Dino) {
    const [d, k1, k2] = this.kids, T = AIR + LAND, u = t + LAND + AIR * 0.40, n = Math.floor(u / T), f = u - n * T, air = f > LAND, a = air ? (f - LAND) / AIR : 0, push = air ? 0 : Math.sin((f / LAND) * Math.PI), high = air ? 4 * a * (1 - a) : 0, flip = n % 2 === 0, turn = air && flip ? sm(a, 0.10, 0.92) * Math.PI * 2 : 0, h0 = d.joint.hips.y * KID
    const tuck = sm(high, 0.25, 0.85) * (flip ? 1 : 0.35), star = flip ? 0 : sm(high, 0.3, 0.9), crouch = push * 0.30, dip = 0.42 * push, hip = MAT_Y + h0 + UP * high - dip - crouch * KID * 0
    stride(d, RAPTOR_RUN, 0.12, { crouch, jaw: 0.12 + 0.42 * sm(high, 0.2, 0.8), head: -0.45 + 0.25 * tuck, idle: t, amp: 0.05 }); this.legs(d, 0.95 * tuck, -1.15 * tuck, 0.95 * tuck); if (star) for (const [s, e] of [['L', 1], ['R', -1]] as const) { d.bone['femur' + s].rotation.x += 0.75 * star * e; d.bone['arm' + s].rotation.x += 0.9 * star * e }
    for (const s of ['L', 'R']) d.bone['arm' + s].rotation.z += 0.9 * high; for (let i = 1; i <= 6; i++) d.bone['tail' + i].rotation.z += 0.10 * tuck - 0.06 * push
    const lean = 0.10 * star; d.root.scale.setScalar(KID); const p = this.rig.localToWorld(new V3(0, hip, 0)); d.root.rotation.set(0, this.rig.rotation.y - 0.35, turn + lean); const o = new V3(0, h0, 0).applyEuler(d.root.rotation); d.root.position.copy(p).sub(o)
    this.mat.scale.y = Math.max(0.03, dip * 1.15); d.root.updateMatrixWorld(true)
    // six cords, three a side, from the pulleys to the belt
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(); [1, -1].forEach((s, j) => { const e = this.rig.worldToLocal(d.bone.hips.localToWorld(new V3(0, 0, 0.29 * s))), m = MAST[s > 0 ? 1 : 0]; for (let i = 0; i < 3; i++) { const top = new V3(m[0] + (i - 1) * 0.05, m[1] - 0.10, m[2] - 0.10 * s), v = e.clone().sub(top), L = v.length(); this.cord.setMatrixAt(j * 3 + i, M.compose(top, Q.setFromUnitVectors(Y, v.normalize()), new V3(1, L, 1))) } }); this.cord.instanceMatrix.needsUpdate = true
    // everybody else watches, and their heads go up and down with the jumper
    const up = lerp(-0.1, 0.55, high); [k1, k2].forEach((k, i) => { const q = at(this.s1 + [-2.2, -4.6][i], [-3.9, 0.9][i], this.v); k.root.scale.setScalar(0.9 + i * 0.1); k.root.position.copy(q.p); k.root.position.y = Math.max(0, ground(q.p.x, q.p.z)); k.root.rotation.set(0, q.h + [-0.55, 0.35][i], 0); stride(k, RAPTOR_RUN, 0.10, { jaw: 0.06 + 0.16 * high, head: up, look: 0.1 * Math.sin(t * 0.5 + i), idle: t * 1.3 + i * 4, amp: 0.12 }) })
    const r = at(this.s1 - 7.0, 6.1, this.v); rex.root.visible = true; rex.root.position.copy(r.p); rex.root.position.y = 0; rex.root.rotation.set(0, r.h + 0.42, 0); stride(rex, REX_RUN, 0.12, { jaw: 0.10 + 0.16 * high, head: lerp(-0.5, -0.12, high), look: 0.06 * Math.sin(t * 0.33), idle: t, amp: 0.16 })
  }
  private play(t: number, rex: Dino) {
    const N = ROUND.length, all = this.when[N], long = this.dist[N], z = 0.62, H = (RAPTOR_RUN.front + RAPTOR_RUN.back) / RAPTOR_RUN.duty, a = new V3(), b = new V3(), yaw0 = this.park.rotation.y
    this.kids.forEach((d, i) => {
      let w = (t + 7.0 + (i * all) / 3) % all, j = 0; while (j < N - 1 && this.when[j + 1] <= w) j++; const f = (w - this.when[j]) / (this.when[j + 1] - this.when[j]), x = j + f, slide = sm(lerp(ROUND[j][4], ROUND[(j + 1) % N][4], f), 0.1, 0.9), D = lerp(this.dist[j], this.dist[j + 1], f)
      this.spot(x - 0.12, a); this.spot(x + 0.12, b); const dx = b.x - a.x, dz = b.z - a.z, flat = Math.hypot(dx, dz), tilt = Math.atan2(b.y - a.y, flat); this.spot(x, a); this.park.localToWorld(a); if (!slide && ROUND[j][1] === 0 && ROUND[(j + 1) % N][1] === 0) a.y = Math.max(0, ground(a.x, a.z))
      d.root.scale.setScalar(z); d.root.position.copy(a); d.root.position.y -= slide * 0.50 * z * 1.55; d.root.rotation.set(0, yaw0 + Math.atan2(-dz, dx), lerp(tilt * 0.35, tilt * 0.55, slide))
      stride(d, RAPTOR_RUN, D / (H * z), { jaw: 0.08 + 0.4 * slide, head: lerp(-0.5, -0.2, slide), look: 0.12 * Math.sin(t * 0.9 + i * 2) * (1 - slide), idle: t * 1.3 + i * 5, amp: 1 - slide }); this.legs(d, 0.95 * slide, 0.35 * slide, 0.2 * slide); for (const s of ['L', 'R']) d.bone['arm' + s].rotation.z += 1.3 * slide; for (let k = 1; k <= 3; k++) d.bone['tail' + k].rotation.z -= 0.16 * slide })
    void long; const r = at(this.s2 - 5.6, 7.6, this.v); rex.root.visible = true; rex.root.position.copy(r.p); rex.root.position.y = 0; rex.root.rotation.set(0, r.h + 0.35, 0); stride(rex, REX_RUN, 0.12, { jaw: 0.10 + 0.04 * Math.sin(t * 0.6), head: -0.42, look: 0.22 * Math.sin(t * 0.36), idle: t, amp: 0.16 })
  }
}

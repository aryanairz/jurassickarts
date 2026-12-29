import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ground, REFLECT } from './jungle'
import { horn, type Dino } from './dino'
import { stride, RAPTOR_RUN, REX_RUN } from './gait'
import { dye, type Paint } from './trike'
import { bar, ball, slab, sm, BLACK, CREAM, GREEN, ORANGE, STEEL, TEAL, YELLOW, type P3 } from './games'
/** The short scenes on the Games page: laser tag, virtual reality, arcade, shooting gallery and flash pads. Each is five seconds long and then starts again. They all stand on the same stretch of road; +x is towards the camera, z runs right (-) to left (+), sizes are metres. */
export const ACT = 5
const V3 = THREE.Vector3, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, Y = new V3(0, 1, 0), X = new V3(1, 0, 0), TAU = Math.PI * 2
const NAVY: Paint = { c: '#17233f', rough: 0.5 }, RED: Paint = { c: '#c4322a', rough: 0.4 }, PURPLE: Paint = { c: '#5b3a8c', rough: 0.38 }, ROCK: Paint = { c: '#8a5a44', rough: 0.85 }
/** Colours that give off light. */
const lit = (c: string, k: number) => new THREE.Color(c).multiplyScalar(k), BLUE = lit('#2a9dff', 3.2), FIRE = lit('#ff6a14', 3.2), LIME = lit('#58ff5c', 2.6), PINK = lit('#ff3a92', 3), GOLD = lit('#ffd02e', 2.8), WHITE = lit('#ffffff', 3.4), TEAM = [BLUE, FIRE, LIME]
const head = (x: number, z: number, tx: number, tz: number) => Math.atan2(-(tz - z), tx - x)
/** 0 to 1 and back between two times. */
const hill = (u: number, a: number, b: number, soft = 0.25) => sm(u, a, a + soft) * (1 - sm(u, b - soft, b))
/** Many small glowing shapes drawn together. Fill it anew each frame with put(), then done(). */
class Sparks {
  mesh: THREE.InstancedMesh; private i = 0; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private s = new V3(); private d = new V3()
  constructor(g: THREE.BufferGeometry, private n: number, to: THREE.Object3D) { this.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ fog: false }), n); this.mesh.setColorAt(0, WHITE); this.mesh.frustumCulled = false; to.add(this.mesh) }
  put(p: THREE.Vector3, size: number | P3, c: THREE.Color, along?: THREE.Vector3 | THREE.Euler) {
    if (this.i >= this.n) return; if (along instanceof THREE.Euler) this.q.setFromEuler(along); else if (along) this.q.setFromUnitVectors(X, this.d.copy(along).normalize()); else this.q.identity()
    if (typeof size === 'number') this.s.setScalar(size); else this.s.set(...size); this.mesh.setMatrixAt(this.i, this.m.compose(p, this.q, this.s)); this.mesh.setColorAt(this.i++, c)
  }
  done() { this.mesh.count = this.i; this.i = 0; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true }
}
type Gear = { gun: THREE.Object3D; vest: THREE.Mesh; visor: THREE.Object3D; wands: THREE.Object3D }
function crate(c: P3, w: number, h: number) { const [x, y, z] = c, g = [slab([x, y + h / 2, z], [w, h, w], NAVY)]; for (const a of [-1, 1]) for (const b of [-1, 1]) g.push(slab([x + (a * w) / 2, y + h / 2, z + (b * w) / 2], [0.09, h + 0.05, 0.09], YELLOW)); for (const e of [0.03, h - 0.03]) for (const a of [-1, 1]) g.push(slab([x + (a * w) / 2, y + e, z], [0.09, 0.09, w], YELLOW), slab([x, y + e, z + (a * w) / 2], [w, 0.09, 0.09], YELLOW)); return g }
/** A little stuffed dinosaur, the prize in the claw machine. */
function plush() { return mergeGeometries([dye(new THREE.SphereGeometry(0.13, 16, 12).scale(1.15, 1, 1), GREEN), ball([0.12, 0.12, 0], 0.095, GREEN), dye(new THREE.SphereGeometry(0.05, 10, 8).scale(1.3, 0.8, 1).translate(0.21, 0.10, 0), CREAM), ball([0.17, 0.17, 0.05], 0.02, BLACK), ball([0.17, 0.17, -0.05], 0.02, BLACK), dye(horn([[-0.10, 0.02, 0], [-0.22, 0.03, 0], [-0.30, 0.12, 0]], [0.07, 0.045, 0.005], 10), GREEN), ...[-0.06, 0.02, 0.09].map(x => dye(horn([[x, 0.11, 0], [x - 0.02, 0.20, 0]], [0.035, 0.003], 8), ORANGE)), ...[-0.07, 0.07].flatMap(z => [ball([0.06, -0.11, z], 0.045, GREEN), ball([-0.07, -0.11, z], 0.045, GREEN)])])! }
const CM: P3 = [-0.7, 0, -0.75] // where the claw machine stands
function machine() {
  const [x, , z] = CM, w = 0.72, g = [slab([x, 0.45, z], [w * 2, 0.9, w * 2], RED), slab([x, 2.42, z], [w * 2 + 0.06, 0.4, w * 2 + 0.06], RED), slab([x, 0.92, z], [w * 2 + 0.05, 0.05, w * 2 + 0.05], YELLOW), slab([x, 2.2, z], [w * 2 + 0.07, 0.05, w * 2 + 0.07], YELLOW), slab([x + w + 0.02, 0.45, z + 0.36], [0.03, 0.4, 0.42], BLACK), slab([x + w + 0.12, 0.86, z - 0.25], [0.26, 0.07, 0.62], STEEL), bar([x + w + 0.12, 0.88, z - 0.36], [x + w + 0.15, 1.04, z - 0.36], 0.014, STEEL), ball([x + w + 0.15, 1.06, z - 0.36], 0.04, YELLOW), slab([x - w + 0.02, 1.56, z], [0.03, 1.28, w * 2], NAVY)]
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.push(slab([x + a * (w - 0.03), 1.56, z + b * (w - 0.03)], [0.06, 1.28, 0.06], YELLOW)); const col = [TEAL, ORANGE, YELLOW, CREAM, PURPLE, GREEN]
  for (let i = 0; i < 46; i++) { const a = Math.sin(i * 12.9) * 0.56, b = Math.sin(i * 7.7 + 1) * 0.56, r = 0.11 + 0.03 * Math.sin(i * 3.1); if (a > 0.1 && b > 0.1) continue; g.push(dye(new THREE.SphereGeometry(r, 10, 8).scale(1, 1.25, 1).rotateX(i).translate(x + a, 1.0 + (i % 3) * 0.09, z + b), col[i % 6])) }
  return g
}
/** An upright arcade cabinet, its screen towards +x. */
function cabinet(p: Paint) { const s = new THREE.Shape([[0.36, 0], [0.36, 0.92], [0.58, 1.0], [0.56, 1.08], [0.26, 1.16], [0.12, 1.78], [0.40, 1.90], [0.40, 2.16], [-0.36, 2.16], [-0.36, 0]].map(q => new THREE.Vector2(...(q as [number, number])))), g = [dye(new THREE.ExtrudeGeometry(s, { depth: 0.84, bevelEnabled: false }).translate(0, 0, -0.42), p)]; g.push(slab([0.40, 1.17, 0], [0.02, 0.02, 0.8], BLACK), bar([0.44, 1.10, -0.18], [0.45, 1.24, -0.18], 0.013, STEEL), ball([0.45, 1.26, -0.18], 0.035, RED)); for (const z of [0.04, 0.14, 0.24]) g.push(ball([0.44, 1.12, z], 0.028, YELLOW)); return mergeGeometries(g)! }
/** What the arcade screens show: a small kart game in big pixels. */
function game(flip: boolean) {
  const c = document.createElement('canvas'); c.width = 40; c.height = 32; const x = c.getContext('2d')!, r = (f: string, ...a: [number, number, number, number]) => { x.fillStyle = f; x.fillRect(...a) }
  r(flip ? '#2b1055' : '#0d3b66', 0, 0, 40, 14); r(flip ? '#ff6f59' : '#2a9d4b', 0, 14, 40, 18); for (let y = 14; y < 32; y++) { const w = 3 + (y - 14) * 1.1; r((y >> 1) & 1 ? '#f4f1de' : '#e63946', 20 - w - 2, y, 2 * w + 4, 1); r('#33363d', 20 - w, y, 2 * w, 1) } r('#ffd166', flip ? 6 : 28, 3, 5, 5); r('#ff7b00', 16, 23, 8, 4); r('#111', 14, 24, 2, 4); r('#111', 24, 24, 2, 4); r('#fff', 18, 20, 4, 3); r('#fff', 2, 1, 9, 2)
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t
}
const BD = { x: -1.5, z: 1.55, turn: 0.42 } // the shooting gallery's board
function board() {
  const g = [slab([0, 1.75, 0], [0.1, 2.5, 4.0], NAVY), slab([0.05, 3.05, 0], [0.24, 0.16, 4.2], YELLOW), slab([0.05, 0.45, 0], [0.24, 0.16, 4.2], YELLOW), slab([0.05, 1.75, -2.05], [0.24, 2.7, 0.16], YELLOW), slab([0.05, 1.75, 2.05], [0.24, 2.7, 0.16], YELLOW)]
  for (const z of [-1.7, 1.7]) g.push(bar([-0.1, 0, z], [-0.1, 0.5, z], 0.07, STEEL), bar([-1.2, 0, z], [-0.1, 2.2, z], 0.05, STEEL)); for (let i = 0; i < 3; i++) g.push(slab([0.12, 0.92 + i * 0.72, 0], [0.05, 0.05, 3.9], STEEL)); for (let i = 0; i < 44; i++) g.push(ball([0.055, 0.7 + Math.abs(Math.sin(i * 12.9)) * 2.2, 1.9 * Math.sin(i * 7.7 + 1)], 0.014 + 0.012 * (i % 3 === 0 ? 1 : 0), CREAM))
  return mergeGeometries(g)!
}
const rock = (r: number) => { const g = new THREE.IcosahedronGeometry(r, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + 0.09 * Math.sin(x * 5 + y * 3) + 0.07 * Math.sin(z * 6 - y * 4); p.setXYZ(i, x * r * k, y * r * k, z * r * k) } const n = g.attributes.normal, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); n.setXYZ(i, v.x, v.y, v.z) } return dye(g, ROCK) }
// the flash pad floor: four rows deep, five wide
const TILE = 1.0, NX = 4, NZ = 5, FX = -1.0, tile = (i: number, j: number): [number, number] => [FX + (i - (NX - 1) / 2) * TILE, (j - (NZ - 1) / 2) * TILE], BEAT = 0.5
/** Where each raptor lands on each beat: [row, column, which way it faces]. */
const DANCE: [number, number, number][][] = [
  [[2, 0, -0.5], [3, 1, 0.3], [2, 0, 0.9], [1, 1, 0.2], [2, 0, -0.4], [3, 0, -1.2], [2, 1, 0], [3, 1, -0.6], [2, 0, -0.1], [2, 0, -0.5]],
  [[1, 2, 0], [2, 2, 0.6], [1, 3, -0.6], [2, 2, 0], [0, 2, 3.14], [1, 2, 6.28], [2, 3, 6.0], [1, 2, 6.6], [1, 2, 6.28], [1, 2, 6.28]],
  [[2, 4, 0.6], [1, 4, 1.1], [2, 4, 0], [3, 3, 0.5], [2, 4, -0.3], [3, 4, 0.4], [1, 4, 1.0], [2, 3, 0.2], [2, 4, 0.2], [2, 4, 0.6]]]
export class Acts {
  root = new THREE.Group(); private set: THREE.Group[] = []; private gear: Gear[] = []; private bolt: Sparks; private dot: Sparks; private cube: Sparks; private pads: Sparks
  private claw = new THREE.Group(); private prong: THREE.Mesh[] = []; private cable: THREE.Mesh; private prize: THREE.Mesh; private meteor: THREE.Mesh[] = []; private big: THREE.Mesh; private tv: THREE.Mesh[] = []; private a = new V3(); private b = new V3(); private all: Dino[]
  constructor(scene: THREE.Scene, place: { p: THREE.Vector3; h: number }, paint: THREE.Material, private kids: Dino[], private rex: Dino) {
    const add = (g: THREE.BufferGeometry, to: THREE.Object3D) => { const o = new THREE.Mesh(g, paint); o.castShadow = o.receiveShadow = true; to.add(o); return o }, glow = (g: THREE.BufferGeometry, c: THREE.Color, to: THREE.Object3D) => { const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, fog: false })); to.add(o); return o }
    this.root.position.copy(place.p); this.root.rotation.y = place.h; for (let i = 0; i < 5; i++) { const g = new THREE.Group(); this.set.push(g); this.root.add(g) } const [tag, vr, arcade, range, floor] = this.set
    // laser tag
    add(mergeGeometries([...crate([0.7, 0, 0], 1.05, 0.95), ...crate([-2.6, 0, 1.1], 0.9, 0.9)])!, tag); for (const [x, y, z, w] of [[0.7, 0.5, 0, 1.08], [-2.6, 0.47, 1.1, 0.93]]) glow(new THREE.BoxGeometry(w, 0.05, w).translate(x, y, z), PINK, tag)
    // virtual reality: a round mat for each player
    for (const [z, c] of [[-2.1, 0], [2.1, 1]]) { add(dye(new THREE.CylinderGeometry(1.25, 1.3, 0.06, 40).translate(0.2, 0.03, z), BLACK), vr); glow(new THREE.TorusGeometry(1.24, 0.025, 8, 60).rotateX(Math.PI / 2).translate(0.2, 0.07, z), TEAM[c], vr) }
    // arcade
    add(mergeGeometries(machine())!, arcade); const [mx, , mz] = CM; glow(new THREE.BoxGeometry(0.03, 0.22, 1.2).translate(mx + 0.77, 2.42, mz), GOLD, arcade); this.claw.position.set(mx, 2.1, mz); arcade.add(this.claw)
    this.cable = add(dye(new THREE.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, 0.5, 0), STEEL), this.claw); add(mergeGeometries([dye(new THREE.CylinderGeometry(0.05, 0.075, 0.10, 14), STEEL), ball([0, -0.05, 0], 0.05, YELLOW)])!, this.claw); for (let i = 0; i < 3; i++) { const o = new THREE.Group(); o.rotation.y = (i / 3) * TAU; this.claw.add(o); this.prong.push(add(dye(horn([[0, 0, 0], [0.15, -0.07, 0], [0.17, -0.19, 0], [0.05, -0.28, 0]], [0.017, 0.017, 0.014, 0.004], 8), STEEL), o)) } this.prize = add(plush(), arcade)
    for (const [i, z, p] of [[0, 1.55, PURPLE], [1, 2.65, TEAL]] as const) { const o = add(cabinet(p), arcade); o.position.set(-0.9, 0, z); o.rotation.y = 0.5; const s = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.56).rotateY(Math.PI / 2).rotateZ(0.22).translate(0.205, 1.47, 0), new THREE.MeshBasicMaterial({ map: game(!!i), fog: false })); o.add(s); this.tv.push(s); glow(new THREE.BoxGeometry(0.02, 0.18, 0.74).translate(0.41, 2.03, 0), i ? BLUE : PINK, o) }
    // shooting gallery, with meteors for targets
    const bd = new THREE.Group(); bd.position.set(BD.x, 0, BD.z); bd.rotation.y = BD.turn; range.add(bd); add(board(), bd); const rg = rock(0.26); for (let i = 0; i < 9; i++) this.meteor.push(add(rg, bd)); this.big = add(rock(0.85), bd); for (let i = 0; i < 9; i++) glow(new THREE.SphereGeometry(0.05, 10, 8).translate(0.16, 3.05, -2 + i * 0.5), i % 2 ? GOLD : FIRE, bd)
    // flash pads
    add(mergeGeometries([slab([FX, 0.03, 0], [NX * TILE + 0.2, 0.06, NZ * TILE + 0.2], BLACK)])!, floor); this.pads = new Sparks(new THREE.BoxGeometry(TILE * 0.9, 0.05, TILE * 0.9), NX * NZ, floor)
    const bar1 = new THREE.CapsuleGeometry(0.5, 1, 4, 8).rotateZ(Math.PI / 2); this.bolt = new Sparks(bar1, 40, this.root); this.dot = new Sparks(new THREE.SphereGeometry(1, 10, 8), 60, this.root); this.cube = new Sparks(new THREE.BoxGeometry(1, 1, 1), 60, vr)
    // things to wear and hold, one set for each animal
    this.all = [...kids, rex]; this.all.forEach((d, i) => { const k = i === 3 ? 2.75 : 1, J = d.joint, fix = (o: THREE.Object3D, b: string, x: number, y: number) => { o.position.set(x, y, 0).sub(J[b]); d.bone[b].add(o); return o }, gun = new THREE.Group(), visor = new THREE.Group(), wands = new THREE.Group(), c = TEAM[i % 3], big = i === 3
      add(mergeGeometries([slab([0.10, 0, 0], [0.42, 0.10, 0.09], BLACK), slab([0.36, 0.012, 0], [0.16, 0.06, 0.06], STEEL), slab([0.0, -0.10, 0], [0.07, 0.16, 0.07], BLACK, -0.25), slab([0.05, 0.075, 0], [0.16, 0.05, 0.05], YELLOW)])!, gun); glow(new THREE.BoxGeometry(0.30, 0.028, 0.10).translate(0.12, 0.02, 0), c, gun); fix(gun, 'chest', big ? 2.35 : 0.93, big ? 1.95 : 0.93); gun.scale.setScalar(big ? 1.9 : 1.15)
      const vest = glow(new THREE.TorusGeometry(1, 0.10, 8, 40).rotateY(Math.PI / 2), c.clone(), new THREE.Group()); vest.scale.set(big ? 0.7 : 0.30, big ? 0.80 : 0.215, big ? 0.72 : 0.165); fix(vest, 'chest', big ? 1.55 : 0.60, big ? 3.02 : 1.20)
      const w = big ? 1.06 : 0.27, hgt = big ? 0.40 : 0.135, dep = big ? 0.50 : 0.17; add(mergeGeometries([slab([0, 0, 0], [dep, hgt, w], CREAM), slab([dep / 2 + 0.01 * k, 0, 0], [0.03 * k, hgt * 0.86, w * 0.92], BLACK), slab([-dep * 0.95, hgt * 0.1, 0], [dep, hgt * 0.3, w * 0.98], BLACK)])!, visor); glow(new THREE.BoxGeometry(0.012 * k, hgt * 0.14, w * 0.7).translate(dep / 2 + 0.026 * k, 0, 0), c, visor); fix(visor, 'head', big ? 3.88 : 1.345, big ? 4.20 : 1.775)
      for (const s of ['L', 'R']) { const h = new THREE.Group(); add(dye(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 8), BLACK), h); glow(new THREE.CapsuleGeometry(0.018, 0.62, 4, 8).translate(0, 0.40, 0), s === 'L' ? BLUE : PINK, h); h.scale.setScalar(big ? 1.9 : 1); h.rotation.z = -0.75; d.bone['hand' + s].add(h); h.userData.wand = 1; wands.userData[s] = h }
      this.gear.push({ gun, vest: vest as THREE.Mesh, visor, wands }) })
    this.wear(-1); this.root.visible = false; scene.add(this.root); this.root.updateMatrixWorld(true); this.root.traverse(o => o.layers.enable(REFLECT))
  }
  /** Laser tag gear for 0 and 3, headsets for 1, nothing otherwise. */
  private wear(n: number) { this.gear.forEach((g, i) => { g.gun.visible = n === 0 || (n === 3 && i < 3); g.vest.visible = n === 0; g.visor.visible = n === 1 && i !== 2; for (const s of ['L', 'R']) (g.wands.userData[s] as THREE.Object3D).visible = n === 1 && i !== 2 }) }
  private on = -1
  hide() { if (this.on < 0) return; this.on = -1; this.root.visible = false; this.wear(-1) }
  /** Stands an animal on the road at x, z, turned by th. */
  private stand(d: Dino, x: number, z: number, th: number, size = 1, y = 0) { d.root.visible = true; const p = this.root.localToWorld(this.a.set(x, 0, z)); d.root.position.copy(p); d.root.position.y = Math.max(0, ground(p.x, p.z)) + y; d.root.rotation.set(0, this.root.rotation.y + th, 0); if (d !== this.rex) d.root.scale.setScalar(size) }
  private spot(d: Dino, bone: string, x: number, y: number, z = 0) { d.root.updateMatrixWorld(true); return this.root.worldToLocal(d.bone[bone].localToWorld(new V3(x, y, z).sub(d.joint[bone]))) }
  /** A bolt of light on its way from a to b, fired at t0, and a flash where it lands. */
  private shot(u: number, t0: number, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Color, hit = true) { const s = (u - t0) * 13, d = this.b.copy(b).sub(a), L = d.length(); if (s < 0) return; if (s < L) this.bolt.put(a.clone().addScaledVector(d, s / L), [0.36, 0.065, 0.065], c, d); if (s < 0.9) this.dot.put(a, 0.12 * (1 - s / 0.9), c); const w = (s - L) / 13; if (hit && w > 0 && w < 0.22) for (let i = 0; i < 5; i++) this.dot.put(new V3(Math.sin(i * 2.4) * w * 2.2, Math.cos(i * 2.4) * w * 2.2, Math.sin(i * 4.1) * w * 2.2).add(b), 0.06 * (1 - w / 0.22), c) }
  /** n: which scene; u: seconds since it began, 0 to 5; t: the clock for small movements. */
  pose(n: number, u: number, t: number) {
    if (this.on !== n) { this.on = n; this.wear(n) } this.root.visible = true; this.set.forEach((g, i) => { g.visible = i === n }); for (const k of this.kids) k.root.rotation.order = 'YXZ'
    ;[this.tag, this.vr, this.arcade, this.range, this.floor][n].call(this, u, t); this.bolt.done(); this.dot.done()
  }
  /** Two raptors blast away at each other and miss. The T. rex is "hiding" behind a crate; they notice. */
  private tag(u: number, t: number) {
    const [A, B, C] = this.kids, rex = this.rex, see = sm(u, 2.05, 2.4), back = sm(u, 4.6, 5), look = see * (1 - back)
    ;[A, B].forEach((d, i) => { const s = i ? 1 : -1, x = 0.1, z = 3.0 * s, th = lerp(head(x, z, 0.9, -3 * s), head(x, z, -5, 0), look), duck = 0.36 * (i ? hill(u, 0.35, 0.95) + hill(u, 1.5, 2.05) : hill(u, 0.0, 0.5) + hill(u, 1.0, 1.55)); this.stand(d, x, z, th, 0.95); stride(d, RAPTOR_RUN, 0.12, { crouch: duck, jaw: 0.12 + 0.35 * hill(u, 2.0, 2.7) + 0.08 * Math.sin(u * 21), head: -0.4 + 0.45 * look, idle: t * 2 + i * 3, amp: 0.10 }) })
    const pop = hill(u, 1.35, 2.3, 0.2) + hill(u, 3.1, 4.8, 0.2); this.stand(C, -1.0, 0, 0, 0.9); stride(C, RAPTOR_RUN, 0.12, { crouch: 0.62 - 0.55 * pop, jaw: 0.1 + 0.3 * hill(u, 3.6, 4.7), head: -0.75 + 0.55 * pop, look: 0.8 * Math.sin((u - 1.3) * 5) * (u < 2.4 ? 1 : 0.3) * pop, idle: t * 1.4, amp: 0.08 })
    const hits = [2.95, 3.1, 3.3, 3.45, 3.65, 3.8], hurt = hits.reduce((q, h) => Math.max(q, hill(u, h, h + 0.35, 0.08)), 0), dead = sm(u, 3.8, 4.5); this.stand(rex, -6.2, 0.4, 0.02 * Math.sin(t)); stride(rex, REX_RUN, 0.12, { crouch: 0.95 * (1 - sm(u, 2.2, 2.7)) + 1.05 * dead, jaw: 0.12 + 0.5 * hill(u, 2.5, 4.4), head: lerp(-0.95, -0.1, hill(u, 2.2, 4.4, 0.4)) + 0.25 * hurt, look: 0.5 * Math.sin(u * 2.2) * (1 - see) + 0.15 * hurt * Math.sin(u * 40), idle: t, amp: 0.1 }); for (const s of ['L', 'R']) rex.bone['arm' + s].rotation.z += 0.9 * hill(u, 2.3, 4.2)
    const ga = this.spot(A, 'chest', 1.42, 0.945), gb = this.spot(B, 'chest', 1.42, 0.945), chest = this.spot(rex, 'chest', 2.5, 3.0)
    for (const [k, h] of [0.12, 0.5, 0.62, 0.98, 1.6, 1.72].entries()) this.shot(u, h, ga, new V3(0.9 - 0.3 * (k % 2), 1.75 + 0.35 * (k % 3), 9), BLUE, false); for (const [k, h] of [0.05, 0.2, 1.05, 1.18, 1.35].entries()) this.shot(u, h, gb, new V3(0.7 - 0.4 * (k % 2), 1.6 + 0.4 * (k % 3), -9), FIRE, false)
    hits.forEach((h, k) => this.shot(u, h - 0.4, k % 2 ? gb : ga, chest.clone().add(new V3(0, 0.35 * Math.sin(k * 2.1), 0.5 * Math.cos(k * 1.7))), k % 2 ? FIRE : BLUE)); const v = this.gear[3].vest.material as THREE.MeshBasicMaterial; v.color.copy(hurt > 0.3 ? WHITE : FIRE).multiplyScalar(dead > 0.5 ? (Math.sin(u * 30) > 0 ? 0.9 : 0.1) : 1)
  }
  /** Headsets on: two raptors slice blocks that nobody else can see, and so does the T. rex. The third raptor has no headset and no idea. */
  private vr(u: number, t: number) {
    const [A, B, C] = this.kids, rex = this.rex, ex = new THREE.Euler(), p = new V3()
    ;[A, B].forEach((d, i) => { const s = i ? 1 : -1, b = u / 0.5 + i * 0.5, f = b % 1, k = Math.floor(b), cut = Math.sin(Math.min(1, f * 1.6) * Math.PI), dir = k % 2 ? 1 : -1, hop = !i && k === 6 ? Math.sin(f * Math.PI) : 0; this.stand(d, -0.1, 2.1 * s, -0.18 * s + 0.35 * dir * cut, 0.98, 0.06 + 0.45 * hop)
      stride(d, RAPTOR_RUN, 0.12, { crouch: 0.16 + 0.14 * cut + (i && k >= 5 && k <= 6 ? 0.3 : 0), jaw: 0.15 + 0.35 * cut, head: -0.35 + 0.25 * cut, look: 0.55 * dir * cut, turn: 0.4 * dir * cut, idle: t * 2 + i, amp: 0.12 }); for (const [q, e] of [['L', 1], ['R', -1]] as const) { const w = e === dir ? cut : -0.3 * cut; d.bone['arm' + q].rotation.z += 0.6 + 1.1 * w; d.bone['arm' + q].rotation.x -= 0.5 * e * w; d.bone['fore' + q].rotation.z += 0.5 * w }
      for (let j = 1; j < 11; j++) { const T = (j - i * 0.5) * 0.5 + 0.12, a = u - T, lane = j % 2 ? 0.42 : -0.42, h = 1.15 + 0.45 * ((j * 0.618) % 1), c = j % 2 ? BLUE : PINK; if (a < -1.1 || a > 0.4) continue; const z = 2.1 * s + lane; if (a < 0) { this.cube.put(p.set(1.75 - a * 3.4, h, z), 0.23 * sm(a, -1.1, -0.85), c, ex.set(0, 0, 0)) } else for (const e of [-1, 1]) this.cube.put(p.set(1.75 - a * 1.2, h + a * 1.4 * e * 0.6 - 4 * a * a, z + e * a * 1.8), [0.27 * (1 - a * 2.4), 0.12 * (1 - a * 2.4), 0.27 * (1 - a * 2.4)], c, ex.set(a * 9 * e, 0, a * 6)) } })
    this.cube.done(); const lk = u < 3.6 ? 0.95 * Math.sin(u * 2.6) : 0, end = sm(u, 3.6, 4.0); this.stand(C, -2.1, 0.0, 0, 0.92); stride(C, RAPTOR_RUN, 0.12, { crouch: 0.02, jaw: 0.05 + 0.22 * end, head: -0.35 + 0.2 * end, look: lk, idle: t * 1.3, amp: 0.08 }); C.bone.head.rotation.x += 0.5 * end * Math.sin(Math.min(1, (u - 3.6) / 0.6) * Math.PI * 0.5)
    const b = u / 0.625, f = b % 1, bite = Math.sin(f * Math.PI), d2 = Math.floor(b) % 2 ? 1 : -1; this.stand(rex, -6.0, 0.2, 0.16 * d2 * bite); stride(rex, REX_RUN, 0.12, { crouch: 0.25 + 0.2 * bite, jaw: 0.1 + 0.6 * (f < 0.5 ? bite : bite * 0.3), head: -0.5 + 0.3 * bite, look: 0.6 * d2 * bite, turn: 0.35 * d2 * bite, idle: t, amp: 0.12 }); for (const [q, e] of [['L', 1], ['R', -1]] as const) { rex.bone['arm' + q].rotation.z += 0.7 + 0.8 * Math.sin(u * 13 + e); rex.bone['fore' + q].rotation.z += 0.5 * Math.sin(u * 13 + e + 1) }
  }
  /** The claw picks up the toy and, of course, drops it. */
  private arcade(u: number, t: number) {
    const [A, B, C] = this.kids, rex = this.rex, [mx, , mz] = CM, over = sm(u, 0.1, 0.9), low = sm(u, 0.95, 1.7) * (1 - sm(u, 2.0, 2.8)), shut = sm(u, 1.7, 1.95) * (1 - sm(u, 3.35, 3.45)), go = sm(u, 2.7, 3.5), cx = lerp(lerp(0.35, -0.05, over), 0.36, go), cz = lerp(lerp(0.35, -0.28, over), 0.2, go), y = 2.02 - 0.62 * low, sway = 0.05 * Math.sin(u * 9) * (low + go)
    this.claw.position.set(mx + cx + sway * 0.4, y, mz + cz + sway); this.claw.children[0].scale.y = Math.max(0.01, 2.2 - y); for (const p of this.prong) p.rotation.z = lerp(0.35, -0.22, shut)
    const drop = clamp((u - 3.4) / 0.38, 0, 1), held = sm(u, 1.9, 1.95), lift = held ? y - 0.29 : 1.14; this.prize.position.set(mx + lerp(-0.05, cx + sway * 0.4, held), lerp(lift, 1.18, drop * drop) + 0.12 * Math.abs(Math.sin(clamp((u - 3.78) / 0.3, 0, 1) * Math.PI)), mz + lerp(-0.28, cz + sway, held)); this.prize.rotation.set(2.6 * drop, 0.5 + 0.4 * Math.sin(u * 3) * go, 1.5 * drop)
    const hope = hill(u, 1.9, 3.5, 0.3), sad = sm(u, 3.6, 4.1), jump = Math.abs(Math.sin(u * 7)) * hope * 0.16
    this.stand(A, 0.75, -3.35, head(0.75, -3.35, mx + 0.45, mz), 0.95, jump); stride(A, RAPTOR_RUN, 0.12, { jaw: 0.08 + 0.4 * hope + 0.1 * sad, head: -0.35 + 0.25 * hope - 0.6 * sad, look: 0.05 * Math.sin(u * 8), idle: t * 2, amp: 0.1 }); A.bone.head.rotation.z -= 0.55 * sad; for (const s of ['L', 'R']) A.bone['arm' + s].rotation.z += 0.5 + 0.12 * Math.sin(u * 22) * (1 - sad)
    // the player at the cabinets hits the buttons with everything it has
    this.stand(B, 1.55, 3.35, head(1.55, 3.35, -0.7, 2.0), 0.88); stride(B, RAPTOR_RUN, 0.12, { crouch: 0.05 + 0.05 * Math.sin(u * 13), jaw: 0.12 + 0.12 * Math.sin(u * 9), head: -0.45, look: 0.16 * Math.sin(u * 6), idle: t * 2 + 2, amp: 0.12 }); for (const [s, e] of [['L', 0], ['R', 2]] as const) B.bone['arm' + s].rotation.z += 0.5 + 0.5 * Math.sin(u * 24 + e)
    this.stand(C, -2.6, 0.55, 0.15, 0.95); stride(C, RAPTOR_RUN, 0.12, { jaw: 0.06 + 0.25 * hope, head: -0.2 - 0.35 * sad, look: -0.45 + 0.25 * Math.sin(u * 1.5), idle: t * 1.4 + 4, amp: 0.1 })
    this.stand(rex, -5.6, -0.9, 0); stride(rex, REX_RUN, 0.12, { crouch: 0.35 + 0.15 * hope, jaw: 0.14 + 0.18 * hope + 0.5 * hill(u, 3.75, 4.9), head: -0.55 + 0.45 * hill(u, 3.7, 5.2, 0.3), look: 0.05 * Math.sin(u * 3), idle: t, amp: 0.12 }); rex.bone.head.rotation.z -= 0.42 * (1 - hill(u, 3.7, 5.2, 0.3)); this.tv.forEach((s, i) => (s.material as THREE.MeshBasicMaterial).color.setScalar(1.5 + 0.35 * Math.sin(u * 17 + i * 2)))
  }
  /** Dinosaurs shooting at meteors. They have been waiting for this. */
  private range(u: number, t: number) {
    const [A, B, C] = this.kids, rex = this.rex, bd = this.big.parent!, spot = (o: THREE.Object3D) => { bd.updateMatrixWorld(true); return this.root.worldToLocal(o.getWorldPosition(new V3())) }, HIT = [0.6, 0.95, 1.25, 1.55, 1.85, 2.1, 2.35, 2.6, 2.8], up = sm(u, 2.95, 3.35), fall = sm(u, 4.45, 4.8), gasp = hill(u, 3.05, 3.75, 0.15), wild = u > 3.6 && u < 4.6 ? 1 : 0
    this.meteor.forEach((m, i) => { const r = i % 3, w = (((i * 0.31 + u * (r % 2 ? -0.10 : 0.10)) % 1) + 1) % 1, a = clamp((u - HIT[(i * 5) % 9]) / 0.35, 0, 1); m.position.set(0.24, 1.17 + r * 0.72 - 0.25 * a, -1.7 + 3.4 * w); m.rotation.set(u * 2 + i, 0, -a * 2); m.scale.setScalar(Math.max(0.001, 1 - a)); if (a < 1) { const q = spot(m); for (let j = 0; j < 3; j++) this.dot.put(q.clone().add(new V3(0.02, 0.24 + 0.12 * j, (r % 2 ? 0.12 : -0.12) * (j + 1))), (0.15 - 0.035 * j) * (1 - a) * (1 + 0.2 * Math.sin(u * 30 + i + j)), j ? GOLD : FIRE) } })
    this.big.position.set(-0.75 - 0.9 * fall, lerp(1.2, 4.0, up) - 3.2 * fall * fall, 0.1); this.big.rotation.set(u * 0.6, u * 0.4, fall * 2); const bg = spot(this.big); if (up > 0.02 && fall < 1) for (let i = 0; i < 12; i++) { const k = (i * 0.618 + u * 1.6) % 1, a = i * 2.4; this.dot.put(new V3(-0.35 + Math.cos(a) * 0.35, 0.45 + k * 1.5, Math.sin(a) * 0.62 * (1 - k * 0.6)).add(bg), 0.24 * (1 - k) * up, i % 3 ? FIRE : GOLD) }
    const P: [Dino, number, number, THREE.Color, number][] = [[A, 1.3, -2.9, BLUE, 0], [B, -0.9, -3.3, FIRE, 1], [C, 2.3, -0.5, LIME, 2]]
    P.forEach(([d, x, z, c, i]) => { const kick = Math.max(0, Math.sin(u * 18 + i)) * (gasp > 0.1 ? 0 : 1); this.stand(d, x, z, head(x, z, BD.x + 0.4, BD.z) + 0.08 * Math.sin(u * 2 + i), 0.9); stride(d, RAPTOR_RUN, 0.12, { crouch: 0.03 + 0.42 * gasp + 0.03 * kick, jaw: 0.10 + 0.55 * gasp + 0.35 * wild, head: -0.35 + 0.55 * (up - fall), look: 0.06 * Math.sin(u * 5 + i), idle: t * 2 + i, amp: 0.1 })
      const g = this.spot(d, 'chest', 1.42, 0.945 + 0.02 * kick); HIT.forEach((h, k) => { if (k % 3 !== i) return; const m = this.meteor.findIndex((_, q) => (q * 5) % 9 === k); this.shot(u, h - 0.28, g, spot(this.meteor[m]), c) }); for (let k = 0; k < 7; k++) this.shot(u, 3.62 + k * 0.12 + i * 0.04, g, bg.clone().add(new V3(0.6, 0.7 * Math.sin(k * 2.2 + i), 0.7 * Math.cos(k * 1.9 + i))), c) })
    this.stand(rex, -6.6, -1.6, -0.12); stride(rex, REX_RUN, 0.12, { crouch: 0.2 + 0.6 * gasp, jaw: 0.12 + 0.6 * gasp + 0.3 * sm(u, 4.6, 4.8), head: -0.35 + 0.3 * up, look: -0.35 * up * (1 - fall) + 0.1 * Math.sin(t), idle: t, amp: 0.12 })
  }
  /** A pad lights up, somebody lands on it. On the last beats the T. rex joins in. */
  private floor(u: number, t: number) {
    const k = Math.min(9, Math.floor(u / BEAT)), f = u / BEAT - k, rex = this.rex, hop = sm(f, 0, 0.7), air = Math.sin(clamp(f / 0.7, 0, 1) * Math.PI), on = new Map<number, THREE.Color>(), boom = hill(u, 4.0, 4.95, 0.06)
    this.kids.forEach((d, i) => { const D = DANCE[i], a = D[(k + 9) % 10], b = D[k], c = D[(k + 1) % 10], [ax, az] = tile(a[0], a[1]), [bx, bz] = tile(b[0], b[1]), th = k ? lerp(a[2], b[2], hop) : b[2], land = Math.max(0, 1 - Math.abs(f - 0.78) / 0.22); this.stand(d, lerp(ax, bx, hop) + 0.22, lerp(az, bz, hop), th, 0.82, 0.08 + (0.5 + 0.35 * boom) * air); stride(d, RAPTOR_RUN, 0.12, { crouch: 0.26 * land, jaw: 0.12 + 0.35 * air, head: -0.35 + 0.3 * air - 0.2 * land, look: 0.3 * Math.sin(u * 6 + i * 2), idle: t * 2 + i, amp: 0.08 }); for (const [s, e] of [['L', 1], ['R', -1]] as const) { d.bone['arm' + s].rotation.z += 1.2 * air; d.bone['arm' + s].rotation.x += 0.5 * air * e; d.bone['femur' + s].rotation.z += 0.4 * air; d.bone['tibia' + s].rotation.z -= 0.5 * air; d.bone['meta' + s].rotation.z += 0.3 * air }
      on.set(b[0] * NZ + b[1], hop > 0.8 ? WHITE : TEAM[i]); if (f > 0.75) on.set(c[0] * NZ + c[1], TEAM[i]) })
    const p = new V3(), c = new THREE.Color(), RAIN = [BLUE, PINK, GOLD, LIME, FIRE]; for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const [x, z] = tile(i, j), n = i * NZ + j, o = on.get(n), w = 0.5 + 0.5 * Math.sin(u * TAU * 1 - Math.hypot(i - 1.5, j - 2) * 1.6); c.copy(o ?? RAIN[(i + j * 2 + (boom ? Math.floor(u * 12) : 0)) % 5]).multiplyScalar(o ? 1 : 0.10 + 0.13 * w + 0.7 * boom); this.pads.put(p.set(x, 0.075, z), 1, c) } this.pads.done()
    const nod = Math.sin(clamp(f / 0.8, 0, 1) * Math.PI); this.stand(rex, -7.0, 0.3, 0.10 * (k % 2 ? 1 : -1) * nod, 1, 0.55 * boom * air); stride(rex, REX_RUN, 0.12, { crouch: 0.35 - 0.3 * nod + 0.25 * boom * (1 - air), jaw: 0.1 + 0.2 * nod + 0.4 * boom, head: -0.6 + 0.4 * nod, look: 0.3 * (k % 2 ? 1 : -1) * nod, idle: t, amp: 0.1 }); for (const s of ['L', 'R']) rex.bone['arm' + s].rotation.z += 1.0 * nod
  }
}

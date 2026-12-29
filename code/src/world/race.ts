import * as THREE from 'three'
import { grab, packed, pic, shape } from '../lib/file'
import { Engine, type Shot } from './engine'
import { U, patch } from './env'
import { at, near, sAt, LENGTH } from './track'
import { CLEAR, ground, Jungle, makeGround, makeWalls, REFLECT, VALLEY, type Flora, type Tex } from './jungle'
import { makeLeaves, makeMotes, makeSplash, Smoke } from './fx'
import { unpack } from './pack'
import { Dino, type DinoPack } from './dino'
import { Kart, KartKit, type KartPack } from './kart'
import { Rider } from './rider'
import { eyeMat } from './mats'
import { stride, REX_RUN } from './gait'
import { Grid } from './grid'
import { Show } from './show'
import { Games } from './games'
const SMALL = ['rex-a', 'rex-n', 'rex-o', 'leaf'] // phones get half-size copies of the biggest pictures
/** Far tree lines: [points, height scale, which picture]. The gap on the left is the open valley. */
const WALLS: [number[][], number, number][] = [
  [[[-76, -20], [-50, -25], [-10, -24], [30, -24], [60, -14], [72, 12], [70, 40]], 1.05, 0], [[[-84, -36], [-40, -44], [10, -42], [60, -38], [90, -4], [92, 40], [86, 74]], 1.45, 1],
  [[[72, 60], [66, 82], [40, 90], [0, 90], [-36, 90], [-64, 80], [-74, 62]], 1.05, 1], [[[90, 80], [60, 104], [10, 110], [-44, 110], [-84, 96], [-98, 66]], 1.45, 0],
  [[[-38, 13], [-14, 13.5], [10, 13.2], [15, 14]], 0.85, 1], [[[-32, 47], [-8, 46.5], [16, 45.5], [44, 45]], 0.95, 0], [[[60, 58], [58, 44], [44, 34], [42, 22]], 0.9, 1],
  [[[-120, -66], [-160, -52], [-186, -20], [-190, 20], [-170, 52], [-130, 66], [-100, 60]], 0.95, 0], [[[-90, -50], [-150, -90], [-215, -40], [-225, 30], [-180, 90], [-110, 90]], 1.5, 1]]
const B64 = (s: string) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a }
const V3 = THREE.Vector3, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, sm = (x: number, a: number, b: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
/** Where things stand along the road. The home page is one straight shot: the chase, the T. rex up close, the valley, the finish. The start line, the hairpin and the show karts belong to other pages. */
const A0 = sAt(-2, 0), A1 = A0 + 6, FIN = 13, LINE = sAt(14, 66), BEND = sAt(29, 14), HOP = sAt(-4, 26.4), PARK = sAt(-41, 33.5)
export const HERO = 0, CLOSE = 1, FAR = 2, FINISH = 3, GRID = 4, DRIFT = 5, SHOW = 6, GAMES = 9, PLAY = 10, LAST = 15
const G = { rex: (REX_RUN.front + REX_RUN.back) / REX_RUN.duty }
type Key = number[]
// one number for each moment up to the hairpin; `late` is where things wait, under the camera, before the finish comes into view
const K = {
  k1: [A0, A1, A1 + 60, FIN + 5.6, 0, BEND], k2: [-30, -30, -30, FIN + 4.4, 0, A0 + 8], rex: [A0 - 6.6, A1 - 5.6, A1 + 50, FIN - 7.6, 0, BEND - 16.5], late: { k1: FIN + 4.1, k2: FIN + 2.9, rex: FIN - 7.6 },
  turn1: [0.10, 0.12, 0, 0.34, 0, -0.80], off1: [0.15, 0.35, 0.4, -1.35, 0, -0.5], steer1: [-0.25, -0.3, 0, 0.25, 0, 0.95], jaw: [0.26, 0.34, 0, 0.12, 0, 0.10], head: [-0.95, -0.85, 0, -0.35, 0, -0.15], runs: [1, 1, 1, 0, 0, 1],
}
type Cam = { s: number; off: number; h: number; ts: number; toff: number; th: number; fov: number; hf: number; focus: number; half: number; ex?: number; hz?: number; roll?: number; world?: [number[], number[]]; tall?: [number[], number[]] }
const SHOT = { off: 1.0, h: 0.92, toff: 0, th: 0.62, fov: 41, hf: 37, focus: 3.6, half: 9, ex: 0.74, hz: 0.0080 }
const ACTS = { s: HOP + 8.6, off: 0.2, h: 1.55, ts: HOP, toff: 0, th: 1.95, fov: 40, hf: 50, focus: 8.4, half: 11, ex: 0.86, hz: 0.0070 }
const CAMS: Cam[] = [
  { s: A0 + 5.2, off: 1.5, h: 0.62, ts: A0 - 2.2, toff: -0.15, th: 1.72, fov: 40, hf: 40, focus: 6.2, half: 12, hz: 0.0080, roll: -0.035 },
  { s: A1 + 3.0, off: 2.5, h: 0.66, ts: A1 - 2.6, toff: -0.35, th: 1.75, fov: 47, hf: 46, focus: 4.6, half: 12, hz: 0.0080, roll: 0.02 },
  { s: 22, off: 0, h: 13.5, ts: 0, toff: 0, th: 3, fov: 34, hf: 38, focus: 60, half: 20, ex: 0.74, hz: 0.0056, world: [[-42, 13.5, 4], [-104, 6.0, 3]], tall: [[-50, 11, 4], [-104, 5.5, 0]] },
  { s: FIN + 12.6, off: 0.4, h: 1.05, ts: FIN, toff: 0, th: 2.75, fov: 42, hf: 46, focus: 11, half: 13, hz: 0.0062, ex: 0.70 },
  { s: LINE + 5.7, off: 0.1, h: 2.0, ts: LINE - 3.2, toff: 0, th: 1.95, fov: 56, hf: 58, focus: 7.6, half: 13, hz: 0.0070, ex: 0.68 },
  { s: BEND + 3.5, off: -2.0, h: 0.52, ts: BEND - 0.5, toff: -0.45, th: 0.74, fov: 40, hf: 38, focus: 4.4, half: 12, ex: 0.78, hz: 0.0080, roll: 0.065 },
  { ...SHOT, s: A0 + 3.5, ts: A0 - 0.2, th: 0.94, hf: 43 }, { ...SHOT, s: A0 + 3.45, ts: A0 - 0.1, th: 0.74 }, { ...SHOT, s: A0 + 3.2, ts: A0, th: 0.60 },
  { s: HOP + 9.8, off: 0.3, h: 1.35, ts: HOP, toff: 0, th: 3.15, fov: 45, hf: 47, focus: 9.8, half: 11, ex: 0.74, hz: 0.0070 },
  { s: PARK + 10.2, off: 0.6, h: 1.7, ts: PARK, toff: 0, th: 1.95, fov: 42, hf: 50, focus: 9.5, half: 12, ex: 0.72, hz: 0.0070 },
  ACTS, ACTS, ACTS, ACTS, { ...ACTS, h: 2.9, th: 1.45 },
]
/** The open spots the jungle was first grown around. They stay as they were, so that every tree stays where it is; plants in the way of newer shots are taken out afterwards. */
const FIRST: ([number, number, number, number, number] | null)[] = [[A0 + 5.2, 1.5, A0 - 2.2, -0.15, 3.4], [BEND + 3.5, -2.0, BEND - 0.5, -0.45, 4.6], [sAt(-4, 26.4) - 11.4, -0.3, sAt(-4, 26.4) - 1.5, 0.12, 3.4], [sAt(-41, 33.5) + 4.6, -2.5, sAt(-41, 33.5) - 0.9, 0.1, 3.4], null, [LINE + 12.6, 0.4, LINE, 0, 3.4], [LINE + 5.7, 0.1, LINE - 3.2, 0, 3.4]]
const ease = (f: number) => f - Math.sin(f * Math.PI * 2) / (Math.PI * 2)
/** Off the first screen the race moves almost evenly with the scroll. */
const even = (f: number) => f - Math.sin(f * Math.PI * 2) / (Math.PI * 4)
const key = (k: Key, p: number, late?: number) => { const i = Math.floor(p), f = p - i; if (f < 1e-6 && !(i === FAR && late !== undefined)) return k[i]; if (late !== undefined && p >= 1.5) return p < 2 ? late : lerp(late, k[3], ease(f)); return lerp(k[i], k[i + 1], i === HERO ? even(f) : ease(f)) }
export type Look = { p: number; t: number; creep: number; az: number; el: number; aspect: number; shiftX: number; shiftY: number; vel: number; bar?: number; dt?: number; racers?: number[]; lamps?: number; sign?: string; snap?: boolean; spin?: number; back?: number }
export class Race {
  eng: Engine; tex = {} as Record<string, THREE.Texture>; data: Record<string, any> = {}; rex!: Dino; raptors: Dino[] = []; longs: Dino[] = []; karts: { k: Kart; r: Rider }[] = []; jungle!: Jungle; refl = new THREE.Layers(); smoke!: Smoke; mist!: Smoke; splash!: THREE.InstancedMesh; motes!: THREE.Points; pivot = new V3(); grid!: Grid; show!: Show; games!: Games; private kits!: KartKit; private RT!: { a: THREE.Texture; n: THREE.Texture; o: THREE.Texture }; private tmp = new V3()
  constructor(public weak: boolean, canvas?: HTMLCanvasElement) { this.eng = new Engine(weak, canvas); this.refl.set(REFLECT) }
  async load(tick: (done: number, all: number) => void, stop?: AbortSignal) {
    const T: [string, boolean, boolean][] = [['wall', true, false], ['noise', false, true], ['dapple', false, true], ['leaf', true, false], ['leaf-n', false, false], ['litter-a', true, true], ['litter-n', false, true], ['road-a', true, true], ['road-n', false, true], ['bark-a', true, true], ['bark-n', false, true], ['rock-a', true, true], ['rock-n', false, true], ...['rex', 'raptor', 'long', 'rider'].flatMap(n => [[n + '-a', true, false], [n + '-n', false, false], [n + '-o', false, false]] as [string, boolean, boolean][])]
    const kart = this.weak ? 'kart-lo' : 'kart', J = ['flora', 'props', kart, 'rex', 'raptor', 'long', 'rider'], all = T.length + J.length; let done = 0; const hit = () => tick(++done, all), aniso = this.weak ? 2 : 8, tl = new THREE.ImageLoader()
    await Promise.all([...T.map(async ([n, srgb, rep]) => { const f = 'tex/' + n + (this.weak && SMALL.includes(n) ? '-s' : '') + '.webp', url = packed ? pic(f) : URL.createObjectURL(await grab(f, stop)); let im: HTMLImageElement | HTMLCanvasElement = await tl.loadAsync(url); if (!packed) URL.revokeObjectURL(url); if (this.weak && im.width > 1024) { const c = document.createElement('canvas'); c.width = im.width / 2; c.height = im.height / 2; c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height); im = c } const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; this.tex[n] = t; hit() }), ...J.map(async n => { this.data[n] = await shape('data/' + n + '.json', stop); hit() })])
    U.uNoi.value = this.tex.noise; U.uDap.value = this.tex.dapple
  }
  beast(n: string) { const t = this.tex, m = { skin: patch(new THREE.MeshStandardMaterial({ map: t[n + '-a'], normalMap: t[n + '-n'], aoMap: t[n + '-o'], roughnessMap: t[n + '-o'], metalness: 0, normalScale: new THREE.Vector2(1.25, 1.25) }), { key: 'beast' }), horn: patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }), { key: 'horn' }), eye: patch(eyeMat(), { key: 'eye', dapple: 0 }) }; return m }
  /** Builds the world in steps, so the loading screen can keep moving between them. */
  *build(): Generator<string> {
    const { eng, tex: t } = this, s = eng.scene; eng.light(); yield 'light'
    const X: Tex = { leaf: t.leaf, leafN: t['leaf-n'], litterA: t['litter-a'], litterN: t['litter-n'], roadA: t['road-a'], roadN: t['road-n'], barkA: t['bark-a'], barkN: t['bark-n'], rockA: t['rock-a'], rockN: t['rock-n'] }
    const V: [number, number, number] = [-50, 14.6, 47], VT: [number, number, number] = [-104, 6.4, 6]; CLEAR.length = 0; FIRST.forEach(c => { if (!c) { CLEAR.push([V[0], V[2], 7], [-62, 38, 11], [-74, 29, 14]); return } const a = at(c[0], c[1]).p, b = at(c[2], c[3]).p; for (const k of [0, 0.5, 1]) CLEAR.push([lerp(a.x, b.x, k), lerp(a.z, b.z, k), c[4]]) }); CLEAR.push([at(LINE).p.x, at(LINE).p.z, 6.4])
    // and everywhere the camera can swing to when someone drags
    const swing = (a: THREE.Vector3, b: THREE.Vector3, lim: number, r: number) => { const dx = a.x - b.x, dz = a.z - b.z; for (const k of [-1, -0.5, 0.5, 1]) { const q = k * lim, s_ = Math.sin(q), c_ = Math.cos(q); CLEAR.push([b.x + dx * c_ + dz * s_, b.z + dz * c_ - dx * s_, r]) } }
    FIRST.forEach(c => (c ? swing(at(c[0], c[1]).p, at(c[2], c[3]).p, 0.6, 1.9) : swing(new V3(...V), new V3(...VT), 0.2, 5.5)))
    s.add(makeGround(X, this.weak)); yield 'ground'; s.add(makeWalls(t.wall, WALLS, this.weak)); this.jungle = new Jungle(this.data.flora as Flora, X, this.weak); this.jungle.grow(this.weak ? 0.55 : 1)
    const grown = CLEAR.length; for (const c of CAMS) if (!c.world) { const a = at(c.s, c.off).p, b = at(c.ts, c.toff).p; swing(a, b, c.s < 30 ? 0.35 : 0.5, 1.7) } for (let x = -58; x <= 0; x += 4) CLEAR.push([x, 1.2, 4.2]); CLEAR.push([-42, 4, 7], [-50, 4, 7], [at(FIN).p.x, at(FIN).p.z, 6], [at(HOP).p.x, at(HOP).p.z, 5.4], [at(HOP - 5.5, 6).p.x, at(HOP - 5.5, 6).p.z, 3.6], [at(PARK - 4, 7.4).p.x, at(PARK - 4, 7.4).p.z, 3.8], [at(PARK).p.x, at(PARK).p.z, 7.2], [at(PARK + 5).p.x, at(PARK + 5).p.z, 5.4]); this.jungle.thin(CLEAR.slice(grown)); yield 'plants'; s.add(this.jungle.build()); yield 'jungle'
    const reflect = (o: THREE.Object3D) => o.traverse(q => q.layers.enable(REFLECT))
    this.rex = new Dino(this.data.rex as DinoPack, this.beast('rex')); s.add(this.rex.root); reflect(this.rex.root); yield 'rex'
    const rm = this.beast('raptor'); for (let i = 0; i < 3; i++) { const d = new Dino(this.data.raptor as DinoPack, rm); d.root.scale.setScalar([1.12, 1, 1.05][i]); this.raptors.push(d); s.add(d.root); reflect(d.root) } yield 'raptors'
    const lm = this.beast('long'); [[-93, 10, 0.55, 1.05], [-110, -14, 0.9, 1.2], [-121, 20, 0.2, 0.92]].forEach(([x, z, r, k]) => { const d = new Dino(this.data.long as DinoPack, lm); d.root.position.set(x, ground(x, z) - 0.1, z); d.root.rotation.y = r; d.root.scale.setScalar(k); this.longs.push(d); s.add(d.root) }); yield 'long'
    const kit = (this.kits = new KartKit(this.data[this.weak ? 'kart-lo' : 'kart'] as KartPack)), RT = (this.RT = { a: t['rider-a'], n: t['rider-n'], o: t['rider-o'] })
    for (const [no, seat, top, hat, spike, size] of [[0, 0x15161a, 0xb5401c, 0xf2efe6, 0xf07a18, 1], [1, 0x0b3a8c, 0x2c6b57, 0xf0a51e, 0x1d6b4f, 0.94], [2, 0x15161a, 0x39547e, 0xc23a1f, 0xf4e9d0, 0.97]]) { const k = new Kart(kit, no, seat), r = new Rider(this.data.rider as DinoPack, RT, k.hub, k.ax, top, hat, spike); k.lean.add(r.root); k.root.scale.setScalar(size); s.add(k.root); reflect(k.root); this.karts.push({ k, r }) } yield 'karts'
    this.show = new Show(kit, A0, s, this.weak); yield 'show'; this.games = new Games(HOP, PARK, s, this.raptors, this.rex); yield 'games'
    this.props(); s.add(this.water()); this.smoke = new Smoke(this.weak ? 70 : 120); s.add(this.smoke.mesh); this.mist = new Smoke(26); s.add(this.mist.mesh); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 6 + 44 * Math.sqrt(i / 26); this.mist.set(i, new V3(VALLEY.x + 8 + Math.cos(a) * r, -1.2 + (i % 5) * 0.7, VALLEY.z + 4 + Math.sin(a) * r * 0.8), 15 + (i % 7) * 2.4, 0.075, 0) } this.mist.done()
    const L = (k: number, off: number, h: number) => { const p = at(k, off).p; p.y = h; return p }, q = this.weak ? 0.5 : 1; s.add(makeLeaves(t.leaf, [{ p: L(A0 - 1, 0, 1.8), n: 70 * q, r: [7, 1.8, 3.4], green: 0 }, { p: L(BEND, 0, 1.2), n: 40 * q, r: [5, 1.2, 5], green: 0 }, { p: L(sAt(-4, 26.4) - 6, 0, 1.5), n: 60 * q, r: [8, 1.5, 3.2], green: 0 }, { p: L(sAt(-41, 33.5), 0, 1.2), n: 40 * q, r: [6, 1.2, 4], green: 0 }, { p: L(LINE + 3, 0, 2.4), n: 34 * q, r: [7, 2.4, 4], green: 0 }, { p: L(FIN + 5, 0, 2.4), n: 34 * q, r: [7, 2.4, 4], green: 0 }], this.weak))
    this.motes = makeMotes(this.weak ? 220 : 520); s.add(this.motes); this.splash = makeSplash(this.weak ? 140 : 340, 0.34); s.add(this.splash); yield 'props'
  }
  private water() { const m = patch(new THREE.MeshStandardMaterial({ color: 0x1c2a24, roughness: 0.10, metalness: 0 }), { key: 'lake', dapple: 0, normal: 'vec2 wn=texture2D(uNoi,vWp.xz*.05+uT*.004).rg+texture2D(uNoi,vWp.zx*.17-uT*.006).gr-1.;normal=normalize(normal+(viewMatrix*vec4(wn.x*.16,0.,wn.y*.16,0.)).xyz);' }), o = new THREE.Mesh(new THREE.CircleGeometry(46, 40).rotateX(-Math.PI / 2), m); o.position.set(VALLEY.x, -2.75, VALLEY.z); o.scale.set(1.3, 1, 1.2); return o }
  private props() {
    const s = this.eng.scene, D = this.data.props as Record<string, any>, G_: Record<string, THREE.BufferGeometry> = {}; for (const [k, o] of Object.entries(D)) { const g = unpack(o); g.setAttribute('pc', g.attributes.color); g.deleteAttribute('color'); g.setAttribute('px', new THREE.Uint8BufferAttribute(B64(o.px), 4, true)); G_[k] = g }
    const m = patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }), { paint: true, key: 'props', uniforms: { uTb: { value: new THREE.Color(0) }, uTa: { value: new THREE.Color(0) }, uGr: { value: 0.34 }, uGl: { value: 16 } } })
    const one = (k: string, d: number, off: number, face: number, y?: number) => { const q = at(d, off), o = new THREE.Mesh(G_[k], m); o.position.copy(q.p); o.position.y = y ?? ground(q.p.x, q.p.z); o.rotation.y = q.h + face; o.castShadow = o.receiveShadow = true; o.layers.enable(REFLECT); s.add(o); return o }
    one('gantry', LINE, 0, 0, 0); this.finish = [one('gantry', FIN, 0, 0, 0), one('finish', FIN, 0, 0, 0)]; this.grid = new Grid(LINE, this.karts, G_, m, s); one('crossing', A0 - 5.4, -4.35, -0.22); one('steer', BEND - 7.5, -4.6, 0.35); one('raptors', sAt(-41, 33.5) - 8, -4.9, 0.25)
    const many = (k: string, list: [number, number, number, number][]) => { const im = new THREE.InstancedMesh(G_[k], m, list.length), o = new THREE.Object3D(); list.forEach(([d, off, r, y], i) => { const q = at(d, off); o.position.copy(q.p); o.position.y = y; o.rotation.set(0, q.h + r, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix) }); im.castShadow = im.receiveShadow = true; im.layers.enable(REFLECT); im.computeBoundingSphere(); s.add(im); return im }
    const ty: [number, number, number, number][] = [], tz: typeof ty = [], tf: typeof ty = [], ka: typeof ty = [], kb: typeof ty = []; const h0 = BEND - 13, h1 = BEND + 13
    for (let d = h0; d < h1; d += 0.50) ty.push([d, -4.05 - 0.10 * Math.sin(d * 7), d * 2.4, 0.02]); for (const [c, to] of [[LINE, tz], [FIN, tf]] as const) for (let d = c - 5; d < c + 14; d += 0.64) for (const e of [-1, 1]) if (Math.abs(d - c) > 0.9) to.push([d, e * (4.15 + 0.06 * Math.sin(d * 5)), d * 1.9, 0.02])
    let i = 0; for (let d = BEND - 9; d < BEND + 9; d += 1.34) (i++ % 2 ? ka : kb).push([d, 3.28, 0, 0.0]); many('tyres', ty); many('tyres', tz); this.finish.push(many('tyres', tf)); many('kerbA', ka); many('kerbB', kb)
  }
  /** Moves every animal, kart and the camera to one instant of the race. */
  pose(o: Look) {
    const p = clamp(o.p, 0, LAST), { t, creep } = o, tmp = this.tmp, onGrid = Math.abs(p - GRID) < 0.5, onGames = p > GAMES - 0.5, onShow = p > SHOW - 0.5 && !onGames; this.grid.show(onGrid); if (!onGames) this.games.hide(); const up = sm(p, 1.03, 1.28); for (const f of this.finish) { f.visible = up > 0 && p < 3.5; f.position.y = 6.5 * (up - 1) }
    if (onGrid || onShow || onGames) { this.mist.mesh.visible = this.splash.visible = false; for (const l of this.longs) l.root.visible = false }
    if (onGrid) { this.show.hide(); for (const r of this.raptors) r.root.visible = false; this.grid.write(o.sign || 'START'); this.grid.pose({ t, dt: o.dt ?? 1, racers: o.racers ?? [2, 2], go: -1, lamps: o.lamps ?? 0, snap: !!o.snap }, this.rex, this.smoke); this.view(o, GRID); return }
    if (onGames) { this.show.hide(); for (const k of this.karts) k.k.root.visible = false; for (let i = 0; i < this.smoke.n; i++) this.smoke.set(i, tmp.set(0, -5, 0), 0.01, 0); this.smoke.done(); this.games.pose({ q: p - GAMES, t }, this.rex); this.view(o, Math.round(p)); return }
    if (onShow) { for (const k of this.karts) k.k.root.visible = false; this.show.pose({ q: p - SHOW, t, spin: o.spin ?? 0, creep }, this.rex, this.raptors, this.smoke); this.view(o, p); return }
    this.show.hide(); for (const r of this.raptors) r.root.visible = false
    const go = (k: Key, late?: number) => key(k, p, late), mid = p < 2 ? Math.sin(Math.PI * (p % 1)) ** 2 : 0, run = go(K.runs), cr = creep * run
    const put = (r: THREE.Object3D, s: number, off: number, turn: number) => { const q = at(Math.max(0, s), off, tmp); r.position.copy(q.p); if (s < 0) { r.position.addScaledVector(q.t, s); r.position.y = Math.min(0, ground(r.position.x, r.position.z)) } r.rotation.set(0, q.h + turn, 0); r.visible = s > 1 || (p > 1.5 && s > -28) }
    // the hero kart and its driver
    const s1 = go(K.k1, K.late.k1) + cr, wob = mid * Math.sin(s1 * 0.35), bar = o.bar ?? -1, hand = bar >= 0 && p === DRIFT ? 1 : 0, t1 = lerp(go(K.turn1), lerp(-0.10, -1.22, bar), hand) + wob * 0.12
    const st = lerp(go(K.steer1), lerp(-0.45, 1.25, bar), hand) - wob * 0.4; this.haze = 1 - hand * (1 - bar); put(this.karts[0].k.root, s1, go(K.off1) + wob * 0.3, t1); [1, 0.94, 0.97].forEach((k, j) => { this.karts[j].k.root.scale.setScalar(k); this.karts[j].k.lean.rotation.set(j ? 0 : -t1 * 0.06, 0, 0) }); this.karts[0].k.set(st, s1 / 0.118, t1 * 1.1, t); this.karts[0].r.pose(st, -t1 * 0.32, 0.10 + 0.10 * run, [0.10, 0.10, 0, -0.2, 0, 0.35][Math.round(p)] - st * 0.12, 0.02 * Math.sin(t * 0.8))
    const s2 = go(K.k2, K.late.k2) + cr, e5 = sm(p, 2.4, 3) * (p < 3.5 ? 1 : 0); put(this.karts[1].k.root, s2, 0.25 * (1 - e5) + 1.55 * e5, -0.42 * e5); this.karts[1].k.set(-0.3 * (1 - e5), s2 / 0.118, 0, t + 1); this.karts[1].r.pose(-0.3 * (1 - e5), 0.10 * (1 - e5), 0.12, lerp(-0.62, 0.35, e5), 0); this.karts[2].k.root.visible = false
    // the T. rex: its feet land where the ground is, because the stride is driven by distance
    const sr = go(K.rex, K.late.rex) + cr * 0.96, stand = 1 - run, ph = (sr - (A0 - 6.6)) / G.rex + 0.90; this.s1 = s1; this.sr = sr; put(this.rex.root, sr, lerp(0.05, 0.9, stand), 0.04 * Math.sin(sr * 0.2)); if (sr > 0) this.rex.root.position.y = 0
    stride(this.rex, REX_RUN, stand > 0.99 ? 0.12 : ph, { jaw: go(K.jaw) + 0.04 * Math.sin(t * 0.6), head: go(K.head), look: 0.10 * Math.sin(t * 0.3) - 0.16 * stand, turn: -0.12 * stand, idle: t, amp: lerp(0.16, 1, run) })
    if (p >= 1.5 && p < 2.06) { for (const k of this.karts) k.k.root.visible = false; this.rex.root.visible = false }
    const open = p > 0.8 && p < 3.5; for (const [j, d] of this.longs.entries()) { d.root.visible = open; if (open) this.graze(d, t * 0.5 + j * 9, j) }
    this.mist.mesh.visible = open; this.dust(p, s1, t, run); this.view(o, p)
  }
  private graze(d: Dino, t: number, j: number) { const b = d.bone, r = (n: string, x: number, y: number, z: number) => b[n]?.rotation.set(x, y, z, 'YZX'), a = Math.sin(t * 0.35), c = Math.sin(t * 0.22 + 1); r('neck1', 0, 0.05 * a, 0.04 * c - [0, 0.10, 0.02][j]); r('neck2', 0, 0.07 * a, 0.05 * c - [0, 0.12, 0][j]); r('neck3', 0, 0.08 * a, 0.05 * c); r('neck4', 0, 0.08 * a, 0.04 * c); r('head', 0.05 * a, 0.12 * c, -0.10 * c); for (let i = 1; i <= 3; i++) r('tail' + i, 0, 0.10 * Math.sin(t * 0.4 - i * 0.8), 0); for (const [n, v] of [['faL', 0.22], ['fbL', -0.10], ['faR', -0.20], ['fbR', -0.04], ['haL', -0.24], ['hbL', 0.10], ['haR', 0.20], ['hbR', -0.06]] as const) r(n, 0, 0, v) }
  /** Smoke off the sliding wheels in the hairpin, dust kicked up everywhere else. */
  private dust(p: number, s1: number, t: number, run: number) {
    const S_ = this.smoke, n = S_.n, v = new V3(), m1 = p === DRIFT ? this.haze : 0, nk = Math.floor(n * 0.62)
    for (let i = 0; i < nk; i++) { const k = i / nk, r1 = Math.sin(i * 12.9) * 0.5, r2 = Math.sin(i * 7.7 + 1), r3 = Math.sin(i * 3.3 + 2), len = lerp(5, 9.5, m1), q = at(s1 - 0.35 - k * len, -0.55 - 0.7 * m1 * Math.sin(k * 2.4) + r1 * (0.25 + k * 1.0), v), a = lerp(0.10, 0.34, m1) * Math.pow(1 - k, 0.8) * sm(k, 0, 0.06) * run; q.p.y = 0.10 + k * lerp(0.35, 1.25, m1) * (0.55 + 0.45 * r2 * r2) + 0.05 * Math.sin(t * 0.4 + i); S_.set(i, q.p, lerp(0.55, 0.62, m1) + k * lerp(1.0, 2.7, m1) + r3 * 0.15, a, 0.45 * (1 - m1)) }
    // dirt around the T. rex's feet
    const rx = this.rex; for (let i = nk; i < n; i++) { const j = i - nk, k = j / (n - nk), a = j * 2.4, src = rx.bone[j % 2 ? 'toeL' : 'toeR']; src.getWorldPosition(v); v.x += Math.cos(a) * (0.3 + k * 1.3); v.z += Math.sin(a) * (0.3 + k * 1.3); const low = sm(v.y, 1.2, 0.2); v.y = 0.12 + k * 0.5; S_.set(i, v, 0.7 + k * 1.5, 0.17 * (1 - k) * low * run, 0.9) }
    S_.done()
    const wet = p > 0.4 && p < 1.3; this.splash.visible = wet; if (wet) { rx.bone.toeL.getWorldPosition(v); const L = v.clone(); rx.bone.toeR.getWorldPosition(v); const f = L.y < v.y ? L : v; this.splash.position.set(f.x, 0, f.z); this.splash.scale.setScalar(1 + 0.02 * Math.sin(t * 0.3)) }
  }
  private view(o: Look, p: number) {
    const i = Math.min(LAST, Math.floor(p)), f = p - i, cam = this.eng.cam, A = CAMS[i], B = CAMS[Math.min(LAST, i + 1)], e = i === CLOSE || i === FAR ? sm(f, 0, 1) : i === HERO ? even(f) : ease(f), pos = new V3(), tar = new V3(), W = (c: Cam, a: V3_, b: V3_) => { if (c.world) { const w = o.aspect < 0.9 ? c.tall! : c.world; a.set(...(w[0] as [number, number, number])); b.set(...(w[1] as [number, number, number])) } else { at(c.s + o.creep * 0.35, c.off, a); a.y = c.h; at(c.ts + o.creep * 0.5, c.toff, b); b.y = c.th } }
    W(A, pos, tar)
    if (f > 1e-5) { // one unbroken move: slide to the next spot while turning to what is there
      const b = new V3(), bt = new V3(); W(B, b, bt); const da = tar.clone().sub(pos), db = bt.clone().sub(b), ra = da.length(), rb = db.length(), up = i === CLOSE ? sm(f, 0.08, 0.80) : i === FAR ? sm(f, 0.10, 0.92) : e, h = lerp(pos.y, b.y, up); pos.lerp(b, e); pos.y = h; if (i === CLOSE) pos.z = lerp(pos.z, 0.6, Math.sin(Math.PI * f) * 0.8)
      da.normalize().lerp(db.normalize(), i === CLOSE ? sm(f, 0.05, 0.85) : e).normalize(); tar.copy(pos).addScaledVector(da, lerp(ra, rb, e)) }
    if (o.back) pos.addScaledVector(pos.clone().sub(tar), o.back)
    this.pivot.copy(tar); const n = f < 0.5 ? A : B, k = pos.clone().sub(tar), R = k.length(); if (o.az || o.el) { const th = Math.atan2(k.x, k.z) + o.az, y0 = Math.asin(clamp(k.y / R, -1, 1)), y = clamp(y0 + o.el, Math.asin(clamp((0.28 - tar.y) / R, -1, 1)), 1.1); pos.set(tar.x + Math.sin(th) * Math.cos(y) * R, tar.y + Math.sin(y) * R, tar.z + Math.cos(th) * Math.cos(y) * R) }
    cam.position.copy(pos); cam.lookAt(tar); cam.rotateZ(lerp(A.roll ?? 0, B.roll ?? 0, e)); U.uHz.value.x = lerp(A.hz ?? 0.008, B.hz ?? 0.008, e); const fv = lerp(A.fov, B.fov, e), hf = lerp(A.hf, B.hf, e), D = Math.PI / 180; cam.fov = Math.max(fv, 2 * Math.atan(Math.tan(hf * D / 2) / o.aspect) / D); cam.aspect = o.aspect
    const { w, h } = this.eng; if (o.shiftX || o.shiftY) cam.setViewOffset(w, h, Math.round(-o.shiftX * w), Math.round(-o.shiftY * h), w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); (this.motes.material as THREE.ShaderMaterial).uniforms.uSz.value = h
    const look = tar.clone().sub(pos).normalize(); for (const q of [this.rex.root, ...this.raptors.map(r => r.root), ...this.karts.map(k => k.k.root), ...this.show.karts.map(k => k.root), this.show.tops.root]) if (q.visible) { const d = q.position.clone().sub(pos), l = d.length(); if (l > 62 || (l > 14 && d.dot(look) < -2)) q.visible = false }
    this.focus = lerp(A.focus, B.focus, e); this.expo = lerp(A.ex ?? 0.62, B.ex ?? 0.62, e); const aimAt = p > 1.6 && p < 2.6 ? at(p < 2 ? 22 : FIN).p : p > GAMES - 0.5 ? at(p === PLAY ? PARK : HOP).p : p > SHOW - 0.5 ? at(A0 - 1).p : tar.clone().lerp(this.karts[0].k.root.position, p > 1 && p <= 1.6 ? 0 : 0.35); this.eng.aim(aimAt, n.half)
  }
  private finish: THREE.Object3D[] = []; s1 = 0; sr = 0
  /** Loads the lighter karts for the back of the grid the first time someone opens the booking page. */
  async field() { if (this.karts.length > 3 || this.filling) return; this.filling = true; const kit = this.weak ? this.kits : new KartKit((await shape('data/kart-lo.json')) as KartPack); this.grid.fill(kit, this.data.rider as DinoPack, this.RT, this.eng.scene, 8) }
  private filling = false; focus = 6; expo = 0.62; private haze = 1
  draw(o: Shot = {}) { this.eng.render({ focus: this.focus, expo: this.expo, ...o }, this.refl) }
}
type V3_ = THREE.Vector3
export { at, near, sAt, LENGTH, CAMS, K, U, THREE }

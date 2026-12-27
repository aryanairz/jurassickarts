import * as THREE from 'three'
import { pic, shape } from '../lib/file'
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
import { stride, REX_RUN, RAPTOR_RUN } from './gait'
import { Grid } from './grid'
import { RACERS, SIZES } from '../lib/racers'
const SMALL = ['rex-a', 'rex-n', 'rex-o', 'leaf'] // phones get half-size copies of the biggest pictures
/** Far tree lines: [points, height scale, which picture]. The gap on the left is the open valley. */
const WALLS: [number[][], number, number][] = [
  [[[-76, -20], [-50, -25], [-10, -24], [30, -24], [60, -14], [72, 12], [70, 40]], 1.05, 0], [[[-84, -36], [-40, -44], [10, -42], [60, -38], [90, -4], [92, 40], [86, 74]], 1.45, 1],
  [[[72, 60], [66, 82], [40, 90], [0, 90], [-36, 90], [-64, 80], [-74, 62]], 1.05, 1], [[[90, 80], [60, 104], [10, 110], [-44, 110], [-84, 96], [-98, 66]], 1.45, 0],
  [[[-38, 13], [-14, 13.5], [10, 13.2], [15, 14]], 0.85, 1], [[[-32, 47], [-8, 46.5], [16, 45.5], [44, 45]], 0.95, 0], [[[60, 58], [58, 44], [44, 34], [42, 22]], 0.9, 1],
  [[[-120, -66], [-160, -52], [-186, -20], [-190, 20], [-170, 52], [-130, 66], [-100, 60]], 0.95, 0], [[[-90, -50], [-150, -90], [-215, -40], [-225, 30], [-180, 90], [-110, 90]], 1.5, 1]]
const B64 = (s: string) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a }
const V3 = THREE.Vector3, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, sm = (x: number, a: number, b: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
/** Six frozen moments of one race, plus the start line used for booking. Everything below is keyed to them and blended as the page scrolls. */
export const S = [sAt(-2, 0), sAt(29, 14), sAt(-4, 26.4), sAt(-41, 33.5), sAt(-50, 52), sAt(14, 66), sAt(14, 66)], LAST = 6, GRID = 5.4
const G = { rex: (REX_RUN.front + REX_RUN.back) / REX_RUN.duty, rap: (RAPTOR_RUN.front + RAPTOR_RUN.back) / RAPTOR_RUN.duty }
type Key = number[]
const K = {
  k1: [S[0], S[1], S[2], S[3] + 24, S[4] + 16, S[5] + 5.6, S[5] + 5.6], k2: [-30, S[0] + 8, S[2] - 40, S[3], S[4] + 4, S[5] + 4.4, S[5] + 4.4], k3: [-60, -20, S[1] - 6, S[3] - 34, S[4] - 9, S[5] + 7.4, S[5] + 7.4],
  rex: [S[0] - 6.6, S[1] - 16.5, S[2] - 7.6, S[3] - 30, S[4] - 30, S[5] - 7.6, S[5] - 7.6], rap: [-40, -10, S[2] - 48, S[3], S[4] - 14, S[4] + 12, S[4] + 12],
  turn1: [0.10, -0.80, 0.12, 0, 0, 0.34, 0.34], off1: [0.15, -0.5, 0.75, -0.3, 0.4, -1.35, -1.35], steer1: [-0.25, 0.95, -0.3, 0.1, 0, 0.25, 0.25], jaw: [0.26, 0.10, 0.16, 0, 0, 0.12, 0.12], head: [-0.95, -0.15, -0.2, 0, 0, -0.35, -0.35], runs: [1, 1, 1, 1, 1, 0.0, 0.0],
}
type Cam = { s: number; off: number; h: number; ts: number; toff: number; th: number; fov: number; hf: number; focus: number; half: number; smoke?: number; ex?: number; hz?: number; roll?: number; world?: [number[], number[]] }
const CAMS: Cam[] = [
  { s: S[0] + 5.2, off: 1.5, h: 0.62, ts: S[0] - 2.2, toff: -0.15, th: 1.72, fov: 40, hf: 40, focus: 6.2, half: 12, hz: 0.0080, roll: -0.035 },
  { s: S[1] + 3.5, off: -2.0, h: 0.52, ts: S[1] - 0.5, toff: -0.45, th: 0.74, fov: 40, hf: 38, focus: 4.4, half: 12, ex: 0.78, hz: 0.0080, roll: 0.065 },
  { s: S[2] - 11.4, off: -0.3, h: 0.5, ts: S[2] - 1.5, toff: 0.12, th: 1.30, fov: 46, hf: 44, focus: 9, half: 13, hz: 0.0080, roll: 0.03 },
  { s: S[3] + 4.6, off: -2.5, h: 0.85, ts: S[3] - 0.9, toff: 0.1, th: 0.92, fov: 38, hf: 40, focus: 5.4, half: 11, ex: 0.92, hz: 0.0090, roll: -0.025 },
  { s: S[4], off: 0, h: 15, ts: S[4], toff: 0, th: 3, fov: 34, hf: 38, focus: 60, half: 20, ex: 0.74, hz: 0.0056, world: [[-50, 14.6, 47], [-104, 6.4, 6]] },
  { s: S[5] + 12.6, off: 0.4, h: 1.05, ts: S[5], toff: 0, th: 2.75, fov: 42, hf: 46, focus: 11, half: 13, hz: 0.0070, ex: 0.66 },
  { s: S[6] + 5.7, off: 0.1, h: 2.0, ts: S[6] - 3.2, toff: 0, th: 1.95, fov: 56, hf: 58, focus: 7.6, half: 13, hz: 0.0070, ex: 0.68 },
]
const ease = (f: number) => f - Math.sin(f * Math.PI * 2) / (Math.PI * 2)
const key = (k: Key, p: number) => { const i = Math.min(LAST - 1, Math.floor(p)); return lerp(k[i], k[i + 1], ease(p - i)) }
export type Look = { p: number; t: number; creep: number; az: number; el: number; aspect: number; shiftX: number; shiftY: number; vel: number; bar?: number; dt?: number; racers?: number[]; go?: number; lamps?: number; size?: number; sign?: string; snap?: boolean }
export class Race {
  eng: Engine; tex = {} as Record<string, THREE.Texture>; data: Record<string, any> = {}; rex!: Dino; raptors: Dino[] = []; longs: Dino[] = []; karts: { k: Kart; r: Rider }[] = []; jungle!: Jungle; refl = new THREE.Layers(); smoke!: Smoke; mist!: Smoke; splash!: THREE.InstancedMesh; motes!: THREE.Points; pivot = new V3(); grid!: Grid; private kits!: KartKit; private RT!: { a: THREE.Texture; n: THREE.Texture; o: THREE.Texture }; private sz = 0.94; private tmp = new V3()
  constructor(public weak: boolean, canvas?: HTMLCanvasElement) { this.eng = new Engine(weak, canvas); this.refl.set(REFLECT) }
  async load(tick: (done: number, all: number) => void) {
    const T: [string, boolean, boolean][] = [['wall', true, false], ['noise', false, true], ['dapple', false, true], ['leaf', true, false], ['leaf-n', false, false], ['litter-a', true, true], ['litter-n', false, true], ['road-a', true, true], ['road-n', false, true], ['bark-a', true, true], ['bark-n', false, true], ['rock-a', true, true], ['rock-n', false, true], ...['rex', 'raptor', 'long', 'rider'].flatMap(n => [[n + '-a', true, false], [n + '-n', false, false], [n + '-o', false, false]] as [string, boolean, boolean][])]
    const kart = this.weak ? 'kart-lo' : 'kart', J = ['flora', 'props', kart, 'rex', 'raptor', 'long', 'rider'], all = T.length + J.length; let done = 0; const hit = () => tick(++done, all), aniso = this.weak ? 2 : 8, tl = new THREE.ImageLoader()
    await Promise.all([...T.map(async ([n, srgb, rep]) => { let im: HTMLImageElement | HTMLCanvasElement = await tl.loadAsync(pic('tex/' + n + (this.weak && SMALL.includes(n) ? '-s' : '') + '.webp')); if (this.weak && im.width > 1024) { const c = document.createElement('canvas'); c.width = im.width / 2; c.height = im.height / 2; c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height); im = c } const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; this.tex[n] = t; hit() }), ...J.map(async n => { this.data[n] = await shape('data/' + n + '.json'); hit() })])
    U.uNoi.value = this.tex.noise; U.uDap.value = this.tex.dapple
  }
  beast(n: string) { const t = this.tex, m = { skin: patch(new THREE.MeshStandardMaterial({ map: t[n + '-a'], normalMap: t[n + '-n'], aoMap: t[n + '-o'], roughnessMap: t[n + '-o'], metalness: 0, normalScale: new THREE.Vector2(1.25, 1.25) }), { key: 'beast' }), horn: patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }), { key: 'horn' }), eye: patch(eyeMat(), { key: 'eye', dapple: 0 }) }; return m }
  /** Builds the world in steps, so the loading screen can keep moving between them. */
  *build(): Generator<string> {
    const { eng, tex: t } = this, s = eng.scene; eng.light(); yield 'light'
    const X: Tex = { leaf: t.leaf, leafN: t['leaf-n'], litterA: t['litter-a'], litterN: t['litter-n'], roadA: t['road-a'], roadN: t['road-n'], barkA: t['bark-a'], barkN: t['bark-n'], rockA: t['rock-a'], rockN: t['rock-n'] }
    CLEAR.length = 0; CAMS.forEach((c, i) => { if (c.world) CLEAR.push([c.world[0][0], c.world[0][2], 7], [-62, 38, 11], [-74, 29, 14]); else { const a = at(c.s, c.off).p, b = at(c.ts, c.toff).p; for (const k of [0, 0.5, 1]) CLEAR.push([lerp(a.x, b.x, k), lerp(a.z, b.z, k), i === 1 ? 4.6 : 3.4]) } }); CLEAR.push([at(S[5]).p.x, at(S[5]).p.z, 6.4])
    // and everywhere the camera can swing to when someone drags
    CAMS.forEach(c => { const a = c.world ? new V3(...(c.world[0] as [number, number, number])) : at(c.s, c.off).p, b = c.world ? new V3(...(c.world[1] as [number, number, number])) : at(c.ts, c.toff).p, dx = a.x - b.x, dz = a.z - b.z, lim = c.world ? 0.2 : 0.6; for (const k of [-1, -0.5, 0.5, 1]) { const q = k * lim, s_ = Math.sin(q), c_ = Math.cos(q); CLEAR.push([b.x + dx * c_ + dz * s_, b.z + dz * c_ - dx * s_, c.world ? 5.5 : 1.9]) } })
    s.add(makeGround(X, this.weak)); yield 'ground'; s.add(makeWalls(t.wall, WALLS, this.weak)); this.jungle = new Jungle(this.data.flora as Flora, X, this.weak); this.jungle.grow(this.weak ? 0.55 : 1); yield 'plants'; s.add(this.jungle.build()); yield 'jungle'
    const reflect = (o: THREE.Object3D) => o.traverse(q => q.layers.enable(REFLECT))
    this.rex = new Dino(this.data.rex as DinoPack, this.beast('rex')); s.add(this.rex.root); reflect(this.rex.root); yield 'rex'
    const rm = this.beast('raptor'); for (let i = 0; i < 3; i++) { const d = new Dino(this.data.raptor as DinoPack, rm); d.root.scale.setScalar([1.12, 1, 1.05][i]); this.raptors.push(d); s.add(d.root); reflect(d.root) } yield 'raptors'
    const lm = this.beast('long'); [[-93, 10, 0.55, 1.05], [-110, -14, 0.9, 1.2], [-121, 20, 0.2, 0.92]].forEach(([x, z, r, k]) => { const d = new Dino(this.data.long as DinoPack, lm); d.root.position.set(x, ground(x, z) - 0.1, z); d.root.rotation.y = r; d.root.scale.setScalar(k); this.longs.push(d); s.add(d.root) }); yield 'long'
    const kit = (this.kits = new KartKit(this.data[this.weak ? 'kart-lo' : 'kart'] as KartPack)), RT = (this.RT = { a: t['rider-a'], n: t['rider-n'], o: t['rider-o'] })
    for (const [no, seat, top, hat, spike, size] of [[0, 0x15161a, 0xb5401c, 0xf2efe6, 0xf07a18, 1], [1, 0x0b3a8c, 0x2c6b57, 0xf0a51e, 0x1d6b4f, 0.94], [2, 0x15161a, 0x39547e, 0xc23a1f, 0xf4e9d0, 0.97]]) { void RACERS; const k = new Kart(kit, no, seat), r = new Rider(this.data.rider as DinoPack, RT, k.hub, k.ax, top, hat, spike); k.lean.add(r.root); r.root.scale.setScalar(1); k.root.scale.setScalar(size); s.add(k.root); reflect(k.root); this.karts.push({ k, r }) } yield 'karts'
    this.props(); s.add(this.water()); this.smoke = new Smoke(this.weak ? 70 : 120); s.add(this.smoke.mesh); this.mist = new Smoke(26); s.add(this.mist.mesh); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 6 + 44 * Math.sqrt(i / 26); this.mist.set(i, new V3(VALLEY.x + 8 + Math.cos(a) * r, -1.2 + (i % 5) * 0.7, VALLEY.z + 4 + Math.sin(a) * r * 0.8), 15 + (i % 7) * 2.4, 0.075, 0) } this.mist.done()
    const L = (k: number, off: number, h: number) => { const p = at(k, off).p; p.y = h; return p }, q = this.weak ? 0.5 : 1; s.add(makeLeaves(t.leaf, [{ p: L(S[0] - 1, 0, 1.8), n: 70 * q, r: [7, 1.8, 3.4], green: 0 }, { p: L(S[1], 0, 1.2), n: 40 * q, r: [5, 1.2, 5], green: 0 }, { p: L(S[2] - 6, 0, 1.5), n: 60 * q, r: [8, 1.5, 3.2], green: 0 }, { p: L(S[3], 0, 1.2), n: 40 * q, r: [6, 1.2, 4], green: 0 }, { p: L(S[5] + 3, 0, 2.4), n: 34 * q, r: [7, 2.4, 4], green: 0 }], this.weak))
    this.motes = makeMotes(this.weak ? 220 : 520); s.add(this.motes); this.splash = makeSplash(this.weak ? 140 : 340, 0.34); s.add(this.splash); yield 'props'
  }
  private water() { const m = patch(new THREE.MeshStandardMaterial({ color: 0x1c2a24, roughness: 0.10, metalness: 0 }), { key: 'lake', dapple: 0, normal: 'vec2 wn=texture2D(uNoi,vWp.xz*.05+uT*.004).rg+texture2D(uNoi,vWp.zx*.17-uT*.006).gr-1.;normal=normalize(normal+(viewMatrix*vec4(wn.x*.16,0.,wn.y*.16,0.)).xyz);' }), o = new THREE.Mesh(new THREE.CircleGeometry(46, 40).rotateX(-Math.PI / 2), m); o.position.set(VALLEY.x, -2.75, VALLEY.z); o.scale.set(1.3, 1, 1.2); return o }
  private props() {
    const s = this.eng.scene, D = this.data.props as Record<string, any>, G_: Record<string, THREE.BufferGeometry> = {}; for (const [k, o] of Object.entries(D)) { const g = unpack(o); g.setAttribute('pc', g.attributes.color); g.deleteAttribute('color'); g.setAttribute('px', new THREE.Uint8BufferAttribute(B64(o.px), 4, true)); G_[k] = g }
    const m = patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }), { paint: true, key: 'props', uniforms: { uTb: { value: new THREE.Color(0) }, uTa: { value: new THREE.Color(0) }, uGr: { value: 0.34 }, uGl: { value: 16 } } })
    const one = (k: string, d: number, off: number, face: number, y?: number) => { const q = at(d, off), o = new THREE.Mesh(G_[k], m); o.position.copy(q.p); o.position.y = y ?? ground(q.p.x, q.p.z); o.rotation.y = q.h + face; o.castShadow = o.receiveShadow = true; o.layers.enable(REFLECT); s.add(o); return o }
    one('gantry', S[5], 0, 0, 0); this.finish = one('finish', S[5], 0, 0, 0); this.grid = new Grid(S[6], this.karts, G_, m, s); one('crossing', S[0] - 5.4, -4.35, -0.22); one('steer', S[1] - 7.5, -4.6, 0.35); one('raptors', S[3] - 8, -4.9, 0.25)
    const many = (k: string, list: [number, number, number, number][]) => { const im = new THREE.InstancedMesh(G_[k], m, list.length), o = new THREE.Object3D(); list.forEach(([d, off, r, y], i) => { const q = at(d, off); o.position.copy(q.p); o.position.y = y; o.rotation.set(0, q.h + r, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix) }); im.castShadow = im.receiveShadow = true; im.layers.enable(REFLECT); im.computeBoundingSphere(); s.add(im) }
    const ty: [number, number, number, number][] = [], tz: typeof ty = [], ka: typeof ty = [], kb: typeof ty = []; const h0 = S[1] - 13, h1 = S[1] + 13
    for (let d = h0; d < h1; d += 0.50) ty.push([d, -4.05 - 0.10 * Math.sin(d * 7), d * 2.4, 0.02]); for (let d = S[5] - 5; d < S[5] + 14; d += 0.64) for (const e of [-1, 1]) if (Math.abs(d - S[5]) > 0.9) tz.push([d, e * (4.15 + 0.06 * Math.sin(d * 5)), d * 1.9, 0.02])
    let i = 0; for (let d = S[1] - 9; d < S[1] + 9; d += 1.34) (i++ % 2 ? ka : kb).push([d, 3.28, 0, 0.0]); many('tyres', ty); many('tyres', tz); many('kerbA', ka); many('kerbB', kb)
  }
  /** Moves every animal, kart and the camera to one instant of the race. */
  pose(o: Look) {
    const on = o.p > GRID; this.grid.show(on); this.finish.visible = !on; this.sz += (o.size === undefined ? 0.94 - this.sz : SIZES[o.size].k - this.sz) * (o.snap ? 1 : 1 - Math.exp(-(o.dt ?? 1) * 7))
    if (on) { this.s1 = S[6] - 1.85; this.sr = S[6] - 11.2; const p = clamp(o.p, 0, LAST), i = Math.min(LAST - 1, Math.floor(p)), f = p - i; this.grid.write(o.sign || 'START'); this.grid.pose({ t: o.t, dt: o.dt ?? 1, racers: o.racers ?? [2, 2], go: o.go ?? -1, lamps: o.lamps ?? 0, snap: !!o.snap }, this.rex, this.smoke); for (const r of this.raptors) r.root.visible = false; for (const l of this.longs) l.root.visible = false; this.mist.mesh.visible = this.splash.visible = false; this.view(o, p, i, f, Math.sin(Math.PI * f) ** 2); return }
    const p = clamp(o.p, 0, LAST), { t, creep } = o, tmp = this.tmp, go = (k: Key) => key(k, p), i = Math.min(LAST - 1, Math.floor(p)), f = p - i, mid = Math.sin(Math.PI * f) ** 2, run = go(K.runs), cr = creep * run
    const put = (r: THREE.Object3D, s: number, off: number, turn: number) => { const q = at(s, off, tmp); r.position.copy(q.p); r.rotation.set(0, q.h + turn, 0); r.visible = s > 1 }
    // the hero kart and its driver
    const s1 = go(K.k1) + cr, d1 = near(...(at(s1).p.toArray().filter((_, j) => j !== 1) as [number, number])), wob = mid * Math.sin(s1 * 0.35), bar = o.bar ?? -1, hand = bar >= 0 ? sm(Math.abs(p - 1), 0.4, 0.05) : 0, t1 = lerp(go(K.turn1), lerp(-0.10, -1.22, bar), hand) + wob * 0.16; void d1
    const st = lerp(go(K.steer1), lerp(-0.45, 1.25, bar), hand) - wob * 0.4; this.haze = 1 - hand * (1 - bar); put(this.karts[0].k.root, s1, go(K.off1) + wob * 0.8, t1); [1, this.sz, 0.97].forEach((k, j) => this.karts[j].k.root.scale.setScalar(k)); this.karts[0].k.lean.rotation.set(-t1 * 0.06, 0, 0); this.karts[1].k.lean.rotation.set(0, 0, 0); this.karts[2].k.lean.rotation.set(0, 0, 0); this.karts[0].k.set(st, s1 / 0.118, t1 * 1.1, t); this.karts[0].r.pose(st, -t1 * 0.32, 0.10 + 0.10 * run, [0.10, 0.35, 0, 0, 0, -0.2][Math.round(p)] - st * 0.12, 0.02 * Math.sin(t * 0.8))
    const s2 = go(K.k2) + cr, w2 = mid * Math.sin(s2 * 0.31 + 1), e5 = sm(p, 4.4, 5), t2 = w2 * 0.14 + 0.16 * sm(p, 2.4, 3) * (1 - e5) - 0.42 * e5; put(this.karts[1].k.root, s2, 0.25 * (1 - e5) + 1.55 * e5 + w2 * 0.6, t2); this.karts[1].k.set(-0.3 * (1 - e5), s2 / 0.118, t2, t + 1); this.karts[1].r.pose(-0.3 * (1 - e5), 0.10 * (1 - e5), 0.12, lerp(-0.62, 0.35, e5), 0)
    const s3 = go(K.k3) + cr; put(this.karts[2].k.root, s3, 0.2 + 1.9 * mid * Math.sin(s3 * 0.2), 0.08); this.karts[2].k.set(0.1, s3 / 0.118, 0, t + 2); this.karts[2].r.pose(0.1, 0, 0.1, 0.1, 0); if (p > 4.7) this.karts[2].k.root.visible = false
    // the T. rex: its feet land where the ground is, because the stride is driven by distance
    const sr = go(K.rex) + cr * 0.96, stand = 1 - run, ph = (sr - (S[0] - 6.6)) / G.rex + 0.90; this.s1 = s1; this.sr = sr; put(this.rex.root, sr, lerp(0.05, 0.9, stand), 0.04 * Math.sin(sr * 0.2)); this.rex.root.position.y = 0
    stride(this.rex, REX_RUN, stand > 0.99 ? 0.12 : ph, { jaw: go(K.jaw) + 0.04 * Math.sin(t * 0.6), head: go(K.head), look: 0.10 * Math.sin(t * 0.3) - 0.16 * stand, turn: -0.12 * stand, idle: t, amp: lerp(0.16, 1, run) })
    const sp = go(K.rap) + cr; [[-4.6, 0.05, 0.05], [-1.5, 2.1, 0.42], [-7.6, -0.9, 0.7]].forEach(([ds, off, k], j) => { const q = sp + ds; put(this.raptors[j].root, q, off, 0.03 * Math.sin(q)); this.raptors[j].root.visible = q > 1 && p > 2.05 && p < 4.6; stride(this.raptors[j], RAPTOR_RUN, q / (G.rap * [1.12, 1, 1.05][j]) + k, { jaw: 0.03 + 0.05 * Math.sin(t * 0.7 + j * 2), head: -0.55, look: [0.34, -0.30, -0.1][j], idle: t + j * 5 }) })
    for (const [j, d] of this.longs.entries()) { d.root.visible = p > 3.3 && p < 4.75; if (d.root.visible) this.graze(d, t * 0.5 + j * 9, j) }
    this.mist.mesh.visible = p > 3.3 && p < 4.75; this.dust(p, s1, t, run); this.view(o, p, i, f, mid)
  }
  private graze(d: Dino, t: number, j: number) { const b = d.bone, r = (n: string, x: number, y: number, z: number) => b[n]?.rotation.set(x, y, z, 'YZX'), a = Math.sin(t * 0.35), c = Math.sin(t * 0.22 + 1); r('neck1', 0, 0.05 * a, 0.04 * c - [0, 0.10, 0.02][j]); r('neck2', 0, 0.07 * a, 0.05 * c - [0, 0.12, 0][j]); r('neck3', 0, 0.08 * a, 0.05 * c); r('neck4', 0, 0.08 * a, 0.04 * c); r('head', 0.05 * a, 0.12 * c, -0.10 * c); for (let i = 1; i <= 3; i++) r('tail' + i, 0, 0.10 * Math.sin(t * 0.4 - i * 0.8), 0); for (const [n, v] of [['faL', 0.22], ['fbL', -0.10], ['faR', -0.20], ['fbR', -0.04], ['haL', -0.24], ['hbL', 0.10], ['haR', 0.20], ['hbR', -0.06]] as const) r(n, 0, 0, v) }
  /** Smoke off the sliding wheels in the hairpin, dust kicked up everywhere else. */
  private dust(p: number, s1: number, t: number, run: number) {
    const S_ = this.smoke, n = S_.n, v = new V3(), m1 = sm(Math.abs(p - 1), 0.75, 0.15) * this.haze, nk = Math.floor(n * 0.62)
    for (let i = 0; i < nk; i++) { const k = i / nk, r1 = Math.sin(i * 12.9) * 0.5, r2 = Math.sin(i * 7.7 + 1), r3 = Math.sin(i * 3.3 + 2), len = lerp(5, 9.5, m1), q = at(s1 - 0.35 - k * len, -0.55 - 0.7 * m1 * Math.sin(k * 2.4) + r1 * (0.25 + k * 1.0), v), a = lerp(0.10, 0.34, m1) * Math.pow(1 - k, 0.8) * sm(k, 0, 0.06) * run; q.p.y = 0.10 + k * lerp(0.35, 1.25, m1) * (0.55 + 0.45 * r2 * r2) + 0.05 * Math.sin(t * 0.4 + i); S_.set(i, q.p, lerp(0.55, 0.62, m1) + k * lerp(1.0, 2.7, m1) + r3 * 0.15, a, 0.45 * (1 - m1)) }
    // dirt around the T. rex's feet and behind the raptors
    const rx = this.rex, near3 = p > 2.4 && p < 4.4; for (let i = nk; i < n; i++) { const j = i - nk, k = j / (n - nk), a = j * 2.4, src = near3 ? this.raptors[j % 3].bone[j % 2 ? 'toeL' : 'toeR'] : rx.bone[j % 2 ? 'toeL' : 'toeR']; src.getWorldPosition(v); const w = near3 ? 0.5 : 1; v.x += Math.cos(a) * (0.3 + k * 1.3) * w; v.z += Math.sin(a) * (0.3 + k * 1.3) * w; const low = sm(v.y, 1.2, 0.2); v.y = 0.12 + k * 0.5 * w; S_.set(i, v, (0.7 + k * 1.5) * w, 0.17 * (1 - k) * low * run, 0.9) }
    S_.done()
    const wet = Math.abs(p - 2) < 0.45; this.splash.visible = wet; if (wet) { rx.bone.toeL.getWorldPosition(v); const L = v.clone(); rx.bone.toeR.getWorldPosition(v); const f = L.y < v.y ? L : v; this.splash.position.set(f.x, 0, f.z); this.splash.scale.setScalar(1 + 0.02 * Math.sin(t * 0.3)) }
  }
  private view(o: Look, p: number, i: number, f: number, mid: number) {
    const cam = this.eng.cam, A = CAMS[i], B = CAMS[i + 1], e = ease(f), pos = new V3(), tar = new V3(), W = (c: Cam, a: V3_, b: V3_) => { if (c.world) { const n = o.aspect < 0.9; a.set(...((n ? [-64, 11, 33] : c.world[0]) as [number, number, number])); b.set(...((n ? [-104, 5.5, 2] : c.world[1]) as [number, number, number])) } else { at(c.s + o.creep * 0.35, c.off, a); a.y = c.h; at(c.ts + o.creep * 0.5, c.toff, b); b.y = c.th } }
    if (f < 1e-4 || i === LAST) W(A, pos, tar); else if (f > 1 - 1e-4) W(B, pos, tar)
    else { // between moments the camera rides the road itself
      const a = new V3(), at_ = new V3(), b = new V3(), bt = new V3(); W(A, a, at_); W(B, b, bt); const sa = A.world ? S[4] - 4 : A.s, sb = B.world ? S[4] - 4 : B.s, s = lerp(sa, sb, e), hr = 1.5 + 0.7 * Math.sin(f * 6.283), r = at(s, lerp(A.off, B.off, e) * 0.5, new V3()).p; r.y = hr; const ahead = at(s + 9, 0, new V3()).p; ahead.y = 1.3
      const wa = 1 - sm(f, 0.05, 0.34), wb = sm(f, 0.66, 0.95), wr = 1 - wa - wb; pos.set(0, 0, 0).addScaledVector(a, wa).addScaledVector(b, wb).addScaledVector(r, wr); tar.set(0, 0, 0).addScaledVector(at_, wa).addScaledVector(bt, wb).addScaledVector(ahead, wr) }
    const go = o.go ?? -1; if (go > 0 && p > GRID) { const near = sm(go, 1.5, 2.9), beat = Math.max(0, go - 0.6) * 5.2; pos.x += 0; pos.addScaledVector(tar.clone().sub(pos).setY(0).normalize(), -0.55 * sm(go, 0, 1.4)); pos.y += 0.05 * near * Math.abs(Math.sin(beat)) - 0.35 * near; tar.y += 1.15 * near + 0.03 * Math.sin(go * 31) * near; tar.x += 0.02 * Math.sin(go * 27) * near }
    this.pivot.copy(tar); const n = p % 1 < 0.5 ? A : B, k = pos.clone().sub(tar), R = k.length(); if (o.az || o.el) { const th = Math.atan2(k.x, k.z) + o.az, y0 = Math.asin(clamp(k.y / R, -1, 1)), y = clamp(y0 + o.el, Math.asin(clamp((0.28 - tar.y) / R, -1, 1)), 1.1); pos.set(tar.x + Math.sin(th) * Math.cos(y) * R, tar.y + Math.sin(y) * R, tar.z + Math.cos(th) * Math.cos(y) * R) }
    cam.position.copy(pos); cam.lookAt(tar); cam.rotateZ(lerp(A.roll ?? 0, B.roll ?? 0, e) + 0.05 * mid * Math.sin(p * 9)); U.uHz.value.x = lerp(A.hz ?? 0.008, B.hz ?? 0.008, e); const fv = lerp(A.fov, B.fov, e), hf = lerp(A.hf, B.hf, e), D = Math.PI / 180; cam.fov = Math.max(fv, 2 * Math.atan(Math.tan(hf * D / 2) / o.aspect) / D); cam.aspect = o.aspect
    const { w, h } = this.eng; if (o.shiftX || o.shiftY) cam.setViewOffset(w, h, Math.round(-o.shiftX * w), Math.round(-o.shiftY * h), w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); (this.motes.material as THREE.ShaderMaterial).uniforms.uSz.value = h
    const look = tar.clone().sub(pos).normalize(); for (const q of [this.rex.root, ...this.raptors.map(r => r.root), ...this.karts.map(k => k.k.root)]) if (q.visible) { const d = q.position.clone().sub(pos), l = d.length(); if (l > 62 || (l > 14 && d.dot(look) < -2)) q.visible = false }
    this.focus = lerp(A.focus, B.focus, e); this.expo = lerp(A.ex ?? 0.62, B.ex ?? 0.62, e); const aimAt = p > 3.5 && p < 4.5 ? at(S[4]).p : tar.clone().lerp(this.karts[n === CAMS[3] ? 1 : 0].k.root.position, 0.35); this.eng.aim(aimAt, n.half)
  }
  private finish!: THREE.Mesh; s1 = 0; sr = 0
  /** Loads the lighter karts for the back of the grid the first time someone opens the booking page. */
  async field() { if (this.karts.length > 3 || this.filling) return; this.filling = true; const kit = this.weak ? this.kits : new KartKit((await shape('data/kart-lo.json')) as KartPack); this.grid.fill(kit, this.data.rider as DinoPack, this.RT, this.eng.scene, 8) }
  private filling = false; focus = 6; expo = 0.62; private haze = 1
  draw(o: Shot = {}) { this.eng.render({ focus: this.focus, expo: this.expo, ...o }, this.refl) }
}
type V3_ = THREE.Vector3
export { at, near, sAt, LENGTH, stride, REX_RUN, RAPTOR_RUN, CLEAR, CAMS, K, U, THREE }

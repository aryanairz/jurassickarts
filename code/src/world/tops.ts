import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { patch } from './env'
import { eyeMat } from './mats'
import { horn } from './dino'
import { dye, skinOver, type Paint } from './trike'
import { sm } from './games'
/** The Triceratops, shaped in code: soft shapes that melt into one skin, a skeleton inside, and horns, nails and eyes on top. +x is forwards, y = 0 is the ground, sizes are metres. */
const V3 = THREE.Vector3, lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp
type P3 = [number, number, number]
const BONES: [string, string | null, P3][] = [['hips', null, [0, 1.85, 0]], ['chest', 'hips', [1.2, 1.8, 0]], ['neck', 'chest', [2.25, 1.85, 0]], ['head', 'neck', [2.85, 1.85, 0]], ['jaw', 'head', [3.2, 1.36, 0]], ['tail1', 'hips', [-0.75, 1.75, 0]], ['tail2', 'tail1', [-1.45, 1.52, 0]], ['tail3', 'tail2', [-2.15, 1.28, 0]],
  ...(['L', 'R'] as const).flatMap(s => { const k = s === 'L' ? -1 : 1; return [['femur' + s, 'hips', [0.02, 1.62, 0.50 * k]], ['tibia' + s, 'femur' + s, [0.30, 0.98, 0.58 * k]], ['foot' + s, 'tibia' + s, [-0.06, 0.34, 0.58 * k]], ['arm' + s, 'chest', [1.98, 1.42, 0.50 * k]], ['fore' + s, 'arm' + s, [1.78, 0.86, 0.62 * k]], ['hand' + s, 'fore' + s, [1.94, 0.26, 0.60 * k]]] as [string, string, P3][] })]
const AT = Object.fromEntries(BONES.map(b => [b[0], b[2]]))
/** One soft shape: which bone moves it, how far a point is from it, and how smoothly it runs into the rest. z is always the side facing us; the other side mirrors it. */
type Lump = [bone: string, d: (x: number, y: number, z: number) => number, k: number]
const ell = (c: P3, r: P3, tilt = 0) => { const C = Math.cos(tilt), S = Math.sin(tilt); return (x: number, y: number, z: number) => { const p = x - c[0], q = y - c[1], a = p * C + q * S, b = q * C - p * S, e = z - c[2], k = Math.hypot(a / r[0], b / r[1], e / r[2]), g = Math.hypot(a / (r[0] * r[0]), b / (r[1] * r[1]), e / (r[2] * r[2])); return g < 1e-6 ? -Math.min(...r) : (k * (k - 1)) / g } }
const limb = (a: P3, b: P3, ra: number, rb: number, flat = 1) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = dx * dx + dy * dy + dz * dz; return (x: number, y: number, z: number) => { const h = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / L)); return Math.hypot(x - a[0] - dx * h, y - a[1] - dy * h, (z - a[2] - dz * h) / flat) - (ra + (rb - ra) * h) } }
const FR: P3 = [2.60, 2.42, 0], FT = 0.52 // the middle of the frill, and how far it leans back
const LUMPS: Lump[] = [
  ['hips', ell([0.02, 1.80, 0], [0.98, 0.80, 0.70]), 0], ['chest', ell([0.95, 1.66, 0], [1.25, 0.84, 0.82]), 0.30], ['chest', ell([1.80, 1.66, 0], [0.82, 0.72, 0.66]), 0.25],
  ['tail1', limb([-0.55, 1.72, 0], [-1.45, 1.50, 0], 0.50, 0.29), 0.25], ['tail2', limb([-1.45, 1.50, 0], [-2.15, 1.27, 0], 0.28, 0.16), 0.08], ['tail3', limb([-2.15, 1.27, 0], [-3.05, 1.10, 0], 0.155, 0.035), 0.05],
  ['neck', ell([2.45, 1.78, 0], [0.62, 0.52, 0.46]), 0.25],
  ['head', limb([2.95, 1.80, 0], [3.95, 1.42, 0], 0.40, 0.22, 0.92), 0.16], ['head', limb([3.88, 1.42, 0], [4.24, 1.14, 0], 0.22, 0.085, 0.72), 0.08], ['head', ell([3.12, 1.52, 0.27], [0.26, 0.20, 0.15]), 0.12], ['head', ell([3.30, 2.02, 0.24], [0.21, 0.16, 0.13]), 0.10], ['head', ell([3.88, 1.62, 0], [0.18, 0.13, 0.12]), 0.08],
  ['jaw', limb([3.12, 1.33, 0], [3.98, 1.11, 0], 0.17, 0.085, 1.15), 0.035],
  ['head', ell(FR, [0.085, 0.92, 1.00], FT), 0.13],
  ['femurL', limb([0.02, 1.55, 0.46], [0.30, 1.00, 0.56], 0.47, 0.27), 0.20], ['tibiaL', limb([0.28, 0.98, 0.58], [-0.04, 0.40, 0.58], 0.25, 0.165), 0.10], ['footL', limb([-0.06, 0.34, 0.58], [0.05, 0.13, 0.58], 0.175, 0.20), 0.08], ['footL', ell([0.12, 0.09, 0.58], [0.28, 0.13, 0.24]), 0.07],
  ['armL', limb([1.98, 1.40, 0.46], [1.78, 0.88, 0.62], 0.34, 0.20), 0.18], ['foreL', limb([1.78, 0.86, 0.62], [1.93, 0.30, 0.60], 0.195, 0.14), 0.08], ['handL', limb([1.94, 0.26, 0.60], [2.00, 0.12, 0.60], 0.15, 0.17), 0.06], ['handL', ell([2.05, 0.08, 0.60], [0.23, 0.11, 0.21]), 0.06],
]
const join = (a: number, b: number, k: number) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25 }
const body = (x: number, y: number, z: number) => { z = Math.abs(z); let d = 9; for (const [, f, k] of LUMPS) d = join(d, f(x, y, z), k); return Math.max(d, 0.004 - y) }
/** How far around the frill a point is, and how near its rim: 0 in the middle, 1 at the edge. */
const frill = (x: number, y: number, z: number) => { const p = x - FR[0], q = y - FR[1], b = q * Math.cos(FT) - p * Math.sin(FT); return { r: Math.hypot(b / 0.92, z / 1.0), a: Math.atan2(z, b), off: Math.abs(p * Math.cos(FT) + q * Math.sin(FT)) } }
const mixc = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * clamp(t, 0, 1)), hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const BACK = hex('#69705c'), SIDE = hex('#9a8f6c'), BELLY = hex('#cdb78e'), STRIPE = hex('#3f4a44'), RUST = hex('#b4562a'), BLUEG = hex('#2f8f93'), CREAMY = hex('#d8c79c'), BEAK = hex('#3a3029')
export class Tops {
  root = new THREE.Group(); bone: Record<string, THREE.Bone> = {}
  constructor(weak: boolean) {
    const h = weak ? 0.075 : 0.048, lo: P3 = [-3.2, -0.10, -1.15], { pos, ix } = skinOver(body, lo, [Math.ceil(7.6 / h), Math.ceil(3.55 / h), Math.ceil(2.3 / h)], h, true), N = pos.length / 3
    const bs = BONES.map(([n, up, p]) => { const b = new THREE.Bone(), q = up ? AT[up] : [0, 0, 0]; b.name = n; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); this.bone[n] = b; if (up) this.bone[up].add(b); return b }), id = (n: string) => BONES.findIndex(b => b[0] === n)
    const g = new THREE.BufferGeometry(), nr = new Float32Array(N * 3), si = new Uint8Array(N * 4), sw = new Float32Array(N * 4), v = new V3(), e = 0.01; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); dye(g, { c: '#7b7355', rough: 0.78 }, true); const pc = g.attributes.pc.array as Uint8Array, px = g.attributes.px.array as Uint8Array
    for (let i = 0; i < N; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], az = Math.abs(z); v.set(body(x + e, y, z) - body(x - e, y, z), body(x, y + e, z) - body(x, y - e, z), body(x, y, z + e) - body(x, y, z - e)).normalize().toArray(nr, i * 3)
      // every point follows the bones whose shapes it lies on, shared where two shapes meet
      const w = new Map<number, number>(); for (const [n, f] of LUMPS) { const side = /L$/.test(n) && z > 0 ? n.slice(0, -1) + 'R' : n, k = id(side), q = 1 / (Math.max(0, f(x, y, az)) + 0.035) ** 3; w.set(k, Math.max(w.get(k) ?? 0, q)) }
      const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((a, b) => a + b[1], 0); top.forEach(([k, q], j) => { si[i * 4 + j] = k; sw[i * 4 + j] = q / sum })
      let ao = 1; for (const [r, m] of [[0.10, 1.6], [0.28, 0.8]]) ao -= Math.max(0, r - body(x + v.x * r, y + v.y * r, z + v.z * r)) * m * 1.6; px[i * 4] = 255 * clamp(ao, 0.3, 1)
      const F = frill(x, y, z), onF = F.off < 0.17 && F.r > 0.42 && y > 1.75 && x < 3.05, wave = Math.sin(x * 5.2 + Math.sin(y * 3) * 0.8 + az * 1.2), up = v.y * 0.5 + 0.5; let c = mixc(BELLY, SIDE, sm(y + v.y * 0.35, 0.75, 1.5)); c = mixc(c, BACK, sm(y + v.y * 0.4, 1.7, 2.35)); if (x < 2.3 && y > 1.1) c = mixc(c, STRIPE, sm(wave, 0.35, 0.8) * sm(y, 1.2, 1.9) * 0.75)
      if (onF) { c = mixc(SIDE, BLUEG, sm(F.r, 0.45, 0.68)); const eye = Math.hypot(Math.abs(F.a) - 0.62, (F.r - 0.70) * 2.4); c = mixc(c, RUST, 1 - sm(eye, 0.24, 0.34)); c = mixc(c, STRIPE, 1 - sm(eye, 0.10, 0.17)); c = mixc(c, CREAMY, sm(F.r, 0.90, 0.97) * 0.8) } else if (x > 2.9) { c = mixc(c, RUST, sm(y, 1.75, 2.1) * 0.35 * up); c = mixc(c, BEAK, sm(x - y * 0.25, 3.72, 3.84)) }
      const s = 0.94 + 0.12 * Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1); for (let j = 0; j < 3; j++) pc[i * 4 + j] = clamp(c[j] * s, 0, 255); if (x - y * 0.25 > 3.8) pc[i * 4 + 3] = 110
    }
    g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4))
    // skin like pebbles: a pattern of small bumps worked out for each pixel
    const paint = () => ({ uTb: { value: new THREE.Color(0) }, uTa: { value: new THREE.Color(0) }, uGr: { value: 0.30 }, uGl: { value: 0 } })
    const skin = patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }), { paint: true, key: 'tops', uniforms: paint(), fragHead: `
float tpCell(vec3 p){vec3 b=floor(p-.5);float m=9.;for(int i=0;i<8;i++){vec3 c=b+vec3(float(i&1),float((i>>1)&1),float(i>>2));vec3 h=fract(sin(vec3(dot(c,vec3(127.1,311.7,74.7)),dot(c,vec3(269.5,183.3,246.1)),dot(c,vec3(113.5,271.9,124.6))))*43758.5);m=min(m,length(c+.5+(h-.5)*.7-p));}return m;}`,
      normal: `{float hh=-(tpCell(vOp*11.)*.030+tpCell(vOp*27.)*.010);vec3 d1=dFdx(-vViewPosition),d2=dFdy(-vViewPosition),r1=cross(d2,normal),r2=cross(normal,d1);float dt=dot(d1,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2)*.6);}` })
    const wrap = (geo: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.SkinnedMesh(geo, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.root.add(o); return o }, main = wrap(g, skin); main.add(bs[0]); main.updateMatrixWorld(true); main.bind(new THREE.Skeleton(bs))
    // horns, the row of points round the frill, and nails
    const HORN: Paint = { c: '#cdbb93', rough: 0.45 }, TIP: Paint = { c: '#5a4632', rough: 0.4 }, NAIL: Paint = { c: '#4a4036', rough: 0.5 }, bits: Record<string, THREE.BufferGeometry[]> = {}, put = (b: string, q: THREE.BufferGeometry) => { q.translate(...(AT[b].map(n => -n) as P3)); (bits[b] ??= []).push(q) }
    const tusk = (pts: P3[], r: number[]) => { const q = horn(pts, r, 16), o = dye(q, HORN), a = o.attributes.pc.array as Uint8Array, P = o.attributes.position, A = new V3(...pts[0]), L = A.distanceTo(new V3(...pts[pts.length - 1])), t0 = hex(HORN.c), t1 = hex(TIP.c); for (let i = 0; i < P.count; i++) { const k = v.fromBufferAttribute(P, i).distanceTo(A) / L, c = mixc(t0, t1, sm(k, 0.45, 0.95) + 0.25 * Math.max(0, Math.sin(k * 60)) * (1 - k)); for (let j = 0; j < 3; j++) a[i * 4 + j] = c[j] } return o }
    for (const s of [1, -1]) { put('head', tusk([[3.27, 2.04, 0.25 * s], [3.42, 2.32, 0.31 * s], [3.68, 2.60, 0.37 * s], [4.02, 2.80, 0.39 * s], [4.40, 2.88, 0.37 * s]], [0.135, 0.115, 0.088, 0.055, 0.006])); for (const [b, x, z] of [['foot', 0.33, 0.58], ['hand', 2.22, 0.60]] as const) for (const o of [-0.13, 0, 0.13]) put(b + (s < 0 ? 'L' : 'R'), dye(new THREE.SphereGeometry(0.075, 12, 8).scale(1.1, 0.85, 0.8).translate(x - Math.abs(o) * 0.35, 0.065, (z + o) * s), NAIL)) }
    put('head', tusk([[3.90, 1.68, 0], [3.97, 1.84, 0], [4.06, 1.98, 0], [4.18, 2.08, 0]], [0.115, 0.085, 0.05, 0.005]))
    for (let i = -8; i <= 8; i++) { const a = i * 0.235, c = Math.cos(a), s = Math.sin(a), P = (k: number, f: number): P3 => { const b = c * 0.92 * k, z = s * 1.0 * k; return [FR[0] - b * Math.sin(FT) + f * Math.cos(FT), FR[1] + b * Math.cos(FT) + f * Math.sin(FT), z] }; put('head', dye(horn([P(0.93, 0), P(1.02, 0.01), P(1.10, 0.03)], [0.085, 0.062, 0.006], 10), HORN)) }
    const hm = patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }), { paint: true, uniforms: { ...paint(), uGr: { value: 0.12 } } }); for (const [b, q] of Object.entries(bits)) { const o = new THREE.Mesh(mergeGeometries(q)!, hm); o.castShadow = o.receiveShadow = true; this.bone[b].add(o) }
    const em = patch(eyeMat(), { key: 'eye', dapple: 0 }), eg = new THREE.SphereGeometry(0.062, 24, 18); for (const s of [1, -1]) { const o = new THREE.Mesh(eg, em); o.position.set(3.42, 1.86, 0.335 * s).sub(new V3(...AT.head)); o.rotation.y = s * -0.30; o.userData.side = s; this.bone.head.add(o) }
  }
  /** dist: metres walked, which moves the legs; run: 0 standing, 1 moving; paw: 0 to 1, how much a front foot is scraping the ground. */
  pose(o: { dist: number; run: number; t: number; paw?: number; low?: number; look?: number; jaw?: number }) {
    const B = this.bone, { dist, run, t } = o, S = 2.5, ph = dist / S, W = ph * Math.PI * 2, bob = 0.045 * Math.cos(W * 2) * run + 0.012 * Math.sin(t * 1.3), pitch = 0.035 * Math.sin(W * 2 + 0.6) * run, low = o.low ?? 0, look = o.look ?? 0, paw = o.paw ?? 0
    B.hips.position.y = AT.hips[1] + bob; B.hips.rotation.set(0.03 * Math.sin(W) * run, 0.05 * Math.sin(W) * run, pitch, 'YZX'); B.chest.rotation.set(0.02 * Math.sin(W + 1) * run, -0.08 * Math.sin(W) * run, -pitch * 1.4 + 0.010 * Math.sin(t * 1.3), 'YZX')
    B.neck.rotation.set(0, look * 0.4, -0.16 * low + 0.05 * Math.sin(W * 2 + 1) * run, 'YZX'); B.head.rotation.set(0.10 * Math.sin(t * 0.8) * low, look * 0.6, -0.22 * low - 0.05 * Math.sin(W * 2 + 1) * run + 0.02 * Math.sin(t * 0.9), 'YZX'); B.jaw.rotation.set(0, 0, -(o.jaw ?? 0)); for (let i = 1; i <= 3; i++) B['tail' + i].rotation.set(0, 0.13 * Math.sin(t * 1.1 - i * 0.7) + 0.10 * Math.sin(W - i * 0.5) * run, 0.03 * Math.sin(W * 2 - i) * run)
    for (const [up, lo, ft, sd, off, bend] of [['femur', 'tibia', 'foot', 'L', 0, 1], ['femur', 'tibia', 'foot', 'R', 0.5, 1], ['arm', 'fore', 'hand', 'L', 0.55, -1], ['arm', 'fore', 'hand', 'R', 0.05, -1]] as const) {
      const H = AT[up + sd], K = AT[lo + sd], F = AT[ft + sd], duty = 0.5; let p = ph + off; p -= Math.floor(p); const st = p < duty, q = st ? p / duty : (p - duty) / (1 - duty), R = (S * duty) / 2, scrape = up === 'arm' && sd === 'R' ? paw : 0, sc = (t * 1.1) % 1
      let fx = F[0] + (st ? lerp(R, -R, q) : lerp(-R, R, q * q * (3 - 2 * q))) * run, fy = F[1] + (st ? 0 : 0.30 * Math.sin(Math.PI * q)) * run; if (scrape) { const back = sc < 0.45 ? sm(sc, 0, 0.45) : 1 - sm(sc, 0.45, 1); fx += scrape * lerp(0.36, -0.34, back); fy += scrape * (sc < 0.45 ? 0.01 : 0.26 * Math.sin(((sc - 0.45) / 0.55) * Math.PI)) }
      // where the top of the leg is now, then the bend that lets the foot reach its mark
      const front = up === 'arm', a = pitch + (front ? B.chest.rotation.z : 0), P = front ? AT.chest : AT.hips; let px = H[0] - P[0], py = H[1] - P[1]; const c = Math.cos(a), s = Math.sin(a); let bx = 0, by = AT.hips[1] + bob; if (front) { const ux = P[0], uy = P[1] - AT.hips[1]; bx = ux * Math.cos(pitch) - uy * Math.sin(pitch); by += ux * Math.sin(pitch) + uy * Math.cos(pitch) } const hx = bx + px * c - py * s, hy = by + px * s + py * c; px = fx - hx; py = fy - hy
      const L1 = Math.hypot(K[0] - H[0], K[1] - H[1]), L2 = Math.hypot(F[0] - K[0], F[1] - K[1]), D = Math.min(Math.hypot(px, py), (L1 + L2) * 0.996), base = Math.atan2(py, px), a1 = base + bend * Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), kx = hx + Math.cos(a1) * L1, ky = hy + Math.sin(a1) * L1, a2 = Math.atan2(hy + Math.sin(base) * D - ky, hx + Math.cos(base) * D - kx)
      const r1 = a1 - Math.atan2(K[1] - H[1], K[0] - H[0]), r2 = a2 - Math.atan2(F[1] - K[1], F[0] - K[0]), toe = (st ? -0.35 * sm(q, 0.8, 1) : -0.55 * (1 - q)) * run; B[up + sd].rotation.set(0, 0, r1 - a); B[lo + sd].rotation.set(0, 0, r2 - r1); B[ft + sd].rotation.set(0, 0, toe - r2)
    }
  }
}

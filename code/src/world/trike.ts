import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { horn } from './dino'
/** The Triceratops kart, shaped in code: a moulded tub with a face, a frill and three horns, on a flat black base. +x is forwards, sizes are metres. */
type P3 = [number, number, number]
export type Paint = { c: string; rough?: number; metal?: number }
const TEAL: Paint = { c: '#24878e', rough: 0.3 }, CREAM: Paint = { c: '#efe8d2', rough: 0.36 }, BLACK: Paint = { c: '#141517', rough: 0.55 }, GLOSS: Paint = { c: '#0b0c0e', rough: 0.08 }
const ell = (x: number, y: number, z: number, a: number, b: number, c: number) => { const k = Math.hypot(x / a, y / b, z / c), q = Math.hypot(x / (a * a), y / (b * b), z / (c * c)); return q < 1e-6 ? -Math.min(a, b, c) : (k * (k - 1)) / q }
const box = (x: number, y: number, z: number, a: number, b: number, c: number, r: number) => { const p = Math.abs(x) - a + r, q = Math.abs(y) - b + r, s = Math.abs(z) - c + r; return Math.hypot(Math.max(p, 0), Math.max(q, 0), Math.max(s, 0)) + Math.min(Math.max(p, q, s), 0) - r }
const join = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25 }
const cut = (a: number, b: number, k: number) => -join(-a, b, k)
const TC = Math.cos(0.42), TS = Math.sin(0.42)
/** Distance to the surface of the body: negative inside. */
function body(x: number, y: number, z: number) {
  z = Math.abs(z); let d = ell(x + 0.06, y - 0.29, z, 0.58, 0.20, 0.35)
  d = join(d, ell(x + 0.43, y - 0.44, z, 0.19, 0.23, 0.31), 0.12); d = join(d, ell(x - 0.40, y - 0.33, z, 0.31, 0.21, 0.29), 0.09); d = join(d, ell(x - 0.66, y - 0.25, z, 0.16, 0.12, 0.17), 0.09)
  const fx = x - 0.185, fy = y - 0.47; d = join(d, ell(fx * TC + fy * TS, fy * TC - fx * TS, z, 0.055, 0.22, 0.37), 0.05) // the frill leans back over the cockpit
  d = join(d, ell(x - 0.34, y - 0.16, z - 0.30, 0.15, 0.09, 0.09), 0.06); d = join(d, ell(x + 0.36, y - 0.16, z - 0.31, 0.16, 0.09, 0.09), 0.06)
  d = cut(d, box(x + 0.18, y - 0.56, z, 0.235, 0.30, 0.215, 0.10), 0.05); return cut(d, y - 0.125, 0.02)
}
const slope = (x: number, y: number, z: number, h = 0.004) => new THREE.Vector3(body(x + h, y, z) - body(x - h, y, z), body(x, y + h, z) - body(x, y - h, z), body(x, y, z + h) - body(x, y, z - h)).normalize()
/** From a point outside, straight towards a point inside, to where the body starts. */
function touch(a: P3, b: P3) { const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p).normalize(); for (let i = 0; i < 90; i++) { const q = body(p.x, p.y, p.z); if (q < 0.0006) break; p.addScaledVector(d, q * 0.7) } return { p, n: slope(p.x, p.y, p.z) } }
const lin = (p: Paint) => { const n = parseInt(p.c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255] }
/** Gives a shape the two colour attributes that the kart paint reads: colour and roughness; shade, metal, tint, light. */
export function dye(g: THREE.BufferGeometry, p: Paint, keepIndex = false) {
  const o = keepIndex || !g.index ? g : g.toNonIndexed(), n = o.attributes.position.count, a = new Uint8Array(n * 4), b = new Uint8Array(n * 4), [r, gr, bl] = lin(p); for (let i = 0; i < n; i++) { a.set([r, gr, bl, Math.round((p.rough ?? 0.5) * 255)], i * 4); b.set([255, Math.round((p.metal ?? 0) * 255), 0, 0], i * 4) }
  for (const k of Object.keys(o.attributes)) if (k !== 'position' && k !== 'normal') o.deleteAttribute(k); o.setAttribute('pc', new THREE.Uint8BufferAttribute(a, 4, true)); o.setAttribute('px', new THREE.Uint8BufferAttribute(b, 4, true)); return o
}
/** Turns a shape, given as the distance to its surface, into triangles: one point in every small cell that the surface passes through, joined to its neighbours. `even`: both sides are the same, so only one needs working out. */
export function skinOver(body: (x: number, y: number, z: number) => number, lo: P3, n: number[], h: number, even = false) {
  if (even) lo = [lo[0], lo[1], (-n[2] * h) / 2]; const X = n[0] + 1, Y = n[1] + 1, at = (i: number, j: number, k: number) => i + X * (j + Y * k), v = new Float32Array(X * Y * (n[2] + 1)), id = new Int32Array(v.length).fill(-1), pos: number[] = [], ix: number[] = []
  for (let k = 0; k <= n[2]; k++) for (let j = 0; j <= n[1]; j++) for (let i = 0; i <= n[0]; i++) v[at(i, j, k)] = even && k > n[2] / 2 ? v[at(i, j, n[2] - k)] : body(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h)
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
    const c = [0, 1, 2, 3, 4, 5, 6, 7].map(q => v[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]); let x = 0, y = 0, z = 0, m = 0
    for (const [a, b] of E) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++ }
    if (m) { id[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / m) * h, lo[1] + (j + y / m) * h, lo[2] + (k + z / m) * h) } }
  const S = [1, X, X * Y]; for (let k = 1; k < n[2]; k++) for (let j = 1; j < n[1]; j++) for (let i = 1; i < n[0]; i++) { const o = at(i, j, k); for (let a = 0; a < 3; a++) { const s0 = v[o] < 0, s1 = v[o + S[a]] < 0; if (s0 === s1) continue; const u = S[(a + 1) % 3], w = S[(a + 2) % 3], q = [id[o], id[o - u], id[o - u - w], id[o - w]]; if (q.some(r => r < 0)) continue; if (s0) ix.push(q[0], q[1], q[2], q[0], q[2], q[3]); else ix.push(q[0], q[2], q[1], q[0], q[3], q[2]) } }
  return { pos, ix }
}
function shell(h: number) {
  const { pos, ix } = skinOver(body, [-0.72, 0.09, -0.46], [Math.ceil(1.62 / h), Math.ceil(0.68 / h), Math.ceil(0.92 / h)], h), g = new THREE.BufferGeometry(), N = pos.length / 3, nr = new Float32Array(N * 3); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); dye(g, TEAL, true)
  const pc = g.attributes.pc.array as Uint8Array, px = g.attributes.px.array as Uint8Array
  for (let i = 0; i < N; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], q = slope(x, y, z); q.toArray(nr, i * 3); let ao = 1; for (const [r, w] of [[0.03, 5], [0.08, 2.6], [0.17, 1.2]]) ao -= Math.max(0, r - body(x + q.x * r, y + q.y * r, z + q.z * r)) * w; px[i * 4] = 255 * Math.max(0.25, Math.min(1, ao))
    const f = Math.sin(i * 12.9898) * 43758.5453, r = f - Math.floor(f), k = r > 0.955 ? 1.4 : r < 0.06 ? 0.68 : 1; for (let c = 0; c < 3; c++) pc[i * 4 + c] = Math.min(255, pc[i * 4 + c] * k) } // flecks, like the real moulded plastic
  return g
}
const Z = new THREE.Vector3(0, 0, 1)
/** A flat rounded patch lying on the body. */
const patch = (a: P3, b: P3, rx: number, ry: number, deep: number, p: Paint, lift = 0) => { const t = touch(a, b), g = new THREE.SphereGeometry(1, 20, 14); g.applyMatrix4(new THREE.Matrix4().compose(t.p.addScaledVector(t.n, lift), new THREE.Quaternion().setFromUnitVectors(Z, t.n), new THREE.Vector3(rx, ry, deep))); return dye(g, p) }
/** The outline of the base, once round and a step further so the ends of the tube meet. */
const edge = (L: number, W: number, r: number) => Array.from({ length: 66 }, (_, i) => { const a = (i / 64) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * (L / 2 - r) * Math.min(1, Math.abs(c) * 4) + c * r, 0, Math.sign(s) * (W / 2 - r) * Math.min(1, Math.abs(s) * 4) + s * r] })
const plate = (L: number, W: number, r: number) => new THREE.ExtrudeGeometry(new THREE.Shape(edge(L, W, r).slice(0, 64).map(p => new THREE.Vector2(p[0], p[2]))), { depth: 0.03, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }).rotateX(Math.PI / 2).translate(0.03, 0.142, 0)
const both = (f: (s: number) => THREE.BufferGeometry[]) => [...f(1), ...f(-1)]
export type TrikeParts = { shell: THREE.BufferGeometry; trim: THREE.BufferGeometry; wheel: THREE.BufferGeometry; hub: THREE.Vector3; ax: THREE.Vector3 }
export function makeTrike(weak: boolean): TrikeParts {
  const cone = (pts: number[][], r: number[], p: Paint) => dye(horn(pts, r, 14), p), smile = Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 2.1, t = touch([0.60 + Math.cos(a) * 0.6, 0.205 + 0.05 * Math.abs(a) ** 1.7, Math.sin(a) * 0.6], [0.50, 0.215 + 0.05 * Math.abs(a) ** 1.7, 0]); return t.p.toArray() })
  const trim = [
    cone([[0.44, 0.47, 0.135], [0.52, 0.56, 0.155], [0.62, 0.635, 0.165], [0.72, 0.675, 0.165]], [0.052, 0.042, 0.026, 0.004], CREAM), cone([[0.44, 0.47, -0.135], [0.52, 0.56, -0.155], [0.62, 0.635, -0.165], [0.72, 0.675, -0.165]], [0.052, 0.042, 0.026, 0.004], CREAM), cone([[0.69, 0.33, 0], [0.735, 0.40, 0], [0.785, 0.445, 0]], [0.05, 0.032, 0.004], CREAM),
    dye(horn(smile, smile.map((_, i) => (i === 0 || i === 12 ? 0.002 : 0.0065)), 6), BLACK),
    ...both(s => [patch([0.95, 0.42, 0.55 * s], [0.50, 0.36, 0.08 * s], 0.074, 0.074, 0.016, CREAM), patch([0.95, 0.42, 0.55 * s], [0.50, 0.36, 0.08 * s], 0.055, 0.055, 0.040, GLOSS), patch([0.99, 0.47, 0.53 * s], [0.52, 0.375, 0.085 * s], 0.012, 0.012, 0.008, CREAM, 0.034), patch([1.0, 0.33, 0.11 * s], [0.66, 0.28, 0.05 * s], 0.014, 0.010, 0.006, BLACK),
      patch([-0.12, 0.33, 0.9 * s], [-0.12, 0.31, 0], 0.075, 0.048, 0.013, CREAM), patch([-0.34, 0.40, 0.9 * s], [-0.34, 0.38, 0], 0.058, 0.040, 0.013, CREAM), patch([0.07, 0.24, 0.9 * s], [0.07, 0.24, 0], 0.046, 0.032, 0.012, CREAM), patch([-0.50, 0.27, 0.9 * s], [-0.46, 0.27, 0], 0.045, 0.034, 0.012, CREAM), patch([-0.95, 0.46, 0.22 * s], [-0.4, 0.44, 0.10 * s], 0.05, 0.036, 0.012, CREAM),
      ...[0.36, 0.41, 0.46].map((x, i) => patch([x + 0.05, 0.02, 0.62 * s], [x - 0.02, 0.17, 0.28 * s], 0.026 - i * 0.002, 0.022, 0.016, CREAM))]),
    ...[-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2].map(a => { const y = 0.47 + Math.cos(a) * 0.6, z = Math.sin(a) * 0.75; return patch([0.185 - (y - 0.47) * 0.45, y, z], [0.185, 0.47, 0], 0.030, 0.026, 0.030, CREAM) }),
    dye(plate(1.24, 0.72, 0.24), BLACK), dye(horn(edge(1.30, 0.78, 0.27), Array(66).fill(0.022), 10).translate(0.03, 0.118, 0), BLACK),
  ]
  const hub = new THREE.Vector3(0.085, 0.655, 0), ax = new THREE.Vector3(-0.62, 0.785, 0).normalize(), turn = new THREE.Quaternion().setFromUnitVectors(Z, ax), ring = [new THREE.TorusGeometry(0.135, 0.015, 12, 44), new THREE.SphereGeometry(0.038, 16, 10).scale(1, 1, 0.5), ...[0, 1, 2].map(i => new THREE.CylinderGeometry(0.010, 0.012, 0.13, 8).translate(0, 0.066, 0).rotateZ((i / 3) * Math.PI * 2))].map(g => dye(g.applyQuaternion(turn).translate(hub.x, hub.y, hub.z), CREAM))
  trim.push(dye(horn([[0.20, 0.50, 0], [hub.x, hub.y, 0]], [0.020, 0.016], 10), BLACK)); return { shell: shell(weak ? 0.02 : 0.0135), trim: mergeGeometries(trim)!, wheel: mergeGeometries(ring)!, hub, ax }
}

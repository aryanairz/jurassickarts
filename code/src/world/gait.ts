import * as THREE from 'three'
import type { Dino } from './dino'
const TAU = Math.PI * 2, mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Smooth loop through [phase, value] keys. */
const loop = (k: [number, number][]) => (p: number) => { p -= Math.floor(p); const n = k.length; let i = n - 1; for (let j = 0; j < n; j++) if (k[j][0] <= p) i = j; else break
  const at = (j: number): [number, number] => { const m = ((j % n) + n) % n; return [k[m][0] + Math.floor(j / n), k[m][1]] }; const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; if (p < k[0][0]) p += 1
  const h = c[0] - b[0], t = (p - b[0]) / h, m1 = ((c[1] - a[1]) / (c[0] - a[0])) * h, m2 = ((d[1] - b[1]) / (d[0] - b[0])) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[1] + (t3 - t2) * m2 }
export type Gait = { duty: number; front: number; back: number; lift: number; meta: (p: number) => number; toe: (p: number) => number; bob: number; lean: number; sway: number }
const deg = Math.PI / 180
export const REX_RUN: Gait = { duty: 0.44, front: 1.05, back: 1.30, lift: 0.95, bob: 0.10, lean: -0.06, sway: 1,
  meta: loop([[0, 114 * deg], [0.12, 126 * deg], [0.28, 112 * deg], [0.44, 72 * deg], [0.56, 48 * deg], [0.72, 62 * deg], [0.88, 104 * deg]]), toe: loop([[0, 6 * deg], [0.08, 0], [0.34, 0], [0.46, -34 * deg], [0.60, -92 * deg], [0.76, -66 * deg], [0.90, -8 * deg]]) }
export const RAPTOR_RUN: Gait = { duty: 0.36, front: 0.42, back: 0.62, lift: 0.46, bob: 0.05, lean: -0.05, sway: 1.1,
  meta: loop([[0, 112 * deg], [0.10, 124 * deg], [0.24, 108 * deg], [0.36, 64 * deg], [0.50, 34 * deg], [0.70, 50 * deg], [0.88, 100 * deg]]), toe: loop([[0, 8 * deg], [0.07, 0], [0.28, 0], [0.38, -40 * deg], [0.54, -110 * deg], [0.74, -76 * deg], [0.90, -10 * deg]]) }
const A = new THREE.Vector3(), E = new THREE.Euler()
const ang = (a: THREE.Vector3, b: THREE.Vector3) => Math.atan2(b.y - a.y, b.x - a.x)
/** Poses the animal at one instant of its stride. Feet are placed first, then the legs are solved to reach them. */
export function stride(d: Dino, g: Gait, phase: number, o: { jaw?: number; head?: number; turn?: number; look?: number; idle?: number; amp?: number; crouch?: number } = {}) {
  const J = d.joint, B = d.bone, amp = o.amp ?? 1, idle = o.idle ?? 0, hipY = J.hips.y, w = phase * TAU
  const bobY = g.bob * Math.cos(2 * (w - g.duty * Math.PI)) * -amp - (o.crouch ?? 0), pitch = g.lean * amp + 0.018 * Math.sin(2 * w + 1) * amp, roll = 0.045 * Math.sin(w) * amp, yaw = 0.07 * Math.sin(w + 0.6) * amp
  B.hips.position.set(0, hipY + bobY, 0); B.hips.rotation.set(roll, yaw, pitch, 'YZX')
  for (const [s, off] of [['L', 0], ['R', 0.5]] as const) {
    let p = phase + off; p -= Math.floor(p); const st = p < g.duty, q = st ? p / g.duty : (p - g.duty) / (1 - g.duty), e = q * q * (3 - 2 * q)
    const toe0 = J['toe' + s], hip0 = J['femur' + s], knee0 = J['tibia' + s], ank0 = J['meta' + s]
    const fx = st ? mix(g.front, -g.back, q) : mix(-g.back, g.front, mix(q, e, 0.75)), fy = st ? 0 : g.lift * Math.pow(Math.sin(Math.PI * Math.pow(q, 0.82)), 1.25)
    const tx = mix(toe0.x, hip0.x + fx, amp), al = mix(ang(toe0, ank0), g.meta(p), amp), tr = g.toe(p) * amp
    // rolling on to the toes lifts the ball of the foot a little
    const ty = toe0.y + fy * amp + Math.max(0, -tr) * 0.10 * (st ? 1 : 0)
    A.set(hip0.x, hip0.y - hipY, 0); const hx = A.x * Math.cos(pitch) - A.y * Math.sin(pitch), hy = hipY + bobY + A.x * Math.sin(pitch) + A.y * Math.cos(pitch) + (s === 'L' ? 1 : -1) * Math.sin(roll) * -0.4
    const Lm = Math.hypot(ank0.x - toe0.x, ank0.y - toe0.y), ax = tx + Math.cos(al) * Lm, ay = ty + Math.sin(al) * Lm, L1 = Math.hypot(knee0.x - hip0.x, knee0.y - hip0.y), L2 = Math.hypot(ank0.x - knee0.x, ank0.y - knee0.y)
    let dx = ax - hx, dy = ay - hy, D = Math.hypot(dx, dy); const mx = (L1 + L2) * 0.992; if (D > mx) D = mx
    const base = Math.atan2(dy, dx), a1 = Math.acos(THREE.MathUtils.clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), fem = base + a1, kx = hx + Math.cos(fem) * L1, ky = hy + Math.sin(fem) * L1, tib = Math.atan2(hy + Math.sin(base) * D - ky, hx + Math.cos(base) * D - kx)
    const f = fem - ang(hip0, knee0), t = tib - ang(knee0, ank0), m = al - ang(toe0, ank0)
    B['femur' + s].rotation.set(0, 0, f - pitch); B['tibia' + s].rotation.set(0, 0, t - f); B['meta' + s].rotation.set(0, 0, m - t); B['toe' + s].rotation.set(0, 0, tr - m)
    const sw = Math.sin((phase + off) * TAU); if (B['arm' + s]) { B['arm' + s].rotation.set(0, 0, 0.18 * sw * amp - 0.12); B['fore' + s].rotation.set(0, 0, 0.16 * Math.sin(w * 2 + off) * amp + 0.10) }
  }
  const turn = o.turn ?? 0, look = o.look ?? 0, hd = o.head ?? 0
  B.spine.rotation.set(-roll * 0.5, -yaw * 0.7 + turn * 0.10, -pitch * 0.4, 'YZX'); B.chest.rotation.set(-roll * 0.4, -yaw * 0.6 + turn * 0.14, 0.012 * Math.sin(idle * 1.1), 'YZX')
  B.neck1.rotation.set(0, turn * 0.22 + look * 0.22, hd * 0.45 - 0.03 * Math.cos(2 * w) * amp, 'YZX'); B.neck2.rotation.set(0, turn * 0.22 + look * 0.30, hd * 0.35 - 0.02 * Math.cos(2 * w + 0.5) * amp + 0.012 * Math.sin(idle * 0.9), 'YZX'); B.head.rotation.set(0.05 * Math.sin(idle * 0.5), look * 0.48 + turn * 0.12, -hd * 0.62 - pitch * 0.6 + 0.045 * Math.cos(2 * w + 0.9) * amp, 'YZX')
  B.jaw.rotation.set(0, 0, -(o.jaw ?? 0))
  for (let i = 1; i <= 6; i++) { const b = B['tail' + i]; if (!b) continue; const k = i / 6; b.rotation.set(0, (Math.sin(w - 0.55 * i + 0.4) * 0.075 * amp * g.sway + Math.sin(idle * 0.7 - i * 0.6) * 0.035) * (0.6 + k) - turn * 0.10, 0.02 * Math.sin(2 * w - 0.7 * i) * amp + 0.012 * k, 'YZX') }
  E.set(0, 0, 0)
}

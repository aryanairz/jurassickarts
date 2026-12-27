import * as THREE from 'three'
/** The road: a flat curve through the jungle. Distances along it are in metres. */
const PTS = [[-64, 3], [-50, 0.6], [-36, 0], [-20, 0], [-4, 0], [10, 0.4], [21, 3.2], [28, 10], [28.5, 18.5], [22, 25], [11, 27], [-4, 26.4], [-20, 26.6], [-34, 29.5], [-46, 36.5], [-51.5, 47], [-48, 58], [-37, 64.8], [-22, 66.4], [-4, 66], [14, 66], [34, 66.5], [52, 69]]
const curve = new THREE.CatmullRomCurve3(PTS.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'), N = 1400
const pos: THREE.Vector3[] = curve.getSpacedPoints(N), LEN = curve.getLength()
export const HALF = 3.3, LENGTH = LEN
const tan = pos.map((_, i) => pos[Math.min(N, i + 1)].clone().sub(pos[Math.max(0, i - 1)]).normalize())
/** Position and heading (radians about y, 0 = facing +x) at a distance along the road, shifted sideways by off (positive = right). */
export function at(s: number, off = 0, out = new THREE.Vector3()) {
  const f = Math.max(0, Math.min(N - 1e-3, (s / LEN) * N)), i = Math.floor(f), k = f - i, t = tan[i].clone().lerp(tan[i + 1], k).normalize(); out.copy(pos[i]).lerp(pos[i + 1], k); out.x += -t.z * off; out.z += t.x * off
  return { p: out, h: Math.atan2(-t.z, t.x), t }
}
/** How far a point is from the road (signed) and where along the road that is. */
export function near(x: number, z: number, hint = -1) {
  let b = 1e9, j = 0; const a = hint < 0 ? 0 : Math.max(0, hint - 60), e = hint < 0 ? N : Math.min(N, hint + 60), st = hint < 0 ? 10 : 1
  for (let i = a; i <= e; i += st) { const d = (pos[i].x - x) ** 2 + (pos[i].z - z) ** 2; if (d < b) { b = d; j = i } }
  if (st > 1) { const j0 = j; for (let i = Math.max(0, j0 - 10); i <= Math.min(N, j0 + 10); i++) { const d = (pos[i].x - x) ** 2 + (pos[i].z - z) ** 2; if (d < b) { b = d; j = i } } }
  const t = tan[j], side = -(x - pos[j].x) * t.z + (z - pos[j].z) * t.x; return { d: Math.sqrt(b) * (side < 0 ? -1 : 1), s: (j / N) * LEN, i: j }
}
/** Where along the road is this x, z? Used to place the moments. */
export const sAt = (x: number, z: number) => near(x, z).s

import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { unpack, type Packed } from './pack'
export type DinoPack = { skin: Packed; bones: string[]; parent: number[]; joint: number[][]; eye: [number[], number]; horns: [number[][], number[], string, number][]; grip?: number[][] }
/** A tapered, curved cone through the given points: teeth, claws and spines. */
export function horn(pts: number[][], r: number[], seg = 7) {
  const p = pts.map(q => new THREE.Vector3(...(q as [number, number, number]))), pos: number[] = [], idx: number[] = [], up = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3()
  p.forEach((c, i) => { t.copy(p[Math.min(i + 1, p.length - 1)]).sub(p[Math.max(i - 1, 0)]).normalize(); if (!i) { up.set(0, 0, 1); if (Math.abs(t.z) > 0.8) up.set(1, 0, 0) } a.crossVectors(up, t).normalize(); b.crossVectors(t, a); up.copy(b)
    for (let s = 0; s < seg; s++) { const w = (s / seg) * Math.PI * 2, x = Math.cos(w) * r[i], y = Math.sin(w) * r[i]; pos.push(c.x + a.x * x + b.x * y, c.y + a.y * x + b.y * y, c.z + a.z * x + b.z * y) }
    if (i) for (let s = 0; s < seg; s++) { const q = (i - 1) * seg + s, w = (i - 1) * seg + ((s + 1) % seg), e = i * seg + s, f = i * seg + ((s + 1) % seg); idx.push(q, w, e, w, f, e) } })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
}
const GEO = new WeakMap<DinoPack, { skin: THREE.BufferGeometry; horn: THREE.BufferGeometry | null }>() // several animals share one body
export type DinoMats = { skin: THREE.Material; horn: THREE.Material; eye: THREE.Material }
const TINT = [[0x6e5232, 0xcdb98a, 0xe6dcc0], [0x2a231c, 0x3a3028, 0x5b4c3e], [0x33291c, 0x6b4a2a, 0xa8622c], [0x2a1a10, 0x16323a, 0xe0761f], [0xffffff, 0xffffff, 0xffffff]].map(r => r.map(h => new THREE.Color(h)))
export class Dino {
  root = new THREE.Group(); bone: Record<string, THREE.Bone> = {}; rest: Record<string, THREE.Vector3> = {}; joint: Record<string, THREE.Vector3> = {}; mesh: THREE.SkinnedMesh; eyes: THREE.Mesh[] = []
  constructor(d: DinoPack, m: DinoMats) {
    const J = d.joint.map(j => new THREE.Vector3(...(j as [number, number, number]))), bs = d.bones.map((n, i) => { const b = new THREE.Bone(); b.name = n; b.position.copy(J[i]); if (d.parent[i] >= 0) b.position.sub(J[d.parent[i]]); this.bone[n] = b; this.rest[n] = b.position.clone(); this.joint[n] = J[i]; return b })
    bs.forEach((b, i) => { if (d.parent[i] >= 0) bs[d.parent[i]].add(b) })
    let sh = GEO.get(d); if (!sh) { sh = { skin: unpack(d.skin), horn: null }; GEO.set(d, sh) }
    this.mesh = new THREE.SkinnedMesh(sh.skin, m.skin); this.mesh.add(bs[0]); this.mesh.updateMatrixWorld(true); this.mesh.bind(new THREE.Skeleton(bs)); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.root.add(this.mesh)
    // teeth, claws and spines share one skinned mesh, each piece fixed to a single bone
    if (d.horns.length) { if (!sh.horn) sh.horn = mergeGeometries(d.horns.map(([p, r, b, k]) => { const g = horn(p, r, k === 0 ? 6 : k === 1 ? 9 : k === 2 ? 5 : k === 4 ? 14 : 4), n = g.attributes.position.count, id = d.bones.indexOf(b), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), col = new Float32Array(n * 3), c = new THREE.Color(), seg = n / p.length
      for (let i = 0; i < n; i++) { si[i * 4] = id; sw[i * 4] = 1; const t = Math.floor(i / seg) / (p.length - 1); c.copy(TINT[k][0]).lerp(TINT[k][1], Math.min(1, t * 2.6)); if (t > 0.4) c.lerp(TINT[k][2], (t - 0.4) / 0.6); c.toArray(col, i * 3) }
      g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g }))
    const hm = new THREE.SkinnedMesh(sh.horn!, m.horn); hm.bind(this.mesh.skeleton, this.mesh.bindMatrix); hm.castShadow = hm.receiveShadow = true; hm.frustumCulled = false; this.root.add(hm) }
    const [e, er] = d.eye; if (!er) return; const eg = new THREE.SphereGeometry(er, 28, 20); for (const s of [1, -1]) { const k = new THREE.Mesh(eg, m.eye); k.position.set(e[0], e[1], e[2] * s).sub(this.joint.head); k.rotation.y = s * -0.30; k.userData.side = s; this.bone.head.add(k); this.eyes.push(k) }
  }
}

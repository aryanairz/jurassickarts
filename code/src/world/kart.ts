import * as THREE from 'three'
import { unpack, type Packed } from './pack'
import { patch } from './env'
export type KartPack = { parts: (Packed & { px: string })[]; wheel: number[][]; drive: number[]; casters: number[][]; flag: number[] }
const B = (s: string) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a }
const V = (a: number[]) => new THREE.Vector3(...(a as [number, number, number]))
export class KartKit { geo: THREE.BufferGeometry[]; constructor(public d: KartPack) { this.geo = d.parts.map(p => { const g = unpack(p); g.setAttribute('pc', g.attributes.color); g.deleteAttribute('color'); g.setAttribute('px', new THREE.Uint8BufferAttribute(B(p.px), 4, true)); return g }) } }
/** One drift kart: a fixed body plus the parts that move (steering wheel, drive wheel, two casters, flag). */
const BLOB = (() => { let m: THREE.Mesh | null = null; return () => { if (!m) { m = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.75).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){vec2 q=abs(v)-vec2(.44,.34);float d=length(max(q,0.));gl_FragColor=vec4(0.,0.,0.,.62*smoothstep(.55,.0,d));}' })); m.renderOrder = 1 } return m.clone() } })()
export class Kart {
  root = new THREE.Group(); lean = new THREE.Group(); mat: THREE.MeshStandardMaterial; steer = new THREE.Group(); drive = new THREE.Group(); spin = new THREE.Group(); cast: THREE.Group[] = []; flag = new THREE.Group(); ax: THREE.Vector3; hub: THREE.Vector3; u: Record<string, THREE.IUniform>
  constructor(k: KartKit, no = 0, seat = 0x15161a, accent = 0xef5b0c) {
    const { d, geo } = k; this.u = { uTb: { value: new THREE.Color(seat) }, uTa: { value: new THREE.Color(accent) }, uGr: { value: 0.42 }, uGl: { value: 14 } }
    this.mat = patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }), { paint: true, uniforms: this.u })
    const M = (i: number, to: THREE.Object3D, c?: THREE.Vector3) => { const m = new THREE.Mesh(geo[i], this.mat); m.castShadow = m.receiveShadow = true; if (c) { to.position.copy(c); m.position.copy(c).negate() } to.add(m); return m }
    const bl = BLOB(); bl.position.set(0.1, 0.012, 0); this.root.add(this.lean, bl); M(0, this.lean); if (no >= 0) M(6 + (no % Math.max(1, geo.length - 6)), this.lean); this.hub = V(d.wheel[0]); this.ax = V(d.wheel[1]).normalize(); M(1, this.steer, this.hub); M(2, this.spin); this.spin.children[0].position.copy(V(d.drive)).negate(); this.drive.position.copy(V(d.drive)); this.drive.add(this.spin); this.lean.add(this.steer, this.drive)
    d.casters.forEach((c, i) => { const g = new THREE.Group(); M(3 + i, g, V(c)); this.cast.push(g); this.lean.add(g) }); M(5, this.flag, V(d.flag)); this.lean.add(this.flag)
  }
  /** steer: how far the wheel is turned; roll: wheel spin in radians; slip: which way the casters trail */
  set(steer: number, roll: number, slip: number, t: number) { this.steer.quaternion.setFromAxisAngle(this.ax, steer); this.drive.rotation.y = steer * 0.9; this.spin.rotation.z = -roll; for (const c of this.cast) c.rotation.y = slip; this.flag.rotation.set(0.05 * Math.sin(t * 7), 0, 0.10 + 0.05 * Math.sin(t * 5.3)) }
}

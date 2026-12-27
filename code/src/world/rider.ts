import * as THREE from 'three'
import { Dino, type DinoPack } from './dino'
import { patch } from './env'
const V = THREE.Vector3, Q = THREE.Quaternion
export type RiderTex = { a: THREE.Texture; n: THREE.Texture; o: THREE.Texture }
/** A helmeted driver whose hands stay on the wheel, whatever the wheel does. */
export class Rider extends Dino {
  private ax: THREE.Vector3; private hub: THREE.Vector3
  constructor(d: DinoPack, t: RiderTex, hub: THREE.Vector3, ax: THREE.Vector3, top = 0xc8552a, hat = 0xf2efe6, spike = 0xf07a18) {
    const u = { uA: { value: new THREE.Color(top) }, uB: { value: new THREE.Color(hat) } }
    const skin = patch(new THREE.MeshPhysicalMaterial({ map: t.a, normalMap: t.n, roughnessMap: t.o, aoMap: t.o, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 }), { uniforms: u, key: 'rider', fragHead: 'uniform vec3 uA,uB;', color: `vec3 jm=texture2D(aoMap,vMapUv).rgb;float jl=diffuseColor.g;float mA=1.-smoothstep(.10,.30,abs(jm.b-.5)),mB=smoothstep(.72,.9,jm.b);diffuseColor.rgb=mix(diffuseColor.rgb,uA*jl*2.5,mA);diffuseColor.rgb=mix(diffuseColor.rgb,uB*jl*1.45,mB);`, light: '' })
    const obc = skin.onBeforeCompile; skin.onBeforeCompile = (s, r) => { obc.call(skin, s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=step(roughnessFactor,.36);') }
    super(d, { skin, horn: patch(new THREE.MeshStandardMaterial({ color: spike, vertexColors: true, roughness: 0.55 }), { key: 'horn' }), eye: skin }); this.hub = hub; this.ax = ax
  }
  private aim(name: string, child: string, to: THREE.Vector3, from: THREE.Vector3, parent: THREE.Quaternion) { const rest = this.joint[child].clone().sub(this.joint[name]).normalize(), q = new Q().setFromUnitVectors(rest, to.clone().sub(from).normalize()); this.bone[name].quaternion.copy(parent.clone().invert().multiply(q)); return q }
  /** steer: wheel angle; lean: body to the side; tuck: body forward; look, nod: head */
  pose(steer: number, lean = 0, tuck = 0, look = 0, nod = 0) {
    const b = this.bone, e = new THREE.Euler(), set = (n: string, x: number, y: number, z: number) => b[n].quaternion.setFromEuler(e.set(x, y, z, 'YXZ'))
    set('hips', lean * 0.12, 0, 0); set('spine', lean * 0.45, look * 0.10, -tuck * 0.4); set('chest', lean * 0.45, look * 0.18, -tuck * 0.6); set('neck', -lean * 0.45, look * 0.30, tuck * 0.35 - nod * 0.4); set('head', -lean * 0.30, look * 0.55, tuck * 0.45 - nod * 0.6)
    const wq = new Q().setFromAxisAngle(this.ax, steer), pos = this.joint.hips.clone(), pq = b.hips.quaternion.clone(); let prev = 'hips'
    for (const n of ['spine', 'chest']) { pos.add(this.joint[n].clone().sub(this.joint[prev]).applyQuaternion(pq)); pq.multiply(b[n].quaternion); prev = n }
    for (const s of ['L', 'R']) {
      const sh = pos.clone().add(this.joint['arm' + s].clone().sub(this.joint.chest).applyQuaternion(pq)), wr = this.joint['hand' + s].clone().sub(this.hub).applyQuaternion(wq).add(this.hub)
      const L1 = this.joint['fore' + s].distanceTo(this.joint['arm' + s]), L2 = this.joint['hand' + s].distanceTo(this.joint['fore' + s]), d = wr.clone().sub(sh), D = Math.min(d.length(), (L1 + L2) * 0.995), u = d.clone().normalize(); if (d.length() > D) wr.copy(sh).addScaledVector(u, D)
      const a = (L1 * L1 - L2 * L2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)), pole = new V(-0.15, -1, s === 'L' ? -0.75 : 0.75); pole.addScaledVector(u, -pole.dot(u)).normalize()
      const el = sh.clone().addScaledVector(u, a).addScaledVector(pole, h), q1 = this.aim('arm' + s, 'fore' + s, el, sh, pq), q2 = this.aim('fore' + s, 'hand' + s, wr, el, q1); b['hand' + s].quaternion.copy(q2.clone().invert().multiply(wq))
    }
  }
}

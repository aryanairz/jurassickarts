import * as THREE from 'three'
import { HAZE, patch, U } from './env'
/** Tyre smoke and dust: soft puffs that the low sun shines through. */
export class Smoke {
  mesh: THREE.InstancedMesh; a: THREE.InstancedBufferAttribute; private o = new THREE.Object3D()
  constructor(public n: number) {
    const g = new THREE.PlaneGeometry(1, 1); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('iv', this.a)
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U }, vertexShader: 'attribute vec4 iv;varying vec2 v;varying vec4 q;varying vec3 vW;void main(){v=uv*2.-1.;q=iv;vec4 c=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(instanceMatrix[0].xyz);vec4 e=viewMatrix*c;e.xy+=position.xy*s;vW=c.xyz+(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*position.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*position.y)*s;gl_Position=projectionMatrix*e;}',
      fragmentShader: `varying vec2 v;varying vec4 q;varying vec3 vW;uniform sampler2D uNoi;uniform float uT;${HAZE}void main(){float r=length(v);if(r>1.||q.y<.004)discard;float c=cos(q.x*6.3),s=sin(q.x*6.3);vec2 k=mat2(c,-s,s,c)*v;float n=texture2D(uNoi,k*.21+q.x*3.7+uT*.004).r*.62+texture2D(uNoi,k*.53-q.x*1.9-uT*.006).g*.45;float d=smoothstep(1.,.15,r+(n-.52)*1.15);float a=d*q.y*smoothstep(-.02,.30,vW.y);vec3 rv=vW-cameraPosition;float l=length(rv);rv/=l;a*=smoothstep(.3,1.6,l);
        float m=max(dot(rv,uSun),0.);float thin=1.-d*.75;vec3 lit=vec3(.42,.42,.37)*(.55+.5*v.y*.6+.6*n)+uHB*(.30+1.5*pow(m,4.)*thin)*(.35+n)*.62;vec3 col=mix(lit,lit*vec3(.80,.62,.42),q.z);col=mix(col,hazeCol(rv),hazeAmt(cameraPosition,rv,l));gl_FragColor=vec4(col,a);}` })
    this.mesh = new THREE.InstancedMesh(g, m, n); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5
  }
  set(i: number, p: THREE.Vector3, size: number, alpha: number, brown = 0) { this.o.position.copy(p); this.o.scale.setScalar(Math.max(0.001, size)); this.o.updateMatrix(); this.mesh.setMatrixAt(i, this.o.matrix); this.a.setXYZW(i, (i * 0.618) % 1, alpha, brown, 0) }
  done() { this.mesh.instanceMatrix.needsUpdate = true; this.a.needsUpdate = true }
}
/** Leaves hanging in the air when time slows down. */
export function makeLeaves(tex: THREE.Texture, spots: { p: THREE.Vector3; n: number; r: number[]; green: number }[], weak: boolean) {
  const tot = spots.reduce((a, b) => a + b.n, 0), g = new THREE.PlaneGeometry(1, 1.25, 2, 2), pa = g.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, -0.35 * pa.getX(i) ** 2 + 0.18 * pa.getY(i) ** 2)
  const cell = new Float32Array(tot * 4); let k = 0, sd = 9; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647 }
  const m = patch(new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 }), { key: 'fall', leaf: 0.9, vertHead: 'attribute vec4 cell;', fragHead: '', color: '' }); m.alphaToCoverage = !weak
  const obc = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { obc.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{float a=uT*(.10+cell.w*.16)+cell.z*6.28,b=uT*(.07+cell.z*.12)+cell.w*6.28;float c=cos(a),s=sin(a);transformed.yz=mat2(c,-s,s,c)*transformed.yz;c=cos(b);s=sin(b);transformed.xz=mat2(c,-s,s,c)*transformed.xz;transformed+=vec3(sin(uT*.21+cell.z*9.),sin(uT*.17+cell.w*7.)*.8,cos(uT*.19+cell.z*5.))*.9;}').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=cell.xy+vec2(uv.x*.0977,(1.-uv.y)*.0859);') }
  const im = new THREE.InstancedMesh(g, m, tot), o = new THREE.Object3D()
  for (const s of spots) for (let i = 0; i < s.n; i++) { o.position.set(s.p.x + (rnd() * 2 - 1) * s.r[0], Math.max(0.1, s.p.y + (rnd() * 2 - 1) * s.r[1]), s.p.z + (rnd() * 2 - 1) * s.r[2]); o.scale.setScalar(0.06 + rnd() * 0.10); o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); o.updateMatrix(); im.setMatrixAt(k, o.matrix); const c = Math.floor(rnd() * 6); cell.set([0.3770 + (c % 3) * 0.1042, 0.8145 + Math.floor(c / 3) * 0.0938, rnd(), rnd()], k * 4); k++ }
  g.setAttribute('cell', new THREE.InstancedBufferAttribute(cell, 4)); im.frustumCulled = false; im.castShadow = false; return im
}
/** Pollen and spray catching the light close to the lens. */
export function makeMotes(n: number) {
  const p = new Float32Array(n * 3), s = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p.set([Math.random(), Math.random(), Math.random()], i * 3); s.set([Math.random(), Math.random()], i * 2) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('sd', new THREE.BufferAttribute(s, 2))
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uSz: { value: 1000 } }, vertexShader: `attribute vec2 sd;varying float vA;uniform float uT,uSz;uniform vec3 uCam,uSun;void main(){vec3 b=vec3(11.,5.,11.);vec3 w=position*b+vec3(sin(uT*.13+sd.x*6.3),uT*-.02+sin(uT*.1+sd.y*6.3)*.4,cos(uT*.11+sd.y*5.))*.5;w=mod(w-uCam+b*.5,b)-b*.5+uCam;vec4 e=viewMatrix*vec4(w,1.);float d=-e.z;vec3 rd=normalize(w-uCam);vA=(.05+.9*pow(max(dot(rd,uSun),0.),3.))*smoothstep(.25,.9,d)*smoothstep(6.,3.,d)*(.3+sd.x)*step(.05,w.y);gl_Position=projectionMatrix*e;gl_PointSize=clamp(uSz*(.0035+sd.y*.006)/d,1.,14.);}`,
    fragmentShader: 'varying float vA;uniform vec3 uHB;void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(uHB*vA*smoothstep(1.,.2,r)*.55,1.);}' })
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; return o
}
/** Water thrown up by a foot, stopped in mid-air. */
export function makeSplash(n: number, R0: number) {
  const g = new THREE.IcosahedronGeometry(1, n > 200 ? 1 : 0), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U }, vertexShader: 'varying vec3 vN,vW;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*(position/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vN,vW;${HAZE}void main(){vec3 n=normalize(vN),v=normalize(vW-cameraPosition);float f=pow(1.-abs(dot(n,v)),2.2);vec3 r=reflect(v,n),t=refract(v,n,.75);float s=pow(max(dot(r,uSun),0.),90.)*22.+pow(max(dot(t,uSun),0.),14.)*2.4;vec3 c=hazeCol(r)*(.25+f)*.9+hazeCol(vec3(t.x,abs(t.y),t.z))*.35+uHB*s;gl_FragColor=vec4(c,clamp(.10+f*.75+s*.6,0.,1.));}` }), im = new THREE.InstancedMesh(g, m, n), o = new THREE.Object3D(), v = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0); let sd = 31; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647 }
  for (let i = 0; i < n; i++) { const a = rnd() * 6.283, e = 0.30 + rnd() * 0.80, sp = 1.4 + rnd() * 4.2, t = 0.06 + rnd() * 0.30; v.set(Math.cos(a) * Math.cos(e) * sp, Math.sin(e) * sp - 9.8 * t * 0.5, Math.sin(a) * Math.cos(e) * sp); o.position.set(Math.cos(a) * R0 + v.x * t, Math.max(0.01, v.y * t), Math.sin(a) * R0 + v.z * t); v.y -= 4.9 * t; o.quaternion.setFromUnitVectors(Y, v.clone().normalize()); const r = 0.0035 + rnd() ** 4 * 0.020; o.scale.set(r, r * (1.3 + v.length() * 0.45), r); o.updateMatrix(); im.setMatrixAt(i, o.matrix) }
  im.frustumCulled = false; return im
}

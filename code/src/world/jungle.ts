import * as THREE from 'three'
import { unpack, type Packed } from './pack'
import { HAZE, patch, U } from './env'
import { HALF, near } from './track'
const B = (s: string) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a }
export type Flora = Record<string, Packed & { w: string; t: number }>
export type Tex = Record<'leaf' | 'leafN' | 'litterA' | 'litterN' | 'roadA' | 'roadN' | 'barkA' | 'barkN' | 'rockA' | 'rockN', THREE.Texture>
export const REFLECT = 2 // layer seen by the wet road
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }, ran = (a: number, b: number) => a + (b - a) * rnd()
const noise = (() => { const g = Array.from({ length: 4096 }, () => 0).map((_, i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }), v = (x: number, y: number) => g[(((x % 64) + 64) % 64) + (((y % 64) + 64) % 64) * 64]; return (x: number, y: number) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, w = y - b, s = u * u * (3 - 2 * u), t = w * w * (3 - 2 * w); return (v(a, b) * (1 - s) + v(a + 1, b) * s) * (1 - t) + (v(a, b + 1) * (1 - s) + v(a + 1, b + 1) * s) * t } })()
export const fbm = (x: number, y: number) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 3) * 0.17
/** Open places the camera flies through or looks across: [x, z, radius]. */
export const CLEAR: number[][] = []
export const VALLEY = { x: -118, z: -2, r: 62 }
export function ground(x: number, z: number, d = Math.abs(near(x, z).d)) {
  const k = Math.max(0, d - HALF - 0.5), rise = 1 - Math.exp(-k * 0.16); let h = rise * (0.35 + 1.5 * fbm(x * 0.07, z * 0.07)) + Math.min(1, k * 0.6) * 0.22 * (fbm(x * 0.45, z * 0.45) - 0.4)
  const vx = (x - VALLEY.x) / VALLEY.r, vz = (z - VALLEY.z) / VALLEY.r, v = Math.max(0, 1 - Math.sqrt(vx * vx + vz * vz)), q = Math.min(1, v * 2.2); h = h * (1 - q) + q * (-1.1 - 2.6 * Math.min(1, v * 1.5) + 3.2 * (fbm(x * 0.055 + 3, z * 0.055) - 0.42))
  return h
}
export function makeGround(t: Tex, weak: boolean) {
  const cell = weak ? 1.15 : 0.8, x0 = -190, x1 = 74, z0 = -62, z1 = 128, xs: number[] = [], zs: number[] = []; for (let x = x0; x <= x1; x += x < -70 ? 4 : cell) xs.push(x); for (let z = z0; z <= z1; z += z < -26 || z > 92 ? 3 : cell) zs.push(z)
  const n = xs.length * zs.length, p = new Float32Array(n * 3), r = new Float32Array(n * 2), idx: number[] = []; let hint = -1
  zs.forEach((z, j) => { hint = -1; xs.forEach((x, i) => { const q = near(x, z, -1); hint = q.i; const k = j * xs.length + i, h = ground(x, z, Math.abs(q.d)); p[k * 3] = x; p[k * 3 + 1] = h; p[k * 3 + 2] = z; r[k * 2] = q.d; r[k * 2 + 1] = q.s; if (i && j) { const a = k - xs.length - 1, b = k - xs.length, c = k - 1; idx.push(a, c, b, b, c, k) } }) })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('road', new THREE.BufferAttribute(r, 2)); g.setIndex(idx); g.computeVertexNormals()
  const m = patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), { key: 'ground' + (weak ? 'w' : ''), dapple: 1, vertHead: 'attribute vec2 road;varying vec2 vRoad;', vert: 'vRoad=road;', uniforms: { tLA: { value: t.litterA }, tLN: { value: t.litterN }, tRA: { value: t.roadA }, tRN: { value: t.roadN } },
    fragHead: `varying vec2 vRoad;uniform sampler2D tLA,tLN,tRA,tRN,uRf;uniform vec2 uPx;
vec4 gA;float gWet,gRoad,gMud;vec3 gN;
void groundLook(vec3 p){float d=vRoad.x,ad=abs(d),s=vRoad.y;float n0=texture2D(uNoi,p.xz*.045).r,n1=texture2D(uNoi,p.xz*.21).g,n2=texture2D(uNoi,p.xz*.017+.3).r;float e=ad-${HALF.toFixed(2)}+(n1-.5)*1.5+(n0-.5)*1.6;
 vec3 la=texture2D(tLA,p.xz*.40).rgb,ln=texture2D(tLN,p.xz*.40).rgb;vec3 lb=texture2D(tLA,vec2(p.z,-p.x)*.153+.37).rgb;la=mix(la,lb,.45)*mix(.60,1.12,n0);vec3 ra=texture2D(tRA,p.xz*.30).rgb,rn=texture2D(tRN,p.xz*.30).rgb;
 gRoad=smoothstep(.45,-.35,e+(ln.b-.5)*.9);gMud=smoothstep(1.7,.1,e)*(1.-gRoad);float moss=smoothstep(.52,.66,n2+(n1-.5)*.25)*smoothstep(1.2,3.,e);
 {float vl=smoothstep(-58.,-74.,p.x);vec3 gv=mix(vec3(.060,.085,.022),vec3(.115,.105,.040),smoothstep(.35,.65,texture2D(uNoi,p.xz*.03).r))*mix(.6,1.35,texture2D(uNoi,p.xz*.31).g);gv=mix(gv,vec3(.070,.050,.030),smoothstep(-1.6,-2.5,p.y));la=mix(la,gv,vl*.9);moss*=1.-vl;}vec3 mud=vec3(.052,.036,.022)*mix(.7,1.35,rn.b);vec3 c=mix(la,mud,gMud*.72);c=mix(c,vec3(.045,.075,.020)*mix(.6,1.5,ln.b),moss*.75);
 float w1=sin(s*.21)*.9+sin(s*.083+1.)*.7,sk=0.;for(int i=0;i<4;i++){float o=float(i);float c0=w1*.7+(o<2.?.36:-.36)+(mod(o,2.)<.5?1.:-1.)*.62+sin(s*(.11+o*.03)+o*2.3)*.55;sk+=smoothstep(.115,.055,abs(d-c0))*smoothstep(.36,.62,texture2D(uNoi,vec2(s*.012+o*.31,o*.17)).r);}
 float worn=smoothstep(2.4,.4,ad+(n1-.5)*1.2);vec3 rc=ra*mix(1.12,.78,worn);rc=mix(rc,vec3(.012),min(sk,1.)*.62*(.55+.7*rn.b));rc=mix(rc,mud*1.35,smoothstep(1.5,.1,-e)*.75*smoothstep(.35,.7,n1));
 float lf=smoothstep(.62,.70,texture2D(tLN,p.xz*.33+.2).b)*smoothstep(.50,.72,texture2D(uNoi,p.xz*.09+.6).g+smoothstep(2.6,.3,-e)*.22);rc=mix(rc,texture2D(tLA,p.xz*.33+.2).rgb*.8,lf*.85);
 c=mix(c,rc,gRoad);float pud=smoothstep(.59,.675,texture2D(uNoi,p.xz*.038+.11).r*.82+texture2D(uNoi,p.xz*.012+.7).r*.24+(.5-rn.b)*.02)*gRoad*(1.-lf);gWet=max(pud,gMud*.35*smoothstep(.4,.6,n0));
 vec2 nx=mix(ln.gr*0.,vec2(0.),1.);vec2 lnn=vec2(ln.b*0.+ln.r*2.-1.,ln.g*2.-1.);vec2 rnn=vec2(rn.r*2.-1.,rn.g*2.-1.);nx=mix(lnn*.95,rnn*.55,gRoad)*(1.-pud*.97);gN=vec3(nx.x,0.,-nx.y);
 gA=vec4(c*mix(1.,.52,gWet),mix(mix(.92,.72,gRoad),.045,pud));gA.a=mix(gA.a,.42,gMud*.6);gA.a=mix(gA.a,.80,lf*gRoad);}`,
    color: 'groundLook(vWp);diffuseColor.rgb=gA.rgb;', rough: 'roughnessFactor=gA.a;', normal: 'normal=normalize(normal+(viewMatrix*vec4(gN,0.)).xyz);',
    light: weak ? '' : `{float fr=pow(1.-max(dot(geometryViewDir,geometryNormal),0.),4.)*.85+.05;vec2 su=gl_FragCoord.xy*uPx;su+=gN.xz*.10*(1.-gWet);vec3 rf=texture2D(uRf,su,mix(3.,0.,gWet)).rgb;float has=smoothstep(.0,.02,max(rf.r,max(rf.g,rf.b)));reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,rf*fr,gRoad*mix(.25,1.,gWet)*has);}` })
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.frustumCulled = false; return o
}
type Spec = { n: string; m: 'leaf' | 'bark' | 'rock'; cast?: boolean; also?: string; sway?: number }
const SPEC: Record<string, Spec[]> = { fern: [{ n: 'fern', m: 'leaf' }], fernL: [{ n: 'fernL', m: 'leaf', cast: true }], cycad: [{ n: 'cycad', m: 'leaf', cast: true }], banana: [{ n: 'banana', m: 'leaf', cast: true }], taro: [{ n: 'taro', m: 'leaf', cast: true }], shrub: [{ n: 'shrub', m: 'leaf', cast: true }], grass: [{ n: 'grass', m: 'leaf' }], creep: [{ n: 'creep', m: 'leaf' }], vine: [{ n: 'vine', m: 'leaf' }],
  bigA: [{ n: 'bigA', m: 'bark', cast: true }, { n: 'bigAC', m: 'leaf' }], bigB: [{ n: 'bigB', m: 'bark', cast: true }, { n: 'bigBC', m: 'leaf' }], thin: [{ n: 'thin', m: 'bark', cast: true }, { n: 'thinC', m: 'leaf' }], young: [{ n: 'young', m: 'bark' }, { n: 'youngC', m: 'leaf', cast: true }], palm: [{ n: 'palmT', m: 'bark', cast: true }, { n: 'palmC', m: 'leaf', cast: true }], rockA: [{ n: 'rockA', m: 'rock', cast: true }], rockB: [{ n: 'rockB', m: 'rock', cast: true }], log: [{ n: 'log', m: 'bark', cast: true }] }
type Put = { k: string; x: number; y: number; z: number; r: number; s: number; tx?: number; tz?: number; v?: number }
export class Jungle {
  group = new THREE.Group(); mats: Record<'leaf' | 'bark' | 'rock', THREE.Material>; puts: Put[] = []; geo: Record<string, THREE.BufferGeometry> = {}
  constructor(private f: Flora, t: Tex, private weak: boolean) {
    for (const [k, o] of Object.entries(f)) { const g = unpack(o); g.setAttribute('sway', new THREE.Uint8BufferAttribute(B(o.w), 1, true)); this.geo[k] = g }
    const vary = 'diffuseColor.rgb*=mix(.60,1.04,vIv.y);diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.80,1.,1.10),vec3(1.35,1.08,.62),vIv.z),.62);'
    const leaf = patch(new THREE.MeshStandardMaterial({ map: t.leaf, normalMap: t.leafN, normalScale: new THREE.Vector2(0.8, 0.8), alphaTest: weak ? 0.42 : 0.5, side: THREE.DoubleSide, vertexColors: true, roughness: 0.60, metalness: 0, envMapIntensity: 0.62 }), { inst: true, leaf: 0.72, wind: 0.10, near: true, color: `{vec2 du=max(abs(dFdx(vMapUv)),abs(dFdy(vMapUv)))*2048.;diffuseColor.a*=1.+max(0.,log2(max(du.x,du.y)))*.20;}` + vary })
    leaf.alphaToCoverage = !weak; const obc = leaf.onBeforeCompile; leaf.onBeforeCompile = (s, r) => { obc.call(leaf, s, r); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '')) }
    const nm = (a: string) => `{vec3 bn=${a};normal=normalize(normal+tbnB*vec3(bn.xy*2.-1.,0.)*.9);}`
    const tbn = 'mat3 cot(vec3 N,vec3 p,vec2 uv){vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(uv),d=dFdy(uv);vec3 q=cross(b,N),r=cross(N,a);vec3 T=q*c.x+r*d.x,B=q*c.y+r*d.y;float m=inversesqrt(max(dot(T,T),dot(B,B))+1e-9);return mat3(T*m,B*m,N);}'
    const bark = patch(new THREE.MeshStandardMaterial({ map: t.barkA, vertexColors: true, roughness: 0.9, metalness: 0 }), { key: 'bark', inst: true, uniforms: { tN: { value: t.barkN } }, fragHead: 'uniform sampler2D tN;' + tbn, color: 'diffuseColor.rgb*=mix(.7,1.3,vIv.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.050,.085,.020)*(diffuseColor.g*9.+.35),smoothstep(1.9,.1,vWp.y+(texture2D(uNoi,vWp.xz*.6+vWp.y*.3).r-.5)*2.4)*.75);', normal: 'mat3 tbnB=cot(normal,-vViewPosition,vMapUv);' + nm('texture2D(tN,vMapUv).rgb') })
    const rock = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 }), { key: 'rock', inst: true, uniforms: { tA: { value: t.rockA }, tN: { value: t.rockN } }, fragHead: 'uniform sampler2D tA,tN;' + tbn, color: 'vec3 rw=pow(abs(normalize(cross(dFdx(vWp),dFdy(vWp)))),vec3(4.));rw/=rw.x+rw.y+rw.z;vec3 rc=texture2D(tA,vWp.zy*.5).rgb*rw.x+texture2D(tA,vWp.xz*.5).rgb*rw.y+texture2D(tA,vWp.xy*.5).rgb*rw.z;diffuseColor.rgb*=rc*1.25;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.090,.022)*(.5+rc.g*3.),smoothstep(.45,.95,rw.y+(texture2D(uNoi,vWp.xz*.35).r-.5)*.9)*.85);', normal: 'vec3 rN=texture2D(tN,rw.y>.5?vWp.xz*.5:(rw.x>rw.z?vWp.zy*.5:vWp.xy*.5)).rgb*2.-1.;normal=normalize(normal+(rN.x*normalize(dFdx(vViewPosition))+rN.y*normalize(dFdy(vViewPosition)))*-.35);' })
    this.mats = { leaf, bark, rock }
  }
  put(k: string, x: number, z: number, s = 1, r = rnd() * 6.283, o: Partial<Put> = {}) { this.puts.push({ k, x, z, r, s, y: ground(x, z) - 0.03, ...o }) }
  /** Scatter plants: small ones hug the road, tall ones stand behind, and nothing grows where the camera needs to see. */
  grow(density: number) {
    seed = 7; const free = (x: number, z: number, pad: number) => CLEAR.every(c => (c[0] - x) ** 2 + (c[1] - z) ** 2 > (c[2] + pad) ** 2)
    const wild = (n: number, pick: [string, number][], dmin: number, dmax: number, s0: number, s1: number, pad: number, clump = 0, gap = 0) => { const tot = pick.reduce((a, b) => a + b[1], 0), mine: number[][] = []; let tries = 0, c = 0
      while (c < n * density && tries++ < n * 14) { const x = ran(-78, 68), z = ran(-34, 98), q = Math.abs(near(x, z).d); if (q < dmin || q > dmax) continue; if (clump && fbm(x * 0.12 + dmin, z * 0.12) < clump) continue; if (((x - VALLEY.x) / VALLEY.r) ** 2 + ((z - VALLEY.z) / VALLEY.r) ** 2 < 0.92 || !free(x, z, pad)) continue; if (gap && mine.some(m => (m[0] - x) ** 2 + (m[1] - z) ** 2 < gap * gap)) continue
        let w = rnd() * tot, k = pick[0][0]; for (const [nm, p] of pick) { w -= p; if (w <= 0) { k = nm; break } } const s = ran(s0, s1); this.put(k, x, z, s, undefined, { v: rnd(), tx: ran(-0.08, 0.08), tz: ran(-0.08, 0.08) }); mine.push([x, z]); c++ } }
    wild(46, [['bigA', 1], ['bigB', 1.3]], 6.2, 34, 0.85, 1.25, 1.2, 0, 5.2); wild(74, [['thin', 1]], 5.0, 36, 0.75, 1.3, 0.3, 0, 2.6); wild(40, [['palm', 1]], 5.6, 34, 0.7, 1.25, 0.6, 0, 3.6); wild(90, [['young', 1]], 5.2, 30, 0.8, 1.5, 0.8, 0, 2.4)
    wild(46, [['rockA', 1], ['rockB', 1]], 4.3, 18, 0.25, 1.15, 0.3); wild(17, [['log', 1]], 6.5, 18, 0.7, 1, 1.4, 0, 9)
    wild(330, [['fern', 3], ['fernL', 2.2], ['taro', 1.0], ['shrub', 1.6], ['cycad', 1.0], ['banana', 0.9]], 4.7, 15, 0.75, 1.25, 0.2, 0.30, 0.8); wild(300, [['fernL', 2], ['shrub', 2.2], ['banana', 1.1], ['cycad', 1.2]], 9, 30, 0.9, 1.7, 0.2, 0, 1.2)
    for (let i = 0, c = 0; i < 900 && c < 150 * density; i++) { const x = ran(-150, -66), z = ran(-44, 46), y = ground(x, z); if (y < -2.75 || y > 0.5 || !free(x, z, 0)) continue; const k = rnd(); this.put(k < 0.34 ? 'grass' : k < 0.55 ? 'fernL' : k < 0.72 ? 'cycad' : k < 0.86 ? 'banana' : 'palm', x, z, ran(1.2, 2.2) * (k >= 0.86 ? 0.55 : 1), undefined, { v: rnd() }); c++ }
    wild(520, [['grass', 2.2], ['creep', 1.4], ['fern', 0.6]], 3.6, 9.5, 0.6, 1.25, 0, 0.36)
    for (const p of this.puts) if (p.k === 'log') { p.y = ground(p.x, p.z) + 0.22 * p.s; p.tz = Math.PI / 2 - 0.05 }
    const talls = this.puts.filter(p => ['bigA', 'bigB'].includes(p.k)); for (const p of talls) for (let i = 0; i < 2; i++) if (rnd() < density) { const a = rnd() * 6.283, d = ran(1.6, 3.8) * p.s, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (Math.abs(near(x, z).d) > 3.9 && free(x, z, 0.4)) this.puts.push({ k: 'vine', x, z, y: ran(8.2, 11.5) * p.s, r: rnd() * 6.283, s: ran(0.85, 1.25), v: rnd() }) }
  }
  /** Takes out whatever stands in these circles. */
  thin(c: number[][]) { const big: Record<string, number> = { bigA: 2.2, bigB: 2.2, thin: 1, palm: 1.4, young: 1.2, banana: 0.6, vine: 1.2 }; this.puts = this.puts.filter(p => p.k === 'grass' || p.k === 'creep' || c.every(q => (q[0] - p.x) ** 2 + (q[1] - p.z) ** 2 > (q[2] + (big[p.k] ?? 0.2) * p.s) ** 2)) }
  /** Same plant, same chunk of jungle: one draw call. */
  build() {
    const cells = new Map<string, Put[]>(), C = this.weak ? 58 : 36; for (const p of this.puts) { const k = p.k + '|' + Math.floor((p.x + 200) / C) + '|' + Math.floor((p.z + 200) / C); (cells.get(k) || cells.set(k, []).get(k)!).push(p) }
    const o = new THREE.Object3D(), Yq = new THREE.Quaternion(), Tq = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), e = new THREE.Euler()
    for (const [key, ps] of cells) for (const sp of SPEC[key.split('|')[0]]) {
      const g = this.geo[sp.n].clone(), iv = new Float32Array(ps.length * 4), im = new THREE.InstancedMesh(g, this.mats[sp.m], ps.length)
      ps.forEach((p, i) => { Yq.setFromAxisAngle(Y, p.r); Tq.setFromEuler(e.set(p.tx || 0, 0, p.tz || 0)); o.position.set(p.x, p.y, p.z); o.quaternion.copy(Yq).multiply(Tq); o.scale.setScalar(p.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); const v = p.v ?? 0.5; iv[i * 4] = (i * 0.618) % 1; iv[i * 4 + 1] = v; iv[i * 4 + 2] = (v * 7.3) % 1; iv[i * 4 + 3] = p.s })
      g.setAttribute('ivar', new THREE.InstancedBufferAttribute(iv, 4)); im.castShadow = !!sp.cast && (!this.weak || sp.m !== 'leaf'); im.receiveShadow = sp.m !== 'leaf' || !this.weak; im.computeBoundingSphere(); if (sp.m === 'bark' || sp.n === 'palmC' || sp.n === 'banana') im.layers.enable(REFLECT); this.group.add(im)
    }
    return this.group
  }
}
/** Far walls of trees, made from a picture of the same jungle, so the forest never ends in a gap. */
export function makeWalls(t: THREE.Texture, lines: [number[][], number, number][], weak: boolean) {
  const p: number[] = [], uv: number[] = [], ed: number[] = [], ix: number[] = []; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true
  for (const [pts, sc, row] of lines) { const c = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(q[0], 0, q[1]))), L = c.getLength(), n = Math.max(4, Math.round(L / 5)), P = c.getSpacedPoints(n); P.forEach((q, i) => { const y = ground(q.x, q.z) - 0.5, u = (i / n) * Math.max(1, Math.round(L / (40 * sc))) + row * 0.37, k = p.length / 3, v0 = row ? 0.996 : 0.4965, v1 = row ? 0.503 : 0.003; p.push(q.x, y, q.z, q.x, y + 20 * sc, q.z); uv.push(u, v0, u, v1); const e = Math.min(i, n - i) * (L / n) / 9; ed.push(e, e); if (i < n) ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) }) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('ed', new THREE.Float32BufferAttribute(ed, 1)); g.setIndex(ix)
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, alphaToCoverage: !weak, uniforms: { ...U, map: { value: t } }, vertexShader: 'attribute float ed;varying float vE;varying vec2 vU;varying vec3 vW;void main(){vU=uv;vE=ed;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec2 vU;varying vec3 vW;varying float vE;uniform sampler2D map,uNoi;${HAZE}void main(){vec4 c=texture2D(map,vU);float a=c.a*smoothstep(.30,.42,vE+(texture2D(uNoi,vW.xy*.09+vW.z*.07).r-.5)*.9);${weak ? 'if(a<.45)discard;' : 'a=smoothstep(.45,.45+fwidth(a),a);if(a==0.)discard;'}vec3 rv=vW-cameraPosition;float l=length(rv);rv/=l;float m=max(dot(rv,uSun),0.);vec3 k=pow(c.rgb,vec3(2.2))*(vec3(.62,.74,.62)+uHB*pow(m,3.)*.35);k+=uHB*pow(m,6.)*(1.-smoothstep(.45,1.,c.a))*.8;float h=hazeAmt(cameraPosition,rv,l*1.15);gl_FragColor=vec4(mix(k,hazeCol(rv),h),${weak ? '1.' : 'a'});}` })
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.layers.enable(REFLECT); return o
}

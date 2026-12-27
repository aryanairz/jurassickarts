import * as THREE from 'three'
import { U, makeEnv, makeSky } from './env'
const PV = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
const HF = { type: THREE.HalfFloatType, depthBuffer: false }
export type Shot = { smear?: number; fade?: number; dark?: boolean; focus?: number; blur?: number; expo?: number; rest?: boolean }
/** Draws the jungle, then finishes the picture the way a camera would: light shafts, glare, soft focus, film response. */
export class Engine {
  r: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(35, 1, 0.05, 420); sun = new THREE.DirectionalLight(0xffdca6, 9.5); fill = new THREE.DirectionalLight(0xdfe6d4, 1.25); sky!: THREE.Mesh
  W = 1; H = 1; w = 2; h = 2; samples: number; dpr = 1; rt!: THREE.WebGLRenderTarget; info = [0, 0]; refl: THREE.WebGLRenderTarget | null = null; private rc = new THREE.PerspectiveCamera()
  private a = new THREE.WebGLRenderTarget(4, 4, HF); private b = new THREE.WebGLRenderTarget(4, 4, HF); private g1 = new THREE.WebGLRenderTarget(4, 4, HF); private g2 = new THREE.WebGLRenderTarget(4, 4, HF); private d1 = new THREE.WebGLRenderTarget(4, 4, HF); private d2 = new THREE.WebGLRenderTarget(4, 4, HF)
  private quad: THREE.Mesh; private qs = new THREE.Scene(); private qc = new THREE.Camera(); private m: Record<string, THREE.ShaderMaterial>
  constructor(public weak: boolean, canvas?: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance', canvas }); const r = this.r; r.setPixelRatio(1); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; this.samples = weak ? 0 : 4
    const s = this.scene; s.fog = new THREE.FogExp2(0, 0.001); const S = this.sun; S.castShadow = true; S.shadow.mapSize.setScalar(weak ? 1024 : 2048); S.shadow.bias = -0.0004; S.shadow.normalBias = 0.035; S.shadow.radius = 2; Object.assign(S.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 2, far: 70 }); s.add(S, S.target, this.fill, this.fill.target)
    const mk = (f: string, u: Record<string, unknown>) => new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: 'precision highp float;varying vec2 vUv;' + f, depthTest: false, depthWrite: false, uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])) })
    this.m = {
      bright: mk('uniform sampler2D tD;uniform vec2 px;void main(){vec3 c=(texture2D(tD,vUv+px*vec2(-1.,-1.)).rgb+texture2D(tD,vUv+px*vec2(1.,-1.)).rgb+texture2D(tD,vUv+px*vec2(-1.,1.)).rgb+texture2D(tD,vUv+px).rgb)*.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(min(c*smoothstep(1.3,4.5,l),vec3(9.)),1.);}', { tD: null, px: new THREE.Vector2() }),
      blur: mk('uniform sampler2D tD;uniform vec2 dir;void main(){vec4 c=texture2D(tD,vUv)*.227;c+=(texture2D(tD,vUv+dir*1.385)+texture2D(tD,vUv-dir*1.385))*.316;c+=(texture2D(tD,vUv+dir*3.231)+texture2D(tD,vUv-dir*3.231))*.07;gl_FragColor=c;}', { tD: null, dir: new THREE.Vector2() }),
      mask: mk('uniform sampler2D tD,tZ;uniform vec2 sp;uniform float asp;void main(){float z=texture2D(tZ,vUv).r;vec3 c=texture2D(tD,vUv).rgb;float d=length((vUv-sp)*vec2(asp,1.));gl_FragColor=vec4(min(c,vec3(3.))*step(.99995,z)*(smoothstep(1.1,.0,d)*.8+.2),1.);}', { tD: null, tZ: null, sp: new THREE.Vector2(), asp: 1 }),
      ray: mk('uniform sampler2D tD;uniform vec2 sp;uniform float len,seed;float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}void main(){vec2 d=(sp-vUv)*len/14.;vec2 u=vUv+d*h(vUv+seed);vec3 s=vec3(0.);float w=1.,t=0.;for(int i=0;i<14;i++){s+=texture2D(tD,clamp(u,vec2(.001),vec2(.999))).rgb*w;t+=w;w*=.945;u+=d;}gl_FragColor=vec4(s/t,1.);}', { tD: null, sp: new THREE.Vector2(), len: 0.5, seed: 0 }),
      coc: mk('uniform sampler2D tD,tZ;uniform vec2 px;uniform float foc,blr,near,far;float lin(float z){return near*far/(far-z*(far-near));}void main(){vec3 c=(texture2D(tD,vUv+px*vec2(-1.,-1.)).rgb+texture2D(tD,vUv+px*vec2(1.,-1.)).rgb+texture2D(tD,vUv+px*vec2(-1.,1.)).rgb+texture2D(tD,vUv+px).rgb)*.25;float z=lin(texture2D(tZ,vUv).r);float k=clamp(max((foc*.55-z)/(foc*.45),(z-foc*3.4)/(foc*9.)),0.,1.)*blr;gl_FragColor=vec4(min(c,vec3(12.)),k);}', { tD: null, tZ: null, px: new THREE.Vector2(), foc: 6, blr: 1, near: 0.05, far: 420 }),
      post: mk(`uniform sampler2D tD,tB,tR,tF,tT,tZ;uniform float smear,fade,uT,rayK,dof,ex,tiS,tiY;uniform vec2 res;uniform vec3 haze,tiC;uniform vec4 tiA,tiB;
        float lin(float z){return 21./(420.-z*419.95);}
        float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
        void main(){vec2 uv=vUv,c=uv-.5;float d=length(c);vec3 col;
          if(smear>.01){vec3 a=vec3(0.);float j=h(uv*res)*.9;for(int i=0;i<8;i++)a+=texture2D(tD,uv-c*smear*.16*(float(i)+j)/8.).rgb;col=a/8.;}
          else{vec2 k=c*d*.0035;col=vec3(texture2D(tD,uv+k).r,texture2D(tD,uv).g,texture2D(tD,uv-k).b);}
          vec4 f=texture2D(tF,uv);col=mix(col,f.rgb,smoothstep(.04,.75,f.a)*dof);
          if(tiA.x>.003){vec2 u=(uv-.5-tiA.yz)/tiA.w+.5,ua=u+vec2(tiS,0.),ub=u-vec2(tiS,0.);vec2 tg=texture2D(tT,ua).rg*step(0.,ua.x)*step(ua.x,tiB.z)+texture2D(tT,ub).rg*step(tiB.z,ub.x)*step(ub.x,1.);float t=tg.r,bd=smoothstep(tiY-.20,tiY+.10,uv.y);
            if(tg.g>.004||t>.002||bd>.004){float th=mix(tiB.y,tiB.x,smoothstep(tiB.w*1.25,tiB.w*.8,abs(uv.x-tiB.z))),v=0.;vec2 q=1./res;v=step(th,lin(texture2D(tZ,uv).r))*2.+step(th,lin(texture2D(tZ,uv+q*vec2(.9,.35)).r))+step(th,lin(texture2D(tZ,uv+q*vec2(-.9,-.35)).r))+step(th,lin(texture2D(tZ,uv+q*vec2(-.35,.9)).r))+step(th,lin(texture2D(tZ,uv+q*vec2(.35,-.9)).r));
              float lm=dot(col,vec3(.3,.6,.1));vec3 tc=tiC*(.86+.30*u.y+.16*min(lm,1.6));v*=tiA.x/6.;col*=(1.-bd*v*.30)*(1.-tg.g*v*.40);col=mix(col,tc,t*v);}}
          col+=texture2D(tR,uv).rgb*rayK+texture2D(tB,uv).rgb*.22;
          col=mix(col,haze,fade);col*=ex*(1.-d*d*.55);gl_FragColor=vec4(col,1.);
          #include <tonemapping_fragment>
          vec3 q=gl_FragColor.rgb;float l=dot(q,vec3(.2126,.7152,.0722));q=mix(vec3(l),q,1.14);q=mix(q,q*q*(3.-2.*q),.22);q=mix(q,q*vec3(.90,1.02,.98),smoothstep(.30,.0,l)*.8);gl_FragColor.rgb=clamp(q,0.,1.);
          #include <colorspace_fragment>
          gl_FragColor.rgb+=(h(vUv*res+fract(uT)*91.)-.5)*.020;}`, { tD: null, tB: null, tR: null, tF: null, smear: 0, fade: 0, uT: 0, rayK: 0, dof: 0, ex: 0.62, res: new THREE.Vector2(), haze: new THREE.Color(0.95, 0.86, 0.62), tT: null, tZ: null, tiC: new THREE.Color(1, 1, 1), tiA: new THREE.Vector4(0, 0, 0, 1), tiB: new THREE.Vector4(14, 4, 0.57, 0.1), tiS: 0, tiY: 2 }),
    }
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m.post); this.quad.frustumCulled = false; this.qs.add(this.quad); this.mkRt()
  }
  private mkRt() { this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, samples: this.samples }); this.rt.depthTexture = new THREE.DepthTexture(this.w, this.h); this.rt.depthTexture.type = THREE.UnsignedIntType }
  /** Needs the noise and leaf-shadow textures to be in place first. */
  light() { const s = this.scene; this.sky = makeSky(); s.add(this.sky); s.environment = makeEnv(this.r); s.environmentIntensity = 0.95; if (!this.weak) { this.refl = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); U.uRf.value = this.refl.texture; this.size(this.W, this.H, this.dpr) } }
  size(W: number, H: number, dpr: number) {
    this.W = W; this.H = H; this.dpr = dpr; this.w = Math.max(2, Math.round(W * dpr)); this.h = Math.max(2, Math.round(H * dpr)); const { w, h } = this; this.r.setSize(w, h, false); this.rt.setSize(w, h); const q = (t: THREE.WebGLRenderTarget, k: number) => t.setSize(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k)))
    q(this.a, 4); q(this.b, 4); q(this.g1, 4); q(this.g2, 4); q(this.d1, 2); q(this.d2, 2); if (this.refl) q(this.refl, 2); this.m.post.uniforms.res.value.set(w, h); this.cam.aspect = W / H; this.cam.updateProjectionMatrix(); U.uPx.value.set(1 / w, 1 / h)
  }
  /** Turns off the wet-road mirror; the road then reflects the general light of the clearing instead. */
  dry() { if (!this.refl) return false; this.refl.dispose(); this.refl = null; const k = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); k.needsUpdate = true; U.uRf.value = k; return true }
  drop() { if (this.samples) { this.samples = 0; this.mkRt(); return true } return false }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.qc) }
  /** Keeps the shadow box and the fill light around the thing being looked at. */
  aim(p: THREE.Vector3, half = 13) { const S = this.sun, c = S.shadow.camera, step = (half * 2) / S.shadow.mapSize.x; if (c.right !== half) { c.left = c.bottom = -half; c.right = c.top = half; c.updateProjectionMatrix() } S.target.position.set(Math.round(p.x / step) * step, 0, Math.round(p.z / step) * step); S.position.copy(U.uSun.value).multiplyScalar(36).add(S.target.position); this.fill.target.position.copy(p); this.fill.position.copy(this.cam.position).y += 2.5 }
  private tick = 0
  /** Words standing in the scene: k = how visible, x and y = how far they have slid, s = scale, part = how far the two halves have moved apart. mid and edge are the depths beyond which the words hide behind things, near the animal and elsewhere. */
  words(o: { tex: THREE.Texture | null; k: number; x?: number; y?: number; s?: number; part?: number; mid?: number; edge?: number; cx?: number; hw?: number; low?: number; color?: THREE.Color }) { const u = this.m.post.uniforms; u.tT.value = o.tex; u.tiA.value.set(o.tex ? o.k : 0, o.x ?? 0, o.y ?? 0, o.s ?? 1); u.tiB.value.set(o.mid ?? 14, o.edge ?? 4, o.cx ?? 0.5, o.hw ?? 0.1); u.tiS.value = o.part ?? 0; u.tiY.value = 1 - (o.low ?? 0.3); if (o.color) u.tiC.value = o.color }
  render(o: Shot = {}, actors?: THREE.Layers) {
    const { r, m, scene, cam, rt } = this; const n = this.tick++; r.shadowMap.autoUpdate = false; U.uCam.value.copy(cam.position)
    if (this.refl && actors && (!o.rest || n % 2 === 0)) { // the wet road shows the actors and tree trunks upside down
      const c = this.rc; c.copy(cam, false); c.updateMatrixWorld(); const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'); c.position.y = -cam.position.y; e.x *= -1; e.z *= -1; c.quaternion.setFromEuler(e); c.scale.set(1, 1, 1); c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); c.layers.mask = actors.mask; r.setRenderTarget(this.refl); r.render(scene, c)
    }
    r.shadowMap.autoUpdate = !o.rest || n % 3 === 0; r.setRenderTarget(rt); r.render(scene, cam); this.info = [r.info.render.calls, r.info.render.triangles]
    const D = rt.texture, Z = rt.depthTexture!, w4 = this.a.width, h4 = this.a.height
    const bl = (x: THREE.WebGLRenderTarget, y: THREE.WebGLRenderTarget, s: number) => { m.blur.uniforms.tD.value = x.texture; m.blur.uniforms.dir.value.set(s / x.width, 0); this.pass(m.blur, y); m.blur.uniforms.tD.value = y.texture; m.blur.uniforms.dir.value.set(0, s / x.height); this.pass(m.blur, x) }
    m.bright.uniforms.tD.value = D; m.bright.uniforms.px.value.set(1 / (w4 * 4) * 1.5, 1 / (h4 * 4) * 1.5); this.pass(m.bright, this.a); bl(this.a, this.b, 1); bl(this.a, this.b, 2.4)
    const sp = U.uSun.value.clone().multiplyScalar(100).add(cam.position).project(cam), f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).dot(U.uSun.value), k = Math.max(0, Math.min(1, (f - 0.15) / 0.5)); let ray = 0
    if (k > 0) { const s = new THREE.Vector2(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5); s.x = Math.max(-0.6, Math.min(1.6, s.x)); s.y = Math.max(-0.4, Math.min(1.9, s.y)); m.mask.uniforms.tD.value = D; m.mask.uniforms.tZ.value = Z; m.mask.uniforms.sp.value = s; m.mask.uniforms.asp.value = cam.aspect; this.pass(m.mask, this.g1); m.ray.uniforms.sp.value = s; m.ray.uniforms.tD.value = this.g1.texture; m.ray.uniforms.len.value = 0.85; m.ray.uniforms.seed.value = 0.3; this.pass(m.ray, this.g2); m.ray.uniforms.tD.value = this.g2.texture; m.ray.uniforms.len.value = 0.16; m.ray.uniforms.seed.value = 0.7; this.pass(m.ray, this.g1); bl(this.g1, this.g2, 0.8); ray = 0.38 * k }
    const dof = this.weak ? 0 : (o.blur ?? 0.42); if (dof > 0) { const u = m.coc.uniforms; u.tD.value = D; u.tZ.value = Z; u.px.value.set(0.5 / this.w, 0.5 / this.h); u.foc.value = o.focus ?? 6; this.pass(m.coc, this.d1); bl(this.d1, this.d2, 1); bl(this.d1, this.d2, 1.9) }
    const u = m.post.uniforms; u.tD.value = D; u.tZ.value = Z; u.tB.value = this.a.texture; u.tR.value = this.g1.texture; u.tF.value = this.d1.texture; u.rayK.value = ray; u.dof.value = dof; u.smear.value = o.smear || 0; u.fade.value = o.fade || 0; if (o.dark) u.haze.value.setRGB(0.012, 0.008, 0.005); else u.haze.value.setRGB(0.95, 0.86, 0.62); u.ex.value = o.expo ?? 0.62; u.uT.value = U.uT.value; this.pass(m.post, null)
  }
  dispose() { this.r.dispose(); for (const t of [this.rt, this.a, this.b, this.g1, this.g2, this.d1, this.d2, this.refl]) t?.dispose() }
}

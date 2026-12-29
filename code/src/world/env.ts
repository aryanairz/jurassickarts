import * as THREE from 'three'
/** Everything in the jungle is lit by the same low sun, seen through the same warm mist, under the same moving leaf shadows. */
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
export const U = {
  uT: { value: 0 }, uSun: { value: v3(-0.78, 0.5, -0.38).normalize() },
  uHz: { value: new THREE.Vector4(0.0080, 0.050, 0.92, 8.5) },          // density at the ground, how fast it thins with height, how strongly it glows towards the sun
  uHA: { value: new THREE.Color(0.100, 0.170, 0.125) }, uHB: { value: new THREE.Color(1.66, 1.27, 0.68) },
  uDap: { value: null as THREE.Texture | null }, uNoi: { value: null as THREE.Texture | null }, uDapK: { value: 1 }, uWind: { value: 1 }, uCam: { value: v3(0, 0, 0) }, uRf: { value: null as THREE.Texture | null }, uPx: { value: new THREE.Vector2(1, 1) },
}
export const HAZE = /* glsl */ `
uniform vec4 uHz;uniform vec3 uHA,uHB,uSun;
vec3 hazeCol(vec3 rd){float m=max(dot(rd,uSun),0.);float up=clamp(rd.y*1.6+.35,0.,1.);return uHA*mix(.62,1.25,up)+uHB*(pow(m,2.5)*.30+pow(m,9.)*.62+pow(m,60.)*1.1)*uHz.z;}
float hazeAmt(vec3 ro,vec3 rd,float d){d=max(0.,d-uHz.w);float b=uHz.y,h=uHz.x*exp(-b*max(ro.y,0.)),t=b*rd.y*d;float k=abs(t)>1e-3?(1.-exp(-t))/t:1.;return 1.-exp(-h*d*k);}`
export type Patch = { paint?: boolean; leaf?: number; wind?: number; dapple?: number; inst?: boolean; vert?: string; vertHead?: string; fragHead?: string; color?: string; rough?: string; normal?: string; light?: string; out?: string; uniforms?: Record<string, THREE.IUniform>; key?: string; near?: boolean }
/** Adds the shared mist, leaf shadows and (where asked) painted-vertex colour, wind and light through leaves to a normal three.js material. */
export function patch<T extends THREE.Material>(m: T, o: Patch = {}): T {
  m.customProgramCacheKey = () => 'jk' + JSON.stringify([o.paint, o.leaf, o.wind, o.dapple, o.inst, o.key, o.near])
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, o.uniforms || {})
    const C = THREE.ShaderChunk
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vWp;${o.paint ? 'attribute vec4 pc;attribute vec4 px;varying vec4 vPc;varying vec4 vPx;varying vec3 vOp;' : ''}${o.wind ? 'attribute float sway;' : ''}${o.inst ? 'attribute vec4 ivar;varying vec4 vIv;' : ''}uniform float uT,uWind;${o.vertHead || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
${o.paint ? 'vPc=pc;vPx=px;vOp=position;' : ''}${o.inst ? 'vIv=ivar;' : ''}${o.wind ? `{float ph=${o.inst ? 'ivar.x*40.' : '0.'}+dot(position,vec3(1.3,.7,1.1));float w=sway*uWind*${o.wind.toFixed(3)};transformed+=vec3(sin(uT*1.1+ph),.35*sin(uT*1.7+ph*1.3),cos(uT*.9+ph*.8))*w+vec3(sin(uT*4.3+ph*5.),sin(uT*3.7+ph*4.),0.)*w*.12;}` : ''}${o.vert || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
{vec4 wp=vec4(transformed,1.);
#ifdef USE_BATCHING
wp=batchingMatrix*wp;
#endif
#ifdef USE_INSTANCING
wp=instanceMatrix*wp;
#endif
vWp=(modelMatrix*wp).xyz;}`)
    const dap = o.dapple === 0 ? '' : `directLight.color*=jkDap;`, leaf = o.leaf ? `{vec3 Lt=directLight.direction;float th=pow(max(dot(-geometryViewDir,Lt),0.),3.)*.75+max(dot(-geometryNormal,Lt),0.)*.55;reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*vec3(1.05,1.12,.42)*th*${o.leaf.toFixed(3)};}` : ''
    let L = C.lights_fragment_begin; const at = L.indexOf('getDirectionalLightInfo'), a = L.slice(0, at), b = L.slice(at).replace(/RE_Direct\( directLight, ([^;]*);/, (_, q) => `${dap}RE_Direct( directLight, ${q};${leaf}\n`); L = a + b
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWp;uniform float uT,uDapK,uWind;uniform sampler2D uDap,uNoi;${HAZE}${o.paint ? 'varying vec4 vPc;varying vec4 vPx;varying vec3 vOp;uniform vec3 uTa,uTb;uniform float uGr;' : ''}${o.inst ? 'varying vec4 vIv;' : ''}${o.fragHead || ''}
float jkDapple(vec3 p){vec2 q=p.xz-uSun.xz/uSun.y*p.y;vec2 w=vec2(sin(uT*.23),cos(uT*.19))*.10*uWind;float a=texture2D(uDap,q*.052+w*.05).r,b=texture2D(uDap,q.yx*.131+w*.14+.37).r;return mix(1.,mix(.10,1.18,smoothstep(.30,.62,a*.68+b*.40)),uDapK);}`)
      .replace('#include <lights_fragment_begin>', `float jkDap=jkDapple(vWp);\n` + L + '\n' + (o.light || ''))
      .replace('#include <fog_fragment>', `{vec3 rv=vWp-cameraPosition;float rl=length(rv);rv/=rl;float hz=hazeAmt(cameraPosition,rv,rl);${o.out || ''}gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeCol(rv)${''},hz);}`)
      .replace('#include <tonemapping_fragment>', '').replace('#include <opaque_fragment>', `${o.near ? 'diffuseColor.a*=smoothstep(.12,.5,length(vWp-cameraPosition));' : ''}\n#include <opaque_fragment>`)
    if (o.paint) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `diffuseColor.rgb=pow(max(vPc.rgb,0.),vec3(2.2));${o.key === 'props' ? 'float retro=step(.25,vPx.z);' : 'if(vPx.z>.75)diffuseColor.rgb=uTa*(diffuseColor.r/.875);else if(vPx.z>.25)diffuseColor.rgb=uTb;'}
vec3 gn=abs(normalize(cross(dFdx(vOp),dFdy(vOp))));float g1=dot(vec3(texture2D(uNoi,vOp.yz*2.3).r,texture2D(uNoi,vOp.zx*2.3).r,texture2D(uNoi,vOp.xy*2.3).r),gn/(gn.x+gn.y+gn.z)),g2=dot(vec3(texture2D(uNoi,vOp.yz*11.).g,texture2D(uNoi,vOp.zx*11.).g,texture2D(uNoi,vOp.xy*11.).g),gn/(gn.x+gn.y+gn.z));
float dust=smoothstep(.42,.80,g1*.75+g2*.35+(1.-vPx.x)*.28+smoothstep(.45,.02,vOp.y)*.22)*uGr;float scr=smoothstep(.60,.72,g2)*smoothstep(.45,.65,g1)*uGr;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.118,.080),dust*.55);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35+.02,scr*.35);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vPc.a+(g2-.5)*.22+dust*.35,.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vPx.y*(1.-dust*.7);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vPx.w*vec3(1.,.86,.62)*uGl;' + (o.key === 'props' ? 'totalEmissiveRadiance+=diffuseColor.rgb*retro*1.05;' : '')).replace('uniform float uGr;', 'uniform float uGr,uGl;')
      .replace('#include <aomap_fragment>', 'float ambientOcclusion=vPx.x;reflectedLight.indirectDiffuse*=ambientOcclusion;reflectedLight.indirectSpecular*=mix(ambientOcclusion*ambientOcclusion,1.,.15);')
    if (o.color) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + o.color)
    if (o.rough) sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + o.rough)
    if (o.normal) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + o.normal)
  }
  return m
}
/** The sky and the lit mist, as one big dome, so distant things fade into exactly what is behind them. */
export function makeSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...U }, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 vD;uniform sampler2D uNoi;uniform float uT;${HAZE}void main(){vec3 d=normalize(vD);vec3 c=hazeCol(d);float m=max(dot(d,uSun),0.);vec3 sky=mix(vec3(.62,.70,.66),vec3(.34,.50,.62),smoothstep(.15,.85,d.y));float cl=texture2D(uNoi,d.xz/(d.y+.35)*.16+uT*.0006).r*.6+texture2D(uNoi,d.xz/(d.y+.35)*.41).r*.4;sky=mix(sky,vec3(1.05,1.0,.90),smoothstep(.42,.72,cl)*.75);c=mix(c,sky+uHB*pow(m,7.)*.5,smoothstep(.10,.62,d.y)*.8);c+=vec3(1.,.86,.62)*(smoothstep(.99935,.99975,m)*30.+pow(m,900.)*5.);gl_FragColor=vec4(c,1.);}` })
  const s = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), m); s.frustumCulled = false; s.renderOrder = -10; return s
}
/** Reflections: a rough picture of standing in a jungle clearing, bright above, green around, brown below. */
export function makeEnv(r: THREE.WebGLRenderer) {
  const p = new THREE.PMREMGenerator(r), s = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { ...U }, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vD;uniform sampler2D uNoi;${HAZE}void main(){vec3 d=normalize(vD);float a=atan(d.z,d.x);float n=texture2D(uNoi,vec2(a*.55,d.y*.9)).r,n2=texture2D(uNoi,vec2(a*1.6+.3,d.y*2.6)).g;float m=max(dot(d,uSun),0.);vec3 sky=mix(vec3(.80,.88,.82),vec3(.62,.80,.95),d.y)*1.25+uHB*pow(m,5.)*1.6;float tree=smoothstep(.02,.16,(n-.42)*1.1+.62-d.y*1.05+(n2-.5)*.35);vec3 gr=mix(vec3(.055,.085,.035),vec3(.20,.27,.09),n2)*(.55+.9*pow(m,2.))+uHB*pow(m,8.)*.25;vec3 c=mix(sky,gr,tree);c=mix(c,vec3(.085,.070,.048)*(.6+n2),smoothstep(.05,-.12,d.y));c+=vec3(1.,.86,.62)*pow(m,420.)*38.*(1.-tree*.65);gl_FragColor=vec4(c,1.);}` })
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), m)); const t = p.fromScene(s, 0).texture; p.dispose(); m.dispose(); return t
}

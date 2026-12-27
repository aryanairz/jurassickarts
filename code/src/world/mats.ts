import * as THREE from 'three'
const canvas = (w: number, h: number, f: (c: CanvasRenderingContext2D) => void) => { const k = document.createElement('canvas'); k.width = w; k.height = h; f(k.getContext('2d')!); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t }
/** A wet amber eye. The iris sits at u 0.25, which faces sideways out of the head. */
export function eyeMat(iris = ['#f2b32c', '#c46a12', '#5b2606'], slit = 0.62) {
  const map = canvas(512, 256, c => { c.fillStyle = '#2a120a'; c.fillRect(0, 0, 512, 256)
    for (const x of [128, 384]) { const g = c.createRadialGradient(x, 128, 6, x, 128, 62); g.addColorStop(0, iris[0]); g.addColorStop(0.55, iris[0]); g.addColorStop(0.82, iris[1]); g.addColorStop(1, iris[2]); c.fillStyle = g; c.beginPath(); c.arc(x, 128, 62, 0, 7); c.fill()
      for (let i = 0; i < 190; i++) { const a = Math.random() * 6.283, r0 = 18 + Math.random() * 12, r1 = 34 + Math.random() * 27; c.strokeStyle = Math.random() < 0.5 ? 'rgba(90,34,4,.35)' : 'rgba(255,214,110,.30)'; c.lineWidth = 0.8 + Math.random() * 1.4; c.beginPath(); c.moveTo(x + Math.cos(a) * r0, 128 + Math.sin(a) * r0); c.lineTo(x + Math.cos(a + 0.05) * r1, 128 + Math.sin(a + 0.05) * r1); c.stroke() }
      c.strokeStyle = 'rgba(20,8,2,.8)'; c.lineWidth = 7; c.beginPath(); c.arc(x, 128, 62, 0, 7); c.stroke(); c.fillStyle = '#050302'; c.beginPath(); c.ellipse(x, 128, 25 * slit, 27, 0, 0, 7); c.fill() } })
  return new THREE.MeshPhysicalMaterial({ map, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02, emissive: 0x3a1a04, emissiveMap: map, emissiveIntensity: 0.5 })
}

import * as THREE from 'three'
import { WORD_A, WORD_B } from '../lib/mark'
export type TitleSpot = { cx: number; hw: number; wide: boolean; bottom: number }
/** Paints the two words of the name at the size of the window. The engine then stands them behind the T. rex. */
export class Title {
  c = document.createElement('canvas'); tex = new THREE.CanvasTexture(this.c); spot: TitleSpot = { cx: 0.57, hw: 0.1, wide: true, bottom: 0.4 }
  constructor() { this.tex.colorSpace = THREE.NoColorSpace; this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter }
  /** W, H: window in CSS pixels; k: device pixels per CSS pixel; top: where the header ends */
  draw(W: number, H: number, k: number, top: number) {
    const c = this.c, wide = W / H > 1.05, g = c.getContext('2d')!; c.width = Math.max(2, Math.round(W * k)); c.height = Math.max(2, Math.round(H * k)); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); 
    const word = (w: { d: string }, x: number, y: number, s: number) => { // red: the letters; green: the soft shade they throw on whatever is behind them
      const p = new Path2D(w.d); g.save(); g.globalCompositeOperation = 'lighter'; g.shadowColor = '#0f0'; g.shadowBlur = s * 34 * k; g.shadowOffsetX = c.width * 2; g.shadowOffsetY = s * 7 * k; g.fillStyle = '#000'; g.setTransform(k * s, 0, 0, k * s, x * k - c.width * 2, y * k); g.fillStyle = '#0f0'; g.fill(p, 'evenodd'); g.restore(); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#f00'; g.setTransform(k * s, 0, 0, k * s, x * k, y * k); g.fill(p, 'evenodd') }
    if (wide) { // one line, with the animal's head in the gap
      const m = Math.max(20, W * 0.026), gap = H * 0.172, s = Math.min((W - 2 * m - gap) / (WORD_A.w + WORD_B.w), (H * 0.27) / 100), tot = s * (WORD_A.w + WORD_B.w) + gap, x = (W - tot) / 2, y = top + H * 0.035
      word(WORD_A, x, y, s); word(WORD_B, x + s * WORD_A.w + gap, y + s * 7.4, s); this.spot = { cx: (x + s * WORD_A.w + gap / 2) / W, hw: (gap / 2 + s * 62) / W, wide, bottom: (y + s * 100) / H }
    } else { // first word behind the head, second word below it and in front of everything
      const m = 16, s = (W - 2 * m) / WORD_A.w, y = top + H * 0.012; word(WORD_A, m, y, s); this.spot = { cx: 0.5, hw: 0.36, wide, bottom: (y + s * 100) / H }
    }
    g.setTransform(1, 0, 0, 1, 0, 0); this.tex.dispose(); this.tex.needsUpdate = true; return this.spot
  }
}

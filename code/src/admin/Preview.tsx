import { useEffect, useRef, useState } from 'react'
const SIZE = { computer: [1280, 800], phone: [390, 780] } as const
/** The real site with the unpublished changes in it. Each change loads in a second frame behind the first, and they swap when it is ready, so the preview never goes blank or loses its place. */
export function Preview({ hash, stamp }: { hash: string; stamp: string }) {
  const box = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), live = useRef<HTMLIFrameElement | null>(null), [kind, setKind] = useState<keyof typeof SIZE>(() => (innerWidth < 620 ? 'phone' : 'computer')), [room, setRoom] = useState([0, 0]), last = useRef(hash)
  useEffect(() => { const o = new ResizeObserver(([e]) => setRoom([e.contentRect.width, e.contentRect.height])); o.observe(box.current!); return () => o.disconnect() }, [])
  useEffect(() => {
    let stop = false, next: HTMLIFrameElement | null = null
    const t = setTimeout(() => {
      const f = (next = document.createElement('iframe')); f.title = 'Preview of the site'; f.src = `index.html?preview&${Date.now()}#${hash}`; f.style.visibility = 'hidden'
      f.onload = () => { let n = 0; const ready = () => {
        if (stop) return; const d = f.contentDocument, root = d?.getElementById('root'); if (!root?.childElementCount && n++ < 100) { setTimeout(ready, 50); return }
        const s = d!.createElement('style'); s.textContent = '*{animation:none!important}'; d!.head.append(s)
        const y = last.current === hash ? live.current?.contentWindow?.scrollY ?? 0 : 0; last.current = hash
        requestAnimationFrame(() => { f.contentWindow?.scrollTo(0, y); f.style.visibility = ''; live.current?.remove(); live.current = f; next = null })
      }; ready() }
      stage.current!.append(f)
    }, live.current ? 350 : 0)
    return () => { stop = true; clearTimeout(t); next?.remove() }
  }, [hash, stamp])
  const [w, h] = SIZE[kind], k = Math.min(1, room[0] / w || 1), tall = kind === 'phone' ? Math.min(h, room[1] / k) : room[1] / k
  return <section className="preview" aria-label="Preview"><header><h2>Preview</h2><span className="seg">{(['computer', 'phone'] as const).map(x => <button key={x} type="button" aria-pressed={kind === x} onClick={() => setKind(x)}>{x === 'computer' ? 'Computer' : 'Phone'}</button>)}</span></header>
    <div ref={box} className="frame"><div ref={stage} style={{ width: w, height: tall, transform: `scale(${k})`, marginInline: k < 1 ? 0 : 'auto' }} /></div><p className="hint">Pictures stand in for the 3D scenes here.</p></section>
}

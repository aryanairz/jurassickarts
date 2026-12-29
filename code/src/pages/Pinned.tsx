import { useEffect, useRef, useState, type ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { calm, world } from '../world/store'
import { cx } from '../ui/kit'
gsap.registerPlugin(ScrollTrigger)
type Props = { /** the first place in the 3D world; the stops are the places right after it */ from: number; title: string; stops: ReactNode[]; words?: boolean; /** dark shade behind the words on wide screens: from the first stop, or only from the second */ shadeAll?: boolean; children: (stop: number, go: (k: number) => void) => ReactNode }
/** A page you scroll through while the 3D view stays put behind it. The words scroll by like on any page, and the camera travels from stop to stop along with them. */
export function Pinned({ from, title, stops, words, shadeAll, children }: Props) {
  const root = useRef<HTMLDivElement>(null), track = useRef<HTMLDivElement>(null), N = stops.length - 1, [i, setI] = useState(0)
  useEffect(() => {
    world.show = true; world.off = null; world.bar = -1; world.words = !!words; world.cut = true
    const put = (progress: number) => { const f = progress * N, k = Math.round(f); world.tp = from + f; if (track.current) track.current.style.transform = `translate3d(0,${-f * 100}%,0)`; if (world.stage !== from + k) { world.stage = from + k; world.emit() } setI(k) }
    const st = ScrollTrigger.create({ trigger: root.current, start: 'top top', end: 'bottom bottom', snap: calm ? undefined : { snapTo: 1 / N, duration: { min: 0.4, max: 1.2 }, delay: 0.08, ease: 'power2.inOut' }, onUpdate: s => put(s.progress) })
    put(st.progress); world.emit(); return () => { st.kill(); world.words = false }
  }, [])
  // the next stop is a ride; anything further away is a straight jump, so nothing rushes past
  const go = (k: number) => { const el = root.current!, far = Math.abs(k - i) > 1; if (far) world.cut = true; window.scrollTo({ top: el.offsetTop + (k / N) * (el.offsetHeight - innerHeight), behavior: calm || far ? 'instant' as ScrollBehavior : 'smooth' }) }
  return (
    <div ref={root} data-pin className="relative" style={{ height: `${100 + N * 130}svh` }}><h1 className="sr-only">{title}</h1>
      <div className="pointer-events-none sticky top-0 h-[100svh] overflow-clip">
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(12_16_8/.84),rgb(12_16_8/.52)_38%,rgb(12_16_8/.20)_58%,transparent_74%)] sm:bg-[linear-gradient(to_top,rgb(12_16_8/.74),rgb(12_16_8/.20)_34%,transparent_56%)]" /><div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(12_16_8/.5),transparent_46%)] transition-opacity duration-500 max-sm:hidden" style={{ opacity: i === 0 && !shadeAll ? 0 : 1 }} /><div className="absolute inset-x-0 top-0 h-[150px] bg-[linear-gradient(to_bottom,rgb(12_16_8/.6),transparent)]" />
        <div className="absolute inset-x-0 bottom-0 top-[72px] overflow-clip low:top-14"><div ref={track} className="h-full will-change-transform">
          {stops.map((s, k) => <div key={k} inert={k !== i} className={cx('flex h-full flex-col items-start justify-end px-[var(--g)] pb-[116px] sm:pb-10 sm:pr-[230px] low:pb-5 low:pr-[152px]')}>{s}</div>)}
        </div></div>
        {children(i, go)}
      </div>
    </div>
  )
}

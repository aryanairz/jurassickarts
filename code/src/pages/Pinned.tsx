import { useEffect, useRef, useState, type ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { world } from '../world/store'
import { cx } from '../ui/kit'
gsap.registerPlugin(ScrollTrigger)
type Props = { /** where in the 3D world each stop is */ at: number[]; /** how far you scroll from each stop to the next, in screen heights; longer where the camera has further to go */ legs?: number[]; title: string; stops: ReactNode[]; words?: boolean; /** dark shade behind the words on wide screens: from the first stop, or only from the second */ shadeAll?: boolean; children: (stop: number, go: (k: number) => void) => ReactNode }
/** A page you scroll through while the 3D view stays put behind it. The words scroll by like on any page, and the camera travels from stop to stop along with them. Only the visitor scrolls: nothing here moves the page by itself. */
export function Pinned({ at, legs = at.slice(1).map(() => 1.6), title, stops, words, shadeAll, children }: Props) {
  const root = useRef<HTMLDivElement>(null), track = useRef<HTMLDivElement>(null), N = stops.length - 1, [i, setI] = useState(0), sum = (k: number) => legs.slice(0, k).reduce((a, b) => a + b, 0), all = sum(N)
  useEffect(() => {
    world.show = true; world.off = null; world.bar = -1; world.words = !!words; world.cut = true
    const put = (progress: number) => { let j = 0; while (j < N - 1 && progress * all >= sum(j + 1)) j++; const f = j + (progress * all - sum(j)) / legs[j], k = Math.round(f), tp = at[j] + (at[j + 1] - at[j]) * (f - j); if (Math.abs(tp - world.tp) > 0.7) world.cut = true; /* a click on the map, not a scroll */ world.tp = tp; if (track.current) track.current.style.transform = `translate3d(0,${-f * 100}%,0)`; const stage = Math.round(at[k]); if (world.stage !== stage) { world.stage = stage; world.emit() } setI(k) }
    const st = ScrollTrigger.create({ trigger: root.current, start: 'top top', end: 'bottom bottom', onUpdate: s => put(s.progress) })
    put(st.progress); world.emit(); return () => { st.kill(); world.words = false }
  }, [])
  // the map and the kart names go straight to a stop
  const go = (k: number) => { const el = root.current!; window.scrollTo({ top: el.offsetTop + (sum(k) / all) * (el.offsetHeight - innerHeight), behavior: 'instant' as ScrollBehavior }) }
  return (
    <div ref={root} data-pin className="relative" style={{ height: `${100 + all * 100}svh` }}><h1 className="sr-only">{title}</h1>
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

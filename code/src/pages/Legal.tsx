import { useEffect } from 'react'
import { LEGAL } from '../legal'
import { world } from '../world/store'
import { H2 } from './parts'
/** A plain text page with no 3D behind it. The words live in legal.ts. */
function Legal({ id }: { id: keyof typeof LEGAL }) {
  const { title, sections } = LEGAL[id]
  useEffect(() => { world.show = false; return () => { world.show = true } }, [])
  return (
    <section data-solid className="solid min-h-[70svh]"><div className="wide pb-16 pt-[clamp(120px,12vw,180px)] low:pt-[84px]">
      <H2 as="h1" lines={[title]} className="!text-[clamp(48px,6vw,96px)]" />
      {sections.length > 0 && <div className="mt-10 grid max-w-[68ch] gap-9 text-[18px]">{sections.map(s => <section key={s.heading}><h2 className="!font-sans !text-[24px] !font-[700] !leading-[1.25] !tracking-normal" style={{ fontStretch: '100%' }}>{s.heading}</h2>{s.text.map((p, i) => <p key={i} className="mt-3">{p}</p>)}</section>)}</div>}
    </div></section>
  )
}
export const Privacy = () => <Legal id="privacy" />
export const Terms = () => <Legal id="terms" />

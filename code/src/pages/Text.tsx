import { useEffect } from 'react'
import { C } from '../data'
import { world } from '../world/store'
import { H2, Sections } from './parts'
/** A plain page with no 3D behind it: Privacy, Terms of service, and any page someone added. */
export default function Text({ id }: { id: string }) {
  const { title, link, blocks } = id === 'privacy' || id === 'terms' ? C[id] : { link: '', ...C.pages.find(p => p.slug === id)! }
  useEffect(() => { world.show = false; return () => { world.show = true } }, [])
  return (
    <section data-solid className="solid min-h-[70svh]"><div className="wide pb-16 pt-[clamp(120px,12vw,180px)] low:pt-[84px]">
      <H2 as="h1" lines={[title]} className="!text-[clamp(48px,6vw,96px)]" />
      {link && <p className="mt-8"><a className="btn" href={link}>Read it here</a></p>}
      {blocks.length > 0 && <div className="mt-12 grid gap-y-14"><Sections list={blocks} /></div>}
    </div></section>
  )
}

import { useEffect, useState } from 'react'
import { C } from '../data'
/** Pages with a 3D scene, then plain text pages, then the pages someone added. */
export type Page = 'home' | 'race' | 'rides' | 'games' | 'parties' | 'visit' | 'privacy' | 'terms' | (string & {})
const SCENES = ['home', 'race', 'rides', 'games', 'parties', 'visit'], TEXT = ['privacy', 'terms', ...C.pages.map(p => p.slug)]
/** Plain text pages, which need no 3D. */
export const isText = (p: Page) => !SCENES.includes(p)
const read = (): Page => { const h = location.hash.slice(1).split('/')[0]; return SCENES.includes(h) || TEXT.includes(h) ? h : 'home' }
/** Each page lives at a plain #name, so links and the back button work. #games/mercedes is the games page, opened at Mercedes. */
export function usePage() {
  const [page, setPage] = useState<Page>(read)
  useEffect(() => { let was = read(); const on = () => { const p = read(); if (p === was) return; was = p; setPage(p); window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }) }; addEventListener('hashchange', on); return () => removeEventListener('hashchange', on) }, [])
  return page
}
export const visit = (p: Page) => { if (location.hash === '#' + p) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); else location.hash = p }

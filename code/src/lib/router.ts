import { useEffect, useState } from 'react'
export const PAGES = ['home', 'race', 'rides', 'games', 'parties', 'visit', 'privacy', 'terms'] as const
export type Page = (typeof PAGES)[number]
/** Plain text pages, which need no 3D. */
export const isText = (p: Page) => p === 'privacy' || p === 'terms'
const read = (): Page => { const h = location.hash.slice(1).split('/')[0]; return (PAGES as readonly string[]).includes(h) ? (h as Page) : 'home' }
/** Each page lives at a plain #name, so links and the back button work. #games/mercedes is the games page, opened at Mercedes. */
export function usePage() {
  const [page, setPage] = useState<Page>(read)
  useEffect(() => { let was = read(); const on = () => { const p = read(); if (p === was) return; was = p; setPage(p); window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }) }; addEventListener('hashchange', on); return () => removeEventListener('hashchange', on) }, [])
  return page
}
export const visit = (p: Page) => { if (location.hash === '#' + p) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); else location.hash = p }

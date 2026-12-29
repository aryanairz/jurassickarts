import { useEffect, useState } from 'react'
export const PAGES = ['home', 'race', 'rides', 'parties', 'visit'] as const
export type Page = (typeof PAGES)[number]
const read = (): Page => { const h = location.hash.replace('#', ''); return (PAGES as readonly string[]).includes(h) ? (h as Page) : 'home' }
/** Each page lives at a plain #name, so links and the back button work. */
export function usePage() {
  const [page, setPage] = useState<Page>(read)
  useEffect(() => { const on = () => { setPage(read()); window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }) }; addEventListener('hashchange', on); return () => removeEventListener('hashchange', on) }, [])
  return page
}
export const visit = (p: Page) => { if (location.hash === '#' + p) window.scrollTo({ top: 0, behavior: 'smooth' }); else location.hash = p }

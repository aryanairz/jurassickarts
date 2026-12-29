import { DRAFT, type Content, type Fact } from './content'
import { shape } from './lib/file'
/** True inside the admin page's preview: it shows the unpublished draft, with pictures instead of 3D so it opens at once. */
export const preview = /[?&]preview\b/.test(location.search)
async function load(): Promise<Content> {
  if (preview) { const d = localStorage.getItem(DRAFT); if (d) return JSON.parse(d).content }
  for (let i = 0; ; i++) try { return (await shape('data/content.json', undefined, 'no-cache')) as Content } catch (e) { if (i === 2) { document.getElementById('root')!.textContent = 'This page could not load. Please refresh it.'; throw e } await new Promise(r => setTimeout(r, 600)) }
}
/** Everything the site says. It is loaded once, before anything is drawn. */
export const C = await load()
export const SITE = C.site, PHONE = SITE.phone, EMAIL = SITE.email, PRICES = C.prices, PLACES = C.places
const digits = PHONE.replace(/\D/g, ''), TEL = 'tel:+' + (digits.length === 10 ? '1' + digits : digits)
/** Turns a link from the content file into an address. */
export const go = (to: string) => ({ book: SITE.book, waiver: SITE.waiver, loyalty: SITE.loyalty, phone: TEL, email: 'mailto:' + EMAIL, '#privacy': C.privacy.link, '#terms': C.terms.link })[to] ?? to
/** The prices shown in a block of facts. */
export const pricesOf = (f: Fact) => (f.racePrices ? PRICES : f.prices) ?? []
/** The scenes at the top of the Games page: the name, and which moment of the 3D world shows it. */
export const ACTS = C.games.scenes.filter(s => s.show !== false).map(s => [s.name, s.scene] as const)
/** The part of the address that opens the Games page at this location. */
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

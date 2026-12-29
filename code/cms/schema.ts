import { NAMED } from '../src/content.ts'
/** What can be edited, in the words the admin page uses. The forms are drawn from this, and the server checks every save against it. */
type Base = { key: string; label: string; hint?: string }
export type Field = Base & (
  | { kind: 'text' | 'area'; max: number; need?: boolean }
  | { kind: 'link' | 'image' | 'hours' | 'slug' | 'keep' | 'toggle' }
  | { kind: 'url'; need?: boolean }
  | { kind: 'number'; min: number; max: number }
  | { kind: 'lines'; item: string }
  | { kind: 'group'; fields: Field[] }
  | { kind: 'list'; item: string; title: string; fields: Field[]; blank?: Record<string, unknown>; min?: number; max?: number; fixed?: boolean })
export type Section = { id: string; name: string; group: string; hash: string; path: string[]; fields: Field[]; intro?: string }
const text = (key: string, label: string, o: { max?: number; hint?: string; need?: boolean } = {}): Field => ({ kind: 'text', key, label, max: 80, ...o })
const area = (key: string, label: string, o: { max?: number; hint?: string; need?: boolean } = {}): Field => ({ kind: 'area', key, label, max: 300, ...o })
const link = (key: string, label: string, hint?: string): Field => ({ kind: 'link', key, label, hint })
const PRICES: Field = { kind: 'list', key: 'prices', label: 'Prices', item: 'price', title: 'name', max: 20, fields: [text('name', 'What it is', { need: true, max: 60 }), text('price', 'Price', { need: true, max: 20 })] }
const fact = (extra: Field[] = []): Field[] => [text('name', 'Name', { need: true }), text('text', 'Small line under the name'), { kind: 'lines', key: 'lines', label: 'Facts', item: 'fact', hint: 'One short fact per line.' }, ...extra, PRICES, link('link', 'Link under the facts')]
const FACTS = (key: string, label: string, item: string, extra?: Field[]): Field => ({ kind: 'list', key, label, item, title: 'name', max: 40, fields: fact(extra) })
const BLOCKS = (key: string, label: string, hint?: string): Field => ({ kind: 'list', key, label, hint, item: 'section', title: 'heading', max: 40, fields: [text('heading', 'Heading'), area('text', 'Text', { max: 20000, hint: 'Leave an empty line to start a new paragraph.' }), { kind: 'image', key: 'image', label: 'Picture' }, text('alt', 'What the picture shows', { max: 160, hint: 'Read out to people who cannot see it.' }), link('button', 'Button')] })
const EXTRA = BLOCKS('extra', 'Extra sections', 'Shown at the bottom of this page. Use them for news, photos or anything else.')
const DETAILS: Field = { kind: 'group', key: 'details', label: 'Details', fields: [text('title', 'Heading', { need: true }), text('bothTitle', 'Heading for what applies everywhere', { need: true }), FACTS('both', 'Applies everywhere', 'block'), { kind: 'list', key: 'groups', label: 'Panels for each location', item: 'panel', title: 'name', max: 8, fields: [text('name', 'Name', { need: true }), FACTS('list', 'Blocks', 'block')] }] }
const NOTE: Field = { kind: 'group', key: 'note', label: 'Line under the list', fields: [area('text', 'Text'), link('link', 'Link at the end')] }
const day = (open: string) => ({ open, close: '20:00', closed: false })
const BUTTONS = (key: string, label: string, item: string, o: object = {}): Field => ({ kind: 'list', key, label, item, title: 'label', max: 12, fields: [text('label', 'Words', { need: true, max: 40 }), link('', 'Goes to')], ...o } as Field)
const MENU = { race: 'Racing', parties: 'Parties', rides: 'Karts', games: 'Games', visit: 'Locations' }
const PAGE = [text('title', 'Page title', { need: true, max: 60 }), BLOCKS('blocks', 'Sections')]
const LEGAL: Field[] = [PAGE[0], { kind: 'url', key: 'link', label: 'Link to another website', hint: 'If this page is already written somewhere else, paste its address. Links to it then go straight there.' }, PAGE[1]]
export const SECTIONS: Section[] = [
  { id: 'home', name: 'Home', group: 'Pages', hash: 'home', path: ['home'], intro: 'Each part here fills one screen, so keep the words short.', fields: [text('tagline', 'Line under the name', { need: true, max: 40 }), area('intro', 'Short description', { max: 160 }), link('button', 'Second button'), text('pricesTitle', 'Prices: heading', { need: true, max: 32 }), text('pricesText', 'Prices: small line'), text('placesTitle', 'Locations: heading', { need: true, max: 32, hint: 'Change this when you add or remove a location.' }), text('lastTitle', 'Last screen: heading', { need: true, max: 32 }), area('lastText', 'Last screen: text', { max: 160 }), BUTTONS('lastButtons', 'Last screen: buttons', 'button', { max: 4 }), EXTRA] },
  { id: 'race', name: 'Racing', group: 'Pages', hash: 'race', path: ['race'], fields: [text('title', 'Page title', { need: true, max: 32 }), area('text', 'Short description', { max: 200 }), DETAILS, EXTRA] },
  { id: 'parties', name: 'Parties', group: 'Pages', hash: 'parties', path: ['parties'], fields: [text('title', 'Page title', { need: true, max: 32 }), area('text', 'Short description', { max: 200 }), text('bookLabel', 'Booking button', { need: true, max: 30 }), DETAILS, NOTE, EXTRA] },
  { id: 'karts', name: 'Karts', group: 'Pages', hash: 'rides', path: ['karts'], intro: 'Each kart is a 3D model, so new karts need a new model. The words can all be changed.', fields: [{ kind: 'list', key: 'list', label: 'Karts', item: 'kart', title: 'name', fixed: true, fields: [text('name', 'Name', { need: true, max: 24 }), area('text', 'Description', { need: true, max: 160 }), { kind: 'number', key: 'max', label: 'Max weight (lb)', min: 1, max: 2000 }] }, EXTRA] },
  { id: 'games', name: 'Games', group: 'Pages', hash: 'games', path: ['games'], intro: 'The games and prices at each location are under Locations.', fields: [text('title', 'Page title', { need: true, max: 32 }), { kind: 'list', key: 'scenes', label: 'Moving scenes at the top', item: 'scene', title: 'name', fixed: true, fields: [text('name', 'Name', { need: true, max: 40 }), { kind: 'toggle', key: 'show', label: 'Show this scene' }, { kind: 'keep', key: 'scene', label: '' }] }, NOTE, EXTRA] },
  { id: 'places', name: 'Locations', group: 'Pages', hash: 'visit', path: [], fields: [
    { kind: 'list', key: 'places', label: 'Locations', item: 'location', title: 'city', min: 1, max: 4, blank: { address: [], hours: [day('11:00'), ...Array.from({ length: 6 }, () => day('10:00'))], games: [] }, fields: [text('city', 'City', { need: true, max: 24 }), text('name', 'Mall or building', { need: true }), { kind: 'lines', key: 'address', label: 'Address', item: 'line', hint: 'Write it the way it should show, on two lines.' }, { kind: 'url', key: 'map', label: 'Directions link', hint: 'Paste the address of its Google Maps page.', need: true }, { kind: 'hours', key: 'hours', label: 'Opening hours' }, area('short', 'What is there, in one sentence', { max: 110, hint: 'Shown on the Home page.' }), FACTS('games', 'Games and prices', 'game', [{ kind: 'toggle', key: 'racePrices', label: 'Show the race prices here' }])] },
    { kind: 'group', key: 'visit', label: 'Under the hours', fields: [area('note', 'Note'), EXTRA] }] },
  { id: 'popup', name: 'Popup', group: 'Everywhere', hash: 'home', path: ['popup'], intro: 'A small box for news, like hiring. Each visitor sees it until they close it or press the button, and never again after that. It does not show on Racing, Parties or Locations, so it never covers booking, addresses or hours.', fields: [{ kind: 'toggle', key: 'show', label: 'Show the popup' }, text('title', 'Heading', { max: 28 }), area('text', 'Text', { max: 120 }), link('button', 'Button')] },
  { id: 'prices', name: 'Race prices', group: 'Everywhere', hash: 'race', path: [], intro: 'Shown on Home, Racing and Games. If a price changes, also check the words on Home that mention it.', fields: [{ ...PRICES, label: 'Race prices', min: 1, max: 5 } as Field] },
  { id: 'site', name: 'Contact and links', group: 'Everywhere', hash: 'home', path: ['site'], fields: [text('phone', 'Phone', { need: true, max: 24 }), text('email', 'Email', { need: true }), { kind: 'url', key: 'book', label: 'Booking page', need: true }, text('bookLabel', 'Booking button', { need: true, max: 24 }), { kind: 'url', key: 'waiver', label: 'Waiver page', need: true }, { kind: 'url', key: 'loyalty', label: 'Loyalty rewards page', need: true }, BUTTONS('socials', 'Social media', 'link'), BUTTONS('footer', 'Links at the bottom of the site', 'link'), text('smallPrint', 'Small print at the very bottom', { max: 200 })] },
  { id: 'menu', name: 'Menu names', group: 'Everywhere', hash: 'home', path: ['menu'], fields: Object.entries(MENU).map(([k, v]) => text(k, v, { need: true, max: 16 })) },
  { id: 'pages', name: 'Added pages', group: 'Pages', hash: 'home', path: [], fields: [{ kind: 'list', key: 'pages', label: 'Your pages', item: 'page', title: 'title', max: 20, blank: { blocks: [], inMenu: false }, fields: [PAGE[0], { kind: 'slug', key: 'slug', label: 'Web address' }, { kind: 'toggle', key: 'inMenu', label: 'Show in the top menu', hint: 'Otherwise it is linked at the bottom of the site. The menu has room for one or two more.' }, PAGE[1]] }] },
  { id: 'privacy', name: 'Privacy', group: 'Pages', hash: 'privacy', path: ['privacy'], fields: LEGAL },
  { id: 'terms', name: 'Terms of service', group: 'Pages', hash: 'terms', path: ['terms'], fields: LEGAL },
]
export const TAKEN = ['home', 'race', 'rides', 'games', 'parties', 'visit', 'privacy', 'terms', 'admin', 'data', 'img', 'tex', 'assets', 'uploads']
export const toSlug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)
const okUrl = (s: string) => { try { return /^https?:$/.test(new URL(s).protocol) } catch { return false } }
export const okLink = (s: string) => (NAMED as readonly string[]).includes(s) || /^#[a-z0-9][a-z0-9/-]*$/.test(s) || /^(mailto|tel):[^\s]+$/.test(s) || okUrl(s)
export type Problem = { path: string; message: string }
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/, str = (v: unknown) => (typeof v === 'string' ? v : ''), obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}) as Record<string, unknown>
/** Rebuilds a value from the rules, so nothing unknown gets through, and lists what is wrong with it. */
function clean(f: Field, v: unknown, path: string, bad: Problem[]): unknown {
  const no = (message: string, p = path) => { bad.push({ path: p, message }) }
  switch (f.kind) {
    case 'text': case 'area': { const s = str(v).replace(/\r/g, '').trim(); if (f.need && !s) no('This cannot be empty.'); if (s.length > f.max) no(`Too long: ${s.length} of ${f.max} characters.`); return s || (f.need ? '' : undefined) }
    case 'url': { const s = str(v).trim(); if (!s ? f.need : !okUrl(s)) no('This needs a full web address, starting with https://'); return s || undefined }
    case 'link': { const o = obj(v), to = str(o.to).trim(), label = str(o.label).trim(); if (!to && !label) return undefined; if (!to) no('Choose where this goes.'); else if (!okLink(to)) no('This needs a full web address, starting with https://'); else if (!label && to !== 'phone' && to !== 'email') no('Add the words to show.'); if (label.length > 60) no('Those words are too long.'); return { label, to } }
    case 'image': { const s = str(v); if (s && !/^uploads\/[a-z0-9]+\.(webp|jpg|png)$/.test(s)) { no('Upload this picture again.'); return undefined } return s || undefined }
    case 'toggle': return v === true
    case 'keep': return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 100 ? v : (no('This entry is broken. Reload the page.'), 0)
    case 'number': { const n = Number(v); if (!Number.isFinite(n) || n < f.min || n > f.max) no(`Enter a number from ${f.min} to ${f.max}.`); return Number.isFinite(n) ? n : f.min }
    case 'slug': return toSlug(str(v))
    case 'lines': return (Array.isArray(v) ? v : []).slice(0, 60).map(x => str(x).trim()).filter(Boolean).map((s, i) => { if (s.length > 160) no(`Line ${i + 1} is too long.`); return s })
    case 'hours': return Array.from({ length: 7 }, (_, i) => { const d = obj(Array.isArray(v) ? v[i] : 0), open = str(d.open), close = str(d.close), closed = d.closed === true; if (!closed && !(TIME.test(open) && TIME.test(close))) no('Every open day needs an opening and a closing time.'); else if (!closed && close !== '00:00' && close <= open) no('Closing time has to be after opening time.'); return { open: TIME.test(open) ? open : '10:00', close: TIME.test(close) ? close : '20:00', closed } })
    case 'group': return fields(f.fields, v, path, bad)
    case 'list': { const a = Array.isArray(v) ? v : []; if (f.min && a.length < f.min) no(`Keep at least ${f.min}.`); if (f.max && a.length > f.max) no(`There is room for ${f.max} at most.`); return a.slice(0, 200).map((x, i) => fields(f.fields, x, path + '.' + i, bad)) }
  }
}
/** A field with an empty key shares its parent's object: a label and where it goes sit side by side in the file. */
function fields(list: Field[], v: unknown, path: string, bad: Problem[]) {
  const o = obj(v), out: Record<string, unknown> = {}
  for (const f of list) { if (f.key === '') { const to = str(o.to).trim(); if (!to || !okLink(to)) bad.push({ path: path + '.to', message: 'Choose where this goes.' }); out.to = to; continue } const x = clean(f, o[f.key], path + '.' + f.key, bad); if (x !== undefined && !(f.kind === 'toggle' && f.key === 'racePrices' && !x) && !(f.kind === 'lines' && f.key === 'lines' && !(x as []).length) && !(f.kind === 'list' && f.key === 'prices' && !(x as []).length && path)) out[f.key] = x }
  return out
}
export function check(v: unknown): { content: any; problems: Problem[] } {
  const c = obj(v), content: Record<string, any> = {}, problems: Problem[] = []
  for (const s of SECTIONS) { const at = s.path[0]; if (at) content[at] = fields(s.fields, c[at], at, problems); else Object.assign(content, Object.fromEntries(Object.entries(fields(s.fields, c, '', problems)))) }
  for (const p of problems) p.path = p.path.replace(/^\./, '')
  const seen = new Set<string>(); (content.pages ?? []).forEach((p: any, i: number) => { p.slug ||= toSlug(p.title); if (!p.slug || TAKEN.includes(p.slug) || seen.has(p.slug)) problems.push({ path: `pages.${i}.slug`, message: 'Pick a different web address. This one is empty or already used.' }); seen.add(p.slug) })
  const cities = new Set<string>(); (content.places ?? []).forEach((p: any, i: number) => { const s = toSlug(p.city); if (cities.has(s)) problems.push({ path: `places.${i}.city`, message: 'Two locations have the same name.' }); cities.add(s) })
  const here = new Set([...TAKEN.slice(0, 8), ...seen]), walk = (v: any, path: string) => {
    if (!v || typeof v !== 'object') return
    if (typeof v.to === 'string' && v.to[0] === '#') { const [page, city] = v.to.slice(1).split('/'); if (!here.has(page) || (city && !cities.has(city))) problems.push({ path: path + '.to', message: 'That page is gone. Choose another.' }) }
    for (const k in v) walk(v[k], path ? path + '.' + k : k)
  }
  walk(content, '')
  if (content.popup.show && !content.popup.title) problems.push({ path: 'popup.title', message: 'Add a heading, or turn the popup off.' })
  if (!content.games.scenes.some((s: any) => s.show)) problems.push({ path: 'games.scenes', message: 'Show at least one scene.' })
  if (content.karts.list.length !== 3) problems.push({ path: 'karts.list', message: 'The page needs its three karts. Reload and try again.' })
  return { content, problems }
}

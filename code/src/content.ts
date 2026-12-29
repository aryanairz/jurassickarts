/** The shape of public/data/content.json: every word, price, link and opening hour on the site. The admin page edits that file. */
export type Link = { label: string; to: string }
export type Price = { name: string; price: string }
/** One block of facts: a name, then short lines, then prices. racePrices shows the main race prices, so they are only typed once. */
export type Fact = { name: string; text?: string; lines?: string[]; prices?: Price[]; racePrices?: boolean; link?: Link }
/** Facts for a page: what is the same at both locations, then what only one of them has. */
export type Info = { title: string; bothTitle: string; both: Fact[]; groups: { name: string; list: Fact[] }[] }
/** A section someone added: any of a heading, text, a picture and a button. */
export type Block = { heading?: string; text?: string; image?: string; alt?: string; button?: Link }
export type Note = { text?: string; link?: Link }
export type Day = { open: string; close: string; closed?: boolean }
export type Place = { city: string; name: string; address: string[]; map: string; short?: string; hours: Day[]; games: Fact[] }
/** With a link, the page lives on another site and links to it go straight there. */
export type TextPage = { title: string; link?: string; blocks: Block[] }
export type Content = {
  site: { phone: string; email: string; book: string; bookLabel: string; waiver: string; loyalty: string; socials: Link[]; footer: Link[]; smallPrint?: string }
  /** A small notice over the site. Contents saved before it existed do not have it. */
  popup?: { show?: boolean; title?: string; text?: string; button?: Link }
  menu: Record<'race' | 'parties' | 'rides' | 'games' | 'visit', string>
  prices: Price[]
  home: { tagline: string; intro?: string; button?: Link; pricesTitle: string; pricesText?: string; placesTitle: string; lastTitle: string; lastText?: string; lastButtons: Link[]; extra: Block[] }
  race: { title: string; text?: string; details: Info; extra: Block[] }
  parties: { title: string; text?: string; bookLabel: string; details: Info; note?: Note; extra: Block[] }
  karts: { list: { name: string; text: string; max: number }[]; extra: Block[] }
  games: { title: string; scenes: { name: string; scene: number; show?: boolean }[]; note?: Note; extra: Block[] }
  places: Place[]
  visit: { note?: string; extra: Block[] }
  pages: (TextPage & { slug: string; inMenu?: boolean })[]
  privacy: TextPage; terms: TextPage
}
/** Links can name a thing instead of an address, so a new booking link or phone number only has to be changed in one place. */
export const NAMED = ['book', 'waiver', 'loyalty', 'phone', 'email'] as const
export const DRAFT = 'jk-draft'

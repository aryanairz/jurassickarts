// Everything here comes from the business's own pages, its price board, or public listings (checked December 2026).
export const PHONE = '(956) 655-9178', TEL = 'tel:+19566559178', EMAIL = 'lasertagtexas@gmail.com'
export const LINK = { book: 'https://bookeo.com/jurassickarts', waiver: 'https://form.jotform.com/251255868478169', loyalty: 'https://app.squareup.com/loyalty/NQ3FB4VDT1MBF', youtube: 'https://www.youtube.com/@nationallasertagandgames331', tiktok: 'https://www.tiktok.com/@nltag.com', site: 'https://jurassickarts.com', facebook: 'https://www.facebook.com/p/Jurassic-Karts-61576011726422/', insta: 'https://www.instagram.com/national_laser_tag_and_games/' }
/** Read off the price board at La Plaza Mall, October 2026. */
export const PRICES = [{ min: 5, usd: 15 }, { min: 10, usd: 20 }, { min: 15, usd: 25 }] as const
/** One block of facts: a name, then short lines, then prices. */
export type Fact = { name: string; text?: string; lines?: string[]; prices?: [string, string][]; link?: [string, string] }
const WAIVER: Fact = { name: 'Waiver', lines: ['Every racer signs one online', 'Under 18: a parent or guardian signs'], link: ['Sign the waiver', LINK.waiver] }
/** Facts for a page: what is the same at both locations, then what only one of them has. */
export type Info = { both: Fact[]; places: { name: string; list: Fact[] }[] }
/** What to know before a race. */
export const INFO: Info = {
  both: [
    { name: 'Arrival', lines: ['Come 15 minutes before your race'] },
    WAIVER,
    { name: 'Rules', lines: ['Wear a helmet', 'No bumping', 'No brake: turn the wheel to stop'] },
    { name: 'Kart sizes', lines: ['Toddler, kid and adult', 'Kid and adult cost the same', 'Toddler: ask at the track'] },
  ],
  places: [{ name: 'Mercedes only', list: [
    { name: 'Upgrades', prices: [['T. Rex kart', '+$5'], ['Cool helmet', '+$5']] },
    { name: 'All-day pass', prices: [['Monday to Thursday', '$35'], ['Friday to Sunday', '$45']] },
  ] }],
}
/** Party packages, as listed on the track's own booking page, December 2026. */
export const PARTY: Info = {
  both: [
    { name: 'Price', text: '10 players or more', prices: [['Each player', '$40'], ['Guests not playing', '$10'], ['Gratuity', '18%']] },
    { name: 'Time', lines: ['2 hours of reserved seating'], prices: [['Extra hour', '$100']] },
    { name: 'Changes', lines: ['Set a password when you book', 'Use it to make changes later', 'Extra races cost more'] },
    WAIVER,
  ],
  places: [
    { name: 'McAllen', list: [
      { name: 'Each player gets', lines: ['3 races, 5 minutes each', '$10 arcade card'] },
      { name: 'Food', lines: ['Not included', 'You can add it'] },
    ] },
    { name: 'Mercedes', list: [
      { name: 'Each player gets', lines: ['15 minutes of drift karting', '2 hours of playground', '2 hours of PC gaming', 'Arcade', 'Lego racing and building blocks', 'Jenga, table soccer and table hockey'] },
      { name: 'Add-ons', prices: [['Gorilla Tag VR, each', '$20'], ["Dippin' Dots bag", '$5'], ['Doc Popcorn bag', '$6'], ['Popcorn party bag', '$40'], ['Caramel party bag', '$50'], ['Bring your own food', '$50']] },
    ] },
  ],
}
/** The scenes at the top of the Games page, in order: the name, and which moment of the 3D world shows it. */
export const ACTS: [string, number][] = [['Bungee trampoline', 9], ['Laser tag', 11], ['Virtual reality', 12], ['Arcade and claw machines', 13], ['Shooting gallery', 14], ['Flash pads', 15], ['Adventure Zone playground', 10]]
const KARTS: Fact = { name: 'Drift karts', prices: PRICES.map(p => [`${p.min} minutes`, `$${p.usd}`]) }
/** What each location has, in the same order as PLACES. From the posters on the business's own site, December 2026. */
export const GAMES: { short: string; list: Fact[] }[] = [
  { short: 'Karts, bungee trampoline, virtual reality, arcade and claw machines.', list: [
    { name: 'Bungee trampoline', prices: [['3 minutes', '$15'], ['5 minutes', '$18'], ['7 minutes', '$23']] },
    { name: 'Hero Zone VR', text: 'Virtual reality games.', prices: [['1 game', '$20']] },
    { name: 'Arcade and claw machines' },
    KARTS,
    { name: 'Doc Popcorn', prices: [['Caramel', '$10.50'], ['Better Butter', '$8.50']] },
    { name: "Dippin' Dots", prices: [['Small', '$7'], ['Medium', '$8.50'], ['Large', '$10']] },
    { name: 'Jurassic Train', text: 'Coming soon to La Plaza Mall.' },
  ] },
  { short: 'Karts, Adventure Zone playground and all-day passes.', list: [
    { name: 'Adventure Zone', text: 'Indoor playground.', prices: [['30 minutes', '$15'], ['60 minutes', '$25'], ['90 minutes', '$30']] },
    { name: 'All-day pass', text: 'For karts or the Adventure Zone.', prices: [['Monday to Thursday', '$35'], ['Friday to Sunday', '$45']] },
    KARTS,
    { name: 'Upgrades', text: 'Add to any race.', prices: [['T. Rex kart', '+$5'], ['Cool helmet', '+$5']] },
  ] },
]
/** The karts, from the track's own poster. */
export const RIDES: { name: string; text: string; max: number }[] = [
  { name: 'T. Rex', text: 'The drift kart for adults.', max: 300 },
  { name: 'Velociraptor', text: 'A drift kart for all riders. Take it easy or go fast.', max: 150 },
  { name: 'Triceratops', text: 'A kart shaped like a Triceratops, for all riders.', max: 150 },
]
type Hours = [open: number, close: number]
const t = (h: number) => h * 60, week = (sun: Hours, mon: Hours, fri: Hours): Hours[] => [sun, mon, mon, mon, mon, fri, fri]
/** Opening hours are minutes after midnight, Sunday first. */
export const PLACES = [
  { city: 'McAllen', name: 'La Plaza Mall', lines: ['2200 S 10th St, S33A', 'McAllen, TX 78503'], map: 'https://www.google.com/maps/search/?api=1&query=Jurassic+Karts+La+Plaza+Mall+McAllen+TX', hours: week([t(11), t(19)], [t(10), t(20)], [t(10), t(21)]) },
  { city: 'Mercedes', name: 'Rio Grande Valley Premium Outlets', lines: ['5001 E Expressway 83, Suite 808', 'Mercedes, TX 78570'], map: 'https://www.google.com/maps/search/?api=1&query=Jurassic+Karts+Rio+Grande+Valley+Premium+Outlets+Mercedes+TX', hours: week([t(11), t(19)], [t(11), t(20)], [t(10), t(21)]) },
]

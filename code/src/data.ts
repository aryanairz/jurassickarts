// Everything here comes from the business's own pages, its price board, or public listings (checked December 2026).
export const PHONE = '(956) 655-9178', TEL = 'tel:+19566559178', EMAIL = 'lasertagtexas@gmail.com'
export const LINK = { book: 'https://bookeo.com/jurassickarts', waiver: 'https://form.jotform.com/251255868478169', loyalty: 'https://app.squareup.com/loyalty/NQ3FB4VDT1MBF', site: 'https://jurassickarts.com', insta: 'https://www.instagram.com/national_laser_tag_and_games/' }
/** Read off the price board at La Plaza Mall, October 2026. */
export const PRICES = [{ min: 5, usd: 15 }, { min: 10, usd: 20 }, { min: 15, usd: 25 }] as const
/** What to know before a race: one plain fact per line. */
export const INFO: [string, string][] = [
  ['Arrival', 'Get to the track 15 minutes before your race.'],
  ['Karts', 'Toddler, kid and adult sizes. Kid and adult karts are the same price. Ask at the track about toddler karts.'],
  ['Upgrades', 'In Mercedes, add the T. Rex kart or a cool helmet for $5 each.'],
  ['All-day pass', 'In Mercedes: $35 Monday to Thursday, $45 Friday to Sunday.'],
  ['Rules', 'Wear a helmet. No bumping. The karts have no brake, so turn the steering wheel to stop.'],
]
/** Party packages, as listed on the track's own booking page, December 2026. */
export const PARTY: [string, string][] = [
  ['Price', '$40 per player, with at least 10 players. Guests who do not play are $10 each. An 18% gratuity is added.'],
  ['Time', '2 hours of reserved seating. An extra hour is $100.'],
  ['McAllen', '3 races of 5 minutes and a $10 arcade card for each player.'],
  ['Mercedes', '15 minutes of drift karting for each player, and 2 hours of playground, PC gaming and arcade.'],
  ['Food', 'Not included, but you can add it. In Mercedes you can bring your own for a $50 charge.'],
  ['Games', 'Laser tag, virtual reality, arcade, shooting gallery, bungee trampoline and flash pads. Options depend on the location.'],
]
/** The scenes at the top of the Games page, in order: the name, and which moment of the 3D world shows it. */
export const ACTS: [string, number][] = [['Bungee trampoline', 9], ['Laser tag', 11], ['Virtual reality', 12], ['Arcade and claw machines', 13], ['Shooting gallery', 14], ['Flash pads', 15], ['Adventure Zone playground', 10]]
type Game = { name: string; text?: string; prices?: [string, string][] }
const KARTS: Game = { name: 'Drift karts', prices: PRICES.map(p => [`${p.min} minutes`, `$${p.usd}`]) }
/** What each location has, in the same order as PLACES. From the posters on the business's own site, December 2026. */
export const GAMES: { short: string; list: Game[] }[] = [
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
export const RIDES: { name: string; text: string; max: number; extra?: string }[] = [
  { name: 'T. Rex', text: 'The drift kart for adults.', max: 300, extra: '$5 upgrade in Mercedes' },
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

// Everything here comes from the business's own pages, its price board, or public listings (checked December 2026).
export const PHONE = '(956) 655-9178', TEL = 'tel:+19566559178', EMAIL = 'lasertagtexas@gmail.com'
export const LINK = { book: 'https://www-1558g.bookeo.com/bookeo/b_jurassickarts_start.html?ctlsrc2=tEqwhawWRXB6wSLmubxUBq4JEb28ER8bLm%2FLYKK2VQU%3D&src=03r', waiver: 'https://form.jotform.com/251255868478169', loyalty: 'https://app.squareup.com/loyalty/NQ3FB4VDT1MBF', site: 'https://jurassickarts.com', insta: 'https://www.instagram.com/national_laser_tag_and_games/' }
/** Read off the price board at La Plaza Mall, October 2026. */
export const PRICES = [{ min: 5, usd: 15 }, { min: 10, usd: 20 }, { min: 15, usd: 25 }] as const
/** What to know before a race: one plain fact per line. */
export const INFO: [string, string][] = [
  ['Arrival', 'Get to the track 15 minutes before your race.'],
  ['Karts', 'Toddler, kid and adult sizes. Kid and adult karts are the same price. Ask at the track about toddler karts.'],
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
/** The karts, from the track's own poster. */
export const RIDES = [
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

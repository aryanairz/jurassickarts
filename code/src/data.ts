// Everything here comes from the business's own pages, its price board, or public listings (checked December 2026).
export const PHONE = '(956) 655-9178', TEL = 'tel:+19566559178', EMAIL = 'lasertagtexas@gmail.com'
export const LINK = { book: 'https://bookeo.com/jurassickarts', waiver: 'https://form.jotform.com/251255868478169', loyalty: 'https://app.squareup.com/loyalty/NQ3FB4VDT1MBF', site: 'https://jurassickarts.com', insta: 'https://www.instagram.com/national_laser_tag_and_games/' }
/** Read off the price board at La Plaza Mall, October 2026. */
export const PRICES = [{ min: 5, usd: 15 }, { min: 10, usd: 20 }, { min: 15, usd: 25 }] as const
/** What to know before a race, and before a party: one plain fact per line. */
export const INFO: [string, string][] = [
  ['Arrival', 'Get to the track 15 minutes before your race.'],
  ['Karts', 'Toddler, kid and adult sizes. Kid and adult karts are the same price. Ask at the track about toddler karts.'],
  ['Rules', 'Wear a helmet. No bumping. The karts have no brake, so turn the steering wheel to stop.'],
]
export const PARTY: [string, string][] = [
  ['Games', 'Laser tag, virtual reality, arcade, shooting gallery, bungee trampoline and flash pads.'],
  ['Food', 'Pizza, Dippin’ Dots and popcorn.'],
  ['Price', 'Depends on the location and what you add. The track confirms it when you book.'],
]
type Hours = [open: number, close: number]
const t = (h: number) => h * 60, week = (sun: Hours, mon: Hours, fri: Hours): Hours[] => [sun, mon, mon, mon, mon, fri, fri]
/** Opening hours are minutes after midnight, Sunday first. */
export const PLACES = [
  { city: 'McAllen', name: 'La Plaza Mall', lines: ['2200 S 10th St, S33A', 'McAllen, TX 78503'], map: 'https://www.google.com/maps/search/?api=1&query=Jurassic+Karts+La+Plaza+Mall+McAllen+TX', hours: week([t(11), t(19)], [t(10), t(20)], [t(10), t(21)]) },
  { city: 'Mercedes', name: 'Rio Grande Valley Premium Outlets', lines: ['5001 E Expressway 83, Suite 808', 'Mercedes, TX 78570'], map: 'https://www.google.com/maps/search/?api=1&query=Jurassic+Karts+Rio+Grande+Valley+Premium+Outlets+Mercedes+TX', hours: week([t(11), t(19)], [t(11), t(20)], [t(10), t(21)]) },
]
export const FOOD = ['Pizza', 'Dippin’ Dots', 'Popcorn'], FUN = ['Laser tag', 'Virtual reality', 'Arcade', 'Shooting gallery', 'Bungee trampoline', 'Flash pads']

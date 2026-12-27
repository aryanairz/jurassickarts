/** The eight karts on our start line, in the order people line up: number, seat, jacket, helmet and helmet spikes. Used by the 3D karts and by the booking form. */
export const RACERS = [
  { no: '07', seat: '#15161a', top: '#b5401c', hat: '#f2efe6', spike: '#f07a18' }, { no: '24', seat: '#0b3a8c', top: '#2c6b57', hat: '#f0a51e', spike: '#1d6b4f' }, { no: '15', seat: '#15161a', top: '#39547e', hat: '#c23a1f', spike: '#f4e9d0' }, { no: '03', seat: '#b8321a', top: '#24324f', hat: '#2f8a57', spike: '#f7bd12' },
  { no: '42', seat: '#0b5a3a', top: '#c98518', hat: '#e9e4d4', spike: '#c23a1f' }, { no: '11', seat: '#15161a', top: '#6b2a58', hat: '#23252a', spike: '#46c08a' }, { no: '56', seat: '#c99a12', top: '#2a5f7d', hat: '#ef6237', spike: '#1c1d20' }, { no: '88', seat: '#0b3a8c', top: '#7d3b1f', hat: '#9fc1d6', spike: '#f07a18' },
]
/** Toddler, kid and adult karts are the same shape at three sizes. */
export const SIZES = [{ id: 'toddler', one: 'toddler kart', many: 'toddler karts', k: 0.68 }, { id: 'kid', one: 'kid kart', many: 'kid karts', k: 0.84 }, { id: 'adult', one: 'adult kart', many: 'adult karts', k: 1 }] as const

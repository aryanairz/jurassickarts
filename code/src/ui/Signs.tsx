import { PRICES } from '../data'
import { edit } from '../lib/booking'
import { visit } from '../lib/router'
import { SIZES } from '../lib/racers'
import { world } from '../world/store'
import { KART } from '../lib-sil'
import { cx, Icon } from './kit'
/** The price board. Pressing a line starts a booking with that race length. */
export function PriceList({ className, buttons }: { className?: string; buttons?: boolean }) {
  const size = buttons ? 'big text-[clamp(26px,min(8vw,30px),30px)] sm:text-[clamp(30px,3.4vw,52px)]' : 'big text-[clamp(28px,min(9vw,34px),34px)] sm:text-[clamp(34px,3.4vw,52px)]'
  return (
    <ul className={cx('border-b', className)} aria-label="Race prices">
      {PRICES.map(p => (
        <li key={p.min} className="border-t">
          <button type="button" onClick={() => { edit({ kind: 'race', min: p.min }); visit('book') }} aria-label={`Book a ${p.min} minute race for $${p.usd}`} className="shade grid w-full grid-cols-[1fr_auto_auto] items-center gap-x-[clamp(12px,5vw,20px)] whitespace-nowrap py-3.5 text-left sm:gap-x-8 low:gap-x-5 low:py-1.5 transition-colors hover:text-orange">
            <span className={size}>{p.min} minutes</span><span className={cx(size, 'tabular-nums')}>${p.usd}</span><span className={buttons ? 'btn sm [text-shadow:none]' : 'link text-[17px] font-[700]'}>Book</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
/** Swaps the kart in the 3D scene between the three sizes. */
export function SizeSwitch({ value, onChange, className }: { value: number; onChange: (n: number) => void; className?: string }) {
  return (
    <fieldset className={cx('inline-flex min-w-0 max-w-full overflow-hidden rounded-[3px] bg-ink/80', className)}><legend className="sr-only">Kart size</legend>
      {SIZES.map((s, i) => <label key={s.id} className={cx('relative flex h-[104px] w-[clamp(104px,9.6vw,140px)] cursor-pointer flex-col items-center justify-end pb-3 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:-outline-offset-[3px] has-[:focus-visible]:outline-orange', value === i ? 'bg-paper text-ink' : 'text-paper hover:bg-ink')}><input type="radio" name="size" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" checked={value === i} onChange={() => onChange(i)} /><Icon s={KART} className={cx('h-auto', ['w-[42px]', 'w-[53px]', 'w-[64px]'][i])} /><span className="mt-2 text-[16px] font-[600] capitalize leading-none">{s.id}</span></label>)}
    </fieldset>
  )
}
/** The slider moves the kart in the 3D scene behind it. */
export function DriftBar({ v, set, className }: { v: number; set: (n: number) => void; className?: string }) {
  const say = v < 12 ? 'Full grip' : v < 60 ? 'Sliding' : v < 88 ? 'Full drift' : 'Spinning out'
  return (
    <div className={cx('shade', className)}>
      <label htmlFor="bar" className="flex items-baseline justify-between gap-4 text-[18px] font-[600]"><span>Drift bar</span><span>{say}</span></label>
      <input id="bar" type="range" min={0} max={100} value={v} aria-valuetext={say} className="mt-1" style={{ ['--v' as string]: v + '%' }} onChange={e => { const n = +e.target.value; set(n); world.bar = n / 100 }} />
    </div>
  )
}

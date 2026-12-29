import { PRICES } from '../data'
import { edit } from '../lib/booking'
import { visit } from '../lib/router'
import { cx } from './kit'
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

import { PRICES } from '../data'
import { cx } from './kit'
const BIG = 'big text-[clamp(28px,min(9vw,34px),34px)] sm:text-[clamp(34px,3.4vw,52px)]'
/** The price board. */
export const PriceList = ({ className }: { className?: string }) => (
  <ul className={cx('border-b', className)} aria-label="Race prices">
    {PRICES.map(p => <li key={p.min} className="shade flex items-center justify-between gap-6 whitespace-nowrap border-t py-3.5 low:py-1.5"><span className={BIG}>{p.min} minutes</span><span className={cx(BIG, 'tabular-nums')}>${p.usd}</span></li>)}
  </ul>
)

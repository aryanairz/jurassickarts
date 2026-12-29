import { useEffect, useState } from 'react'
import type { Page } from '../lib/router'
import { C, preview } from '../data'
import { world } from '../world/store'
import { cx, Go } from './kit'
const NOT = ['race', 'parties', 'visit'], P = C.popup, KEY = 'jk-popup'
/** Closed once is closed for good. The admin page's preview always shows it. */
const closed = () => { try { return !preview && localStorage.getItem(KEY) !== null } catch { return false } }
/** One row: phones everywhere, and Home on any screen. On a computer it sits beside the Home buttons, clear of the name and the T. rex above them. It goes away when Home is scrolled, so it never covers what comes next. */
const ROW = 'sm:flex sm:items-center sm:gap-4 sm:py-1.5 sm:pl-4 sm:pr-1 sm:right-[var(--g)] sm:top-[76px] lg:bottom-[39px] lg:left-[calc(var(--g)+345px)] lg:right-auto lg:top-auto low:bottom-[18px] low:left-[calc(var(--g)+345px)] low:right-auto low:top-auto'
/** A card in the top corner: the other pages on a bigger screen. A phone held sideways gets the row there too. */
const CARD = 'sm:right-[var(--g)] sm:top-[88px] sm:w-[268px] sm:p-5 low:top-[64px] low:flex low:w-auto low:items-center low:gap-4 low:py-1.5 low:pl-4 low:pr-1'
/** A small notice, such as "We're hiring". Never on Racing, Parties or Locations, where people came to book or to look something up. */
export function Popup({ page }: { page: Page }) {
  const [gone, setGone] = useState(closed), [first, setFirst] = useState(true), row = page === 'home'
  useEffect(() => { const look = () => setFirst(world.stage === 0); look(); return world.on(look) }, [page])
  if (!P?.show || gone || NOT.includes(page) || (row && !first)) return null
  const seen = () => { if (!preview) try { localStorage.setItem(KEY, 'closed') } catch { /* storage is off, so it only stays closed on this visit */ } }
  return (
    <aside aria-label={P.title} className={cx('fixed z-30 rounded-[4px] bg-paper text-ink shadow-[0_6px_28px_rgb(10_14_6/.4)] max-sm:inset-x-3 max-sm:flex max-sm:items-center max-sm:gap-3 max-sm:py-2 max-sm:pl-4 max-sm:pr-1', row ? ROW : CARD, page === 'rides' ? 'max-sm:top-[80px]' : 'max-sm:bottom-[max(12px,env(safe-area-inset-bottom))]')}>
      <div className={cx('min-w-0 flex-1', row && 'sm:max-w-[250px]')}><p className={cx('big text-[24px]', !row && 'sm:pr-9 sm:text-[38px] low:pr-0 low:text-[24px]')}>{P.title}</p>{P.text && <p className={cx('mt-1 whitespace-pre-line text-[15px] leading-snug', !row && 'sm:mt-2.5 sm:text-[17px] low:mt-0.5 low:text-[15px]')}>{P.text}</p>}</div>
      <span className="shrink-0" onClick={seen}><Go link={P.button} className={cx('btn sm', !row && 'sm:mt-4 low:mt-0')} /></span>
      <button type="button" onClick={() => { seen(); setGone(true) }} aria-label="Close" className={cx('flex h-[44px] w-[44px] shrink-0 items-center justify-center', !row && 'sm:absolute sm:right-1.5 sm:top-1.5 low:static')}><svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 2l16 16M18 2 2 18" stroke="currentColor" strokeWidth="2.6" /></svg></button>
    </aside>
  )
}

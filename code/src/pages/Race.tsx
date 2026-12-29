import { C } from '../data'
import { BookLink } from '../ui/kit'
import { PriceList } from '../ui/Signs'
import { Extra, Facts, Hero } from './parts'
/** Racing: the prices and one button. Everything else is short blocks of facts. */
export default function Race() {
  const { title, text, details, extra } = C.race
  return (
    <>
      <Hero split stage={5} off={[0.13, -0.02, -0.2]} bar={0.35} lines={[title]} text={text}><PriceList className="w-full max-w-[560px]" /><p className="mt-6 low:mt-3"><BookLink /></p></Hero>
      <Facts info={details} />
      <Extra list={extra} />
    </>
  )
}

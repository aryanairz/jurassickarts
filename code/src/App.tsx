import { lazy, Suspense, useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { usePage } from './lib/router'
import { paintVars } from './ui/kit'
import { Footer, Header } from './ui/Shell'
import Home from './pages/Home'
import Race from './pages/Race'
import Visit from './pages/Visit'
import Parties from './pages/Parties'
import Book from './pages/Book'
const World = lazy(() => import('./World'))
const VIEWS = { home: Home, race: Race, visit: Visit, parties: Parties, book: Book }
export default function App() {
  const page = usePage(), View = VIEWS[page]
  useEffect(() => { const t = setTimeout(() => ScrollTrigger.refresh(), 500); return () => clearTimeout(t) }, [page])
  return (
    <div style={paintVars}>
      <Suspense fallback={null}><World /></Suspense>
      <Header page={page} />
      <AnimatePresence mode="wait"><motion.main key={page} className="relative z-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}><View /></motion.main></AnimatePresence>
      <Footer page={page} />
    </div>
  )
}

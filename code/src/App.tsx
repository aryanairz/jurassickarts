import { lazy, Suspense, useEffect } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { usePage } from './lib/router'
import { paintVars } from './ui/kit'
import { Footer, Header } from './ui/Shell'
import Home from './pages/Home'
import Race from './pages/Race'
import Rides from './pages/Rides'
import Games from './pages/Games'
import Visit from './pages/Visit'
import Parties from './pages/Parties'
const World = lazy(() => import('./World'))
const VIEWS = { home: Home, race: Race, rides: Rides, games: Games, visit: Visit, parties: Parties }
export default function App() {
  const page = usePage(), View = VIEWS[page]
  useEffect(() => { const t = setTimeout(() => ScrollTrigger.refresh(), 500); return () => clearTimeout(t) }, [page])
  return (
    <div style={paintVars}>
      <Suspense fallback={null}><World /></Suspense>
      <Header page={page} />
      <main key={page} className="relative z-10"><View /></main>
      <Footer page={page} />
    </div>
  )
}

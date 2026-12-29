import { lazy, Suspense, useEffect, useState } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { usePage } from './lib/router'
import './world/start'
import { world } from './world/store'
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
  const page = usePage(), View = VIEWS[page], [run, setRun] = useState(world.run)
  useEffect(() => world.on(() => setRun(world.run)), [])
  useEffect(() => { const t = setTimeout(() => ScrollTrigger.refresh(), 500); return () => clearTimeout(t) }, [page])
  return (
    <div style={paintVars}>
      {run > 0 && <Suspense fallback={null}><World key={run} /></Suspense>}
      <Header page={page} />
      <main key={page} className="relative z-10"><View /></main>
      <Footer page={page} />
    </div>
  )
}

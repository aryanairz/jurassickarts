import { lazy, Suspense, useEffect, useState } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { isText, usePage } from './lib/router'
import './world/start'
import { world } from './world/store'
import { paintVars } from './ui/kit'
import { Popup } from './ui/Popup'
import { Footer, Header } from './ui/Shell'
import Home from './pages/Home'
import Race from './pages/Race'
import Rides from './pages/Rides'
import Games from './pages/Games'
import Visit from './pages/Visit'
import Parties from './pages/Parties'
import Text from './pages/Text'
const World = lazy(() => import('./World'))
const VIEWS = { home: Home, race: Race, rides: Rides, games: Games, visit: Visit, parties: Parties }
export default function App() {
  const page = usePage(), View = VIEWS[page], [run, setRun] = useState(world.run), [seen, setSeen] = useState(!isText(page))
  useEffect(() => { if (!isText(page)) setSeen(true) }, [page]) // someone who opens a text page first does not download the 3D until they go to another page
  useEffect(() => world.on(() => setRun(world.run)), [])
  useEffect(() => { const t = setTimeout(() => ScrollTrigger.refresh(), 500); return () => clearTimeout(t) }, [page])
  return (
    <div style={paintVars}>
      {seen && run > 0 && <Suspense fallback={null}><World key={run} /></Suspense>}
      <Header page={page} />
      <Popup page={page} />
      <main key={page} className="relative z-10">{View ? <View /> : <Text id={page} />}</main>
      <Footer page={page} />
    </div>
  )
}

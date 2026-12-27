// Writes the outline of our own road, so the page can draw a small track map without loading the 3D code. Run: node road.mjs
import { build } from 'vite'
import { writeFileSync, mkdirSync } from 'fs'
import { pathToFileURL } from 'url'
mkdirSync('/tmp/road', { recursive: true }); await build({ configFile: false, logLevel: 'error', build: { lib: { entry: 'src/world/track.ts', formats: ['es'], fileName: 'track' }, outDir: '/tmp/road', emptyOutDir: true } })
const { at, sAt, LENGTH } = await import(pathToFileURL('/tmp/road/track.js').href), n = 150, r = v => Math.round(v * 10) / 10
const pts = Array.from({ length: n + 1 }, (_, i) => { const p = at((i / n) * LENGTH).p; return [r(p.x + 64), r(p.z)] }), S = [sAt(-2, 0), sAt(29, 14), sAt(-4, 26.4), sAt(-41, 33.5), sAt(-50, 52), sAt(14, 66)].map(r)
writeFileSync('src/lib/road.ts', `// our road seen from above, written by road.mjs from world/track.ts: points every ${(LENGTH / n).toFixed(3)} m\nexport const ROAD = ${JSON.stringify(pts)} as [number, number][]\nexport const ROAD_LEN = ${LENGTH.toFixed(2)}, STOP_AT = ${JSON.stringify(S)}\nexport const ROAD_D = 'M' + ROAD.map(p => p.join(' ')).join('L')\n/** The spot on the map for a distance along the road. */\nexport const spot = (s: number): [number, number] => { const f = Math.max(0, Math.min(ROAD.length - 1.001, (s / ROAD_LEN) * (ROAD.length - 1))), i = Math.floor(f), k = f - i, a = ROAD[i], b = ROAD[i + 1]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] }\n`); console.log(LENGTH, S)

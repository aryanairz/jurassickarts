import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import { check } from './schema.ts'
/**
 * The part of the admin page that saves. It keeps everything in files:
 *   public/data/content.json   what the site says
 *   public/uploads/            pictures
 *   ../.cms/                   the password (scrambled) and the last 50 versions. Never commit this folder.
 *                              It sits outside the code folder because the dev server hands out any file inside it.
 * CMS_DIR moves all of it to another folder, for a host with its own disk.
 */
const ROOT = process.env.CMS_DIR ? path.resolve(process.env.CMS_DIR) : process.cwd()
const PUB = process.env.CMS_DIR ? ROOT : path.join(ROOT, 'public'), FILE = path.join(PUB, 'data', 'content.json'), PICS = path.join(PUB, 'uploads'), KEEP = process.env.CMS_DIR ? path.join(ROOT, '.cms') : path.resolve(ROOT, '..', '.cms'), AUTH = path.join(KEEP, 'auth.json'), PAST = path.join(KEEP, 'history')
const DAYS = 14, COOKIE = 'jk_admin'
type Auth = { salt: string; hash: string; key: string }
const auth = (): Auth | null => { try { return JSON.parse(fs.readFileSync(AUTH, 'utf8')) } catch { return null } }
const scramble = (password: string, salt: string) => scryptSync(password, salt, 64)
const version = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16)
const put = (file: string, data: string | Buffer) => { fs.mkdirSync(path.dirname(file), { recursive: true }); const tmp = file + '.' + randomBytes(4).toString('hex'); fs.writeFileSync(tmp, data); fs.renameSync(tmp, file) } // written beside it first, so a crash never leaves half a file
const sign = (key: string, until: string) => createHmac('sha256', key).update(until).digest('hex')
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y) }
function signedIn(q: IncomingMessage) {
  const a = auth(), c = (q.headers.cookie || '').split(/;\s*/).find(s => s.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1); if (!a || !c) return false
  const [until, sig] = c.split('.'); return !!sig && Number(until) > Date.now() && same(sig, sign(a.key, until))
}
const body = (q: IncomingMessage, limit: number) => new Promise<Buffer>((ok, no) => { const parts: Buffer[] = []; let n = 0; q.on('data', (d: Buffer) => { n += d.length; if (n > limit) { no(new Stop(413, 'That is too big.')); q.resume() } else parts.push(d) }); q.on('end', () => ok(Buffer.concat(parts))); q.on('error', no) })
class Stop extends Error { constructor(public code: number, message: string, public extra: object = {}) { super(message) } }
/** The first password can only be set on the computer that runs the site. */
const here = (q: IncomingMessage) => /^(::1|127\.|::ffff:127\.)/.test(q.socket.remoteAddress || '') && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(q.headers.host || '') && !q.headers['x-forwarded-for']
let misses = 0, wait = 0
const picture = (b: Buffer) => (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' ? 'webp' : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'jpg' : b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'png' : '')
const past = () => { try { return fs.readdirSync(PAST).filter(f => /^\d+\.json$/.test(f)).sort((a, b) => +b.slice(0, -5) - +a.slice(0, -5)) } catch { return [] } }
async function api(q: IncomingMessage, r: ServerResponse, what: string): Promise<object> {
  const enter = (a: Auth) => { const until = String(Date.now() + DAYS * 864e5), safe = q.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''; r.setHeader('set-cookie', `${COOKIE}=${until}.${sign(a.key, until)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${DAYS * 86400}${safe}`) }
  if (q.method !== 'GET') { let from = ''; try { from = new URL(q.headers.origin || '').host } catch { /* no origin */ } if (from !== q.headers.host) throw new Stop(403, 'This request came from another site.') }
  const json = async (limit = 2e6) => { try { return JSON.parse((await body(q, limit)).toString('utf8')) } catch (e) { if (e instanceof Stop) throw e; throw new Stop(400, 'That could not be read.') } }
  const on = q.method + ' ' + what
  if (on === 'GET state') return { ready: !!auth(), signedIn: signedIn(q), here: here(q) }
  if (on === 'POST setup') {
    if (auth()) throw new Stop(409, 'A password is already set.'); if (!here(q)) throw new Stop(403, 'Set the first password on the computer that runs the site.')
    const { password } = await json(4096); if (typeof password !== 'string' || password.length < 8) throw new Stop(400, 'Use at least 8 characters.')
    const salt = randomBytes(16).toString('hex'), a = { salt, hash: scramble(password, salt).toString('hex'), key: randomBytes(32).toString('hex') }; put(AUTH, JSON.stringify(a)); enter(a); return {}
  }
  if (on === 'POST login') {
    if (Date.now() < wait) throw new Stop(429, 'Too many tries. Wait half a minute.')
    const a = auth(), { password } = await json(4096); if (!a) throw new Stop(409, 'No password is set yet.')
    if (typeof password !== 'string' || !timingSafeEqual(scramble(password, a.salt), Buffer.from(a.hash, 'hex'))) { if (++misses >= 5) { misses = 0; wait = Date.now() + 30000 } throw new Stop(401, 'Wrong password.') }
    misses = 0; enter(a); return {}
  }
  if (!signedIn(q)) throw new Stop(401, 'Please sign in again.')
  if (on === 'POST logout') { r.setHeader('set-cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`); return {} }
  if (on === 'GET content') { const s = fs.readFileSync(FILE, 'utf8'); return { content: JSON.parse(s), version: version(s) } }
  if (on === 'PUT content') {
    const { content, version: base } = await json(), now = fs.readFileSync(FILE, 'utf8'); if (base !== version(now)) throw new Stop(409, 'Someone else published changes while you were editing.', { version: version(now) })
    const ok = check(content); if (ok.problems.length) throw new Stop(422, 'Some things need fixing first.', { problems: ok.problems })
    const next = JSON.stringify(ok.content, null, 2) + '\n'; if (next !== now) { put(path.join(PAST, Date.now() + '.json'), now); for (const f of past().slice(50)) fs.unlinkSync(path.join(PAST, f)); put(FILE, next) }
    return { content: ok.content, version: version(next) }
  }
  if (on === 'POST upload') { const b = await body(q, 6e6), kind = picture(b); if (!kind) throw new Stop(415, 'Use a JPG, PNG or WebP picture.'); const name = createHash('sha256').update(b).digest('hex').slice(0, 20) + '.' + kind; put(path.join(PICS, name), b); return { src: 'uploads/' + name } }
  if (on === 'GET history') return { list: past().map(f => ({ id: f.slice(0, -5), when: +f.slice(0, -5) })) }
  const old = on.match(/^GET history\/(\d{10,16})$/); if (old && past().includes(old[1] + '.json')) return { content: JSON.parse(fs.readFileSync(path.join(PAST, old[1] + '.json'), 'utf8')) }
  throw new Stop(404, 'Not found.')
}
export async function handle(q: IncomingMessage, r: ServerResponse, next: () => void) {
  const url = (q.url || '').split('?')[0]
  if (url.startsWith('/api/cms/')) {
    r.setHeader('content-type', 'application/json'); r.setHeader('cache-control', 'no-store')
    try { r.end(JSON.stringify(await api(q, r, url.slice(9)))) } catch (e) { const s = e instanceof Stop; if (!s) console.error('[admin]', e); r.statusCode = s ? e.code : 500; r.end(JSON.stringify({ error: s ? e.message : 'Something went wrong while saving.', ...(s && e.extra) })) } return
  }
  // the newest words and pictures, also when a finished build is being served
  if (url === '/data/content.json') { r.setHeader('content-type', 'application/json'); r.setHeader('cache-control', 'no-cache'); fs.createReadStream(FILE).on('error', next).pipe(r); return }
  const pic = url.match(/^\/uploads\/([a-z0-9]+\.(webp|jpg|png))$/); if (pic && fs.existsSync(path.join(PICS, pic[1]))) { r.setHeader('content-type', 'image/' + (pic[2] === 'jpg' ? 'jpeg' : pic[2])); r.setHeader('x-content-type-options', 'nosniff'); r.setHeader('cache-control', 'public, max-age=31536000, immutable'); fs.createReadStream(path.join(PICS, pic[1])).pipe(r); return }
  next()
}
/** Adds saving to `npm run dev` and `npm run preview`. */
export const cms = (): Plugin => ({ name: 'jk-admin', configureServer(s) { s.middlewares.use(handle) }, configurePreviewServer(s) { s.middlewares.use(handle) } })

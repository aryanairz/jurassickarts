import { StrictMode, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import type { Content } from '../content'
import { check, SECTIONS, type Field, type Problem, type Section } from '../../cms/schema'
import { ask, dropDraft, keepDraft, readDraft, Refused, type Draft } from './api'
import { Fields, inside, Shared, type Jump } from './Fields'
import { Preview } from './Preview'
import './admin.css'
type State = { ready: boolean; signedIn: boolean; here: boolean }
const keyOf = (s: Section) => (s.path[0] ? [s.path[0]] : s.fields.map(f => f.key)), sectionOf = (path: string) => SECTIONS.find(s => keyOf(s).some(k => inside(k, path)))
const change = (o: any, keys: string[], v: unknown): any => { if (!keys.length) return v; const [k, ...rest] = keys, c = Array.isArray(o) ? [...o] : { ...o }; const n = change(c[k], rest, v); if (n === undefined) delete c[k]; else c[k] = n; return c }
const same = (a: Content, b: Content) => JSON.stringify(check(a).content) === JSON.stringify(check(b).content)
/** Every piece of text with the place it is edited, for the search box. */
function* texts(list: Field[], v: any, path: string, trail: string): Generator<{ path: string; trail: string; text: string }> {
  for (const f of list) { const p = f.key ? (path ? path + '.' + f.key : f.key) : path + '.to', x = f.key ? v?.[f.key] : v?.to, name = [trail, f.label].filter(Boolean).join(', '); if (x == null || x === '') continue
    if (f.kind === 'group') yield* texts(f.fields, x, p, name); else if (f.kind === 'list') for (let i = 0; i < x.length; i++) yield* texts(f.fields, x[i], p + '.' + i, x[i][f.title] || name)
    else if (f.kind === 'lines') yield { path: p, trail: name, text: x.join(' / ') }; else if (f.kind === 'link') yield { path: p, trail: name, text: (typeof x === 'string' ? x : [x.label, x.to].filter(Boolean).join(', ')) || '' }; else if (typeof x === 'string' && f.kind !== 'image' && f.key) yield { path: p, trail: name, text: x } }
}
function Door({ state, done }: { state: State; done: () => void }) {
  const [a, setA] = useState(''), [b, setB] = useState(''), [bad, setBad] = useState(''), [busy, setBusy] = useState(false), first = !state.ready
  const go = async (e: FormEvent) => { e.preventDefault(); if (first && a !== b) return setBad('The two passwords are different.'); setBusy(true); try { await ask(first ? 'setup' : 'login', 'POST', { password: a }); done() } catch (x) { setBad((x as Error).message); setBusy(false) } }
  if (first && !state.here) return <main className="door"><h1>No password yet</h1><p>Open this page on the computer that runs the site to choose the first password.</p></main>
  return <main className="door"><h1>{first ? 'Choose a password' : 'Jurassic Karts admin'}</h1>{first && <p>Anyone with this password can change the website.</p>}<form onSubmit={go}>
    <label>Password<input type="password" autoFocus required minLength={first ? 8 : undefined} autoComplete={first ? 'new-password' : 'current-password'} value={a} onChange={e => setA(e.target.value)} /></label>{first && <><p className="hint">At least 8 characters.</p><label>Type it again<input type="password" required autoComplete="new-password" value={b} onChange={e => setB(e.target.value)} /></label></>}
    {bad && <p className="bad" role="alert">{bad}</p>}<button className="b go" disabled={busy}>{first ? 'Save password' : 'Sign in'}</button></form></main>
}
function Past({ use }: { use: (c: Content, when: string) => void }) {
  const [list, setList] = useState<{ id: string; when: number }[] | null>(null), [bad, setBad] = useState(''), say = (n: number) => new Date(n).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  useEffect(() => { ask('history').then(d => setList(d.list), e => setBad(e.message)) }, [])
  return <><p className="lead">The site as it was before each publish. Open one to look at it, then publish to bring it back.</p>{bad && <p className="bad">{bad}</p>}{list && !list.length && <p>Nothing here yet. Old versions show up after the first publish.</p>}
    <ul className="past">{list?.map(v => <li key={v.id}><span>Replaced {say(v.when)}</span><button type="button" className="b" onClick={() => ask('history/' + v.id).then(d => use(d.content, say(v.when)), e => setBad(e.message))}>Open</button></li>)}</ul></>
}
type Say = { text: string; undo?: boolean; bad?: boolean } | null
function Editor({ first, version, out }: { first: Content; version: string; out: () => void }) {
  const [live, setLive] = useState({ content: first, version }), [old, setOld] = useState<Draft | null>(() => { const d = readDraft(); return d && d.base !== version && !same(d.raw, first) ? d : null }) // read before anything below can clear it
  const [content, setContent] = useState<Content>(() => { const d = readDraft(); return d && d.base === version ? d.raw : first })
  const [tab, setTab] = useState('home'), [hash, setHash] = useState('home'), [tried, setTried] = useState(false), [jump, setJump] = useState<Jump>(null), [q, setQ] = useState(''), [say, setSay] = useState<Say>(null), [busy, setBusy] = useState(false), [look, setLook] = useState(false), [clash, setClash] = useState(false)
  const back = useRef<{ content: Content; path: string; t: number }[]>([]), now = useRef(content), form = useRef<HTMLElement>(null); now.current = content
  const checked = useMemo(() => check(content), [content]), dirty = useMemo(() => !same(content, live.content), [content, live]), stamp = useMemo(() => JSON.stringify(checked.content), [checked]), problems: Problem[] = tried ? checked.problems : []
  const held = useRef(''); if (!old && held.current !== stamp + live.version) { held.current = stamp + live.version; if (dirty) { if (!keepDraft(content, live.version) && !say) setTimeout(() => setSay({ text: 'This browser cannot keep drafts. Publish before you close this page.', bad: true })) } else dropDraft() } // before the preview reads it
  const set = useCallback((path: string, v: unknown, note?: string) => { const b = back.current, t = Date.now(), prev = b[b.length - 1]; if (!prev || note || prev.path !== path || t - prev.t > 1200) { b.push({ content: now.current, path, t }); if (b.length > 100) b.shift() } else prev.t = t; now.current = change(now.current, path.split('.'), v); setContent(now.current); setSay(note ? { text: note, undo: true } : null) }, [])
  const swap = (c: Content, note: string) => { back.current.push({ content: now.current, path: '*', t: 0 }); setContent(c); setSay({ text: note, undo: true }) }
  const undo = () => { const p = back.current.pop(); if (p) { setContent(p.content); setSay(null) } }
  const pick = (id: string) => { setTab(id); setQ(''); setLook(false); const s = SECTIONS.find(x => x.id === id); if (s) setHash(s.hash); form.current?.scrollTo(0, 0); scrollTo(0, 0) }
  const goTo = (path: string) => { const s = sectionOf(path); if (s) { pick(s.id); setJump({ path, n: Date.now() }) } }
  useEffect(() => { if (!jump) return; const t = setTimeout(() => { let p = jump.path, e: Element | null = null; while (p && !(e = document.querySelector(`[data-path="${CSS.escape(p)}"]`))) p = p.split('.').slice(0, -1).join('.'); if (!e) return; e.scrollIntoView({ block: 'center' }); (e.matches('input') ? (e as HTMLElement) : e.querySelector<HTMLElement>('input:not([hidden]), textarea, select'))?.focus({ preventScroll: true }) }, 80); return () => clearTimeout(t) }, [jump])
  const publish = async (over?: string) => {
    if (old) return
    if (checked.problems.length) { setTried(true); const n = checked.problems.length; setSay({ text: n === 1 ? 'One thing needs fixing before this can go live.' : `${n} things need fixing before this can go live.`, bad: true }); return goTo(checked.problems[0].path) }
    setBusy(true); const sent = content
    try { const d = await ask('content', 'PUT', { content: checked.content, version: over ?? live.version }); setLive(d); if (now.current === sent) setContent(d.content); setTried(false); setClash(false); setSay({ text: 'Published. The site is up to date.' }) }
    catch (x) { const e = x as Refused; if (e.code === 409) setClash(true); else if (e.code === 401) { keepDraft(content, live.version); return out() } else setSay({ text: e.message, bad: true }); if (e.problems?.length) { setTried(true); goTo(e.problems[0].path) } } finally { setBusy(false) }
  }
  const over = async () => { try { publish((await ask('content')).version) } catch (e) { setSay({ text: (e as Error).message, bad: true }) } }
  const theirs = async () => { try { const d = await ask('content'); setLive(d); setClash(false); swap(d.content, 'This is the published version now.') } catch (e) { setSay({ text: (e as Error).message, bad: true }) } }
  const found = useMemo(() => { const w = q.trim().toLowerCase(); if (w.length < 2) return []; const r = []; for (const s of SECTIONS) for (const t of texts(s.fields, s.path[0] ? content[s.path[0]] : content, s.path[0] ?? '', '')) if (t.text.toLowerCase().includes(w)) r.push({ ...t, section: s.name }); return r.slice(0, 60) }, [q, content])
  const section = SECTIONS.find(s => s.id === tab), wrong = (s: Section) => problems.some(p => keyOf(s).some(k => inside(k, p.path)))
  const shared = useMemo(() => ({ content, set, problems, jump, show: setHash }), [content, problems, jump])
  const names = [...['Pages', 'Everywhere'].map(g => ({ g, list: SECTIONS.filter(s => s.group === g) }))]
  return <Shared.Provider value={shared}><div className={'app' + (look ? ' look' : '')}>
    <header className="top"><strong>Jurassic Karts admin</strong><span className="status">{dirty ? 'Changes not published yet' : 'Everything is published'}</span>
      <span className="acts"><button type="button" className="b quiet only" aria-pressed={look} onClick={() => setLook(!look)}>{look ? 'Edit' : 'Preview'}</button><button type="button" className="b quiet" disabled={!back.current.length} onClick={undo}>Undo</button><button type="button" className="b quiet" disabled={!dirty} onClick={() => { setTried(false); swap(live.content, 'Changes discarded.') }}>Discard</button><button type="button" className="b go" disabled={!dirty || busy} onClick={() => publish()}>{busy ? 'Publishing' : 'Publish'}</button></span></header>
    <nav aria-label="What to edit"><input type="search" placeholder="Search the site's text" aria-label="Search the site's text" value={q} onChange={e => setQ(e.target.value)} />
      <select className="only" aria-label="What to edit" value={tab} onChange={e => pick(e.target.value)}>{names.map(n => <optgroup key={n.g} label={n.g}>{n.list.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</optgroup>)}<option value="past">Old versions</option></select>
      <div className="names">{names.map(n => <div key={n.g}><h2>{n.g}</h2><ul>{n.list.map(s => <li key={s.id}><button type="button" aria-current={tab === s.id || undefined} onClick={() => pick(s.id)}>{s.name}{wrong(s) && <i>Fix</i>}</button></li>)}</ul></div>)}
        <div><h2>More</h2><ul><li><button type="button" aria-current={tab === 'past' || undefined} onClick={() => pick('past')}>Old versions</button></li><li><a href="./" target="_blank" rel="noreferrer">Open the site</a></li><li><button type="button" onClick={() => ask('logout', 'POST').then(out, out)}>Sign out</button></li></ul></div></div></nav>
    <main ref={form}>
      {(old || clash) && <div className="note" role="alert"><p>{old ? 'You have changes from before, and the site has been published by someone else since.' : 'Someone else published changes while you were editing.'} Their version is kept under Old versions if you publish over it.</p><p><button type="button" className="b" onClick={() => { if (old) { swap(old.raw, 'These are your earlier changes.'); setOld(null) } else over() }}>{old ? 'Use my changes' : 'Publish mine'}</button><button type="button" className="b quiet" onClick={() => { if (old) { dropDraft(); setOld(null) } else theirs() }}>Use theirs</button></p></div>}
      {say && <div className={'note' + (say.bad ? ' wrong' : '')} role="status"><p>{say.text}</p>{say.undo && <button type="button" className="b quiet" onClick={undo}>Undo</button>}</div>}
      {old ? null : q.trim().length > 1 ? <><h1>Search</h1>{found.length ? <ul className="found">{found.map(r => <li key={r.path}><button type="button" onClick={() => goTo(r.path)}><span>{r.text.length > 140 ? r.text.slice(0, 140) + '…' : r.text}</span><small>{r.section}: {r.trail}</small></button></li>)}</ul> : <p>Nothing on the site says "{q.trim()}".</p>}</>
        : section ? <><h1>{section.name}</h1>{section.intro && <p className="lead">{section.intro}</p>}<Fields key={section.id} list={section.fields} path={section.path[0] ?? ''} value={section.path[0] ? content[section.path[0]] : content} /></>
          : <><h1>Old versions</h1><Past use={(c, w) => { setHash('home'); swap(c, `This is the site before ${w}. Publish to bring it back.`) }} /></>}
    </main>
    <Preview hash={hash} stamp={stamp} />
  </div></Shared.Provider>
}
function App() {
  const [state, setState] = useState<State | null>(null), [data, setData] = useState<{ content: Content; version: string } | null>(null), [bad, setBad] = useState<Refused | null>(null)
  const load = useCallback(async () => { try { setData(null); const s = await ask<State>('state'); if (s.signedIn) setData(await ask('content')); setState(s); setBad(null) } catch (e) { setBad(e as Refused) } }, [])
  useEffect(() => { load() }, [])
  if (bad) return <main className="door"><h1>The admin page cannot save here</h1><p>{bad.message}</p><p>On your own computer, start the site with <code>npm run dev</code> and open the address it shows, with /admin at the end.</p><button className="b" onClick={load}>Try again</button></main>
  if (!state) return null
  return state.signedIn && data ? <Editor first={data.content} version={data.version} out={load} /> : <Door key={String(state.ready)} state={state} done={load} />
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)

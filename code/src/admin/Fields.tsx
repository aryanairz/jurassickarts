import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type { Content, Day, Link } from '../content'
import { toSlug, type Field, type Problem } from '../../cms/schema'
import { Refused, upload } from './api'
export type Jump = { path: string; n: number } | null
type Shared = { content: Content; set: (path: string, value: unknown, note?: string) => void; problems: Problem[]; jump: Jump; show: (hash: string) => void }
export const Shared = createContext<Shared>(null!)
const at = (path: string, key: string) => (path ? path + '.' + key : key)
export const inside = (path: string, p: string) => p === path || p.startsWith(path + '.')
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
/** A label, its hint, the control, and what is wrong with it. */
function Row({ f, path, children, id, group }: { f: { label: string; hint?: string }; path: string; children: ReactNode; id?: string; group?: boolean }) {
  const { problems } = useContext(Shared), bad = problems.find(p => p.path === path || p.path === path + '.to')
  return <div className="row" data-path={path} role={group ? 'group' : undefined} aria-label={group ? f.label : undefined}>{group ? <span className="label">{f.label}</span> : <label className="label" htmlFor={id}>{f.label}</label>}{f.hint && <p className="hint">{f.hint}</p>}{children}{bad && <p className="bad">{bad.message}</p>}</div>
}
/** Where a link goes: something on the site, or any other address. */
function To({ value, onChange, none, id, label }: { value: string; onChange: (to: string) => void; none?: boolean; id?: string; label?: string }) {
  const { content: c } = useContext(Shared), m = c.menu
  const groups: [string, [string, string][]][] = [
    ['Links', [['book', 'Booking page'], ['waiver', 'Waiver page'], ['loyalty', 'Loyalty rewards page'], ['phone', 'Call us'], ['email', 'Email us']]],
    ['Pages', [['#home', 'Home'], ['#race', m.race], ['#parties', m.parties], ['#rides', m.rides], ['#games', m.games], ...c.places.filter(p => p.city).map(p => ['#games/' + toSlug(p.city), `${m.games} in ${p.city}`] as [string, string]), ['#visit', m.visit], ...c.pages.filter(p => p.slug || p.title).map(p => ['#' + (p.slug || toSlug(p.title)), p.title || p.slug] as [string, string]), ['#privacy', c.privacy.title], ['#terms', c.terms.title]]]]
  const known = groups.some(g => g[1].some(o => o[0] === value)), other = !!value && !known
  return <span className="to"><select id={id} aria-label={label} value={other ? '?' : value} onChange={e => onChange(e.target.value === '?' ? 'https://' : e.target.value)}>
    {(none || !value) && <option value="">{none ? 'No link' : 'Choose a page'}</option>}{groups.map(([g, o]) => <optgroup key={g} label={g}>{o.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</optgroup>)}<option value="?">Another web address</option></select>
    {other && <input type="url" aria-label="Web address" value={value} onChange={e => onChange(e.target.value)} />}</span>
}
function Picture({ value, onChange, id }: { value?: string; onChange: (v: string) => void; id: string }) {
  const [state, setState] = useState(''), box = useRef<HTMLInputElement>(null)
  return <div className="picture">{value && <img src={value} alt="" />}<div>
    <button type="button" className="b" disabled={state === '…'} onClick={() => box.current!.click()}>{state === '…' ? 'Uploading' : value ? 'Change picture' : 'Choose a picture'}</button>{value && <button type="button" className="b quiet" onClick={() => onChange('')}>Remove</button>}
    <input ref={box} id={id} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; setState('…'); try { onChange(await upload(f)); setState('') } catch (x) { setState(x instanceof Refused ? x.message : 'The picture could not be uploaded.') } }} />{state && state !== '…' && <p className="bad" role="alert">{state}</p>}</div></div>
}
function Hours({ value, onChange }: { value: Day[]; onChange: (v: Day[]) => void }) {
  const put = (i: number, d: Partial<Day>) => onChange(value.map((x, k) => (k === i ? { ...x, ...d } : x)))
  return <><ul className="hours">{value.map((d, i) => <li key={i}><label className="tick"><input type="checkbox" checked={!d.closed} onChange={e => put(i, { closed: !e.target.checked })} />{DAYS[i]}</label>{d.closed ? <span className="hint">Closed</span> : <span><input type="time" aria-label={DAYS[i] + ' opens'} value={d.open} onChange={e => put(i, { open: e.target.value })} /> to <input type="time" aria-label={DAYS[i] + ' closes'} value={d.close} onChange={e => put(i, { close: e.target.value })} /></span>}</li>)}</ul>
    <button type="button" className="b quiet" onClick={() => onChange(value.map((d, i) => (i > 1 && i < 6 ? { ...value[1] } : d)))}>Copy Monday to Tuesday through Friday</button></>
}
const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
const short = (f: Field) => f.kind === 'text' || f.kind === 'link' || f.kind === 'toggle' || f.kind === 'keep'
function List({ f, path, value }: { f: Extract<Field, { kind: 'list' }>; path: string; value: any[] }) {
  const { set, problems, jump, show, content } = useContext(Shared), [open, setOpen] = useState(-1), small = f.fields.length <= 3 && f.fields.every(short), full = !!f.max && value.length >= f.max, few = value.length <= (f.min ?? 0)
  useEffect(() => { if (!jump) return; const i = value.findIndex((_, k) => inside(path + '.' + k, jump.path)); if (i >= 0) setOpen(i) }, [jump])
  const page = path === 'pages' ? value[open] : null, hash = page ? page.slug || toSlug(page.title || '') : ''; useEffect(() => { if (hash && content.pages.length) show(hash) }, [hash])
  const name = (x: any, i: number) => x?.[f.title] || `New ${f.item}`
  const move = (i: number, by: number) => { const a = [...value]; [a[i], a[i + by]] = [a[i + by], a[i]]; set(path, a); setOpen(o => (o === i ? i + by : o === i + by ? i : o)) }
  const tools = (x: any, i: number) => f.fixed ? null : <span className="tools"><button type="button" title="Move up" aria-label={`Move ${name(x, i)} up`} disabled={!i} onClick={() => move(i, -1)}><Icon d="M10 16V4M5 9l5-5 5 5" /></button><button type="button" title="Move down" aria-label={`Move ${name(x, i)} down`} disabled={i === value.length - 1} onClick={() => move(i, 1)}><Icon d="M10 4v12M5 11l5 5 5-5" /></button><button type="button" title={few ? `Keep at least ${f.min}` : 'Delete'} aria-label={`Delete ${name(x, i)}`} disabled={few} onClick={() => { set(path, value.filter((_, k) => k !== i), `Deleted "${name(x, i)}".`); setOpen(o => (o === i ? -1 : o > i ? o - 1 : o)) }}><Icon d="M4 6h12M8 6V4h4v2M6 6l.7 10h6.6L14 6" /></button></span>
  return <Row f={f} path={path} group>
    {value.length > 0 && <ul className={small ? 'list small' : 'list'}>{value.map((x, i) => { const p = path + '.' + i, wrong = problems.some(q => inside(p, q.path))
      return small ? <li key={i} data-path={p}><div className="cells">{f.fields.map(g => g.kind === 'keep' ? null : g.kind === 'toggle' ? <label key={g.key} className="tick"><input type="checkbox" checked={!!x[g.key]} onChange={e => set(at(p, g.key), e.target.checked)} />{g.label}</label> : g.key === '' ? <To key="to" label={g.label} value={x.to || ''} onChange={v => set(p + '.to', v)} /> : <input key={g.key} data-path={at(p, g.key)} type="text" aria-label={g.label} placeholder={g.label} value={x[g.key] ?? ''} onChange={e => set(at(p, g.key), e.target.value)} />)}</div>{tools(x, i)}{problems.filter(q => inside(p, q.path)).slice(0, 1).map(q => <p key="bad" className="bad">{q.message}</p>)}</li>
        : <li key={i} data-path={p} className={open === i ? 'open' : ''}><div className="head"><button type="button" className="name" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}><Icon d={open === i ? 'M5 8l5 5 5-5' : 'M8 5l5 5-5 5'} /><span>{name(x, i)}</span>{wrong && <em>Needs fixing</em>}</button>{tools(x, i)}</div>{open === i && <div className="body"><Fields list={f.fields} path={p} value={x} /></div>}</li> })}</ul>}
    {!f.fixed && (full ? <p className="hint">There is room for {f.max}.</p> : <button type="button" className="b" onClick={() => { const n = value.length; set(path, [...value, structuredClone(f.blank ?? {})]); setOpen(n); setTimeout(() => (document.querySelector(`[data-path="${path}.${n}"]`)?.querySelector('.body input, .cells input') as HTMLElement)?.focus()) }}>Add {/^[aeiou]/.test(f.item) ? 'an' : 'a'} {f.item}</button>)}
  </Row>
}
function One({ f, path, value }: { f: Field; path: string; value: any }) {
  const { set, content } = useContext(Shared), id = useId(), put = (v: unknown) => set(path, v)
  switch (f.kind) {
    case 'text': case 'url': { const n = f.kind === 'text' ? f.max - (value ?? '').length : 99; return <Row f={f} path={path} id={id}><input id={id} type={f.kind === 'url' ? 'url' : 'text'} value={value ?? ''} onChange={e => put(e.target.value)} />{n < 10 && <p className={n < 0 ? 'bad' : 'hint'}>{n < 0 ? `${-n} characters too long` : `${n} characters left`}</p>}</Row> }
    case 'area': { const n = f.max - (value ?? '').length; return <Row f={f} path={path} id={id}><textarea id={id} rows={f.max > 1000 ? 8 : 3} value={value ?? ''} onChange={e => put(e.target.value)} />{n < 30 && <p className={n < 0 ? 'bad' : 'hint'}>{n < 0 ? `${-n} characters too long` : `${n} characters left`}</p>}</Row> }
    case 'lines': return <Row f={{ ...f, hint: f.hint ?? `One ${f.item} per line.` }} path={path} id={id}><textarea id={id} rows={Math.max(3, (value?.length ?? 0) + 1)} value={(value ?? []).join('\n')} onChange={e => put(e.target.value ? e.target.value.split('\n') : [])} /></Row>
    case 'number': return <Row f={f} path={path} id={id}><input id={id} className="num" type="number" min={f.min} max={f.max} value={value ?? ''} onChange={e => put(e.target.value === '' ? '' : Number(e.target.value))} /></Row>
    case 'toggle': return <div className="row" data-path={path}><label className="tick"><input type="checkbox" checked={!!value} onChange={e => put(e.target.checked)} />{f.label}</label>{f.hint && <p className="hint">{f.hint}</p>}</div>
    case 'link': { const l: Link = value ?? { label: '', to: '' }, own = l.to === 'phone' || l.to === 'email'; return <Row f={f} path={path} group><span className="pair"><To none label={f.label + ': goes to'} value={l.to} onChange={to => put(to ? { ...l, to } : undefined)} />{l.to && <input type="text" aria-label={f.label + ': words'} placeholder={own ? 'Words (or leave empty to show the ' + (l.to === 'phone' ? 'number' : 'address') + ')' : 'Words to show'} value={l.label} onChange={e => put({ ...l, label: e.target.value })} />}</span></Row> }
    case 'image': return <Row f={f} path={path} group><Picture id={id} value={value} onChange={put} /></Row>
    case 'hours': return <Row f={f} path={path} group><Hours value={value} onChange={put} /></Row>
    case 'slug': { const title = content.pages[+path.split('.')[1]]?.title ?? ''; return <Row f={{ ...f, hint: 'Links to this page use it. Changing it later breaks old links.' }} path={path} id={id}><span className="slug"><span>#</span><input id={id} type="text" placeholder={toSlug(title) || 'made from the title'} value={value ?? ''} onChange={e => put(e.target.value)} onBlur={e => put(toSlug(e.target.value))} /></span></Row> }
    case 'group': return <fieldset data-path={path}><legend>{f.label}</legend><Fields list={f.fields} path={path} value={value ?? {}} /></fieldset>
    case 'list': return <List f={f} path={path} value={value ?? []} />
    default: return null
  }
}
export const Fields = ({ list, path, value }: { list: Field[]; path: string; value: any }) => <>{list.map(f => <One key={f.key} f={f} path={at(path, f.key)} value={value?.[f.key]} />)}</>

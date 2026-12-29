import type { Content } from '../content'
import { DRAFT } from '../content'
import { check, type Problem } from '../../cms/schema'
export class Refused extends Error { constructor(public code: number, message: string, public problems: Problem[] = []) { super(message) } }
/** Asks the saving part of the server. Code 0 means there is none at this address. */
export async function ask<T = any>(what: string, method = 'GET', body?: unknown): Promise<T> {
  let r: Response, d: any
  try { r = await fetch('api/cms/' + what, { method, credentials: 'same-origin', body: body instanceof Blob ? body : body === undefined ? undefined : JSON.stringify(body) }) } catch { throw new Refused(0, 'The site could not be reached. Your changes are kept on this computer. Try again in a moment.') }
  try { d = await r.json() } catch { throw new Refused(0, 'Saving is not switched on at this address.') }
  if (!r.ok) throw new Refused(r.status, d.error || 'Something went wrong.', d.problems); return d
}
/** Unpublished changes stay in this browser. `raw` is what was typed, `content` is the tidy copy the preview shows. */
export type Draft = { raw: Content; content: Content; base: string }
export const readDraft = (): Draft | null => { try { const d = JSON.parse(localStorage.getItem(DRAFT) || ''); return d.raw && d.base ? d : null } catch { return null } }
export const keepDraft = (raw: Content, base: string) => { try { localStorage.setItem(DRAFT, JSON.stringify({ raw, base, content: check(raw).content })); return true } catch { return false } }
export const dropDraft = () => { try { localStorage.removeItem(DRAFT) } catch { /* storage is off */ } }
/** Makes a photo small enough for a web page, then sends it. */
export async function upload(file: File): Promise<string> {
  let bmp: ImageBitmap; try { bmp = await createImageBitmap(file) } catch { throw new Refused(415, 'That file is not a picture this browser can open. Use a JPG, PNG or WebP.') }
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close()
  const as = (type: string) => new Promise<Blob | null>(r => c.toBlob(r, type, 0.84)); let b = await as('image/webp'); if (b?.type !== 'image/webp') b = await as('image/jpeg')
  return (await ask<{ src: string }>('upload', 'POST', b)).src
}

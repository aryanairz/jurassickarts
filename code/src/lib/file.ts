// Pictures and shapes normally sit in files next to the page. In the one-file download they are packed inside the page itself.
export const packed = (globalThis as { __packed?: Record<string, string> }).__packed
export const pic = (p: string) => packed?.[p] ?? './' + p
/** Bytes of the 3D world that have arrived, counted as they come in, so a slow connection shows up early. */
export const meter = { got: 0 }
export async function grab(p: string, stop?: AbortSignal, cache?: RequestCache) {
  const r = await fetch('./' + p, { signal: stop, cache }); if (!r.ok || !r.body) throw new Error('missing ' + p)
  const parts: Uint8Array<ArrayBuffer>[] = [], rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); meter.got += value.length } return new Blob(parts)
}
export async function shape(p: string, stop?: AbortSignal, cache?: RequestCache) { const el = document.getElementById(p); return JSON.parse(el ? el.textContent! : await (await grab(p, stop, cache)).text()) }

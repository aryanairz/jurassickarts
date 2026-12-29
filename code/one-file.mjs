// packs the finished build into a single page: node one-file.mjs "Name.html"
import fs from 'fs'; import path from 'path'
const D = 'single', out = process.argv[2] || 'one-file.html', list = d => (fs.existsSync(path.join(D, d)) ? fs.readdirSync(path.join(D, d)) : []).map(f => d + '/' + f), b64 = p => fs.readFileSync(path.join(D, p)).toString('base64')
const uri = p => `data:image/${p.endsWith('.jpg') ? 'jpeg' : p.endsWith('.png') ? 'png' : 'webp'};base64,${b64(p)}`, pics = [...list('tex'), ...list('img'), ...list('uploads')], js = list('assets').filter(f => f.endsWith('.js')), css = list('assets').filter(f => f.endsWith('.css'))
if (js.length !== 1 || css.length !== 1) throw new Error('expected one script and one stylesheet, got ' + js + ' ' + css)
const style = fs.readFileSync(path.join(D, css[0]), 'utf8').replace(/url\(["']?(?:\.\.?\/)*\/?(tex\/[\w.-]+)["']?\)/g, (_, p) => `url(${uri(p)})`), code = fs.readFileSync(path.join(D, js[0]), 'utf8').replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')
let h = fs.readFileSync(path.join(D, 'index.html'), 'utf8').replace(/\s*<script type="module"[^>]*><\/script>/, '').replace(/\s*<link rel="(?:stylesheet|modulepreload)"[^>]*>/g, '')
const body = list('data').map(p => `<script type="application/json" id="${p}">${fs.readFileSync(path.join(D, p), 'utf8').replace(/</g, '\\u003c')}</script>`).join('\n') + `\n<script>window.__packed=${JSON.stringify(Object.fromEntries(pics.map(p => [p, uri(p)])))}</script>\n<script type="module">${code}</script>\n`
h = h.replace('</head>', () => `<style>${style}</style>\n</head>`).replace('</body>', () => body + '</body>'); fs.writeFileSync(out, h); console.log(out, (h.length / 1048576).toFixed(1), 'MB')

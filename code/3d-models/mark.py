# the wordmark: heavy narrow letters with a bite taken out of them, and the outline of our own track for the map
import numpy as np, json
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from shapely.geometry import Polygon, Point, MultiPolygon
from shapely.ops import unary_union
from shapely import affinity
f = TTFont('font/anybody-latin-standard-normal.woff2'); f.flavor = None; print({a.axisTag: (a.minValue, a.maxValue) for a in f['fvar'].axes}); F = instantiateVariableFont(f, dict(wght=900, wdth=68)); gs, cm, UP = F.getGlyphSet(), F.getBestCmap(), F['head'].unitsPerEm
kern = {}
def glyph(ch):
    pen = DecomposingRecordingPen(gs); gs[cm[ord(ch)]].draw(pen); cs, c = [], []; p0 = None
    for op, a in pen.value:
        if op == 'moveTo': c = [a[0]]; p0 = a[0]
        elif op == 'lineTo': c.append(a[0]); p0 = a[0]
        elif op == 'qCurveTo':
            pts = list(a); off, end = pts[:-1], pts[-1]
            for i, q in enumerate(off):
                e = end if i == len(off) - 1 else ((q[0] + off[i + 1][0]) / 2, (q[1] + off[i + 1][1]) / 2)
                for t in np.linspace(0, 1, 13)[1:]: c.append(((1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * q[0] + t * t * e[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * q[1] + t * t * e[1]))
                p0 = e
        elif op == 'curveTo':
            b, d, e = a
            for t in np.linspace(0, 1, 15)[1:]: c.append(tuple((1 - t) ** 3 * p0[k] + 3 * t * (1 - t) ** 2 * b[k] + 3 * t * t * (1 - t) * d[k] + t ** 3 * e[k] for k in (0, 1)))
            p0 = e
        elif op in ('closePath', 'endPath'): cs.append(c)
    g = None
    for r in sorted((Polygon(c).buffer(0) for c in cs if len(c) > 2), key=lambda q: -q.area): g = r if g is None else (g.difference(r) if g.contains(r.representative_point()) else g.union(r))
    return g, gs[cm[ord(ch)]].width
def word(s, track=-14):
    x, out = 0, []
    for ch in s: g, w = glyph(ch); out.append(affinity.translate(g, x, 0)); x += w + track
    return unary_union(out)
def bite(c, r, a0, a1, n, t):  # deep tooth marks along an arc, plus everything inside it
    c = np.array(c, float); A = np.radians(np.linspace(a0, a1, n)); teeth = [Point(*(c + r * np.array([np.cos(a), np.sin(a)]))).buffer(t * (1 + .12 * np.sin(i * 2.7)), quad_segs=24) for i, a in enumerate(A)]; return unary_union(teeth + [Point(*c).buffer(r, quad_segs=24)])
def path(g, H, x0=0., dec=1):
    out = []
    for q in (g.geoms if isinstance(g, MultiPolygon) else [g]):
        if q.area < 60: continue
        for r in [q.exterior] + list(q.interiors): out.append('M' + ' '.join(f'{(x - x0):.{dec}f} {(H - y):.{dec}f}' for x, y in list(r.simplify(.07).coords)[:-1]) + 'Z')
    return ''.join(out)
J, K = word('Jurassic'), word('Karts'); print('bounds', J.bounds, K.bounds); cap = J.bounds[3]
res = {}
def put(name, g): x0, y0, x1, y1 = g.bounds; s = 100 / (y1 - y0); g = affinity.scale(affinity.translate(g, -x0, -y0), s, s, origin=(0, 0)); res[name] = dict(d=path(g, 100.), w=round((x1 - x0) * s, 1), h=100); print(name, res[name]['w'], len(res[name]['d']))
# everyday logo: one line, bitten at the end
gap = 360; L = unary_union([J, affinity.translate(K, J.bounds[2] + gap, 0)]); x1 = L.bounds[2]
put('MARK', L.difference(bite((x1 + 250, 1010), 330, 158, 268, 5, 108)))
# two halves for the opening scene, the first one bitten by the T. rex that stands beside it
put('WORD_A', J.difference(bite((J.bounds[2] + 330, 900), 420, 150, 250, 5, 124))); kx = K.bounds[2]; put('WORD_B', K.difference(bite((kx + 250, 1010), 330, 158, 268, 5, 108)))  # never bite the K: it turns into an X
out = '// drawn from the Anybody typeface (SIL Open Font License) with a bite taken out, by model/mark.py\n' + ''.join(f"export const {k} = {{ d: '{v['d']}', w: {v['w']}, h: {v['h']} }}\n" for k, v in res.items())
open('/home/claude/karts/site/src/lib/mark.ts', 'w').write(out)
import cv2
im = np.full((900, 1500, 3), 60, np.uint8)
def draw(d, ox, oy, s):
    cs = [np.array([float(v) for v in q.replace('Z', '').split()]).reshape(-1, 2) * s + [ox, oy] for q in d.split('M')[1:]]; cv2.fillPoly(im, [np.round(c * 16).astype(np.int32) for c in cs], (240, 246, 244), cv2.LINE_AA, 4)
draw(res['MARK']['d'], 30, 30, 1.6); draw(res['WORD_A']['d'], 30, 260, 2.4); draw(res['WORD_B']['d'], 30, 560, 2.4); cv2.imwrite('out/mark.png', im)

import numpy as np, ctypes, cv2, time, json, os
import fast_simplification, xatlas
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import connected_components
from sculpt import *
u8 = ctypes.POINTER(ctypes.c_uint8)
def adj(n, f): i = np.r_[f[:, 0], f[:, 1], f[:, 2], f[:, 1], f[:, 2], f[:, 0]]; j = np.r_[f[:, 1], f[:, 2], f[:, 0], f[:, 0], f[:, 1], f[:, 2]]; A = coo_matrix((np.ones(len(i)), (i, j)), (n, n)).tocsr(); A.data[:] = 1; return A
def smooth(v, f, it=4, a=.5, b=-.53): A = adj(len(v), f); W = diags(1 / np.maximum(1, np.asarray(A.sum(1)).ravel())) @ A; v = v.astype(np.float64); 
def taubin(v, f, it=4, a=.5, b=-.53):
    A = adj(len(v), f); W = diags(1 / np.maximum(1, np.asarray(A.sum(1)).ravel())) @ A; v = v.astype(np.float64)
    for _ in range(it): v = v + a * (W @ v - v); v = v + b * (W @ v - v)
    return v
def biggest(v, f):
    n, l = connected_components(adj(len(v), f), directed=False); c = np.bincount(l); k = np.argmax(c); keep = l == k; m = np.cumsum(keep) - 1; f = f[keep[f[:, 0]]]; return v[keep], m[f], n
def project(m, v, it=8, e=.006, lim=.05):
    v0 = v.copy()
    for _ in range(it): d = m.ev(v); g = m.grad(v, e); v = v - .8 * np.clip(d, -lim, lim)[:, None] * g
    return v
class Warp:  # gives chosen regions more triangles and more texture
    def __init__(s, blobs, focus=None): s.b, s.f = blobs, focus
    def fwd(s, p):
        q = p.copy()
        for c, r0, r1, k in s.b: c = np.array(c); d = p - c; l = np.linalg.norm(d, axis=1); w = np.clip((r1 - l) / (r1 - r0), 0, 1); w = w * w * (3 - 2 * w); q = q + d * (k * w)[:, None]
        if s.f is not None: c, r0, be = s.f; d = q - np.array(c); l = np.linalg.norm(d, axis=1, keepdims=True); q = np.array(c) + d * (np.maximum(l, r0) / r0) ** -be * 1.6
        return q
    def inv(s, q, v, w):  # look the point up among the dense vertices, before and after warping
        from scipy.spatial import cKDTree
        d, i = cKDTree(w).query(q, 6); k = 1 / (d + 1e-4) ** 2; k /= k.sum(1, keepdims=True); p = (v[i] * k[..., None]).sum(1); r = q - (w[i] * k[..., None]).sum(1); sc = np.linalg.norm(w[i[:, 0]] - w[i[:, 5]], axis=1) / (np.linalg.norm(v[i[:, 0]] - v[i[:, 5]], axis=1) + 1e-9); return p + r / np.clip(sc, .5, 4)[:, None]
def lowpoly(m, h, target, warp, tau=4):
    t = time.time(); v, q = m.mesh(h); f = np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); v, f, n = biggest(v, f); v = taubin(v, f, tau); print('dense', len(v), len(f), 'parts', n, round(time.time() - t, 1), 's')
    w = warp.fwd(v) if warp else v; r = 1 - target / len(f); lv, lf = fast_simplification.simplify(w.astype(np.float32), f.astype(np.int32), r, agg=3); lv = lv.astype(np.float64)
    if warp: lv = warp.inv(lv, v, w)
    lv = project(m, lv)
    A = adj(len(lv), lf); W = diags(1 / np.maximum(1, np.asarray(A.sum(1)).ravel())) @ A
    for _ in range(3): lv = lv + .25 * (W @ lv - lv); lv = project(m, lv, 4)
    print('low', len(lv), len(lf), round(time.time() - t, 1), 's'); return lv, lf.astype(np.int64)
def unwrap(v, f, n, warp, size, pad=5, cost=3.0):
    a = xatlas.Atlas(); w = warp.fwd(v) if warp else v; a.add_mesh(w.astype(np.float32), f.astype(np.uint32), n.astype(np.float32)); co = xatlas.ChartOptions(); co.max_cost = cost; co.normal_deviation_weight = 1.2; co.roundness_weight = .02; co.straightness_weight = 3; co.normal_seam_weight = 1.; co.max_iterations = 3; co.max_chart_area = float(np.linalg.norm(np.cross(w[f[:, 1]] - w[f[:, 0]], w[f[:, 2]] - w[f[:, 0]]), axis=1).sum() / 2 / 14); po = xatlas.PackOptions(); po.resolution = size; po.padding = pad; po.bilinear = True; po.create_image = False; po.rotate_charts = True; po.bruteForce = False
    a.generate(co, po); best = (max(a.width, a.height), po.texels_per_unit)
    area = float(np.linalg.norm(np.cross(w[f[:, 1]] - w[f[:, 0]], w[f[:, 2]] - w[f[:, 0]]), axis=1).sum() / 2); t = size / area ** .5 * .86
    for _ in range(9):  # shrink until everything fits one square sheet
        a = xatlas.Atlas(); a.add_mesh(w.astype(np.float32), f.astype(np.uint32), n.astype(np.float32)); po.resolution = size; po.texels_per_unit = t; a.generate(co, po)
        if a.atlas_count == 1 and max(a.width, a.height) <= size: break
        t *= .955
    vm, fi, uv = a[0]; print('uv charts', a.chart_count, 'atlas', a.width, a.height, 'use', round(a.utilization, 3) if hasattr(a, 'utilization') else '')
    uv = uv * np.array([a.width, a.height]) / size if uv.max() <= 1.0001 else uv / size; return vm.astype(np.int64), fi.astype(np.int64), uv
def dilate(img, mask, it=24):
    img = img.copy(); known = mask > 0; k = np.ones((3, 3), np.float32)
    for _ in range(it):
        w = known.astype(np.float32); s = cv2.filter2D(img.astype(np.float32) * w[..., None], -1, k, borderType=cv2.BORDER_CONSTANT); c = cv2.filter2D(w, -1, k, borderType=cv2.BORDER_CONSTANT); new = (~known) & (c > 0); img[new] = (s[new] / c[new][:, None]).astype(np.uint8); known |= new
    img[~known] = img[mask > 0].mean(0).astype(np.uint8); return img
def bake(m, v, n, uv, f, att, size, style, sc, pal, cav, tongue, flush):
    t = time.time(); T = np.concatenate([uv[f], v[f], n[f], att[f]], 2).astype(np.float32); T = np.ascontiguousarray(T.reshape(len(f), 3, 14)); A, N, O, M = [np.zeros((size, size, 3), np.uint8) for _ in range(3)] + [np.zeros((size, size), np.uint8)]
    g = lambda a: a.ctypes.data_as(u8); cg = np.array(cav + [0], np.int32); fl = f32(flush).ravel() if len(flush) else f32([0]); L.sdf_bake(P(T), len(f), size, style, ctypes.c_float(sc), P(f32(pal).ravel()), cg.ctypes.data_as(ip), len(cav), tongue, P(fl), len(flush), g(A), g(N), g(O), g(M)); print('bake', size, round(time.time() - t, 1), 's', 'covered', round((M > 0).mean(), 3)); return [dilate(x, M) for x in (A, N, O)]
def chain_param(p, pts):  # arc length of the nearest point on a polyline
    pts = np.asarray(pts, float); seg = np.diff(pts, axis=0); ln = np.linalg.norm(seg, axis=1); cum = np.r_[0, np.cumsum(ln)]; best = np.full(len(p), 1e9); arc = np.zeros(len(p))
    for i in range(len(seg)): t = np.clip(((p - pts[i]) @ seg[i]) / ln[i] ** 2, 0, 1); d = np.linalg.norm(p - pts[i] - t[:, None] * seg[i], axis=1); k = d < best; best[k] = d[k]; arc[k] = cum[i] + t[k] * ln[i]
    return arc, cum, best
def spread(arc, joints, width):  # bone i covers joints[i]..joints[i+1]
    n = len(joints); W = np.zeros((len(arc), n)); sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); up = [np.ones(len(arc))] + [sm((arc - joints[i]) / width[i] + .5) for i in range(1, n)] + [np.zeros(len(arc))]
    for i in range(n): W[:, i] = np.clip(up[i] - up[i + 1], 0, 1)
    return W
sig = lambda x: 1 / (1 + np.exp(-np.clip(x, -30, 30)))
def relax(W, v, f, it=4):
    key = np.round(v, 5); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); n = inv.max() + 1; C = coo_matrix((np.ones(len(v)), (inv, np.arange(len(v)))), (n, len(v))).tocsr(); cnt = np.asarray(C.sum(1)).ravel(); w = (C @ W) / cnt[:, None]; A = adj(n, inv[f]); D = diags(1 / np.maximum(1, np.asarray(A.sum(1)).ravel())) @ A
    for _ in range(it): w = .5 * w + .5 * (D @ w)
    return w[inv]
def top4(W):
    I = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, I, 1); w /= w.sum(1, keepdims=True); q = np.floor(w * 255 + .5).astype(int); q[:, 0] += 255 - q.sum(1); return I.astype(np.uint8), q.astype(np.uint8)

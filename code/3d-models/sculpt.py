import ctypes, numpy as np
from scipy.interpolate import PchipInterpolator, CubicSpline
from PIL import Image
L = ctypes.CDLL('./libsdf.so'); fp = ctypes.POINTER(ctypes.c_float); ip = ctypes.POINTER(ctypes.c_int)
f32 = lambda a: np.ascontiguousarray(a, np.float32)
P = lambda a: a.ctypes.data_as(fp)
nz = lambda v: np.asarray(v, float) / (np.linalg.norm(v) + 1e-12)
class Model:
    def __init__(s): s.rows, s.names, s.cur, s.lid = [], [], None, 0
    def group(s, name, k=.12, op=0): s.names.append(name); s.cur = (len(s.names) - 1, op, k); return s
    def _row(s, ty, mirror, a, b, T, S, U, ra, rb, T2=(1, 0, 0), S2=(0, 1, 0), sa=0, sb=0): g, op, k = s.cur; s.rows.append([ty, g, op, mirror, k, *a, *b, *T, *S, *U, *ra, *rb, *T2, *S2, sa, sb, s.lid])
    def ell(s, c, r, T=(1, 0, 0), up=(0, 0, 1), mirror=1):
        T = nz(T); S = nz(np.cross(up, T)); U = np.cross(T, S); s._row(0, mirror, c, c, T, S, U, r, r); return s
    def loft(s, pts, n=40, up=(0, 0, 1), mirror=0, xf=None):
        s.lid += 1; p = np.asarray(pts, float); c = p[:, :3].copy()
        if xf is not None: c = np.array([xf(q) for q in c])
        t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; tt = np.linspace(0, t[-1], n + 1)
        C = CubicSpline(t, c, bc_type='natural')(tt) if len(p) > 2 else np.array([np.interp(tt, t, c[:, i]) for i in range(3)]).T
        R = PchipInterpolator(t, p[:, 3:6])(tt)
        D = np.array([nz(C[i + 1] - C[i]) for i in range(n)]); V = np.vstack([D[:1], [nz(D[i] + D[i - 1]) for i in range(1, n)], D[-1:]]); SS = np.array([nz(np.cross(up, v)) for v in V])
        sl = lambda i: 0 if i in (0, n) else float(np.linalg.norm(D[i] - D[i - 1]) * R[i].max() * 1.6 + .25 * np.linalg.norm(C[min(i + 1, n)] - C[i - 1]))
        for i in range(n): s._row(1, mirror, C[i], C[i + 1], V[i], SS[i], np.cross(V[i], SS[i]), R[i], R[i + 1], V[i + 1], SS[i + 1], sl(i), sl(i + 1))
        return s
    def tube(s, a, b, ra, rb, mirror=1, flat=1.): return s.loft([[*a, ra * flat, ra, ra], [*b, rb * flat, rb, rb]], n=1, up=(1, .01, .02), mirror=mirror)
    def setup(s, lo, hi, bs=.25): d = f32(s.rows); s.lo, s.hi = f32(lo), f32(hi); return L.sdf_setup(P(d), len(d), d.shape[1], P(s.lo), P(s.hi), ctypes.c_float(bs))
    def ev(s, p): p = f32(p); o = np.zeros(len(p), np.float32); L.sdf_eval(P(p), len(p), P(o)); return o
    def grad(s, p, e=.004): p = f32(p); o = np.zeros((len(p), 3), np.float32); L.sdf_grad(P(p), len(p), ctypes.c_float(e), P(o)); return o
    def groups(s, p): p = f32(p); o = np.zeros((len(p), len(s.names)), np.float32); L.sdf_groups(P(p), len(p), len(s.names), P(o)); return o
    def shot(s, eye, tgt, fov=30, W=900, H=560): im = np.zeros((H, W), np.uint8); L.sdf_render(P(f32(eye)), P(f32(tgt)), ctypes.c_float(fov), W, H, im.ctypes.data_as(ctypes.POINTER(ctypes.c_uint8))); return Image.fromarray(im)
    def mesh(s, h):
        a, b = ctypes.c_int(), ctypes.c_int(); r = L.sdf_mesh(ctypes.c_float(h), ctypes.byref(a), ctypes.byref(b)); assert r == 0
        v = np.zeros((a.value, 3), np.float32); q = np.zeros((b.value, 4), np.int32); L.sdf_get(P(v), q.ctypes.data_as(ip)); return v, q
def sheet(ims, cols=2, pad=4):
    w, h = ims[0].size; r = (len(ims) + cols - 1) // cols; o = Image.new('L', (cols * (w + pad), r * (h + pad)), 0)
    for i, m in enumerate(ims): o.paste(m, ((i % cols) * (w + pad), (i // cols) * (h + pad)))
    return o

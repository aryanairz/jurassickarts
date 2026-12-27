# every leaf is modelled as real curved geometry, then photographed straight on into one texture sheet
import numpy as np, cv2, sys, time
from embreex import rtcore_scene as rtcs
from embreex.mesh_construction import TriangleMesh
from noise import fbm
S = int(sys.argv[1]) if len(sys.argv) > 1 else 2048; K = S / 2048; rng = np.random.default_rng(4); NF = fbm(512, 2.2, 77)
nz = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
class Bag:
    def __init__(s): s.p, s.f, s.a, s.c, s.k = [], [], [], [], 0
    def grid(s, P, uv, col, kind, seed):  # P (n, m, 3), uv (n, m, 2)
        n, m = P.shape[:2]; i = np.arange(n * m).reshape(n, m); f = np.concatenate([np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:]], -1).reshape(-1, 3), np.stack([i[:-1, :-1], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 3)]); s.f.append(f + s.k); s.p.append(P.reshape(-1, 3)); s.k += n * m
        s.a.append(np.hstack([uv.reshape(-1, 2), np.full((n * m, 1), kind), np.full((n * m, 1), seed)])); s.c.append(np.tile(col, (n * m, 1)))
    def blade(s, b, d, up, L, w, prof=None, bend=0., fold=.25, twist=0., side=0., col=(.2, .3, .1), kind=0, n=10, lobes=0, ld=.0):
        b, d, up = np.array(b, float), nz(np.array(d, float)), np.array(up, float); sd = nz(np.cross(d, up)); up = np.cross(sd, d); t = np.linspace(0, 1, n + 1); pr = prof(t) if prof else np.sin(np.pi * np.clip(t, 0, 1) ** .75) ** .85; pr = pr * (1 - ld * (.5 + .5 * np.cos(t * lobes * 6.283))) if lobes else pr
        c = b + d * (L * t)[:, None] + up * (-bend * L * t ** 2)[:, None] + sd * (side * L * t ** 2)[:, None]; u = np.array([-1, -.55, 0, .55, 1.]); tw = twist * t; S_ = sd * np.cos(tw)[:, None] + up * np.sin(tw)[:, None]; U_ = -sd * np.sin(tw)[:, None] + up * np.cos(tw)[:, None]
        P = c[:, None] + S_[:, None] * (u[None, :, None] * (pr * w)[:, None, None]) + U_[:, None] * ((np.abs(u) * fold)[None, :, None] * (pr * w)[:, None, None]); s.grid(P, np.stack(np.broadcast_arrays(u[None], t[:, None]), -1), np.array(col), kind, rng.uniform())
    def rod(s, pts, r, col, kind=9):
        pts = np.asarray(pts, float); T = nz(np.gradient(pts, axis=0)); X = nz(np.cross(T, [0, 0, 1.]) + 1e-6); Y = np.cross(T, X); a = np.linspace(0, 2 * np.pi, 7); r = np.broadcast_to(r, len(pts)); P = pts[:, None] + (X[:, None] * np.cos(a)[None, :, None] + Y[:, None] * np.sin(a)[None, :, None]) * r[:, None, None]; s.grid(P, np.stack(np.broadcast_arrays(np.cos(a)[None], np.linspace(0, 1, len(pts))[:, None]), -1), np.array(col), kind, rng.uniform())
def shade(uv, kind, seed, col, P):
    u, v = uv[:, 0], uv[:, 1]; a = np.abs(u); smp = lambda f, o: NF[((P[:, 1] * f + o + seed * 7) * 512).astype(int) % 512, ((P[:, 0] * f + seed * 13) * 512).astype(int) % 512]; n1, n2 = smp(.55, 0), smp(3.1, .3); c = col.copy(); L = np.ones(len(u)); hue = (seed - .5)
    c = c * (1 + np.stack([.55 * hue, .22 * hue, .1 * hue], 1)); L *= .82 + .36 * n1 + .16 * (n2 - .5); H = np.zeros(len(u)); leaf = kind < 8
    vn = np.select([kind == 0, kind == 1, kind == 2, kind == 3, kind == 4, kind == 6], [9., 0, 0., 9., 13., 0.], 8.); vk = np.where(kind == 2, 34., vn); w = (v * vk + a * np.where(kind == 2, 1.2, 1.4)) % 1.; vein = np.where(vk > 0, np.exp(-((w - .5) / np.where(kind == 2, .20, .09)) ** 2), 0) * np.where(kind == 2, .35, 1); mid = np.exp(-(a / np.where(kind == 2, .045, .07)) ** 2) * leaf
    L *= 1 + (.16 * vein + .10 * (1 - vein) * -1) * leaf; c = c * (1 - .55 * mid[:, None]) + .55 * mid[:, None] * (c * 1.25 + np.array([.10, .10, .03])); H += -.25 * vein * leaf - .55 * mid
    ed = np.clip((a - .80) / .2, 0, 1) * np.clip((n2 - .45) * 4, 0, 1) * leaf; dead = np.clip((n1 - .66) * 5, 0, 1) * (kind == 0) * .5 + ed * .55; c = c * (1 - dead[:, None]) + dead[:, None] * np.array([.30, .22, .08]); return np.clip(c * L[:, None], 0, 1), H
def shoot(bag, w, h, x0, x1, y0, y1, ss=2):
    p, f, at, co = np.vstack(bag.p), np.vstack(bag.f), np.vstack(bag.a), np.vstack(bag.c); fn = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); vn = np.zeros_like(p); [np.add.at(vn, f[:, k], fn) for k in range(3)]; vn = nz(vn); sc = rtcs.EmbreeScene(); TriangleMesh(sc, p[f].astype(np.float32)); W, H = w * ss, h * ss
    X, Y = np.meshgrid(x0 + (np.arange(W) + .5) / W * (x1 - x0), y1 - (np.arange(H) + .5) / H * (y1 - y0)); o = np.stack([X.ravel(), Y.ravel(), np.full(W * H, 9.)], 1).astype(np.float32); d = np.tile(np.array([0, 0, -1], np.float32), (W * H, 1)); r = sc.run(o, d, query='INTERSECT', output=True); hit = r['primID'] >= 0; t = r['primID'][hit]; b1, b2 = r['u'][hit], r['v'][hit]; b = np.stack([1 - b1 - b2, b1, b2], 1)
    q = lambda A: (A[f[t]] * b[..., None]).sum(1); N = nz(q(vn)); N *= np.sign(N[:, 2:3]) + (N[:, 2:3] == 0); uv = q(at); P = q(p); c, hh = shade(uv[:, :2], at[f[t][:, 0], 2], at[f[t][:, 0], 3], q(co), P)
    ao = np.zeros(len(P)); T = nz(np.cross(N, [[.3, .9, .1]])); B = np.cross(N, T); span = (y1 - y0) * .10; NS = 10
    for i in range(NS): u1 = (i + .5) / NS; ph = i * 2.39996 + 6.283 * NF[(Y.ravel()[hit] * 3000).astype(int) % 512, (X.ravel()[hit] * 3000).astype(int) % 512]; rr = np.sqrt(u1); dd = T * (rr * np.cos(ph))[:, None] + B * (rr * np.sin(ph))[:, None] + N * np.sqrt(1 - u1); q_ = sc.run((P + N * span * .012).astype(np.float32), dd.astype(np.float32), query='INTERSECT', output=True); ao += np.where(q_['primID'] >= 0, np.clip(q_['tfar'] / span, 0, 1), 1)
    ao = (ao / NS) ** 1.1; im = np.zeros((H * W, 3), np.float32); al = np.zeros(H * W, np.float32); no = np.zeros((H * W, 3), np.float32); dp = np.zeros(H * W, np.float32); hm = np.zeros(H * W, np.float32); im[hit] = c * (.36 + .64 * ao)[:, None]; al[hit] = 1; no[hit] = N; hm[hit] = hh; g = hm.reshape(H, W); gx = cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3) * .10; gy = cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3) * .10; no = no.reshape(H, W, 3); no[..., 0] -= np.clip(gx, -.5, .5) * al.reshape(H, W); no[..., 1] += np.clip(gy, -.5, .5) * al.reshape(H, W)
    rs = lambda a: cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA); A = rs(al.reshape(H, W)); I = rs(im.reshape(H, W, 3)) / np.maximum(A, 1e-3)[..., None]; M = rs(no) / np.maximum(A, 1e-3)[..., None]; return I, A, nz(M)
def bleed(I, A, it=40):  # carry leaf colour outwards so small mips do not go dark
    k = (A > .25); I = I.copy(); ker = np.ones((5, 5), np.float32)
    for _ in range(it): w = k.astype(np.float32); s = cv2.filter2D(I * w[..., None], -1, ker, borderType=cv2.BORDER_REPLICATE); c = cv2.filter2D(w, -1, ker, borderType=cv2.BORDER_REPLICATE); n = (~k) & (c > 0); I[n] = s[n] / c[n][:, None]; k |= n
    I[~k] = I[A > .25].mean(0); return I
G1, G2, G3, G4 = (.105, .215, .040), (.085, .175, .045), (.150, .270, .055), (.075, .150, .040)
def fern():
    b = Bag(); b.rod([[0, t, .02 * t] for t in np.linspace(-.02, .98, 24)], np.linspace(.010, .002, 24), (.17, .13, .05))
    for i in range(33):
        t = .07 + .92 * (i / 32) ** .93; L = .225 * np.sin(np.pi * min(1, t * .93 + .07) ** .62) ** .75 + .008
        for sg in (1, -1): a = np.radians(72 - 26 * t + rng.normal() * 2.5); b.blade((0, t, .012), (sg * np.sin(a), np.cos(a), .10), (0, .15, 1), L * rng.uniform(.93, 1.05), .0175 * (1 - .45 * t), lambda x: np.clip(1 - x ** 2.6, 0, 1) ** .8 * np.clip(x * 14 + .55, 0, 1), bend=.16, fold=.30, side=-sg * .10, col=np.array(G1) * (1.0 + .45 * t), kind=1, n=30, lobes=11, ld=.62)
    return b, (-.25, .25, -.02, 1.0)
def palm():
    b = Bag(); b.rod([[0, t, 0] for t in np.linspace(-.02, .93, 24)], np.linspace(.013, .002, 24), (.24, .24, .08))
    for i in range(46):
        t = .10 + .85 * i / 45; L = .245 * np.sin(np.pi * (t * .86 + .10) ** .8) ** .7 + .035
        for sg in (1, -1): a = np.radians(58 - 34 * t + rng.normal() * 2.4); b.blade((0, t, .008), (sg * np.sin(a), np.cos(a), .22 + rng.normal() * .05), (-sg * .5, 0, 1), L * rng.uniform(.9, 1.04), .0088 * (1 - .3 * t), lambda x: np.clip(1 - x ** 3, 0, 1) * np.clip(x * 9 + .35, 0, 1), bend=.34 + rng.normal() * .05, fold=.55, side=-sg * .06, col=np.array(G2) * rng.uniform(.85, 1.35), kind=5, n=12)
    return b, (-.25, .25, -.02, 1.0)
def banana():
    b = Bag(); b.rod([[0, t, .012] for t in np.linspace(-.02, .97, 30)], np.linspace(.0125, .002, 30), (.30, .34, .12)); w = lambda t: .150 * np.clip(np.sin(np.pi * np.clip(t * .94 + .045, 0, 1) ** .72), 0, 1) ** .62
    for sg in (1, -1):
        t = .04
        while t < .985:
            dt = min(rng.uniform(.02, .11), .99 - t); n = 7; ts = np.linspace(t, t + dt, n); us = np.linspace(0, 1, 9); tilt = rng.normal() * .05; gap = rng.uniform(.0, .008); P = np.zeros((n, 9, 3))
            for j, x in enumerate(us): P[:, j, 0] = sg * x * w(ts); P[:, j, 1] = t + (ts - t) * (1 - gap / dt * x ** 2) + x * (.045 + tilt * x * .35); P[:, j, 2] = .05 * np.sin(x * 2.2) + tilt * x * .5 + .004 * np.sin(ts * 260)
            U_ = np.stack(np.broadcast_arrays(us[None] * sg, ts[:, None]), -1); b.grid(P, U_, np.array(G3) * rng.uniform(.86, 1.12), 2, rng.uniform(.35, .65)); t += dt
    return b, (-.1875, .1875, -.02, 1.03)
def taro():
    b = Bag(); th = np.linspace(-np.pi, np.pi, 73); r = np.linspace(0, 1, 12); a = np.abs(th); R = .30 + .36 * np.exp(-(a / .62) ** 2) + .16 * np.exp(-((a - 2.35) / .55) ** 2) - .20 * np.exp(-((a - np.pi) / .22) ** 2); R *= 1 + .018 * np.sin(a * 9); P = np.zeros((12, 73, 3))
    for i, q in enumerate(r): P[i, :, 0] = np.sin(th) * R * q; P[i, :, 1] = np.cos(th) * R * q; P[i, :, 2] = -.10 * q * q + .020 * np.cos(a * 7) * q + .05 * np.minimum(1, a) * q
    b.grid(P, np.stack(np.broadcast_arrays((np.abs(((th * 7 / np.pi / 1) % 1) - .5) * 2)[None], r[:, None]), -1), np.array(G1) * 1.05, 6, .5); b.rod([[0, y, .01 - .10 * (y / .66) ** 2 + .008] for y in np.linspace(0, .63, 14)], np.linspace(.010, .0015, 14), (.27, .34, .12))
    for k in (.62, 1.15, 1.75, 2.4):
        for sg in (1, -1): rr = np.interp(k, a[36:], R[36:]) * .93; b.rod([[sg * np.sin(k + .08 * x) * rr * x, np.cos(k + .08 * x) * rr * x, -.10 * x * x + .02 * np.cos(k * 7) * x + .05 * min(1, k) * x + .010] for x in np.linspace(0, 1, 10)], np.linspace(.0065, .001, 10), (.25, .33, .11))
    return b, (-.52, .52, -.36, .68)
def sprig(nl=17, L=.30, w=.075, col=G2, kind=3):
    b = Bag(); b.rod([[.03 * np.sin(t * 4), t, 0] for t in np.linspace(-.02, .80, 14)], np.linspace(.010, .003, 14), (.20, .15, .07))
    for i in range(nl): t = .10 + .74 * i / (nl - 1); sg = 1 if i % 2 else -1; a = np.radians(62 - 48 * t + rng.normal() * 9) if i < nl - 1 else 0; b.blade((.03 * np.sin(t * 4), t, .01 * (i % 3)), (sg * np.sin(a), np.cos(a), .15 + rng.normal() * .14), (rng.normal() * .25, .1, 1), L * rng.uniform(.75, 1.1) * (1 - .35 * t), w * rng.uniform(.85, 1.1) * (1 - .25 * t), None, bend=.22, fold=.22, twist=rng.normal() * .35, col=np.array(col) * rng.uniform(.8, 1.35), kind=kind, n=10)
    return b
def cluster(n, L, w, col, kind, seed):
    global rng; rng = np.random.default_rng(seed); b = Bag()
    for k in range(9): a = k / 9 * 6.283 + rng.normal() * .3; e = np.array([np.cos(a), np.sin(a)]) * rng.uniform(.55, .82); b.rod([[e[0] * t, e[1] * t + .06 * np.sin(t * 3 + k), -.25 + .10 * t] for t in np.linspace(0, 1, 9)], np.linspace(.013, .003, 9), (.17, .13, .08))
    for i in range(n):
        r = .86 * rng.uniform() ** .52; a = rng.uniform(0, 6.283); p = np.array([r * np.cos(a), r * np.sin(a), rng.uniform(-.24, .24) * (1 - r * .6)]); o = a + rng.normal() * .7; d = np.array([np.cos(o), np.sin(o) - .25, rng.normal() * .35]); up = np.array([rng.normal() * .45, rng.normal() * .45 + .1, 1]); b.blade(p, d, up, L * rng.uniform(.7, 1.15), w * rng.uniform(.8, 1.1), None, bend=rng.uniform(.05, .35), fold=.22, twist=rng.normal() * .4, col=np.array(col) * rng.uniform(.65, 1.5) * (1 + .5 * p[2] / .24 * .5), kind=kind, n=8)
    return b, (-1, 1, -1, 1)
def vine():
    b = Bag(); X = lambda t: .035 * np.sin(t * 5) + .015 * np.sin(t * 17)
    for o in (0, 1.7): b.rod([[X(t + o) * (1 if o == 0 else -.8), t, .01 * o] for t in np.linspace(-.02, 1.02, 60)], .0055, (.20, .16, .08))
    for i in range(44): t = rng.uniform(.0, 1.); sg = rng.choice([-1, 1]); a = rng.uniform(1.2, 2.7); b.blade((X(t), t, rng.uniform(0, .05)), (sg * np.sin(a), np.cos(a), .2), (rng.normal() * .3, .4, 1), rng.uniform(.045, .085), rng.uniform(.016, .028), None, bend=.3, fold=.2, col=np.array(G3) * rng.uniform(.6, 1.1), kind=3, n=8)
    return b, (-.125, .125, 0, 1.0)
def grass():
    b = Bag()
    for i in range(95): x = rng.normal() * .10; a = x * 2.4 + rng.normal() * .30; L = rng.uniform(.45, 1.0); b.blade((x, -.02, rng.uniform(-.1, .1)), (np.sin(a), np.cos(a), rng.normal() * .15), (0, 0, 1), L, rng.uniform(.008, .0165), lambda t: np.clip(1 - t ** 2.2, 0, 1) * .9 + .0, bend=rng.uniform(-.1, .1), side=np.sign(a) * rng.uniform(.05, .42), fold=.5, col=np.array(G3 if rng.uniform() < .7 else (.27, .25, .09)) * rng.uniform(.55, 1.15), kind=5, n=10)
    return b, (-.5, .5, 0, 1.0)
def creeper():
    b = Bag()
    for i in range(170): r = .47 * rng.uniform() ** .6; a = rng.uniform(0, 6.283); o = rng.uniform(0, 6.283); b.blade((r * np.cos(a), r * np.sin(a), rng.uniform(-.06, .06)), (np.cos(o), np.sin(o), .1), (rng.normal() * .3, rng.normal() * .3, 1), rng.uniform(.05, .10), rng.uniform(.018, .034), lambda t: np.sin(np.pi * np.clip(t, .02, 1) ** .9) ** .6, bend=.2, fold=.15, col=np.array(G1) * rng.uniform(.6, 1.4), kind=3, n=8)
    return b, (-.5, .5, -.5, .5)
def dead():
    b = Bag(); cs = [(.36, .20, .08), (.42, .28, .10), (.27, .16, .08), (.40, .32, .14), (.30, .25, .10), (.45, .24, .07)]
    for i in range(6): x, y = (i % 3 + .5) / 3, (i // 3 + .5) / 2; a = rng.uniform(-.5, .5); b.blade((x - .155 * np.sin(a), y - .20 * np.cos(a), 0), (np.sin(a), np.cos(a), .1), (rng.normal() * .2, 0, 1), .38, .085, None, bend=.12, fold=.35 * rng.choice([-1, 1]), twist=rng.normal() * .5, side=rng.normal() * .15, col=cs[i], kind=4, n=16)
    return b, (0, 1, 0, 1)
CELLS = dict(fern=(0, 0, 512, 1024), palm=(512, 0, 512, 1024), banana=(1024, 0, 384, 1024), taro=(1408, 0, 640, 640), sprig=(1408, 640, 640, 384), leafA=(0, 1024, 768, 768), leafB=(768, 1024, 640, 640), vine=(1408, 1024, 256, 1024), grass=(1664, 1024, 384, 512), creep=(1664, 1536, 384, 512), dead=(768, 1664, 640, 384), moss=(0, 1792, 768, 256))
def moss():
    b = Bag()
    for i in range(130): x = rng.uniform(0, 1); L = rng.uniform(.25, .95) * (.55 + .45 * np.sin(x * 9 + 1)); ph = rng.uniform(0, 6); b.rod([[x + .010 * np.sin(t * 9 + ph) + .02 * t * np.sin(ph), 1.02 - L * t, .01 * np.sin(ph)] for t in np.linspace(0, 1, 9)], np.linspace(.0032, .001, 9), np.array((.20, .22, .10)) * rng.uniform(.6, 1.3), 9)
    return b, (0, 1, 0, 1)
if __name__ == '__main__':
    t0 = time.time(); C = np.zeros((S, S, 3), np.float32); A = np.zeros((S, S), np.float32); N = np.zeros((S, S, 3), np.float32); N[..., 2] = 1
    B = dict(fern=fern, palm=palm, banana=banana, taro=taro, sprig=lambda: (sprig(), (-.5, .5, -.02, 1.0)), leafA=lambda: cluster(210, .34, .085, G4, 3, 8), leafB=lambda: cluster(330, .22, .075, G2, 3, 9), vine=vine, grass=grass, creep=creeper, dead=dead, moss=moss)
    for k, (x, y, w, h) in CELLS.items(): x, y, w, h = [int(round(q * K)) for q in (x, y, w, h)]; b, r = B[k](); g = max(2, int(4 * K)); I, a, n = shoot(b, w - 2 * g, h - 2 * g, *r); I = bleed(I, a); sl = np.s_[y + g:y + h - g, x + g:x + w - g]; C[y:y + h, x:x + w] = I.reshape(-1, 3).mean(0); C[sl] = I; A[sl] = a; N[sl] = n; print(k, round(a.mean(), 2), end=' ')
    srgb = np.clip(C, 0, 1) ** (1 / 2.2); im = np.dstack([srgb[..., ::-1], A]); out = '/home/claude/karts/site/public/tex/'; cv2.imwrite('out/leaf.png', (im * 255 + .5).astype(np.uint8)); cv2.imwrite(out + 'leaf.webp', (im * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88]); nn = ((N * .5 + .5) * 255 + .5).astype(np.uint8)[..., ::-1]; cv2.imwrite(out + 'leaf-n.webp', cv2.resize(nn, (S // 2, S // 2), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 86])
    bg = np.full((S, S, 3), .16, np.float32); cv2.imwrite('out/leaf.jpg', cv2.resize(((srgb[..., ::-1] * A[..., None] + bg * (1 - A[..., None])) * 255).astype(np.uint8), (1400, 1400), interpolation=cv2.INTER_AREA)); print('\n', round(time.time() - t0, 1), 's')

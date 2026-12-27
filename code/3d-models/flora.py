import numpy as np
from pack import *
from atlas import CELLS, nz
rng = np.random.default_rng(6); GOLD = 2.399963
class G:  # y-up from the start
    def __init__(s): s.P, s.N, s.U, s.C, s.W, s.F, s.k = [], [], [], [], [], [], 0
    def grid(s, P, uv, col, sway, N=None, wrap=False):
        n, m = P.shape[:2]
        if N is None: a = np.gradient(P, axis=0); b = np.gradient(P, axis=1); N = nz(np.cross(b, a))
        i = np.arange(n * m).reshape(n, m); f = np.concatenate([np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:]], -1).reshape(-1, 3), np.stack([i[:-1, :-1], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 3)])
        s.P.append(P.reshape(-1, 3)); s.N.append(N.reshape(-1, 3)); s.U.append(uv.reshape(-1, 2)); s.C.append(np.broadcast_to(col, (n, m, 3)).reshape(-1, 3)); s.W.append(np.broadcast_to(sway, (n, m)).reshape(-1)); s.F.append(f + s.k); s.k += n * m
    def puff(s, c, k=.6, up=.35):  # soften the shading: normals lean away from the middle of the plant
        c = np.array(c, float); i = len(s.P)
        for j in range(i): o = nz(s.P[j] - c + [0, up, 0]); n = s.N[j]; n = n * np.sign((n * o).sum(1, keepdims=True) + 1e-9); s.N[j] = nz(n * (1 - k) + o * k)
        return s
    def out(s): P, N, U, C, W, F = [np.concatenate(a) for a in (s.P, s.N, s.U, s.C, s.W, s.F)]; o = mesh(P, N, F, U, col=C, zup=False); q, _ = reorder(len(P), F); o['w'] = b64(np.clip(W[q] * 255 + .5, 0, 255).astype(np.uint8)); o['t'] = len(F); return o
def cuv(cell, s, t): x, y, w, h = CELLS[cell]; g = 4; return np.stack([(x + g + s * (w - 2 * g)) / 2048, (y + g + (1 - t) * (h - 2 * g)) / 2048], -1)
def arch(L, e0, e1, n, az, p=1.2, z0=0.):  # a stem that leaves at angle e0 and bends to e1
    t = np.linspace(0, 1, n + 1); e = np.radians(e0 + (e1 - e0) * t ** p); d = np.stack([np.cos(e) * np.cos(az), np.sin(e), np.cos(e) * np.sin(az)], -1); pts = np.vstack([[0, 0, 0], np.cumsum((d[1:] + d[:-1]) / 2 * L / n, 0)]); pts[:, 1] += z0; return pts, d, t
def frond(g, cell, L, hw, e0, e1, az, n=6, fold=.35, z0=0., off=(0, 0, 0), tone=1., sw=1., t0=0., roll=0., p=1.2, base=.45):
    pts, d, t = arch(L, e0, e1, n, az, p, z0); pts = pts + np.array(off); side = np.array([-np.sin(az), 0, np.cos(az)]); up = np.cross(side, d); up = nz(up); up *= np.sign(up[:, 1:2] + 1e-6); S = side * np.cos(roll) + up * np.sin(roll); u = np.array([-1, 0, 1.]); P = pts[:, None] + S[:, None] * (u * hw)[None, :, None] + up[:, None] * (np.abs(u) * fold * hw)[None, :, None]; uv = cuv(cell, np.broadcast_to((u + 1) / 2, (n + 1, 3)), np.broadcast_to((t0 + (1 - t0) * t)[:, None], (n + 1, 3))); c = tone * (base + (1 - base) * np.clip(t * 1.6, 0, 1))[:, None, None] * np.ones((1, 3, 3)); g.grid(P, uv, c, (sw * t ** 1.5)[:, None] * np.ones(3))
def tubeg(g, pts, r, uvs, col, sway, seg=7, cell=None):
    pts = np.asarray(pts, float); T = nz(np.gradient(pts, axis=0)); X = nz(np.cross(T, [.13, .1, 1.])); Y = np.cross(T, X); a = np.linspace(0, 2 * np.pi, seg + 1); r = np.broadcast_to(r, len(pts)); O = X[:, None] * np.cos(a)[None, :, None] + Y[:, None] * np.sin(a)[None, :, None]; P = pts[:, None] + O * r[:, None, None]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
    uv = np.stack(np.broadcast_arrays((a / 6.2832 * uvs[0])[None], (L * uvs[1])[:, None]), -1) if cell is None else cuv(cell[0], np.broadcast_to(cell[1] + .010 * np.cos(a)[None], (len(pts), seg + 1)), np.broadcast_to(np.linspace(cell[2], cell[3], len(pts))[:, None], (len(pts), seg + 1))); g.grid(P, uv, col, sway, O)
R = lambda a, b: rng.uniform(a, b)
M = {}
def fern(n, L):
    g = G()
    for i in range(n): k = i / n; l = L * R(.75, 1.1) * (1 - .25 * k); frond(g, 'fern', l, l * .235, 74 - 30 * (1 - k) + R(-8, 8), -30 - 25 * (1 - k) + R(-10, 10), i * GOLD + R(-.2, .2), 6, .30, .02, tone=R(.8, 1.12), roll=R(-.25, .25), sw=.5)
    return g.puff((0, .15, 0), .55).out()
M['fern'] = fern(15, 1.15); M['fernL'] = fern(17, 1.9)
def cycad(n, L, H=.35):
    g = G()
    for i in range(n): k = i / n; l = L * R(.8, 1.08) * (1 - .3 * k); frond(g, 'palm', l, l * .235, 82 - 52 * (1 - k) + R(-5, 5), 8 - 46 * (1 - k) + R(-8, 8), i * GOLD + R(-.15, .15), 6, .42, H, tone=R(.8, 1.12), roll=R(-.3, .3), sw=.4, p=1.5)
    return g.puff((0, H, 0), .5).out()
M['cycad'] = cycad(20, 1.75)
g = G()
for i in range(8): k = i / 8; l = R(1.9, 2.7) * (1 - .2 * k); az = i * GOLD + R(-.2, .2); frond(g, 'banana', l, l * .185, 84 - 24 * (1 - k) + R(-5, 5), -6 - 52 * (1 - k) + R(-12, 12), az, 9, .38, .55, tone=R(.85, 1.12), roll=R(-.5, .5), sw=.9, p=1.9)
tubeg(g, [[0, y, 0] for y in np.linspace(-.1, .95, 5)], np.linspace(.085, .045, 5), (0, 0), (.62, .60, .42), 0, 8, ('banana', .5, .10, .60)); M['banana'] = g.puff((0, .9, 0), .45).out()
def taro(n, S):
    g = G()
    for i in range(n):
        az = i * GOLD + R(-.3, .3); h = R(.35, 1.0) * S; o = R(.22, .62) * S * (1.15 - h / S * .5); top = np.array([o * np.cos(az), h, o * np.sin(az)]); st = [np.array([.03 * np.cos(az), -.05, .03 * np.sin(az)]) * (1 - t) ** 2 + 2 * t * (1 - t) * np.array([.10 * np.cos(az) * o, h * .95, .10 * np.sin(az) * o]) + t * t * top for t in np.linspace(0, 1, 6)]; tubeg(g, st, np.linspace(.013, .006, 6) * S ** .5, (0, 0), (.75, .8, .5), np.linspace(0, .5, 6)[:, None] ** 1.5, 5, ('taro', .5, .40, .90))
        s_ = R(.42, .68) * S; tilt = np.radians(R(18, 62)); f = np.array([np.cos(az) * np.cos(tilt), -np.sin(tilt), np.sin(az) * np.cos(tilt)]); sd = np.array([-np.sin(az), 0, np.cos(az)]); u_ = np.cross(sd, f); u_ *= np.sign(u_[1]); ys, xs = np.linspace(-.36, .68, 7), np.linspace(-.52, .52, 5); P = np.zeros((7, 5, 3)); tw = R(-.35, .35); sd2 = sd * np.cos(tw) + u_ * np.sin(tw)
        for a, y in enumerate(ys):
            for b, x in enumerate(xs): P[a, b] = top + f * (y * s_ * 1.25) + sd2 * (x * s_ * 1.2) + u_ * s_ * (-.28 * max(0, y) ** 2 - .10 * (y < 0) * y * y + .34 * abs(x) * (.55 - abs(x)))
        uv = cuv('taro', np.broadcast_to(np.linspace(0, 1, 5), (7, 5)), np.broadcast_to(np.linspace(0, 1, 7)[:, None], (7, 5))); g.grid(P, uv, R(.75, 1.12), .55 + .35 * np.linspace(0, 1, 7)[:, None])
    return g.puff((0, .1, 0), .30, .5).out()
M['taro'] = taro(9, 1.0)
def shrub(n, S):
    g = G()
    for i in range(n): az = i * GOLD; k = (i + .5) / n; e = np.degrees(np.arcsin(k)); l = S * R(.55, .85); o = np.array([np.cos(az) * np.cos(np.radians(e)), np.sin(np.radians(e)) * .9, np.sin(az) * np.cos(np.radians(e))]) * S * R(.18, .42); frond(g, 'sprig', l, l * .50, e + R(-14, 14), e - 50 + R(-18, 18), az + R(-.3, .3), 3, .25, .06, o, tone=R(.70, 1.15) * (.65 + .35 * k), sw=.7, roll=R(-.6, .6), base=.55)
    return g.puff((0, S * .15, 0), .65).out()
M['shrub'] = shrub(34, 1.15)
g = G()
for i in range(5): az = i * np.pi / 5 + R(-.2, .2); l = R(.55, .85); frond(g, 'grass', l, l * .50, 88 + R(-10, 10), 66 + R(-14, 14), az, 3, .1, -.03, (R(-.1, .1), 0, R(-.1, .1)), tone=R(.85, 1.1), sw=.7, base=.35)
M['grass'] = g.puff((0, -.3, 0), .75).out()
g = G()
for i in range(3): S_ = R(.8, 1.3); a = R(0, 6.28); c = np.array([R(-.4, .4), .035 + .02 * i, R(-.4, .4)]); q = np.linspace(-.5, .5, 5); X, Y = np.meshgrid(q, q); P = np.stack([c[0] + S_ * (X * np.cos(a) - Y * np.sin(a)), c[1] + .07 * np.exp(-(X ** 2 + Y ** 2) * 7) + R(-.01, .01) + .02 * np.sin(X * 9 + i) * np.cos(Y * 8), c[2] + S_ * (X * np.sin(a) + Y * np.cos(a))], -1); g.grid(P, cuv('creep', X + .5, Y + .5), R(.8, 1.1), .12, np.broadcast_to([0, 1., 0], P.shape))
M['creep'] = g.out()
def cards(g, cell, c, n, size, spread_, flat=.6, tone=(.7, 1.15), sw=.5):
    for i in range(n):
        o = nz(rng.normal(size=3)) * np.array(spread_) * R(.35, 1.) ** .6; nrm_ = nz(nz(o / np.array(spread_)) * (1 - flat) + np.array([R(-.5, .5), flat * 1.4, R(-.5, .5)])); a = R(0, 6.28); X = nz(np.cross(nrm_, [np.cos(a), .2, np.sin(a)])); Y = np.cross(nrm_, X); s_ = size * R(.75, 1.2) / 2; q = np.linspace(-1, 1, 3); U_, V_ = np.meshgrid(q, q); P = np.array(c) + o + (X * U_[..., None] + Y * V_[..., None]) * s_ - nrm_ * ((U_ ** 2 + V_ ** 2) * s_ * .20)[..., None]; k = np.clip((o[1] / spread_[1] + 1) / 2, 0, 1); g.grid(P, cuv(cell, (U_ + 1) / 2, (V_ + 1) / 2), R(*tone) * (.60 + .45 * k), sw, np.broadcast_to(nz(nz(o) + np.array([0, .4, 0])), P.shape))
def trunk(R0, H, butt, nb, bend, seed, n=22, m=17, taper=.45, zlo=-.4):
    r = np.random.default_rng(seed); g = G(); th = np.linspace(0, 2 * np.pi, n + 1); y = zlo + (H - zlo) * np.linspace(0, 1, m) ** 1.9; ph = r.uniform(0, 6.28, 8); az = r.uniform(0, 6.28); P = np.zeros((m, n + 1, 3)); C = np.zeros((m, n + 1, 3))
    for i, h in enumerate(y): k = max(0, h) / H; b = butt * np.exp(-max(0, h) / (R0 * 3.2)); lob = np.clip(np.cos(nb / 2 * (th + ph[0] + .15 * h)), 0, 1) ** 0; w = np.abs(np.cos(nb / 2 * (th + ph[0] + .10 * h))) ** 3.5; rr = R0 * (1 - taper * k) * (1 + .06 * np.sin(3 * th + ph[1] + h) + .04 * np.sin(7 * th + ph[2] - h * 1.3)) + b * w * R0; cx, cz = bend * k * k * H * np.cos(az) + .12 * R0 * np.sin(h * .8 + ph[3]), bend * k * k * H * np.sin(az) + .12 * R0 * np.cos(h * .7 + ph[4]); P[i] = np.stack([cx + rr * np.cos(th), np.full(n + 1, h), cz + rr * np.sin(th)], -1); C[i] = ((.42 + .58 * np.clip(h / 1.1, 0, 1)) * (.62 + .38 * (w if h < R0 * 5 else 1)))[..., None] if np.ndim(w) else 1
    a = np.gradient(P, axis=0); b_ = np.gradient(P, axis=1); b_[:, 0] = b_[:, -1] = (P[:, 1] - P[:, -2]) / 2; N = nz(np.cross(a, b_)); N *= np.sign((N * (P - P.mean(1, keepdims=True))).sum(-1, keepdims=True).mean()); rep = max(1, round(2 * np.pi * R0 / 1.1)); uv = np.stack(np.broadcast_arrays((th / (2 * np.pi) * rep)[None], (y / 2.2)[:, None]), -1); g.grid(P, uv, C, 0., N); return g, P[-1].mean(0), (az, bend)
for nm, R0, H, bt, nb, be, sd in (('bigA', .62, 17., 1.55, 7, .05, 3), ('bigB', .42, 15., .95, 5, .08, 8), ('thin', .17, 12., .5, 4, .10, 5)):
    g, top, _ = trunk(R0, H, bt, nb, be, sd, n=26 if R0 > .3 else 12)
    for k in range(5 if R0 > .3 else 3): a = k * GOLD + .4; h0 = H * R(.55, .85); f = h0 / H; b0 = np.array([be * f * f * H, h0, 0]) * [0, 1, 0] + top * [f * f, 0, f * f]; L_ = R(2.5, 4.5) * (1 if R0 > .3 else .55); tubeg(g, [b0 + np.array([np.cos(a) * L_ * t, L_ * (.55 * t - .1 * t * t), np.sin(a) * L_ * t]) for t in np.linspace(0, 1, 5)], np.linspace(R0 * .32, .03, 5), (1, .45), (.8, .8, .8), 0, 6)
    M[nm] = g.out(); c = G()
    if R0 > .3: cards(c, 'leafA', top * [1, .93, 1], 26, 3.6, (4.4, 2.4, 4.4)); cards(c, 'leafB', top * [.8, .72, .8], 14, 2.9, (4.2, 1.6, 4.2), tone=(.55, .95))
    else: cards(c, 'leafB', top * [1, .95, 1], 16, 2.3, (1.9, 1.7, 1.9)); cards(c, 'leafB', top * [.6, .60, .6], 6, 1.6, (1.5, 1.2, 1.5), tone=(.6, .95))
    M[nm + 'C'] = c.out()
g, top, _ = trunk(.05, 3.2, .3, 3, .10, 9, n=7, m=7); M['young'] = g.out(); c = G(); cards(c, 'leafB', top * [1, .92, 1], 13, 1.35, (1.05, .9, 1.05)); cards(c, 'leafA', top * [.7, .55, .7], 6, 1.2, (.8, .6, .8), tone=(.55, .9)); M['youngC'] = c.out()
g, top, _ = trunk(.17, 8.2, .35, 9, .13, 21, n=12, m=12, taper=.35); M['palmT'] = g.out(); c = G()
for i in range(22): k = i / 22; l = R(2.5, 3.2); frond(c, 'palm', l, l * .20, 80 - 78 * (1 - k) + R(-6, 6), -30 - 45 * (1 - k) + R(-8, 8), i * GOLD, 6, .45, 0, top - [0, .1, 0], tone=R(.75, 1.1) * (.6 + .4 * k), roll=R(-.3, .3), sw=.9, p=1.3)
M['palmC'] = c.puff(top - [0, .5, 0], .5).out()
c = G()
for k in range(3):
    x = (k - 1) * .22 + R(-.05, .05); L_ = R(6., 9.); n = 4
    for s_ in range(n): t = np.linspace(s_ / n, (s_ + 1) / n, 4); hw = L_ / n * .125; P = np.stack([np.stack([x + .10 * np.sin(t * 7 + k) + u * hw * np.cos(k * 1.9), -t * L_, .10 * np.cos(t * 5 + k) + u * hw * np.sin(k * 1.9)], -1) for u in (-1, 1)], 1); c.grid(P, cuv('vine', np.broadcast_to([0, 1.], (4, 2)), np.broadcast_to(np.linspace(1, 0, 4)[:, None], (4, 2))), R(.7, 1.05), (.3 + .7 * t)[:, None], np.broadcast_to([.2, .5, .8], P.shape))
M['vine'] = c.out()
def rock(seed, sq):
    import trimesh; m = trimesh.creation.icosphere(2); v = m.vertices.copy(); r = np.random.default_rng(seed); 
    for k in range(14): d = nz(r.normal(size=3)); h = r.uniform(.55, .92); o = v @ d; v = v - np.clip(o - h, 0, None)[:, None] * d * .88
    f = np.zeros(len(v))
    for k in range(7): d = r.normal(size=3) * (2 + k); f += np.sin(v @ d + r.uniform(0, 6)) * .07 / (1 + k * .5)
    v = v * (1 + f)[:, None] * np.array(sq); q = trimesh.Trimesh(v, m.faces, process=False); N = q.vertex_normals; g = G(); g.P, g.N, g.U, g.C, g.W, g.F, g.k = [v], [np.array(N)], [v[:, [0, 2]]], [np.repeat((.45 + .55 * np.clip(v[:, 1:2] / sq[1] * .8 + .7, 0, 1)), 3, 1)], [np.zeros(len(v))], [m.faces], len(v); return g.out()
M['rockA'] = rock(1, (1, .72, .85)); M['rockB'] = rock(2, (1.1, .55, .8))
g, top, _ = trunk(.34, 6., .25, 5, .02, 14, n=16, m=9, taper=.25, zlo=0.); M['log'] = g.out()
tot = {k: o['t'] for k, o in M.items()}; print(tot); print(save('flora', M))

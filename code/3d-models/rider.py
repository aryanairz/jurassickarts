import sys
from make import *
SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 1024
SHO, ELB, WRI = (-.165, .172, .735), (.010, .262, .520), (.262, .176, .628); HIP, KNE, ANK = (-.105, .095, .300), (.275, .200, .452), (.560, .232, .190)
WC = np.array([.300, 0, .640]); AX = nz((-.62, 0, .785)); WU = nz((.785, 0, .62)); GA = np.radians(14)  # the steering wheel's plane, and where the hands hold it
GP = WC + np.array([0, .158 * np.cos(GA), 0]) + WU * .150 * np.sin(GA); GR = nz(GP - WC); GT = nz(np.cross(AX, GR))  # grip point, outward, along the rim
def build():
    m = Model()
    m.group('torso', .045).loft([[-.132, 0, .355, .166, .126, .122], [-.142, 0, .39, .172, .130, .126], [-.160, 0, .46, .168, .125, .122], [-.176, 0, .59, .182, .128, .126], [-.172, 0, .695, .176, .115, .118], [-.156, 0, .765, .118, .088, .092], [-.140, 0, .815, .078, .074, .074]], n=80, up=(1, 0, 0))
    m.group('should', .06).ell((-.168, .150, .728), (.074, .070, .062)).ell((-.090, .085, .655), (.050, .085, .075))
    m.group('hood', .035).loft([[-.205, .112, .775, .040, .045, .045], [-.255, .062, .800, .050, .060, .055], [-.268, 0, .795, .058, .070, .062]], n=24, up=(0, 0, 1), mirror=1).loft([[-.070, .035, .765, .018, .020, .02], [-.085, .085, .775, .024, .026, .026], [-.150, .115, .785, .030, .034, .032], [-.215, .108, .782, .038, .042, .042]], n=30, up=(0, 0, 1), mirror=1)
    m.group('hem', .012).loft([[.020, 0, .268, .030, .018, .018], [-.005, .10, .262, .030, .018, .018], [-.090, .165, .258, .030, .018, .018], [-.180, .150, .262, .030, .018, .018], [-.245, .0, .270, .030, .018, .018]], n=60, up=(0, 0, 1), mirror=1)
    m.group('sleeve', .045).loft([[*SHO, .064, .070, .070], [-.085, .222, .628, .060, .064, .064], [*ELB, .055, .058, .062], [.130, .226, .575, .053, .056, .056], [.225, .190, .614, .044, .046, .046]], n=60, up=(0, 0, 1), mirror=1)
    m.group('cuff', .006).loft([[.218, .1925, .611, .0445, .0465, .0465], [.250, .1805, .624, .040, .042, .042]], n=8, mirror=1)
    m.group('hips', .05).ell((-.095, .072, .302), (.115, .096, .088), T=(1, 0, .2)).loft([[-.08, 0, .30, .10, .09, .08], [-.03, 0, .285, .08, .075, .07]], n=4)
    m.group('thigh', .05).loft([[*HIP, .086, .092, .090], [.06, .142, .368, .082, .088, .086], [.19, .182, .428, .072, .076, .078], [*KNE, .064, .062, .070], [.335, .206, .425, .061, .060, .064], [.45, .220, .310, .061, .062, .070], [.535, .230, .215, .063, .066, .068]], n=90, up=(0, 0, 1), mirror=1)
    m.group('jhem', .005).loft([[.524, .2285, .228, .064, .067, .070], [.546, .2310, .203, .063, .066, .069]], n=6, mirror=1)
    m.group('shoe', .022).loft([[.532, .234, .158, .034, .050, .036], [.590, .238, .186, .040, .054, .036], [.650, .243, .214, .044, .040, .034], [.710, .248, .238, .044, .032, .030], [.752, .252, .252, .034, .024, .022]], n=36, up=(-.38, 0, .92), mirror=1).ell((.558, .233, .205), (.040, .037, .050), T=(1, 0, 1.3))
    m.group('sole', .006).loft([[.530, .234, .130, .037, .013, .013], [.600, .239, .160, .040, .013, .013], [.665, .246, .190, .047, .013, .013], [.725, .251, .215, .045, .013, .013], [.768, .253, .236, .032, .012, .012]], n=36, up=(-.38, 0, .92), mirror=1)
    g = m.group('lace', .003)
    for t in np.linspace(0, 1, 5): c = np.array([.600 + .055 * t, .2395 + .004 * t, .226 + .020 * t]); g.loft([[c[0], c[1] - .026, c[2] - .010, .0035, .003, .003], [c[0] + .002, c[1], c[2] + .003, .0035, .003, .003], [c[0], c[1] + .026, c[2] - .010, .0035, .003, .003]], n=8, mirror=1)
    # gloves: palm behind the rim, fingers wrapped around it
    pc = GP - AX * -.0 + AX * .024 + GR * .002; m.group('palm', .016).ell(tuple(pc - GT * .002), (.040, .026, .019), T=tuple(GT), up=tuple(AX)).loft([[*WRI, .030, .026, .028], [*(pc * .45 + np.array(WRI) * .55), .033, .024, .026], [*(pc - GT * .004), .036, .018, .022]], n=14, up=tuple(AX), mirror=1).loft([[*(np.array(WRI) * 1.0), .036, .034, .034], [*(np.array(WRI) + np.array([-.028, .010, -.010])), .037, .035, .035]], n=6, up=tuple(AX), mirror=1)
    g = m.group('finger', .006)
    for i, o in enumerate((-.031, -.0105, .0105, .031)):
        rr = .0150 + .0105; ps = []
        for a in np.linspace(np.radians(80), np.radians(-115), 9): ps.append([*(GP - GT * o + (GR * np.cos(a) + AX * np.sin(a)) * rr * (1.03 if i in (1, 2) else 1)), .0098, .0104, .0100])
        g.loft(ps, n=22, up=tuple(GT), mirror=1)
    ps = [];
    for a in np.linspace(np.radians(100), np.radians(235), 6): ps.append([*(GP + GT * (.040 + .010 * (a - 1.7)) * 1.0 + (GR * np.cos(a) + AX * np.sin(a)) * .0260), .0108, .0112, .0112])
    m.group('thumb', .008).loft(ps, n=16, up=tuple(GT), mirror=1)
    m.group('neck', .02).loft([[-.140, 0, .80, .056, .058, .058], [-.115, 0, .885, .056, .058, .058]], n=4, up=(1, 0, 0))
    # helmet
    H = np.array([-.082, 0, .985]); h = lambda x, y, z: tuple(H + np.array([x, y, z])); T = (1, 0, -.10)
    m.group('shell', .030).ell(h(0, 0, .010), (.158, .126, .136), T=T, mirror=0).ell(h(-.030, 0, -.030), (.130, .120, .110), T=T, mirror=0).loft([[*h(-.02, .112, -.070), .020, .034, .034], [*h(.060, .098, -.082), .021, .032, .032], [*h(.118, .055, -.080), .022, .030, .032], [*h(.136, 0, -.076), .024, .030, .032]], n=36, up=(0, 0, 1), mirror=1)
    m.group('spoiler', .010).loft([[*h(-.110, 0, .098), .050, .006, .008], [*h(-.160, 0, .098), .056, .005, .006], [*h(-.196, 0, .106), .048, .004, .004]], n=16).loft([[*h(.060, .030, .137), .008, .007, .006], [*h(-.01, .034, .147), .010, .008, .007], [*h(-.085, .032, .128), .009, .006, .006]], n=20, mirror=1)
    m.group('port', .006, 1).loft([[*h(.004, .134, .008), .030, .038, .036], [*h(.080, .118, .006), .030, .042, .038], [*h(.140, .066, .002), .032, .045, .040], [*h(.166, 0, .0), .034, .046, .041]], n=40, up=(0, 0, 1), mirror=1)
    m.group('hollow', .010, 1).ell(h(-.012, 0, -.120), (.098, .082, .060), mirror=0); m.group('vent', .003, 1).ell(h(.158, 0, -.080), (.016, .036, .0055), T=(1, 0, 0)).ell(h(.092, .030, .118), (.022, .007, .010), T=(1, 0, -.6))
    m.group('visor', .002).ell(h(.002, 0, .010), (.149, .1185, .125), T=T, mirror=0); m.group('screw', .003).ell(h(.004, .121, .010), (.015, .006, .015)); m.group('trim', .003).loft([[*h(-.120, .0, -.118), .008, .007, .007], [*h(-.095, .070, -.122), .008, .007, .007], [*h(-.02, .103, -.112), .008, .007, .007], [*h(.060, .092, -.110), .008, .007, .007], [*h(.116, .045, -.105), .008, .007, .007], [*h(.128, 0, -.103), .008, .007, .007]], n=50, mirror=1)
    return m
m = build(); m.setup((-.36, -.42, .07), (.84, .42, 1.20), .045); G = {k: i for i, k in enumerate(m.names)}
if SIZE < 64: sheet([m.shot((2.2, 2.0, 1.0), (.12, 0, .62), 24, W=860, H=640), m.shot((.1, 3.3, .8), (.14, 0, .62), 22, W=860, H=640), m.shot((1.35, .75, 1.1), (.0, 0, .86), 24, W=860, H=640), m.shot((-1.8, 1.8, 1.3), (.05, 0, .62), 26, W=860, H=640)]).save('out/rider.png'); sys.exit()
warp = Warp([((.33, .16, .655), .09, .20, .55), ((.33, -.16, .655), .09, .20, .55), ((-.07, 0, .985), .18, .34, .30)])
v, f = lowpoly(m, .0042, 10500, warp, tau=2); n = m.grad(v, .0025)
fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
if (fn * n[f].mean(1)).sum(1).mean() < 0: f = f[:, ::-1]
vm, f, uv = unwrap(v, f, n, warp, SIZE, pad=3); v, n = v[vm], n[vm]
J = dict(hips=(-.105, 0, .30), spine=(-.150, 0, .43), chest=(-.172, 0, .60), neck=(-.145, 0, .80), head=(-.115, 0, .885)); PAR = dict(hips=None, spine='hips', chest='spine', neck='chest', head='neck')
for s_, k in ((1, 'L'), (-1, 'R')):
    for nm, p, par in (('arm', SHO, 'chest'), ('fore', ELB, 'arm'), ('hand', WRI, 'fore'), ('thigh', HIP, 'hips'), ('shin', KNE, 'thigh'), ('foot', ANK, 'shin')): J[nm + k] = (p[0], p[1] * s_, p[2]); PAR[nm + k] = par if par in ('chest', 'hips') else par + k
B = list(J); bi = {b: i for i, b in enumerate(B)}; D = m.groups(v); g = lambda *k: np.min([D[:, G[x]] for x in k], 0)
dHe = np.minimum.reduce([g('shell', 'spoiler', 'visor', 'screw', 'trim'), np.abs(g('port')), np.abs(g('hollow')) + .002]); dT = g('torso', 'hood', 'hem', 'should'); dN = g('neck'); dA = g('sleeve', 'cuff', 'palm', 'finger', 'thumb'); dL = g('hips', 'thigh', 'jhem', 'shoe', 'sole', 'lace')
wh = (dHe < np.minimum(dT, dN) + .001) * (v[:, 2] > .835) * 1.; wl = sig((dT - dL) / .010) * (1 - wh); wa = sig((dT - dA) / .010) * (v[:, 2] > .42) * (1 - wh) * (v[:, 2] < .82); wl *= (1 - wa)
W = np.zeros((len(v), len(B))); z = v[:, 2]; Ws = spread(z, [0, .42, .58, .80, .875], [1, .12, .12, .06, .03])
for i, b in enumerate(('hips', 'spine', 'chest', 'neck', 'head')): W[:, bi[b]] = Ws[:, i] * (1 - wh - wa - wl).clip(0)
W[:, bi['head']] += wh; s_att = z * 1.0; ca, sa = np.cos(np.arctan2(v[:, 1], v[:, 0] + .15)), np.sin(np.arctan2(v[:, 1], v[:, 0] + .15)); lim = np.zeros(len(v)); fold = np.full(len(v), .30)
bmp = lambda x, a, b, w: np.clip(1 - np.maximum(np.maximum(a - x, x - b), 0) / w, 0, 1)
def around(p, pts):  # angle around a limb
    pts = np.asarray(pts, float); a, c, _ = chain_param(p, pts); P0 = np.array([np.interp(a, c, pts[:, k]) for k in range(3)]).T; i = np.clip(np.searchsorted(c, a, 'right') - 1, 0, len(pts) - 2); T = pts[i + 1] - pts[i]; T /= np.linalg.norm(T, axis=1, keepdims=True); X = np.cross(T, [[0, 1., 0]]); X /= np.linalg.norm(X, axis=1, keepdims=True); Y = np.cross(T, X); r = p - P0; x, y = (r * X).sum(1), (r * Y).sum(1); l = np.hypot(x, y) + 1e-6; return a, c, x / l, y / l
AR, LG = [SHO, ELB, WRI, (.36, .165, .67)], [HIP, KNE, ANK, (.75, .25, .25)]
for k, sg in (('L', 1), ('R', -1)):
    side = (v[:, 1] * sg > 0) * 1.; pl = v * np.array([1, sg, 1])
    for ch_, pts, wg, so, wd in ((('arm', 'fore', 'hand'), AR, wa, 3., [1, .10, .035]), (('thigh', 'shin', 'foot'), LG, wl, 6., [1, .13, .05])):
        a, c, x, y = around(pl, pts); w = spread(a, [0, c[1], c[2]], wd); on = (wg * side) > .5
        for i, b in enumerate(ch_): W[:, bi[b + k]] += w[:, i] * wg * side
        s_att[on] = a[on] + so; ca[on] = x[on]; sa[on] = y[on]; lim[on] = 1; fold[on] = np.maximum.reduce([.30 + 0 * a, .95 * bmp(a, c[1] - .05, c[1] + .06, .10), .55 * bmp(a, 0, .05, .08), (.85 if ch_[0] == 'thigh' else .5) * bmp(a, c[2] - .10, c[2] - .02, .05)])[on]
fold = np.where(lim < .5, np.maximum(fold, .8 * bmp(z, .28, .42, .10)), fold); W /= np.maximum(1e-9, W.sum(1, keepdims=True)); hard = wh > .5; Wr = relax(W, v, f, 3); Wr[hard] = W[hard]; si, sw = top4(Wr); att = np.stack([ca, fold, lim, s_att, sa, 0 * z], 1); att[:, 1] = relax(att[:, 1:2], v, f, 3)[:, 0]
ROW = dict(torso=(0, 0), should=(0, 0), hood=(0, 0), hem=(0, 0), sleeve=(0, 0), cuff=(0, 0), hips=(2, 1), thigh=(2, 1), jhem=(2, 1), shoe=(3, 2), sole=(4, 2), lace=(9, 2), palm=(5, 2), finger=(5, 2), thumb=(5, 2), neck=(8, 0), shell=(1, 3), spoiler=(7, 3), visor=(6, 4), screw=(7, 3), trim=(7, 3)); mp = np.array([ROW.get(k, (-2 if k == 'hollow' else -1, 0)) for k in m.names], np.int32); L.sdf_cloth(np.ascontiguousarray(mp).ctypes.data_as(ip), len(mp))
c = lambda *x: [k / 255 for k in x]; pal = [c(168, 168, 168), c(214, 214, 214), c(52, 66, 96), c(38, 38, 42), c(222, 216, 200), c(30, 30, 33), c(8, 9, 11), c(20, 20, 22), c(24, 24, 28), c(226, 224, 216), c(0, 0, 0)]
A, N, O = bake(m, v, n, uv, f, att, SIZE, 3, 1., pal, [], -1, []); os.makedirs('out/rider', exist_ok=True)
for k, im in (('a', A), ('n', N), ('o', O)): cv2.imwrite(f'out/rider/{k}.png', im[..., ::-1])
Hc = np.array([-.082, 0, .985]); spikes = []
for i in range(8):
    a = np.radians(62 + i * 17.5); d = np.array([np.cos(a), 0, np.sin(a)]); b = Hc + np.array([.156, 0, .144]) * d + np.array([0, 0, .008]); l = .058 - .0042 * abs(i - 2.5) * 1.3; spikes.append(([list(b - d * .012), list(b + d * l * .35 + [-.004, 0, 0]), list(b + d * l * .75 + [-.014, 0, 0]), list(b + d * l + [-.024, 0, 0])], [.021, .016, .008, .0015], 'head', 4))
np.savez('out/rider/mesh.npz', v=v, n=n, uv=uv, f=f, si=si, sw=sw); json.dump(dict(bones=B, joint=[list(map(float, J[b])) for b in B], parent=[-1 if PAR[b] is None else bi[PAR[b]] for b in B], eye=[[0, 0, 0], 0], grip=[list(map(float, GP)), list(map(float, WRI))], horns=[[[list(map(float, q)) for q in p], [float(x) for x in r], b_, k_] for p, r, b_, k_ in spikes]), open('out/rider/rig.json', 'w')); print('verts', len(v), 'tris', len(f))

import sys
from make import *
SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 1024
TRUNK = [[-10.6, 0, 1.9, .05, .05, .05], [-8.6, 0, 2.35, .13, .14, .14], [-6.5, 0, 3.1, .26, .29, .28], [-4.5, 0, 4.0, .46, .52, .50], [-2.8, 0, 4.7, .74, .80, .85], [-1.2, 0, 5.05, 1.06, 1.0, 1.2], [.4, 0, 5.15, 1.28, 1.12, 1.45], [2.0, 0, 5.25, 1.33, 1.2, 1.55], [3.4, 0, 5.7, 1.10, 1.04, 1.35], [4.4, 0, 6.45, .80, .80, .95], [5.1, 0, 7.45, .58, .62, .66], [5.6, 0, 8.65, .45, .48, .50], [6.0, 0, 9.95, .37, .40, .41], [6.45, 0, 11.1, .32, .35, .35], [7.0, 0, 12.0, .29, .31, .31], [7.7, 0, 12.35, .27, .27, .28]]
F = [(3.0, .95, 5.0), (2.72, 1.12, 3.15), (2.95, 1.12, 1.45), (2.98, 1.12, .3)]; H = [(-.95, .8, 4.6), (-.35, 1.08, 2.9), (-.95, 1.08, 1.25), (-.80, 1.08, .3)]
def build():
    m = Model(); m.group('trunk', .4).loft(TRUNK, n=300); m.group('should', .55).ell((2.75, .70, 5.35), (.85, .42, 1.15)).ell((-.95, .55, 4.95), (1.05, .45, .95))
    m.group('fore', .30).loft([[*F[0], .48, .62, .62], [2.80, 1.08, 4.0, .40, .48, .50], [*F[1], .33, .37, .38], [2.86, 1.12, 2.3, .28, .31, .31], [*F[2], .25, .27, .28], [2.98, 1.12, .7, .27, .30, .30], [3.0, 1.12, .12, .36, .40, .40]], n=70, up=(1, 0, 0), mirror=1)
    m.group('hind', .30).loft([[*H[0], .60, .95, .95], [-.55, .98, 3.7, .50, .70, .72], [*H[1], .38, .46, .46], [-.75, 1.08, 2.0, .31, .36, .40], [*H[2], .27, .30, .33], [-.88, 1.08, .7, .30, .34, .34], [-.80, 1.08, .12, .38, .46, .42]], n=70, up=(1, 0, 0), mirror=1)
    m.group('skull', .10).loft([[7.45, 0, 12.42, .24, .24, .25], [7.80, 0, 12.44, .27, .27, .30], [8.10, 0, 12.36, .25, .20, .30], [8.45, 0, 12.20, .23, .15, .24], [8.80, 0, 12.06, .23, .13, .18], [9.0, 0, 11.98, .17, .09, .12]], n=40); m.group('crest', .12).ell((8.02, 0, 12.62), (.34, .13, .20), T=(1, 0, -.35), mirror=0); m.group('cheek', .1).ell((7.85, .20, 12.22), (.24, .07, .20))
    m.group('lipline', .03, 1).loft([[7.95, .27, 12.05, .015, .02, .02], [8.4, .235, 12.02, .015, .02, .02], [8.8, .20, 11.95, .015, .02, .02], [9.05, .06, 11.93, .015, .02, .02]], n=20, mirror=1); m.group('nos', .03, 1).ell((8.05, .10, 12.74), (.07, .03, .04)); m.group('orbit', .03, 1).ell((7.98, .255, 12.42), (.065, .05, .055)); m.group('lid', .02).ell((7.98, .245, 12.485), (.09, .03, .025))
    return m
m = build(); m.setup((-10.9, -2.0, -.1), (9.4, 2.0, 13.2), .4)
if SIZE < 64: sheet([m.shot((2, 34, 7), (-1, 0, 6), 28, W=860, H=500), m.shot((22, 14, 3), (1, 0, 6), 30, W=860, H=500), m.shot((11, 3.2, 12.4), (8, 0, 12.2), 26, W=860, H=500), m.shot((4, 13, 2.5), (1, 0, 3.4), 32, W=860, H=500)]).save('out/long.png'); sys.exit()
v, f = lowpoly(m, .06, 7000, Warp([((8.2, 0, 12.3), .8, 1.6, .7)]), tau=3); n = m.grad(v, .03)
fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
if (fn * n[f].mean(1)).sum(1).mean() < 0: f = f[:, ::-1]
vm, f, uv = unwrap(v, f, n, Warp([((8.2, 0, 12.3), .8, 1.6, .7)]), SIZE, pad=3); v, n = v[vm], n[vm]; G = {k: i for i, k in enumerate(m.names)}
J = dict(hips=(-.9, 0, 5.0), chest=(2.4, 0, 5.4), neck1=(4.1, 0, 6.2), neck2=(5.1, 0, 7.5), neck3=(5.75, 0, 9.1), neck4=(6.3, 0, 10.8), head=(7.4, 0, 12.3), tail1=(-2.5, 0, 4.8), tail2=(-4.8, 0, 3.9), tail3=(-7.2, 0, 2.85)); PAR = dict(hips=None, chest='hips', neck1='chest', neck2='neck1', neck3='neck2', neck4='neck3', head='neck4', tail1='hips', tail2='tail1', tail3='tail2')
for s_, k in ((1, 'L'), (-1, 'R')):
    for nm, p, par in (('fa', F[0], 'chest'), ('fb', F[1], 'fa'), ('fc', F[2], 'fb'), ('ha', H[0], 'hips'), ('hb', H[1], 'ha'), ('hc', H[2], 'hb')): J[nm + k] = (p[0], p[1] * s_, p[2]); PAR[nm + k] = par if par in ('chest', 'hips') else par + k
B = list(J); bi = {b: i for i, b in enumerate(B)}; D = m.groups(v); g = lambda *k: np.min([np.abs(D[:, G[x]]) if x in ('lipline', 'nos', 'orbit') else D[:, G[x]] for x in k], 0)
TR = np.array([r[:3] for r in TRUNK] + [[9.2, 0, 12.0]]); s, cum, _ = chain_param(v, TR); at = lambda x, z: chain_param(np.array([[x, 0, z]]), TR)[0][0]; dT = g('trunk', 'should')
wf = sig((dT - g('fore')) / .12) * (v[:, 2] < 5.4) * (v[:, 0] > 1.2); wh = sig((dT - g('hind')) / .14) * (v[:, 2] < 5.2) * (v[:, 0] <= 1.2)
W = np.zeros((len(v), len(B))); ch = ['tail3', 'tail2', 'tail1', 'hips', 'chest', 'neck1', 'neck2', 'neck3', 'neck4', 'head']; js = [-99] + [at(*q) for q in ((-7.2, 2.85), (-4.8, 3.9), (-2.5, 4.8), (.9, 5.2), (4.1, 6.2), (5.1, 7.5), (5.75, 9.1), (6.3, 10.8), (7.4, 12.3))]; Ws = spread(s, js, [1, 1.6, 1.6, 1.4, 2.4, 1.2, 1.0, 1.0, .9, .5])
for i, b in enumerate(ch): W[:, bi[b]] = Ws[:, i] * (1 - wf - wh).clip(0)
for k, sg in (('L', 1), ('R', -1)):
    side = (v[:, 1] * sg > 0) * 1.; pl = v * np.array([1, sg, 1])
    for ch_, pts, wg in (('f', F, wf), ('h', H, wh)):
        a, c, _ = chain_param(pl, pts); w = spread(a, [0, c[1], c[2]], [1, .7, .5])
        for i, b in enumerate('abc'): W[:, bi[ch_ + b + k]] += w[:, i] * wg * side
W /= np.maximum(1e-9, W.sum(1, keepdims=True)); W = relax(W, v, f, 5); si, sw = top4(W); head = np.clip(W[:, bi['head']], 0, 1); leg = np.clip((wf + wh) * np.clip((4.2 - v[:, 2]) / 1.6, 0, 1), 0, 1)
up = np.array([np.interp(s, cum, np.gradient(TR[:, k], cum)) for k in (0, 1, 2)]).T; up /= np.linalg.norm(up, axis=1, keepdims=True); U = np.stack([-up[:, 2], 0 * s, up[:, 0]], 1); cen = np.array([np.interp(s, cum, TR[:, k]) for k in (0, 1, 2)]).T; r_ = v - cen; dors = (r_ * U).sum(1) / (np.linalg.norm(r_, axis=1) + 1e-6); inner = np.clip(-n[:, 1] * np.sign(v[:, 1]), 0, 1); dors = dors * (1 - leg) + leg * (.1 - .7 * inner)
bmp = lambda x, a, b, w: np.clip(1 - np.maximum(np.maximum(a - x, x - b), 0) / w, 0, 1); fold = np.maximum.reduce([.8 * bmp(s, at(3.6, 5.9), at(7.2, 12.1), .8), .7 * np.exp(-((dT - g('fore', 'hind')) / .22) ** 2), .6 * leg * bmp(v[:, 2], 2.6, 3.6, .4), .3 + 0 * s])
att = np.stack([head, fold, leg, s, dors, 0 * s], 1); c = lambda *x: [k / 255 for k in x]
pal = [c(98, 104, 84), c(134, 132, 104), c(188, 178, 146), c(60, 62, 48), c(112, 112, 86), c(168, 116, 76), c(112, 108, 86), c(140, 122, 92), c(120, 60, 56), c(150, 90, 86), c(70, 64, 56)]
A, N, O = bake(m, v, n, uv, f, att, SIZE, 2, 2.3, pal, [G['nos'], G['orbit']], -1, [[8.02, 0, 12.7, .5, .2, .2, .5, 5]]); os.makedirs('out/long', exist_ok=True)
for k, im in (('a', A), ('n', N), ('o', O)): cv2.imwrite(f'out/long/{k}.png', im[..., ::-1])
np.savez('out/long/mesh.npz', v=v, n=n, uv=uv, f=f, si=si, sw=sw); json.dump(dict(bones=B, joint=[list(map(float, J[b])) for b in B], parent=[-1 if PAR[b] is None else bi[PAR[b]] for b in B], eye=[[7.98, .225, 12.42], .058], horns=[]), open('out/long/rig.json', 'w')); print('verts', len(v), 'tris', len(f))

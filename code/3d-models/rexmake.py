import sys
from rex import *; from make import *
SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 1024
m = build(); m.setup(LO, HI_, .16); G = {n: i for i, n in enumerate(m.names)}
warp = Warp([((.42, .635, .15), .45, 1.6, .55), ((.42, -.635, .15), .45, 1.6, .55), ((2.2, .68, 1.95), .25, .8, .4), ((2.2, -.68, 1.95), .25, .8, .4)], focus=((3.95, 0, 3.75), .95, .36))
v, f = lowpoly(m, .0165, 21000, warp); n = m.grad(v, .014)
fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); flip = (fn * n[f].mean(1)).sum(1).mean() < 0
if flip: f = f[:, ::-1]
vm, f, uv = unwrap(v, f, n, warp, SIZE, pad=4 if SIZE < 2000 else 7); v, n = v[vm], n[vm]
# --- skeleton
J = dict(hips=(0, 0, 3.05), spine=(.95, 0, 2.98), chest=(1.75, 0, 3.0), neck1=(2.40, 0, 3.22), neck2=(2.86, 0, 3.60), head=tuple(HEAD), jaw=tuple(hw(HINGE)),
    tail1=(-.75, 0, 3.05), tail2=(-1.7, 0, 3.08), tail3=(-2.75, 0, 3.09), tail4=(-3.85, 0, 3.14), tail5=(-4.95, 0, 3.20), tail6=(-6.0, 0, 3.27))
PAR = dict(hips=None, spine='hips', chest='spine', neck1='chest', neck2='neck1', head='neck2', jaw='head', tail1='hips', tail2='tail1', tail3='tail2', tail4='tail3', tail5='tail4', tail6='tail5')
for s_, k in ((1, 'L'), (-1, 'R')):
    for nme, p, par in (('femur', (.02, .46, 3.0), 'hips'), ('tibia', (.62, .68, 2.02), 'femur'), ('meta', (-.20, .615, 1.0), 'tibia'), ('toe', (.08, .635, .20), 'meta'), ('arm', (2.02, .60, 2.66), 'chest'), ('fore', (1.90, .72, 2.18), 'arm'), ('hand', (2.24, .67, 1.97), 'fore')): J[nme + k] = (p[0], p[1] * s_, p[2]); PAR[nme + k] = par if par in ('hips', 'chest') else par + k
B = list(J); bi = {b: i for i, b in enumerate(B)}
D = m.groups(v); g = lambda *k: np.min([np.abs(D[:, G[x]]) if x in ('mouthroof', 'mouthfloor', 'orbit', 'nostril', 'gullet', 'ear') else D[:, G[x]] for x in k], 0)
dT = g('trunk', 'hump', 'neckside', 'chest', 'caudo', 'throat'); dHU = g('skull', 'snout', 'maxilla', 'lip', 'brow', 'nasal', 'cheek', 'lids', 'mouthroof', 'orbit', 'nostril', 'ear', 'gullet'); dJ = g('jaw', 'jawwall', 'tongue', 'mouthfloor'); dJ = np.minimum(dJ, D[:, G['jawmuscle']] + .03); dHU = np.minimum(dHU, D[:, G['jawmuscle']] + .03)
dL = g('thigh', 'knee', 'shin', 'meta', 'toes', 'hallux'); dA = g('arm', 'hand')
wl = np.maximum(sig((dT - dL) / .085), (v[:, 2] < 1.75) * 1.); wa = sig((dT - dA) / .035) * (v[:, 0] > 1.4) * (1 - wl); wh = sig((dT - np.minimum(dHU, dJ)) / .05) * (v[:, 0] > 2.6); wj = sig((dHU - dJ) / .022)
TR = np.array([r[:3] for r in [[-7.0, 0, 3.30], [-6.1, 0, 3.27], [-5.1, 0, 3.21], [-4.1, 0, 3.15], [-3.1, 0, 3.10], [-2.1, 0, 3.08], [-1.3, 0, 3.07], [-.6, 0, 3.05], [0, 0, 3.0], [.75, 0, 2.93], [1.35, 0, 2.90], [1.9, 0, 2.97], [2.35, 0, 3.17], [2.72, 0, 3.46], [3.02, 0, 3.74], [3.30, 0, 3.96], [4.9, 0, 3.9]]])
s, cum, dist = chain_param(v, TR); s0 = cum[8]; s = s - s0
spine = ['tail6', 'tail5', 'tail4', 'tail3', 'tail2', 'tail1', 'hips', 'spine', 'chest', 'neck1', 'neck2', 'head']; js = [-99, -4.95, -3.85, -2.75, -1.7, -.75, -.28, .8, 1.6, 2.35, 2.95, 3.55]; Ws = spread(s, js, [1, 1.0, 1.0, 1.0, .95, .8, .5, .8, .7, .6, .5, .45])
W = np.zeros((len(v), len(B)))
for i, b in enumerate(spine): W[:, bi[b]] += Ws[:, i] * (1 - wh)
W[:, bi['head']] += wh * (1 - wj); W[:, bi['jaw']] += wh * wj; W *= (1 - wl - wa).clip(0)[:, None]
for k, sg in (('L', 1), ('R', -1)):
    side = (v[:, 1] * sg > 0) * 1.; pl = v * np.array([1, sg, 1])
    a, c, _ = chain_param(pl, [(.02, .46, 3.0), (.62, .68, 2.02), (-.20, .615, 1.0), (.08, .635, .20), (.9, .635, .08)]); w = spread(a, [0, c[1], c[2], c[3]], [1, .42, .26, .20])
    for i, b in enumerate(('femur', 'tibia', 'meta', 'toe')): W[:, bi[b + k]] += w[:, i] * wl * side
    a, c, _ = chain_param(pl, [(2.02, .60, 2.66), (1.90, .72, 2.18), (2.24, .67, 1.97), (2.45, .67, 1.84)]); w = spread(a, [0, c[1], c[2]], [1, .16, .08])
    for i, b in enumerate(('arm', 'fore', 'hand')): W[:, bi[b + k]] += w[:, i] * wa * side
W /= W.sum(1, keepdims=True); W = relax(W, v, f, 5); si, sw = top4(W)
# --- a low ridge of spines from the neck to the tail
ridge = []; rng = np.random.default_rng(7); xs = -6.4
from scipy.interpolate import interp1d
topv = np.abs(v[:, 1]) < .10; tx, tz = v[topv, 0], v[topv, 2]; hi = n[topv, 2] > .3; tx, tz = tx[hi], tz[hi]
while xs < 2.95:
    near = np.abs(tx - xs) < .09
    if near.any():
        z = tz[near].max(); h_ = .030 + .062 * np.exp(-((xs - 2.0) / 1.5) ** 2) + .030 * np.exp(-((xs + 1.2) / 2.0) ** 2); h_ *= rng.uniform(.7, 1.15); y = rng.uniform(-.012, .012); b_ = np.array([xs, y, z - .02]); k_ = np.argmin(np.abs(s[np.abs(v[:, 0] - xs) < .15].mean() - np.array([-6, -5.4, -4.4, -3.3, -2.2, -1.2, -.5, .25, 1.2, 1.95, 2.65, 3.2]))) if (np.abs(v[:, 0] - xs) < .15).any() else 0
        ridge.append(([list(b_), list(b_ + [-.012, 0, .4 * h_ + .02]), list(b_ + [-.045, 0, .85 * h_ + .02]), list(b_ + [-.075, 0, h_ + .02])], [h_ * .55, h_ * .42, h_ * .2, .003], spine[k_], 2))
    xs += rng.uniform(.085, .125)
# --- attributes for painting
head = np.clip(W[:, bi['head']] + W[:, bi['jaw']], 0, 1); leg = wl * np.clip((2.75 - v[:, 2]) / .8, 0, 1); up = np.array([np.interp(s + s0, cum, np.gradient(TR[:, k], cum)) for k in (0, 1, 2)]).T; up /= np.linalg.norm(up, axis=1, keepdims=True); U = np.stack([-up[:, 2], 0 * s, up[:, 0]], 1)
cen = np.array([np.interp(s + s0, cum, TR[:, k]) for k in (0, 1, 2)]).T; r_ = v - cen; r_[:, 0] *= .3; dors = (r_ * U).sum(1) / (np.linalg.norm(r_, axis=1) + 1e-6); inner = np.clip(-n[:, 1] * np.sign(v[:, 1]), 0, 1); dors = dors * (1 - leg) + leg * (.15 - .75 * inner)
bump = lambda x, a, b, w: np.clip(1 - np.maximum(np.maximum(a - x, x - b), 0) / w, 0, 1)
fold = np.maximum.reduce([.95 * bump(s, 1.9, 3.35, .5) * (1 - .8 * head), .75 * np.exp(-((dT - dL) / .12) ** 2) * (v[:, 2] > 2.0), .55 * bump(v[:, 2], .85, 1.15, .15) * wl, .6 * bump(v[:, 2], 1.85, 2.15, .15) * wl, .35 * bump(s, -2.2, -.6, .8), .18 + 0 * s]); fold = np.maximum(fold, .55 * np.exp(-((dT - dA) / .10) ** 2) * (v[:, 0] > 1.4))
att = np.stack([head, fold, leg, s, dors, 0 * s], 1)
c = lambda *x: [k / 255 for k in x]
pal = [c(70, 62, 41), c(128, 106, 68), c(190, 168, 124), c(36, 30, 23), c(100, 83, 56), c(196, 84, 28), c(84, 74, 58), c(150, 126, 94), c(150, 62, 58), c(176, 92, 88), c(46, 40, 34)]
fl = lambda p, r, k: [*hw(p), *(HS * np.array(r)), k, 5]
flush = [fl((.40, .28, .37), (.26, .13, .10), .85), fl((.85, .03, .30), (.36, .12, .09), .60), fl((.16, .32, .30), (.18, .13, .12), .55), [2.9, .0, 4.15, .75, .22, .30, .45, 5]]
A, N, O = bake(m, v, n, uv, f, att, SIZE, 0, 1.0, pal, [G['mouthroof'], G['mouthfloor'], G['gullet']], G['tongue'], flush)
os.makedirs('out/rex', exist_ok=True)
for k, im in (('a', A), ('n', N), ('o', O)): cv2.imwrite(f'out/rex/{k}.png', im[..., ::-1])
np.savez('out/rex/mesh.npz', v=v, n=n, uv=uv, f=f, si=si, sw=sw); json.dump(dict(bones=B, joint=[list(map(float, J[b])) for b in B], parent=[-1 if PAR[b] is None else bi[PAR[b]] for b in B], eye=[list(map(float, hw(EYE))), ER * HS], horns=[[[list(map(float, q)) for q in p], [float(x) for x in r], b_, k_] for p, r, b_, k_ in horns() + ridge]), open('out/rex/rig.json', 'w'))
print('verts', len(v), 'tris', len(f), 'bones', len(B))

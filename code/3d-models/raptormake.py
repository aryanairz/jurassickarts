import sys
from raptor import *; from make import *
SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 1024
m = build(); m.setup(LO, HI_, .065); G = {n: i for i, n in enumerate(m.names)}
warp = Warp([((.13, .165, .05), .14, .5, .6), ((.13, -.165, .05), .14, .5, .6), ((.92, .19, .87), .12, .32, .5), ((.92, -.19, .87), .12, .32, .5)], focus=((1.38, 0, 1.70), .31, .40))
v, f = lowpoly(m, .0056, 9000, warp, tau=3); n = m.grad(v, .004)
fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
if (fn * n[f].mean(1)).sum(1).mean() < 0: f = f[:, ::-1]
vm, f, uv = unwrap(v, f, n, warp, SIZE, pad=3 if SIZE < 2000 else 5); v, n = v[vm], n[vm]
J = dict(hips=(0, 0, 1.28), spine=(.30, 0, 1.25), chest=(.60, 0, 1.25), neck1=(.88, 0, 1.33), neck2=(1.04, 0, 1.47), head=(1.125, 0, 1.70), jaw=tuple(hw(HINGE)), tail1=(-.25, 0, 1.285), tail2=(-.62, 0, 1.30), tail3=(-1.02, 0, 1.32), tail4=(-1.42, 0, 1.34), tail5=(-1.82, 0, 1.36), tail6=(-2.2, 0, 1.38))
PAR = dict(hips=None, spine='hips', chest='spine', neck1='chest', neck2='neck1', head='neck2', jaw='head', tail1='hips', tail2='tail1', tail3='tail2', tail4='tail3', tail5='tail4', tail6='tail5')
LEG = [(.02, .11, 1.24), (.28, .170, .905), (-.10, .155, .50), (.012, .160, .075)]; ARM = [(.80, .115, 1.15), (.635, .185, .945), (.865, .185, .885)]
for s_, k in ((1, 'L'), (-1, 'R')):
    for nme, p, par in (('femur', LEG[0], 'hips'), ('tibia', LEG[1], 'femur'), ('meta', LEG[2], 'tibia'), ('toe', LEG[3], 'meta'), ('arm', ARM[0], 'chest'), ('fore', ARM[1], 'arm'), ('hand', ARM[2], 'fore')): J[nme + k] = (p[0], p[1] * s_, p[2]); PAR[nme + k] = par if par in ('hips', 'chest') else par + k
B = list(J); bi = {b: i for i, b in enumerate(B)}
D = m.groups(v); CAV = ('mouthroof', 'mouthfloor', 'orbit', 'nostril', 'gullet', 'ear'); g = lambda *k: np.min([np.abs(D[:, G[x]]) if x in CAV else D[:, G[x]] for x in k], 0)
dT = g('trunk', 'chest', 'caudo', 'throat'); dHU = np.minimum(g('skull', 'snout', 'maxilla', 'lip', 'brow', 'cheek', 'lids', 'mouthroof', 'orbit', 'nostril', 'ear', 'gullet'), D[:, G['jawmuscle']] + .008); dJ = np.minimum(g('jaw', 'jawwall', 'tongue', 'mouthfloor'), D[:, G['jawmuscle']] + .008)
dL = g('thigh', 'knee', 'shin', 'meta', 'toes', 'hallux'); dA = g('arm', 'hand')
wl = np.maximum(sig((dT - dL) / .022), (v[:, 2] < .84) * 1.) * (v[:, 0] < .5); wa = np.maximum(sig((dT - dA) / .012), (np.abs(v[:, 1]) > .16) * 1.) * (v[:, 0] > .55) * (1 - wl); wh = sig((dT - np.minimum(dHU, dJ)) / .012) * (v[:, 0] > .95); wj = sig((dHU - dJ) / .005)
TR = np.array([r[:3] for r in TRUNK] + [[1.7, 0, 1.69]]); s, cum, dist = chain_param(v, TR); s0 = cum[6]; s = s - s0; at = lambda x, z: chain_param(np.array([[x, 0, z]]), TR)[0][0] - s0
spine = ['tail6', 'tail5', 'tail4', 'tail3', 'tail2', 'tail1', 'hips', 'spine', 'chest', 'neck1', 'neck2', 'head']; js = [-99] + [at(*q) for q in ((-1.82, 1.36), (-1.42, 1.34), (-1.02, 1.32), (-.62, 1.30), (-.25, 1.285), (-.08, 1.28), (.28, 1.24), (.56, 1.23), (.88, 1.33), (1.04, 1.47), (1.13, 1.70))]
Ws = spread(s, js, [1, .3, .3, .3, .28, .22, .16, .24, .22, .16, .14, .10]); W = np.zeros((len(v), len(B)))
for i, b in enumerate(spine): W[:, bi[b]] += Ws[:, i] * (1 - wh)
W[:, bi['head']] += wh * (1 - wj); W[:, bi['jaw']] += wh * wj; W *= (1 - wl - wa).clip(0)[:, None]
for k, sg in (('L', 1), ('R', -1)):
    side = (v[:, 1] * sg > 0) * 1.; pl = v * np.array([1, sg, 1]); a, c, _ = chain_param(pl, LEG + [(.26, .165, .03)]); w = spread(a, [0, c[1], c[2], c[3]], [1, .12, .08, .05])
    for i, b in enumerate(('femur', 'tibia', 'meta', 'toe')): W[:, bi[b + k]] += w[:, i] * wl * side
    a, c, _ = chain_param(pl, ARM + [(1.0, .185, .85)]); w = spread(a, [0, c[1], c[2]], [1, .05, .03])
    for i, b in enumerate(('arm', 'fore', 'hand')): W[:, bi[b + k]] += w[:, i] * wa * side
W /= np.maximum(1e-9, W.sum(1, keepdims=True)); W = relax(W, v, f, 4); si, sw = top4(W)
head = np.clip(W[:, bi['head']] + W[:, bi['jaw']], 0, 1); leg = wl * np.clip((1.12 - v[:, 2]) / .30, 0, 1); leg = np.maximum(leg, wa * .7)
up = np.array([np.interp(s + s0, cum, np.gradient(TR[:, k], cum)) for k in (0, 1, 2)]).T; up /= np.linalg.norm(up, axis=1, keepdims=True); U = np.stack([-up[:, 2], 0 * s, up[:, 0]], 1); cen = np.array([np.interp(s + s0, cum, TR[:, k]) for k in (0, 1, 2)]).T; r_ = v - cen; dors = (r_ * U).sum(1) / (np.linalg.norm(r_, axis=1) + 1e-6); dors = dors * (1 - head) + head * np.clip((v[:, 2] - 1.68) / .085, -1, 1); inner = np.clip(-n[:, 1] * np.sign(v[:, 1]), 0, 1); dors = dors * (1 - leg) + leg * (.2 - .75 * inner)
bmp = lambda x, a, b, w: np.clip(1 - np.maximum(np.maximum(a - x, x - b), 0) / w, 0, 1); n1, n2 = at(.85, 1.3), at(1.13, 1.68)
fold = np.maximum.reduce([.75 * bmp(s, n1, n2, .12) * (1 - .8 * head), .6 * np.exp(-((dT - dL) / .035) ** 2) * (v[:, 2] > .85), .5 * bmp(v[:, 2], .44, .56, .05) * wl, .15 + 0 * s]); att = np.stack([head, fold, leg, s, dors, 0 * s], 1)
c = lambda *x: [k / 255 for k in x]
pal = [c(120, 66, 30), c(176, 112, 56), c(214, 186, 142), c(34, 26, 22), c(128, 74, 36), c(226, 112, 32), c(98, 74, 52), c(150, 126, 94), c(150, 62, 58), c(176, 92, 88), c(46, 40, 34), c(30, 62, 66)]
fl = lambda p, r, k, i=5: [*hw(p), *r, k, i]
flush = [fl((.11, .055, .070), (.09, .035, .024), .85), fl((.10, .066, .030), (.055, .03, .032), .75, 11), fl((.30, .0, .035), (.13, .04, .022), .55, 11)]
A, N, O = bake(m, v, n, uv, f, att, SIZE, 1, .36, pal, [G['mouthroof'], G['mouthfloor'], G['gullet']], G['tongue'], flush)
os.makedirs('out/raptor', exist_ok=True)
for k, im in (('a', A), ('n', N), ('o', O)): cv2.imwrite(f'out/raptor/{k}.png', im[..., ::-1])
# quills down the back of the neck
ridge = []; rng = np.random.default_rng(3); tv = (np.abs(v[:, 1]) < .035) & (n @ np.array([-.75, 0, .65]) > .55) & (v[:, 0] > .72) & (v[:, 0] < 1.20) & (v[:, 2] > 1.33)
P_ = v[tv]; P_ = P_[np.argsort(P_[:, 2])]
for t in np.linspace(0, 1, 34):
    q = P_[int(t * (len(P_) - 1))]; nn = n[tv][np.argsort(v[tv][:, 2])][int(t * (len(P_) - 1))]; l = .075 + .085 * t; d = nn * .75 + np.array([-.55, 0, -.25]); d[1] = rng.uniform(-.28, .28); d /= np.linalg.norm(d); b_ = q * np.array([1, .5, 1]) - nn * .006; bone = 'chest' if q[2] < 1.36 else 'neck1' if q[2] < 1.48 else 'neck2' if q[2] < 1.72 else 'head'
    ridge.append(([list(b_), list(b_ + d * l * .4 + [0, 0, .010]), list(b_ + d * l * .8 + [0, 0, .006]), list(b_ + d * l + [0, 0, -.004])], [.0035, .0062, .0050, .0006], bone, 3))
np.savez('out/raptor/mesh.npz', v=v, n=n, uv=uv, f=f, si=si, sw=sw); json.dump(dict(bones=B, joint=[list(map(float, J[b])) for b in B], parent=[-1 if PAR[b] is None else bi[PAR[b]] for b in B], eye=[list(map(float, hw(EYE))), ER], horns=[[[list(map(float, q)) for q in p], [float(x) for x in r], b_, k_] for p, r, b_, k_ in horns() + ridge]), open('out/raptor/rig.json', 'w')); print('verts', len(v), 'tris', len(f))

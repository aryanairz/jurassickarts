# finish gantry, road signs, tyres and kerbs, built with the same tools as the kart
import bk; from bk import *
from bkend import collect
import json, sys
bk.MAT.update(green=((.05, .36, .22), .4, 0, 1, 0), white=((.93, .92, .88), .45, 0, 1, 0), wood=((.36, .27, .18), .85, 0, 0, 0), galv=((.50, .52, .53), .52, .75, 0, 0), kwhite=((.80, .78, .72), .78, 0, 0, 0), korange=((.86, .33, .07), .74, 0, 0, 0), bulb=((1, .93, .78), .3, 0, 0, 1), yellow=((.98, .74, .06), .42, 0, 1, 0), sback=((.52, .53, .54), .5, .7, 0, 0))
sil = json.load(open('out/sil.json')); names = []
def part(n): bk.GROUP = len(names); names.append(n)
def poly2(P, M, mat, z=0.):  # flat outline as a filled shape
    cu = bpy.data.curves.new('p', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'FRONT'; sp = cu.splines.new('POLY'); sp.points.add(len(P) - 1)
    for i, (x, y) in enumerate(P): sp.points[i].co = (x, y, z, 1)
    sp.use_cyclic_u = True; ob = bpy.data.objects.new('p', cu); ob.matrix_world = M; return add(ob, mat)
def sign(M, w, h, r, face, edge, inset=.035, t=.004):  # plate with an inset border line, front and dull back
    panel(M, w, h, r, face, t); panel(M @ Matrix.Rotation(pi, 4, 'Y'), w, h, r, 'sback', t * .6, t * .8); k = inset; panel(M, w - 2 * k, h - 2 * k, max(.01, r - k * .7), edge, .0006, t + .0008); k2 = k + max(.012, min(w, h) * .018); panel(M, w - 2 * k2, h - 2 * k2, max(.008, r - k2 * .7), face, .0006, t + .0022); return t + .0032
F = lambda x, y, z: frame((x, y, z), (0, 1, 0), (0, 0, 1))  # sign facing +x, its x axis along +y
# gantry across the road, facing +x
part('gantry')
for s in (1, -1):
    legs = [(dx, s * (4.55 + dy)) for dx, dy in ((-.22, -.2), (.22, -.2), (.22, .2), (-.22, .2))]
    for x, y in legs: tube([(x, y, -.3), (x, y, 6.15)], .036, 'galv', 0)
    for k in range(9):
        z0, z1 = .15 + k * .66, .15 + (k + 1) * .66
        for i in range(4): a, b = legs[i], legs[(i + 1) % 4]; p, q = (a, b) if k % 2 else (b, a); tube([(*p, z0), (*q, z1)], .016, 'galv', 0, res=1); tube([(*a, z1), (*b, z1)], .014, 'galv', 0, res=1)
    box((0, s * 4.55, .10), (.95, .95, .45), 'dark', .03, seg=2)
for x in (-.22, .22):
    for z in (5.55, 6.15): tube([(x, -4.95, z), (x, 4.95, z)], .034, 'galv', 0)
    for i in range(14): y0, y1 = -4.55 + i * .65, -4.55 + (i + 1) * .65; tube([(x, y0, 5.55 if i % 2 else 6.15), (x, y1, 6.15 if i % 2 else 5.55)], .015, 'galv', 0, res=1)
for z in (5.55, 6.15):
    for i in range(15): tube([(-.22, -4.55 + i * .65, z), (.22, -4.55 + i * .65, z)], .013, 'galv', 0, res=1)
M = F(.32, 0, 5.62); z = sign(M, 7.7, 1.62, .22, 'green', 'white', .07, .02); text('JURASSIC KARTS', .98, M @ Matrix.Translation((0, -.06, z)), 'white', 900, .006)
for y in (-3.2, -1.1, 1.1, 3.2): box((.27, y, 5.75), (.07, .06, 1.2), 'galv', .006)
for i in range(9): y = -3.6 + i * .9; tube([(.32, y, 6.50), (.62, y, 6.62), (.80, y, 6.56)], .012, 'galv', .06, res=1); lathe([(0, .05), (.035, .045), (.075, 0), (.08, -.02), (.0, -.02)], 'dark', Matrix.Translation((.82, y, 6.54)) @ Matrix.Rotation(radians(28), 4, 'Y') @ Matrix.Rotation(pi / 2, 4, 'X'), 12); lathe([(0, .012), (.055, .006)], 'bulb', Matrix.Translation((.815, y, 6.512)) @ Matrix.Rotation(radians(28), 4, 'Y') @ Matrix.Rotation(-pi / 2, 4, 'X'), 12)
# plates that hang under the big sign: FINISH for the last corner, a blank one the page can write on, and the five start lights
part('finish'); M = F(.30, 0, 4.50); z = sign(M, 2.3, .50, .08, 'yellow', 'ink', .035, .012); text('FINISH', .33, M @ Matrix.Translation((0, -.02, z)), 'ink', 900, .004); [tube([(.27, y, 4.70), (.27, y, 4.95)], .014, 'galv', 0, res=1) for y in (-.8, .8)]
part('plate'); M = F(0, 0, 0); sign(M, 3.3, .66, .09, 'yellow', 'ink', .035, .012); [tube([(-.03, y, .30), (-.03, y, .86)], .014, 'galv', 0, res=1) for y in (-1.2, 1.2)]
part('lamps'); box((0, 0, 0), (.20, 2.70, .50), 'dark', .05, seg=3); panel(F(.10, 0, 0), 2.62, .42, .05, 'ink', .004)
for i in range(5):
    y = -1.04 + i * .52; lathe([(.150, 0), (.180, .0), (.186, .012), (.186, .150), (.176, .156), (.170, .150), (.166, .02)], 'dark', Matrix.Translation((.098, y, 0)) @ Matrix.Rotation(-pi / 2, 4, 'Z'), 28)
for y in (-1.0, 1.0): tube([(-.02, y, .20), (-.02, y, .62)], .016, 'galv', 0, res=1); box((-.02, y, .25), (.10, .10, .06), 'galv', .01)
# warning diamond with our own running dinosaur
def post(h, x=-.03): tube([(x, 0, -.35), (x, 0, h)], .030, 'galv', 0, res=2); [bolt((.012, 0, q), (1, 0, 0), .012, .006) for q in (h - .12, h - .75)]
part('crossing'); post(2.75); M = F(0, 0, 2.12) @ Matrix.Rotation(pi / 4, 4, 'Z'); z = sign(M, .92, .92, .07, 'yellow', 'ink', .022, .004); R_ = np.array(sil['rex']); k = .0098; poly2([((x - 50) * k * -1, (sil['rexh'] / 2 - y) * k) for x, y in R_][::-1], F(0, 0, 2.13) @ Matrix.Translation((0, 0, z + .0012)), 'ink')
M = F(0, 0, 1.24); z = sign(M, .84, .40, .04, 'yellow', 'ink', .018, .004); text('DINOSAUR\nCROSSING', .118, M @ Matrix.Translation((0, .0, z)), 'ink', 800, .0006)
part('raptors'); post(2.75); M = F(0, 0, 2.12) @ Matrix.Rotation(pi / 4, 4, 'Z'); z = sign(M, .92, .92, .07, 'yellow', 'ink', .022, .004); R_ = np.array(sil['raptor']); k = .0088; poly2([((x - 50) * k * -1, (sil['raph'] / 2 - y) * k) for x, y in R_][::-1], F(0, 0, 2.13) @ Matrix.Translation((0, 0, z + .0012)), 'ink')
M = F(0, 0, 1.24); z = sign(M, .84, .40, .04, 'yellow', 'ink', .018, .004); text('FASTER THAN\nTHEY LOOK', .102, M @ Matrix.Translation((0, 0, z)), 'ink', 800, .0006)
part('steer'); post(2.45); M = F(0, 0, 1.90); z = sign(M, .80, 1.02, .05, 'white', 'ink', .020, .004); text('STEER\nTO\nSTOP', .235, M @ Matrix.Translation((0, 0, z)), 'ink', 900, .0006)
# trackside pieces
part('tyres')
for i in range(4):
    c = (.02 * sin(i * 2.4), .02 * cos(i * 2.1), .10 + i * .185); m_ = ('rubber', 'kwhite', 'rubber', 'korange')[i]; lathe([(.165, -.075), (.215, -.090), (.275, -.082), (.300, -.040), (.300, .040), (.275, .082), (.215, .090), (.165, .075)], m_, Matrix.Translation(c) @ Matrix.Rotation(pi / 2, 4, 'X') @ Matrix.Rotation(i * .7, 4, 'Y'), 16)
part('kerbA'); prism([(-.5, -.06), (.5, -.06), (.5, .03), (-.5, .03)], [.24] * 4, 'kwhite', .02, 2); part('kerbB'); prism([(-.5, -.06), (.5, -.06), (.5, .03), (-.5, .03)], [.24] * 4, 'korange', .02, 2)
V, NN, CC, AX, FF, GG = collect(len(names)); print(names, [int((GG == k).sum()) for k in range(len(names))])
from pack import mesh as pm, reorder, b64, save, yup
out = {}
for g, nme in enumerate(names):
    f = FF[GG == g]; seq, f2 = reorder(len(V), f); f2 = f2.reshape(-1, 3); v, n, c, x = V[seq], NN[seq], CC[seq], AX[seq]; o = pm(v, n, f2, col=c); s2, _ = reorder(len(v), f2); o['px'] = b64(np.clip(x[s2] * 255 + .5, 0, 255).astype(np.uint8)); out[nme] = o
print(save('props', out))

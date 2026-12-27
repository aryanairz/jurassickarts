# original drift kart: tube bumper frame, bucket seat, column cover, drift bar, drive wheel, casters, flag
import bpy, bmesh, numpy as np, json, sys
from math import *
from mathutils import Vector, Matrix
import embreex, trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
import os; LOW = bool(os.environ.get('LOW')); bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene.collection
FONT = {w: bpy.data.fonts.load(f'/home/claude/karts/model/font/overpass-{w}.ttf') for w in (700, 800, 900)}
#        colour (sRGB)          rough metal tint emit
MAT = dict(frame=((.075, .075, .08), .40, 0, 0, 0), rubber=((.06, .06, .062), .86, 0, 0, 0), tire=((.075, .073, .07), .80, 0, 0, 0), steel=((.66, .67, .69), .36, 1, 0, 0), alu=((.74, .75, .77), .46, 1, 0, 0), dark=((.10, .10, .105), .55, .0, 0, 0),
    orange=((.95, .38, .05), .36, 0, 2, 0), seat=((.10, .10, .11), .46, 0, 1, 0), shroud=((.075, .075, .08), .34, 0, 0, 0), plate=((.96, .78, .10), .40, 0, 0, 0), ink=((.05, .05, .05), .5, 0, 0, 0), white=((.93, .92, .88), .45, 0, 0, 0), green=((.05, .36, .22), .4, 0, 0, 0), lamp=((1, .95, .84), .2, 0, 0, 1), glass=((.55, .56, .58), .12, .6, 0, 0), poly=((.86, .47, .12), .5, 0, 0, 0), suede=((.09, .09, .095), .95, 0, 0, 0), wire=((.80, .16, .08), .5, 0, 0, 0))
PARTS = []; GROUP = 0
def add(ob, mat, mods=()):
    SC.objects.link(ob) if ob.name not in SC.objects else None
    for k, kw in mods:
        m = ob.modifiers.new(k, k)
        for a, v in kw.items(): setattr(m, a, v)
    PARTS.append((ob, mat, GROUP)); return ob
def fillet(P, R, n=6, closed=False):
    P = [Vector(p) for p in P]; out = []; N = len(P)
    for i in range(N):
        if not closed and i in (0, N - 1): out.append(P[i]); continue
        a, b, c = P[i - 1], P[i], P[(i + 1) % N]; u, v = (a - b), (c - b); lu, lv = u.length, v.length; u.normalize(); v.normalize(); ang = u.angle(v); r = R if np.isscalar(R) else R[i]; d = min(r / tan(ang / 2), lu * .48, lv * .48)
        p, q = b + u * d, b + v * d
        for t in np.linspace(0, 1, n + 1): out.append(p * (1 - t) ** 2 + b * 2 * t * (1 - t) + q * t * t)
    return out
def tube(P, r, mat, R=.05, closed=False, res=2, n=5, caps=True, rad=None):
    if LOW: res, n = min(res, 2) - 1, min(n, 3)
    pts = fillet(P, R, n, closed) if R else [Vector(p) for p in P]; cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1); sp.points[i].radius = 1 if rad is None else float(np.interp(i / (len(pts) - 1), np.linspace(0, 1, len(rad)), rad))
    sp.use_cyclic_u = closed; sp.use_smooth = True; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = caps; return add(bpy.data.objects.new('t', cu), mat)
def mesh(v, f, mat, mods=(), smooth=True, M=None):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(map(float, p)) for p in v], [], [tuple(map(int, q)) for q in f]); me.validate(); me.update()
    for p in me.polygons: p.use_smooth = smooth
    ob = bpy.data.objects.new('m', me)
    if M is not None: ob.matrix_world = M
    return add(ob, mat, mods)
BEV = lambda w, s=3: (('BEVEL', dict(width=w, segments=s, limit_method='ANGLE', angle_limit=radians(28), harden_normals=True)),)
def box(c, s, mat, w=.004, rot=None, seg=2, cut=0):
    x, y, z = [k / 2 for k in s]; v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]; f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    M = Matrix.Translation(c) @ (rot or Matrix()); mods = BEV(w, seg)
    if cut: mods = (('SUBSURF', dict(subdivision_type='SIMPLE', levels=cut, render_levels=cut)),) + mods
    return mesh(v, f, mat, mods, True, M)
def lathe(prof, mat, M=Matrix(), n=36, mods=()):  # profile (radius, axial) around the local y axis
    if LOW: n = max(8, int(n * .6))
    if prof[0][0] == 0 and prof[0][1] > prof[-1][1]: prof = prof[::-1]
    v, f = [], []
    for i in range(n):
        a = 2 * pi * i / n
        for r, y in prof: v.append((r * cos(a), y, r * sin(a)))
    k = len(prof)
    for i in range(n):
        for j in range(k - 1): a, b = i * k + j, ((i + 1) % n) * k + j; f.append((a, a + 1, b + 1, b))
    return mesh(v, f, mat, mods, True, M)
def bolt(p, d, r=.007, h=.005, mat='steel'):
    if LOW: return
    q = Vector((0, 1, 0)).rotation_difference(Vector(d)).to_matrix().to_4x4(); lathe([(0, h), (r * .5, h), (r * .55, h * .55), (r * .62, h), (r, h * .8), (r * 1.05, 0)], mat, Matrix.Translation(p) @ q, 8)
def prism(poly, hw, mat, w=.012, seg=3):  # side profile (x, z), half width per point
    n = len(poly); v = [(x, h, z) for (x, z), h in zip(poly, hw)] + [(x, -h, z) for (x, z), h in zip(poly, hw)]; f = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    ob = mesh(v, f, mat, BEV(w, seg)); bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); return ob
def text(s, size, M, mat, w=900, depth=.0006, align='CENTER'):
    cu = bpy.data.curves.new('x', 'FONT'); cu.body = s; cu.font = FONT[w]; cu.size = size; cu.extrude = depth; cu.align_x = align; cu.align_y = 'CENTER'; cu.resolution_u = 1 if LOW else 2; ob = bpy.data.objects.new('x', cu); ob.matrix_world = M; return add(ob, mat)
def frame(o, x, y):  # matrix whose local x, y map to the given directions
    x = Vector(x).normalized(); y = Vector(y); y = (y - x * y.dot(x)).normalized(); z = x.cross(y); return Matrix.Translation(o) @ Matrix((x, y, z)).transposed().to_4x4()
def rrect(w, h, r, n=5): return [(sx * (w / 2 - r) + r * cos(a), sy * (h / 2 - r) + r * sin(a)) for (sx, sy, a0) in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 3 * pi / 2)) for a in np.linspace(a0, a0 + pi / 2, n)]
def panel(M, w, h, r, mat, t=.002, z=0.):
    P = rrect(w, h, r); n = len(P); v = [M @ Vector((x, y, z + t)) for x, y in P] + [M @ Vector((x, y, z - t)) for x, y in P]; f = [tuple(range(n))] + [(i + n, (i + 1) % n + n, (i + 1) % n, i) for i in range(n)]; return mesh(v, f, mat, (), False)
# chassis
S = lambda f: [f(s) for s in (1, -1)]
loop = lambda z, x0, x1, y, k=.0: [(x0, -y * .80, z), (x0 + .16, -y, z), (x1 - .34, -y, z), (x1 - .02, -y * (.60 + k), z), (x1, 0, z), (x1 - .02, y * (.60 + k), z), (x1 - .34, y, z), (x0 + .16, y, z), (x0, y * .80, z)]
tube(loop(.120, -.68, .90, .50), .0215, 'frame', .13, True, 3, 7); tube(loop(.262, -.70, .915, .515), .0245, 'frame', .13, True, 3, 7)
LA, LB = [np.array(fillet(loop(*q), .13, 24, True)) for q in ((.120, -.68, .90, .50), (.262, -.70, .915, .515))]
dens = lambda P: np.array([np.interp(np.linspace(0, len(P), 1200, endpoint=False), np.arange(len(P) + 1), np.r_[P[:, k], P[:1, k]]) for k in range(3)]).T; LA, LB = dens(LA), dens(LB)
for x, y in ((-.69, .22), (-.42, .50), (.10, .50), (.50, .50), (.82, .36), (.91, .10)):
    for s in (1, -1): q = np.array([x, s * y]); a = LA[np.argmin(((LA[:, :2] - q) ** 2).sum(1))]; b = LB[np.argmin(((LB[:, :2] - a[:2]) ** 2).sum(1))]; tube([a, b], .0145, 'frame', 0, res=2)
tube([(.70, .43, .262), (.86, .33, .262), (.915, .0, .262), (.86, -.33, .262), (.70, -.43, .262)], .034, 'rubber', .20, False, 4, 10)
for s in (1, -1):
    tube([(-.36, s * .20, .115), (.10, s * .20, .115), (.44, s * .13, .115), (.68, s * .10, .118)], .016, 'frame', .12); tube([(-.36, s * .20, .115), (-.55, s * .26, .14), (-.68, s * .30, .125)], .015, 'frame', .08)
    tube([(.30, s * .165, .115), (.32, s * .49, .118)], .0125, 'frame', 0, res=2); tube([(-.16, s * .20, .115), (-.16, s * .49, .118)], .0125, 'frame', 0, res=2)
tube([(-.36, -.20, .115), (-.36, .20, .115)], .015, 'frame', 0); tube([(.62, -.39, .150), (.62, -.12, .150)], .011, 'steel', 0, res=2); tube([(.62, .12, .150), (.62, .39, .150)], .011, 'steel', 0, res=2)
for s in (1, -1):
    for dy in np.linspace(.17, .34, 6): tube([(.62, s * dy, .150), (.62, s * (dy + .012), .150)], .0165, 'rubber', 0, res=2)
box((.17, 0, .092), (.72, .44, .006), 'alu', .002, cut=4); [bolt((x, s * .19, .0955), (0, 0, 1), .006, .003) for x in (-.14, .05, .25, .46) for s in (1, -1)]
for i in range(0 if LOW else 15):
    for j in range(9): x = .0 + i * .034; y = -.136 + j * .034; a = (i + j) % 2; mesh(*(lambda c: ([(x + c * -.011, y + (1 - c) * -.011, .0953), (x + c * .0 + (1 - c) * .0035, y + c * .0035, .0975), (x + c * .011, y + (1 - c) * .011, .0953), (x - (1 - c) * .0035, y - c * .0035, .0975)], [(0, 1, 2, 3)]))(a), 'alu')
# seat
VP = np.array([(.155, .262), (.10, .266), (.0, .238), (-.11, .208), (-.215, .210), (-.300, .262), (-.355, .37), (-.400, .50), (-.440, .63), (-.475, .75), (-.500, .82), (-.512, .845)]); HW = [.185, .198, .206, .208, .206, .204, .206, .206, .196, .172, .135, .10]; CU = [.012, .03, .075, .115, .145, .165, .165, .15, .115, .065, .03, .015]
from scipy.interpolate import PchipInterpolator, CubicSpline
tt = np.r_[0, np.cumsum(np.linalg.norm(np.diff(VP, axis=0), axis=1))]; tt /= tt[-1]; nv, nu = (22, 15) if LOW else (32, 21); tv = np.linspace(0, 1, nv); C = CubicSpline(tt, VP)(tv); Tn = np.gradient(C, axis=0); Tn /= np.linalg.norm(Tn, axis=1, keepdims=True); Nn = np.stack([-Tn[:, 1], Tn[:, 0]], 1) * -1; hw_, cu_ = PchipInterpolator(tt, HW)(tv), PchipInterpolator(tt, CU)(tv); sv = []
sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
for i in range(nv):
    for j in range(nu): u = -1 + 2 * j / (nu - 1); a = abs(u); lip = sm((a - .90) / .10); k = cu_[i] * sm((a - .42) / .52) - .012 * lip; rib = -.0055 * (sm((cos(u * 13.5) - .2) / .5) if a < .56 else 0) * sm((tv[i] - .50) / .06) * sm((.90 - tv[i]) / .05); y = hw_[i] * u * (1 - .10 * sm((a - .5) / .5) * (cu_[i] / .165)) + np.sign(u) * .016 * lip; p = C[i] + Nn[i] * (k + rib); sv.append((p[0], y, p[1]))
sf = [(i * nu + j, i * nu + j + 1, (i + 1) * nu + j + 1, (i + 1) * nu + j) for i in range(nv - 1) for j in range(nu - 1)]
mesh(sv, sf, 'seat', (('SOLIDIFY', dict(thickness=.009, offset=-1.)), ('BEVEL', dict(width=.003, segments=2, limit_method='ANGLE', angle_limit=radians(50))), *(() if LOW else (('SUBSURF', dict(levels=1, render_levels=1)),))))
pick = lambda u, v: Vector(sv[int(round(v * (nv - 1))) * nu + int(round((u + 1) / 2 * (nu - 1)))])
for s in (1, -1):
    a_, b_, c_ = pick(s * .5, .22), pick(s * .5, .42), pick(s * .3, .70); tube([(a_.x, a_.y, .100), a_ - Vector((0, 0, .004))], .011, 'frame', 0, res=2); tube([(b_.x, b_.y, .100), b_ - Vector((0, 0, .004))], .011, 'frame', 0, res=2); tube([(-.34, s * .19, .118), (-.47, s * .17, .30), (c_.x - .030, c_.y, c_.z - .06), (c_.x - .012, c_.y, c_.z)], .0125, 'frame', .07); bolt(pick(s * .5, .30) + Vector((0, 0, .004)), (0, 0, 1), .010, .005); bolt(pick(s * .42, .67) + Vector((.004, 0, .002)), (1, 0, .3), .010, .005)
text('J K', .085, frame((-.408, 0, .655), (0, 1, 0), (-.27, 0, .96)), 'white', 900, .0008) if False else None
# power box and cables
box((-.44, 0, .175), (.17, .26, .125), 'dark', .010, seg=3, cut=2); [box((-.527, y, .175), (.004, .010, .075), 'ink', .001, seg=1) for y in np.linspace(-.08, .08, 7)]; tube([(-.38, .10, .22), (-.24, .12, .155), (.1, .08, .108), (.44, .05, .125)], .006, 'ink', .08); tube([(-.38, .085, .22), (-.24, .10, .150), (.1, .062, .106), (.44, .035, .125)], .005, 'wire', .08)
panel(frame((-.529, 0, .232), (0, -1, 0), (0, 0, 1)), .0001, .0001, .00002, 'ink') if False else None
# column cover
poly = [(.395, .125), (.76, .125), (.785, .185), (.755, .300), (.590, .520), (.470, .560), (.405, .515), (.440, .330)]; prism(poly, [.125, .132, .132, .126, .092, .078, .080, .108], 'shroud', .016, 4)
sl = Vector((.590 - .755, 0, .520 - .300)).normalized(); mid = Vector((.6725, 0, .410)); nrm = Vector((sl.z, 0, -sl.x)); PM = frame(mid + nrm * .0012, (0, 1, 0), sl); panel(PM, .168, .150, .020, 'plate', .0022); panel(PM, .154, .136, .015, 'ink', .0006, .0024); panel(PM, .148, .130, .013, 'plate', .0006, .0030)

for GROUP, NUM in ((6, '07'), (7, '24'), (8, '15'), (9, '03'), (10, '42'), (11, '11'), (12, '56'), (13, '88')): text(NUM, .125, PM @ Matrix.Translation((0, -.010, .0040)), 'ink', 900, .0005)
GROUP = 0
for s in (1, -1):
    a, b = Vector((.44, s * .1115, .30)), Vector((.755, s * .131, .235)); d = (b - a).normalized(); nS = Vector((0, s, 0)); up_ = Vector((0, 0, 1)); SM = frame((.603, s * .1235, .243), d * s * -1 if s > 0 else d, up_); side = lambda x, z: s * np.interp(z, [.125, .30, .52], [.132, .1275, .094])
    v = [(x, side(x, z) + s * .0009, z) for x, z in ((.425, .178), (.772, .178), (.765, .205), (.432, .205))]; mesh(v, [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], 'orange', (), False)
    tx = Matrix.Translation((.600, side(0, .262) + s * .0012, .262)) @ (Matrix.Rotation(pi if s > 0 else 0, 4, 'Z') @ Matrix.Rotation(pi / 2, 4, 'X')); text('JURASSIC KARTS', .036, tx, 'white', 900, .0004)
    [bolt((x, side(x, z) - s * .001, z), (0, s, 0), .006, .003, 'steel') for x, z in ((.43, .15), (.745, .15), (.735, .300), (.47, .335))]
for s in (1, -1): lathe([(0, .012), (.021, .012), (.026, .009), (.029, 0), (.029, -.02), (.0, -.02)], 'frame', Matrix.Translation((.905, s * .19, .192)) @ Matrix.Rotation(-pi / 2, 4, 'Z'), 20); lathe([(0, .0145), (.015, .0140), (.021, .0125)], 'lamp', Matrix.Translation((.905, s * .19, .192)) @ Matrix.Rotation(-pi / 2, 4, 'Z'), 20); tube([(.88, s * .19, .192), (.862, s * .19, .235), (.862, s * .19, .255)], .007, 'frame', .015, res=2)
# drift bar: one orange hoop around the seat with a grip on the right
tube([(-.10, .285, .150), (-.30, .295, .165), (-.60, .27, .235), (-.625, 0, .245), (-.60, -.27, .235), (-.30, -.295, .165), (-.02, -.290, .205), (.085, -.285, .43), (.100, -.285, .500)], .0165, 'orange', .085, False, 4, 7); tube([(.092, -.285, .455), (.108, -.285, .555)], .0205, 'rubber', 0, res=3)
for k in np.linspace(.465, .545, 6): x = .092 + (k - .455) * .16; tube([(x, -.285, k), (x + .0006, -.285, k + .005)], .0222, 'rubber', 0, res=3)
for s in (1, -1): box((-.10, s * .272, .150), (.06, .012, .06), 'steel', .004); bolt((-.10, s * .306, .150), (0, s, 0), .012, .007); tube([(-.60, s * .235, .236), (-.50, s * .235, .190)], .012, 'orange', 0, res=2)
# whip flag mount
box((-.62, .36, .262), (.04, .03, .07), 'steel', .003)
# steering wheel (own part, turns around its axis)
GROUP = 1; SW = Vector((.300, 0, .640)); ax = Vector((-.62, 0, .785)).normalized(); W = frame(SW, (0, 1, 0), Vector((.785, 0, .62)))
rim = [W @ Vector((.158 * cos(a), .150 * sin(a) if sin(a) > -.72 else -.150 * .72, 0)) for a in np.linspace(0, 2 * pi, 41)[:-1]]; tube(rim, .0145, 'suede', 0, True, 2)
for a in (radians(8), radians(172), radians(-90)): e = Vector((.150 * cos(a), .150 * sin(a) if a > -1 else -.105, 0)); tube([W @ Vector((0, 0, -.022)), W @ (e * .55 + Vector((0, 0, -.016))), W @ e], .0095, 'alu', .04, res=2)
lathe([(0, .012), (.030, .011), (.037, .006), (.040, -.006), (.036, -.024), (0, -.024)], 'orange', Matrix.Translation(SW + ax * -.012) @ Vector((0, 1, 0)).rotation_difference(ax).to_matrix().to_4x4(), 28); [bolt(W @ Vector((.022 * cos(a), .022 * sin(a), -.002)), ax, .004, .003) for a in np.linspace(0, 2 * pi, 7)[:-1]]
a = np.array([W @ Vector((x, .150 + .0002, .0148)) for x in (0,)]); GROUP = 0; tube([SW + ax * -.03, SW + ax * -.20], .015, 'steel', 0); lathe([(.040, 0), (.036, .02), (.026, .036), (.018, .040)], 'rubber', Matrix.Translation(SW + ax * -.150) @ Vector((0, 1, 0)).rotation_difference(ax).to_matrix().to_4x4(), 20)
# drive wheel
def wheel(c, R, w, mat='tire', hub='alu', n=32):
    M = Matrix.Translation(c); h = w / 2; lathe([(R * .60, -h * .72), (R * .70, -h * .98), (R * .86, -h), (R * .955, -h * .86), (R * .99, -h * .58), (R, -h * .25), (R, h * .25), (R * .99, h * .58), (R * .955, h * .86), (R * .86, h), (R * .70, h * .98), (R * .60, h * .72)], mat, M, n)
    lathe([(0, -h * .55), (R * .26, -h * .55), (R * .30, -h * .35), (R * .50, -h * .30), (R * .56, -h * .62), (R * .62, -h * .74)], hub, M, n); lathe([(R * .62, h * .74), (R * .56, h * .62), (R * .50, h * .30), (R * .30, h * .35), (R * .26, h * .55), (0, h * .55)], hub, M, n)
GROUP = 2; DW = Vector((.60, 0, .118)); wheel(DW, .118, .095)
for s in (1, -1): [bolt(DW + Vector((.045 * cos(a), s * .0155, .045 * sin(a))), (0, s, 0), .006, .006) for a in np.linspace(0, 2 * pi, 7)[:-1]]
for i in range(0 if LOW else 30): a = 2 * pi * i / 30; [box(DW + Vector((.1172 * cos(a + d), y, .1172 * sin(a + d))), (.0022, .026, .010), 'tire', .0006, Matrix.Rotation(-(a + d), 4, 'Y') @ Matrix.Rotation(radians(28) * (1 if y > 0 else -1), 4, 'X'), 1) for y, d in ((.022, 0), (-.022, .1))]
for GROUP, s in ((3, 1), (4, -1)):
    c = Vector((-.53, s * .27, .052)); wheel(c + Vector((-.028, 0, 0)), .050, .040, 'poly', 'dark', 20)
    for k in (1, -1): mesh([(-.028 + -.018, k * .0255, -.012), (-.028 + .012, k * .0255, -.014), (.030, k * .0255, .058), (-.030, k * .0255, .058)], [(0, 1, 2, 3)], 'steel', (('SOLIDIFY', dict(thickness=.004, offset=0.)),), False, Matrix.Translation(c)); bolt(c + Vector((-.028, k * .028, 0)), (0, k, 0), .009, .006)
    box(c + Vector((0, 0, .060)), (.064, .056, .005), 'steel', .002); lathe([(.026, 0), (.028, .006), (.028, .014), (.022, .018)], 'steel', Matrix.Translation(c + Vector((0, 0, .062))) @ Matrix.Rotation(pi / 2, 4, 'X'), 20)
# flag on a whip
GROUP = 5; tube([(-.62, .36, .25), (-.630, .362, .7), (-.655, .367, 1.15), (-.705, .377, 1.66)], .0042, 'white', .3, False, 2, 8, rad=[1, .9, .7, .45]); fv, ff = [], []
for i in range(17):
    for j in range(7): u = i / 16; w = (j / 6 - .5) * (1 - .94 * u) * .20; b = Vector((-.697, .3755, 1.56)); fv.append((b.x - .27 * u, b.y + .026 * sin(u * 7.5) * u ** .6 + .012 * sin(j * .9 + u * 4), b.z + w - .035 * u * u))
ff = [(i * 7 + j, i * 7 + j + 1, (i + 1) * 7 + j + 1, (i + 1) * 7 + j) for i in range(16) for j in range(6)]; mesh(fv, ff, 'orange', (('SOLIDIFY', dict(thickness=.0012, offset=0.)),))
# collect
dg = bpy.context.evaluated_depsgraph_get(); V, NN, CC, AX, GG, FF = [], [], [], [], [], []; base = 0
for ob, mat, g in PARTS:
    e = ob.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); M = np.array(e.matrix_world); n_ = len(me.vertices); co = np.empty(n_ * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
    nl = len(me.loops); cn = np.empty(nl * 3); me.corner_normals.foreach_get('vector', cn); cn = cn.reshape(-1, 3) @ np.linalg.inv(M[:3, :3]); cn /= np.maximum(1e-9, np.linalg.norm(cn, axis=1, keepdims=True)); lv = np.empty(nl, int); me.loops.foreach_get('vertex_index', lv); lt = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('loops', lt)
    p, nn = co[lv], cn; key = np.round(np.hstack([p * 2e4, nn * 60])).astype(np.int64); _, ix, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); (rgb, ro, me_, ti, em) = MAT[mat]; k = len(ix)
    V.append(p[ix]); NN.append(nn[ix]); CC.append(np.tile([*rgb, ro], (k, 1))); AX.append(np.tile([1, me_, ti / 2, em], (k, 1))); f = inv[lt].reshape(-1, 3) + base; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; FF.append(f); GG.append(np.full(len(f), g)); base += k; e.to_mesh_clear()
V, NN, CC, AX = map(np.vstack, (V, NN, CC, AX)); FF, GG = np.vstack(FF), np.concatenate(GG); print('kart', len(V), 'verts', len(FF), 'tris', [int((GG == k).sum()) for k in range(9)])
gr = np.array([[-3, -3, 0], [3, -3, 0], [3, 3, 0], [-3, 3, 0.]]); occ = trimesh.Trimesh(np.vstack([V, gr]), np.vstack([FF, [[len(V), len(V) + 1, len(V) + 2], [len(V), len(V) + 2, len(V) + 3]]]), process=False); R = RayMeshIntersector(occ, scale_to_box=False); rng = np.random.default_rng(1); NS = 72; ao = np.zeros(len(V)); up_ = np.where(np.abs(NN[:, 2:3]) < .9, [[0, 0, 1.]], [[1., 0, 0]]); T = np.cross(up_, NN); T /= np.linalg.norm(T, axis=1, keepdims=True); B = np.cross(NN, T)
for i in range(NS): u1, u2 = (i + .5) / NS, (i * .61803398875) % 1; r, ph = sqrt(u1), 2 * pi * u2; d = T * r * cos(ph) + B * r * sin(ph) + NN * sqrt(1 - u1); hit, ray, tri = R.intersects_location(V + NN * .0012, d, multiple_hits=False); dist = np.full(len(V), 9.); dist[ray] = np.linalg.norm(hit - V[ray], axis=1); ao += np.clip(dist / .45, 0, 1) ** .6
AX[:, 0] = np.clip(ao / NS * 1.06, 0, 1) ** 1.15
np.savez('out/kart-lo.npz' if LOW else 'out/kart.npz', v=V, n=NN, c=CC, x=AX, f=FF, g=GG); json.dump(dict(wheel=[list(SW), list(ax)], drive=list(DW), casters=[[-.53, .27, .052], [-.53, -.27, .052]], flag=[-.62, .36, .25]), open('out/kart.json', 'w'))

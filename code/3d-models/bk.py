# original drift kart: tube bumper frame, bucket seat, column cover, drift bar, drive wheel, casters, flag
import bpy, bmesh, numpy as np, json, sys
from math import *
from mathutils import Vector, Matrix
import embreex, trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene.collection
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
LOW = False
def tube(P, r, mat, R=.05, closed=False, res=2, n=5, caps=True, rad=None):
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
    q = Vector((0, 1, 0)).rotation_difference(Vector(d)).to_matrix().to_4x4(); lathe([(0, h), (r * .5, h), (r * .55, h * .55), (r * .62, h), (r, h * .8), (r * 1.05, 0)], mat, Matrix.Translation(p) @ q, 8)
def prism(poly, hw, mat, w=.012, seg=3):  # side profile (x, z), half width per point
    n = len(poly); v = [(x, h, z) for (x, z), h in zip(poly, hw)] + [(x, -h, z) for (x, z), h in zip(poly, hw)]; f = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    ob = mesh(v, f, mat, BEV(w, seg)); bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); return ob
def text(s, size, M, mat, w=900, depth=.0006, align='CENTER'):
    cu = bpy.data.curves.new('x', 'FONT'); cu.body = s; cu.font = FONT[w]; cu.size = size; cu.extrude = depth; cu.align_x = align; cu.align_y = 'CENTER'; cu.resolution_u = 2; ob = bpy.data.objects.new('x', cu); ob.matrix_world = M; return add(ob, mat)
def frame(o, x, y):  # matrix whose local x, y map to the given directions
    x = Vector(x).normalized(); y = Vector(y); y = (y - x * y.dot(x)).normalized(); z = x.cross(y); return Matrix.Translation(o) @ Matrix((x, y, z)).transposed().to_4x4()
def rrect(w, h, r, n=5): return [(sx * (w / 2 - r) + r * cos(a), sy * (h / 2 - r) + r * sin(a)) for (sx, sy, a0) in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 3 * pi / 2)) for a in np.linspace(a0, a0 + pi / 2, n)]
def panel(M, w, h, r, mat, t=.002, z=0.):
    P = rrect(w, h, r); n = len(P); v = [M @ Vector((x, y, z + t)) for x, y in P] + [M @ Vector((x, y, z - t)) for x, y in P]; f = [tuple(range(n))] + [(i + n, (i + 1) % n + n, (i + 1) % n, i) for i in range(n)]; return mesh(v, f, mat, (), False)

from bk import *
import bk
def collect(ng, ground=True):
    PARTS = bk.PARTS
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
    
    return V, NN, CC, AX, FF, GG

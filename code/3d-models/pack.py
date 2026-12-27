import numpy as np, base64, json, cv2, os, sys
OUT = '/home/claude/karts/site/public/'
b64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def yup(p): p = np.asarray(p, float); return np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)  # z-up sculpt to y-up web
def oct8(n):
    n = n / np.abs(n).sum(1, keepdims=True); x, y = n[:, 0].copy(), n[:, 1].copy(); k = n[:, 2] < 0; ox = np.where(k, (1 - np.abs(n[:, 1])) * np.where(n[:, 0] >= 0, 1, -1), x); oy = np.where(k, (1 - np.abs(n[:, 0])) * np.where(n[:, 1] >= 0, 1, -1), y); return np.round(np.stack([ox, oy], 1) * 32767).astype(np.int16)
def reorder(v_count, f):  # vertices in first-use order, which packs better
    order = -np.ones(v_count, int); k = 0
    flat = f.ravel(); _, first = np.unique(flat, return_index=True); seq = flat[np.sort(first)]; order[seq] = np.arange(len(seq)); return seq, order[f]
def mesh(v, n, f, uv=None, si=None, sw=None, col=None, zup=True):
    seq, f = reorder(len(v), np.asarray(f)); v, n = np.asarray(v)[seq], np.asarray(n)[seq]
    if zup: v, n = yup(v), yup(n)
    n = n / np.maximum(1e-9, np.linalg.norm(n, axis=1, keepdims=True)); lo, hi = v.min(0), v.max(0); sp = np.maximum(hi - lo, 1e-6); o = dict(n=len(v), lo=lo.round(5).tolist(), sp=sp.round(5).tolist(), p=b64(np.round((v - lo) / sp * 65535).astype(np.uint16)), nr=b64(oct8(n)), i=b64(f.ravel().astype(np.uint16 if len(v) < 65536 else np.uint32)), wide=int(len(v) >= 65536))
    if uv is not None: u = np.asarray(uv)[seq]; a, b = u.min(0), u.max(0); s = np.maximum(b - a, 1e-6); o.update(uv=b64(np.round((u - a) / s * 65535).astype(np.uint16)), ulo=a.round(6).tolist(), usp=s.round(6).tolist())
    if si is not None: o.update(si=b64(si[seq].astype(np.uint8)), sw=b64(sw[seq].astype(np.uint8)))
    if col is not None: o.update(c=b64(np.clip(np.asarray(col)[seq] * 255 + .5, 0, 255).astype(np.uint8)))
    return o
def tex(name, im, q=88, size=None):
    if size: im = cv2.resize(im, (size, size) if np.isscalar(size) else size, interpolation=cv2.INTER_AREA)
    p = OUT + 'tex/' + name + '.webp'; cv2.imwrite(p, im, [cv2.IMWRITE_WEBP_QUALITY, q]); return os.path.getsize(p)
def save(name, d): p = OUT + 'data/' + name + '.json'; open(p, 'w').write(json.dumps(d, separators=(',', ':'))); return os.path.getsize(p)

from pack import *
LO = len(sys.argv) > 1; z = np.load('out/kart-lo.npz' if LO else 'out/kart.npz'); r = json.load(open('out/kart.json')); parts = []
for g in range(int(z["g"].max()) + 1):
    f = z['f'][z['g'] == g]; seq, f2 = reorder(len(z['v']), f); f2 = f2.reshape(-1, 3); v, n, c, x = [z[k][seq] for k in 'vncx']
    o = mesh(v, n, f2, col=c); s2, _ = reorder(len(v), f2); o['px'] = b64(np.clip(x[s2] * 255 + .5, 0, 255).astype(np.uint8)); parts.append(o)
Y = lambda p: yup(p).round(4).tolist()
print(save('kart-lo' if LO else 'kart', dict(parts=parts, wheel=[Y(p) for p in r['wheel']], drive=Y(r['drive']), casters=[Y(p) for p in r['casters']], flag=Y(r['flag']))))

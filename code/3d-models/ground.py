import sys; sys.argv = sys.argv[:1] + ['2048']
from atlas import *
import atlas
OUT = '/home/claude/karts/site/public/tex/'
def nrm(h, k):  # height (tileable) to normal, x right, y up
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; return nz(np.dstack([-gx, gy, np.ones_like(h)]))
def write(name, col, N, b, q=(88, 88), size=None):
    im = (np.clip(col, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)[..., ::-1]; nn = np.dstack([b, N[..., 1] * .5 + .5, N[..., 0] * .5 + .5]); nn = (np.clip(nn, 0, 1) * 255 + .5).astype(np.uint8)
    if size: im, nn = [cv2.resize(z, size, interpolation=cv2.INTER_AREA) for z in (im, nn)]
    a = cv2.imwrite(OUT + name + '-a.webp', im, [cv2.IMWRITE_WEBP_QUALITY, q[0]]); cv2.imwrite(OUT + name + '-n.webp', nn, [cv2.IMWRITE_WEBP_QUALITY, q[1]]); cv2.imwrite(f'out/{name}.jpg', np.hstack([im, nn])); import os; print(name, os.path.getsize(OUT + name + '-a.webp'), os.path.getsize(OUT + name + '-n.webp'))
def litter(n=1024):
    b = Bag(); r = np.random.default_rng(12); atlas.rng = r; cs = np.array([(.20, .115, .050), (.25, .155, .06), (.14, .080, .042), (.22, .17, .080), (.115, .072, .040), (.28, .150, .050), (.11, .13, .045), (.16, .10, .055)]); items = []
    def put(fn, x, y, R):
        for ox in (-1, 0, 1):
            for oy in (-1, 0, 1):
                if -R < x + ox < 1 + R and -R < y + oy < 1 + R: st = r.bit_generator.state; fn(x + ox, y + oy); r.bit_generator.state = st
        fn_ = r.uniform(size=40)
    for i in range(1500):
        x, y = r.uniform(0, 1, 2); L = r.uniform(.035, .095); a = r.uniform(0, 6.283); z = .002 + .030 * i / 1500 + .008 * r.uniform(); c = cs[r.integers(len(cs))] * r.uniform(.55, 1.25); w = L * r.uniform(.16, .30); up = (r.normal() * .22, r.normal() * .22, 1); tw, bd, fo, sd = r.normal() * .5, r.normal() * .3, r.uniform(-.5, .5), r.normal() * .2
        put(lambda X, Y: b.blade((X, Y, z), (np.cos(a), np.sin(a), 0), up, L, w, None, bend=bd, fold=fo, twist=tw, side=sd, col=c, kind=4, n=7), x, y, .12)
    for i in range(150):
        x, y = r.uniform(0, 1, 2); L = r.uniform(.05, .22); a = r.uniform(0, 6.283); z = .012 + .026 * r.uniform(); k = r.normal() * .5; rr = r.uniform(.0014, .0042); c = np.array((.15, .105, .065)) * r.uniform(.6, 1.6)
        put(lambda X, Y: b.rod([[X + L * (t - .5) * np.cos(a + k * t), Y + L * (t - .5) * np.sin(a + k * t), z + .004 * np.sin(t * 9)] for t in np.linspace(0, 1, 9)], np.linspace(rr, rr * .5, 9), c), x, y, .16)
    for i in range(420):
        x, y = r.uniform(0, 1, 2); 
        if NF[int(y * 512) % 512, int(x * 512) % 512] < .56: continue
        L = r.uniform(.012, .030); a = r.uniform(0, 6.283); c = np.array(G1) * r.uniform(.45, 1.0); put(lambda X, Y: b.blade((X, Y, .038), (np.cos(a), np.sin(a), .3), (0, 0, 1), L, L * .36, None, bend=.4, fold=.2, col=c, kind=3, n=5), x, y, .05)
    g = 97; X, Y = np.meshgrid(np.linspace(-.1, 1.1, g), np.linspace(-.1, 1.1, g)); H = cv2.remap(np.tile(fbm(256, 2.6, 5), (3, 3)).astype(np.float32), ((X + 1) * 256).astype(np.float32), ((Y + 1) * 256).astype(np.float32), cv2.INTER_LINEAR); b.grid(np.dstack([X, Y, H * .035 - .012]), np.dstack([X * 0 + .5, Y]), np.array((.055, .038, .024)), 9, .5)
    I, a, N = shoot(b, n, n, 0, 1, 0, 1); I = I * (.78 + .5 * fbm(n, 3, 6)[..., None]); lum = I.mean(2); write('litter', I, N, cv2.GaussianBlur(np.clip(lum / lum.mean() * .5, 0, 1).astype(np.float32), (0, 0), 1), (86, 84))
def road(n=1024):
    f1, f2, f3, f4 = fbm(n, 1.2, 31, 40), fbm(n, 2.2, 32, 4), fbm(n, 3.0, 33, 1, 14), fbm(n, .4, 34, 120); r = np.random.default_rng(8); cr = np.zeros((n, n), np.float32)
    for k in range(7):
        x, y = r.uniform(0, n, 2); a = r.uniform(0, 6.283)
        for s in range(r.integers(40, 110)): x2, y2 = x + 6 * np.cos(a), y + 6 * np.sin(a); [cv2.line(cr, (int((x + ox) * 16), int((y + oy) * 16)), (int((x2 + ox) * 16), int((y2 + oy) * 16)), .8, 1, cv2.LINE_AA, 4) for ox in (-n, 0, n) for oy in (-n, 0, n)]; a += r.normal() * .10; x, y = x2 % n, y2 % n
    st = np.zeros((n, n), np.float32); 
    for k in range(5200): x, y = r.uniform(0, n, 2); q = r.uniform(1.2, 3.4); v = r.uniform(.4, 1); [cv2.circle(st, (int((x + ox) * 16), int((y + oy) * 16)), int(q * 16), float(v), -1, cv2.LINE_AA, 4) for ox in (-n, 0, n) for oy in (-n, 0, n) if -5 < x + ox < n + 5 and -5 < y + oy < n + 5]
    ws = np.clip((f2 - .40) * 3, 0, 1); h = f1 * .55 + st * .35 * ws + f3 * .5 - cr * 1.1 + f4 * .15; hb = cv2.GaussianBlur(np.tile(h, (3, 3)), (0, 0), 1.0)[n:2 * n, n:2 * n]; col = np.array((.078, .074, .066))[None, None] * (.55 + .9 * f1 + .35 * (f3 - .5) + .55 * st * ws)[..., None] * (1 + .10 * (f2 - .5))[..., None]; mud = np.clip((f3 - .53) * 5, 0, 1) * np.clip(1.2 - st * ws, 0, 1); col = col * (1 - .5 * mud[..., None]) + .5 * mud[..., None] * np.array((.13, .095, .058)); col *= (1 - .75 * cr)[..., None]; write('road', col, nrm(hb, 2.6), np.clip((h - h.mean()) / h.std() * .16 + .5, 0, 1), (84, 82))
def bark(w=512, h=1024):
    n = 1024; r = np.random.default_rng(3); f = np.fft.fft2(r.normal(size=(n, n))); ky, kx = np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n, indexing='ij')
    def an(sx, sy, be, sd): z = np.fft.fft2(np.random.default_rng(sd).normal(size=(n, n))); K_ = np.hypot(kx / sx, ky / sy); K_[0, 0] = 1; A = K_ ** (-be / 2) * (K_ > .9); A[0, 0] = 0; g = np.fft.ifft2(z * A).real; return g / g.std()
    a, b, c, d = an(3., .7, 2.6, 1), an(7, 1.6, 2.4, 2), an(1, 1, 2.8, 3), an(22, 9, 1.6, 4); rid = 1 - np.abs(np.tanh(a * .9 + .35 * b)); hgt = 1 - rid ** 2.2 + .14 * b + .07 * d; hgt = (hgt - hgt.min()) / (hgt.max() - hgt.min()); cav = np.clip((hgt - .15) * 1.7, 0, 1); col = np.array((.105, .080, .058)) * (.30 + 1.05 * cav + .12 * d * .5)[..., None] * (1 + .12 * c)[..., None]; ms = np.clip((c + .35 * b - .15) * 1.1, 0, 1) * np.clip(cav * 1.3, .25, 1); col = col * (1 - .75 * ms[..., None]) + .75 * ms[..., None] * np.array((.075, .115, .028)) * (.6 + .5 * cav + .16 * d)[..., None]; li = np.clip((an(2, 2, 2.2, 9) - 1.35) * 2, 0, 1); col = col * (1 - .6 * li[..., None]) + .6 * li[..., None] * np.array((.27, .29, .22)); write('bark', col, nrm(hgt.astype(np.float32), 9.), np.clip(cav, 0, 1), (84, 84), (w, h))
def rock(n=512):
    a, b, c = fbm(n, 2.6, 41, 2), fbm(n, 1.8, 42, 12), fbm(n, 2.4, 43, 3); rd = 1 - np.abs(a * 2 - 1); h = a * .8 + .25 * b - .55 * np.clip((rd - .90) * 9, 0, 1); col = np.array((.165, .155, .135)) * (.45 + .75 * a + .4 * b)[..., None]; ms = np.clip((c - .52) * 6, 0, 1); col = col * (1 - .6 * ms[..., None]) + .6 * ms[..., None] * np.array((.075, .105, .035)); write('rock', col, nrm(h, 5.), np.clip(h, 0, 1), (84, 84))
for f in ([globals()[k] for k in __import__("os").environ.get("ONLY","litter,road,bark,rock").split(",")]): t = time.time(); f(); print(round(time.time() - t, 1), 's')

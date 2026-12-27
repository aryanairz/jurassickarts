import numpy as np, cv2
from pack import tex
rng = np.random.default_rng(5)
def fbm(n, beta, seed, lo=1, hi=1e9):  # tileable noise from a shaped spectrum
    r = np.random.default_rng(seed); f = np.fft.fft2(r.normal(size=(n, n))); k = np.fft.fftfreq(n) * n; K = np.hypot(*np.meshgrid(k, k)); K[0, 0] = 1; A = K ** (-beta / 2); A[(K < lo) | (K > hi)] = 0; A[0, 0] = 0; g = np.fft.ifft2(f * A).real; g = (g - g.mean()) / g.std(); return np.clip(.5 + g * .19, 0, 1)
def canopy(n=1024, leaves=5200, seed=2):
    r = np.random.default_rng(seed); S = 4; im = np.full((n, n), 255, np.uint8); dens = fbm(256, 3.2, 11, 1, 12); c = 0
    while c < leaves:
        x, y = r.uniform(0, n, 2); 
        if dens[int(y * 256 / n) % 256, int(x * 256 / n) % 256] < r.uniform(.30, .62): c += .25; continue
        L = r.uniform(12, 46); w = L * r.uniform(.22, .42); a = r.uniform(0, 6.283); t = np.linspace(0, 1, 9); px = np.r_[t, t[::-1]] * L - L / 2; hw = np.sin(np.pi * t ** .8) * w / 2; py = np.r_[hw, -hw[::-1]]; ca, sa = np.cos(a), np.sin(a); P = np.stack([px * ca - py * sa, px * sa + py * ca], 1); c += 1
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                q = P + [x + ox, y + oy]
                if q.max() < 0 or q[:, 0].min() > n or q[:, 1].min() > n or q[:, 0].max() < 0 or q[:, 1].max() < 0: continue
                cv2.fillPoly(im, [np.round(q * 16).astype(np.int32)], 0, cv2.LINE_AA, 4)
    big = np.tile(im, (3, 3)); b1 = cv2.GaussianBlur(big, (0, 0), 5)[n:2 * n, n:2 * n]; b2 = cv2.GaussianBlur(big, (0, 0), 13)[n:2 * n, n:2 * n]; return cv2.addWeighted(b1, .6, b2, .4, 0)
if __name__ == "__main__":
    d = canopy(); d = cv2.normalize(d, None, 0, 255, cv2.NORM_MINMAX); print('gap share', (d > 128).mean()); d = cv2.resize(d, (512, 512), interpolation=cv2.INTER_AREA); print(tex('dapple', cv2.merge([d, d, d]), 90))
    a, b, c = fbm(512, 2.6, 21), fbm(512, 2.0, 22, 3), fbm(512, 3.2, 23, 1, 24); im = (np.stack([c, b, a], 2) * 255).astype(np.uint8); print(tex('noise', im, 92))
    cv2.imwrite('out/noise.png', np.hstack([cv2.merge([d, d, d]), im]))

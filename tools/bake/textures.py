"""Textures drawn for this project: chair cane, the dhurrie, the prints and a wear map. Run with any Python that has numpy (Blender's does)."""
import numpy as np, sys, os
out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else sys.argv[1]
rng = np.random.default_rng(7)
def save(name, a):
    import bpy
    a = np.clip(a, 0, 1).astype(np.float32); h, w = a.shape[:2]
    if a.shape[2] == 3: a = np.dstack([a, np.ones((h, w), np.float32)])
    im = bpy.data.images.new(name, w, h, alpha=True); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'
    im.pixels.foreach_set(a[::-1].ravel()); im.filepath_raw = f'{out}/{name}.png'; im.file_format = 'PNG'; im.save()
def hexc(s): return np.array([int(s[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def normal(h, k):  # tileable, +y up
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k
    n = np.dstack([-dx, -dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); return n * .5 + .5
def noise(h, w, cells):  # tileable value noise
    ch, cw = cells; g = rng.random((ch, cw)); y = np.arange(h) / h * ch; x = np.arange(w) / w * cw
    yi, xi = y.astype(int), x.astype(int); fy, fx = y - yi, x - xi; fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    a = lambda i, j: g[(yi + i) % ch][:, (xi + j) % cw]
    return (a(0, 0) * (1 - fx) + a(0, 1) * fx) * (1 - fy)[:, None] + (a(1, 0) * (1 - fx) + a(1, 1) * fx) * fy[:, None]

def cane(S=512, n=2):
    """Six-way chair cane. Each strand is a rounded ribbon that dips under and over its neighbours."""
    v, u = np.mgrid[0:S, 0:S] / S * n; v = n - v
    H = np.full((S, S), -9.0); C = np.zeros((S, S, 3)); tones = [hexc(x) for x in ('d9b27a', 'cfa466', 'e2bf8c', 'c4975a')]; k = 0
    def strand(d, t, w, z, tone, seedy):
        nonlocal H, C
        inside = np.abs(d) < w; prof = z + .55 * w * np.sqrt(np.clip(1 - (d / w) ** 2, 0, 1)); on = inside & (prof > H)
        fibre = .93 + .09 * np.sin(d / w * 9 + seedy) + .05 * np.sin(t * 23 + seedy * 3)
        H = np.where(on, prof, H); C = np.where(on[..., None], (tone * fibre[..., None]), C)
    near = lambda x: x - np.round(x)
    for o in (-.105, .105):
        strand(near(u + o), v, .062, .05 * np.cos(v * np.pi * 2 + (0 if o > 0 else np.pi)), tones[0 if o > 0 else 2], 1 + o)
        strand(near(v + o), u, .062, -.05 * np.cos(u * np.pi * 2 + (0 if o > 0 else np.pi)), tones[1 if o > 0 else 0], 3 + o)
    for s in (1, -1):
        strand(near(u - s * v) / np.sqrt(2), u, .06, .045 * np.cos((u + s * v) * np.pi * 2 + (0 if s > 0 else np.pi)) - .02, tones[3 if s > 0 else 1], 5 + s)
    A = (H > -5).astype(float); h = np.where(H > -5, H, -.12)
    shade = np.clip(.62 + (h + .1) * 2.6, .5, 1.04)
    col = np.where(A[..., None] > 0, C * shade[..., None], hexc('8f6a38'))
    save('cane_c', np.dstack([col, A])); save('cane_n', normal(h, S / 9))

def rug(W=2048, H=1280):
    lime, clay, kota, sand, ink = map(hexc, ('ddd4bf', 'a5543a', '47594f', 'bda27a', '3a3d38'))
    im = np.tile(lime, (H, W, 1)); f = W / 1024
    def rect(x, y, w, h, c): im[max(0, int(y * f)):int((y + h) * f), max(0, int(x * f)):int((x + w) * f)] = c
    def band(a, w, c): rect(a, 0, w, 640, c); rect(1024 - a - w, 0, w, 640, c)
    for b in ((0, 46, kota), (54, 8, ink), (74, 26, clay), (108, 8, sand), (196, 8, sand), (212, 26, clay), (246, 8, ink)): band(*b)
    def dia(cx, cy, n, c, s=8):
        for i in range(-n, n + 1): hh = (n - abs(i)) * s + s / 2; rect(cx + i * s - s / 2, cy - hh, s, hh * 2, c)
    for i in range(8):
        for cx in (156, 868): dia(cx, 40 + i * 80, 4, kota)
    for i in range(4):
        for j in range(4): cx, cy = 332 + i * 120, 80 + j * 160; dia(cx, cy, 7, sand); dia(cx, cy, 5, lime); dia(cx, cy, 2, clay)
    # edges of each colour wander by a yarn or two, and no two yarns took the dye alike
    y = np.arange(H); jit = np.repeat(rng.integers(-2, 3, H // 4 + 1), 4)[:H]
    im = np.stack([np.roll(im[r], jit[r], 0) for r in y])
    im *= (1 + (np.repeat(rng.random(W // 4), 4) - .5) * .13)[None, :, None] * (1 + (np.repeat(rng.random(H // 6 + 1), 6)[:H] - .5) * .09)[:, None, None]
    im *= (.96 + .08 * noise(H, W, (5, 8)))[..., None]
    yy, xx = np.mgrid[0:H, 0:W]; im *= (.9 + .13 * np.abs(np.sin(xx * np.pi / 4 + (yy // 4 % 2) * np.pi / 2)))[..., None]
    save('rug_c', im)
    S = 256; v, u = np.mgrid[0:S, 0:S] / S * 16  # sixteen picks to a repeat
    h = np.abs(np.sin(np.pi * u + (np.floor(v * 1) % 2) * np.pi / 2)) ** .7 * np.abs(np.sin(np.pi * v)) ** .5
    save('rug_n', normal(h * .5 + .1 * noise(S, S, (32, 32)), 3.2))

def art():
    """Three quiet prints: a sun over a hill, an arch, and a leaf."""
    W, H = 384, 512; y, x = np.mgrid[0:H, 0:W]; x = x / W; y = y / H; asp = W / H
    paper = hexc('ece4d3'); rust, ochre, green, ink, sand = map(hexc, ('a8573c', 'c39a55', '5b6d5c', '3f5068', 'd3bd97'))
    grain = (.95 + .1 * noise(H, W, (64, 48)))[..., None]
    lay = lambda im, m, c: im * (1 - m[..., None]) + c * m[..., None]
    soft = lambda d, k=160: np.clip(d * k + .5, 0, 1)
    wob = .012 * (noise(H, W, (6, 5)) - .5)
    a = np.tile(paper, (H, W, 1)); a = lay(a, soft(.25 - np.hypot((x - .52), (y - .36) / asp) + wob), rust); a = lay(a, soft(y - (.64 + .06 * np.sin(x * 4 + .6)) + wob), ochre); a = lay(a, soft(y - (.79 + .05 * np.sin(x * 5 + 3)) + wob), green)
    b = np.tile(paper, (H, W, 1))
    for r, c in ((.36, sand), (.26, rust), (.15, ink)):
        d = np.where(y > .5, r - np.abs(x - .5), r - np.hypot(x - .5, (y - .5) / asp)); b = lay(b, soft(d + wob) * soft(.88 - y), c)
    c = np.tile(hexc('e6dcc6'), (H, W, 1)); c = lay(c, soft(.004 + .002 * y - np.abs(x - .5 - .06 * np.sin(y * 3))) * soft(y - .14) * soft(.92 - y), green)
    for i in range(7):
        for s in (-1, 1):
            cy = .2 + i * .095; cx = .5 + .06 * np.sin(cy * 3); L = .27 * np.sin((i + 1.6) / 8.4 * np.pi); dx = s * (x - cx); dy = (y - cy) / asp + dx * .55
            t = np.clip(dx / L, 0, 1); c = lay(c, soft(.052 * np.sin(t * np.pi) ** .8 - np.abs(dy) + wob * .5) * (dx > 0) * (dx < L), green if (i + (s > 0)) % 3 else hexc('7f8b62'))
    save('art_c', np.hstack([a * grain, b * grain, c * grain]))

def wear(S=512):
    """Where hands, cloths and shoes have been. R: broad smudges, G: fine grain, B: brushed streaks."""
    broad = .55 * noise(S, S, (5, 5)) + .3 * noise(S, S, (11, 11)) + .15 * noise(S, S, (29, 29)); fine = .5 * noise(S, S, (64, 64)) + .5 * noise(S, S, (170, 170))
    streak = .5 * noise(S, S, (170, 3)) + .5 * noise(S, S, (90, 5)); st = lambda q: (q - q.min()) / (q.max() - q.min()); save('wear_c', np.dstack([st(broad), st(fine), st(streak)]))
if __name__ == '__main__': cane(); rug(); art(); wear()

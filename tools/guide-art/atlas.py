"""Paints the Wicked Guide's island map (nrftw-guide/art/atlas.jpg) from scratch. Our own painting: only the rough
position of each area is real. 1000 x 1000 map units, north up. Needs numpy and opencv.   python3 tools/guide-art/atlas.py"""
import numpy as np, cv2, os, sys
N = 1600; K = N / 1000; rng = np.random.default_rng(7)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) / K
def noise(scale, oct=5, seed=0, ridged=False):
    r = np.random.default_rng(seed); out = np.zeros((N, N), np.float32); amp = 1; tot = 0; g = scale
    for _ in range(oct):
        m = int(1000 / g) + 4; a = r.random((m, m)).astype(np.float32); a = cv2.resize(a, (N, N), interpolation=cv2.INTER_CUBIC)
        out += amp * ((1 - np.abs(a * 2 - 1)) if ridged else a); tot += amp; amp *= .52; g /= 2.05
    return out / tot
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def blob(x, y, a, b, rot=0):
    c, s = np.cos(np.radians(rot)), np.sin(np.radians(rot)); u = (xx - x) * c + (yy - y) * s; v = -(xx - x) * s + (yy - y) * c
    return 1 - np.sqrt((u / a) ** 2 + (v / b) ** 2)
def mix(a, b, t): return a + (b - a) * t[..., None]
def col(h): return np.array([int(h[i:i + 2], 16) for i in (5, 3, 1)], np.float32) / 255   # BGR
warp = (noise(120, 5, 1) - .5); wx = (noise(45, 5, 2) - .5)
def grp(*b): return np.max(np.stack(b), 0)
R = {  # each area as a few soft ovals
 'keep': grp(blob(205, 610, 135, 46, -4), blob(120, 560, 70, 60), blob(140, 645, 36, 34), blob(300, 590, 60, 48)),
 'shallows': grp(blob(235, 690, 92, 42, 6), blob(180, 675, 52, 44)),
 'glades': grp(blob(345, 560, 100, 62, 8), blob(420, 585, 46, 38), blob(300, 520, 62, 46)),
 'sacrament': grp(blob(540, 492, 142, 104), blob(480, 420, 82, 62), blob(600, 455, 84, 62)),
 'marin': grp(blob(515, 250, 122, 104), blob(520, 130, 112, 116), blob(445, 200, 74, 100)),
 'pass': grp(blob(790, 390, 122, 104), blob(830, 250, 112, 122), blob(760, 300, 84, 110), blob(880, 110, 78, 104, 25)),
 'meadows': grp(blob(470, 668, 56, 34), blob(345, 728, 44, 30), blob(440, 745, 130, 110), blob(530, 790, 112, 98), blob(450, 880, 110, 82))}
land = np.max(np.stack(list(R.values())), 0) + warp * .55 + wx * .42
def line(pts, w):   # distance-shaped strip: a causeway or a river
    m = np.zeros((N, N), np.uint8); cv2.polylines(m, [np.int32(np.array(pts) * K)], True if 0 else False, 255, 1, cv2.LINE_AA)
    return 1 - np.clip(cv2.distanceTransform(255 - m, cv2.DIST_L2, 5) / K / w, 0, 1)
land = np.maximum(land, line([(541, 392), (546, 366), (551, 340)], 9) * .5)                 # causeway to the woods
land -= line([(385, 640), (425, 626), (480, 620), (560, 622), (640, 600), (700, 560)], 13) * .9   # water south of the city
land -= line([(400, 372), (470, 362), (560, 358), (640, 372)], 15) * .7 * (np.abs(xx - 546) > 9)   # lake belt north of it
land = np.maximum(land, line([(640, 453), (700, 449)], 8) * .4)
L = sm(.02, .075, land); inside = np.clip(land, 0, 1)
W = np.stack([np.clip(v + .35 + warp * .4, 0, 1) ** 4 for v in R.values()]); W /= W.sum(0) + 1e-6; w = dict(zip(R, W))
# heights
rid = noise(110, 6, 5, True); hill = noise(80, 5, 6)
mtn = np.clip(w['pass'] * 1.0 + w['keep'] * .35 + w['shallows'] * .05, 0, 1)
valley = np.maximum.reduce([line([(655, 453), (700, 449), (745, 455), (800, 440), (850, 415), (840, 370), (870, 300), (840, 250), (822, 200), (850, 120), (930, 25)], 46), blob(838, 378, 50, 34) * 1.4, blob(766, 326, 42, 32) * 1.3])
H = (inside ** .6) * 26 * (.5 + hill) + mtn * np.clip(rid - .38, 0, 1) ** 1.25 * 330 * (1 - .8 * np.clip(valley, 0, 1)) * sm(0, .3, land)
H += w['sacrament'] * 34 * np.clip(blob(560, 480, 130, 100), 0, 1); H += w['meadows'] * hill * 14; H = (H * L).astype(np.float32)
H = cv2.GaussianBlur(H, (0, 0), 1.1)
gx, gy = cv2.Sobel(H, cv2.CV_32F, 1, 0, ksize=3) / 8, cv2.Sobel(H, cv2.CV_32F, 0, 1, ksize=3) / 8
nz = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1); sun = np.array([-.62, -.42, .66]); sh = np.clip((-gx * sun[0] - gy * sun[1] + sun[2]) * nz, 0, 1.25)
# soft long shadows toward the lower right
sha = np.zeros_like(H); 
for i in range(1, 26): sha = np.maximum(sha, np.roll(np.roll(H, int(i * 2.4), 1), int(i * 1.6), 0) - H - i * 2.1)
shadow = cv2.GaussianBlur(1 - .55 * sm(0, 16, sha), (0, 0), 2)
n1, n2, n3 = noise(30, 5, 11), noise(12, 4, 12), noise(170, 4, 13)
def ground(a, b, c): return mix(mix(np.broadcast_to(col(a), (N, N, 3)), col(b), sm(.35, .65, n1)), col(c), sm(.55, .8, n2) * .7)
G = {'keep': ground('#6f6a58', '#857a60', '#565346'), 'shallows': ground('#b8a47c', '#cdb98d', '#8f8b72'), 'glades': ground('#7c7a3e', '#98893f', '#5d6638'),
     'sacrament': ground('#7f7a50', '#8f8455', '#6a6c46'), 'marin': ground('#4f6138', '#6f6b36', '#3e5434'), 'pass': ground('#5d5f66', '#74747a', '#46474f'), 'meadows': ground('#a8913f', '#c0a146', '#8a8a42')}
C = sum(w[k][..., None] * G[k] for k in G)
marsh = sm(0, .5, blob(575, 800, 62, 80) + warp * .8) * w['meadows']; C = mix(C, col('#5f7d3c'), marsh * .85)
# fields: turned patches with furrows
rs = np.random.default_rng(3); seeds = np.stack([rs.uniform(330, 545, 70), rs.uniform(665, 900, 70)], 1).astype(np.float32); d = np.full((N, N), 1e9, np.float32); d2 = d.copy(); idx = np.zeros((N, N), np.int32)
for i, (sx, sy) in enumerate(seeds):
    q = (xx + warp * 40 - sx) ** 2 + (yy + wx * 30 - sy) ** 2; new = q < d; d2 = np.where(new, d, np.minimum(d2, q)); d = np.where(new, q, d); idx = np.where(new, i, idx)
ang = rs.uniform(0, np.pi, 70)[idx]; pal = np.stack([col(c) for c in ('#d7a83c', '#c4932f', '#8d9440', '#e0bb58', '#a7883c')])[rs.integers(0, 5, 70)[idx]]
fur = .5 + .5 * np.sin((xx * np.cos(ang) + yy * np.sin(ang)) * 2.4); field = w['meadows'] * (1 - marsh) * sm(.1, .3, land); C = mix(C, pal * (.82 + .26 * fur[..., None]), field * .8); C *= 1 - (.35 * field * (1 - sm(0, 6, np.sqrt(d2) - np.sqrt(d))))[..., None]
C = mix(C, col('#75706a'), sm(.55, 1.25, np.hypot(gx, gy)) * .8)                                            # bare rock on steep ground
snow = sm(20, 46, H + n1 * 26) * w['pass'] * sm(.35, .8, nz + .25); C = mix(C, col('#eef0f6'), snow)
lava = np.clip(np.maximum(blob(766, 326, 34, 24), line([(766, 326), (785, 300), (806, 262), (818, 225)], 8)) + warp * 1.1 * sm(0, .6, np.maximum(blob(766, 326, 66, 50), blob(800, 262, 44, 60))), 0, 1); C = mix(C, col('#3a2622'), sm(0, .25, lava))
C = mix(C, col('#d8c08c'), (1 - sm(.05, .12, land)) * .8)                                                       # beach rim
lit = (.34 + .92 * sh)[..., None] * shadow[..., None] * np.array([.80, .96, 1.1], np.float32) + (1 - shadow[..., None]) * np.array([.16, .08, .04], np.float32); I = C * lit
# sea
dist = cv2.distanceTransform((L < .5).astype(np.uint8), cv2.DIST_L2, 5) / K
S = mix(np.broadcast_to(col('#0f2a30'), (N, N, 3)), col('#3f8a83'), np.exp(-dist / 13)); S = S * (.82 + .36 * noise(9, 3, 21)[..., None]) * (.8 + .4 * n3[..., None])
for k, r in enumerate((4, 9, 15)): S = mix(S, col('#cfe8d8'), np.exp(-((dist + warp * 9 - r) / .75) ** 2) * (.5, .28, .14)[k])
I = mix(S, I, L)
def P(x, y): return int(x * K), int(y * K)
def road(pts, c='#e8cf9a', t=2):
    m = np.zeros((N, N), np.uint8); p = np.array(pts, float); q = [p[0]]
    for a, b in zip(p[:-1], p[1:]): q += [a + (b - a) * s for s in (np.linspace(0, 1, 24)[1:])]
    q = np.array(q); q[1:-1] += np.stack([np.sin(np.arange(len(q)) * .33), np.cos(np.arange(len(q)) * .27)], 1)[1:-1] * 3.2; q = cv2.blur(q.astype(np.float32), (1, 9), borderType=cv2.BORDER_REPLICATE)
    cv2.polylines(m, [np.int32(q * K)], False, 255, t + 3, cv2.LINE_AA); a = cv2.GaussianBlur(m, (0, 0), 1.2).astype(np.float32) / 255; global I; I = mix(I, col('#3a2f22'), a * .4); m[:] = 0
    cv2.polylines(m, [np.int32(q * K)], False, 255, t, cv2.LINE_AA); I = mix(I, col(c), m.astype(np.float32) / 255 * .8)
road([(240, 695), (222, 660), (250, 619), (347, 597), (383, 598), (434, 600), (455, 560), (522, 537)]); road([(522, 537), (590, 480), (650, 453), (695, 449), (763, 455), (859, 419), (845, 370), (871, 296), (820, 200), (870, 90), (930, 26)])
road([(522, 537), (520, 450), (541, 385), (551, 342), (525, 262), (506, 165), (564, 120)]); road([(405, 602), (433, 655), (430, 715), (451, 782), (525, 799), (590, 772)]); road([(383, 598), (331, 551)])
# trees: dabs drawn back to front, each with a shadow and a lit side
def trees(area, n, cols, r, seed, lo=.12):
    global I; q = np.random.default_rng(seed); I = np.ascontiguousarray(I.astype(np.float32)); pts = q.uniform(0, N - 1, (n, 2)); pts = pts[np.argsort(pts[:, 1])]; dens = noise(55, 4, seed + 50); rd = 0
    for x, y in pts.astype(int):
        if land[y, x] < lo or area[y, x] < .5 or dens[y, x] < .44 or np.abs(I[y, x] - col('#e8cf9a')).sum() < .28: continue
        s = r * q.uniform(.6, 1.25); c = col(cols[q.integers(len(cols))]) * q.uniform(.75, 1.15)
        cv2.ellipse(I, (int(x + s * .7), int(y + s * .5)), (int(s * 1.25), int(s * .7)), 20, 0, 360, (I[y, x] * .42).tolist(), -1, cv2.LINE_AA)
        cv2.circle(I, (x, y), int(s), (c * .55).tolist(), -1, cv2.LINE_AA); cv2.circle(I, (int(x - s * .22), int(y - s * .28)), max(1, int(s * .68)), c.tolist(), -1, cv2.LINE_AA); cv2.circle(I, (int(x - s * .4), int(y - s * .45)), max(1, int(s * .3)), np.clip(c * 1.4 + .06, 0, 1).tolist(), -1, cv2.LINE_AA)
def pines(area, n, seed):
    global I; q = np.random.default_rng(seed); I = np.ascontiguousarray(I.astype(np.float32)); pts = q.uniform(0, N - 1, (n, 2)); pts = pts[np.argsort(pts[:, 1])]
    for x, y in pts.astype(int):
        if land[y, x] < .1 or area[y, x] < .5 or H[y, x] > 62 or n1[y, x] < .47: continue
        s = q.uniform(5, 10); c = col('#2f4a42') * q.uniform(.7, 1.2); cv2.fillPoly(I, [np.int32([(x - s * .5, y), (x + s * .5, y), (x, y - s * 1.6)])], (c * .7).tolist(), cv2.LINE_AA); cv2.fillPoly(I, [np.int32([(x - s * .5, y), (x, y), (x, y - s * 1.6)])], (c * 1.35).tolist(), cv2.LINE_AA)
trees(w['marin'], 15000, ['#a8642c', '#c98a35', '#6f7a35', '#4d6a38', '#8a4a28', '#d5a544'], 8.5, 31); trees(w['glades'], 6500, ['#b9973d', '#8f8a3c', '#6c7838', '#d0ab4a'], 7.5, 32); trees(w['meadows'] * (n1 > .52), 4200, ['#7f8a3c', '#5f7436', '#a9963f'], 6, 33); trees(w['keep'], 2500, ['#66703c', '#4f6238'], 5.5, 34); pines(w['pass'], 11000, 35)
# buildings: tiny lit blocks
I = np.ascontiguousarray(I.astype(np.float32)); glow = np.zeros((N, N), np.float32)
def house(x, y, s, roof, q):
    X, Y = P(x, y); c = col(roof) * q.uniform(.8, 1.2); cv2.ellipse(I, (X + s, Y + s // 2 + 1), (s + 3, s // 2 + 2), 25, 0, 360, (.07, .08, .08), -1, cv2.LINE_AA); cv2.rectangle(I, (X - s, Y - s // 3), (X + s, Y + s // 2 + 2), (col('#8f7f66') * q.uniform(.7, 1)).tolist(), -1)
    cv2.fillPoly(I, [np.int32([(X - s - 1, Y - s // 3), (X + s + 1, Y - s // 3), (X + s // 2, Y - s - 2), (X - s // 2, Y - s - 2)])], c.tolist(), cv2.LINE_AA)
    if q.random() < .75: a, b = X + int(q.integers(-s + 1, s)), Y + s // 4; cv2.rectangle(I, (a, b - 1), (a + 1, b + 1), (.45, .82, 1.), -1); glow[b, a] = 1
def town(cx, cy, rx, ry, n, s, seed, roofs):
    q = np.random.default_rng(seed); p = []
    while len(p) < n:
        a, r = q.uniform(0, 6.283), np.sqrt(q.random()); x, y = cx + np.cos(a) * r * rx, cy + np.sin(a) * r * ry
        if land[int(y * K), int(x * K)] > .1: p.append((y, x))
    for y, x in sorted(p): house(x, y, int(q.integers(s, s + 3)), roofs[q.integers(len(roofs))], q)
def tower(x, y, wd, ht, roof='#54606a', body='#9b8a70', wins=2):
    X, Y = P(x, y); cv2.ellipse(I, (X + wd, Y + 2), (wd * 2, wd), 20, 0, 360, (.06, .07, .07), -1, cv2.LINE_AA); b = col(body); cv2.rectangle(I, (X - wd, Y - ht), (X + wd, Y), (b * .62).tolist(), -1); cv2.rectangle(I, (X - wd, Y - ht), (X - wd // 4, Y), (b * 1.05).tolist(), -1)
    cv2.fillPoly(I, [np.int32([(X - wd - 2, Y - ht), (X + wd + 2, Y - ht), (X, Y - ht - int(wd * 2.6))])], (col(roof) * .75).tolist(), cv2.LINE_AA); cv2.fillPoly(I, [np.int32([(X - wd - 2, Y - ht), (X, Y - ht), (X, Y - ht - int(wd * 2.6))])], (col(roof) * 1.4).tolist(), cv2.LINE_AA)
    for i in range(wins): yy_ = Y - int(ht * (i + 1) / (wins + 1)); cv2.rectangle(I, (X - 1, yy_ - 2), (X + 1, yy_ + 2), (.45, .85, 1.), -1); glow[yy_, X] = 2.5
def wall(pts, c='#a39478'):
    p = np.int32(np.array(pts) * K); cv2.polylines(I, [p + [3, 5]], False, (.07, .08, .08), 8, cv2.LINE_AA); cv2.polylines(I, [p], False, (col(c) * .62).tolist(), 8, cv2.LINE_AA); cv2.polylines(I, [p - [1, 3]], False, (col(c) * 1.05).tolist(), 3, cv2.LINE_AA)
roofs = ['#8a5a3c', '#7a4a38', '#5b6266', '#9c7044', '#4f5a5c']
wall([(455, 555), (430, 510), (425, 455), (445, 405), (500, 385), (541, 384), (600, 395), (655, 425), (655, 453)]); town(515, 495, 78, 66, 330, 4, 41, roofs); town(600, 470, 40, 40, 70, 4, 42, roofs); wall([(655, 453), (640, 505), (590, 545), (520, 575), (455, 555)])
for x, y in ((455, 556), (430, 508), (446, 406), (541, 384), (654, 428), (640, 505), (590, 545)): tower(x, y, 5, 20)
for x, y, a, b in ((572, 452, 6, 30), (618, 446, 6, 32), (595, 432, 7, 36), (597, 466, 11, 52), (549, 508, 8, 58), (468, 438, 6, 36)): tower(x, y, a, b, wins=3)
wall([(150, 632), (195, 588), (262, 583), (300, 604), (280, 638), (200, 648), (150, 632)], '#8d8270'); [tower(x, y, 6, 26, '#4b4f50', '#8d8270', 1) for x, y in ((150, 632), (200, 590), (262, 585), (300, 606), (232, 648), (136, 656), (183, 690))]
town(560, 118, 34, 26, 34, 5, 43, ['#8a5a3c', '#6d7a3a', '#9c7044']); town(405, 822, 24, 16, 14, 5, 44, ['#6b4a34', '#7a5638']); town(367, 770, 14, 10, 7, 5, 45, ['#9c7044']); tower(451, 272, 10, 44, '#7b6b2e', '#a99a6a', 3); tower(436, 270, 5, 28, '#7b6b2e', '#a99a6a', 1); tower(466, 272, 5, 28, '#7b6b2e', '#a99a6a', 1)
for x, y in ((808, 206), (848, 206)): tower(x, y, 9, 50, '#3d3f49', '#77757a', 2)
wall([(780, 204), (876, 204)], '#77757a'); tower(873, 296, 7, 28, '#3d3f49', '#77757a', 1); tower(329, 724, 6, 34)
def windmill(x, y):
    tower(x, y, 7, 26, '#7a4a38'); X, Y = P(x, y); Y -= 30
    for a in (.5, 2.07, 3.64, 5.21): cv2.line(I, (X, Y), (int(X + np.cos(a) * 24), int(Y + np.sin(a) * 24)), (.30, .42, .52), 4, cv2.LINE_AA); cv2.line(I, (X, Y), (int(X + np.cos(a) * 24), int(Y + np.sin(a) * 24)), (.66, .82, .92), 1, cv2.LINE_AA)
windmill(473, 648)
X, Y = P(300, 672); [cv2.ellipse(I, (X + i * 6, Y), (3, 12), 12, 180, 360, (.10, .14, .18), 2, cv2.LINE_AA) for i in range(-3, 4)]                      # wreck ribs
for a, b in (((436, 601), (453, 575)), ((405, 602), (433, 652)), ((652, 453), (694, 450))): cv2.line(I, P(*a), P(*b), (.12, .16, .2), 9, cv2.LINE_AA); cv2.line(I, P(*a), P(*b), (.50, .66, .76), 5, cv2.LINE_AA)   # bridges
# lava and window light
lg = sm(.12, .5, lava); I = mix(I, col('#ff9a3c'), lg * .95); I = mix(I, col('#ffe08a'), sm(.45, .8, lava)); bl = cv2.GaussianBlur(lg, (0, 0), 16) * .9 + cv2.GaussianBlur(lg, (0, 0), 45) * .8; I += bl[..., None] * np.array([.10, .32, .85], np.float32) * .8
g = cv2.GaussianBlur(glow, (0, 0), 3) * 9 + cv2.GaussianBlur(glow, (0, 0), 16) * 26; I += np.clip(g, 0, .34)[..., None] * np.array([.22, .55, 1.], np.float32)
# brush: colour follows the shapes
b8 = (np.clip(I, 0, 1) * 255).astype(np.uint8); o = cv2.bilateralFilter(b8, 7, 26, 5).astype(np.float32) / 255; I = o * .72 + b8.astype(np.float32) / 255 * .28
tx = cv2.filter2D(rng.normal(0, 1, (N, N)).astype(np.float32), -1, np.eye(13, dtype=np.float32) / 13); I *= 1 + tx[..., None] * .10
# clouds over the ground nobody has mapped, then grade and edge shade
unk = np.clip(sm(.62, .95, np.maximum.reduce([1 - blob(500, 0, 420, 70) - .0 if 0 else np.zeros_like(xx), blob(1000, 620, 360, 190) + .75, blob(500, -30, 420, 110) + .55, blob(1010, 60, 150, 260) + .28, blob(250, 250, 200, 190) + .42])) + (n3 - .5) * 1.5 + (noise(60, 5, 62) - .5) * 1.4, 0, 1) * (1 - sm(-.12, .06, land))
cl = noise(140, 6, 61); cshade = (.30 + .5 * cl)[..., None] * np.array([.60, .60, .54], np.float32) + np.array([.05, .05, .04], np.float32); I = mix(I, cshade, unk * sm(.30, .55, cl + unk * .25) * .92)
v = np.hypot((xx - 500) / 620, (yy - 500) / 620); I *= (1 - .55 * sm(.55, 1.15, v))[..., None]
I = np.clip(I, 0, 1) ** .94; lum = I.mean(2, keepdims=True); I = lum + (I - lum) * 1.06; I = I + np.array([.018, .008, 0], np.float32) * (1 - lum) + rng.normal(0, .008, (N, N, 1)).astype(np.float32)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '../../nrftw-guide/art/atlas.jpg')
cv2.imwrite(out, (np.clip(I, 0, 1) * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 80, cv2.IMWRITE_JPEG_PROGRESSIVE, 1]); print(os.path.getsize(out) // 1024, 'KB')

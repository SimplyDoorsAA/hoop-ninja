"""Paints the Wicked Guide's island map from scratch: nrftw-guide/art/atlas.jpg (1024 base) and art/map/x-y.webp (8 x 8 tiles of a 4096 painting).
The ground is real: heights are worked out from about 3,300 object positions in seroperson/nrftw-interactive-map (GPL-2.0),
https://github.com/seroperson/nrftw-interactive-map . The coast, the drawing and every picture on it are ours. 1000 x 1000 map units, north up.
Needs numpy, scipy and opencv.   python3 -I tools/guide-art/atlas.py <that folder> [out folder] """
import csv, json, os, sys
import numpy as np, cv2
from scipy import ndimage as nd
SRC = os.path.join(sys.argv[1], 'src/assets'); HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '../../nrftw-guide/art')
N = 4096; K = N / 1000; T = 2048; KT = T / 1000                      # the painting, and the terrain grid under it
def up(a, i=cv2.INTER_CUBIC): return cv2.resize(a.astype(np.float32), (N, N), interpolation=i)
def noise(scale, oct=5, seed=0, ridged=False, n=T, fall=.52):
    r = np.random.default_rng(seed); out = np.zeros((n, n), np.float32); amp = 1; tot = 0; g = scale
    for _ in range(oct):
        if g < 1100 / n: break
        m = int(1000 / g) + 4; a = cv2.resize(r.random((m, m)).astype(np.float32), None, fx=n / (m - 3), fy=n / (m - 3), interpolation=cv2.INTER_CUBIC)[n // m:n // m + n, n // m:n // m + n]
        out += amp * ((1 - np.abs(a * 2 - 1)) if ridged else a); tot += amp; amp *= fall; g /= 2.05
    return out / tot
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def col(h): return np.array([int(h[i:i + 2], 16) for i in (5, 3, 1)], np.float32) / 255                               # BGR
def mix(a, b, t): return a + (b - a) * (t[..., None] if isinstance(t, np.ndarray) and t.ndim == 2 else t)
def edt(m, k=KT): return cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 5) / k                                  # map units to the nearest zero
def curve(p, n=14):                                                                                                        # smooth line through points
    p = np.array(p, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for a, b, c, d in zip(q[:-3], q[1:-2], q[2:-1], q[3:]):
        for t in np.linspace(0, 1, n, endpoint=False): out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out + [p[-1]])
def strip(lines, n=T):
    m = np.full((n, n), 255, np.uint8)
    for l in lines: cv2.polylines(m, [np.int32(np.array(l) * n / 1000 * 16)], False, 0, 1, cv2.LINE_8, 4)
    return edt(m > 0, n / 1000)
# ---------------------------------------------------------------- the real ground
off = {r['region']: (float(r['scaling']), int(r['offset_x']), int(r['offset_y'])) for r in csv.DictReader(open(SRC + '/region_offsets.csv'))}; pts = []
for r in csv.DictReader(open(SRC + '/item_coordinates.csv')):
    z = r['File'].split('/')[3]; s, ox, oy = off.get(z, (30, 160, 2400))
    pts.append((((int(r['RawX']) / 1e6 + 443.5 / s) / (1732 / s) * 1000 + ox / 16.384), 1000 - (int(r['RawZ']) / 1e6 + 252 / s) / (1732 / s) * 1000 - oy / 16.384, int(r['RawY']) / 65536, z, r['Type'], r['Subtype'], r['Name']))
pts = [p for p in pts if p[0] > 70]; P = np.array([p[:3] for p in pts])
from scipy.spatial import cKDTree
def smoothpts(Q, V, sig, at):
    d, i = cKDTree(Q).query(at, k=min(24, len(Q))); w = np.exp(-(d / sig) ** 2) + 1e-6 / (1 + d); return (w * V[i]).sum(1) / w.sum(1)
keep = np.ones(len(P), bool)
for _ in range(3): keep = np.abs(P[:, 2] - smoothpts(P[keep, :2], P[keep, 2], 16, P[:, :2])) < 13                       # leaves out cellars and roof tops
G = P[keep]; g = np.linspace(0, 1000, 512, endpoint=False) + .98; at = np.stack(np.meshgrid(g, g), -1).reshape(-1, 2)
near = cKDTree(P[:, :2]).query(at)[0].reshape(512, 512).astype(np.float32)
Hf = smoothpts(G[:, :2], G[:, 2], 7, at).reshape(512, 512); Hm = nd.gaussian_filter(smoothpts(G[:, :2], G[:, 2], 22, at).reshape(512, 512), 7)
H = Hf + (Hm - Hf) * sm(8, 26, near); H = nd.gaussian_filter(H, 1.6); R = lambda a: cv2.resize(a.astype(np.float32), (T, T), interpolation=cv2.INTER_CUBIC)
H, near = R(H), R(near); yy, xx = np.mgrid[0:T, 0:T].astype(np.float32) / KT
def ov(x, y, a, b, rot=0): c, s = np.cos(np.radians(rot)), np.sin(np.radians(rot)); return 1 - np.sqrt((((xx - x) * c + (yy - y) * s) / a) ** 2 + ((-(xx - x) * s + (yy - y) * c) / b) ** 2)
n1, n2, n3, nb = noise(90, 6, 1), noise(34, 5, 2), noise(14, 4, 3), noise(220, 4, 4)
# which land goes with which area (nearest objects vote)
zone = {'coast': 0, 'fortress': 1, 'outskirts': 2, 'hills': 3, 'marinWoods': 4, 'willsFarm': 4, 'mountainPass': 5, 'caylen': 5, 'finleyActivities': 5}; zi = np.array([zone.get(p[3], 6) for p in pts])
d, i = cKDTree(P[:, :2]).query(at + (np.stack([R(n2)[::4, ::4], R(n1)[::4, ::4]], -1).reshape(-1, 2) - .5) * 40, k=12); W = np.stack([((zi[i] == k) / (d + 6) ** 2).sum(1).reshape(512, 512) for k in range(7)]); W = np.stack([R(nd.gaussian_filter(w, 3)) for w in W / W.sum(0)]); W /= W.sum(0); beach, fort, glade, field, wood, mount, city = W
# coast: everything the game puts things on, plus the high ground around the pass, plus our own ragged edge
hide = strip([curve([(860, 190), (905, 120), (930, 40)]), curve([(700, 470), (735, 300), (760, 150)]), curve([(905, 250), (930, 420), (880, 480)])])
reach = np.minimum(near, np.maximum(0, hide - 24)); reach = np.minimum(reach, np.maximum(0, -ov(478, 392, 40, 30) * 30)); reach = nd.gaussian_filter(reach, 5)
edge = 15 + mount * 15 + city * 5 + wood * 5 - beach * 2; L = edge + (n1 - .5) * 34 + (n2 - .5) * 17 + (n3 - .5) * 6 - reach
L -= (1 - sm(8, 26, yy + (n2 - .5) * 20)) * 60
land = L > 0; lab, k = nd.label(land); sz = nd.sum(land, lab, range(1, k + 1)); land = np.isin(lab, 1 + np.where(sz > 260)[0]); hole, k = nd.label(~land); sz = nd.sum(~land, hole, range(1, k + 1)); land |= np.isin(hole, 1 + np.where(sz < 5200)[0])
# water inside the land: rivers and ponds drawn through the real fishing spots and swimmers
wp = np.array([p[:3] for p in pts if p[4] == 'fishing' or 'wimming' in p[6]]); tree = cKDTree(wp[:, :2]); links = []
for a in range(len(wp)):
    for b in tree.query_ball_point(wp[a, :2], 42):
        if b > a and abs(wp[a, 2] - wp[b, 2]) < 6: links.append((np.hypot(*(wp[a, :2] - wp[b, :2])), a, b))
par = list(range(len(wp)))
def root(a):
    while par[a] != a: a = par[a]
    return a
runs = []
for dd, a, b in sorted(links):
    if root(a) != root(b): par[root(a)] = root(b); m = (wp[a, :2] + wp[b, :2]) / 2 + np.array([-(wp[b, 1] - wp[a, 1]), wp[b, 0] - wp[a, 0]]) * .16 * (1 if a % 2 else -1); runs.append(curve([wp[a, :2], m, wp[b, :2]]))
ours = [curve(c) for c in ([(548, 636), (590, 612), (640, 600), (690, 585), (735, 560), (790, 540)], [(440, 628), (470, 640), (500, 655), (548, 636)], [(420, 372), (470, 362), (530, 356), (590, 354), (640, 372), (668, 410), (672, 470), (690, 520), (720, 560)], [(400, 640), (440, 628)], [(545, 690), (590, 690), (640, 700), (700, 690)], [(530, 930), (545, 960), (560, 1000)], [(288, 677), (306, 681), (322, 690), (334, 704)], [(300, 684), (318, 694), (330, 712)])]
rv = strip(runs) - 3.4 - (n2 - .5) * 9; rv = np.minimum(rv, strip([[p[:2], p[:2] + .1] for p in wp]) - 4.6 - (n2 - .5) * 16 - (n3 - .5) * 7); rv = np.minimum(rv, strip(ours) - 4.8 - (n2 - .5) * 10)
walk = edt(strip([[p[:2], p[:2] + .1] for p in P[[p[4] not in ('fishing',) and 'wimming' not in p[6] and p[5] != 'horseshoe_crab' for p in pts]]]) > .3)   # dry feet: solid things stay on land
rv = np.maximum(rv, 1.7 - walk * 1.0); water = (rv < 0) | ~land; water = nd.binary_opening(water, iterations=2); lab, k = nd.label(~water); sz = nd.sum(~water, lab, range(1, k + 1)); water |= np.isin(lab, 1 + np.where(sz < 180)[0]); dry = ~water
ds, dl = edt(water), edt(dry)                                                                                               # sea: units to land. land: units to water
lab, k = nd.label(water); sea = lab == lab[5, 5]; dsea = edt(~sea)
# heights with our own rough detail, cliffs at the shore, real peaks around the pass
rid = noise(95, 6, 5, True); wild = sm(9, 34, near); crag = mount * (.25 + wild) + fort * .10 + glade * .04
H = H + (n2 - .5) * (5 + 8 * mount) + (n3 - .5) * 3 + np.clip(rid - .42, 0, 1) ** 1.1 * 190 * crag * sm(0, 16, dl)
H += sm(.25, .9, noise(60, 4, 9)) * 8 * wood * wild
shore = 1 - np.exp(-dl / (2.2 + 3.5 * (1 - sm(12, 40, H)) + beach * 4)); lake = np.clip(1 - dsea / 14, 0, 1); base = 7.5 * lake + (np.maximum(H - 7, 7.5)) * (1 - lake)
H = np.where(dry, base + (H - base) * shore, base - np.minimum(ds, 6) * .5)
# ---------------------------------------------------------------- roads, streets and what stands where
ROADS = [[(240, 695), (222, 662), (232, 635), (250, 619), (300, 604), (333, 597), (350, 597), (383, 598), (405, 602), (434, 600), (455, 560), (490, 548), (522, 537)], [(383, 598), (352, 575), (331, 551), (318, 530)], [(405, 602), (418, 625), (433, 655), (446, 690), (436, 730), (451, 782), (490, 800), (525, 799), (560, 788), (590, 772)],
 [(436, 730), (400, 750), (367, 770), (345, 745), (329, 724)], [(451, 782), (425, 805), (405, 822), (420, 850), (440, 871)], [(525, 799), (545, 815), (566, 830)], [(543, 742), (560, 760), (590, 772)], [(522, 537), (512, 505), (505, 470), (520, 430), (541, 385), (549, 362), (551, 342), (560, 310), (548, 270), (533, 242), (512, 205), (506, 165), (530, 140), (564, 120)],
 [(533, 242), (495, 240), (482, 249), (451, 272)], [(506, 190), (480, 200), (460, 210)], [(522, 537), (549, 506), (587, 484), (620, 465), (650, 453), (695, 449), (730, 455), (763, 470), (800, 455), (835, 440), (859, 419), (845, 395), (839, 376)], [(695, 449), (715, 420), (737, 399), (735, 365), (725, 335), (745, 310), (785, 279)],
 [(845, 395), (862, 350), (871, 300), (850, 255), (828, 214), (830, 185), (860, 130), (900, 80), (930, 40)], [(809, 346), (839, 376)], [(137, 593), (170, 600), (205, 612), (250, 619)], [(137, 593), (136, 625), (136, 652)], [(183, 684), (210, 694), (240, 695), (280, 692), (303, 672)]]
STREETS = [[(455, 560), (446, 530), (440, 500), (443, 465), (468, 440), (478, 415)], [(446, 530), (475, 520), (512, 505), (549, 506)], [(440, 500), (475, 490), (505, 470), (545, 462), (578, 450)], [(468, 440), (505, 440), (520, 430), (560, 420), (590, 412)], [(478, 415), (510, 405), (541, 392)], [(475, 520), (475, 490), (468, 440)], [(549, 506), (545, 462), (560, 420)],
 [(587, 484), (590, 510), (575, 532), (549, 536), (522, 537)], [(587, 484), (612, 500), (640, 498)], [(590, 510), (612, 500), (620, 465)], [(490, 548), (505, 572), (536, 583), (560, 570), (575, 532)], [(495, 505), (490, 548)], [(530, 505), (535, 536)], [(490, 440), (490, 480)], [(620, 430), (640, 445), (650, 453)]]
VILL = [[(540, 135), (564, 120), (585, 105)], [(564, 120), (570, 95), (575, 76)], [(550, 100), (570, 95), (595, 90)]]
WALLC = [(458, 566), (436, 545), (424, 510), (423, 465), (436, 425), (462, 394), (500, 383), (536, 384)], [(547, 384), (590, 392), (626, 404), (652, 428), (656, 446)], [(655, 460), (654, 490), (644, 515), (610, 540), (585, 566), (550, 596), (505, 590), (474, 574), (463, 568)]
BRIDGES = [((438, 595), (453, 566), 3.2), ((409, 610), (430, 650), 3.0), ((655, 453), (692, 449), 4.2), ((542, 387), (550, 348), 2.6), ((334, 597), (350, 597), 2.6), ((128, 592), (150, 594), 2.4), ((322, 541), (336, 556), 2.4)]
rc = [curve(r) for r in ROADS]; sc = [curve(r) for r in STREETS + VILL]; droad = np.minimum(strip(rc), strip(sc)); built = np.zeros((T, T), np.uint8)
# ---------------------------------------------------------------- ground colour
rnd = np.random.default_rng(11); sdf = up(np.where(dry, dl, -ds)); f1 = up(noise(9, 4, 21)); sdf = sdf + (f1 - .5) * 1.7; LAND = sm(-.12, .12, sdf); Hh = up(nd.gaussian_filter(H, .9)); Hh += (up(noise(7, 3, 22)) - .5) * (1.3 + 3.2 * up(crag)) * sm(.5, 5, sdf); Hh = cv2.GaussianBlur(Hh, (0, 0), 1.3)
gx, gy = cv2.Sobel(Hh, cv2.CV_32F, 1, 0, ksize=3) / 8 * K, cv2.Sobel(Hh, cv2.CV_32F, 0, 1, ksize=3) / 8 * K; slope = np.hypot(gx, gy)
a1, a2, a3 = up(n1), up(n2), up(noise(11, 4, 31)); U = [up(w) for w in W]; C = np.zeros((N, N, 3), np.float32)
for w, (a, b, c) in zip(U, [('#cdb283', '#dcc596', '#a99b70'), ('#8b8468', '#a0967a', '#6d6f56'), ('#8f8d49', '#ab9a4b', '#6a7440'), ('#b39c45', '#cbaf55', '#8f9147'), ('#6d7440', '#8a7d3d', '#4e6339'), ('#7f8086', '#989a9f', '#62646c'), ('#97905f', '#aca06c', '#7a7f52')]):
    C += w[..., None] * mix(mix(np.broadcast_to(col(a), (N, N, 3)), col(b), sm(.38, .62, a2)), col(c), sm(.5, .78, a3) * .75)
marsh = up(sm(-.1, .5, np.maximum(ov(560, 720, 62, 70), ov(535, 890, 40, 60)) + (n1 - .5) * 1.4) * field); C = mix(C, col('#66844a'), marsh * .85)
rs = np.random.default_rng(3); sx = rs.uniform(315, 545, 190); sy = rs.uniform(640, 915, 190); sx = np.r_[sx, rs.uniform(500, 575, 16)]; sy = np.r_[sy, rs.uniform(552, 596, 16)]                      # turned fields with furrows
Y, X = np.mgrid[0:T, 0:T].astype(np.float32) / KT; q = np.stack([X + (n1 - .5) * 30 + (n2 - .5) * 8, Y + (n2 - .5) * 14], -1).reshape(-1, 2); dd, ii = cKDTree(np.stack([sx, sy], 1)).query(q, k=2); ii = ii[:, 0].reshape(T, T); rim = (dd[:, 1] - dd[:, 0]).reshape(T, T).astype(np.float32)
flat = 1 - sm(.35, .8, nd.gaussian_filter(np.hypot(*np.gradient(nd.gaussian_filter(H, 3))) * KT, 3))
fm = np.maximum(field * (1 - sm(.1, .5, cv2.resize(marsh, (T, T)))) * flat * (rs.random(206)[ii] < .74), (ov(536, 580, 36, 17) > 0) * 1.) * sm(2, 4, dl) * sm(1.6, 2.4, rim) * sm(1.6, 2.6, droad); fm = up(fm); ang = rs.uniform(0, 3.14, 206)[ii]
pal = np.stack([col(c) for c in ('#d9ad45', '#c99a3a', '#9aa04b', '#e2c26a', '#b08d48', '#8c7a4a')])[rs.integers(0, 6, 206)[ii]].astype(np.float32); fur = np.stack([np.cos(ang), np.sin(ang)], -1).astype(np.float32); fur = cv2.resize(fur, (N, N), interpolation=cv2.INTER_NEAREST); yy4, xx4 = np.mgrid[0:N, 0:N].astype(np.float32) / K
fw = .5 + .5 * np.sin((xx4 * fur[..., 0] + yy4 * fur[..., 1]) * 4.4); C = mix(C, cv2.resize(pal, (N, N), interpolation=cv2.INTER_NEAREST) * (.80 + .30 * fw[..., None]), fm * .88)
C = mix(C, col('#6f665b'), sm(.62, 1.3, slope) * (.55 + .4 * U[5])); snow = sm(96, 122, Hh + (a2 - .5) * 44 + (a3 - .5) * 16 + (1 - sm(180, 330, yy4)) * 26) * U[5] * (1 - sm(1.2, 2.1, slope)); C = mix(C, col('#dfe6f0'), snow * .93)
floor = np.zeros((T, T), np.float32); wd = [(p[0], p[1], p[5]) for p in pts if p[4] == 'wood']
for x, y, _ in wd: cv2.circle(floor, (int(x * KT), int(y * KT)), 3, 1, -1)
real = nd.gaussian_filter(floor, 9 * KT); real = np.clip(real / np.percentile(real[real > 1e-5], 70), 0, 1); stand = noise(48, 5, 41)
dens = np.clip(real * .75 + wood * sm(.42, .56, stand) * .95 + glade * sm(.49, .60, stand) * .8 + field * sm(.56, .66, stand) * .75 + mount * sm(.50, .60, stand) * .75 + fort * sm(.56, .64, stand) * .5, 0, 1)
C = mix(C, C * np.array([.62, .74, .70], np.float32), up(nd.gaussian_filter(dens, 3)) * .55); C = mix(C, col('#dfc88f'), (1 - sm(1.4, 3.6, sdf)) * (1 - sm(20, 45, Hh)) * .85)
def ledges(cx, cy, a, b, n):
    global C
    e = np.clip(ov(cx, cy, a, b, 20) + (n2 - .5) * .7 + (n3 - .5) * .22, 0, 1); e = up(e); s = e * n; fr = s - np.floor(s); m = sm(0, .06, e); C = mix(C, mix(np.broadcast_to(col('#b7a88c'), C.shape), col('#d9ccae'), fr), m * .75); C *= (1 - m * np.exp(-(fr / .13) ** 2) * .5)[..., None]
ledges(839, 376, 36, 25, 6)
lv = ov(766, 326, 26, 19); lv = np.maximum(lv, 1 - strip([curve([(766, 326), (782, 306), (800, 292), (806, 270)]), curve([(766, 326), (752, 345), (755, 362)])]) / 4.2); lava = up(np.clip(lv + (n2 - .5) * 1.9 + (n3 - .5) * 1.1, 0, 1)) * LAND; C = mix(C, col('#2c1d1c'), sm(0, .14, lava))
# ---------------------------------------------------------------- light
nz = 1 / np.sqrt((gx * .85) ** 2 + (gy * .85) ** 2 + 1); sh = (gx * .85 * .60 + gy * .85 * .46 + .70) * nz; sha = np.zeros_like(H)
for i in range(1, 34): sha = np.maximum(sha, nd.shift(H, (i * 1.1, i * 1.7), order=0, mode='nearest') - H - i * .62)
cast = up(nd.gaussian_filter(sm(.5, 9, sha), 1.2)); lit = np.clip(sh, 0, 1.25) * (1 - .42 * cast); I = C * (.42 + .86 * lit[..., None] * np.array([.86, .97, 1.07], np.float32)) + (1 - np.clip(lit, 0, 1))[..., None] * np.array([.075, .035, .015], np.float32)
curv = up(nd.gaussian_filter(H, 2.2) - nd.gaussian_filter(H, 9)); I *= (1 + np.clip(curv * .030, -.22, .16))[..., None]
# ink: hachures run down every steep slope, and a thin contour every 12 metres
def ink(mask, c, a):
    global I
    I = mix(I, col(c), mask.astype(np.float32) / 255 * a)
gsx, gsy = [cv2.GaussianBlur(g_, (0, 0), 3) for g_ in (gx, gy)]; ss = np.hypot(gsx, gsy); q = rnd.uniform(0, N - 1, (230000, 2)); v = ss[q[:, 1].astype(int), q[:, 0].astype(int)]; ok = (rnd.random(len(q)) < sm(.42, 1.25, v)) & (sdf[q[:, 1].astype(int), q[:, 0].astype(int)] > .8); q = q[ok]; v = v[ok]; tr = [q.copy()]
for _ in range(6):
    a, b = np.clip(q[:, 1], 0, N - 1).astype(int), np.clip(q[:, 0], 0, N - 1).astype(int); g_ = np.stack([gsx[a, b], gsy[a, b]], 1); q = q - g_ / (np.linalg.norm(g_, axis=1, keepdims=True) + 1e-6) * (1.4 + np.clip(v, 0, 2.2) * 1.5)[:, None]; tr.append(q.copy())
tr = np.int32(np.stack(tr, 1) * 16)
for k_, (a, t) in enumerate(((.30, 1), (.42, 1), (.36, 2))): m = np.zeros((N, N), np.uint8); cv2.polylines(m, list(tr[k_::3]), False, 255, t, cv2.LINE_AA, 4); ink(m, '#2a211b', a * .9)
lev = Hh / 12; f = np.abs(lev - np.round(lev)) / (slope / K / 12 + 1e-5); ink(255 * np.clip(1.3 - f, 0, 1) * sm(.05, .2, slope) * (1 - sm(.8, 1.4, slope)) * (sdf > 2), '#3a2c20', .20)
# roads
def lines(ls, w, c, a, dash=False):
    m = np.zeros((N, N), np.uint8)
    for l in ls: cv2.polylines(m, [np.int32(l * K * 16)], False, 255, max(1, int(round(w * K))), cv2.LINE_AA, 4)
    ink(m if w * K < 3 else cv2.GaussianBlur(m, (0, 0), .8), c, a)
wob = [l + np.stack([np.sin(np.arange(len(l)) * .41), np.cos(np.arange(len(l)) * .37)], 1) * .7 for l in rc]; lines(wob, 2.7, '#2b2119', .55); lines(wob, 1.9, '#e6cf9d', .92); lines(sc, 2.6, '#3a2f24', .5); lines(sc, 2.0, '#cdbb92', .95)
# ---------------------------------------------------------------- sea
far = sm(0, 55, -sdf); S = mix(np.broadcast_to(col('#2b706f'), (N, N, 3)), col('#15414a'), sm(0, 16, -sdf)); S = mix(S, col('#0d252c'), sm(8, 80, -sdf) * .92); S = S * (1 + (up(nb) - .5) * .32 * np.exp(sdf / 60))[..., None]
fresh = up(nd.gaussian_filter((~dry & ~sea).astype(np.float32), 2)); S = mix(S, mix(np.broadcast_to(col('#4d9a99'), (N, N, 3)), col('#256069'), sm(0, 6, -sdf)), fresh)
wave = -sdf + (a2 - .5) * 2.2; br = up(noise(26, 3, 51))
for k_, (r_, a, w_) in enumerate(((1.7, .75, .34), (4.0, .50, .28), (6.9, .36, .25), (10.4, .27, .23), (14.6, .19, .22), (19.6, .13, .22), (25.5, .09, .22))): S = mix(S, col('#d5ebe0'), np.exp(-((wave - r_) / w_) ** 2) * a * (sm(.36, .46, br) if k_ else 1) * (1 - fresh * .5))
I = mix(S, I, LAND); I = mix(I, col('#1c1712'), np.exp(-((sdf - .15) / .42) ** 2) * .85); lee = np.clip(cv2.GaussianBlur(LAND, (0, 0), 5), 0, 1); lee = nd.shift(lee, (9, 13), order=0, mode='nearest'); I *= (1 - .42 * lee * (1 - LAND))[..., None]
# ---------------------------------------------------------------- things that stand up, drawn from back to front
I = I * (1 + (cv2.GaussianBlur(rnd.normal(0, 1, (N, N)).astype(np.float32), (0, 0), .9) * .055 * LAND + .0)[..., None])                          # paper tooth on the land
shade = np.zeros((N, N), np.uint8); todo = []; taken = np.zeros((T, T), np.uint8); glow = np.zeros((N // 4, N // 4), np.float32); INK = (24, 28, 34)
def bgr(h, k=1.): return tuple(int(v) for v in np.clip(col(h) * 255 * k, 0, 255))
def px(p): return np.int32(np.array(p, float) * K * 16)
def poly(p, c, edge=1, ec=INK):
    q = px(p); cv2.fillPoly(cv_, [q], c, cv2.LINE_AA, 4)
    if edge: cv2.polylines(cv_, [q], True, ec, edge, cv2.LINE_AA, 4)
def seg(a, b, c, w=1): q = px([a, b]); cv2.line(cv_, tuple(map(int, q[0])), tuple(map(int, q[1])), c, w, cv2.LINE_AA, 4)
def disc(x, y, r, c, r2=None, ang=0, edge=0): q = px([x, y]); ax = (int(r * K * 16), int((r2 or r) * K * 16)); cv2.ellipse(cv_, tuple(map(int, q)), ax, ang, 0, 360, c, -1, cv2.LINE_AA, 4); edge and cv2.ellipse(cv_, tuple(map(int, q)), ax, ang, 0, 360, INK, edge, cv2.LINE_AA, 4)
def shadow(p): cv2.fillPoly(shade, [px(p)], 255, cv2.LINE_AA, 4)
def add(y, f, *a): todo.append((y, len(todo), f, a))
def take(x, y, r): cv2.circle(taken, (int(x * KT), int(y * KT)), int(r * KT), 1, -1)
def lamp(x, y, a=1.):
    i, j = int(y * K / 4), int(x * K / 4)
    if 0 <= i < N // 4 and 0 <= j < N // 4: glow[i, j] += a
WIN = bgr('#ffd98a')
def house_(x, y, l, w, a, h, wall, roof, k, lit_):                                                                            # a small house with a ridge, seen from the south
    u = np.array([np.cos(a), np.sin(a)]); v = np.array([-u[1], u[0]]); c = np.array([x, y]); z = np.array([0, -1.])
    q = [c + u * l * s_ + v * w * t for s_, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; r1, r2 = c - u * l + z * (h + w * .95), c + u * l + z * (h + w * .95)
    for i in range(4):
        p0, p1 = q[i], q[(i + 1) % 4]; nrm = (p0 + p1) / 2 - c
        if nrm[1] > .05:
            t = .62 + .38 * (nrm[0] < 0) + .1 * (abs(nrm[0]) < .4); face = [p0, p1, p1 + z * h, p0 + z * h]
            if i in (1, 3): face = [p0, p1, p1 + z * h, (r2 if i == 1 else r1), p0 + z * h]
            poly(face, bgr(wall, t * k))
            if lit_: m = (p0 + p1) / 2 + z * h * .5; e = (p1 - p0) * .09; poly([m - e, m + e, m + e + z * h * .34, m - e + z * h * .34], WIN, 0)
    s1 = [q[0] + z * h, q[1] + z * h, r2, r1]; s2 = [q[3] + z * h, q[2] + z * h, r2, r1]
    for i, s_ in sorted(enumerate((s1, s2)), key=lambda t: t[1][0][1] + t[1][1][1]):
        side = v * (-1 if i == 0 else 1); t = 1.18 if side[0] * -.8 + side[1] * -.6 > 0 else .74; poly(s_, bgr(roof, t * k))
        for f in (.33, .66): seg(s_[0] + (s_[3] - s_[0]) * f, s_[1] + (s_[2] - s_[1]) * f, bgr(roof, t * k * .72))
def house(x, y, l=2.2, w=1.4, a=0., h=1.7, wall='#b7a27c', roof='#8a5138', lit_=None):
    if water[int(y * KT), int(x * KT)] or taken[int(y * KT), int(x * KT)]: return False
    take(x, y, max(l, w) * .92); u = np.array([np.cos(a), np.sin(a)]); v = np.array([-u[1], u[0]]); c = np.array([x, y]); o = np.array([h * 1.25, h * .95]); q = np.array([c + u * l * s_ + v * w * t for s_, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); shadow(cv2.convexHull(np.float32(np.vstack([q, q + o])))[:, 0])
    lit_ = rnd.random() < .5 if lit_ is None else lit_; add(y + w * .5, house_, x, y, l, w, a, h, wall, roof, rnd.uniform(.86, 1.12), lit_); lit_ and lamp(x, y - h * .3); return True
def row(line, step, gap, roofs, wall='#b7a27c', big=1., inside=None):
    seglen = np.r_[0, np.cumsum(np.hypot(*np.diff(line, axis=0).T))]
    for s_ in np.arange(step * .6, seglen[-1], step):
        x, y = np.interp(s_, seglen, line[:, 0]), np.interp(s_, seglen, line[:, 1]); x2, y2 = np.interp(s_ + 1, seglen, line[:, 0]), np.interp(s_ + 1, seglen, line[:, 1]); a = np.arctan2(y2 - y, x2 - x)
        for sd in (-1, 1):
            if rnd.random() < .1: continue
            g_ = gap + rnd.uniform(-.2, .5); X_, Y_ = x - np.sin(a) * g_ * sd, y + np.cos(a) * g_ * sd
            if inside is not None and not inside(X_, Y_): continue
            if droad[int(Y_ * KT), int(X_ * KT)] < 2.0: continue
            house(X_, Y_, rnd.uniform(1.6, 2.3) * big, rnd.uniform(1.05, 1.4) * big, a + rnd.normal(0, .06), rnd.uniform(1.4, 2.6) * big, wall, roofs[rnd.integers(len(roofs))])
def tower_(x, y, r, h, wall, roof, cone, win, flag):
    n = 7
    for i in range(n):                                                                                                      # round body, light from the left
        a, b = -r + 2 * r * i / n, -r + 2 * r * (i + 1) / n; t = 1.12 - .62 * ((i + .5) / n) ** 1.3 if i else .92; dy = lambda q: np.sqrt(max(0, 1 - (q / r) ** 2)) * r * .42
        poly([(x + a, y + dy(a)), (x + b + .05, y + dy(b)), (x + b + .05, y - h + dy(b)), (x + a, y - h + dy(a))], bgr(wall, t), 0)
    for f in np.linspace(.15, .85, max(2, int(h / 3))): q = px([x, y - h * f]); cv2.ellipse(cv_, tuple(map(int, q)), (int(r * K * 16), int(r * .42 * K * 16)), 0, 10, 170, bgr(wall, .62), 1, cv2.LINE_AA, 4)
    e = np.array([(x + np.cos(t) * r, y + np.sin(t) * r * .42) for t in np.linspace(0, np.pi, 12)]); cv2.polylines(cv_, [px(np.vstack([[x + r, y - h], e, [x - r, y - h]]))], False, INK, 1, cv2.LINE_AA, 4)
    for i in range(win): wy = y - h * (i + .8) / (win + .5) + r * .3; poly([(x - r * .3, wy), (x - r * .02, wy), (x - r * .02, wy - .85), (x - r * .16, wy - 1.1), (x - r * .3, wy - .85)], WIN, 0)
    if cone:
        R_ = r * 1.22; top = (x, y - h - cone); arc = [(x + np.cos(t) * R_, y - h + np.sin(t) * R_ * .42) for t in np.linspace(np.pi, 0, 14)]
        poly(arc + [top], bgr(roof, .72)); poly(arc[:7] + [top], bgr(roof, 1.3), 0); cv2.polylines(cv_, [px(arc + [top])], True, INK, 1, cv2.LINE_AA, 4)
        for i in (3, 6, 9): seg(arc[i], top, bgr(roof, .55))
    else:
        disc(x, y - h, r * 1.12, bgr(wall, .55), r * .47, 0, 1)
        for t in np.linspace(0, 2 * np.pi, 9)[:-1]: X_, Y_ = x + np.cos(t) * r * 1.05, y - h + np.sin(t) * r * .42; poly([(X_ - .32, Y_), (X_ + .32, Y_), (X_ + .32, Y_ - .85), (X_ - .32, Y_ - .85)], bgr(wall, 1.15 if t > 3.1 else 1.0))
    if flag: seg((x, y - h - cone), (x, y - h - cone - 3), INK, 1); poly([(x, y - h - cone - 3), (x + 2.6, y - h - cone - 2.4), (x, y - h - cone - 1.6)], bgr(flag), 0)
def tower(x, y, r=2., h=7., wall='#b3a283', roof='#4f6069', cone=3.4, win=2, flag=None):
    take(x, y, r * 1.2); shadow([(x - r * .6, y + r * .4), (x + r * .7, y - r * .4), (x + h * .95 + r * .5, y + h * .62), (x + h * .95 - r * .5, y + h * .62 + r * .8)]); add(y + r * .42, tower_, x, y, r, h, wall, roof, cone, win, flag); win and lamp(x, y - h * .5, 1.6)
def wall_(a, b, h, w, c):
    d_ = b - a; n = np.array([-d_[1], d_[0]]) / (np.hypot(*d_) + 1e-6); n = n if n[1] > 0 else -n; z = np.array([0, -h]); f1, f2, b1, b2 = a + n * w, b + n * w, a - n * w, b - n * w
    poly([f1, f2, f2 + z, f1 + z], bgr(c, .70 if n[0] > -.2 else .92)); poly([f1 + z, f2 + z, b2 + z, b1 + z], bgr(c, 1.18)); L_ = np.hypot(*d_)
    for t in np.arange(.5, L_ - .3, 1.05): p0 = f1 + z + (f2 - f1) * t / L_; p1 = f1 + z + (f2 - f1) * (t + .5) / L_; poly([p0, p1, p1 + (0, -.6), p0 + (0, -.6)], bgr(c, 1.0 if n[0] > -.2 else 1.2), 1)
def rampart(p, h=2.6, w=.75, c='#b3a283', sm_=True):
    q = curve(p, 6) if sm_ else np.array(p, float)
    for a, b in zip(q[:-1], q[1:]):
        shadow([a, b, b + (h * 1.2, h * .9), a + (h * 1.2, h * .9)]); add(max(a[1], b[1]) * .5 + min(a[1], b[1]) * .5 + .3, wall_, a, b, h, w, c)
        for t in np.linspace(0, 1, 5): take(*(a + (b - a) * t), 2.1)
def bridge_(a, b, w, c):
    a, b = np.array(a, float), np.array(b, float); d_ = (b - a); L_ = np.hypot(*d_); u = d_ / L_; n = np.array([-u[1], u[0]]) * w / 2; low_ = np.array([0, 1.7])
    f = n if n[1] > 0 else -n; m_ = max(2, int(L_ / 6)); poly([a + f, b + f, b + f + low_, a + f + low_], bgr(c, .62))
    for i in range(m_): p0 = a + d_ * (i + .22) / m_ + f; p1 = a + d_ * (i + .78) / m_ + f; mid = (p0 + p1) / 2; poly([p0 + low_ * 1.05, p0 + low_ * .6, mid + low_ * .25, p1 + low_ * .6, p1 + low_ * 1.05], (38, 34, 20), 0)
    poly([a + n, b + n, b - n, a - n], bgr(c, 1.12))
    for i in range(1, int(L_ / .9)): p0 = a + u * i * .9; seg(p0 + n * .8, p0 - n * .8, bgr(c, .86))
    seg(a + n, b + n, bgr(c, .6), 2); seg(a - n, b - n, bgr(c, .6), 2)
def bridge(a, b, w, c='#c8b48c'):
    a_, b_ = np.array(a, float), np.array(b, float); shadow([a_ + (1, 2), b_ + (1, 2), b_ + (2.5, 4.5), a_ + (2.5, 4.5)]); add(min(a[1], b[1]), bridge_, a, b, w, c)
    for t in np.linspace(0, 1, 9): take(*(a_ + (b_ - a_) * t), 2.8)
def tent_(x, y, s_, c): poly([(x - s_, y), (x - s_ * .15, y - s_ * 1.25), (x + s_ * .35, y + s_ * .3)], bgr(c, 1.15)); poly([(x + s_ * .35, y + s_ * .3), (x - s_ * .15, y - s_ * 1.25), (x + s_, y - s_ * .1)], bgr(c, .7)); poly([(x - s_ * .1, y + s_ * .13), (x - s_ * .12, y - s_ * .6), (x + s_ * .18, y + s_ * .22)], (22, 24, 30), 0)
def tent(x, y, s_=1.9, c='#b98a55'): take(x, y, s_); shadow([(x - s_, y), (x + s_, y), (x + s_ * 2.1, y + s_ * .9)]); add(y, tent_, x, y, s_, c)
def stones(x, y, r, n, h=1.5):
    for t in np.linspace(0, 2 * np.pi, n, endpoint=False):
        X_, Y_ = x + np.cos(t) * r, y + np.sin(t) * r * .8; shadow([(X_ - .5, Y_), (X_ + .5, Y_), (X_ + 2, Y_ + 1.3)]); add(Y_, lambda a, b: (poly([(a - .55, b), (a - .4, b - h), (a + .3, b - h * 1.12), (a + .6, b)], bgr('#a39c8d')), poly([(a + .1, b), (a + .12, b - h * 1.05), (a + .3, b - h * 1.12), (a + .6, b)], bgr('#6e6a63'), 0)), X_, Y_)
    take(x, y, r + 1)
# the city
ring = np.vstack([curve(w) for w in WALLC]); inside = lambda x, y: cv2.pointPolygonTest(np.float32(ring), (float(x), float(y)), True) > 3.4
for w in WALLC: rampart(w, 3.4, .9)
for x, y in ((436, 545), (423, 487), (424, 465), (436, 425), (462, 394), (500, 383), (590, 392), (626, 404), (654, 490), (644, 515), (610, 540), (585, 566), (550, 596), (505, 590), (474, 574)): tower(x, y, 1.9, 6.2, cone=3.2, win=1)
for x, y in ((455.5, 567), (464.5, 569.5), (536, 385.5), (547.5, 385.5), (656, 445), (656, 461)): tower(x, y, 2.5, 8.6, cone=4.2, win=2, roof='#6b3a33', flag='#b8483a')
tower(549, 505, 3.6, 24, '#a99a80', '#3f4c55', 9, 5, '#c9a24a'); [tower(549 + a, 507 + b, 1.7, 12, '#a99a80', '#3f4c55', 5, 2) for a, b in ((-5.2, 1.5), (5.2, 1.5))]                                                       # the Rookery
a_ = np.linspace(0, 2 * np.pi, 25); rampart([(595 + 19 * np.cos(t), 450 + 14.5 * np.sin(t)) for t in a_], 4, 1, '#bcae92', False); [tower(595 + 19 * np.cos(t), 450 + 14.5 * np.sin(t), 2.2, 9, '#bcae92', '#4f6069', 4.4, 1) for t in np.linspace(.4, .4 + 2 * np.pi, 7)[:-1]]
tower(595, 451, 5.4, 19, '#c4b698', '#4f6069', 8.5, 4, '#b8483a'); house(585, 452, 4.2, 2.6, .1, 4.5, '#bcae92', '#5a4a48', True); house(605, 454, 4, 2.4, -.15, 4, '#bcae92', '#5a4a48', True)                                         # the castle ring
house(468, 436, 6.4, 3, .0, 5.2, '#c9bc9e', '#54626c', True); tower(460.5, 437, 2.1, 12.5, '#c9bc9e', '#54626c', 7.5, 3)                                                                                                                                     # the church
take(478, 391, 8)
for i in range(46): x, y = 478 + rnd.uniform(-9, 9), 391 + rnd.uniform(-5.5, 6); shadow([(x - .4, y), (x + .4, y), (x + 1.3, y + .9)]); add(y, lambda a, b: poly([(a - .42, b), (a - .42, b - .95), (a, b - 1.3), (a + .42, b - .95), (a + .42, b)], bgr('#b8b6ab', rnd.uniform(.8, 1.1))), x, y)
house(464, 381.5, 2.6, 1.7, .1, 2.2, '#a99a80', '#54626c', True)
take(498, 466, 5); [tent(498 + a, 466 + b, 1.5, c) for a, b, c in ((-4, -2, '#b0483c'), (0, -2.6, '#c9a24a'), (4, -1.4, '#4f7f7c'), (-3.5, 2.6, '#c9a24a'), (1, 3, '#b0483c'), (4.6, 2.5, '#d8cdb4'))]
ROOF = ['#8f4f36', '#a05d3c', '#7c4636', '#5f6468', '#a8733f', '#6d5648', '#94573a']
for l in sc[:len(STREETS)]: row(l, 3.9, 3.3, ROOF, inside=inside)
for _ in range(1500):
    x, y = rnd.uniform(428, 652), rnd.uniform(388, 560)
    if inside(x, y) and droad[int(y * KT), int(x * KT)] > 3 and dens[int(y * KT), int(x * KT)] < .85 and np.hypot((x - 530) / 118, (y - 480) / 88) < rnd.uniform(.55, 1.12): house(x, y, rnd.uniform(1.6, 2.4), rnd.uniform(1.1, 1.5), rnd.choice([0, 1.57]) + rnd.normal(.25, .2), rnd.uniform(1.5, 2.6), roof=ROOF[rnd.integers(7)])
# the keep
GR = '#9d9688'; rampart([(188, 652), (186, 622), (196, 594), (228, 585), (262, 583), (298, 592), (308, 612), (292, 638), (262, 650), (226, 657), (188, 652)], 4.4, 1.1, GR, False); rampart([(136, 654), (150, 634), (165, 606), (188, 608)], 3, .9, GR, False)
for x, y in ((188, 652), (186, 622), (196, 594), (228, 585), (262, 583), (298, 592), (308, 612), (292, 638), (262, 650), (226, 657), (165, 606)): tower(x, y, 2.9, 9.5, GR, '#3e474d', 0 if x % 2 else 4.4, 1)
tower(136, 655, 3.6, 15, GR, '#3e474d', 0, 3); tower(246, 606, 5.2, 18, '#a79f8f', '#3e474d', 7.5, 4, '#6a8f8a'); house(222, 612, 8, 4, .0, 6.5, GR, '#4d565a', True); house(272, 612, 5.5, 3.2, .3, 5, GR, '#4d565a', True); house(208, 634, 5, 3, -.2, 4.4, GR, '#5b5148', True); house(250, 632, 4.2, 2.6, 0, 4, GR, '#4d565a', True); house(278, 630, 3.4, 2.2, -.4, 3, GR, '#5b5148')
# woods: village, bird people, temple in the tree
for l in sc[len(STREETS):]: row(l, 5.4, 3.7, ['#9a6a3a', '#7a7a3e', '#a8733f', '#8f4f36'], '#c2ad84', 1.15)
def hut_(x, y, r): poly([(x - r * .7, y), (x - r * .7, y - r * .9), (x + r * .7, y - r * .9), (x + r * .7, y)], bgr('#7d6446')); poly([(x - r * 1.2, y - r * .7), (x, y - r * 2.6), (x + r * 1.2, y - r * .7), (x, y - r * .35)], bgr('#c19a55')); poly([(x + r * .15, y - r * .38), (x, y - r * 2.6), (x + r * 1.2, y - r * .7)], bgr('#7e5f35'), 0); [seg((x + a * r, y - r * .5), (x, y - r * 2.6), bgr('#8a6a3a')) for a in (-.7, -.2, .4)]; poly([(x - r * .2, y), (x - r * .2, y - r * .5), (x + r * .15, y - r * .5), (x + r * .15, y)], WIN, 0)
for i in range(15):
    x, y = 460 + rnd.normal(0, 11), 208 + rnd.normal(0, 8)
    if not taken[int(y * KT), int(x * KT)] and dry[int(y * KT), int(x * KT)]: take(x, y, 2.6); shadow([(x - 1.5, y), (x + 1.5, y), (x + 5, y + 3)]); add(y, hut_, x, y, rnd.uniform(1.5, 2.1)); lamp(x, y)
def nest_(x, y):
    for r, c in ((6.4, '#4f3c26'), (5.6, '#8a6a3f'), (4.1, '#3a2c1e')): disc(x, y, r, bgr(c), r * .62, 0, 1)
    q = np.random.default_rng(5)
    for t in q.uniform(0, 6.28, 90): r = q.uniform(4.3, 6.8); a = np.array([x + np.cos(t) * r, y + np.sin(t) * r * .62]); d_ = np.array([-np.sin(t + q.normal(0, .5)), np.cos(t) * .62]) * 1.5; seg(a - d_, a + d_, bgr('#b99a63', q.uniform(.6, 1.25)))
take(523, 226, 7.5); shadow([(517, 226), (529, 222), (535, 231), (523, 233)]); add(228, nest_, 523, 226)
def temple_(x, y):
    q = np.random.default_rng(9)
    for i in range(9): a = -1 + i / 4; poly([(x + a * 2.2, y - 2), (x + a * 2.2 + .9, y - 2), (x + a * 6 + .4, y + 3.4 + abs(a) * -1.6), (x + a * 6 - .5, y + 3.4 - abs(a) * 1.6)], bgr('#5d452e', .7 + .05 * (8 - i)))
    poly([(x - 2.9, y), (x - 2, y - 15), (x + 2, y - 15), (x + 2.9, y)], bgr('#7a5b3b')); poly([(x + .6, y), (x + .5, y - 15), (x + 2, y - 15), (x + 2.9, y)], bgr('#4a3524'), 0)
    for i in range(130): t, r = q.uniform(0, 6.28), np.sqrt(q.random()); X_, Y_ = x + np.cos(t) * r * 14, y - 19 + np.sin(t) * r * 6.5; b_ = q.uniform(1.7, 2.8); k_ = 1.05 - (X_ - x) / 40 - (Y_ - y + 19) / 26; disc(X_, Y_, b_, bgr(['#c9892f', '#d9a441', '#b06a2a', '#a8873a'][q.integers(4)], k_ * .72), b_ * .8); disc(X_ - .4, Y_ - .5, b_ * .66, bgr(['#d9983a', '#e6b552', '#c27a33'][q.integers(3)], k_), b_ * .5)
    poly([(x - 9, y - 22), (x + 9, y - 22), (x + 7.6, y - 20.2), (x - 7.6, y - 20.2)], bgr('#d8cbb0')); [poly([(x + a - .55, y - 22), (x + a + .55, y - 22), (x + a + .55, y - 27), (x + a - .55, y - 27)], bgr('#e2d7bf', 1 - a * .03)) for a in (-7, -4.2, -1.4, 1.4, 4.2, 7)]
    poly([(x - 8.6, y - 27), (x + 8.6, y - 27), (x + 7.6, y - 28.6), (x - 7.6, y - 28.6)], bgr('#cdbf9f')); arc = [(x + np.cos(t) * 5.6, y - 28.6 - np.sin(t) * 5) for t in np.linspace(0, np.pi, 16)]; poly(arc, bgr('#d9a93f')); poly([p for p in arc if p[0] >= x + .8] + [(x + .8, y - 28.6)], bgr('#9a6f26'), 0); seg((x, y - 33.6), (x, y - 37), INK, 1); disc(x, y - 37, .9, WIN); poly([(x - 1, y - 22), (x - 1, y - 25), (x, y - 26), (x + 1, y - 25), (x + 1, y - 22)], WIN, 0)
take(451, 268, 11); shadow([(446, 268), (456, 266), (478, 282), (462, 292)]); add(275, temple_, 451, 274); lamp(451, 252, 5)
# meadows
def mill_(x, y):
    tower_(x, y, 3, 9.5, '#cbbd9d', '#7c4636', 4, 2, None); c = np.array([x - .3, y - 10.6])
    for t in (.45, 2.02, 3.59, 5.16):
        d_ = np.array([np.cos(t), np.sin(t)]); n = np.array([-d_[1], d_[0]]); poly([c + d_ * 1.6, c + d_ * 9, c + d_ * 9 + n * 2, c + d_ * 1.6 + n * 1.6], bgr('#e8ddc2'))
        for f in (3.4, 5.2, 7): seg(c + d_ * f, c + d_ * f + n * 1.9, bgr('#7d6446'))
        seg(c, c + d_ * 9.3, INK, 2)
    disc(*c, .8, bgr('#4a3524'), None, 0, 1)
for x, y in ((473, 648),): take(x, y, 4.5); shadow([(x - 2, y + 1), (x + 2, y - 1), (x + 14, y + 6), (x + 10, y + 9)]); add(y + 1.3, mill_, x, y)
BARN = ['#8a4a32', '#a8733f', '#75543a']
for cx, cy, n in ((367, 770, 9), (405, 822, 10), (396, 700, 4), (470, 850, 6), (350, 742, 4), (432, 676, 4), (440, 760, 4)):
    for _ in range(n * 3):
        if n and house(cx + rnd.normal(0, 7), cy + rnd.normal(0, 5), rnd.uniform(2, 3.3), rnd.uniform(1.4, 1.9), rnd.uniform(-.6, .6), rnd.uniform(1.6, 2.4), '#a98f68', BARN[rnd.integers(3)]): n -= 1
def logs_(x, y):
    for r_, m_ in ((0, 5), (1, 4), (2, 3)):
        for i in range(m_): X_, Y_ = x + (i - m_ / 2) * 1.05, y - r_ * .85; poly([(X_, Y_ - .5), (X_ + 3.4, Y_ - 2), (X_ + 3.6, Y_ - 1.1), (X_ + .2, Y_ + .45)], bgr('#94653a')); disc(X_, Y_, .52, bgr('#dfbf86'), None, 0, 1)
for x, y in ((413, 828), (396, 816), (418, 812)): take(x, y, 4); shadow([(x - 3, y), (x + 3, y), (x + 7, y + 2.5)]); add(y, logs_, x, y)
tower(329, 723, 3.3, 14, '#b7ab92', '#6b3a33', 5, 3, '#c9a24a')
for a, b in ((-5, 0), (0, -3.4), (5, .5), (1, 3.5)): tent(525 + a, 799 + b)
for a, b in ((-4, 0), (1, -3), (4.5, 1)): tent(566 + a, 832 + b, 1.8, '#8d8a5a'); tent(737 + a, 399 + b, 1.9, '#9a5a40')
stones(590, 772, 12, 17); stones(434, 598, 9, 13); stones(828, 214, 17, 22, 2.4)
def dam_(x, y): poly([(x - 11, y - 5), (x + 11, y - 1), (x + 11, y + 4), (x - 11, y + .5)], bgr('#a99f8c', .8)); poly([(x - 11, y - 5), (x + 11, y - 1), (x + 11, y - 2.4), (x - 11, y - 6.4)], bgr('#cfc4ab')); [poly([(x + a, y + a * .17), (x + a + 1.8, y + a * .17 + .3), (x + a + 1.8, y + a * .17 + 2.6), (x + a, y + a * .17 + 2.3)], bgr('#8fc6c4')) for a in (-6, -.8, 4.4)]
take(440, 871, 11); add(872, dam_, 440, 871)
# the pass
MT = '#8d8b8e'; rampart([(800, 190), (822, 184)], 7.5, 1.6, MT, False); rampart([(836, 184), (858, 190)], 7.5, 1.6, MT, False); [tower(x, 186, 4, 17, MT, '#3a4048', 7, 3, '#b8483a') for x in (823, 835)]
tower(871, 291, 5, 17, MT, '#3a4048', 0, 4); rampart([(856, 300), (858, 283), (884, 279), (890, 298), (872, 306), (856, 300)], 3.6, 1, MT, False); [tower(x, y, 2.2, 7.5, MT, '#3a4048', 3.4, 1) for x, y in ((858, 283), (884, 279), (890, 298), (856, 300))]
house(763, 473, 2.8, 1.9, .2, 2.2, '#94836a', '#5f6468', True); tower(930, 34, 3, 12, MT, '#3a4048', 5, 2, '#c9a24a')
def crane_(x, y): [poly([(x + a, y), (x + a + .8, y), (x + a * .55 + .7, y - 13), (x + a * .55, y - 13)], bgr('#7d5c3a')) for a in (-3.4, 3)]; [seg((x - 3 + i * .12, y - 1.5 - i * 3), (x + 3 - i * .1, y - 4 - i * 3), bgr('#a07a4c'), 2) for i in range(4)]; poly([(x - 9, y - 12.6), (x + 10, y - 15), (x + 10, y - 14), (x - 9, y - 11.4)], bgr('#94683e')); seg((x + 9.4, y - 14), (x + 9.4, y - 5), INK); poly([(x + 7.9, y - 5), (x + 10.9, y - 5), (x + 10.4, y - 2.6), (x + 8.4, y - 2.6)], bgr('#5f6468'))
for x, y in ((853, 412), (818, 372)): take(x, y, 5); shadow([(x - 3, y), (x + 3, y), (x + 14, y + 8)]); add(y, crane_, x, y)
# shore: bridges and the wreck
for a, b, w in BRIDGES: bridge(a, b, w)
def wreck_(x, y):
    poly([(x - 13, y + 1), (x - 9, y + 4.6), (x + 5, y + 5), (x + 13, y - 3), (x + 9, y - 1.6), (x - 6, y - 1)], bgr('#5b4028')); poly([(x - 13, y + 1), (x - 6, y - 1), (x + 9, y - 1.6), (x + 13, y - 3), (x + 6, y + 1.4), (x - 8, y + 2.2)], bgr('#2d2119'))
    for i in range(9): X_ = x - 10 + i * 2.3; h_ = 4.6 - abs(i - 4) * .35; q = px([X_, y + 1.6 - i * .12]); cv2.ellipse(cv_, tuple(map(int, q)), (int(1.3 * K * 16), int(h_ * K * 16)), 8, 180, 330, bgr('#c2a272'), 3, cv2.LINE_AA, 4)
    seg((x - 2, y + 1), (x + 5, y - 13), bgr('#6d4f33'), 4); seg((x + .4, y - 9.4), (x + 7.4, y - 6), bgr('#6d4f33'), 3); poly([(x + 1, y - 9), (x + 7, y - 6.2), (x + 4.4, y - 1.8), (x + 2.6, y - 3.8), (x + .8, y - 2.6)], bgr('#cfc3a6', .9)); [seg((x - 12 + i * 2.6, y + 2.6 + (i % 3) * .3), (x - 9.6 + i * 2.6, y + 2.8), bgr('#8a6540')) for i in range(8)]
take(303, 670, 12); shadow([(290, 672), (316, 666), (322, 672), (298, 678)]); add(673, wreck_, 303, 669)
# trees, from the real ones: kind and place follow the nearest real trees
wt = cKDTree(np.array([(a, b) for a, b, _ in wd])); kinds = [c for _, _, c in wd]; grid = np.zeros((T, T), np.uint8); q = np.vstack([np.array([(a, b) for a, b, _ in wd]), rnd.uniform(20, 975, (150000, 2))]); near_ = wt.query(q)[1]; Hn, sl = nd.gaussian_filter(H, 1), nd.gaussian_filter(np.hypot(*np.gradient(H)) * KT, 2); nt = 0
snowT = cv2.resize(snow, (T, T), interpolation=cv2.INTER_AREA); lavaT = cv2.resize(lava, (T, T)); fmT = cv2.resize(fm, (T, T))
def leaf_(x, y, r, c, k, j):
    q = np.random.default_rng(j); disc(x, y - r * .7, r * 1.08, bgr(c, .36 * k), r * .98)
    for a, b, s_, t in ((.28, -.42, .72, .70), (-.36, -.55, .74, .92), (.02, -1.05, .74, 1.08), (-.30, -1.12, .42, 1.42)): disc(x + (a + q.normal(0, .07)) * r, y + (b + q.normal(0, .07)) * r, r * s_, bgr(c, t * k), r * s_ * .88)
def fir_(x, y, r, c, k, w):
    seg((x, y + r * .3), (x, y - r * .3), bgr('#4a3524'), 2)
    for b, s_, h_ in ((0, 1., 1.5), (.75, .8, 1.35), (1.45, .56, 1.3)):
        Y_ = y - b * r; poly([(x - s_ * r, Y_), (x, Y_ - h_ * r), (x + s_ * r, Y_), (x, Y_ + r * .22)], bgr(c, .62 * k), 1, bgr(c, .30)); poly([(x - s_ * r, Y_), (x, Y_ - h_ * r), (x + r * .05, Y_ + r * .2)], bgr(c, 1.22 * k), 0)
        if w > .3: poly([(x - s_ * r * .62, Y_ - h_ * r * .38), (x, Y_ - h_ * r), (x + s_ * r * .2, Y_ - h_ * r * .72), (x - r * .1, Y_ - h_ * r * .5)], bgr('#eef2f7'), 0)
FALL = ['#b5622b', '#cf9136', '#94432a', '#a87b35', '#7f7f3c', '#bd742f']; GOLD = ['#b99a3e', '#98913f', '#c7a445', '#7d8640']; GREEN = ['#6f8a43', '#8c9244', '#5d7a40', '#a79a45']
for n_, ((x, y), j) in enumerate(zip(q, near_)):
    a, b = int(y * KT), int(x * KT); own = n_ < len(wd)
    if not (0 <= a < T and 0 <= b < T) or water[a, b] or dl[a, b] < 1.6 or droad[a, b] < 2.3 or taken[a, b] or sl[a, b] > 1.5 or lavaT[a, b] > .02 or fmT[a, b] > .4 and not own: continue
    if not own and rnd.random() > dens[a, b] * (.9 if snowT[a, b] < .6 else .35) + .012: continue
    r = (rnd.uniform(.95, 1.7) + .8 * rnd.random() ** 4) * (1.1 if own else 1); s_ = int(r * (1.15 - .25 * dens[a, b]) * KT)
    if grid[a, b]: continue
    cv2.circle(grid, (b, a), max(1, s_), 1, -1); kd = kinds[j]; z_ = int(np.argmax(W[:, a, b])); k = rnd.uniform(.80, 1.06) + .16 * (n1[a, b] - .5) * 2; nt += 1; shadow([(x - r * .8, y - r * .2), (x + r * .6, y - r * .5), (x + r * 2.7, y + r * .9), (x + r * 1.7, y + r * 1.35)])
    if kd == 'birch' or (kd == 'pine' and z_ in (3,) and rnd.random() < .5) or (z_ == 4 and rnd.random() < .22): add(y, leaf_, x, y, r, (FALL if z_ == 4 else GREEN if z_ == 3 else GOLD)[rnd.integers(4 if z_ != 4 else 6)], k, n_)
    else: add(y, fir_, x, y, r * .92, ['#3f5f4c', '#4a6846', '#375548', '#5b7046'][rnd.integers(4)], k, snowT[a, b])
print('trees', nt, 'things', len(todo))
# rocks and stacks along the steep shore
for x, y in rnd.uniform(20, 980, (9000, 2)):
    a, b = int(y * KT), int(x * KT)
    if sea[a, b] and 1.2 < ds[a, b] < 5 and Hn[min(T - 1, max(0, a - 12)), b] > 16 and rnd.random() < .10: r = rnd.uniform(.5, 1.5); add(y, lambda x, y, r: (disc(x, y + r * .3, r * 1.7, bgr('#7fc0b6'), r * .7), poly([(x - r, y + r * .3), (x - r * .6, y - r), (x + r * .2, y - r * 1.3), (x + r, y + r * .2)], bgr('#8a8172')), poly([(x + r * .1, y + r * .3), (x + r * .2, y - r * 1.3), (x + r, y + r * .2)], bgr('#4d4740'), 0)), x, y, r)
# sea pictures: compass rose, a ship, something with humps
def rose_(x, y):
    P_, D_ = bgr('#d9c48f'), bgr('#6f6547'); [cv2.circle(cv_, tuple(map(int, px([x, y]))), int(r * K * 16), P_, t, cv2.LINE_AA, 4) for r, t in ((30, 2), (28.4, 1), (17, 1), (6, 1))]
    for i in range(72): t = i * np.pi / 36; r = 26.6 if i % 6 else 25; seg((x + np.cos(t) * r, y + np.sin(t) * r), (x + np.cos(t) * 28.4, y + np.sin(t) * 28.4), P_)
    for ln, w_, st in ((21, 3.4, np.pi / 4), (38, 5, 0)):
        for i in range(4): t = st + i * np.pi / 2; d_ = np.array([np.cos(t), np.sin(t)]); n = np.array([-d_[1], d_[0]]); c = np.array([x, y]); e = d_ * w_ + n * w_; f = d_ * w_ - n * w_; poly([c, c + e * .72, c + d_ * ln], P_, 1); poly([c, c + f * .72, c + d_ * ln], D_, 1)
    disc(x, y, 2.4, bgr('#f0945a'), None, 0, 1); poly([(x - 3, y - 41), (x, y - 49), (x + 3, y - 41), (x, y - 43)], bgr('#f0945a'))
def ship_(x, y):
    for i, (a, b, l_) in enumerate(((-13, 5, 9), (4, 6.4, 12), (-6, 8, 8))): seg((x + a, y + b), (x + a + l_, y + b), bgr('#8fc0b8'))
    poly([(x - 11, y - 1), (x - 8, y + 4.6), (x + 7, y + 4.6), (x + 12, y - 3), (x + 7, y - .4), (x - 7, y - .4)], bgr('#7a5635')); seg((x - 9.6, y + 1.6), (x + 9, y + 1.4), bgr('#c9a24a')); 
    for m_, h_, w_ in ((-5, 15, 4.4), (2.4, 19, 5.6)): seg((x + m_, y), (x + m_, y - h_), bgr('#4a3524'), 2); [poly([(x + m_ - w_ * f, y - h_ * u), (x + m_ + w_ * f, y - h_ * u), (x + m_ + w_ * f * 1.25 + .8, y - h_ * v), (x + m_, y - h_ * v + 1), (x + m_ - w_ * f * 1.05, y - h_ * v)], bgr('#e6dabd', 1.02 - .1 * (f < .8))) for f, u, v in ((.62, .92, .60), (.95, .55, .16))]
    poly([(x + 12, y - 5), (x + 4, y - 13), (x + 5, y - 3)], bgr('#d5c8a8')); poly([(x + 2.4, y - 22), (x - 2.4, y - 21), (x + 2.4, y - 19.6)], bgr('#b8483a'), 0)
def beast_(x, y):
    c = '#4f8f86'
    for i, (a, r) in enumerate(((0, 6.6), (13.5, 5.2), (24.5, 3.8))):
        q = px([x + a, y]); 
        for w_, k_ in ((int(3.4 * K), .32), (int(2.7 * K), 1.), (int(.9 * K), 1.35)): cv2.ellipse(cv_, tuple(map(int, q - np.int32([0, 0]))), (int(r * K * 16), int(r * 1.15 * K * 16)), 0, 180, 360, bgr(c, k_), w_, cv2.LINE_AA, 4)
        for t in np.linspace(3.5, 5.9, 6): p0 = np.array([x + a + np.cos(t) * (r + 1.2), y + np.sin(t) * (r * 1.15 + 1.2)]); d_ = np.array([np.cos(t), np.sin(t)]) * 1.9; n = np.array([-d_[1], d_[0]]) * .4; poly([p0 - n, p0 + d_, p0 + n], bgr('#c9a24a', .9))
    n_ = curve([(x - 13, y + .5), (x - 14.5, y - 7), (x - 11.5, y - 12), (x - 14, y - 16), (x - 19, y - 16)]); [cv2.polylines(cv_, [px(n_)], False, bgr(c, k_), w_, cv2.LINE_AA, 4) for w_, k_ in ((int(3.8 * K), .32), (int(3.1 * K), 1.), (int(1. * K), 1.35))]
    poly([(x - 16, y - 18.6), (x - 20, y - 18.4), (x - 25, y - 15.6), (x - 20.4, y - 15.2), (x - 24, y - 13.4), (x - 17, y - 13.6)], bgr(c)); disc(x - 19.3, y - 16.9, .6, WIN); poly([(x - 16, y - 18.4), (x - 13, y - 22), (x - 14, y - 17)], bgr('#c9a24a'))
    for a, l_ in ((-17, 9), (-6, 12), (8, 11), (20, 11), (-12, 7)): seg((x + a, y + .7 + (a % 3) * .7), (x + a + l_, y + .7 + (a % 3) * .7), bgr('#a9d6cb'), 1)
add(0, rose_, 128, 858); add(0, ship_, 232, 396); add(0, beast_, 792, 742)
hold = cv2.GaussianBlur(shade, (0, 0), 1.5).astype(np.float32) / 255; I *= (1 - .60 * hold[..., None] * np.array([.86, .96, 1.], np.float32)); cv_ = (np.clip(I, 0, 1) * 255).astype(np.uint8).copy()
rays = cv_.copy(); 
for i in range(32): t = i * np.pi / 16; cv2.line(rays, tuple(int(v) for v in np.array([128, 858]) * K), (int((128 + np.cos(t) * 1500) * K), int((858 + np.sin(t) * 1500) * K)), bgr('#d9c48f'), 1, cv2.LINE_AA)
cv_ = np.where((sdf < -.5)[..., None], cv2.addWeighted(cv_, .87, rays, .13, 0), cv_).astype(np.uint8).copy()
for _, _, f, a in sorted(todo, key=lambda t: t[:2]): f(*a)
# ---------------------------------------------------------------- lava light, lamps, last grade
I = cv_.astype(np.float32) / 255; crust = up(noise(6, 3, 77, True)); hot = sm(.16, .60, lava + (a3 - .5) * .35) * (.38 + .62 * sm(.52, .74, crust)); I = mix(I, col('#f07a2c'), hot * .92); I = mix(I, col('#ffd77a'), sm(.55, .95, lava + (a3 - .5) * .5) * .9 * sm(.6, .78, crust))
sg = cv2.resize(hot, (N // 4, N // 4), interpolation=cv2.INTER_AREA); hl = up(cv2.GaussianBlur(sg, (0, 0), 10) * .55 + cv2.GaussianBlur(sg, (0, 0), 30) * .5); I += hl[..., None] * np.array([.05, .22, .62], np.float32)
gl = up(cv2.GaussianBlur(glow, (0, 0), 3.2) * 5 + cv2.GaussianBlur(glow, (0, 0), 11) * 26); I += np.clip(gl, 0, .20)[..., None] * np.array([.16, .52, 1.], np.float32)
rim_ = np.minimum(np.minimum(xx4, yy4), np.minimum(1000 - xx4, 1000 - yy4)); I = mix(np.broadcast_to(col('#0d252c'), I.shape), I, sm(0, 34, rim_))
lum = I.mean(2, keepdims=True); I = np.clip(lum + (I - lum) * 1.05, 0, 1) ** .95; I = np.clip((I - .012) * 1.02, 0, 1); I += rnd.normal(0, .006, (N, N, 1)).astype(np.float32) * LAND[..., None]; out = (np.clip(I, 0, 1) * 255).astype(np.uint8)
sharp = cv2.addWeighted(out, 1.35, cv2.GaussianBlur(out, (0, 0), 1.2), -.35, 0); base = cv2.resize(out, (1024, 1024), interpolation=cv2.INTER_AREA); base = cv2.addWeighted(base, 1.3, cv2.GaussianBlur(base, (0, 0), .9), -.3, 0)
if os.environ.get('PNG'): cv2.imwrite(os.environ['PNG'], sharp)
Q = int(os.environ.get('Q', 72)); os.makedirs(OUT + '/map', exist_ok=True); cv2.imwrite(OUT + '/atlas.jpg', base, [cv2.IMWRITE_JPEG_QUALITY, 82, cv2.IMWRITE_JPEG_PROGRESSIVE, 1]); tot = os.path.getsize(OUT + '/atlas.jpg')
for j in range(8):
    for i in range(8): f = f'{OUT}/map/{i}-{j}.webp'; cv2.imwrite(f, sharp[j * 512:j * 512 + 512, i * 512:i * 512 + 512], [cv2.IMWRITE_WEBP_QUALITY, Q]); tot += os.path.getsize(f)
print(tot // 1024, 'KB')

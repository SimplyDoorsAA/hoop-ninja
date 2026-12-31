"""Paint the renders from things.mjs and save them small. python3 things.py RAWDIR OUTDIR"""
# With --crops ARTDIR: also cuts small squares from the big paintings of places, sights, bosses and classes.
import sys, glob, os, cv2, numpy as np
from PIL import Image
raw, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); rng = np.random.default_rng(7)
def kuwahara(im, r):
    f = im.astype(np.float32); best = None; score = None; k = r + 1
    g = f.mean(2)
    for ax, ay in ((0, 0), (r, 0), (0, r), (r, r)):
        m = cv2.blur(f, (k, k), anchor=(ax, ay)); a = cv2.blur(g, (k, k), anchor=(ax, ay)); v = cv2.blur(g * g, (k, k), anchor=(ax, ay)) - a * a
        if best is None: best, score = m, v
        else: w = v < score; best = np.where(w[..., None], m, best); score = np.where(w, v, score)
    return best
n = rng.normal(0, 1, (448, 448)).astype(np.float32); brush = cv2.filter2D(n, -1, np.eye(17, dtype=np.float32)[::-1] / 17); brush /= brush.std()
for p in sorted(glob.glob(raw + '/*.png')):
    im = cv2.cvtColor(cv2.imread(p), cv2.COLOR_BGR2RGB); k = kuwahara(im, 5); k = k + brush[..., None] * 5
    y, x = np.mgrid[-1:1:448j, -1:1:448j]; k *= (1 - .28 * np.clip((x * x + y * y) - .45, 0, 1))[..., None]
    a = Image.fromarray(np.clip(k, 0, 255).astype(np.uint8)).resize((176, 176), Image.LANCZOS)
    a.save(f'{out}/{os.path.basename(p)[:-4]}.webp', quality=80, method=6)
if len(sys.argv) > 4 and sys.argv[3] == '--crops':
    C = {'boss': .5, 'class': .5}   # where the middle of the square is, from left to right
    X = {}
    for p in sorted(glob.glob(sys.argv[4] + '/*-*.jpg')):   # the guide only keeps the ones thumbs.js names
        n = os.path.basename(p)[:-4]; im = Image.open(p).convert('RGB'); w, h = im.size; s = int(h * .86); c = X.get(n, C.get(n.split('-')[0], .62)); x = min(max(0, int(w * c - s / 2)), w - s); y = int(h * .05)
        im.crop((x, y, x + s, y + s)).resize((176, 176), Image.LANCZOS).save(f'{out}/{n}.webp', quality=80, method=6)

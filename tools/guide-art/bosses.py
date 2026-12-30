#!/usr/bin/env python3
"""Paint the eight boss pictures for the Wicked Guide (nrftw-guide/art/boss-<id>.jpg).

    python3 tools/guide-art/bosses.py               draw all eight, in parallel
    python3 tools/guide-art/bosses.py --only echo   draw one
    python3 tools/guide-art/bosses.py --out DIR     write somewhere else

Needs numpy and opencv-python-headless. Everything is drawn from scratch from
hand-placed outlines plus seeded noise, so the same code gives the same pictures.
The designs are our own reading of the words in data.js, not the game's art.

How a picture is made
  1. Backdrop: colour ramp, a glow, clouds, light rays, distant shapes in haze.
  2. Figure: "parts" from back to front. A part is a closed spline or a tapered
     tube. Its outline is inflated into a soft relief, so one side light gives
     every limb, plate and fold a believable rim.
  3. Strokes: fur, hair, feathers and grass pick up the paint under their roots.
  4. Air: haze over the feet, sparks at several depths, glowing eyes.
  5. Finish: Kuwahara brush filter, bloom, grade, vignette, light grain.

Positions are in a 1200 x 675 space; S is how much larger we paint before
shrinking to the final size.
"""
import argparse
import math
import os
import sys
import time
from multiprocessing import Pool

import cv2
import numpy as np

cv2.setNumThreads(1)                                           # one core each; also keeps forking safe
W, H, S = 1200, 675, 1.5
PW, PH = int(W * S), int(H * S)
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '..', '..', 'nrftw-guide', 'art'))
YY, XX = np.mgrid[0:PH, 0:PW].astype(np.float32) / S


# ---------------------------------------------------------------- small maths

def c(h):
    """'#rrggbb' to float RGB."""
    return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, s):
    """Gaussian blur; big radii are done on a shrunken copy to stay quick."""
    if s > 14:
        k = int(s // 7)
        h, w = a.shape[:2]
        sm = cv2.resize(a, (max(2, w // k), max(2, h // k)), interpolation=cv2.INTER_AREA)
        return cv2.resize(cv2.GaussianBlur(sm, (0, 0), s / k), (w, h), interpolation=cv2.INTER_CUBIC)
    return cv2.GaussianBlur(a, (0, 0), s) if s > .2 else a


def _tile(seed, n=1024, cells=16, octaves=6, gain=.55):
    """A wrapping square of cloud noise, mean 0, about -1..1."""
    r, out, amp = np.random.default_rng(seed), np.zeros((n, n), np.float32), 1.
    for _ in range(octaves):
        g = np.pad(r.standard_normal((cells, cells)).astype(np.float32), 3, mode='wrap')
        k = n // cells
        out += amp * cv2.resize(g, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)[3 * k:3 * k + n, 3 * k:3 * k + n]
        cells, amp = min(cells * 2, n), amp * gain
    return out / (out.std() * 2.2)


TILE = _tile(5)


def noise(x, y, scale, stretch=1., angle=0., off=0.):
    """Noise at (x, y). `scale` is blob size; `stretch` lengthens blobs along `angle`."""
    a = math.radians(angle)
    u = (x * math.cos(a) + y * math.sin(a)) / stretch
    v = -x * math.sin(a) + y * math.cos(a)
    k = 64. / scale
    return cv2.remap(TILE, (u * k + off * 137.7).astype(np.float32) % 1024,
                     (v * k + off * 71.3).astype(np.float32) % 1024,
                     cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)


# -------------------------------------------------------------------- outlines

def _cr(P, n):
    """Centripetal Catmull-Rom through P[1:-1]; any number of columns."""
    out = []
    for i in range(len(P) - 3):
        p0, p1, p2, p3 = P[i:i + 4]
        t0 = 0.
        t1 = t0 + max(np.linalg.norm((p1 - p0)[:2]), 1e-3) ** .5
        t2 = t1 + max(np.linalg.norm((p2 - p1)[:2]), 1e-3) ** .5
        t3 = t2 + max(np.linalg.norm((p3 - p2)[:2]), 1e-3) ** .5
        t = np.linspace(t1, t2, n, endpoint=False)[:, None]
        a1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1
        a2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
        a3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
        b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2
        b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3
        out.append((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2)
    return np.concatenate(out)


def line(pts, n=12):
    """Open smooth curve through the points."""
    P = np.array(pts, np.float64)
    if len(P) == 2:
        return P[0] + (P[1] - P[0]) * np.linspace(0, 1, n)[:, None]
    P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    return np.vstack([_cr(P, n), P[-2]])


def shape(pts, n=10):
    """Closed smooth outline. A point written (x, y, 1) is a sharp corner."""
    corners = [i for i, p in enumerate(pts) if len(p) == 3]
    xy = [p[:2] for p in pts]
    if not corners:
        P = np.array(xy[-1:] + xy + xy[:2], np.float64)
        return ('poly', _cr(P, n))
    k = corners[0]
    xy, corners = xy[k:] + xy[:k] + [xy[k]], [i - k for i in corners] + [len(xy)]
    return ('poly', np.vstack([line(xy[a:b + 1], n)[:-1] for a, b in zip(corners, corners[1:])]))


def tube(pts, widths, n=14):
    """Limb: a smooth centre line with a half-width at each point."""
    w = np.interp(np.linspace(0, 1, len(pts)), np.linspace(0, 1, len(widths)), widths)
    return ('tube', line([(p[0], p[1], q) for p, q in zip(pts, w)], n))


def oval(x, y, rx, ry, rot=0):
    t = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    a = math.radians(rot)
    ex, ey = rx * np.cos(t), ry * np.sin(t)
    return ('poly', np.stack([x + ex * math.cos(a) - ey * math.sin(a), y + ex * math.sin(a) + ey * math.cos(a)], 1))


def poly(*pts):
    return ('poly', np.array(pts, np.float64))


def tatter(p, q, n, depth, seed, lean=0):
    """Points of a torn hem from p to q: uneven strips hanging down (corners)."""
    r, out = np.random.default_rng(seed), []
    for i in range(n):
        t0, t1 = i / n, (i + .55 + r.random() * .3) / n
        d = depth * (.25 + r.random() ** 1.5)
        for t, dd in ((t0, r.random() * depth * .12), ((t0 + t1) / 2, d), (t1, d * .55)):
            out.append((p[0] + (q[0] - p[0]) * t + lean * dd, p[1] + (q[1] - p[1]) * t + dd, 1))
    return out


# ----------------------------------------------------------------------- scene

class Scene:
    """One painting. `side` is -1 if the rim light comes from the left, 1 from the right."""

    def __init__(self, seed, rim, side=-1, fill='#33424a', rim_up=-.55):
        self.rng = np.random.default_rng(seed)
        self.seed, self.side = seed, side
        self.rim, self.fill, self.rim_up = c(rim), c(fill), rim_up
        self.img = np.zeros((PH, PW, 3), np.float32)
        self.fig = np.zeros((PH, PW), np.float32)      # how much figure covers each pixel
        self.haze = None                               # soft copy of the backdrop, for fog
        self.glows, self.k = [], 0
        self.xf = None                                 # see place()

    # -- backdrop ----------------------------------------------------------
    def ramp(self, stops):
        ys, cols = [s[0] for s in stops], np.array([c(s[1]) for s in stops])
        for i in range(3):
            self.img[..., i] = np.interp(YY, ys, cols[:, i])

    def glow(self, x, y, r, col, amt, squash=1.):
        d = ((XX - x) ** 2 + ((YY - y) / squash) ** 2) / (r * r)
        self.img += c(col) * (amt * np.exp(-d))[..., None]

    def tint(self, mask, col, amt=1.):
        m = np.clip(mask * amt, 0, 1)[..., None]
        self.img = self.img * (1 - m) + c(col) * m

    def clouds(self, col, amt, scale=160, stretch=2.6, lo=-.1, hi=1., y=(0, 675), off=0, angle=0):
        n = noise(XX + 40 * noise(XX, YY, 200, off=off + 3), YY, scale, stretch, angle, off)
        yc, hh = (y[0] + y[1]) / 2, (y[1] - y[0]) / 2
        self.tint(smooth(lo, hi, n) * np.exp(-(np.abs(YY - yc) / hh) ** 4), col, amt)

    def rays(self, x, y, col, amt, reach=600, freq=9, a0=0, a1=math.pi, off=0):
        """Shafts of light fanning out from (x, y) between two angles."""
        ang, r = np.arctan2(YY - y, XX - x), np.hypot(XX - x, YY - y)
        n = noise(ang * freq * 20, r * .06, 26, off=off)
        gate = smooth(a0 - .3, a0 + .2, ang) * (1 - smooth(a1 - .2, a1 + .3, ang))
        self.img += c(col) * (amt * smooth(.0, 1.1, n) * gate * np.exp(-(r / reach) ** 1.6) * smooth(10, 120, r))[..., None]

    def flat(self, shapes, col, amt=1., soft=0., rough=0., seed=1):
        """A distant shape: one tone, only its edge matters."""
        m = self._mask(shapes, (0, 0, PW, PH))
        if rough:
            m = cv2.remap(m, (XX * S + rough * S * noise(XX, YY, 18, off=seed)).astype(np.float32),
                          (YY * S + rough * S * noise(XX, YY, 18, off=seed + 5)).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        self.tint(blur(m, soft * S), col, amt)

    def fog(self, y, h, col, amt, scale=120, off=0, x=None, w=400):
        n = .5 + .5 * noise(XX, YY + 14 * noise(XX, YY, 90, off=off + 9), scale, 4., off=off)
        m = np.exp(-((YY - y) / h) ** 2) * np.clip(.35 + n, 0, 1.4)
        if x is not None:
            m = m * np.exp(-((XX - x) / w) ** 2)
        self.tint(m, col, amt)

    def set_haze(self, s=45):
        """Call when the backdrop is done: the air colour that parts fade into."""
        self.haze = blur(self.img, s * S)

    # -- figure ------------------------------------------------------------
    def place(self, scale, cx, cy, dx=0, dy=0):
        """Shrink or move everything drawn from now on around the point (cx, cy)."""
        self.xf = (scale, cx, cy, dx, dy)

    def at(self, x, y):
        if not self.xf:
            return x, y
        k, cx, cy, dx, dy = self.xf
        return cx + (x - cx) * k + dx, cy + (y - cy) * k + dy

    def _moved(self, shapes):
        shapes = [shapes] if isinstance(shapes, tuple) else shapes
        if not self.xf:
            return shapes
        out = []
        for kind, P in shapes:
            Q = P.copy()
            Q[:, 0], Q[:, 1] = self.at(P[:, 0], P[:, 1])
            if kind == 'tube':
                Q[:, 2] *= self.xf[0]
            out.append((kind, Q))
        return out

    def _mask(self, shapes, box):
        x0, y0, x1, y1 = box
        m = np.zeros((y1 - y0, x1 - x0), np.uint8)
        o = np.array([x0, y0])
        for kind, P in ([shapes] if isinstance(shapes, tuple) else shapes):
            q = P[:, :2] * S - o
            if kind == 'poly':
                cv2.fillPoly(m, [np.round(q * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
            else:
                w = np.maximum(P[:, 2], .3) * S
                d = np.gradient(q, axis=0)
                d /= np.maximum(np.linalg.norm(d, axis=1), 1e-6)[:, None]
                nrm = np.stack([-d[:, 1], d[:, 0]], 1) * w[:, None]
                for i in range(len(q) - 1):
                    quad = np.array([q[i] + nrm[i], q[i + 1] + nrm[i + 1], q[i + 1] - nrm[i + 1], q[i] - nrm[i]])
                    cv2.fillConvexPoly(m, np.round(quad * 16).astype(np.int32), 255, cv2.LINE_AA, 4)
                for (x, y), r in zip(q, w):
                    cv2.circle(m, (int(x * 16), int(y * 16)), int(r * 16), 255, -1, cv2.LINE_AA, 4)
        return m.astype(np.float32) / 255

    def part(self, shapes, col, R=26, tex=.12, fold=None, metal=0., rim=1., fill=1., fog=0., feet=None,
             fray=0., shadow=.55, edge=0., glowcol=None, ghost=1.):
        """Paint one lit part.
        R      how far in from the edge the form rounds over
        tex    strength of surface blotches      fold  (angle, size, depth) of cloth folds
        metal  adds a tight highlight            edge  worn bright line round a plate
        fog    fade into the air, feet=(y0, y1, amount) fades more lower down
        fray   wobble of the outline             ghost opacity"""
        shapes = self._moved(shapes)
        self.k += 1
        pad = 26 + fray
        allp = np.vstack([P[:, :2] for _, P in shapes])
        wmax = max([P[:, 2].max() if k == 'tube' else 0 for k, P in shapes])
        x0, y0 = np.floor((allp.min(0) - wmax - pad) * S).astype(int)
        x1, y1 = np.ceil((allp.max(0) + wmax + pad) * S).astype(int)
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, PW), min(y1, PH)
        if x1 - x0 < 4 or y1 - y0 < 4:
            return
        # Mask on a box that may reach past the picture, so edges of the frame don't get a rim.
        P0 = 40
        m = self._mask(shapes, (x0 - P0, y0 - P0, x1 + P0, y1 + P0))
        gy, gx = np.mgrid[y0 - P0:y1 + P0, x0 - P0:x1 + P0].astype(np.float32) / S
        if fray:
            hx = np.arange(m.shape[1], dtype=np.float32)[None] + fray * S * noise(gx, gy, 16, off=self.k)
            hy = np.arange(m.shape[0], dtype=np.float32)[:, None] + fray * S * noise(gx, gy, 16, off=self.k + 40)
            m = cv2.remap(m, hx, hy, cv2.INTER_LINEAR)
        d = cv2.distanceTransform((m > .5).astype(np.uint8), cv2.DIST_L2, 5)
        r = float(R) * S
        t = np.clip(d / r, 0, 1)
        h = r * np.sqrt(1 - (1 - t) ** 2)
        h = blur(h, max(1.2, r * .13))
        n = noise(gx, gy, 34, off=self.k)
        fine = noise(gx, gy, 9, off=self.k + 7)
        h += S * tex * (5 * n + 2.2 * fine)
        if fold:
            a, size, depth = fold
            f = noise(gx + 10 * n, gy, size, 7, a, self.k * .37)
            f = blur(f, size * .085 * S)                              # cloth, not bark: keep the big folds only
            h += S * depth * size * .62 * (1 - np.sqrt(np.clip(f * 1.5, -1, 1) ** 2 + .03))
        dx, dy = cv2.Sobel(h, cv2.CV_32F, 1, 0, scale=1 / 8), cv2.Sobel(h, cv2.CV_32F, 0, 1, scale=1 / 8)
        inv = 1 / np.sqrt(dx * dx + dy * dy + 1)
        nx, ny, nz = -dx * inv, -dy * inv, inv

        def lit(v, p):
            v = np.array(v, np.float32) / np.linalg.norm(v)
            return np.clip(nx * v[0] + ny * v[1] + nz * v[2], 0, 1) ** p

        base = c(col) if isinstance(col, str) else np.asarray(col, np.float32)
        side = self.side
        alb = base * (1 + .55 * tex / .12 * .35 * (n + .6 * fine))[..., None]
        soft = lit((side * .6, -.75, .45), 1.4)                      # broad sky light
        back = lit((-side * .9, .1, .25), 2.)                        # faint bounce from the far side
        edge_l = lit((side, self.rim_up, -.42), 1.1)                # the rim itself
        out = alb * (.20 + .62 * soft)[..., None]
        out += self.fill * (fill * .20 * back)[..., None]
        out += self.rim * (.30 + 1.1 * base) * (rim * 2.3 * edge_l)[..., None]
        if metal:
            out += self.rim * (metal * .8 * lit((side * .55, -.6, .58), 16))[..., None]
        if edge:
            band = np.exp(-((d / S - 2.6) / 1.5) ** 2) * (.35 + .65 * lit((side * .5, -.8, .2), 1)) * (.55 + .6 * np.clip(n + .4, 0, 1))
            out += self.rim * (edge * .34 * band)[..., None]
        if glowcol is not None:
            out += c(glowcol) * smooth(.15, .9, n + .5 * fine)[..., None]
        sl = (slice(P0, -P0), slice(P0, -P0))
        m, out, gy = m[sl], out[sl], gy[sl]
        box = (slice(y0, y1), slice(x0, x1))
        f = np.full(m.shape, fog, np.float32)
        if feet:
            f = np.clip(f + feet[2] * smooth(feet[0], feet[1], gy), 0, 1)
        if self.haze is not None:
            out = out * (1 - f[..., None]) + self.haze[box] * f[..., None]
        dst, fg = self.img[box], self.fig[box]
        if shadow:                                                   # contact shadow on what is behind
            dst *= (1 - shadow * blur(m, 7 * S) * fg)[..., None]
        a = (m * ghost)[..., None]
        dst[:] = dst * (1 - a) + out * a
        fg[:] = np.maximum(fg, m * ghost)

    def strokes(self, roots, angle, length, width, spread=18, curve=.25, vary=.5, col=None, mix=0., lift=0., cap=.36):
        """Tapered hairs. Each takes the paint colour at its root (or drifts to `col`)."""
        r = self.rng
        roots = np.asarray(roots, np.float64)
        ang = np.broadcast_to(np.asarray(angle, np.float64), len(roots))
        target = c(col) if col else None
        if self.xf:
            length, width = length * self.xf[0], width * self.xf[0]
        for (x, y), a in zip(roots, ang):
            x, y = self.at(x, y)
            px, py = int(np.clip(x * S, 0, PW - 1)), int(np.clip(y * S, 0, PH - 1))
            base = self.img[py, px].copy()
            base *= min(1, cap / max(float(base.max()), 1e-4))       # a root on the bright rim must not go white
            if target is not None:
                base = base * (1 - mix) + target * mix
            tone = (base + lift) * (1 + vary * (r.random() * 2 - 1))
            L, w = length * (.55 + .7 * r.random()), width * (.6 + .7 * r.random())
            a0 = math.radians(a + r.normal() * spread)
            bend = curve * r.normal() + curve * .3
            t = np.linspace(0, 1, 7)
            aa = a0 + bend * t * 1.6
            dx, dy = np.cumsum(np.cos(aa)) * L / 7, np.cumsum(np.sin(aa)) * L / 7
            cx, cy = x + dx - dx[0], y + dy - dy[0]
            ww = w * (1 - t) ** .8 * (.4 + 1.6 * np.minimum(t * 3, 1) * .6)
            nx, ny = -np.sin(aa) * ww, np.cos(aa) * ww
            P = np.concatenate([np.stack([cx + nx, cy + ny], 1), np.stack([cx - nx, cy - ny], 1)[::-1]]) * S
            Pi = np.round(P).astype(np.int32)
            cv2.fillPoly(self.img, [Pi], [float(v) for v in tone])
            cv2.fillPoly(self.fig, [Pi], 1.)

    def scatter(self, shapes, n, edge=None):
        """Random points inside the shapes, or within `edge` units of the outline."""
        m = self._mask(self._moved(shapes), (0, 0, PW, PH)) > .5
        if edge:
            m &= cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 3) < edge * S
        yy, xx = np.nonzero(m)
        i = self.rng.integers(0, len(yy), n)
        p = np.stack([xx[i], yy[i]], 1) / S
        if self.xf:                                                  # back to undisturbed coordinates
            k, cx, cy, dx, dy = self.xf
            p = (p - [cx + dx, cy + dy]) / k + [cx, cy]
        return p[np.argsort(p[:, 1])]

    # -- light and air -------------------------------------------------------
    def light(self, x, y, r, col, amt=1., core=True):
        """A glowing point, added after the brush filter so it stays crisp."""
        x, y = self.at(x, y)
        self.glows.append((x, y, r, col, amt, core))

    def eyes(self, pts, col, r=4, amt=1.):
        for x, y in pts:
            self.light(x, y, r, col, amt)

    def sparks(self, n, col, box, size=(.6, 2.2), drift=(.3, -1), streak=3, amt=1., big=0):
        """Embers or spores; `big` adds a few large out-of-focus ones close to us."""
        lay = np.zeros((PH, PW), np.float32)
        r = self.rng
        for _ in range(n):
            x, y = r.uniform(box[0], box[2]), r.uniform(box[1], box[3])
            s = size[0] + (size[1] - size[0]) * r.random() ** 3
            L = streak * s * r.random()
            cv2.line(lay, (int(x * S), int(y * S)), (int((x + drift[0] * L) * S), int((y + drift[1] * L) * S)),
                     float(.35 + .65 * r.random()), max(1, int(s * S)), cv2.LINE_8)
        lay = blur(lay, .7)
        far = np.zeros_like(lay)
        for _ in range(big):
            x, y = r.uniform(box[0], box[2]), r.uniform(box[1], box[3])
            cv2.circle(far, (int(x * S), int(y * S)), int(r.uniform(4, 11) * S), float(r.uniform(.03, .10)), -1)
        self.late = getattr(self, 'late', []) + [(lay * amt + blur(far, 3 * S), col)]

    # -- finish --------------------------------------------------------------
    def finish(self, contrast=1.08, sat=1.08, calm=.55, wrap=.35, deep=.6, line=.45, tint=None, gain=1.):
        img = self.img
        # Light wrap: bright air spills a little over the figure's edges.
        if self.haze is not None and wrap:
            open_ = blur(1 - self.fig, 9 * S)
            img = img + self.haze * (wrap * open_ * self.fig)[..., None]
        # One big light: whatever sits deep inside the figure, away from the lit side, sinks into shadow.
        soft = blur(self.fig, 30 * S)
        sx, sy = int(26 * S * self.side), int(-22 * S)
        soft = cv2.warpAffine(soft, np.float32([[1, 0, -sx], [0, 1, -sy]]), (PW, PH), borderMode=cv2.BORDER_REPLICATE)
        img = img * (1 - self.fig * deep * smooth(.35, .98, soft))[..., None]
        # A thin hard line of light where the figure's lit edge meets the air.
        k = 2.6 * S
        toward = cv2.warpAffine(self.fig, np.float32([[1, 0, -k * self.side], [0, 1, k * .7]]), (PW, PH), borderMode=cv2.BORDER_REPLICATE)
        line_ = blur(np.clip(self.fig - toward, 0, 1), .8) * self.fig * smooth(-.5, .5, noise(XX, YY, 40, off=12))
        img = img + self.rim * (line * (1 - .7 * smooth(520, 610, YY)) * line_)[..., None]
        img = np.clip(img, 0, 3)
        # Brushwork: shake edges a touch, then Kuwahara.
        wob = .7 * S
        img = cv2.remap(img, (XX * S + wob * noise(XX, YY, 13, 2, 35, 1)).astype(np.float32),
                        (YY * S + wob * noise(XX, YY, 13, 2, 35, 2)).astype(np.float32), cv2.INTER_LINEAR,
                        borderMode=cv2.BORDER_REFLECT)
        img = .8 * kuwahara(img, 5) + .2 * img
        img *= (1 + .03 * noise(XX, YY, 6, 5, -28, 4))[..., None]   # bristle marks
        for lay, col in getattr(self, 'late', []):
            img += c(col) * (lay + 1.2 * blur(lay, 5 * S))[..., None]
        for x, y, r, col, amt, core in self.glows:
            d2 = (XX - x) ** 2 + (YY - y) ** 2
            img += c(col) * (amt * (.55 * np.exp(-d2 / (r * 3.2) ** 2) + .2 * np.exp(-d2 / (r * 9) ** 2)))[..., None]
            if core:
                k = np.exp(-(d2 / (r * r)) ** 1.5)[..., None] * min(1, amt)
                img = img * (1 - k) + (c(col) * .5 + .62) * k
        img += .22 * blur(np.clip(img - .62, 0, 1.5), 16 * S)        # bloom
        # Calm lower-left corner for the title, then a vignette.
        low = smooth(300, 620, YY) * (1 - smooth(260, 620, XX))
        img *= (1 - calm * low)[..., None]
        v = ((XX - 720) / 760) ** 2 + ((YY - 320) / 440) ** 2
        img *= (1 - .42 * smooth(.55, 1.75, v))[..., None]
        img *= gain
        g = img @ np.array([.3, .59, .11], np.float32)
        img = g[..., None] + (img - g[..., None]) * sat
        img = 1 - np.exp(-np.clip(img, 0, 9) * 1.62)                 # film shoulder
        img = np.clip(img, 0, 1) ** contrast * 1.12
        shade = np.array([.012, .018, .020], np.float32)
        img = shade + img * (1 - shade)
        if tint:
            img = img * (1 - .10) + .10 * c(tint) * (img + .25)
        out = cv2.resize(img, (W, H), interpolation=cv2.INTER_AREA)
        out += .55 * (out - cv2.GaussianBlur(out, (0, 0), 1.1))      # crisp again after shrinking
        out += np.random.default_rng(self.seed).normal(0, .0075, (H, W, 1)).astype(np.float32)
        return (np.clip(out, 0, 1) * 255 + .5).astype(np.uint8)


def kuwahara(img, r):
    """Eight-sector Kuwahara: flat dabs of paint with clean edges."""
    y, x = np.mgrid[-r:r + 1, -r:r + 1].astype(np.float32)
    ang, g = np.arctan2(y, x), np.exp(-(x * x + y * y) / (2 * (r * .55) ** 2))
    num, den = np.zeros_like(img), np.zeros(img.shape[:2], np.float32)
    sq = img * img
    for i in range(8):
        d = np.abs((ang - i * math.pi / 4 + math.pi) % (2 * math.pi) - math.pi)
        k = g * (d < math.pi / 7)
        k[r, r] = g[r, r]
        k /= k.sum()
        m = cv2.filter2D(img, -1, k)
        var = np.clip(cv2.filter2D(sq, -1, k) - m * m, 0, None).sum(-1)
        w = 1 / (1e-5 + var) ** 2
        num += m * w[..., None]
        den += w
    return num / den[..., None]


# ----------------------------------------------------------- shared props

def tree(s, x, base, top, w, col, amt, seed, soft=0., lean=0., branches=5):
    """A bare tree in the haze."""
    r = np.random.default_rng(seed)
    pts = [(x + lean * t + r.normal() * w * .35, base + (top - base) * t) for t in np.linspace(0, 1, 6)]
    sh = [tube(pts, [w * 1.5, w, w * .85, w * .75, w * .6, w * .45])]
    for _ in range(branches):
        t = r.uniform(.4, .95)
        px, py, sd = x + lean * t, base + (top - base) * t, r.choice([-1, 1])
        L = r.uniform(50, 130) * (w / 14) ** .5
        q = [(px, py), (px + sd * L * .5, py - L * .25), (px + sd * L, py - L * r.uniform(.3, .8))]
        sh.append(tube(q, [w * .4, w * .22, .6]))
        sh.append(tube([q[1], (q[1][0] + sd * L * .3, q[1][1] - L * .4)], [w * .2, .5]))
    s.flat(sh, col, amt, soft, rough=2, seed=seed)


def arch(x, y, w, top, spring):
    """Round-topped opening standing on y."""
    a = np.linspace(math.pi, 2 * math.pi, 24)
    return poly((x - w, y), *zip(x + w * np.cos(a), spring + (spring - top) * np.sin(a)), (x + w, y))


def ground(s, y, col, amt=1., rough=10, seed=3, soft=1):
    r = np.random.default_rng(seed)
    pts = [(x, y + r.normal() * rough) for x in range(-40, 1260, 65)]
    s.flat(shape([(-60, 720, 1)] + pts + [(1260, 720, 1)]), col, amt, soft, rough=3, seed=seed)


def grass(s, y, n, col, x=(0, 1200), length=26, mix=.8):
    """Uneven tufts, thinning out where the noise says so."""
    r = s.rng
    p = np.stack([r.uniform(*x, n), y + r.uniform(-6, 40, n)], 1)
    thick = noise(p[None, :, 0].astype(np.float32), p[None, :, 1].astype(np.float32), 90, off=21)[0]
    p = p[r.random(n) < smooth(-.5, .6, thick)]
    s.strokes(p[np.argsort(p[:, 1])], -90, length, 1.5, 16, .35, .5, col, mix)


# ================================================================ the bosses

def warrick():
    """Hulking swordsman, torn by plague, dragging a slab of a sword through a misty glade."""
    s = Scene(11, '#e9e08a', side=-1, fill='#3a4c44')
    s.ramp([(0, '#232e26'), (200, '#5a6a41'), (380, '#7f8450'), (520, '#4c5638'), (675, '#141a17')])
    s.glow(560, 190, 230, '#e8dc86', .75)
    s.glow(560, 170, 80, '#fff3c0', .8)
    s.clouds('#8f9a62', .55, 170, 2.2)
    s.clouds('#28352b', .6, 150, 1.6, y=(-150, 130), off=3)
    r = np.random.default_rng(4)
    for layer, (n, w, col, amt, base) in enumerate([(13, 7, '#7d8355', .55, 500), (9, 13, '#55613f', .75, 540)]):
        for i in range(n):
            tree(s, 40 + 1160 * (i + r.random() * .8) / n, base, -40, w * r.uniform(.7, 1.4), col, amt,
                 layer * 50 + i, soft=2.2 - layer, lean=r.normal() * 30)
    s.rays(560, 60, '#f3e79a', .5, 620, 8, .3, 2.9)
    s.fog(500, 60, '#a9a868', .5, 160)
    for x, w, l, sd in ((95, 30, 50, 1), (250, 17, -20, 2), (1085, 34, -40, 3), (1180, 26, 10, 4)):
        tree(s, x, 640, -60, w, '#1c2620', .93, sd, soft=.8, lean=l, branches=7)
    ground(s, 575, '#27321f', .85, 8)
    s.set_haze()
    ft = (470, 625, .62)
    hide, iron, cloth = '#2f2e29', '#3a3f40', '#252923'
    # cloak, hanging heavy and stirred to the right
    s.part(shape([(650, 205, 1), (760, 180), (880, 200, 1), (948, 262), (978, 360), (1000, 460), (1036, 548, 1)]
                 + tatter((1036, 548), (636, 572), 11, 50, 2, .1) + [(630, 480), (628, 350)]),
           cloth, R=60, fold=(84, 46, .8), feet=ft, fray=3)
    # far leg, then near leg
    s.part([tube([(818, 395), (862, 478), (858, 520), (884, 606)], [50, 47, 30, 35, 26, 18])], hide, R=34, feet=ft)
    s.part(shape([(845, 595, 1), (838, 622), (900, 628), (935, 624), (925, 606), (900, 588)]), iron, R=12, feet=ft)
    s.part(shape([(836, 514, 1), (862, 524), (888, 512, 1), (894, 548), (904, 588, 1), (862, 592, 1), (844, 550)]), iron, R=15, tex=.08, metal=.5, edge=.8, feet=ft)
    s.part([tube([(724, 395), (668, 480), (672, 520), (640, 606)], [54, 50, 32, 36, 27, 18])], hide, R=36, feet=ft)
    s.part(shape([(622, 590, 1), (584, 612), (572, 625, 1), (668, 627, 1), (670, 596, 1)]), iron, R=9, tex=.08, metal=.4, edge=.6, feet=ft)
    s.part(shape([(640, 514, 1), (672, 524), (700, 512, 1), (694, 548), (668, 592, 1), (626, 588, 1), (636, 550)]), iron, R=15, tex=.08, metal=.5, edge=.8, feet=ft)
    for x in (670, 862):
        s.part(shape([(x - 34, 496, 1), (x - 22, 470), (x, 460), (x + 22, 470), (x + 32, 496, 1), (x, 520, 1)]), iron, R=12, tex=.08, metal=.6, edge=.9, feet=ft)
    # trunk: wide back, thick belly
    s.part(shape([(640, 235), (700, 190), (790, 178), (880, 205), (915, 260), (888, 340), (858, 420), (775, 446),
                  (690, 425), (660, 340)]), hide, R=80, tex=.2)
    s.part(shape([(655, 262), (700, 232), (770, 252), (850, 228), (880, 270), (862, 345), (790, 372), (700, 356), (662, 315)]),
           iron, R=42, tex=.2, metal=.4, edge=.6)
    for a, b in (((672, 330), (868, 352)), ((690, 300), (872, 312))):
        s.part(tube([a, ((a[0] + b[0]) / 2, a[1] + 34), b], [4, 5, 4]), '#1d1f1c', R=5, rim=.6)
    # belt and torn skirt
    s.part(shape([(676, 398, 1), (780, 424), (872, 392, 1), (898, 470)] + tatter((895, 480), (672, 500), 8, 78, 6, -.1)
                 + [(660, 470)]), '#38301f', R=30, fold=(88, 26, 1.), feet=ft)
    s.part(tube([(672, 392), (770, 422), (876, 388)], [13, 15, 13]), '#4a3a22', R=12)
    s.part(oval(770, 422, 21, 19), iron, R=9, metal=.8, edge=.8)
    # swollen plague arm on the right
    s.part([tube([(893, 262), (948, 345), (962, 392), (946, 462)], [54, 46, 50, 34])], '#4a3b3d', R=48, tex=.3)
    s.part([tube([(946, 455), (946, 492)], [35, 30])] + [tube(p, [12, 11, 3]) for p in (
        [(920, 480), (906, 522), (912, 556)], [(938, 492), (932, 540), (930, 574)], [(958, 492), (960, 540), (948, 574)],
        [(972, 478), (984, 520), (970, 552)])], '#4a3b3d', R=16, tex=.25)
    for x, y, q in ((935, 300, 19), (975, 372, 17), (930, 392, 13), (965, 425, 12), (906, 236, 25), (870, 212, 17), (940, 262, 15)):
        s.part(oval(x, y, q, q * .92), '#6d3b48', R=q, tex=.2, metal=.4)
    # sword: a broken-edged slab held up against the light
    a, b = np.array([512, 322.]), np.array([410, 22.])
    u = (b - a) / np.linalg.norm(b - a)
    v = np.array([-u[1], u[0]])
    at = lambda t, o: tuple(a + u * t + v * o) + (1,)
    s.part(tube([a - u * 96, a - u * 4], [6.5, 7]), '#3b2b1c', R=7)
    s.part(shape([at(-92, -9), at(-108, -13), at(-122, 0), at(-108, 13), at(-92, 9)]), iron, R=8, metal=.8)
    s.part(shape([at(0, -25), at(64, -27), at(74, -17), at(90, -29), at(170, -32), at(182, -20), at(200, -33), at(262, -35),
                  at(322, 8), at(286, 31), at(236, 30), at(226, 18), at(208, 30), at(120, 27), at(108, 16), at(92, 26), at(0, 24)]),
           '#4b5150', R=11, tex=.08, metal=.5, edge=1.)
    s.part(tube([a + u * 6, a + u * 250], [6, 3]), '#23282a', R=6, tex=.03, rim=.5)
    s.part(shape([at(-10, -48), at(2, -30), at(-2, 0), at(2, 30), at(-10, 48), at(10, 44), at(16, 0), at(10, -44)]), iron, R=7, tex=.05, metal=.8, edge=.7)
    # sword arm: elbow out, forearm lifted
    s.part(tube([(668, 262), (628, 320), (598, 372)], [44, 45, 38, 30]), hide, R=36)
    s.part(tube([(600, 372), (560, 372), (522, 356)], [30, 33, 26, 19]), hide, R=26)
    s.part(shape([(606, 336, 1), (566, 334), (532, 332, 1), (520, 372, 1), (560, 402), (612, 408, 1), (624, 372)]), iron, R=16, tex=.08, metal=.5, edge=.8)
    s.part(shape([(596, 344), (628, 348), (640, 376), (622, 404), (600, 432, 1), (590, 398)]), iron, R=16, tex=.08, metal=.5, edge=.8)
    s.part([oval(518, 352, 21, 20)] + [tube([(500 + i * 3, 336 + i * 11), (514 + i * 3, 330 + i * 11), (530 + i * 3, 338 + i * 11)], [7, 7.5, 6]) for i in range(4)],
           iron, R=9, tex=.06, metal=.5, edge=.3)
    # shoulder plates and fur collar
    s.part(shape([(596, 280, 1), (602, 222), (654, 188), (708, 208), (712, 262), (676, 292, 1), (634, 276)]), iron, R=26, tex=.1, metal=.6, edge=.9)
    s.part(shape([(590, 314, 1), (592, 274), (630, 262), (678, 282, 1), (666, 320, 1), (628, 306)]), iron, R=16, tex=.1, metal=.6, edge=.9)
    for i, (x, y) in enumerate(((618, 216), (650, 194), (684, 194))):
        s.part(shape([(x - 11, y + 8, 1), (x - 14 + i * 5, y - 38, 1), (x + 12, y + 4, 1)]), '#6b6552', R=8, edge=.4)
    collar = shape([(680, 218), (720, 186), (800, 178), (862, 200), (850, 236), (780, 252), (710, 250)])
    s.part(collar, '#39342a', R=26, tex=.3)
    s.strokes(s.scatter(collar, 420, 24), 100, 30, 2.6, 40, .4, .55)
    # head: an iron jaw deep inside a torn cowl, one horn grown through it
    s.part(shape([(782, 132, 1), (806, 104), (832, 98), (850, 62, 1), (852, 108), (826, 134), (790, 156, 1)]), '#70674f', R=11, tex=.1, edge=.3)
    s.part(shape([(684, 228, 1), (692, 178), (706, 136), (734, 108), (752, 92, 1), (776, 110), (796, 140), (806, 184), (812, 232, 1), (790, 222, 1), (776, 246, 1),
                  (758, 232, 1), (744, 256, 1), (728, 234, 1), (712, 248, 1), (702, 226, 1)]), '#3b3628', R=26, tex=.14, fold=(78, 26, .7), edge=.3)
    s.part(shape([(707, 188), (716, 156), (742, 140), (770, 152), (784, 186), (778, 220), (746, 238), (714, 222)]), '#060706', R=8, rim=0, fill=0)
    s.part(shape([(712, 206, 1), (728, 214), (745, 208, 1), (762, 214), (780, 204, 1), (776, 232), (760, 250, 1), (744, 256), (728, 250, 1), (716, 230)]), iron, R=11, tex=.12, metal=.6, edge=.9)
    for i in range(5):
        s.part(tube([(724 + i * 10.5, 224 + (i % 2)), (727 + i * 9, 240)], [2, 1.6]), '#050606', R=2, rim=0, fill=0)
    s.eyes([(727, 187), (766, 186)], '#ff9a3c', 3.6)
    s.fog(622, 34, '#8f9258', .72, 130, off=2)
    s.fog(560, 40, '#a9a868', .28, 160, off=5, x=700, w=380)
    grass(s, 646, 1500, '#10170f', length=34, mix=.9)
    grass(s, 634, 260, '#10170f', x=(900, 1200), length=44, mix=.9)
    s.sparks(110, '#e9d98a', (300, 80, 1180, 620), (.5, 1.7), (.4, -.6), 2, .8, 14)
    return s.finish(calm=.78, contrast=1.12)


def twins():
    """Two gaunt giants grown together at the spine, one with a pole, one with a grabbing arm."""
    s = Scene(22, '#ff9a4a', side=-1, fill='#5a3a66', rim_up=-.3)
    s.ramp([(0, '#0e0d12'), (250, '#2a1a1e'), (470, '#4a261c'), (675, '#120d0f')])
    s.glow(730, 330, 330, '#b04a1c', .55)
    s.clouds('#5e2c1c', .6, 150, 1.4, off=2)
    # hanging rock and pillars
    r = np.random.default_rng(8)
    for x in range(-20, 1240, 48):
        L = r.uniform(30, 150) * (1.3 if x < 420 or x > 1040 else .7)
        s.flat(shape([(x - 45, -20, 1), (x + r.uniform(-9, 9), L, 1), (x + 45, -20, 1)]), '#0d0b0f', .9, 1.5, rough=4, seed=x)
    for x, w in ((455, 26), (640, 20), (905, 22), (1080, 34)):       # pillars of embers
        s.glow(x, 330, w * 3.2, '#ff7a28', .5, 7)
        s.glow(x, 330, w * 1., '#ffc070', .75, 14)
        pr = s.rng
        for _ in range(900):
            q, y = pr.normal() * w * .75, pr.uniform(-10, 600)
            L = pr.uniform(3, 26)
            cv2.line(s.img, (int((x + q) * S), int(y * S)), (int((x + q * .95) * S), int((y + L) * S)),
                     [float(k) for k in c('#ffb260') * pr.uniform(.5, 1.5)], 1 + int(pr.random() > .75), cv2.LINE_8)
    for x, w, sd in ((330, 44, 1), (1170, 70, 2), (60, 90, 3)):
        s.flat(shape([(x - w * 1.5, -10, 1), (x - w * .7, 150), (x - w * .6, 350), (x - w * 1.3, 700, 1), (x + w * 1.4, 700, 1),
                      (x + w * .7, 350), (x + w * .8, 150), (x + w * 1.6, -10, 1)]), '#0f0c11', .94, 1.5, rough=7, seed=sd)
    ground(s, 590, '#1c1114', .9, 7)
    s.set_haze(55)
    ft = (500, 630, .5)
    skin, dark, rag = '#4d3b3d', '#33272c', '#2a2024'
    # far legs
    s.part(tube([(735, 440), (705, 520), (722, 560), (712, 616)], [38, 27, 22, 14]), dark, R=26, feet=ft)
    s.part(tube([(800, 440), (832, 520), (818, 560), (836, 616)], [38, 27, 22, 14]), dark, R=26, feet=ft)
    # near legs, planted wide
    s.part([tube([(725, 425), (652, 490), (650, 540), (612, 608)], [50, 47, 29, 31, 22, 13]), shape([(626, 598), (584, 612), (560, 624), (640, 626), (636, 600)])], skin, R=34, tex=.25, feet=ft)
    s.part([tube([(806, 425), (884, 490), (884, 540), (920, 608)], [50, 47, 29, 31, 22, 13]), shape([(906, 598), (948, 612), (970, 624), (894, 626), (898, 600)])], skin, R=34, tex=.25, feet=ft)
    # back pole arm (left twin) and back claw arm (right twin)
    s.part([tube([(668, 268), (650, 372), (612, 452)], [30, 27, 19, 20, 11])] + [tube(p, [8, 6, 1.5]) for p in (
        [(614, 448), (592, 474), (590, 506)], [(612, 454), (606, 486), (614, 514)], [(618, 452), (626, 482), (640, 502)])], dark, R=20, tex=.2)
    s.part([tube([(868, 270), (915, 380), (985, 432)], [31, 23, 16])] + [tube(p, [8, 6, 1.5]) for p in (
        [(980, 425), (1012, 428), (1030, 452)], [(985, 435), (1012, 450), (1016, 478)], [(980, 440), (992, 466), (984, 492)])], dark, R=20, tex=.2)
    # shared trunk: a V of two ribcages
    s.part(shape([(766, 300, 1), (742, 250), (720, 214), (672, 206), (628, 238), (622, 300), (650, 372), (690, 440), (766, 466),
                  (842, 440), (884, 372), (912, 300), (906, 238), (862, 206), (812, 214), (790, 250)]), skin, R=74, tex=.28)
    for k in (-1, 1):                                                # ribs
        for i in range(5):
            y, x = 296 + i * 22, 766 + k * (22 + i * 1.5)
            s.part(tube([(x, y - 8), (x + k * 52, y + 10 - i * 2), (x + k * (104 - i * 9), y - 22)], [3.4, 4.6, 2.2]), skin, R=5, tex=.05, shadow=.4, rim=.8)
    spine = [(766, 262), (764, 330), (768, 400), (766, 456)]
    s.part(tube(spine, [13, 20, 20, 14]), '#5a3044', R=15, tex=.35)
    for y in range(276, 450, 21):
        s.part(oval(766, y, 15, 7), '#6d4450', R=7, tex=.1)
    # sinew strung between the two necks
    for y0, dip, w in ((206, 34, 6), (228, 22, 4), (244, 26, 5)):
        s.part(tube([(716 + (y0 - 206) * .5, y0), (742, y0 + dip * .8), (766, y0 + dip), (790, y0 + dip * .8), (816 - (y0 - 206) * .5, y0)], [w * 1.6, w * .5, w * .8, w * .5, w * 1.6]), '#5c3440', R=5)
    # rag skirt
    s.part(shape([(682, 410, 1), (766, 446), (850, 410, 1), (884, 470)] + tatter((888, 486), (646, 486), 12, 92, 5)
                 + [(650, 466)]), rag, R=36, fold=(90, 26, 1.1), feet=ft, fray=3)
    s.part(tube([(678, 414), (766, 450), (854, 414)], [8, 10, 8]), '#5a4028', R=9)
    # heads: long, bowed away from each other, sacking half over the face
    for k, (nx, ny) in ((-1, (690, 226)), (1, (842, 226))):
        X = lambda d: nx + k * d
        s.part(tube([(X(-14), ny + 14), (X(18), ny - 26), (X(34), ny - 48)], [27, 20, 17]), skin, R=18, tex=.2)
        s.part(shape([(X(14), ny - 72), (X(30), ny - 100), (X(58), ny - 104), (X(82), ny - 82), (X(92), ny - 54), (X(102), ny - 36, 1),
                      (X(88), ny - 28), (X(90), ny - 12, 1), (X(68), ny - 8), (X(40), ny - 26), (X(20), ny - 42)]), skin, R=26, tex=.25)
        s.part(shape([(X(4), ny - 58), (X(20), ny - 104), (X(52), ny - 116), (X(80), ny - 94), (X(88), ny - 70, 1), (X(62), ny - 74), (X(44), ny - 58),
                      (X(36), ny - 22, 1), (X(20), ny - 32, 1), (X(8), ny - 14, 1)]), '#3a2c26', R=16, fold=(60 * k, 18, .8))
        # matted hair, and a crown of driven stakes
        rr = s.rng
        s.strokes([(X(rr.uniform(6, 46)), ny - rr.uniform(66, 108)) for _ in range(90)], 90 + k * 16, 92, 3., 10, .25, .55, '#2a1d1f', .8)
        for j, (d, L, lean) in enumerate(((12, 40, -20), (28, 56, -8), (46, 62, 2), (63, 48, 12))):
            s.part(shape([(X(d - 5), ny - 100, 1), (X(d + lean), ny - 112 - L * .7, 1), (X(d + 6), ny - 102, 1)]), '#6a5a4a', R=4, tex=.05, metal=.5)
        s.eyes([(X(76), ny - 62)], '#c06cff', 3.6)
    # the pole: long beam with a hooked iron cage
    top, bot = np.array([560, 40.]), np.array([500, 626.])
    s.part(tube([bot, (bot + top) / 2 + [3, 0], top], [7.5, 7, 6]), '#4b3423', R=7, tex=.2, feet=ft)
    s.part(shape([(551, 74, 1), (528, 52), (530, 18), (566, -2), (604, 14), (616, 62, 1), (590, 34), (564, 24), (548, 40), (556, 60), (570, 74, 1)]), '#3f3a3c', R=8, metal=.7, edge=.6)
    for t in (.12, .2, .28):
        p = top + (bot - top) * t
        s.part(tube([p + [-9, -2], p + [9, 3]], [5, 5]), '#4d4442', R=5, metal=.7)
    s.strokes([(550 + i * 1.2, 78 + i * 3) for i in range(16)], 96, 44, 3, 10, .3, .4, '#2c1f22', .6)
    # front arms
    s.part([tube([(652, 256), (604, 312), (562, 356)], [40, 39, 27, 23]), tube([(562, 354), (546, 300), (542, 226)], [23, 27, 19, 12])], skin, R=26, tex=.2)
    s.part([oval(543, 212, 15, 19)] + [tube([(556 + i * .5, 196 + i * 9), (542, 192 + i * 9), (528, 199 + i * 9)], [6, 6, 4]) for i in range(4)], skin, R=9, tex=.15)
    s.part([tube([(882, 256), (944, 300), (990, 316)], [42, 40, 29, 26]), tube([(990, 314), (1014, 250), (1024, 186)], [26, 30, 20, 13])], skin, R=28, tex=.2)
    s.part([shape([(1002, 188), (1000, 158), (1020, 142), (1046, 150), (1052, 178), (1034, 200)])] + [tube(p, [10, 8, 7, 1.5]) for p in (
        [(1006, 166), (978, 140), (966, 108), (974, 84)], [(1014, 150), (1004, 108), (1008, 74), (1026, 54)],
        [(1030, 148), (1038, 106), (1054, 76), (1078, 66)], [(1044, 156), (1070, 128), (1096, 114), (1118, 120)],
        [(1046, 180), (1076, 182), (1094, 172), (1104, 156)])], skin, R=12, tex=.2)
    for x, y, q in ((906, 232, 20), (886, 212, 14), (930, 254, 13), (640, 226, 13), (1002, 262, 11), (846, 340, 13), (866, 366, 9)):
        s.part(oval(x, y, q, q), '#6c3c86', R=q, tex=.15, metal=.6)
        s.light(x, y, q * .7, '#a04cff', .22, False)
    s.fog(620, 36, '#7a3a22', .7, 130, off=2)
    s.sparks(260, '#ff9a4a', (330, 20, 1190, 640), (.5, 2.2), (.15, -1), 5, 1., 16)
    s.sparks(30, '#b46cff', (520, 480, 1040, 640), (.8, 2.4), (0, -1), 2, .8)
    return s.finish(contrast=1.15)


def tentacle(s, pts, w, col, sucker, side=1, **kw):
    """A tapering arm with two rows' worth of suckers along one side."""
    t = tube(pts, [w, w * .84, w * .62, w * .4, w * .22, w * .07], 18)
    s.part(t, col, R=w * .9, tex=.14, metal=.45, **kw)
    P = t[1]
    d = np.gradient(P[:, :2], axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None]
    run = 0
    for i in range(6, len(P) - 4):
        run += np.linalg.norm(P[i, :2] - P[i - 1, :2])
        r = P[i, 2]
        if run > r * .95 and r > 3.5:
            run = 0
            q = P[i, :2] + np.array([-d[i, 1], d[i, 0]]) * r * .62 * side
            s.part(oval(*q, r * .36, r * .30, math.degrees(math.atan2(d[i, 1], d[i, 0]))), sucker, R=r * .25, tex=.02, shadow=.3, **kw)


def darak():
    """Armoured raider on a sewer platform; one arm has burst into tentacles."""
    s = Scene(33, '#9fe6d2', side=-1, fill='#5a4030')
    s.ramp([(0, '#0c1516'), (300, '#16292a'), (520, '#1b3230'), (675, '#0a1112')])
    # tunnel wall of old brick, a round mouth full of light
    n = noise(XX, YY, 60, 1.4, off=1)
    rows = np.floor(YY / 26)
    brick = np.minimum(np.abs((YY / 26) % 1 - .5) * -2 + 1, np.abs(((XX + 30 * (rows % 2)) / 60) % 1 - .5) * -5 + 2.5)
    s.img *= (1 + .16 * n + .35 * (smooth(.02, .14, brick) - .8))[..., None]
    for k, (col, w) in enumerate((('#0d1718', 306), ('#1d3433', 292), ('#0e1a1a', 262))):
        s.flat(arch(720, 640, w, 330 - w, 330), col, 1, .8, rough=3, seed=k)
    for i in range(23):                                               # ring stones
        a = math.pi * (1 + i / 22)
        s.flat(tube([(720 + 264 * math.cos(a), 330 + 264 * math.sin(a)), (720 + 292 * math.cos(a), 330 + 292 * math.sin(a))], [2, 2]), '#0a1213', .9, .6)
    hole = blur(s._mask(arch(720, 640, 252, 78, 330), (0, 0, PW, PH)), 2)
    keep = s.img.copy()
    s.ramp([(60, '#2c5a55'), (300, '#5fa796'), (480, '#6fb09a'), (600, '#26433f')])
    s.glow(640, 280, 170, '#d8ffe8', .75)
    s.clouds('#2b5350', .6, 120, 1.8, off=4)
    for i, w in enumerate((175, 118, 72)):                            # the tunnel going back
        s.flat(arch(662, 640, w, 300 - w * .9, 300), '#9fdcc6', .22, 2)
    s.rays(640, 230, '#e2fff0', .4, 420, 9, -.2, math.pi + .2)
    s.img = keep * (1 - hole[..., None]) + s.img * hole[..., None]
    for x, w in ((330, 30), (1088, 44)):                              # falling water
        f = noise(XX, YY, 7, 14, 90, x)
        m = np.exp(-(np.abs(XX - x) / w) ** 6) * smooth(200, 230, YY)
        s.tint(m * (.35 + .5 * np.clip(f + .3, 0, 1)), '#7fc3b2', .75)
        s.flat(shape([(x - w - 14, 172, 1), (x + w + 14, 172, 1), (x + w + 8, 214, 1), (x - w - 8, 214, 1)]), '#0b1314', 1, .8)
        s.fog(600, 40, '#8fcdbc', .5, 80, x=x, w=90)
    s.flat(poly((-10, 585), (1210, 585), (1210, 690), (-10, 690)), '#0e1c1c', 1, 1)
    f = noise(XX, YY * 3, 60, 6, 0, 3)                                # wet floor
    s.tint(smooth(.15, .9, f) * smooth(585, 610, YY) * np.exp(-((XX - 660) / 260) ** 2), '#7cc4b0', .65)
    s.set_haze(50)
    s.part(oval(752, 640, 330, 44), '#26302e', R=16, tex=.2, edge=.7, rim=.6, shadow=0)
    s.part(oval(752, 624, 312, 36), '#2f3a37', R=8, tex=.25, edge=.6, rim=.5)
    s.fig *= 0
    ft = (540, 640, .2)
    steel, leather, cloth, flesh, pad = '#3a4648', '#3d2c20', '#4a231d', '#4b3850', '#8a6a78'
    # torn half-cape behind
    s.part(shape([(655, 212, 1), (770, 200), (850, 230, 1), (872, 380), (900, 520, 1)] + tatter((894, 530), (640, 560), 9, 56, 3, -.1) + [(636, 420)]),
           cloth, R=50, fold=(88, 34, 1.), feet=ft, fray=3)
    # tentacles that pass behind the body
    tentacle(s, [(846, 270), (905, 205), (948, 130), (925, 62), (872, 66), (872, 104), (898, 104)], 31, flesh, pad)
    tentacle(s, [(846, 300), (905, 372), (962, 452), (948, 540), (1000, 590), (1052, 566), (1042, 536)], 29, flesh, pad, -1, feet=ft)
    # legs in plate
    for x, y in (((800, 415), None), ((718, 415), None)):
        k = 1 if x[0] > 760 else -1
        X = lambda d, x0=x[0]: x0 + k * d
        s.part(tube([(x[0], 405), (X(34), 480), (X(38), 520), (X(56), 604)], [42, 42, 28, 30, 24, 17]), '#2c2f2e', R=30, feet=ft)
        s.part(shape([(X(-22), 420, 1), (X(20), 408), (X(62), 440, 1), (X(68), 492, 1), (X(34), 500), (X(0), 484, 1)]), steel, R=16, tex=.08, metal=.5, edge=.8, feet=ft)
        s.part(shape([(X(6), 498), (X(36), 484), (X(66), 498), (X(74), 520, 1), (X(40), 536), (X(10), 522, 1)]), steel, R=11, tex=.08, metal=.7, edge=.9, feet=ft)
        s.part(shape([(X(12), 528, 1), (X(40), 538), (X(70), 526, 1), (X(80), 596, 1), (X(36), 602, 1)]), steel, R=16, tex=.08, metal=.5, edge=.8, feet=ft)
        s.part(shape([(X(30), 594, 1), (X(80), 588, 1), (X(112), 612), (X(118), 624, 1), (X(26), 625, 1)]), steel, R=9, tex=.08, metal=.5, edge=.7, feet=ft)
    # trunk
    s.part(shape([(652, 236), (700, 206), (790, 204), (842, 232), (846, 300), (826, 370), (832, 420, 1), (690, 420, 1), (690, 370), (664, 300)]), leather, R=44)
    s.part(shape([(664, 244, 1), (704, 220), (752, 232), (800, 220), (838, 242, 1), (836, 304), (806, 348), (752, 366, 1), (698, 350), (668, 304)]),
           steel, R=34, tex=.08, metal=.6, edge=1.)
    s.part(tube([(752, 236), (750, 300), (752, 364)], [2.5, 3.5, 2]), '#6d7c78', R=3, tex=.02)
    for i in range(3):                                                # belly lames
        y = 356 + i * 17
        s.part(shape([(692 - i * 3, y, 1), (752, y + 16), (816 + i * 3, y, 1), (820 + i * 3, y + 16, 1), (752, y + 34), (688 - i * 3, y + 16, 1)]), steel, R=7, tex=.06, metal=.5, edge=.8)
    s.part(shape([(722, 410, 1), (752, 418), (786, 410, 1), (800, 500)] + tatter((800, 520), (712, 528), 5, 42, 9) + [(714, 470)]), cloth, R=22, fold=(90, 22, 1.), feet=ft)
    s.part(tube([(684, 408), (752, 424), (824, 408)], [9, 11, 9]), leather, R=8)
    s.part(shape([(738, 410, 1), (766, 410, 1), (770, 426), (752, 440, 1), (734, 426)]), '#8a7340', R=6, metal=.8, edge=.8)
    s.part(tube([(684, 232), (746, 310), (824, 392)], [7, 8, 7]), leather, R=6)
    # sword arm, blade low and forward
    a, b = np.array([568, 424.]), np.array([372, 520.])
    u = (b - a) / np.linalg.norm(b - a)
    v = np.array([-u[1], u[0]])
    at = lambda t, o: tuple(a + u * t + v * o) + (1,)
    s.part(tube([(668, 252), (630, 316), (608, 356)], [35, 36, 29, 25]), leather, R=28)
    s.part(tube([a - u * 46, a + u * 4], [6, 6]), leather, R=6)
    s.part(oval(*(a - u * 50), 9, 9), '#8a7340', R=7, metal=.8)
    s.part(shape([at(4, -11), at(150, -15), at(182, -17), at(222, 3), at(180, 10), at(4, 11)]), '#55645f', R=8, tex=.05, metal=.8, edge=1.1)
    s.part(tube([a + u * 8, a + u * 170], [3, 1.5]), '#1b2424', R=3, tex=0, rim=.4)
    s.part(shape([at(-3, -40), at(5, -16), at(-1, 0), at(5, 16), at(-3, 40), at(9, 34), at(14, 0), at(9, -34)]), '#8a7340', R=6, tex=.05, metal=.8, edge=.6)
    s.part(tube([(610, 352), (596, 396), (572, 422)], [26, 27, 19, 15]), leather, R=20)
    s.part(shape([(584, 344, 1), (636, 352, 1), (626, 396), (592, 430, 1), (562, 408, 1), (574, 380)]), steel, R=14, tex=.07, metal=.6, edge=.9)
    s.part([oval(568, 424, 17, 16)] + [tube([(578 - i * 8, 410 + i * 4), (574 - i * 8, 426 + i * 4), (582 - i * 7, 438 + i * 3)], [6, 6, 5]) for i in range(4)], steel, R=8, tex=.06, metal=.5, edge=.3)
    for i, (dx, dy) in enumerate(((0, 0), (-10, 26), (-18, 50))):
        s.part(shape([(622 + dx, 262 + dy, 1), (638 + dx * .8, 226 + dy), (682 + dx, 214 + dy), (714 + dx * 1.3, 238 + dy, 1), (702 + dx, 272 + dy, 1), (660 + dx, 262 + dy)]),
               steel, R=14, tex=.07, metal=.7, edge=1.)
    s.part(shape([(628, 246, 1), (604, 214), (612, 170, 1), (630, 200), (652, 222, 1)]), '#8c8468', R=8, metal=.4)
    # the burst shoulder and near tentacles
    s.part(shape([(806, 214), (850, 212), (884, 246), (888, 292), (858, 326), (818, 316), (796, 266)]), flesh, R=34, tex=.35, metal=.4)
    tentacle(s, [(856, 262), (950, 226), (1040, 196), (1112, 130), (1092, 76), (1046, 84), (1052, 118)], 33, flesh, pad)
    tentacle(s, [(860, 296), (960, 330), (1052, 318), (1132, 356), (1128, 420), (1080, 418), (1088, 388)], 31, flesh, pad, -1)
    for i, (x, y, q) in enumerate(((826, 236, 13), (846, 256, 9), (828, 268, 8), (866, 238, 7))):
        s.part(oval(x, y, q, q), '#7f5a74', R=q, metal=.7, tex=.05)
    s.part(shape([(792, 212, 1), (826, 200), (846, 214, 1), (822, 232, 1), (812, 262, 1), (800, 246)]), steel, R=8, metal=.6, edge=.9)
    # fur collar, helm with swept horns
    col = shape([(686, 226), (706, 196), (752, 186), (800, 194), (822, 222), (790, 244), (750, 252), (712, 244)])
    s.part(col, '#33291f', R=18, tex=.3)
    s.strokes(s.scatter(col, 420, 18), 95, 26, 2.2, 38, .4, .55)
    for k in (-1, 1):
        s.part(shape([(748 + k * 30, 134, 1), (748 + k * 62, 118), (748 + k * 84, 84), (748 + k * 82, 44, 1), (748 + k * 66, 78), (748 + k * 26, 104, 1)]), '#8c8468', R=9, tex=.1, metal=.4)
    s.part(shape([(708, 160), (716, 118), (746, 98), (780, 116), (790, 160), (786, 200, 1), (766, 222), (744, 236, 1), (724, 220), (710, 200, 1)]),
           steel, R=26, tex=.08, metal=.7, edge=.9)
    s.part(shape([(738, 96, 1), (744, 78), (756, 96, 1), (752, 170, 1), (744, 236, 1), (736, 170, 1)]), '#64726d', R=5, tex=.04, metal=.7, edge=.7)
    s.part([shape([(710, 160, 1), (736, 172, 1), (735, 182, 1), (711, 175, 1)]), shape([(788, 160, 1), (754, 172, 1), (755, 182, 1), (787, 175, 1)])], '#050707', R=3, rim=0, fill=0)
    for i in range(4):
        s.part([tube([(722 + i * 3, 194 + i * 8), (731 + i, 198 + i * 8)], [1.6, 1.6]), tube([(772 - i * 3, 194 + i * 8), (760 - i, 198 + i * 8)], [1.6, 1.6])], '#050707', R=2, rim=0, fill=0)
    s.eyes([(725, 173), (769, 173)], '#ffb04a', 3)
    s.fog(628, 24, '#5e9c8c', .5, 120, off=2)
    s.light(1140, 262, 7, '#ff9a4a', .9)                               # a lamp on the wall
    s.sparks(110, '#c9fff0', (380, 60, 1150, 620), (.5, 1.5), (.1, 1), 6, .5, 10)
    return s.finish(contrast=1.12)


def huntress():
    """A gaunt woman-beast with arms far too long, prowling a wrecked river camp by moonlight."""
    s = Scene(44, '#8fb0d4', side=-1, fill='#6a4636')
    s.ramp([(0, '#101a28'), (220, '#28405a'), (430, '#5b7488'), (560, '#3a5060'), (675, '#0c1318')])
    s.glow(520, 200, 260, '#7fa6c8', .5)
    d = np.hypot(XX - 520, YY - 190)
    s.tint(1 - smooth(92, 95, d), '#f4fbff', 1)
    s.glow(520, 190, 140, '#9cc4e8', .45)
    s.tint((1 - smooth(92, 95, d)) * smooth(.1, .9, noise(XX, YY, 50, off=2)), '#a9bccb', .6)
    s.clouds('#8ea6ba', .5, 170, 3., off=6, y=(20, 480))
    s.clouds('#1a2839', .75, 160, 3., off=1, y=(-120, 230))
    r = np.random.default_rng(3)
    for lay, (col, amt, y0) in enumerate((('#5d7689', .7, 480), ('#334a5c', .85, 505))):   # far pines
        for i in range(42):
            x, h = r.uniform(-20, 1220), r.uniform(60, 130) * (1 + lay * .4)
            pts = [(x, y0 - h, 1)]
            for j in range(1, 6):
                pts += [(x + h * .05 * j, y0 - h + h * j / 5, 1), (x + h * .025 * j, y0 - h + h * j / 5, 1)]
            pts += [(2 * x - q[0], q[1], 1) for q in pts[:0:-1]]
            s.flat(shape(pts, 2), col, amt, 1.5 - lay * .5)
    s.fog(500, 40, '#9db3c2', .6, 150)
    # river with a moon path
    s.flat(poly((-10, 515), (1210, 508), (1210, 690), (-10, 690)), '#22343f', .95, 1.5)
    f = noise(XX, YY * 4, 46, 7, 0, 3)
    s.tint(smooth(.0, .7, f) * smooth(512, 530, YY) * np.exp(-((XX - 540) / (70 + (YY - 500) * .9)) ** 2), '#d6e6ee', .85)
    # the wrecked camp: slumped tents, a wheel, a rack, broken stakes
    camp = '#16212a'
    s.flat([shape([(935, 580, 1), (1010, 392, 1), (1026, 372, 1), (1034, 396, 1), (1080, 440), (1150, 470), (1235, 575, 1)]),
            tube([(1000, 420), (1045, 322)], [4, 3]), tube([(1046, 420), (1008, 330)], [4, 3])], camp, .93, 1., rough=3)
    s.flat(shape([(1034, 575, 1), (1044, 460), (1056, 440, 1), (1080, 575, 1)]), '#3d5566', .6, 2)
    s.flat([shape([(196, 575, 1), (262, 452, 1), (276, 446, 1), (330, 520), (372, 575, 1)]), tube([(256, 470), (286, 408)], [3, 2]), tube([(280, 466), (246, 420)], [3, 2])], camp, .85, 1.2, rough=3)
    rim_ = [(1148 + 44 * math.cos(a), 556 + 44 * math.sin(a)) for a in np.linspace(0, 6.4, 30)]
    s.flat([tube(rim_, [4, 4], 3)] + [tube([(1148, 556), (1148 + 44 * math.cos(a), 556 + 44 * math.sin(a))], [3, 3]) for a in np.arange(.3, 6.2, .9)], '#0f181f', .95, .7)
    for x, h, l in ((428, 90, 26), (458, 60, -14), (980, 120, -30), (120, 100, 20), (60, 70, -18)):
        s.flat(poly((x - 5, 600), (x + l - 3, 600 - h), (x + l + 2, 592 - h), (x + 6, 600)), camp, .92, .7)
    s.flat(tube([(412, 540), (470, 530)], [3, 3]), camp, .9, .7)
    ground(s, 592, '#121b20', .96, 8, 12)
    s.set_haze(45)
    ft = (520, 625, .28)
    skin, dark, rag, hair = '#454a52', '#2a3039', '#3a3234', '#241f24'
    clawc = '#c8c4b4'

    def hand(x, y, tips, col, w=6.5, **kw):
        s.part([oval(x, y, w * 2., w * 1.8)] + [tube(p, [w, w * .95, w * .7, w * .5, .6]) for p in tips], col, R=w, tex=.1, **kw)
        for p in tips:
            s.part(tube([p[-2], ((p[-2][0] + p[-1][0]) / 2 - 2, (p[-2][1] + p[-1][1]) / 2), p[-1]], [w * .62, w * .5, .5]), clawc, R=4, tex=.03, metal=.6, **kw)

    # far leg and far (raised) arm
    s.part(tube([(890, 405), (950, 482), (1000, 540), (962, 608)], [40, 38, 22, 21, 12, 10]), dark, R=26, feet=ft)
    s.part(shape([(952, 596), (912, 612), (890, 625, 1), (984, 625, 1), (980, 604)]), dark, R=9, feet=ft)
    s.part([tube([(738, 258), (704, 176), (664, 104)], [26, 26, 17, 13]), tube([(664, 106), (590, 84), (512, 122)], [13, 18, 13, 8])], dark, R=18)
    hand(502, 130, [[(505, 124), (470, 112), (440, 128), (420, 164)], [(500, 128), (460, 138), (436, 164), (428, 202)],
                    [(502, 134), (474, 162), (458, 194), (460, 230)], [(506, 138), (496, 168), (490, 196), (498, 224)], [(510, 126), (520, 150), (532, 168), (530, 192)]], dark)
    # body: high shoulders, hollow belly
    body = shape([(700, 258), (716, 222), (756, 202), (816, 214), (872, 262), (914, 332), (936, 398), (928, 446), (888, 462), (848, 424),
                  (812, 372), (780, 366), (736, 364), (704, 324)])
    s.part(body, skin, R=52, tex=.18)
    for i in range(6):                                                # ribs
        x = 722 + i * 17
        s.part(tube([(x + 26, 262 + i * 12), (x + 8, 312 + i * 9), (x + 14, 350 + i * 5)], [3.2, 4, 2]), skin, R=4, tex=.03, shadow=.5, rim=.7)
    for i in range(12):                                               # knuckles of the spine
        t = i / 11
        P = line([(738, 206), (806, 212), (872, 262), (916, 336), (938, 410)], 11)
        x, y = P[int(t * (len(P) - 1))]
        s.part(shape([(x - 9, y + 5, 1), (x + 3 + t * 6, y - 13 + t * 5, 1), (x + 9, y + 7, 1)]), skin, R=5, tex=.05)
    # rags at the hips
    s.part(shape([(846, 380, 1), (900, 372), (944, 400, 1), (962, 470)] + tatter((960, 486), (838, 470), 7, 84, 14, .15) + [(836, 430)]), rag, R=26, fold=(80, 22, 1.), feet=ft, fray=2)
    # near leg
    s.part([tube([(892, 418), (840, 484), (832, 510)], [46, 45, 31, 21]), tube([(832, 504), (870, 546), (902, 566)], [22, 22, 14, 10]),
            tube([(902, 565), (880, 592), (856, 612)], [11, 10, 11])], skin, R=30, tex=.16, feet=ft)
    s.part([shape([(872, 600), (836, 608), (806, 624, 1), (884, 625, 1)])], skin, R=9, tex=.1, feet=ft)
    # mane down the back
    P = line([(716, 214), (770, 200), (838, 226), (890, 286)], 14)
    s.strokes([tuple(p + s.rng.normal(0, 6, 2)) for p in P for _ in range(8)], 62, 62, 3.2, 22, .45, .5, hair, .75)
    # near arm, planted
    s.part([tube([(752, 266), (742, 340), (706, 412)], [37, 34, 24, 17]), tube([(706, 408), (650, 482), (606, 566)], [17, 23, 17, 9])], skin, R=26, tex=.18, feet=ft)
    hand(600, 576, [[(598, 572), (560, 580), (530, 598), (512, 624)], [(596, 578), (566, 594), (548, 608), (540, 630)], [(600, 584), (586, 602), (578, 614), (576, 634)],
                    [(606, 582), (612, 602), (616, 614), (610, 634)]], skin, 7)
    s.part(tube([(700, 252), (674, 262), (660, 262)], [32, 24, 22]), skin, R=20, tex=.15)
    # head: skull-thin, jaw open
    s.part(shape([(646, 284, 1), (622, 300), (606, 314, 1), (622, 326), (652, 318), (676, 292, 1)]), skin, R=9, tex=.1)
    s.part(shape([(684, 232), (668, 212), (640, 210), (618, 228), (608, 250), (592, 272), (596, 284, 1), (620, 286), (646, 290), (672, 288), (688, 264)]), skin, R=20, tex=.15)
    s.part(shape([(628, 246), (642, 240), (650, 250), (640, 260), (626, 258)]), '#07090c', R=3, rim=0, fill=0)
    for i in range(6):
        s.part(shape([(601 + i * 8, 283, 1), (604 + i * 8, 296 - (i % 2) * 4, 1), (608 + i * 8, 284, 1)]), clawc, R=2, tex=0, shadow=0)
        if i < 5:
            s.part(shape([(614 + i * 8, 312 - i * 2, 1), (616 + i * 8, 300 - i * 2, 1), (621 + i * 8, 310 - i * 2, 1)]), clawc, R=2, tex=0, shadow=0)
    s.eyes([(637, 251)], '#ffd27a', 3.6)
    # hair: long wet ropes from the crown
    roots = [(s.rng.uniform(656, 712), s.rng.uniform(206, 236)) for _ in range(150)]
    s.strokes(roots, [104 - (x - 656) * .7 for x, _ in roots], 128, 3., 9, .22, .6, hair, .85, .02)
    s.strokes(roots[:40], 40, 80, 2.6, 20, .4, .6, hair, .85, .03)
    # what is left of the fire
    s.light(1052, 606, 9, '#ff8a3c', .8)
    s.sparks(40, '#ff9a4a', (1020, 480, 1090, 606), (.6, 1.8), (.2, -1), 4, 1.)
    s.fog(622, 28, '#7e97a8', .55, 130, off=2)
    s.sparks(90, '#cfe2f2', (380, 60, 1180, 620), (.4, 1.4), (.5, .3), 2, .5, 8)
    return s.finish(contrast=1.12)


def leaves(s, x, y, rx, ry, n, col, amt=1., size=9):
    """A clump of small leaf dabs."""
    r = s.rng
    for _ in range(n):
        a, q = r.uniform(0, 2 * math.pi), r.random() ** .5
        px, py, t, L = x + rx * q * math.cos(a), y + ry * q * math.sin(a), r.uniform(0, 3.14), size * r.uniform(.5, 1.3)
        d, e = np.array([math.cos(t), math.sin(t)]) * L, np.array([-math.sin(t), math.cos(t)]) * L * .42
        P = np.array([[px, py] - d, [px, py] + e, [px, py] + d, [px, py] - e]) * S
        k = c(col) * r.uniform(.6, 1.35)
        cv2.fillConvexPoly(s.img, np.round(P).astype(np.int32), [float(v) for v in k])


def caretaker():
    """A tall robed keeper with a ringed staff, and the boar he tends, in a temple in the treetops."""
    s = Scene(55, '#ffdc8a', side=-1, fill='#3f6a86')
    s.ramp([(0, '#3a3a20'), (240, '#94783a'), (430, '#b08c4c'), (675, '#2a2f20')])
    s.glow(470, 210, 260, '#ffdf8a', .6)
    night = smooth(760, 1130, XX + .15 * YY)                          # day on one side, night on the other
    s.img = s.img * (1 - .8 * night[..., None]) + c('#1c3a52') * (.8 * night)[..., None]
    s.glow(872, 112, 130, '#7fc0e0', .5)
    s.clouds('#c9b765', .4, 180, 2.4, off=5)
    d1, d2 = np.hypot(XX - 455, YY - 190), np.hypot(XX - 872, YY - 112)
    s.glow(455, 190, 105, '#ffe08a', .7)
    s.tint(1 - smooth(68, 74, d1), '#fff6cc', 1)
    s.img[d1 < 70] *= 1.5
    s.tint((1 - smooth(74, 77, d2)) * smooth(60, 64, np.hypot(XX - 900, YY - 98)), '#cfeaf5', .95)
    s.rays(455, 190, '#ffe9a0', .4, 620, 10, -.2, 2.9)
    # stone ring and columns, grown over by the canopy
    far = '#6e7340'
    ring = lambda x, y, r, w: tube([(x + r * math.cos(a), y + r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 40)], [w, w], 3)
    s.flat([ring(720, 270, 236, 11), ring(720, 270, 208, 3)], '#5c6540', .75, 1.2, rough=2)
    for i in range(24):
        a = i * math.pi / 12
        s.flat(tube([(720 + 214 * math.cos(a), 270 + 214 * math.sin(a)), (720 + 228 * math.cos(a), 270 + 228 * math.sin(a))], [2.5, 2.5]), '#5c6540', .75, 1)
    for x, w, amt, col in ((300, 17, .7, far), (1130, 20, .8, '#23404a'), (222, 22, .85, '#4a5430'), (1190, 24, .95, '#152a33')):
        s.flat([poly((x - w, 600), (x - w * .8, 130), (x + w * .8, 130), (x + w, 600)), poly((x - w * 1.6, 132), (x - w * 1.3, 108), (x + w * 1.3, 108), (x + w * 1.6, 132)),
                poly((x - w * 1.6, 602), (x - w * 1.3, 570), (x + w * 1.3, 570), (x + w * 1.6, 602))], col, amt, 1.2, rough=2, seed=x)
    for x, y, rx, ry, n, col in ((120, 40, 260, 70, 2600, '#454c26'), (640, -10, 340, 50, 2400, '#585a2c'), (1080, 20, 260, 70, 2600, '#1c3a36')):
        leaves(s, x, y, rx, ry, n, col, size=7)
    s.fog(545, 60, '#c9a868', .5, 150, x=520, w=420)
    # the floor: a huge bough
    s.flat(shape([(-60, 606, 1), (180, 592), (420, 600), (700, 594), (960, 602), (1260, 588, 1), (1260, 720, 1), (-60, 720, 1)]), '#2b3320', .95, 1, rough=4)
    # near trunk and branches framing the left
    s.flat([tube([(20, 700), (36, 420), (10, 200), (60, -40)], [92, 58, 52, 70]), tube([(30, 250), (130, 150), (250, 96), (380, 74)], [30, 20, 12, 3]),
            tube([(180, 120), (240, 60), (260, 0)], [9, 6, 3])], '#161e14', 1, .8, rough=5)
    leaves(s, 40, 20, 300, 66, 2600, '#141c10', size=8)
    leaves(s, 330, 72, 90, 26, 420, '#141c10', size=7)
    s.set_haze(50)
    ft = (520, 620, .4)
    # ------ the Tusk
    s.place(1., 800, 600, -52, 0)
    hide, bristle, tusk = '#3d3022', '#241b14', '#d8cfae'
    s.part(tube([(764, 470), (744, 540), (752, 606)], [38, 25, 19, 22]), '#2a221a', R=22, feet=ft, fog=.12)
    s.part(tube([(880, 450), (866, 530), (846, 606)], [46, 28, 18, 20]), '#2a221a', R=24, feet=ft, fog=.12)
    boar = shape([(482, 446), (488, 418), (530, 384), (572, 334), (612, 286), (664, 226), (724, 194), (800, 202), (880, 226), (956, 262), (1000, 322), (1010, 400),
                  (986, 470), (920, 498), (840, 508), (760, 520), (690, 524), (640, 508), (596, 504), (556, 498), (520, 488), (494, 474)])
    s.part(tube([(604, 330), (596, 276), (616, 240)], [15, 17, 11, 1]), '#2a221a', R=12)
    s.part(boar, hide, R=96, tex=.22)
    s.part(tube([(930, 420), (922, 500), (948, 542), (926, 606)], [66, 58, 30, 22, 19, 22]), hide, R=44, tex=.2, feet=ft)
    s.part(tube([(690, 450), (672, 520), (684, 560), (668, 604)], [58, 46, 29, 25, 20, 23]), hide, R=36, tex=.2, feet=ft)
    for x in (668, 926):
        s.part([shape([(x - 26, 596, 1), (x - 2, 592, 1), (x - 4, 625, 1), (x - 34, 625, 1)]), shape([(x + 1, 592, 1), (x + 22, 596, 1), (x + 26, 625, 1), (x, 625, 1)])], '#15120e', R=8, metal=.5, feet=ft)
    # coat: short all over, a tall crest along the spine
    body = s.scatter(boar, 2400)
    body = body[body[:, 0] > 575]
    s.strokes(body, 24 + (body[:, 1] - 300) * .12, 26, 2., 16, .3, .5)
    crest = line([(596, 300), (640, 250), (700, 200), (770, 194), (850, 214)], 26)
    s.strokes([(p[0] + s.rng.normal(0, 5), p[1] + s.rng.uniform(-4, 30)) for p in crest for _ in range(9)], -38, 56, 3., 14, .35, .5, bristle, .75)
    # face
    s.part(shape([(476, 432), (490, 414), (510, 424), (516, 456), (506, 482), (484, 478), (474, 456)]), '#54402f', R=10, tex=.15, metal=.4)
    s.part([oval(486, 438, 3.4, 6, 10), oval(488, 462, 3.4, 6, -8)], '#0a0806', R=2, rim=0, fill=0)
    s.part(tube([(520, 484), (560, 492), (606, 478)], [1.5, 3, 1]), '#0a0806', R=2, rim=0, fill=0)
    s.part(shape([(568, 374), (584, 364), (600, 370), (596, 381), (580, 384)]), '#2a1f16', R=8)
    s.part(tube([(552, 486), (512, 476), (478, 430), (470, 372), (490, 330)], [16, 15, 12, 7, 1]), tusk, R=11, tex=.12, metal=.5)
    s.part(tube([(590, 490), (560, 482), (532, 446), (528, 402), (544, 368)], [15, 14, 11, 7, 1]), tusk, R=10, tex=.12, metal=.5)
    s.part(shape([(640, 330, 1), (622, 280), (642, 232, 1), (672, 276), (678, 330)]), hide, R=14, tex=.2)
    s.eyes([(581, 376)], '#ff8f3a', 3.4)
    # ------ the Caretaker
    s.place(1., 960, 600, 56, 4)
    s.fog(420, 170, '#5d7f78', .30, 160, off=8, x=1010, w=120)
    robe, trim, wood = '#2a2c25', '#9a7c3a', '#4a3524'
    staff = [(1052, 622), (1046, 420), (1054, 230), (1046, 116)]
    s.part(shape([(902, 214), (944, 184), (990, 188), (1016, 222), (1022, 330), (1034, 470), (1056, 575, 1)] + tatter((1056, 582), (864, 586), 10, 34, 4)
                 + [(880, 480), (892, 330)]), robe, R=60, fold=(90, 30, .9), feet=(560, 625, .4))
    s.part(shape([(934, 214, 1), (956, 224), (980, 214, 1), (986, 400), (996, 566, 1), (960, 590, 1), (924, 566, 1), (930, 400)]), '#4b4a34', R=18, fold=(90, 40, .5), feet=(560, 625, .4))
    for x0, x1 in ((934, 924), (980, 996)):
        s.part(tube([(x0, 216), ((x0 + x1) / 2 + (2 if x0 > 950 else -2), 400), (x1, 566)], [3, 3, 3.6]), trim, R=3, tex=.05, metal=.6)
    s.part(tube([(956, 262), (958, 300), (956, 330)], [2, 2, 2]), trim, R=2, metal=.6)
    s.part([oval(956, 346, 15, 15)], trim, R=6, metal=.8, edge=.6)
    # mantle of leaves over the shoulders
    mantle = shape([(884, 250), (908, 204), (950, 186), (998, 196), (1032, 240), (1026, 282), (960, 262), (900, 292)])
    s.part(mantle, '#34401f', R=26, tex=.25)
    s.strokes(s.scatter(mantle, 420), 92, 22, 4.6, 26, .2, .5)
    # near sleeve hanging, far arm to the staff
    s.part(shape([(1000, 226), (1030, 236), (1062, 300), (1072, 336, 1), (1062, 392), (1040, 424, 1), (1018, 380), (1002, 320)]), robe, R=24, fold=(70, 24, .8))
    s.part(shape([(898, 246), (884, 300), (866, 380), (860, 442, 1), (896, 452, 1), (920, 400), (926, 290)]), robe, R=24, fold=(96, 24, .8))
    s.part([tube(p, [6, 5, 1.5]) for p in ([(870, 444), (862, 470), (866, 494)], [(878, 446), (876, 476), (880, 502)], [(886, 446), (890, 472), (892, 494)])], '#6b5c49', R=5, tex=.1)
    s.part(tube(staff, [6, 6.5, 6, 7]), wood, R=6, tex=.2, feet=(580, 625, .3))
    s.part([tube([(1056 + i, 316 + i * 10), (1046, 312 + i * 10), (1036, 318 + i * 10)], [5.5, 6, 4]) for i in range(4)], '#6b5c49', R=6, tex=.1)
    s.part(ring(1046, 78, 40, 5.5), trim, R=5, tex=.05, metal=.9, edge=.6)
    s.part(shape([(1046, 52, 1), (1026, 62), (1020, 82), (1032, 100), (1052, 104, 1), (1040, 90), (1036, 76)]), '#e9dfb4', R=5, metal=.8)
    for a in np.arange(0, 6.28, .785):
        s.part(shape([(1046 + 45 * math.cos(a - .1), 78 + 45 * math.sin(a - .1), 1), (1046 + 60 * math.cos(a), 78 + 60 * math.sin(a), 1), (1046 + 45 * math.cos(a + .1), 78 + 45 * math.sin(a + .1), 1)]), trim, R=3, metal=.6)
    s.light(1052, 78, 12, '#ffe6a0', .7, False)
    # hood, with branching antlers of dry wood
    for k in (-1, 1):
        X = lambda d: 954 + k * d
        s.part([tube([(X(20), 122), (X(38), 92), (X(40), 58), (X(56), 26)], [6, 5, 4, 1]), tube([(X(38), 90), (X(58), 78), (X(66), 60)], [4, 3, .8]), tube([(X(40), 60), (X(28), 40), (X(30), 24)], [3.4, 2.4, .8])], '#6a5a40', R=5, tex=.1)
    s.part(shape([(908, 212), (912, 160), (930, 122), (956, 106, 1), (984, 122), (1000, 162), (1004, 212), (980, 232), (956, 240, 1), (930, 230)]), robe, R=28, fold=(80, 26, .6))
    s.part(shape([(930, 176), (940, 144), (956, 134), (974, 146), (982, 178), (974, 208), (956, 222, 1), (936, 206)]), '#07090a', R=6, rim=0, fill=.15)
    s.strokes([(s.rng.uniform(942, 970), s.rng.uniform(198, 206)) for _ in range(60)], 92, 62, 2.6, 7, .2, .5, '#a69c84', .85)
    s.eyes([(947, 176), (966, 176)], '#ffe28a', 2.8)
    s.place(1., 0, 0)
    s.fog(626, 24, '#8a8a50', .55, 120, off=2)
    s.sparks(170, '#ffe9a0', (330, 60, 1180, 620), (.5, 2.), (.6, .4), 2, .9, 14)
    return s.finish(calm=.78, contrast=1.12, deep=.5)


def bird(x, y, w, a, flap):
    """A small flyer seen far off: two bent wings and a body."""
    ca, sa = math.cos(a) * w, math.sin(a) * w
    f = lambda u, v: (x + u * ca - v * sa, y + u * sa + v * ca, 1)
    return shape([f(-1, -.35 * flap), f(-.55, -.55 * flap), f(-.12, -.10), f(0, -.26), f(.12, -.10), f(.55, -.55 * flap), f(1, -.35 * flap),
                  f(.62, -.22 * flap), f(.5, -.02), f(.3, -.08), f(.16, .12), f(0, .34), f(-.16, .12), f(-.3, -.08), f(-.5, -.02), f(-.62, -.22 * flap)], 2)


def brood():
    """A vast ragged bird-thing spreads its wings over the Mountain Gate while its flock circles."""
    s = Scene(66, '#ffb070', side=-1, fill='#4a4a68', rim_up=-.2)
    s.ramp([(0, '#2b2a3a'), (170, '#6b4a4a'), (330, '#c9834f'), (450, '#e0a562'), (675, '#33262a')])
    s.glow(700, 330, 300, '#ffc27a', .6)
    s.glow(700, 380, 120, '#fff0c0', .85)
    s.clouds('#e8a872', .55, 190, 3.2, off=2, y=(60, 420))
    s.clouds('#3a3040', .75, 170, 2.6, off=7, y=(-160, 220))
    s.rays(700, 400, '#ffd89a', .35, 560, 8, -3.3, .2)
    def range_(y, amp, seed, rough_=.5):
        """A mountain skyline by midpoint displacement, dipping at the pass."""
        r = np.random.default_rng(seed)
        q, k = r.uniform(.35, 1, 9), .3
        while len(q) < 500:
            mid = (q[1:] + q[:-1]) / 2 + r.uniform(-k, k, len(q) - 1)
            z = np.empty(len(q) + len(mid))
            z[::2], z[1::2] = q, mid
            q, k = z, k * rough_
        x = np.linspace(-90, 1310, len(q))
        q = q * (1 - .8 * np.exp(-((x - 760) / 230) ** 2))
        return poly((-90, 720), *zip(x, y - amp * q), (1310, 720))
    s.flat(range_(450, 190, 5), '#b57a5c', .6, 2)
    s.fog(440, 50, '#f0b880', .5, 160)
    s.flat(range_(510, 230, 9), '#5f4348', .85, 1.2)
    s.fog(510, 46, '#d99a6a', .5, 150, off=4)
    # the gate: two towers, a bridge of stone, light pouring through
    stone = '#2c2329'
    for x, h in ((598, 392), (942, 368)):                              # broken-topped towers
        r = np.random.default_rng(x)
        top_ = [(x + 60 - 120 * t, h + r.uniform(-16, 14) - (26 if i in (1, 7) else 0)) for i, t in enumerate(np.linspace(0, 1, 9))]
        s.flat([poly((x - 74, 690), (x - 50, h + 30), (x + 50, h + 30), (x + 74, 690)), poly((x - 60, h + 34), *top_[::-1], (x + 60, h + 34)),
                poly((x - 96, 690), (x - 72, 520), (x - 50, 505), (x - 40, 690)), poly((x + 96, 690), (x + 72, 520), (x + 50, 505), (x + 40, 690))],
               stone, .97, .8, rough=3, seed=x)
        n = noise(XX, YY, 24, 1.6, off=x)
        s.tint(blur(s._mask(poly((x - 48, h + 36), (x - 72, 690), (x - 50, 690), (x - 34, h + 36)), (0, 0, PW, PH)), 6) * smooth(-.6, .8, n), '#c98a5c', .5)
        s.flat([poly((x - 4, 480), (x - 4, 446), (x, 438), (x + 4, 446), (x + 4, 480))], '#ffcf8a', .9, .6)
    span = blur(s._mask(poly((640, 690), (640, 408), (900, 408), (900, 690)), (0, 0, PW, PH)), .6)
    hole = blur(s._mask(arch(770, 700, 92, 470, 560), (0, 0, PW, PH)), .8)
    s.tint(span * (1 - hole), stone, .97)
    s.img += c('#ffc070') * (.55 * hole * smooth(720, 480, YY))[..., None]
    for i in range(13):
        a = math.pi * (1 + i / 12)
        s.flat(tube([(770 + 98 * math.cos(a), 560 + 96 * math.sin(a)), (770 + 116 * math.cos(a), 560 + 114 * math.sin(a))], [1.6, 1.6]), '#6b4a44', .8, .6)
    s.flat([poly((634, 416), (634, 400), (906, 400), (906, 416))], '#5a4040', .95, .6)
    s.tint(blur(hole, 14) * (1 - hole) * span, '#e0a060', .35)
    ground(s, 612, '#1d181e', .97, 12, 6)
    s.set_haze(55)
    dark, plume, skin, claw = '#2a2430', '#322a36', '#4c3338', '#c9b89a'
    ox, oy = 770, 262
    s.place(.89, 770, 420, -20, 10)

    def feather(x, y, ang, L, w, col=plume, bend=0., **kw):
        a, b = math.radians(ang), math.radians(ang + bend)
        m = (x + math.cos(a) * L * .5, y + math.sin(a) * L * .5)
        e = (m[0] + math.cos(b) * L * .5, m[1] + math.sin(b) * L * .5)
        s.part(tube([(x, y), m, e], [w * .5, w, w * 1.05, w * .8, .8]), col, R=w * .8, tex=.05, fray=2.5, shadow=.5, **kw)
        s.part(tube([(x, y), m, (m[0] + (e[0] - m[0]) * .8, m[1] + (e[1] - m[1]) * .8)], [1.6, 1.2, .5]), '#5b4a4c', R=2, tex=0, shadow=0, rim=.6)

    r = np.random.default_rng(12)
    tail = [(90 + (i - 3) * 13, 150 - abs(i - 3) * 14) for i in range(7)]
    for a, L in tail:
        feather(ox + (90 - a) * .3, 330, a, L * 1.0, 13)
    for k in (-1, 1):
        X = lambda d: ox + k * d
        sh, el, wr, tip = (X(48), 214), (X(128), 142), (X(232), 66), (X(318), 44)
        A = lambda deg: deg if k > 0 else 180 - deg
        # flight feathers: long at the hand, shorter toward the body
        bone = line([sh, el, wr, tip], 12)
        jobs = []
        for i in range(19):
            t = i / 18
            p = bone[int(t * (len(bone) - 1))]
            ang = 100 - 102 * t ** 1.15
            L = 150 + 70 * math.sin(t * 2.6) + (16 if i % 2 else -10) + r.uniform(-16, 16)
            jobs.append((p[0], p[1], A(ang), L * (.93 if t > .9 else 1), 13 + 2 * t))
        for j in jobs:
            feather(*j, bend=k * 12)
        for i in range(24):                                            # two rows of shorter cover feathers
            t = i / 23
            p = bone[int(t * (len(bone) - 1))]
            feather(p[0], p[1], A(104 - 88 * t + r.uniform(-6, 6)), r.uniform(62, 84), 10, dark, bend=k * 10)
        for i in range(24):
            t = i / 23
            p = bone[int(t * (len(bone) - 1))]
            feather(p[0], p[1], A(104 - 80 * t + r.uniform(-8, 8)), r.uniform(28, 42), 8, plume, bend=k * 10)
        s.part(tube([sh, el, wr, tip], [30, 20, 15, 12, 8, 3]), skin, R=14, tex=.25)
        s.part(tube([wr, (wr[0] - k * 8, wr[1] - 24), (wr[0] - k * 26, wr[1] - 40)], [8, 6, 1]), claw, R=6, metal=.5)
    # legs gripping the bridge
    for k in (-1, 1):
        X = lambda d: ox + k * d
        s.part(tube([(X(24), 316), (X(50), 352), (X(44), 396)], [30, 26, 13, 9]), dark, R=18, tex=.2)
        s.part([tube([(X(44), 392), (X(44 + d), 398), (X(44 + d * 1.35), 430)], [8, 7, 1]) for d in (-24, -6, 12, 28)], claw, R=6, tex=.1, metal=.4)
    # body: feathered barrel, bare breastbone
    body = shape([(ox - 52, 206), (ox - 20, 186), (ox + 24, 188), (ox + 54, 208), (ox + 60, 260), (ox + 40, 320), (ox, 350, 1), (ox - 40, 322), (ox - 60, 260)])
    s.part(body, dark, R=48, tex=.2)
    s.strokes(s.scatter(body, 520), 90, 30, 4.2, 20, .2, .55)
    for i in range(4):
        s.part([tube([(ox - 2, 232 + i * 18), (ox + q * 22, 240 + i * 18), (ox + q * 34, 230 + i * 18)], [3, 3, 1]) for q in (-1, 1)], skin, R=3, tex=.05)
    # neck and head, stretched forward and left
    s.part(tube([(ox + 4, 216), (ox - 6, 160), (ox - 34, 118), (ox - 44, 92)], [32, 22, 18, 17]), skin, R=18, tex=.35)
    ruff = [(ox + r.uniform(-34, 38), r.uniform(196, 214)) for _ in range(170)]
    s.strokes(ruff, [90 + (ox - x) * 1.3 for x, _ in ruff], 38, 5, 14, .3, .6, '#40353c', .5)
    for i in range(6):
        t = i / 5
        x, y = ox + 18 - 36 * t, 186 - 92 * t
        s.part(shape([(x - 4, y + 8, 1), (x + 24 - t * 4, y - 14, 1), (x + 6, y - 6, 1)]), '#5b4a4c', R=4)
    s.part(shape([(ox - 74, 104, 1), (ox - 104, 118), (ox - 132, 140, 1), (ox - 98, 132), (ox - 58, 116, 1)]), claw, R=7, tex=.1, metal=.5)
    s.part(shape([(ox - 24, 88), (ox - 34, 66), (ox - 60, 58), (ox - 84, 68), (ox - 118, 78), (ox - 150, 100), (ox - 160, 124, 1), (ox - 138, 106), (ox - 104, 102),
                  (ox - 72, 110), (ox - 40, 112)]), '#a8937a', R=17, tex=.18, metal=.4)
    s.part(shape([(ox - 72, 80), (ox - 58, 74), (ox - 50, 84), (ox - 62, 92)]), '#080608', R=3, rim=0, fill=0)
    s.strokes([(ox - 36 + r.uniform(-10, 12), 70 + r.uniform(-8, 14)) for _ in range(26)], -28, 52, 3.4, 16, .3, .5, '#3a2c34', .8)
    s.eyes([(ox - 61, 83)], '#ff5a3a', 3.4)
    s.place(1., 0, 0)
    # the flock, in a wide ring
    for i in range(190):
        a = r.uniform(0, 2 * math.pi)
        rr = 1 + r.normal() * .13
        x, y, near = 740 + 420 * math.cos(a) * rr, 250 + 175 * math.sin(a) * rr, .5 + .5 * math.sin(a)
        if x < 330 and y > 330:
            continue
        w = (4 + 11 * near) * r.uniform(.7, 1.3)
        s.flat(bird(x, y, w, r.normal() * .5, r.uniform(-.4, 1.2)), '#241c26', .55 + .4 * near, .3)
    for x, y, w, a in ((392, 214, 40, .35), (1108, 372, 34, -.4), (470, 356, 26, -.2), (1062, 236, 24, .5)):
        s.flat(bird(x, y, w, a, 1.1), '#1d161f', .97, .3)
    s.fog(622, 34, '#7a5148', .6, 140, off=2)
    s.sparks(110, '#ffc890', (330, 40, 1190, 640), (.5, 1.8), (1, -.3), 3, .8, 12)
    return s.finish(contrast=1.12, deep=.45)


def echo():
    """A ghost in armour on a rearing horse, four violet orbs hanging round him."""
    s = Scene(77, '#b9b4ff', side=-1, fill='#7a3fae', rim_up=-.4)
    s.ramp([(0, '#0f0f1c'), (260, '#262850'), (480, '#39375f'), (675, '#0c0c16')])
    s.glow(690, 250, 260, '#6a6ad0', .6)
    # crucible hall: a rose window behind rows of ribbed columns
    d, ang = np.hypot(XX - 700, YY - 235), np.arctan2(YY - 235, XX - 700)
    spoke = smooth(.05, .1, np.abs(((ang / (2 * math.pi) * 16) % 1) - .5) * 2 * d / 240)
    rings = smooth(3, 5, np.abs(d - 92)) * smooth(3, 5, np.abs(d - 178))
    glass = (1 - smooth(212, 215, d)) * spoke * rings
    s.tint(1 - smooth(226, 230, d), '#1a1a34', .9)
    s.tint(glass, '#9a9ee0', .8)
    s.tint(glass * smooth(-.1, .8, noise(XX, YY, 60, off=3)), '#8a6ae0', .6)
    s.glow(700, 235, 200, '#8a8cff', .18)
    s.rays(700, 200, '#c8c4ff', .5, 640, 9, .1, 3.05)
    for x, w, col, amt in ((430, 26, '#26284a', .92), (985, 26, '#26284a', .92), (300, 40, '#181a33', .97), (1105, 44, '#181a33', .97), (110, 64, '#0d0e1c', 1)):
        s.flat([poly((x - w, 620), (x - w * .8, 150), (x + w * .8, 150), (x + w, 620)),
                tube([(x, 170), (x + w * .8, 60), (x + w * 3.4, -30)], [w * .7, w * .6, w * .5]), tube([(x, 170), (x - w * .8, 60), (x - w * 3.4, -30)], [w * .7, w * .6, w * .5]),
                poly((x - w * 1.5, 172), (x - w, 146), (x + w, 146), (x + w * 1.5, 172)), poly((x - w * 1.5, 640), (x - w * 1.1, 590), (x + w * 1.1, 590), (x + w * 1.5, 640))], col, amt, 1, rough=1.5, seed=x)
        for o in (-.4, .1, .5):
            s.flat(tube([(x + o * w, 180), (x + o * w, 588)], [1, 1]), '#3a3c66', .5, 1)
    s.fog(540, 60, '#6a68a8', .55, 150)
    ground(s, 596, '#15162a', .95, 3, 4)
    f = noise(XX, YY * 4, 50, 7, 0, 3)
    s.tint(smooth(.0, .8, f) * smooth(598, 615, YY) * np.exp(-((XX - 700) / 300) ** 2), '#7d7cc0', .5)
    s.set_haze(45)
    s.place(.93, 800, 606, 22, 14)
    ft = (500, 640, .42)
    coat, coat2, mail, cape, mane = '#34375a', '#22243f', '#4a4f74', '#2a2350', '#4a4e82'
    G = dict(ghost=.96)

    def hoof(x, y, a, col, **kw):
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        q = lambda u, v: (x + u * ca - v * sa, y + u * sa + v * ca, 1)
        s.part(shape([q(-8, -9), q(9, -9), q(13, 11), q(-14, 11)]), col, R=6, tex=.05, metal=.5, **kw)

    # tail and cape stream behind
    s.strokes([(890 + s.rng.uniform(-6, 10), 396 + s.rng.uniform(-10, 16)) for _ in range(150)], 30, 190, 3.6, 9, .5, .5, '#3a3d68', .9)
    s.part(shape([(790, 150, 1), (850, 176), (920, 190), (1000, 170), (1072, 196, 1), (1030, 218), (1064, 250, 1), (1000, 262), (1022, 300, 1), (950, 304), (962, 344, 1),
                  (890, 336), (828, 312), (790, 270)]), cape, R=40, fold=(12, 34, 1.), fray=5)
    # far legs
    s.part(tube([(668, 338), (604, 306), (566, 306)], [32, 25, 15, 14]), coat2, R=18, **G)
    s.part(tube([(566, 304), (548, 344), (532, 376)], [14, 10, 8, 10]), coat2, R=9, **G)
    hoof(526, 388, 35, '#1a1b30')
    s.part(tube([(880, 420), (868, 486), (916, 540)], [54, 46, 28, 17]), coat2, R=30, feet=ft, **G)
    s.part(tube([(916, 538), (896, 578), (880, 606)], [17, 11, 9, 11]), coat2, R=11, feet=ft, **G)
    hoof(874, 616, 8, '#1a1b30', feet=ft)
    # barrel, neck
    s.part(shape([(636, 118), (668, 132), (702, 176), (730, 226), (766, 262), (812, 312), (862, 352), (902, 392), (918, 440), (900, 486), (850, 500), (800, 478), (756, 452),
                  (704, 430), (664, 398), (634, 354), (620, 308), (620, 262), (618, 220), (606, 180)]), coat, R=62, tex=.13, metal=.35, **G)
    s.part(tube([(636, 316), (668, 372), (716, 420)], [3, 4, 2]), coat2, R=4, rim=.4, shadow=.3)
    # near hind leg: big thigh, hock pointing back, thin cannon
    s.part([tube([(862, 425), (822, 470), (824, 512)], [62, 56, 38, 25]), tube([(824, 505), (850, 534), (880, 552)], [26, 24, 17, 13]),
            tube([(880, 550), (852, 580), (824, 604)], [13, 11, 9, 12])], coat, R=36, tex=.12, metal=.35, feet=ft, **G)
    hoof(815, 615, 10, '#1a1b30', feet=ft)
    # near foreleg, folded
    s.part(tube([(684, 372), (628, 372), (588, 356)], [38, 30, 19, 16]), coat, R=24, tex=.12, metal=.35, **G)
    s.part(tube([(588, 354), (580, 402), (584, 446)], [16.5, 11, 9, 11]), coat, R=11, tex=.1, **G)
    hoof(586, 460, -14, '#1a1b30')
    # mane, blown back from the crest
    crest = line([(634, 112), (668, 134), (702, 178), (728, 226)], 20)
    s.strokes([tuple(p + s.rng.normal(0, 4, 2)) for p in crest for _ in range(7)], 14, 92, 3., 13, .55, .5, mane, .8)
    # head with an iron faceplate
    s.part([shape([(628, 116, 1), (622, 84, 1), (642, 106, 1)]), shape([(640, 118, 1), (644, 86, 1), (656, 116, 1)])], coat, R=6)
    s.part(shape([(648, 128), (634, 110), (612, 112), (590, 136), (566, 168), (544, 196), (534, 216), (540, 232), (556, 236), (566, 226), (586, 218), (612, 212), (636, 194), (652, 162)]), coat, R=22, tex=.1, metal=.4, **G)
    s.part(shape([(534, 226, 1), (548, 246), (566, 244), (580, 226, 1), (560, 230)]), coat, R=7, tex=.1)
    s.part(shape([(632, 112, 1), (612, 110), (588, 136), (562, 170), (546, 194, 1), (562, 202, 1), (588, 176), (606, 166, 1), (622, 148), (636, 132, 1)]), mail, R=9, tex=.06, metal=.7, edge=.9)
    s.part(shape([(606, 116, 1), (582, 72, 1), (620, 108, 1)]), '#9aa0d0', R=5, metal=.8)
    s.part([oval(545, 216, 4, 3, 40)], '#090914', R=2, rim=0, fill=0)
    s.eyes([(609, 144)], '#d49bff', 3.4)
    # breast armour, bridle, saddle cloth
    s.part(shape([(618, 262, 1), (636, 236), (680, 262), (716, 320), (726, 372, 1), (690, 366), (650, 346), (624, 316)]), mail, R=16, tex=.08, metal=.6, edge=.9)
    s.part(tube([(568, 212), (640, 250), (722, 250)], [2, 1.6, 2]), '#14142a', R=2, tex=0)
    s.part(shape([(726, 236, 1), (786, 268), (842, 316, 1), (838, 388), (806, 436, 1), (776, 420, 1), (754, 432, 1), (724, 396, 1), (716, 330)]), cape, R=24, fold=(70, 30, .7))
    s.part(tube([(720, 336), (728, 396), (756, 430), (776, 418), (806, 434), (838, 388)], [2.4, 2.4]), '#8a86c8', R=2, tex=0, metal=.5)
    # rider: leg, trunk, arms, helm
    s.part(tube([(786, 292), (742, 326), (722, 346)], [32, 29, 20]), mail, R=20, tex=.08, metal=.5, edge=.7)
    s.part(tube([(722, 344), (738, 386), (748, 424)], [19, 19, 13, 11]), mail, R=14, tex=.08, metal=.5, edge=.7)
    s.part(shape([(738, 418, 1), (758, 416, 1), (752, 436), (718, 452, 1), (712, 444, 1)]), mail, R=7, metal=.5, edge=.6)
    s.part(shape([(704, 330), (722, 322), (740, 338), (734, 358), (714, 360)]), mail, R=9, tex=.05, metal=.8, edge=.9)
    s.part(shape([(726, 176, 1), (752, 160), (792, 162), (820, 186, 1), (818, 236), (806, 286, 1), (752, 290, 1), (736, 236)]), mail, R=28, tex=.08, metal=.6, edge=1.)
    for i in range(3):
        s.part(tube([(744 + i * 2, 238 + i * 17), (774, 250 + i * 17), (814 - i * 2, 236 + i * 17)], [3, 4, 3]), mail, R=4, tex=.04, metal=.7)
    s.part(tube([(738, 190), (700, 228), (690, 256)], [21, 21, 16, 14]), mail, R=14, tex=.06, metal=.5, edge=.6)
    s.part(tube([(690, 256), (706, 268), (722, 256)], [14, 13, 9]), mail, R=11, tex=.06, metal=.5, edge=.6)
    # raised sword
    a, b = np.array([872, 92.]), np.array([1040, -10.])
    u = (b - a) / np.linalg.norm(b - a)
    v = np.array([-u[1], u[0]])
    at = lambda t, o: tuple(a + u * t + v * o) + (1,)
    s.part(shape([at(-34, -4), at(230, -9), at(262, 0), at(230, 9), at(-34, 4)]), '#a6aee8', R=7, tex=.03, metal=.9, edge=1.1)
    s.part(shape([at(-10, -30), at(-2, 0), at(-10, 30), at(2, 28), at(6, 0), at(2, -28)]), mail, R=5, metal=.8, edge=.6)
    s.part(tube([(806, 188), (850, 176), (872, 160)], [22, 22, 16, 15]), mail, R=15, tex=.06, metal=.5, edge=.6)
    s.part(tube([(872, 162), (872, 126), (862, 100)], [15, 16, 11, 9]), mail, R=11, tex=.06, metal=.5, edge=.6)
    s.part(oval(860, 98, 13, 12), mail, R=8, metal=.6, edge=.4)
    for x, y, k in ((738, 180, -1), (812, 180, 1)):
        s.part(shape([(x - 26, y + 14, 1), (x - 20, y - 14), (x + 2, y - 24), (x + 22, y - 10), (x + 26, y + 16, 1), (x, y + 6)]), mail, R=13, tex=.06, metal=.8, edge=1.)
        s.part(shape([(x - 26, y + 22, 1), (x, y + 10), (x + 26, y + 24, 1), (x + 20, y + 36, 1), (x - 20, y + 34, 1)]), mail, R=8, tex=.06, metal=.7, edge=.9)
    s.part(shape([(746, 128), (752, 100), (772, 88), (794, 100), (800, 132), (792, 158, 1), (770, 168, 1), (750, 156, 1)]), mail, R=20, tex=.06, metal=.8, edge=1.)
    s.part(shape([(744, 126, 1), (766, 132), (788, 124, 1), (788, 131, 1), (766, 141), (745, 134, 1)]), '#07070f', R=3, rim=0, fill=0)
    s.part(tube([(764, 92), (762, 132), (764, 166)], [3, 3, 2]), '#9aa0d0', R=3, tex=0, metal=.7)
    s.strokes([(774 + s.rng.uniform(-10, 8), 92 + s.rng.uniform(-3, 6)) for _ in range(70)], -22, 120, 3.4, 7, .75, .5, '#5a3fa8', .85)
    s.eyes([(755, 131), (776, 131)], '#c890ff', 2.4, .6)
    ox = [s.at(*p) for p in ((470, 330), (486, 128), (690, 24), (1010, 380))]
    s.place(1., 0, 0)
    # ghostly dissolve low down, then the orbs
    s.fog(618, 40, '#5f5ea6', .6, 90, off=2, x=800, w=320)
    r = s.rng
    for x, y in ox:
        for j in range(22):                                            # sparks trailing each orb
            t = j / 21
            s.sparks(2, '#8a50ff', (x - 6 + 66 * t, y - 7 - 22 * t, x + 6 + 76 * t, y + 9 - 12 * t), (.6, 2.4 * (1 - t) + .8), (1, -.2), 5, .5)
        s.part(oval(x, y, 21, 21), '#4a1f8a', R=21, tex=.3, metal=.8, rim=1.2)
        s.light(x, y, 9, '#a050ff', 1.1)
    s.sparks(160, '#c9b8ff', (340, 40, 1180, 640), (.5, 1.8), (.2, -1), 3, .8, 12)
    return s.finish(contrast=1.14, deep=.45, sat=1.12)


def egg():
    """An egg the size of a cottage, plated in iron, scythe in hand, very cross, on a high platform."""
    s = Scene(88, '#ffd890', side=-1, fill='#2f7a80')
    s.ramp([(0, '#12222c'), (200, '#234650'), (400, '#5f7a68'), (520, '#a8875a'), (675, '#141c1c')])
    s.glow(700, 270, 330, '#e8b868', .42)
    d = np.hypot(XX - 712, YY - 262)
    s.tint(1 - smooth(228, 231, d), '#ffe9ae', 1)
    s.tint((1 - smooth(228, 231, d)) * smooth(.0, .9, noise(XX, YY, 90, off=2)), '#e8c886', .7)
    s.tint((1 - smooth(228, 231, d)) * smooth(.3, 1., noise(XX, YY, 30, off=5)), '#cda468', .5)
    s.img[d < 229] *= 1.25
    s.clouds('#d8b070', .5, 170, 4., off=4, y=(330, 560))
    s.clouds('#16303a', .7, 180, 3., off=8, y=(-140, 200))
    r = np.random.default_rng(5)
    for col, amt, y0, sz in (('#4d6a5a', .8, 530, 1.), ('#27443f', .92, 575, 1.3)):   # treetops far below
        sh = []
        for i in range(34):
            x, h = r.uniform(-30, 1230), r.uniform(20, 70) * sz
            sh += [oval(x + r.normal() * 22 * sz, y0 - h * q + r.normal() * 8, 34 * sz * (1.2 - q * .6), 20 * sz) for q in (0, .35, .7, 1)]
        s.flat(sh + [poly((-10, y0), (1210, y0), (1210, 700), (-10, 700))], col, amt, 1.5, rough=8, seed=int(y0))
        s.fog(y0 + 16, 30, '#c9a468', .45, 150, off=y0)
    s.flat([tube([(1165, 700), (1150, 420), (1180, 200), (1150, -30)], [60, 38, 34, 46]), tube([(1165, 300), (1080, 220), (1000, 196)], [20, 12, 2]),
            tube([(1170, 420), (1110, 380), (1066, 390)], [14, 8, 1.5])], '#0f1b1c', .97, 1, rough=4)
    leaves(s, 1130, 20, 170, 50, 1300, '#122221', size=7)
    leaves(s, 1010, 196, 60, 24, 260, '#122221', size=6)
    leaves(s, 60, 10, 250, 46, 1500, '#0f1c1e', size=7)
    s.set_haze(50)
    # a lone pillar of old stone, its top just wide enough to fight on
    s.part(shape([(560, 640, 1), (934, 640, 1), (916, 760, 1), (580, 760, 1)]), '#2b3130', R=60, tex=.2, shadow=0)
    s.part(oval(745, 628, 326, 34), '#2f3735', R=14, tex=.2, edge=.6, shadow=0)
    s.part(oval(745, 604, 312, 30), '#454c46', R=9, tex=.25, edge=.9)
    s.part(oval(745, 602, 262, 21), '#39403c', R=3, tex=.2, edge=.5)
    for x, h_, k in ((474, 54, 1), (1012, 74, -1)):                    # stumps of a broken rail
        s.part(shape([(x - 15, 604, 1), (x - 13, 604 - h_ + 14 * k, 1), (x + 2, 604 - h_ - 6, 1), (x + 13, 604 - h_ - 14 * k, 1), (x + 15, 606, 1)]), '#3a423f', R=9, tex=.2, edge=.8)
        leaves(s, x, 612, 34, 7, 50, '#1c2f26', size=6)
    s.fig *= 0
    iron, dark, brass, wood, shell = '#4a5353', '#262b2c', '#94733a', '#4b3423', '#b9ab86'
    # short sturdy legs in huge boots
    for k in (-1, 1):
        X = lambda d: 745 + k * d
        s.part(tube([(X(56), 480), (X(66), 530), (X(70), 580)], [40, 33, 26]), dark, R=24)
        s.part(shape([(X(30), 528, 1), (X(68), 520), (X(108), 530, 1), (X(106), 580, 1), (X(38), 580, 1)]), iron, R=14, tex=.08, metal=.6, edge=.9)
        s.part(shape([(X(28), 576, 1), (X(84), 566), (X(126), 584), (X(142), 606, 1), (X(24), 607, 1)]), iron, R=14, tex=.08, metal=.6, edge=.9)
        s.part(shape([(X(38), 508), (X(66), 494), (X(98), 508), (X(98), 532, 1), (X(66), 544), (X(38), 532, 1)]), iron, R=12, tex=.08, metal=.8, edge=.9)
    # scythe behind the body
    s.part(tube([(958, 606), (944, 330), (930, 150), (936, 44)], [8, 8, 7.5, 7]), wood, R=8, tex=.2)
    s.part(shape([(948, 40, 1), (930, 16), (860, 4), (770, 12), (680, 40), (604, 96), (566, 160, 1), (628, 112), (700, 80), (780, 62), (860, 60), (920, 78, 1)]), '#6d7a78', R=13, tex=.08, metal=.9, edge=1.2)
    s.part(tube([(924, 44), (800, 34), (690, 64), (610, 122)], [3.4, 2.6, 2, .8]), '#2a3334', R=3, tex=0, rim=.4)
    s.part([tube([(934, 28), (937, 92)], [13, 12]), tube([(922, 52), (906, 42)], [9, 7])], brass, R=9, metal=.8, edge=.6)
    # the egg: shell above, iron below
    E = [(745, 106), (800, 124), (850, 184), (886, 268), (898, 356), (880, 436), (830, 494), (745, 516), (660, 494), (610, 436), (592, 356), (604, 268), (640, 184), (690, 124)]
    s.part(shape(E), shell, R=140, tex=.12, metal=.35)
    clip = lambda y: (lambda P: (P[P[:, 0] < 745][np.abs(P[P[:, 0] < 745][:, 1] - y).argmin(), 0], P[P[:, 0] > 745][np.abs(P[P[:, 0] > 745][:, 1] - y).argmin(), 0]))(shape(E)[1])

    def band(y0, y1, sag, col, g=5, **kw):
        """A hoop of plate wrapped round the egg."""
        a, b = clip(y0), clip(y1)
        ys = np.linspace(y0, y1, 5)
        L, Rr = [(clip(y)[0] - g, y) for y in ys], [(clip(y)[1] + g, y) for y in ys]
        top = [(a[0] + (a[1] - a[0]) * t, y0 + sag * math.sin(math.pi * t)) for t in np.linspace(.12, .88, 7)]
        bot = [(b[0] + (b[1] - b[0]) * t, y1 + sag * math.sin(math.pi * t)) for t in np.linspace(.88, .12, 7)]
        s.part(poly(*[p for p in [L[0]] + top + Rr + bot + L[::-1]]), col, **kw)
        for t in np.linspace(.06, .94, 11):                            # rivets
            x = (a[0] + a[1]) / 2 - (a[1] - a[0]) / 2 * math.cos(math.pi * t)
            s.part(oval(x, y0 + 11 + sag * math.sin(math.pi * (x - a[0]) / (a[1] - a[0])), 3.6, 3.6), brass, R=3, tex=0, metal=.8, shadow=.4)

    kw = dict(R=44, tex=.1, metal=.5, edge=1.)
    band(446, 500, 14, iron, **kw)
    band(396, 452, 20, iron, **kw)
    band(340, 404, 24, iron, **kw)
    s.part(shape([(722, 356, 1), (768, 356, 1), (774, 428), (745, 452, 1), (716, 428)]), brass, R=12, tex=.08, metal=.7, edge=.9)
    s.part(shape([(745, 378), (758, 396), (756, 414), (745, 420), (734, 414), (732, 396)]), shell, R=10, metal=.5)
    # helm: a dome with a scowling brow
    dome = [(745, 96), (804, 114), (858, 178), (894, 264), (900, 306, 1), (830, 322), (745, 330), (660, 322), (590, 306, 1), (596, 264), (632, 178), (686, 114)]
    s.part(shape(dome), iron, R=110, tex=.1, metal=.55, edge=1.)
    s.part(shape([(618, 226, 1), (690, 252), (745, 282, 1), (800, 252), (872, 226, 1), (876, 262, 1), (806, 288), (745, 304), (684, 288), (614, 262, 1)]), '#060808', R=5, rim=0, fill=.1)
    s.part(shape([(604, 214, 1), (640, 196), (700, 222), (745, 262, 1), (790, 222), (850, 196), (886, 214, 1), (884, 238, 1), (800, 260), (745, 296, 1), (690, 260), (606, 238, 1)]), iron, R=13, tex=.08, metal=.8, edge=1.1)
    s.part(shape([(735, 100, 1), (745, 92), (755, 100, 1), (756, 262, 1), (745, 286, 1), (734, 262, 1)]), brass, R=6, tex=.05, metal=.8, edge=.6)
    for i in range(5):
        s.part([tube([(745 + k * (24 + i * 17), 298 - i * 1.5), (745 + k * (23 + i * 17), 318 - i * 2)], [2.2, 2.2]) for k in (-1, 1)], '#060808', R=2, rim=0, fill=0)
    # a small crown, worn with great dignity
    s.part(shape([(706, 108, 1), (694, 62, 1), (718, 84, 1), (729, 50, 1), (745, 80, 1), (762, 50, 1), (773, 84, 1), (797, 62, 1), (785, 108, 1), (745, 118)]), brass, R=9, tex=.08, metal=.9, edge=1.)
    # a crack that has been stapled shut
    s.part(tube([(664, 130), (676, 148), (668, 164), (684, 182), (678, 202)], [1, 2.4, 2, 2, .8]), '#0a0c0c', R=2, rim=0, fill=0)
    for x, y in ((672, 142), (676, 166), (682, 188)):
        s.part(tube([(x - 9, y + 2), (x + 9, y - 3)], [2.2, 2.2]), brass, R=2, metal=.8)
    s.eyes([(686, 270), (804, 270)], '#ff8a2a', 6)
    # arms: fist shaken on the left, scythe held on the right
    s.part(tube([(612, 330), (560, 336), (536, 320)], [30, 26, 22]), dark, R=20)
    s.part(tube([(536, 322), (532, 280), (538, 244)], [23, 27, 22, 17]), iron, R=16, tex=.08, metal=.7, edge=.9)
    s.part(shape([(510, 262, 1), (538, 252), (566, 262, 1), (560, 236, 1), (516, 236, 1)]), iron, R=8, metal=.7, edge=.9)
    s.part([shape([(512, 236), (508, 208), (522, 190), (548, 188), (566, 202), (566, 232), (540, 242)])], iron, R=14, tex=.08, metal=.6, edge=.5)
    for i in range(4):
        s.part(tube([(514 + i * 14, 198 - (i % 3 > 0) * 4), (515 + i * 13.5, 214)], [7, 6]), iron, R=6, tex=.04, metal=.7)
    s.part(tube([(512, 224), (532, 226), (548, 218)], [7, 7, 5]), iron, R=6, tex=.04, metal=.7)
    s.part(shape([(570, 352, 1), (572, 306), (606, 276), (640, 290), (644, 334), (616, 366, 1)]), iron, R=22, tex=.08, metal=.8, edge=1.1)
    s.part(tube([(882, 332), (934, 372), (950, 396)], [30, 25, 21]), dark, R=20)
    s.part(tube([(956, 396), (962, 360), (950, 326)], [22, 25, 21, 15]), iron, R=16, tex=.08, metal=.7, edge=.9)
    s.part([oval(944, 312, 19, 20)] + [tube([(956, 300 + i * 9), (942, 296 + i * 9), (930, 303 + i * 9)], [6, 6.5, 5]) for i in range(4)], iron, R=9, tex=.05, metal=.6, edge=.3)
    s.part(shape([(848, 334, 1), (850, 290), (884, 276), (918, 306), (922, 352, 1), (878, 366, 1)]), iron, R=22, tex=.08, metal=.8, edge=1.1)
    s.fog(662, 22, '#6a6a50', .45, 140, off=2)
    s.sparks(120, '#ffe0a0', (330, 60, 1180, 640), (.5, 1.7), (.8, .4), 2, .8, 12)
    return s.finish(contrast=1.12, deep=.42)


BOSSES = dict(warrick=warrick, twins=twins, darak=darak, huntress=huntress,
              caretaker=caretaker, brood=brood, echo=echo, egg=egg)


def render(job):
    name, out = job
    t = time.time()
    img = cv2.cvtColor(BOSSES[name](), cv2.COLOR_RGB2BGR)
    # Best quality that stays inside the size budget.
    for q in range(90, 40, -2):
        ok, buf = cv2.imencode('.jpg', img, [cv2.IMWRITE_JPEG_QUALITY, q, cv2.IMWRITE_JPEG_PROGRESSIVE, 1,
                                             cv2.IMWRITE_JPEG_OPTIMIZE, 1])
        if len(buf) <= 82 * 1024:
            break
    path = os.path.join(out, f'boss-{name}.jpg')
    with open(path, 'wb') as f:
        f.write(buf.tobytes())
    return f'{path}  {len(buf) / 1024:.0f} KB  q{q}  {time.time() - t:.1f}s'


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--only', choices=list(BOSSES))
    ap.add_argument('--out', default=OUT)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    jobs = [(n, a.out) for n in ([a.only] if a.only else BOSSES)]
    with Pool(min(len(jobs), os.cpu_count() or 1)) as pool:
        for line_ in pool.imap_unordered(render, jobs):
            print(line_, flush=True)


if __name__ == '__main__':
    sys.exit(main())

#!/usr/bin/env python3
"""Paints the ten wide place pictures of the guide, entirely from code.

    python3 scenes.py                 draw all ten, four at a time
    python3 scenes.py --only keep     draw one
    python3 scenes.py --draft         small and quick, for trying things out
    python3 scenes.py --out DIR       write somewhere else
All ten take four to five minutes on four cores; one alone 15 to 50 seconds.

Needs: numpy, scipy, opencv-python-headless, numba.

How a picture is made
  1. Every place is a small 3D world, written as a distance function ("how far
     is this point from the nearest surface?"). Rays are marched through it.
  2. Real light: one sun with soft shadows, sky light with contact shading,
     lamps that fall off with distance, mirror rays for water, and fog.
  3. Leaves, grass and petals are thousands of small dabs, lit the same way.
  4. Light shafts are found by asking, along each ray, where the sun gets in.
  5. A painter repaints the result with real brush strokes, big ones first,
     small ones only where there is detail. Then colour grade and vignette.
Nothing is traced or copied from the game: the layouts are our own.
"""
import argparse
import math
import os
import subprocess
import sys
import tempfile
import time

os.environ.setdefault('NUMBA_CACHE_DIR', os.path.join(tempfile.gettempdir(), 'guide-art-cache'))
import cv2
import numba as nb
import numpy as np
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '..', '..', 'nrftw-guide', 'art'))
W, H = 1280, 640
KB = 86                  # biggest file we allow, in KB
jit = nb.njit(fastmath=True, error_model='numpy', cache=True)
pjit = nb.njit(fastmath=True, error_model='numpy', cache=True, parallel=True)
prange = nb.prange
# A world: (x, y, z) -> (distance to the nearest surface, material number).
# Passing worlds by address means the ray code is compiled once, not per place.
_f, _i, _b = nb.float64, nb.int64, nb.boolean
_v, _m = _f[::1], _f[:, ::1]
WORLD = nb.types.FunctionType(nb.types.Tuple((_f, _i))(_f, _f, _f))
world = nb.njit('Tuple((f8,i8))(f8,f8,f8)', fastmath=True, error_model='numpy', cache=True)


def rayjit(*sig):
    return nb.njit(sig, fastmath=True, error_model='numpy', cache=True, parallel=True)


# ---------------------------------------------------------------- noise
@jit
def hash3(i, j, k):
    n = (i * 374761393 + j * 668265263 + k * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1103515245) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffffff) / 16777215.0


@jit
def noise(x, y, z):
    """Smooth value noise, 0..1."""
    i, j, k = math.floor(x), math.floor(y), math.floor(z)
    x -= i; y -= j; z -= k
    i = int(i); j = int(j); k = int(k)
    x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); z = z * z * (3 - 2 * z)
    a = hash3(i, j, k) * (1 - x) + hash3(i + 1, j, k) * x
    b = hash3(i, j + 1, k) * (1 - x) + hash3(i + 1, j + 1, k) * x
    c = hash3(i, j, k + 1) * (1 - x) + hash3(i + 1, j, k + 1) * x
    d = hash3(i, j + 1, k + 1) * (1 - x) + hash3(i + 1, j + 1, k + 1) * x
    a = a * (1 - y) + b * y
    c = c * (1 - y) + d * y
    return a * (1 - z) + c * z


@jit
def fbm(x, y, z, o):
    s = 0.0; a = 0.5
    for _ in range(o):
        s += a * noise(x, y, z)
        x, y, z = 2.03 * x + 17.1, 2.03 * y + 5.3, 2.03 * z + 9.7
        a *= 0.5
    return s


@jit
def ridge(x, y, z, o):
    """Sharp crested noise for mountains and cracked rock, 0..1."""
    s = 0.0; a = 0.5
    for _ in range(o):
        n = 1 - abs(2 * noise(x, y, z) - 1)
        s += a * n * n
        x, y, z = 2.03 * x + 31.7, 2.03 * y + 11.3, 2.03 * z + 3.9
        a *= 0.5
    return s


@pjit
def fbm_a(P, f, o):
    out = np.empty(len(P))
    for i in prange(len(P)):
        out[i] = fbm(P[i, 0] * f, P[i, 1] * f, P[i, 2] * f, o)
    return out


@pjit
def ridge_a(P, f, o):
    out = np.empty(len(P))
    for i in prange(len(P)):
        out[i] = ridge(P[i, 0] * f, P[i, 1] * f, P[i, 2] * f, o)
    return out


@pjit
def bump_a(P, f, o):
    """Gradient of the noise, used to roughen surface normals."""
    out = np.empty((len(P), 3)); e = 0.12
    for i in prange(len(P)):
        x, y, z = P[i, 0] * f, P[i, 1] * f, P[i, 2] * f
        c = fbm(x, y, z, o)
        out[i, 0] = (fbm(x + e, y, z, o) - c) / e
        out[i, 1] = (fbm(x, y + e, z, o) - c) / e
        out[i, 2] = (fbm(x, y, z + e, o) - c) / e
    return out


# ---------------------------------------------------------------- shapes
@jit
def box(x, y, z, a, b, c):
    x = abs(x) - a; y = abs(y) - b; z = abs(z) - c
    return math.sqrt(max(x, 0.) ** 2 + max(y, 0.) ** 2 + max(z, 0.) ** 2) + min(max(x, y, z), 0.)


@jit
def cyl(x, y, z, r, h):
    """Upright cylinder, h is half the height."""
    a = math.sqrt(x * x + z * z) - r; b = abs(y) - h
    return min(max(a, b), 0.) + math.sqrt(max(a, 0.) ** 2 + max(b, 0.) ** 2)


@jit
def cone(x, y, z, r1, r2, h):
    """Upright cone from radius r1 at y=0 to r2 at y=h."""
    q = math.sqrt(x * x + z * z)
    s = (r1 - r2) / h
    a = (q - (r1 - s * y)) / math.sqrt(1 + s * s)
    return max(a, -y, y - h)


@jit
def cap(x, y, z, ax, ay, az, bx, by, bz, r):
    x -= ax; y -= ay; z -= az; bx -= ax; by -= ay; bz -= az
    t = min(1., max(0., (x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz)))
    return math.sqrt((x - t * bx) ** 2 + (y - t * by) ** 2 + (z - t * bz) ** 2) - r


@jit
def limb(x, y, z, ax, ay, az, bx, by, bz, r1, r2):
    """Like cap, but tapering from r1 to r2."""
    x -= ax; y -= ay; z -= az; bx -= ax; by -= ay; bz -= az
    t = min(1., max(0., (x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz)))
    return math.sqrt((x - t * bx) ** 2 + (y - t * by) ** 2 + (z - t * bz) ** 2) - r1 + (r1 - r2) * t


@jit
def smin(a, b, k):
    h = max(k - abs(a - b), 0.) / k
    return min(a, b) - h * h * k * .25


@jit
def clamp(x, a, b):
    return a if x < a else b if x > b else x


@jit
def step01(a, b, x):
    t = clamp((x - a) / (b - a), 0., 1.)
    return t * t * (3 - 2 * t)


@jit
def rot(a, b, t):
    c = math.cos(t); s = math.sin(t)
    return a * c - b * s, a * s + b * c


@jit
def roof(x, y, z, a, h, c):
    """Pitched roof: half width a (x), ridge height h, half length c (z)."""
    n = math.sqrt(a * a + h * h)
    return max((abs(x) * h + (y - h) * a) / n, abs(z) - c, -y)


@jit
def figure(x, y, z, s):
    """A small cloaked traveller, s tall, standing at the origin."""
    x /= s; y /= s; z /= s
    r = math.sqrt(x * x + z * z)
    if r > 1.2 or y > 2.2:
        return (max(r - .4, y - 1.1)) * s
    fold = .012 * math.sin(math.atan2(z, x) * 9)
    d = cone(x, y, z, .235 + fold, .10, .80)
    d = smin(d, math.sqrt(x * x + ((y - .76) * 1.3) ** 2 + z * z) - .13, .08)
    d = smin(d, math.sqrt(x * x + (y - .90) ** 2 + (z + .01) ** 2) - .085, .05)
    return d * s * .8


# ---------------------------------------------------------------- rays
@rayjit(WORLD, _m, _m, _f, _i, _f, _f)
def scout(m, ro, rd, tmax, n, k, wide):
    """March a few fat rays, each standing for a tile of pixels, to find how far
    all of them can safely start. Saves most of the work in the empty air."""
    T = np.empty(len(rd))
    for i in prange(len(rd)):
        t = .05
        for _ in range(n):
            d = m(ro[i, 0] + rd[i, 0] * t, ro[i, 1] + rd[i, 1] * t, ro[i, 2] + rd[i, 2] * t)[0] * k
            if d < wide * t:
                break
            t += d - wide * t * .5
            if t > tmax:
                break
        T[i] = t * (1 - wide * .5)
    return T


@rayjit(WORLD, _m, _m, _f, _i, _f, _v)
def trace(m, ro, rd, tmax, n, k, start):
    """March every ray. Returns distance (or tmax*2) and material number."""
    N = len(rd); T = np.empty(N); M = np.zeros(N, np.int32)
    for i in prange(N):
        t = start[i]; hit = 0
        ox, oy, oz = ro[i, 0], ro[i, 1], ro[i, 2]
        dx, dy, dz = rd[i, 0], rd[i, 1], rd[i, 2]
        for _ in range(n):
            d, mm = m(ox + dx * t, oy + dy * t, oz + dz * t)
            if d < 0.0008 * t + .0005:
                hit = mm
                break
            t += d * k
            if t > tmax:
                break
        if hit == 0 and t < tmax:      # ran out of steps close to an edge
            hit = mm
        M[i] = hit
        T[i] = t if hit else tmax * 2
    return T, M


@rayjit(WORLD, _m, _v)
def normals(m, P, T):
    N = np.empty_like(P)
    for i in prange(len(P)):
        e = .0008 * T[i] + .002
        x, y, z = P[i, 0], P[i, 1], P[i, 2]
        a = m(x + e, y - e, z - e)[0]; b = m(x - e, y - e, z + e)[0]
        c = m(x - e, y + e, z - e)[0]; d = m(x + e, y + e, z + e)[0]
        u, v, w = a - b - c + d, -a - b + c + d, -a + b - c + d
        l = math.sqrt(u * u + v * v + w * w) + 1e-9
        N[i, 0], N[i, 1], N[i, 2] = u / l, v / l, w / l
    return N


@rayjit(WORLD, _m, _m, _f)
def occlusion(m, P, N, r):
    """How open the surface is: 0 in a crack, 1 in the clear."""
    out = np.empty(len(P))
    for i in prange(len(P)):
        s = 0.; w = 1.; tot = 0.
        for j in range(1, 7):
            h = r * j * j / 36.
            d = m(P[i, 0] + N[i, 0] * h, P[i, 1] + N[i, 1] * h, P[i, 2] + N[i, 2] * h)[0]
            s += w * clamp(d / h, 0., 1.); tot += w
            w *= .85
        out[i] = s / tot
    return out


@rayjit(WORLD, _m, _m, _v, _b, _f, _f, _i)
def shadow(m, P, N, L, point, tmax, k, n):
    """Soft shadow towards a direction (point=False) or a lamp (point=True)."""
    out = np.empty(len(P))
    for i in prange(len(P)):
        e = .02 + .02 * k ** -1
        x, y, z = P[i, 0] + N[i, 0] * e, P[i, 1] + N[i, 1] * e, P[i, 2] + N[i, 2] * e
        lx, ly, lz = L[0], L[1], L[2]; far = tmax
        if point:
            lx -= x; ly -= y; lz -= z
            far = math.sqrt(lx * lx + ly * ly + lz * lz) + 1e-6
            lx /= far; ly /= far; lz /= far
            far = min(far * .93, tmax)
        if N[i, 0] * lx + N[i, 1] * ly + N[i, 2] * lz < -.16:
            out[i] = 0.                           # faces away: no need to look
            continue
        t = .03; s = 1.
        for _ in range(n):
            d = m(x + lx * t, y + ly * t, z + lz * t)[0]
            s = min(s, k * d / t)
            if s < .004:
                break
            t += clamp(d * .8, .02 + .06 * t, far * .08)
            if t > far:
                break
        out[i] = step01(0., 1., s)
    return out


@rayjit(WORLD, _m, _m, _v, _v, _f, _i, _f, _f, _f, _i)
def shafts(m, ro, rd, T, L, far, n, base, fall, gust, seed):
    """Light caught by dusty air along each ray (single scattering)."""
    out = np.empty(len(rd))
    for i in prange(len(rd)):
        end = min(T[i], far); dt = end / n
        j = hash3(i, seed, 7); s = 0.
        for a in range(n):
            t = (a + j) * dt
            x, y, z = ro[i, 0] + rd[i, 0] * t, ro[i, 1] + rd[i, 1] * t, ro[i, 2] + rd[i, 2] * t
            q = .1; lit = 1.
            for _ in range(22):
                d = m(x + L[0] * q, y + L[1] * q, z + L[2] * q)[0]
                lit = min(lit, 10 * d / q)
                if lit < .02:
                    lit = 0.
                    break
                q += max(d, .12)
                if q > 90:
                    break
            rho = math.exp(-max(y - base, 0.) * fall)
            rho *= 1 - gust + gust * 2 * noise(x * .22, y * .22, z * .22)
            s += lit * rho * dt
        out[i] = s
    return out


# ---------------------------------------------------------------- dabs
@jit
def splat(img, zb, x, y, a, b, ang, col, al, z, bias):
    """Draw lit dabs (small soft ellipses), far ones first, behind solid things."""
    h, w = zb.shape
    for i in range(len(x)):
        r = max(a[i], b[i]) + 1
        x0 = max(int(x[i] - r), 0); x1 = min(int(x[i] + r) + 1, w)
        y0 = max(int(y[i] - r), 0); y1 = min(int(y[i] + r) + 1, h)
        c = math.cos(ang[i]); s = math.sin(ang[i])
        ia = 1 / max(a[i], .6); ib = 1 / max(b[i], .6)
        thin = min(1., a[i] / .6) * min(1., b[i] / .6)
        for v in range(y0, y1):
            for u in range(x0, x1):
                if zb[v, u] + bias < z[i]:
                    continue
                p = u - x[i]; q = v - y[i]
                e = ((p * c + q * s) * ia) ** 2 + ((-p * s + q * c) * ib) ** 2
                if e >= 1.25:
                    continue
                k = min(1., (1.25 - e) * 2.2) * al[i] * thin
                for ch in range(3):
                    img[v, u, ch] += (col[i, ch] - img[v, u, ch]) * k
                if k > .45:
                    zb[v, u] = min(zb[v, u], z[i])


# ---------------------------------------------------------------- the painter
@jit
def strokes(cv, ref, ang, xs, ys, wid, lng, al, seed):
    """Lay textured brush strokes on the canvas, colour picked from ref."""
    h, w = ang.shape
    for i in range(len(xs)):
        x, y = xs[i], ys[i]
        c0, c1, c2 = ref[y, x, 0], ref[y, x, 1], ref[y, x, 2]
        j = 1 + (hash3(i, seed, 1) - .5) * .05
        t = (hash3(i, seed, 2) - .5) * .025
        c0 *= j * (1 + t); c1 *= j; c2 *= j * (1 - t)
        a = ang[y, x] + (hash3(i, seed, 3) - .5) * .5
        c = math.cos(a); s = math.sin(a)
        L = lng * (.6 + .7 * hash3(i, seed, 4)); B = wid * (.7 + .5 * hash3(i, seed, 5))
        bend = (hash3(i, seed, 6) - .5) * .5 / L
        r = int(L + B) + 1
        for v in range(max(y - r, 0), min(y + r, h)):
            for u in range(max(x - r, 0), min(x + r, w)):
                p = (u - x) * c + (v - y) * s
                q = -(u - x) * s + (v - y) * c + bend * p * p
                p /= L; q /= B
                if p * p > 1 or q * q > 1:
                    continue
                e = (1 - p ** 4) * (1 - q ** 4)
                g = noise(q * 4.5 + i * 7.13, p * 1.3, i * 1.7)      # bristles
                k = clamp((e - .15 - .5 * (1 - g) * (.4 + .6 * abs(p))) * 3, 0., 1.) * al
                g = 1 + (g - .5) * .05
                cv[v, u, 0] += (c0 * g - cv[v, u, 0]) * k
                cv[v, u, 1] += (c1 * g - cv[v, u, 1]) * k
                cv[v, u, 2] += (c2 * g - cv[v, u, 2]) * k


def paint(img, seed, keep=.42, scale=1.):
    """Repaint img (display colours 0..1) with strokes that follow its forms."""
    rng = np.random.default_rng(seed)
    h, w = img.shape[:2]
    lum = img @ np.array([.3, .59, .11])
    g = cv2.GaussianBlur(lum, (0, 0), 1.6 * scale)
    gx, gy = cv2.Sobel(g, -1, 1, 0), cv2.Sobel(g, -1, 0, 1)
    s = 5 * scale
    jxx, jyy, jxy = (cv2.GaussianBlur(q, (0, 0), s) + .02 * cv2.GaussianBlur(q, (0, 0), s * 7) for q in (gx * gx, gy * gy, gx * gy))
    ang = .5 * np.arctan2(2 * jxy, jxx - jyy) + math.pi / 2
    cv_ = cv2.GaussianBlur(img, (0, 0), 7 * scale)
    coarse = cv2.GaussianBlur(img, (0, 0), 18 * scale)
    # width, length, spacing, how different before we bother
    for n, (b, l, sp, th) in enumerate([(16, 50, 9, 0), (8, 27, 5, .022), (4, 14, 3, .035), (2., 7, 2, .05)]):
        b, l, sp = b * scale, l * scale, max(sp * scale, 1.3)
        ref = cv2.GaussianBlur(img, (0, 0), b * .32)
        diff = cv2.GaussianBlur(np.abs(ref - coarse).sum(2), (0, 0), max(b * .5, .8))
        coarse = ref
        # and wherever an earlier, bigger stroke went over the edge
        slip = np.abs(cv2.GaussianBlur(cv_, (0, 0), b * .4) - ref).sum(2)
        diff = np.maximum(diff, (slip - .10) * .8 * (n > 0))
        yy, xx = np.mgrid[sp / 2:h:sp, sp / 2:w:sp]
        xx = np.clip(xx + rng.uniform(-.6, .6, xx.shape) * sp, 0, w - 1).astype(np.int64).ravel()
        yy = np.clip(yy + rng.uniform(-.6, .6, yy.shape) * sp, 0, h - 1).astype(np.int64).ravel()
        ok = np.flatnonzero(diff[yy, xx] >= th * (.55 + ref[yy, xx].mean(1)))
        rng.shuffle(ok)
        strokes(cv_, ref, ang, xx[ok], yy[ok], b, l, .92, seed + n)
    # keep some of the crisp drawing where there is real detail
    fine = np.abs(lum - cv2.GaussianBlur(lum, (0, 0), 3 * scale))
    fine = np.clip(cv2.GaussianBlur(fine, (0, 0), 1.5 * scale) * 14, 0, 1)[..., None]
    return cv_ + (img - cv_) * (keep * .5 + (.85 - keep * .5) * fine)


# ---------------------------------------------------------------- picture making
def vec(*a):
    return np.array(a, float)


def unit(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def rgb(h, g=1.):
    """'#rrggbb' to linear light."""
    return (np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255.) ** 2.2 * g


def mix(a, b, t):
    t = np.asarray(t)
    if t.ndim == 1:
        t = t[:, None]
    return a + (b - a) * t


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Lamp:
    """A lamp: place, colour (already bright), haze = glow it leaves in the air."""
    def __init__(s, p, col, haze=0., shadow=False, size=.6):
        s.p, s.col, s.haze, s.shadow, s.size = vec(*p), np.asarray(col, float), haze, shadow, size


class Scene:
    """Base class. A place overrides the numbers, `m` (its world) and `look`."""
    eye, at, fov = (0, 2, -10), (0, 2, 0), 50
    sun, sun_col = (0, 1, 0), (1, 1, 1)
    up, down = (.1, .1, .1), (.05, .05, .05)          # light from sky / bounced light
    far, steps, stride, ao = 300, 150, .8, 2.
    shadow_far, shadow_soft = 80, 14
    lamps = ()
    fog, fog_fall, fog_base = .01, .05, 0.
    fog_col, fog_sun, fog_pow = (.3, .3, .3), (1, .8, .5), 6.
    shaft = None              # (strength, colour, far, base, fall, gust)
    occ = None                # world used for shafts and dab shadows, if not `m`
    exposure, bloom = 1., .12
    lo, hi, sat = (1, 1, 1), (1, 1, 1), 1.   # grade: tint of darks / lights
    contrast = .75            # extra punch after the film curve
    calm, vig, keep, seed = .45, .35, .42, 1

    def __init__(s, w, h):
        s.w, s.h = w, h
        s.sun = unit(s.sun)
        s.E = vec(*s.eye)
        f = unit(vec(*s.at) - s.E)
        r = unit(np.cross((0, 1, 0), f)); u = np.cross(f, r)
        s.B = np.stack([r, u, f]); s.foc = .5 * w / math.tan(math.radians(s.fov) / 2)
        s.rng = np.random.default_rng(s.seed)

    # --- things a place fills in
    def look(s, P, N, M, T):
        raise NotImplementedError

    def sky(s, rd):
        return np.tile(np.asarray(s.fog_col, float), (len(rd), 1))

    def dabs(s):
        return []

    def after(s, img, zb):
        return img

    # --- camera
    def rays(s, w, h):
        k = w / s.w
        x, y = np.meshgrid((np.arange(w) + .5 - w / 2) / k, (h / 2 - np.arange(h) - .5) / k)
        d = np.stack([x, y, np.full_like(x, s.foc)], -1).reshape(-1, 3)
        return unit(d) @ s.B

    def project(s, P):
        q = (P - s.E) @ s.B.T
        z = np.maximum(q[:, 2], 1e-3)
        return s.w / 2 + q[:, 0] / z * s.foc, s.h / 2 - q[:, 1] / z * s.foc, q[:, 2], np.linalg.norm(q, axis=1)

    # --- light
    def light(s, P, N, alb, ao, sh, wrap=0., back=0., rd=None):
        ndl = N @ s.sun
        d = np.clip((ndl + wrap) / (1 + wrap), 0, 1) + back * np.clip(-ndl, 0, 1)
        up = (.5 + .5 * N[:, 1])[:, None]
        c = (d * sh)[:, None] * np.asarray(s.sun_col, float)
        c = c + (np.asarray(s.up, float) * up + np.asarray(s.down, float) * (1 - up)) * ao[:, None]
        for l in s.lamps:
            v = l.p - P; r2 = (v * v).sum(1); r = np.sqrt(r2)
            k = np.clip((v * N).sum(1) / r + .15 + wrap, 0, 1) / (r2 + l.size)
            if l.shadow:
                k = k * shadow(s.occ or s.m, P, N, l.p, True, 200., 10., 40)
            c = c + k[:, None] * l.col * (.4 + .6 * ao[:, None])
        return c * alb

    def air(s, col, ro, rd, T):
        """Fog between the eye and the thing, tinted by the sun and lamps."""
        t = np.minimum(T, s.far * 1.0)
        dy = rd[:, 1] * s.fog_fall
        dy = np.where(np.abs(dy) < 1e-5, 1e-5, dy)
        amt = s.fog * np.exp(-np.clip((ro[:, 1] - s.fog_base) * s.fog_fall, -3, 50)) * (1 - np.exp(np.clip(-dy * t, -50, 6))) / dy
        a = 1 - np.exp(-np.clip(amt, 0, 30))
        a = np.where(T > s.far, a * s.sky_fog, a)
        g = np.clip(rd @ s.sun, 0, 1) ** s.fog_pow
        fc = mix(np.asarray(s.fog_col, float), np.asarray(s.fog_sun, float), g)
        col = mix(col, fc, a)
        for l in s.lamps:
            if l.haze:
                v = l.p - ro; b = (v * rd).sum(1)
                q = np.sqrt(np.maximum((v * v).sum(1) - b * b, 0) + .05 + l.size * .5)
                k = (np.arctan((t - b) / q) + np.arctan(b / q)) / q
                col = col + k[:, None] * l.col * l.haze
        return col
    sky_fog = 1.

    def shade(s, ro, rd, level=0, start=None):
        if start is None:
            start = np.full(len(rd), .05)
        T, M = trace(s.m, ro, rd, float(s.far), s.steps, s.stride, start)
        col = np.zeros_like(rd)
        hit = np.flatnonzero(M > 0); miss = np.flatnonzero(M == 0)
        if len(miss):
            col[miss] = s.sky(rd[miss])
        if len(hit):
            P = ro[hit] + rd[hit] * T[hit, None]
            N0 = normals(s.m, P, T[hit])
            q = s.look(P, N0, M[hit], T[hit])
            N = unit(N0 + q['bump']) if 'bump' in q else N0
            ao = occlusion(s.m, P, N0, s.ao)
            on = np.asarray(s.sun_col).max() > 0
            sh = shadow(s.occ or s.m, P, N0, s.sun, False, float(s.shadow_far), float(s.shadow_soft), 56) if on else np.zeros(len(P))
            c = s.light(P, N, q['alb'], ao, sh, q.get('wrap', 0.), q.get('back', 0.))
            if 'spec' in q:                       # damp or polished highlight
                hv = unit(s.sun - rd[hit])
                k = np.clip((N * hv).sum(1), 0, 1) ** q.get('gloss', 40) * sh
                c = c + (k * q['spec'])[:, None] * np.asarray(s.sun_col)
            if 'emit' in q:
                c = c + q['emit']
            if 'refl' in q and level == 0:
                w = np.flatnonzero(q['refl'] > .02)
                if len(w):
                    d = rd[hit][w]; n = unit(q.get('rn', N)[w])
                    cs = np.clip(-(d * n).sum(1), 0, 1)
                    r = d - 2 * (d * n).sum(1)[:, None] * n
                    r[:, 1] = np.maximum(r[:, 1], .015)
                    rc, _ = s.shade(P[w] + N0[w] * .03, unit(r), 1)
                    f = q['refl'][w] * (.12 + .88 * (1 - cs) ** 4)
                    c[w] = mix(c[w], rc, f)
            col[hit] = c
        return s.air(col, ro, rd, T), T

    # --- whole picture
    def render(s):
        w, h = s.w, s.h
        rd = s.rays(w, h); ro = np.tile(s.E, (len(rd), 1))
        q = 8; lr = s.rays(w // q, h // q)
        t0 = scout(s.m, ro[:len(lr)], lr, float(s.far), s.steps, s.stride, q * .75 / s.foc)
        t0 = cv2.erode(t0.reshape(h // q, w // q), np.ones((3, 3)))
        t0 = np.maximum(np.repeat(np.repeat(t0, q, 0), q, 1).ravel(), .05)
        col, T = s.shade(ro, rd, 0, t0)
        img = col.reshape(h, w, 3).copy(); zb = T.reshape(h, w).copy()
        s.draw_dabs(img, zb)
        if s.shaft:
            k, c, far, base, fall, gust = s.shaft
            q = 5; lw, lh = w // q, h // q
            lr = s.rays(lw, lh)
            lz = cv2.erode(cv2.resize(zb, (lw, lh), interpolation=cv2.INTER_NEAREST), np.ones((2, 2)))
            v = shafts(s.occ or s.m, np.tile(s.E, (len(lr), 1)), lr, lz.ravel(), s.sun, far, 28, base, fall, gust, 3)
            g = 1 + 2.5 * np.clip(lr @ s.sun, 0, 1) ** 4
            v = cv2.GaussianBlur((v * g).reshape(lh, lw), (0, 0), 1.3)
            img += cv2.resize(v, (w, h), interpolation=cv2.INTER_CUBIC)[..., None].clip(0) * vec(*c) * k
        img = s.after(img, zb)
        return s.finish(np.maximum(img, 0))

    def draw_dabs(s, img, zb):
        """Light, fog and draw the dabs a place asks for. Sets marked `late`
        (motes, birds, snow) are kept back and touched in after the painting."""
        sets = s.dabs()
        s.late, s.zb = None, zb
        for late in (False, True):
            part = [d for d in sets if bool(d.get('late')) == late]
            if part:
                s.draw_set(part, img, zb, late)

    def draw_set(s, sets, img, zb, late):
        X = []
        for d in sets:
            P, N, a, b, ang, alb, al = (d[k] for k in ('P', 'N', 'a', 'b', 'ang', 'alb', 'al'))
            x, y, z, t = s.project(P)
            r = np.maximum(a, b) / np.maximum(z, .1) * s.foc
            ok = np.flatnonzero((z > .3) & (x > -r) & (x < s.w + r) & (y > -r) & (y < s.h + r) & (t < s.far))
            if not len(ok):
                continue
            P, N, a, b, ang, alb, al, x, y, z, t = (q[ok] for q in (P, N, a, b, ang, alb, al, x, y, z, t))
            rd = (P - s.E) / t[:, None]
            if 'emit' in d:
                c = d['emit'][ok]
            else:
                sh = shadow(s.occ or s.m, P, N * 0 + s.sun * .3, s.sun, False, float(s.shadow_far), 6., 40)
                ao = d['ao'][ok] if 'ao' in d else np.ones(len(ok))
                c = s.light(P, N, alb, ao, sh * ao, .35, d.get('back', .5))
            c = s.air(c, np.tile(s.E, (len(ok), 1)), rd, t)
            k = s.foc / z
            X.append((x, y, a * k, b * k, ang, c, al, t))
        x, y, a, b, ang, c, al, t = (np.concatenate(q) for q in zip(*X))
        o = np.argsort(-t)
        if late:
            s.late = [q[o] for q in (x, y, a, b, ang, s.film(c * s.exposure), al, t)]
            return
        splat(img, zb, x[o], y[o], a[o], b[o], ang[o], c[o], al[o], t[o], .35)

    def film(s, c):
        """Light to display colours: film curve, gamma, contrast. Half of it
        works on brightness alone, so fire and sun stay warm instead of white."""
        f = lambda q: q * (2.51 * q + .03) / (q * (2.43 * q + .59) + .14)
        top = c.max(-1, keepdims=True)
        c = .45 * f(c) + .55 * f(top) * c / np.maximum(top, 1e-6)
        c = np.clip(c, 0, 1) ** (1 / 2.2)
        return c + (c * c * (3 - 2 * c) - c) * s.contrast

    def finish(s, img):
        k = s.w / 1280
        img = img * s.exposure
        hot = np.maximum(img - .75, 0); hot = hot / (1 + hot.max(2, keepdims=True) * .12)
        for r, a in ((4, .5), (14, .35), (48, .3), (120, .2)):
            img = img + cv2.GaussianBlur(hot, (0, 0), r * k) * a * s.bloom * 4
        img = s.film(img)
        img = paint(img.astype(np.float64), s.seed * 10, s.keep, k * .8)
        if s.late:
            was = img.copy()
            splat(img, s.zb.copy(), *s.late, .35)
            img += cv2.GaussianBlur(np.maximum(img - was, 0), (0, 0), 3.5 * k) * .9      # tiny halos
        # grade
        l = (img @ np.array([.3, .59, .11]))[..., None]
        img = l + (img - l) * s.sat
        img = img * mix(vec(*s.lo), vec(*s.hi), smooth(.05, .75, l[..., 0]).ravel()).reshape(img.shape)
        # calm, dark lower left for the title, and a vignette
        yy, xx = np.mgrid[0:s.h, 0:s.w]; u, v = xx / s.w, yy / s.h
        c = smooth(.62, .05, u) * smooth(.38, .95, v)
        img = img * (1 - s.calm * c)[..., None]
        r = ((u - .54) * 1.05) ** 2 + ((v - .48) * .95) ** 2
        img = img * (1 - s.vig * smooth(.10, .50, r))[..., None]
        out = cv2.resize(np.clip(img, 0, 1), (W, H), interpolation=cv2.INTER_AREA)
        soft = cv2.GaussianBlur(out, (0, 0), 1.)
        out = out + (out - soft) * .35
        g = cv2.GaussianBlur(np.random.default_rng(5).normal(0, 1, (H, W)), (0, 0), .7)
        return np.clip(out + (g * .011)[..., None], 0, 1)


# ---------------------------------------------------------------- dab makers
def pack(P, N, a, b, ang, alb, al=1., **kw):
    n = len(P); f = lambda q: np.broadcast_to(np.asarray(q, float), (n,)).copy()
    alb = np.broadcast_to(np.asarray(alb, float), (n, 3)).copy()
    return dict(P=P, N=N, a=f(a), b=f(b), ang=f(ang), alb=alb, al=f(al), **kw)


def foliage(rng, C, R, n, size, cols, back=.8, squash=.7, al=.95):
    """Leaf clumps: C centres, R radii, n dabs each. Inner leaves are darker."""
    k = np.repeat(np.arange(len(C)), n)
    d = unit(rng.normal(size=(len(k), 3)))
    r = rng.uniform(.35, 1, len(k)) ** .5
    r *= .75 + .5 * fbm_a(d * 2 + C[k] * 3.1, 1.3, 3)
    P = C[k] + d * (R[k] * r)[:, None] * (1, squash, 1)
    N = unit(d + rng.normal(size=d.shape) * .35 + (0, .25, 0))
    cols = np.array(cols); c = cols[rng.integers(0, len(cols), len(k))] * rng.uniform(.7, 1.25, (len(k), 1))
    ao = (.25 + .75 * smooth(.4, 1., r)) * (.55 + .45 * smooth(-.8, .6, d[:, 1]))
    s = size * rng.uniform(.6, 1.4, len(k))
    return pack(P, N, s, s * .5, rng.uniform(0, 3.1, len(k)), c, al, ao=ao, back=back)


def grass(rng, P, h, cols, lean=.35, back=.8, w=.09):
    """Blades standing at P, h tall."""
    n = len(P); cols = np.array(cols); hh = h * rng.uniform(.5, 1.3, n)
    c = cols[rng.integers(0, len(cols), n)] * rng.uniform(.65, 1.3, (n, 1))
    N = unit(rng.normal(size=(n, 3)) * .6 + (0, 1, 0))
    return pack(P + (0, 1, 0) * hh[:, None] * .5, N, hh * .55, w * hh ** .5, math.pi / 2 + rng.normal(0, lean, n), c, .95,
                ao=np.full(n, .75), back=back)


def sparks(rng, lo, hi, n, size, col, al=.9):
    P = rng.uniform(lo, hi, (n, 3)); s = size * rng.uniform(.4, 1.5, n)
    return pack(P, P * 0 + (0, 1, 0), s, s, 0, (0, 0, 0), al, emit=np.asarray(col) * rng.uniform(.3, 1.4, (n, 1)), late=True)


def clouds(rd, scale, cover, soft, sun, seed=0., height=.10, warp=1.):
    """Cloud amount and how lit it is, for sky directions."""
    q = 1 / (np.maximum(rd[:, 1], 0) + height)
    P = np.stack([rd[:, 0] * q * scale + seed, np.full(len(rd), seed * 1.7), rd[:, 2] * q * scale], 1)
    P[:, 0] += warp * fbm_a(P + 40, 1., 3); P[:, 2] += warp * fbm_a(P + 80, 1., 3)
    a = fbm_a(P, 1., 6)
    s = unit(vec(sun[0], 0, sun[2]) + 1e-6) * .28
    b = fbm_a(P + s, 1., 5)
    return smooth(cover, cover + soft, a), np.clip((a - b) * 4 + .5, 0, 1)


def bricks(u, v, bw, bh):
    """Brick pattern: mortar mask 0..1 and one random number per brick."""
    r = np.floor(v / bh); uu = u / bw + (r % 2) * .5
    c = np.floor(uu); fu = np.abs(uu - c - .5) * bw; fv = np.abs(v / bh - r - .5) * bh
    e = np.minimum(bw / 2 - fu, bh / 2 - fv)
    k = np.sin(c * 127.1 + r * 311.7) * 43758.5453
    return smooth(.015, .05, e), k - np.floor(k)


def wall_uv(P, N):
    """Coordinates along a wall for patterns: sideways and up."""
    u = np.where(np.abs(N[:, 0]) > np.abs(N[:, 2]), P[:, 2], P[:, 0])
    return u, P[:, 1]


def stone(P, N, col, f=.35, dark=.55, moss=None, bump=.5):
    """Weathered stone: blotches, cracks, optional growth on top faces."""
    a = fbm_a(P, f, 5); r = ridge_a(P + 9, f * 2.2, 4)
    alb = np.asarray(col) * (dark + (1.5 - dark) * a * 1.4)[:, None] * (1.15 - .5 * smooth(.55, .8, r))[:, None]
    if moss is not None:
        k = smooth(.35, .8, N[:, 1] + (a - .5) * 1.2)
        alb = mix(alb, np.asarray(moss) * (.6 + a)[:, None], k)
    return dict(alb=alb, bump=-bump * bump_a(P, f * 5, 3))


# ================================================================ the ten places
# Materials are numbers returned by each world: `look` turns them into paint.

# ---------------------------------------------------------------- shallows
@jit
def sand_h(x, z):
    h = 1.25 - .052 * (z + 6) + .55 * (noise(x * .11, 3., z * .11) - .5)
    h += .10 * (fbm(x * .5, 1., z * .8, 3) - .5) + .012 * math.sin(z * 9 + 3 * noise(x * .6, 0., z * .3))
    # the tide pool
    d = math.sqrt(((x - 6.4) / 3.6) ** 2 + ((z + 1.5) / 2.1) ** 2) + .55 * (noise(x * .7, 8., z * .7) - .5)
    return h - .8 * step01(1.15, .55, d)


@world
def m_shallows(x, y, z):
    d = (y - sand_h(x, z)) * .8; m = 1
    # the sea and the pool are flat water
    wave = .10 * (noise(x * .16, 0., z * .5) - .5) + .28 * step01(24., 60., z) * (noise(x * .06, 5., z * .22) - .5)
    w = y - wave
    if (x - 6.4) ** 2 / 26 + (z + 1.5) ** 2 / 10 < 1:
        w = y - .60
    elif z < 10:
        w = max(w, 10 - z)
    if w < d:
        d = w; m = 2
    # rocks round the pool
    for i in range(9):
        a = i * .74 + .3
        rx = x - 6.4 - 4.6 * math.cos(a) * (1 + .2 * hash3(i, 2, 2)); rz = z + 1.5 - 2.7 * math.sin(a)
        r = .28 + .75 * hash3(i, 1, 5) ** 2
        if rz * rz + rx * rx < 9:
            q = math.sqrt(rx * rx + (y - .72) ** 2 * 2.2 + rz * rz) - r - .45 * r * (fbm(x * 1.6, y * 1.6, z * 1.6, 3) - .5)
            if q * .7 < d:
                d = q * .7; m = 3
    # the wreck, lying over on one side
    X, Z = rot(x - 7.5, z - 17.5, .62)
    X, Y = rot(X, y + .9, -.24)
    Y, Z2 = rot(Y, Z, .05)
    q = box(X, Y - 4, Z2, 6.5, 7, 13.5)
    if q < 1.5:
        s = clamp(Z2 / 12., -1., 1.)
        R = 4.1 * (1 - .55 * s * s)                    # hull narrows to the ends
        i = int(math.floor(Z2 / 1.55 + .5)); i = max(-7, min(7, i))
        g = Z2 - i * 1.55
        top = 3.0 + 4.3 * hash3(i + 20, 3 if X > 0 else 4, 1) - (1.6 if X < 0 else 0)
        l = math.sqrt((X * 1.0) ** 2 + (Y - R) ** 2)
        rib = math.sqrt(max(abs((l if Y < R else abs(X)) - R + .045 * max(Y - R, 0.) ** 2) - .10 - .012 * max(6 - Y, 0.), 0.) ** 2 + max(abs(g) - .11, 0.) ** 2) - .07
        rib = max(rib, Y - top)
        keel = box(X, Y + .1, Z2, .22, .3, 12.5) - .03
        # planking left on the seaward side and low down
        lim = (4.1 if X > 0 else 1.5) * (.35 + .9 * noise(Z2 * .35, 2., 7.)) + .5 * math.floor(noise(Z2 * 1.1, 4., 1.) * 3)
        k = math.floor(Y / .42); gap = .028 * step01(.17, .21, abs(Y / .42 - k - .5) * .42)
        pl = max(abs(l - R - .25) - .05 + gap, Y - lim, abs(Z2) - 11.4)
        if Y > R:
            pl = 1.
        stem = cap(X, Y, Z2, 0., 0., 12.3, 0., 3.2, 14.4, .2)
        stem = smin(stem, cap(X, Y, Z2, 0., 3.2, 14.4, 0., 7.4, 15., .17), .2)
        mast = cap(X, Y, Z2, .3, .4, -1.8, -2.6, 11.0, -3.6, .2)
        yard = cap(X, Y, Z2, -4.3, 8.2, -1.9, .7, 7.2, -4.6, .1)
        q = min(rib, keel, pl, stem, mast, yard) * .7
        if q < d:
            d = q; m = 4
    elif q < d:
        d = q - 1.0
    # sea stacks and a headland
    for i in range(5):
        cx = -46. + i * 15 - (i == 4) * 5 + 90 * (i > 2); cz = 78. + 22 * hash3(i, 9, 9); hh = 7 + 15 * hash3(i, 4, 6)
        q = cone(x - cx - .10 * y * math.sin(i * 2.), y + 2, z - cz, 5.5 + hh * .22, .6 + hh * .05, hh)
        if q < 6:
            q = (q - 7.5 * (fbm(x * .11, y * .10, z * .11, 4) - .4) - 2.4 * (ridge(x * .3, y * .12, z * .3, 3) - .4)) * .5
        if q < d:
            d = q; m = 3
    q = figure(x + 4.6, y - sand_h(-4.6, 11.), z - 11., 1.75)
    if q < d:
        d = q; m = 5
    return d, m


class Shallows(Scene):
    """Grey storm beach. The one break in the cloud sits behind the wreck."""
    seed = 11
    m = staticmethod(m_shallows)
    eye, at, fov = (-1.6, 4.3, -12.5), (3.2, 2.5, 12), 60
    sun, sun_col = (.33, .16, 1), vec(1., .78, .56) * 3.0
    up, down = vec(.36, .45, .50) * .62, vec(.20, .19, .17) * .5
    far, steps, shadow_soft = 420, 190, 9
    fog, fog_fall, fog_base = .0052, .035, 0
    fog_col, fog_sun, fog_pow = vec(.27, .34, .37), vec(1.0, .78, .56), 30
    lamps = [Lamp((6.4, .42, -1.5), rgb('#4fe0c4', .9), .010, size=1.2), Lamp((-4.15, 1.35, 10.7), rgb('#ffa348', 1.4), .035, size=.1)]
    sky_fog = .25
    bloom = .10
    exposure = .58
    lo, hi, sat = (.93, 1.02, 1.05), (1.03, 1.0, .95), .95

    def sky(s, rd):
        y = np.clip(rd[:, 1], 0, 1)
        g = np.clip(rd @ s.sun, 0, 1)
        base = mix(vec(.33, .43, .47), vec(.08, .125, .16), smooth(0, .40, y))
        base = mix(base, vec(1.4, 1.0, .68), g ** 40 * .9) + (g ** 110)[:, None] * vec(3, 2.1, 1.2)
        a, l = clouds(rd, .62, .26, .20, s.sun, 4.2, .12, 1.5)
        a = a * (1 - .8 * g ** 60) * smooth(.0, .05, y)
        dark = mix(vec(.035, .058, .075), vec(.28, .36, .40), l ** 1.4)
        dark = dark + ((l ** 2) * g ** 12)[:, None] * vec(1.0, .68, .42)
        c = mix(base, dark, a * .93)
        rain = smooth(.45, .75, fbm_a(np.stack([rd[:, 0] * 5 + rd[:, 1] * 2, rd[:, 1] * .3, rd[:, 2] * 0], 1), 1.6, 3)) * smooth(.30, .05, y)
        return mix(c, vec(.17, .21, .235), rain * .5 * (1 - g ** 8))

    def look(s, P, N, M, T):
        n = len(P); alb = np.zeros((n, 3)); refl = np.zeros(n); bump = np.zeros((n, 3)); emit = np.zeros((n, 3)); rn = N.copy()
        a = fbm_a(P, .35, 5); fine = fbm_a(P * (1, 1, 2.2), 2.4, 4)
        q = M == 1
        wet = smooth(1.30, .55, P[:, 1] + (a - .5) * 2.4)
        alb[q] = (mix(vec(.34, .29, .23), vec(.10, .10, .095), wet) * (.6 + .8 * fine)[:, None])[q]
        refl[q] = (wet * .85)[q]
        rn[q] = (N * (.25, 1, .25) + bump_a(P, 1.1, 2) * (.05, 0, .05))[q]
        bump[q] = (-.25 * bump_a(P, 3., 3))[q]
        q = M == 2
        pool = q & (P[:, 2] < 5) & (P[:, 0] > 0)
        alb[q] = vec(.03, .06, .065); refl[q] = 1.; refl[pool] = .45
        w = bump_a(P * (1, 1, 2.5), .55, 4)
        k = np.where(pool, .012, .05 + .1 * smooth(15, 60, P[:, 2]))
        rn[q] = (vec(0, 1, 0) + w * (1, 0, 1) * k[:, None])[q]
        # foam where the sea thins out, and broken crests
        edge = P[:, 2] - 19 - 6 * (fbm_a(P * (.12, 0, .05), 1., 3) - .5) * 2
        lines = np.sin(edge * .62 + 4 * fbm_a(P * (.25, 0, .25), 1., 3))
        lace = smooth(.50, .62, ridge_a(P * (1, 0, 1.8), .8, 4))
        foam = smooth(.72, .98, lines) * smooth(60, 24, P[:, 2]) * (.35 + .65 * lace) + smooth(3.5, .0, np.abs(edge + 2)) * lace * .8
        foam = np.clip(foam, 0, 1) * (q & ~pool)
        alb = mix(alb, vec(.62, .66, .65), foam); refl = refl * (1 - foam * .85)
        deep = ridge_a(P, 1.3, 3)
        emit[pool] = (rgb('#3fd8bb', .42) * (.45 + 1.6 * smooth(.45, .8, deep))[:, None])[pool]
        q = M == 3
        st = stone(P, N, (.15, .155, .16), .5, .4, (.09, .12, .06), .5)
        alb[q] = st['alb'][q]; bump[q] = st['bump'][q]
        q = M == 4
        grain = fbm_a(P * (3, .8, 3), 1.6, 4)
        alb[q] = (vec(.115, .085, .065) * (.35 + 1.5 * grain)[:, None])[q]
        bump[q] = (-.5 * bump_a(P * (2, .6, 2), 2.2, 3))[q]
        alb[M == 5] = rgb('#5b2a20') * .8
        spec = np.where(M == 1, wet * .5, np.where(M == 4, .35, np.where(M == 3, .4, 0)))
        return dict(alb=alb, refl=refl, rn=rn, bump=bump, emit=emit, spec=spec, gloss=26)

    def dabs(s):
        r = s.rng; out = []
        # weed and shells on the sand
        P = np.stack([r.uniform(-14, 16, 1500), np.zeros(1500), r.uniform(-7, 12, 1500)], 1)
        P = P[fbm_a(P, .35, 3) > .47]
        P[:, 1] = [sand_h(a, c) + .02 for a, _, c in P]
        P = P[P[:, 1] > .15]
        out.append(pack(P, P * 0 + (0, 1, 0), .13 * r.uniform(.3, 1.4, len(P)), .03, r.normal(0, .4, len(P)), (.06, .06, .04), .85))
        return out + [birds(r, (-3, 12, 34), (12, 4, 14), 7, .6, (.05, .06, .07)), birds(r, (-20, 16, 60), (14, 4, 10), 9, .8, (.09, .11, .12))]


def birds(r, c, spread, n, size, col):
    """Two short strokes make a bird."""
    C = vec(*c) + r.normal(size=(n, 3)) * np.array(spread) * .5
    a = r.uniform(.15, .7, n); s = size * r.uniform(.6, 1.2, n)
    P = np.concatenate([C + np.stack([s * .75, s * .1, s * 0], 1), C - np.stack([s * .75, -s * .1, s * 0], 1)])
    ang = np.concatenate([-a, a + r.uniform(-.1, .2, n)])
    return pack(P, P * 0 + (0, 1, 0), np.tile(s * .85, 2), np.tile(s * .15, 2), ang, 0, .9, emit=np.tile(vec(*col), (2 * n, 1)), late=True)


# ---------------------------------------------------------------- keep
@jit
def crenel(u, y, top, w, h):
    """Cuts gaps in a wall top: returns the wall height at sideways place u."""
    k = u / w - math.floor(u / w)
    return top + (h if k < .56 else 0.)


@jit
def tower(x, y, z, r, h, broken, seed):
    """Round tower with a flared, notched crown. broken eats the top away."""
    if y < -8:
        return math.sqrt(x * x + z * z) - r
    q = math.sqrt(x * x + z * z)
    a = math.atan2(z, x)
    d = cone(x, y, z, r * 1.12, r, h)
    crown = max(q - r * 1.2, abs(y - h) - .9)
    u = a * r * 1.2
    crown = min(crown, max(abs(q - r * 1.05) - r * .15, abs(y - h - 1.6) - (.95), .3 - abs(u / 1.5 - math.floor(u / 1.5) - .5) * 1.5 + .12))
    d = min(d, crown)
    if broken > 0:
        cut = y - (h + 2 - broken * (.3 + 1.5 * noise(a * 1.1 + seed, seed, 0.)) - .9 * noise(x * 1.1, y * .8, z * 1.1))
        d = max(d, cut * .55)
    return d


@world
def m_keep(x, y, z):
    # sea
    d = y - .18 * (noise(x * .13, 1., z * .33) - .5) - .06 * noise(x * .6, 0., z * 1.1); m = 2
    # the cliff
    q = box(x - 27, y - 5, z - 64, 24, 9.5, 17) - 2
    if q < 9:
        s = 17 * (fbm(x * .085 + .4, y * .030, z * .085, 3) - .47) + 4.2 * (ridge(x * .17, y * .06, z * .17, 4) - .45)
        q = (q + s * step01(16.8, 9., y) - .02 * max(0., 13 - y) ** 2) * .5
    if q < d:
        d = q; m = 1
    # a second stack for the broken bridge
    q = cone(x + 25, y + 2, z - 66, 10.5, 6.2, 17.6)
    if q < 6:
        q = (q - (8 * (fbm(x * .11, y * .05, z * .11, 4) - .45) + 2 * (ridge(x * .25, y * .1, z * .25, 3) - .45)) * step01(15.6, 10., y)) * .5
    if q < d:
        d = q; m = 1
    # foreground skerries
    q = box(x + 29, y + 1.0, z - 6, 8.5, 1.5, 4.5)
    if q < 5:
        q = (q - 2.1 * (fbm(x * .42, y * .5, z * .42, 4) - .42)) * .6
    if q < d:
        d = q; m = 1
    # the fort
    b = box(x - 22, y - 26, z - 62, 42, 26, 16)
    if b > 3:
        if b - 1 < d:
            d = b - 1; m = 3
        return d, m
    Y = y - 15.5
    f = 1e9
    # curtain walls: front, back
    front = max(abs(x - 26) - 20, abs(z - 52 - 1.2 * noise(x * .1, 0., 0.)) - 1.3, Y - crenel(x, y, 7.4 - 4.2 * step01(.62, .74, noise(x * .16, 9., 0.)), 1.9, 1.15), -Y - 3)
    gate = max(math.sqrt(max(abs(x - 17.5) - .0, 0.) ** 2 + max(Y - 2.6, 0.) ** 2) - 1.9, abs(z - 52) - 3)
    f = max(front, -gate)
    f = min(f, max(abs(x - 7.5) - 1.2, abs(z - 61) - 10, Y - crenel(z, y, 6.6, 1.9, 1.1), -Y - 3))
    f = min(f, tower(x - 7, Y, z - 52, 3.1, 11.5, 0., 1.))
    f = min(f, tower(x - 13.2, Y, z - 51.4, 1.9, 9.8, 0., 1.), tower(x - 21.8, Y, z - 51.4, 1.9, 9.8, 3.0, 4.))
    f = min(f, tower(x - 36.5, Y, z - 53, 3.8, 14.5, 9.0, 7.))
    # the great keep, stepped, with one tall turret
    k = max(box(x - 24.5, Y - 8, z - 64, 6.2, 9.0, 6), Y - crenel(x + z, y, 15.8, 2.1, 1.3))
    k = min(k, max(box(x - 17, Y - 5, z - 65, 3.5, 6.5, 5), Y - crenel(x + z, y, 10.4, 1.9, 1.1)))
    bite = math.sqrt((x - 31.5) ** 2 + (Y - 18.5) ** 2 + (z - 62) ** 2) - 6.8 - 2.4 * noise(x * .5, y * .5, z * .5)
    k = max(k, -bite)
    f = min(f, k, tower(x - 20.2, Y, z - 61.5, 2.3, 22.0, 0., 2.))
    c = cone(x - 20.2, Y - 23.5, z - 61.5, 2.5, .05, 6.4)
    # buttresses and corner lines
    u = x - 26; u -= 4.2 * math.floor(u / 4.2 + .5)
    f = min(f, max(box(u, Y - 1, z - 50.6 + .18 * Y, .55, 4.2, .9), abs(x - 30) - 14))
    # bridge towards the stack, its middle fallen into the sea
    top = 14.6
    w = box(x + 7, y - top, z - 58, 14, .8, 1.7)
    px = x + 7.2; i = math.floor(px / 6.4 + .5); u = px - 6.4 * i
    pier = box(u, y - 6, z - 58, .95, 8.6, 1.5)
    arch = max(box(u - 3.2 * (1 if u > 0 else -1), y - 12.4, z - 58, 3.2, 2.2, 1.6), 3.0 - math.sqrt((abs(u) - 3.2) ** 2 + (y - 10.8) ** 2))
    br = max(min(w, pier, arch), abs(px) - 13.5)
    hole = math.sqrt((x + 7.6) ** 2 * .9 + (y - 14) ** 2 * .45 + (z - 58) ** 2 * .1) - 3.5 - 1.6 * noise(x * .8, y * .8, z * .5)
    f = min(f, max(br, -hole))
    if f < 1:
        f = f * .8 - .10 * (noise(x * 1.3, y * 1.9, z * 1.3) - .5)
    if f < d:
        d = f; m = 3
    if c < d:
        d = c * .9; m = 4
    return d, m


@world
def m_boat(x, y, z):
    """The keep's world plus the rowing boat in front of it."""
    d, m = m_keep(x, y, z)
    X = x + 1.6; Z = z - 4; X, Z = rot(X, Z, .35)
    r = math.sqrt(X * X + (y - .5) ** 2 + Z * Z)
    if r < 4:
        w = .66 * (1 - (X / 2.2) ** 2)
        hull = max(math.sqrt((Z) ** 2 + ((y - .42 - .05 * X * X) * 1.1) ** 2) - max(w, .02), y - .42 - .06 * X * X)
        hull = max(hull, -(math.sqrt(Z ** 2 + ((y - .52 - .05 * X * X) * 1.1) ** 2) - max(w, .02) + .08)) * .6
        if hull < d:
            d = hull; m = 5
        f = figure(X - .25, y - .22, Z, 1.55)
        if f < d:
            d = f; m = 6
        f = min(cap(X, y, Z, -1.75, .7, 0., -1.75, 1.75, 0., .035), cap(X, y, Z, .1, .85, -.2, -.9, .02, -1.9, .035))
        if f < d:
            d = f; m = 5
    elif r - 3.5 < d:
        d = r - 3.5
    return d, m


class Keep(Scene):
    """Ruined sea fort on a cliff at dusk, seen from the water."""
    seed = 21
    m = staticmethod(m_boat)
    eye, at, fov = (-7, 5.2, -46), (9.5, 18.5, 50), 55
    sun, sun_col = (-.93, .20, .10), vec(1.3, .58, .27) * 3.4
    up, down = vec(.20, .30, .44) * .62, vec(.26, .19, .17) * .40
    far, steps, stride, shadow_soft = 420, 220, .85, 12
    shadow_far = 120
    fog, fog_fall, fog_base = .0032, .05, 0
    fog_col, fog_sun, fog_pow = vec(.20, .25, .32), vec(1.25, .58, .30), 3
    lamps = [Lamp((-3.35, 1.85, 4.6), rgb('#ffb055', 4), .05, size=.05), Lamp((17.5, 18.5, 49.6), rgb('#ff9440', 14), .012, size=1)]
    sky_fog = .3
    bloom = .13
    exposure = .55
    lo, hi, sat = (.90, .99, 1.10), (1.06, 1.0, .92), 1.08

    def sky(s, rd):
        y = np.clip(rd[:, 1], 0, 1); g = np.clip(rd @ s.sun, 0, 1)
        warm = smooth(-.35, .75, rd @ unit(vec(s.sun[0], 0, s.sun[2])))
        c = mix(mix(vec(.30, .26, .30), vec(1.1, .46, .20), warm), mix(vec(.16, .19, .27), vec(.42, .33, .34), warm), smooth(0, .22, y))
        c = mix(c, vec(.055, .095, .17), smooth(.12, .62, y))
        c = c + (g ** 9)[:, None] * vec(.9, .38, .12) + (g ** 220)[:, None] * vec(6, 3.2, 1.3)
        a, l = clouds(rd, .42, .36, .26, s.sun, 12.4, .09, 1.6)
        lit = mix(vec(.085, .10, .15), vec(.50, .25, .20), l) + ((l ** 2) * (warm ** 2 * .7 + .08))[:, None] * vec(2.0, .75, .28)
        c = mix(c, lit, a * smooth(.02, .14, y) * .92)
        return c

    def look(s, P, N, M, T):
        n = len(P); emit = np.zeros((n, 3)); refl = np.zeros(n); rn = N.copy()
        st = stone(P * (1, 1, 1), N, (.20, .18, .17), .16, .4, (.10, .115, .055), .8)
        alb, bump = st['alb'], st['bump']
        # strata on the cliff
        q = M == 1
        lay = fbm_a(P * (.25, 2.2, .25), .5, 4)
        alb[q] *= (.55 + .9 * lay)[q][:, None]
        alb[q] = mix(alb, vec(.03, .035, .035), smooth(2.6, .3, P[:, 1]) * .8)[q]
        # masonry
        q = M == 3
        u, v = wall_uv(P, N); e, k = bricks(u, v, 1.25, .62)
        alb[q] = (st['alb'] * (1.25, 1.15, 1.05) * ((.62 + .38 * e) * (.72 + .5 * k))[:, None])[q]
        streak = smooth(.45, .75, fbm_a(P * (1.4, .10, 1.4), 1., 3))
        alb[q] *= (1 - .45 * streak)[q][:, None]
        # a few warm windows
        side = np.abs(N[:, 1]) < .4
        cu = np.floor(u / 2.6); cv = np.floor((v - 15.5) / 3.6)
        on = np.modf(np.abs(np.sin(cu * 91.7 + cv * 47.3) * 9301.7))[0]
        fu = np.abs(u / 2.6 - cu - .5) * 2.6; fv = (v - 15.5) / 3.6 - cv - .5
        win = q & side & (cv >= 1) & (fu < .30) & (np.abs(fv) * 3.6 < .85)
        alb[win] *= .1
        emit[win & (on > .66)] = rgb('#ff9a42', 3.4)
        q = M == 4; alb[q] = vec(.07, .09, .10)
        q = M == 5; alb[q] = vec(.13, .08, .05)
        q = M == 6; alb[q] = vec(.12, .035, .03)
        q = M == 2
        w = bump_a(P * (1, 1, 2.6), .42, 4)
        rn[q] = (vec(0, 1, 0) + w * (1, 0, 1) * (.055 + .06 * smooth(10, 90, P[:, 2]))[:, None])[q]
        refl[q] = 1; alb[q] = vec(.012, .03, .04)
        foam = q * smooth(.5, .7, ridge_a(P * (1, 0, 1.5), .5, 4)) * smooth(9, 1, np.abs(np.hypot((P[:, 0] - 27) / 24, (P[:, 2] - 64) / 17) - 1.07) * 14)
        alb = mix(alb, vec(.5, .5, .52), foam * .8); refl *= 1 - foam * .8
        return dict(alb=alb, bump=bump * (M != 2)[:, None], emit=emit, refl=refl, rn=rn, spec=np.where(M == 1, .25, .05), gloss=18)

    def dabs(s):
        r = s.rng
        return [birds(r, (12, 36, 50), (24, 9, 10), 13, .85, (.05, .05, .07)), birds(r, (-14, 24, 70), (16, 6, 10), 8, .9, (.10, .08, .09))]


# ---------------------------------------------------------------- glades
GL_TREES = np.array([[-9.5, 3, .95], [-14, 11, 1.2], [-6.5, 17, .75], [12.5, 1.5, 1.05], [17, 10, 1.3], [15, 19, .9], [-11, 25, 1.], [-19, 20, 1.3],
                     [21, 26, 1.2], [-3.8, 33, .8], [11.5, 36, .9], [-16, 36, 1.2], [26, 38, 1.4], [-25, 32, 1.4], [6, 44, 1.], [-8, 46, 1.2], [18, 50, 1.3], [-24, 50, 1.5], [0, 56, 1.3], [30, 55, 1.6]])
GL_STAT = np.array([[-3.6, 13.0, .5], [.6, 16.8, .2], [8.6, 16.4, -.2], [11.2, 11.6, -.6]])


@jit
def glade_h(x, z):
    h = .55 + 1.3 * (fbm(x * .09, 2., z * .09, 3) - .45) + .16 * (noise(x * .7, 1., z * .7) - .5)
    d = math.sqrt(((x - 4.4) / 6.2) ** 2 + ((z - 14) / 6.4) ** 2) + .3 * (noise(x * .35, 4., z * .35) - .5)
    h -= 1.9 * step01(1.15, .55, d)
    # brook running towards us
    c = 3.2 + 1.3 * math.sin(z * .33)
    h -= .95 * step01(2.0, .5, abs(x - c)) * step01(11., 7., z)
    # the ledge the water falls from
    e = z - 22.8 - 2.4 * (noise(x * .22, 3., 1.) - .5) * 2 - .3 * math.exp(-((x - 4.6) / 2.2) ** 2)
    return h * step01(.5, -.6, e) + 7.6 * step01(-.6, 1.4, e)  + .10 * max(e, 0.)


GL_GAPS = np.array([[-3.6, 13, 2.7], [.6, 16.8, 2.7], [8.6, 16.4, 2.7], [11.2, 11.6, 2.6], [4.6, 20, 3.2], [-1.2, 9, 1.6], [14.5, 23, 3.6], [-9, 21, 2.6]])
GL_G = np.array([glade_h(a, b) for a, b, _ in GL_TREES])


@jit
def statue(x, y, z, s):
    """Hooded mourner on a stepped plinth."""
    d = min(box(x, y - .25, z, .85, .25, .85), box(x, y - .75, z, .62, .35, .62)) - .03
    Y = y - 1.1
    f = .05 * math.sin(math.atan2(z, x) * 8 + Y * .8)
    q = cone(x, Y, z, .60 + f, .30, 2.1)
    q = smin(q, math.sqrt(x * x + ((Y - 2.0) * 1.2) ** 2 + z * z) - .42, .25)
    q = smin(q, math.sqrt(x * x + ((Y - 2.62) * .85) ** 2 + (z + .06) ** 2) - .27, .16)
    q = max(q, -(math.sqrt(x * x + ((Y - 2.55) * .72) ** 2 + (z + .385) ** 2) - .155))
    q = min(q, math.sqrt(x * x + ((Y - 2.54) * .8) ** 2 + (z + .10) ** 2) - .15)
    q = smin(q, cap(x, Y, z, -.36, 1.9, 0., -.06, 1.35, -.48, .13), .12)
    q = smin(q, cap(x, Y, z, .36, 1.9, 0., .06, 1.35, -.48, .13), .12)
    if s > 0:                                   # one has lost its head
        q = max(q, .8 * (Y - 2.25) + .5 * x)
    return min(d, q * .8)


@world
def m_glades(x, y, z):
    top = 10.5 + .10 * max(z - 22, 0.)           # nothing of the ground is above this
    d = (y - glade_h(x, z)) * .5 if y < top + 1 else y - top; m = 1
    w = y - (.02 * (noise(x * 1.2, 0., z * 1.2) - .5)); 
    if z < 24 and w < d:
        d = w; m = 2
    # falling water
    q = (box(x - 4.6 - .3 * math.sin(y * .8), y - 3.9, z - 20.9 + .10 * y - .22 * noise(x * 3., y * .4, 0.), 1.5 + .05 * (8 - y), 4.1, .12)) * .7
    if q < d:
        d = q; m = 3
    for i in range(20):
        a, b, r = GL_TREES[i, 0], GL_TREES[i, 1], GL_TREES[i, 2]
        if (x - a) ** 2 + (z - b) ** 2 > (d + r * 2.6 + .7) ** 2:
            continue                              # too far away to matter
        X = x - a - .5 * math.sin(y * .17 + i); Z = z - b - .4 * math.cos(y * .15 + i * 2)
        q = math.sqrt(X * X + Z * Z)
        if q - r * 2.6 < d:
            g = GL_G[i]
            t = math.atan2(Z, X)
            R = r * (.62 + 1.1 * math.exp(-max(y - g, 0.) * .85) * (.75 + .4 * math.sin(t * 5 + i)) + .05 * math.sin(t * 11 + y * .3 + 2 * noise(x, y * .3, z)))
            q = (q - R) * .75
            # two boughs
            u = 1 if i % 2 else -1
            q = smin(q, cap(x - a, y, z - b, 0., 6.5 + i % 3, 0., u * 4.5, 11., -1. + i % 4, r * .22), .8)
            if q < d:
                d = q; m = 4
    for i in range(4):
        a, b = GL_STAT[i, 0], GL_STAT[i, 1]
        X, Z = x - a, z - b
        if X * X + Z * Z < 9:
            X, Z = rot(X, Z, GL_STAT[i, 2])
            X, Y = rot(X, y - max(glade_h(a, b), .15) + .2, [.05, -.03, .07, -.05][i])
            q = statue(X / 1.45, Y / 1.45, Z / 1.45, 1. if i == 2 else 0.) * 1.45 + .035 * (noise(x * 4, y * 4, z * 4) - .5)
            if q < d:
                d = q * .8; m = 5
        else:
            d = min(d, max(math.sqrt(X * X + Z * Z) - 2, .5))
    for i in range(16):                          # boulders at the water's edge
        a = i * .43 + .2; k = hash3(i, 5, 5)
        X = x - 4.4 - (6.0 + k) * math.cos(a); Z = z - 14 + (5.9 + k) * math.sin(a); r = .35 + .7 * hash3(i, 6, 5)
        q = X * X + Z * Z
        if q < 6:
            q = (math.sqrt(q + (y - .1) ** 2 * 1.8) - r - .5 * r * (noise(x * 1.7, y * 1.7, z * 1.7) - .5)) * .7
            if q < d:
                d = q; m = 5
    q = figure(x + 1.2, y - glade_h(-1.2, 9.), z - 9., 1.7)
    if q < d:
        d = q; m = 6
    return d, m


@world
def o_glades(x, y, z):
    """For shadows: the same wood under a leaky roof of leaves."""
    d, m = m_glades(x, y, z)
    if y > 5:
        gap = -9.                                 # openings that let light onto the statues, fall and pool
        for i in range(8):
            gx, gz, gr = GL_GAPS[i, 0], GL_GAPS[i, 1], GL_GAPS[i, 2]
            gap = max(gap, gr - math.sqrt((x - gx - .708 / .593 * (y - 3)) ** 2 + (z - gz + .383 / .593 * (y - 3)) ** 2))
        gap += 1.2 * (noise(x * .9, y * .9, z * .9) - .5)
        c = max(abs(y - 13.5) - 2.6, gap * .5, .50 - fbm(x * .17 + 3, y * .17, z * .17, 3) * 1.0) * 2.
        d = min(d, max(c, .0) if y < 16.5 else 5.)
    return d, m


class Glades(Scene):
    """Golden wood in the late afternoon, four stone mourners round a pool."""
    seed = 31
    m, occ = staticmethod(m_glades), staticmethod(o_glades)
    eye, at, fov = (-1.0, 2.9, -5.0), (3.4, 4.3, 14), 60
    sun, sun_col = (.74, .62, -.40), vec(1., .70, .34) * 9
    up, down = vec(.36, .42, .32) * 1.0, vec(.30, .22, .10) * .6
    far, steps, stride, ao, shadow_far, shadow_soft = 95, 170, .9, 1.6, 34, 9
    fog, fog_fall, fog_base = .0085, .03, 0
    fog_col, fog_sun, fog_pow = vec(.36, .31, .15), vec(1.2, .85, .42), 3
    shaft = (.05, (1., .72, .33), 46, 0, .045, .45)
    exposure, bloom = .50, .12
    lo, hi, sat = (.90, 1.03, .98), (1.06, 1.0, .90), 1.05

    def sky(s, rd):
        g = np.clip(rd @ s.sun, 0, 1)
        n = fbm_a(rd, 9., 4)
        c = mix(vec(.50, .42, .19), vec(1.6, 1.15, .55), smooth(.35, .75, n))
        return c + (g ** 12)[:, None] * vec(1.6, 1., .4)

    def look(s, P, N, M, T):
        n = len(P); a = fbm_a(P, .5, 5); fine = fbm_a(P, 3., 4)
        st = stone(P, N, (.30, .29, .26), .8, .45, (.13, .16, .04), .45)
        alb, bump = st['alb'], st['bump']; refl = np.zeros(n); rn = N.copy(); emit = np.zeros((n, 3))
        q = M == 1
        g = mix(vec(.10, .085, .035), vec(.20, .15, .05), fine) * (.6 + .8 * a)[:, None]
        g = mix(g, vec(.10, .13, .03), smooth(.45, .6, a))
        rock = smooth(.80, .55, N[:, 1])
        lay = fbm_a(P * (.3, 2.2, .3), 1.2, 4)
        g = mix(g, vec(.16, .14, .11) * (.35 + 1.3 * lay)[:, None], rock)
        alb[q] = g[q]
        q = M == 2
        rip = np.hypot(P[:, 0] - 4.6, P[:, 2] - 19.5)
        w = bump_a(P, 1.4, 3) * .035 + (np.sin(rip * 5.5) * .05 * np.exp(-rip * .22))[:, None] * unit(P - (4.6, 0, 19.5) + 1e-3)
        rn[q] = (vec(0, 1, 0) + w * (1, 0, 1))[q]; refl[q] = 1; alb[q] = vec(.045, .06, .025)
        foam = q * smooth(3.2, .6, rip + 1.6 * (fbm_a(P, 1.8, 3) - .5))
        alb = mix(alb, vec(.8, .78, .68), foam); refl *= 1 - foam * .8
        q = M == 3
        k = fbm_a(P * (4.5, .35, 4.5), 1.3, 4)
        alb[q] = mix(vec(.24, .26, .22), vec(.95, .93, .84), smooth(.35, .62, k))[q]
        emit[q] = (alb * .22)[q]
        q = M == 4
        bark = ridge_a(P * (2.2, .35, 2.2), 1.2, 4)
        c = vec(.085, .06, .038) * (.4 + 1.5 * bark)[:, None]
        alb[q] = mix(c, vec(.11, .13, .03), smooth(4., .3, P[:, 1]) * smooth(.4, .6, a) * .8)[q]
        bump[q] = (-.7 * bump_a(P * (2., .4, 2.), 1.6, 3))[q]
        alb[M == 6] = rgb('#6e2a1c')
        return dict(alb=alb, bump=bump, refl=refl, rn=rn, emit=emit, back=np.where(M == 3, .6, 0.), spec=np.where(M == 5, .1, 0))

    def dabs(s):
        r = s.rng; out = []
        gold = [rgb('#c98a1e'), rgb('#e0a930'), rgb('#a8641a'), rgb('#8d8a24'), rgb('#d9762a')]
        # leaf roof
        n = 260
        C = np.stack([r.uniform(-26, 32, n), r.uniform(9.5, 15, n), r.uniform(6, 56, n)], 1)
        C[:, 1] += .10 * C[:, 2]
        C = C[~((np.abs(C[:, 0] - 5) < 5.5) & (C[:, 2] < 34) & (C[:, 1] < 13.5))]
        out.append(foliage(r, C, r.uniform(1.5, 3.2, len(C)), 190, .20, gold, .9))
        # boughs hanging into the frame, close to us
        C = np.stack([r.uniform(-9, -4.6, 16), r.uniform(5.4, 7.6, 16), r.uniform(1.5, 5, 16)], 1)
        D = np.stack([r.uniform(7.2, 12, 14), r.uniform(5.2, 8, 14), r.uniform(1.5, 6, 14)], 1)
        out.append(foliage(r, np.concatenate([C, D]), r.uniform(.6, 1.2, 30), 300, .085, gold[1:4], .9))
        # bushes and grass
        n = 90; C = np.stack([r.uniform(-20, 26, n), np.zeros(n), r.uniform(3, 40, n)], 1)
        C[:, 1] = [glade_h(a, c) + .35 for a, _, c in C]
        C = C[(C[:, 1] > .9) & (np.hypot(C[:, 0] - 4.4, (C[:, 2] - 14)) > 8)]
        D = np.stack([r.uniform(-20, 27, 60), np.zeros(60), r.uniform(23.6, 27, 60)], 1)
        D[:, 1] = [glade_h(a, c) + .3 for a, _, c in D]
        C = np.concatenate([C, D[np.abs(D[:, 0] - 4.6) > 2.2]])
        out.append(foliage(r, C, r.uniform(.6, 1.3, len(C)), 170, .13, [rgb('#7d7a1f'), rgb('#a88a28'), rgb('#5c661f')], .8))
        n = 26000; P = np.stack([r.uniform(-16, 22, n), np.zeros(n), -4 + 30 * r.random(n) ** 1.6], 1)
        P[:, 1] = [glade_h(a, c) for a, _, c in P]
        P = P[(P[:, 1] > .12) & (P[:, 1] < 2.5) & (fbm_a(P, .4, 3) > .38)]
        out.append(grass(r, P, .30, [rgb('#8a7d24'), rgb('#b8952e'), rgb('#5d6a20')], w=.03))
        # fallen leaves on ground and water, and leaves in the air
        n = 5000; P = np.stack([r.uniform(-12, 18, n), np.zeros(n), r.uniform(-3, 20, n)], 1)
        P[:, 1] = [max(glade_h(a, c), 0) + .02 for a, _, c in P]
        P = P[(P[:, 1] > .1) | (r.random(n) < .16)]
        out.append(pack(P, P * 0 + (0, 1, 0), .06, .025, r.normal(0, .3, len(P)), np.array(gold)[r.integers(0, 5, len(P))], .9))
        out.append(sparks(r, (-7, .5, 3), (14, 8, 20), 160, .028, vec(3., 1.9, .7), .8))
        # spray at the foot of the fall
        out.append(pack(vec(4.6, .5, 19.6) + r.normal(size=(140, 3)) * (1.4, .45, .5), np.tile(vec(0, 1, 0), (140, 1)), .5, .32, 0, (.8, .8, .7), .10))
        return out


# ---------------------------------------------------------------- iona
@world
def m_iona(x, y, z):
    # hollow cave: outside of a lumpy egg
    e = math.sqrt((x / 1.35) ** 2 + ((y - 1) * 1.45) ** 2 + ((z - 14) / 1.25) ** 2) - 15.5
    n = 5.0 * (fbm(x * .11, y * .11, z * .11, 4) - .45) + 1.6 * (ridge(x * .3, y * .22, z * .3, 3) - .4)
    d = -(e + n) * .5; m = 1
    # hanging and standing stone, one set per square of a grid
    if y > 1.2 or y < 3.5:
        cs = 2.7
        i = math.floor(x / cs); j = math.floor(z / cs)
        for a in (0, 1):
            for b in (0, 1):
                I = i + (a if x / cs - i > .5 else -a); J = j + (b if z / cs - j > .5 else -b)
                k = hash3(int(I), int(J), 3)
                X = x - (I + .25 + .5 * hash3(int(I), int(J), 4)) * cs; Z = z - (J + .25 + .5 * hash3(int(I), int(J), 5)) * cs
                rr = math.sqrt(X * X + Z * Z)
                E = 1 - (((I + .5) * cs) / 21) ** 2 - (((J + .5) * cs - 14) / 19.5) ** 2
                if E > .05 and k > .30 and (J + .5) * cs > 5.5:
                    top = 1 + 10.7 * math.sqrt(E) + 1.
                    L = 1.0 + 5.8 * k ** 4 + 1.2 * (1 - E)
                    u = clamp((top - y) / (L + 1.4), 0., 1.)
                    q = max(rr - (.62 + .3 * k) * (1 - u) ** 1.35 - .02 - .07 * math.sin(y * 5 + k * 9) * (1 - u), top - L - 1.4 - y)
                    if q < 1.5:
                        d = smin(d, q * .55, .35)
                if E < .45 and k > .52 and (J + .5) * cs > 5.5:
                    L = 1. + 3.4 * hash3(int(I), int(J), 8)
                    u = clamp(y / L, 0., 1.)
                    q = max(rr - .75 * (1 - u) ** 1.3 - .06, y - L)
                    if q < 1.5:
                        d = smin(d, q * .55, .4)
    d = min(d, 1.1)                              # never step past a neighbour
    # floor banks, a mound in the pool
    h = .9 * step01(5.5, 10.5, math.sqrt((x * .8) ** 2 + (z - 11) ** 2) + 3.2 * (noise(x * .25, 2., z * .25) - .5)) + .5 * (fbm(x * .5, 0., z * .5, 3) - .55)
    h = max(h, 1.15 * math.exp(-(((x - 2.6) / 2.3) ** 2 + ((z - 11) / 1.9) ** 2)) - .18 + .12 * (noise(x * 2, 0., z * 2) - .5))
    q = (y - h) * .7
    if q < d:
        d = q; m = 1
    q = y - .004 * noise(x * 2, 0., z * 2)
    if q < d:
        d = q; m = 2
    # stepping stones
    for i in range(6):
        X = x + 3.4 - i * .92 - .2 * math.sin(i * 2.); Z = z - 7.7 - i * .42
        q = math.sqrt(X * X + (y * 2.4) ** 2 + Z * Z) - .34 - .14 * noise(x * 3, y, z * 3)
        if q * .5 < d:
            d = q * .5; m = 1
    # the flower
    X, Y, Z = x - 2.6, y - .85, z - 11.
    r = math.sqrt(X * X + (Y - 1.2) ** 2 + Z * Z)
    if r < 2.4:
        q = min(cap(X, Y, Z, 0., -.2, 0., .10, .7, 0., .045), cap(X, Y, Z, .10, .7, 0., .0, 1.42, -.05, .04))
        for i in range(3):                       # leaves
            a = i * 2.2 + .5; u, v = rot(X, Z, a)
            q = min(q, math.sqrt(((u - .42) / 2.6) ** 2 + ((Y - .22 - .45 * u + .5 * (u - .4) ** 2) / .28) ** 2 + (v * 1.05) ** 2) * .3 - .045)
        if q * .7 < d:
            d = q * .7; m = 3
        Y -= 1.45
        for ring in range(3):                    # petals: outer ones lie open, inner ones cup
            k = 6 + ring; a = math.atan2(Z, X) + ring * .4; w = 6.2831853 / k
            a -= w * math.floor(a / w + .5)
            rr = math.sqrt(X * X + Z * Z); u = rr * math.cos(a); v = rr * math.sin(a)
            tilt = [.18, .75, 1.25][ring]; L = [.62, .52, .36][ring]
            t = tilt - .55 * (u - .3)
            U, V = rot(u, Y, -t)
            q = math.sqrt(((U - L * .55) / (L * .55)) ** 2 + (v / (L * .27)) ** 2 + ((V - .25 * v * v / L) / .03) ** 2)
            q = (q - 1) * .03
            if q < d:
                d = q; m = 4
    elif r - 2.2 < d:
        d = r - 2.2
    q = figure(x + 2.0, y - .13, z - 8.3, 1.6)
    if q < d:
        d = q; m = 5
    return d, m


class Iona(Scene):
    """Blue-violet cave; the flower is the only real light in it."""
    seed = 41
    m = staticmethod(m_iona)
    eye, at, fov = (-2.2, 2.3, -.8), (.9, 2.55, 11), 64
    sun, sun_col = (.1, 1, .1), (0, 0, 0)
    up, down = vec(.075, .075, .20) * .42, vec(.05, .09, .19) * .6
    far, steps, stride, ao = 60, 170, .95, 1.4
    fog, fog_fall = .009, .0
    fog_col, fog_sun = vec(.06, .055, .20), vec(.06, .055, .20)
    lamps = [Lamp((2.6, 2.62, 10.9), vec(.66, .80, 1.4) * 11, .004, True, .5), Lamp((-9, 1.8, 24), vec(.55, .20, 1.3) * 9, .008, False, 1.),
             Lamp((13, 6.5, 22), vec(.18, .42, 1.2) * 9, .007, False, 1.5), Lamp((-1.62, 1.12, 8.05), rgb('#ffa048', .35), .02, False, .05)]
    exposure, bloom, contrast = .92, .13, .6
    lo, hi, sat = (.96, .95, 1.10), (1.02, 1.0, 1.02), 1.1
    calm = .35

    def look(s, P, N, M, T):
        n = len(P); st = stone(P, N, (.24, .22, .34), .5, .4, None, 1.3)
        alb, bump = st['alb'], st['bump']; refl = np.zeros(n); rn = N.copy(); emit = np.zeros((n, 3))
        damp = smooth(.8, .1, P[:, 1]) * (M == 1)
        alb *= (1 - .5 * damp)[:, None]
        q = M == 2
        w = bump_a(P, 1.1, 3) * .022
        d = np.hypot(P[:, 0] - 2.6, P[:, 2] - 11); w = w + (np.sin(d * 9) * .02 * np.exp(-d * .35))[:, None] * unit(P - (2.6, 0, 11) + 1e-3)
        rn[q] = (vec(0, 1, 0) + w * (1, 0, 1))[q]; refl[q] = 1.; alb[q] = vec(.012, .02, .06)
        emit[q] = (vec(.0, .02, .07) * np.exp(-d * .25)[:, None])[q]
        q = M == 3; alb[q] = vec(.05, .16, .15); emit[q] = vec(.005, .03, .05)
        q = M == 4; d = np.linalg.norm(P - (2.6, 2.32, 11), axis=1)
        emit[q] = (mix(vec(3.0, 2.2, 1.1), vec(.34, .48, 1.6), smooth(.06, .50, d)) * (.55 + .6 * np.clip(N[:, 1], -.3, 1))[:, None])[q]; alb[q] = .12
        q = M == 5; alb[q] = vec(.22, .07, .10)
        return dict(alb=alb, bump=bump * (M == 1)[:, None], refl=refl, rn=rn, emit=emit)

    def dabs(s):
        r = s.rng; out = []
        a = r.uniform(0, 6.3, 260); k = r.gamma(2, 1.5, 260)
        P = np.stack([2.6 + k * np.cos(a), .4 + r.gamma(2, 1.1, 260), 11 + k * np.sin(a)], 1)
        s_ = .013 * r.uniform(.5, 1.6, 260)
        out.append(pack(P, P * 0 + (0, 1, 0), s_, s_, 0, 0, .9, emit=vec(1.0, 1.5, 3.2) * r.uniform(.3, 1.3, (260, 1)), late=True))
        # small glowing caps along the banks
        n = 44; c = r.integers(0, 7, n); ctr = np.array([[-6.5, 9], [-7.5, 14], [8, 9.5], [9.5, 14], [-4.5, 18], [6.5, 18], [6.3, 6.8]])[c]
        P = np.stack([ctr[:, 0] + r.normal(0, .55, n), r.uniform(.75, 1.15, n), ctr[:, 1] + r.normal(0, .5, n)], 1)
        z = r.uniform(.05, .13, n)
        out.append(pack(P - (0, .12, 0), P * 0 + (0, 1, 0), .012, .12, 0, 0, .8, emit=np.tile(vec(.08, .12, .3), (n, 1))))
        out.append(pack(P, P * 0 + (0, 1, 0), z, z * .55, 0, 0, .95, emit=vec(.55, .35, 1.9) * r.uniform(.4, 1.3, (n, 1))))
        return out


# ---------------------------------------------------------------- sacrament
SC_C = (22., 60.)


@jit
def hill_h(x, z):
    X, Z = x - 22., z - 60.
    r = math.sqrt(X * X + Z * Z * 1.15)
    h = 46 * math.exp(-(r / 46.) ** 2 * 1.15) + 9 * step01(98., 80., r)
    q = h / 5.2; f = math.floor(q)                 # terraces
    return (f + step01(.62, 1., q - f)) * 5.2 * .75 + h * .25


@jit
def house(x, y, z, I, J, cs):
    """One building in grid square I, J. Returns distance and material."""
    a, b, c = hash3(I, J, 1), hash3(I, J, 2), hash3(I, J, 3)
    cx, cz = (I + .5) * cs, (J + .5) * cs
    X, Z = cx - 22, cz - 60; r = math.sqrt(X * X + Z * Z * 1.15)
    if r > 86 or r < 9:
        return 1e9, 0
    g = hill_h(cx, cz)
    x -= cx + (a - .5) * 1.4; z -= cz + (b - .5) * 1.4; y -= g - 2.5
    x, z = rot(x, z, (c - .5) * .5 + math.atan2(X, -Z) * .0)
    w = cs * (.30 + .14 * a); l = cs * (.34 + .14 * b); t = 4.6 + 5.5 * c * c + 2.2 * b + (4.5 if hash3(I, J, 9) > .9 else 0)
    if hash3(I, J, 4) > .5:
        x, z = z, x
    d = box(x, y - t * .5, z, w, t * .5, l)
    q = roof(x, y - t, z, w + .35, w * (1.1 + .9 * a), l + .3)
    q = max(q, -y + t)
    k = box(x - w * .5, y - t - w * .8, z - l * .4, .35, w * .95, .35)
    if q < d:
        if k < q:
            return k, 3
        return q, 4
    return min(d, k), 3


@world
def m_sacrament(x, y, z):
    d = y - .05 * (noise(x * .2, 0., z * .6) - .5); m = 2
    # near bank
    h = -3 + 11.5 * step01(-108., -136., z + 9 * noise(x * .05, 1., 0.) + .10 * (x + 30)) + 2.2 * (fbm(x * .08, 3., z * .08, 4) - .5) * 2
    q = (y - h) * .6
    if q < d:
        d = q; m = 1
    # far hills
    if z > 130:
        h = 46 * fbm(x * .008, 1., z * .008, 5) * step01(140., 330., z) - 2
        q = (y - h) * .6
        if q < d:
            d = q; m = 1
    X, Z = x - 22., z - 60.; r = math.sqrt(X * X + Z * Z * 1.15)
    out = max(r - 104, y - 120)
    if out > 4:
        if out * .9 < d:
            d = out * .9; m = 3
        return d, m
    h = hill_h(x, z)
    if y < h + 22:
        q = (y - h) * .55
        if q < d:
            d = q; m = 5
        cs = 7.4
        i = int(math.floor(x / cs)); j = int(math.floor(z / cs))
        si = 1 if x / cs - i > .5 else -1; sj = 1 if z / cs - j > .5 else -1
        for a in (0, 1):
            for b in (0, 1):
                q, mm = house(x, y, z, i + a * si, j + b * sj, cs)
                if mm and q < d:
                    d = q; m = mm
        d = min(d, cs * .5) if y < h + 14 else d
    else:
        d = min(d, max((y - h - 20) * .8, .5))
    # the outer wall with its towers
    q = max(abs(r - 92) - 1.6, y - 13 - (1.0 if (math.atan2(Z, X) * 60) % 2 < 1.1 else 0.))
    a = math.atan2(Z, X); w = 6.2831853 / 17; a -= w * math.floor(a / w + .5)
    q = min(q, cone(r * math.cos(a) - 92, y, r * math.sin(a), 4.2, 3.7, 19), cone(r * math.cos(a) - 92, y - 19, r * math.sin(a), 4.6, .05, 6.5))
    # gatehouse facing us
    g = min(box(X + 5.5, y - 10, Z + 88, 2.6, 13, 3.2), box(X - 5.5, y - 10, Z + 88, 2.6, 13, 3.2), box(X, y - 9, Z + 88, 4, 9, 2.5))
    g = min(g, cone(X + 5.5, y - 23, Z + 88, 3.6, .05, 6), cone(X - 5.5, y - 23, Z + 88, 3.6, .05, 6))
    g = max(g, -max(math.sqrt(X * X + max(y - 7, 0.) ** 2) - 2.6, 78 - abs(Z)))
    q = min(q, g)
    if q < d:
        d = q * .9; m = 6
    # quay and causeway
    q = min(box(X, y - .4, Z + 108, 3.2, 1.2, 17), max(box(X, y + 1, Z + 92, 40, 3.2, 5), .0 - 9))
    if q < d:
        d = q; m = 6
    # the tall tower on the crown of the hill
    Y = y - 34
    if X * X + Z * Z < 700:
        s = max(abs(X), abs(Z)); o = max(s, (abs(X) + abs(Z)) * .74)
        t = max(o - 6.6, abs(Y - 7) - 9)
        t = min(t, max(o - 4.6 + .012 * Y, abs(Y - 26) - 22))
        t = min(t, max(o - 5.5, abs(Y - 24) - .6), max(o - 5.6, abs(Y - 46) - 1.5))
        t = min(t, max(o - 3.5, abs(Y - 51) - 6))
        t = min(t, cone(math.sqrt(X * X + Z * Z), Y - 56.8, 0., 4.4, .05, 17))
        for sx in (-1, 1):
            for sz in (-1, 1):
                t = min(t, cone(X - sx * 4.3, Y - 44, Z - sz * 4.3, 1.1, .95, 7), cone(X - sx * 4.3, Y - 51, Z - sz * 4.3, 1.35, .03, 5.5))
                t = min(t, cap(X, Y, Z, sx * 9., 3., sz * 9., sx * 4., 17., sz * 4., .55), box(X - sx * 9, Y + 2, Z - sz * 9, 1.1, 7, 1.1))
        if t < d:
            d = t * .9; m = 7
    # a chapel dome and a second spire, lower down
    t = min(cyl(X - 27, y - 22, Z + 16, 6.2, 13), max(math.sqrt((X - 27) ** 2 + (y - 35) ** 2 * .8 + (Z + 16) ** 2) - 6.0, 35 - y), cone(X - 27, y - 40.5, Z + 16, .9, .05, 7))
    t = min(t, box(X + 24, y - 24, Z + 18, 2.6, 17, 2.6), cone((X + 24), y - 41, Z + 18, 3.6, .05, 12))
    if t < d:
        d = t * .9; m = 7
    return d, m


class Sacrament(Scene):
    """Walled hill city across the water, just after sunset."""
    seed = 51
    m = staticmethod(m_sacrament)
    eye, at, fov = (-26, 25, -186), (2, 41, 20), 54
    sun, sun_col = (-.72, .16, .52), vec(1.2, .52, .30) * 1.5
    up, down = vec(.17, .23, .42) * .62, vec(.16, .13, .16) * .5
    far, steps, stride, ao, shadow_far, shadow_soft = 700, 230, .92, 4., 120, 10
    fog, fog_fall, fog_base = .0028, .028, 0
    fog_col, fog_sun, fog_pow = vec(.15, .19, .32), vec(.80, .36, .25), 5
    lamps = [Lamp((22, 8, -31), rgb('#ff9a40', 60), .006, size=3), Lamp((22, 84, 60), rgb('#ffb55c', 90), .010, size=6),
             *[Lamp((22 + 97 * math.sin(a), 5, 60 - 92 * math.cos(a)), rgb('#ff9440', 46), .002, size=2) for a in (-.95, -.62, -.30, .30, .62, .95)], Lamp((-33.4, 10.2, -141.6), rgb('#ffa348', .9), .03, size=.05)]
    sky_fog = .45
    exposure, bloom = .62, .17
    lo, hi, sat = (.90, .98, 1.12), (1.06, 1.0, .92), 1.08

    def sky(s, rd):
        y = np.clip(rd[:, 1], 0, 1); g = np.clip(rd @ s.sun, 0, 1)
        side = .25 + .75 * smooth(-.4, .9, rd @ unit(vec(s.sun[0], 0, s.sun[2])))
        c = mix(vec(.85, .36, .22) * side[:, None], vec(.30, .22, .34), smooth(0, .15, y))
        c = mix(c, vec(.045, .075, .17), smooth(.10, .45, y))
        a, l = clouds(rd, .5, .42, .25, s.sun, 23.1, .07, 1.5)
        lit = mix(vec(.06, .075, .14), vec(.32, .19, .23), l) + ((l ** 2) * side ** 3)[:, None] * vec(.9, .32, .16)
        c = mix(c, lit, a * smooth(.02, .10, y) * .9)
        return c

    def look(s, P, N, M, T):
        n = len(P); a = fbm_a(P, .12, 4); fine = fbm_a(P, .9, 3)
        I = np.floor(P[:, 0] / 7.4); J = np.floor(P[:, 2] / 7.4)
        k = np.modf(np.abs(np.sin(I * 12.99 + J * 78.2) * 43758.5))[0]
        alb = np.tile(vec(.10, .11, .08), (n, 1)) * (.4 + 1.2 * fine)[:, None]
        q = M == 3
        alb[q] = (mix(vec(.34, .27, .20), vec(.22, .20, .20), k) * (.6 + .8 * fine)[:, None])[q]
        q = M == 4; alb[q] = (mix(vec(.17, .075, .05), vec(.09, .10, .13), smooth(.35, .7, k)) * (.6 + .8 * fine)[:, None])[q]
        q = M == 5; alb[q] = (vec(.13, .12, .10) * (.5 + fine)[:, None])[q]
        q = (M == 6) | (M == 7); alb[q] = (vec(.27, .24, .23) * (.55 + .9 * a * fine * 2)[:, None])[q]
        emit = np.zeros((n, 3))
        # hundreds of windows
        u, v = wall_uv(P, N); w = np.where(M == 7, 2.3, 1.45); hh = np.where(M == 7, 3.6, 2.1)
        cu, cv = np.floor(u / w), np.floor(v / hh)
        on = np.modf(np.abs(np.sin(cu * 91.7 + cv * 47.3 + I * 3.1 + J * 7.7) * 9301.7))[0]
        win = (np.abs(N[:, 1]) < .3) & (np.abs(u / w - cu - .5) * w < np.where(M == 7, .38, .36)) & (np.abs(v / hh - cv - .5) * hh < np.where(M == 7, 1.0, .55))
        win &= ((M == 3) & (on > .50)) | ((M == 7) & (on > .40) & (P[:, 1] < 89)) | ((M == 6) & (on > .86) & (P[:, 1] > 8))
        warm = mix(rgb('#ff8a2e'), rgb('#ffd08a'), np.modf(on * 37)[0]) * (2. + 4.5 * np.modf(on * 71)[0])[:, None]
        emit[win] = warm[win]; alb[win] *= .2
        # lantern room at the top of the tower
        q = (M == 7) & (np.abs(P[:, 1] - 85.5) < 3.2) & (np.hypot(P[:, 0] - 22, P[:, 2] - 60) < 5.2) & (np.abs(N[:, 1]) < .4) & (np.abs(u / 1.7 - np.floor(u / 1.7) - .5) < .33)
        emit[q] = rgb('#ffb04e', 7)
        # light spilling up the streets
        q = M == 5
        emit[q] = (rgb('#ff9040', .55) * smooth(.45, .7, fbm_a(P, .10, 3))[:, None])[q]
        refl = np.where(M == 2, 1., 0.); alb[M == 2] = vec(.012, .02, .04)
        rn = vec(0, 1, 0) + bump_a(P * (1, 1, 2.4), .35, 4) * (1, 0, 1) * (.035 + .03 * smooth(20, 160, T))[:, None]
        q = M == 1
        alb[q] = (vec(.055, .06, .05) * (.4 + 1.2 * fine)[:, None])[q]
        return dict(alb=alb, emit=emit, refl=refl, rn=np.where((M == 2)[:, None], rn, N))

    def dabs(s):
        r = s.rng; out = []
        # dark pines on the near bank
        for x, z, h in ((-52, -118, 17), (-47, -124, 13), (-41.5, -121, 10), (-57, -126, 20), (15, -122, 13), (19.5, -118, 17), (24, -123, 14), (28.5, -117, 19), (33, -121, 21)):
            n = 1500; t = r.random(n) ** .8; a = r.uniform(0, 6.3, n)
            R = h * .24 * (1 - t) * (.45 + .55 * (np.modf(t * 9 + r.uniform(0, .15, n))[0])) + .1
            g = 5.
            P = np.stack([x + R * np.cos(a), g + t * h, z + R * np.sin(a)], 1)
            out.append(pack(P, unit(np.stack([np.cos(a), .4 + 0 * a, np.sin(a)], 1)), .42, .13, r.normal(0, .5, n) + np.where(np.cos(a) > 0, .5, -.5), vec(.03, .045, .04), .95, back=.3))
        n = 9000; P = np.stack([r.uniform(-62, 40, n), np.zeros(n), r.uniform(-146, -112, n)], 1)
        P[:, 1] = bank_h(P)
        P = P[P[:, 1] > .6]
        out.append(grass(r, P, .8, [vec(.06, .06, .035), vec(.05, .07, .04)], w=.07, back=.5))
        out.append(birds(r, (-14, 58, 20), (30, 16, 20), 14, 1.3, (.05, .055, .09)))
        return out


def bank_h(P):
    n = np.array([noise(x * .05, 1., 0.) for x in P[:, 0]])
    q = P[:, 2] + 9 * n + .10 * (P[:, 0] + 30)
    return -3 + 11.5 * smooth(-108., -136., q) + 4.4 * (np.array([fbm(x * .08, 3., z * .08, 4) for x, _, z in P]) - .5)


# ---------------------------------------------------------------- crucible
@world
def m_crucible(x, y, z):
    r = math.sqrt(x * x + z * z); a = math.atan2(z, x)
    # floor, pool lip, stands
    d = y; m = 1
    q = r - 9.2 - .25 * noise(a * 6, 0., 0.)
    if q < 0:
        d = min(-q + .25, abs(y + .28)) if y < .4 else y + .25; m = 2
        if y + .28 < d:
            d = y + .28
    lip = math.sqrt(max(abs(r - 9.7) - .55, 0.) ** 2 + max(abs(y - .2) - .32, 0.) ** 2) - .06
    if lip < d:
        d = lip; m = 3
    t = clamp((r - 27) / 1.7, 0., 9.); f = math.floor(t)
    stand = max(y - 2.6 - f * 1.15, 27 - r)
    near = 27 + (f + 1) * 1.7 - r
    if f < 9 and y < 2.6 + (f + 1) * 1.15:
        stand = min(stand, max(near, 0.03))
    if stand * .8 < d:
        d = stand * .8; m = 3
    # ring of piers and arches behind the stands, two storeys
    N = 26; w = 6.2831853 / N; k = math.floor(a / w + .5); b = a - w * k
    X = r * math.cos(b); Z = r * math.sin(b)
    R = 45.
    wall = max(abs(X - R - 1.6) - 1.6, y - 40)
    hw = R * math.tan(w / 2)
    # arch openings centred between the piers
    b2 = a - w * (math.floor(a / w) + .5); Z2 = r * math.sin(b2)
    o1 = math.sqrt(Z2 * Z2 + max(y - 21., 0.) ** 2) - 3.7
    o2 = max(math.sqrt(Z2 * Z2 + max(y - 32.5, 0.) ** 2) - 2.9, 28.2 - y)
    q = max(wall, -min(o1, o2))
    pier = min(cyl(X - R + .5, y - 18, Z, .85, 10), box(X - R + .5, y - 8.8, Z, 1.25, .8, 1.25), box(X - R + .5, y - 26.8, Z, 1.2, .8, 1.3))
    q = min(q, pier, max(abs(X - R - .8) - 1.6, abs(y - 27.2) - .55), max(abs(X - R - .8) - 1.7, abs(y - 38.5) - .7))
    q = min(q, 53 - r if y < 27 else 50 - r)
    if q < d:
        d = q; m = 3
    # broken roof: vault with a ragged hole
    dome = 58 - math.sqrt(x * x + (y - 6) ** 2 * 1.35 + z * z)
    if y <= 34:
        d = min(d, 34.6 - y)                      # do not leap into the vault
    else:
        hole = math.sqrt((x - 4) ** 2 + (z - 6) ** 2) - 9.5 - 5 * (noise(a * 1.6, 1., 0.) - .5)
        q = max(dome + 1.5 * (fbm(x * .2, y * .2, z * .2, 3) - .5), -hole)
        if q * .7 < d:
            d = q * .7; m = 4
    # a great iron ring hung on three chains
    q = math.sqrt(r * r + (y - 25.5) ** 2)
    if q < 16:
        g = math.sqrt(max(abs(r - 11.5) - .35, 0.) ** 2 + max(abs(y - 22.5) - .55, 0.) ** 2) - .06
        w3 = 6.2831853 / 24; b = a - w3 * math.floor(a / w3 + .5)
        g = min(g, cap(r * math.cos(b), y, r * math.sin(b), 11.5, 21.9, 0., 11.5, 20.3, 0., .13))
        if g < d:
            d = g; m = 5
    if y > 22:
        for i in range(3):
            c = i * 2.0944 + .5
            cx, cz = 11.5 * math.cos(c), 11.5 * math.sin(c)
            v = (y - 22.5) / 26; X, Z = x - cx * (1 - v * .55), z - cz * (1 - v * .55)
            g = math.sqrt(X * X + Z * Z)
            if g < 2:
                l = y / 1.5 - math.floor(y / 1.5) - .5; o = math.floor(y / 1.5) % 2
                p, q = (X, Z) if o < 1 else (Z, X)
                g = math.sqrt((math.sqrt(p * p + (l * 1.5 * .55) ** 2) - .36) ** 2 + q * q) - .11
            else:
                g -= 1.2
            if g * .8 < d:
                d = g * .8; m = 5
    # iron braziers
    w = 6.2831853 / 10; b = a - w * (math.floor(a / w) + .5); X = r * math.cos(b) - 22.5; Z = r * math.sin(b)
    if X * X + Z * Z < 5:
        g = min(cone(X, y, Z, .45, .16, 2.3), max(cone(X, y - 2.1, Z, .25, .85, .8), -cone(X, y - 2.35, Z, .15, .75, .8)))
        if g < d:
            d = g * .8; m = 5
    g = figure(x + 14.5, y, z + 5., 2.3)
    if g < d:
        d = g; m = 6
    return d, m


class Crucible(Scene):
    """Vast arena underground round a pale, breathing pool."""
    seed = 61
    m = staticmethod(m_crucible)
    eye, at, fov = (-8, 13.2, -39.5), (1.5, 11.6, 10), 76
    sun, sun_col = (.10, 1, .14), vec(.62, .82, .85) * 7
    up, down = vec(.12, .17, .20) * .6, vec(.13, .20, .20) * .55
    far, steps, stride, ao, shadow_far, shadow_soft = 140, 180, .9, 3., 60, 16
    fog, fog_fall = .0055, .012
    fog_col, fog_sun, fog_pow = vec(.10, .155, .175), vec(.2, .28, .3), 4
    lamps = [Lamp((0, 2.8, 0), vec(.62, .95, .90) * 260, .0009, True, 40)] + \
            [Lamp((22.5 * math.cos((i + .5) * math.tau / 10), 3.7, 22.5 * math.sin((i + .5) * math.tau / 10)), rgb('#ff8a34', 16), .0016, False, 1.) for i in range(-5, 5)]
    shaft = (.045, (.62, .85, .90), 90, 0, .0, .35)
    exposure, bloom = .72, .15
    lo, hi, sat = (.94, 1.0, 1.07), (1.05, 1.0, .95), 1.05

    def look(s, P, N, M, T):
        n = len(P); st = stone(P, N, (.26, .25, .24), .22, .42, (.13, .15, .11), .6)
        alb, bump = st['alb'], st['bump']; emit = np.zeros((n, 3)); refl = np.zeros(n); rn = N.copy()
        r = np.hypot(P[:, 0], P[:, 2]); a = np.arctan2(P[:, 2], P[:, 0])
        q = (M == 3) & (np.abs(N[:, 1]) < .5)
        e, k = bricks(a * r, P[:, 1], 2.2, .95); alb[q] *= ((.6 + .4 * e) * (.75 + .5 * k))[q][:, None]
        # paving in rings
        q = M == 1; ring = np.floor(r / 2.1)
        e, k = bricks(a * (ring + .5) * 2.1, r, 2.6, 2.1); alb[q] *= ((.45 + .55 * e) * (.7 + .5 * k))[q][:, None]
        worn = smooth(.42, .62, fbm_a(P, .25, 4)); refl[q] = (worn * .55)[q]; rn[q] = (N + bump_a(P, .9, 3) * .04)[q]
        q = M == 2
        sw = fbm_a(np.stack([r * .5 + a * 1.2, r * .2, np.sin(a) * 2], 1), 1.4, 5)
        emit[q] = (mix(vec(.03, .17, .20), vec(.80, 1.15, 1.05), smooth(.38, .70, sw)) * (1.15 - .05 * r)[:, None])[q]
        refl[q] = .5; rn[q] = (vec(0, 1, 0) + bump_a(P, .8, 3) * (.04, 0, .04))[q]
        # a cold glimmer deep in the arches
        deep = (M == 3) & (r > 48.3) & (P[:, 1] > 9)
        emit[deep] = (vec(.035, .085, .10) * (.1 + 2.2 * smooth(.35, .75, fbm_a(P * (1, .5, 1), .16, 2)) + 1.2 * smooth(19, 10, P[:, 1]))[:, None])[deep]
        q = M == 5; alb[q] = vec(.055, .05, .05) * (1 + (bump[q][:, :1]) * .2)
        q = (M == 5) & (P[:, 1] > 2.45) & (P[:, 1] < 3.2) & (N[:, 1] > .3); emit[q] = rgb('#ff8a34', 5)
        alb[M == 6] = vec(.40, .08, .05)
        return dict(alb=alb, bump=bump * np.isin(M, (1, 3, 4))[:, None], emit=emit, refl=refl, rn=rn)

    def dabs(s):
        r = s.rng; out = []
        for i in range(10):                      # flames
            a = (i + .5) * math.tau / 10; n = 26
            t = r.random(n); P = vec(22.5 * math.cos(a), 3.0, 22.5 * math.sin(a)) + np.stack([r.normal(0, .28, n) * (1 - t), t * 1.7, r.normal(0, .28, n) * (1 - t)], 1)
            out.append(pack(P, P * 0 + (0, 1, 0), .16 * (1.2 - t), .42 * (1.2 - t), r.normal(0, .15, n), 0, .8, emit=mix(vec(5, 2.6, .8), vec(2.6, .6, .1), t)))
        a = r.uniform(0, 6.3, 260); k = 9 * r.random(260) ** .6; h = r.gamma(1.6, 3., 260)
        P = np.stack([k * np.cos(a), h, k * np.sin(a)], 1); z = .045 * r.uniform(.4, 1.5, 260)
        out.append(pack(P, P * 0 + (0, 1, 0), z, z, 0, 0, .85, emit=vec(1.3, 2.0, 1.9) * r.uniform(.3, 1.2, (260, 1)), late=True))
        # onlookers: a scatter of hooded shapes high in the stands
        n = 70; a = r.uniform(.2, 2.9, n); f = r.integers(2, 9, n); R = 27 + f * 1.7 + .8
        P = np.stack([R * np.cos(a), 2.6 + f * 1.15 + .75, R * np.sin(a)], 1)
        out.append(pack(P, P * 0 + (0, 1, 0), .30, .85, 0, vec(.05, .045, .05), .95))
        return out


# ---------------------------------------------------------------- pass
@jit
def pass_h(x, z):
    c = 7 * math.sin(z * .032 + .6) + 3 * math.sin(z * .071)      # the road winds
    c *= step01(-5., 30., z) * step01(175., 130., z)
    d = abs(x - c)
    w = 6.5 + 7 * step01(60., 0., z)
    s = max(d - w, 0.)
    h = 1.02 * s - .0032 * s * s + .055 * z
    k = step01(0., 14., s)
    h += k * (22 * (fbm(x * .022, 3., z * .022, 3) - .42) + 15 * (ridge(x * .040 + 5, 1., z * .040, 5) - .42))
    return h + .5 * (fbm(x * .28, 1., z * .28, 3) - .5) - .35 * step01(1.6, .4, d)


@world
def m_pass(x, y, z):
    h = pass_h(x, z)
    d = (y - h) * .50; m = 1
    # the gate: a wall closing the valley between two towers
    G = 9.2; X, Y, Z = x - 4., y - G, z - 172
    q = box(X, Y - 24, Z, 58, 40, 12)
    if q < 3:
        g = box(X, Y - 18, Z, 46, 21 + 1.4 * (noise(math.floor(X / 3.2) * 1.7, 0., 0.) > .45), 4)
        arch = max(math.sqrt(X * X + max(Y - 13 + .32 * X * X * .12, 0.) ** 2) - 9.2, abs(Z) - 20)
        g = max(g, -arch)
        for s in (-1, 1):
            U = X * s - 16
            t = max(abs(U), abs(Z)); o = max(t, (abs(U) + abs(Z)) * .74)
            g = min(g, max(o - 6.4 + .05 * Y, abs(Y - 20) - 27), max(o - 6.2, abs(Y - 40) - 1.4), max(o - 5.9, abs(Y - 47.4) - .5))
            g = min(g, cone(math.sqrt(U * U + Z * Z), Y - 47, 0., 5.6, .05, 13 if s > 0 else 9))
            U = X * s - 34
            o = max(max(abs(U), abs(Z)), (abs(U) + abs(Z)) * .74)
            g = min(g, max(o - 4.4, abs(Y - 18) - 22), cone(math.sqrt(U * U + Z * Z), Y - 40, 0., 4.8, .05, 9))
        a2 = max(math.sqrt(X * X + max(Y - 13, 0.) ** 2) - 11.2, abs(Z + 5) - 1.2)
        g = min(g, max(a2, -(math.sqrt(X * X + max(Y - 13, 0.) ** 2) - 9.4)))
        # what is left of the portcullis
        u = X - 3.1 * math.floor(X / 3.1 + .5)
        g = min(g, max(math.sqrt(u * u + (Z + 1) ** 2) - .32, 12.5 + 3 * math.sin(X * 1.3) - Y, Y - 24, abs(X) - 9))
        g = g * .85 - .25 * (noise(x * .7, y * .7, z * .7) - .5)
        if g < d:
            d = g; m = 2
    elif q - 1 < d:
        d = q - 1
        g = box(X, Y - 8, Z - 17, 15, 22, .5)     # the burning cauldron beyond
        if g < d:
            d = g; m = 5
    # standing stones and broken posts by the road
    for i in range(7):
        a = 28. + i * 15; c = (7 * math.sin(a * .032 + .6) + 3 * math.sin(a * .071)) * step01(-5., 30., a)
        s = 1 if i % 2 else -1; b = c + s * (5.2 + i % 3)
        X = x - b; Z = z - a
        q = X * X + Z * Z
        if q < 12:
            X, Y = rot(X, y - pass_h(b, a), .16 * math.sin(i * 7.))
            q = box(X, Y - 1.2, Z, .55 - .06 * Y, 1.9 + .8 * hash3(i, 1, 1), .34) - .08 - .14 * (noise(x * 2, y * 2, z * 2) - .5)
            if q * .8 < d:
                d = q * .8; m = 2
    b, a = 1.6, 20.
    q = min(figure(x - b, y - pass_h(b, a) + .1, z - a, 1.8), cap(x - b, y - pass_h(b, a), z - a, .42, .2, .1, .62, 2.25, 0., .035))
    if q < d:
        d = q; m = 3
    return d, m


class Pass(Scene):
    """Snowy pass at blue dusk. The gate at the end holds back fire."""
    seed = 71
    m = staticmethod(m_pass)
    eye, at, fov = (-3.2, 5.6, -7), (3.4, 12.6, 60), 60
    sun, sun_col = (-.62, .42, -.35), vec(.40, .52, .82) * 1.25
    up, down = vec(.20, .30, .50) * .75, vec(.16, .22, .36) * .5
    far, steps, stride, ao, shadow_far, shadow_soft = 620, 230, .95, 5., 90, 8
    fog, fog_fall, fog_base = .0042, .016, 6
    fog_col, fog_sun, fog_pow = vec(.17, .23, .36), vec(.17, .23, .36), 4
    lamps = [Lamp((4, 20, 184), vec(1.7, .40, .05) * 2400, .00035, True, 60), Lamp((4, 16, 160), vec(1.7, .36, .04) * 420, .00035, False, 50),
             Lamp((2.15, 4.2, 19.9), rgb('#ff9a3c', 7), .02, False, .3)]
    sky_fog = .55
    exposure, bloom = .66, .15
    lo, hi, sat = (.92, .99, 1.10), (1.05, 1.0, .95), 1.2

    def sky(s, rd):
        y = np.clip(rd[:, 1], 0, 1)
        g = np.clip(rd @ unit(vec(.045, .10, 1)), 0, 1)
        c = mix(vec(.34, .39, .50), vec(.075, .115, .22), smooth(0, .5, y))
        a, l = clouds(rd, .55, .36, .30, (.05, .1, 1), 7.7, .10, 1.7)
        c = mix(c, mix(vec(.10, .135, .22), vec(.36, .40, .50), l), a * .85)
        c = c + (g ** 60 * (.6 + .8 * l))[:, None] * vec(1.0, .24, .05) + (g ** 14 * a)[:, None] * vec(.45, .11, .04)
        # one more range, far off
        az = np.arctan2(rd[:, 0], rd[:, 2])
        Q = np.stack([az * 5, az * 0 + 3, az * 0], 1)
        top = .13 + .34 * ridge_a(Q, 1., 6) * (.6 + .5 * smooth(0, .5, np.abs(az)))
        e = np.arcsin(rd[:, 1]) - top
        n = fbm_a(np.stack([az * 40, rd[:, 1] * 34, az * 0], 1), 1., 5)
        m = mix(vec(.17, .235, .35), vec(.38, .46, .60), smooth(.46, .60, n + .3 * np.clip(e + .2, -1, .2)))
        return mix(c, m, smooth(.004, -.004, e) * .92)

    def look(s, P, N, M, T):
        n = len(P); st = stone(P, N, (.13, .135, .16), .22, .42, None, .7); alb, bump = st['alb'], st['bump']
        a = fbm_a(P, .30, 4); emit = np.zeros((n, 3))
        N2 = unit(N + bump_a(P, .5, 4) * .22)
        snow = smooth(.60, .74, N2[:, 1] + (a - .5) * .35 + .04 * smooth(60, 160, T))
        path = np.abs(P[:, 0] - (7 * np.sin(P[:, 2] * .032 + .6) + 3 * np.sin(P[:, 2] * .071)) * smooth(-5, 30, P[:, 2]))
        trod = smooth(1.7, .5, path + (fbm_a(P, 1.6, 3) - .5) * 1.6) * (M == 1)
        sc = vec(.74, .78, .86) * (.85 + .3 * a)[:, None]
        k = np.where(M == 1, snow, snow * smooth(.5, .8, N[:, 1])) * (1 - .55 * trod)
        alb = mix(alb, sc, k); bump = bump * (1 - .85 * k)[:, None]
        q = M == 2
        u, v = wall_uv(P, N); e, kk = bricks(u, v, 3.4, 1.6)
        alb[q] *= ((.6 + .4 * e) * (.8 + .4 * kk))[q][:, None]
        fu = np.abs(u / 5.2 - np.floor(u / 5.2) - .5) * 5.2; fv = np.abs(v / 9 - np.floor(v / 9) - .5) * 9
        win = q & (T > 120) & (np.abs(N[:, 1]) < .3) & (fu < .42) & (fv < 1.5) & (P[:, 1] > 30) & (np.modf(np.abs(np.sin(np.floor(u / 5.2) * 12.9 + np.floor(v / 9) * 78.2)) * 4375.8)[0] > .52)
        emit[win] = vec(3.2, 1.05, .22)
        # fire runs in cracks of the right-hand slope near the gate
        r = ridge_a(P * (1, .35, 1), .075, 4)
        lava = (M == 1) * smooth(.70, .76, r) * smooth(95, 135, P[:, 2]) * smooth(9, 14, path)
        emit += lava[:, None] * vec(3.4, .85, .12)
        alb[M == 3] = vec(.16, .045, .035)
        q = M == 5; hot = smooth(.35, .7, fbm_a(P * (1, .5, 1), .16, 4)) * smooth(40, 8, P[:, 1])
        emit[q] = mix(vec(.75, .10, .01), vec(4.2, 1.35, .16), hot)[q]; alb[q] = .02
        return dict(alb=alb, bump=bump, emit=emit, wrap=.15)

    def dabs(s):
        r = s.rng; out = []
        n = 800; P = np.stack([r.uniform(-20, 26, n), r.uniform(0, 24, n), r.uniform(3, 40, n)], 1)
        z = .035 * r.uniform(.4, 1.6, n)
        out.append(pack(P, P * 0 + (0, 1, 0), z * 1.6, z, .5, 0, .75, emit=vec(.42, .47, .60) * r.uniform(.4, 1.1, (n, 1)), late=True))
        n = 130; P = np.stack([r.normal(5, 16, n), 10 + r.gamma(2, 9, n), r.uniform(120, 166, n)], 1)
        z = .16 * r.uniform(.4, 1.6, n)
        out.append(pack(P, P * 0 + (0, 1, 0), z, z, 0, 0, .9, emit=vec(4, 1.4, .3) * r.uniform(.3, 1.2, (n, 1)), late=True))
        n = 16; t = r.random(n); P = vec(2.22, 3.05, 20) + np.stack([r.normal(0, .06, n), t * .42, r.normal(0, .06, n)], 1)
        P[:, 1] += pass_h(1.6, 20.) - .72
        out.append(pack(P, P * 0 + (0, 1, 0), .07, .14, 0, 0, .9, emit=np.tile(vec(6, 3., .9), (n, 1))))
        # frosted pines on both shoulders
        for i in range(34):
            side = -1 if i % 2 else 1
            z0 = r.uniform(16, 120); x0 = 7 * math.sin(z0 * .032 + .6) + 3 * math.sin(z0 * .071) + side * r.uniform(13, 32)
            u = s.project(vec(x0, 0, z0)[None])[0][0] / s.w
            if .28 < u < .60 and z0 < 100:
                continue
            h = r.uniform(5, 10); g = pass_h(x0, z0) - .4; n = 700 if z0 < 60 else 300
            t = r.random(n) ** .8; a = r.uniform(0, 6.3, n); R = h * .22 * (1 - t) * (.4 + .6 * np.modf(t * 8 + r.uniform(0, .2, n))[0]) + .05
            P = np.stack([x0 + R * np.cos(a), g + t * h, z0 + R * np.sin(a)], 1)
            c = np.where((r.random(n) < .30)[:, None], vec(.55, .60, .70), vec(.035, .055, .06))
            out.append(pack(P, unit(np.stack([np.cos(a), .7 + 0 * a, np.sin(a)], 1)), .34 if z0 < 60 else .5, .11, np.where(np.cos(a) > 0, .5, -.5), c, .95, back=.2))
        out.append(birds(r, (2, 47, 110), (30, 6, 10), 6, 1.0, (.08, .10, .15)))
        return out


# ---------------------------------------------------------------- trench
@world
def m_trench(x, y, z):
    # long barrel vault with ribs; side channels cut through every other bay
    b = 9.; k = math.floor(z / b); w = z - (k + .5) * b
    R = 6.6
    v = math.sqrt(x * x + max(y - 3.4, 0.) ** 2)
    d = R - v if y > 3.4 else R - abs(x)
    side = max(math.sqrt(w * w + max(y - 2.2, 0.) ** 2) - 2.3, abs(x) - 16)
    d = max(d, -side); m = 1
    # flood of daylight wells in the crown of the vault, on alternate bays
    if y > 6:
        o = max(math.sqrt((x - 1.4) ** 2 + (z - (2 * math.floor(z / (2 * b)) + 1.) * b + 4.5) ** 2) - 1.55, y - 40)
        d = max(d, -o)
    # ribs, corbels
    rw = abs(w) - b / 2
    g = max(max(R - .65 - v if y > 3.4 else R - .65 - abs(x), v - R - 1 if y > 3.4 else abs(x) - R - 1), -rw - .62)
    d = min(d, g)
    d = min(d, max(box(abs(x) - R, y - 3.4, abs(w) - b / 2, 1.0, .28, .95), -9.))
    # ring of cut stone round each side channel
    a = math.sqrt(w * w + max(y - 2.2, 0.) ** 2)
    d = min(d, max(abs(a - 2.55) - .28, abs(abs(x) - R) - .22))
    # walkway on the left, broken further on
    t = 1.15 + .06 * noise(x * 2, 0., z * 2)
    q = max(box(x + 5.6, y - .2, z - 20, 2.35, t - .2, 60), -(math.sqrt((x + 3.0) ** 2 + (z - 17.5) ** 2) - 1.5 - noise(x, y, z)))
    if q < d:
        d = q
    # rubble
    for i in range(12):
        X = x - 3.1 - 2.8 * hash3(i, 1, 1) + 1.; Z = z - 6. - 30 * hash3(i, 2, 1); r = .4 + .55 * hash3(i, 3, 1)
        q = X * X + Z * Z
        if q < 7:
            A, B = rot(X, Z, i * 1.3); A, C = rot(A, y - .1, .5 * math.sin(i * 3.))
            q = box(A, C, B, r, r * .6, r * .8) - .06 - .1 * (noise(x * 2.5, y * 2.5, z * 2.5) - .5)
            d = min(d, q * .85)
    if y < 1.5:
        d = min(d, 3.) 
    # pipe along the right wall, and chains
    p = math.sqrt((x - 5.7) ** 2 + (y - 4.7) ** 2) - .34
    u = z - 4.5 * math.floor(z / 4.5 + .5); p = min(p, max(math.sqrt((x - 5.7) ** 2 + (y - 4.7) ** 2) - .46, abs(u) - .16))
    p = max(p, z - 33)
    p = min(p, cap(x, y, z, 5.7, 4.7, 33., 4.9, 3.6, 33.6, .34))
    if p < d:
        d = p; m = 3
    for i in range(3):
        X = x + 2.4 - i * 2.5 - .02 * y; Z = z - 13. - i * 9.
        g = math.sqrt(X * X + Z * Z); lo = 3.4 + i * 1.1
        if g < 1.2:
            l = y / .5 - math.floor(y / .5) - .5; p, q = (X, Z) if math.floor(y / .5) % 2 < 1 else (Z, X)
            g = max(math.sqrt((math.sqrt(p * p + (l * .5 * .55) ** 2) - .12) ** 2 + q * q) - .038, lo - y) * .8
            hook = math.sqrt((math.sqrt(X * X + (y - lo + .25) ** 2) - .25) ** 2 + Z * Z) - .05
            g = min(g, hook)
        else:
            g -= .8
        if g < d:
            d = g; m = 3
    # water
    q = y - .03 * (noise(x * .9, 0., z * .9) - .5)
    if q < d:
        d = q; m = 2
    q = figure(x + 4.9, y - 1.17, z - 13.5, 1.75)
    if q < d:
        d = q; m = 4
    return d, m


class Trench(Scene):
    """Drowned brick sewer. Green daylight falls through wells in the vault."""
    seed = 81
    m = staticmethod(m_trench)
    eye, at, fov = (-1.0, 2.5, -4.5), (1.3, 3.55, 12), 68
    sun, sun_col = (.10, 1, .055), vec(.62, 1.05, .50) * 11
    up, down = vec(.13, .20, .14) * 1.9, vec(.12, .18, .12) * 1.8
    far, steps, stride, ao, shadow_far, shadow_soft = 120, 170, .95, 1.8, 40, 20
    fog, fog_fall = .021, .0
    fog_col, fog_sun = vec(.09, .17, .115), vec(.09, .17, .115)
    lamps = [Lamp((-4.45, 1.95, 13.2), rgb('#ffa348', 3.2), .035, False, .12)] + \
            [Lamp((1.4, .3, 13.5 + 18 * i), vec(.36, .62, .28) * 40, .0, False, 3.) for i in range(4)] + [Lamp((0, 3, 92), vec(.55, .85, .55) * 110, .002, False, 20)]
    shaft = (.16, (.60, 1.0, .56), 90, 0, .0, .55)
    exposure, bloom, contrast = .76, .14, .9
    lo, hi, sat = (.94, 1.03, 1.0), (1.04, 1.01, .94), .88

    def look(s, P, N, M, T):
        n = len(P); a = fbm_a(P, .45, 5); fine = fbm_a(P, 2.6, 3)
        emit = np.zeros((n, 3)); refl = np.zeros(n); rn = N.copy()
        ang = np.arctan2(P[:, 1] - 3.4, P[:, 0]) * 6.6
        wall = np.where(P[:, 1] > 3.4, ang, P[:, 1])
        inx = np.abs(N[:, 2]) > .6
        u, v = np.where(inx, P[:, 0], P[:, 2]), np.where(inx, P[:, 1], wall)
        flat = (N[:, 1] > .7) & (P[:, 1] < 2); u, v = np.where(flat, P[:, 0], u), np.where(flat, P[:, 2] * .5, v)
        e, k = bricks(u, v, .62, .235)
        c = mix(vec(.20, .115, .075), vec(.13, .12, .095), k) * (.55 + .9 * a)[:, None] * (.35 + .65 * e)[:, None] * (.75 + .5 * fine)[:, None]
        slime = smooth(2.6, .5, P[:, 1] + 2.2 * (a - .5)) + smooth(.52, .7, fbm_a(P * (1.6, .16, 1.6), .8, 4)) * .8
        c = mix(c, vec(.045, .085, .03) * (.6 + a)[:, None], np.clip(slime, 0, .85))
        c *= (1 - .55 * smooth(.75, .25, P[:, 1]))[:, None]
        alb = c; bump = -.35 * bump_a(P, 2.4, 3) - .0
        q = M == 2
        w = bump_a(P, 1.2, 4) * .03
        for i in range(3):                       # rings under the wells
            z0 = 13.5 + 18 * i; d = np.hypot(P[:, 0] - 1.4, P[:, 2] - z0)
            w = w + (np.sin(d * 7) * .05 * np.exp(-d * .5))[:, None] * unit(P - (1.4, 0, z0) + 1e-3)
        rn[q] = (vec(0, 1, 0) + w * (1, 0, 1))[q]; refl[q] = 1; alb[q] = vec(.035, .07, .035); bump[q] = 0
        scum = q * smooth(.60, .72, fbm_a(P * (1, 0, 1), .55, 5)); alb = mix(alb, vec(.12, .17, .05), scum); refl *= 1 - .7 * scum
        q = M == 3; alb[q] = (mix(vec(.09, .095, .085), vec(.26, .12, .05), smooth(.42, .6, fbm_a(P, 1.8, 4))))[q]
        alb[M == 4] = vec(.17, .06, .04)
        return dict(alb=alb, bump=bump, refl=refl, rn=rn, emit=emit, spec=np.where(M == 1, .35, .15), gloss=24)

    def dabs(s):
        r = s.rng; out = []
        for i in range(4):                       # vines and drips in the wells of light
            z0 = 13.5 + 18 * i; n = 420; a = r.uniform(0, 6.3, 14)[r.integers(0, 14, n)]
            t = r.random(n); P = np.stack([1.4 + 1.5 * np.cos(a) + r.normal(0, .10, n), 9.9 - t * r.uniform(.8, 3.4, 14)[(a * 2).astype(int)], z0 + 1.5 * np.sin(a) + r.normal(0, .10, n)], 1)
            out.append(pack(P, unit(r.normal(size=(n, 3)) + (0, 1, 0)), .11, .06, r.uniform(0, 3, n), vec(.075, .115, .035) * r.uniform(.6, 1.6, (n, 1)), .95, back=.9))
            n = 60; P = np.stack([r.normal(1.5, .7, n), r.uniform(.2, 9, n), r.normal(z0, .7, n)], 1)
            out.append(pack(P, P * 0 + (0, 1, 0), .012, .11, 0, 0, .7, emit=np.tile(vec(.7, 1.15, .65), (n, 1)), late=True))
        out.append(sparks(r, (-5, .3, 3), (6, 7, 40), 260, .02, vec(.7, 1.2, .5), .7))
        return out


# ---------------------------------------------------------------- meadows
@jit
def mead_h(x, z):
    h = 1.6 + 5.4 * (fbm(x * .017 + 3.3, 2., z * .017, 4) - .45) * step01(5., 45., z)
    h += 8.8 * math.exp(-(((x - 17) / 23.) ** 2 + ((z - 84) / 17.) ** 2))      # the mill's hill
    h += 24 * step01(120., 330., z) * fbm(x * .010, 7., z * .010, 5)
    # the marsh lies low on the right
    c = 5.2 + .26 * z + 3.2 * math.sin(z * .16)
    w = step01(-3.5, 2.8, x - c) * step01(60., 38., z)
    h = h * (1 - w) + w * (-.75 + 1.7 * step01(.50, .72, fbm(x * .22, 5., z * .22, 3)))
    return h + .10 * (noise(x * .8, 0., z * .8) - .5)


@world
def m_meadows(x, y, z):
    d = (y - mead_h(x, z)) * .7; m = 1
    q = y - .02 * noise(x, 0., z)
    if z < 64 and q < d:
        d = q; m = 2
    # the mill
    X, Y, Z = x - 17, y - 10.2, z - 84.
    r = math.sqrt(X * X + (Y - 8) ** 2 + Z * Z)
    if r < 22:
        o = max(max(abs(X), abs(Z)), (abs(X) + abs(Z)) * .72)
        q = max(o - 4.1 + .125 * Y, -Y - 2, Y - 13)
        q = min(q, max(o - 5.0, abs(Y - 4.2) - .22))
        bite = math.sqrt((X + 3.2) ** 2 + (Y - 11.5) ** 2 + (Z + 1.5) ** 2) - 2.5 - 1.3 * noise(x * 1.2, y * 1.2, z * 1.2)
        q = max(q, -bite); q = max(q, -(max(o - 3.4 + .125 * Y, -Y, Y - 14)))
        A, B = rot(X, Z, .5)
        capm = max(roof(A, Y - 12.6, B, 3.0, 3.6, 3.3), -(roof(A, Y - 12.3, B, 2.7, 3.4, 5.)), -bite)
        capm = min(capm, max(box(A, Y - 13.8, B, 2.9, .10, 3.2), -9.))
        q = min(q, capm)
        if q < d:
            d = q * .9; m = 3
        # sails: four arms, one snapped, cloth in rags
        U, V, W = A, Y - 13.4, B + 4.0
        q = cap(U, V, W, 0., 0., 0., 0., 0., 3., .28)
        for i in range(4):
            c, s = math.cos(i * 1.5708 + .42), math.sin(i * 1.5708 + .42)
            p = U * c + V * s; g = -U * s + V * c
            L = 9.4 if i != 2 else 4.6
            q = min(q, box(p - L / 2, g, W, L / 2, .15, .12))
            if i != 2:
                l = p - math.floor(p / .95) * .95 - .475
                f = min(max(abs(l) - .05, abs(g - .95) - 1.0), abs(abs(g - .95) - .95) - .05)
                q = min(q, max(f, abs(W) - .05, 1.6 - p, p - L))
                rag = 6.5 * noise(p * .5 + i * 9, 1., 0.) + 4.2
                q = min(q, max(abs(W - .06) - .03, abs(g - .95) - .9, 2.0 - p, p - rag, .28 - noise(p * 1.4, g * 1.4, i * 5.)))
        if q < d:
            d = q * .8; m = 4
    elif r - 20 < d:
        d = r - 20
    # drowned trees in the marsh
    for i in range(4):
        a, b = [10.5, 15.5, 13.5, 21.][i], [10., 14., 24., 27.][i]
        X = x - a; Z = z - b; q = math.sqrt(X * X + Z * Z)
        if q < 5:
            X -= .35 * math.sin(y * .7 + i * 2); Z -= .2 * math.cos(y * .8)
            q = math.sqrt(X * X + Z * Z) - (.30 + .3 * math.exp(-y * 1.1)) * (1 - .09 * y); q = max(q, y - 6.3 + i * .4)
            s = 1 if i % 2 else -1
            # branches fork and droop, thinner each time
            for b in range(5):
                h0 = 2.3 + b * .78; u = s if b % 2 else -s; l = 1.9 - b * .24; k = hash3(i, b, 3)
                p = u * l * .55; e = u * l * (1. + .3 * k)
                q = min(q, limb(X, y, Z, 0., h0, 0., p, h0 + .75, .3 * k, .13 - .012 * b, .06),
                        limb(X, y, Z, p, h0 + .75, .3 * k, e, h0 + 1.0 + .9 * k, .1, .06, .02),
                        limb(X, y, Z, p, h0 + .75, .3 * k, p + u * .15, h0 + 1.7 + .4 * k, -.2, .045, .012),
                        limb(X, y, Z, e, h0 + 1.0 + .9 * k, .1, e + u * .55, h0 + .85 + .8 * k, .3, .022, .008))
        else:
            q -= 3.5
        if q * .75 < d:
            d = q * .75; m = 5
    # leaning fence between field and marsh
    for i in range(9):
        b = 3.5 + i * 2.9; a = 4.7 + .26 * b + 3.2 * math.sin(b * .16) - 3.9
        X = x - a; Z = z - b
        q = X * X + Z * Z
        if q < 6:
            q = cap(X, y - mead_h(a, b), Z, 0., -.3, 0., .22 * math.sin(i * 5.), 1.25, .1, .075)
            if q < d:
                d = q; m = 5
    q = figure(x - 2.7, y - mead_h(2.7, 17.), z - 17., 1.75)
    if q < d:
        d = q; m = 6
    return d, m


class Meadows(Scene):
    """Sunflowers under a low sun; the ground on the right has turned to poison."""
    seed = 91
    m = staticmethod(m_meadows)
    eye, at, fov = (-1.8, 5.2, -7), (4.6, 6.6, 30), 62
    sun, sun_col = (-.22, .20, 1), vec(1.3, .74, .33) * 3.4
    up, down = vec(.34, .38, .42) * .62, vec(.26, .22, .10) * .5
    far, steps, stride, ao, shadow_far, shadow_soft = 420, 190, .9, 1.6, 70, 12
    fog, fog_fall, fog_base = .0056, .06, 0
    fog_col, fog_sun, fog_pow = vec(.44, .38, .33), vec(1.35, .80, .38), 6
    lamps = [Lamp((13.5, .8, 12), vec(.32, .95, .12) * 6, .004, False, 6), Lamp((17, .9, 22), vec(.32, .95, .12) * 8, .004, False, 8)]
    sky_fog = .3
    exposure, bloom = .56, .12
    lo, hi, sat = (.95, 1.0, 1.04), (1.05, 1.0, .92), 1.10

    def sky(s, rd):
        y = np.clip(rd[:, 1], 0, 1); g = np.clip(rd @ s.sun, 0, 1)
        c = mix(vec(1.15, .68, .36), vec(.42, .42, .44), smooth(0, .25, y)); c = mix(c, vec(.10, .19, .30), smooth(.12, .5, y))
        c = c + (g ** 10)[:, None] * vec(1., .55, .2) + (g ** 260)[:, None] * vec(7, 4.4, 2.)
        a, l = clouds(rd, .55, .40, .22, s.sun, 31.3, .10, 1.4)
        lit = mix(vec(.15, .18, .25), vec(.62, .46, .40), l) + ((l ** 2) * (g ** 4 + .10))[:, None] * vec(2.2, 1.1, .45)
        return mix(c, lit, a * smooth(.02, .12, y) * .92 * (1 - .8 * g ** 45))

    def look(s, P, N, M, T):
        n = len(P); a = fbm_a(P, .4, 5); fine = fbm_a(P, 2.5, 3)
        alb = mix(vec(.13, .12, .04), vec(.20, .16, .06), a) * (.6 + .8 * fine)[:, None]
        field = smooth(.42, .56, fbm_a(P * (1, 0, 1), .028, 3)) * smooth(40, 70, T)
        rows = .7 + .3 * np.sin(P[:, 0] * 1.1 + P[:, 2] * .25)
        alb = mix(alb, vec(.50, .34, .05) * rows[:, None], field * .85)
        mud = smooth(.9, .2, P[:, 1]) * (T < 60); alb = mix(alb, vec(.045, .055, .02), mud)
        emit = np.zeros((n, 3)); refl = np.zeros(n); rn = N.copy(); bump = -.25 * bump_a(P, 1.6, 3)
        q = M == 2
        sw = ridge_a(P * (1, 0, 1.6), .5, 5)
        refl[q] = .85; rn[q] = (vec(0, 1, 0) + bump_a(P * (1, 1, 1.6), .8, 3) * (.03, 0, .03))[q]
        alb[q] = vec(.05, .11, .015)
        emit[q] = (vec(.06, .19, .014) * (.30 + 1.9 * smooth(.45, .75, sw))[:, None])[q]
        scum = q * smooth(.52, .62, fbm_a(P * (1, 0, 1), .9, 4)); alb = mix(alb, vec(.17, .25, .04), scum); refl *= 1 - .8 * scum
        q = M == 3; u, v = wall_uv(P, N); e, k = bricks(u, v, .4, 1.9)
        alb[q] = (mix(vec(.19, .14, .10), vec(.28, .22, .17), k) * ((.55 + .45 * e) * (.6 + .8 * a))[:, None])[q]
        q = M == 4; alb[q] = (vec(.26, .20, .14) * (.6 + .8 * fine)[:, None])[q]
        q = M == 5; alb[q] = (vec(.07, .055, .04) * (.5 + fine)[:, None])[q]
        alb[M == 6] = vec(.17, .05, .035)
        return dict(alb=alb, bump=bump * (M != 2)[:, None], refl=refl, rn=rn, emit=emit, back=np.where(M == 4, .35, 0.))

    def dabs(s):
        r = s.rng; out = []
        # sunflowers in rough rows, thinning with distance
        n = 12000; z = -3 + 78 * r.random(n) ** 1.9; x = r.uniform(-1, 1, n) * (9 + z * .85) - 3
        x = np.round(x / .62) * .62 + r.normal(0, .13, n)
        c = 4.7 + .26 * z + 3.2 * np.sin(z * .16) - 4.6
        ok = (x < np.where(z < 45, c, 1e3)) & (np.hypot(x - 17, z - 84) > 6) & ((np.abs(x - 2.7) > .9) | (np.abs(z - 16) > 2)) & (np.abs(x - (.3 + .14 * z)) > .75)
        x, z = x[ok], z[ok]; n = len(x); g = np.array([mead_h(a, b) for a, b in zip(x, z)])
        h = r.uniform(1.15, 1.75, n); near = z < 26
        P = np.stack([x, g + h, z], 1)
        i = np.flatnonzero(near)
        out.append(pack(P[i] - np.stack([h[i] * 0, h[i] * .5, h[i] * 0], 1), P[i] * 0 + (0, 1, 0), .022, h[i] * .5, r.normal(0, .06, len(i)), vec(.09, .13, .03), .95, ao=np.full(len(i), .6)))
        for t in (.35, .55, .75):                # leaves
            sd = r.choice([-1, 1], len(i))
            Q = P[i] + np.stack([sd * .16, -h[i] * t, r.normal(0, .08, len(i))], 1)
            out.append(pack(Q, unit(r.normal(size=(len(i), 3)) * .5 + (0, 1, 0)), .19, .085, sd * -.5 + r.normal(0, .3, len(i)), vec(.12, .19, .04) * r.uniform(.6, 1.4, (len(i), 1)), .95, ao=np.full(len(i), 1.1 - t), back=.9))
        # heads: a ring of petals behind a dark face (they face us, sun glows through)
        shade = (.30 + .70 * smooth(.36, .58, fbm_a(P * (1, 0, 1), .11, 3))) * (.35 + .65 * smooth(-9, 4, x - .10 * z + .25 * z))
        k = 11; i = np.flatnonzero(z < 17); m = len(i)
        rad = .185 * r.uniform(.8, 1.25, m); tl = r.uniform(.6, .95, m)
        for j in range(k):
            a = j * math.tau / k + r.normal(0, .12, m)
            Q = P[i] + np.stack([np.cos(a) * rad, np.sin(a) * rad * tl, np.full(m, .02)], 1)
            out.append(pack(Q, np.tile(vec(0, .3, -1), (m, 1)), .115, .05, -a, mix(vec(.60, .25, .02), vec(.80, .44, .04), r.random(m)) * shade[i][:, None], .95, back=.8, ao=shade[i]))
        out.append(pack(P[i] - (0, 0, .05), np.tile(vec(0, .3, -1), (m, 1)), rad * .62, rad * .62 * tl, 0, vec(.075, .04, .02), .97, back=.15))
        i = np.flatnonzero(z >= 17); m = len(i)
        out.append(pack(P[i], np.tile(vec(0, .3, -1), (m, 1)), .26, .19, 0, mix(vec(.55, .24, .02), vec(.78, .44, .05), r.random(m)) * shade[i][:, None], .95, back=.8, ao=shade[i]))
        out.append(pack(P[i] - (0, 0, .05), np.tile(vec(0, .3, -1), (m, 1)), .10, .08, 0, vec(.08, .045, .02), .9, back=.15))
        j = np.flatnonzero(z >= 17)
        out.append(pack(P[j] - (0, .5, 0), unit(r.normal(size=(len(j), 3)) + (0, 1, 0)), .30, .40, 0, vec(.10, .14, .035) * r.uniform(.6, 1.3, (len(j), 1)), .9, back=.7, ao=np.full(len(j), .6)))
        # sick reeds in the marsh, and bubbles of glow
        n = 5000; P = np.stack([r.uniform(3, 34, n), np.zeros(n), r.uniform(-1, 40, n)], 1); P[:, 1] = [mead_h(a, c) for a, _, c in P]
        P = P[(P[:, 1] < .75) & (P[:, 1] > -.35) & (fbm_a(P, .5, 3) > .43)]; P[:, 1] = np.maximum(P[:, 1], 0)
        out.append(grass(r, P, .95, [vec(.16, .19, .05), vec(.24, .20, .07), vec(.09, .13, .03)], w=.035))
        n = 170; P = np.stack([r.uniform(7, 26, n), .1 + r.gamma(1.6, .5, n), r.uniform(5, 32, n)], 1)
        z = .03 * r.uniform(.5, 1.7, n); out.append(pack(P, P * 0 + (0, 1, 0), z, z, 0, 0, .9, emit=vec(.7, 2.2, .25) * r.uniform(.3, 1.2, (n, 1)), late=True))
        # mist lying on the poison
        n = 260; P = np.stack([r.uniform(6, 30, n), r.uniform(.2, .9, n), r.uniform(6, 36, n)], 1)
        out.append(pack(P, P * 0 + (0, 1, 0), r.uniform(1.2, 3, n), r.uniform(.15, .4, n), 0, 0, .06, emit=np.tile(vec(.42, .70, .18), (n, 1))))
        out.append(birds(r, (6, 26, 62), (18, 8, 8), 13, .8, (.09, .07, .06)))
        return out


# ---------------------------------------------------------------- marin
MR_TREES = np.array([[-11., 14, 2.9], [16.5, 12, 3.4], [6.5, 46, 4.2], [-17, 38, 3.4], [25, 36, 3.6], [-7, 66, 3.2], [20, 70, 3.8], [-28, 62, 3.8], [36, 64, 4.], [2, 96, 4.], [-18, 100, 4.2], [28, 104, 4.5], [-42, 92, 4.5], [48, 96, 4.5], [-30, 32, 3.4], [-37, 50, 4.], [12, 110, 4.]])
MR_GAPS = np.array([[2.5, 15, 2.6], [6, 38, 3.4], [-7, 25, 2.4], [13, 27, 2.8], [-5, 52, 3.6], [17, 50, 3.], [10, 16, 1.6]])


@jit
def marin_h(x, z):
    h = 1.5 * (fbm(x * .07, 4., z * .07, 4) - .5) * 2 + .2 * (noise(x * .6, 1., z * .6) - .5)
    c = 1.4 + 3 * math.sin(z * .10)
    return h * (1 - .8 * step01(4., 1., abs(x - c))) + .02 * z


@jit
def tier(x, y, z, r, h):
    """One storey of the temple: drum of posts under a wide curved roof."""
    q = math.sqrt(x * x + z * z); a = math.atan2(z, x)
    w = 6.2831853 / 8; b = a - w * (math.floor(a / w) + .5); X = q * math.cos(b); Z = q * math.sin(b)
    d = max(X - r, abs(y - h * .5) - h * .5)
    d = min(d, max(X - r * 1.28, abs(y) - .16))
    p = math.sqrt((X - r * 1.18) ** 2 + (abs(Z) - r * .46) ** 2) - .13
    d = min(d, max(p, abs(y - h * .5) - h * .5))
    t = clamp((y - h) / 1.9, 0., 1.)                    # swept eaves
    d = min(d, max((X - (r * 1.55 * (1 - t) ** 1.7 + r * .62 * t)) * .62, h - y, y - h - 1.9))
    return d


@world
def m_marin(x, y, z):
    top = 1.8 + .02 * z                          # nothing of the ground is above this
    d = (y - marin_h(x, z)) * .7 if y < top + .5 else y - top; m = 1
    e = math.exp(-max(y, 0.) * .26)
    for i in range(17):
        a, b, r = MR_TREES[i, 0], MR_TREES[i, 1], MR_TREES[i, 2]
        o = r * (1.1 + 1.8 * e)
        if (x - a) ** 2 + (z - b) ** 2 > (d + o + 1.3) ** 2:
            continue                              # too far away to matter
        X = x - a - .9 * math.sin(y * .05 + i * 2); Z = z - b - .8 * math.cos(y * .06 + i)
        q = math.sqrt(X * X + Z * Z)
        if q - o < 1.2 and (q - o) * .6 < d:
            t = math.atan2(Z, X)
            R = r * (.70 + e * (1.0 + .75 * math.sin(t * 6 + i * 1.7 + .5 * math.sin(t * 3))) + .07 * math.sin(t * 13 + 3 * noise(x * .3, y * .12, z * .3)) + .25 * step01(26., 44., y))
            q = (q - R) * .6
            if q < d:
                d = q; m = 2
        elif q - o + .3 < d:
            d = q - o + .3
    # living roots arch over the path
    for i in range(4):
        z0 = [7.5, 19., 27., 10.][i]; x0 = [6.5, -5.5, 6., -6.5][i]; R = [3.6, 4.2, 5., 2.6][i]; r = [.42, .5, .6, .3][i]
        X = x - x0; Z = z - z0 - .35 * X - .4 * math.sin(X * .8)
        q = math.sqrt((math.sqrt(X * X + (y + .6) ** 2) - R - .35 * math.sin(X * 1.3 + i)) ** 2 + Z * Z)
        q = (q - r * (.8 + .35 * noise(x * 1.2, y * 1.2, z * 1.2))) * .6
        if q < d:
            d = q; m = 2
    # treetop temple: three storeys and a mast, wrapped round the big trunk
    X, Y, Z = x - 6.0, y - 21.5, z - 45.5
    q = math.sqrt(X * X + (Y - 7) ** 2 + Z * Z)
    if q < 21:
        g = min(tier(X, Y, Z, 6.0, 3.0), tier(X, Y - 4.4, Z, 4.5, 2.7), tier(X, Y - 8.4, Z, 3.1, 2.4))
        g = min(g, cone(X, Y - 12.4, Z, .32, .03, 4.6), math.sqrt((math.sqrt(X * X + (Y - 14.6) ** 2) - .8) ** 2 + Z * Z) - .10)
        for i in range(6):                       # struts below the deck
            a = i * 1.0472 + .3
            g = min(g, cap(X, Y, Z, 7 * math.cos(a), -.1, 7 * math.sin(a), 2.8 * math.cos(a), -6.5, 2.8 * math.sin(a), .22))
        g = g * .85
        if g < d:
            d = g; m = 3
    elif q - 19 < d:
        d = q - 19
    # rope bridges out to other trunks, and one hut
    for i in range(2):
        ax, ay, az = [-1.5, 13.][i], 21.2, [44., 43.][i]; bx, by, bz = [-15.2, 23.][i], [17., 24.][i], [38.5, 37.][i]
        dx, dz = bx - ax, bz - az; L = math.sqrt(dx * dx + dz * dz)
        t = clamp(((x - ax) * dx + (z - az) * dz) / (L * L), 0., 1.)
        yy = ay + (by - ay) * t - 2.4 * 4 * t * (1 - t)
        s = math.sqrt((x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2)
        u = t * L / .55; u -= math.floor(u) + .5
        q = max(s - .6, abs(y - yy) - .06, abs(u) * .55 - .21)
        q = min(q, math.sqrt((s - .62) ** 2 + (y - yy - .95) ** 2) - .045)
        if q * .7 < d:
            d = q * .7; m = 3
    X, Y, Z = x + 16.2, y - 17.2, z - 37.6
    q = math.sqrt(X * X + Y * Y + Z * Z)
    if q < 9:
        g = min(tier(X, Y, Z, 3.2, 2.3), cone(X, Y + 4.4, Z, .3, 3.6, 4.4)) * .85
        if g < d:
            d = g; m = 3
    q = figure(x - .9, y - marin_h(.9, 12.5), z - 12.5, 1.8)
    if q < d:
        d = q; m = 4
    return d, m


@world
def o_marin(x, y, z):
    d, m = m_marin(x, y, z)
    if y > 30:
        gap = -9.                                 # round openings, one light shaft each
        for i in range(7):
            gx, gz = x - MR_GAPS[i, 0] + .42 / .78 * y, z - MR_GAPS[i, 1] - .52 / .78 * y
            gap = max(gap, MR_GAPS[i, 2] - math.sqrt(gx * gx + gz * gz))
        gap += 1.6 * (noise(x * .5, y * .5, z * .5) - .5)
        c = max(abs(y - 42.) - 6, gap * .8) * .9
        d = min(d, max(c, 0.) if y < 50 else 5.)
    return d, m


class Marin(Scene):
    """Trees as wide as houses, and a lamplit temple hung in the light above."""
    seed = 101
    m, occ = staticmethod(m_marin), staticmethod(o_marin)
    eye, at, fov = (-1.6, 3.4, -13), (3.4, 12.2, 32), 68
    sun, sun_col = (-.42, .78, .52), vec(1., .80, .42) * 14
    up, down = vec(.28, .38, .28) * 1.3, vec(.17, .20, .10) * 1.2
    far, steps, stride, ao, shadow_far, shadow_soft = 170, 180, .92, 3., 60, 8
    fog, fog_fall, fog_base = .0062, .004, 0
    fog_col, fog_sun, fog_pow = vec(.15, .28, .24), vec(1.0, .95, .52), 5
    lamps = [Lamp((6, 23.2, 36.8), rgb('#ffa348', 40), .002, False, 2), Lamp((-13.4, 18.6, 35.4), rgb('#ffa348', 12), .003, False, .8), Lamp((1.35, 1.35, 12.2), rgb('#ffa348', 1.6), .03, False, .1)]
    shaft = (.075, (.95, .90, .48), 62, 0, .0, .5)
    exposure, bloom, contrast = .62, .13, .85
    lo, hi, sat = (.90, 1.03, 1.0), (1.05, 1.01, .92), 1.05

    def sky(s, rd):
        n = fbm_a(rd, 7., 4); g = np.clip(rd @ s.sun, 0, 1)
        return mix(vec(.14, .24, .19), vec(1.0, 1.1, .70), smooth(.45, .75, n) * smooth(-.05, .5, rd[:, 1])) + (g ** 10)[:, None] * vec(1.2, 1.1, .6)

    def look(s, P, N, M, T):
        n = len(P); a = fbm_a(P, .35, 5); fine = fbm_a(P, 2.2, 4)
        emit = np.zeros((n, 3))
        alb = mix(vec(.09, .075, .04), vec(.085, .13, .035), smooth(.4, .6, a)) * (.5 + fine)[:, None]
        bump = -.3 * bump_a(P, 1.8, 3)
        q = M == 2
        ba = ridge_a(P * (1, .16, 1), 1.1, 4)
        c = vec(.115, .085, .058) * (.3 + 1.7 * ba)[:, None]
        c = mix(c, vec(.075, .13, .035) * (.5 + fine)[:, None], smooth(.45, .62, a + .25 * N[:, 1]) * smooth(24, 3, P[:, 1]))
        alb[q] = c[q]; bump[q] = (-.9 * bump_a(P * (1, .2, 1), 1.3, 3))[q]
        q = M == 3
        top = N[:, 1] > .25
        g = fbm_a(P * (3, 1, 3), 1.2, 3)
        alb[q] = (np.where(top[:, None], mix(vec(.12, .20, .15), vec(.22, .16, .08), smooth(.4, .6, a)), vec(.24, .14, .08)) * (.5 + g)[:, None])[q]
        # lattice windows, warm inside
        for cx, cz, y0, hs, rs in ((6., 45.5, 21.5, (0, 4.4, 8.4), (6., 4.5, 3.1)), (-16.2, 37.6, 17.2, (0,), (3.2,))):
            rr = np.hypot(P[:, 0] - cx, P[:, 2] - cz); an = np.arctan2(P[:, 2] - cz, P[:, 0] - cx)
            for h, rad in zip(hs, rs):
                y = P[:, 1] - y0 - h; f = an / (math.tau / 16); f = np.abs(f - np.floor(f) - .5)
                w = q & (np.abs(N[:, 1]) < .3) & (y > .55) & (y < 2.05) & (rr < rad * 1.1) & (f < .36)
                emit[w] = rgb('#ffac4e', 3.6)
        alb[M == 4] = vec(.20, .05, .035)
        return dict(alb=alb, bump=bump, emit=emit)

    def dabs(s):
        r = s.rng; out = []
        green = [vec(.10, .19, .035), vec(.17, .26, .05), vec(.07, .14, .05), vec(.28, .30, .06)]
        n = 210; C = np.stack([r.uniform(-50, 56, n), r.uniform(27, 44, n), r.uniform(16, 110, n)], 1)
        u = (C[:, 0] - 6) / (C[:, 2] + 11) * 56
        C = C[(np.abs(u) > 13) | (C[:, 1] > 30 + .24 * C[:, 2]) | (C[:, 2] > 75)]
        out.append(foliage(r, C, r.uniform(2.6, 6, len(C)), 260, .42, green, .9))
        # dark boughs framing the top corners
        C = np.concatenate([np.stack([r.uniform(-13, -7, 16), r.uniform(10, 14, 16), r.uniform(3, 9, 16)], 1), np.stack([r.uniform(9.5, 16, 14), r.uniform(10, 15, 14), r.uniform(3, 9, 14)], 1)])
        out.append(foliage(r, C, r.uniform(.9, 1.7, len(C)), 330, .13, [vec(.05, .09, .03), vec(.08, .12, .03)], .7))
        # hanging moss from bridges and boughs
        n = 90; k = 30; x0 = np.repeat(r.uniform(-15, 23, n), k); t = np.tile(np.linspace(0, 1, k), n); L = np.repeat(r.uniform(1.5, 6, n), k)
        P = np.stack([x0 + r.normal(0, .06, n * k), np.repeat(r.uniform(18, 30, n), k) - t * L, np.repeat(r.uniform(30, 44, n), k)], 1)
        out.append(pack(P, P * 0 + (0, .3, -1), .07 * (1.3 - t), .22, 0, vec(.13, .19, .06), .8, back=.8))
        # ferns: arching fans of leaflets
        nf = 240; f = np.stack([r.uniform(-15, 17, nf), np.zeros(nf), -6 + 36 * r.random(nf) ** 1.4], 1); f = f[np.abs(f[:, 0] - 1.4 - 3 * np.sin(f[:, 2] * .1)) > 1.7]
        f[:, 1] = [marin_h(a, c) for a, _, c in f]; nf = len(f)
        fr, lf = 9, 13; i = np.repeat(np.arange(nf), fr * lf); az = np.repeat(r.uniform(0, 6.3, nf * fr), lf); t = np.tile(np.linspace(.15, 1, lf), nf * fr)
        S = np.repeat(r.uniform(.6, 1.3, nf), fr * lf)
        P = f[i] + np.stack([np.cos(az) * t * S, S * (1.25 * t - .95 * t * t), np.sin(az) * t * S], 1)
        out.append(pack(P, unit(np.stack([np.cos(az) * .4, 1 + 0 * az, np.sin(az) * .4], 1)), .19 * S * (1.15 - t), .045, r.normal(0, .5, len(P)), np.array(green)[r.integers(0, 3, len(P))] * r.uniform(.8, 1.4, (len(P), 1)), .95, back=.9, ao=.4 + .6 * t))
        n = 9000; P = np.stack([r.uniform(-15, 17, n), np.zeros(n), -7 + 34 * r.random(n) ** 1.5], 1); P[:, 1] = [marin_h(a, c) for a, _, c in P]
        P = P[fbm_a(P, .5, 3) > .43]
        out.append(grass(r, P, .30, green, w=.03))
        out.append(sparks(r, (-9, .5, 0), (12, 14, 34), 260, .035, vec(1.6, 1.7, .7), .8))
        # lanterns on the bridges
        P = np.array([[-5, 18.6, 42.3], [-9, 17.3, 40.7], [-12.3, 17.3, 39.4], [16, 21, 41.2], [19.4, 21.8, 39.2], [.2, 22.2, 38.5], [11.8, 22.2, 38.5]])
        out.append(pack(P, P * 0 + (0, 1, 0), .17, .24, 0, 0, .95, emit=np.tile(vec(7, 3.6, 1.2), (len(P), 1))))
        out.append(birds(r, (-4, 27, 38), (10, 8, 8), 8, .5, (.10, .15, .12)))
        return out


# ================================================================ running it
SCENES = dict(shallows=Shallows, keep=Keep, glades=Glades, iona=Iona, sacrament=Sacrament,
              crucible=Crucible, trench=Trench, meadows=Meadows, marin=Marin, **{'pass': Pass})
def draw(name, out, draft):
    t = time.time()
    w = 768 if draft else 1536
    img = SCENES[name](w, w // 2).render()
    px = (img * 255 + .5).astype(np.uint8)[..., ::-1]
    path = os.path.join(out, f'place-{name}.jpg')
    for q in range(88, 40, -3):             # best quality that fits the budget
        ok, buf = cv2.imencode('.jpg', px, [cv2.IMWRITE_JPEG_QUALITY, q, cv2.IMWRITE_JPEG_PROGRESSIVE, 1, cv2.IMWRITE_JPEG_OPTIMIZE, 1])
        if len(buf) <= KB * 1024:
            break
    with open(path, 'wb') as f:
        f.write(buf.tobytes())
    print(f'{name:10s} {len(buf) / 1024:5.1f} KB  quality {q}  {time.time() - t:5.1f} s', flush=True)


def main():
    a = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    a.add_argument('--only', help='one or more names, comma separated')
    a.add_argument('--out', default=OUT)
    a.add_argument('--draft', action='store_true')
    a = a.parse_args()
    names = a.only.split(',') if a.only else list(SCENES)
    bad = [n for n in names if n not in SCENES]
    if bad:
        sys.exit(f'Unknown: {", ".join(bad)}. Names: {", ".join(SCENES)}')
    os.makedirs(a.out, exist_ok=True)
    if len(names) == 1:
        return draw(names[0], a.out, a.draft)
    # one process per picture, one core each
    todo, live, bad = list(names), [], 0
    env = dict(os.environ, NUMBA_NUM_THREADS='1', OMP_NUM_THREADS='1', OPENBLAS_NUM_THREADS='1')
    while todo or live:
        while todo and len(live) < (os.cpu_count() or 4):
            cmd = [sys.executable, os.path.abspath(__file__), '--only', todo.pop(0), '--out', a.out] + ['--draft'] * a.draft
            live.append(subprocess.Popen(cmd, env=env))
        time.sleep(.1)
        bad += sum(p.poll() not in (None, 0) for p in live)
        live = [p for p in live if p.poll() is None]
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()

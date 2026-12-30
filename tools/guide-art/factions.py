#!/usr/bin/env python3
"""Paints the six wide faction pictures of the guide (nrftw-guide/art/class-<id>.jpg).

    python3 factions.py                 draw all six, side by side
    python3 factions.py --only born     draw one
    python3 factions.py --draft         small and quick
    python3 factions.py --out DIR       write somewhere else

All six take about three minutes on four cores; one alone 20 to 45 seconds
once numba has compiled.

Uses the ray marcher, light and painter from scenes.py. New here: a small kit of
body parts (plate arms, legs, hoods, cloaks, blades) to build people from, and a
fake reflection of the scene's lights for steel. People stand at their own
origin, look towards -z (at us) and are about 1.9 units tall.
All designs are our own reading of the words in the guide, not the game's art.
"""
import argparse
import math
import os
import subprocess
import sys
import time

import cv2
import numpy as np

import scenes as S
from scenes import (Lamp, Scene, box, bricks, bump_a, cap, clamp, clouds, cone, cyl, fbm, fbm_a, grass, jit, limb, mix,
                    noise, pack, ridge_a, rot, smin, smooth, sparks, step01, stone, trace, normals, unit, vec, wall_uv, world)

OUT, KB = S.OUT, 84
# Materials
GROUND, WALL, STEEL, CLOTH, LEATHER, GOLD, WOOD, SKIN, GLOW, CLOTH2, VOID, FAR, GLASS, BONE, FUR, ROOF, BEARD = range(1, 18)


# ================================================================ body kit
@jit
def ell(x, y, z, a, b, c):
    k = math.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2)
    g = math.sqrt((x / a / a) ** 2 + (y / b / b) ** 2 + (z / c / c) ** 2) + 1e-9
    return k * (k - 1) / g


@jit
def plate_arm(x, y, z, sx, sy, sz, ex, ey, ez, hx, hy, hz):
    """Armoured arm from shoulder over elbow to hand: (steel, padding)."""
    pad = min(limb(x, y, z, sx, sy, sz, ex, ey, ez, .078, .062), limb(x, y, z, ex, ey, ez, hx, hy, hz, .058, .042))
    # stacked shoulder plates
    ox, oy, oz = sx + (.035 if sx > 0 else -.035), sy + .02, sz
    r = ell(x - ox, y - oy, z - oz, .140, .125, .140)
    r = smin(r, limb(x, y, z, ox, oy - .02, oz, sx * .62 + ex * .38, sy * .62 + ey * .38, sz * .62 + ez * .38, .128, .100), .04)
    st = r + .007 * step01(.30, .5, abs(((y - oy + abs(x - ox) * .45) * 15) % 1. - .5)) - .004
    st = min(st, limb(x, y, z, sx * .6 + ex * .4, sy * .6 + ey * .4, sz * .6 + ez * .4, sx * .2 + ex * .8, sy * .2 + ey * .8, sz * .2 + ez * .8, .088, .074))
    st = min(st, ell(x - ex, y - ey, z - ez, .083, .083, .09))
    st = min(st, limb(x, y, z, ex * .78 + hx * .22, ey * .78 + hy * .22, ez * .78 + hz * .22, ex * .2 + hx * .8, ey * .2 + hy * .8, ez * .2 + hz * .8, .071, .054))
    st = min(st, limb(x, y, z, ex * .22 + hx * .78, ey * .22 + hy * .78, ez * .22 + hz * .78, ex * .1 + hx * .9, ey * .1 + hy * .9, ez * .1 + hz * .9, .074, .055))
    st = min(st, ell(x - hx, y - hy, z - hz, .058, .055, .062) + .004 * math.sin(y * 170))
    return st, pad


@jit
def cloth_arm(x, y, z, sx, sy, sz, ex, ey, ez, hx, hy, hz, r):
    """Sleeve with creases, and the hand."""
    c = .006 * math.sin(38 * (x + y * 1.3 - z)) + .012 * (noise(x * 14, y * 14, z * 14) - .5)
    d = smin(limb(x, y, z, sx, sy, sz, ex, ey, ez, r, r * .8), limb(x, y, z, ex, ey, ez, hx, hy, hz, r * .8, r * .55), .03) + c
    return d, ell(x - hx, y - hy, z - hz, .05, .055, .05) + .004 * math.sin(y * 170)


@jit
def leg(x, y, z, hx, hy, hz, kx, ky, kz, ax, ay, az, tx, tz, plate):
    """Leg and boot. plate adds knee caps and greave ridges."""
    d = limb(x, y, z, hx, hy, hz, kx, ky, kz, .115, .080)
    d = smin(d, limb(x, y, z, kx, ky, kz, ax, ay, az, .082, .056), .03)
    d = min(d, max(limb(x, y, z, ax, ay - .02, az, ax + tx, ay - .045, az + tz, .070, .045), ay - .085 - y))
    if plate:
        d = min(d, ell(x - kx, y - ky, z - kz + .02, .088, .10, .10))
        d = min(d, limb(x, y, z, kx, ky - .10, kz, ax, ay + .10, az, .092, .068))
    else:
        d = min(d, limb(x, y, z, kx, ky - .12, kz, ax, ay, az, .084, .066) + .006 * math.sin(y * 48))
    return d


@jit
def skirt(x, y, z, r1, r2, y0, y1, n, amp, seed):
    """Hanging cloth round the waist, wide at the hem (y0), with folds."""
    t = clamp((y1 - y) / (y1 - y0), 0., 1.)
    a = math.atan2(z, x)
    f = math.sin(a * n + 2.2 * noise(a * 2 + seed, y * 2.2, seed)) + .5 * math.sin(a * n * 2.3 + seed + y * 3)
    hem = y0 + .05 * noise(a * 5 + seed, seed, 0.) - .02
    q = math.sqrt(x * x + (z * 1.18) ** 2)
    r = r2 + (r1 - r2) * t ** .85 + f * amp * t
    return max((q - r) * .72, hem - y, y - y1)


@jit
def cloak(x, y, z, top, hem, w1, w2, wind, fly, seed):
    """Cloak hanging from the shoulders behind the body, open at the front."""
    t = clamp((top - y) / (top - hem), 0., 1.2)
    x = x - wind * t * t; z = z - .02 - fly * t * t
    a = math.atan2(z, x)
    f = math.sin(a * 9 + 2.5 * noise(a * 2 + seed, y * 1.6, seed)) + .5 * math.sin(a * 17 + y * 2 + seed)
    w = w1 + (w2 - w1) * t ** .8
    q = math.sqrt(x * x + (z * 1.35) ** 2)
    d = abs(q - w - f * .030 * t) - .014
    rag = hem + .16 * noise(a * 6 + seed, seed, 1.) * noise(a * 17, seed, 2.) * 2
    return max(d * .62, -z - .05 - .10 * (1 - t), rag - y, y - top - .02)


@jit
def hood(x, y, z, tip):
    """Hood round a head at the origin: (cloth, dark inside)."""
    c = .006 * math.sin(y * 40 + x * 22) + .010 * (noise(x * 13 + 5, y * 9, z * 9) - .5)
    d = ell(x, y, z - .015, .140, .180, .160)
    d = smin(d, limb(x, y, z, 0., .09, .05, 0., .15 + tip * .3, .16 + tip, .10, .03), .09)
    d = smin(d, max(ell(x, y + .23, z, .27, .13, .20), -y - .33), .09) + c
    o = ell(x, y - .005, z + .15, .088 - .15 * max(y, 0.), .135, .15)
    return max(d, -o) * .85, ell(x, y, z - .02, .115, .15, .12)


@jit
def blade(x, y, z, w, t, h, tip):
    """Straight blade along +y from 0 to h, diamond section."""
    k = w * clamp((h - y) / tip, 0., 1.)
    d = (abs(x) * t + abs(z) * w - k * t) / math.sqrt(t * t + w * w)
    return max(d, -y, y - h)


@jit
def arc(x, y, z, R, a0, a1, w, t):
    """Curved blade: part of a ring in the xy plane from angle a0 (wide) to a1 (point)."""
    r = math.sqrt(x * x + y * y); a = math.atan2(y, x)
    m = (a0 + a1) * .5
    a = m + math.atan2(math.sin(a - m), math.cos(a - m))
    k = clamp((a1 - a) / (a1 - a0), 0., 1.)
    ww = w * min(1., (k * 1.5) ** .75)
    q = (R - w * .6 * (1 - k)) - r                       # sharp on the inner side
    d = max(abs(q) - ww, (abs(z) - t * clamp((ww - q) / (2 * w), 0.05, 1.)))
    lo, hi = min(a0, a1), max(a0, a1)
    return max(d, (lo - a) * R, (a - hi) * R) * .7


@jit
def u2(d, m, e, k):
    if e < d:
        return e, k
    return d, m


@jit
def cuirass(x, y, z):
    d = smin(ell(x, y - 1.37, z, .235, .215, .165), ell(x, y - 1.15, z, .185, .20, .140), .07)
    d = min(d, abs(ell(x, y - 1.53, z, .125, .07, .115)) - .008)                       # neck guard
    f = skirt(x, y, z, .245, .180, .90, 1.10, 1, .0, 0.)
    return min(d, f + .008 * math.sin(y * 75))


# ================================================================ helpers for all six
class Faction(Scene):
    """Shared paint: what each material looks like, and lights mirrored in steel."""
    far, steps, stride, ao = 160, 190, .82, .55
    shadow_far, shadow_soft = 40, 12
    pal = {}                                     # material -> colour
    lobes = ()                                   # (direction, colour, tightness) seen in polished metal
    calm, vig, keep = .55, .38, .5
    exposure = 1.

    def env(s, r):
        c = mix(np.asarray(s.down, float) * .6, np.asarray(s.up, float) * 1.2, smooth(-.4, .8, r[:, 1]))
        for d, col, p in s.lobes:
            c = c + (np.clip(r @ unit(d), 0, 1) ** p)[:, None] * np.asarray(col, float)
        return c

    def paint(s, P, N, M, T):
        n = len(P); alb = np.full((n, 3), .1); bump = np.zeros((n, 3)); emit = np.zeros((n, 3)); back = np.zeros(n)
        rd = unit(P - s.E)
        a = fbm_a(P, 5., 4); fine = fbm_a(P + 3, 26., 3)
        for k, col in s.pal.items():
            q = M == k
            alb[q] = np.asarray(col)
        cl = np.isin(M, (CLOTH, CLOTH2, FUR))
        alb[cl] *= (.55 + .9 * a[cl])[:, None]; bump[cl] = -.055 * bump_a(P[cl], 17., 2)
        q = np.isin(M, (LEATHER, SKIN, BONE, WOOD, BEARD)); alb[q] *= (.5 + a[q])[:, None]; bump[q] = -.16 * bump_a(P[q], 14., 3)
        q = np.isin(M, (STEEL, GOLD))
        if q.any():
            b = N[q] - .055 * bump_a(P[q], 16., 3); b = unit(b)
            r = rd[q] - 2 * (rd[q] * b).sum(1)[:, None] * b
            wear = smooth(.42, .62, a[q])
            tint = np.where((M[q] == GOLD)[:, None], vec(1., .66, .26), vec(.72, .76, .80))
            fr = .30 + .70 * (1 - np.clip(-(rd[q] * b).sum(1), 0, 1)) ** 3
            emit[q] = s.env(r) * tint * (fr * (1 - .55 * wear))[:, None]
            alb[q] = tint * (.10 + .10 * wear)[:, None]; bump[q] = b - N[q]
        q = M == VOID; alb[q] = .006
        return dict(alb=alb, bump=bump, emit=emit, wrap=.12, a=a, fine=fine, back=0.)


def fire(rng, p, h, r, n=70, hot=(9, 3.4, .7), cool=(2.6, .42, .03)):
    """Flame made of upright dabs."""
    t = rng.random(n) ** 1.3
    w = r * (1 - t) ** .7 * (.35 + t * 2).clip(0, 1)
    a = rng.uniform(0, 6.3, n)
    P = vec(*p) + np.stack([w * np.cos(a) + .25 * r * np.sin(t * 6 + p[0]), t * h, w * np.sin(a)], 1)
    c = mix(vec(*hot), vec(*cool), t ** .8) * rng.uniform(.6, 1.2, (n, 1))
    return pack(P, P * 0 + (0, 1, 0), h * .16 * (1.1 - t * .6), r * .25 * (1.15 - t), math.pi / 2 + rng.normal(0, .25, n), 0, .8, emit=c)


def candles(rng, pts, k=1.):
    """Small flames on top of candles."""
    pts = np.asarray(pts, float); n = len(pts)
    P = np.repeat(pts, 3, 0); j = np.tile([0, 1, 2], n)
    P[:, 1] += (.02 + .022 * j) * k
    c = np.array([(12, 6.5, 2.2), (11, 5, 1.2), (7, 2.2, .3)])[j]
    return pack(P, P * 0 + (0, 1, 0), .034 * k * (1.1 - .25 * j), .016 * k * (1.1 - .3 * j), math.pi / 2, 0, .95, emit=c)


# ================================================================ born: knights and priests of a sun faith
BO = (.62, 0., 0.)
BO_C = np.array([[-2.35, .1, .62], [-2.15, -.25, .40], [-2.62, -.2, .82], [-1.95, .2, .28], [-2.8, .25, .55], [2.35, .2, .9], [2.55, -.1, .55], [2.15, -.05, .42], [2.75, .3, .7],
                 [-1.9, 4.2, .9], [-2.2, 4.0, .6], [3.1, 4.2, .9], [3.4, 4., .6], [-2.15, 1.7, 1.25], [2.3, .65, .5]])


@jit
def f_born(x, y, z):
    b = box(x, y - 1.15, z, .78, 1.2, .62)
    if b > .4:
        return b, 3
    d = 9.; m = 0
    d, m = u2(d, m, leg(x, y, z, -.11, .95, 0., -.15, .52, -.05, -.17, .10, .0, -.03, -.20, True), STEEL)
    d, m = u2(d, m, leg(x, y, z, .11, .95, 0., .16, .52, -.02, .19, .10, .05, .05, -.19, True), STEEL)
    d, m = u2(d, m, skirt(x, y, z, .37, .185, .22, 1.06, 9, .040, 3.), CLOTH)
    d, m = u2(d, m, cuirass(x, y, z), STEEL)
    # sun on the breastplate
    a = math.atan2(y - 1.36, x); r = math.sqrt(x * x + (y - 1.36) ** 2)
    e = max(r - .062 - .040 * abs(math.sin(a * 6)), abs(z + .163) - .014)
    d, m = u2(d, m, e * .7, GOLD)
    # stole hanging down the front
    e = box(x, y - .68, z + .225 + (1.0 - y) * .20 + .010 * math.sin(x * 38 + y * 6), .115, .36, .010)
    d, m = u2(d, m, e * .8, CLOTH2)
    d, m = u2(d, m, max(e - .004, .095 - abs(x), -.36 + 0.) * .8, GOLD)
    d, m = u2(d, m, box(x, y - 1.065, z, .150, .008, .10) - .046, GOLD)
    st, pad = plate_arm(x, y, z, -.255, 1.47, 0., -.45, 1.22, -.06, -.40, 1.20, -.30)
    d, m = u2(d, m, st, STEEL); d, m = u2(d, m, pad, LEATHER)
    st, pad = plate_arm(x, y, z, .255, 1.47, 0., .43, 1.20, -.02, .44, 1.02, -.25)
    d, m = u2(d, m, st, STEEL); d, m = u2(d, m, pad, LEATHER)
    # tall helm with an eye slit and a half sun rising behind it
    hy = y - 1.70
    h = max(math.sqrt(x * x + (z * .92) ** 2) - .118 - .012 * step01(.1, -.1, hy) + .035 * step01(.06, .2, hy), abs(hy) - .165) - .012
    slit = max(abs(hy - .035) - .012, abs(abs(x) - .052) - .040, z)
    br = max(abs(hy + .05 + .03 * round(clamp((-hy - .05) / .03, 0., 2.))) - .005, abs(abs(x) - .035) - .018, z)
    d, m = u2(d, m, h, STEEL)
    e = max(h + .004, min(slit, br))
    if e < .010 and h < .02:
        m = VOID
    d, m = u2(d, m, box(x, hy, z + .125, .008, .17, .012) - .004, GOLD)
    a = math.atan2(hy - .02, x); r = math.sqrt(x * x + (hy - .02) ** 2)
    ray = .245 + .075 * (1 - abs(((a / math.pi * 13) % 1.) * 2 - 1)) * 1.6
    e = max(r - ray, .165 - r, abs(z - .06) - .010, -hy - .02)
    d, m = u2(d, m, e * .6, GOLD)
    d, m = u2(d, m, cloak(x, y, z, 1.52, .10, .24, .50, .06, .10, 1.), CLOTH2)
    # mace, upright in the right hand
    px, py = rot(x + .40, y - 1.20, -.15)
    pz = z + .30
    d, m = u2(d, m, cap(px, py, pz, 0., -.38, 0., 0., .62, 0., .019), WOOD)
    q = math.sqrt(px * px + pz * pz); a = math.atan2(pz, px)
    fl = ell(q, py - .66, 0., .085, .115, .1)
    fl = min(fl, max(q - .155 + .75 * abs(py - .67), q * abs(math.sin(a * 3)) * .8 - .020, abs(py - .66) - .13) * .75)
    fl = min(fl, cone(px, py - .76, pz, .035, .003, .12))
    fl = min(fl, ell(px, py + .40, pz, .034, .034, .034))
    d, m = u2(d, m, fl, GOLD)
    # tall shield at the left side, its foot near the floor
    sx, sy = x - .47, y - .78
    sz = z + .36 - .55 * sx * sx
    w = .245 * math.sqrt(clamp(1 - (max(-sy - .05, 0.) / .58) ** 2, 0., 1.))
    e2 = max((abs(sx) - w) * .75, sy - .42 - .25 * max(.12 - abs(sx), 0.), -sy - .64)
    d, m = u2(d, m, max(e2, abs(sz) - .016) * .8, CLOTH2)
    d, m = u2(d, m, max(abs(e2 + .018) - .018, abs(sz) - .026) * .8, STEEL)
    r = math.sqrt(sx * sx + (sy - .08) ** 2); a = math.atan2(sy - .08, sx)
    e = max(r - .075 - .10 * (1 - abs(((a / math.pi * 6) % 1.) * 2 - 1)), abs(sz + .018) - .012)
    d, m = u2(d, m, e * .6, GOLD)
    return d * .9, m


@jit
def f_priest(x, y, z, s):
    """Kneeling or standing priest seen from the side of the light. s = height."""
    x /= s; y /= s; z /= s
    b = box(x, y - .5, z, .30, .56, .30)
    if b > .3:
        return b * s, FAR
    d = skirt(x, y, z, .24, .10, 0., .80, 8, .014, 5.)
    d = smin(d, ell(x, y - .76, z, .145, .09, .10), .05)
    h, v = hood(x * 1.75, (y - .92) * 1.75, z * 1.75, .02)
    d = min(d, h / 1.75)
    d = min(d, limb(x, y, z, -.12, .74, 0., -.03, .62, -.16, .05, .03), limb(x, y, z, .12, .74, 0., .03, .62, -.16, .05, .03))
    return d * s * .9, FAR


@jit
def m_nave(x, y, z, glass):
    d = y; m = GROUND
    # columns with bundled shafts
    zz = (z + 1.6) - 3.6 * round(clamp((z + 1.6) / 3.6, 0., 2.))
    cx = abs(x - .55) - 3.35
    a = math.atan2(zz, cx); r = math.sqrt(cx * cx + zz * zz)
    e = r - .34 - .05 * abs(math.sin(a * 4))
    e = min(e, max(r - .52 + .12 * step01(.1, .5, y), y - .55), max(r - .34 - .25 * step01(4.4, 4.9, y), 4.4 - y))
    # arches between them
    az = abs(((z + 1.6) / 3.6) % 1. - .5) * 3.6
    ar = max(abs(cx) - .30, 1.55 - math.sqrt(az * az + max(y - 4.6, 0.) ** 2), 4.7 - y)
    d, m = u2(d, m, min(e, ar) * .85, WALL)
    d, m = u2(d, m, 5.6 - abs(x - .55) + .0, WALL)
    # end wall and its window: one tall pointed light and two narrow ones
    wy = y - 3.6; wx = x - .55
    ax = abs(wx)
    big = max(math.sqrt((ax + 1.1) ** 2 + max(wy - .3, 0.) ** 2) - 2.55, .9 - y)
    sx = abs(wx) - 2.35
    small = max(math.sqrt((abs(sx) + .5) ** 2 + max(wy + .6, 0.) ** 2) - .98, 1.3 - y)
    hole = min(big, small)
    wall = 9.2 - z
    e = max(wall, -hole)
    d, m = u2(d, m, e, WALL)
    if glass:
        d, m = u2(d, m, 9.45 - z, GLASS)
        # stone ribs
        r = math.sqrt(wx * wx + (wy - .25) ** 2)
        rib = min(abs(r - .92) - .045, abs(r - .32) - .03)
        a = math.atan2(wy - .25, wx)
        sp = abs(((a / math.pi * 6) % 1.) - .5) / 6 * math.pi * r
        rib = min(rib, max(sp - .022, r - .92, .32 - r))
        rib = min(rib, max(min(abs(ax - .48), ax) - .035, wy + .60))
        d, m = u2(d, m, max(rib, abs(z - 9.33) - .07), WALL)
    else:
        d, m = u2(d, m, max(9.3 - z, -hole), WALL)
    # altar steps
    st = min(box(wx, y, z - 8.4, 2.9, .22, 1.3), box(wx, y, z - 8.7, 2.3, .44, 1.2))
    d, m = u2(d, m, st, WALL)
    for i in range(len(BO_C)):
        c = BO_C[i]
        e = cyl(x - c[0], y - c[2] * .5, z - c[1], .035, c[2] * .5)
        if c[2] > .5:
            e = min(e, cyl(x - c[0], y - c[2] * .32, z - c[1], .055 + .02 * math.sin(y * 30), c[2] * .30))
        d, m = u2(d, m, e, BONE)
    return d, m


@world
def m_born(x, y, z):
    d, m = m_nave(x, y, z, True)
    px, pz = rot(x - .62, z, -.32)
    e, k = f_born(px, y, pz); d, m = u2(d, m, e, k)
    e, k = f_priest(x + 1.15, y, z - 3.0, 1.62); d, m = u2(d, m, e, k)
    e, k = f_priest(x + 2.15, y, z - 3.9, 1.66); d, m = u2(d, m, e, k)
    e, k = f_priest(x - 2.35, y, z - 3.1, 1.68); d, m = u2(d, m, e, k)
    return d, m


@world
def o_born(x, y, z):
    d, m = m_nave(x, y, z, False)
    px, pz = rot(x - .62, z, -.32)
    e, k = f_born(px, y, pz); d, m = u2(d, m, e, k)
    e, k = f_priest(x + 1.15, y, z - 3.0, 1.62); d, m = u2(d, m, e, k)
    e, k = f_priest(x - 2.35, y, z - 3.1, 1.68); d, m = u2(d, m, e, k)
    return d, m


class Born(Faction):
    """A knight of the sun faith, back to a burning window, priests at prayer behind."""
    seed = 21
    m, occ = staticmethod(m_born), staticmethod(o_born)
    eye, at, fov = (-.55, 1.02, -4.6), (-.12, 1.36, 0), 50
    sun, sun_col = (-.16, .40, .90), vec(7.5, 3.7, 1.15)
    up, down = vec(.045, .045, .062), vec(.045, .028, .022)
    fog, fog_fall = .014, .02
    fog_col, fog_sun, fog_pow = vec(.055, .035, .035), vec(.40, .17, .05), 6
    lamps = [Lamp((-2.3, 1.05, -.1), vec(2.0, .82, .2), .0010, False, .15), Lamp((2.45, 1.1, -.1), vec(2.0, .82, .2), .0010, False, .15),
             Lamp((-1.9, 1.5, 1.7), vec(.85, .35, .09), .0007, False, .2), Lamp((-.9, 2.3, -3.2), vec(1.7, 1.25, .95), 0, False, .5), Lamp((.55, 3.8, 8.6), vec(8, 3., .7), .0009, False, 1.5)]
    shaft = (.013, (1.5, .72, .20), 14, 0, .02, .3)
    pal = {GROUND: vec(.10, .085, .075), WALL: vec(.17, .14, .12), CLOTH: vec(.62, .50, .34), CLOTH2: vec(.34, .045, .03), LEATHER: vec(.07, .045, .03),
           WOOD: vec(.10, .05, .025), FAR: vec(.40, .27, .16), BONE: vec(.75, .62, .42)}
    lobes = [((-.8, .1, -.45), (1.9, .85, .25), 5), ((.9, .05, -.3), (1.5, .6, .15), 6), ((-.3, .6, -.8), (.6, .42, .28), 3), ((0, .35, 1), (3., 1.3, .35), 3)]
    exposure, bloom, calm = .82, .14, .72
    lo, hi, sat = (.90, .98, 1.14), (1.03, 1., .95), 1.06

    def look(s, P, N, M, T):
        q = s.paint(P, N, M, T); alb, bump, emit = q['alb'], q['bump'], q['emit']
        w = np.isin(M, (WALL, GROUND)); st = stone(P, N, (.17, .14, .12), .9, .5, None, .4)
        u, v = wall_uv(P, N); e, k = bricks(u, v, .9, .42)
        g = M == GROUND; e2, k2 = bricks(P[:, 0], P[:, 2], .8, .8); e, k = np.where(g, e2, e), np.where(g, k2, k)
        alb[w] = (st['alb'] * ((.45 + .55 * e) * (.75 + .5 * k))[:, None])[w]; bump[w] = st['bump'][w] * .7
        g = M == GLASS
        if g.any():
            x, y = P[g, 0] - .55, P[g, 1] - 3.85
            r, a = np.hypot(x, y), np.arctan2(y, x)
            ri = np.floor(r / .23); ai = np.floor(a / math.pi * np.where(ri < 2, 6, np.where(ri < 4, 12, 24)))
            h = np.modf(np.abs(np.sin(ri * 12.99 + ai * 78.2)) * 4375.5)[0]
            cols = np.array([(5.5, 2.4, .35), (4.4, 1.15, .08), (2.4, .20, .04), (5.8, 3.4, 1.0), (.20, .75, .70)])
            c = cols[np.minimum((h * 5).astype(int), 4)]
            c = np.where((r < .32)[:, None], vec(9, 6, 2.2), c)
            lead = np.minimum(np.abs(r / .23 - np.round(r / .23)) * .23, .1)
            c = c * smooth(.0, .022, lead)[:, None] * (.55 + .8 * fbm_a(P[g], 3., 3))[:, None] * (1.25 * np.exp(-(r / 2.4) ** 2) + .25)[:, None]
            emit[g] = c; alb[g] = 0
        return q | dict(refl=np.where(M == GROUND, .55, 0.), rn=unit(N + bump_a(P, 3., 2) * .05), back=.0)

    def dabs(s):
        r = s.rng
        return [candles(r, np.stack([BO_C[:, 0], BO_C[:, 2], BO_C[:, 1]], 1), 1.5),
                sparks(r, (-2.5, .2, -2), (3.2, 4, 6), 150, .008, (3.5, 1.7, .5))]


# ================================================================ hunters: a camp in the dawn mist
HU_T = np.array([[-3.6, 3.4, .30], [-2.1, 7.5, .26], [-5.2, 8.5, .36], [2.9, 4.6, .34], [4.3, 8.0, .30], [1.1, 11., .26], [-.7, 13., .30], [6.3, 6., .4], [-7.5, 13, .4], [3.1, 14., .3],
                 [-3.3, 17, .35], [7.5, 14, .4], [-1.9, 21, .3], [.8, 24, .35], [5.2, 21, .35], [-6.2, 22, .4], [-10, 19, .4], [10.5, 20, .45]])


@jit
def hawk(x, y, z):
    """Hawk landing on a fist, wings up. Origin at its feet, about .5 tall."""
    d = limb(x, y, z, .0, .10, .02, .02, .24, .0, .062, .070)
    d = smin(d, ell(x - .005, y - .325, z + .02, .045, .048, .055), .04)
    d = min(d, cone(-(y - .315) + .0, -(x + .03) + .0, z + .03, .016, .002, .05))
    d = min(d, box(x - .05, y + .02, z - .03, .035 + .1 * (.05 - y) * .4, .11, .010))
    for i in range(2):
        s = -1. if i == 0 else 1.
        px, py = rot(x * s - .05, y - .26, -.62 if i == 0 else -.80)
        c = z - .02 - .25 * px * px
        fr = .5 + .5 * math.cos(px * 88)
        w = .15 - .17 * max(px - .28, 0.) - .022 * fr
        e = max(-px, px - .47 - .05 * (.5 + .5 * math.cos(py * 80)), py - .035 + px * px * .25, -py - w, abs(c) - .010 - .02 * step01(.03, -.06, abs(py)))
        d = min(d, e * .75)
    return d


@jit
def antlers(x, y, z):
    """Stag skull with antlers, origin at the brow."""
    ax = abs(x)
    d = limb(x, y, z, 0., .02, .0, 0., -.24, -.09, .075, .036)
    d = max(d, -ell(ax - .045, y + .03, z + .06, .024, .03, .05))
    d = min(d, limb(ax, y, z, .04, .06, 0., .24, .26, .03, .022, .017), limb(ax, y, z, .24, .26, .03, .28, .56, -.02, .017, .008))
    d = min(d, limb(ax, y, z, .16, .18, .02, .13, .38, -.05, .014, .005), limb(ax, y, z, .25, .33, .02, .40, .50, .0, .013, .005))
    return min(d, limb(ax, y, z, .27, .43, .0, .19, .60, .0, .011, .004))


@jit
def f_hunter(x, y, z):
    b = box(x - .02, y - 1.22, z, .98, 1.30, .60)
    if b > .4:
        return b, 5
    d = 9.; m = 0
    d, m = u2(d, m, leg(x, y, z, -.11, .92, 0., -.17, .50, -.08, -.19, .10, .02, -.05, -.19, False), LEATHER)
    d, m = u2(d, m, leg(x, y, z, .11, .92, 0., .20, .50, .0, .25, .10, .10, .08, -.18, False), LEATHER)
    d, m = u2(d, m, skirt(x, y, z, .30, .185, .60, 1.08, 8, .020, 6.), CLOTH)
    e = smin(ell(x, y - 1.36, z, .225, .22, .16), ell(x, y - 1.12, z, .185, .19, .14), .08) + .008 * (noise(x * 16, y * 16, z * 16) - .5)
    d, m = u2(d, m, e, CLOTH)
    d, m = u2(d, m, max(abs(math.sqrt(x * x + (z * 1.25) ** 2) - .195) - .016, abs(y - 1.06) - .030), LEATHER)
    d, m = u2(d, m, box(x, y - 1.06, z + .17, .034, .034, .012), GOLD)
    d, m = u2(d, m, max(abs(ell(x, y - 1.27, z, .235, .34, .17)) - .010, abs(x * .72 + (y - 1.28) * .69) - .024), LEATHER)      # strap
    d, m = u2(d, m, box(x - .19, y - .96, z + .10, .055, .075, .04) - .015, LEATHER)
    # arms: fist up for the hawk, the other on the axe
    a, h = cloth_arm(x, y, z, -.23, 1.46, 0., -.47, 1.22, -.08, -.60, 1.44, -.26, .078)
    d, m = u2(d, m, a, CLOTH)
    d, m = u2(d, m, min(h, limb(x, y, z, -.50, 1.27, -.13, -.59, 1.42, -.25, .072, .056)), LEATHER)
    a, h = cloth_arm(x, y, z, .23, 1.46, 0., .42, 1.20, .0, .52, 1.12, -.24, .078)
    d, m = u2(d, m, a, CLOTH)
    d, m = u2(d, m, min(h, limb(x, y, z, .44, 1.18, -.04, .51, 1.13, -.20, .068, .054)), LEATHER)
    # fur mantle (the hair itself is painted on later)
    e = max(ell(x, y - 1.47, z, .33, .15, .235), 1.33 + .05 * noise(x * 9, 0., z * 9) - y) + .03 * (noise(x * 17, y * 9, z * 17) - .5)
    d, m = u2(d, m, e * .85, FUR)
    h, v = hood(x + .02, y - 1.72, z + .01, .05)
    d, m = u2(d, m, h, CLOTH2)
    # face: brow, nose, scarf
    fx = x + .02; fy = y - 1.72; fz = z + .02
    f = smin(ell(fx, fy, fz, .088, .125, .105), limb(fx, fy, fz, 0., .025, -.095, 0., -.025, -.122, .013, .018), .02)
    d, m = u2(d, m, f, SKIN)
    d, m = u2(d, m, ell(abs(fx) - .034, fy - .012, fz + .096, .012, .0055, .010), VOID)
    d, m = u2(d, m, limb(abs(fx), fy, fz, .012, .024, -.108, .058, .032, -.090, .007, .005), BEARD)
    e = max(ell(fx, fy + .075, fz + .012, .084, .085, .115), .016 * math.cos(fx * 60) + fy + .022 - 1.2 * max(abs(fx) - .045, 0.)) + .004 * math.sin(fx * 170)
    d, m = u2(d, m, e * .85, BEARD)
    d, m = u2(d, m, max(ell(fx, fy + .085, fz, .108, .085, .135) + .006 * math.sin(fy * 90 + fx * 20), fy + .10 + .2 * abs(fx)), CLOTH2)
    # axe: long haft, bearded head
    hx = x - .52 - .03 * (y - 1.1); hz = z + .24
    d, m = u2(d, m, cap(hx, y, hz, 0., .03, 0., 0., 1.60, 0., .017) + .002 * math.sin(y * 60), WOOD)
    ay = y - 1.45
    k = clamp((hx + .02) / .22, 0., 1.)
    e = max(ay - .06 - .10 * k * k, -ay - .06 - .17 * k ** 1.6, -hx - .035, math.sqrt((hx + .03) ** 2 + (ay + .03) ** 2) - .235, abs(hz) - .022 * (1.12 - k))
    e = min(e, max(-ay - .035, ay - .04, hx, -hx - .10, abs(hz) - .012))
    d, m = u2(d, m, e * .8, STEEL)
    # bow across the back
    bx, by = rot(x - .02, y - 1.35, .62)
    bz = z - .24
    r = math.sqrt((bx - .62) ** 2 + by * by)
    e = max(math.sqrt((r - .92) ** 2 + bz * bz) - .018 + .008 * abs(by), abs(by) - .80, bx)
    e = min(e, cap(bx, by, bz, .162, -.79, 0., .162, .79, 0., .003))
    d, m = u2(d, m, e * .9, WOOD)
    # quiver with arrows at the right shoulder
    qx, qy = rot(x - .20, y - 1.42, -.32)
    d, m = u2(d, m, cyl(qx, qy + .18, z - .21, .062, .26), LEATHER)
    for i in range(4):
        ox, oz = (-.03 + .02 * i), (.02 if i % 2 else -.025)
        e = cap(qx - ox, qy, z - .21 - oz, 0., 0., 0., ox * .6, .27 + .03 * (i % 3), 0., .005)
        e = min(e, box(qx - ox * 1.6, qy - .24 - .03 * (i % 3), z - .21 - oz, .016, .05, .003))
        d, m = u2(d, m, e, BONE)
    d, m = u2(d, m, hawk(x + .60, y - 1.50, z + .26), ROOF)
    return d * .9, m


@jit
def h_wood(x, z):
    return .55 * (fbm(x * .35, 3., z * .35, 3) - .44) * step01(.6, 3., math.sqrt((x - .6) ** 2 + z * z)) + .05 * noise(x * 3, 1., z * 3) - .02


@world
def m_hunt(x, y, z):
    d = (y - h_wood(x, z)) * .8; m = GROUND
    for i in range(len(HU_T)):
        t = HU_T[i]
        px = x - t[0] - .10 * math.sin(y * .5 + i) - (i % 3 - 1) * .035 * y; pz = z - t[1]
        q = math.sqrt(px * px + pz * pz)
        if q < 2.2:
            a = math.atan2(pz, px)
            e = q - t[2] * (1 + .9 * math.exp(-max(y, 0.) * 2.6) * (.6 + .5 * math.sin(a * 5 + i))) - .05 * noise(a * 4 + i, y * 1.1, 2.) - .012 * abs(math.sin(a * 11 + y))
            # a few broken branches
            for j in range(3):
                by = 2.1 + 1.0 * j + .3 * (i % 4); s = -1. if (i + j) % 2 else 1.
                e = min(e, limb(px, y, pz, 0., by, 0., s * (1.0 + .3 * j), by + .55, .2 * (j - 1), .07, .012))
            d, m = u2(d, m, e * .7, WALL)
        else:
            d = min(d, q - 1.55)
    e, k = f_hunter(x - .62, y, z); d, m = u2(d, m, e, k)
    # trophy pole and frame, right
    tx = x - 2.62; tz = z - 2.3
    b = box(tx, y - 1.4, tz, .9, 1.5, .5)
    if b < .5:
        d, m = u2(d, m, min(cap(tx, y, tz, -.62, 0., 0., -.55, 2.0, 0., .035), cap(tx, y, tz, .60, 0., 0., .56, 2.05, 0., .035), cap(tx, y, tz, -.75, 1.86, -.03, .76, 1.92, -.03, .032)), WOOD)
        d, m = u2(d, m, antlers(tx, y - 1.84, tz + .10), BONE)
        # a hide stretched under it
        w = .42 - .10 * math.cos((y - 1.05) * 7) * .8
        e = max(abs(tx) - w, abs(y - 1.05) - .50 + .10 * math.sin(tx * 13), abs(tz - .03 - .03 * math.sin(tx * 9 + y * 6)) - .010)
        d, m = u2(d, m, e * .7, FUR)
    else:
        d = min(d, b)
    # ridge tent, left and back
    tx, tz = rot(x + 2.75, z - 5.2, -.42)
    ty = y
    b = box(tx, ty - .9, tz, 1.4, 1.2, 1.4)
    if b < .5:
        sag = .10 * math.sin(clamp(ty / 1.7, 0., 1.) * 3.14)
        o = (abs(tx) * 1.65 + (ty - 1.70) * 1.0) / 1.93 + sag * .8 + .015 * math.sin(tz * 7 + ty * 3)
        e = max(abs(o) - .02, abs(tz) - 1.15, -ty)
        d, m = u2(d, m, e * .8, CLOTH2)
        d, m = u2(d, m, min(cap(tx, ty, abs(tz) - 1.15, -1.05, 0., 0., .13, 1.95, 0., .028), cap(tx, ty, abs(tz) - 1.15, 1.05, 0., 0., -.13, 1.95, 0., .028)), WOOD)
    else:
        d = min(d, b)
    # camp fire ring
    fx, fz = x + .75, z - 1.5
    r = math.sqrt(fx * fx + fz * fz)
    if r < 1.2:
        a = math.atan2(fz, fx); aa = ((a / 6.2832 * 11) % 1. - .5) * 6.2832 / 11
        d, m = u2(d, m, ell(r * math.cos(aa) - .40, y - .06, r * math.sin(aa), .10, .09, .10), GROUND)
        d, m = u2(d, m, min(cap(fx, y, fz, -.28, .05, .05, .15, .22, -.02, .035), cap(fx, y, fz, .28, .05, .08, -.12, .24, 0., .035), cap(fx, y, fz, 0., .04, -.28, .02, .22, .1, .035)), WOOD)
    return d, m


class Hunters(Faction):
    """A hooded hunter takes a hawk on his fist; trophies, tent and a small fire in the mist."""
    seed = 31
    m = staticmethod(m_hunt)
    eye, at, fov = (-.35, .95, -4.7), (-.02, 1.30, 0), 50
    sun, sun_col = (-.40, .30, .86), vec(5.2, 3.3, 1.7)
    up, down = vec(.17, .22, .24), vec(.07, .07, .055)
    fog, fog_fall = .045, .10
    fog_col, fog_sun, fog_pow = vec(.105, .165, .175), vec(.90, .55, .25), 5
    lamps = [Lamp((-.75, .45, 1.4), vec(4.2, 1.35, .22), .0030, False, .12), Lamp((-1.4, 1.7, -3.4), vec(2.7, 2.7, 2.5), 0, False, .5)]
    shaft = (.012, (1.0, .74, .42), 22, 0, .06, .45)
    pal = {GROUND: vec(.07, .065, .035), WALL: vec(.075, .062, .05), CLOTH: vec(.12, .145, .085), CLOTH2: vec(.20, .12, .065), LEATHER: vec(.12, .065, .035), WOOD: vec(.14, .085, .045),
           SKIN: vec(.62, .36, .24), BONE: vec(.60, .54, .42), BEARD: vec(.20, .095, .045), FUR: vec(.20, .13, .08), ROOF: vec(.22, .13, .07)}
    lobes = [((-.6, .3, .8), (2.4, 1.6, .8), 4), ((-.7, .3, -.6), (.8, .9, .9), 5), ((-.9, -.2, .3), (1.8, .6, .1), 8)]
    exposure, bloom = .92, .13
    lo, hi, sat = (.94, 1.03, 1.0), (1.04, 1., .92), 1.08

    def sky(s, rd):
        g = np.clip(rd @ s.sun, 0, 1)
        return mix(vec(.50, .56, .50), vec(.20, .30, .33), smooth(0, .5, rd[:, 1])) + (g ** 12)[:, None] * vec(1.3, .85, .4)

    def look(s, P, N, M, T):
        q = s.paint(P, N, M, T); alb, bump = q['alb'], q['bump']; a = q['a']
        w = M == WALL
        bark = ridge_a(P * (1, .18, 1), 7., 3)
        alb[w] *= (.4 + 1.1 * bark[w])[:, None]; bump[w] = -.5 * bump_a(P[w] * (1, .25, 1), 9., 3)
        moss = smooth(.5, .7, a) * smooth(1.6, 0, P[:, 1]); alb[w] = mix(alb[w], vec(.07, .10, .03), moss[w] * .8)
        g = M == GROUND; alb[g] = mix(vec(.05, .05, .025), vec(.15, .085, .035), smooth(.35, .65, a))[g]; bump[g] = -.35 * bump_a(P[g], 6., 3)
        h = M == ROOF; bars = .5 + .5 * np.sin(P[:, 1] * 34 + 7 * a)
        alb[h] = mix(vec(.13, .075, .04), vec(.34, .24, .15), smooth(.4, .9, bars) * .6)[h]
        q['back'] = 0.
        return q

    def dabs(s):
        r = s.rng; out = []
        # hair of the mantle
        n = 2600; d = unit(r.normal(size=(n, 3)) * (1, .7, 1)); d[:, 1] = np.abs(d[:, 1]) * 1.2 - .45; d = unit(d)
        P = vec(.62, 1.455, 0) + d * (.335, .15, .24)
        cols = np.array([(.24, .16, .10), (.12, .08, .05), (.40, .31, .21)])[r.integers(0, 3, n)]
        out.append(pack(P + (0, -.015, 0), unit(d + r.normal(0, .3, d.shape)), .045, .0075, math.pi / 2 + d[:, 0] * -.9 + r.normal(0, .3, n), cols, .9, back=.6))
        n = 9000; G = np.stack([r.uniform(-5, 5, n), np.zeros(n), r.uniform(-2.6, 9, n)], 1)
        G = G[np.hypot(G[:, 0] + .75, G[:, 2] - 1.5) > .7]; G[:, 1] = [h_wood(a, b) for a, _, b in G]
        G = G[fbm_a(G, .8, 3) > .42]
        out.append(grass(r, G, .16, [(.10, .13, .05), (.16, .15, .06), (.07, .10, .045)], w=.03))
        out.append(fire(r, (-.75, .08, 1.5), .62, .15, 170))
        out.append(sparks(r, (-1.2, .4, 1), (-.2, 2.6, 2), 50, .009, (6, 2.1, .3)))
        out.append(sparks(r, (-3, .2, -2), (3.4, 2.8, 5), 110, .008, (1.6, 1.3, .7)))
        # leaves overhead
        n = 5200; P = np.stack([r.uniform(-7, 8, n), r.uniform(3.0, 5.4, n), r.uniform(2, 12, n)], 1)
        P[:, 1] += .12 * P[:, 2]
        P = P[fbm_a(P, .9, 3) > .47]
        out.append(pack(P, unit(r.normal(size=P.shape)), .10, .055, r.uniform(0, 3, len(P)), np.array([(.08, .10, .04), (.14, .11, .04)])[r.integers(0, 2, len(P))], .9, back=1.1))
        return out


# ================================================================ guard: soldiers on the city wall
@jit
def kettle(x, y, z):
    """Wide-brimmed iron hat over a mail hood. Origin at the middle of the head: (steel, mail, face)."""
    q = math.sqrt(x * x + z * z)
    hat = max(ell(x, y - .055, z, .128, .135, .145), .045 - y)
    brim = max(abs(y - .055 + .45 * max(q - .11, 0.) ) - .009, q - .225, .09 - q)
    comb = max(math.sqrt(z * z + (y - .02) ** 2) - .185, abs(x) - .008, .10 - y)
    mail = smin(ell(x, y, z - .01, .118, .15, .13), max(ell(x, y + .23, z, .23, .12, .19), -y - .34), .08)
    o = ell(x, y - .01, z + .13, .070, .095, .07)
    f = smin(ell(x, y, z, .088, .12, .108), limb(x, y, z, 0., .03, -.10, 0., -.025, -.128, .012, .018), .02)
    return min(hat, brim * .8, comb), max(mail, -o), f


@jit
def f_guard(x, y, z, kind, wind):
    """kind 0: greatsword, point down. kind 1: tall spear and round shield."""
    b = box(x + .15, y - 1.35, z - .1, .95, 1.55, .75)
    if b > .4:
        return b, 3
    d = 9.; m = 0
    d, m = u2(d, m, leg(x, y, z, -.11, .95, 0., -.18, .52, -.04, -.22, .10, .02, -.06, -.19, True), STEEL)
    d, m = u2(d, m, leg(x, y, z, .11, .95, 0., .18, .52, -.04, .22, .10, .02, .06, -.19, True), STEEL)
    d, m = u2(d, m, skirt(x + wind * .4 * max(1. - y, 0.), y, z, .36, .185, .24, 1.06, 9, .040, 2.), CLOTH)
    e = min(ell(x, y - 1.36, z, .240, .225, .172), ell(x, y - 1.14, z, .195, .20, .148)) + .006 * math.sin(x * 40 + 3 * y)
    d, m = u2(d, m, e, CLOTH)
    d, m = u2(d, m, max(abs(math.sqrt(x * x + (z * 1.25) ** 2) - .200) - .016, abs(y - 1.06) - .028), LEATHER)
    d, m = u2(d, m, box(x, y - 1.06, z + .175, .032, .036, .012), GOLD)
    if kind == 0:
        st, pad = plate_arm(x, y, z, -.262, 1.47, 0., -.40, 1.20, -.10, -.045, 1.17, -.36)
        d, m = u2(d, m, st, STEEL); d, m = u2(d, m, pad, LEATHER)
        st, pad = plate_arm(x, y, z, .262, 1.47, 0., .40, 1.22, -.10, .040, 1.27, -.36)
        d, m = u2(d, m, st, STEEL); d, m = u2(d, m, pad, LEATHER)
        sz = z + .37
        yy = 1.02 - y
        e = blade(x, yy, sz, .052, .011, 1.0, .14)
        e = max(e, -max(abs(x) - .010, abs(abs(sz) - .016) - .008, yy - .6))
        d, m = u2(d, m, e, STEEL)
        g = max(abs(y - 1.035 + .55 * x * x) - .017, abs(x) - .205, abs(sz) - .017)
        g = min(g, ell(abs(x) - .205, y - 1.012, sz, .028, .028, .028), ell(x, y - 1.375, sz, .040, .042, .034))
        d, m = u2(d, m, g * .9, GOLD)
        d, m = u2(d, m, cap(x, y, sz, 0., 1.04, 0., 0., 1.35, 0., .019) + .002 * math.sin(y * 180), LEATHER)
    else:
        st, pad = plate_arm(x, y, z, -.262, 1.47, 0., -.42, 1.24, -.04, -.44, 1.36, -.27)
        d, m = u2(d, m, st, STEEL); d, m = u2(d, m, pad, LEATHER)
        st, pad = plate_arm(x, y, z, .262, 1.47, 0., .40, 1.20, .0, .30, 1.10, -.24)
        d, m = u2(d, m, st, STEEL); d, m = u2(d, m, pad, LEATHER)
        sx, sz = x + .44, z + .28
        d, m = u2(d, m, cap(sx, y, sz, 0., .02, 0., 0., 2.45, 0., .016), WOOD)
        e = max(abs(sx) * .95 + abs(y - 2.60) * .30 - .058, abs(sz) - .012 + .1 * abs(sx))
        d, m = u2(d, m, min(e, cyl(sx, y - 2.43, sz, .024, .05)) * .9, STEEL)
        q = math.sqrt((x - .32) ** 2 + (y - 1.10) ** 2)
        e = max(abs(math.sqrt(q * q + (z + .06) ** 2) - .345) * .9 - .012, q - .30, z + .05)
        d, m = u2(d, m, e, CLOTH2)
        d, m = u2(d, m, min(max(abs(q - .29) - .018, abs(z + .235) - .02), ell(x - .32, y - 1.10, z + .40, .06, .06, .04)), STEEL)
    st, ma, fa = kettle(x, y - 1.71, z)
    d, m = u2(d, m, st, STEEL); d, m = u2(d, m, ma * .95 + .003 * math.sin(y * 150) * math.sin(x * 150), LEATHER); d, m = u2(d, m, fa, SKIN)
    d, m = u2(d, m, cloak(x, y, z, 1.53, .28, .24, .46, -wind, .30, 4.), CLOTH2)
    return d * .9, m


@jit
def banner(x, y, z, L, H, seed):
    """Flag flying to -x from a pole at the origin."""
    u = -x
    t = clamp(u / L, 0., 1.)
    wz = z - (.26 * math.sin(u * 3.4 + seed + y * .8) * t ** .7 + .07 * math.sin(u * 8 + y * 2.4 + seed))
    yy = y + .16 * t * t + .07 * math.sin(u * 4 + seed)
    cut = L - .45 * (1 - abs(yy) / H * 1.)                       # swallow tail
    return max(-u, u - cut, abs(yy) - H * (1 - .18 * t), abs(wz) - .012) * .55


@jit
def m_wall(x, y, z):
    """Wall walk running away to the back right, battlements on its left side."""
    d = max(y, x - 2.6, -7. - z); m = GROUND
    cz = (z + .3) / 1.5; r = round(clamp(cz, -4., 9.)); mz = z + .3 - 1.5 * r
    e = min(box(x + 2.15, y - .22, z - 6., .26, .34, 14.), box(x + 2.15, y - .58, mz, .26, .48, .40)) - .02
    d, m = u2(d, m, e, WALL)
    d, m = u2(d, m, box(x + 1.2, y + 14.0, z - 6., 1.22, 13.98, 14.), WALL)
    # gate tower at the end of the walk
    tx, tz = x + 1.1, z - 19.
    q = max(abs(tx), abs(tz))
    e = max(q - 2.5, y - 5.2)
    k = max(q - 2.85, abs(y - 5.6) - .55)
    v = tx if abs(tz) > abs(tx) else tz
    k = max(k, -max(5.7 - y, abs(((v / 1.1) % 1.) - .5) * 1.1 - .25 + .0) * 1.)
    d, m = u2(d, m, min(e, k), WALL)
    return d, m


@jit
def m_town(x, y, z):
    """Roofs of the city, far below the wall on the left."""
    d = y + 13.
    if y > 9:
        return y - 7.5
    cs = 5.; I = round(x / cs); K = round(z / cs)
    best = d
    for i in range(-1, 2):
        for k in range(-1, 2):
            a, b = I + i, K + k
            if (abs(a) < 1.5 and b < 6) or b < 1 or b > 26 or abs(a) > 28:
                continue
            h1 = S.hash3(int(a) + 90, int(b) + 7, 3); h2 = S.hash3(int(a) + 40, int(b) + 71, 5)
            px, pz = x - a * cs - (h1 - .5) * 1.5, z - b * cs - (h2 - .5) * 1.5
            if h2 > .5:
                px, pz = pz, px
            top = -7.2 + 3.2 * h1 + (5.5 if h2 > .93 else 0.) + max(b - 9., 0.) * .25
            w = 1.5 + .7 * h2
            if h2 > .93:
                e = min(box(px, y - top + 9, pz, 1.1, 9., 1.1), cone(px, y - top, pz, 1.5, .02, 4.2))
            else:
                e = min(box(px, y - top + 8, pz, w, 8., 2.1), S.roof(px, y - top, pz, w + .25, 2.1 + h1, 2.3))
            best = min(best, e)
    return best


@world
def m_guard(x, y, z):
    d, m = m_wall(x, y, z)
    d, m = u2(d, m, m_town(x, y, z) * .85, ROOF)
    px, pz = rot(x - .62, z, .34)
    e, k = f_guard(px, y, pz, 0, .42); d, m = u2(d, m, e, k)
    e, k = f_guard(x + .95, y, z - 3.6, 1, .30); d, m = u2(d, m, e, k)
    e, k = f_guard(x - 2.05, y, z - 3.0, 1, .30); d, m = u2(d, m, e, k)
    e, k = f_guard(x + .85, y, z - 8.4, 1, .30); d, m = u2(d, m, e, k)
    # banners
    for i in range(3):
        px, pz = (2.55, 2.75, 2.7)[i], (4.6, 9., 14.)[i]
        bx, bz = x - px, z - pz
        d, m = u2(d, m, cap(bx, y, bz, 0., 0., 0., 0., 4.6 + i * .5, 0., .035), WOOD)
        d, m = u2(d, m, banner(bx, y - 3.30 - i * .75, bz, 2.2, .50, i * 2.1), CLOTH2 if i != 1 else CLOTH)
    e = banner(x + 1.1, y - 7.4, z - 19., 3.4, .7, 1.); d, m = u2(d, m, e, CLOTH2)
    d, m = u2(d, m, cap(x, y, z, -1.1, 5., 19., -1.1, 8.3, 19., .07), WOOD)
    return d, m


class Guard(Faction):
    """The city watch at sunset: a greatsword, spears, long banners in the wind."""
    seed = 42
    m = staticmethod(m_guard)
    eye, at, fov = (-.50, .92, -4.7), (-.10, 1.36, 0), 51
    sun, sun_col = (-.86, .24, -.06), vec(4.4, 1.95, .75)
    up, down = vec(.15, .17, .26), vec(.10, .07, .06)
    far, steps, shadow_far = 420, 230, 60
    fog, fog_fall, fog_base = .0052, .05, -6
    fog_col, fog_sun, fog_pow = vec(.30, .20, .24), vec(1.1, .52, .22), 3
    sky_fog = .25
    lamps = [Lamp((-1.6, 2.2, -3.6), vec(.8, .8, 1.1), 0, False, .5)]
    pal = {CLOTH: vec(.040, .092, .105), CLOTH2: vec(.30, .060, .038), LEATHER: vec(.050, .062, .080), WOOD: vec(.13, .075, .04), SKIN: vec(.42, .24, .16), ROOF: vec(.16, .10, .09)}
    lobes = [((-.85, .2, .1), (2.8, 1.3, .42), 7), ((-.3, .5, -.8), (.20, .21, .30), 3), ((.5, .7, .3), (.22, .24, .40), 3)]
    exposure, bloom = .74, .14
    lo, hi, sat = (.94, 1., 1.08), (1.04, 1., .92), .98

    def sky(s, rd):
        y = np.clip(rd[:, 1], 0, 1); g = np.clip(rd @ unit(vec(-.62, .10, .75)), 0, 1)
        c = mix(vec(.62, .31, .20), vec(.10, .13, .26), smooth(0, .55, y))
        c = c + (g ** 8)[:, None] * vec(.95, .42, .12) + (g ** 60)[:, None] * vec(1.5, .9, .4)
        a, l = clouds(rd, .75, .34, .22, (-.6, .1, .7), 3.1, .12, 1.8)
        return mix(c, mix(vec(.17, .13, .23), vec(1.25, .60, .34), l * (.45 + .55 * g)), a * .85)

    def look(s, P, N, M, T):
        q = s.paint(P, N, M, T); alb, bump, emit = q['alb'], q['bump'], q['emit']
        w = np.isin(M, (WALL, GROUND)); st = stone(P, N, (.30, .25, .22), .8, .5, vec(.09, .10, .05), .5)
        u, v = wall_uv(P, N); e, k = bricks(u, v, .8, .36)
        g = np.abs(N[:, 1]) > .6; e2, k2 = bricks(P[:, 0], P[:, 2], .75, .6); e, k = np.where(g, e2, e), np.where(g, k2, k)
        alb[w] = (st['alb'] * ((.45 + .55 * e) * (.7 + .6 * k))[:, None])[w]; bump[w] = st['bump'][w] * .6
        r = M == ROOF; side = N[:, 1] < .2
        alb[r] = np.where(side[:, None], vec(.22, .17, .14), vec(.17, .075, .06))[r] * (.6 + .8 * fbm_a(P[r], .6, 3))[:, None]
        uu, vv = wall_uv(P, N); iu, iv = np.floor(uu / 1.1), np.floor(vv / 1.4)
        win = r & side & (np.abs(uu / 1.1 - iu - .5) < .17) & (np.abs(vv / 1.4 - iv - .5) < .22) & (np.modf(np.abs(np.sin(iu * 12.9 + iv * 78.2)) * 4375.)[0] > .55)
        emit[win] = vec(3.6, 1.5, .35); bump[r] = 0
        # pale bar along the red banners and shields
        b = (M == CLOTH2) & (P[:, 1] > 2.6); alb[b] *= 1.25
        return q | dict(back=np.where(b | (M == CLOTH), .5, .15))

    def dabs(s):
        r = s.rng
        return [S.birds(r, (-7, 6.5, 24), (7, 2.5, 6), 9, .42, (.05, .045, .06)),
                sparks(r, (-3, .2, -2), (3, 3.4, 4), 60, .007, (2.2, 1.2, .5))]


# ================================================================ scuttlers: masked smugglers on the wharf
@jit
def f_scut(x, y, z, k):
    """Low stance, long coat, plain mask, a curved blade in each hand. k mirrors and varies the arms."""
    b = box(x, y - 1.0, z, 1.05, 1.05, .70)
    if b > .4:
        return b, 5
    d = 9.; m = 0
    d, m = u2(d, m, leg(x, y, z, -.12, .82, 0., -.36, .52, -.20, -.40, .10, .0, -.08, -.18, False), LEATHER)
    d, m = u2(d, m, leg(x, y, z, .12, .82, 0., .40, .50, -.02, .58, .10, .16, .14, -.12, False), LEATHER)
    # leaning trunk
    lx = x + .16 * (y - .85); lz = z + .10 * (y - .85)
    # coat tails, split in front, swinging
    t = clamp((.98 - y) / .7, 0., 1.)
    e = skirt(lx - .10 * t, y, lz - .10 * t, .46, .175, .26, .98, 8, .030, 8.)
    e = max(e, -max(-(abs(lx + .02) - .03 - .30 * t) * -1. * 1. , lz + .02))
    d, m = u2(d, m, e, CLOTH)
    e = smin(ell(lx, y - 1.22, lz, .215, .21, .155), ell(lx, y - 1.0, lz, .175, .18, .13), .08) + .010 * (noise(x * 15, y * 15, z * 15) - .5)
    d, m = u2(d, m, e, CLOTH)
    d, m = u2(d, m, max(abs(math.sqrt(lx * lx + (lz * 1.25) ** 2) - .190) - .020, abs(y - .97 - .03 * math.sin(lx * 9)) - .045), CLOTH2)       # sash
    d, m = u2(d, m, limb(lx, y, lz, .10, .95, -.17, .17, .50, -.26, .035, .05) + .006 * math.sin(lx * 90), CLOTH2)
    d, m = u2(d, m, max(abs(ell(lx, y - 1.18, lz, .226, .30, .166)) - .010, abs(lx * .7 - (y - 1.18) * .7) - .022), LEATHER)
    # arms
    a, h = cloth_arm(x, y, z, -.27, 1.28, -.03, -.55, 1.12, -.10, -.66, 1.02, -.36, .074)
    d, m = u2(d, m, a, CLOTH); d, m = u2(d, m, min(h, limb(x, y, z, -.60, 1.08, -.22, -.65, 1.03, -.34, .058, .050)), LEATHER)
    a, h = cloth_arm(x, y, z, .16, 1.32, .0, .44, 1.40, .04, .58, 1.66, -.10, .074)
    d, m = u2(d, m, a, CLOTH); d, m = u2(d, m, min(h, limb(x, y, z, .49, 1.49, .0, .57, 1.63, -.08, .060, .050)), LEATHER)
    # curved blades: grip, guard, blade
    for i in range(2):
        if i == 0:
            px, py = rot(x + .66, y - 1.02, .55); pz = z + .38
        else:
            px, py = rot(-(x - .58), y - 1.66, -1.05); pz = z + .12
        d, m = u2(d, m, cap(px, py, pz, 0., -.09, 0., 0., .06, 0., .018), LEATHER)
        g = min(ell(px, py - .075, pz, .055, .014, .03), ell(px, py + .10, pz, .024, .024, .024))
        d, m = u2(d, m, g, GOLD)
        d, m = u2(d, m, arc(px + .62, py - .06, pz, .62, 0., 1.02, .036, .012), STEEL)
    # hood, mask with two slits, scarf
    hx = x + .115; hy = y - 1.545; hz = z + .085
    h, v = hood(hx, hy, hz, .03)
    d, m = u2(d, m, h, CLOTH); d, m = u2(d, m, v, VOID)
    f = max(ell(hx, hy + .005, hz + .02, .080, .125, .112), hz + .035)
    f = smin(f, limb(hx, hy, hz, 0., .01, -.115, 0., -.045, -.137, .010, .015), .02)
    sl = max(abs(hy - .022 - .28 * (abs(hx) - .035)) - .0095, abs(abs(hx) - .036) - .024)
    if sl < .0 and f < .02:
        d, m = u2(d, m, f, GLOW)
    else:
        d, m = u2(d, m, f, BONE)
    d, m = u2(d, m, max(ell(hx, hy + .20, hz + .01, .17, .075, .15) + .010 * math.sin(hy * 70 + hx * 14), -9.), CLOTH2)
    return d * .85, m


@jit
def lantern(x, y, z):
    """Iron cage lantern, origin at its middle: (frame, glass)."""
    a = max(abs(x), abs(z)); q = min(abs(x), abs(z))
    g = box(x, y, z, .075, .11, .075)
    f = max(box(x, y, z, .088, .125, .088), -min(max(a - .2, q - .066, abs(y) - .10), box(x, y, z, .07, .11, .07)))
    f = min(f, cone(x, y - .12, z, .13, .02, .10), cyl(x, y + .13, z, .10, .014))
    return f, g


SC_L = np.array([[-1.62, 2.55, 2.2], [2.02, 2.35, 1.35], [-1.35, 2.75, 7.2], [2.0, 2.65, 6.2]])


@world
def m_scut(x, y, z):
    d = y + .012 * step01(.45, .5, abs((x * 3.2) % 1. - .5)) * .5; m = GROUND
    if z > 11:                                    # end of the wharf, then water
        d = y + min(.6, (z - 11.) * 3)
        m = GLASS if y < -.4 else GROUND
    # leaning timber houses, upper floors jutting out
    j = .32 * step01(2.75, 2.85, y)
    wl = x + 2.35 - j - .02 * z; wr = 2.75 - j - x + .0 * z
    bay = z - 3.1 * round(clamp(z / 3.1, -1., 3.))
    for i in range(2):
        w = wl if i == 0 else wr
        e = max(w - .0, z - 10.4, y - 6.8 - .6 * i)
        pl = .012 * step01(.42, .5, abs((y * 4.6) % 1. - .5))
        d, m = u2(d, m, (e + pl) * .8, WALL)
        b = max(w - .07, min(abs(bay - 1.0) - .085, abs(y - 2.80) - .11, abs(y - 5.4) - .09, abs(bay * .8 + (y - 4.1) - .3) - .06 if y > 2.9 else 9.), z - 10.45, y - 6.8)
        d, m = u2(d, m, b * .8, WOOD)
        # shutters and doors: warm cracks of light behind
        g = max(w - .025, abs(bay + .45) - .33, abs(y - 1.75) - .40, z - 10.)
        d, m = u2(d, m, g, GLOW if (i + int(round(z / 3.1))) % 2 == 0 else VOID)
    # rope overhead with washing and nets
    r = y - 3.55 - .10 * (x - .2) ** 2
    d, m = u2(d, m, max(math.sqrt(r * r + (z - 3.4) ** 2) - .012, abs(x) - 2.6) * .8, WOOD)
    e = max(abs(z - 3.4 - .05 * math.sin(x * 9 + y * 3)) - .010, r, 2.75 + .22 * math.sin(x * 5) - y, abs(abs(x - .1) - 1.0) - .42)
    d, m = u2(d, m, e * .6, CLOTH2)
    # lanterns on brackets
    for i in range(len(SC_L)):
        c = SC_L[i]; lx, ly, lz = x - c[0], y - c[1], z - c[2]
        s = -1. if c[0] < 0 else 1.
        if abs(lx) + abs(ly) + abs(lz) < 1.6:
            f, g = lantern(lx, ly, lz)
            f = min(f, cap(lx, ly, lz, 0., .2, 0., 0., .42, 0., .008), cap(lx, ly, lz, -.1 * s, .42, 0., .8 * s, .42, 0., .022), cap(lx, ly, lz, .1 * s, .42, 0., .8 * s, .0, 0., .016))
            d, m = u2(d, m, g, GOLD + 90); d, m = u2(d, m, f, LEATHER)
        else:
            d = min(d, max(abs(lx) + abs(ly) + abs(lz) - 1.0, 1.) * .55)
    # crates and barrels
    for i in range(5):
        cx, cy, cz, h = (-1.75, 2.15, 2.2, -1.65, 2.25)[i], (.36, .36, 1.0, .32, .30)[i], (3.6, 2.9, 3.0, 5.6, -.6)[i], (.36, .36, .28, .32, .30)[i]
        px, pz = rot(x - cx, z - cz, .3 * i + .2)
        py = y - cy
        e = box(px, py, pz, h, h, h) - .01
        e = min(e, max(box(px, py, pz, h + .02, h + .02, h + .02), -(abs(py) - h + .08)))
        d, m = u2(d, m, e, WOOD)
    bx, bz = x + 1.55, z - .55
    q = math.sqrt(bx * bx + bz * bz)
    e = max(q - .30 - .05 * math.cos((y - .42) * 3.4) - .006 * math.cos(math.atan2(bz, bx) * 14), abs(y - .42) - .42)
    d, m = u2(d, m, min(e, max(abs(q - .345) - .012, min(abs(y - .2), abs(y - .64)) - .025)) * .9, WOOD)
    e, k = f_scut(x - .62, y, z, 0); d, m = u2(d, m, e, k)
    # two more of the gang, further in
    e, k = f_scut(-(x + .62) * 1.03, y * 1.03, (z - 4.3) * 1.03, 1); d, m = u2(d, m, e * .97, k)
    e, k = f_priest(x - 1.55, y - .02, z - 5.2, 1.66); d, m = u2(d, m, e, CLOTH)
    # masts beyond the wharf
    if z > 9:
        for i in range(3):
            mx, mz = (-1.9, .75, 2.9)[i], (17., 21., 18.)[i]; tl = (i - 1) * .04 + .02
            px, pz = x - mx - tl * y, z - mz
            e = max(math.sqrt(px * px + pz * pz) - .11 + .006 * y, y - 9.5)
            e = min(e, cap(px, y, pz, -1.9, 6.6, 0., 1.9, 6.9, 0., .06), cap(px, y, pz, -1.4, 4.2, 0., 1.4, 4.1, 0., .055), cap(px, y, pz, -1.6, .8, .0, 0., 8.6, 0., .018), cap(px, y, pz, 1.6, .8, .0, 0., 8.6, 0., .018))
            e = min(e, ell(px, y - .1, pz, 1.9, .9, 3.2))
            d, m = u2(d, m, e, FAR)
    return d, m


class Scuttlers(Faction):
    """Smugglers with curved blades in a wet alley between warehouses, ships behind."""
    seed = 53
    m = staticmethod(m_scut)
    eye, at, fov = (-.50, .82, -4.5), (-.06, 1.20, 0), 50
    sun, sun_col = (.30, .52, .80), vec(.55, .95, 1.0)
    up, down = vec(.040, .066, .078), vec(.045, .035, .025)
    far, shadow_far = 90, 30
    fog, fog_fall = .034, .10
    fog_col, fog_sun, fog_pow = vec(.030, .075, .085), vec(.13, .28, .28), 5
    sky_fog = .7
    lamps = [Lamp(SC_L[0], vec(5.8, 2.5, .60), .0020, True, .10), Lamp(SC_L[1], vec(6.5, 2.7, .62), .0020, True, .10), Lamp(SC_L[2], vec(4.6, 1.9, .42), .0022, False, .1), Lamp(SC_L[3], vec(4.6, 1.9, .42), .0022, False, .1),
             Lamp((-1.7, 1.7, -2.8), vec(3.0, 2.7, 2.3), 0, False, .4)]
    pal = {GROUND: vec(.075, .062, .052), WALL: vec(.115, .085, .065), CLOTH: vec(.075, .105, .115), CLOTH2: vec(.40, .075, .045), LEATHER: vec(.13, .075, .045), WOOD: vec(.13, .082, .048),
           BONE: vec(.72, .66, .54), FAR: vec(.035, .05, .055), GLASS: vec(.02, .04, .045), VOID: vec(.01, .01, .01)}
    lobes = [((-.75, .5, .4), (4.2, 1.8, .4), 6), ((.6, .5, .5), (4.5, 1.9, .4), 6), ((.3, .5, .8), (.6, 1.0, 1.1), 3), ((-.5, .3, -.9), (.45, .4, .32), 3)]
    exposure, bloom = 1.0, .15
    lo, hi, sat = (.92, 1.03, 1.04), (1.04, 1., .93), 1.12

    def sky(s, rd):
        g = np.clip(rd @ unit(vec(.04, .32, .95)), 0, 1)
        c = mix(vec(.20, .38, .38), vec(.025, .06, .085), smooth(0, .6, rd[:, 1]))
        a, l = clouds(rd, .7, .38, .3, (0, .3, 1), 5.1, .12, 1.5)
        c = mix(c, mix(vec(.05, .10, .12), vec(.42, .62, .58), l * g ** 3), a * .8)
        return c + (g ** 30)[:, None] * vec(.35, .5, .42)

    def look(s, P, N, M, T):
        q = s.paint(P, N, M, T); alb, bump, emit = q['alb'], q['bump'], q['emit']; a = q['a']
        w = np.isin(M, (WALL, WOOD, GROUND))
        u = np.where(M == GROUND, P[:, 2], P[:, 2] + P[:, 0]); v = np.where(M == GROUND, P[:, 0] * 3.2, P[:, 1] * 4.6)
        k = np.modf(np.abs(np.sin(np.floor(v) * 12.9)) * 437.)[0]
        gr = fbm_a(np.stack([u * .8, v * 5, k * 9], 1), 2., 4)
        alb[w] *= ((.45 + .9 * gr) * (.65 + .7 * k))[w][:, None]; bump[w] = -.25 * bump_a(np.stack([u * .25, v * .7, k * 5], 1), 6., 2)[w] * .6
        pud = smooth(.42, .56, fbm_a(P * (1, 0, 1), .75, 3)) * (M == GROUND)
        alb *= (1 - .6 * pud)[:, None]; bump *= (1 - .9 * pud)[:, None]
        em = (M == GLOW) & (T > 7.2) | (M == GLOW) & (np.abs(P[:, 0] - .5) > 1.2)
        crack = smooth(.035, .012, np.abs((P[:, 2] * 5.2 % 1) - .5)) + .06
        emit[em] = (vec(3.4, 1.25, .22) * crack[:, None])[em]; alb[em] = .02
        eye = (M == GLOW) & ~em; emit[eye] = 0; alb[eye] = .004
        gl = M == GOLD + 90; emit[gl] = vec(11, 5.2, 1.3); alb[gl] = 0
        rn = unit(N * (.35, 1, .35) + bump_a(P * (1, 1, .5), 3.5, 2) * (.035 + .05 * (1 - pud))[:, None])
        return q | dict(refl=np.where(M == GROUND, .45 + .55 * pud, np.where(M == GLASS, .9, 0.)), rn=rn)

    def dabs(s):
        r = s.rng
        return [sparks(r, (-2, .2, -1), (2.4, 3.2, 7), 90, .007, (2.0, 1.1, .4)),
                sparks(r, (-2, .2, -2.5), (2.6, 3.4, 5), 80, .006, (.35, .7, .7))]


# ================================================================ severed: an assassin on a moonlit roof
@jit
def f_sev(x, y, z):
    """Hooded killer, low, a great scythe swept back over the shoulder, cape torn by the wind."""
    b = box(x, y - 1.15, z, 1.35, 1.35, .75)
    if b > .4:
        return b, 4
    d = 9.; m = 0
    d, m = u2(d, m, leg(x, y, z, -.10, .84, 0., -.44, .62, -.16, -.42, .12, -.06, -.12, -.14, False), LEATHER)
    d, m = u2(d, m, leg(x, y, z, .10, .84, .02, .28, .44, -.08, .66, .14, .08, .02, -.14, False), LEATHER)
    lx = x + .30 * (y - .85); lz = z + .12 * (y - .85)
    e = smin(ell(lx, y - 1.20, lz, .195, .21, .145), ell(lx, y - .98, lz, .155, .18, .12), .08) + .010 * (noise(x * 15, y * 15, z * 15) - .5)
    d, m = u2(d, m, e, CLOTH)
    t = clamp((.98 - y) / .55, 0., 1.)
    d, m = u2(d, m, skirt(lx - .08 * t, y, lz, .30, .16, .52, .98, 7, .03, 2.), CLOTH)
    # crossed belts and sheathed daggers
    d, m = u2(d, m, max(abs(math.sqrt(lx * lx + (lz * 1.25) ** 2) - .175) - .016, abs(y - .95) - .026), LEATHER)
    d, m = u2(d, m, max(abs(ell(lx, y - 1.16, lz, .206, .30, .156)) - .010, abs(abs(lx) * .7 - (y - 1.10) * .7) - .018), LEATHER)
    for i in range(3):
        px, py = rot(lx + .13 - .085 * i, y - .93, .35)
        d, m = u2(d, m, max(box(px, py + .09, lz + .165, .020, .085, .010), -9.), LEATHER)
        d, m = u2(d, m, min(cap(px, py, lz + .165, 0., .02, 0., 0., .085, 0., .011), box(px, py - .012, lz + .165, .032, .007, .010)), STEEL)
    # ragged cape streaming to the right
    u = x + .16; s = clamp(u / 1.35, 0., 1.)
    cy = y - 1.26 + .38 * s - .16 * math.sin(s * 5.2 + .4) * s
    wz = z - .16 - .10 * math.sin(u * 6 + y * 2.2) * s - .05 * math.sin(u * 13 - y * 5) * s
    h = .17 + .40 * s
    rag = 1.32 - .50 * noise(y * 5.2, 3., 1.) - .12 * noise(y * 15, 7., 1.)
    d, m = u2(d, m, max(-u, u - rag, abs(cy) - h * min(1., .35 + (1.5 - u) * .8) - .02 * math.sin(u * 16), abs(wz) - .012) * .5, CLOTH2)
    # shoulders wrap
    d, m = u2(d, m, max(ell(x + .13, y - 1.38, z + .05, .27, .13, .20) + .012 * math.sin(x * 32 + y * 25), 1.27 - y + .05 * noise(x * 16, 2., z * 16)), CLOTH2)
    hx, hy = rot(x + .235, y - 1.60, -.16); hz = z + .10
    h, v = hood(hx, hy, hz, .10)
    d, m = u2(d, m, h, CLOTH2); d, m = u2(d, m, v, VOID)
    e = max(abs(hy - .02) - .009, abs(abs(hx) - .034) - .016, ell(hx, hy, hz + .0, .118, .152, .122))
    d, m = u2(d, m, e, GLOW)
    # scythe: shaft from low left behind the back to high right, blade sweeping over the head
    a, k = cloth_arm(x, y, z, -.34, 1.36, -.04, -.62, 1.14, -.14, -.42, 1.03, -.34, .066)
    d, m = u2(d, m, a, CLOTH); d, m = u2(d, m, min(k, limb(x, y, z, -.58, 1.11, -.19, -.45, 1.04, -.31, .054, .046)), LEATHER)
    a, k = cloth_arm(x, y, z, .06, 1.38, .0, .34, 1.26, -.10, .20, 1.47, -.32, .066)
    d, m = u2(d, m, a, CLOTH); d, m = u2(d, m, min(k, limb(x, y, z, .31, 1.31, -.15, .22, 1.44, -.29, .054, .046)), LEATHER)
    d, m = u2(d, m, cap(x, y, z, -1.05, .575, -.36, .95, 2.01, -.30, .017) + .002 * math.sin((x + y) * 60), WOOD)
    d, m = u2(d, m, limb(x, y, z, .84, 1.93, -.303, .98, 2.03, -.30, .030, .034), STEEL)
    px, py = x - .42, y - 1.42
    d, m = u2(d, m, arc(px, py, z + .30, .84, .80, 2.75, .070, .014), STEEL)
    return d * .85, m


SV_G = np.array([-.62, .10, .0])


@jit
def spire(x, y, z, r, h):
    d = max(max(abs(x), abs(z)) - r, y - h)
    q = max(abs(x) + .0, abs(z))
    return min(d, max((q - r * 1.15 + (y - h) * .34) * .94, h - y), cyl(x, y - h - r * 3.6, z, .02 * r + .03, r * .6))


@world
def m_sev(x, y, z):
    # the roof he stands on: a ridge running left to right, slopes to us and away
    ry = -.02 + .05 * math.sin(x * .9)
    sl = (y - ry + .72 * abs(z - .05)) * .81
    v = math.sqrt((y - ry) ** 2 + (z - .05) ** 2)
    row = v / .24; r = math.floor(row)
    fx = (x / .26 + .5 * (r % 2)) % 1. - .5
    e = sl - .030 * (row - r) - .012 * math.cos(fx * 6.28) - .012 * S.hash3(int(math.floor(x / .26 + .5 * (r % 2))), int(r), 2)
    d = e * .75; m = ROOF
    # ridge tiles
    rx = (x / .42) % 1. - .5
    d, m = u2(d, m, (math.sqrt((y - ry + .03) ** 2 + (z - .05) ** 2) - .085 - .012 * step01(.3, .5, abs(rx))) * .8, ROOF)
    # chimney at the right, broken dormer at the left
    d, m = u2(d, m, min(box(x - 2.75, y - .4, z - .5, .34, 1.25, .30), box(x - 2.75, y - 1.62, z - .5, .42, .07, .38), cyl(abs(x - 2.75) - .16, y - 1.82, z - .5, .09, .16)), WALL)
    # city: spires and roofs in the haze
    if z > 3:
        for i in range(9):
            sx, sz, sr, sh = (-7.5, -3.9, .6, 8.6, -13., 14., -1.2, 18., -20.)[i], (17., 26., 21., 14., 27., 26., 40., 46., 38.)[i], (.9, 1.1, 1., .8, 1.3, 1.4, 1.5, 1.7, 1.8)[i], (-.5, 1.6, 2.2, -.8, 2.4, 1.5, 2.5, 4.5, 3.)[i]
            d, m = u2(d, m, spire(x - sx, y, z - sz, sr, sh), FAR)
        cs = 4.2; I = round(x / cs); K = round(z / cs)
        for a in range(-1, 2):
            for b in range(-1, 2):
                h1 = S.hash3(int(I + a) + 60, int(K + b) + 3, 3); h2 = S.hash3(int(I + a) + 13, int(K + b) + 37, 8)
                if K + b < 2.5:
                    continue
                px, pz = x - (I + a) * cs, z - (K + b) * cs
                if h2 > .5:
                    px, pz = pz, px
                top = -4.4 + 2.2 * h1
                e = min(box(px, y - top + 8, pz, 1.7, 8., 1.9), S.roof(px, y - top, pz, 1.95, 1.9 + h2, 2.1))
                d, m = u2(d, m, e * .9, FAR)
        d = min(d, y + 9)
    else:
        d = min(d, max(3.6 - z, .3)) if z > 1.2 or y < -1 else d
    e, k = f_sev(x - .70, y - .05, z); d, m = u2(d, m, e, k)
    return d, m


@world
def g_sev(x, y, z):
    """Only the killer: used for the afterimages."""
    return f_sev(x - .70, y - .05, z)


class Severed(Faction):
    """An assassin on the ridge of a roof under a huge moon, leaving images of himself behind."""
    seed = 64
    m = staticmethod(m_sev)
    eye, at, fov = (-.42, .86, -5.0), (-.02, 1.16, 0), 56
    sun, sun_col = (-.55, .55, .34), vec(1.6, 2.35, 2.9)
    up, down = vec(.050, .085, .13), vec(.03, .045, .06)
    far, steps, shadow_far = 130, 220, 24
    fog, fog_fall, fog_base = .030, .16, -2
    fog_col, fog_sun, fog_pow = vec(.085, .17, .21), vec(.22, .40, .44), 3
    sky_fog = .55
    lamps = [Lamp((-2.2, 1.6, -3.0), vec(2.1, 3.0, 3.6), 0, False, .5), Lamp((2.6, .2, -1.6), vec(1.1, .48, .14), 0, False, .4)]
    pal = {ROOF: vec(.10, .125, .145), WALL: vec(.13, .13, .13), CLOTH: vec(.060, .072, .095), CLOTH2: vec(.15, .11, .19), LEATHER: vec(.11, .075, .065), WOOD: vec(.10, .07, .05), FAR: vec(.06, .085, .105)}
    lobes = [((-.55, .6, .3), (3.0, 4.2, 5.), 5), ((-.6, .3, -.8), (.5, .8, 1.), 3), ((.9, -.1, -.4), (.8, .35, .1), 5), ((0, .5, 1), (1.2, 1.8, 2.), 2)]
    exposure, bloom = .98, .14
    lo, hi, sat = (.90, 1.0, 1.08), (1.0, 1.02, 1.0), 1.08
    moon = unit(vec(-.075, .275, 1.))

    def sky(s, rd):
        c = mix(vec(.11, .23, .28), vec(.012, .032, .070), smooth(-.05, .55, rd[:, 1]))
        g = np.clip(rd @ s.moon, 0, 1); ang = np.arccos(g)
        a, l = clouds(rd, .6, .40, .28, (0, .3, 1), 9.4, .14, 1.6)
        c = c + np.exp(-(ang / .30) ** 1.3)[:, None] * vec(.22, .40, .44)
        disc = smooth(.178, .174, ang); face = .72 + .55 * smooth(.35, .65, fbm_a(rd, 14., 4))
        c = mix(c, vec(1.05, 1.32, 1.22) * face[:, None], disc)
        near = np.exp(-(ang / .35) ** 2)
        return mix(c, mix(vec(.05, .10, .15), vec(.60, .88, .90), l * near), a * (.75 - .45 * disc))

    def look(s, P, N, M, T):
        q = s.paint(P, N, M, T); alb, bump, emit = q['alb'], q['bump'], q['emit']; a = q['a']
        r = M == ROOF; k = np.modf(np.abs(np.sin(np.floor(P[:, 0] / .26) * 12.9 + np.floor(P[:, 2] / .195) * 78.2)) * 4375.)[0]
        alb[r] *= ((.5 + .8 * k) * (.6 + .8 * a))[r][:, None]; bump[r] = -.2 * bump_a(P[r], 9., 3)
        moss = r & (a > .56); alb[moss] = vec(.05, .075, .04)
        f = M == FAR; u, v = wall_uv(P, N); iu, iv = np.floor(u / .9), np.floor(v / 1.1)
        win = f & (N[:, 1] < .2) & (np.abs(u / .9 - iu - .5) < .16) & (np.abs(v / 1.1 - iv - .5) < .22) & (np.modf(np.abs(np.sin(iu * 12.9 + iv * 78.2)) * 4375.)[0] > .72)
        emit[win] = vec(4.5, 1.9, .45); alb[f & (N[:, 1] > .2)] *= .8
        w = M == WALL; e, kk = bricks(u, v, .24, .09); alb[w] *= ((.5 + .5 * e) * (.6 + .8 * kk))[w][:, None]
        e = M == GLOW; emit[e] = vec(3.5, 7.5, 6.8); alb[e] = 0
        return q | dict(spec=np.where(r, .25, 0.), gloss=18)

    def after(s, img, zb):
        # afterimages: the same figure, seen where he was a moment ago
        w, h = s.w, s.h; rd = s.rays(w, h)
        for j, (dx, dy, k) in enumerate(((-.66, -.03, .85), (-1.26, -.02, .52), (-1.80, .0, .28))):
            ro = np.tile(s.E - vec(dx, dy, .25 + .1 * j), (len(rd), 1))
            T, M = trace(s.g, ro, rd, 9., 90, .85, np.full(len(rd), 2.6))
            hit = np.flatnonzero(M > 0)
            N = normals(s.g, ro[hit] + rd[hit] * T[hit, None], T[hit])
            rim = (1 - np.clip(-(N * rd[hit]).sum(1), 0, 1)) ** 1.6
            lit = np.clip(N @ s.sun, 0, 1)
            m, c = np.zeros(w * h), np.zeros((w * h, 3))
            m[hit] = .62 + .35 * rim
            c[hit] = (.19 + .95 * rim + .5 * lit)[:, None] * vec(.20, .62, .60)
            blurr = lambda q: cv2.GaussianBlur(cv2.blur(q, (max(int(w * .012 * (j + 1)), 1), 1)), (0, 0), w / 1280 * (1 + j * 1.2))
            m, c = blurr(m.reshape(h, w)), blurr(c.reshape(h, w, 3))
            vis = cv2.GaussianBlur(np.where((zb < 5.6) & s.selfmask, 0., 1.), (0, 0), .8)
            a = (m * vis * k)[..., None]
            img[:] = img * (1 - a * .85) + c * (vis * k)[..., None]
        return img
    g = staticmethod(g_sev)

    def render(s):
        rd = s.rays(s.w, s.h)
        T, M = trace(s.g, np.tile(s.E, (len(rd), 1)), rd, 9., 90, .85, np.full(len(rd), 2.6))
        s.selfmask = (M > 0).reshape(s.h, s.w)
        return super().render()

    def dabs(s):
        r = s.rng
        return [sparks(r, (-2.4, .1, -1.5), (2.6, 3.2, 3), 90, .007, (.5, 1.2, 1.15)),
                S.birds(r, (-4.5, 6.2, 22), (5, 2, 4), 4, .36, (.015, .03, .04))]


# ================================================================ unspoken: four elements round a mage
@jit
def f_mage(x, y, z):
    """Tall robed figure, arms open, wide hanging sleeves, deep pointed hood."""
    b = box(x, y - 1.1, z, 1.05, 1.25, .60)
    if b > .4:
        return b, 4
    d = 9.; m = 0
    e = skirt(x, y, z, .46, .15, .02, 1.42, 9, .036, 4.)
    e = smin(e, ell(x, y - 1.36, z, .22, .17, .14), .08)
    d, m = u2(d, m, e, CLOTH)
    # long front panel and girdle
    fz = z + .165 + .20 * clamp(1.1 - y, 0., 1.1) + .008 * math.sin(x * 55)
    d, m = u2(d, m, box(x, y - .66, fz, .085 + .03 * (1.1 - y), .50, .010) * .8, CLOTH2)
    d, m = u2(d, m, max(abs(math.sqrt(x * x + (z * 1.12) ** 2) - .222) - .020, abs(y - 1.12) - .030), GOLD)
    d, m = u2(d, m, ell(x, y - 1.12, z + .222, .045, .045, .02), GOLD)
    # arms: up and out, sleeves falling open
    ax = abs(x); s = 1. if x > 0 else -1.
    hy = 1.60 + .16 * s; ey = 1.27 + .04 * s
    d1 = smin(limb(ax, y, z, .19, 1.45, 0., .47, ey, -.08, .085, .085), limb(ax, y, z, .47, ey, -.08, .64, hy - .10, -.22, .085, .100), .05)
    # hanging part of the sleeve
    t = clamp((ax - .34) / .32, 0., 1.)
    lowr = ey - .10 - .46 * t * (1.25 - t * .55) + .03 * math.sin(ax * 40 + y * 4)
    topp = ey + (hy - .1 - ey) * max(t - .4, 0.) * 1.6
    sh = max(abs(z + .06 + .16 * t + .012 * math.sin(ax * 34 + y * 7)) - .045 * (1 - .3 * t), lowr - y, y - topp, .32 - ax, ax - .69 + .10 * max(y - 1.2, 0.))
    d1 = smin(d1, sh * .7, .05)
    d1 = max(d1, -limb(ax, y, z, .56, hy - .24, -.155, .68, hy - .04, -.255, .055, .085))
    d, m = u2(d, m, d1, CLOTH)
    ha = limb(ax, y, z, .52, ey + .10, -.12, .66, hy - .02, -.24, .034, .030)
    ha = min(ha, ell(ax - .665, y - hy, z + .245, .038, .045, .028))
    for i in range(4):
        ha = min(ha, limb(ax, y, z, .65 + .014 * i, hy + .02, -.25, .655 + .042 * i, hy + .125 - .016 * i, -.28 - .01 * i, .0115, .007))
    ha = min(ha, limb(ax, y, z, .64, hy, -.25, .60, hy + .06, -.29, .012, .008))
    d, m = u2(d, m, ha, SKIN)
    # mantle, collar, hood
    d, m = u2(d, m, max(ell(x, y - 1.43, z, .325, .150, .225) + .008 * math.sin(math.atan2(z, x) * 18), 1.36 + .05 * abs(math.sin(math.atan2(z, x) * 6)) - y), CLOTH2)
    h, v = hood(x, y - 1.70, z + .01, .06)
    h = smin(h, limb(x, y, z, 0., 1.82, .03, 0., 2.06, .10, .085, .012), .08)
    d, m = u2(d, m, h, CLOTH); d, m = u2(d, m, v, VOID)
    d, m = u2(d, m, ell(abs(x) - .034, y - 1.715, z + .115, .014, .007, .012), GLOW)
    return d * .85, m


UN_A = np.array([[-2.9, 1.0, 1.0], [-2.0, 3.4, .8], [-.4, 4.9, 1.0], [2.45, 4.7, .7], [3.35, 3.3, 1.0], [4.1, 1.0, .55]])


@world
def m_unsp(x, y, z):
    cx, cz = x - .62, z - .4
    r = math.sqrt(cx * cx + cz * cz); a = math.atan2(cz, cx)
    # paved circle, sunk rings, rubble earth beyond
    g = .10 * (fbm(x * .8, 2., z * .8, 3) - .45) + .35 * step01(3.2, 6., r) * fbm(x * .5, 7., z * .5, 3)
    ring = .025 * (step01(.02, .0, abs(r - 1.05) - .03) + step01(.02, .0, abs(r - 1.75) - .03))
    sec = abs(((a / 6.2832 * 12) % 1.) - .5) * 6.2832 / 12 * r
    ring += .02 * step01(.03, .012, sec) * step01(1.05, 1.1, r) * step01(1.75, 1.7, r)
    d = min(y - g * step01(1.9, 2.6, r) + ring, 9.) * .75; m = GROUND
    # six broken pillars, two still joined by an arch
    for i in range(len(UN_A)):
        p = UN_A[i]; px, pz = x - p[0], z - p[1]
        q = math.sqrt(px * px + pz * pz)
        if q < 1.2:
            h = 3.9 * p[2]
            aa = math.atan2(pz, px)
            brk = h + .35 * (noise(px * 3 + i, 1., pz * 3) - .5) * 2 + px * .4
            e = max(q - .30 + .018 * math.cos(aa * 10) + .012 * noise(x * 6, y * 6, z * 6) * 2, y - brk)
            e = min(e, box(px, y - .12, pz, .42, .14, .42) - .02)
            if p[2] > .95:
                e = min(e, box(px, y - h, pz, .42, .13, .42) - .02)
            d, m = u2(d, m, e * .8, WALL)
        else:
            d = min(d, q - .75)
    # lintel arch between the two back pillars
    ax, az = -1.2, 4.15
    ux, uz = rot(x + 1.2, z - 4.15, -.753)
    e = max(abs(math.sqrt(ux * ux + (y - 3.7) ** 2) - 1.10) - .19, abs(uz) - .26, 3.7 - y, ux - .85) + .02 * noise(x * 7, y * 7, z * 7)
    d, m = u2(d, m, e * .8, WALL)
    # fallen drums
    d, m = u2(d, m, min(cyl(y - .28, x + 1.55, z - 1.9, .29, .45), ell(x - 2.55, y - .1, z + .3, .32, .24, .26), ell(x + .9, y - .05, z - 2.9, .3, .2, .3)) + .02 * noise(x * 7, y * 7, z * 7), WALL)
    # ice growing on the left
    ix, iz = x + .72, z - .1
    b = math.sqrt(ix * ix + iz * iz)
    if b < 1.2 and y < 2.4:
        for i in range(9):
            t = i * 2.4; q = .055 * i
            bx, bz = ix - math.cos(t) * q * .8, iz - math.sin(t) * q * .7
            tl = .55 * q / .5
            H = (1.05 - .085 * i) * (1. + .15 * math.sin(i * 3.))
            bx -= math.cos(t) * tl * y; bz -= math.sin(t) * tl * .6 * y
            hx = max(abs(bx), abs(bx) * .5 + abs(bz) * .866)
            e = max(hx - .085 * min(1., (H - y) / .28 + .02), y - H)
            d, m = u2(d, m, e * .75, GLASS)
    else:
        d = min(d, max(b - .75, y - 1.6))
    e, k = f_mage(x - .62, y - .16, z); d, m = u2(d, m, e, k)
    return d, m


class Unspoken(Faction):
    """A robed mage in a ruined circle: frost, fire, lightning and a sick green light answer him."""
    seed = 75
    m = staticmethod(m_unsp)
    eye, at, fov = (-.50, 1.30, -4.7), (-.07, 1.20, 0), 52
    sun, sun_col = (-.30, .55, .60), vec(.22, .30, .48)
    up, down = vec(.022, .028, .048), vec(.012, .012, .015)
    far, steps, shadow_far = 90, 210, 24
    fog, fog_fall = .030, .10
    fog_col, fog_sun, fog_pow = vec(.014, .021, .038), vec(.03, .045, .07), 3
    sky_fog = .6
    FR, FI, LI, PL = (-.72, .75, -.05), (-.30, 1.92, -.25), (1.62, 1.98, -.25), (1.95, .62, -.1)
    lamps = [Lamp(FR, vec(.5, 1.5, 2.8), .0012, False, .10), Lamp(FI, vec(3.8, 1.2, .18), .0014, False, .10), Lamp(LI, vec(1.6, 1.75, 3.9), .0010, False, .10),
             Lamp(PL, vec(.8, 2.6, .30), .0018, False, .10), Lamp((-.9, 1.9, -3.6), vec(.75, .75, .9), 0, False, .5)]
    pal = {CLOTH: vec(.075, .070, .11), CLOTH2: vec(.19, .085, .075), LEATHER: vec(.06, .05, .05), SKIN: vec(.50, .38, .31), GLASS: vec(.30, .48, .60), WALL: vec(.15, .15, .15), GROUND: vec(.13, .13, .13)}
    lobes = [((-.8, .3, -.4), (.9, 1.2, 1.6), 4), ((-.5, .8, -.3), (2.2, .8, .15), 5), ((.8, .7, -.3), (1.1, 1.2, 2.2), 5), ((.8, -.3, -.3), (.5, 1.5, .2), 4)]
    exposure, bloom, calm = .84, .16, .65
    lo, hi, sat = (.94, .99, 1.06), (1.02, 1., .98), 1.12

    def sky(s, rd):
        c = mix(vec(.045, .065, .11), vec(.006, .010, .026), smooth(0, .6, rd[:, 1]))
        g = np.clip(rd @ unit(vec(.10, .30, 1)), 0, 1)
        a, l = clouds(rd, .8, .36, .3, (0, .3, 1), 2.2, .13, 2.2)
        c = mix(c, mix(vec(.010, .014, .028), vec(.11, .14, .22), l * (.3 + .7 * g ** 4)), a * .9)
        return c + (g ** 14)[:, None] * vec(.05, .07, .12)

    def look(s, P, N, M, T):
        q = s.paint(P, N, M, T); alb, bump, emit = q['alb'], q['bump'], q['emit']
        w = np.isin(M, (WALL, GROUND)); st = stone(P, N, (.19, .185, .18), .9, .45, vec(.05, .065, .035), .6)
        alb[w] = st['alb'][w]; bump[w] = st['bump'][w] * .7
        r = np.hypot(P[:, 0] - .62, P[:, 2] - .4); g = M == GROUND
        # carved rings hold a little of each colour
        a = np.arctan2(P[:, 2] - .4, P[:, 0] - .62)
        rune = np.maximum(smooth(.032, .010, np.abs(r - 1.05)), smooth(.032, .010, np.abs(r - 1.75)))
        left = smooth(.3, -.3, P[:, 0] - .62)[:, None]
        emit += (rune * g * (.35 + fbm_a(P, 3., 3)))[:, None] * (left * vec(.25, .8, 1.35) + (1 - left) * vec(.45, 1.25, .25)) * .9
        ice = M == GLASS
        rd = unit(P - s.E); fr = (1 - np.clip(-(rd * N).sum(1), 0, 1)) ** 2
        emit[ice] = ((.06 + .75 * fr + .4 * q['fine'] ** 2)[:, None] * vec(.28, .85, 1.35))[ice]; bump[ice] = 0
        frost = smooth(1.1, .2, np.hypot(P[:, 0] + .72, P[:, 2]) + (q['a'] - .5) * 1.2) * smooth(.3, .8, N[:, 1]) * w
        alb[:] = mix(alb, vec(.55, .70, .82), frost * .85)
        e = M == GLOW; emit[e] = vec(7, 7, 6); alb[e] = 0
        return q

    def bolt(s, a, b, n, jit_, w, col, branch=True):
        r = s.rng; a, b = vec(*a), vec(*b)
        t = np.linspace(0, 1, n)[:, None]; P = a + (b - a) * t
        off = np.cumsum(r.normal(0, 1, (n, 3)) * (1, .6, .3), 0); off -= off[0] + (off[-1] - off[0]) * t
        P = P + off * jit_
        K = []
        for p, q in zip(P, P[1:]):
            K.append((p, q, w))
            if branch and r.random() < .38:
                e = p + (q - p) * r.uniform(.8, 1.8) + r.normal(0, .10, 3) * (1, 1, .3); K += [(p, e, w * .5), (e, e + r.normal(0, .09, 3), w * .3)]
        out = []
        for p, q, ww in K:
            m = max(int(np.linalg.norm(q - p) / .010), 2); out.append(np.concatenate([p + (q - p) * np.linspace(0, 1, m)[:, None], np.full((m, 1), ww)], 1))
        Q = np.concatenate(out)
        return pack(Q[:, :3], Q[:, :3] * 0 + (0, 1, 0), Q[:, 3], Q[:, 3], 0, 0, .95, emit=np.tile(vec(*col), (len(Q), 1)))

    def dabs(s):
        r = s.rng; F, L, PL, FR = vec(*s.FI), vec(*s.LI), vec(*s.PL), vec(*s.FR)
        out = [fire(r, F - (0, .24, 0), .58, .12, 330, (4.6, 1.35, .17), (1.3, .15, .01))]
        # a tail of fire curling down to the hand
        t = r.random(200); a = t * 4.4 + 2.2; R = .34 * (1 - .4 * t)
        P = F + np.stack([R * np.cos(a), -.10 + R * .8 * np.sin(a), -.05 + .2 * np.sin(a)], 1) + r.normal(0, .02, (200, 3))
        out.append(pack(P, P * 0 + (0, 1, 0), .050 * (1.2 - t), .011, -(a + 1.57), 0, .75, emit=mix(vec(8, 3, .5), vec(2.4, .4, .03), t)))
        out.append(sparks(r, F - (.6, .5, .3), F + (.6, 1.0, .4), 70, .0065, (6, 1.9, .25)))
        c = (9, 9.5, 14)
        out += [s.bolt((2.55, 4.2, .6), L, 15, .055, .013, c), s.bolt(L, (1.30, 1.95, -.25), 6, .03, .008, c, False), s.bolt(L, (2.15, 1.30, -.1), 9, .05, .006, c), s.bolt(L, (2.3, 2.3, -.1), 8, .05, .006, c)]
        out.append(sparks(r, L - (.5, .5, .3), L + (.5, .5, .3), 30, .005, (5, 6, 11)))
        # green rot: a coil of vapour and drifting spores
        n = 900; t = r.random(n); a = t * 9 + r.normal(0, .30, n); R = .10 + .40 * t
        P = PL + np.stack([R * np.cos(a), (t - .55) * 1.1 + r.normal(0, .055, n), R * .5 * np.sin(a)], 1)
        out.append(pack(P, P * 0 + (0, 1, 0), .060 * (.5 + t), .018, .25 * np.sin(a), 0, .085, emit=mix(vec(1.6, 3.6, .5), vec(.25, .85, .16), t) * r.uniform(.4, 1.2, (n, 1))))
        out.append(sparks(r, PL - (.7, .6, .4), PL + (.7, 1.1, .4), 60, .007, (1.0, 3.4, .4)))
        # frost flakes
        out.append(sparks(r, FR - (.7, .6, .5), FR + (.8, 1.2, .5), 70, .0055, (1.8, 3.6, 5.2)))
        return out


# ================================================================ running it
FACTIONS = dict(born=Born, hunters=Hunters, guard=Guard, scuttlers=Scuttlers, severed=Severed, unspoken=Unspoken)


def draw(name, out, draft):
    t = time.time()
    w = 896 if draft else 1536
    img = FACTIONS[name](w, w // 2).render()
    px = (img * 255 + .5).astype(np.uint8)[..., ::-1]
    path = os.path.join(out, f'class-{name}.jpg')
    for q in range(92, 40, -2):             # best quality that fits the budget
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
    names = a.only.split(',') if a.only else list(FACTIONS)
    bad = [n for n in names if n not in FACTIONS]
    if bad:
        sys.exit(f'Unknown: {", ".join(bad)}. Names: {", ".join(FACTIONS)}')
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

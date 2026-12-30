#!/usr/bin/env python3
"""Paints eight more wide pictures for the guide, entirely from code.

    python3 views.py                  draw all eight, four at a time
    python3 views.py --only camp      draw one
    python3 views.py --draft          small and quick, for trying things out
    python3 views.py --out DIR        write somewhere else

Same method and same painter as scenes.py, which this file builds on: small 3D
worlds, real light, then brush strokes. Every layout here is our own design.
"""
import argparse
import math
import os
import subprocess
import sys
import time

from scenes import (Lamp, OUT, H, W, Scene, birds, box, bricks, bump_a, cap, clamp, clouds, cone, cv2, cyl, fbm, fbm_a, 
                    figure, foliage, grass, hash3, jit, limb, mix, noise, np, pack, rgb, ridge, ridge_a, roof, rot, smin, smooth,
                    sparks, step01, stone, unit, vec, wall_uv, world)

KB = 84                       # biggest file we allow, in KB
UP = vec(0, 1, 0)


# ---------------------------------------------------------------- shared shapes
@jit
def ring(a, b, c, R, r):
    """Torus lying in the a-b plane."""
    return math.sqrt((math.sqrt(a * a + b * b) - R) ** 2 + c * c) - r


@jit
def rope(x, y, z, ax, ay, az, bx, by, bz, sag, r):
    """A hanging rope between two points."""
    dx, dz = bx - ax, bz - az
    t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0., 1.)
    yy = ay + (by - ay) * t - sag * 4 * t * (1 - t)
    s = math.sqrt((x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2)
    return (math.sqrt(s * s + (y - yy) ** 2) - r) * .7


@jit
def footbridge(x, y, z, ax, ay, az, bx, by, bz, sag, w):
    """Plank bridge on ropes, w = half its width."""
    dx, dz = bx - ax, bz - az
    L = math.sqrt(dx * dx + dz * dz)
    t = clamp(((x - ax) * dx + (z - az) * dz) / (L * L), 0., 1.)
    yy = ay + (by - ay) * t - sag * 4 * t * (1 - t)
    s = math.sqrt((x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2)
    u = t * L / .8; u -= math.floor(u) + .5
    q = max(s - w, abs(y - yy) - .08, abs(u) * .8 - .32)
    q = min(q, math.sqrt((s - w) ** 2 + (y - yy - 1.15) ** 2) - .07)
    v = t * L / 2.4; v -= math.floor(v) + .5
    q = min(q, max(abs(s - w) - .05, abs(v) * 2.4 - .05, abs(y - yy - .55) - .6))
    return q * .6


# ---------------------------------------------------------------- shared dabs
def glow(P, a, b, col, al=.9, ang=0., **kw):
    P = np.atleast_2d(P)
    return pack(P, P * 0 + UP, a, b, ang, 0, al, emit=np.broadcast_to(np.asarray(col, float), (len(P), 3)).copy(), **kw)


def fire(r, c, w, h, tongues=7, n=26, hot=1., lean=0.):
    """Licking tongues of flame, w wide and h tall."""
    k = tongues * n; i = np.repeat(np.arange(tongues), n)
    t = r.random(k); o = r.normal(0, .5, (tongues, 2)) * w; hh = h * (1.15 - .9 * np.abs(o[:, 0]) / w).clip(.3) * r.uniform(.6, 1.1, tongues)
    ph = r.uniform(0, 6.3, tongues)
    sway = np.sin(t * 5 + ph[i]) * .16 * w * t + lean * t * h
    P = vec(*c) + np.stack([o[i, 0] * (1 - .55 * t) + sway, t * hh[i], o[i, 1] * (1 - .55 * t)], 1)
    P += r.normal(0, .05 * w, P.shape) * (1, .3, 1)
    q = (1.12 - t) ** .8
    e = mix(vec(6.5, 3.6, 1.1), vec(2.8, .62, .08), smooth(.05, .8, t)) * hot
    return pack(P, P * 0 + UP, .20 * w * q, .17 * hh[i] * q, r.normal(0, .18, k) - lean * .8, 0, .72, emit=e)


def smoke(r, a, b, w0, w1, n, dark, lit, al=.10):
    """A drifting plume from a to b, growing from w0 to w1, lit from its foot."""
    t = r.random(n) ** .8; a, b = vec(*a), vec(*b)
    w = w0 + (w1 - w0) * t
    P = a + (b - a) * t[:, None] * np.stack([t ** .35, t ** 0, t ** 0], 1) + r.normal(size=(n, 3)) * w[:, None] * (.55, .42, .4)
    s = w * r.uniform(.3, .75, n)
    c = mix(np.asarray(lit, float), np.asarray(dark, float), smooth(0, .42, t)) * r.uniform(.65, 1.3, (n, 1))
    return pack(P, P * 0 + UP, s, s * .62, r.uniform(-.6, .6, n), 0, al * (1.1 - .6 * t), emit=c)


def motes(r, lo, hi, n, size, col, stretch=1., al=.85):
    P = r.uniform(lo, hi, (n, 3)); z = size * r.uniform(.4, 1.6, n)
    return pack(P, P * 0 + UP, z, z * stretch, 0, 0, al, emit=np.asarray(col, float) * r.uniform(.3, 1.2, (n, 1)), late=True)


def embers(r, c, spread, rise, n, size, col=(4., 1.3, .25)):
    t = r.random(n) ** 1.4
    P = vec(*c) + np.stack([r.normal(0, 1, n) * spread * (.3 + t), t * rise, r.normal(0, .6, n) * spread * (.3 + t)], 1)
    z = size * r.uniform(.4, 1.5, n) * (1.2 - .6 * t)
    return pack(P, P * 0 + UP, z, z * 1.5, r.uniform(-.6, .6, n), 0, .9, emit=vec(*col) * (r.uniform(.4, 1.2, n) * (1.15 - .8 * t))[:, None], late=True)


def pine(r, x, g, z, h, n, size=.3, snow=0., col=(.03, .045, .04)):
    t = r.random(n) ** .8; a = r.uniform(0, 6.3, n)
    R = h * .22 * (1 - t) * (.42 + .58 * np.modf(t * 9 + r.uniform(0, .16, n))[0]) + .05
    P = np.stack([x + R * np.cos(a), g + t * h, z + R * np.sin(a)], 1)
    c = np.where((r.random(n) < snow)[:, None], vec(.55, .62, .70), vec(*col))
    return pack(P, unit(np.stack([np.cos(a), .6 + 0 * a, np.sin(a)], 1)), size, size * .32, np.where(np.cos(a) > 0, .5, -.5) + r.normal(0, .2, n), c, .95, back=.25)


def stars(rd, f, keep):
    """Star amount for sky directions (sharp single points)."""
    q = rd * f; c = np.floor(q)
    k = np.modf(np.abs(np.sin(c @ vec(12.99, 78.23, 37.72)) * 43758.5))[0]
    o = np.stack([np.modf(k * m)[0] for m in (17., 131., 977.)], 1) * .6 + .2
    d = np.linalg.norm(q - c - o, axis=1)
    return (k > keep) * np.exp(-(d / .08) ** 2) * (.3 + .7 * np.modf(k * 7919)[0])


# ================================================================ the eight views
# ---------------------------------------------------------------- whisper
WH = (3.9, 12.)               # where the monument stands


def m_whisper(x, y, z):
    d = y + 34 - .5 * (noise(x * .08, 0., z * .2) - .5); m = 2
    # the ledge we stand on, and the wall it is cut from
    X = x + 3.2 * (noise(z * .16, 1., 0.) - .5) + 1.0 * (noise(z * .6, 4., 0.) - .5); Z = z + 3. * (noise(x * .2, 7., 0.) - .5)
    q = box(X - 11.5, y + 25, Z + 4, 16.5, 25, 21.5)
    if q < 5:
        k = step01(.4, -2.2, y)
        q = (q - (4.6 * (fbm(x * .14, y * .07, z * .14, 4) - .46) + 1.8 * (ridge(x * .34, y * .15, z * .34, 3) - .4)) * k - .34 * (fbm(x * .55, 0., z * .55, 4) - .5)) * .55
    else:
        q -= 3.2
    if q < d:
        d = q; m = 1
    q = box(x - 20.5 - .12 * y, y - 6 + .40 * z, z - 2, 8, 17, 19)
    if q < 7:
        q = (q - 6.5 * (fbm(x * .10, y * .06, z * .10, 4) - .42) - 2.6 * (ridge(x * .24, y * .09, z * .24, 4) - .42)) * .5
    else:
        q -= 4.5
    if q < d:
        d = q; m = 1
    # headlands across the bay
    if z > 70:
        h = -36 + 118 * step01(90., 260., z + 1.1 * x - 40) * (.35 + .75 * fbm(x * .010, 2., z * .010, 5)) * step01(-90., 60., x - 10)
        q = (y - h) * .45
        if q < d:
            d = q; m = 1
    else:
        d = min(d, max(72 - z, 1.) * 1.2)
    # the monument: two curled stone leaves holding a long crystal off the ground
    X, Y, Z = (x - 3.9) / 1.35, y / 1.35, (z - 12.) / 1.35
    r = math.sqrt(X * X + (Y - 2) ** 2 + Z * Z)
    if r < 5:
        rr = math.sqrt(X * X + Z * Z)
        g = min(cyl(X, Y - .06, Z, 2.35, .14), cyl(X, Y - .30, Z, 1.75, .14), cyl(X, Y - .54, Z, 1.2, .13)) - .03
        A, B = rot(X, Z, .42)
        s = abs(A); W_ = B * .62
        l = limb(s, Y, W_, .42, .55, 0., 1.02, 1.7, 0., .34, .30)
        l = smin(l, limb(s, Y, W_, 1.02, 1.7, 0., .98, 3.0, 0., .30, .21), .12)
        l = smin(l, limb(s, Y, W_, .98, 3.0, 0., .46, 4.15, 0., .21, .05 if A > 0 else .09), .1)
        if A < 0:
            l = max(l, .8 * (Y - 3.72) + .55 * (s - .7) + .2 * (noise(x * 3, y * 3, z * 3) - .5))   # one tip has snapped
        g = min(g, l)
        g = min(g, ring(rr, 0., Y - .74, .78, .07))
        g = g * .85 - .03 * (noise(x * 3.5, y * 3.5, z * 3.5) - .5)
        g *= 1.35
        if g < d:
            d = g; m = 3
        A, B = rot(X, Z, .8)
        g = ((abs(A) + abs(B)) * .93 + abs(Y - 2.25) * .30 - .36) * .72 * 1.35
        if g < d:
            d = g; m = 4
    elif (r - 4.4) * 1.35 < d:
        d = (r - 4.4) * 1.35
    # stepping slabs and cairns by the path
    for i in range(7):
        b = -5. + i * 2.3; a = .2 + .20 * b + .5 * math.sin(i * 2.1)
        X, Z = x - a, z - b
        if X * X + Z * Z < 4:
            X, Z = rot(X, Z, i * 1.3)
            q = (box(X, y - .10 - .01 * i, Z, .75, .10, .52) - .05 - .08 * (noise(x * 2, y, z * 2) - .5)) * .8
            if q < d:
                d = q; m = 5
    q = figure(x - 1.15, y - .16, z - 8.4, 1.75)
    if q < d:
        d = q; m = 6
    return d, m


class Whisper(Scene):
    """A humming stone on a cliff path, the last cold light over the sea."""
    seed = 111
    m = staticmethod(m_whisper)
    eye, at, fov = (-2.6, 2.7, -8.8), (1.3, 3.3, 12), 56
    sun, sun_col = (-.42, .085, 1), vec(1.3, .50, .24) * 2.0
    up, down = vec(.20, .24, .40) * .62, vec(.16, .15, .18) * .45
    far, steps, stride, ao, shadow_far, shadow_soft = 620, 230, .9, 2.2, 90, 9
    fog, fog_fall, fog_base = .0030, .022, -10
    fog_col, fog_sun, fog_pow = vec(.20, .20, .32), vec(1.0, .42, .24), 7
    lamps = [Lamp((3.9, 3.1, 11.2), vec(.42, 1.25, 1.0) * 17, .0065, True, .8),
             Lamp((2.2, .75, 9.9), rgb('#ffa348', 1.1), .012, False, .1), Lamp((5.9, .75, 10.2), rgb('#ffa348', 1.1), .012, False, .1)]
    sky_fog = .3
    exposure, bloom = .47, .17
    lo, hi, sat = (.92, 1.0, 1.10), (1.05, 1.0, .94), 1.10
    calm = .65

    def sky(s, rd):
        y = np.clip(rd[:, 1], 0, 1); g = np.clip(rd @ s.sun, 0, 1)
        side = .3 + .7 * smooth(-.2, .95, rd @ unit(vec(s.sun[0], 0, s.sun[2])))
        c = mix(vec(1.15, .47, .24) * side[:, None], vec(.36, .25, .36), smooth(0, .16, y))
        c = mix(c, vec(.045, .085, .18), smooth(.10, .50, y))
        c = c + (g ** 30)[:, None] * vec(.9, .4, .14) + (g ** 700)[:, None] * vec(7, 3.4, 1.2)
        a, l = clouds(rd, .48, .40, .24, s.sun, 3.3, .07, 1.7)
        lit = mix(vec(.07, .085, .16), vec(.34, .20, .25), l) + ((l ** 2) * side ** 3)[:, None] * vec(1.3, .42, .18)
        c = mix(c, lit, a * smooth(.02, .10, y) * .9)
        return c + (stars(rd, 60., .90) * smooth(.22, .42, y) * (1 - a))[:, None] * vec(.8, .9, 1.1)

    def look(s, P, N, M, T):
        n = len(P); st = stone(P, N, (.20, .185, .175), .3, .4, None, .8); alb, bump = st['alb'], st['bump']
        a = fbm_a(P, .5, 5); fine = fbm_a(P, 2.4, 3); emit = np.zeros((n, 3)); refl = np.zeros(n); rn = N.copy()
        q = M == 1
        top = smooth(.70, .88, N[:, 1])
        turf = mix(vec(.055, .075, .028), vec(.12, .11, .045), a) * (.5 + fine)[:, None]
        path = np.abs(P[:, 0] - .4 - .20 * P[:, 2]) + 1.4 * (a - .5)
        dirt = vec(.17, .13, .10) * (.45 + fine)[:, None]
        g = mix(turf, dirt, smooth(1.7, .7, path) * (P[:, 2] < 13))
        lay = fbm_a(P * (.25, 2., .25), .45, 4)
        alb[q] = mix(alb * (.5 + lay)[:, None], g, top * (T < 60))[q]
        alb[q] *= (1 - .55 * smooth(10, 13, P[:, 0]) * smooth(1, 4, P[:, 1]))[q][:, None]
        far = T > 60
        alb[far & q] *= .6
        bump = np.where((q & (T < 60))[:, None], bump * (1 - .6 * top)[:, None], bump * .5)
        q = M == 2
        rn[q] = (UP + bump_a(P * (1, 1, 2.4), .10, 4) * (1, 0, 1) * .10)[q]; refl[q] = 1; alb[q] = vec(.012, .025, .045); bump[q] = 0
        q = M == 3
        alb[q] = (vec(.30, .30, .29) * (.5 + .9 * a)[:, None])[q]
        # thin veins of light run up the inside of the leaves
        vein = smooth(.80, .90, ridge_a(P + 3, 1.15, 2)) * (P[:, 1] > 1.) * smooth(6, 2.5, P[:, 1])
        emit[q] = (vein[:, None] * vec(.28, 1.0, .80))[q]
        q = M == 4
        rim = np.clip(-N[:, 2], 0, 1)
        emit[q] = (mix(vec(.65, 2.0, 1.7), vec(3.4, 5.2, 4.6), rim ** 2))[q]; alb[q] = .1
        q = M == 5; alb[q] = (vec(.22, .20, .18) * (.5 + a)[:, None])[q]
        alb[M == 6] = vec(.20, .05, .04)
        return dict(alb=alb, bump=bump, emit=emit, refl=refl, rn=rn, spec=np.where(M == 1, .12, 0.))

    def dabs(s):
        r = s.rng; out = []
        n = 26000; P = np.stack([r.uniform(-7, 15, n), np.zeros(n), -8 + 23 * r.random(n) ** 1.3], 1)
        k = (np.abs(P[:, 0] - .4 - .20 * P[:, 2]) > .9 + .8 * r.random(n)) & (np.hypot(P[:, 0] - WH[0], P[:, 2] - WH[1]) > 3.1)
        k &= (fbm_a(P, .45, 3) > .40) & (P[:, 0] > -4.4 + 2.2 * (r.random(n) - .5))
        out.append(grass(r, P[k], .42, [vec(.10, .12, .05), vec(.17, .15, .07), vec(.07, .09, .05)], lean=.45, w=.035))
        # candles left on the steps
        for i in range(19):
            a = r.uniform(3.4, 6.1); R = r.choice([2.0, 2.75, 3.4]) ; h = {2.0: .62, 2.75: .28, 3.4: .02}[R]
            p = vec(WH[0] + R * math.cos(a), h, WH[1] + R * math.sin(a)); c = r.uniform(.12, .3)
            out.append(pack((p + (0, c / 2, 0))[None], UP[None], .05, c / 2, 0, vec(.6, .5, .38), .95))
            out.append(glow(p + (0, c + .09, 0), .042, .10, (7, 3.6, 1.1), .95))
        # wisps climbing out of the crystal
        t = r.random(300); a = t * 9 + r.integers(0, 3, 300) * 2.1; R = .35 + 1.5 * t + r.normal(0, .12, 300)
        P = np.stack([WH[0] + R * np.cos(a), 2.4 + t * 5.4, WH[1] + R * np.sin(a)], 1); z = .026 * r.uniform(.4, 1.5, 300)
        out.append(pack(P, P * 0 + UP, z, z, 0, 0, .9, emit=vec(1.1, 3.0, 2.4) * (r.uniform(.3, 1.2, 300) * (1.2 - t))[:, None], late=True))
        # far-off sister lights on the headland
        out.append(birds(r, (-14, 16, 60), (22, 7, 14), 9, .8, (.10, .09, .13)))
        return out


# ---------------------------------------------------------------- camp
CF = (3.3, .0, 4.6)


@jit
def camp_h(x, z):
    r = math.sqrt((x - 3.) ** 2 + (z - 4.5) ** 2)
    return .9 * (fbm(x * .16, 3., z * .16, 4) - .48) * step01(2.5, 8., r) + .05 * (noise(x * 1.6, 1., z * 1.6) - .5) + .06 * max(z - 12, 0.)


def m_camp(x, y, z):
    d = (y - camp_h(x, z)) * .7; m = 1
    # the broken arch, its wall running off to the left
    X, Y, Z = x - 3.9, y, z - 8.2
    q = box(X, Y - 3.5, Z, 11, 5, 1.6)
    if q < 1.5:
        l = math.sqrt(X * X + max(Y - 3.5, 0.) ** 2) if Y > 3.5 else abs(X)
        g = max(abs(l - 3.35) - .78, abs(Z) - .8, Y - 9)
        g = min(g, max(abs(l - 3.75) - .55, abs(Z) - .98))                  # moulding
        g = min(g, box(abs(X) - 3.4, Y - 3.45, Z, 1.05, .16, 1.05), box(abs(X) - 3.4, Y - .3, Z, 1.1, .4, 1.1))
        # gable stones still sitting on the left shoulder
        w = max(box(X + 4.3, Y - 3.6, Z, 2.4, 4.2, .62), 3.3 - l)
        g = min(g, max(w, Y - 7.6 - .8 * math.floor(noise(math.floor(X / .9) * 3.1, 0., 5.) * 3.) + .55 * abs(X + 3.2)))
        g = min(g, box(X + 7.4, Y - 1.2, Z, 1.6, 1.7, .6), box(X + 6.7, Y - 1.4, Z, .75, 2.1, .58))
        # the crown fell in: a ragged bite on the right
        a = X - 1.35 - .5 * (Y - 6)
        g = max(g, min(a - .1 - .9 * (noise(y * 1.4, 3., z) - .5), Y - 4.6 - .7 * (noise(x * 1.7, 9., z) - .5)))
        g = (g - .06 * (noise(x * 2.2, y * 2.2, z * 2.2) - .5)) * .8
        if g < d:
            d = g; m = 2
    elif q - 1 < d:
        d = q - 1
    # fallen blocks
    for i in range(11):
        a = 7.4 + 2.6 * hash3(i, 1, 7) - (6.6 if i > 7 else 0.); b = 5.4 + 3.6 * hash3(i, 2, 7); r = .25 + .32 * hash3(i, 3, 7)
        X, Z = x - a, z - b
        if X * X + Z * Z < 5:
            A, B = rot(X, Z, i * 1.7); A, C = rot(A, y - camp_h(a, b) - r * .45, .35 * math.sin(i * 3.))
            q = (box(A, C, B, r * 1.4, r * .75, r) - .05 - .06 * (noise(x * 3, y * 3, z * 3) - .5)) * .85
            if q < d:
                d = q; m = 2
    # hearth: ring of stones, crossed logs, tripod, pot
    X, Y, Z = x - 3.3, y, z - 4.6
    r = math.sqrt(X * X + (Y - 1) ** 2 + Z * Z)
    if r < 2.2:
        a = math.atan2(Z, X); w = 6.2831853 / 11; k = math.floor(a / w + .5); b = a - w * k; rr = math.sqrt(X * X + Z * Z)
        q = (math.sqrt((rr * math.cos(b) - .78) ** 2 + (Y - .08) ** 2 * 1.6 + (rr * math.sin(b)) ** 2) - .19 - .05 * hash3(int(k), 2, 2)) * .85
        if q < d:
            d = q; m = 2
        q = min(cap(X, Y, Z, -.55, .10, -.2, .5, .22, .25, .085), cap(X, Y, Z, .5, .10, -.35, -.45, .24, .3, .08), cap(X, Y, Z, .05, .08, -.6, -.05, .3, .4, .08))
        if q < d:
            d = q; m = 5
        q = 9.
        for i in range(3):
            c = i * 2.0944 + .35
            q = min(q, cap(X, Y, Z, 1.05 * math.cos(c), 0., 1.05 * math.sin(c), -.06 * math.cos(c), 2.35, -.06 * math.sin(c), .038))
        q = min(q, cap(X, Y, Z, 0., 2.2, 0., 0., 1.5, 0., .016))
        if q < d:
            d = q; m = 5
        p = math.sqrt(X * X + ((Y - 1.02) * 1.12) ** 2 + Z * Z)
        q = max(abs(p - .40) - .035, Y - 1.24)
        q = min(q, ring(X, Z, Y - 1.25, .345, .038), max(ring(X, Y - 1.22, Z, .36, .018), 1.22 - Y))
        if q < d:
            d = q; m = 4
    elif r - 1.9 < d:
        d = r - 1.9
    # a log to sit on, a pack, a small tent
    q = max(cap(x, y, z, 5.0, .22, 5.9, 6.5, .24, 4.9, .23), -99.)
    if q < d:
        d = q; m = 5
    X, Z = rot(x - 8.0, z - 6.0, -.45)
    q = roof(X, y, Z, 1.25, 1.75, 1.5)
    if q < 1.5:
        q = max(q, -(max(roof(X, y + .06, Z + .2, 1.2, 1.7, 1.6), Z - 1.)))
        q = min(q, cap(X, y, Z, 0., 0., -1.5, 0., 2.0, -1.5, .035))
        q *= .8
    if q < d:
        d = q; m = 6
    # someone keeping watch, wrapped in a cloak and sitting low
    X, Y, Z = x - 1.35, y - .02, z - 4.9
    q = X * X + Y * Y + Z * Z
    if q < 5:
        X, Y = rot(X, Y, .10)
        q = cone(X, Y, Z, .52 + .03 * math.sin(math.atan2(Z, X) * 7), .22, .82)
        q = smin(q, math.sqrt(X * X + ((Y - .80) * 1.2) ** 2 + Z * Z) - .25, .16)
        q = smin(q, math.sqrt((X - .05) ** 2 + (Y - 1.09) ** 2 + Z * Z) - .165, .09) * .75
        if q < d:
            d = q; m = 7
    else:
        d = min(d, math.sqrt(q) - 1.5)
    return d, m


class Camp(Scene):
    """Supper under what is left of an arch, the wood going dark around it."""
    seed = 121
    m = staticmethod(m_camp)
    eye, at, fov = (-2.3, 1.75, -7.9), (1.65, 3.35, 5), 61
    sun, sun_col = (.50, .55, -.40), vec(.30, .44, .72) * .32
    up, down = vec(.10, .18, .25) * .50, vec(.10, .10, .12) * .35
    far, steps, stride, ao, shadow_far, shadow_soft = 220, 170, .92, 1.6, 40, 8
    fog, fog_fall, fog_base = .0085, .06, 0
    fog_col, fog_sun, fog_pow = vec(.085, .14, .17), vec(.085, .14, .17), 4
    lamps = [Lamp((3.25, .62, 4.35), rgb('#ff8c38', 15), .0045, True, .25), Lamp((3.3, 1.75, 3.9), rgb('#ff9a44', 9), .0, False, .8),
             Lamp((3.6, 2.6, 7.0), rgb('#ff8a34', 7), .0, False, 1.2)]
    sky_fog = .2
    exposure, bloom, contrast = .80, .15, .75
    lo, hi, sat = (.92, 1.0, 1.05), (1.06, 1.0, .92), 1.08
    calm = .5

    def sky(s, rd):
        y = np.clip(rd[:, 1], 0, 1); az = np.arctan2(rd[:, 0], rd[:, 2])
        west = np.exp(-((az - .35) / .55) ** 2)
        c = mix(mix(vec(.09, .13, .15), vec(.72, .27, .12), west), vec(.065, .14, .18), smooth(.0, .24, y))
        c = mix(c, vec(.013, .036, .066), smooth(.15, .62, y))
        a, l = clouds(rd, .5, .47, .25, (.4, .1, 1), 8.8, .10, 1.5)
        c = mix(c, mix(vec(.05, .08, .11), vec(.20, .19, .20), l) + (west * l ** 2 * smooth(.45, .1, y))[:, None] * vec(.7, .26, .10), a * smooth(.04, .14, y) * .8)
        return c + (stars(rd, 55., .84) * smooth(.12, .35, y) * (1 - a))[:, None] * vec(1.4, 1.6, 1.8)

    def look(s, P, N, M, T):
        n = len(P); st = stone(P, N, (.30, .275, .24), .7, .45, (.10, .13, .055), .55); alb, bump = st['alb'], st['bump']
        a = fbm_a(P, .6, 5); fine = fbm_a(P, 3., 3); emit = np.zeros((n, 3))
        q = M == 1
        g = mix(vec(.115, .095, .06), vec(.075, .095, .04), smooth(.42, .58, a + .03 * np.hypot(P[:, 0] - 3, P[:, 2] - 4.5) - .10)) * (.45 + fine)[:, None]
        alb[q] = g[q]; bump[q] = (-.35 * bump_a(P, 2., 3))[q]
        # cut stone: courses in the wall, wedges round the arch
        q = (M == 2) & (P[:, 2] > 6.6)
        X, Y = P[:, 0] - 3.9, P[:, 1] - 3.5; l = np.where(Y > 0, np.hypot(X, Y), np.abs(X)); up_ = Y > 0
        w1 = np.abs(l - 3.4) < 1.05
        e1, k1 = bricks(np.arctan2(Y, X) * 3.4, l - 2.55, .74, 1.1); e2, k2 = bricks(P[:, 0], P[:, 1], .95, .48)
        e, k = np.where(w1 & up_, e1, e2), np.where(w1 & up_, k1, k2)
        alb[q] *= ((.55 + .45 * e) * (.60 + .8 * k) * (.55 + .9 * fbm_a(P, .33, 3)))[q][:, None]
        alb[q] *= (.42 + .58 * smooth(-3.5, 2.5, P[:, 0]))[q][:, None]
        q = M == 4; alb[q] = vec(.05, .045, .045)
        q = M == 5; alb[q] = (vec(.11, .075, .05) * (.5 + fine)[:, None])[q]
        coal = q & (np.hypot(P[:, 0] - CF[0], P[:, 2] - CF[2]) < .62) & (P[:, 1] < .45)
        emit[coal] = (vec(3., .7, .1) * smooth(.4, .65, fine)[:, None])[coal]
        q = M == 6; alb[q] = (vec(.30, .23, .15) * (.6 + .6 * a)[:, None])[q]
        q = M == 7; alb[q] = vec(.23, .055, .04) * 1.2
        return dict(alb=alb, bump=bump * np.isin(M, (1, 2))[:, None], emit=emit, back=np.where(M == 6, .3, 0.), spec=np.where(M == 4, .8, 0.))

    def dabs(s):
        r = s.rng; out = []
        out.append(fire(r, (CF[0], .16, CF[2]), .55, 1.05, 12, 26, 1.1))
        out.append(embers(r, (CF[0], .9, CF[2]), .55, 5.2, 90, .017))
        # steam and smoke slipping through the arch
        out.append(smoke(r, (3.35, 1.5, 4.7), (4.6, 8.8, 7.6), .22, 1.5, 230, (.12, .15, .17), (.55, .30, .15), .09))
        # dark pines behind
        for i in range(120):
            z = r.uniform(15, 44) if i < 46 else r.uniform(44, 74); x = r.uniform(-1, 1) * (8 + z * .95) + 2
            if abs(x - 4.4 - (z - 8) * .28) < 2.4 + z * .05 and z < 44:
                continue
            h = r.uniform(6, 12); out.append(pine(r, x, camp_h(x, z) - .3, z, h * (1 if z < 44 else .8), 520 if z < 44 else 260, .30 + z * .006, 0., (.028, .05, .045)))
        # grass, ivy on the stones
        n = 17000; P = np.stack([r.uniform(-11, 14, n), np.zeros(n), -6 + 22 * r.random(n) ** 1.3], 1); P[:, 1] = [camp_h(a, c) for a, _, c in P]
        k = (np.hypot(P[:, 0] - 3.2, P[:, 2] - 4.6) > 2.4 + r.random(n)) & (fbm_a(P, .4, 3) > .42)
        out.append(grass(r, P[k], .36, [vec(.09, .13, .045), vec(.15, .14, .06), vec(.06, .09, .04)], w=.03))
        C = np.stack([r.uniform(-3.4, .8, 34), r.uniform(2.2, 7.6, 34), np.full(34, 7.35)], 1)
        C = C[(C[:, 1] < 7.4 - .5 * np.abs(C[:, 0] - .5))]
        out.append(foliage(r, C, r.uniform(.25, .55, len(C)), 70, .085, [vec(.07, .11, .04), vec(.11, .13, .04)], .5, 1.5))
        return out


# ---------------------------------------------------------------- rookery
RK = (11., 12.)               # foot of the tower


@jit
def town(x, y, z, I, J, cs):
    """One steep-roofed house on grid square I, J."""
    a, b, c = hash3(I, J, 1), hash3(I, J, 2), hash3(I, J, 3)
    x -= (I + .5) * cs + (a - .5) * 1.6; z -= (J + .5) * cs + (b - .5) * 1.6
    x, z = rot(x, z, (c - .5) * .5)
    if hash3(I, J, 4) > .5:
        x, z = z, x
    w = cs * (.30 + .13 * a); l = cs * (.36 + .12 * b)
    t = 7.5 + 7 * c + (6. if hash3(I, J, 9) > .86 else 0.)
    d = box(x, y - t * .5, z, w, t * .5, l)
    q = roof(x, y - t, z, w + .35, w * (1.35 + .8 * a), l + .3); q = max(q, t - y)
    k = box(x - w * .45, y - t - w, z - l * .4, .4, w * 1.05, .4)
    if q < d and q < k:
        return q, 4
    return min(d, k), 3


@jit
def crow_tower(X, Y, Z, h):
    """Crooked rookery: a thin tower with galleries, perches and a tall hat."""
    X += .55 * math.sin(Y * .13); Z += .3 * math.sin(Y * .11 + 1)
    s = max(abs(X), abs(Z)); o = max(s, (abs(X) + abs(Z)) * .74)
    q = max(o - 3.1 + .022 * Y, -Y, Y - h)
    q = min(q, max(o - 4.1 + .22 * (Y - h + 7), abs(Y - h + 3.6) - 3.6))         # the loft leans out at the top
    m = 7
    g = 9e9
    for i in range(3):                           # galleries on struts
        hh = h - 8.2 - i * 8.6; R = 4.5 - .25 * i
        g = min(g, max(o - R, abs(Y - hh) - .18), max(abs(o - R + .12) - .07, abs(Y - hh - 1.05) - .07))
        w = .7854; a = math.atan2(Z, X); a -= w * math.floor(a / w + .5); r = math.sqrt(X * X + Z * Z)
        A, B = r * math.cos(a), r * math.sin(a)
        g = min(g, cap(A, Y, B, R - .3, hh, 0., 2.5, hh - 2.6, 0., .14), cap(A, Y, B, R - .12, hh, 0., R - .12, hh + 1.1, 0., .07))
    # perches: poles through the loft
    g = min(g, cap(X, Y, Z, -6.6, h - 1.6, -.6, 6.2, h - 2.6, .8, .10), cap(X, Y, Z, -.8, h - 4.4, -6.4, .7, h - 4.0, 6., .10), cap(X, Y, Z, -5.8, h - 5.2, 1.2, 6.8, h - 5.0, -1., .10))
    r = math.sqrt(X * X + Z * Z)
    c = cone(X, Y - h + .1, Z, 4.9, .06, 10.5) + .12 * math.sin(Y * 5) * .3
    c = min(c, cone(X + 2.6, Y - h + .2, Z + 1.6, 1.5, .04, 5.4), cone(X - 2.7, Y - h + .2, Z + 1.2, 1.4, .04, 4.6))
    c = min(c, cap(X, Y, Z, 0., h + 10, 0., 0., h + 12.4, 0., .07), ring(X, Y - h - 12., Z, .45, .07))
    if g < q:
        q = g; m = 8
    if c * .9 < q:
        q = c * .9; m = 4
    return q, m


def m_rookery(x, y, z):
    d = y; m = 5
    if y < 34:
        cs = 9.
        i = int(math.floor(x / cs)); j = int(math.floor(z / cs))
        si = 1 if x / cs - i > .5 else -1; sj = 1 if z / cs - j > .5 else -1
        for a in (0, 1):
            for b in (0, 1):
                q, mm = town(x, y, z, i + a * si, j + b * sj, cs)
                if q < d:
                    d = q; m = mm
        d = min(d, cs * .5)
    else:
        d = min(d, y - 29)
    X, Z = x - 11., z - 12.
    r = math.sqrt(X * X + Z * Z)
    if r < 11:
        q, mm = crow_tower(X, y, Z, 37.)
        if q * .85 < d:
            d = q * .85; m = mm
    elif r - 8.5 < d:
        d = r - 8.5
    # two lesser towers that hold the far ends of the bridges
    for i in range(2):
        a, b, h = (-33., 30., 27.) if i == 0 else (47., 32., 32.)
        X, Z = x - a, z - b; r = math.sqrt(X * X + Z * Z)
        if r < 8:
            o = max(max(abs(X), abs(Z)), (abs(X) + abs(Z)) * .74)
            q = min(max(o - 3.4, y - h), max(o - 4.3, abs(y - h) - .5), max(max(o - 4.2, abs(y - h - 1.) - .6), .25 - abs(math.sin(math.atan2(Z, X) * 6)) * 1.))
            if q * .85 < d:
                d = q * .85; m = 7
            q = cone(X, y - h, Z, 2.9, .05, 8.)
            if q < d:
                d = q; m = 4
        elif r - 5 < d:
            d = r - 5
    if y > 18 and y < 34:
        q = min(footbridge(x, y, z, 6.9, 28.7, 13.6, -29.6, 27.2, 28.6, 3.6, .85), footbridge(x, y, z, 15.3, 28.7, 13., 43.8, 32.4, 30.5, 3.2, .85))
        if q < d:
            d = q; m = 8
    else:
        d = min(d, max(abs(y - 26.) - 7.2, .6))
    return d, m


class Rookery(Scene):
    """The crows' tower over sleeping roofs, a swollen moon behind it."""
    seed = 131
    m = staticmethod(m_rookery)
    eye, at, fov = (-10, 27.5, -50), (3.4, 32.2, 12), 58
    moon = unit(vec(.185, .165, 1))
    sun, sun_col = (.20, .42, .88), vec(.62, .86, .84) * 1.5
    up, down = vec(.13, .21, .24) * .72, vec(.12, .13, .12) * .4
    far, steps, stride, ao, shadow_far, shadow_soft = 420, 230, .92, 3.5, 60, 9
    fog, fog_fall, fog_base = .0075, .052, 6
    fog_col, fog_sun, fog_pow = vec(.17, .27, .28), vec(.26, .38, .36), 14
    lamps = [Lamp((9.5, 32.8, 7.3), rgb('#ff9a40', 10), .006, False, .6), Lamp((-4, 7, -8), rgb('#ff9440', 60), .001, False, 4), Lamp((22, 7, 0), rgb('#ff9440', 60), .001, False, 4)]
    sky_fog = .35
    exposure, bloom = .72, .15
    lo, hi, sat = (.92, 1.02, 1.05), (1.04, 1.0, .93), 1.02
    calm = .5

    def sky(s, rd):
        y = np.clip(rd[:, 1], 0, 1); g = np.clip(rd @ s.moon, 0, 1); an = np.arccos(np.clip(rd @ s.moon, -1, 1))
        c = mix(vec(.13, .225, .235), vec(.018, .046, .070), smooth(0, .42, y))
        c = c + (g ** 60)[:, None] * vec(.13, .20, .17) + (g ** 9)[:, None] * vec(.05, .09, .08)
        c = c + (stars(rd, 60., .88) * smooth(.1, .3, y))[:, None] * vec(.8, 1., 1.)
        mk = smooth(.098, .095, an)
        sp = fbm_a((rd - s.moon) * 1., 21., 4)
        c = mix(c, mix(vec(1.05, 1.08, .86), vec(.52, .66, .58), smooth(.42, .62, sp)) * (1.7 - 4. * an)[:, None], mk)
        a, l = clouds(rd, .45, .44, .20, s.moon, 14.4, .06, 1.8)
        lit = mix(vec(.022, .045, .06), vec(.10, .16, .17), l) + (g ** 25 * l ** 1.5)[:, None] * vec(.5, .62, .5)
        return mix(c, lit, a * smooth(.01, .08, y) * .85)

    def look(s, P, N, M, T):
        n = len(P); I = np.floor(P[:, 0] / 9); J = np.floor(P[:, 2] / 9); k = np.modf(np.abs(np.sin(I * 12.99 + J * 78.2) * 43758.5))[0]
        fine = fbm_a(P, .9, 4); a = fbm_a(P, .22, 4); emit = np.zeros((n, 3))
        alb = np.tile(vec(.08, .085, .075), (n, 1)) * (.4 + 1.2 * fine)[:, None]
        q = M == 3; alb[q] = (mix(vec(.30, .25, .19), vec(.17, .165, .16), k) * (.5 + fine)[:, None])[q]
        q = M == 4
        rows = .72 + .28 * np.sin(P[:, 1] * 7.)
        alb[q] = (mix(vec(.15, .085, .07), vec(.085, .11, .125), smooth(.3, .6, k)) * (.45 + 1.1 * fine)[:, None] * rows[:, None])[q]
        q = M == 7; u, v = wall_uv(P, N); e, kk = bricks(u, v, 1.25, .62)
        alb[q] = (vec(.215, .21, .19) * ((.5 + .5 * e) * (.65 + .6 * kk) * (.4 + 1.2 * a))[:, None])[q]
        q = M == 8; alb[q] = (vec(.12, .085, .055) * (.5 + fine)[:, None])[q]
        cu, cv = np.floor(u / 1.5), np.floor(v / 2.3); on = np.modf(np.abs(np.sin(cu * 91.7 + cv * 47.3 + I * 3.1 + J * 7.7) * 9301.7))[0]
        flat = np.abs(N[:, 1]) < .35
        win = (M == 3) & flat & (np.abs(u / 1.5 - cu - .5) * 1.5 < .36) & (np.abs(v / 2.3 - cv - .5) * 2.3 < .6)
        lit = win & (on > .62); alb[win] *= .2
        emit[lit] = (mix(rgb('#ff8a2e'), rgb('#ffd08a'), np.modf(on * 37)[0]) * (1.6 + 3.5 * np.modf(on * 71)[0])[:, None])[lit]
        # nest holes all the way up the tower
        q = (M == 7) & flat & (np.hypot(P[:, 0] - RK[0], P[:, 2] - RK[1]) < 6)
        cu, cv = np.floor(u / 1.35 + .5), np.floor(v / 2.05); fu = u / 1.35 + .5 - cu - .5; fv = v / 2.05 - cv - .5
        hole = q & (np.hypot(fu * 1.35, np.where(fv > 0, fv * 2.05, fv * 1.6)) < .36); on = np.modf(np.abs(np.sin(cu * 31.7 + cv * 17.3) * 9301.7))[0]
        alb[hole] *= .10
        hot = hole & (on > .84); emit[hot] = rgb('#ff9a3c', 3.2)
        return dict(alb=alb, bump=-.35 * bump_a(P, 1.6, 3), emit=emit)

    def dabs(s):
        r = s.rng; out = []
        out.append(birds(r, (0, 41, 14), (30, 9, 16), 19, .62, (.014, .022, .026)))
        out.append(birds(r, (13, 45, 8), (16, 8, 10), 9, .8, (.012, .02, .024)))
        # crows sitting along the bridge ropes and perches
        for i in range(26):
            if i < 14:
                t = r.uniform(.05, .8); p = vec(6.9 - 36.5 * t, 28.7 - 1.5 * t - 3.6 * 4 * t * (1 - t) + 1.45, 13.6 + 15 * t)
                p = p + (0, 0, -.7)
            else:
                t = r.uniform(-1, 1); p = [vec(11 + 6 * t, 35.6 - .45 * t, 11.6), vec(11 + 5.4 * t, 32.15, 12)][i % 2]
                if abs(t) < .72:
                    continue
            d = r.choice([-1, 1])
            out.append(glow(p + (0, .05, 0), .19, .34, (.01, .016, .02), .97, d * .5))
            out.append(glow(p + (d * .18, .34, 0), .13, .12, (.01, .016, .02), .97))
        # lanterns on the bridge, smoke from chimneys
        for t in (.08, .36, .66):
            out.append(glow(vec(6.9 - 36.5 * t, 28.7 - 1.5 * t - 14.4 * t * (1 - t) + .5, 12.6 + 15 * t), .16, .24, (7, 3.3, 1.), .95))
        for x, z in ((-18, 6), (0, 22), (27, 4), (-31, 44), (34, 40), (-8, -14)):
            out.append(smoke(r, (x, 18, z), (x - 9, 34, z + 4), .5, 3.0, 90, (.20, .29, .29), (.22, .25, .23), .045))
        return out


# ---------------------------------------------------------------- smithy
def m_smithy(x, y, z):
    d = y - .012 * noise(x * 3, 0., z * 3); m = 1
    # room: rough walls, beamed ceiling
    w = min(6.4 + x, 7.3 - x, 6.6 - z, 9 + z)
    if w < 1:
        w = (w - .16 * (noise(x * 1.4, y * 1.8, z * 1.4) - .5)) * .85
        win = max(math.sqrt((x + 2.3) ** 2 + max(y - 3.05, 0.) ** 2) - .62, 2.0 - y, .05 - abs(x + 2.3), .04 - abs(y - 2.75))
        w = max(w, -max(win, abs(z - 6.6) - .7, -99.))
    if w < d:
        d = w; m = 2
    q = 5.0 - y
    u = z - 1.9 * math.floor(z / 1.9 + .5)
    q = min(q, box(x, y - 4.72, u, 9, .24, .19), box(x + 1.0, y - 4.35, z, .24, .24, 9))
    if q < d:
        d = q; m = 3
    # hearth with a leaning hood
    X, Y, Z = x - 4.3, y, z - 5.2
    q = box(X, Y - 2.6, Z, 2.4, 2.7, 1.8)
    if q < 1:
        g = max(box(X, Y - .52, Z, 1.75, .52, 1.3), -box(X, Y - 1.0, Z + .1, 1.25, .26, .95))
        g = min(g, box(abs(X) - 1.6, Y - 1.5, Z + 1.05, .20, 1., .20), box(X, Y - 2.52, Z + .1, 2.0, .17, 1.45))
        k = clamp((Y - 2.6) / 2.6, 0., 1.)
        hood = max(abs(X) - 1.85 + 1.05 * k, abs(Z - .25 * k) - 1.3 + .55 * k, 2.6 - Y) * .9
        g = min(g, hood) - .07 * (noise(x * 2.2, y * 2.6, z * 2.2) - .5)
        g *= .85
        if g < d:
            d = g; m = 2
        g = Y - .93 - .30 * math.exp(-(X * X + (Z + .1) ** 2) * 1.6) - .10 * noise(x * 7, 0., z * 7)
        g = max(g, abs(X) - 1.24, abs(Z + .1) - .94) * .7
        if g < d:
            d = g; m = 4
        g = cap(X, Y, Z, -1.1, 1.5, -1.1, .15, 1.18, -.15, .035)       # a bar left in the coals
        if g < d:
            d = g; m = 8
    elif q - .8 < d:
        d = q - .8
    # anvil on its stump
    X, Z = rot(x - .75, z - 1.1, .28); Y = y
    q = math.sqrt(X * X + (Y - .7) ** 2 + Z * Z)
    if q < 1.8:
        g = cyl(X, Y - .27, Z, .44 + .03 * noise(math.atan2(Z, X) * 5, 0., 0.), .27)
        if g < d:
            d = g; m = 3
        k = clamp((Y - .54) / .5, 0., 1.); wa = .15 + .16 * (2 * k - 1) ** 2
        g = max(box(X, Y - .76, Z, wa * 1.35, .23, wa * .72), -9.)
        g = min(g, box(X - .10, Y - 1.02, Z, .44, .115, .165) - .015, box(X, Y - .57, Z, .34, .045, .23))
        h = clamp((-X - .30) / .55, 0., 1.)
        g = min(g, max(math.sqrt(((Y - 1.07 + .03 * h)) ** 2 + Z * Z) - .14 * math.sqrt(1.02 - h), -X - .9, X + .28) * .8)
        if g < d:
            d = g * .85; m = 5
        g = box(X + .02, Y - 1.158, Z + .02, .44, .014, .036)          # the blade being made
        if g < d:
            d = g; m = 6
        g = min(cap(X, Y, Z, .28, 1.17, -.10, .62, 1.20, -.02, .022), box(X - .27, Y - 1.20, Z + .10, .06, .06, .11))
        if g < d:
            d = g; m = 5
    elif q - 1.5 < d:
        d = q - 1.5
    # rail of hanging tools between us and the fire
    if z > 1.8 and z < 4.6 and y > 1.6:
        q = min(cap(x, y, z, -.2, 3.42, 3.2, 6.2, 3.42, 3.2, .035), cap(x, y, z, -.1, 3.42, 3.2, -.1, 4.7, 3.2, .02), cap(x, y, z, 6.0, 3.42, 3.2, 6.0, 4.7, 3.2, .02))
        i = int(math.floor((x - .3) / .52 + .5))
        for j in range(max(i - 1, 0), min(i + 2, 11)):
            X = x - .3 - j * .52; k = j % 5; L = .62 + .34 * hash3(j, 3, 3)
            Y = y - 3.40; Z = z - 3.2
            X, Y = rot(X, Y, .05 * math.sin(j * 3.))
            if k == 0:                           # tongs
                q = min(q, cap(X, Y, Z, .0, -.05, 0., .07, -L, 0., .018), cap(X, Y, Z, .02, -.05, 0., -.07, -L, 0., .018), ring(X, Y + L + .11, Z, .10, .022))
            elif k == 1:                         # hammer
                q = min(q, cap(X, Y, Z, 0., 0., 0., 0., -L, 0., .022), box(X, Y + L, Z, .17, .068, .06) - .01)
            elif k == 2:                         # blade
                q = min(q, max(box(X, Y + .30 + L * .5, Z, .045 , L * .56, .012), abs(X) * 1. + (-Y - .3 - L) * .3), box(X, Y + .23, Z, .13, .018, .02), cap(X, Y, Z, 0., 0., 0., 0., -.23, 0., .02))
            elif k == 3:                         # horseshoes on a hook
                q = min(q, max(ring(X, Y + .22, Z, .12, .024), -Y - .30), cap(X, Y, Z, 0., 0., 0., 0., -.12, 0., .01))
            else:                                # ladle
                q = min(q, cap(X, Y, Z, 0., 0., 0., 0., -L, 0., .016), max(math.sqrt(X * X + (Y + L + .06) ** 2 + Z * Z) - .10, Y + L + .04))
        if q * .85 < d:
            d = q * .85; m = 7
    else:
        d = min(d, max(max(1.8 - z, z - 4.6, 1.6 - y), .12))
    # quenching barrel, bellows, a rack of finished blades on the left
    X, Z = x - 3.1, z - 1.9; r = math.sqrt(X * X + Z * Z)
    q = max(r - .46 - .07 * math.sin(clamp(y / .95, 0., 1.) * 3.14), y - .95, -max(r - .42, .85 - y))
    if q < d:
        d = q * .9; m = 3
    X, Y, Z = x - 1.45, y - 1.0, z - 5.2
    q = X * X + Y * Y + Z * Z
    if q < 5:
        k = clamp((X + 1.) / 1.9, 0., 1.)
        g = max(abs(X) - .95, abs(Y) - (.40 - .33 * k) + .03 * math.sin((abs(Y)) * 60), abs(Z) - .5 * (1.12 - k)) * .7
        g = min(g, cap(X, Y, Z, .9, 0., 0., 1.35, .0, .1, .06), box(abs(X) - .55, Y + .72, Z, .06, .35, .35))
        if g < d:
            d = g; m = 3
    else:
        d = min(d, math.sqrt(q) - 1.9)
    q = box(x + 4.9, y - 1.0, z - 5.9, 1.2, .06, .3)
    for i in range(5):
        X = x + 5.8 - i * .45
        if abs(X) < .5:
            Z = z - 6.05 + .12 * (y - 1.)
            q = min(q, max(box(X, y - 1.05, Z, .05, .85, .014), -9.), box(X, y - 1.98, Z, .16, .025, .03), cap(X, y, Z, 0., 2., 0., 0., 2.28, 0., .025))
    q = min(q, box(x + 4.9, y - .3, z - 5.9, 1.2, .3, .3)) if y < 1 else q
    if q < d:
        d = q * .85; m = 7
    return d, m


class Smithy(Scene):
    """Late work at the forge. All the light comes from the coals."""
    seed = 141
    m = staticmethod(m_smithy)
    eye, at, fov = (-1.75, 1.72, -3.4), (1.05, 1.92, 3), 62
    sun, sun_col = (.1, 1, .1), (0, 0, 0)
    up, down = vec(.035, .05, .065) * .75, vec(.075, .05, .035) * .55
    far, steps, stride, ao = 40, 170, .92, 1.
    fog, fog_fall = .016, .0
    fog_col, fog_sun = vec(.045, .045, .05), vec(.045, .045, .05)
    lamps = [Lamp((4.2, 1.62, 4.75), rgb('#ff7a28', 17), .0050, True, .3), Lamp((4.1, 2.0, 3.5), rgb('#ff8a34', 3.6), .0, False, .6),
             Lamp((.7, 1.45, .9), rgb('#ff9a48', .8), .012, False, .08), Lamp((-2.3, 2.7, 5.6), vec(.25, .52, .78) * 2.0, .02, False, .5)]
    exposure, bloom, contrast = .95, .15, .8
    lo, hi, sat = (.94, 1.0, 1.06), (1.06, 1.0, .90), 1.08
    calm = .45

    def sky(s, rd):
        return np.tile(vec(.30, .60, .85) * 1.1, (len(rd), 1))

    def look(s, P, N, M, T):
        n = len(P); a = fbm_a(P, .8, 5); fine = fbm_a(P, 4., 3); emit = np.zeros((n, 3))
        u, v = wall_uv(P, N); e, k = bricks(u + .10 * (fine - .5), v + .10 * (a - .5), 1.15, .52)
        soot = 1 - .6 * smooth(1.6, 4.2, P[:, 1] + 1.6 * (a - .5))
        alb = vec(.20, .18, .165) * ((.62 + .38 * e) * (.55 + .7 * k) * (.25 + 1.5 * a) * soot)[:, None]; bump = -.5 * bump_a(P, 2.2, 3)
        q = M == 1; e, k = bricks(P[:, 0], P[:, 2], 1.05, .7)
        alb[q] = (vec(.20, .175, .155) * ((.35 + .65 * e) * (.6 + .6 * k) * (.45 + a))[:, None])[q]
        q = (M == 2) & (P[:, 2] > 7.05) & (P[:, 0] < 0); emit[q] = (vec(.20, .44, .66) * (.6 + .5 * smooth(2., 3.6, P[q, 1]))[:, None]) if q.any() else 0
        q = M == 3; g = fbm_a(P * (3, 1.2, 3), 1.6, 4); alb[q] = (vec(.20, .125, .075) * (.35 + 1.2 * g)[:, None])[q]
        q = M == 4
        hot = smooth(.34, .66, fbm_a(P, 3.4, 4)) * smooth(1.5, .2, np.hypot(P[:, 0] - 4.3, P[:, 2] - 5.1))
        emit[q] = mix(vec(.35, .04, .005), vec(9., 3.8, .8), hot ** 1.2)[q]; alb[q] = .03
        q = (M == 5) | (M == 7); alb[q] = (vec(.16, .155, .155) * (.6 + .6 * a)[:, None])[q]
        q = M == 6
        X = (P[:, 0] - .75) * math.cos(.28) - (P[:, 2] - 1.1) * math.sin(.28)
        emit[q] = mix(vec(7., 3.2, .8), vec(1.6, .22, .03), smooth(-.25, .55, X))[q]
        q = M == 8; emit[q] = vec(4., 1.2, .2) * .8; alb[q] = .1
        wet = (M == 1) * smooth(.45, .6, fbm_a(P, .7, 4))
        return dict(alb=alb, bump=bump * np.isin(M, (1, 2, 3))[:, None], emit=emit, refl=np.where(M == 5, .55, wet * .35), rn=unit(N + bump_a(P, 2., 3) * .03))

    def dabs(s):
        r = s.rng; out = []
        out.append(fire(r, (4.15, 1.18, 5.0), .75, 1.0, 13, 24, 1.05))
        # sparks thrown up from the blade, falling in arcs
        n = 150; a = r.uniform(.15, 3.0, n); v = r.uniform(.5, 2.6, n); t = r.uniform(.05, .62, n)
        P = vec(.6, 1.2, 1.05) + np.stack([np.cos(a) * v * t, np.sin(a) * v * 1.5 * t - 2.9 * t * t, r.normal(0, .5, n) * t], 1)
        ang = -np.arctan2(np.sin(a) * v * 1.5 - 5.8 * t, np.cos(a) * v)
        out.append(pack(P, P * 0 + UP, .026 * r.uniform(.6, 1.7, n), .0062, ang, 0, .95, emit=vec(7, 3.0, .7) * r.uniform(.4, 1.3, (n, 1)), late=True))
        out.append(embers(r, (4.1, 1.6, 4.4), .7, 2.4, 60, .011))
        out.append(smoke(r, (.7, 1.3, 1.1), (.0, 4.6, 1.7), .10, .75, 120, (.10, .10, .105), (.34, .20, .11), .05))
        out.append(motes(r, (-3, .6, -.5), (4.5, 4.2, 4.5), 120, .007, (1.6, .8, .3), al=.7))
        return out


# ---------------------------------------------------------------- quarry
QC = (7., 26.)


@jit
def cage(X, Y, Z, s):
    """Hanging cage of flat iron, s = scale, hook at the origin."""
    X /= s; Y /= s; Z /= s
    r = math.sqrt(X * X + Z * Z)
    if r > 2.4 or Y < -5.4 or Y > 1.4:
        return max(r - 1.5, Y - .6, -Y - 4.4, .3) * s
    a = math.atan2(Z, X); w = 6.2831853 / 9; b = a - w * math.floor(a / w + .5); A, B = r * math.cos(b), r * math.sin(b)
    q = limb(A, Y, B, 1.12, -4., 0., 1.12, -1.35, 0., .055, .055)
    q = min(q, limb(A, Y, B, 1.12, -1.35, 0., .1, -.35, 0., .055, .055))
    for h in (-1.35, -2.7, -4.):
        q = min(q, max(abs(r - 1.13) - .05, abs(Y - h) - .09))
    q = min(q, max(r - 1.1, abs(Y + 4.) - .05), ring(X, Y + .12, Z, .2, .06))
    return q * s * .85


@jit
def crane(X, Y, Z, tip, lift, s):
    """Timber crane: mast at the origin, arm reaching to -x."""
    q = min(box(X, Y - 9, Z, .55, 9.5, .55), cap(X, Y, Z, 0., 7., 0., -tip, lift, 0., .42), cap(X, Y, Z, 0., 13., 0., -tip * .55, 7 + (lift - 7) * .55, 0., .22))
    q = min(q, cap(X, Y, Z, 0., 18., 0., -tip, lift, 0., .09), cap(X, Y, Z, 0., 18., 0., 6.5, .0, 0., .10))
    q = min(q, cap(X, Y, abs(Z), 0., 5., 0., 0., 0., 3.6, .30), cap(abs(X), Y, Z, 0., 5., 0., 3.6, 0., 0., .30))
    a = math.sqrt((X + tip) ** 2 + (Y - lift) ** 2)
    q = min(q, max(abs(a - .75) - .16, abs(Z) - .22), max(a - .2, abs(Z) - .5))
    # winding drum
    q = min(q, max(math.sqrt((X - .2) ** 2 + (Y - 2.4) ** 2) - .8, abs(Z + 1.2) - .7))
    return q * .9


def m_quarry(x, y, z):
    X, Z = x - 7., z - 26.
    r = math.sqrt(X * X + Z * Z); a = math.atan2(Z, X)
    rr = r + 15. * (noise(x * .045, 1., z * .045) - .5) + 6. * (noise(x * .13, 4., z * .13) - .5) + 4. * math.sin(a * 3 + 1.) + 2.2 * (ridge(x * .3, y * .12, z * .3, 3) - .4)
    # stepped pit
    t = clamp((rr - 13) / 7.8, 0., 5.); f = math.floor(t)
    top = -32 + (f + 1) * 6.44 if rr > 13 else -32.
    if f >= 5:
        top = .2
    d = max(y - top, 13 - rr) if rr > 13 else y + 32
    if f < 5:
        nxt = 13 + (f + 1) * 7.8 if rr > 13 else 13.
        nt = min(top + 6.44, .2)
        if y < nt:
            d = min(d, max(nxt - rr, .02))
        else:
            d = min(d, math.sqrt((nxt - rr) ** 2 + (y - nt) ** 2) + .05)
    # beyond the rim the ground climbs
    if r > 52:
        h = .2 + step01(52., 120., r) * (6 + 46 * (fbm(x * .017, 1., z * .017, 5) - .34)) * step01(-30., 30., z)
        d = min(d, (y - h) * .5) if y > h - 3 else d
    d = d * .55 - (.5 if r < 56 else .12) * (fbm(x * .5, y * .7, z * .5, 3) - .45); m = 1
    # three cranes, cages at different depths
    q = crane(x - 26., y + 4.4, z - 19., 17.5, 21., 1.)
    if q < d:
        d = q; m = 2
    X, Z = rot(x + 23., z - 52., 2.7)
    q = crane(X, y + .2, Z, 13., 17., 1.)
    if q < d:
        d = q; m = 2
    X, Z = rot(x - 44., z - 58., .5)
    q = crane(X, y + .2, Z, 15., 19., 1.)
    if q < d:
        d = q; m = 2
    q = min(cage(x - 8.5, y - 9.6, z - 19., 1.55), cage(x + 11.2, y - 2., z - 46.4, 1.3), cage(x - 30.8, y + 3., z - 50.8, 1.3), cage(x - 21., y - 1., z - 34., 1.1))
    q = min(q, cap(x, y, z, 8.5, 16.6, 19., 8.5, 9.5, 19., .09), cap(x, y, z, -11.2, 16.6, 46.4, -11.2, 1.9, 46.4, .08), cap(x, y, z, 30.8, 18.4, 50.8, 30.8, -3.1, 50.8, .08))
    if q < d:
        d = q; m = 3
    # timber landing under the big crane, ladders from step to step
    q = box(x - 24., y + 4.7, z - 19., 7., .3, 5.)
    u = x - 24. - 3.4 * math.floor((x - 24.) / 3.4 + .5)
    q = min(q, max(box(u, y + 10, abs(z - 19.) - 4.2, .3, 5.5, .3), abs(x - 24.) - 6.5))
    if q < d:
        d = q * .9; m = 2
    q = figure(x - 20.2, y + 4.4, z - 15.6, 2.)
    if q < d:
        d = q; m = 4
    return d, m


class Quarry(Scene):
    """A pit cut in steps into the snow, its cages turning in the wind."""
    seed = 151
    m = staticmethod(m_quarry)
    eye, at, fov = (-15, 13.5, -26), (3.2, 5.2, 20), 62
    sun, sun_col = (-.80, .26, .55), vec(1.15, .72, .46) * 1.9
    up, down = vec(.15, .27, .42) * .62, vec(.16, .21, .28) * .5
    far, steps, stride, ao, shadow_far, shadow_soft = 420, 230, .9, 3.5, 80, 8
    fog, fog_fall, fog_base = .0042, .030, -4
    fog_col, fog_sun, fog_pow = vec(.15, .235, .31), vec(.62, .50, .42), 6
    lamps = [Lamp((8.5, 5.2, 19), rgb('#ff9a40', 30), .006, False, .5), Lamp((21.5, -1.4, 15.5), rgb('#ff9440', 22), .006, False, .5),
             Lamp((9, -24, 28), rgb('#ff7426', 420), .0006, False, 20), Lamp((-11.2, -1.2, 46.4), rgb('#ff9a40', 16), .005, False, .5), Lamp((30.8, -6.4, 50.8), rgb('#ff9a40', 16), .005, False, .5)]
    sky_fog = .4
    exposure, bloom = .56, .14
    lo, hi, sat = (.90, 1.0, 1.10), (1.06, 1.0, .93), 1.15
    contrast = .95
    calm = .6

    def sky(s, rd):
        y = np.clip(rd[:, 1], 0, 1); g = np.clip(rd @ s.sun, 0, 1)
        c = mix(vec(.60, .50, .43), vec(.20, .28, .37), smooth(0, .30, y)); c = mix(c, vec(.06, .105, .165), smooth(.2, .6, y))
        c = c + (g ** 7)[:, None] * vec(.75, .55, .34)
        a, l = clouds(rd, .32, .40, .26, s.sun, 17.1, .10, 1.6)
        c = mix(c, mix(vec(.10, .15, .21), vec(.42, .37, .36), l), a * .75)
        az = np.arctan2(rd[:, 0], rd[:, 2]); Q = np.stack([az * 4, az * 0 + 8, az * 0], 1)
        for k, (amp, base, col) in enumerate(((.24, .03, vec(.34, .39, .45)), (.17, .0, vec(.20, .27, .35)))):
            top = base + amp * ridge_a(Q * (1 + .5 * k) + k * 9, 1., 6)
            e = np.arcsin(rd[:, 1]) - top
            sn = smooth(.30, .62, ridge_a(np.stack([az * 16 + rd[:, 1] * 9, rd[:, 1] * 7, az * 0 + k], 1), 1., 5) + 1.0 * np.clip(e + .06, -.2, .08))
            c = mix(c, mix(col * .78, col * 1.30, sn), smooth(.004, -.004, e) * .9)
        return c

    def look(s, P, N, M, T):
        n = len(P); st = stone(P, N, (.125, .13, .145), .25, .35, None, .9); alb, bump = st['alb'], st['bump']; emit = np.zeros((n, 3))
        a = fbm_a(P, .35, 4); lay = fbm_a(P * (.2, 2.4, .2), .5, 4); alb *= ((.45 + 1.1 * lay) * (.35 + .65 * smooth(-34, -6, P[:, 1])))[:, None]
        N2 = unit(N + bump_a(P, .6, 4) * .20)
        snow = smooth(.55, .72, N2[:, 1] + (a - .5) * .5) * np.where(M == 1, smooth(-29, -9, P[:, 1] + 10 * (a - .5)) * .92 + .03, smooth(.6, .85, N[:, 1]) * .9)
        # streaks of ore, tunnel mouths with lamplight in them
        r = np.hypot(P[:, 0] - QC[0], P[:, 2] - QC[1]); an = np.arctan2(P[:, 2] - QC[1], P[:, 0] - QC[0])
        f = np.floor((P[:, 1] + 32) / 6.44); fy = (P[:, 1] + 32) - f * 6.44; k = an * 13 + f * 3.7; c = np.floor(k); fk = np.abs(k - c - .5) * r / 13
        on = np.modf(np.abs(np.sin(c * 12.9 + f * 78.2)) * 4375.8)[0]
        wall = (M == 1) & (np.abs(N[:, 1]) < .75) & (r < 58) & (P[:, 1] < -3) & (T > 40) & (on > .80)
        mouth = wall & (np.hypot(fk, np.maximum(fy - 1.6, 0)) < 1.05) & (fy > .1)
        frame = wall & ~mouth & (np.hypot(fk, np.maximum(fy - 1.6, 0)) < 1.42)
        alb = mix(alb, vec(.74, .79, .86) * (.85 + .3 * a)[:, None], snow)
        alb[frame] = vec(.11, .08, .055); alb[mouth] = .02
        emit[mouth] = (vec(3.0, 1.05, .22) * (smooth(3., .2, fy) * (.35 + on))[:, None])[mouth]
        q = M == 2; g = fbm_a(P * (2, .7, 2), 1.4, 4); alb[q] = mix(vec(.15, .105, .07) * (.35 + 1.2 * g)[:, None], vec(.72, .77, .84), snow * .9)[q]
        q = M == 3; alb[q] = mix(vec(.055, .05, .05) * np.ones((n, 1)), vec(.6, .66, .74), snow * .6)[q]
        alb[M == 4] = vec(.24, .055, .04)
        return dict(alb=alb, bump=bump * ((M == 1) * (1 - .8 * snow))[:, None], emit=emit, wrap=.05)

    def dabs(s):
        r = s.rng; out = []
        for p, z in (((8.5, 5.0, 19), .34), ((21.5, -1.4, 15.5), .26), ((-11.2, -1.3, 46.4), .34), ((30.8, -6.5, 50.8), .34), ((21, -4.4, 34), .28)):
            out.append(glow(vec(*p), z, z * 1.35, (8, 4.0, 1.2), .95)); out.append(glow(vec(*p) + (0, z * 1.4, 0), z * .9, z * .3, (.03, .03, .03), .95))
        n = 900; P = np.stack([r.uniform(-26, 34, n), r.uniform(-10, 24, n), r.uniform(-18, 40, n)], 1); z = .05 * r.uniform(.4, 1.6, n)
        out.append(pack(P, P * 0 + UP, z * 1.9, z, .5, 0, .72, emit=vec(.62, .68, .76) * r.uniform(.4, 1.1, (n, 1)), late=True))
        # blown snow lying in the pit
        n = 260; P = np.stack([r.normal(7, 18, n), r.uniform(-27, -8, n), r.normal(26, 14, n)], 1)
        out.append(pack(P, P * 0 + UP, r.uniform(3, 8, n), r.uniform(.6, 1.8, n), 0, 0, .05, emit=np.tile(vec(.24, .28, .32), (n, 1))))
        for i in range(30):
            a = r.uniform(.15, 3.0); R = r.uniform(56, 78); x, z = QC[0] + R * math.cos(a), QC[1] + R * math.sin(a)
            out.append(pine(r, x, 1.0 + .12 * (R - 52), z, r.uniform(6, 11), 320, .5, .32, (.035, .055, .06)))
        out.append(birds(r, (-3, 24, 34), (22, 6, 10), 8, .9, (.07, .09, .11)))
        return out


# ---------------------------------------------------------------- windmill
WM = (15.5, 60.)


@jit
def farm_h(x, z):
    h = 1.6 * (noise(x * .035, 2., z * .035) - .5) + .25 * (noise(x * .2, 2., z * .2) - .5)
    h += 6.2 * math.exp(-(((x - 16) / 19.) ** 2 + ((z - 62) / 17.) ** 2))
    c = .4 + .16 * z + 1.6 * math.sin(z * .11)               # the lane
    return h - .28 * step01(1.7, .8, abs(x - c)) + 30. * step01(110., 260., z) * fbm(x * .011, 6., z * .011, 4)


def m_windmill(x, y, z):
    h = farm_h(x, z)
    d = (y - h) * .7; m = 1
    X, Y, Z = x - 15.5, y - 6.4, z - 60.
    r = math.sqrt(X * X + (Y - 9) ** 2 + Z * Z)
    if r < 24:
        o = math.sqrt(X * X + Z * Z)
        q = max(o - 4.6 + .115 * Y, -Y - 2, Y - 14)
        q = max(q, -max(o - 4.1 + .115 * Y, -Y))
        q = min(q, max(o - 5.6, abs(Y - 4.6) - .16), max(abs(o - 5.5) - .06, abs(Y - 5.6) - .07))      # stage round the waist
        w = .5236; a = math.atan2(Z, X); a -= w * math.floor(a / w + .5); A, B = o * math.cos(a), o * math.sin(a)
        q = min(q, cap(A, Y, B, 5.4, 4.5, 0., 4.2, 2.4, 0., .12), cap(A, Y, B, 5.5, 4.6, 0., 5.5, 5.6, 0., .06))
        # fire has eaten a hole through the wall
        bite = math.sqrt((X + 1.8) ** 2 + (Y - 10.3) ** 2 * .7 + (Z + 3.2) ** 2) - 1.5 - 1.3 * noise(x * 1.1, y * 1.1, z * 1.1)
        q = max(q, -bite)
        for k in range(3):                       # windows
            wy = [2.2, 6.9, 11.6][k]; wx = [.8, -.9, 1.1][k]
            q = max(q, -max(math.sqrt((X - wx) ** 2 + max(Y - wy, 0.) ** 2) - .55, wy - .8 - Y, Z))
        A, B = rot(X, Z, .42)
        cp = max(math.sqrt((A / 3.4) ** 2 + ((Y - 13.8) / 3.6) ** 2 + (B / 4.) ** 2) - 1, (13.8 - Y) * .4) * 3.3
        cp = max(cp, -(max(math.sqrt((A / 3.1) ** 2 + ((Y - 13.8) / 3.3) ** 2 + (B / 3.7) ** 2) - 1, -9.) * 3.))
        cp = max(cp, -(math.sqrt((A - 1.6) ** 2 + (Y - 16.4) ** 2 + (B - .5) ** 2) - 1.4 - .8 * noise(x * 1.5, y * 1.5, z * 1.5)))
        q = min(q, cp * .8)
        if q * .85 < d:
            d = q * .85; m = 3
        U, V, W_ = A, Y - 14.6, B + 4.9
        q = cap(U, V, W_, 0., 0., -.3, 0., 0., 3.4, .32)
        for i in range(4):
            c, s = math.cos(i * 1.5708 + .30), math.sin(i * 1.5708 + .30)
            p = U * c + V * s; g = -U * s + V * c; L = 11.2 if i != 3 else 7.4
            q = min(q, box(p - L / 2, g, W_, L / 2, .17, .13))
            l = p - math.floor(p / 1.05) * 1.05 - .525
            f = min(max(abs(l) - .06, abs(g - 1.1) - 1.12), abs(abs(g - 1.1) - 1.08) - .06)
            q = min(q, max(f, abs(W_) - .06, 1.8 - p, p - L))
            rag = 9.5 * noise(i * 9.3, 1., 0.) + 3.2
            q = min(q, max(abs(W_ - .08) - .035, abs(g - 1.1) - 1.02, 2.0 - p, p - rag, .34 - noise(p * 1.2, g * 1.2, i * 5.)))
        if q * .8 < d:
            d = q * .8; m = 4
    elif r - 21.5 < d:
        d = r - 21.5
    # low field walls and a farmhouse
    for i in range(2):
        zz = 19. + 21 * i + .10 * x + 1.2 * math.sin(x * .13 + i); q = abs(z - zz)
        if q < 3 and y < h + 3:
            c = .4 + .16 * z + 1.6 * math.sin(z * .11)
            b = 2. * (math.floor(x / .8)); t = .95 + .18 * hash3(int(b), i, 1)
            q = max(q - .32, y - h - t, 2.0 - abs(x - c)) - .06 * (noise(x * 2.5, y * 3, z * 2.5) - .2)
            if q * .75 < d:
                d = q * .75; m = 5
        else:
            d = min(d, max(q - 1.2, .4))
    for i in range(2):
        X, Z = (x - 37., z - 66.) if i == 0 else (x + 25., z - 88.)
        X, Z = rot(X, Z, .5 - i); Y = y - (3.3 if i == 0 else .4)
        q = box(X, Y - 1.8, Z, 3., 2.4, 5.)
        g = max(roof(X, Y - 4., Z, 3.6, 3.7, 5.5), 4. - Y); g = min(g, box(X, Y - 6.2, Z - 3, .6, 2.5, .6))
        if q < d:
            d = q; m = 6
        if g < d:
            d = g; m = 7
    q = figure(x - 5., y - farm_h(5., 21.5), z - 21.5, 2.)
    if q < d:
        d = q; m = 8
    return d, m


class Windmill(Scene):
    """Ripe fields in storm light, and the mill on the rise going up in flames."""
    seed = 161
    m = staticmethod(m_windmill)
    eye, at, fov = (-2.4, 4.4, -9), (5.2, 11.4, 40), 61
    sun, sun_col = (-.80, .34, -.30), vec(1.25, .92, .50) * 1.75
    up, down = vec(.20, .27, .34) * .72, vec(.20, .17, .10) * .5
    far, steps, stride, ao, shadow_far, shadow_soft = 460, 200, .92, 2., 70, 10
    fog, fog_fall, fog_base = .0042, .05, 0
    fog_col, fog_sun, fog_pow = vec(.25, .29, .30), vec(.3, .3, .28), 4
    lamps = [Lamp((14.3, 19.5, 55.5), rgb('#ff7a24', 260), .0022, False, 8), Lamp((15.5, 12, 60), rgb('#ff8a30', 260), .0, False, 4), Lamp((13.6, 9.5, 53), rgb('#ff7a24', 90), .0, False, 5)]
    sky_fog = .25
    exposure, bloom = .62, .15
    lo, hi, sat = (.92, 1.0, 1.06), (1.05, 1.0, .92), 1.10
    calm = .62

    def sky(s, rd):
        y = np.clip(rd[:, 1], 0, 1); az = np.arctan2(rd[:, 0], rd[:, 2])
        gap = np.exp(-((az + .10) / .60) ** 2)
        c = mix(mix(vec(.30, .34, .33), vec(1.35, 1.0, .52), gap), vec(.13, .19, .22), smooth(.02, .15, y)); c = mix(c, vec(.03, .05, .072), smooth(.08, .42, y))
        a, l = clouds(rd, .55, .30, .26, (-.5, .1, 1), 5.7, .09, 1.9)
        lit = mix(vec(.025, .040, .055), vec(.14, .185, .21), l ** 1.3) + (gap * l ** 2 * smooth(.30, .04, y))[:, None] * vec(.85, .60, .28)
        c = mix(c, lit, a * smooth(.015, .09, y) * .95)
        fg = np.clip(rd @ unit(vec(17., 13., 63.)), 0, 1)
        c = c + (fg ** 45 * (.3 + a))[:, None] * vec(.62, .20, .05)
        rain = smooth(.42, .70, fbm_a(np.stack([az * 9 + rd[:, 1] * 3, rd[:, 1] * .4, az * 0], 1), 1.6, 3)) * smooth(.26, .02, y) * smooth(.15, .6, np.abs(az + .1))
        return mix(c, vec(.10, .135, .155), rain * .6)

    def look(s, P, N, M, T):
        n = len(P); a = fbm_a(P, .4, 5); fine = fbm_a(P, 2.5, 3); emit = np.zeros((n, 3))
        fld = fbm_a(P * (1, 0, 1), .022, 2)
        f = np.floor((P[:, 2] - .10 * P[:, 0]) / 21 + .1) + 3 * np.floor(P[:, 0] / 38 + .3); k = np.modf(np.abs(np.sin(f * 12.9898) * 4375.85))[0]
        rows = .72 + .28 * np.sin((P[:, 0] * np.cos(k * 3) + P[:, 2] * np.sin(k * 3)) * 2.2)
        crop = mix(vec(.38, .26, .065), vec(.13, .15, .045), smooth(.45, .55, k)) * rows[:, None]
        alb = crop * (.6 + .8 * fine)[:, None] * (.7 + .6 * fld)[:, None]
        lane = smooth(1.7, .9, np.abs(P[:, 0] - (.4 + .16 * P[:, 2] + 1.6 * np.sin(P[:, 2] * .11))) + .8 * (a - .5))
        alb = mix(alb, vec(.20, .15, .10) * (.5 + fine)[:, None], lane * (T < 90))
        # a cloud's shadow lies over the near left fields
        alb *= (1 - .62 * smooth(4, -9, P[:, 0] - .10 * P[:, 2] + 10 * (fbm_a(P, .05, 2) - .4)) * smooth(52, 22, P[:, 2]))[:, None]
        q = M == 3; u, v = np.arctan2(P[:, 0] - WM[0], P[:, 2] - WM[1]) * 4, P[:, 1]; e, kk = bricks(u, v, .95, .5)
        soot = smooth(9, 19, P[:, 1] + 3 * (a - .5))
        alb[q] = (vec(.34, .29, .235) * ((.5 + .5 * e) * (.65 + .6 * kk) * (.5 + a) * (1 - .75 * soot))[:, None])[q]
        inn = q & (np.hypot(P[:, 0] - WM[0], P[:, 2] - WM[1]) < 4.25 - .115 * (P[:, 1] - 6.4)) & (P[:, 1] < 20)
        emit[inn] = (vec(5.5, 1.8, .28) * (.3 + smooth(.35, .6, fine))[:, None])[inn]
        q = M == 4; alb[q] = (vec(.15, .10, .065) * (.5 + fine)[:, None])[q]
        q = M == 4; emit[q] = (vec(2.2, .5, .06) * smooth(.52, .66, fbm_a(P, .9, 3))[:, None])[q]
        q = M == 5; st = stone(P, N, (.26, .245, .215), .9, .4, (.10, .11, .05), .5); alb[q] = st['alb'][q]
        q = M == 6; alb[q] = (vec(.17, .15, .125) * (.6 + .6 * a)[:, None])[q]
        q = M == 7; alb[q] = (vec(.17, .115, .075) * (.5 + fine)[:, None])[q]
        alb[M == 8] = vec(.24, .05, .035)
        return dict(alb=alb, bump=-.3 * bump_a(P, 1.6, 3), emit=emit)

    def dabs(s):
        r = s.rng; out = []
        n = 52000; z = -5 + 62 * r.random(n) ** 1.75; x = r.uniform(-1, 1, n) * (9 + z * .8) + .1 * z
        c = .4 + .16 * z + 1.6 * np.sin(z * .11)
        zz = np.minimum(np.abs(z - (19 + .10 * x + 1.2 * np.sin(x * .13))), np.abs(z - (40 + .10 * x + 1.2 * np.sin(x * .13 + 1))))
        ok = (np.abs(x - c) > 1.35 + .3 * r.random(n)) & (zz > .7) & (np.hypot(x - WM[0], z - WM[1]) > 8)
        x, z = x[ok], z[ok]; P = np.stack([x, [farm_h(a, b) for a, b in zip(x, z)], z], 1)
        f = fbm_a(P, .07, 3); dim = 1 - .68 * smooth(4, -9, x - .10 * z + 10 * (fbm_a(P, .05, 2) - .4)) * smooth(52, 22, z)
        dim = dim * (.16 + .84 * smooth(3, 32, z)) * (.55 + .45 * smooth(-7, 5, x - .1 * z))
        gust = .65 + .7 * smooth(.35, .62, fbm_a(P * (1, 0, 2.), .16, 3))
        g = grass(r, P, .95, [vec(.46, .30, .075), vec(.56, .39, .12), vec(.34, .22, .05)], lean=.30, w=.045); g['alb'] *= (dim * gust)[:, None]; g['ang'] -= .28
        g['ao'] = .55 + .4 * r.random(len(P)); out.append(g)
        ear = pack(P + np.stack([.12 + 0 * x, r.uniform(.75, 1.2, len(x)), 0 * x], 1), P * 0 + UP, .055, .15, math.pi / 2 - .5 + r.normal(0, .3, len(x)) + math.pi / 2, vec(.70, .48, .16) * (dim * gust)[:, None], .9, back=.7)
        out.append(ear)
        # hedges and elms between the fields
        for z0, x0, x1, m in ((74, -52, 2, 34), (100, -70, 90, 70), (126, -90, 120, 80), (58, 34, 62, 14)):
            C = np.stack([r.uniform(x0, x1, m), np.zeros(m), z0 + r.normal(0, 2, m)], 1); C[:, 1] = [farm_h(a, c) + 1.1 for a, _, c in C]
            R = r.uniform(1., 2.0, m) * np.where(r.random(m) > .78, 2.0, 1.); C[:, 1] += R * .6
            out.append(foliage(r, C, R, 110, .34, [vec(.05, .07, .03), vec(.09, .095, .035)], .5))
        # the fire: roof, hole, windows, sails
        m = vec(15.5, 6.4, 60.)
        out.append(fire(r, m + (.2, 14.6, -.5), 3.3, 9.0, 20, 34, 1.05, -.28))
        out.append(fire(r, m + (-1.7, 9.6, -3.9), 1.3, 4.4, 9, 26, 1.1, -.22))
        for wx, wy in ((.8, 2.0), (-.9, 6.6), (1.1, 11.4)):
            out.append(fire(r, m + (wx, wy - .5, -4.3 + .115 * wy), .45, 1.9, 5, 20, 1.1, -.2))
        hub = m + (-4.9 * math.sin(.42) * 1., 14.6, -4.9 * math.cos(.42)); ax = vec(math.cos(.42), 0, -math.sin(.42))
        for i, (p0, p1) in enumerate(((3, 11), (5, 11), (2, 9), (2, 7))):
            c, q = math.cos(i * 1.5708 + .30), math.sin(i * 1.5708 + .30)
            for p in np.linspace(p0, p1, 7):
                w = hub + ax * (p * c - .9 * q) + UP * (p * q + .9 * c)
                out.append(fire(r, w - (0, .3, .2), .62, r.uniform(1.4, 3.0), 3, 16, 1., -.35))
        out.append(smoke(r, m + (-1.5, 18, 1), m + (-36, 46, 8), 2.6, 10., 900, (.022, .026, .032), (.80, .23, .05), .30))
        out.append(embers(r, m + (-4, 14, -5), 5.5, 22, 220, .085, (5, 1.7, .3)))
        out.append(birds(r, (-14, 20, 46), (24, 7, 10), 12, .75, (.03, .035, .04)))
        return out


# ---------------------------------------------------------------- temple
TP = (8.5, 28., 30.)
TREES = ((-17., 36., 25.5, 1.9), (34., 38., 27., 2.1), (-30., 62., 24., 2.6), (20., 74., 23., 2.4), (56., 70., 26., 2.8), (-6., 80., 20., 2.3))
TREE = np.array(TREES)


@jit
def half_hall(X, Y, Z, sd):
    """Half of a round temple, cut face towards the gap. sd = -1 left, 1 right."""
    r = math.sqrt(X * X + Z * Z); a = math.atan2(Z, X); w = 6.2831853 / 16
    b = a - w * (math.floor(a / w) + .5); A, B = r * math.cos(b), r * math.sin(b)
    cut = -X * sd
    g = max(r - 6.4, abs(Y) - .28, cut)
    g = min(g, max(r - 5.9, abs(Y - .45) - .2, cut))
    g = min(g, max(math.sqrt((A - 4.9) ** 2 + B * B) - .30 - .05 * step01(3.6, 4.3, Y), abs(Y - 2.6) - 2.1, cut - .35))
    g = min(g, max(r - 3.6, abs(Y - 2.6) - 2.1, cut))
    g = min(g, max(r - 5.7, abs(Y - 4.95) - .32, cut), max(r - 5.4, abs(Y - 5.45) - .25, cut))
    l = math.sqrt(X * X + ((Y - 5.6) * .92) ** 2 + Z * Z)
    rib = .10 * step01(.10, .03, abs(b))
    g = min(g, max(abs(l - 4.95 - rib) - .16, 5.6 - Y, cut))
    return g


def m_temple(x, y, z):
    d = 60.; m = 0
    if y < 8:
        d = y + 14; m = 1
    else:
        d = y - 4
    # big trees
    for i in range(7):
        if i == 0:
            a, b, top, r = 8.5, 31.5, 27.5, 3.1
        else:
            a, b, top, r = TREE[i - 1, 0], TREE[i - 1, 1], TREE[i - 1, 2] + 8, TREE[i - 1, 3]
        X, Z = x - a, z - b; q = math.sqrt(X * X + Z * Z)
        o = r * 2.6
        if q - o - 1 < d:
            if q > o + 2:
                d = min(d, q - o - 1)
            else:
                t = math.atan2(Z, X); fl = math.exp(-max(top - y, 0.) * .30) if i == 0 else 0.
                R = r * (.9 + .10 * math.sin(t * 7 + y * .15 + 2 * noise(x * .3, y * .1, z * .3)) + .55 * fl * (1 + .5 * math.sin(t * 5)))
                g = max(q - R, y - top) * .65
                if g < d:
                    d = g; m = 2
    # the temple, split down the middle
    X, Y, Z = x - 8.5, y - 28., z - 30.
    r = math.sqrt(X * X + (Y - 6) ** 2 + Z * Z)
    if r < 17:
        X, Z = rot(X, Z, .16)
        g = half_hall(X + 1.5, Y, Z, -1.) if X < 0 else half_hall(X - 1.5, Y, Z, 1.)
        g = max(g, -9.)
        # struts into the trunk
        a = math.atan2(Z, X); w = .7854; a -= w * math.floor(a / w + .5); rr = math.sqrt(X * X + Z * Z); A, B = rr * math.cos(a), rr * math.sin(a)
        g = min(g, cap(A, Y, B, 6.6, -.2, 0., 2.6, -5.5, 0., .24))
        mm = 3 if X < 0 else 4
        g = min(g, max(box(X, Y - .15, Z, 1.6, .10, .8), .10 - abs(X / .5 - math.floor(X / .5) - .5) * .5 - .02))   # little bridge over the gap
        if g * .85 < d:
            d = g * .85; m = mm
        # the sun, and the moon
        U, V = X + 4.0, Y - 13.2
        g = max(math.sqrt(U * U + V * V) - 1.35, abs(Z) - .13)
        a = math.atan2(V, U); w = 6.2831853 / 12; k = math.floor(a / w + .5); b = a - w * k; q = math.sqrt(U * U + V * V); L = 2.75 if int(k) % 2 == 0 else 2.2
        g = min(g, max((abs(q * math.sin(b)) - .24 * (L - q * math.cos(b)) / (L - 1.4)) * .8, q - L, 1.45 - q, abs(Z) - .10), cap(X, Y, Z, -4., 10.2, 0., -4., 12., 0., .14))
        if g * .85 < d:
            d = g * .85; m = 5
        U, V = X - 4.0, Y - 13.2
        g = max(math.sqrt(U * U + V * V) - 2.3, -(math.sqrt((U - .85) ** 2 + (V - .45) ** 2) - 1.78), abs(Z) - .15)
        g = min(g, cap(X, Y, Z, 4., 10.2, 0., 3.7, 11.2, 0., .14))
        if g * .85 < d:
            d = g * .85; m = 6
    elif r - 15 < d:
        d = r - 15
    # hanging bridges
    q = min(footbridge(x, y, z, .7, 28., 31.5, -15.6, 26.3, 35.6, 2.6, .75), footbridge(x, y, z, 16.4, 28., 32., 32.4, 27.4, 37.4, 2.4, .75),
            footbridge(x, y, z, -18.6, 26.3, 37.5, -29., 25., 60., 2.6, .8))
    if q < d:
        d = q; m = 7
    # decks round the two nearest trees
    for i in range(2):
        a, b, top = TREE[i, 0], TREE[i, 1], TREE[i, 2]
        X, Z = x - a, z - b; r = math.sqrt(X * X + Z * Z); Y = y - top - (.8 if i == 0 else .4)
        q = max(r - 3.6, abs(Y) - .15)
        q = min(q, max(cone(r, Y - 3.2, 0., 4.2, .1, 2.6), 1.6 - r), max(abs(r - 3.4) - .1, abs(Y - 1.5) - 1.7, .6 - abs(math.sin(math.atan2(Z, X) * 4)) * 1.6))
        if q * .7 < d:
            d = q * .7; m = 7
    q = figure(x - 3.0, y - 28.65, z - 25.6, 1.45)
    if q < d:
        d = q; m = 8
    return d, m


class Temple(Scene):
    """Day on one side, night on the other: a temple split in two above the leaves."""
    seed = 171
    m = staticmethod(m_temple)
    eye, at, fov = (-8.5, 32.2, -11), (3.6, 33.6, 30), 58
    sun, sun_col = (-.86, .24, .22), vec(1.35, .78, .34) * 3.0
    up, down = vec(.20, .27, .40) * .75, vec(.20, .20, .16) * .5
    far, steps, stride, ao, shadow_far, shadow_soft = 420, 210, .9, 2.6, 70, 10
    fog, fog_fall, fog_base = .0062, .085, 20
    fog_col, fog_sun, fog_pow = vec(.26, .33, .42), vec(1.25, .80, .45), 3
    lamps = [Lamp((14.5, 37, 23), vec(.42, .66, 1.15) * 24, .0012, False, 3), Lamp((15.5, 31.2, 26), vec(.40, .75, 1.4) * 7, .003, False, .6),
             Lamp((5.4, 31.2, 25.8), rgb('#ffa348', 7), .003, False, .6), Lamp((8.6, 29.8, 29), vec(1., .85, .8) * 5, .006, False, .5), Lamp((-17, 29, 32.5), rgb('#ffa348', 6), .004, False, .4), Lamp((34, 30, 34.5), rgb('#8fc4ff', 6), .004, False, .4)]
    sky_fog = .25
    exposure, bloom = .43, .17
    lo, hi, sat = (.92, 1.0, 1.08), (1.05, 1.0, .93), 1.04
    calm = .6

    def sky(s, rd):
        y = np.clip(rd[:, 1], 0, 1); az = np.arctan2(rd[:, 0], rd[:, 2])
        nt = smooth(-.02, .62, az)                # day to the left, night to the right
        day = mix(vec(1.45, .85, .42), vec(.62, .50, .46), smooth(0, .20, y)); day = mix(day, vec(.20, .33, .46), smooth(.12, .5, y))
        ngt = mix(vec(.22, .30, .48), vec(.05, .085, .21), smooth(0, .28, y)); ngt = mix(ngt, vec(.02, .035, .11), smooth(.2, .6, y))
        c = mix(day, ngt, nt); g = np.clip(rd @ s.sun, 0, 1); c = c + (g ** 5)[:, None] * vec(.9, .55, .22)
        a, l = clouds(rd, .5, .42, .24, (-1, .1, .4), 19.7, .09, 1.5)
        lit = mix(mix(vec(.36, .28, .30), vec(1.5, .95, .55), l), mix(vec(.035, .055, .13), vec(.17, .23, .40), l), nt)
        c = mix(c, lit, a * smooth(.02, .12, y) * .85)
        return c + (stars(rd, 62., .80) * nt * smooth(.05, .2, y) * (1 - .9 * a))[:, None] * vec(1.4, 1.7, 2.2)

    def look(s, P, N, M, T):
        n = len(P); a = fbm_a(P, .4, 5); fine = fbm_a(P, 2.2, 4); emit = np.zeros((n, 3)); alb = np.tile(vec(.05, .075, .035), (n, 1)); bump = -.3 * bump_a(P, 1.6, 3)
        q = M == 2; ba = ridge_a(P * (1, .18, 1), .9, 4); c = vec(.15, .11, .075) * (.3 + 1.6 * ba)[:, None]
        alb[q] = mix(c, vec(.08, .13, .04), smooth(.45, .62, a) * .7)[q]
        dome = P[:, 1] > TP[1] + 5.7
        q = M == 3; alb[q] = (np.where(dome[:, None], vec(.62, .36, .10), vec(.52, .43, .31)) * (.6 + .7 * a)[:, None])[q]
        q = M == 4; alb[q] = (np.where(dome[:, None], vec(.18, .245, .33), vec(.32, .36, .43)) * (.6 + .7 * a)[:, None])[q]
        # doorways glowing between the columns
        r = np.hypot(P[:, 0] - TP[0], P[:, 2] - TP[2]); an = np.arctan2(P[:, 2] - TP[2], P[:, 0] - TP[0]) * 8 / math.pi; f = np.abs(an - np.floor(an) - .5); y = P[:, 1] - TP[1]
        dr = np.isin(M, (3, 4)) & (np.abs(N[:, 1]) < .3) & (y > .7) & (y < 4.2) & (r < 5.4)
        dr &= (np.abs(np.hypot(P[:, 0] - TP[0] + 1.5 * np.where(M == 3, 1, -1), P[:, 2] - TP[2]) - 3.6) < .12) & (f < .30)
        emit[dr & (M == 3)] = rgb('#ffb04e', 2.6); emit[dr & (M == 4)] = vec(.45, 1.0, 2.2)
        q = M == 5; alb[q] = vec(.80, .50, .12); emit[q] = (vec(1.7, .85, .17) * (.55 + .5 * a)[:, None])[q]
        q = M == 6; alb[q] = vec(.6, .68, .8); emit[q] = (vec(.55, .88, 1.5) * (.55 + .5 * a)[:, None])[q]
        q = M == 7; alb[q] = (vec(.20, .13, .08) * (.5 + fine)[:, None])[q]
        alb[M == 8] = vec(.32, .06, .04)
        return dict(alb=alb, bump=bump * np.isin(M, (1, 2))[:, None], emit=emit, spec=np.where(dome & np.isin(M, (3, 4)), .5, 0.), gloss=20)

    def dabs(s):
        r = s.rng; out = []
        green = [vec(.10, .17, .04), vec(.16, .22, .05), vec(.06, .12, .045), vec(.26, .25, .06)]
        # sea of leaves
        n = 520; z = 6 + 150 * r.random(n) ** 1.3; x = r.uniform(-1, 1, n) * (14 + z * .85) + 2; y = 17.5 + 4.5 * r.random(n) + .015 * z
        y -= 5 * np.exp(-((x - 8.5) / 9) ** 2 - ((z - 24) / 9) ** 2)
        k = r.random(n) < .5
        C = np.stack([x, y, z], 1)
        near = z < 45
        out.append(foliage(r, C[near], r.uniform(2.2, 4.2, near.sum()), 380, .23, green, .8))
        out.append(foliage(r, C[~near], r.uniform(4, 8, (~near).sum()), 170, .75, green, .8))
        # crowns of the other giants
        for i, (a, b, t, w) in enumerate(TREES):
            m = 26; d = unit(r.normal(size=(m, 3)) * (1, .5, 1)); R = 8.5 if i < 2 else 11
            C = vec(a, t + ((10.6, 12.5)[i] if i < 2 else 8), b) + d * (R, R * .50, R) * r.uniform(.4, 1, (m, 1))
            out.append(foliage(r, C, r.uniform(2.2, 3.6, m), 520 if i < 2 else 250, .20 if i < 2 else .5, green, .9))
        # mist between the leaves
        n = 300; P = np.stack([r.uniform(-60, 75, n), r.uniform(16, 23, n), r.uniform(22, 110, n)], 1); nt = smooth(-5, 30, P[:, 0])
        out.append(pack(P, P * 0 + UP, r.uniform(4, 11, n), r.uniform(.7, 1.8, n), 0, 0, .10, emit=mix(vec(.95, .66, .42), vec(.20, .28, .46), nt)))
        # lanterns along the bridges
        for (ax, ay, az), (bx, by, bz), sag, col in (((.7, 28., 31.5), (-15.6, 26.3, 35.6), 2.6, (7, 3.5, 1.1)), ((16.4, 28., 32.), (32.4, 27.4, 37.4), 2.4, (1.6, 3.2, 6.5))):
            for t in (.15, .38, .62, .85):
                out.append(glow(vec(ax + (bx - ax) * t, ay + (by - ay) * t - sag * 4 * t * (1 - t) + 1.1, az + (bz - az) * t - .8), .15, .21, col, .95))
        n = 170; P = np.stack([r.uniform(-8, 24, n), r.uniform(24, 42, n), r.uniform(8, 30, n)], 1); q = P[:, 0] + 0. > 8.5 - .0 * P[:, 2]; z = .035 * r.uniform(.4, 1.5, n)
        out.append(pack(P, P * 0 + UP, z, z, 0, 0, .85, emit=np.where(q[:, None], vec(.9, 1.6, 3.), vec(3., 1.8, .6)) * r.uniform(.3, 1.2, (n, 1)), late=True))
        out.append(birds(r, (-12, 40, 40), (18, 6, 10), 9, .6, (.13, .10, .09)))
        return out


# ---------------------------------------------------------------- deep
def m_deep(x, y, z):
    c = 2.2 * math.sin(z * .055 + .3) + .10 * z          # the river bends away
    X = x - c
    R = 7.4 + 1.6 * math.sin(z * .21) + 1.2 * math.sin(z * .47 + 1)
    e = math.sqrt((X * .86) ** 2 + ((y - 1.4) * 1.12) ** 2) - R
    if e > -4.8:
        e += 4.2 * (fbm(x * .16, y * .16, z * .11, 4) - .46) + 1.5 * (ridge(x * .36, y * .28, z * .30, 3) - .4)
        d = -e * .52
    else:
        d = -e - 2.6
    m = 1
    # shingle banks
    b = abs(X) - 4.5 - 1.6 * (noise(z * .22, 3. if X > 0 else 9., 0.) - .5)
    q = (y - .55 * step01(-.4, 2.4, b) + .16 - .25 * (noise(x * .9, 0., z * .9) - .5)) * .7
    if q < d:
        d = q; m = 1
    # hanging stone
    cs = 3.1; i = math.floor(x / cs); j = math.floor(z / cs)
    if y > 2.2:
        for a in (0, 1):
            for bb in (0, 1):
                I = i + (a if x / cs - i > .5 else -a); J = j + (bb if z / cs - j > .5 else -bb)
                k = hash3(int(I), int(J), 3)
                if k > .45 and (J + .5) * cs > 11.:
                    A = x - (I + .25 + .5 * hash3(int(I), int(J), 4)) * cs; B = z - (J + .25 + .5 * hash3(int(I), int(J), 5)) * cs
                    L = 1.6 + 3.6 * k ** 5; top = 8.6; rr = math.sqrt(A * A + B * B)
                    u = clamp((top - y) / (L + 1.8), 0., 1.)
                    q = max(rr - (.75 * k) * (1 - u) ** 1.3 - .03 - .06 * math.sin(y * 5 + k * 9) * (1 - u), top - L - 1.8 - y)
                    if q < 1.5:
                        d = smin(d, q * .55, .35)
    d = min(d, 1.3)
    # old builders' arches, still holding the roof
    for i in range(3):
        zz = 14. + i * 13.; c2 = 2.2 * math.sin(zz * .055 + .3) + .10 * zz
        A, B = x - c2, z - zz
        if abs(B) < 2:
            l = math.sqrt(A * A + max(y - 2.6, 0.) ** 2) if y > 2.6 else abs(A)
            q = max(abs(l - 5.15) - .55, abs(B) - .62)
            q = min(q, box(abs(A) - 5.1, y - 2.6, B, .85, .16, .85), box(abs(A) - 5.1, y - .2, B, .9, .5, .9))
            if i == 1:
                q = max(q, -(math.sqrt((A - 2.6) ** 2 + (y - 7.) ** 2) - 1.9 - noise(x, y, z)))
            q = (q - .09 * (noise(x * 2, y * 2, z * 2) - .5)) * .8
            if q < d:
                d = q; m = 5
    # water
    q = y - .012 * (noise(x * 1.4, 0., z * 1.4) - .5)
    if q < d:
        d = q; m = 2
    # the boat, with a ferryman and a lantern on a crook
    X, Z = rot(x - 3.1, z - 8.6, -.42); Y = y + .02
    r = math.sqrt(X * X + (Y - 1) ** 2 + Z * Z)
    if r < 3.4:
        w = .56 * (1 - (X / 2.35) ** 2); rise = .10 * X * X
        h = max(math.sqrt(Z * Z + ((Y - .40 - rise * .8) * 1.15) ** 2) - max(w, .02), Y - .38 - rise)
        h = max(h, -(math.sqrt(Z * Z + ((Y - .48 - rise * .8) * 1.15) ** 2) - max(w, .02) + .07)) * .6
        h = min(h, limb(X, Y, Z, -2.1, .72, 0., -2.45, 1.75, 0., .06, .045), limb(X, Y, Z, -2.45, 1.75, 0., -2.1, 2.2, 0., .045, .035), limb(X, Y, Z, -2.1, 2.2, 0., -1.72, 2.02, 0., .035, .025))
        h = min(h, cap(X, Y, Z, 1.35, 2.75, -.42, .62, -.2, -.75, .03), box(X + .6, Y - .33, Z, .10, .03, .45))
        if h < d:
            d = h; m = 3
        q = figure(X - .85, Y - .20, Z, 1.62)
        if q < d:
            d = q; m = 4
    elif r - 3. < d:
        d = r - 3.
    return d, m


class Deep(Scene):
    """A river that has never seen the sky, and one small light going down it."""
    seed = 181
    m = staticmethod(m_deep)
    eye, at, fov = (-1.9, 2.0, -3.0), (.95, 2.6, 9), 62
    sun, sun_col = (.1, 1, .1), (0, 0, 0)
    up, down = vec(.045, .085, .085) * .55, vec(.04, .10, .095) * .6
    far, steps, stride, ao = 90, 190, .95, 1.6
    fog, fog_fall = .012, .0
    fog_col, fog_sun = vec(.035, .085, .085), vec(.035, .085, .085)
    lamps = [Lamp((1.55, 1.72, 7.75), rgb('#ffa040', 7.5), .009, True, .12), Lamp((2.6, 2.6, 7.4), rgb('#ff9a40', 1.4), .0, False, 2.),
             Lamp((5.5, 4.5, 60), vec(.35, 1.0, .85) * 300, .0026, False, 20), Lamp((4.5, 2.5, 34), vec(.22, .75, .66) * 26, .003, False, 6), Lamp((-6.2, 1.2, 15), vec(.14, .62, .50) * 1.5, .003, False, 1.)]
    exposure, bloom, contrast = .95, .15, .7
    lo, hi, sat = (.93, 1.02, 1.04), (1.05, 1.0, .92), 1.08
    calm = .45

    def sky(s, rd):
        return np.tile(vec(.30, .75, .66), (len(rd), 1))

    def look(s, P, N, M, T):
        n = len(P); st = stone(P, N, (.25, .245, .23), .5, .4, None, 1.1); alb, bump = st['alb'], st['bump']; emit = np.zeros((n, 3)); refl = np.zeros(n); rn = N.copy()
        damp = smooth(1.0, .05, P[:, 1]); alb *= (1 - .6 * damp)[:, None]
        # glowing lichen in the cracks
        g = smooth(.60, .74, fbm_a(P, .42, 5)) * smooth(.45, .7, ridge_a(P, 1.3, 3)) * (M == 1) * (P[:, 1] > .3) * (T > 9)
        emit += g[:, None] * vec(.10, .55, .42) * .55
        q = M == 2
        w = bump_a(P * (1, 1, 1.5), .95, 4) * .030; d = np.hypot(P[:, 0] - 3.1, P[:, 2] - 8.6)
        w = w + (np.sin(d * 7) * .035 * np.exp(-np.maximum(d - 1.5, 0) * .5))[:, None] * unit(P - (3.1, 0, 8.6) + 1e-3)
        rn[q] = (UP + w * (1, 0, 1))[q]; refl[q] = 1.; alb[q] = vec(.010, .028, .028); bump[q] = 0
        q = M == 5
        ang = np.arctan2(P[:, 1] - 2.6, P[:, 0] - 2.2 * np.sin(P[:, 2] * .055 + .3) - .10 * P[:, 2]) * 5.2; u = np.where(P[:, 1] > 2.6, ang, P[:, 1]); e, k = bricks(u, P[:, 2], .8, 3.)
        alb[q] *= ((.4 + .6 * e) * (.9 + .5 * k))[q][:, None]
        q = M == 3; alb[q] = (vec(.17, .105, .06) * (.5 + fbm_a(P * (1, 3, 3), 2., 3))[:, None])[q]; bump[q] = 0
        q = M == 4; alb[q] = vec(.13, .06, .045); bump[q] = 0
        return dict(alb=alb, bump=bump, refl=refl, rn=rn, emit=emit)

    def dabs(s):
        r = s.rng; out = []
        L = vec(1.55, 1.72, 7.92)
        out.append(glow(L, .105, .15, (9, 4.8, 1.5), .97)); out.append(glow(L + (0, .17, 0), .11, .035, (.04, .03, .02), .95)); out.append(glow(L - (0, .17, 0), .10, .03, (.04, .03, .02), .95))
        # drips, motes, mist on the water
        out.append(motes(r, (-5, .2, 4), (8, 6, 34), 220, .017, (.35, 1.3, 1.05)))
        out.append(motes(r, (-1, .6, 5), (5, 3.6, 10), 46, .012, (3., 1.6, .5)))
        n = 200; P = np.stack([r.uniform(-5, 9, n), r.uniform(.05, .7, n), r.uniform(12, 50, n)], 1)
        out.append(pack(P, P * 0 + UP, r.uniform(1, 3, n), r.uniform(.12, .35, n), 0, 0, .07, emit=np.tile(vec(.12, .30, .27), (n, 1))))
        # pale reeds of light at the water's edge
        n = 60; c = r.integers(0, 5, n); q = np.array([[-5.6, 9], [-5.0, 15], [6.2, 16], [7.2, 11.5], [-3.2, 23]])[c]
        P = np.stack([q[:, 0] + r.normal(0, .5, n), r.uniform(.35, .8, n), q[:, 1] + r.normal(0, .6, n)], 1); z = r.uniform(.03, .075, n)
        out.append(pack(P - (0, .15, 0), P * 0 + UP, .010, .16, 0, 0, .8, emit=np.tile(vec(.03, .12, .10), (n, 1))))
        out.append(pack(P, P * 0 + UP, z, z * .7, 0, 0, .95, emit=vec(.35, 1.7, 1.3) * r.uniform(.4, 1.2, (n, 1))))
        return out


# ================================================================ running it
VIEWS = dict(whisper=Whisper, camp=Camp, rookery=Rookery, smithy=Smithy, quarry=Quarry, windmill=Windmill, temple=Temple, deep=Deep)


def draw(name, out, wide):
    t = time.time()
    cls = VIEWS[name]
    cls.m = staticmethod(world(cls.m))      # only the world we need gets compiled
    img = cls(wide, wide // 2).render()
    px = (img * 255 + .5).astype(np.uint8)[..., ::-1]
    path = os.path.join(out, f'view-{name}.jpg')
    for q in range(94, 40, -2):             # best quality that fits the budget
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
    a.add_argument('--wide', type=int, default=1536, help='working width in pixels, a multiple of 256')
    a = a.parse_args()
    wide = 768 if a.draft else a.wide
    names = a.only.split(',') if a.only else list(VIEWS)
    bad = [n for n in names if n not in VIEWS]
    if bad:
        sys.exit(f'Unknown: {", ".join(bad)}. Names: {", ".join(VIEWS)}')
    os.makedirs(a.out, exist_ok=True)
    if len(names) == 1:
        return draw(names[0], a.out, wide)
    # one process per picture, one core each
    todo, live, bad = list(names), [], 0
    env = dict(os.environ, NUMBA_NUM_THREADS='1', OMP_NUM_THREADS='1', OPENBLAS_NUM_THREADS='1')
    while todo or live:
        while todo and len(live) < (os.cpu_count() or 4):
            cmd = [sys.executable, os.path.abspath(__file__), '--only', todo.pop(0), '--out', a.out, '--wide', str(wide)]
            live.append(subprocess.Popen(cmd, env=env))
        time.sleep(.1)
        bad += sum(p.poll() not in (None, 0) for p in live)
        live = [p for p in live if p.poll() is None]
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Generator for the CROCODILE character sheets (Hazbot family).

Run:  python3 build.py      (writes the SVGs next to this file, then renders
                             PNGs with rsvg-convert at 2x)

All geometry is authored in the shared 200x300 body-plan units of ../STYLE.md
(ground y=285, centre x=100) and then scaled uniformly by S about the ground
point (100,285).  Axes used in comments: x = character's lateral axis as seen
from the front (character's LEFT is +x, i.e. screen right in the front view),
y = down, z = forward.  Projections:
    front  sx = x            side (facing left)  sx = 100 - z
    back   sx = 200 - x      three-quarter       sx = 100 + (x-100)*.707 - z*.707
"""
import math, os, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
S = 0.90                      # crocodile scale factor on the shared plan
OUT = '#070D28'
W = 5 / S                     # outline: 5 units AFTER scaling
GREEN = ('#B6F2A0', '#2FBF4A', '#14803A')
DARK = '#14803A'
BELLY = ('#FFF3A6', '#FFF3A6', '#E0CF78')   # shadow tone derived, see NOTES
WHITE = ('#FFFFFF', '#FFFFFF', '#D6E8E8')
FRAME = ('#2BB3EF', '#2BB3EF', '#007EC4')
SCREEN, SCREEN_BAND = '#96F1FF', '#3ACDDD'
C45 = math.sqrt(0.5)

SIL = False
_n = [0]


def uid():
    _n[0] += 1
    return _n[0]


# ---------- path primitives -------------------------------------------------
def f(v):
    return ('%.2f' % v).rstrip('0').rstrip('.')


def rr(x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    return (f'M{f(x+r)},{f(y)} H{f(x+w-r)} A{f(r)},{f(r)} 0 0 1 {f(x+w)},{f(y+r)} '
            f'V{f(y+h-r)} A{f(r)},{f(r)} 0 0 1 {f(x+w-r)},{f(y+h)} H{f(x+r)} '
            f'A{f(r)},{f(r)} 0 0 1 {f(x)},{f(y+h-r)} V{f(y+r)} '
            f'A{f(r)},{f(r)} 0 0 1 {f(x+r)},{f(y)} Z')


def ell(cx, cy, rx, ry=None):
    ry = rx if ry is None else ry
    return (f'M{f(cx-rx)},{f(cy)} A{f(rx)},{f(ry)} 0 1 0 {f(cx+rx)},{f(cy)} '
            f'A{f(rx)},{f(ry)} 0 1 0 {f(cx-rx)},{f(cy)} Z')


def poly(pts):
    return 'M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in pts) + ' Z'


def cap(p1, p2, w1, w2=None):
    """Capsule (optionally tapered) from p1 to p2, as a polygon."""
    w2 = w1 if w2 is None else w2
    a = math.atan2(p2[1] - p1[1], p2[0] - p1[0])
    pts = []
    for i in range(13):
        t = a + math.pi / 2 + math.pi * i / 12
        pts.append((p1[0] + w1 / 2 * math.cos(t), p1[1] + w1 / 2 * math.sin(t)))
    for i in range(13):
        t = a - math.pi / 2 + math.pi * i / 12
        pts.append((p2[0] + w2 / 2 * math.cos(t), p2[1] + w2 / 2 * math.sin(t)))
    return poly(pts)


# ---------- paint -----------------------------------------------------------
def stroke(d, sw=None):
    sw = W if sw is None else sw
    c = '#000' if SIL else OUT
    return (f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{f(sw)}" '
            f'stroke-linejoin="round" stroke-linecap="round"/>')


def sh(d, pal, s=(0, -5), l=(3, 5)):
    """Three-tone shape: light crescent up-left, base, shadow crescent below."""
    if SIL:
        return f'<path d="{d}" fill="#000"/>' + stroke(d)
    n = uid()
    light, base, shadow = pal
    return (f'<clipPath id="a{n}"><path d="{d}"/></clipPath>'
            f'<clipPath id="b{n}"><path d="{d}" transform="translate({s[0]},{s[1]})"/></clipPath>'
            f'<clipPath id="c{n}"><path d="{d}" transform="translate({l[0]},{l[1]})"/></clipPath>'
            f'<g clip-path="url(#a{n})"><path d="{d}" fill="{shadow}"/>'
            f'<g clip-path="url(#b{n})"><path d="{d}" fill="{light}"/>'
            f'<g clip-path="url(#c{n})"><path d="{d}" fill="{base}"/></g></g></g>'
            + stroke(d))


def flat(d, fill, outline=True):
    if SIL:
        return f'<path d="{d}" fill="#000"/>' + (stroke(d) if outline else '')
    return f'<path d="{d}" fill="{fill}"/>' + (stroke(d) if outline else '')


def ink(d, sw=4.4, fill=False):
    """Screen-face ink (eyes, brows, mouth): black, like Hazbot's."""
    if fill:
        return f'<path d="{d}" fill="#000"/>'
    return (f'<path d="{d}" fill="none" stroke="#000" stroke-width="{f(sw)}" '
            f'stroke-linecap="round" stroke-linejoin="round"/>')


def seam(d):
    """Panel seam: same heavy outline weight, drawn inside a shape."""
    return stroke(d)


def group(name, body, view):
    return f'<g id="{view}-{name}" class="{name}">{body}</g>'


# ---------- shared small parts ----------------------------------------------
def plate(cx, cy, w, h, ang=0):
    """One back plate (scute): rounded triangle, apex pointing 'up' rotated by ang deg."""
    a = math.radians(ang)
    def R(px, py):
        return (cx + px * math.cos(a) - py * math.sin(a), cy + px * math.sin(a) + py * math.cos(a))
    return flat(poly([R(-w / 2, 0), R(0, -h), R(w / 2, 0)]), DARK)


def teeth(x0, x1, y, n, h=12, tuck=4):
    w = (x1 - x0) / n
    out = ''
    for i in range(n):
        a = x0 + i * w
        out += flat(poly([(a + 1.5, y - tuck), (a + w - 1.5, y - tuck), (a + w / 2, y + h)]), '#FFFFFF')
    return out


def lamp_lens(cx, cy, rx, ry=None):
    ry = rx if ry is None else ry
    if SIL:
        return flat(ell(cx, cy, rx, ry), '#000')
    return (flat(ell(cx, cy, rx, ry), '#D6E8E8')
            + f'<path d="{ell(cx - rx*0.14, cy - ry*0.16, rx*0.62, ry*0.62)}" fill="#fff"/>')


def lamp_bump(cx, hw=13, lens=True, lens_dx=0, lens_rx=6):
    """Eye-ridge lamp housing: low dome with a heavy lid; the lamp shows as a half-moon."""
    dome = f'M{f(cx-hw)},44 C{f(cx-hw)},14 {f(cx+hw)},14 {f(cx+hw)},44 Z'
    o = sh(dome, GREEN, s=(0, 0), l=(2, 3))
    if lens and not SIL:
        n = uid()
        o += (f'<clipPath id="lz{n}"><rect x="{f(cx-20)}" y="31" width="40" height="20"/></clipPath>'
              f'<g clip-path="url(#lz{n})">' + lamp_lens(cx + lens_dx, 33, lens_rx, 6.5) + '</g>'
              + stroke(f'M{f(cx+lens_dx-lens_rx)},31.5 H{f(cx+lens_dx+lens_rx)}'))
    return o


def lamp_dome(cx, cy=31, rx=9.5, ry=9.5):
    """The family's white lamp: a dome on a short green collar."""
    return sh(rr(cx - rx - 3, cy + 1, 2 * rx + 6, 9, 4), GREEN, s=(0, -3), l=(0, 0)) + lamp_lens(cx, cy, rx, ry)


def crest(mirror=False, k=1.0, cx0=100, dx=0):
    """Transverse row of four small scutes across the head top, two each side of the lamp."""
    o = ''
    for x, y, a in ((50, 41, -34), (73, 33, -10), (127, 33, 10), (150, 41, 34)):
        o += plate(cx0 + (x - 100) * k + dx, y, 20 * max(k, 0.8), 15, a)
    return o


def features(cx, cy, k, state):
    """Everything drawn ON the screen. cx,cy = screen centre; k = horizontal squash."""
    if SIL:
        return ''
    o = ''
    X = lambda dx: cx + dx * k
    def eye(dx, dy, r, glint=True, g2=False):
        s = ink(ell(X(dx), cy + dy, r * k, r), fill=True)
        if glint:
            s += f'<path d="{ell(X(dx) - r*0.31*k, cy + dy - r*0.34, r*0.36*k, r*0.36)}" fill="#fff"/>'
        if g2:
            s += f'<path d="{ell(X(dx) + r*0.36*k, cy + dy + r*0.36, r*0.17*k, r*0.17)}" fill="#fff"/>'
        return s
    def P(pts):   # quadratic stroke through 3 pts (start, control, end), relative to centre
        (a, b), (c, d), (e, g) = pts
        return ink(f'M{f(X(a))},{f(cy+b)} Q{f(X(c))},{f(cy+d)} {f(X(e))},{f(cy+g)}')
    if state == 'neutral':
        o += eye(-22, 1, 10.5) + eye(22, 1, 10.5)
        o += P([(-30, -14), (-23, -19), (-16, -16)]) + P([(16, -16), (23, -19), (30, -14)])
        o += P([(-7, 13), (0, 20), (7, 13)])
    elif state == 'eager':
        o += eye(-22, 2, 12, g2=True) + eye(22, 2, 12, g2=True)
        o += P([(-31, -15), (-22, -23), (-13, -17)]) + P([(13, -17), (22, -23), (31, -15)])
        d = (f'M{f(X(-9))},{f(cy+11)} L{f(X(9))},{f(cy+11)} '
             f'Q{f(X(9))},{f(cy+22)} {f(X(0))},{f(cy+22)} Q{f(X(-9))},{f(cy+22)} {f(X(-9))},{f(cy+11)} Z')
        o += ink(d, fill=True) + ink(d, sw=3)
    elif state == 'thinking':
        o += eye(-26, -2, 10) + eye(18, -2, 10)
        o += P([(-34, -16), (-27, -17), (-20, -16)]) + P([(10, -18), (18, -24), (26, -19)])
        o += P([(4, 16), (10, 14), (16, 17)])
        for i, (dx, dy, r) in enumerate([(33, 14, 2.2), (39, 6, 2.8), (41, -5, 3.4)]):
            o += ink(ell(X(dx), cy + dy, r * k, r), fill=True)
    elif state == 'surprised':
        o += eye(-22, 2, 8.5) + eye(22, 2, 8.5)
        o += P([(-30, -15), (-22, -23), (-14, -18)]) + P([(14, -18), (22, -23), (30, -15)])
        o += ink(ell(X(0), cy + 16, 4.6 * k, 5.6), fill=True)
    elif state == 'deflated':
        n = uid()
        o += (f'<clipPath id="lid{n}"><rect x="{f(cx-50)}" y="{f(cy+1)}" width="100" height="40"/></clipPath>'
              f'<g clip-path="url(#lid{n})">' + eye(-22, 4, 10, glint=False) + eye(22, 4, 10, glint=False) + '</g>')
        o += ink(f'M{f(X(-33))},{f(cy+1)} L{f(X(-11))},{f(cy+1)}') + ink(f'M{f(X(11))},{f(cy+1)} L{f(X(33))},{f(cy+1)}')
        o += P([(-31, -9), (-23, -13), (-15, -16)]) + P([(15, -16), (23, -13), (31, -9)])
        o += P([(-7, 20), (0, 14), (7, 20)])
    elif state == 'pictogram':
        fx, ax = X(-17), X(21)
        flame = (f'M{f(fx)},{f(cy-19)} C{f(fx+4)},{f(cy-11)} {f(fx+13)},{f(cy-6)} {f(fx+13)},{f(cy+6)} '
                 f'C{f(fx+13)},{f(cy+14)} {f(fx+7)},{f(cy+20)} {f(fx)},{f(cy+20)} '
                 f'C{f(fx-7)},{f(cy+20)} {f(fx-13)},{f(cy+14)} {f(fx-13)},{f(cy+6)} '
                 f'C{f(fx-13)},{f(cy+1)} {f(fx-11)},{f(cy-3)} {f(fx-8)},{f(cy-7)} '
                 f'C{f(fx-7)},{f(cy-3)} {f(fx-5)},{f(cy-1)} {f(fx-3)},{f(cy-2)} '
                 f'C{f(fx-5)},{f(cy-9)} {f(fx-3)},{f(cy-15)} {f(fx)},{f(cy-19)} Z')
        core = (f'M{f(fx)},{f(cy+4)} C{f(fx+3)},{f(cy+8)} {f(fx+5.5)},{f(cy+10)} {f(fx+5.5)},{f(cy+13)} '
                f'C{f(fx+5.5)},{f(cy+16)} {f(fx+3)},{f(cy+17.5)} {f(fx)},{f(cy+17.5)} '
                f'C{f(fx-3)},{f(cy+17.5)} {f(fx-5.5)},{f(cy+16)} {f(fx-5.5)},{f(cy+13)} '
                f'C{f(fx-5.5)},{f(cy+10)} {f(fx-2)},{f(cy+8)} {f(fx)},{f(cy+4)} Z')
        arrow = poly([(ax, cy - 19), (ax + 13, cy - 3), (ax + 5, cy - 3), (ax + 5, cy + 20),
                      (ax - 5, cy + 20), (ax - 5, cy - 3), (ax - 13, cy - 3)])
        o += ink(flame, fill=True) + f'<path d="{core}" fill="{SCREEN}"/>' + ink(arrow, fill=True)
    return o


def visor(x, y, w, h, r, state, k=1.0, sx_off=0, inset=9):
    """Frame + screen + features. sx_off shifts the screen inside the frame (3/4 view)."""
    o = sh(rr(x, y, w, h, r), FRAME, s=(0, -6), l=(0, 0))
    sx, sy, sw_, sh_ = x + inset + sx_off, y + inset, w - 2 * inset - abs(sx_off) * 0, h - 2 * inset
    d = rr(sx, sy, sw_, sh_, max(r - 7, 4))
    if SIL:
        return o
    n = uid()
    o += (f'<clipPath id="s{n}"><path d="{d}"/></clipPath><path d="{d}" fill="{SCREEN}"/>'
          f'<rect x="{f(sx)}" y="{f(sy)}" width="{f(sw_)}" height="6.5" fill="{SCREEN_BAND}" clip-path="url(#s{n})"/>'
          + stroke(d))
    o += features(sx + sw_ / 2, sy + sh_ / 2, k, state)
    return o


def hand(c, thumb, r=13):
    """Mitten: palm circle + thumb nub at offset `thumb` from the palm centre."""
    t = (c[0] + thumb[0], c[1] + thumb[1])
    return sh(ell(t[0], t[1], 6.5), GREEN, s=(0, -2), l=(0, 0)) + sh(ell(c[0], c[1], r), GREEN, s=(0, -4), l=(2, 3))


def limb(p1, p2, w, w2=None):
    return sh(cap(p1, p2, w, w2), GREEN, s=(0, -4), l=(2, 3))


def foot_front(cx):
    d = rr(cx - 15, 268, 30, 17, 8)
    return sh(d, GREEN, s=(0, -4), l=(2, 3))


def ik(a, t, l1=30, l2=30, sign=1):
    dx, dy = t[0] - a[0], t[1] - a[1]
    dist = min(math.hypot(dx, dy), l1 + l2 - 0.01)
    u = (dx / math.hypot(dx, dy), dy / math.hypot(dx, dy))
    m = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist)
    hgt = math.sqrt(max(l1 * l1 - m * m, 0))
    return (a[0] + u[0] * m - sign * u[1] * hgt, a[1] + u[1] * m + sign * u[0] * hgt)


# 3-D tail centreline (x, y, z, radius); the tail swings toward the character's LEFT
TAIL = [(100, 238, -54, 26), (110, 254, -80, 21), (138, 260, -98, 16), (168, 250, -106, 12)]
TAIL_TIP = (192, 218, -108)


HEAD_PARTS = ('plates_head', 'plates_crest', 'head', 'lamp', 'face', 'jaw', 'snout')
ARM_PARTS = ('arm_upper_L', 'arm_lower_L', 'hand_L', 'arm_upper_R', 'arm_lower_R', 'hand_R')
# Forward hunch (3-D): torso pitched 10 deg forward about the hips, so the shoulders
# move 10 forward / 1 down and the head 13 forward / 3 down.
HUNCH_Z, HUNCH_Y, HUNCH_DEG = 13, 3, 10


def xf(P, names, tr):
    return [(n, f'<g transform="{tr}">{b}</g>') if n in names and b else (n, b) for n, b in P]


# ---------- HEAD, front (also used by expressions and the sign pose) --------
def head_front(state='neutral'):
    P = []
    P.append(('plates_head', plate(100, 34, 24, 19)))
    P.append(('plates_crest', crest()))
    P.append(('head', sh(rr(32, 30, 136, 110, 44), GREEN, s=(0, -7), l=(4, 6))))
    P.append(('lamp', lamp_dome(100)))
    P.append(('face', visor(40, 46, 120, 68, 24, state)))
    P.append(('jaw', sh(rr(50, 130, 100, 30, 14), BELLY, s=(0, -6), l=(0, 0))))
    sn = teeth(21, 179, 140, 10)
    sn += sh(rr(18, 110, 164, 32, 16), GREEN, s=(0, -6), l=(3, 5))
    sn += flat(ell(86, 111, 7, 5.5), DARK) + flat(ell(114, 111, 7, 5.5), DARK)
    P.append(('snout', sn))
    return P


# ---------- FRONT view ------------------------------------------------------
def view_front(state='neutral', arms=None, tail=None, extra_mid=None):
    P = []
    tl = tail or (TAIL, TAIL_TIP)
    segs, tip = tl
    # tail, farthest first
    x4, y4, _, r4 = segs[3]
    tipd = poly([(x4 - 2, y4 - r4 + 1), (tip[0] + 6, tip[1] - 2), (x4 + 2, y4 + r4 - 1)])
    P.append(('tail_5', sh(tipd, GREEN, s=(0, -3), l=(0, 0))))
    for i in (3, 2, 1, 0):
        x, y, _, r = segs[i]
        P.append((f'tail_{i+1}', plate(x, y - r + 3, r * 0.9, r * 0.6) + sh(ell(x, y, r), GREEN, s=(0, -4), l=(2, 3))))
    a = arms or {
        'R': ((58, 174), (47, 202), (43, 231), (42, 241), (7, -6)),
        'L': ((142, 174), (153, 202), (157, 231), (158, 241), (-7, -6)),
    }
    for sd, hipx, kx, ax in (('R', 82, 77, 75), ('L', 118, 123, 125)):
        P.append((f'leg_upper_{sd}', limb((hipx, 235), (kx, 256), 24)))
        P.append((f'leg_lower_{sd}', limb((kx, 256), (ax, 273), 21)))
        P.append((f'foot_{sd}', foot_front(ax - 1 if sd == 'R' else ax + 1)))
    pre, post, hands = [], [], []
    for sd in ('R', 'L'):
        s_, e_, w_, h_, th = a[sd]
        tgt = post if arms else pre
        tgt.append((f'arm_upper_{sd}', limb(s_, e_, 21)))
        tgt.append((f'arm_lower_{sd}', limb(e_, w_, 20)))
        (hands if arms else pre).append((f'hand_{sd}', hand(h_, th)))
    P += pre
    torso = sh(rr(55, 158, 90, 79, 30), GREEN, s=(0, -7), l=(4, 6))
    torso += sh(rr(81, 170, 38, 52, 10), BELLY, s=(0, -5), l=(0, 0)) + seam('M81,190 H119') + seam('M81,206 H119')
    torso += flat(ell(68, 190, 6.5), '#00EF00') + flat(ell(132, 190, 6.5), '#EDE600')
    P.append(('torso', torso))
    P += post
    if extra_mid:
        P += extra_mid
    P += hands
    P += xf(head_front(state), HEAD_PARTS, f'translate(0,{HUNCH_Y})')
    return P


# ---------- BACK view (sx = 200 - x) ----------------------------------------
def view_back():
    P = []
    for sd, hipx, kx, ax in (('L', 82, 77, 75), ('R', 118, 123, 125)):
        P.append((f'leg_upper_{sd}', limb((hipx, 235), (kx, 256), 24)))
        P.append((f'leg_lower_{sd}', limb((kx, 256), (ax, 273), 21)))
        P.append((f'foot_{sd}', foot_front(ax - 1 if sd == 'L' else ax + 1)))
    for sd, pts in (('L', ((58, 174), (47, 202), (43, 231), (42, 241), (7, -6))),
                    ('R', ((142, 174), (153, 202), (157, 231), (158, 241), (-7, -6)))):
        s_, e_, w_, h_, th = pts
        P.append((f'arm_upper_{sd}', limb(s_, e_, 21)))
        P.append((f'arm_lower_{sd}', limb(e_, w_, 20)))
        P.append((f'hand_{sd}', sh(ell(h_[0], h_[1], 13), GREEN, s=(0, -4), l=(2, 3))))
    # head hardware seen from behind: jaw and snout ends peek past the cranium
    P.append(('jaw', sh(rr(50, 130, 100, 30, 14), BELLY, s=(0, -6), l=(0, 0))))
    P.append(('snout', teeth(21, 179, 140, 10) + sh(rr(18, 110, 164, 32, 16), GREEN, s=(0, -6), l=(3, 5))))
    torso = sh(rr(55, 158, 90, 79, 30), GREEN, s=(0, -7), l=(4, 6))
    P.append(('torso', torso))
    P.append(('plates_back', plate(100, 186, 24, 17) + plate(100, 210, 24, 17)))
    P.append(('face', ''))
    P.append(('lamp', lamp_dome(100)))
    P.append(('plates_crest', crest()))
    P.append(('head', sh(rr(32, 30, 136, 110, 44), GREEN, s=(0, -7), l=(4, 6))))
    P.append(('plates_head', plate(100, 34, 26, 22) + plate(100, 66, 26, 20) + plate(100, 95, 26, 20) + plate(100, 124, 26, 20)))
    # tail comes toward the viewer: root first, tip last
    for i in (0, 1, 2, 3):
        x, y, _, r = TAIL[i]
        x = 200 - x
        P.append((f'tail_{i+1}', plate(x, y - r + 4, r * 0.9, r * 0.6) + sh(ell(x, y, r), GREEN, s=(0, -4), l=(2, 3))))
    x4, y4, _, r4 = TAIL[3]
    x4 = 200 - x4
    tx = 200 - TAIL_TIP[0]
    P = xf(P, HEAD_PARTS, f'translate(0,{HUNCH_Y})')
    P.insert(len(P) - 1, ('tail_5', sh(poly([(x4 + 2, y4 - r4 + 1), (tx - 6, TAIL_TIP[1] - 2), (x4 - 2, y4 + r4 - 1)]), GREEN, s=(0, -3), l=(0, 0))))
    return P


# ---------- SIDE view, facing left (sx = 100 - z) ---------------------------
def view_side():
    P = []
    # far (right) limbs, same pose as near ones, drawn complete behind the body
    def arm(sd):
        return [(f'arm_upper_{sd}', limb((100, 174), (97, 203), 21)),
                (f'arm_lower_{sd}', limb((97, 203), (90, 231), 20)),
                (f'hand_{sd}', hand((88, 241), (-9, 3)))]
    def leg(sd):
        foot = sh(rr(70, 268, 42, 17, 8), GREEN, s=(0, -4), l=(2, 3))
        return [(f'leg_upper_{sd}', limb((100, 235), (98, 256), 24)),
                (f'leg_lower_{sd}', limb((98, 256), (100, 273), 21)),
                (f'foot_{sd}', foot)]
    P += arm('R') + leg('R')
    # tail
    tx = 100 - TAIL_TIP[2] + 10
    x4, y4, r4 = 100 - TAIL[3][2], TAIL[3][1], TAIL[3][3]
    P.append(('tail_5', sh(poly([(x4 - 2, y4 - r4 + 1), (tx + 8, TAIL_TIP[1] - 2), (x4 + 2, y4 + r4 - 1)]), GREEN, s=(0, -3), l=(0, 0))))
    for i in (3, 2, 1, 0):
        _, y, z, r = TAIL[i]
        x = 100 - z
        P.append((f'tail_{i+1}', plate(x + r * 0.35, y - r * 0.82, r * 0.95, r * 0.7, 28) + sh(ell(x, y, r * 1.08, r), GREEN, s=(0, -4), l=(2, 3))))
    P += leg('L')
    P.append(('plates_back', plate(134, 186, 22, 13, 90) + plate(133, 210, 22, 13, 90)))
    torso = sh(rr(64, 158, 72, 79, 30), GREEN, s=(0, -7), l=(4, 6))
    torso_b = ''
    torso_l = flat(ell(74, 190, 4.5, 6.5), '#EDE600')
    P.append(('torso', torso_b + torso + torso_l))
    P += arm('L')
    # head
    P.append(('plates_head', plate(100, 33, 24, 16) + plate(122, 36, 24, 16, 20) + plate(134, 66, 24, 14, 90) + plate(134, 95, 24, 14, 90)))
    jaw = ('M74,132 L0,134 C-8,134 -10,140 -7,147 C-2,156 24,160 50,160 C64,160 74,156 76,148 Z')
    P.append(('jaw', sh(jaw, BELLY, s=(0, -6), l=(0, 0))))
    P.append(('head', sh(rr(52, 30, 84, 110, 40), GREEN, s=(0, -7), l=(4, 6))))
    snout = ('M76,106 L18,117 C12,117 8,109 -3,109 C-13,109 -20,115 -20,126 C-20,136 -13,142 -4,142 L76,142 Z')
    sn = teeth(-13, 65, 140, 6) + sh(snout, GREEN, s=(0, -6), l=(3, 5)) + flat(ell(-4, 109, 6, 4.5), DARK)
    P.append(('plates_crest', plate(80, 35, 20, 15, 6)))
    P.append(('lamp', lamp_dome(68)))
    P.append(('face', sh(rr(43, 46, 17, 68, 8), FRAME, s=(0, -6), l=(0, 0))))
    P.append(('snout', sn))
    P = xf(P, HEAD_PARTS, f'translate({-HUNCH_Z},{HUNCH_Y})')
    P = xf(P, ('torso', 'plates_back'), f'rotate({-HUNCH_DEG} 100 235)')
    P = xf(P, ARM_PARTS, 'translate(-10,1)')
    return P


# ---------- THREE-QUARTER view, front-left ----------------------------------
def q(x, z):
    return 100 + (x - 100) * C45 - z * C45


def view_tq():
    P = []
    # tail (far), tip first
    pts = [(q(x, z), y, r) for x, y, z, r in TAIL]
    tx = q(TAIL_TIP[0], TAIL_TIP[2])
    x4, y4, r4 = pts[3]
    P.append(('tail_5', sh(poly([(x4 - 2, y4 - r4 + 1), (tx + 4, TAIL_TIP[1] - 2), (x4 + 2, y4 + r4 - 1)]), GREEN, s=(0, -3), l=(0, 0))))
    for i in (3, 2, 1, 0):
        x, y, r = pts[i]
        P.append((f'tail_{i+1}', plate(x + r * 0.2, y - r * 0.85, r * 0.95, r * 0.68, 16) + sh(ell(x, y, r * 1.05, r), GREEN, s=(0, -4), l=(2, 3))))
    # far (right) arm
    P.append(('arm_upper_R', limb((q(58, 0), 174), (q(47, 2), 202), 21)))
    P.append(('arm_lower_R', limb((q(47, 2), 202), (q(43, 6), 231), 20)))
    P.append(('hand_R', hand((q(42, 8), 241), (-7, -4))))
    for sd, hipx, kx, ax in (('R', 82, 77, 75), ('L', 118, 123, 125)):
        P.append((f'leg_upper_{sd}', limb((q(hipx, 0), 235), (q(kx, 2), 256), 24)))
        P.append((f'leg_lower_{sd}', limb((q(kx, 2), 256), (q(ax, 0), 273), 21)))
        fx = q(ax, 8)
        P.append((f'foot_{sd}', sh(rr(fx - 22, 268, 40, 17, 8), GREEN, s=(0, -4), l=(2, 3))))
    torso = sh(rr(58, 158, 84, 79, 30), GREEN, s=(0, -7), l=(4, 6))
    torso += sh(rr(63, 170, 30, 52, 9), BELLY, s=(0, -5), l=(0, 0)) + seam('M63,190 H93') + seam('M63,206 H93')
    torso += flat(ell(104, 190, 5.5, 6.5), '#EDE600')
    P.append(('torso', torso))
    P.append(('arm_upper_L', limb((q(142, 0), 174), (q(153, 2), 202), 21)))
    P.append(('arm_lower_L', limb((q(153, 2), 202), (q(157, 6), 231), 20)))
    P.append(('hand_L', hand((q(158, 8), 241), (-9, -2))))
    # head
    P.append(('plates_head', plate(q(100, 0) + 2, 34, 24, 20) + plate(q(100, -26) + 2, 36, 24, 18, 12)))
    P.append(('plates_crest', crest(k=0.72, cx0=q(100, 22))))
    P.append(('head', sh(rr(24, 30, 144, 110, 44), GREEN, s=(0, -7), l=(4, 6))))
    P.append(('lamp', lamp_dome(q(100, 30), rx=8.5)))
    P.append(('face', visor(15, 46, 94, 68, 22, 'neutral', k=0.72, inset=9)))
    jaw = sh(rr(30, 130, 70, 30, 14), BELLY, s=(0, -6), l=(0, 0)) + sh(rr(-10, 130, 72, 30, 14), BELLY, s=(0, -6), l=(0, 0))
    P.append(('jaw', jaw))
    sn = teeth(-21, 119, 140, 9)
    sn += sh(rr(30, 110, 92, 32, 16), GREEN, s=(0, -6), l=(0, 0))
    sn += sh(rr(-24, 110, 84, 32, 16), GREEN, s=(0, -6), l=(3, 5))
    sn += flat(ell(7, 111, 6, 5.5), DARK) + flat(ell(28, 111, 6, 5.5), DARK)
    P.append(('snout', sn))
    P = xf(P, HEAD_PARTS, f'translate({f(-HUNCH_Z * C45)},{HUNCH_Y})')
    P = xf(P, ARM_PARTS, f'translate({f(-10 * C45)},1)')
    return P


# ---------- assembly --------------------------------------------------------
def render_view(name, parts, ox, oy, s=S):
    body = ''.join(group(n, b, name) for n, b in parts)
    return (f'<g id="view_{name}" transform="translate({ox},{oy})">'
            f'<g transform="translate(100,285) scale({s}) translate(-100,-285)">{body}</g></g>')


def label(x, y, t, size=13, bold=False):
    return (f'<text x="{x}" y="{y}" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" '
            f'font-size="{size}" {"font-weight=\'700\' " if bold else ""}fill="#5b6f7a">{t}</text>')


def svg(w, h, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
            f'<rect width="{w}" height="{h}" fill="#F4F6F7"/>{body}</svg>')


PITCH, M = 265, 40


def turnaround(sil=False):
    global SIL
    SIL = sil
    views = [('front', view_front(), 'FRONT'), ('threequarter', view_tq(), 'THREE-QUARTER'),
             ('side', view_side(), 'SIDE'), ('back', view_back(), 'BACK')]
    w, h = M * 2 + PITCH * 4 - 20, 350
    body = f'<path d="M{M-10},{20+285} H{w-M+10}" stroke="#C9D2D6" stroke-width="2" fill="none"/>'
    for i, (n, p, t) in enumerate(views):
        ox = M + i * PITCH + 5
        body += render_view(n, p, ox, 20)
        body += label(ox + 100, 332, t, 12, True)
    SIL = False
    return svg(w, h, body)


def expressions():
    states = ['neutral', 'eager', 'thinking', 'surprised', 'deflated', 'pictogram']
    cw, ch = 210, 200
    body = ''
    for i, st in enumerate(states):
        ox, oy = 20 + (i % 3) * cw, 14 + (i // 3) * ch
        parts = ''.join(group(n, b, 'expr_' + st) for n, b in head_front(st))
        body += f'<g id="head_{st}" transform="translate({ox+5},{oy})">{parts}</g>'
        body += label(ox + 105, oy + 182, st.upper(), 12, True)
    return svg(20 * 2 + cw * 3, 14 + ch * 2 + 6, body)


def pose_sign():
    """Owner decision 2026-11-20: ONE hand holds a long pole at the SIDE; free hand gestures.
    Left figure = standard hold.  Right (small) figure = the rare telescoping-forearm flourish.
    Pole x is 196+: the snout bar ends at x=182, so the pole clears the snout in 3-D."""
    rs, ls = (58, 174), (142, 174)
    tail = ([TAIL[0], TAIL[1], (138, 262, -98, 16), (163, 260, -106, 12)], (182, 238, -108))

    # --- standard hold
    lh, rh = (197, 196), (5, 160)
    arms = {'R': (rs, ik(rs, rh, sign=-1), rh, rh, (5, -9)),
            'L': (ls, ik(ls, lh, sign=-1), lh, lh, (-4, -9))}
    pole = [('sign_pole', flat(rr(192, -14, 10, 262, 5), '#D6E8E8'))]
    A = view_front('eager', arms=arms, tail=tail, extra_mid=pole)
    A.append(('sign_board', sh(rr(132, -110, 130, 98, 14), WHITE, s=(0, -7), l=(0, 0))))

    # --- flourish: forearm telescopes, sign thrust high
    el, wr, lh2 = (165, 155), (199, 70), (201, 60)
    rh2 = (7, 150)
    arms2 = {'R': (rs, ik(rs, rh2, sign=-1), rh2, rh2, (5, -9)),
             'L': (ls, el, el, lh2, (-4, -9))}
    pole2 = [('sign_pole', flat(rr(196, -112, 10, 210, 5), '#D6E8E8'))]
    B = view_front('eager', arms=arms2, tail=tail, extra_mid=pole2)
    ux, uy = (wr[0] - el[0]) / 91.5, (wr[1] - el[1]) / 91.5
    at = lambda t: (el[0] + ux * t, el[1] + uy * t)
    tele = (flat(cap(at(20), wr, 10), '#D6E8E8')                       # inner rod
            + sh(cap(at(14), at(60), 15), WHITE, s=(0, 0), l=(0, 0))    # middle stage
            + limb(el, at(30), 20))                                    # the normal forearm sleeve
    B = [(n, tele) if n == 'arm_lower_L' else (n, b) for n, b in B]
    B.append(('sign_board', sh(rr(136, -210, 130, 98, 14), WHITE, s=(0, -7), l=(0, 0))))

    w, h = 600, 440
    gy = 110 + 285
    body = f'<path d="M30,{gy} H{w-30}" stroke="#C9D2D6" stroke-width="2" fill="none"/>'
    body += render_view('sign', A, 60, 110)
    body += render_view('flourish', B, 370, 110, s=0.6)
    body += label(170, gy + 26, 'STANDARD HOLD', 12, True)
    body += label(480, gy + 26, 'FLOURISH: FOREARM TELESCOPES', 12, True)
    return svg(w, h, body)


def write(name, s, zoom=2):
    p = os.path.join(HERE, name)
    with open(p, 'w') as fh:
        fh.write(s)
    return p


def png(src, dst, zoom=2):
    subprocess.run(['rsvg-convert', '-z', str(zoom), os.path.join(HERE, src), '-o', os.path.join(HERE, dst)], check=True)


if __name__ == '__main__':
    write('turnaround.svg', turnaround())
    png('turnaround.svg', 'turnaround.png')
    tmp = write('.silhouette.svg', turnaround(sil=True))
    png('.silhouette.svg', 'silhouette.png')
    os.remove(tmp)
    write('expressions.svg', expressions())
    png('expressions.svg', 'expressions.png')
    write('pose-holding-sign.svg', pose_sign())
    png('pose-holding-sign.svg', 'pose-holding-sign.png')
    print('ok')

#!/usr/bin/env python3
"""Hedgehog robot — generator for every sheet in this folder.

Run:  python3 build.py          (writes the SVGs, renders PNGs with rsvg-convert)
All geometry is in the shared body plan's 200x300 units (STYLE.md); each view
is wrapped in one uniform scale S about the ground point (100,285).
"""
import math, os, re, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
S = 0.80                 # hedgehog scale factor on the shared plan
SW = 5 / S               # local stroke so the rendered outline is 5 plan units
OUT = '#070D28'
SHELL = ('#FFD9A8', '#F39A3C', '#B5601A')
CREAM = ('#FFF1DC', '#FFD9A8', '#E8B272')
QUILL = ('#F3C58C', '#7A4A22', '#55300F')
VISOR = ('#7FD4F7', '#2BB3EF', '#007EC4')
WHITE = ('#FFFFFF', '#FFFFFF', '#D6E8E8')
BG = '#F4F6F7'

_n = [0]
def uid():
    _n[0] += 1
    return 'k%d' % _n[0]      # never hex-like: blacken() must not touch url(#id)

def n(x):
    return ('%.1f' % x).rstrip('0').rstrip('.')

def pt(p):
    return '%s,%s' % (n(p[0]), n(p[1]))

# ---------------------------------------------------------------- path makers
def rr(x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    return ('M%s,%s H%s A%s,%s 0 0 1 %s,%s V%s A%s,%s 0 0 1 %s,%s H%s A%s,%s 0 0 1 %s,%s V%s A%s,%s 0 0 1 %s,%s Z' % tuple(map(n, (
        x + r, y, x + w - r, r, r, x + w, y + r, y + h - r, r, r, x + w - r, y + h,
        x + r, r, r, x, y + h - r, y + r, r, r, x + r, y))))

def ell(cx, cy, rx, ry=None):
    ry = rx if ry is None else ry
    return 'M%s,%s A%s,%s 0 1 0 %s,%s A%s,%s 0 1 0 %s,%s Z' % tuple(map(n, (
        cx - rx, cy, rx, ry, cx + rx, cy, rx, ry, cx - rx, cy)))

def capsule(a, b, r):
    dx, dy = b[0] - a[0], b[1] - a[1]
    L = math.hypot(dx, dy) or 1
    ux, uy = dx / L, dy / L
    nx, ny = -uy, ux
    p1 = (a[0] + nx * r, a[1] + ny * r); p2 = (b[0] + nx * r, b[1] + ny * r)
    p3 = (b[0] - nx * r, b[1] - ny * r); p4 = (a[0] - nx * r, a[1] - ny * r)
    return 'M%s L%s A%s,%s 0 0 0 %s L%s A%s,%s 0 0 0 %s Z' % (
        pt(p1), pt(p2), n(r), n(r), pt(p3), pt(p4), n(r), n(r), pt(p1))

def pol(c, r, deg):
    """Point at radius r from c; deg clockwise from straight up."""
    a = math.radians(deg)
    return (c[0] + r * math.sin(a), c[1] - r * math.cos(a))

def limb(p, deg, L):
    """Point L away from p; deg from straight down, positive = toward -x."""
    a = math.radians(deg)
    return (p[0] - L * math.sin(a), p[1] + L * math.cos(a))

def ik(s, w, l1, l2, bend=1):
    dx, dy = w[0] - s[0], w[1] - s[1]
    d = min(math.hypot(dx, dy), l1 + l2 - 0.01)
    a = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    h = math.sqrt(max(l1 * l1 - a * a, 0))
    ux, uy = dx / math.hypot(dx, dy), dy / math.hypot(dx, dy)
    return (s[0] + ux * a - uy * h * bend, s[1] + uy * a + ux * h * bend)

# ---------------------------------------------------------------- paint
def toned(d, pal, dx=0, dy=-7, hl=None, sw=None, inner=''):
    """Flat three-tone part: shadow band (offset base), optional light stroke, heavy outline."""
    sw = SW if sw is None else sw
    i = uid()
    s = '<path d="%s" fill="%s"/>' % (d, pal[2])
    s += '<clipPath id="%s"><path d="%s"/></clipPath><g clip-path="url(#%s)">' % (i, d, i)
    s += '<path d="%s" transform="translate(%s,%s)" fill="%s"/>' % (d, n(dx), n(dy), pal[1])
    if hl:
        s += '<path d="%s" fill="none" stroke="%s" stroke-width="%s" stroke-linecap="round"/>' % (hl, pal[0], n(SW * 0.9))
    s += inner + '</g>'
    s += '<path d="%s" fill="none" stroke="%s" stroke-width="%s" stroke-linejoin="round"/>' % (d, OUT, n(sw))
    return s

def flat(d, fill, sw=None):
    sw = SW if sw is None else sw
    return '<path d="%s" fill="%s" stroke="%s" stroke-width="%s" stroke-linejoin="round"/>' % (d, fill, OUT, n(sw))

def clipped(d, inner):
    i = uid()
    return '<clipPath id="%s"><path d="%s"/></clipPath><g clip-path="url(#%s)">%s</g>' % (i, d, i, inner)

def line(d, col=OUT, sw=None):
    sw = SW if sw is None else sw
    return '<path d="%s" fill="none" stroke="%s" stroke-width="%s" stroke-linecap="round" stroke-linejoin="round"/>' % (d, col, n(sw))

def g(view, name, body, extra=''):
    return '<g id="%s-%s" class="%s"%s>%s</g>\n' % (view, name, name, extra, body)

def rot(body, deg, piv):
    if not deg:
        return body
    return '<g transform="rotate(%s %s %s)">%s</g>' % (n(deg), n(piv[0]), n(piv[1]), body)

def shift(body, dx, dy):
    if not dx and not dy:
        return body
    return '<g transform="translate(%s,%s)">%s</g>' % (n(dx), n(dy), body)

# ---------------------------------------------------------------- quill plate
FLARE = [0.0]   # 0 = rest. +1 = flared (longer, lifted), -1 = flat. Used by pose sheets.

def spike(base, tip, w, depth=14, tr=11):
    """One chunky quill plate: leaf shape rooted at `base` (its pivot), point at `tip`."""
    bx, by = base
    fl = FLARE[0]
    tx, ty = bx + (tip[0] - bx) * (1 + 0.22 * fl), by + (tip[1] - by) * (1 + 0.22 * fl)
    L = math.hypot(tx - bx, ty - by) or 1
    ux, uy = (tx - bx) / L, (ty - by) / L
    nx, ny = -uy, ux
    if ny < -1e-6 or (abs(ny) <= 1e-6 and nx < 0):
        nx, ny = -nx, -ny                      # n points to the shaded (lower) side
    bl = (bx - nx * w, by - ny * w); br = (bx + nx * w, by + ny * w)
    bu = w * 0.30
    c1 = ((bl[0] + tx) / 2 - nx * bu, (bl[1] + ty) / 2 - ny * bu)
    c2 = ((br[0] + tx) / 2 + nx * bu, (br[1] + ty) / 2 + ny * bu)
    k = depth * 1.33
    d = 'M%s Q%s %s Q%s %s C%s %s %s Z' % (
        pt(bl), pt(c1), pt((tx, ty)), pt(c2), pt(br),
        pt((br[0] - ux * k, br[1] - uy * k)), pt((bl[0] - ux * k, bl[1] - uy * k)), pt(bl))
    back = (bx - ux * depth * 2, by - uy * depth * 2)
    sh = 'M%s L%s L%s L%s Z' % (pt(back), pt((tx, ty)),
                                pt((tx + nx * 3 * w, ty + ny * 3 * w)), pt((back[0] + nx * 3 * w, back[1] + ny * 3 * w)))
    inner = '<path d="%s" fill="%s"/><circle cx="%s" cy="%s" r="%s" fill="%s"/>' % (sh, QUILL[2], n(tx), n(ty), n(tr), QUILL[0])
    return ('<g class="quill" data-pivot="%s"><path d="%s" fill="%s"/>%s'
            '<path d="%s" fill="none" stroke="%s" stroke-width="%s" stroke-linejoin="round"/></g>' % (
                pt(base), d, QUILL[1], clipped(d, inner), d, OUT, n(SW)))

def head_r(deg, a=75, b=65):
    t = math.radians(deg)
    r = 1 / math.sqrt((math.sin(t) / a) ** 2 + (math.cos(t) / b) ** 2)
    return r * (1 + 0.07 * math.sin(2 * t) ** 2)

HC = (100, 95)
# ---------------------------------------------------------------- face
def face(view, state='neutral', fx=45, fw=110, ex=(79, 121), erx=(12, 12), cx=100):
    fy, fh = 55, 86
    s = toned(rr(fx, fy, fw, fh, 28), VISOR, dy=-8,
              hl='M%s,%s q2,-12 14,-15' % (n(fx + 9), n(fy + 26)))
    sx, sy, sw_, sh_ = fx + 10, fy + 9, fw - 20, fh - 21
    scr = rr(sx, sy, sw_, sh_, 20)
    s += '<path d="%s" fill="#96F1FF"/>' % scr
    s += clipped(scr, '<rect x="%s" y="%s" width="%s" height="9" fill="#3ACDDD"/>' % (n(sx), n(sy), n(sw_)))
    s += '<path d="%s" fill="none" stroke="%s" stroke-width="%s"/>' % (scr, OUT, n(SW))
    s += screen(state, ex, erx, cx)
    return g(view, 'face', s)

def eye(x, y, rx, ry=None, hl=1.0):
    ry = ry or 12
    s = '<ellipse cx="%s" cy="%s" rx="%s" ry="%s" fill="#000"/>' % (n(x), n(y), n(rx), n(ry))
    s += '<ellipse cx="%s" cy="%s" rx="%s" ry="%s" fill="#fff"/>' % (n(x - rx * 0.33), n(y - ry * 0.36), n(rx * 0.37 * hl), n(ry * 0.37 * hl))
    return s

def nose(cx, y=111):
    return '<ellipse cx="%s" cy="%s" rx="5.5" ry="4.2" fill="#000"/>' % (n(cx), n(y))

def screen(state, ex, erx, cx):
    k = '#000'
    e0, e1 = ex
    s = ''
    if state == 'neutral':
        s += eye(e0, 98, erx[0]) + eye(e1, 98, erx[1])
        s += line('M%s,80 q7,-5 14,-2 M%s,78 q7,-3 14,2' % (n(e0 - 8), n(e1 - 6)), k, 4.6)
        s += nose(cx) + line('M%s,119 q8,8 16,0' % n(cx - 8), k, 4.6)
    elif state == 'eager':
        s += eye(e0, 97, erx[0] * 1.14, 13.8, 1.15) + eye(e1, 97, erx[1] * 1.14, 13.8, 1.15)
        for x_ in (e0, e1):
            s += '<circle cx="%s" cy="%s" r="2.2" fill="#fff"/>' % (n(x_ + 5), n(102))
        s += line('M%s,77 q7,-7 15,-3 M%s,74 q8,-4 15,3' % (n(e0 - 9), n(e1 - 6)), k, 4.6)
        s += nose(cx, 109)
        s += '<path d="M%s,116 h22 q-1,11 -11,11 q-10,0 -11,-11 z" fill="#000" stroke="#000" stroke-width="3" stroke-linejoin="round"/>' % n(cx - 11)
    elif state == 'thinking':
        s += eye(e0 + 4, 94, erx[0]) + eye(e1 + 4, 94, erx[1])
        s += line('M%s,80 h14 M%s,72 q8,-5 15,1' % (n(e0 - 6), n(e1 - 4)), k, 4.6)
        s += nose(cx) + line('M%s,120 h11' % n(cx + 1), k, 4.6)
    elif state == 'surprised':
        s += eye(e0, 98, erx[0] * 1.2, 14.4, 1.25) + eye(e1, 98, erx[1] * 1.2, 14.4, 1.25)
        s += line('M%s,76 q8,-8 16,0 M%s,76 q8,-8 16,0' % (n(e0 - 8), n(e1 - 8)), k, 4.6)
        s += nose(cx, 110)
        s += '<ellipse cx="%s" cy="121" rx="4.6" ry="5" fill="#000"/>' % n(cx)
    elif state == 'deflated':
        for x_, rx in ((e0, erx[0]), (e1, erx[1])):
            d = 'M%s,102 h%s a%s,11 0 0 1 %s,0 z' % (n(x_ - rx), n(2 * rx), n(rx), n(-2 * rx))
            s += '<path d="%s" fill="#000"/>' % d
            s += line('M%s,102 h%s' % (n(x_ - rx - 2), n(2 * rx + 4)), k, 4.6)
        s += line('M%s,88 l14,-6 M%s,82 l14,6' % (n(e0 - 9), n(e1 - 5)), k, 4.6)
        s += nose(cx, 113) + line('M%s,124 q8,-7 16,0' % n(cx - 8), k, 4.6)
    elif state == 'wind':
        c = OUT
        s += line('M%s,84 h34 q11,0 11,-8 q0,-7 -7,-7 q-6,0 -6,6' % n(cx - 34), c, 6)
        s += line('M%s,100 h56 m-12,-11 l12,11 l-12,11' % n(cx - 34), c, 6)
        s += line('M%s,116 h26 q9,0 9,7 q0,6 -6,6' % n(cx - 26), c, 6)
    return s

# ---------------------------------------------------------------- shared small parts
def lamp(view, c):
    return g(view, 'lamp', toned(ell(c[0], c[1], 10.5), WHITE, dx=-2.5, dy=-3))

def ear(view, side, c, r=17, rx=None):
    rx = rx or r
    s = toned(ell(c[0], c[1], rx, r), SHELL, dy=-4)
    s += '<ellipse cx="%s" cy="%s" rx="%s" ry="%s" fill="%s"/>' % (n(c[0]), n(c[1]), n(rx * 0.47), n(r * 0.47), SHELL[0])
    return g(view, 'ear_' + side, s)

def hand(view, side, c, thumb=None, r=14):
    s = ''
    if thumb:
        s += flat(ell(thumb[0], thumb[1], 6.5), CREAM[1])
    s += toned(ell(c[0], c[1], r), CREAM, dy=-4)
    return g(view, 'hand_' + side, s)

def seg(view, name, a, b, r, pal=SHELL):
    return g(view, name, toned(capsule(a, b, r), pal, dx=-3, dy=-2))

def foot(view, side, x, w=32, y=267, h=18):
    return g(view, 'foot_' + side, toned(rr(x, y, w, h, 9), SHELL, dy=-5))

def lights(pg, pyel, r=6):
    s = flat(ell(pg[0], pg[1], r), '#00EF00', SW * 0.8) if pg else ''
    s += flat(ell(pyel[0], pyel[1], r), '#EDE600', SW * 0.8) if pyel else ''
    return s

def band(clip_d, x, y, w, h):
    """Mantle backing plate for one quill tier, clipped to the torso shape."""
    d = rr(x, y, w, h, 12)
    return clipped(clip_d, '<path d="%s" fill="%s" stroke="%s" stroke-width="%s"/>' % (d, QUILL[1], OUT, n(SW * 2)))

AR, LU, LL = 12, 13, 12                      # limb radii
TORSO_F = rr(44, 158, 112, 88, 44)
HOOD_F = rr(15, 18, 170, 134, 70)            # quill hood plate behind / over the head (front & back)
HOODC = (100, 85)
TIERS = [((40, 170), (98, 190)), ((42, 198), (92, 222)), ((36, 222), (76, 250))]   # (base dx,y),(tip dx,y)

def hood_r(deg):
    return head_r(deg, 85, 67)

def crown_fan(c=HOODC, rf=hood_r, back=(-51, 51, -17, 17), fr=(-102, 102, -68, 68, -34, 34, 0), Lb=56, Lf=38, w=28):
    """Two rows of big plates on the hood rim: tall back row, then the row that frames the face."""
    s = ''
    for a in back:
        s += spike(pol(c, rf(a) * 0.6, a), pol(c, rf(a) + Lb, a), w)
    for a in fr:
        s += spike(pol(c, rf(a) * 0.6, a), pol(c, rf(a) + Lf, a), w)
    return s

# ================================================================ FRONT
def front(view='front', state='neutral', pose=None, head_only=False):
    o = ''
    sign = pose == 'sign'
    lift = 7 if sign else 0
    if not head_only:
        for i in (2, 1, 0):
            (bx, by), (tx, ty) = TIERS[i]
            s = spike((100 - bx, by), (100 - tx, ty), 20) + spike((100 + bx, by), (100 + tx, ty), 20)
            o += g(view, 'quills_back_%d' % (i + 1), s)
    o += g(view, 'quills_crown', crown_fan() + toned(HOOD_F, QUILL, dy=-8))
    if sign:
        o += g(view, 'sign_board', toned(rr(16, -160, 168, 118, 16), WHITE, dy=-7))
    o += ear(view, 'R', (38, 47)) + ear(view, 'L', (162, 47))
    if not head_only:
        for side, sx in (('R', -1), ('L', 1)):
            hip = (100 + 18 * sx, 235); knee = (100 + 20 * sx, 257); ank = (100 + 20 * sx, 277 + (2 if sign else 0))
            o += seg(view, 'leg_upper_' + side, hip, knee, LU)
            o += seg(view, 'leg_lower_' + side, knee, ank, LL)
            if sign:   # on tiptoe: heel lifted, foot seen end-on, toe on the ground line
                o += g(view, 'foot_' + side, toned(rr(ank[0] - 13, 266 + lift, 26, 26, 11), SHELL, dy=-5))
            else:
                o += foot(view, side, ank[0] - 16 + 2 * sx)
        inner = flat(rr(84, 178, 32, 46, 13), CREAM[1]) + line('M94,189 h12', CREAM[2], 4.5)
        inner += lights((73, 187), (127, 187), 5.8)
        o += g(view, 'torso', toned(TORSO_F, SHELL, dy=-7) + inner)
        if sign:   # pole: in front of the torso, behind the head, gripped by both mittens
            o += g(view, 'sign_pole', toned(rr(95.5, -46, 9, 290, 4.5), ('#FFF1DC', '#F3C58C', '#C99555'), dx=-2.5, dy=0))
        for side, sx in (('R', -1), ('L', 1)):
            sh = (100 + 42 * sx, 174)
            if sign:
                wr = (100 + 13 * sx, 188 if side == 'R' else 211)
                el = ik(sh, wr, 30, 30, bend=sx)
                hc = (100 + 2 * sx, wr[1]); th = None
            else:
                el = (100 + 56 * sx, 200); wr = (100 + 55 * sx, 230)
                hc = (100 + 55 * sx, 237); th = (100 + 43 * sx, 238)
            o += seg(view, 'arm_upper_' + side, sh, el, AR)
            o += seg(view, 'arm_lower_' + side, el, wr, AR)
            o += hand(view, side, hc, th)
    o += g(view, 'head', toned(rr(25, 30, 150, 130, 58), SHELL, dy=-8, hl='M37,84 C39,60 55,43 78,39'))
    o += face(view, state)
    o += lamp(view, (100, 35))
    return shift(o, 0, -lift)

# ================================================================ BACK
def back(view='back'):
    o = g(view, 'face', '<!-- not visible from behind -->') + lamp(view, (100, 35))
    o += ear(view, 'L', (38, 47)) + ear(view, 'R', (162, 47))
    for side, sx in (('L', -1), ('R', 1)):
        hip = (100 + 18 * sx, 235); knee = (100 + 20 * sx, 257); ank = (100 + 20 * sx, 277)
        o += seg(view, 'leg_upper_' + side, hip, knee, LU)
        o += seg(view, 'leg_lower_' + side, knee, ank, LL)
        o += foot(view, side, ank[0] - 14 + 2 * sx, w=28)
    o += g(view, 'torso', toned(TORSO_F, SHELL, dy=-7))
    o += g(view, 'head', toned(rr(25, 30, 150, 130, 58), SHELL, dy=-8))
    ys = [(154, 38), (188, 32), (214, 26)]
    mids = [(100, 172, 100, 214), (100, 200, 100, 240), (100, 224, 100, 258)]
    for i in (2, 1, 0):
        (bx, by), (tx, ty) = TIERS[i]
        s = band(TORSO_F, 52, ys[i][0], 96, ys[i][1])
        s += spike((100 - bx, by), (100 - tx, ty), 20) + spike((100 + bx, by), (100 + tx, ty), 20)
        m = mids[i]
        s += spike((m[0], m[1]), (m[2], m[3]), 23)
        o += g(view, 'quills_back_%d' % (i + 1), s)
    for side, sx in (('L', -1), ('R', 1)):
        sh = (100 + 42 * sx, 174); el = (100 + 56 * sx, 200); wr = (100 + 55 * sx, 230)
        o += seg(view, 'arm_upper_' + side, sh, el, AR)
        o += seg(view, 'arm_lower_' + side, el, wr, AR)
        o += hand(view, side, (100 + 55 * sx, 237))
    # crown: rim fan, hood plate over the back of the head, then two inner rows rooted on it
    s = crown_fan(back=(), fr=(-102, 102, -68, 68, -34, 34, 0)) + crown_fan(fr=())
    s += toned(HOOD_F, QUILL, dy=-8)
    # shingle rows on the hood, points up and fanning out; lower rows lap the bases of upper rows
    for by, xs in ((82, (64, 100, 136)), (112, (44, 82, 118, 156)), (140, (64, 100, 136))):
        for x in xs:
            s += spike((x, by), (x + (x - 100) * 0.30, by - 46), 23)
    o += g(view, 'quills_crown', s)
    return o

# ================================================================ SIDE (facing left; character's LEFT side toward us)
HEAD_S = rr(30, 30, 132, 130, 58)
TORSO_S = rr(56, 158, 90, 88, 42)
HOOD_S = rr(82, 18, 92, 134, 58)

def side(view='side', pose=None):
    p = dict(lean=0, head=0, dy=0, armu=6, arml=18, legu=0, legl=0, flare=0, state='neutral')
    p.update(pose or {})
    FLARE[0] = p['flare']
    hip = (100, 235 + p['dy']); neck = (100, 160)
    def body(s):                      # leans about the hips
        return shift(rot(s, -p['lean'], (100, 235)), 0, p['dy'])
    def headg(s):                     # nods about the neck
        return rot(s, -p['head'], neck)
    def arm(sideL):
        sh = (100, 174)
        el = limb(sh, p['armu'], 30); wr = limb(el, p['arml'], 30); hc = limb(el, p['arml'], 37)
        return (seg(view, 'arm_upper_' + sideL, sh, el, AR) + seg(view, 'arm_lower_' + sideL, el, wr, AR)
                + hand(view, sideL, hc, limb(hc, p['arml'] + 80, 12)))
    def leg(sideL, off):
        h = (hip[0] + off, hip[1])
        kn = limb(h, p['legu'], 22); an = limb(kn, p['legl'], 20)
        an = (an[0], 277)
        return (seg(view, 'leg_upper_' + sideL, h, kn, LU) + seg(view, 'leg_lower_' + sideL, kn, an, LL)
                + foot(view, sideL, an[0] - 23, w=36))
    o = body(arm('R') + headg(ear(view, 'R', (96, 49), 17, 11)))
    o += leg('R', 0)
    t = toned(TORSO_S, SHELL, dy=-7)
    t += clipped(TORSO_S, flat(rr(42, 178, 32, 46, 13), CREAM[1]))
    t += '<path d="%s" fill="none" stroke="%s" stroke-width="%s"/>' % (TORSO_S, OUT, n(SW))
    t += lights(None, (84, 187), 5.8)
    b = g(view, 'torso', t)
    ys = [(152, 40), (188, 32), (214, 38)]
    outer = [((134, 172), (190, 188)), ((138, 200), (184, 219)), ((130, 224), (168, 247))]
    flank = [((122, 170), (136, 200)), ((124, 198), (136, 226)), ((118, 222), (128, 248))]
    for i in (2, 1, 0):
        s = band(TORSO_S, 110, ys[i][0], 60, ys[i][1])
        s += spike(outer[i][0], outer[i][1], 20) + spike(flank[i][0], flank[i][1], 16, tr=9)
        b += g(view, 'quills_back_%d' % (i + 1), s)
    o += body(b)
    o += leg('L', 0)
    h = g(view, 'head', toned(HEAD_S, SHELL, dy=-8, hl='M42,84 C44,62 54,48 68,43'))
    f = toned(rr(19, 56, 56, 84, 22), VISOR, dy=-8)
    scr = rr(25, 65, 34, 64, 13)
    f += '<path d="%s" fill="#96F1FF"/>' % scr + clipped(scr, '<rect x="20" y="65" width="50" height="9" fill="#3ACDDD"/>')
    f += '<path d="%s" fill="none" stroke="%s" stroke-width="%s"/>' % (scr, OUT, n(SW))
    if p['state'] == 'shut':
        f += line('M36,99 q7,6 14,0', '#000', 4.6)
    else:
        f += eye(44, 98, 8) + line('M37,80 q6,-4 12,-1', '#000', 4.6)
    f += '<ellipse cx="29" cy="111" rx="3" ry="4.2" fill="#000"/>' + line('M30,120 q5,4 10,1', '#000', 4.6)
    h += g(view, 'face', f)
    h += lamp(view, (68, 35))
    c = (128, 85)
    rf = lambda a: head_r(a, 46, 67)
    s = ''
    for a in (152, 120, 88, 56, 24, -10):                     # rim row, nape first so each plate laps the one behind
        s += spike(pol(c, rf(a) * 0.5, a), pol(c, rf(a) + (42 if a > 0 else 34), a), 28)
    s += toned(HOOD_S, QUILL, dy=-8)
    # shingle columns on the hood, swept back; the forward column laps the bases of the rear one
    for bx, ys_ in ((128, (56, 92, 128)), (102, (74, 110))):
        for y in ys_:
            s += spike((bx, y), (bx + 44, y + (y - 100) * 0.30 - 4), 21)
    h += g(view, 'quills_crown', s)
    h += ear(view, 'L', (96, 49), 17, 12)
    o += body(headg(h) + arm('L'))
    FLARE[0] = 0
    return o

# ================================================================ THREE-QUARTER (turned toward the viewer's left)
def threeq(view='threeq'):
    hd = rr(27, 30, 146, 130, 58)
    hood = rr(23, 18, 170, 134, 70)
    c = (108, 85)
    rf = lambda a: head_r(a, 85, 67)
    s = ''
    for a, L in ((-46, 40), (-14, 52), (52, 58), (19, 58)):
        s += spike(pol(c, rf(a) * 0.6, a), pol(c, rf(a) + L, a), 28)
    for a, L in ((-104, 16), (-72, 24), (-34, 32), (130, 40), (100, 42), (2, 38), (70, 42), (36, 40)):
        s += spike(pol(c, rf(a) * 0.6, a), pol(c, rf(a) + L, a), 28)
    s += toned(hood, QUILL, dy=-8)
    o = g(view, 'quills_crown', s)
    o += ear(view, 'R', (42, 48), 16, 13)
    sh = (64, 174); el = (48, 199); wr = (45, 229)
    o += seg(view, 'arm_upper_R', sh, el, AR) + seg(view, 'arm_lower_R', el, wr, AR) + hand(view, 'R', (44, 236), (55, 239))
    o += seg(view, 'leg_upper_R', (86, 235), (82, 257), LU) + seg(view, 'leg_lower_R', (82, 257), (80, 277), LL)
    o += foot(view, 'R', 54, w=36)
    t = toned(TORSO_F, SHELL, dy=-7)
    t += flat(rr(62, 178, 30, 46, 13), CREAM[1]) + line('M70,189 h10', CREAM[2], 4.5)
    t += lights((52, 188), (103, 187), 5.6)
    o += g(view, 'torso', t)
    ys = [(152, 40), (188, 32), (214, 38)]
    outer = [((138, 172), (196, 189)), ((142, 200), (190, 220)), ((134, 224), (176, 248))]
    flank = [((130, 170), (156, 200)), ((132, 198), (154, 227)), ((126, 222), (144, 249))]
    for i in (2, 1, 0):
        s = band(TORSO_F, 122, ys[i][0], 60, ys[i][1])
        s += spike(outer[i][0], outer[i][1], 20) + spike(flank[i][0], flank[i][1], 16, tr=9)
        o += g(view, 'quills_back_%d' % (i + 1), s)
    o += seg(view, 'leg_upper_L', (112, 235), (110, 257), LU) + seg(view, 'leg_lower_L', (110, 257), (108, 277), LL)
    o += foot(view, 'L', 80, w=38)
    sh = (126, 174); el = (132, 203); wr = (125, 232)
    o += seg(view, 'arm_upper_L', sh, el, AR) + seg(view, 'arm_lower_L', el, wr, AR) + hand(view, 'L', (123, 239), (111, 240))
    o += g(view, 'head', toned(hd, SHELL, dy=-8, hl='M39,84 C41,60 57,43 80,39'))
    o += face(view, 'neutral', fx=29, fw=102, ex=(58, 99), erx=(10.5, 12), cx=75)
    o += lamp(view, (84, 35))
    # near side: the hood wraps round onto the head's back-right, with plates rooted on it
    s = clipped(hd, '<path d="M118,20 C142,60 134,120 158,170 H190 V20 Z" fill="%s" stroke="%s" stroke-width="%s"/>' % (QUILL[1], OUT, n(SW)))
    s += '<path d="%s" fill="none" stroke="%s" stroke-width="%s"/>' % (hd, OUT, n(SW))
    c2 = (124, 98)
    for b_, t_ in (((150, 66), (190, 50)), ((156, 102), (198, 100)), ((152, 136), (190, 148))):
        s += spike(b_, t_, 20)
    o += g(view, 'quills_crown_near', s)
    o += ear(view, 'L', (146, 46), 17, 15)
    return o

# ================================================================ BALL (side, facing left)
def ball(view='ball', R=68):
    c = (100, 285 - (R + 25))
    o = ''
    inner = toned(ell(c[0], c[1], R - 5), SHELL, dy=-6)
    vc = pol(c, R * 0.52, 264)
    v = toned(rr(vc[0] - 26, vc[1] - 34, 52, 68, 20), VISOR, dy=-6)
    scr = rr(vc[0] - 18, vc[1] - 26, 36, 50, 13)
    v += '<path d="%s" fill="#96F1FF"/>' % scr
    v += '<path d="%s" fill="none" stroke="%s" stroke-width="%s"/>' % (scr, OUT, n(SW))
    v += eye(vc[0] - 2, vc[1] - 3, 9, 11)
    inner += rot(v, -14, vc)
    o += g(view, 'head', inner)
    a1, a2 = 226, 312          # the gap the face looks out of (bearings clockwise from up)
    p1 = pol(c, R, a1); p2 = pol(c, R, a2)
    d = 'M%s A%s,%s 0 1 0 %s C%s %s %s Z' % (pt(p1), n(R), n(R), pt(p2),
                                            pt(pol(c, R * 0.34, 335)), pt(pol(c, R * 0.34, 210)), pt(p1))
    s = ''
    for a in range(-34, 215, 31):                       # rim plates
        s += spike(pol(c, R * 0.62, a + 2), pol(c, R + 27, a - 4), 25)
    s += toned(d, QUILL, dx=-4, dy=-5)
    for a in (-18, 22, 62, 102, 142, 182):              # second ring, tips between the rim plates
        s += spike(pol(c, R * 0.50, a + 2), pol(c, R * 0.98, a - 3), 21)
    for a in (2, 60, 118, 172):                         # third ring
        s += spike(pol(c, R * 0.20, a + 2), pol(c, R * 0.60, a - 3), 18, tr=8)
    s += flat(ell(c[0] + 5, c[1] + 1, 15), QUILL[1]) + '<circle cx="%s" cy="%s" r="5.5" fill="%s"/>' % (n(c[0] + 5), n(c[1] + 1), QUILL[0])
    o += g(view, 'quills_mantle', s)
    o += ear(view, 'L', pol(c, R * 0.93, 320), 12, 11)
    o += hand(view, 'L', pol(c, R * 0.90, 228), None, 12)
    fx = pol(c, R * 1.0, 207)
    o += g(view, 'foot_L', rot(toned(rr(fx[0] - 16, fx[1] - 8, 32, 17, 8.5), SHELL, dy=-4), 24, fx))
    return o

# ================================================================ sheets
def view_g(body, ox, oy=0, name='', s=None):
    s = S if s is None else s
    return '<g id="view_%s" transform="translate(%s,%s) translate(100,285) scale(%s) translate(-100,-285)">\n%s</g>\n' % (
        name, n(ox), n(oy), s, body)

def label(x, y, t, size=13, weight='700', fill='#16323f'):
    return '<text x="%s" y="%s" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="%s" font-weight="%s" fill="%s">%s</text>\n' % (
        n(x), n(y), size, weight, fill, t)

def svg(w, h, body, bg=BG):
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">\n'
            '<rect width="%d" height="%d" fill="%s"/>\n%s</svg>\n' % (w, h, w, h, w, h, bg, body))

def ground(x1, x2, y):
    return '<path d="M%s,%s H%s" stroke="#C9D3D8" stroke-width="3" stroke-linecap="round"/>\n' % (n(x1), n(y), n(x2))

def write(name, text, zoom=2):
    p = os.path.join(HERE, name)
    open(p, 'w').write(text)
    subprocess.run(['rsvg-convert', '-z', str(zoom), p, '-o', p[:-4] + '.png'], check=True)

def blacken(s):
    return re.sub(r'#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b', '#000', s)

TUCK = dict(lean=16, head=40, dy=17, armu=50, arml=100, legu=68, legl=-36, flare=1, state='shut')

def build():
    PAD, GAP, TOP = 30, 30, 20
    GY = SW * S / 2
    views = [('front', front()), ('threeq', threeq()), ('side', side()), ('back', back())]
    names = {'front': 'FRONT', 'threeq': 'THREE-QUARTER', 'side': 'SIDE', 'back': 'BACK'}
    W = PAD * 2 + 4 * 200 + 3 * GAP; H = TOP + 300 + 40
    chars = ''; labels = ground(PAD - 10, W - PAD + 10, TOP + 285 + GY)
    for i, (k, b) in enumerate(views):
        ox = PAD + i * (200 + GAP)
        chars += view_g(b, ox, TOP, k)
        labels += label(ox + 100, TOP + 318, names[k])
    write('turnaround.svg', svg(W, H, labels + chars))
    tmp = os.path.join(HERE, '_sil.svg')
    open(tmp, 'w').write(svg(W, H, blacken(chars), '#FFFFFF'))
    subprocess.run(['rsvg-convert', '-z', '2', tmp, '-o', os.path.join(HERE, 'silhouette.png')], check=True)
    os.remove(tmp)

    states = [('neutral', 'neutral'), ('eager', 'eager'), ('thinking', 'thinking'),
              ('surprised', 'surprised'), ('deflated', 'deflated'), ('wind', 'pictogram: wind')]
    CW, CH = 270, 258
    body = ''
    for i, (st, lab) in enumerate(states):
        cx, cy = (i % 3) * CW, (i // 3) * CH
        body += '<g id="expr_%s" transform="translate(%s,%s)">\n%s</g>\n' % (st, n(cx + 35), n(cy + 62), front('x' + st, st, head_only=True))
        body += label(cx + 135, cy + 246, lab)
    write('expressions.svg', svg(3 * CW, 2 * CH + 10, body))

    W2, H2 = 300, 470
    body = ground(30, 270, 435 + GY) + view_g(front('sign', 'eager', pose='sign'), 50, 150, 'sign')
    write('pose-holding-sign.svg', svg(W2, H2, body))

    W3, H3 = 1060, 370
    gy = 30
    body = ground(20, W3 - 20, gy + 285 + GY)
    body += view_g(ball('ballbig'), 60, gy, 'ball_big', 1.3)
    body += label(160, gy + 318, 'BALL (side)')
    body += '<path d="M318,%s V%s" stroke="#C9D3D8" stroke-width="2"/>' % (gy + 40, gy + 322)
    body += view_g(side('s1'), 345, gy, 'strip_standing') + label(445, gy + 318, '1  standing')
    body += view_g(side('s2', TUCK), 600, gy, 'strip_tucking') + label(690, gy + 318, '2  tucking (quills flare)')
    body += view_g(ball('s3'), 835, gy, 'strip_ball') + label(935, gy + 318, '3  ball')
    write('pose-ball.svg', svg(W3, H3, body))

if __name__ == '__main__':
    build()

#!/usr/bin/env python3
"""Generator for the CHICK character sheets (Hazbot family).

Run:  python3 build.py        (writes the .svg files next to this script and
                               renders each to .png with rsvg-convert at 2x)

Everything is drawn in the shared 200x300 view box of ../STYLE.md (ground line
y=285, centre x=100, outline weight 5).  The chick uses the shared body plan
scaled uniformly by S=0.62 about the ground point (100,285); see NOTES.md.
"""
import math, os, re, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
OUT, SW = '#070D28', 5
YL, YB, YS = '#FFF6A8', '#FFD92E', '#E0A800'          # chick yellow light/base/shadow
OL, OB, OS = '#FFB95E', '#FF8A1E', '#D9650A'          # beak+feet (light/shadow derived)
WH, WS, WD = '#FFFFFF', '#D6E8E8', '#AFD6D8'          # eggshell / lamp
BG, LABEL, GROUND = '#F4F6F7', '#5b6f7a', '#C5D0D6'

S = 0.62                                              # scale on the shared plan
GY = 285
NECK = (100, GY - 125 * S)                            # (100, 207.5)
SH_Y, SH_X = GY - 111 * S, 42 * S                     # 216.18, 26.04
UP = LO = 30 * S                                      # 18.6
HIP_Y, HIP_X = GY - 50 * S, 18 * S                    # 254, 11.16
THIGH, SHIN = 22 * S, 20 * S                          # 13.64, 12.4
KNEE_Y, ANK_Y = HIP_Y + THIGH, HIP_Y + THIGH + SHIN   # 267.64, 280.04
TAIL = (0, GY - 57 * S - 3, -27)                      # tail root (x, y, z)

A = {'front': 0, 'threeq': 40, 'side': 90, 'back': 180}
HW = {'front': 61, 'back': 61, 'side': 53, 'threeq': 59}      # head half-width
TRX = {'front': 31, 'back': 31, 'side': 27, 'threeq': 30}     # torso half-width
CAPB = {'front': 66, 'back': 66, 'side': 58, 'threeq': 64}    # shell brim half-width
ARMW = {'front': 16, 'back': 16, 'side': 13, 'threeq': 14}
HEAD_TOP, HEAD_BOT = 101, 207

_n = [0]


def uid():
    _n[0] += 1
    return f'k{_n[0]}'


def n(v):
    return f'{v:.2f}'.rstrip('0').rstrip('.')


# ---------- primitives -------------------------------------------------------
def rrect(x, y, w, h, rx, ry=None):
    ry = rx if ry is None else ry
    return (f'M{n(x+rx)},{n(y)} H{n(x+w-rx)} A{n(rx)},{n(ry)} 0 0 1 {n(x+w)},{n(y+ry)} V{n(y+h-ry)} '
            f'A{n(rx)},{n(ry)} 0 0 1 {n(x+w-rx)},{n(y+h)} H{n(x+rx)} A{n(rx)},{n(ry)} 0 0 1 {n(x)},{n(y+h-ry)} '
            f'V{n(y+ry)} A{n(rx)},{n(ry)} 0 0 1 {n(x+rx)},{n(y)} Z')


def ell(cx, cy, rx, ry=None):
    ry = rx if ry is None else ry
    return (f'M{n(cx-rx)},{n(cy)} A{n(rx)},{n(ry)} 0 1 1 {n(cx+rx)},{n(cy)} '
            f'A{n(rx)},{n(ry)} 0 1 1 {n(cx-rx)},{n(cy)} Z')


def toned(d, base, shadow=None, dy=6, dx=0, extra='', sw=SW, out=OUT):
    """Flat shape: base fill, a shadow band along the bottom, optional clipped
    extras (light band strokes), then the heavy outline."""
    i = uid()
    s = f'<clipPath id="{i}"><path d="{d}"/></clipPath>'
    if shadow:
        s += (f'<path d="{d}" fill="{shadow}"/><g clip-path="url(#{i})">'
              f'<path d="{d}" fill="{base}" transform="translate({n(dx)},{n(-dy)})"/>{extra}</g>')
    else:
        s += f'<path d="{d}" fill="{base}"/><g clip-path="url(#{i})">{extra}</g>'
    s += (f'<path d="{d}" fill="none" stroke="{out}" stroke-width="{sw}" '
          f'stroke-linejoin="round" stroke-linecap="round"/>')
    return s


def stroke(d, col, w):
    return (f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{n(w)}" '
            f'stroke-linecap="round" stroke-linejoin="round"/>')


def capsule(p0, p1, t, fill):
    """Outlined capsule of thickness t (measured at the fill edge)."""
    c = f'x1="{n(p0[0])}" y1="{n(p0[1])}" x2="{n(p1[0])}" y2="{n(p1[1])}" stroke-linecap="round"'
    return (f'<line {c} stroke="{OUT}" stroke-width="{n(t+SW)}"/>'
            f'<line {c} stroke="{fill}" stroke-width="{n(t-SW)}"/>')


def place(svg, p0, p1, mirror=False):
    """Put local art (origin = proximal pivot, bone along +y) from p0 toward p1."""
    th = math.degrees(math.atan2(-(p1[0] - p0[0]), p1[1] - p0[1]))
    t = f'translate({n(p0[0])},{n(p0[1])}) rotate({n(th)})' + (' scale(-1,1)' if mirror else '')
    return f'<g transform="{t}">{svg}</g>'


def dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def P(x, y, z, a):
    r = math.radians(a)
    return (100 + x * math.cos(r) - z * math.sin(r), y)


def depth(x, z, a):
    r = math.radians(a)
    return x * math.sin(r) + z * math.cos(r)


# ---------- local-space parts ------------------------------------------------
def art_arm_upper(L, w):
    r = w / 2 - 1
    d = f'M{n(-r)},0 A{n(r)},{n(r)} 0 0 1 {n(r)},0 L{n(r)},{n(L)} A{n(r)},{n(r)} 0 0 1 {n(-r)},{n(L)} Z'
    return toned(d, YB, YS, dy=0, dx=-3.5)


def art_arm_lower(L, w):
    """Forearm paddle: a teardrop whose trailing (+x) edge ends in one pointed
    flight-feather tip at the wrist."""
    r = w / 2 + 1
    d = (f'M{n(-r)},0 A{n(r)},{n(r)} 0 0 1 {n(r)},0 '
         f'C{n(r+5)},{n(0.15*L)} {n(r+8)},{n(0.65*L)} {n(r+6)},{n(L+3)} '
         f'Q{n(0)},{n(L+5)} {n(-r+1.5)},{n(L-3)} Z')
    return toned(d, YB, YS, dy=0, dx=-4)


def _mitten(grip=False):
    if grip:   # fingers curled: shorter, squarer
        return 'M-7.5,-1 C-10,3 -9.5,10.5 0,11.5 C9.5,10.5 10,3 7.5,-1 Q0,-5 -7.5,-1 Z'
    # open: rounded mitten with the thumb feather as a bump on the leading edge
    return ('M-7,-2 C-12,-3 -15.5,2 -13.5,6.5 L-9.5,7.5 C-9.5,12 -5,17.5 4,21 '
            'C8.5,15 10.5,6 7.5,-1 Q0,-5 -7,-2 Z')


def art_thumb(grip=False):
    """Closed-hand thumb feather: swung under the pole, across the palm.
    (Open hand: the thumb is the bump in the mitten outline.)"""
    if not grip:
        return ''
    return toned('M-9,1 C-15,3 -15,14 -9,18 C-4,20 2,18 2,14 L-3,6 Z', YB, YS, dy=0, dx=-2.5)


def art_mitten(grip=False):
    return toned(_mitten(grip), YB, YS, dy=3.5)


def art_hand(grip=False):
    return art_thumb(grip) + art_mitten(grip)


def art_lobes(L, w, spread, fills):
    """Three feather lobes fanning up from the origin (tuft, tail)."""
    def lobe(l, ang, fill):
        d = (f'M0,2 C{n(-w*0.75)},{n(-l*0.25)} {n(-w*0.62)},{n(-l*0.9)} 0,{n(-l)} '
             f'C{n(w*0.62)},{n(-l*0.9)} {n(w*0.75)},{n(-l*0.25)} 0,2 Z')
        return (f'<g transform="rotate({n(ang)})"><path d="{d}" fill="{fill}" stroke="{OUT}" '
                f'stroke-width="{SW}" stroke-linejoin="round"/></g>')
    return lobe(L * 0.8, -spread, fills[0]) + lobe(L * 0.8, spread, fills[0]) + lobe(L, 0, fills[1])


def lamp(cx, cy, r=10, dim=False):
    return (f'<circle cx="{n(cx)}" cy="{n(cy)}" r="{n(r)}" fill="{WD if dim else WS}" stroke="{OUT}" stroke-width="{SW}"/>'
            f'<circle cx="{n(cx-0.18*r)}" cy="{n(cy-0.2*r)}" r="{n(0.6*r)}" fill="{WS if dim else WH}"/>')


# ---------- face -------------------------------------------------------------
def pictogram_flame(cx, cy):
    t = f'translate({n(cx)},{n(cy)})'
    return (f'<g transform="{t}"><path d="M0,-18 C9,-9 14,-2 14,6 C14,14 8,19 0,19 C-8,19 -14,14 -14,6 '
            f'C-14,1 -11,-3 -8,-6 C-7,-2 -5,0 -3,0 C-5,-6 -4,-12 0,-18 Z" fill="{OB}" stroke="{OUT}" '
            f'stroke-width="4" stroke-linejoin="round"/>'
            f'<path d="M0,3 C5,7 7,10 7,12.5 C7,16 3.5,17.5 0,17.5 C-3.5,17.5 -7,16 -7,12.5 C-7,10 -4,7 0,3 Z" '
            f'fill="#EDE600"/></g>')


def screen_content(cx, cy, expr, kx=1.0):
    ex, ey, by = 19 * kx, cy + 3, cy - 13.5
    kr = kx ** 0.5

    def eye(x, y, r, glint2=False):
        t = (f'<ellipse cx="{n(x)}" cy="{n(y)}" rx="{n(r*kr)}" ry="{n(r)}" fill="#000"/>'
             f'<circle cx="{n(x-0.26*r)}" cy="{n(y-0.3*r)}" r="{n(0.37*r)}" fill="#fff"/>')
        if glint2:
            t += f'<circle cx="{n(x+0.36*r)}" cy="{n(y+0.38*r)}" r="{n(0.17*r)}" fill="#fff"/>'
        return t

    def brow(x0, y0, cxp, cyp, x1, y1):
        return stroke(f'M{n(cx+x0*kx)},{n(y0)} Q{n(cx+cxp*kx)},{n(cyp)} {n(cx+x1*kx)},{n(y1)}', '#000', 3.6)

    if expr == 'neutral':
        return (eye(cx - ex, ey, 8.5) + eye(cx + ex, ey, 8.5)
                + brow(-25.5, by + 1.5, -20, by - 3, -15.5, by) + brow(15.5, by, 20, by - 3, 25.5, by + 1.5))
    if expr == 'eager':
        return (eye(cx - ex, ey + 0.5, 10.5, True) + eye(cx + ex, ey + 0.5, 10.5, True)
                + brow(-26, by - 1.5, -19, by - 7, -13, by - 3) + brow(13, by - 3, 19, by - 7, 26, by - 1.5))
    if expr == 'thinking':
        dots = ''
        return (eye(cx - ex + 4, ey - 2.5, 8) + eye(cx + ex + 4, ey - 2.5, 8)
                + brow(-23, by + 2.5, -17, by + 2, -11, by + 2.5) + brow(17, by - 1, 23, by - 7, 29, by - 2) + dots)
    if expr == 'surprised':
        return (eye(cx - ex, ey, 5.6) + eye(cx + ex, ey, 5.6)
                + brow(-25, by - 2, -19, by - 7, -13, by - 2) + brow(13, by - 2, 19, by - 7, 25, by - 2))
    if expr == 'deflated':
        i = uid()
        s = f'<clipPath id="{i}"><rect x="{n(cx-45)}" y="{n(ey+0.5)}" width="90" height="30"/></clipPath>'
        s += f'<g clip-path="url(#{i})">'
        for sx in (-1, 1):
            s += f'<ellipse cx="{n(cx+sx*ex)}" cy="{n(ey+1)}" rx="{n(8.5*kr)}" ry="8.5" fill="#000"/>'
        s += '</g>'
        for sx in (-1, 1):
            x = cx + sx * ex
            s += stroke(f'M{n(x-9.5*kr)},{n(ey+1)} L{n(x+9.5*kr)},{n(ey+1)}', '#000', 3.6)
            s += f'<circle cx="{n(x-2.4)}" cy="{n(ey+4.2)}" r="1.9" fill="#fff"/>'
        s += brow(-26, by + 4, -19, by + 1.5, -13, by - 1.5) + brow(13, by - 1.5, 19, by + 1.5, 26, by + 4)
        return s
    if expr == 'pictogram':
        return pictogram_flame(cx, cy - 1)
    raise ValueError(expr)


def face(cx, cy, w=88, h=62, expr='neutral', kx=1.0, dep=0):
    x, y = cx - w / 2, cy - h / 2
    rx = min(21, w * 0.3)
    s = ''
    if dep:   # visible side wall of the visor housing in the three-quarter view
        s += toned(rrect(x + dep, y, w, h, rx), '#007EC4')
    s += toned(rrect(x, y, w, h, rx), '#2BB3EF', '#007EC4', dy=6,
               extra=stroke(f'M{n(x+5)},{n(y+h*0.42)} Q{n(x+5)},{n(y+5)} {n(x+w*0.4)},{n(y+4.5)}', '#86DDFC', 3))
    ins = 8 if kx > 0.9 else 6.5
    sx, sy, sw_, sh = x + ins, y + 7, w - 2 * ins, h - 16
    scr = rrect(sx, sy, sw_, sh, min(14, sw_ * 0.28))
    s += toned(scr, '#96F1FF',
               extra=f'<rect x="{n(sx)}" y="{n(sy)}" width="{n(sw_)}" height="7" fill="#3ACDDD"/>')
    s += screen_content(cx, cy, expr, kx)
    return s


def face_side(xf, cy, h=62):
    """Visor housing seen edge-on: a slab standing proud of the head front."""
    d = rrect(xf, cy - h / 2, 15, h, 6.5)
    return toned(d, '#2BB3EF', '#007EC4', dy=6,
                 extra=stroke(f'M{n(xf+4.2)},{n(cy-h/2+6)} L{n(xf+4.2)},{n(cy+2)}', '#86DDFC', 3))


def beak_front(cx, ty, opening=0, k=1.0):
    """Returns (jaw_svg, beak_svg).  opening = how far the jaw drops."""
    up = (f'M{n(cx-13*k)},{n(ty)} Q{n(cx)},{n(ty-4.5)} {n(cx+13*k)},{n(ty)} '
          f'Q{n(cx+10*k)},{n(ty+12)} {n(cx)},{n(ty+18)} Q{n(cx-10*k)},{n(ty+12)} {n(cx-13*k)},{n(ty)} Z')
    beak = toned(up, OB, OS, dy=4, extra=stroke(f'M{n(cx-6*k)},{n(ty+2.2)} L{n(cx+2*k)},{n(ty+1.6)}', OL, 3))
    o = opening
    jk = k * (1.3 if o else 1.0)     # the open jaw is drawn a little wider so the gape reads
    jw = (f'M{n(cx-8.5*jk)},{n(ty+5+o)} L{n(cx+8.5*jk)},{n(ty+5+o)} Q{n(cx+7*jk)},{n(ty+12+o)} {n(cx)},{n(ty+16.5+o)} '
          f'Q{n(cx-7*jk)},{n(ty+12+o)} {n(cx-8.5*jk)},{n(ty+5+o)} Z')
    jaw = ''
    if o:
        gap = (f'M{n(cx-10*k)},{n(ty+6)} L{n(cx+10*k)},{n(ty+6)} L{n(cx+10.5*k)},{n(ty+9+o)} '
               f'L{n(cx-10.5*k)},{n(ty+9+o)} Z')
        jaw += (f'<path d="{gap}" fill="{OUT}" stroke="{OUT}" stroke-width="{SW}" stroke-linejoin="round"/>'
                f'<ellipse cx="{n(cx)}" cy="{n(ty+9+o)}" rx="{n(4.5*k)}" ry="3.4" fill="#FF8FB3"/>')
    jaw += toned(jw, OS, None)
    return jaw, beak


def beak_side(xb, ty, opening=0):
    up = f'M{n(xb)},{n(ty-1)} Q{n(xb-13)},{n(ty+1)} {n(xb-21)},{n(ty+10)} Q{n(xb-10)},{n(ty+12.5)} {n(xb)},{n(ty+13)} Z'
    jw = f'M{n(xb)},{n(ty+6)} L{n(xb-14)},{n(ty+9+opening)} Q{n(xb-8)},{n(ty+13+opening)} {n(xb)},{n(ty+14)} Z'
    return (toned(jw, OS, None),
            toned(up, OB, OS, dy=4, extra=stroke(f'M{n(xb-4)},{n(ty+3)} L{n(xb-10)},{n(ty+5.2)}', OL, 3)))


def beak_threeq(bx, ty):
    up = (f'M{n(bx-8)},{n(ty)} Q{n(bx+4)},{n(ty-4.5)} {n(bx+13)},{n(ty+1)} Q{n(bx+7)},{n(ty+12)} {n(bx-15)},{n(ty+16)} '
          f'Q{n(bx-14)},{n(ty+6)} {n(bx-8)},{n(ty)} Z')
    jw = f'M{n(bx-6)},{n(ty+6)} L{n(bx+8)},{n(ty+5)} Q{n(bx+4)},{n(ty+11)} {n(bx-9)},{n(ty+13)} Z'
    return (toned(jw, OS, None),
            toned(up, OB, OS, dy=4, extra=stroke(f'M{n(bx-3)},{n(ty+2)} L{n(bx+5)},{n(ty+2)}', OL, 3)))


# ---------- eggshell ---------------------------------------------------------
CAP_TEETH = {   # (fraction of brim half-width, y) right -> left; tips point DOWN
    'sym': [(1.11, 124), (.99, 129), (1.06, 143), (.83, 128), (.68, 141), (.50, 128), (.33, 139), (.16, 128), (0, 141),
            (-.16, 128), (-.33, 139), (-.50, 128), (-.68, 141), (-.83, 128), (-1.06, 143), (-.99, 129), (-1.11, 124)],
    'threeq': [(1.11, 124), (.99, 129), (1.06, 143), (.86, 128), (.72, 141), (.47, 128), (.20, 139), (-.05, 128), (-.30, 141),
               (-.52, 128), (-.70, 139), (-.84, 128), (-1.06, 143), (-.99, 129), (-1.11, 124)],
}


CAP_TOP = 74


def cap_path(B, teeth, cx=100):
    d = (f'M{n(cx-.9*B)},115 C{n(cx-.92*B)},92 {n(cx-.5*B)},CAP_TOP {n(cx)},CAP_TOP '
         f'C{n(cx+.5*B)},CAP_TOP {n(cx+.92*B)},92 {n(cx+.9*B)},115 ').replace('CAP_TOP', str(CAP_TOP))
    d += ' '.join(f'L{n(cx+f*B)},{y}' for f, y in teeth) + ' Z'
    return d


def eggshell_cap(view, cx=100):
    B = CAPB[view]
    d = cap_path(B, CAP_TEETH['threeq' if view == 'threeq' else 'sym'], cx)
    extra = stroke(f'M{n(cx+.74*B)},116 C{n(cx+.72*B)},101 {n(cx+.52*B)},88 {n(cx+.32*B)},83', WS, 5)
    s = toned(d, WH, WS, dy=5, extra=extra)
    if view == 'back':     # hairline crack is not allowed: one heavy zig up from the brim
        s += stroke(f'M{n(cx+.16*B)},128 L{n(cx+.24*B)},116 L{n(cx+.12*B)},107 L{n(cx+.2*B)},97', OUT, SW)
    if view == 'side':
        s += stroke(f'M{n(cx+.50*B)},128 L{n(cx+.58*B)},118 L{n(cx+.44*B)},111', OUT, SW)
    return s


LOW_DEPTH = 100


def lower_teeth(B, ry, cx=100):
    fr = [-1.0, -.86, -.68, -.50, -.33, -.16, 0, .16, .33, .50, .68, .86, 1.0]
    ys = [2, -9, 4, -9, 2, -9, 4, -9, 2, -9, 4, -9, 2]
    return ' '.join(f'L{n(cx+f*B)},{n(ry+y)}' for f, y in zip(fr, ys))


def eggshell_lower_front(B=66, ry=185, cx=100):
    """Front wall of the lower shell half; teeth point UP and mesh with the cap."""
    D = LOW_DEPTH
    d = (f'M{n(cx+B)},{n(ry+2)} C{n(cx+1.1*B)},{n(ry+.5*D)} {n(cx+.62*B)},{n(ry+D)} {n(cx)},{n(ry+D)} '
         f'C{n(cx-.62*B)},{n(ry+D)} {n(cx-1.1*B)},{n(ry+.5*D)} {n(cx-B)},{n(ry+2)} ' + lower_teeth(B, ry, cx) + ' Z')
    extra = (stroke(f'M{n(cx-.8*B)},{n(ry+22)} C{n(cx-.86*B)},{n(ry+42)} {n(cx-.7*B)},{n(ry+62)} {n(cx-.5*B)},{n(ry+74)}', WS, 5))
    s = toned(d, WH, WS, dy=9, extra=extra)
    s += stroke(f'M{n(cx+.33*B)},{n(ry+2)} L{n(cx+.42*B)},{n(ry+14)} L{n(cx+.28*B)},{n(ry+23)} L{n(cx+.38*B)},{n(ry+33)}', OUT, SW)
    return s


def eggshell_lower_back(B=66, ry=185, cx=100):
    """Far wall of the rim, seen through the opening (inside of the shell)."""
    fr = [-1.0, -.84, -.66, -.5, -.33, -.17, 0, .17, .33, .5, .66, .84, 1.0]
    ys = [2, -4, -15, -4, -15, -4, -15, -4, -15, -4, -15, -4, 2]
    d = (f'M{n(cx+B)},{n(ry+2)} L{n(cx+B)},{n(ry+16)} L{n(cx-B)},{n(ry+16)} '
         + ' '.join(f'L{n(cx+f*B)},{n(ry+y)}' for f, y in zip(fr, ys)) + ' Z')
    return (f'<path d="{d}" fill="{WD}" stroke="{OUT}" stroke-width="{SW}" stroke-linejoin="round"/>')


# ---------- the character ----------------------------------------------------
def rest_arm(sgn, a):
    s3 = (sgn * SH_X, SH_Y, 0)
    e3 = (sgn * (SH_X + UP * math.sin(math.radians(55))), SH_Y + UP * math.cos(math.radians(55)), 0)
    w3 = (e3[0] + sgn * LO * math.sin(math.radians(35)), e3[1] + LO * math.cos(math.radians(35)), 0)
    Sp, Ep, Wp = P(*s3, a), P(*e3, a), P(*w3, a)
    if abs(Wp[0] - Ep[0]) < 0.5:
        Hp = (Wp[0], Wp[1] + 1)
    else:
        Hp = (Wp[0] + (Wp[0] - Ep[0]), Wp[1] + (Wp[1] - Ep[1]))
    return Sp, Ep, Wp, Hp


def foot(ank_x, a, sgn, tip=0, t=9.5):
    """Three forward toes + a rear spur radiating from a raised hub, built in
    plan and projected.  The hub sits 8 above the plan's ankle pivot (the plan's
    foot is 16 tall, so the pivot stays inside the foot)."""
    toes = [(5.7 * sgn, 22.0), (-11.6 * sgn, 13.8), (17.0 * sgn, 6.2), (-2 * sgn, -9)]
    r = math.radians(a)
    base = GY - SW / 2 - t / 2
    hub = (ank_x, base - 6.5 - tip)
    items = []
    for x, z in toes:
        dx = x * math.cos(r) - z * math.sin(r)
        dz = x * math.sin(r) + z * math.cos(r)
        end_y = base if not (tip and z < 0) else base - tip * 0.8
        items.append((dz, capsule(hub, (hub[0] + dx, end_y), t, OB)))
    items.sort(key=lambda it: it[0])
    return ''.join(s for _, s in items)


def build_view(view, expr='neutral', arms=None, head_rot=0, tip=0, opening=None,
               tuft_droop=0, cap_dy=0, lamp_dim=False, only=None, grip=()):
    """Returns an ordered list of (part_name, svg, transform) back-to-front."""
    a = A[view]
    hw, trx, B, aw = HW[view], TRX[view], CAPB[view], ARMW[view]
    parts = []
    add = lambda name, svg, tr='': parts.append((name, svg, tr))
    hrot = f'rotate({n(head_rot)} {NECK[0]} {n(NECK[1])})' if head_rot else ''
    if opening is None:
        opening = {'eager': 10, 'surprised': 14, 'pictogram': 8}.get(expr, 0)

    # --- arms (each a three-part chain) ---
    def arm_parts(sgn):
        nm = 'L' if sgn > 0 else 'R'
        Sp, Ep, Wp, Hp = (arms[nm] if arms and nm in arms else rest_arm(sgn, a))
        mirror = (Sp[0] > 100.5) if not (arms and nm in arms) else arms[nm + '_mirror']
        g = nm in grip
        # shingled like feathers: hand under forearm under upper arm
        return [(f'hand_{nm}', place(art_hand(g), Wp, Hp, mirror)),
                (f'arm_lower_{nm}', place(art_arm_lower(dist(Ep, Wp), aw), Ep, Wp, mirror)),
                (f'arm_upper_{nm}', place(art_arm_upper(dist(Sp, Ep), aw), Sp, Ep, mirror))]

    near, far = (+1, -1) if view in ('threeq', 'side') else (-1, +1)
    if view in ('threeq', 'side'):
        for nm, s in arm_parts(far):
            add(nm, s)

    # --- tail ---
    tx, ty = P(*TAIL, a)
    tilt = {'front': 0, 'back': 0, 'side': 58, 'threeq': 42}[view]
    tail = f'<g transform="translate({n(tx)},{n(ty)}) rotate({tilt})">{art_lobes(20, 10, 44, (YS, YB))}</g>'
    if view != 'back':
        add('tail_1', tail)

    # --- legs and feet (far side first) ---
    order = sorted((+1, -1), key=lambda sg: depth(sg, 0, a))
    for sgn in order:
        nm = 'L' if sgn > 0 else 'R'
        hip, knee, ank = P(sgn * HIP_X, HIP_Y, 0, a), P(sgn * 14.1, KNEE_Y, 0, a), P(sgn * 17, ANK_Y - tip * 0.4, 0, a)
        add(f'leg_upper_{nm}', capsule(hip, knee, 9, OB))
        add(f'leg_lower_{nm}', capsule(knee, ank, 9, OB))
        add(f'foot_{nm}', foot(ank[0], a, sgn, tip))

    # --- torso ---
    td = ell(100, 229, trx, 23)
    tex = stroke(f'M{n(100-trx+6)},233 Q{n(100-trx+5)},220 {n(100-trx*0.45)},212', YL, 4)
    t = toned(td, YB, YS, dy=6, extra=tex)
    lt = lambda x, y, col, rx=5.2: (f'<ellipse cx="{n(x)}" cy="{n(y)}" rx="{n(rx)}" ry="5.2" fill="{col}" '
                                     f'stroke="{OUT}" stroke-width="3.2"/>')
    if view == 'front':
        t += toned(rrect(90.5, 221, 19, 16, 4.5), WH, WS, dy=3.5)
        t += stroke('M97,227 L103,227', OUT, 3.2)
        t += lt(80, 231, '#00EF00') + lt(120, 231, '#EDE600')
    elif view == 'threeq':
        t += toned(rrect(75, 221, 16, 16, 4.5), WH, WS, dy=3.5)
        t += stroke('M80.5,227 L85.5,227', OUT, 3.2)
        t += lt(103, 231, '#EDE600', 4.6)
    elif view == 'back':
        pass
    elif view == 'side':
        pass
    add('torso', t)
    if view == 'back':
        add('tail_1', tail)

    # --- near / both arms ---
    for sgn in ((near,) if view in ('threeq', 'side') else (-1, +1)):
        for nm, s in arm_parts(sgn):
            add(nm, s)

    # --- head (ear caps are rigid with it) ---
    hd = rrect(100 - hw, HEAD_TOP, 2 * hw, HEAD_BOT - HEAD_TOP, min(44, hw * 0.74), 46)
    ear = lambda x, rx=10: toned(ell(x, 168, rx, 11), YS, None, extra=stroke(f'M{n(x-rx*.35)},163 L{n(x-rx*.35)},169', YB, 3))
    h = ''
    hex_ = stroke(f'M{n(100-hw+7.5)},150 L{n(100-hw+7.5)},176', YL, 4.5)
    if view == 'back':
        hex_ = stroke(f'M{n(100-hw+9)},186 C{n(100-hw+7)},168 {n(100-hw+9)},154 {n(100-hw+16)},146', YL, 5)
    h += toned(hd, YB, YS, dy=7, extra=hex_)
    if view == 'side':
        h += toned(ell(104, 168, 11), YS, None) + f'<circle cx="104" cy="168" r="3.4" fill="{YL}"/>'
    if view == 'threeq':
        h += toned(ell(148, 168, 7, 11), YS, None)
    if view == 'back':   # service hatch: three vent slots
        h += toned(rrect(78, 158, 44, 30, 9), YB, YS, dy=4)
        h += ''.join(stroke(f'M88,{y} L112,{y}', OUT, 3.5) for y in (166, 173, 180))
    add('head', h, hrot)

    tuft_pos = {'front': (100, 81, 0), 'back': (100, 81, 0), 'side': (105, 81, 14), 'threeq': (103, 81, 8)}[view]
    tf = (f'<g transform="translate({tuft_pos[0]},{tuft_pos[1]}) rotate({n(tuft_pos[2]+tuft_droop)})">'
          f'{art_lobes(27 if not tuft_droop else 23, 11, 38, (YS, YB))}</g>')
    capt = (f'translate(0,{n(cap_dy)}) ' if cap_dy else '') + hrot
    add('tuft', tf, capt)

    fcy = 165
    if view == 'front':
        add('face', face(100, fcy, 88, 62, expr), hrot)
        jw, bk = beak_front(100, 186, opening)
        add('jaw', jw, hrot); add('beak', bk, hrot)
        add('eggshell', eggshell_cap(view), capt)
        add('lamp', lamp(100, 105, 10, lamp_dim), capt)
    elif view == 'threeq':
        add('face', face(80, fcy, 66, 62, expr, kx=0.74, dep=7), hrot)
        jw, bk = beak_threeq(71, 186)
        add('jaw', jw, hrot); add('beak', bk, hrot)
        add('eggshell', eggshell_cap(view), capt)
        add('lamp', lamp(77, 105, 9.5, lamp_dim), capt)
    elif view == 'side':
        add('face', face_side(100 - hw - 7, fcy), hrot)
        jw, bk = beak_side(100 - hw - 5, 186, opening)
        add('jaw', jw, hrot); add('beak', bk, hrot)
        add('lamp', lamp(100 - 0.86 * B - 5, 105, 9.5, lamp_dim), capt)
        add('eggshell', eggshell_cap(view), capt)
    else:
        add('eggshell', eggshell_cap(view), capt)
    if only:
        parts = [p for p in parts if p[0] in only]
    return parts


def emit(prefix, parts, transform=''):
    tr = f' transform="{transform}"' if transform else ''
    s = f'<g id="{prefix}"{tr}>'
    for name, svg, t in parts:
        tt = f' transform="{t.strip()}"' if t and t.strip() else ''
        s += f'\n  <g id="{prefix}-{name}" data-part="{name}"{tt}>{svg}</g>'
    return s + '\n</g>'


# ---------- sheets -----------------------------------------------------------
def doc(w, h, body, bg=BG):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">\n'
            f'<rect width="{w}" height="{h}" fill="{bg}"/>\n{body}\n</svg>\n')


def label(x, y, text, size=13, weight='400', col=LABEL, anchor='middle'):
    return (f'<text x="{n(x)}" y="{n(y)}" text-anchor="{anchor}" font-family="Helvetica,Arial,sans-serif" '
            f'font-size="{size}" font-weight="{weight}" fill="{col}">{text}</text>')


def blacken(svg):
    return re.sub(r'(fill|stroke)="#[0-9A-Fa-f]{3,6}"', r'\1="#000"', svg)


def write(name, svg):
    p = os.path.join(HERE, name)
    with open(p, 'w') as f:
        f.write(svg)
    subprocess.run(['rsvg-convert', '-z', '2', p, '-o', p[:-4] + '.png'], check=True)


VIEWS = [('front', 'FRONT'), ('threeq', 'THREE-QUARTER'), ('side', 'SIDE'), ('back', 'BACK')]


def turnaround():
    W, H, gap, m = 4 * 200 + 3 * 16 + 2 * 20, 340, 16, 20
    chars, deco = '', ''
    deco += f'<line x1="{m-8}" y1="{GY+10}" x2="{W-m+8}" y2="{GY+10}" stroke="{GROUND}" stroke-width="2"/>'
    for i, (v, lab) in enumerate(VIEWS):
        x = m + i * (200 + gap)
        deco += (f'<rect x="{x}" y="10" width="200" height="300" fill="none" stroke="#DCE3E7" '
                 f'stroke-width="1" stroke-dasharray="3 4"/>')
        deco += label(x + 100, 328, lab, 11, '700')
        chars += emit(v, build_view(v), f'translate({x},10)') + '\n'
    write('turnaround.svg', doc(W, H, deco + '\n' + chars))
    # silhouette: same art, every paint forced to black
    p = os.path.join(HERE, '_silhouette.svg')
    labels = ''.join(label(m + i * (200 + gap) + 100, 328, lab, 11, '700') for i, (v, lab) in enumerate(VIEWS))
    with open(p, 'w') as f:
        f.write(doc(W, H, f'<line x1="{m-8}" y1="{GY+10}" x2="{W-m+8}" y2="{GY+10}" stroke="{GROUND}" stroke-width="2"/>'
                    + labels + blacken(chars), bg='#FFFFFF'))
    subprocess.run(['rsvg-convert', '-z', '2', p, '-o', os.path.join(HERE, 'silhouette.png')], check=True)
    os.remove(p)


HEAD_PARTS = ('head', 'tuft', 'face', 'jaw', 'beak', 'eggshell', 'lamp')


def expressions():
    cells = [('neutral', 'NEUTRAL', 'beak closed', {}),
             ('eager', 'EAGER', 'beak open, big eyes, brows up', {}),
             ('thinking', 'THINKING', 'beak closed, eyes up and aside, one brow flat', {}),
             ('surprised', 'SURPRISED', 'beak wide, shell cap pops', {'cap_dy': -9}),
             ('deflated', 'DEFLATED', 'beak shut, tuft droops, lamp dim', {'tuft_droop': 62, 'lamp_dim': True, 'cap_dy': 3}),
             ('pictogram', 'PICTOGRAM', 'screen shows a flame; beak open to announce it', {})]
    cw, ch, sc = 250, 276, 1.3
    body = ''
    for i, (ex, lab, sub, kw) in enumerate(cells):
        cx, cy = (i % 3) * cw, (i // 3) * ch
        parts = build_view('front', expr=ex, only=HEAD_PARTS, **kw)
        tr = f'translate({n(cx + cw/2 - 100*sc)},{n(cy + 12 - 50*sc)}) scale({sc})'
        g = emit(f'expr_{ex}', parts, tr)
        body += g + label(cx + cw / 2, cy + 246, lab, 12, '700') + label(cx + cw / 2, cy + 262, sub, 11)
    write('expressions.svg', doc(3 * cw, 2 * ch, body))


def ik(Sp, Wp, bend):
    """Two-bone IK, both bones UP long; bend=+1/-1 picks the elbow side."""
    d = min(dist(Sp, Wp), UP + LO - 0.01)
    ux, uy = (Wp[0] - Sp[0]) / dist(Sp, Wp), (Wp[1] - Sp[1]) / dist(Sp, Wp)
    hgt = math.sqrt(max(UP * UP - (d / 2) ** 2, 0))
    return (Sp[0] + ux * d / 2 - uy * hgt * bend, Sp[1] + uy * d / 2 + ux * hgt * bend)


def sign(g0, u, length, below=13, bw=130, bh=92, pid='sign'):
    """Pole from `below` under the grip to the board; board square to the pole."""
    ang = math.degrees(math.atan2(u[0], -u[1]))
    b0 = (g0[0] - u[0] * below, g0[1] - u[1] * below)
    t = f'translate({n(b0[0])},{n(b0[1])}) rotate({n(ang)})'
    pole = f'M-4.5,0 L-4.5,{n(-length)} L4.5,{n(-length)} L4.5,0 Z'
    s = toned(pole, WS, WD, dy=0, dx=-3)
    s += toned(rrect(-bw / 2, -length - bh + 10, bw, bh, 13), WH, WS, dy=6)
    return f'<g transform="{t}">{s}</g>'


def _raised(sgn, d1, d2):
    Sp = (100 + sgn * SH_X, SH_Y)
    a1, a2 = math.radians(d1), math.radians(d2)
    Ep = (Sp[0] + sgn * UP * math.sin(a1), Sp[1] + UP * math.cos(a1))
    Wp = (Ep[0] + sgn * LO * math.sin(a2), Ep[1] + LO * math.cos(a2))
    return Sp, Ep, Wp, (2 * Wp[0] - Ep[0], 2 * Wp[1] - Ep[1])


def _one_handed(prefix, arms, sign_svg, extra_before_arm='', **kw):
    """Front-view chick whose LEFT wing-hand grips a pole: thumb behind the pole,
    mitten in front, the sign between them.  Left arm chain goes last."""
    parts = build_view('front', arms=arms, grip=('L',), **kw)
    Sp, Ep, Wp, Hp = arms['L']
    left = [p for p in parts if p[0] in ('arm_lower_L', 'arm_upper_L')]
    rest = [p for p in parts if p[0] not in ('hand_L', 'arm_lower_L', 'arm_upper_L')]
    seq = rest
    if extra_before_arm:
        seq = seq + [('arm_lower_L_telescope', extra_before_arm, '')]
    seq = seq + left + [('hand_L_thumb', place(art_thumb(True), Wp, Hp, True), ''),
                        ('sign', sign_svg, ''),
                        ('hand_L', place(art_mitten(True), Wp, Hp, True), '')]
    return seq


def pose_holding_sign():
    """Owner decision 2026-11-20 (STYLE.md, last section): signs are held
    ONE-handed at the side on a long pole, never over the screen; the free wing
    gestures.  Second small figure: the telescoping-forearm flourish."""
    W, H, oy, tip = 600, 420, 70, 7
    gy = GY + oy
    body = f'<line x1="16" y1="{gy}" x2="{W-16}" y2="{gy}" stroke="{GROUND}" stroke-width="2"/>'
    # --- standard hold -------------------------------------------------------
    th = math.radians(9)
    u = (math.sin(th), -math.cos(th))
    SL = (100 + SH_X, SH_Y)
    G = (170, 217)                                   # grip point on the pole
    WL = (G[0] - 8, G[1])
    arms = {'L': (SL, ik(SL, WL, +1), WL, G), 'L_mirror': True,
            'R': _raised(-1, 95, 125), 'R_mirror': False}
    below = (GY - 2 + tip - G[1]) / math.cos(th)     # pole foot rests on the ground
    seq = _one_handed('pose', arms, sign(G, u, below + 172, below), expr='eager', head_rot=-6, tip=tip)
    ox = 30
    for sx in (-1, 1):                               # bounce ticks
        x = ox + 100 + sx * 50
        body += stroke(f'M{x},{gy-4} L{x+sx*9},{gy-9}', '#9FB3BD', 4)
        body += stroke(f'M{x+sx*3},{gy-13} L{x+sx*10},{gy-20}', '#9FB3BD', 4)
    body += emit('pose', seq, f'translate({ox},{oy}) translate(0,{-tip})')
    body += label(ox + 130, H - 26, 'STANDARD HOLD', 11, '700')
    body += label(ox + 130, H - 11, 'one wing-hand on a long pole at its side; the other free to wave', 10.5)
    # --- flourish: telescoping forearm --------------------------------------
    th2 = math.radians(20)
    u2 = (math.sin(th2), -math.cos(th2))
    E = (SL[0] + UP, SL[1])
    at = lambda d: (E[0] + u2[0] * d, E[1] + u2[1] * d)
    Wt = at(122)
    G2 = (Wt[0] + 7, Wt[1] - 1.5)
    tele = capsule(at(84), at(122), 6.5, WS) + capsule(at(48), at(90), 8.5, WS) + capsule(at(12), at(54), 10.5, WS)
    arms2 = {'L': (SL, E, at(LO), G2), 'L_mirror': True}
    parts = build_view('front', expr='eager', arms=arms2, grip=('L',), head_rot=-9, tip=tip)
    left = [p for p in parts if p[0] in ('arm_lower_L', 'arm_upper_L')]
    rest = [p for p in parts if p[0] not in ('hand_L', 'arm_lower_L', 'arm_upper_L')]
    seq2 = (rest + [('arm_lower_L_telescope', tele, '')] + left
            + [('hand_L_thumb', place(art_thumb(True), Wt, G2, True), ''),
               ('sign', sign(G2, (0, -1), 78, 13), ''),
               ('hand_L', place(art_mitten(True), Wt, G2, True), '')])
    sc, tx = 0.62, 372
    body += emit('flourish', seq2, f'translate({tx},{n(gy - GY*sc)}) scale({sc}) translate(0,{-tip})')
    for d in ('M92,-58 L92,-78', 'M250,-58 L250,-78', 'M171,-66 L171,-88'):
        body += f'<g transform="translate({tx},{n(gy - GY*sc)}) scale({sc})">{stroke(d, "#9FB3BD", 5)}</g>'
    body += label(tx + 95, H - 26, 'FLOURISH (rare)', 11, '700')
    body += label(tx + 95, H - 11, 'forearm telescopes and thrusts the sign high', 10.5)
    write('pose-holding-sign.svg', doc(W, H, body))


def grip_detail():
    """How the wing tip works as a mitten: open -> closed on a pole."""
    W, H, sc = 520, 250, 2.6
    body = ''
    def wing(x, y, grip):
        Ep, Wp = (0, -LO), (0, 0)
        s = place(art_arm_lower(LO, 16), Ep, Wp)
        th = place(art_thumb(grip), Wp, (0, 1))
        mt = place(art_mitten(grip), Wp, (0, 1))
        pole = ''
        if grip:
            pole = toned('M-34,1.5 L34,1.5 L34,10.5 L-34,10.5 Z', WS, WD, dy=3)
        return f'<g transform="translate({x},{y}) scale({sc})">{s}{th}{pole}{mt}</g>'
    body += wing(120, 105, False) + wing(385, 105, True)
    body += label(120, 200, 'OPEN', 12, '700') + label(385, 200, 'CLOSED ON A POLE', 12, '700')
    body += label(120, 217, 'hand_* = three fused feather-fingers (the mitten)', 10.5)
    body += label(120, 231, 'plus one short thumb feather on the leading edge', 10.5)
    body += label(385, 217, 'thumb swings under and behind the pole;', 10.5)
    body += label(385, 231, 'the three fingers curl over the front of it', 10.5)
    write('detail-wing-grip.svg', doc(W, H, body))


def prop_eggshell():
    fw, W, H, oy = 230, 4 * 230 + 20, 372, 30
    body = f'<line x1="14" y1="{GY+oy}" x2="{W-14}" y2="{GY+oy}" stroke="{GROUND}" stroke-width="2"/>'
    tick = lambda d: stroke(d, '#9FB3BD', 4)
    RY = GY - LOW_DEPTH - SW / 2       # rim line when the shell sits on the ground
    # 0: the prop alone
    x0 = 15
    body += (f'<g id="eggshell_lower" transform="translate({x0},{oy})">'
             f'<g id="eggshell_lower-back" data-part="eggshell_lower_back">{eggshell_lower_back(ry=RY)}</g>'
             f'<g id="eggshell_lower-front" data-part="eggshell_lower_front">{eggshell_lower_front(ry=RY)}</g></g>')
    body += label(x0 + 100, 338 + oy - 20, 'PROP — lower shell half', 11, '700')
    body += label(x0 + 100, 338 + oy - 5, 'rim teeth point up and mesh with the cap', 10.5)
    # 1: lands (closed egg, squashed, lamp forward, tuft poking out of the top)
    x1 = x0 + fw + 10
    dy = RY - 137
    cap = build_view('front', only=('tuft', 'eggshell', 'lamp'))
    egg = (eggshell_lower_back(ry=RY) + emit('f1cap', cap, f'translate(0,{n(dy)})') + eggshell_lower_front(ry=RY))
    body += f'<g transform="translate({x1},{oy}) translate(100,{GY}) scale(1.07,0.92) translate(-100,{-GY})">{egg}</g>'
    g = f'<g transform="translate({x1},{oy})">'
    g += tick('M22,279 L8,273') + tick('M178,279 L192,273') + tick('M28,268 L18,258') + tick('M172,268 L182,258')
    g += tick('M70,26 L70,48') + tick('M100,14 L100,40') + tick('M130,26 L130,48') + '</g>'
    body += g + label(x1 + 100, 338 + oy - 20, '1  SHELL LANDS', 11, '700') + label(x1 + 100, 338 + oy - 5, 'drops from above, squashes on impact', 10.5)
    # 2: wobbles (tilted; cap lifts; eyes peek over the rim)
    x2 = x1 + fw
    hd = build_view('front', expr='neutral', only=HEAD_PARTS, opening=0)
    inner = (eggshell_lower_back(ry=RY) + emit('f2head', hd, f'translate(0,{n(RY-137-50)})') + eggshell_lower_front(ry=RY))
    body += f'<g transform="translate({x2},{oy}) rotate(11 100 {GY})">{inner}</g>'
    g = f'<g transform="translate({x2},{oy})">'
    g += tick('M10,214 Q2,236 10,258') + tick('M197,196 Q207,222 199,248') + tick('M-2,224 Q-8,236 -2,250') + '</g>'
    body += g + label(x2 + 100, 338 + oy - 20, '2  SHELL WOBBLES', 11, '700') + label(x2 + 100, 338 + oy - 5, 'rocks, the cap lifts, two eyes peek out', 10.5)
    # 3: pops out
    x3 = x2 + fw
    def up_arm(sgn):
        Sp = (100 + sgn * SH_X, SH_Y)
        a1, a2 = math.radians(82), math.radians(104)
        Ep = (Sp[0] + sgn * UP * math.sin(a1), Sp[1] + UP * math.cos(a1))
        Wp = (Ep[0] + sgn * LO * math.sin(a2), Ep[1] + LO * math.cos(a2))
        return Sp, Ep, Wp, (2 * Wp[0] - Ep[0], 2 * Wp[1] - Ep[1])
    arms = {'R': up_arm(-1), 'R_mirror': False, 'L': up_arm(+1), 'L_mirror': True}
    ch = build_view('front', expr='eager', arms=arms)
    lift = -64
    inner = eggshell_lower_back(ry=RY) + emit('f3chick', ch, f'translate(0,{lift})') + eggshell_lower_front(ry=RY)
    body += f'<g transform="translate({x3},{oy})">{inner}'
    body += tick('M22,150 L8,142') + tick('M178,150 L192,142') + tick('M30,170 L14,170') + tick('M170,170 L186,170')
    body += tick('M50,6 L42,-8') + tick('M150,6 L158,-8') + '</g>'
    body += label(x3 + 100, 338 + oy - 20, '3  CHICK POPS OUT', 11, '700') + label(x3 + 100, 338 + oy - 5, 'cap on its head, wings flung up, beak open', 10.5)
    write('prop-eggshell.svg', doc(W, H, body))


if __name__ == '__main__':
    turnaround()
    expressions()
    pose_holding_sign()
    grip_detail()
    prop_eggshell()
    print('ok')

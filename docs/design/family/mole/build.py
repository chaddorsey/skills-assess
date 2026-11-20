#!/usr/bin/env python3
"""Generator for the MOLE character sheets (Hazbot family).
Run:  python3 build.py     (writes the SVGs next to this file and renders PNGs with rsvg-convert)
All coordinates are in the shared 200x300 view box of ../STYLE.md, ground y=285, centre x=100.
The mole uses the shared plan scaled uniformly by S=0.85 about the ground point (100,285).
"""
import math, os, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
S = 0.85
OUT = '#070D28'; SW = 5
SL_L, SL_B, SL_S = '#C9CFDA', '#7C879B', '#474F63'
PK_L, PK, PK_S = '#FFC9DB', '#FF8FB3', '#D45C86'
VF, VF_S, SC, SC_T = '#2BB3EF', '#007EC4', '#96F1FF', '#3ACDDD'
WH, WH_S = '#FFFFFF', '#D6E8E8'
GREEN, YELLOW = '#00EF00', '#EDE600'
DIRT_L, DIRT, DIRT_S, HOLE = '#D9A066', '#A8703A', '#6E4320', '#2A1A10'

def plan(x, y):
    """shared-plan point -> mole point"""
    return (100 + S * (x - 100), 285 + S * (y - 285))

HC = plan(100, 95); NECK = plan(100, 160)
SH_IL, SH_IR = plan(58, 174), plan(142, 174)      # image-left / image-right shoulder (front view)
HIP_IL, HIP_IR = plan(82, 235), plan(118, 235)
ARM = 30 * S; THIGH = 22 * S; SHIN = 20 * S
TAILROOT = plan(100, 228)

SIL = False
_uid = [0]
def uid():
    _uid[0] += 1
    return 'c%d' % _uid[0]
def c(col):
    if col == 'none': return 'none'
    return '#000000' if SIL else col

def f(v): return ('%.2f' % v).rstrip('0').rstrip('.')
NSS = False
def P(d, fill, stroke=OUT, sw=SW, extra=''):
    if NSS: extra += ' vector-effect="non-scaling-stroke"'
    s = '' if stroke == 'none' else ' stroke="%s" stroke-width="%s" stroke-linejoin="round" stroke-linecap="round"' % (c(stroke), f(sw))
    return '<path d="%s" fill="%s"%s%s/>' % (d, c(fill), s, extra)
def line(d, col, sw):
    return '<path d="%s" fill="none" stroke="%s" stroke-width="%s" stroke-linecap="round" stroke-linejoin="round"%s/>' % (d, c(col), f(sw), ' vector-effect="non-scaling-stroke"' if NSS else '')
def ell(cx, cy, rx, ry=None):
    ry = rx if ry is None else ry
    return 'M %s,%s a %s,%s 0 1,0 %s,0 a %s,%s 0 1,0 %s,0 Z' % (f(cx - rx), f(cy), f(rx), f(ry), f(2 * rx), f(rx), f(ry), f(-2 * rx))
def rr(x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    return ('M %s,%s h %s a %s,%s 0 0 1 %s,%s v %s a %s,%s 0 0 1 %s,%s h %s a %s,%s 0 0 1 %s,%s v %s a %s,%s 0 0 1 %s,%s Z' %
            (f(x + r), f(y), f(w - 2 * r), f(r), f(r), f(r), f(r), f(h - 2 * r), f(r), f(r), f(-r), f(r),
             f(-(w - 2 * r)), f(r), f(r), f(-r), f(-r), f(-(h - 2 * r)), f(r), f(r), f(r), f(-r)))

def shape(d, base, shadow=None, dx=0, dy=-6, inner='', sw=SW):
    """Outlined flat shape. If `shadow` is given, a shadow band shows where the shape,
    shifted by (dx,dy), does not cover itself. `inner` is extra markup clipped to the shape."""
    i = uid()
    o = '<clipPath id="%s"><path d="%s"/></clipPath>' % (i, d)
    if shadow:
        o += P(d, shadow, 'none')
        o += '<g clip-path="url(#%s)"><path d="%s" fill="%s" transform="translate(%s,%s)"/>%s</g>' % (i, d, c(base), f(dx), f(dy), inner)
    else:
        o += P(d, base, 'none')
        if inner: o += '<g clip-path="url(#%s)">%s</g>' % (i, inner)
    o += P(d, 'none', OUT, sw)
    return o

PFX = ''
def G(name, content, tf=None):
    """named part group. `data-part` is the STYLE.md part name; `id` adds a per-view prefix so ids stay unique in one file."""
    return '<g id="%s" data-part="%s"%s>%s</g>' % (PFX + name, name, (' transform="%s"' % tf) if tf else '', content)
def scoped(prefix, fn, *a, **k):
    global PFX
    old, PFX = PFX, prefix
    try: return fn(*a, **k)
    finally: PFX = old
def at(x, y, a=0, sx=1, sy=1):
    t = 'translate(%s,%s)' % (f(x), f(y))
    if a: t += ' rotate(%s)' % f(a)
    if sx != 1 or sy != 1: t += ' scale(%s,%s)' % (f(sx), f(sy))
    return t
def end(p, L, a):
    r = math.radians(a)
    return (p[0] - L * math.sin(r), p[1] + L * math.cos(r))

HIPC = (100, 285 + S * (235 - 285))
def rot(p, a, o):
    r = math.radians(a); dx, dy = p[0] - o[0], p[1] - o[1]
    return (o[0] + dx * math.cos(r) - dy * math.sin(r), o[1] + dx * math.sin(r) + dy * math.cos(r))
def add(p, v): return (p[0] + v[0], p[1] + v[1])
def ang(v): return math.degrees(math.atan2(-v[0], v[1]))

# ---------------------------------------------------------------- limbs (local coords: pivot at 0,0, pointing +y)
def limb(L, w, hl=True):
    d = rr(-w / 2, -w / 2, w, L + w, w / 2)
    inner = line('M %s,0 v %s' % (f(-w / 2 + 5.5), f(L)), SL_L, 3) if hl else ''
    return shape(d, SL_B, SL_S, dx=-4, dy=0, inner=inner)

def claws(w=46, n=3):
    """open digging claws: three pink shovel teeth fanned out, roots hidden under the palm's knuckle bar"""
    h = w / 2; hw = 6.6 if w >= 44 else 5.6
    xs = [(-h + 8.5) + i * ((w - 17) / (n - 1)) for i in range(n)]
    o = ''
    for i, x in enumerate(xs):
        mid = 0 < i < n - 1
        tip = 66 if mid else 61
        fan = 0 if mid else (15 if i == 0 else -15)
        d = 'M %s,20 L %s,%s Q %s,%s %s,%s L %s,20 Z' % (f(x - hw), f(x - hw + 1.6), f(tip - 17), f(x), f(tip + 7), f(x + hw - 1.6), f(tip - 17), f(x + hw))
        t = shape(d, PK, PK_S, dx=-3.2, dy=0, inner=line('M %s,36 v %s' % (f(x - hw + 4.2), f(tip - 17 - 38)), PK_L, 2.4))
        o += '<g transform="rotate(%s %s 24)">%s</g>' % (f(fan), f(x), t)
    return o
def claws_closed(w=46, n=3):
    """claws folded back over a pole lying across the palm at local y~20"""
    h = w / 2
    xs = [(-h + 8.5) + i * ((w - 17) / (n - 1)) for i in range(n)]
    return ''.join(shape(rr(x - 6.6, 8, 13.2, 24, 6.6), PK, PK_S, dx=-3.2, dy=0, inner=line('M %s,15 v 10' % f(x - 2.4), PK_L, 2.4)) for x in xs)
def palm(w=46):
    h = w / 2
    d = ('M -8,-5 C -8,4 %s,2 %s,14 L %s,23 Q %s,31 %s,31 L %s,31 Q %s,31 %s,23 L %s,14 C %s,2 8,4 8,-5 Q 0,-10 -8,-5 Z' %
         (f(-h), f(-h), f(-h), f(-h), f(-h + 8), f(h - 8), f(h), f(h), f(h), f(h)))
    inner = P(rr(-h - 2, 22.5, w + 4, 12, 0), SL_S, 'none') + line('M %s,15 C %s,8 -7,7 -5,4' % (f(-h + 6), f(-h + 6)), SL_L, 3)
    return shape(d, SL_B, None, inner=inner)
def foot_front(w=30, h=15):
    return shape(rr(-w / 2, -h, w, h, h / 2), SL_S, None, inner=line('M %s,%s h %s' % (f(-w / 2 + 7), f(-h + 4.8), f(w - 15)), SL_B, 3))
def foot_side(L=32, h=15, heel=10):
    return shape(rr(-(L - heel), -h, L, h, h / 2), SL_S, None, inner=line('M %s,%s h %s' % (f(-(L - heel) + 7), f(-h + 4.8), f(L - 15)), SL_B, 3))

def arm_parts(tag, sh, v1, v2, a3, w=46, closed=False, tele=0):
    """tele > 0: the forearm telescopes; an inner tube of that length carries the wrist further along the forearm."""
    w = w or 46
    el = add(sh, v1); wr0 = add(el, v2); L2 = math.hypot(*v2)
    u = (v2[0] / L2, v2[1] / L2)
    wr = (wr0[0] + u[0] * tele, wr0[1] + u[1] * tele)
    tube = ''
    if tele:
        tube = shape(rr(-5.5, -4, 11, tele + 8, 5.5), WH_S, '#9FB6B6', dx=-3, dy=0, inner=line('M -1.5,2 v %s' % f(tele - 2), WH, 2.4))
        tube += shape(rr(-8, tele * 0.45 - 4, 16, 8, 4), SL_L, None)
        tube = G('arm_tele_' + tag, tube, at(wr0[0], wr0[1], ang(v2)))
    return {
        'arm_upper_' + tag: G('arm_upper_' + tag, limb(math.hypot(*v1), 20), at(sh[0], sh[1], ang(v1))),
        'arm_tele_' + tag: tube,
        'arm_lower_' + tag: G('arm_lower_' + tag, limb(L2, 19), at(el[0], el[1], ang(v2))),
        'claws_' + tag: G('claws_' + tag, claws_closed(w) if closed else claws(w), at(wr[0], wr[1], a3)),
        'hand_' + tag: G('hand_' + tag, palm(w), at(wr[0], wr[1], a3)),
    }
def leg_parts(tag, hip, v1, v2, foot, foot_dx=0):
    kn = add(hip, v1); an = add(kn, v2)
    return {
        'leg_upper_' + tag: G('leg_upper_' + tag, limb(math.hypot(*v1), 23, hl=False), at(hip[0], hip[1], ang(v1))),
        'leg_lower_' + tag: G('leg_lower_' + tag, limb(math.hypot(*v2), 20, hl=False), at(kn[0], kn[1], ang(v2))),
        'foot_' + tag: G('foot_' + tag, foot, at(an[0] + foot_dx, 285)),
    }

# ---------------------------------------------------------------- FACE
# The visor is the family visor (frame, lower shadow band, screen, darker top band) pinched top and
# bottom into two goggle lobes: one continuous screen, so a pictogram can still span it.
FRAME_D = ('M 100,90 C 106,85 116,83 126,83 C 142,83 153,96 153,114 C 153,132 142,145 126,145 '
           'C 115,145 106,142 100,137 C 94,142 85,145 74,145 C 58,145 47,132 47,114 C 47,96 58,83 74,83 C 84,83 94,85 100,90 Z')
SCREEN_D = ('M 100,98.5 C 106,94 115,92 125,92 C 137,92 144.5,101 144.5,114 C 144.5,127 137,136 125,136 '
            'C 115,136 106,133.5 100,129 C 94,133.5 85,136 75,136 C 63,136 55.5,127 55.5,114 C 55.5,101 63,92 75,92 C 85,92 94,94 100,98.5 Z')
FRAME_Q = ('M 70,90 C 76,85 88,83 98,83 C 113,83 123,96 123,114 C 123,132 113,145 98,145 C 86,145 78,142 72,137 '
           'C 67,142 60,145 53,145 C 42,145 35,132 35,114 C 35,96 42,83 53,83 C 60,83 66,85 70,90 Z')
SCREEN_Q = ('M 70,98.5 C 76,94 87,92 97,92 C 108,92 114.5,101 114.5,114 C 114.5,127 108,136 97,136 C 87,136 78,133.5 72,129 '
            'C 67,133.5 61,136 54,136 C 47,136 43,127 43,114 C 43,101 47,92 54,92 C 60,92 66,94 70,98.5 Z')
EYE_L, EYE_R = (77, 114), (123, 114)   # image-left / image-right

def eye(x, y, r=8.5, hl=True, sx=1.0):
    o = '<ellipse cx="%s" cy="%s" rx="%s" ry="%s" fill="%s"/>' % (f(x), f(y), f(r * sx), f(r), c('#000000'))
    if hl: o += '<circle cx="%s" cy="%s" r="%s" fill="%s"/>' % (f(x - r * 0.33 * sx), f(y - r * 0.36), f(r * 0.36 * min(1, sx + 0.1)), c('#FFFFFF'))
    return o
def ink(d, sw=3.4, fill='none', col='#000000'):
    return '<path d="%s" fill="%s" stroke="%s" stroke-width="%s" stroke-linecap="round" stroke-linejoin="round"/>' % (d, c(fill), c(col), f(sw))

def screen_content(expr):
    (lx, ly), (rx_, ry_) = EYE_L, EYE_R
    o = ''
    if expr == 'neutral':
        o += eye(lx, ly) + eye(rx_, ry_)
        o += ink('M 70,100.5 q 5,-3.5 11,-1.5 M 119,99 q 6,-2 11,1.5')
        o += ink('M 94.5,118 q 5.5,6 11,0')
    elif expr == 'eager':
        o += eye(lx, ly - 0.5, 10.5) + eye(rx_, ry_ - 0.5, 10.5)
        for (x, y) in ((lx, ly), (rx_, ry_)):
            o += '<circle cx="%s" cy="%s" r="1.9" fill="%s"/>' % (f(x + 4), f(y + 4), c('#FFFFFF'))
        o += ink('M 68,98.5 q 6,-5 12,-2.5 M 120,96 q 6,-2.5 12,2.5')
        o += ink('M 92.5,116 h 15 q -1,10 -7.5,10 q -6.5,0 -7.5,-10 Z', 3.2, '#000000')
        o += '<path d="M 96.5,122.5 q 3.5,-2.5 7,0 q -1,3 -3.5,3 q -2.5,0 -3.5,-3 Z" fill="%s"/>' % c(PK)
    elif expr == 'thinking':
        for (x, y) in ((lx, ly + 1), (rx_, ry_ + 1)):
            o += ink(rr(x - 9.5, y - 3.2, 19, 6.4, 3.2), 0.1, '#000000')
            o += '<circle cx="%s" cy="%s" r="1.5" fill="%s"/>' % (f(x - 3.5), f(y - 0.6), c('#FFFFFF'))
            o += ink('M %s,%s q 9.5,5 19,0' % (f(x - 9.5), f(y + 7.5)), 2.8)
        o += ink('M 68.5,104 q 7,1.5 13.5,4.5 M 118,105 q 6,-4.5 13,-4')
        o += ink('M 96,121.5 q 3,-2.5 6,0 t 6,-0.5', 3.2)
    elif expr == 'surprised':
        o += eye(lx, ly + 1, 6.2) + eye(rx_, ry_ + 1, 6.2)
        o += ink('M 69,99 q 7,-6 14,-2 M 117,97 q 7,-4 14,2')
        o += ink(ell(100, 122, 3.6, 4.6), 3.2, '#000000')
    elif expr == 'deflated':
        for (x, y) in ((lx, ly + 3), (rx_, ry_ + 3)):
            i = uid()
            o += '<clipPath id="%s"><rect x="%s" y="%s" width="24" height="14"/></clipPath>' % (i, f(x - 12), f(y - 1.5))
            o += '<g clip-path="url(#%s)">%s</g>' % (i, eye(x, y, 8.5, hl=False))
            o += ink('M %s,%s h 19' % (f(x - 9.5), f(y - 1.5)), 3.2)
            o += '<circle cx="%s" cy="%s" r="1.8" fill="%s"/>' % (f(x - 3), f(y + 2.6), c('#FFFFFF'))
        o += ink('M 69,103.5 q 6,-4.5 12.5,-5.5 M 118.5,98 q 6.5,1 12.5,5.5')
        o += ink('M 95,123.5 q 5,-4.5 10,0', 3.2)
    elif expr == 'pictogram':
        o += '<circle cx="80" cy="112" r="12.5" fill="%s" stroke="%s" stroke-width="5"/>' % (c('#FFFFFF'), c('#000000'))
        o += ink('M 74.5,108 q 2.5,-4 7.5,-4', 2.6, col=SC_T)
        o += ink('M 90.5,120 L 127,129.5', 7.5)
    elif expr == 'quarter':     # three-quarter view: far (image-left) eye foreshortened
        o += eye(55, 114, 8.5, sx=0.74) + eye(95, 114)
        o += ink('M 50,100.5 q 4,-3 8,-1.5 M 90,99 q 6,-2 11,1.5')
        o += ink('M 68,118.5 q 4.5,5.5 9.5,0')
    return o

def face(expr='neutral', frame=FRAME_D, screen=SCREEN_D):
    i = uid()
    o = shape(frame, VF, VF_S, dy=-5)
    o += '<clipPath id="%s"><path d="%s"/></clipPath>' % (i, screen)
    o += P(screen, SC, 'none')
    o += '<g clip-path="url(#%s)"><rect x="30" y="88" width="130" height="10.5" fill="%s"/>%s</g>' % (i, c(SC_T), screen_content(expr))
    o += P(screen, 'none', OUT, 4)
    return o
def face_side():
    inner = P(rr(-12, -24, 8, 48, 3), SC, 'none') + P(rr(-12, -24, 8, 7, 0), SC_T, 'none')
    return '<g transform="%s">%s</g>' % (at(55.5, 113, 18), shape(rr(-9.5, -32, 19, 64, 8.5), VF, VF_S, dy=-5, inner=inner))

# ---------------------------------------------------------------- HEAD, SNOUT, HARD HAT, LAMP
STRAP = '<rect x="20" y="107.5" width="160" height="12" fill="%s" stroke="%s" stroke-width="4"/>'
def strap(): return STRAP % (c(VF_S), c(OUT))
HEAD_D = 'M 100,66 C 138,66 164,82 164,108 C 164,140 138,174 100,182 C 62,174 36,140 36,108 C 36,82 62,66 100,66 Z'
HEAD_Q = 'M 94,66 C 132,66 157,84 157,110 C 157,142 134,174 98,182 C 64,176 32,144 32,110 C 32,84 56,66 94,66 Z'
HEAD_S = ('M 98,66 C 126,66 147,88 147,116 C 147,146 134,170 110,178 C 92,184 66,189 40,190 C 28,190 24,179 28,170 '
          'C 33,161 42,151 47,142 L 66,84 C 70,73 82,66 98,66 Z')
def head_front(): return shape(HEAD_D, SL_B, SL_S, dy=-6, inner=strap())
def head_back(): return shape(HEAD_D, SL_B, SL_S, dy=-6, inner=strap() + line('M 46,128 C 50,140 56,150 64,158', SL_L, 4))
def head_quarter(): return shape(HEAD_Q, SL_B, SL_S, dy=-6, inner=strap())
def head_side(): return shape(HEAD_S, SL_B, SL_S, dy=-6, inner=strap() + line('M 133,128 C 131,142 125,154 116,163', SL_L, 4))

def dots(pts): return ''.join('<circle cx="%s" cy="%s" r="2.1" fill="%s"/>' % (f(x), f(y), c(SL_S)) for (x, y) in pts)
def nose(x, y, rx=14.5, ry=11.5):
    return shape(ell(x, y, rx, ry), PK, PK_S, dy=-4, inner='<ellipse cx="%s" cy="%s" rx="4.6" ry="3.2" fill="%s"/>' % (f(x - rx * 0.34), f(y - ry * 0.43), c(WH)))
def snout_front():
    d = 'M 75,142 C 75,131 125,131 125,142 C 125,166 118,193 100,193 C 82,193 75,166 75,142 Z'
    return shape(d, SL_L, SL_B, dy=-5, inner=dots(((85, 151), (115, 151), (87, 160), (113, 160)))) + nose(100, 177.5, 15.5, 12.5)
def snout_quarter():
    d = 'M 49,146 C 51,133 93,133 95,146 C 96,164 84,194 60,194 C 39,194 43,168 49,146 Z'
    return shape(d, SL_L, SL_B, dy=-5, inner=dots(((57, 151), (84, 153), (79, 162)))) + nose(57, 178.5, 14.5, 12)
def snout_side():
    d = 'M 54,136 C 48,148 36,159 27,169 C 22,180 28,191 39,191 C 58,190 78,187 88,181 C 88,164 74,144 54,136 Z'
    return shape(d, SL_L, SL_B, dy=-5, inner=dots(((56, 159), (64, 167), (53, 169)))) + nose(30.5, 177.5, 12, 12)

def pink_band(y=57): return '<rect x="10" y="%s" width="180" height="10" fill="%s" stroke="%s" stroke-width="4"/>' % (f(y), c(PK), c(OUT))
def hardhat_front(back=False):
    o = shape(rr(91, 36, 18, 14, 6), SL_L, SL_B, dy=-4)                        # crown ridge, seen end-on
    o += shape('M 47,82 C 47,56 70,42 100,42 C 130,42 153,56 153,82 Z', SL_L, SL_B, dy=-5,
               inner=pink_band() + line('M 57,52 C 61,48 66,46 72,45', WH, 3.5))
    if back: o += shape(rr(89, 53.5, 22, 17, 5), SL_S, None, inner=line('M 96,62 h 8', SL_L, 3))   # strap buckle
    o += shape(rr(45, 75, 110, 12, 6), SL_L, SL_B, dy=-4)                       # rim / peak, seen edge-on
    return o
def hardhat_quarter():
    o = shape(rr(82, 36, 26, 14, 6), SL_L, SL_B, dy=-4)
    o += shape('M 41,82 C 41,56 64,42 93,42 C 122,42 145,56 145,82 Z', SL_L, SL_B, dy=-5,
               inner=pink_band() + line('M 104,47 C 114,49 122,53 128,58', WH, 3.5))
    o += shape(rr(25, 75, 123, 12, 6), SL_L, SL_B, dy=-4)
    return o
def hardhat_side():
    o = shape('M 70,60 C 76,31 128,31 134,60 Z', SL_L, SL_B, dy=-4)              # crown ridge, seen side-on
    o += shape('M 57,82 C 57,56 76,42 102,42 C 128,42 147,56 147,82 Z', SL_L, SL_B, dy=-5,
               inner=pink_band() + line('M 112,48 C 122,50 131,55 136,61', WH, 3.5))
    o += shape(rr(31, 75, 119, 12, 6), SL_L, SL_B, dy=-4)                       # rim with the peak reaching forward
    return o
def lens(x, y, rx, ry):
    return shape(ell(x, y, rx, ry), WH_S, None, inner='<ellipse cx="%s" cy="%s" rx="%s" ry="%s" fill="%s"/>' % (f(x - 1.6), f(y - 2), f(rx - 3.2), f(ry - 3.2), c(WH)))
def lamp_front(x=100, y=61): return shape(rr(x - 15, y - 14, 30, 28, 7), SL_S, None) + lens(x, y, 10.5, 10.5)
def lamp_quarter(x=70, y=61): return shape(rr(x - 12, y - 14, 27, 28, 7), SL_S, None) + lens(x - 1, y, 9, 10.5)
def lamp_side(): return lens(49, 61, 8.5, 10.5) + shape(rr(50, 47, 15, 28, 5), SL_S, None)

# ---------------------------------------------------------------- TORSO, TAIL
TORSO_D = ('M 100,180 C 116,180 131,184 138,198 C 144,212 164,222 164,238 C 164,252 142,258 100,258 '
           'C 58,258 36,252 36,238 C 36,222 56,212 62,198 C 69,184 84,180 100,180 Z')
TORSO_S = ('M 100,172 C 118,172 126,182 128,198 C 132,214 146,224 146,238 C 146,252 130,258 102,258 '
           'C 72,258 52,252 52,236 C 52,220 68,212 72,196 C 75,180 84,172 100,172 Z')
def chest(cx=100, sx=1.0, y=203):
    return shape(rr(cx - 13 * sx, y, 26 * sx, 18, 5), WH_S, None, inner=line('M %s,%s h %s' % (f(cx - 5 * sx), f(y + 8.5), f(10 * sx)), OUT, 3.5))
def light(x, y, col, r=5.6):
    return '<circle cx="%s" cy="%s" r="%s" fill="%s" stroke="%s" stroke-width="4"/>' % (f(x), f(y), f(r), c(col), c(OUT))
def torso_front():
    inner = P(ell(100, 238, 38, 27), SL_L, 'none') + line('M 48,232 C 49,222 58,215 63,206', SL_L, 4)
    return shape(TORSO_D, SL_B, SL_S, dy=-6, inner=inner) + chest() + light(76, 213, GREEN) + light(124, 213, YELLOW)
def torso_quarter():
    inner = P(ell(86, 238, 35, 27), SL_L, 'none')
    return shape(TORSO_D, SL_B, SL_S, dy=-6, inner=inner) + chest(81, 0.85) + light(63, 216, GREEN, 5) + light(100, 214, YELLOW)
def torso_side():
    bumps = shape(rr(59, 203, 12, 18, 4), WH_S, None) + light(64.5, 214, YELLOW)
    inner = P(ell(58, 238, 30, 27), SL_L, 'none') + line('M 136,226 C 132,216 124,208 121,198', SL_L, 4)
    return bumps + shape(TORSO_S, SL_B, SL_S, dy=-6, inner=inner)
def torso_back():
    inner = line('M 48,232 C 49,222 58,215 63,206', SL_L, 4)
    o = shape(TORSO_D, SL_B, SL_S, dy=-6, inner=inner)
    o += shape(rr(82, 198, 36, 24, 7), SL_L, None, inner=line('M 92,210 h 16', SL_B, 3.5))    # back hatch
    return o
def tail_stub(x, y, a):
    d = 'M -8,2 C -8,-13 -5,-22 0,-22 C 5,-22 8,-13 8,2 Z'
    tip = '<path d="M -12,-11 h 24 v -16 h -24 Z" fill="%s"/>' % c(PK)
    return G('tail_1', shape(d, SL_S, None, inner=tip), at(x, y, a))
def tail_end_on(x, y):
    return G('tail_1', shape(ell(x, y, 9, 9), SL_S, None, inner='<circle cx="%s" cy="%s" r="4.2" fill="%s"/>' % (f(x), f(y), c(PK))))

# ---------------------------------------------------------------- VIEWS
def assemble(order, parts, inserts=None, only=None):
    o = ''
    for k in order:
        if only is None or k in only: o += parts[k]
        if inserts and k in inserts: o += inserts[k]
    return o

REST_FRONT = {'R': ((-20, 10), (-9, 18.5), 8), 'L': ((20, 10), (9, 18.5), -8)}   # (upper-arm vector, forearm vector, hand angle[, hand width, closed])
ORDER_FRONT = ['tail_1', 'leg_upper_R', 'leg_upper_L', 'leg_lower_R', 'leg_lower_L', 'foot_R', 'foot_L', 'torso',
               'arm_upper_R', 'arm_upper_L', 'arm_lower_R', 'arm_lower_L', 'claws_R', 'claws_L', 'hand_R', 'hand_L',
               'head', 'face', 'snout', 'hardhat', 'lamp']

def view_front(expr='neutral', arms=None, torso_rot=0, head_rot=0, order=None, inserts=None, only=None):
    """FRONT. Character's RIGHT is image-left."""
    a = arms or REST_FRONT
    ttf = 'rotate(%s %s %s)' % (f(torso_rot), f(HIPC[0]), f(HIPC[1])) if torso_rot else None
    htf = ((ttf + ' ') if ttf else '') + ('rotate(%s %s %s)' % (f(head_rot), f(NECK[0]), f(NECK[1])) if head_rot else '')
    htf = htf.strip() or None
    p = {}
    p['tail_1'] = tail_stub(TAILROOT[0], TAILROOT[1] + 14, 0)
    p.update(leg_parts('R', HIP_IL, (-1.3, 18.6), (0.6, 17), foot_front(), -1.5))
    p.update(leg_parts('L', HIP_IR, (1.3, 18.6), (-0.6, 17), foot_front(), 1.5))
    p['torso'] = G('torso', torso_front(), ttf)
    p.update(arm_parts('R', rot(SH_IL, torso_rot, HIPC), *a['R']))  # tuple: v1, v2, hand angle[, width, closed]
    p.update(arm_parts('L', rot(SH_IR, torso_rot, HIPC), *a['L']))
    p['head'] = G('head', head_front(), htf)
    p['face'] = G('face', face(expr), htf)
    p['snout'] = G('snout', snout_front(), htf)
    p['hardhat'] = G('hardhat', hardhat_front(), htf)
    p['lamp'] = G('lamp', lamp_front(), htf)
    return assemble(order or ORDER_FRONT, p, inserts, only)

def view_back():
    """BACK. Character's LEFT is image-left. Arms reach forward, so the torso overlaps them."""
    p = {}
    p['lamp'] = G('lamp', lamp_front()); p['face'] = G('face', face('neutral')); p['snout'] = G('snout', snout_front())
    p['head'] = G('head', head_back()); p['hardhat'] = G('hardhat', hardhat_front(back=True))
    p.update(arm_parts('L', SH_IL, *REST_FRONT['R'])); p.update(arm_parts('R', SH_IR, *REST_FRONT['L']))
    p.update(leg_parts('L', HIP_IL, (-1.3, 18.6), (0.6, 17), foot_front(23), -1.5))
    p.update(leg_parts('R', HIP_IR, (1.3, 18.6), (-0.6, 17), foot_front(23), 1.5))
    p['torso'] = G('torso', torso_back())
    p['tail_1'] = tail_end_on(100, TAILROOT[1] + 3)
    order = ['lamp', 'face', 'snout', 'head', 'hardhat', 'arm_upper_L', 'arm_upper_R', 'arm_lower_L', 'arm_lower_R',
             'claws_L', 'claws_R', 'hand_L', 'hand_R', 'leg_upper_L', 'leg_upper_R', 'leg_lower_L', 'leg_lower_R',
             'foot_L', 'foot_R', 'torso', 'tail_1']
    return assemble(order, p)

LEAN = -12       # forward lean of the torso about the hips, side view (degrees)
def view_side():
    """SIDE, facing image-left: the character's LEFT side is towards the viewer."""
    p = {}
    sh = rot((100, SH_IL[1]), LEAN, HIPC)
    htf = 'translate(-4,0)'
    v1, v2 = (-12, 10), (-15, 18.5)
    p.update(arm_parts('R', add(sh, (-7, 0)), v1, v2, 24, w=36))
    p.update(leg_parts('R', (93, HIPC[1]), (-3, 18.4), (3, 16.8), foot_side(), 0))
    p['tail_1'] = tail_stub(140, 233, 76)
    p['torso'] = G('torso', torso_side(), 'rotate(%s %s %s)' % (LEAN, f(HIPC[0]), f(HIPC[1])))
    p.update(leg_parts('L', (102, HIPC[1]), (-3, 18.4), (3, 16.8), foot_side(), 0))
    p['head'] = G('head', head_side(), htf); p['face'] = G('face', face_side(), htf)
    p['snout'] = G('snout', snout_side(), htf); p['hardhat'] = G('hardhat', hardhat_side(), htf); p['lamp'] = G('lamp', lamp_side(), htf)
    p.update(arm_parts('L', sh, v1, v2, 20, w=38))
    order = ['arm_upper_R', 'arm_lower_R', 'claws_R', 'hand_R', 'leg_upper_R', 'leg_lower_R', 'foot_R', 'tail_1',
             'leg_upper_L', 'leg_lower_L', 'foot_L', 'torso', 'head', 'face', 'snout', 'hardhat', 'lamp',
             'arm_upper_L', 'arm_lower_L', 'claws_L', 'hand_L']
    return assemble(order, p)

YAW_C, YAW_S = 0.82, 0.57     # cos/sin of the ~35 degree turn used for the three-quarter view
def proj(lat, fwd, y): return (100 + lat * YAW_C - fwd * YAW_S, y)
def view_quarter():
    """THREE-QUARTER, front-left: turned ~35 degrees so its LEFT side comes towards the viewer (image-right)."""
    p = {}
    p['tail_1'] = tail_stub(126, 236, 60)
    p.update(leg_parts('R', (87.5, HIPC[1]), (-2, 18.6), (1.5, 17), foot_side(27, 14, 8.5), -1))
    p.update(leg_parts('L', (112.5, HIPC[1]), (-2, 18.6), (1.5, 17), foot_side(27, 14, 8.5), -1))
    p['torso'] = G('torso', torso_quarter(), 'rotate(-6 %s %s)' % (f(HIPC[0]), f(HIPC[1])))
    shR = proj(-35.7, 10.8, 191); shL = proj(35.7, 10.8, 191)
    def pv(lat, fwd, dy): return (lat * YAW_C - fwd * YAW_S, dy)
    p.update(arm_parts('R', shR, pv(-20, 12, 10), pv(-9, 15, 18.5), 16, w=40))
    p.update(arm_parts('L', shL, pv(20, 12, 10), pv(9, 15, 18.5), 2, w=44))
    p['head'] = G('head', head_quarter()); p['face'] = G('face', face('quarter', FRAME_Q, SCREEN_Q))
    p['snout'] = G('snout', snout_quarter()); p['hardhat'] = G('hardhat', hardhat_quarter()); p['lamp'] = G('lamp', lamp_quarter())
    order = ['tail_1', 'leg_upper_R', 'leg_upper_L', 'leg_lower_R', 'leg_lower_L', 'foot_R', 'foot_L', 'torso',
             'arm_upper_R', 'arm_lower_R', 'claws_R', 'hand_R', 'head', 'face', 'snout', 'hardhat', 'lamp',
             'arm_upper_L', 'arm_lower_L', 'claws_L', 'hand_L']
    return assemble(order, p)

# ---------------------------------------------------------------- NEUTRAL TURNAROUND (3D build reference)
# One small 3D skeleton (x = character's left, y = down as in the view box, z = forward) projected to the four
# view angles, so joints, limb lengths and hand orientation agree between views by construction.
# Upright, symmetric, no lean. Head / torso / hat outlines are the per-view drawings placed on the projected pivots.
def cam(yaw):
    r = math.radians(yaw); cs, sn = math.cos(r), math.sin(r)
    return lambda v: (v[0] * cs - v[2] * sn, v[1])
N_SH = (35.7, SH_IL[1], 0.0); N_HIP = (15.3, HIPC[1], 0.0)
N_UP = (18.0, 18.06, 0.0); N_FORE = (14.0, 21.31, 0.0)      # each 25.5 long: an A-pose, arms clear of the body
_phi, _beta = math.radians(48), math.radians(42)            # spade yawed 48 deg out of the frontal plane, pitched 42 deg forward
N_HAND_A = (0.0, math.cos(_beta), math.sin(_beta))          # unit vector wrist -> claw tips
_d0 = (math.cos(_phi), 0.0, -math.sin(_phi)); _k = sum(p * q for p, q in zip(_d0, N_HAND_A))
_d1 = tuple(p - _k * q for p, q in zip(_d0, N_HAND_A)); _n = math.sqrt(sum(p * p for p in _d1))
N_HAND_W = tuple(p / _n for p in _d1)                       # unit vector across the spade, perpendicular to N_HAND_A
def mx(v, sg): return (v[0] * sg, v[1], v[2])
def n_arm(tag, sg, pr):
    global NSS
    sh = pr(mx(N_SH, sg)); sh = (100 + sh[0], sh[1])
    v1 = pr(mx(N_UP, sg)); v2 = pr(mx(N_FORE, sg))
    el = add(sh, v1); wr = add(el, v2)
    wv = pr(mx(N_HAND_W, sg)); av = pr(mx(N_HAND_A, sg))
    # a spade seen nearly edge-on still shows its thickness (about 14 of its 46 width): never thinner than 0.3
    cr = wv[0] * av[1] - wv[1] * av[0]; al = math.hypot(*av)
    if abs(cr) < 0.3 * al:
        sgn = 1 if cr >= 0 else -1; need = (0.3 * al - abs(cr)) / al
        wv = (wv[0] + sgn * need * av[1] / al, wv[1] - sgn * need * av[0] / al)
    m = 'matrix(%s,%s,%s,%s,%s,%s)' % (f(wv[0]), f(wv[1]), f(av[0]), f(av[1]), f(wr[0]), f(wr[1]))
    NSS = True
    cl, pa = claws(46), palm(46)
    NSS = False
    return {'arm_upper_' + tag: G('arm_upper_' + tag, limb(max(math.hypot(*v1), 1), 20), at(sh[0], sh[1], ang(v1))),
            'arm_lower_' + tag: G('arm_lower_' + tag, limb(max(math.hypot(*v2), 1), 19), at(el[0], el[1], ang(v2))),
            'claws_' + tag: G('claws_' + tag, cl, m), 'hand_' + tag: G('hand_' + tag, pa, m)}
def n_leg(tag, sg, pr, foot):
    hip = pr(mx(N_HIP, sg)); hip = (100 + hip[0], hip[1])
    return leg_parts(tag, hip, (0, THIGH), (0, SHIN), foot, 0)
def view_neutral(kind):
    yaw = {'front': 0, 'quarter': 35, 'side': 90, 'back': 180}[kind]
    pr = cam(yaw); p = {}
    if kind == 'front':
        foot = foot_front(); body = (torso_front, head_front, lambda: face('neutral'), snout_front, hardhat_front, lamp_front); htf = None
        p['tail_1'] = tail_stub(TAILROOT[0], TAILROOT[1] + 14, 0)
        order = ORDER_FRONT
    elif kind == 'back':
        foot = foot_front(23); body = (torso_back, head_back, lambda: face('neutral'), snout_front, lambda: hardhat_front(back=True), lamp_front); htf = None
        p['tail_1'] = tail_end_on(100, TAILROOT[1] + 3)
        order = ['lamp', 'face', 'snout', 'head', 'hardhat', 'arm_upper_L', 'arm_upper_R', 'arm_lower_L', 'arm_lower_R',
                 'claws_L', 'claws_R', 'hand_L', 'hand_R', 'leg_upper_L', 'leg_upper_R', 'leg_lower_L', 'leg_lower_R',
                 'foot_L', 'foot_R', 'torso', 'tail_1']
    elif kind == 'side':
        foot = foot_side(); body = (torso_side, head_side, face_side, snout_side, hardhat_side, lamp_side); htf = 'translate(5,0)'
        p['tail_1'] = tail_stub(141, 241, 80)
        order = ['arm_upper_R', 'arm_lower_R', 'claws_R', 'hand_R', 'leg_upper_R', 'leg_lower_R', 'foot_R', 'tail_1',
                 'leg_upper_L', 'leg_lower_L', 'foot_L', 'torso', 'head', 'face', 'snout', 'hardhat', 'lamp',
                 'arm_upper_L', 'arm_lower_L', 'claws_L', 'hand_L']
    else:
        foot = foot_side(27, 15, 8.5); body = (torso_quarter, head_quarter, lambda: face('quarter', FRAME_Q, SCREEN_Q), snout_quarter, hardhat_quarter, lamp_quarter); htf = 'translate(5,0)'
        p['tail_1'] = tail_stub(126, 238, 60)
        order = ['tail_1', 'leg_upper_R', 'leg_upper_L', 'leg_lower_R', 'leg_lower_L', 'foot_R', 'foot_L',
                 'arm_upper_R', 'arm_lower_R', 'torso', 'claws_R', 'hand_R', 'head', 'face', 'snout', 'hardhat', 'lamp',
                 'arm_upper_L', 'arm_lower_L', 'claws_L', 'hand_L']
    for nm, fn in zip(('torso', 'head', 'face', 'snout', 'hardhat', 'lamp'), body):
        p[nm] = G(nm, fn(), None if nm == 'torso' else htf)
    p.update(n_arm('L', 1, pr)); p.update(n_arm('R', -1, pr))
    p.update(n_leg('L', 1, pr, foot)); p.update(n_leg('R', -1, pr, foot))
    return assemble(order, p)

# ---------------------------------------------------------------- SHEETS
BG = '#F4F6F7'
def label(x, y, t, size=13, weight='700', col='#16323f', anchor='middle'):
    return '<text x="%s" y="%s" text-anchor="%s" font-family="Helvetica,Arial,sans-serif" font-size="%s" font-weight="%s" fill="%s">%s</text>' % (f(x), f(y), anchor, size, weight, col, t)
def svg(W, H, body):
    return '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d"><rect width="%d" height="%d" fill="%s"/>%s</svg>\n' % (W, H, W, H, W, H, BG, body)
def write(name, content, zoom=2):
    path = os.path.join(HERE, name)
    open(path, 'w').write(content)
    subprocess.run(['rsvg-convert', '-z', str(zoom), path, '-o', path[:-4] + '.png'], check=True)

def turnaround(sil=False, neutral=False):
    global SIL
    SIL = sil
    views = [('FRONT', view_front, 'view_front'), ('THREE-QUARTER', view_quarter, 'view_three_quarter'),
             ('SIDE', view_side, 'view_side'), ('BACK', view_back, 'view_back')]
    if neutral:
        views = [(n + ' (neutral)', (lambda k=k: view_neutral(k)), g) for (n, _, g), k in zip(views, ('front', 'quarter', 'side', 'back'))]
    W, H, pad, top = 4 * 200 + 5 * 16, 345, 16, 14
    body = '<path d="M 8,%s H %s" stroke="%s" stroke-width="2.5" stroke-linecap="round"/>' % (f(top + 285), W - 8, '#9AA8B0')
    for i, (name, fn, gid) in enumerate(views):
        x = pad + i * (200 + pad)
        if not sil: body += '<rect x="%d" y="%d" width="200" height="300" fill="none" stroke="#DCE3E7" stroke-width="1"/>' % (x, top)
        body += G(gid, scoped(gid[5:] + '__', fn), at(x, top))
        body += label(x + 100, top + 318, name, 12)
    SIL = False
    return svg(W, H, body)


# ---------------------------------------------------------------- EXPRESSIONS (head only, front)
def head_only(expr):
    return (G('head', head_front()) + G('face', face(expr)) + G('snout', snout_front()) +
            G('hardhat', hardhat_front()) + G('lamp', lamp_front()))
def expressions():
    cells = [('neutral', 'NEUTRAL', ''), ('eager', 'EAGER', ''), ('thinking', 'THINKING', 'squints, leans in'),
             ('surprised', 'SURPRISED', ''), ('deflated', 'DEFLATED', ''), ('pictogram', 'PICTOGRAM', 'screen shows a magnifying glass')]
    cw, ch = 230, 225
    body = ''
    for i, (e, name, sub) in enumerate(cells):
        cx = 20 + (i % 3) * cw + cw / 2; cy = 14 + (i // 3) * ch
        clip = uid()
        body += '<clipPath id="%s"><rect x="%s" y="%s" width="%s" height="%s"/></clipPath>' % (clip, f(cx - cw / 2 + 4), f(cy), f(cw - 8), f(ch - 42))
        body += '<rect x="%s" y="%s" width="%s" height="%s" rx="10" fill="#FFFFFF" stroke="#DCE3E7" stroke-width="1"/>' % (f(cx - cw / 2 + 4), f(cy), f(cw - 8), f(ch - 42))
        tf = at(cx - 100, cy - 22)
        if e == 'thinking':     # leaning in: the head comes closer (larger), drops and tips
            tf = 'translate(%s,%s) rotate(-7 100 150) translate(100 120) scale(1.16) translate(-100 -120)' % (f(cx - 100 - 4), f(cy - 16))
        body += '<g clip-path="url(#%s)">%s</g>' % (clip, G('expr_' + e, scoped(e + '__', head_only, e), tf))
        body += label(cx, cy + ch - 24, name, 12)
        if sub: body += label(cx, cy + ch - 10, sub, 10, '400', '#5b6f7a')
    return svg(20 + 3 * cw + 20, 14 + 2 * ch + 6, body)

# ---------------------------------------------------------------- POSE: holding a sign
# Owner decision 2026-11-20 (../STYLE.md, last section): ONE hand, pole at the SIDE, sign above and beside the
# head, never over the screen or the snout; the free hand gestures. The first-round two-handed pose is withdrawn.
SIGN_ORDER = ['tail_1', 'leg_upper_R', 'leg_upper_L', 'leg_lower_R', 'leg_lower_L', 'foot_R', 'foot_L', 'torso',
              'head', 'face', 'snout', 'hardhat', 'lamp',
              'arm_upper_R', 'arm_lower_R', 'claws_R', 'hand_R',
              'arm_upper_L', 'arm_tele_L', 'arm_lower_L', 'hand_L', 'claws_L']
def sign(px, y_bot, y_top, bw=112, bh=78):
    """vertical pole at x=px from y_bot up to y_top, blank board centred on the pole above y_top"""
    o = shape(rr(px - 4.5, y_top - 10, 9, y_bot - y_top + 10, 4.5), '#E2B87A', '#B98545', dx=-3, dy=0)
    o += shape(rr(px - bw / 2, y_top - bh, bw, bh, 14), WH, WH_S, dx=0, dy=-6)
    return G('prop_sign', o)
def pose_sign():
    # L hand (image-right) lies level, palm behind the pole, claws folded over it; pole foot rests on the ground.
    PX = 178
    arms = {'R': ((-24, -3), (-15, -17), 166),                      # free hand up beside the head: "look at this"
            'L': ((13, 13), (9, 10), -90, 46, True)}
    return view_front('eager', arms=arms, order=SIGN_ORDER, inserts={'hand_L': sign(PX, 285, 8)})
def pose_flourish():
    # rare beat: forearm telescopes and thrusts the sign high; pole leaves the ground, free hand flung out
    arms = {'R': ((-23, 9), (-21, -12), 118),
            'L': ((20, -6), (10, -23.5), -90, 46, True, 62)}
    sh = SH_IR; el = add(sh, arms['L'][0]); L2 = math.hypot(10, 23.5)
    wr = (el[0] + 10 + 10 / L2 * 62, el[1] - 23.5 - 23.5 / L2 * 62)
    return view_front('eager', arms=arms, order=SIGN_ORDER, inserts={'hand_L': sign(wr[0] + 20, wr[1] + 62, wr[1] - 96)})
def grip_diagram():
    o = G('grip_open', claws() + palm(), at(40, 20))
    o += label(40, 104, 'open: spade', 10, '400', '#5b6f7a')
    o += '<path d="M 76,52 h 22 m -7,-6 l 7,6 l -7,6" fill="none" stroke="#9AA8B0" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
    o += G('grip_palm_behind', palm() + shape(rr(-34, 15.5, 68, 9, 4.5), '#E2B87A', '#B98545', dx=0, dy=-3), at(134, 20))
    o += label(134, 104, 'palm behind pole', 10, '400', '#5b6f7a')
    o += '<path d="M 170,52 h 22 m -7,-6 l 7,6 l -7,6" fill="none" stroke="#9AA8B0" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
    o += G('grip_closed', palm() + shape(rr(-34, 15.5, 68, 9, 4.5), '#E2B87A', '#B98545', dx=0, dy=-3) + claws_closed(), at(228, 20))
    o += label(228, 104, 'claws fold over: closed', 10, '400', '#5b6f7a')
    return o
def pose_sheet():
    W, H = 660, 520
    ox, oy = 30, 196
    body = '<path d="M 8,%s H %s" stroke="#9AA8B0" stroke-width="2.5" stroke-linecap="round"/>' % (f(oy + 285), W - 8)
    body += G('pose_holding_sign', scoped('sign__', pose_sign), at(ox, oy))
    body += label(ox + 110, oy + 306, 'HOLDING A SIGN: one hand, pole at the side', 12)
    k = 0.62
    fx, fy = 400, oy + 285 * (1 - k)
    body += G('pose_sign_flourish', scoped('flourish__', pose_flourish), 'translate(%s,%s) scale(%s)' % (f(fx), f(fy), f(k)))
    body += label(fx + 100 * k + 20, oy + 306, 'FLOURISH (rare): forearm telescopes', 12)
    body += '<g transform="translate(300,20)"><g transform="scale(0.8)">%s</g></g>' % grip_diagram()
    body += label(408, 14, 'HOW hand_L/R CLOSES ON A POLE (no thumb)', 11)
    return svg(W, H, body)

# ---------------------------------------------------------------- PROPS: dirt mound, hole, puff
def lump(x, y, r, sw=SW): return shape(ell(x, y, r, r * 0.86), DIRT, DIRT_S, dx=0, dy=-3, sw=sw)
def clod(x, y, r, a=0):
    return '<g transform="rotate(%s %s %s)">%s</g>' % (f(a), f(x), f(y), shape(rr(x - r, y - r * 0.8, 2 * r, 1.6 * r, r * 0.6), DIRT, DIRT_S, dx=0, dy=-2.5, sw=4))
def pebbles(pts): return ''.join('<ellipse cx="%s" cy="%s" rx="3.4" ry="2.4" fill="%s"/>' % (f(x), f(y), c(DIRT_S)) for (x, y) in pts)
def mound(cx=100, base=285, w=150, h=58, cracks=False):
    l, r = cx - w / 2, cx + w / 2
    d = 'M %s,%s C %s,%s %s,%s %s,%s C %s,%s %s,%s %s,%s Z' % (f(l), f(base), f(l + 10), f(base - h * 0.75), f(cx - w * 0.26), f(base - h), f(cx), f(base - h),
                                                              f(cx + w * 0.26), f(base - h), f(r - 10), f(base - h * 0.75), f(r), f(base))
    inner = line('M %s,%s C %s,%s %s,%s %s,%s' % (f(l + 22), f(base - h * 0.45), f(l + 30), f(base - h * 0.7), f(cx - w * 0.2), f(base - h * 0.84), f(cx - 14), f(base - h * 0.86)), DIRT_L, 4.5)
    inner += pebbles(((cx - 30, base - 12), (cx + 38, base - 15), (cx + 8, base - 9), (cx + 52, base - 7), (cx - 52, base - 6)))
    o = lump(l + 2, base - 10, 12) + lump(r - 1, base - 9, 11) + lump(r + 14, base - 6, 7)
    o += shape(d, DIRT, DIRT_S, dx=0, dy=-6, inner=inner)
    if cracks:
        o += line('M %s,%s l -7,9 l 6,7 l -5,8' % (f(cx - 2), f(base - h + 1)), OUT, 3.6)
        o += line('M %s,%s l 9,6 l -2,8' % (f(cx - 1), f(base - h + 10)), OUT, 3.6)
        o += line('M %s,%s l -10,3' % (f(cx - 9), f(base - h + 11)), OUT, 3.6)
    return G('prop_dirt_mound', o)
def hole_back(cx=100, cy=268, rx=82):
    o = ''
    for i, t in enumerate((200, 225, 250, 272, 295, 318, 340)):
        r = math.radians(t)
        o += lump(cx + (rx - 2) * math.cos(r), cy + 15 * math.sin(r) - 3, 10.5 + (i % 2) * 2.5)
    o += lump(cx - rx, cy + 2, 12) + lump(cx + rx, cy + 2, 12)
    o += shape(ell(cx, cy + 2, rx - 10, 13), HOLE, None)
    return G('prop_hole_back', o)
def hole_front(cx=100, cy=268, rx=82):
    o = lump(cx - rx + 2, cy + 6, 13) + lump(cx + rx - 2, cy + 6, 13) + lump(cx - rx * 0.62, cy + 14, 13) + lump(cx + rx * 0.62, cy + 14, 13)
    d = ('M %s,%s C %s,%s %s,%s %s,%s Q %s,%s %s,%s L %s,%s Q %s,%s %s,%s Z' %
         (f(cx - rx - 8), f(cy + 8), f(cx - rx * 0.5), f(cy + 22), f(cx + rx * 0.5), f(cy + 22), f(cx + rx + 8), f(cy + 8), f(cx + rx + 16), f(cy + 30), f(cx + rx * 0.6), f(cy + 44), f(cx - rx * 0.6), f(cy + 44), f(cx - rx - 16), f(cy + 30), f(cx - rx - 8), f(cy + 8)))
    inner = line('M %s,%s C %s,%s %s,%s %s,%s' % (f(cx - rx + 6), f(cy + 18), f(cx - rx * 0.5), f(cy + 28), f(cx - 10), f(cy + 29), f(cx + 6), f(cy + 29)), DIRT_L, 4.5)
    inner += pebbles(((cx - 24, cy + 36), (cx + 40, cy + 34), (cx + 62, cy + 27)))
    o += shape(d, DIRT, None, inner=inner)
    return G('prop_hole_front', o)
def puff(cx, cy, s=1.0):
    cs = [(-13, 2, 11), (0, -5, 14), (14, 1, 11), (2, 6, 10)]
    o = ''.join('<circle cx="%s" cy="%s" r="%s" fill="%s" stroke="%s" stroke-width="%s"/>' % (f(cx + x * s), f(cy + y * s), f(r * s), c(DIRT_L), c(OUT), f(SW * 2)) for (x, y, r) in cs)
    o += ''.join('<circle cx="%s" cy="%s" r="%s" fill="%s"/>' % (f(cx + x * s), f(cy + y * s), f(r * s), c(DIRT_L)) for (x, y, r) in cs)
    o += line('M %s,%s q %s,%s %s,%s' % (f(cx - 8 * s), f(cy - 4 * s), f(4 * s), f(-6 * s), f(11 * s), f(-6 * s)), WH, 3)
    return o
def ticks(pts):
    return ''.join(line('M %s,%s l %s,%s' % (f(x), f(y), f(dx), f(dy)), OUT, 3.6) for (x, y, dx, dy) in pts)

def frame(x, y, n, title, content, clip_top=75, k=0.8):
    i = uid()
    o = '<clipPath id="%s"><rect x="0" y="%s" width="200" height="%s"/></clipPath>' % (i, f(clip_top), f(285 - clip_top))
    o += '<rect x="0" y="%s" width="200" height="%s" fill="#FFFFFF" stroke="#DCE3E7" stroke-width="1"/>' % (f(clip_top), f(285 - clip_top))
    o += '<g clip-path="url(#%s)"><g transform="translate(100,285) scale(%s) translate(-100,-285)">%s</g></g>' % (i, f(k), content)
    o += '<path d="M -4,285 H 204" stroke="#16323f" stroke-width="3" stroke-linecap="round"/>'
    o += label(100, 304, '%d  %s' % (n, title), 11)
    return '<g transform="%s">%s</g>' % (at(x, y), o)

def props_sheet():
    W, H = 700, 460
    body = label(20, 24, 'PROPS', 12, anchor='start')
    # props, isolated (complete, not cut by the screen edge)
    body += '<g transform="translate(10,-150)">%s</g>' % scoped('prop__', mound, 100, 285, 150, 58)
    body += label(110, 152, 'prop_dirt_mound (intact)', 10, '400', '#5b6f7a')
    body += '<g transform="translate(240,-175)">%s%s</g>' % (scoped('prop__', hole_back), scoped('prop__', hole_front))
    body += label(340, 152, 'prop_hole_back + prop_hole_front (rim)', 10, '400', '#5b6f7a')
    body += '<g id="prop_dirt_puff" transform="translate(470,0)">%s%s%s%s%s%s</g>' % (puff(50, 70, 1.2), puff(105, 95, 0.8), clod(150, 60, 8, 20), clod(170, 92, 6, -15), clod(135, 104, 5, 40), clod(190, 66, 4.5, 10))
    body += label(585, 152, 'prop_dirt_puff + clods', 10, '400', '#5b6f7a')
    body += label(20, 190, 'ENTRANCE: up through the bottom edge of the screen', 12, anchor='start')
    # 1 ground bulges
    f1 = scoped('f1__', mound, 100, 292, 170, 66, cracks=True) + clod(22, 244, 6, 20) + clod(182, 236, 7, -20) + ticks(((52, 214, -7, -10), (100, 204, 0, -12), (148, 214, 7, -10)))
    # 2 nose and lamp break through
    global PFX
    PFX = 'f2__'
    f2 = hole_back()
    f2 += '<g transform="translate(0,82)">%s</g>' % view_front('surprised', only=('torso', 'head', 'face', 'snout', 'hardhat', 'lamp'))
    f2 += hole_front()
    f2 += puff(8, 240, 1.1) + puff(194, 236, 1.0) + clod(30, 190, 7, 25) + clod(172, 178, 8, -20) + clod(50, 150, 5, 50) + clod(158, 140, 5.5, 10) + clod(18, 132, 4.5, 0) + clod(186, 120, 4.5, 30)
    f2 += ticks(((68, 108, -8, -8), (132, 108, 8, -8), (100, 98, 0, -11)))
    # 3 up to its waist, hands on the rim
    arms = {'R': ((-17, 13), (-7.3, 24.3), 68), 'L': ((17, 13), (7.3, 24.3), -68)}
    order = [k for k in ORDER_FRONT if k.split('_')[0] not in ('arm', 'claws', 'hand')] + ['arm_upper_R', 'arm_upper_L', 'arm_lower_R', 'arm_lower_L', 'claws_R', 'claws_L', 'hand_R', 'hand_L']
    PFX = 'f3__'
    f3 = hole_back()
    f3 += '<g transform="translate(0,30)">%s</g>' % view_front('eager', arms=arms, order=order, inserts={'lamp': '<g transform="translate(0,-30)">%s</g>' % hole_front()})
    f3 += puff(-6, 222, 0.8) + puff(208, 220, 0.75) + clod(8, 196, 5, 20) + clod(196, 190, 5.5, -30)
    PFX = ''
    for i, (t, ct) in enumerate((('ground bulges', f1), ('nose and lamp break through', f2), ('up to the waist, hands on the rim', f3))):
        body += frame(20 + i * 225, 135, i + 1, t, ct)
    return svg(W, H, body)

if __name__ == '__main__':
    write('turnaround.svg', turnaround())
    write('turnaround-neutral.svg', turnaround(neutral=True))
    open(os.path.join(HERE, '_sil.svg'), 'w').write(turnaround(True, neutral=True))
    subprocess.run(['rsvg-convert', '-z', '2', os.path.join(HERE, '_sil.svg'), '-o', os.path.join(HERE, 'silhouette-neutral.png')], check=True)
    s = turnaround(True)
    open(os.path.join(HERE, '_sil.svg'), 'w').write(s)
    subprocess.run(['rsvg-convert', '-z', '2', os.path.join(HERE, '_sil.svg'), '-o', os.path.join(HERE, 'silhouette.png')], check=True)
    os.remove(os.path.join(HERE, '_sil.svg'))
    write('expressions.svg', expressions())
    write('pose-holding-sign.svg', pose_sheet())
    write('prop-dirt-mound.svg', props_sheet())

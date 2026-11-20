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
def P(d, fill, stroke=OUT, sw=SW, extra=''):
    s = '' if stroke == 'none' else ' stroke="%s" stroke-width="%s" stroke-linejoin="round" stroke-linecap="round"' % (c(stroke), f(sw))
    return '<path d="%s" fill="%s"%s%s/>' % (d, c(fill), s, extra)
def line(d, col, sw):
    return '<path d="%s" fill="none" stroke="%s" stroke-width="%s" stroke-linecap="round" stroke-linejoin="round"/>' % (d, c(col), f(sw))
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

def G(name, content, tf=None):
    return '<g id="%s"%s>%s</g>' % (name, (' transform="%s"' % tf) if tf else '', content)
def at(x, y, a=0, sx=1, sy=1):
    t = 'translate(%s,%s)' % (f(x), f(y))
    if a: t += ' rotate(%s)' % f(a)
    if sx != 1 or sy != 1: t += ' scale(%s,%s)' % (f(sx), f(sy))
    return t
def end(p, L, a):
    r = math.radians(a)
    return (p[0] - L * math.sin(r), p[1] + L * math.cos(r))

# ---------------------------------------------------------------- limbs (local coords: pivot at 0,0, pointing +y)
def limb(L, w, base=SL_B, hl=True):
    d = rr(-w / 2, -w / 2, w, L + w, w / 2)
    inner = line('M %s,%s v %s' % (f(-w / 2 + 5.5), f(0), f(L)), SL_L, 3) if hl else ''
    return shape(d, base, SL_S, dx=-4, dy=0, inner=inner)

def claws(w=42, n=3, L=22):
    h = w / 2
    o = ''
    xs = [(-h + 8) + i * ((w - 16) / (n - 1)) for i in range(n)]
    for i, x in enumerate(xs):
        tip = 30 + L + (3 if 0 < i < n - 1 else 0)
        hw = 6.2
        d = 'M %s,24 L %s,%s Q %s,%s %s,%s L %s,24 Z' % (f(x - hw), f(x - hw + 1.2), f(tip - 12), f(x), f(tip + 4), f(x + hw - 1.2), f(tip - 12), f(x + hw))
        o += shape(d, PK, PK_S, dx=-3, dy=0, inner=line('M %s,34 v %s' % (f(x - 2.2), f(tip - 12 - 36)), PK_L, 2.2))
    return o
def palm(w=42, thumb=0):
    h = w / 2
    o = ''
    if thumb:
        o += shape(ell(thumb * (h + 2), 11, 9, 7), SL_B, SL_S, dx=0, dy=-3)
    d = ('M -8,-5 C -8,4 %s,2 %s,14 L %s,25 Q %s,33 %s,33 L %s,33 Q %s,33 %s,25 L %s,14 C %s,2 8,4 8,-5 Q 0,-10 -8,-5 Z' %
         (f(-h), f(-h), f(-h), f(-h), f(-h + 8), f(h - 8), f(h), f(h), f(h), f(h)))
    inner = P(rr(-h - 2, 25, w + 4, 12, 0), SL_S, 'none') + line('M %s,14 C %s,7 -6,6 -4,3' % (f(-h + 6), f(-h + 6)), SL_L, 3)
    o += shape(d, SL_B, None, inner=inner)
    return o
def palm_closed(w=42):
    """palm seen gripping: used with claws_closed"""
    return palm(w)
def foot_front(w=25, h=13.6):
    return shape(rr(-w / 2, -h, w, h, h / 2), SL_S, None, inner=line('M %s,%s h %s' % (f(-w / 2 + 6), f(-h + 4.5), f(w - 14)), SL_B, 3))
def foot_side(L=29, h=13.6, heel=9):
    # ankle above x=0; toe towards -x
    return shape(rr(-(L - heel), -h, L, h, h / 2), SL_S, None, inner=line('M %s,%s h %s' % (f(-(L - heel) + 6), f(-h + 4.5), f(L - 14)), SL_B, 3))

def arm_parts(tag, sh, a1, a2, a3, w=42, thumb=0, hand_sx=1):
    """returns dict of placed groups for one arm. tag is 'L' or 'R' (character's side)."""
    el = end(sh, ARM, a1); wr = end(el, ARM, a2)
    return {
        'arm_upper_' + tag: G('arm_upper_' + tag, limb(ARM, 20), at(sh[0], sh[1], a1)),
        'arm_lower_' + tag: G('arm_lower_' + tag, limb(ARM, 19), at(el[0], el[1], a2)),
        'claws_' + tag: G('claws_' + tag, claws(w), at(wr[0], wr[1], a3, hand_sx)),
        'hand_' + tag: G('hand_' + tag, palm(w, thumb), at(wr[0], wr[1], a3, hand_sx)),
        '_wrist_' + tag: wr,
    }
def leg_parts(tag, hip, a1, a2, foot, foot_dx=0):
    kn = end(hip, THIGH, a1); an = end(kn, SHIN, a2)
    return {
        'leg_upper_' + tag: G('leg_upper_' + tag, limb(THIGH, 22, hl=False), at(hip[0], hip[1], a1)),
        'leg_lower_' + tag: G('leg_lower_' + tag, limb(SHIN, 19, hl=False), at(kn[0], kn[1], a2)),
        'foot_' + tag: G('foot_' + tag, foot, at(an[0] + foot_dx, 285)),
    }

# ---------------------------------------------------------------- FACE (front)
FRAME_D = ('M 100,90 C 106,85 116,83 126,83 C 142,83 153,96 153,114 C 153,132 142,145 126,145 '
           'C 115,145 106,142 100,137 C 94,142 85,145 74,145 C 58,145 47,132 47,114 C 47,96 58,83 74,83 C 84,83 94,85 100,90 Z')
SCREEN_D = ('M 100,98.5 C 106,94 115,92 125,92 C 137,92 144.5,101 144.5,114 C 144.5,127 137,136 125,136 '
            'C 115,136 106,133.5 100,129 C 94,133.5 85,136 75,136 C 63,136 55.5,127 55.5,114 C 55.5,101 63,92 75,92 C 85,92 94,94 100,98.5 Z')
EYE_L, EYE_R = (77, 114), (123, 114)   # image-left / image-right

def eye(x, y, r=8.5, hl=True):
    o = '<circle cx="%s" cy="%s" r="%s" fill="%s"/>' % (f(x), f(y), f(r), c('#000000'))
    if hl: o += '<circle cx="%s" cy="%s" r="%s" fill="%s"/>' % (f(x - r * 0.33), f(y - r * 0.36), f(r * 0.36), c('#FFFFFF'))
    return o
def ink(d, sw=3.4, fill='none'):
    return '<path d="%s" fill="%s" stroke="%s" stroke-width="%s" stroke-linecap="round" stroke-linejoin="round"/>' % (d, c(fill), c('#000000'), f(sw))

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
        # squint: eyes narrowed to slits under heavy lower lids, one brow down, mouth off to one side
        for (x, y) in ((lx, ly + 1), (rx_, ry_ + 1)):
            o += ink(rr(x - 9.5, y - 3.2, 19, 6.4, 3.2), 0.1, '#000000')
            o += '<circle cx="%s" cy="%s" r="1.5" fill="%s"/>' % (f(x - 3.5), f(y - 0.6), c('#FFFFFF'))
            o += ink('M %s,%s q 9.5,5 19,0' % (f(x - 9.5), f(y + 7)), 2.6)
        o += ink('M 68.5,104.5 q 7,1.5 13.5,4.5 M 118,106 q 6,-4 13,-3.5')
        o += ink('M 97,121 q 3,-2.5 6,0 t 6,-0.5', 3.2)
    elif expr == 'surprised':
        o += eye(lx, ly, 9.5, hl=False) + eye(rx_, ry_, 9.5, hl=False)
        for (x, y) in ((lx, ly), (rx_, ry_)):
            o += '<circle cx="%s" cy="%s" r="5.4" fill="%s"/><circle cx="%s" cy="%s" r="2.6" fill="%s"/>' % (f(x), f(y), c('#FFFFFF'), f(x), f(y), c('#000000'))
        o += ink('M 69,97.5 q 7,-4.5 13,-1 M 118,96.5 q 6,-3.5 13,1')
        o += ink(ell(100, 121.5, 3.6, 4.6), 3.2, '#000000')
    elif expr == 'deflated':
        for (x, y) in ((lx, ly + 3), (rx_, ry_ + 3)):
            i = uid()
            o += '<clipPath id="%s"><rect x="%s" y="%s" width="24" height="14"/></clipPath>' % (i, f(x - 12), f(y - 1.5))
            o += '<g clip-path="url(#%s)">%s</g>' % (i, eye(x, y, 8.5, hl=False))
            o += ink('M %s,%s h 19' % (f(x - 9.5), f(y - 1.5)), 3.2)
            o += '<circle cx="%s" cy="%s" r="1.8" fill="%s"/>' % (f(x - 3), f(y + 2.6), c('#FFFFFF'))
        o += ink('M 69,103 q 6,-4.5 12.5,-5.5 M 118.5,97.5 q 6.5,1 12.5,5.5')
        o += ink('M 95,123 q 5,-4.5 10,0', 3.2)
    elif expr == 'pictogram':
        # magnifying glass: lens in one goggle lobe, handle reaching across to the other
        o += '<circle cx="80" cy="112" r="12.5" fill="%s" stroke="%s" stroke-width="5"/>' % (c('#FFFFFF'), c('#000000'))
        o += ink('M 75,107.5 q 3,-3.5 7.5,-3.2', 2.6).replace(c('#000000'), c(SC_T))
        o += ink('M 90.5,120 L 126,129', 7.5)
        o += ink('M 104,123.5 L 126,129', 3).replace(c('#000000'), c(SL_B))
    return o

def face_front(expr='neutral', sx=1.0):
    i = uid()
    o = shape(FRAME_D, VF, VF_S, dy=-5)
    o += '<clipPath id="%s"><path d="%s"/></clipPath>' % (i, SCREEN_D)
    o += P(SCREEN_D, SC, 'none')
    o += '<g clip-path="url(#%s)"><rect x="50" y="88" width="100" height="10.5" fill="%s"/>%s</g>' % (i, c(SC_T), screen_content(expr))
    o += P(SCREEN_D, 'none', OUT, 4)
    return o

# ---------------------------------------------------------------- LAMP + HARD HAT
def lamp_front(x=100, y=62, r=10.5):
    o = shape(rr(x - 15, y - 14, 30, 28, 7), SL_S, None)
    o += shape(ell(x, y, r), WH_S, None, inner='<circle cx="%s" cy="%s" r="%s" fill="%s"/>' % (f(x - 1.6), f(y - 2), f(r - 3.2), c(WH)))
    return o

def hardhat_front(back=False):
    o = shape(rr(91, 36, 18, 14, 6), SL_L, SL_B, dy=-4)                        # crown ridge, seen end-on
    dome = 'M 47,82 C 47,56 70,42 100,42 C 130,42 153,56 153,82 Z'
    strap = '<rect x="40" y="57" width="120" height="10" fill="%s" stroke="%s" stroke-width="4"/>' % (c(PK), c(OUT))
    hl = line('M 57,66 C 60,56 68,51 77,49', WH, 3.5) if not back else line('M 57,66 C 60,56 68,51 77,49', WH, 3.5)
    o += shape(dome, SL_L, SL_B, dy=-5, inner=strap + hl)
    if back:
        o += shape(rr(88, 54, 24, 16, 5), SL_S, None)                           # strap buckle at the back
    else:
        o += shape(rr(45, 75, 110, 12, 6), SL_L, SL_B, dy=-4)                    # peak, seen edge-on
    return o

HEAD_D = 'M 100,68 C 140,68 164,88 164,116 C 164,146 140,178 100,180 C 60,178 36,146 36,116 C 36,88 60,68 100,68 Z'
def head_front():
    return shape(HEAD_D, SL_B, SL_S, dy=-6, inner=line('M 44,112 C 45,98 50,90 56,86', SL_L, 4))
SNOUT_D = 'M 75,142 C 75,131 125,131 125,142 C 125,164 117,188 100,188 C 83,188 75,164 75,142 Z'
def snout_front():
    dots = ''.join('<circle cx="%s" cy="%s" r="2.1" fill="%s"/>' % (f(x), f(y), c(SL_S)) for (x, y) in ((85, 152), (115, 152), (89, 160), (111, 160)))
    o = shape(SNOUT_D, SL_L, SL_B, dy=-5, inner=dots)
    o += shape(ell(100, 173, 14.5, 11.5), PK, PK_S, dy=-4, inner='<ellipse cx="95" cy="168" rx="4.6" ry="3.2" fill="%s"/>' % c(WH))
    return o

TORSO_D = ('M 100,172 C 122,172 134,180 138,196 C 144,212 160,222 160,238 C 160,252 140,258 100,258 '
           'C 60,258 40,252 40,238 C 40,222 56,212 62,196 C 66,180 78,172 100,172 Z')
def chest(cx=100, sx=1.0, y=203):
    o = shape(rr(cx - 13 * sx, y, 26 * sx, 18, 5), WH_S, None, inner=line('M %s,%s h %s' % (f(cx - 5 * sx), f(y + 8), f(10 * sx)), OUT, 3.5))
    return o
def light(x, y, col, r=5.6):
    return '<circle cx="%s" cy="%s" r="%s" fill="%s" stroke="%s" stroke-width="4"/>' % (f(x), f(y), f(r), c(col), c(OUT))
def torso_front():
    inner = P(ell(100, 236, 36, 26), SL_L, 'none') + line('M 52,232 C 53,222 60,215 65,206', SL_L, 4)
    o = shape(TORSO_D, SL_B, SL_S, dy=-6, inner=inner)
    o += chest() + light(76, 213, GREEN) + light(124, 213, YELLOW)
    return o
def tail_stub(x, y, a):
    d = 'M -8,0 C -8,-14 -4,-22 0,-22 C 4,-22 8,-14 8,0 Z'
    tip = '<path d="M -10,-13 h 20 v -14 h -20 Z" fill="%s"/>' % c(PK)
    return G('tail_1', shape(d, SL_S, None, inner=tip), at(x, y, a))

# ---------------------------------------------------------------- VIEWS
def assemble(order, parts):
    return ''.join(parts[k] for k in order if not k.startswith('_'))

def view_front(expr='neutral', arms=None, extra_back='', extra_front=''):
    p = {}
    p['tail_1'] = tail_stub(TAILROOT[0], TAILROOT[1] + 6, 180)
    p.update(leg_parts('R', HIP_IL, 4, -2, foot_front(), -1))
    p.update(leg_parts('L', HIP_IR, -4, 2, foot_front(), 1))
    p['torso'] = G('torso', torso_front())
    a = arms or {'R': (55, 30, 8), 'L': (-55, -30, -8)}
    p.update(arm_parts('R', SH_IL, *a['R'], thumb=1))
    p.update(arm_parts('L', SH_IR, *a['L'], thumb=-1))
    p['head'] = G('head', head_front())
    p['face'] = G('face', face_front(expr))
    p['snout'] = G('snout', snout_front())
    p['hardhat'] = G('hardhat', hardhat_front())
    p['lamp'] = G('lamp', lamp_front())
    order = ['tail_1', 'leg_upper_R', 'leg_upper_L', 'leg_lower_R', 'leg_lower_L', 'foot_R', 'foot_L', 'torso',
             'arm_upper_R', 'arm_upper_L', 'arm_lower_R', 'arm_lower_L', 'claws_R', 'claws_L', 'hand_R', 'hand_L',
             'head', 'face', 'snout', 'hardhat', 'lamp']
    return extra_back + assemble(order, p) + extra_front

# ---------------------------------------------------------------- SHEETS
BG = '#F4F6F7'
def label(x, y, t, size=13, weight='700', col='#16323f'):
    return '<text x="%s" y="%s" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="%s" font-weight="%s" fill="%s">%s</text>' % (f(x), f(y), size, weight, col, t)
def svg(W, H, body):
    return '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d"><rect width="%d" height="%d" fill="%s"/>%s</svg>\n' % (W, H, W, H, W, H, BG, body)
def write(name, content, zoom=2):
    path = os.path.join(HERE, name)
    open(path, 'w').write(content)
    if zoom:
        subprocess.run(['rsvg-convert', '-z', str(zoom), path, '-o', path[:-4] + '.png'], check=True)

if __name__ == '__main__':
    import sys
    if 'front' in sys.argv:
        write('_wip_front.svg', svg(240, 320, G('view_front', view_front(), at(20, 10))), 3)

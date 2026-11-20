#!/usr/bin/env python3
"""Generator for the RABBIT sheets (Hazbot family).

One small 3D skeleton (X = character's left, Y = screen-down, Z = toward the
character's front) is projected orthographically at 0 / 40 / 90 / 180 degrees,
so the four turnaround views agree by construction. Every rigid part is the
convex hull of a few ellipsoid "blobs", drawn complete, in its own named group.

Run:  python3 build.py     (writes the .svg files and renders the .png files)
"""
import math, re, subprocess, os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = "#070D28"
SW = 5
LILAC = ("#E3D4FF", "#A77BF3", "#6B3FC2")
DARK = ("#A77BF3", "#6B3FC2", "#6B3FC2")
MITT = ("#FFFFFF", "#E3D4FF", "#A77BF3")
METAL = ("#FFFFFF", "#D6E8E8", "#D6E8E8")
WHITE = ("#FFFFFF", "#FFFFFF", "#D6E8E8")
PINK = "#FF8FB3"
FRAME = ("#2BB3EF", "#2BB3EF", "#007EC4")
SCREEN = ("#3ACDDD", "#96F1FF", "#96F1FF")

_uid = [0]
def uid():
    _uid[0] += 1
    return "k%d" % _uid[0]

# ---------- vectors ----------
def add(a, b): return (a[0]+b[0], a[1]+b[1], a[2]+b[2])
def sub(a, b): return (a[0]-b[0], a[1]-b[1], a[2]-b[2])
def mul(a, k): return (a[0]*k, a[1]*k, a[2]*k)
def dot(a, b): return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
def norm(a):
    l = math.sqrt(dot(a, a)) or 1.0
    return (a[0]/l, a[1]/l, a[2]/l)
def side(v, sg): return (v[0]*sg, v[1], v[2])

def ik(S, T, a, b, hint):
    d = sub(T, S); L = math.sqrt(dot(d, d)); u = norm(d)
    L = min(L, a+b-0.01)
    x = (a*a-b*b+L*L)/(2*L); h = math.sqrt(max(a*a-x*x, 0))
    hp = norm(sub(hint, mul(u, dot(hint, u))))
    return add(add(S, mul(u, x)), mul(hp, h))

# ---------- camera ----------
class Cam:
    def __init__(self, deg, ox=100.0):
        self.deg = deg
        self.c = math.cos(math.radians(deg)); self.s = math.sin(math.radians(deg))
        if abs(self.c) < 1e-9: self.c = 0.0
        if abs(self.s) < 1e-9: self.s = 0.0
        self.ox = ox
    def p(self, P):
        return (self.ox + P[0]*self.c - P[2]*self.s, P[1])
    def ell(self, P, r):
        """P centre, r = (rX, rY, rZ) or scalar -> projected ellipse."""
        if not isinstance(r, tuple): r = (r, r, r)
        x, y = self.p(P)
        rx = math.sqrt((r[0]*self.c)**2 + (r[2]*self.s)**2)
        return (x, y, max(rx, 0.01), r[1])

# ---------- 2D primitives ----------
def hull_pts(ells, n=40):
    pts = []
    for (cx, cy, rx, ry) in ells:
        for i in range(n):
            a = 2*math.pi*i/n
            pts.append((round(cx+rx*math.cos(a), 2), round(cy+ry*math.sin(a), 2)))
    pts = sorted(set(pts))
    if len(pts) < 3: return pts
    def cross(o, a, b): return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
    lo = []
    for q in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], q) <= 0: lo.pop()
        lo.append(q)
    up = []
    for q in reversed(pts):
        while len(up) >= 2 and cross(up[-2], up[-1], q) <= 0: up.pop()
        up.append(q)
    return lo[:-1]+up[:-1]

def hull(ells):
    h = hull_pts(ells)
    return "M" + " L".join("%.1f,%.1f" % q for q in h) + " Z"

def shaded(d, tones, sh=(2, 4), li=(2, 3), sw=SW):
    """Three flat tones: shadow band lower-right, light band upper-left, heavy outline."""
    light, base, shadow = tones
    a, b = uid(), uid()
    o = '<clipPath id="%s"><path d="%s"/></clipPath>' % (a, d)
    o += '<clipPath id="%s"><path d="%s" transform="translate(%g,%g)"/></clipPath>' % (b, d, -sh[0], -sh[1])
    o += '<path d="%s" fill="%s"/>' % (d, shadow)
    o += '<g clip-path="url(#%s)"><path d="%s" transform="translate(%g,%g)" fill="%s"/>' % (a, d, -sh[0], -sh[1], light)
    o += '<g clip-path="url(#%s)"><path d="%s" transform="translate(%g,%g)" fill="%s"/></g></g>' % (b, d, li[0], li[1], base)
    if sw:
        o += '<path d="%s" fill="none" stroke="%s" stroke-width="%g" stroke-linejoin="round"/>' % (d, OUT, sw)
    return o

def flat(d, fill, sw=SW):
    return '<path d="%s" fill="%s" stroke="%s" stroke-width="%g" stroke-linejoin="round"/>' % (d, fill, OUT, sw)

def line(pts, sw=4, col=OUT):
    return '<path d="M%s" fill="none" stroke="%s" stroke-width="%g" stroke-linecap="round" stroke-linejoin="round"/>' % (
        " L".join("%.1f,%.1f" % q for q in pts), col, sw)

def dotc(x, y, r, fill):
    return '<circle cx="%.1f" cy="%.1f" r="%.1f" fill="%s"/>' % (x, y, r, fill)

# ---------- faces (front-view coords, X about 0; drawn inside a squash transform) ----------
def eye(x, y, r=10.5, g=3.8, gx=-3.6, gy=-4.0):
    return dotc(x, y, r, "#000") + dotc(x+gx, y+gy, g, "#fff")
def stroke(d, w=4):
    return '<path d="%s" fill="none" stroke="#000" stroke-width="%g" stroke-linecap="round" stroke-linejoin="round"/>' % (d, w)

def face_art(expr):
    if expr == "neutral":
        return (eye(-21, 97)+eye(21, 97)
                + stroke("M-29,80 q5,-4 11,-2 M18,78 q6,-2 11,2")
                + stroke("M-6,109 q6,6 12,0"))
    if expr == "eager":
        return (eye(-21, 96, 12.5, 4.6, -4.2, -4.8)+eye(21, 96, 12.5, 4.6, -4.2, -4.8)
                + dotc(-16.5, 101.5, 1.9, "#fff")+dotc(25.5, 101.5, 1.9, "#fff")
                + stroke("M-30,76 q6,-5 12,-3 M18,73 q6,-2 12,3")
                + '<path d="M-8,108 h16 q0,10 -8,10 q-8,0 -8,-10 Z" fill="#000" stroke="#000" stroke-width="3" stroke-linejoin="round"/>'
                + '<path d="M-4,115 q4,-3 8,0 q-4,3 -8,0 Z" fill="%s"/>' % PINK)
    if expr == "thinking":
        return (eye(-19, 93, 9.5, 3.4, 1.5, -5)+eye(23, 93, 9.5, 3.4, 1.5, -5)
                + stroke("M-29,80 l12,-3 M16,72 q6,-4 12,-1")
                + stroke("M2,111 q5,-3 10,0"))
    if expr == "surprised":
        def ring(x):
            return ('<circle cx="%g" cy="95" r="12" fill="#fff" stroke="#000" stroke-width="4"/>' % x
                    + dotc(x, 95, 5, "#000")+dotc(x-1.8, 93.2, 1.8, "#fff"))
        return (ring(-21)+ring(21)
                + stroke("M-29,73 q6,-5 12,-3 M17,70 q6,-2 12,3")
                + '<ellipse cx="0" cy="113" rx="4.5" ry="5.5" fill="#000"/>')
    if expr == "deflated":
        def lid(x):
            return (dotc(x, 99, 10, "#000")+dotc(x-3.2, 100.5, 3, "#fff")
                    + '<rect x="%g" y="86" width="26" height="10.5" fill="#96F1FF"/>' % (x-13)
                    + stroke("M%g,96.5 h22" % (x-11)))
        return (lid(-21)+lid(21)
                + stroke("M-30,85 l12,-5 M30,85 l-12,-5")
                + stroke("M-6,113 q6,-5 12,0"))
    if expr == "pictogram":
        return ('<rect x="-22" y="96" width="16" height="20" rx="3" fill="#000"/>'
                '<rect x="6" y="74" width="16" height="42" rx="3" fill="#000"/>'
                + stroke("M-31,119 h62", 4))
    return ""

# ---------- poses ----------
def ready_pose():
    return dict(
        lift=0, expr="neutral",
        # restless "about to go" stance: left foot planted ahead, right foot back
        # on its toes with the heel up, arms cocked in opposition like a sprinter.
        arm_L=("dir", (0.42, 0.80, -0.42), (-0.05, 0.50, 0.86)),
        arm_R=("dir", (0.38, 0.88, 0.10), (-0.05, -0.30, 0.95)),
        leg_L=((0.30, 0.55, 0.78), (-0.08, 0.80, -0.50), ("ground", 0)),
        leg_R=((0.30, 0.80, 0.50), (-0.05, 0.28, -0.96), ("ground", 9)),
        ear_L=((0.12, -0.98, 0.06), (0.50, -0.72, 0.50)),
        ear_R=((0.10, -0.95, -0.28), (0.14, -0.88, -0.45)),
    )

def neutral_pose():
    """Symmetric bind stance for the 3D build's orthographic reference."""
    return dict(
        lift=0, expr="neutral", visor_depth=True,
        arm_L=("dir", (0.30, 0.95, 0.0), (0.12, 0.99, 0.08)),
        arm_R=("dir", (0.30, 0.95, 0.0), (0.12, 0.99, 0.08)),
        leg_L=((0.25, 0.62, 0.74), (-0.05, 0.75, -0.66), ("ground", 0)),
        leg_R=((0.25, 0.62, 0.74), (-0.05, 0.75, -0.66), ("ground", 0)),
        ear_L=((0.06, -1.0, -0.05), (0.06, -1.0, -0.05)),
        ear_R=((0.06, -1.0, -0.05), (0.06, -1.0, -0.05)),
    )

EAR1, EAR2 = 52.0, 50.0

class Rig:
    def __init__(self, cam, pose):
        self.cam = cam; self.pose = pose
        self.dy = -pose.get("lift", 0)
        self.J = {}
        J = self.J
        for nm, sg in (("L", 1), ("R", -1)):
            S = (42*sg, 174, 0); J["sh_"+nm] = S
            spec = pose["arm_"+nm]
            if spec[0] == "dir":
                E = add(S, mul(norm(side(spec[1], sg)), 30))
                fd = norm(side(spec[2], sg))
            else:
                T = spec[1]
                E = ik(S, T, 30, 39, side(spec[2], sg))
                fd = norm(sub(T, E))
            tl = pose.get("tele_"+nm, 0)     # telescoping forearm extension (flourish only)
            J["el_"+nm] = E; J["wr_"+nm] = add(E, mul(fd, 30+tl)); J["hand_"+nm] = add(E, mul(fd, 39+tl))
            J["sleeve_"+nm] = add(E, mul(fd, 30))
            J["fd_"+nm] = fd
            H = (18*sg, 235, 0); J["hip_"+nm] = H
            t, sh_, mode = pose["leg_"+nm]
            K = add(H, mul(norm(side(t, sg)), 28)); A = add(K, mul(norm(side(sh_, sg)), 28))
            J["knee_"+nm] = K; J["ank_"+nm] = A
            R0 = (40*sg, 31, -8); J["ear0_"+nm] = R0
            d1, d2 = pose["ear_"+nm]
            d1 = norm(side(d1, sg)); d2 = norm(side(d2, sg))
            M = add(R0, mul(d1, EAR1)); T2 = add(M, mul(d2, EAR2))
            J["ear1_"+nm] = M; J["ear2_"+nm] = T2; J["ed1_"+nm] = d1; J["ed2_"+nm] = d2

    # helpers
    def L(self, P): return (P[0], P[1]+self.dy, P[2])
    def e(self, P, r): return self.cam.ell(self.L(P), r)
    def p(self, P): return self.cam.p(self.L(P))
    def H(self, blobs): return hull([self.e(P, r) for P, r in blobs])

    # ----- parts -----
    def head(self):
        b = [((x, y, z), 48) for x in (-27, 27) for y in (78, 112) for z in (-16, 16)]
        o = shaded(self.H(b), LILAC, sh=(4, 8), li=(4, 6))
        c = self.cam.c
        if c < -0.15:  # back hatch
            hb = [((x, y, -64.5), (9, 9, 0)) for x in (-22, 22) for y in (92, 112)]
            o += shaded(self.H(hb), DARK, sh=(0, 0), li=(2, 3), sw=4)
            for yy in (97, 107):
                o += line([self.p((-12, yy, -64.5)), self.p((12, yy, -64.5))], 4)
        return o

    def cheek(self, nm):
        sg = 1 if nm == "L" else -1
        o = shaded(self.H([((76*sg, 100, 0), (8, 19, 19))]), DARK, sh=(0, 0), li=(2, 3))
        s = self.cam.s*sg
        if s > 0.3:  # whisker grille on the outward face
            for yy in (92, 100, 108):
                a = self.p((84*sg, yy, 9)); b = self.p((84*sg, yy, -9))
                o += line([a, b], 3.5)
        return o

    def ear_mount(self, nm):
        sg = 1 if nm == "L" else -1
        b = [((40*sg+dx, y, -8+dz), 5) for dx in (-16, 16) for y in (30, 37) for dz in (-9, 9)]
        o = shaded(self.H(b), METAL, sh=(0, 0), li=(0, 3))
        x, y = self.p((40*sg, 33.5, -8))
        for off in (-9, 9):
            px, py = self.p((40*sg+off, 33.5, -8+ (0 if abs(self.cam.c) > 0.5 else off)))
            o += dotc(px, py, 2.3, OUT)
        return o

    def lamp(self):
        o = shaded(self.H([((0, 34, 18), (14, 5, 14))]), METAL, sh=(0, 0), li=(0, 2), sw=4)
        o += shaded(self.H([((0, 24, 18), 11)]), WHITE, sh=(3, 4), li=(0, 0))
        return o

    def face(self):
        c, s = self.cam.c, self.cam.s
        if c < -0.05: return ""
        fb = [((x, y, z), (26, 26, 7)) for x in (-31, 31) for y in (79, 109) for z in (48, 64)]
        deep = self.pose.get("visor_depth")
        o = ""
        if deep:   # stepped visor: dark housing, lighter bezel, bulging glass
            hb = [((x, y, z), (26, 26, 6)) for x in (-31, 31) for y in (79, 109) for z in (42, 52)]
            o += flat(self.H(hb), "#007EC4")
            fb = [((x, y, z), (26, 26, 5)) for x in (-31, 31) for y in (79, 109) for z in (59, 65)]
        o += shaded(self.H(fb), FRAME, sh=(0, 6), li=(0, 0))
        if deep and abs(c) < 0.5:   # bolts on the bezel side
            for yy in (72, 116):
                bx, by = self.p((57 if self.cam.s > 0 else -57, yy, 62))
                o += dotc(bx, by, 2.3, OUT)
        if c > -0.05:
            sb = [((x, y, 70.5), (20, 20, 7 if deep else 3)) for x in (-26, 26) for y in (82, 104)]
            d = self.H(sb)
            cid = uid()
            o += '<clipPath id="%s"><path d="%s"/></clipPath>' % (cid, d)
            o += shaded(d, SCREEN, sh=(0, 0), li=(0, 5), sw=0)
            tx, ty = self.p((0, 0, 70.5))
            if c > 0.15:
                o += '<g clip-path="url(#%s)"><g transform="translate(%.2f,%.2f) scale(%.4f,1)">%s</g></g>' % (
                    cid, tx, ty, c, face_art(self.pose.get("expr", "neutral")))
            o += '<path d="%s" fill="none" stroke="%s" stroke-width="%g" stroke-linejoin="round"/>' % (d, OUT, SW)
        # nose light on the bottom of the frame
        o += flat(self.H([((0, 134, 68), (8.5, 6.5, 5))]), PINK, 4)
        nx, ny = self.p((-2.5, 132, 73))
        if c > 0.15: o += dotc(nx, ny, 1.8, "#fff")
        return o

    def teeth(self):
        if self.cam.c < -0.05: return ""
        o = ""
        for sg in (-1, 1):
            b = [((sg*x, y, 61+dz), 3) for x in (4, 9.5) for y in (145, 153) for dz in (-2, 2)]
            o += shaded(self.H(b), WHITE, sh=(0, 2.5), li=(0, 0), sw=4)
        return o

    def torso(self):
        b = [((x, y, z), 30) for x in (-15, 15) for y in (188, 205) for z in (-8, 8)]
        o = shaded(self.H(b), LILAC, sh=(4, 7), li=(3, 5))
        c = self.cam.c
        if c > 0.15:
            pb = [((x, y, 38.5), (5, 5, 0)) for x in (-10, 10) for y in (190, 203)]
            o += shaded(self.H(pb), METAL, sh=(0, 0), li=(0, 3), sw=4)
            o += line([self.p((-5, 191, 38.5)), self.p((5, 191, 38.5))], 3.5)
            for x, col in ((-28, "#00EF00"), (28, "#EDE600")):
                o += flat(self.H([((x, 197, 33), (6.5, 6.5, 2))]), col, 4)
        return o

    def tail(self):
        return shaded(self.H([((0, 224, -46), 16)]), WHITE, sh=(3, 5), li=(0, 0))

    def arm_upper(self, nm):
        J = self.J
        return shaded(self.H([(J["sh_"+nm], 10.5), (J["el_"+nm], 9.5)]), LILAC)

    def arm_lower(self, nm):
        J = self.J
        o = ""
        if self.pose.get("tele_"+nm, 0):   # inner rod, two stages, then a cuff at the wrist
            E, S2, Wr, fd = J["el_"+nm], J["sleeve_"+nm], J["wr_"+nm], J["fd_"+nm]
            mid = add(S2, mul(sub(Wr, S2), 0.5))
            o += shaded(self.H([(add(S2, mul(fd, -6)), 5.5), (Wr, 5.5)]), MITT, sh=(1.5, 0), li=(1.5, 0), sw=4)
            o += shaded(self.H([(add(S2, mul(fd, -6)), 7.5), (mid, 7.5)]), DARK, sh=(0, 0), li=(2, 0), sw=4)
            o += shaded(self.H([(add(Wr, mul(fd, -5)), 8), (Wr, 8)]), LILAC, sw=4)
        o += shaded(self.H([(J["el_"+nm], 9.5), (J["sleeve_"+nm], 9)]), LILAC)
        x, y = self.p(J["el_"+nm]); x2, y2 = self.p(J["sleeve_"+nm])
        if math.hypot(x2-x, y2-y) > 16:
            o += '<circle cx="%.1f" cy="%.1f" r="3.6" fill="#D6E8E8" stroke="%s" stroke-width="3"/>' % (x, y, OUT)
        return o

    def hand(self, nm, part="all"):
        J = self.J; sg = 1 if nm == "L" else -1
        Hc = J["hand_"+nm]
        o = ""
        if part in ("all", "palm"):
            th = add(Hc, (-8*sg, -10, 2))
            o += shaded(self.H([(th, 5.5)]), MITT)
            o += shaded(self.H([(Hc, 13)]), MITT, sh=(2, 3), li=(2, 3))
        if part == "fingers":   # the mitten's finger pad, wrapping in front of a pole
            a = add(Hc, (-1*sg, 1, 0)); b = add(Hc, (-13*sg, 1, 0))
            o += shaded(self.H([(a, 6.5), (b, 6.5)]), MITT, sh=(1, 2), li=(1, 2))
        return o

    def leg_upper(self, nm):
        J = self.J
        return shaded(self.H([(J["hip_"+nm], 14), (J["knee_"+nm], 10)]), LILAC)

    def leg_lower(self, nm):
        J = self.J
        o = shaded(self.H([(J["knee_"+nm], 9.5), (J["ank_"+nm], 7.5)]), LILAC)
        x, y = self.p(J["knee_"+nm]); x2, y2 = self.p(J["ank_"+nm])
        if math.hypot(x2-x, y2-y) > 16:
            o += '<circle cx="%.1f" cy="%.1f" r="3.6" fill="#D6E8E8" stroke="%s" stroke-width="3"/>' % (x, y, OUT)
        return o

    def foot(self, nm):
        J = self.J; sg = 1 if nm == "L" else -1
        A = J["ank_"+nm]; mode = self.pose["leg_"+nm][2]
        c = self.cam.c
        if mode[0] == "ground":
            up = mode[1]                        # heel raise; the toe stays on the ground
            gx = A[0]+2*sg; g = 285 - self.dy   # sole stays on the ground line
            b = [((A[0], A[1]-2, A[2]), (9, 8, 8)),
                 ((gx, g-9-up, A[2]-9), (13, 9, 8)),
                 ((gx, g-7-up*0.4, A[2]+16), (17, 7, 9)),
                 ((gx+1*sg, g-13, A[2]+40), (20, 13, 12))]
            o = shaded(self.H(b), LILAC)
            if c > 0.3:
                for off in (-7, 7):
                    a = self.p((gx+sg+off, g-10, A[2]+52)); bb = self.p((gx+sg+off, g-2.5, A[2]+52))
                    o += line([a, bb], 4)
            return o
        f = norm(side(mode, sg))
        b = [(A, (9, 8, 8)), (add(A, (0, -3, -7)), (11, 7, 7)),
             (add(A, mul(f, 22)), (16, 9, 9)), (add(A, mul(f, 44)), (19, 13, 12))]
        o = shaded(self.H(b), LILAC)
        if c > 0.3:
            T = add(A, mul(f, 44))
            for off in (-7, 7):
                o += line([self.p(add(T, (off, 4, 6))), self.p(add(T, (off, 11.5, 6)))], 4)
        return o

    def ear(self, nm, seg):
        J = self.J; c, s = self.cam.c, self.cam.s
        R0, M, T = J["ear0_"+nm], J["ear1_"+nm], J["ear2_"+nm]
        d1, d2 = J["ed1_"+nm], J["ed2_"+nm]
        if seg == 1:
            a, b, d, ra, rb = add(R0, mul(d1, 4)), M, d1, 16.5, 19
            pa, pb = add(R0, mul(d1, 20)), add(M, mul(d1, -13))
            rpa, rpb = 8.5, 10.5
        else:
            a, b, d, ra, rb = M, T, d2, 19, 13
            pa, pb = add(M, mul(d2, 14)), add(T, mul(d2, -1))
            rpa, rpb = 10.5, 6.5
        o = shaded(self.H([(a, (ra, ra, 11)), (b, (rb, rb, 9))]), LILAC)
        if c > 0.15:   # pink inner panel on the front face
            pa = add(pa, (0, 0, 10)); pb = add(pb, (0, 0, 9))
            o += flat(self.H([(pa, (rpa, rpa, 0)), (pb, (rpb, rpb, 0))]), PINK, 4)
        elif c < -0.15:  # back rib
            o += line([self.p(add(a, mul(d, 16))), self.p(add(b, mul(d, -8)))], 4, "#6B3FC2")
        if seg == 2:   # mid hinge pin
            x, y = self.p(M)
            o += '<circle cx="%.1f" cy="%.1f" r="4.6" fill="#D6E8E8" stroke="%s" stroke-width="3.5"/>' % (x, y, OUT)
        return o

    def part(self, name):
        if name == "head": return self.head()
        if name == "face": return self.face()
        if name == "teeth": return self.teeth()
        if name == "lamp": return self.lamp()
        if name == "torso": return self.torso()
        if name == "tail_1": return self.tail()
        k, _, nm = name.rpartition("_")
        if k == "cheek": return self.cheek(nm)
        if k == "ear_mount": return self.ear_mount(nm)
        if k == "arm_upper": return self.arm_upper(nm)
        if k == "arm_lower": return self.arm_lower(nm)
        if k == "hand": return self.hand(nm)
        if k == "leg_upper": return self.leg_upper(nm)
        if k == "leg_lower": return self.leg_lower(nm)
        if k == "foot": return self.foot(nm)
        m = re.match(r"ear_([LR])_(\d)", name)
        if m: return self.ear(m.group(1), int(m.group(2)))
        raise KeyError(name)

def figure(view, cam, pose, order, extra=None):
    rig = Rig(cam, pose)
    o = ""
    for name in order:
        if extra and name in extra:
            body = extra[name](rig)
        else:
            body = rig.part(name)
        if body:
            o += '<g id="%s-%s" data-part="%s">%s</g>\n' % (view, name, name, body)
    return o

# ---------- draw orders (back to front) ----------
ORDER = {
 "front": ["tail_1", "cheek_L", "cheek_R", "ear_R_1", "ear_R_2", "ear_L_1", "ear_L_2",
           "leg_lower_L", "leg_lower_R", "foot_L", "foot_R", "torso", "leg_upper_L", "leg_upper_R",
           "arm_upper_L", "arm_upper_R", "head", "ear_mount_L", "ear_mount_R", "lamp", "teeth", "face",
           "arm_lower_L", "arm_lower_R", "hand_L", "hand_R"],
 "threeq": ["tail_1", "cheek_R", "ear_R_1", "ear_R_2", "arm_upper_R", "leg_lower_R", "foot_R",
            "arm_lower_R", "hand_R", "leg_lower_L", "torso", "leg_upper_R", "foot_L", "leg_upper_L",
            "ear_L_1", "ear_L_2", "head", "cheek_L", "ear_mount_R", "ear_mount_L", "lamp", "teeth", "face",
            "arm_upper_L", "arm_lower_L", "hand_L"],
 "side": ["cheek_R", "ear_R_1", "ear_R_2", "ear_mount_R", "arm_upper_R", "arm_lower_R", "hand_R",
          "leg_upper_R", "leg_lower_R", "foot_R", "tail_1", "torso", "lamp", "ear_L_1", "ear_L_2",
          "head", "teeth", "face", "cheek_L", "ear_mount_L",
          "leg_lower_L", "leg_upper_L", "foot_L", "arm_upper_L", "arm_lower_L", "hand_L"],
 "back": ["face", "teeth", "lamp", "hand_L", "hand_R", "arm_lower_L", "arm_lower_R",
          "leg_upper_L", "leg_upper_R", "foot_L", "foot_R", "leg_lower_L", "leg_lower_R",
          "cheek_L", "cheek_R", "torso", "tail_1", "head", "ear_L_1", "ear_L_2", "ear_R_1", "ear_R_2",
          "ear_mount_L", "ear_mount_R", "arm_upper_L", "arm_upper_R"],
}
VIEWS = [("front", 0, "FRONT"), ("threeq", 40, "THREE-QUARTER"), ("side", 90, "SIDE"), ("back", 180, "BACK")]
BG = "#F4F6F7"

def svg(w, h, body, vb=None):
    vb = vb or "0 0 %g %g" % (w, h)
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="%g" height="%g" viewBox="%s">\n%s</svg>\n' % (w, h, vb, body))

def label(x, y, t, size=11, weight=700, fill="#16323f"):
    return ('<text x="%g" y="%g" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" '
            'font-size="%g" font-weight="%d" letter-spacing="1" fill="%s">%s</text>\n' % (x, y, size, weight, fill, t))

def blacken(s):
    s = re.sub(r'(fill|stroke)="#[0-9A-Fa-f]{3,6}"', r'\1="#000"', s)
    return s

TOP = 100  # box extended upward by 100 units for the ears: each view box is 200 x 400
def turnaround(sil=False, only=None, pose_fn=None, tag=""):
    pose_fn = pose_fn or ready_pose
    gap = 20
    views = [v for v in VIEWS if (only is None or v[0] in only)]
    W = gap + len(views)*(200+gap); Hh = TOP + 300 + 40
    o = '<rect width="%g" height="%g" fill="%s"/>\n' % (W, Hh, "#FFFFFF" if sil else BG)
    for i, (name, deg, lab) in enumerate(views):
        x0 = gap + i*(200+gap)
        g = figure(tag+name, Cam(deg), pose_fn(), ORDER[name])
        if sil: g = blacken(g)
        else:
            o += '<rect x="%g" y="0" width="200" height="400" fill="none" stroke="#DCE3E7" stroke-width="1"/>\n' % x0
        o += '<g id="view-%s" transform="translate(%g,%g)">\n%s</g>\n' % (name, x0, TOP, g)
        o += label(x0+100, TOP+320, lab, fill="#000" if sil else "#16323f")
    o += '<path d="M%g,%g H%g" stroke="%s" stroke-width="2" stroke-linecap="round"/>\n' % (
        gap/2, TOP+285+SW/2, W-gap/2, "#000" if sil else "#9FB0BA")
    return svg(W, Hh, o)

# ---------- expressions ----------
HEAD_ORDER_BEHIND = ["cheek_L", "cheek_R", "ear_R_1", "ear_R_2", "ear_L_1", "ear_L_2", "head",
                     "ear_mount_L", "ear_mount_R", "lamp", "teeth", "face"]
HEAD_ORDER_FRONT = ["cheek_L", "cheek_R", "head", "lamp", "teeth", "face",
                    "ear_R_1", "ear_L_1", "ear_mount_L", "ear_mount_R", "ear_R_2", "ear_L_2"]
EXPR = [
 ("neutral", "NEUTRAL", "ears up, one tip cocked", HEAD_ORDER_BEHIND,
  ((0.12, -0.98, 0.06), (0.50, -0.72, 0.50)), ((0.10, -0.95, -0.28), (0.14, -0.88, -0.45))),
 ("eager", "EAGER", "both ears bolt upright, tips in", HEAD_ORDER_BEHIND,
  ((0.02, -1, 0), (-0.10, -0.99, 0.1)), ((0.02, -1, 0), (-0.10, -0.99, 0.1))),
 ("thinking", "THINKING", "one ear up, the other folds over to cross it", HEAD_ORDER_BEHIND,
  ((0.05, -1, 0), (-0.93, -0.36, 0.1)), ((0.02, -1, 0), (0.22, -0.97, 0))),
 ("surprised", "SURPRISED", "ears snap out to a stiff wide V", HEAD_ORDER_BEHIND,
  ((0.42, -0.91, 0), (0.42, -0.91, 0)), ((0.42, -0.91, 0), (0.42, -0.91, 0))),
 ("deflated", "DEFLATED", "ears fold down over the cheeks", HEAD_ORDER_FRONT,
  ((0.93, -0.16, 0.1), (0.12, 0.99, 0.1)), ((0.93, -0.16, 0.1), (0.02, 1.0, 0.1))),
 ("pictogram", "PICTOGRAM  (compare)", "ears copy the bars: one folded short, one tall", HEAD_ORDER_BEHIND,
  ((0.0, -1, 0), (0.0, -1, 0)), ((0.02, -1, 0), (0.97, 0.22, 0.1))),
]
def expressions():
    cw, ch = 260, 320
    W = cw*3; Hh = ch*2+10
    o = '<rect width="%g" height="%g" fill="%s"/>\n' % (W, Hh, BG)
    for i, (ex, lab, note, order, eL, eR) in enumerate(EXPR):
        col, row = i % 3, i//3
        pose = ready_pose(); pose["expr"] = ex; pose["ear_L"] = eL; pose["ear_R"] = eR
        g = figure("x"+ex, Cam(0, 0), pose, order)
        o += '<g id="expr-%s" transform="translate(%g,%g)">\n%s</g>\n' % (ex, col*cw+cw/2, row*ch+110, g)
        o += label(col*cw+cw/2, row*ch+292, lab, 12)
        o += label(col*cw+cw/2, row*ch+308, note, 10, 400, "#5b6f7a")
    return svg(W, Hh, o)

# ---------- pose: mid-bounce holding a sign ----------
def sign_figure(tag, cx, flourish):
    """One-handed side hold (STYLE.md owner decision). The LEFT hand holds the pole
    out beside the head; the right hand is free. flourish=True telescopes the forearm."""
    pose = ready_pose()
    if not flourish:
        lift = 70
        pose.update(lift=lift, expr="eager",
                    arm_L=("dir", (0.80, 0.55, 0.20), (0.62, -0.72, 0.30)),
                    arm_R=("dir", (0.96, 0.10, 0.20), (0.74, -0.62, 0.25)),
                    leg_L=((0.30, 0.62, 0.72), (-0.05, 0.80, -0.60), (0.10, 0.90, 0.42)),
                    leg_R=((0.22, 0.92, 0.30), (0.02, 0.98, -0.18), (0.12, 0.93, 0.34)),
                    ear_L=((-0.42, -0.90, 0), (-0.80, -0.60, 0)),
                    ear_R=((0.50, -0.86, 0), (0.92, -0.38, 0)))
        tilt, plen, bw, bh = 13, 150, 132, 92
    else:
        lift = 70
        pose.update(lift=lift, expr="surprised", tele_L=125,
                    arm_L=("dir", (0.80, -0.55, 0.10), (0.22, -0.97, 0.10)),
                    arm_R=("dir", (0.90, 0.40, 0.10), (0.85, 0.50, 0.15)),
                    leg_L=((0.20, 0.95, 0.22), (0.02, 0.99, -0.10), (0.10, 0.96, 0.25)),
                    leg_R=((0.20, 0.95, 0.22), (0.02, 0.99, -0.10), (0.10, 0.96, 0.25)),
                    ear_L=((-0.30, -0.95, 0), (-0.45, -0.89, 0)),
                    ear_R=((0.42, -0.91, 0), (0.42, -0.91, 0)))
        tilt, plen, bw, bh = 4, 70, 132, 92
    def geom(rig):
        hx, hy = rig.p(rig.J["hand_L"])
        return hx-6, hy
    def pole(rig):
        px, py = geom(rig)
        d = "M%.1f,%.1f V%.1f" % (px, py+34, py-plen)
        o = '<g transform="rotate(%g %.1f %.1f)">' % (tilt, px, py)
        o += '<path d="%s" stroke="%s" stroke-width="14" stroke-linecap="round"/>' % (d, OUT)
        o += '<path d="%s" stroke="#D6E8E8" stroke-width="6" stroke-linecap="round"/>' % d
        o += '<path d="M%.1f,%.1f V%.1f" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>' % (px-1.7, py+34, py-plen)
        return o+'</g>'
    def board(rig):
        px, py = geom(rig)
        bx, by = px-bw/2, py-plen-bh+10
        d = "M%.1f,%.1f h%g a16,16 0 0 1 16,16 v%g a16,16 0 0 1 -16,16 h%g a16,16 0 0 1 -16,-16 v%g a16,16 0 0 1 16,-16 Z" % (
            bx+16, by, bw-32, bh-32, -(bw-32), -(bh-32))
        return '<g transform="rotate(%g %.1f %.1f)">%s</g>' % (tilt, px, py, shaded(d, WHITE, sh=(0, 6), li=(0, 0), sw=6))
    extra = {"pole": pole, "board": board, "fingers_L": lambda r: r.hand("L", "fingers")}
    order = ["tail_1", "cheek_L", "cheek_R", "ear_R_1", "ear_L_1", "ear_R_2", "ear_L_2",
             "leg_lower_R", "foot_R", "leg_upper_R", "leg_lower_L", "torso", "foot_L", "leg_upper_L",
             "head", "ear_mount_L", "ear_mount_R", "lamp", "teeth", "face",
             "arm_upper_R", "arm_lower_R", "hand_R",
             "arm_upper_L", "arm_lower_L", "hand_L", "pole", "fingers_L", "board"]
    return figure(tag, Cam(0, cx), pose, order, extra)

def sign_pose():
    W, top = 640, 200
    Hh = top+300+40
    o = '<rect width="%g" height="%g" fill="%s"/>\n' % (W, Hh, BG)
    o += '<path d="M20,%g H%g" stroke="#9FB0BA" stroke-width="2" stroke-linecap="round"/>\n' % (top+287.5, W-20)
    for x0, x1 in ((120, 134), (150, 170), (186, 200)):   # bounce ticks on the ground
        o += '<path d="M%g,%g H%g" stroke="#9FB0BA" stroke-width="5" stroke-linecap="round"/>\n' % (x0, top+277, x1)
    o += '<g id="pose-holding-sign" transform="translate(0,%g)">\n%s</g>\n' % (top, sign_figure("sign", 160, False))
    k = 0.78   # the flourish is a smaller inset figure on the same ground line
    o += '<g id="pose-flourish" transform="translate(%g,%g) scale(%g)">\n%s</g>\n' % (
        452, top+285*(1-k), k, sign_figure("flourish", 0, True))
    o += label(160, top+318, "STANDARD HOLD")
    o += label(160, top+333, "one hand, pole at the side, free hand gestures", 10, 400, "#5b6f7a")
    o += label(470, top+318, "FLOURISH  (rare)")
    o += label(470, top+333, "forearm telescopes and thrusts the sign high", 10, 400, "#5b6f7a")
    return svg(W, Hh, o)

def write(name, s):
    with open(os.path.join(HERE, name), "w") as f: f.write(s)
def render(name, zoom=2):
    subprocess.run(["rsvg-convert", "-z", str(zoom), os.path.join(HERE, name+".svg"), "-o",
                    os.path.join(HERE, name+".png")], check=True)

if __name__ == "__main__":
    write("turnaround.svg", turnaround()); render("turnaround")
    write("_silhouette.svg", turnaround(sil=True))
    subprocess.run(["rsvg-convert", "-z", "2", os.path.join(HERE, "_silhouette.svg"), "-o",
                    os.path.join(HERE, "silhouette.png")], check=True)
    os.remove(os.path.join(HERE, "_silhouette.svg"))
    write("turnaround-neutral.svg", turnaround(pose_fn=neutral_pose, tag="n")); render("turnaround-neutral")
    write("expressions.svg", expressions()); render("expressions")
    write("pose-holding-sign.svg", sign_pose()); render("pose-holding-sign")
    print("ok")

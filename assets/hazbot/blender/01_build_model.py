"""Build the 3D Hazbot: mesh, materials, armature and rigid skin weights.

Run alone (model only, writes two preview renders):
    blender -b -P assets/hazbot/blender/01_build_model.py
Normally it is run BY 02_build_clips.py, which builds the model in-process,
authors the clips and exports assets/hazbot/hazbot.glb. No .blend file is
written or read: everything is rebuilt from this script each time.

Source art: assets/hazbot/reference/hazbot-{back,eyes,blinks}.svg, a 48x48
front-view bust (helmet, head, top of the torso). Every measurement tagged
"svg" below is read from those files, in SVG user units with the group
transform (0.5003, 3.0001) of hazbot-back.svg already applied. Everything not
tagged is invented; docs/HAZBOT-CHARACTER.md lists the inventions.

Working space while building ("art units"): Vector((depth, lateral, up)) where
  depth   = toward the character's front            (Blender +X)
  lateral = character's left; = svg x - 24          (Blender +Y)
  up      = GROUND - svg y                          (Blender +Z)
The whole thing is scaled by S at the end so the character is SPEC["height"]
Blender units tall with the foot point at the origin. The glTF exporter turns
Blender +Z up into glTF +Y up; front stays +X (the rig contract's convention).

Method:
- Every part is a small generated mesh (lathe / superellipsoid / tube / patch),
  bound RIGIDLY (weight 1.0) to one bone. A robot has no soft joints.
- Three flat tones per colour are assigned per FACE (light / base / shadow
  materials), from ring index, height or normal -- no textures, no vertex paint.
- The heavy outline is an inverted hull: a copy of each outlined part pushed
  out along its smooth vertex normals, faces reversed, navy material, drawn
  only where the part's own front faces do not cover it (materials are
  single-sided, so three.js culls the hull's outward faces).
- The face (frame, screen, brows, mouth, eyes) is geometry conforming to the
  head's front surface; eyes and brows have their own bones.
"""
import bpy
import math
import os
from mathutils import Vector, Matrix

sin, cos, pi = math.sin, math.cos, math.pi

# =====================================================================  SPEC
# One table of palette, proportions and parts. A sibling character is this
# script fed a different SPEC (docs/design/family/STYLE.md's body plan uses
# the same part and bone names).
SPEC = {
    "name": "Hazbot",
    "height": 2.0,            # Blender units, foot point to helmet crest
    "ground": 68.9,           # svg y of the ground line (invented: art stops at 46.5)
    "top": 2.9,               # svg y of the highest point (helmet crest), svg
    "outline": 0.55,          # outline weight, art units (svg strokes are ~0.75)
    "palette": {              # all svg fills
        "outline":   "#070D28",   # helmet outline colour; used for every outline
        "black":     "#000000",   # eyes, brows, mouth
        "white":     "#FFFFFF",   # eye glints, lamp
        "red":       "#FF0000", "red_lt": "#FFABAB", "red_dk": "#AD0000",
        "blue":      "#2BB3EF", "blue_lt": "#86DDFC", "blue_dk": "#007EC4",
        "screen":    "#96F1FF", "screen_dk": "#3ACDDD",
        "lamp_dk":   "#AFD6D8",
        "plate":     "#D6E8E8",
        "green":     "#00EF00",
        "yellow":    "#EDE600",
    },
    # head: svg blue box x 8.0-40.0, y 12.5-41.6. depth is invented.
    "head": {"h": 27.05, "r_lat": 16.0, "r_up": 14.55, "r_dep": 13.0, "n": 4.0,
             "shadow_below_h": 35.2},                       # svg Fill-81 band
    # screen: svg frame x 10.2-37.8, y 17.5-38.8; screen x 10.9-37.1, y 18.2-38.1
    "screen": {"h": 28.15, "frame": (13.8, 10.65), "glass": (13.1, 9.95), "n": 3.6,
               "band_above_h": 21.6},                       # svg Fill-89 band
    # eyes: hazbot-eyes.svg. centres x 16.55 / 31.45, y 27.63; r 3.37; glint r 1.25
    "eye": {"lat": 7.45, "h": 27.63, "r": 3.37, "glint_r": 1.25,
            "glint_off": (-0.65, 0.95),                     # (lateral, up) from eye centre
            "pivot_back": 9.0},                             # invented: gaze pivot depth
    # brows: svg Fill-105/107, inner end high. (lat, h) inner -> outer
    "brow": {"inner": (6.5, 22.0), "outer": (9.0, 23.0), "r": 0.55},
    # mouth: svg Fill-103, a lower half circle
    "mouth": {"h": 31.76, "r": 1.98, "tube": 0.44},
    # ears: svg red puck x 5.3-9.3 y 22.4-34.5, blue cap x 2.7-6.6 y 23.2-33.6
    "ear": {"h": 28.45, "lat0": 14.2, "lat1": 18.7, "r": 6.0, "cap_r": 5.2, "cap_out": 2.6},
    # helmet: svg dome x 7.4-40.6 top y 4.5; brim x 0.5-47.5; shield + lamp
    "helmet": {"dome_h": 16.0, "dome_top": 4.6, "dome_lat": 16.2, "dome_dep": 15.0,
               "brim_in": (15.8, 14.6), "brim_in_h": 14.6,
               "brim_lat": 23.5, "brim_front": 18.5, "brim_rear": 21.0,   # front/rear invented
               "brim_drop_front": 4.2, "brim_drop_side": 11.7, "brim_drop_rear": 6.0,
               "brim_thick": 1.2,
               "shield": [(-6.1, 14.4), (-7.2, 9.6), (0.0, 3.7), (7.2, 9.6), (6.1, 14.4)],
               "shield_dep": 15.5, "shield_lean": math.radians(28), "shield_thick": 1.0,
               "lamp_h": 10.6, "lamp_r": 3.9, "lamp_ring_r": 4.6,
               "seam_az": (40, 140)},                       # degrees from front, both sides
    # torso: svg shows only y 38.5-46.5 (x 13.6-34.4 at the crop). (r_lat, h)
    "torso": {"profile": [(5.5, 39.0), (8.0, 39.8), (9.6, 42.0), (10.4, 45.0), (10.5, 49.0),
                          (10.0, 53.0), (8.6, 56.0), (6.0, 57.8), (0.0, 58.4)],
              "dep_scale": 0.82, "collar_above_h": 42.6, "shadow_below_h": 55.0,
              "plate": {"h": 47.6, "frame": (3.7, 4.3), "face": (3.0, 3.6), "n": 4.0,
                        "slot_h": 45.3, "slot_half": 1.7, "slot_r": 0.36},
              "lights": [("green", -6.7), ("yellow", 6.7)],  # svg: green at x 17.3
              "light_h": 46.7, "light_r": 1.25, "light_ring_r": 1.95},
    # limbs: invented, proportioned to the family body plan (STYLE.md)
    "arm": {"shoulder": (9.0, 43.5), "out_deg": 28.0, "upper": 6.4, "lower": 6.4,
            "r_upper": 2.0, "r_lower": 1.8, "hand_len": 5.6, "hand_r": 2.5,
            "telescope": 6.0, "rod_r": 0.95},   # the wrist slides out this far on a pale rod
    "leg": {"hip": (3.8, 57.0), "upper": 4.7, "lower": 4.3, "r_upper": 2.0, "r_lower": 1.9,
            "foot_c": (3.9, 1.2, 67.0), "foot_r": (2.6, 3.8, 1.9), "sole_below_h": 67.9},
    "pelvis_h": 57.5, "neck_h": 40.5,
}

P = SPEC["palette"]
G = SPEC["ground"]
S = SPEC["height"] / (G - SPEC["top"])          # art units -> Blender units


def A(lat, dep, h):
    """Art coordinates (lateral, depth, svg-y) -> working vector."""
    return Vector((dep, lat, G - h))


def Hh(v):
    """svg y of a working vector."""
    return G - v.z


def sp(x, e):
    return math.copysign(abs(x) ** e, x)


# ================================================================ mesh builder
class Builder:
    def __init__(self):
        self.verts, self.vbone = [], []
        self.faces, self.fmat = [], []
        self.hull_parts = []                 # (vert index range, face index range)

    def add(self, rings, tone, bone, closed=True, hull=True, out=None):
        """Skin a list of rings into quads/tris and append it as one rigid part.

        rings: list of lists of Vector; a ring of length 1 is a pole.
        tone:  material name, or fn(face centre, face normal, row) -> name.
        out:   a direction the part's faces should face on average (open
               patches); closed parts are oriented by signed volume instead.
        """
        v0 = len(self.verts)
        idx = []
        for ring in rings:
            idx.append(list(range(len(self.verts), len(self.verts) + len(ring))))
            self.verts.extend(Vector(p) for p in ring)
        faces = []
        for j in range(len(rings) - 1):
            a, b = idx[j], idx[j + 1]
            if len(a) == 1 and len(b) == 1:
                continue
            n = max(len(a), len(b))
            span = n if closed else n - 1
            for i in range(span):
                i2 = (i + 1) % n
                if len(a) == 1:
                    faces.append(((a[0], b[i], b[i2]), j))
                elif len(b) == 1:
                    faces.append(((a[i], b[0], a[i2]), j))
                else:
                    faces.append(((a[i], b[i], b[i2], a[i2]), j))
        pts = self.verts
        cen = sum((pts[i] for i in range(v0, len(pts))), Vector()) / (len(pts) - v0)

        def fnormal(f):
            nrm = Vector()
            for k in range(len(f)):
                p, q = pts[f[k]], pts[f[(k + 1) % len(f)]]
                nrm += p.cross(q)
            return nrm

        if out is None:
            vol = sum(fnormal(f).dot(sum((pts[i] for i in f), Vector()) / len(f) - cen)
                      for f, _ in faces)
            flip = vol < 0
        else:
            flip = sum((fnormal(f) for f, _ in faces), Vector()).dot(out) < 0
        f0 = len(self.faces)
        for f, row in faces:
            if flip:
                f = tuple(reversed(f))
            c = sum((pts[i] for i in f), Vector()) / len(f)
            nrm = fnormal(f)
            nrm = nrm.normalized() if nrm.length > 1e-12 else Vector((0, 0, 1))
            self.faces.append(f)
            self.fmat.append(tone if isinstance(tone, str) else tone(c, nrm, row))
        self.vbone.extend([bone] * (len(self.verts) - v0))
        if hull:
            self.hull_parts.append((range(v0, len(self.verts)), range(f0, len(self.faces))))


def lathe(profile, origin, axis, u, v, su=1.0, sv=1.0, segs=20):
    """profile: [(radius, distance along axis)]; radius 0 makes a pole."""
    rings = []
    for r, a in profile:
        c = origin + axis * a
        if r <= 1e-9:
            rings.append([c])
        else:
            rings.append([c + (u * (su * cos(2 * pi * i / segs)) + v * (sv * sin(2 * pi * i / segs))) * r
                          for i in range(segs)])
    return rings


def frame_for(axis):
    axis = axis.normalized()
    ref = Vector((0, 0, 1)) if abs(axis.z) < 0.9 else Vector((1, 0, 0))
    u = axis.cross(ref).normalized()
    return axis, u, axis.cross(u).normalized()


def capsule(p0, p1, r0, r1, segs=14, cap=4):
    """Round-ended limb segment from p0 to p1."""
    axis, u, v = frame_for(p1 - p0)
    length = (p1 - p0).length
    prof = [(r0 * sin(pi / 2 * k / cap), -r0 * cos(pi / 2 * k / cap)) for k in range(cap)]
    prof += [(r0, 0.0), (r1, length)]
    prof += [(r1 * cos(pi / 2 * k / cap), length + r1 * sin(pi / 2 * k / cap)) for k in range(1, cap + 1)]
    return lathe(prof, p0, axis, u, v, segs=segs)


def dome(center, axis, r, bulge, segs=16, rows=4, rim=0.0):
    """A shallow button: disc of radius r bulging `bulge` along axis."""
    axis, u, v = frame_for(axis)
    prof = [(r, -rim)] if rim else []
    prof += [(r * cos(pi / 2 * k / rows), bulge * sin(pi / 2 * k / rows)) for k in range(rows + 1)]
    return lathe(prof, center, axis, u, v, segs=segs)


def superellipsoid(center, rx, ry, rz, n, segs=36, rows=20):
    e = 2.0 / n
    rings = []
    for j in range(rows + 1):
        phi = -pi / 2 + pi * j / rows
        if j in (0, rows):
            rings.append([center + Vector((0, 0, rz * sp(sin(phi), e)))])
            continue
        rings.append([center + Vector((rx * sp(cos(phi), e) * sp(cos(2 * pi * i / segs), e),
                                       ry * sp(cos(phi), e) * sp(sin(2 * pi * i / segs), e),
                                       rz * sp(sin(phi), e))) for i in range(segs)])
    return rings


def tube(path, r, segs=8):
    """Round tube along a polyline, with pointed-round ends."""
    path = [Vector(p) for p in path]
    tang = []
    for i in range(len(path)):
        a, b = path[max(i - 1, 0)], path[min(i + 1, len(path) - 1)]
        tang.append((b - a).normalized())
    _, nrm, _ = frame_for(tang[0])
    rings = [[path[0] - tang[0] * r]]
    for p, t in zip(path, tang):
        nrm = (nrm - t * nrm.dot(t)).normalized()
        bi = t.cross(nrm)
        rings.append([p + (nrm * cos(2 * pi * k / segs) + bi * sin(2 * pi * k / segs)) * r
                      for k in range(segs)])
    rings.append([path[-1] + tang[-1] * r])
    return rings


def patch(depth_fn, lat_c, h_c, a, b, n, offset, rows=14, cols=14):
    """A superellipse-shaped sheet lying `offset` proud of a surface.
    Rows are lines of constant svg y, so tone bands come out straight."""
    rings = []
    for j in range(rows + 1):
        w = sin(pi / 2 * (-1 + 2 * j / rows))
        h = h_c + b * w
        half = a * max(0.0, 1 - abs(w) ** n) ** (1.0 / n)
        if half < 1e-6:
            rings.append([A(lat_c, depth_fn(lat_c, h) + offset, h)])
        else:
            rings.append([A(lat_c + half * sin(pi / 2 * (-1 + 2 * i / cols)),
                            depth_fn(lat_c + half * sin(pi / 2 * (-1 + 2 * i / cols)), h) + offset, h)
                          for i in range(cols + 1)])
    return rings


FRONT = Vector((1, 0, 0))


# =============================================================== the character
def build(spec):
    B = Builder()
    hd, sc, ey, br, mo, ea, he, to, ar, lg = (spec[k] for k in (
        "head", "screen", "eye", "brow", "mouth", "ear", "helmet", "torso", "arm", "leg"))

    def face_depth(lat, h):
        """Depth of the head's front surface at (lateral, svg y)."""
        val = 1 - abs(lat / hd["r_lat"]) ** hd["n"] - abs((h - hd["h"]) / hd["r_up"]) ** hd["n"]
        return hd["r_dep"] * max(val, 0.0) ** (1.0 / hd["n"])

    def torso_r(h):
        prof = to["profile"]
        for (r0, h0), (r1, h1) in zip(prof, prof[1:]):
            if h0 <= h <= h1:
                return r0 + (r1 - r0) * (h - h0) / (h1 - h0)
        return 0.0

    def torso_depth(lat, h):
        return to["dep_scale"] * math.sqrt(max(torso_r(h) ** 2 - lat ** 2, 0.0))

    # ---- head ---------------------------------------------------------------
    B.add(superellipsoid(A(0, 0, hd["h"]), hd["r_dep"], hd["r_lat"], hd["r_up"], hd["n"]),
          lambda c, n, j: "blue_dk" if Hh(c) > hd["shadow_below_h"] else "blue", "head")
    # screen: navy frame, glass, and the darker band under the helmet brim
    B.add(patch(face_depth, 0, sc["h"], sc["frame"][0], sc["frame"][1], sc["n"], 0.30),
          "outline", "head", closed=False, hull=False, out=FRONT)
    B.add(patch(face_depth, 0, sc["h"], sc["glass"][0], sc["glass"][1], sc["n"], 0.60, rows=20),
          lambda c, n, j: "screen_dk" if Hh(c) < sc["band_above_h"] else "screen",
          "head", closed=False, hull=False, out=FRONT)
    # mouth: lower half circle
    B.add(tube([A(mo["r"] * cos(t), face_depth(mo["r"] * cos(t), mo["h"] + mo["r"] * sin(t)) + 0.95,
                  mo["h"] + mo["r"] * sin(t)) for t in [pi * k / 10 for k in range(11)]],
               mo["tube"], segs=6),
          "black", "head", hull=False)
    # ears: red puck, blue cap with a light top and a dark bottom
    for s in (1, -1):
        side = "L" if s > 0 else "R"
        ax = Vector((0, s, 0))
        _, u, v = frame_for(ax)
        t0 = ea["lat1"] - ea["lat0"]
        B.add(lathe([(0, 0), (ea["r"], 0), (ea["r"], t0 - 0.8), (ea["r"] - 0.8, t0), (0, t0)],
                    A(s * ea["lat0"], 0, ea["h"]), ax, u, v, segs=24),
              lambda c, n, j: "red_dk" if n.z < -0.5 else ("red_lt" if n.z > 0.75 else "red"), "head")
        B.add(dome(A(s * ea["lat1"], 0, ea["h"]), ax, ea["cap_r"], ea["cap_out"], segs=24, rows=5),
              lambda c, n, j: "blue_dk" if n.z < -0.42 else ("blue_lt" if n.z > 0.42 else "blue"), "head")
        # brows (own bones, so expression can be keyed)
        (li, hi), (lo, ho) = br["inner"], br["outer"]
        B.add(tube([A(s * (li + (lo - li) * k / 4), face_depth(li + (lo - li) * k / 4, hi) + 1.0,
                      hi + (ho - hi) * k / 4) for k in range(5)], br["r"], segs=6),
              "black", f"brow_{side}", hull=False)
        # eyes: a black button with one white glint, up-left as the viewer sees it
        ec = A(s * ey["lat"], face_depth(ey["lat"], ey["h"]) + 0.75, ey["h"])
        B.add(dome(ec, FRONT, ey["r"], 0.45, segs=24, rows=3, rim=0.5), "black", f"eye_{side}", hull=False)
        B.add(dome(ec + Vector((0.42, ey["glint_off"][0], ey["glint_off"][1])), FRONT,
                   ey["glint_r"], 0.2, segs=14, rows=2, rim=0.2), "white", f"eye_{side}", hull=False)

    # ---- helmet -------------------------------------------------------------
    dome_c = A(0, -0.3, he["dome_h"])
    dh = he["dome_h"] - he["dome_top"]
    rows = 8
    B.add(lathe([(cos(pi / 2 * k / rows), dh * sin(pi / 2 * k / rows)) for k in range(rows + 1)],
                dome_c, Vector((0, 0, 1)), Vector((1, 0, 0)), Vector((0, 1, 0)),
                su=he["dome_dep"], sv=he["dome_lat"], segs=32),
          "red", "helmet")

    def on_dome(az, el, lift=0.0):
        return dome_c + Vector(((he["dome_dep"] + lift) * cos(el) * cos(az),
                                (he["dome_lat"] + lift) * cos(el) * sin(az),
                                (dh + lift) * sin(el)))
    # seams (the nested arches of the art, read as meridians) and the comb
    for az_deg in he["seam_az"]:
        for s in (1, -1):
            B.add(tube([on_dome(s * math.radians(az_deg), math.radians(8 + 82 * k / 8), 0.05)
                        for k in range(9)], 0.32, segs=5), "outline", "helmet", hull=False)
    B.add(tube([on_dome(0 if k <= 9 else pi, math.radians(20 + 70 * k / 9 if k <= 9 else 90 - 80 * (k - 9) / 9), 0.2)
                for k in range(19)], 0.75, segs=6), "red_lt", "helmet", hull=False)
    # brim: a skirt that drops more at the sides than at the front
    segs = 40
    rho_rows = [0.0, 0.2, 0.42, 0.62, 0.82, 0.95, 1.0]

    def brim_pt(k, rho, under):
        th = 2 * pi * k / segs
        front = cos(th) >= 0
        inner = Vector((he["brim_in"][1] * cos(th) - 0.3, he["brim_in"][0] * sin(th)))
        outer = Vector(((he["brim_front"] if front else he["brim_rear"]) * cos(th) - 0.3,
                        he["brim_lat"] * sin(th)))
        edge = he["brim_drop_front"] if front else he["brim_drop_rear"]
        drop = edge * cos(th) ** 2 + he["brim_drop_side"] * sin(th) ** 2
        p = inner + (outer - inner) * rho
        h = he["brim_in_h"] + drop * rho ** 1.25 + (he["brim_thick"] * min(1.0, (1 - rho) * 6) if under else 0.0)
        return A(p.y, p.x, h)
    brim = [[brim_pt(k, rho, False) for k in range(segs)] for rho in rho_rows]
    brim += [[brim_pt(k, rho, True) for k in range(segs)] for rho in reversed(rho_rows[:-1])]
    B.add(brim, lambda c, n, j: "red_lt" if j == 0 else ("red" if j < 3 else "red_dk"), "helmet")
    # shield (leans back against the dome) and the white lamp on it
    lean = he["shield_lean"]
    base_h = he["shield"][0][1]

    def shield_pt(lat, h, back=0.0):
        up = base_h - h
        return A(lat, he["shield_dep"] - up * math.tan(lean) - back, h)
    sh = he["shield"]
    cen = (0.0, sum(h for _, h in sh) / len(sh))
    B.add([[shield_pt(*cen)], [shield_pt(l, h) for l, h in sh],
           [shield_pt(l, h, he["shield_thick"]) for l, h in sh], [shield_pt(*cen, he["shield_thick"])]],
          "red", "helmet")
    s_nrm = Vector((cos(lean), 0, sin(lean)))
    lamp_c = shield_pt(0, he["lamp_h"])
    B.add(dome(lamp_c, s_nrm, he["lamp_ring_r"], 0.35, segs=20, rows=2, rim=0.3),
          "outline", "helmet", hull=False)
    B.add(dome(lamp_c + s_nrm * 0.3, s_nrm, he["lamp_r"], 1.5, segs=20, rows=4),
          lambda c, n, j: "lamp_dk" if (c - lamp_c).dot(Vector((0, 0.7, -0.7))) > 0.45 * he["lamp_r"] else "white",
          "helmet", hull=False)

    # ---- torso --------------------------------------------------------------
    B.add(lathe([(r, G - h) for r, h in to["profile"]], Vector((0, 0, 0)), Vector((0, 0, 1)),
                Vector((1, 0, 0)), Vector((0, 1, 0)), su=to["dep_scale"], segs=28),
          lambda c, n, j: "red_dk" if (Hh(c) < to["collar_above_h"] or Hh(c) > to["shadow_below_h"]) else "red",
          "torso")
    pl = to["plate"]
    B.add(patch(torso_depth, 0, pl["h"], pl["frame"][0], pl["frame"][1], pl["n"], 0.25, rows=8, cols=8),
          "outline", "torso", closed=False, hull=False, out=FRONT)
    B.add(patch(torso_depth, 0, pl["h"], pl["face"][0], pl["face"][1], pl["n"], 0.5, rows=8, cols=8),
          "plate", "torso", closed=False, hull=False, out=FRONT)
    B.add(tube([A(pl["slot_half"] * k / 2, torso_depth(pl["slot_half"] * k / 2, pl["slot_h"]) + 0.6, pl["slot_h"])
                for k in (-2, -1, 0, 1, 2)], pl["slot_r"], segs=5), "black", "torso", hull=False)
    for colour, lat in to["lights"]:
        d = torso_depth(lat, to["light_h"])
        c = A(lat, d, to["light_h"])
        nrm = Vector((d / to["dep_scale"] ** 2, lat, 0)).normalized()
        B.add(dome(c, nrm, to["light_ring_r"], 0.45, segs=14, rows=2, rim=0.4), "outline", "torso", hull=False)
        B.add(dome(c + nrm * 0.35, nrm, to["light_r"], 0.8, segs=14, rows=3), colour, "torso", hull=False)

    # ---- limbs --------------------------------------------------------------
    joints = {}
    for s in (1, -1):
        side = "L" if s > 0 else "R"
        out = math.radians(ar["out_deg"])
        d = Vector((0, s * sin(out), -cos(out)))
        sh_p = A(s * ar["shoulder"][0], 0, ar["shoulder"][1])
        el_p = sh_p + d * ar["upper"]
        wr_p = el_p + d * ar["lower"]
        tip = wr_p + d * ar["hand_len"]
        joints[f"arm_{side}"] = (sh_p, el_p, wr_p, tip)
        B.add(capsule(sh_p, el_p, ar["r_upper"], ar["r_upper"] * 0.95), "red", f"arm_upper_{side}")
        B.add(capsule(el_p, wr_p, ar["r_lower"], ar["r_lower"]), "red", f"arm_lower_{side}")
        # cuff ring, then the mitten: an egg along the bone, with a thumb nub
        B.add(capsule(wr_p - d * 0.9, wr_p - d * 0.1, ar["r_lower"] + 0.35, ar["r_lower"] + 0.35, cap=2),
              "red_dk", f"arm_lower_{side}")
        # telescope rod: hidden inside the forearm at rest, bound to the hand,
        # revealed when a clip slides the hand bone out along the arm
        B.add(capsule(wr_p - d * (ar["telescope"] + 0.3), wr_p + d * 0.6, ar["rod_r"], ar["rod_r"], segs=8, cap=2),
              "plate", f"hand_{side}")
        hc = wr_p + d * (ar["hand_len"] * 0.52)
        ax, u, v = frame_for(d)
        hl = ar["hand_len"] * 0.48
        B.add(lathe([(ar["hand_r"] * cos(-pi / 2 + pi * k / 10), hl * sin(-pi / 2 + pi * k / 10)) for k in range(11)],
                    hc, ax, u, v, segs=14), "blue", f"hand_{side}")
        B.add(capsule(hc + Vector((ar["hand_r"] * 0.55, 0, 0)) - d * 0.6,
                      hc + Vector((ar["hand_r"] * 1.05, 0, 0)) + d * 0.5, 0.95, 0.85, segs=8, cap=3),
              "blue", f"hand_{side}")

        hip = A(s * lg["hip"][0], 0, lg["hip"][1])
        knee = hip + Vector((0, 0, -lg["upper"]))
        ankle = knee + Vector((0, 0, -lg["lower"]))
        joints[f"leg_{side}"] = (hip, knee, ankle)
        B.add(capsule(hip, knee, lg["r_upper"], lg["r_upper"]), "red_dk", f"leg_upper_{side}")
        B.add(capsule(knee, ankle, lg["r_lower"], lg["r_lower"]), "red", f"leg_lower_{side}")
        fc, fr = lg["foot_c"], lg["foot_r"]
        B.add(superellipsoid(A(s * fc[0], fc[1], fc[2]), fr[1], fr[0], fr[2], 3.0, segs=20, rows=10),
              lambda c, n, j: "blue_dk" if Hh(c) > lg["sole_below_h"] else "blue", f"foot_{side}")

    # ---- skeleton: name -> (head, tail, parent, connected) in art space ------
    bones = {}
    bones["root"] = (A(0, 0, G), A(0, 0, G - 4), None, False)
    bones["hips"] = (A(0, 0, spec["pelvis_h"]), A(0, 0, spec["pelvis_h"] - 4), "root", False)
    bones["torso"] = (A(0, 0, spec["pelvis_h"]), A(0, 0, spec["neck_h"]), "hips", False)
    bones["head"] = (A(0, 0, spec["neck_h"]), A(0, 0, he["brim_in_h"]), "torso", False)
    bones["helmet"] = (A(0, 0, he["dome_h"]), A(0, 0, he["dome_top"]), "head", False)
    for s in (1, -1):
        side = "L" if s > 0 else "R"
        piv = A(s * ey["lat"], face_depth(ey["lat"], ey["h"]) - ey["pivot_back"], ey["h"])
        bones[f"eye_{side}"] = (piv, piv + Vector((4, 0, 0)), "head", False)
        bl, bh = (br["inner"][0] + br["outer"][0]) / 2, (br["inner"][1] + br["outer"][1]) / 2
        bp = A(s * bl, face_depth(bl, bh), bh)
        bones[f"brow_{side}"] = (bp, bp + Vector((2, 0, 0)), "head", False)
        sh_p, el_p, wr_p, tip = joints[f"arm_{side}"]
        bones[f"arm_upper_{side}"] = (sh_p, el_p, "torso", False)
        bones[f"arm_lower_{side}"] = (el_p, wr_p, f"arm_upper_{side}", True)
        bones[f"hand_{side}"] = (wr_p, tip, f"arm_lower_{side}", False)   # free to slide
        hip, knee, ankle = joints[f"leg_{side}"]
        bones[f"leg_upper_{side}"] = (hip, knee, "hips", False)
        bones[f"leg_lower_{side}"] = (knee, ankle, f"leg_upper_{side}", True)
        bones[f"foot_{side}"] = (ankle, ankle + Vector((4.5, 0, -1.2)), f"leg_lower_{side}", False)
    # ---- family sockets (Unit F0 of docs/plans/2026-11-20-002-feat-hazbot-
    # family-rig-plan.md). No geometry, no weights (see SOCKET_BONES), never
    # keyed by Hazbot's clips. Added AFTER every original bone so nothing
    # about the original 21 changes.
    # tele_*: the family's telescoping sleeve. A SIBLING of hand_* under
    # arm_lower_*, at the wrist, along the forearm -- not inserted between
    # forearm and hand, because that would change hand_*'s parent and its
    # local rest translation (0, 0.1939, 0) -> 0, which assets/family/
    # skeleton.json pins. Same head, direction and roll as hand_*.
    # grip_*: the sign-pole socket, child of hand_* at the mitten's centre
    # (the palm); local +Y, the pole axis, points to the front at rest.
    for s in (1, -1):
        side = "L" if s > 0 else "R"
        sh_p, el_p, wr_p, tip = joints[f"arm_{side}"]
        d = (tip - wr_p).normalized()
        bones[f"tele_{side}"] = (wr_p, wr_p + d * (SOCKET_LEN / S), f"arm_lower_{side}", False)
        palm = wr_p + d * (ar["hand_len"] * 0.52)
        bones[f"grip_{side}"] = (palm, palm + Vector((SOCKET_LEN / S, 0, 0)), f"hand_{side}", False)
    return B, bones


# bones that carry no geometry and get no vertex group (Unit F0)
SOCKET_BONES = ("tele_L", "tele_R", "grip_L", "grip_R")
SOCKET_LEN = 0.04   # Blender units; a socket's length is arbitrary, only its head and axis matter


# ============================================================ into Blender
def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def make_material(name, hexcol):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    rgb = [srgb_to_linear(int(hexcol[i:i + 2], 16) / 255) for i in (1, 3, 5)]
    bsdf.inputs['Base Color'].default_value = (*rgb, 1)
    bsdf.inputs['Roughness'].default_value = 1.0
    bsdf.inputs['Metallic'].default_value = 0.0
    mat.use_backface_culling = True          # -> glTF doubleSided:false; the hull needs it
    return mat


def realise(spec):
    """Create the Hazbot mesh + HazbotRig armature in the current scene."""
    B, bones = build(spec)
    scene = bpy.context.scene
    names = list(P.keys())
    mats = {n: make_material(n, P[n]) for n in names}

    # smooth vertex normals of the plain mesh drive the outline hull
    tmp = bpy.data.meshes.new("tmp")
    tmp.from_pydata([tuple(v) for v in B.verts], [], B.faces)
    tmp.update()
    normals = [v.normal.copy() for v in tmp.vertices]
    bpy.data.meshes.remove(tmp)

    verts, vbone = list(B.verts), list(B.vbone)
    faces, fmat = list(B.faces), list(B.fmat)
    for vrange, frange in B.hull_parts:
        base = len(verts) - vrange.start
        for i in vrange:
            verts.append(B.verts[i] + normals[i] * spec["outline"])
            vbone.append(B.vbone[i])
        for fi in frange:
            faces.append(tuple(i + base for i in reversed(B.faces[fi])))
            fmat.append("outline")

    me = bpy.data.meshes.new(spec["name"])
    me.from_pydata([tuple(v * S) for v in verts], [], faces)
    for n in names:
        me.materials.append(mats[n])
    for poly, m in zip(me.polygons, fmat):
        poly.material_index = names.index(m)
        poly.use_smooth = True
    me.update()
    me.set_sharp_from_angle(angle=math.radians(50))
    obj = bpy.data.objects.new(spec["name"], me)
    scene.collection.objects.link(obj)

    arm = bpy.data.armatures.new(spec["name"] + "Rig")
    rig = bpy.data.objects.new(spec["name"] + "Rig", arm)
    scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    for name, (head, tail, parent, connect) in bones.items():
        b = arm.edit_bones.new(name)
        b.head, b.tail = head * S, tail * S
        if parent:
            b.parent = eb[parent]
            b.use_connect = connect
        # a known roll: forward-pointing bones get local Z = up (blink scales
        # eye-bone local Z); every other bone gets local Z = front
        fwd = abs((tail - head).normalized().x) > 0.7
        b.align_roll(Vector((0, 0, 1)) if fwd else Vector((1, 0, 0)))
        eb[name] = b
    bpy.ops.object.mode_set(mode='OBJECT')

    groups = {name: obj.vertex_groups.new(name=name) for name in bones
              if name not in ("root", "hips") + SOCKET_BONES}
    by_bone = {}
    for i, bname in enumerate(vbone):
        by_bone.setdefault(bname, []).append(i)
    for bname, idxs in by_bone.items():
        groups[bname].add(idxs, 1.0, 'REPLACE')
    mod = obj.modifiers.new("Armature", 'ARMATURE')
    mod.object = rig
    obj.parent = rig
    print("MODEL OK: verts=%d faces=%d bones=%d height=%.3f scale=%.5f" % (
        len(me.vertices), len(me.polygons), len(arm.bones),
        max(v.co.z for v in me.vertices), S))
    return obj, rig


# ================================================================== previews
def setup_preview():
    scene = bpy.context.scene
    for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try:
            scene.render.engine = eng
            break
        except TypeError:
            pass
    scene.view_settings.view_transform = 'Standard'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.image_settings.color_depth = '8'
    scene.render.image_settings.compression = 100
    scene.render.dither_intensity = 0.0
    world = bpy.data.worlds.new("W")
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.33, 0.42, 0.30, 1)     # a terrain-ish green
    bg.inputs[1].default_value = 1.0
    scene.world = world
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", 'SUN'))
    sun.data.energy = 2.5
    sun.rotation_euler = (math.radians(50), 0, math.radians(60))
    scene.collection.objects.link(sun)
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 3.0
    scene.collection.objects.link(cam)
    scene.camera = cam
    return cam


def render(cam, path, az_deg=0.0, el_deg=0.0, size=720, ortho=3.0, look=(0, 0, 1.0)):
    """az 0 = straight on the front (+X); positive az swings toward the character's left."""
    scene = bpy.context.scene
    az, el = math.radians(az_deg), math.radians(el_deg)
    d = Vector((cos(el) * cos(az), cos(el) * sin(az), sin(el)))
    target = Vector(look)
    cam.location = target + d * 10
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    cam.data.ortho_scale = ortho
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("RENDERED", path)


HERE = os.path.dirname(os.path.abspath(__file__))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))

bpy.ops.wm.read_factory_settings(use_empty=True)
OBJ, RIG = realise(SPEC)

if __name__ == "__main__":
    cam = setup_preview()
    render(cam, os.path.join(RENDERS, "hazbot-front.png"), 0, 0)
    render(cam, os.path.join(RENDERS, "hazbot-three-quarter.png"), -35, 12)

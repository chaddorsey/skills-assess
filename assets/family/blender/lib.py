"""The Hazbot family build library (plan FK2, Unit F1).

docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md governs. This file is
imported by build_character.py; it is never run on its own.

COPIED, not imported, from assets/hazbot/blender/01_build_model.py and
02_build_clips.py so that Hazbot's build stays independent (FK2): Builder,
lathe, frame_for, capsule, dome, superellipsoid, tube, patch, the face (frame,
glass, mouth, brows, eyes -- `add_face`), the inverted hull and the material
maker (`realise`), the Poser and its helpers (`arm`, `plant`, `stand`,
`brows`), `strip_glb`, the preview camera. The duplication is accepted.

WHAT IS DIFFERENT FROM HAZBOT'S SCRIPTS
- The armature is NOT built from proportions. It is rebuilt from
  assets/family/skeleton.json (Hazbot's rest matrices as built), so every
  character has bit-identical rest transforms on the shared bones. That is
  what makes the shared clips come out byte-identical in every GLB.
- Family bones every character has in addition to skeleton.json's 21:
    tele_L, tele_R   telescope sleeve; SIBLING of hand_* (Amendment F0-a)
    grip_L, grip_R   sign-pole socket; child of hand_*; local +Y is the pole
    mouth            carries the mouth tube, so the runtime can hide it
    screen_card      carries the pictogram card; rest scale 0 in the GLB
- Parts come from a spec (spec.json), not from code.

ADDED IN UNIT F3 (the chick; docs/completion/F3.md), all additive:
- shape `shell` (a walled dome or bowl with a zigzag rim);
- spec `objects`: a second mesh object that rests STOWED (see `realise`);
- `preview_sign(..., tilt_deg)`; previews cull the hull from shadows.

UNITS. "au" = Hazbot's art unit (one unit of its 48-unit SVG bust);
1 au = S = 2/66 Blender/glTF units. Spec points are [front, left, up] in au,
`up` measured from the ground. docs/design/family/STYLE.md plan units convert
as: au = plan x 0.213 (so up = (285 - plan_y) x 0.213, left = (plan_x - 100) x
0.213 in a front view). The skeleton is Hazbot's, whose hips sit about 7 %
above the STYLE.md plan, so prefer bone-relative points (see `point`).

AXES (armature space, Blender): +X front, +Y the character's left, +Z up.
glTF: +Y up, front +X, the character's left is -Z.
"""
import bpy
import hashlib
import json
import math
import os
import struct
from mathutils import Matrix, Quaternion, Vector

sin, cos, pi = math.sin, math.cos, math.pi
D = math.radians

S = 2.0 / 66.0            # au -> Blender units (Hazbot: height 2.0 over svg 68.9 - 2.9)
GROUND = 68.9             # svg y of the ground line in Hazbot's art; A() uses it
FPS = 24
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
FRONT = Vector((1, 0, 0))

HERE = os.path.dirname(os.path.abspath(__file__))
FAMILY = os.path.abspath(os.path.join(HERE, ".."))
SKELETON_JSON = os.path.join(FAMILY, "skeleton.json")

EYE_BONES = ("eye_L", "eye_R")
SOCKET_LEN = 0.04         # Blender units; as Hazbot's F0 sockets
# Hazbot's arm numbers the sockets and the telescope are derived from (au)
HAND_LEN = 5.6            # SPEC["arm"]["hand_len"]
FOREARM = 6.4             # SPEC["arm"]["lower"]
TELE_STROKE = 5.1         # how far tele_* (and the hand with it) slides out: 0.24 P of the rig spec

# Hazbot's face, verbatim from SPEC in assets/hazbot/blender/01_build_model.py.
# `head` here is the SURFACE the face lies on (a superellipsoid), not a part.
HAZBOT_FACE = {
    "head": {"h": 27.05, "r_lat": 16.0, "r_up": 14.55, "r_dep": 13.0, "n": 4.0},
    "screen": {"h": 28.15, "frame": (13.8, 10.65), "glass": (13.1, 9.95), "n": 3.6,
               "band_above_h": 21.6},
    "eye": {"lat": 7.45, "h": 27.63, "r": 3.37, "glint_r": 1.25,
            "glint_off": (-0.65, 0.95), "pivot_back": 9.0},
    "brow": {"inner": (6.5, 22.0), "outer": (9.0, 23.0), "r": 0.55},
    "mouth": {"h": 31.76, "r": 1.98, "tube": 0.44},
    "card_offset": 0.75,  # the card lies this far proud of the head surface (glass is 0.60)
}
FACE_TONES = ("outline", "screen", "screen_dk", "black", "white")
CARD_MATERIAL = "screen_card"
# family bones, beyond skeleton.json, that every character has
FAMILY_BONES = ("tele_L", "tele_R", "grip_L", "grip_R", "mouth", "screen_card")
HIDDEN_AT_REST = ("screen_card",)


def A(lat, dep, h):
    """Hazbot art coordinates (lateral, depth, svg-y) -> working vector (au)."""
    return Vector((dep, lat, GROUND - h))


def sp(x, e):
    return math.copysign(abs(x) ** e, x)


def clamp(x, lo=0.0, hi=1.0):
    return max(lo, min(hi, x))


def ease(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def out3(x):
    return 1 - (1 - clamp(x)) ** 3


def bump(x):
    """0 -> 1 -> 0 over x in 0..1."""
    return sin(pi * clamp(x))


def side_sign(side):
    return 1 if side == "L" else -1


# ================================================================ mesh builder
class Builder:
    """Copied from Hazbot's 01_build_model.py; `uv` added for the card."""

    def __init__(self):
        self.verts, self.vbone = [], []
        self.faces, self.fmat = [], []
        self.uvs = []                        # per vertex (u, v) or None
        self.hull_parts = []                 # (vert index range, face index range)

    def add(self, rings, tone, bone, closed=True, hull=True, out=None, uv=None):
        """Skin a list of rings into quads/tris and append it as one rigid part.

        rings: list of lists of Vector; a ring of length 1 is a pole.
        tone:  material name, or fn(face centre, face normal, row) -> name.
        out:   a direction the part's faces should face on average (open
               patches); closed parts are oriented by signed volume instead.
        uv:    fn(vertex) -> (u, v), for parts that carry a texture.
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
        self.uvs.extend([uv(pts[i]) if uv else None for i in range(v0, len(pts))])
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


def egg(center, axis, r, half, segs=14, rows=10):
    """An ellipsoid of revolution along `axis` (Hazbot's mitten)."""
    ax, u, v = frame_for(axis)
    return lathe([(r * cos(-pi / 2 + pi * k / rows), half * sin(-pi / 2 + pi * k / rows))
                  for k in range(rows + 1)], center, ax, u, v, segs=segs)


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


def shell(center, rx, ry, height, up=True, teeth=12, tooth=4.0, flare=0.0, thick=1.2, rows=7, n=2.0,
          tip_front=True):
    """An open shell with a wall and a zigzag rim (Unit F3: the chick's eggshell
    halves; any cracked-open cap or bowl). A dome over the rim (`up`) or a bowl
    under it, elliptical in plan (rx to the front, ry to the side), `height`
    from the rim's valleys to the pole. The rim has `teeth` teeth of length
    `tooth` pointing AWAY from the pole, their tips pushed out by `flare`;
    `tip_front` puts a tip (else a valley) at the front. Two shells with the
    same rx, ry and teeth and opposite `up` and `tip_front` mesh.

    Returns (rings, first inner row): a closed solid -- outer pole, outer
    surface down to the rim, inner surface back to the inner pole -- so
    backface culling does not open it. Face rows below `first inner row` are
    the outside (and the rim's edge); the rest are the inside."""
    segs, e, s = 2 * teeth, 2.0 / n, (1.0 if up else -1.0)

    def ring(j, inset):
        phi = pi / 2 * j / rows
        k, z = cos(phi) ** e, s * (height - inset) * sin(phi) ** e
        pts = []
        for i in range(segs):
            a = 2 * pi * i / segs
            tip = j == 0 and ((i % 2 == 0) == tip_front)
            out = flare if tip else 0.0
            pts.append(center + Vector((((rx - inset) * k + out) * cos(a), ((ry - inset) * k + out) * sin(a),
                                        z - (s * tooth if tip else 0.0))))
        return pts

    rings = [[center + Z * (s * height)]]
    rings += [ring(j, 0.0) for j in range(rows - 1, -1, -1)]
    rings += [ring(j, thick) for j in range(rows)]
    rings.append([center + Z * (s * (height - thick))])
    return rings, rows + 1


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


# ==================================================================== the face
def face_spec(spec):
    """Hazbot's face numbers, with any per-character `face.head` surface."""
    f = {k: (dict(v) if isinstance(v, dict) else v) for k, v in HAZBOT_FACE.items()}
    for key, val in (spec.get("face") or {}).items():
        if key != "head":
            raise ValueError("face: only `head` (the surface the face lies on) may be overridden; "
                             "the face itself is Hazbot's (plan: 'faces are modelled exactly as Hazbot's')")
        f["head"].update(val)
    return f


def face_depth_fn(hd):
    def face_depth(lat, h):
        """Depth of the head's front surface at (lateral, svg y)."""
        val = 1 - abs(lat / hd["r_lat"]) ** hd["n"] - abs((h - hd["h"]) / hd["r_up"]) ** hd["n"]
        return hd["r_dep"] * max(val, 0.0) ** (1.0 / hd["n"])
    return face_depth


def add_face(B, f):
    """Hazbot's face, the same code as build() in 01_build_model.py: navy
    frame, glass with its darker band, tube mouth, brow tubes on brow_*, eye
    discs and glints on eye_*. Two family differences, both forced by the
    plan: the mouth is bound to its own `mouth` bone (Hazbot binds it to
    `head`), and a `screen_card` sheet is added just in front of the glass."""
    hd, sc, ey, br, mo = f["head"], f["screen"], f["eye"], f["brow"], f["mouth"]
    face_depth = face_depth_fn(hd)
    # screen: navy frame, glass, and the darker band under the helmet brim
    B.add(patch(face_depth, 0, sc["h"], sc["frame"][0], sc["frame"][1], sc["n"], 0.30),
          "outline", "head", closed=False, hull=False, out=FRONT)
    B.add(patch(face_depth, 0, sc["h"], sc["glass"][0], sc["glass"][1], sc["n"], 0.60, rows=20),
          lambda c, n, j: "screen_dk" if GROUND - c.z < sc["band_above_h"] else "screen",
          "head", closed=False, hull=False, out=FRONT)
    # mouth: lower half circle
    B.add(tube([A(mo["r"] * cos(t), face_depth(mo["r"] * cos(t), mo["h"] + mo["r"] * sin(t)) + 0.95,
                  mo["h"] + mo["r"] * sin(t)) for t in [pi * k / 10 for k in range(11)]],
               mo["tube"], segs=6),
          "black", "mouth", hull=False)
    for s in (1, -1):
        side = "L" if s > 0 else "R"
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
    # the pictogram card: the glass's own outline, a hair in front of it.
    # UV: u runs 0 -> 1 from the VIEWER's left to right (the character's right
    # to left: seen from the front, the character's left, +Y, is on the
    # viewer's right), v runs 0 at the bottom to 1 at the top here; the exporter
    # flips v, so in the GLB v = 0 is the TOP edge (use texture.flipY = false).
    a, b = sc["glass"]

    def card_uv(p):
        return (clamp(0.5 + p.y / (2 * a)), clamp(0.5 + (p.z - (GROUND - sc["h"])) / (2 * b)))
    B.add(patch(face_depth, 0, sc["h"], a, b, sc["n"], f["card_offset"], rows=12, cols=12),
          CARD_MATERIAL, "screen_card", closed=False, hull=False, out=FRONT, uv=card_uv)


def face_bones(f):
    """Rest (head, direction, parent) of the two face bones skeleton.json does
    not have. Both point to the front with local Z up, like the eye bones."""
    face_depth = face_depth_fn(f["head"])
    mo, sc = f["mouth"], f["screen"]
    return {
        "mouth": (A(0, face_depth(0, mo["h"]), mo["h"]) * S, X, "head"),
        "screen_card": (A(0, face_depth(0, sc["h"]) + f["card_offset"], sc["h"]) * S, X, "head"),
    }


# ==================================================================== skeleton
def g2b(v):
    """glTF vector (+Y up, left = -Z) -> Blender (+Z up, left = +Y)."""
    return Vector((v[0], -v[2], v[1]))


def load_skeleton():
    """skeleton.json -> ordered {name: {parent, head, x, y, z}} in armature space."""
    js = json.load(open(SKELETON_JSON))
    bones = {}
    for b in js["bones"]:
        w = b["world"]
        bones[b["name"]] = {"parent": b["parent"], "head": g2b(w[12:15]),
                            "x": g2b(w[0:3]), "y": g2b(w[4:7]), "z": g2b(w[8:11])}
    return bones


def build_armature(name, spec, face):
    """The family armature: skeleton.json's bones exactly, then FAMILY_BONES,
    then the spec's add-on bones. Returns (rig object, [add-on names])."""
    skel = load_skeleton()
    arm = bpy.data.armatures.new(name + "Rig")
    rig = bpy.data.objects.new(name + "Rig", arm)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}

    def new_bone(bname, head, y, z, parent, length=None):
        b = arm.edit_bones.new(bname)
        b.head = head
        b.tail = head + y.normalized() * (length or 0.12)
        if parent:
            b.parent = eb[parent]
            b.use_connect = False
        b.align_roll(z)
        eb[bname] = b
        return b

    # a bone's length is its distance to its first child in the chain where
    # there is one (cosmetic; glTF does not store bone lengths)
    child_head = {}
    for bname, b in skel.items():
        if b["parent"] and b["parent"] not in child_head and \
                abs((b["head"] - skel[b["parent"]]["head"]).normalized().dot(skel[b["parent"]]["y"])) > 0.999 \
                and (b["head"] - skel[b["parent"]]["head"]).length > 1e-4:
            child_head[b["parent"]] = b["head"]
    for bname, b in skel.items():
        length = (child_head[bname] - b["head"]).length if bname in child_head else None
        if bname.startswith("hand_"):
            length = HAND_LEN * S
        new_bone(bname, b["head"], b["y"], b["z"], b["parent"], length)
    for s in (1, -1):
        side = "L" if s > 0 else "R"
        hand = skel[f"hand_{side}"]
        new_bone(f"tele_{side}", hand["head"], hand["y"], hand["z"], f"arm_lower_{side}", SOCKET_LEN)
        palm = hand["head"] + hand["y"] * (HAND_LEN * 0.52 * S)
        new_bone(f"grip_{side}", palm, X, Z, f"hand_{side}", SOCKET_LEN)
    for bname, (head, y, parent) in face_bones(face).items():
        new_bone(bname, head, y, Z, parent, SOCKET_LEN)
    addons = []
    for ab in spec.get("bones", []):
        head, tail = Vector(ab["head"]) * S, Vector(ab["tail"]) * S
        y = tail - head
        z = Vector(ab["roll_z"]) if "roll_z" in ab else (Z if abs(y.normalized().x) > 0.7 else X)
        if ab["name"] in eb:
            raise ValueError(f"add-on bone {ab['name']} already exists")
        new_bone(ab["name"], head, y, z, ab["parent"], y.length)
        addons.append(ab["name"])
    bpy.ops.object.mode_set(mode='OBJECT')

    # the shared bones must be skeleton.json's, to float precision
    worst = 0.0
    for bname, b in skel.items():
        m = arm.bones[bname].matrix_local
        for col, key in ((0, "x"), (1, "y"), (2, "z")):
            worst = max(worst, (Vector(m.col[col][:3]) - b[key]).length)
        worst = max(worst, (arm.bones[bname].head_local - b["head"]).length)
    assert worst < 1e-6, f"armature differs from skeleton.json by {worst}"
    print("SKELETON OK: %d shared bones, worst difference from skeleton.json %.2e" % (len(skel), worst))
    return rig, list(skel.keys()), addons


# ============================================================ spec -> geometry
class Resolver:
    """Turns spec points into au vectors. A point is
         [front, left, up]                       absolute, au from the ground
         "bone"                                  that bone's rest head
         {"bone": b, "offset": [f, l, u]}        rest head plus an offset (au)
         {"bone": b, "along": k}                 rest head plus k au along the bone
    """

    def __init__(self, rig):
        self.head = {b.name: b.head_local / S for b in rig.data.bones}
        self.axis = {b.name: (b.tail_local - b.head_local).normalized() for b in rig.data.bones}

    def pt(self, p):
        if isinstance(p, str):
            return self.head[p].copy()
        if isinstance(p, dict):
            v = self.head[p["bone"]].copy()
            if "offset" in p:
                v += Vector(p["offset"])
            if "along" in p:
                v += self.axis[p["bone"]] * p["along"]
            return v
        return Vector(p)


def tone_fn(tone):
    """A tone is a palette name, or
       {"by": "up" | "front" | "left" | "normal_up" | "normal_front" | "row",
        "steps": [[limit, name], ...], "else": name}
    -- the first step whose limit is ABOVE the face's value names the tone.
    `up`/`front`/`left` are the face centre in au; `normal_*` its unit normal;
    `row` the ring index of the generated part."""
    if isinstance(tone, str):
        return tone
    by, steps, other = tone["by"], tone["steps"], tone["else"]

    def fn(c, n, row):
        val = {"up": c.z, "front": c.x, "left": c.y, "normal_up": n.z, "normal_front": n.x, "row": row}[by]
        for limit, name in steps:
            if val < limit:
                return name
        return other
    return fn


def mirror_part(part):
    """The same part on the character's right: lateral negated, _L -> _R."""
    def swap(name):
        return name[:-2] + "_R" if name.endswith("_L") else name.replace("_L_", "_R_")

    def flip(v):
        if isinstance(v, str):
            return swap(v)
        if isinstance(v, dict) and "bone" in v:
            out = dict(v, bone=swap(v["bone"]))
            if "offset" in v:
                out["offset"] = [v["offset"][0], -v["offset"][1], v["offset"][2]]
            return out
        if isinstance(v, list) and len(v) == 3 and all(isinstance(c, (int, float)) for c in v):
            return [v[0], -v[1], v[2]]
        return v
    out = {k: v for k, v in part.items() if k != "mirror"}
    out["bone"] = swap(part["bone"])
    for key in ("p0", "p1", "center", "origin", "axis"):
        if key in part:
            out[key] = flip(part[key])
    if "path" in part:
        out["path"] = [flip(p) for p in part["path"]]
    return out


def add_part(B, R, part):
    """One spec part -> Builder. Shapes: capsule, ellipsoid, egg, lathe, dome, tube, shell."""
    shape, bone = part["shape"], part["bone"]
    tone = tone_fn(part["tone"])
    hull = part.get("hull", True)
    if shape == "capsule":
        rings = capsule(R.pt(part["p0"]), R.pt(part["p1"]), part["r0"], part.get("r1", part["r0"]),
                        segs=part.get("segs", 14), cap=part.get("cap", 4))
    elif shape == "ellipsoid":     # r = [front, left, up] half-sizes; n = 2 is an ellipsoid, 4 a rounded box
        r = part["r"]
        rings = superellipsoid(R.pt(part["center"]), r[0], r[1], r[2], part.get("n", 2.0),
                               segs=part.get("segs", 36), rows=part.get("rows", 20))
    elif shape == "egg":
        rings = egg(R.pt(part["center"]), Vector(part["axis"]), part["r"], part["half"],
                    segs=part.get("segs", 14), rows=part.get("rows", 10))
    elif shape == "lathe":         # profile [[radius, au along axis]]; squash = [front, left] factors
        axis = Vector(part.get("axis", [0, 0, 1])).normalized()
        u, v = (X, Y) if abs(axis.z) > 0.999 else frame_for(axis)[1:]
        sq = part.get("squash", [1.0, 1.0])
        rings = lathe([tuple(p) for p in part["profile"]], R.pt(part["origin"]), axis, u, v,
                      su=sq[0], sv=sq[1], segs=part.get("segs", 20))
    elif shape == "dome":
        rings = dome(R.pt(part["center"]), Vector(part["axis"]), part["r"], part["bulge"],
                     segs=part.get("segs", 16), rows=part.get("rows", 4), rim=part.get("rim", 0.0))
    elif shape == "tube":
        rings = tube([R.pt(p) for p in part["path"]], part["r"], segs=part.get("segs", 8))
    elif shape == "shell":         # r = [front, left] rim radii; tone_in = the inside's tone (see `shell`)
        rings, inner = shell(R.pt(part["center"]), part["r"][0], part["r"][1], part["height"],
                             up=part.get("up", True), teeth=part.get("teeth", 12), tooth=part.get("tooth", 4.0),
                             flare=part.get("flare", 0.0), thick=part.get("thick", 1.2),
                             rows=part.get("rows", 7), n=part.get("n", 2.0), tip_front=part.get("tip_front", True))
        outside, inside = tone, tone_fn(part.get("tone_in", part["tone"]))

        def tone(c, nrm, row):
            pick = inside if row >= inner else outside
            return pick if isinstance(pick, str) else pick(c, nrm, row)
    else:
        raise ValueError(f"unknown shape {shape}")
    B.add(rings, tone, bone, hull=hull)


def add_telescope(B, R, tel):
    """Both arms' telescope tube: bound to tele_*, hidden inside the forearm
    at rest, drawn out when thrust-sign slides tele_* along the forearm.

    tele_* is a SIBLING of hand_* (Amendment F0-a), so it keeps the FOREARM's
    orientation whatever the wrist does, and the hand does not ride on it:
    thrust-sign slides hand_* by the same amount (TELE_STROKE at most).

    Hazbot's own telescope -- a rod bound to hand_* -- is deliberately NOT
    copied. A sign is held with the wrist bent (the pole is the grip socket's
    +Y, across the hand), and a rod rigid with the hand swings out of the
    forearm as soon as the wrist bends. So the family's hands never slide
    except in thrust-sign, and Hazbot's `point` / `indicate-region` (which
    slide hand_L on that rod) are not replayable on a family rig as they are.

    The tube (with its outline hull, +0.55) fits inside a forearm of radius
    1.8 or more: body from 5.2 to 0.9 au above the wrist."""
    for side in ("L", "R"):
        wrist, d = R.head[f"hand_{side}"], R.axis[f"hand_{side}"]
        B.add(capsule(wrist - d * 5.2, wrist - d * 0.9, tel["tube_r"], tel["tube_r"], segs=10, cap=2),
              tel["tone"], f"tele_{side}")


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


def realise(name, B, rig, mats, mat_names, outline, stow=None):
    """One Builder -> one mesh object skinned rigidly to `rig`, hull included.

    stow = (pivot in au, factor): the finished mesh, hull and all, is shrunk
    about the pivot by 1/factor. Used for a prop that must not show at rest
    (the chick's lower eggshell): the pivot is its bone's head, placed inside
    the body, so the prop rests as a speck hidden in the body, and a clip
    that scales the bone by `factor` shows it at its modelled size and
    place. (A rest scale of 0 would do the same, but the family contract
    allows that for `screen_card` alone, and it needs the runtime to show it.)"""
    tmp = bpy.data.meshes.new("tmp")
    tmp.from_pydata([tuple(v) for v in B.verts], [], B.faces)
    tmp.update()
    normals = [v.normal.copy() for v in tmp.vertices]
    bpy.data.meshes.remove(tmp)

    verts, vbone, uvs = list(B.verts), list(B.vbone), list(B.uvs)
    faces, fmat = list(B.faces), list(B.fmat)
    for vrange, frange in B.hull_parts:
        base = len(verts) - vrange.start
        for i in vrange:
            verts.append(B.verts[i] + normals[i] * outline)
            vbone.append(B.vbone[i])
            uvs.append(None)
        for fi in frange:
            faces.append(tuple(i + base for i in reversed(B.faces[fi])))
            fmat.append("outline")

    if stow:
        pivot, factor = stow
        verts = [pivot + (v - pivot) / factor for v in verts]
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v * S) for v in verts], [], faces)
    for n in mat_names:
        me.materials.append(mats[n])
    for poly, m in zip(me.polygons, fmat):
        poly.material_index = mat_names.index(m)
        poly.use_smooth = True
    if any(uv is not None for uv in uvs):
        layer = me.uv_layers.new(name="UVMap")
        for loop in me.loops:
            layer.data[loop.index].uv = uvs[loop.vertex_index] or (0.0, 0.0)
    me.update()
    me.set_sharp_from_angle(angle=math.radians(50))
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)

    by_bone = {}
    for i, bname in enumerate(vbone):
        by_bone.setdefault(bname, []).append(i)
    for bname, idxs in by_bone.items():
        assert bname in rig.data.bones, f"part bound to unknown bone {bname}"
        obj.vertex_groups.new(name=bname).add(idxs, 1.0, 'REPLACE')
    mod = obj.modifiers.new("Armature", 'ARMATURE')
    mod.object = rig
    obj.parent = rig
    return obj


def build_model(spec):
    """spec.json -> (rig, [mesh objects], info). The first object is `body`."""
    name = spec["id"]
    face = face_spec(spec)
    rig, shared, addons = build_armature(name, spec, face)
    R = Resolver(rig)
    palette = dict(spec["palette"])
    for tone in FACE_TONES:
        assert tone in palette, f"palette lacks the face tone {tone}"
    palette[CARD_MATERIAL] = "#FFFFFF"
    mat_names = list(palette.keys())
    mats = {n: make_material(n, palette[n]) for n in mat_names}

    builders = {"body": Builder()}
    for part in spec["parts"]:
        B = builders.setdefault(part.get("object", "body"), Builder())
        add_part(B, R, part)
        if part.get("mirror"):
            add_part(B, R, mirror_part(part))
    add_face(builders["body"], face)
    add_telescope(builders["body"], R, spec["telescope"])
    # spec `objects`: {"<object name>": {"stow": {"bone": b, "factor": k}}} -- see `realise`
    props = {}
    for oname, o in (spec.get("objects") or {}).items():
        assert oname in builders and oname != "body", f"objects: no part is in an object named {oname}"
        bone, factor = o["stow"]["bone"], float(o["stow"]["factor"])
        assert bone in addons, f"objects.{oname}.stow.bone must be an add-on bone"
        assert set(builders[oname].vbone) == {bone}, f"every part of {oname} must be bound to {bone}"
        props[oname] = {"bone": bone, "factor": factor}
    objs = [realise(oname, B, rig, mats, mat_names, spec.get("outline", 0.55),
                    stow=(R.head[props[oname]["bone"]], props[oname]["factor"]) if oname in props else None)
            for oname, B in builders.items()]
    info = {"shared": shared, "addons": addons, "props": props,
            "verts": sum(len(o.data.vertices) for o in objs),
            "faces": sum(len(o.data.polygons) for o in objs),
            "height": max(v.co.z for o in objs for v in o.data.vertices),
            "lowest": min(v.co.z for o in objs for v in o.data.vertices)}
    print("MODEL OK: %s verts=%d faces=%d bones=%d height=%.4f" % (
        name, info["verts"], info["faces"], len(rig.data.bones), info["height"]))
    return rig, objs, info


# ====================================================================== posing
class Poser:
    """Collects per-frame bone transforms, then keyframes exactly those.
    Copied from Hazbot's 02_build_clips.py, bound to a rig instead of a module
    global, with `orient` and `reach` added for the sign hold.

    Rotations are given in ARMATURE axes relative to the parent (so a bone's
    rotation means the same thing whatever its roll), and aim() is aware of
    what the bone's ancestors are doing in this frame.
    """

    def __init__(self, rig):
        self.rig = rig
        self.REST = {b.name: b.matrix_local.to_3x3() for b in rig.data.bones}
        self.HEAD = {b.name: b.head_local.copy() for b in rig.data.bones}
        self.PARENT = {b.name: (b.parent.name if b.parent else None) for b in rig.data.bones}
        self.L_UP = (self.HEAD["leg_lower_L"] - self.HEAD["leg_upper_L"]).length
        self.L_LO = (self.HEAD["foot_L"] - self.HEAD["leg_lower_L"]).length
        self.FOOT_DIR = (self.REST["foot_L"] @ Y).normalized()
        self.A_UP = (self.HEAD["arm_lower_L"] - self.HEAD["arm_upper_L"]).length
        self.A_LO = (self.HEAD["hand_L"] - self.HEAD["arm_lower_L"]).length
        self.GRIP = (self.HEAD["grip_L"] - self.HEAD["hand_L"]).length
        self.touched = {}
        self.last = {}
        self.reset()

    def reset(self):
        self.q = {}
        for pb in self.rig.pose.bones:
            pb.rotation_mode = 'QUATERNION'
            pb.rotation_quaternion = (1, 0, 0, 0)
            pb.location = (0, 0, 0)
            pb.scale = (0, 0, 0) if pb.name in HIDDEN_AT_REST else (1, 1, 1)

    def total(self, bone):
        """Armature-space rotation carried by `bone` and all its ancestors."""
        chain = []
        while bone:
            chain.append(bone)
            bone = self.PARENT[bone]
        q = Quaternion()
        for b in reversed(chain):
            q = q @ self.q.get(b, Quaternion())
        return q

    def _set(self, bone, q_arm):
        self.q[bone] = q_arm
        rest = self.REST[bone]
        local = (rest.inverted() @ q_arm.to_matrix() @ rest).to_quaternion()
        prev = self.last.get(bone)
        if prev is not None and prev.dot(local) < 0:
            local.negate()                       # keep quaternion tracks on one hemisphere
        self.last[bone] = local.copy()
        self.rig.pose.bones[bone].rotation_quaternion = local
        self.touched.setdefault(bone, set()).add("rotation_quaternion")

    def turn(self, bone, pitch=0.0, roll=0.0, yaw=0.0):
        """pitch + = tip an upright bone toward the front; yaw + = turn to the
        character's left; roll + = left side up. Radians."""
        self._set(bone, Quaternion(Z, yaw) @ Quaternion(Y, pitch) @ Quaternion(X, roll))

    def aim(self, bone, direction, blend=1.0, twist=0.0):
        """Point the bone along `direction` (front, left, up) in armature space."""
        axis = self.REST[bone] @ Y
        parent = self.total(self.PARENT[bone]) if self.PARENT[bone] else Quaternion()
        want = parent.inverted() @ Vector(direction).normalized()
        q = Quaternion().slerp(axis.rotation_difference(want), clamp(blend))
        if twist:
            q = q @ Quaternion(axis, twist)
        self._set(bone, q)

    def orient(self, bone, y_dir, z_dir, blend=1.0):
        """Give the bone a whole orientation: its axis along `y_dir` and its
        local Z along `z_dir` (armature space; z wins where they disagree).
        For a hand, local Z is the grip socket's +Y -- the sign pole."""
        z = Vector(z_dir).normalized()
        y = Vector(y_dir)
        y = (y - z * y.dot(z)).normalized()
        target = Matrix((y.cross(z), y, z)).transposed()      # columns x, y, z
        total = (target @ self.REST[bone].inverted()).to_quaternion()
        parent = self.total(self.PARENT[bone]) if self.PARENT[bone] else Quaternion()
        self._set(bone, Quaternion().slerp(parent.inverted() @ total, clamp(blend)))

    def mv(self, bone, front=0.0, left=0.0, up=0.0):
        """Translate a bone, au, armature axes."""
        self.rig.pose.bones[bone].location = self.REST[bone].inverted() @ (Vector((front, left, up)) * S)
        self.touched.setdefault(bone, set()).add("location")

    def slide(self, bone, dist):
        """Translate a bone along its own axis (au): the telescope."""
        self.rig.pose.bones[bone].location = (0, dist * S, 0)
        self.touched.setdefault(bone, set()).add("location")

    def scale(self, bone, x=1.0, y=1.0, z=1.0):
        self.rig.pose.bones[bone].scale = (x, y, z)
        self.touched.setdefault(bone, set()).add("scale")

    def key(self, frame):
        for bone, paths in self.touched.items():
            pb = self.rig.pose.bones[bone]
            for path in paths:
                pb.keyframe_insert(path, frame=frame)


def arm(P, side, upper, lower=None, hand=None, blend=1.0):
    """Aim the three arm bones. Directions are written for the LEFT arm
    (front, out, up) and mirrored for the right."""
    s = side_sign(side)
    lower = lower or upper
    hand = hand or lower
    for bone, d in (("arm_upper", upper), ("arm_lower", lower), ("hand", hand)):
        P.aim(f"{bone}_{side}", (d[0], s * d[1], d[2]), blend)


def plant(P, side, hips=(0.0, 0.0, 0.0), foot=(0.0, 0.0, 0.0), toe=0.0):
    """Two-bone IK: keep the ankle at its rest place (+ `foot` offset) while
    the hips are displaced by `hips` (both au; front, left, up).
    The knee bends forward; the foot stays level (toe pitches it, radians)."""
    hq = P.total("hips")
    hip = P.HEAD["hips"] + Vector(hips) * S + hq @ (P.HEAD[f"leg_upper_{side}"] - P.HEAD["hips"])
    target = P.HEAD[f"foot_{side}"] + Vector(foot) * S
    d = target - hip
    dist = clamp(d.length, abs(P.L_UP - P.L_LO) + 1e-5, P.L_UP + P.L_LO)
    a = math.acos(clamp((P.L_UP ** 2 + dist ** 2 - P.L_LO ** 2) / (2 * P.L_UP * dist), -1, 1))
    upper = Quaternion(Y, -a) @ d.normalized()
    knee = hip + upper * P.L_UP
    P.aim(f"leg_upper_{side}", upper)
    P.aim(f"leg_lower_{side}", target - knee)
    P.aim(f"foot_{side}", Quaternion(Y, toe) @ P.FOOT_DIR)


def stand(P, drop=0.0, front=0.0, left=0.0):
    """Lower/shift the hips with both feet planted (drop >= 0, au)."""
    P.mv("hips", front, left, -drop)
    for side in ("L", "R"):
        plant(P, side, (front, left, -drop))


def brows(P, up=0.0, worry=0.0):
    """Raise both brows (au); worry (radians) lifts the inner ends.
    Brows are never SCALED by a clip: the runtime scales them to 0 while the
    pictogram card shows."""
    for side in ("L", "R"):
        P.mv(f"brow_{side}", 0, 0, up)
        P.turn(f"brow_{side}", roll=-side_sign(side) * worry)


def reach(P, side, grip, hand, pole=(0, 0, 1), elbow=(-0.35, 0.45, -0.8)):
    """Arm IK for holding a pole. Puts the grip socket of `side` at `grip`
    (au; front, OUT, up -- written for the left arm and mirrored), the hand
    lying along `hand` with the pole (the socket's +Y) along `pole`.
    `elbow` is the direction the elbow leans toward. The torso is assumed at
    rest: sign clips key arm bones only. With REST_REACH's values this gives
    the rest pose exactly, so poses can be mixed from rest (see `mix_reach`)."""
    s = side_sign(side)
    flip = lambda v: Vector((v[0], s * v[1], v[2]))
    pole_v = flip(pole).normalized()
    h = flip(hand)
    h = (h - pole_v * h.dot(pole_v)).normalized()
    shoulder = P.HEAD[f"arm_upper_{side}"]
    d = flip(grip) * S - h * P.GRIP - shoulder
    dist = clamp(d.length, abs(P.A_UP - P.A_LO) + 1e-4, P.A_UP + P.A_LO)
    a = math.acos(clamp((P.A_UP ** 2 + dist ** 2 - P.A_LO ** 2) / (2 * P.A_UP * dist), -1, 1))
    n = d.cross(flip(elbow))
    # a (nearly) straight arm is straight: acos near 1 turns 1e-8 of rounding into 1e-4 rad
    upper = (Quaternion(n.normalized(), a) @ d.normalized()) if (n.length > 1e-9 and a > 3e-3) else d.normalized()
    elbow_p = shoulder + upper * P.A_UP
    P.aim(f"arm_upper_{side}", upper)
    P.aim(f"arm_lower_{side}", shoulder + d.normalized() * dist - elbow_p)
    P.orient(f"hand_{side}", h, pole_v)


def rest_reach(P):
    """The rest arm as `reach` arguments (left-arm coordinates, au)."""
    return {"grip": tuple(P.HEAD["grip_L"] / S), "hand": tuple(P.REST["hand_L"] @ Y),
            "pole": (1.0, 0.0, 0.0), "elbow": (-0.35, 0.45, -0.8)}


def mix_reach(a, b, k):
    """Pose a -> pose b by k in 0..1 (grip moves on a straight line)."""
    k = clamp(k)
    out = {}
    for key in ("grip", "hand", "pole", "elbow"):
        va, vb = Vector(a.get(key, (-0.35, 0.45, -0.8))), Vector(b.get(key, (-0.35, 0.45, -0.8)))
        out[key] = tuple(va.lerp(vb, k)) if k not in (0.0, 1.0) else tuple(va if k == 0.0 else vb)
    return out


# ======================================================================= clips
def build_clip(rig, name, frames, pose_fn):
    """Author one clip as an NLA track. Returns the (bone, glTF path) pairs
    the pose function touched -- the only channels strip_glb keeps. Every
    touched channel is keyed on EVERY frame from 0 (two passes: the first
    finds out which channels the function ever touches)."""
    ad = rig.animation_data or rig.animation_data_create()
    probe = Poser(rig)
    for f in range(frames + 1):
        probe.reset()
        pose_fn(f / frames, probe)
    action = bpy.data.actions.new(name)
    ad.action = action
    P = Poser(rig)
    P.touched = {b: set(p) for b, p in probe.touched.items()}
    for f in range(frames + 1):
        P.reset()
        pose_fn(f / frames, P)
        P.key(f)
    P.reset()
    ad.action = None
    track = ad.nla_tracks.new()
    track.name = name
    track.strips.new(name, 0, action)
    track.mute = True
    return {(bone, {"rotation_quaternion": "rotation", "location": "translation", "scale": "scale"}[p])
            for bone, paths in P.touched.items() for p in paths}


# ------------------------------------------------------------------ GLB tools
def read_glb(path):
    data = open(path, "rb").read()
    jlen = struct.unpack_from("<I", data, 12)[0]
    js = json.loads(data[20:20 + jlen])
    blen = struct.unpack_from("<I", data, 20 + jlen)[0]
    return js, data[28 + jlen:28 + jlen + blen]


def accessor_bytes(js, blob, index):
    acc = js["accessors"][index]
    bv = js["bufferViews"][acc["bufferView"]]
    width = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[acc["type"]]
    size = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}[acc["componentType"]]
    start = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    assert "byteStride" not in bv or bv["byteStride"] == width * size
    return blob[start:start + acc["count"] * width * size], width


def clip_digests(js, blob, names=None):
    """sha256 of each animation's DATA, independent of node and accessor
    numbering: channels sorted by (node name, path); for each, the node name,
    the path, the interpolation, then the raw little-endian bytes of the key
    times and of the key values. packages/stage/src/family-glb.ts computes the
    same digest (`clipDigest`); two GLBs hold the same clip exactly when the
    digests are equal."""
    out = {}
    for anim in js.get("animations", []):
        if names is not None and anim["name"] not in names:
            continue
        rows = []
        for ch in anim["channels"]:
            smp = anim["samplers"][ch["sampler"]]
            rows.append((js["nodes"][ch["target"]["node"]]["name"], ch["target"]["path"],
                         smp.get("interpolation", "LINEAR"), smp["input"], smp["output"]))
        h = hashlib.sha256()
        for node, path, interp, i_in, i_out in sorted(rows):
            h.update(f"{node}\0{path}\0{interp}\0".encode())
            h.update(accessor_bytes(js, blob, i_in)[0])
            h.update(accessor_bytes(js, blob, i_out)[0])
        out[anim["name"]] = h.hexdigest()
    return out


REST_TRS = {"translation": [0.0, 0.0, 0.0], "rotation": [0.0, 0.0, 0.0, 1.0], "scale": [1.0, 1.0, 1.0]}


def strip_glb(path, keep, zero_scale=(), uv_materials=(CARD_MATERIAL,)):
    """Hazbot's strip_glb, plus family steps. In order:
    - drop every animation channel a clip did not author (keep: {clip name:
      {(node name, glTF path)}});
    - drop every authored channel that never leaves the node's rest value,
      and keep each rotation channel on one quaternion hemisphere;
    - drop TEXCOORD_0 from every primitive whose material is not in
      `uv_materials` (only the card is textured);
    - store WEIGHTS_0 as normalized unsigned bytes (every weight is exactly 0
      or 1, so nothing is lost; it saves 12 bytes a vertex);
    - set the rest scale of each node in `zero_scale` to 0 (the card);
    then drop the accessors and buffer bytes nothing refers to any more."""
    js, blob = read_glb(path)
    blob = bytearray(blob)
    nodes = js["nodes"]
    for anim in js["animations"]:
        want = keep[anim["name"]]
        chans = [c for c in anim["channels"]
                 if (nodes[c["target"]["node"]]["name"], c["target"]["path"]) in want]
        used = sorted({c["sampler"] for c in chans})
        anim["samplers"] = [anim["samplers"][i] for i in used]
        for c in chans:
            c["sampler"] = used.index(c["sampler"])
        anim["channels"] = chans
        missing = want - {(nodes[c["target"]["node"]]["name"], c["target"]["path"]) for c in chans}
        assert not missing, f"{anim['name']}: authored channels missing from the export: {missing}"
        # family step: a channel whose every key is the node's rest value says
        # nothing (family-rig-contract C-TRACK-0) -- drop it; and keep every
        # rotation channel on one hemisphere (C-CLIP-8), rewriting keys in place
        live = []
        for c in chans:
            node, tpath = nodes[c["target"]["node"]], c["target"]["path"]
            rest = node.get(tpath, REST_TRS[tpath])
            acc = js["accessors"][anim["samplers"][c["sampler"]]["output"]]
            raw, width = accessor_bytes(js, blob, anim["samplers"][c["sampler"]]["output"])
            vals = list(struct.unpack("<%df" % (len(raw) // 4), raw))
            keys = [vals[i:i + width] for i in range(0, len(vals), width)]
            if tpath == "rotation":
                for i in range(1, len(keys)):
                    if sum(a * b for a, b in zip(keys[i], keys[i - 1])) < 0:
                        keys[i] = [-v for v in keys[i]]
                sign = -1.0 if sum(a * b for a, b in zip(keys[0], rest)) < 0 else 1.0
                still = all(abs(sign * v - r) < 1e-6 for k in keys for v, r in zip(k, rest))
                flat = [v for k in keys for v in k]
                if flat != vals:
                    bv = js["bufferViews"][acc["bufferView"]]
                    start = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
                    blob[start:start + len(raw)] = struct.pack("<%df" % len(flat), *flat)
                    acc.pop("min", None)
                    acc.pop("max", None)
            else:
                still = all(abs(v - r) < 1e-6 for k in keys for v, r in zip(k, rest))
            if not still:
                live.append(c)
        used = sorted({c["sampler"] for c in live})
        anim["samplers"] = [anim["samplers"][i] for i in used]
        for c in live:
            c["sampler"] = used.index(c["sampler"])
        anim["channels"] = live
        assert live, f"{anim['name']}: every channel is at rest"
    for node in nodes:
        if node.get("name") in zero_scale:
            node["scale"] = [0, 0, 0]
    mat_name = [m["name"] for m in js.get("materials", [])]
    extra_views = []                             # new bufferViews appended for repacked weights
    for mesh in js.get("meshes", []):
        for prim in mesh["primitives"]:
            if "TEXCOORD_0" in prim["attributes"] and mat_name[prim["material"]] not in uv_materials:
                del prim["attributes"]["TEXCOORD_0"]
            if "WEIGHTS_0" in prim["attributes"]:
                acc = js["accessors"][prim["attributes"]["WEIGHTS_0"]]
                if acc["componentType"] == 5126:
                    raw, width = accessor_bytes(js, blob, prim["attributes"]["WEIGHTS_0"])
                    vals = struct.unpack("<%df" % (len(raw) // 4), raw)
                    assert all(v in (0.0, 1.0) for v in vals), "weights are not rigid 0/1"
                    while len(blob) % 4:
                        blob.append(0)
                    extra_views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(vals)})
                    blob += bytes(255 if v else 0 for v in vals)
                    acc.update(componentType=5121, normalized=True,
                               bufferView=len(js["bufferViews"]) + len(extra_views) - 1)
                    acc.pop("byteOffset", None)
                    acc.pop("min", None)
                    acc.pop("max", None)
    js["bufferViews"] += extra_views
    blob = bytes(blob)
    refs = []                                   # (container, key) holding an accessor index
    for mesh in js.get("meshes", []):
        for prim in mesh["primitives"]:
            refs += [(prim["attributes"], k) for k in prim["attributes"]]
            if "indices" in prim:
                refs.append((prim, "indices"))
    for skin in js.get("skins", []):
        if "inverseBindMatrices" in skin:
            refs.append((skin, "inverseBindMatrices"))
    for anim in js["animations"]:
        for smp in anim["samplers"]:
            refs += [(smp, "input"), (smp, "output")]
    used_acc = sorted({c[k] for c, k in refs})
    for c, k in refs:
        c[k] = used_acc.index(c[k])
    js["accessors"] = [js["accessors"][i] for i in used_acc]
    used_bv = sorted({a["bufferView"] for a in js["accessors"]})
    out = bytearray()
    views = []
    for i in used_bv:
        bv = dict(js["bufferViews"][i])
        while len(out) % 4:
            out.append(0)
        start = bv.get("byteOffset", 0)
        chunk = blob[start:start + bv["byteLength"]]
        bv["byteOffset"] = len(out)
        out += chunk
        views.append(bv)
    for a in js["accessors"]:
        a["bufferView"] = used_bv.index(a["bufferView"])
    js["bufferViews"] = views
    while len(out) % 4:
        out.append(0)
    js["buffers"] = [{"byteLength": len(out)}]
    jbytes = json.dumps(js, separators=(",", ":")).encode()
    jbytes += b" " * (-len(jbytes) % 4)
    total = 12 + 8 + len(jbytes) + 8 + len(out)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(jbytes), 0x4E4F534A) + jbytes)
        f.write(struct.pack("<II", len(out), 0x004E4942) + bytes(out))
    return js, bytes(out)


def export_glb(path, rig, objs, keep, frame_end):
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.frame_start = 0
    scene.frame_end = frame_end
    Poser(rig).reset()
    for pb in rig.pose.bones:                   # export from the true rest pose
        pb.scale = (1, 1, 1)
    names = {rig.name} | {o.name for o in objs}
    bpy.context.view_layer.update()             # objects made since the last operator are not selectable until this
    for obj in bpy.context.view_layer.objects:
        obj.select_set(obj.name in names)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        use_selection=True,
        export_animations=True,
        export_animation_mode='NLA_TRACKS',
        export_skins=True,
        export_yup=True,
        export_apply=False,
        export_optimize_animation_size=False,   # dense keys; strip_glb does the pruning
    )
    before = os.path.getsize(path)
    js, blob = strip_glb(path, keep, zero_scale=HIDDEN_AT_REST)
    Poser(rig).reset()
    print("EXPORTED", path, "bytes before strip:", before, "after:", os.path.getsize(path))
    return js, blob


class GlbClips:
    """Animation data of a GLB, for playing it back on a rig in Blender BY
    BONE NAME -- the way three.js binds tracks. Used to render what the
    exported file actually holds, and to replay Hazbot's clips (read from
    assets/hazbot/hazbot.glb, which is never written) on a family rig."""

    def __init__(self, path):
        self.js, self.blob = read_glb(path)
        self.rest = {n["name"]: n for n in self.js["nodes"] if "name" in n}
        self.clips = {a["name"]: a for a in self.js["animations"]}

    def floats(self, index):
        raw, width = accessor_bytes(self.js, self.blob, index)
        vals = struct.unpack("<%df" % (len(raw) // 4), raw)
        return [vals[i:i + width] for i in range(0, len(vals), width)]

    def frames(self, clip):
        anim = self.clips[clip]
        return len(self.floats(anim["samplers"][0]["input"])) - 1

    def apply(self, rig, clip, frame, only=None, reset=True):
        """Pose `rig` as `clip` at key index `frame`. `only(node name)` picks
        the tracks to play (the runtime's per-arm filter). Returns the names
        of target nodes the rig does not have."""
        if reset:
            Poser(rig).reset()
        anim, missing = self.clips[clip], set()
        for ch in anim["channels"]:
            node = self.js["nodes"][ch["target"]["node"]]
            if only is not None and not only(node["name"]):
                continue
            pb = rig.pose.bones.get(node["name"])
            if pb is None:
                missing.add(node["name"])
                continue
            vals = self.floats(anim["samplers"][ch["sampler"]]["output"])
            v = vals[min(frame, len(vals) - 1)]
            rq = node.get("rotation", [0, 0, 0, 1])
            q_rest = Quaternion((rq[3], rq[0], rq[1], rq[2]))
            path = ch["target"]["path"]
            if path == "rotation":
                pb.rotation_quaternion = q_rest.inverted() @ Quaternion((v[3], v[0], v[1], v[2]))
            elif path == "translation":
                t_rest = Vector(node.get("translation", [0, 0, 0]))
                pb.location = q_rest.inverted() @ (Vector(v) - t_rest)
            else:
                pb.scale = v
        bpy.context.view_layer.update()
        return sorted(missing)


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
    bg.inputs[0].default_value = (0.33, 0.42, 0.30, 1)     # a terrain-ish green, as Hazbot's previews
    bg.inputs[1].default_value = 1.0
    scene.world = world
    # The inverted hull lies just outside every surface; without this its lit
    # side shadows the surface under it in blotches (previews only: glTF has no
    # such setting, and this runs after the export).
    for mat in bpy.data.materials:
        if hasattr(mat, "use_backface_culling_shadow"):
            mat.use_backface_culling_shadow = True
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


def preview_sign(rig, side, pole_au=30.0, board_au=(15.0, 15.0), below_au=8.0, tilt_deg=0.0):
    """A stand-in sign for PREVIEW RENDERS ONLY (never exported; the real
    prop is the stage's, Unit F2). Built in place from the POSED grip socket:
    a pole along the socket's +Y through the socket's head, and a board at
    its top facing the front (+X). Returns the objects; remove them with
    `remove_objects` before the next pose."""
    bpy.context.view_layer.update()
    pb = rig.pose.bones[f"grip_{side}"]
    origin = pb.head.copy()
    up = (pb.matrix.to_3x3() @ Y).normalized()
    if tilt_deg:                                 # lean the pole outward, about the front axis (the prop's tilt)
        up = Quaternion(X, -side_sign(side) * math.radians(tilt_deg)) @ up
    across = up.cross(X)
    across = across.normalized() if across.length > 1e-6 else Y.copy()
    front = across.cross(up).normalized()
    mat = bpy.data.materials.get("preview_sign") or bpy.data.materials.new("preview_sign")
    mat.use_nodes = True
    next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (0.9, 0.8, 0.45, 1)
    objs = []
    for name, half, centre in (
            ("pole", (0.45, (pole_au + below_au) / 2, 0.45), (pole_au - below_au) / 2),
            ("board", (board_au[0] / 2, board_au[1] / 2, 0.4), pole_au + board_au[1] / 2)):
        c = origin + up * (centre * S)
        vs = [c + (across * (sx * half[0]) + up * (sy * half[1]) + front * (sz * half[2])) * S
              for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
        me = bpy.data.meshes.new(f"preview_{name}_{side}")
        me.from_pydata([tuple(v) for v in vs], [],
                       [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
        me.materials.append(mat)
        obj = bpy.data.objects.new(me.name, me)
        bpy.context.scene.collection.objects.link(obj)
        objs.append(obj)
    return objs


def remove_objects(objs):
    for obj in objs:
        me = obj.data
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.meshes.remove(me)

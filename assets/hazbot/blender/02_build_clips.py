"""Author Hazbot's clip library and export the character.

Run (from the repository root; this is the whole rebuild):
    blender -b -P assets/hazbot/blender/02_build_clips.py
Builds the model in-process by running 01_build_model.py, then writes:
    assets/hazbot/hazbot.glb          mesh + skin + one animation per clip
    assets/hazbot/clips.json          generated manifest [{name, seconds, loop}]
    assets/hazbot/renders/*.png       preview renders
Never hand-edit clips.json or a .blend; nothing here reads a .blend.

LAYERING CONTRACT (packages/stage/src/rig-contract.ts; the runtime depends on it):
- body clips never key an eye bone (eye_L, eye_R)
- eye clips (blink) key ONLY eye bones
- a clip keys only the bones its pose function touches; every other bone is
  left free for whatever else is playing. The glTF exporter would bake a
  rest-pose track for every bone into every clip, which breaks this, so
  strip_glb() below removes every channel the clip did not author.
- every clip is keyed from a zeroed pose; one-shots start at the zero pose;
  loops end exactly at their start values
- INTERRUPTIBLE BY DESIGN: no clip relies on finishing. Every frame of every
  clip is a pose the character can be cross-faded out of.

TO ADD A CLIP: write `def _my_clip(t, P)` (t runs 0..1; P posts bone
transforms), add a row to CLIPS, re-run this script.

Directions are in armature space: (front, left, up). Lengths passed to P.mv
and plant() are in art units (svg units; 1 unit = model.S Blender units).
"""
import bpy
import json
import math
import os
import runpy
import struct
from mathutils import Quaternion, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
model = runpy.run_path(os.path.join(HERE, "01_build_model.py"), run_name="hazbot_model")
rig, S, SPEC = model["RIG"], model["S"], model["SPEC"]
OUT_DIR = os.path.abspath(os.path.join(HERE, ".."))

sin, cos, pi = math.sin, math.cos, math.pi
D = math.radians
FPS = 24
EYE_BONES = ("eye_L", "eye_R")

scene = bpy.context.scene
scene.render.fps = FPS
bpy.context.view_layer.objects.active = rig
ad = rig.animation_data_create()

REST = {b.name: b.matrix_local.to_3x3() for b in rig.data.bones}
HEAD = {b.name: b.head_local.copy() for b in rig.data.bones}
TAIL = {b.name: b.tail_local.copy() for b in rig.data.bones}
PARENT = {b.name: (b.parent.name if b.parent else None) for b in rig.data.bones}
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))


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


class Poser:
    """Collects per-frame bone transforms, then keyframes exactly those.

    Rotations are given in ARMATURE axes relative to the parent (so a bone's
    rotation means the same thing whatever its roll), and aim() is aware of
    what the bone's ancestors are doing in this frame.
    """

    def __init__(self):
        self.touched = {}
        self.last = {}
        self.reset()

    def reset(self):
        self.q = {}
        for pb in rig.pose.bones:
            pb.rotation_mode = 'QUATERNION'
            pb.rotation_quaternion = (1, 0, 0, 0)
            pb.location = (0, 0, 0)
            pb.scale = (1, 1, 1)

    def total(self, bone):
        """Armature-space rotation carried by `bone` and all its ancestors."""
        chain = []
        while bone:
            chain.append(bone)
            bone = PARENT[bone]
        q = Quaternion()
        for b in reversed(chain):
            q = q @ self.q.get(b, Quaternion())
        return q

    def _set(self, bone, q_arm):
        self.q[bone] = q_arm
        rest = REST[bone]
        local = (rest.inverted() @ q_arm.to_matrix() @ rest).to_quaternion()
        prev = self.last.get(bone)
        if prev is not None and prev.dot(local) < 0:
            local.negate()                       # keep quaternion tracks on one hemisphere
        self.last[bone] = local.copy()
        rig.pose.bones[bone].rotation_quaternion = local
        self.touched.setdefault(bone, set()).add("rotation_quaternion")

    def turn(self, bone, pitch=0.0, roll=0.0, yaw=0.0):
        """pitch + = tip an upright bone toward the front; yaw + = turn to the
        character's left; roll + = left side up. Radians."""
        self._set(bone, Quaternion(Z, yaw) @ Quaternion(Y, pitch) @ Quaternion(X, roll))

    def aim(self, bone, direction, blend=1.0, twist=0.0):
        """Point the bone along `direction` (front, left, up) in armature space."""
        axis = REST[bone] @ Y
        parent = self.total(PARENT[bone]) if PARENT[bone] else Quaternion()
        want = parent.inverted() @ Vector(direction).normalized()
        q = Quaternion().slerp(axis.rotation_difference(want), clamp(blend))
        if twist:
            q = q @ Quaternion(axis, twist)
        self._set(bone, q)

    def mv(self, bone, front=0.0, left=0.0, up=0.0):
        """Translate a bone, art units, armature axes."""
        rig.pose.bones[bone].location = REST[bone].inverted() @ (Vector((front, left, up)) * S)
        self.touched.setdefault(bone, set()).add("location")

    def slide(self, bone, dist):
        """Translate a bone along its own axis (art units): the telescoping wrist."""
        rig.pose.bones[bone].location = (0, dist * S, 0)
        self.touched.setdefault(bone, set()).add("location")

    def scale(self, bone, x=1.0, y=1.0, z=1.0):
        rig.pose.bones[bone].scale = (x, y, z)
        self.touched.setdefault(bone, set()).add("scale")

    def key(self, frame):
        for bone, paths in self.touched.items():
            pb = rig.pose.bones[bone]
            for path in paths:
                pb.keyframe_insert(path, frame=frame)


# ------------------------------------------------------------------ helpers
def side_sign(side):
    return 1 if side == "L" else -1


def arm(P, side, upper, lower=None, hand=None, blend=1.0):
    """Aim the three arm bones. Directions are written for the LEFT arm
    (front, out, up) and mirrored for the right."""
    s = side_sign(side)
    lower = lower or upper
    hand = hand or lower
    for bone, d in (("arm_upper", upper), ("arm_lower", lower), ("hand", hand)):
        P.aim(f"{bone}_{side}", (d[0], s * d[1], d[2]), blend)


L_UP = (HEAD["leg_lower_L"] - HEAD["leg_upper_L"]).length
L_LO = (TAIL["leg_lower_L"] - HEAD["leg_lower_L"]).length
FOOT_DIR = (TAIL["foot_L"] - HEAD["foot_L"]).normalized()


def plant(P, side, hips=(0.0, 0.0, 0.0), foot=(0.0, 0.0, 0.0), toe=0.0):
    """Two-bone IK: keep the ankle at its rest place (+ `foot` offset) while
    the hips are displaced by `hips` (both art units; front, left, up).
    The knee bends forward; the foot stays level (toe pitches it, radians)."""
    hq = P.total("hips")
    hip = HEAD["hips"] + Vector(hips) * S + hq @ (HEAD[f"leg_upper_{side}"] - HEAD["hips"])
    target = TAIL[f"leg_lower_{side}"] + Vector(foot) * S
    d = target - hip
    dist = clamp(d.length, abs(L_UP - L_LO) + 1e-5, L_UP + L_LO)
    a = math.acos(clamp((L_UP ** 2 + dist ** 2 - L_LO ** 2) / (2 * L_UP * dist), -1, 1))
    upper = Quaternion(Y, -a) @ d.normalized()
    knee = hip + upper * L_UP
    P.aim(f"leg_upper_{side}", upper)
    P.aim(f"leg_lower_{side}", target - knee)
    P.aim(f"foot_{side}", Quaternion(Y, toe) @ FOOT_DIR)


def stand(P, drop=0.0, front=0.0, left=0.0):
    """Lower/shift the hips with both feet planted (drop >= 0, art units)."""
    P.mv("hips", front, left, -drop)
    for side in ("L", "R"):
        plant(P, side, (front, left, -drop))


def brows(P, up=0.0, worry=0.0):
    """Raise both brows (art units); worry (radians) lifts the inner ends."""
    for side in ("L", "R"):
        P.mv(f"brow_{side}", 0, 0, up)
        P.turn(f"brow_{side}", roll=-side_sign(side) * worry)


REST_ARM = (0.0, sin(D(SPEC["arm"]["out_deg"])), -cos(D(SPEC["arm"]["out_deg"])))


# -------------------------------------------------------------------- clips
def _idle(t, P):
    w = 2 * pi * t
    breathe = (1 - cos(w)) / 2
    stand(P, drop=0.22 * breathe)
    P.turn("torso", pitch=D(1.2) * sin(w))
    P.turn("head", roll=D(2.5) * sin(w), yaw=D(3) * sin(2 * w) * 0.5, pitch=D(1.5) * sin(w))
    for side in ("L", "R"):
        s = side_sign(side)
        arm(P, side, (0.05 * sin(w) * s, REST_ARM[1] + 0.03 * breathe, REST_ARM[2]),
            (0.10 * breathe, REST_ARM[1], REST_ARM[2]))


def _travel(t, P):
    # an airborne scamper: the stage moves the character; this keeps it busy
    w = 2 * pi * t
    P.mv("hips", 0, 0, 0.3 + 0.45 * (1 - cos(2 * w)) / 2)
    P.turn("torso", pitch=D(13) + D(2) * sin(2 * w))
    P.turn("head", pitch=D(-9) + D(1.5) * sin(2 * w + 0.6))
    P.turn("helmet", pitch=D(2.5) * sin(2 * w + 1.0))
    for side in ("L", "R"):
        ph = w + (0 if side == "L" else pi)
        swing = sin(ph)
        up = Vector((0.6 * swing, 0, -1)).normalized()
        P.aim(f"leg_upper_{side}", up)
        P.aim(f"leg_lower_{side}", up + Vector((-0.25 - 0.55 * (1 + cos(ph)) / 2, 0, 0)))
        P.aim(f"foot_{side}", Quaternion(Y, D(12) * (1 + cos(ph)) / 2) @ FOOT_DIR)
        a = -swing                                   # arms pump against the legs
        upper = (0.55 * a, 0.36, -0.75)
        arm(P, side, upper, (0.75 + 0.2 * a, 0.2, -0.25 + 0.3 * a))


# `point` and `indicate-region` gesture with the LEFT arm. The stage turns the
# character toward its target; from the rest place (lower-left of the frame)
# targets are up and to the viewer's right, which puts the left arm on the far
# side, where it extends clear of the head and brim instead of across the body.
GESTURE = "L"
POINT_DIR = (1.00, 0.05, 0.18)    # (front, out, up) at the held pose
REACH = SPEC["arm"]["telescope"]  # how far the wrist telescopes out, art units


def _point(t, P):
    # telegraph (arm draws back), commit (arm snaps out, wrist telescopes), settle; holdable
    g, o = GESTURE, ("R" if GESTURE == "L" else "L")
    s = side_sign(g)
    back = bump(t / 0.22) if t < 0.22 else 0.0
    e = out3((t - 0.16) / 0.34)
    over = 0.16 * bump((t - 0.36) / 0.4)             # overshoot above the line, then settle
    unfold = out3((t - 0.22) / 0.34)
    P.turn("torso", pitch=D(5) * e - D(3) * back, yaw=-s * (D(9) * e - D(4) * back))
    P.turn("head", yaw=s * D(7) * e, pitch=D(-2) * e)
    if e <= 0:
        arm(P, g, (-0.25, 0.5, -0.83), blend=0.7 * back)
    else:
        d = (POINT_DIR[0], POINT_DIR[1], POINT_DIR[2] + over)
        arm(P, g, (d[0], d[1], d[2] - 0.5 * (1 - unfold)),
            (0.55 + 0.45 * unfold, d[1] + 0.25 * (1 - unfold), d[2] + 0.75 * (1 - unfold)),
            d, blend=e)
        P.slide(f"hand_{g}", REACH * (0.9 * out3((t - 0.3) / 0.25) + 0.1 * bump((t - 0.45) / 0.3)))
    arm(P, o, (-0.28, 0.5, -0.82), blend=e)          # counterbalance
    stand(P, drop=0.35 * e + 0.3 * back)
    brows(P, up=0.3 * e)


def _look_hold(t, P):
    e = out3(t / 0.7) + 0.06 * bump((t - 0.45) / 0.5)
    stand(P, drop=0.55 * e, front=0.5 * e)
    P.turn("torso", pitch=D(9) * e)
    P.turn("head", pitch=D(-3) * e, roll=D(7) * e)
    brows(P, up=0.55 * e)
    for side in ("L", "R"):
        arm(P, side, (0.25, 0.42, -0.87), (0.75, 0.05, -0.2), blend=clamp(e))


def _speak(t, P):
    w = 2 * pi * t
    beat = (1 - cos(2 * w)) / 2
    stand(P, drop=0.2 * beat)
    P.turn("torso", yaw=D(3) * sin(w), pitch=D(1.5) * beat)
    P.turn("head", pitch=D(3.5) * sin(2 * w), roll=D(2.5) * sin(w))
    brows(P, up=0.35 * beat)
    arm(P, "R", (0.2, 0.5, -0.84), (0.8, 0.25, 0.05 + 0.3 * sin(2 * w)))
    arm(P, "L", (0.12, 0.5, -0.86), (0.6, 0.3, -0.45 + 0.2 * sin(2 * w + pi)))


REGION_DIR = (1.0, 0.30, 0.30)    # (front, out, up) the sweep starts and ends on


def _indicate_region(t, P):
    # reach out, draw one wide circle round the area, finish open-armed; holdable
    g, o = GESTURE, ("R" if GESTURE == "L" else "L")
    s = side_sign(g)
    e = out3(t / 0.22)
    c = clamp((t - 0.18) / 0.6)
    th = 2 * pi * ease(c)
    a = bump(c)
    d = (REGION_DIR[0], REGION_DIR[1] + 0.5 * a * sin(th), REGION_DIR[2] + 0.3 * a * (1 - cos(th)))
    arm(P, g, d, blend=e)
    P.slide(f"hand_{g}", 0.6 * REACH * out3((t - 0.1) / 0.3))
    el = ease((t - 0.5) / 0.35)
    arm(P, o, (0.7, 0.7, -0.05), (0.85, 0.5, 0.1), blend=el)
    P.turn("torso", pitch=D(6) * e, yaw=-s * (D(6) * e - D(4) * el))
    P.turn("head", yaw=s * (D(5) * e + D(6) * a * sin(th)), pitch=D(-3) * e - D(4) * a * (1 - cos(th)) / 2)
    stand(P, drop=0.4 * e)
    brows(P, up=0.4 * e)


def _hop_legs(P, h, tuck):
    """Shared by the jumps: feet planted while the hips are at or below rest,
    legs hanging with a slight tuck once airborne."""
    P.mv("hips", 0, 0, h)
    for side in ("L", "R"):
        if h <= 0:
            plant(P, side, (0, 0, h))
        else:
            P.aim(f"leg_upper_{side}", (0.35 * tuck, 0, -1))
            P.aim(f"leg_lower_{side}", (-0.45 * tuck, 0, -1))
            P.aim(f"foot_{side}", Quaternion(Y, D(20) * tuck) @ FOOT_DIR)


def _react_positive(t, P):
    # crouch, one happy hop with the arms flung out, land, settle to rest
    if t < 0.18:
        h, tuck = -0.9 * ease(t / 0.18), 0.0
    elif t < 0.6:
        k = (t - 0.18) / 0.42
        h, tuck = -0.9 * (1 - k) + 2.2 * sin(pi * k), sin(pi * k)
    elif t < 0.84:
        h, tuck = -0.6 * bump((t - 0.6) / 0.24), 0.0
    else:
        h, tuck = 0.0, 0.0
    _hop_legs(P, h, tuck)
    a = ease((t - 0.12) / 0.18) * (1 - ease((t - 0.58) / 0.3))
    for side in ("L", "R"):
        arm(P, side, (0.1, 0.85, 0.45), (0.1, 0.6, 0.8), blend=a)
    P.turn("head", pitch=D(-6) * a)
    P.mv("helmet", 0, 0, 0.5 * bump((t - 0.38) / 0.3))     # the hat lags the fall
    brows(P, up=0.6 * a)


def _react_concern(t, P):
    # shrink back, hands to the chin, brows worried; returns to rest
    c = ease(t / 0.22) * (1 - ease((t - 0.72) / 0.26))
    stand(P, drop=0.5 * c, front=-0.4 * c)
    P.turn("torso", pitch=D(-5) * c)
    P.turn("head", pitch=D(7) * c, roll=D(6) * c)
    brows(P, up=0.35 * c, worry=D(16) * c)
    for side in ("L", "R"):
        arm(P, side, (0.45, 0.35, -0.8), (0.75, -0.4, 0.55), blend=c)


def _celebrate(t, P):
    # two jumps, the second higher, arms in a V the whole time; returns to rest
    kick = 0.0
    if t < 0.1:
        h, tuck = -1.0 * ease(t / 0.1), 0.0
    elif t < 0.48:
        k = (t - 0.1) / 0.38
        h, tuck = -1.0 * (1 - k) - 0.8 * k + 2.6 * sin(pi * k), sin(pi * k)
    elif t < 0.86:
        k = (t - 0.48) / 0.38
        h, tuck = -0.8 * (1 - k) + 3.4 * sin(pi * k), sin(pi * k)
        kick = sin(pi * k)
    else:
        h, tuck = -0.7 * bump((t - 0.86) / 0.14), 0.0
    _hop_legs(P, h, tuck)
    if h > 0 and kick:
        P.aim("leg_upper_L", (0.35 * tuck + 0.5 * kick, 0.35 * kick, -1))
        P.aim("leg_upper_R", (0.35 * tuck - 0.3 * kick, -0.35 * kick, -1))
    a = ease((t - 0.05) / 0.1) * (1 - ease((t - 0.84) / 0.14))
    wave = 0.22 * sin(8 * pi * t)
    for side in ("L", "R"):
        arm(P, side, (0.1, 0.6 + wave, 0.8), (0.1, 0.45 - wave, 1.0), blend=a)
    P.turn("torso", roll=D(5) * a * sin(4 * pi * t))
    P.turn("head", pitch=D(-8) * a, roll=D(-4) * a * sin(4 * pi * t))
    P.mv("helmet", 0, 0, 0.5 * bump((t - 0.3) / 0.2) + 0.8 * bump((t - 0.68) / 0.2))
    brows(P, up=0.7 * a)


def _go_home(t, P):
    # a goodbye wave with the left hand and a small bow; returns to rest
    lift = ease(t / 0.2) * (1 - ease((t - 0.78) / 0.22))
    sway = 0.35 * sin(6 * pi * t)
    arm(P, "L", (0.25, 0.75, 0.6), (0.2, 0.45 + sway, 0.9), blend=lift)
    P.turn("torso", roll=D(-3) * lift, pitch=D(4) * bump(t))
    P.turn("head", roll=D(-6) * lift, pitch=D(4) * bump(t))
    stand(P, drop=0.3 * bump(t))
    brows(P, up=0.3 * lift)


def _blink(t, P):
    # the ONLY clip that keys eye bones: quick close, brief hold, open.
    # Eye-bone local Z is up (see 01), so this squashes the eye to a line.
    v = min(1.0, sin(pi * t) * 1.6)
    for bone in EYE_BONES:
        P.scale(bone, 1, 1, 1 - 0.88 * v)


CLIPS = [  # name, seconds (whole frames at 24 fps), pose function, loop
    ("idle",            4.0, _idle,            True),
    ("travel",          0.75, _travel,          True),
    ("point",           1.0, _point,           False),   # hold the last frame at runtime
    ("look-hold",       0.75, _look_hold,       False),   # hold the last frame at runtime
    ("speak",           2.5, _speak,           True),
    ("indicate-region", 1.75, _indicate_region, False),   # hold the last frame at runtime
    ("react-positive",  1.0, _react_positive,  False),
    ("react-concern",   1.5, _react_concern,   False),
    ("celebrate",       2.0, _celebrate,       False),
    ("go-home",         1.5, _go_home,         False),
    ("blink",           0.25, _blink,           False),   # eye clip
]


def build_clip(name, seconds, pose_fn):
    action = bpy.data.actions.new(name)
    ad.action = action
    frames = round(seconds * FPS)
    assert abs(frames - seconds * FPS) < 1e-9, f"{name}: {seconds}s is not a whole number of frames"
    P = Poser()
    for f in range(frames + 1):
        P.reset()
        pose_fn(f / frames, P)
        P.key(f)                      # frame 0 is t = 0 in the exported clip
    P.reset()
    ad.action = None
    track = ad.nla_tracks.new()
    track.name = name
    track.strips.new(name, 0, action)
    track.mute = True
    return {(bone, {"rotation_quaternion": "rotation", "location": "translation", "scale": "scale"}[p])
            for bone, paths in P.touched.items() for p in paths}


# ------------------------------------------------------------- GLB clean-up
def strip_glb(path, keep):
    """Drop every animation channel a clip did not author, then drop the
    accessors and buffer bytes nothing refers to any more.
    keep: {clip name: {(node name, glTF path)}}."""
    data = open(path, "rb").read()
    jlen = struct.unpack_from("<I", data, 12)[0]
    js = json.loads(data[20:20 + jlen])
    blen = struct.unpack_from("<I", data, 20 + jlen)[0]
    blob = data[28 + jlen:28 + jlen + blen]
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
    return js


# ----------------------------------------------------------------- do it all
keep = {}
for name, seconds, fn, loop in CLIPS:
    keep[name] = build_clip(name, seconds, fn)
    eye = {b for b, _ in keep[name]} & set(EYE_BONES)
    assert (name == "blink") == bool(eye), f"layering contract broken by {name}"
    print(f"CLIP {name}: {round(seconds * FPS)} frames, bones: {sorted({b for b, _ in keep[name]})}")

scene.frame_start = 0
scene.frame_end = max(round(s * FPS) for _, s, _, _ in CLIPS)

glb = os.path.join(OUT_DIR, "hazbot.glb")
for obj in bpy.context.view_layer.objects:
    obj.select_set(obj in (model["OBJ"], rig))
bpy.ops.export_scene.gltf(
    filepath=glb,
    export_format='GLB',
    use_selection=True,
    export_animations=True,
    export_animation_mode='NLA_TRACKS',
    export_skins=True,
    export_yup=True,
    export_apply=False,
    export_optimize_animation_size=False,   # dense keys; strip_glb does the pruning
)
before = os.path.getsize(glb)
js = strip_glb(glb, keep)
print("EXPORTED", glb, "bytes before strip:", before, "after:", os.path.getsize(glb))
print("ANIMATIONS", [(a["name"], len(a["channels"])) for a in js["animations"]])

with open(os.path.join(OUT_DIR, "clips.json"), "w") as f:
    json.dump([{"name": n, "seconds": s, "loop": l} for n, s, fn, l in CLIPS], f, indent=2)
    f.write("\n")

# the pointing geometry the stage needs, measured from the held pose
P = Poser()
P.reset()
_point(1.0, P)
bpy.context.view_layer.update()
pb = rig.pose.bones[f"hand_{GESTURE}"]
tip, wrist = pb.tail.copy(), pb.head.copy()
shoulder = rig.pose.bones[f"arm_upper_{GESTURE}"].head.copy()
print("HAND_TIP local offset (0, %.4f, 0)  [bone length, Blender units == glTF units]" % pb.bone.length)
print("POINT held pose: shoulder %s tip %s dir %s" % (
    tuple(round(c, 3) for c in shoulder), tuple(round(c, 3) for c in tip),
    tuple(round(c, 3) for c in (tip - shoulder).normalized())))

# previews
cam = model["setup_preview"]()
R = model["RENDERS"]
# The stage turns the character about 68 degrees toward what it points at.
# Turned toward the viewer's right, the camera sits 68 degrees round on the
# character's RIGHT (az -68): the gesturing left arm is the far arm.
model["render"](cam, os.path.join(R, "hazbot-point.png"), -68, 4)
model["render"](cam, os.path.join(R, "hazbot-point-near-side.png"), 68, 4)
P.reset()
_indicate_region(1.0, P)
model["render"](cam, os.path.join(R, "hazbot-indicate-region.png"), -68, 4)
P.reset()
model["render"](cam, os.path.join(R, "hazbot-front.png"), 0, 0)
model["render"](cam, os.path.join(R, "hazbot-three-quarter.png"), -35, 12)
model["render"](cam, os.path.join(R, "hazbot-side.png"), -90, 0)
model["render"](cam, os.path.join(R, "hazbot-back.png"), 180, 0)
model["render"](cam, os.path.join(R, "hazbot-small-160px.png"), -35, 8, size=176, ortho=2.2)

# contact sheet frames for the clips (one mid/late pose each), for the character document
for name, tt, fn in (("travel", 0.25, _travel), ("look-hold", 1.0, _look_hold), ("speak", 0.3, _speak),
                     ("react-positive", 0.4, _react_positive), ("react-concern", 0.5, _react_concern),
                     ("celebrate", 0.67, _celebrate), ("go-home", 0.4, _go_home)):
    P.reset()
    fn(tt, P)
    model["render"](cam, os.path.join(R, f"hazbot-{name}.png"), -40, 6, size=360, ortho=3.4, look=(0, 0, 1.1))
P.reset()
print("DONE")

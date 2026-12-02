"""Generator of assets/family/crocodile/spec.json as revised in the family-ready pass
(2026-11-30; docs/completion/FR-E-crocodile.md). Kept as a note: spec.json is the
build's input and the source of truth; this script only records how its head,
snout, jaw and scute numbers were derived (the hood rim's path, the scutes placed
on the skull's surface, the teeth placed along the snout's profile). It starts
from the spec at commit f92e612 (F4) and rewrites the head group and the tail scutes.

    python3 docs/completion/FR-E-crocodile-gen.py assets/family/crocodile/spec.json   (from the repo root)
"""
import json, math, subprocess, sys
import os
WT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
orig = json.loads(subprocess.check_output(["git", "-C", WT, "show", "f92e612:assets/family/crocodile/spec.json"]))
P = orig["parts"]
sin, cos, rad = math.sin, math.cos, math.radians
GREEN = {"by": "normal_up", "steps": [[-0.3, "green_dk"], [0.62, "green"]], "else": "green_lt"}
SNOUT = {"by": "normal_up", "steps": [[-0.45, "green_dk"], [0.7, "green"]], "else": "green_lt"}
BELLY = {"by": "normal_up", "steps": [[-0.3, "belly_dk"], [0.55, "belly"]], "else": "belly_lt"}
TOOTH = {"by": "normal_front", "steps": [[-0.2, "shell_sh"]], "else": "white"}
r3 = lambda v: [round(x, 3) for x in v]

def scute(bone, origin, axis, R, h, squash=(0.8, 1.0), tone="green_dk", mirror=False, segs=12):
    d = {"shape": "lathe", "bone": bone, "origin": r3(origin), "axis": r3(axis), "squash": list(squash), "segs": segs,
         "profile": [[0.0, -0.7], [R, -0.35], [round(.86 * R, 3), round(.28 * h, 3)], [round(.5 * R, 3), round(.66 * h, 3)],
                     [round(.16 * R, 3), round(.95 * h, 3)], [0.0, h]], "tone": tone}
    if mirror: d["mirror"] = True
    return d

def tooth(bone, origin, L, R=1.15, up=False, mirror=True):
    return {"shape": "lathe", "bone": bone, "origin": r3(origin), "axis": [0.0, 0.0, 1.0 if up else -1.0], "segs": 8,
            "profile": [[0.0, -0.4], [R, -0.2], [round(.82 * R, 3), round(.45 * L, 3)], [round(.38 * R, 3), round(.85 * L, 3)], [0.0, L]],
            "tone": TOOTH, "mirror": mirror}

# ---------------------------------------------------------------- the skull
SK_C, SK_R, SK_N = (-3.0, 0.0, 43.4), (15.2, 18.0, 17.4), 2.3
def skull_pt(lat, up, back=True):
    """point and outward normal on the skull at (lateral, height)"""
    cx, cy, cz = SK_C; rx, ry, rz = SK_R; n = SK_N
    a, b = (lat - cy) / ry, (up - cz) / rz
    k = max(1 - abs(a) ** n - abs(b) ** n, 0.0) ** (1 / n)
    x = cx + (-1 if back else 1) * rx * k
    g = ((-1 if back else 1) * k ** (n - 1) / rx, math.copysign(abs(a) ** (n - 1), a) / ry, math.copysign(abs(b) ** (n - 1), b) / rz)
    m = math.sqrt(sum(c * c for c in g))
    return (x, lat, up), tuple(c / m for c in g)
def skull_top(front, lat):
    cx, cy, cz = SK_C; rx, ry, rz = SK_R; n = SK_N
    return cz + rz * max(1 - abs((front - cx) / rx) ** n - abs(lat / ry) ** n, 0.0) ** (1 / n)

head = []
head.append({"shape": "ellipsoid", "bone": "head", "center": list(SK_C), "r": list(SK_R), "n": SK_N, "segs": 40, "rows": 22, "tone": GREEN})
head.append(P[1])                                   # Hazbot's visor block: fixed
# the hood rim: a green roll round the visor block's front edge, leaving a thin blue frame
RIM = dict(x=9.6, a=16.0, b=14.4, cz=41.85, n=3.4, r=2.5)
path = []
for i in range(41):
    th = -math.pi / 2 + 2 * math.pi * i / 40
    sp_ = lambda v: math.copysign(abs(v) ** (2 / RIM["n"]), v)
    path.append(r3([RIM["x"], RIM["a"] * sp_(cos(th)), RIM["cz"] + RIM["b"] * sp_(sin(th))]))
head.append({"shape": "tube", "bone": "head", "r": RIM["r"], "segs": 10, "tone": GREEN, "path": path})
# jowls: the head widens toward the snout. Kept FORWARD of 4 au: the shared thrust-sign and
# react-surprise raise the forearm beside the head at 0-4 au front, 13-21 au out (probe: a jowl
# reaching back to -2 au put the arm 1.9 au inside it)
head.append({"shape": "ellipsoid", "bone": "head", "center": [8.6, 17.2, 31.4], "r": [4.6, 4.0, 6.2], "n": 2.3, "segs": 24, "rows": 14, "tone": GREEN, "mirror": True})
# the nape: closes the visor block's lower back corners into the neck
head.append({"shape": "ellipsoid", "bone": "head", "center": [-3.4, 0.0, 31.7], "r": [12.4, 15.4, 4.3], "n": 2.4, "segs": 32, "rows": 12, "tone": GREEN})
head.append(scute("head", [-15.4, 0.0, 32.2], [-0.55, 0.0, 0.85], 4.0, 5.2, squash=(1.0, 0.55)))
# (Tried and removed: thin green "temple" plates over the visor block's side between skull, rim
# and jowl. The shared thrust-sign forearm passes exactly there: probe -2.2 au. The small blue
# patch of the block's side that shows below the skull in the side view is the price.)
# lamp (collar + bulb), unchanged in shape, set on the new skull
LX = 4.6
dz = skull_top(LX, 0) - 0.5 - P[2]["center"][2]
for p in (P[2], P[3]):
    q = dict(p); q["center"] = r3([p["center"][0] + LX - 3.6, 0.0, p["center"][2] + dz]); head.append(q)
# crest: four small scutes across the top front, two each side of the lamp
head.append(scute("head", [4.0, 7.0, skull_top(4.0, 7.0) - 0.5], [0.2, 0.15, 0.97], 2.7, 4.2, squash=(0.65, 1.0), mirror=True))
head.append(scute("head", [2.5, 12.6, skull_top(2.5, 12.6) - 0.6], [0.1, 0.45, 0.89], 2.6, 3.9, squash=(0.65, 1.0), mirror=True))
# spine scutes down the back of the head: a wide centre row and two flanking rows, raked up so they show from behind
for lat, ups, R, h in ((0.0, (55.0, 47.5, 40.0), 4.2, 5.6), (9.8, (51.5, 44.0, 36.5), 3.2, 4.1)):
    for up in ups:
        (pt, nr) = skull_pt(lat, up)
        ax = (nr[0] * 0.55, nr[1] * 0.3, nr[2] * 0.3 + 0.85)
        head.append(scute("head", [pt[0] - 0.8 * nr[0], pt[1], pt[2] - 0.6], ax, R, h, squash=(1.0, 0.55), mirror=lat > 0))
head.append(scute("head", [-8.0, 0.0, skull_top(-8.0, 0) - 0.5], [-0.3, 0.0, 0.95], 3.0, 3.8, squash=(0.62, 1.0)))

# ---------------------------------------------------------------- the snout
TILT = rad(10.0)
AX = (cos(TILT), 0.0, -sin(TILT))
S_O = (13.0, 0.0, 26.9)                 # where the long snout leaves the base bar
S_SQ = 0.26
S_PROF = [(0.0, -2.0), (9.0, -1.6), (12.6, 0.0), (12.2, 4.0), (10.6, 9.0), (9.5, 13.0), (9.6, 15.5), (10.6, 18.0), (10.2, 20.0), (7.8, 21.7), (3.8, 22.6), (0.0, 22.9)]
def prof_r(prof, a):
    for (r0, a0), (r1, a1) in zip(prof, prof[1:]):
        if a0 <= a <= a1:
            return r0 + (r1 - r0) * (a - a0) / (a1 - a0)
    return 0.0
def along(o, a, lat=0.0, dz=0.0):
    return (o[0] + AX[0] * a, lat, o[2] + AX[2] * a + dz)

snout = []
snout.append({"shape": "ellipsoid", "bone": "head", "center": [9.6, 0.0, 27.65], "r": [6.6, 20.6, 2.7], "n": 3.2, "segs": 40, "rows": 14, "tone": SNOUT})
snout.append({"shape": "lathe", "bone": "head", "origin": r3(S_O), "axis": r3(AX), "squash": [1.0, S_SQ], "segs": 32,
              "profile": [[r, a] for r, a in S_PROF], "tone": SNOUT})
# nostril bumps on the bulb of the tip, far below the smile
a_n = 18.6
top = prof_r(S_PROF, a_n) * S_SQ
snout.append({"shape": "dome", "bone": "head", "center": r3(along(S_O, a_n, 3.3, top * 0.80)), "axis": [0.3, 0.25, 1.0], "r": 2.1, "bulge": 1.7, "segs": 14, "rows": 4, "tone": "green_dk", "mirror": True})
# upper teeth: a fringe round the tip and along the sides, hanging outside the lower jaw
for a, inset, L, R in ((21.4, None, 2.5, 1.1), (19.6, 1.0, 2.8, 1.2), (15.6, 0.9, 2.6, 1.15), (11.0, 0.9, 2.6, 1.15), (6.4, 0.9, 2.5, 1.1)):
    lat = 2.4 if inset is None else prof_r(S_PROF, a) - inset
    snout.append(tooth("head", along(S_O, a, lat, -0.5), L, R))
for x in (6.6, 11.2):                                # the bar's free ends
    snout.append(tooth("head", (x, 18.6, 25.6), 2.6, 1.15))

# ---------------------------------------------------------------- the lower jaw
J_O = (12.4, 0.0, 22.4)
J_T = rad(5.0)
JAX = (cos(J_T), 0.0, -sin(J_T))
J_SQ = 0.23
J_PROF = [(0.0, -1.6), (7.0, -1.3), (9.6, 0.0), (9.6, 5.0), (8.4, 10.0), (7.7, 14.0), (7.9, 16.5), (6.8, 18.6), (3.3, 19.8), (0.0, 20.1)]
jaw = [{"shape": "lathe", "bone": "jaw", "origin": r3(J_O), "axis": r3(JAX), "squash": [1.0, J_SQ], "segs": 28,
        "profile": [[r, a] for r, a in J_PROF], "tone": BELLY}]
for a, lat in ((18.4, 2.6), (15.4, 5.6)):
    jaw.append(tooth("jaw", (J_O[0] + JAX[0] * a, lat, J_O[2] + JAX[2] * a + 0.9), 1.5, 0.8, up=True))

spec = dict(orig)
spec["about"] = ("Unit F4: the crocodile -- patient, watches before committing. Written from docs/design/family/crocodile/ "
    "(turnaround, NOTES.md, build.py numbers) on assets/family/skeleton.json; head, snout, jaw and scutes REVISED in the "
    "family-ready pass (2026-11-30, docs/completion/FR-E-crocodile.md; numbers derived by docs/completion/FR-E-crocodile-gen.py). "
    "Plan units convert as au = plan x 0.213, heights up from the ground plus about 1.5 au. Hazbot's face block is kept "
    "exactly (centre [0,0,41.85]). Round it: a rounder green skull, a green hood rim (tube) on the block's front edge that "
    "leaves a thin blue frame, jowls that widen the head toward the snout, a nape. THE SNOUT (rigid, on `head`) HANGS BELOW "
    "THE PICTOGRAM CARD: the card's bottom edge is 30.8 au up and every snout part tops out at or under 30.4, so nothing "
    "covers the card from the front (packages/stage/src/card-clear.test.ts). The long snout is one lathe tilted 10 degrees "
    "down, so the front view sees its top, its nostril bumps and its teeth as a snout pointing at the viewer; the hinged "
    "lower `jaw` is a lathe tilted 5 degrees under it. Back scutes are wide plates raked upward so they show from behind. "
    "The tail chain tail_1..tail_5 rests straight back on the centre plane (contract C-REST-5); its curl to the character's "
    "left is a pose of eager-idle. Points are [front, left, up] in au (1 au = 2/66 GLB units); see "
    "assets/family/blender/lib.py and docs/completion/F4.md.")
spec["bones"] = [dict(b) for b in orig["bones"]]
spec["bones"][0] = {"name": "jaw", "parent": "head", "head": [4.0, 0, 23.6], "tail": [8.0, 0, 23.1]}
body = [dict(p) for p in P[23:]]                    # torso onward
for p in body:
    if p["shape"] == "lathe" and p.get("squash") == [0.42, 1.0]:
        p["squash"] = [1.0, 0.6]                     # back and tail scutes: wide plates, so they show from behind
        if p["bone"] == "torso":                     # and the two on the back raked up instead of pointing straight back
            p["axis"] = [-0.62, 0.0, 0.78]
            p["origin"] = [p["origin"][0] + 0.9, 0.0, p["origin"][2]]
        p["profile"] = [[round(r * 1.3, 3), round(a * 1.25, 3)] for r, a in p["profile"]]
    if p["shape"] == "egg" and p["bone"] in ("tail_1", "tail_2", "tail_3"):
        p["r"] = round(p["r"] * 1.14, 3)
spec["parts"] = head + snout + jaw + body
spec["_groups"] = [len(head), len(snout), len(jaw)]

def dump(spec, path):
    parts = spec.pop("parts"); spec.pop("_groups", None)
    s = json.dumps(dict(spec, parts="@@PARTS@@"), indent=2)
    # keep the original compact layout for the short arrays
    o = json.dumps(dict(orig, parts="@@PARTS@@"), indent=2)
    body = "[\n" + ",\n".join("    " + json.dumps(p) for p in parts) + "\n  ]"
    open(path, "w").write(s.replace('"@@PARTS@@"', body) + "\n")
if __name__ == "__main__":
    dump(spec, sys.argv[1])

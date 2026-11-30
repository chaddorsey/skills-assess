"""Build one family character from its spec (plan FK2, Unit F1).

    blender -b -P assets/family/blender/build_character.py -- <id> [options]

Reads   assets/family/<id>/spec.json
        assets/family/skeleton.json          (the armature, exactly)
        assets/family/blender/clips_shared.py (the 25 shared clips)
        assets/family/blender/<spec.clips>    (the character's own clips, if any)
Writes  assets/family/<id>/<id>.glb          mesh + skin + one animation per clip
        assets/family/<id>/clips.json        [{name, seconds, loop}] (rig-contract.ts)
        assets/family/<id>/manifest.json     the sidecar: scale, sockets, card, clip extras
        assets/family/<id>/renders/*.png     previews (PNG bytes are not stable run to run)
No .blend is read or written. Two runs give identical GLB and JSON bytes.

Options (after `--`)
    --out DIR             write the GLB and both JSON files to DIR instead; no renders
    --no-renders          skip the previews
    --spec FILE           read this spec instead of assets/family/<id>/spec.json (experiments)
    --spike               mannequin only: also render Hazbot's eleven clips, read from
                          assets/hazbot/hazbot.glb (never written), replayed by bone name
    --rest-renders DIR    render only the four rest views into DIR, then stop
    --pose CLIP:FRAC      with --rest-renders: pose the model with that clip's pose function first
    --without-telescope   omit the telescope tubes (for the "invisible at
                          rest" comparison; never used for a shipped file)

SPEC (spec.json) -- see docs/completion/F1.md "Writing a character spec":
    id, scale, outline, palette{name: "#RRGGBB"}, parts[...], telescope{tube_r, tone},
    optional: bones[...] (add-ons), face{head{...}} (the surface the face lies on),
    clips ("clips_<id>.py"), objects{name: {stow: {bone, factor}}} (a prop that rests stowed),
    sign{clear_margin (au), tilt_deg}, renders{clear_sign, rest, wide, frames, frame_view}
    -- docs/completion/F3.md has the recipe for a character with add-ons and own clips.
"""
import bpy
import json
import math
import os
import runpy
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True                         # no __pycache__ beside the scripts
import lib                                             # noqa: E402
import clips_shared                                    # noqa: E402
from lib import FPS, S, Poser                          # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if not argv or argv[0].startswith("--"):
    raise SystemExit("usage: blender -b -P build_character.py -- <id> [--out DIR] [--no-renders] [--spike]")
CHAR = argv[0]


def opt(flag, has_value=False):
    if flag not in argv:
        return None if has_value else False
    return argv[argv.index(flag) + 1] if has_value else True


CHAR_DIR = os.path.join(lib.FAMILY, CHAR)
OUT_DIR = os.path.abspath(opt("--out", True) or CHAR_DIR)
REST_ONLY = opt("--rest-renders", True)
RENDERS = os.path.join(CHAR_DIR, "renders")
spec = json.load(open(opt("--spec", True) or os.path.join(CHAR_DIR, "spec.json")))
assert spec["id"] == CHAR, "spec id must be its folder's name"

bpy.ops.wm.read_factory_settings(use_empty=True)
if opt("--without-telescope"):
    lib.add_telescope = lambda *a, **k: None
rig, objs, info = lib.build_model(spec)
SHARED_BONES, ADDONS = info["shared"], info["addons"]

if REST_ONLY:
    cam = lib.setup_preview()
    Poser(rig).reset()
    view_kw = dict((spec.get("renders") or {}).get("rest") or {})
    if opt("--pose", True):                            # look at one pose without a full build
        cname, frac = opt("--pose", True).split(":")
        table = {n: fn for n, s, l, fn, extra in clips_shared.SHARED}
        if spec.get("clips"):
            table.update({n: fn for n, s, l, fn, extra in runpy.run_path(os.path.join(HERE, spec["clips"]))["CLIPS"]})
        table[cname](float(frac), Poser(rig))
        view_kw = dict((spec.get("renders") or {}).get("frame_view") or view_kw)
        view_kw.pop("size", None)
    if "look" in view_kw:
        view_kw["look"] = tuple(view_kw["look"])
    for view, az, el in (("front", 0, 0), ("side", -90, 0), ("back", 180, 0), ("three-quarter", -35, 12)):
        lib.render(cam, os.path.join(os.path.abspath(REST_ONLY), f"{CHAR}-{view}.png"), az, el, **view_kw)
    raise SystemExit(0)

# ----------------------------------------------------------------- clip table
REPLACEABLE = ("eager-idle", "celebrate", "react-positive", "point", "indicate-region", "react-concern", "change-of-mind", "react-surprise", "scramble-run", "speak")  # F1-d, widened by FR-3, FR-10b, FR-13; = FAMILY_REPLACEABLE_CLIPS in family-contract.ts
rows = [dict(extra, name=n, seconds=s, loop=l, fn=fn, shared=True) for n, s, l, fn, extra in clips_shared.SHARED]
SHARED_NAMES = [r["name"] for r in rows]
if spec.get("clips"):
    own = runpy.run_path(os.path.join(HERE, spec["clips"]))["CLIPS"]
    for n, s, l, fn, extra in own:
        row = dict(extra, name=n, seconds=s, loop=l, fn=fn, shared=False)
        if n in SHARED_NAMES:                          # the override mechanism: same name, own clip
            assert n in REPLACEABLE, f"{n}: only {REPLACEABLE} may be replaced (plan, Amendment F1-d)"
            assert l == rows[SHARED_NAMES.index(n)]["loop"], f"{n}: an override keeps the loop flag"
            rows[SHARED_NAMES.index(n)] = dict(row, replaces_shared=True)
        else:
            rows.append(row)

ARM = {side: [f"arm_upper_{side}", f"arm_lower_{side}", f"hand_{side}"] for side in ("L", "R")}
TELE = ("tele_L", "tele_R")
NEVER = set(lib.FAMILY_BONES) - set(TELE) | {"root"}    # sockets, mouth, card, root: no clip keys them
CORE = set(SHARED_BONES) | set(TELE)

keep = {}
for row in rows:
    row["frames"] = max(1, round(row["seconds"] * FPS))
    keys = lib.build_clip(rig, row["name"], row["frames"], row["fn"])
    keep[row["name"]] = keys
    bones = {b for b, _ in keys}
    name, channel = row["name"], row["channel"]
    assert not bones & NEVER, f"{name} keys {sorted(bones & NEVER)}"
    assert bool(bones & set(lib.EYE_BONES)) == (channel == "eye"), f"layering contract broken by {name}"
    assert not ("brow_L", "scale") in keys and not ("brow_R", "scale") in keys, f"{name} scales a brow"
    if bones & set(TELE) or {(b, p) for b, p in keys if b.startswith("hand_") and p == "translation"}:
        assert row.get("telescope"), f"{name} telescopes without the telescope flag"
    if channel == "eye":
        assert bones <= set(lib.EYE_BONES), f"{name}: an eye clip keys only eye bones"
    elif channel == "sign":
        assert bones <= set(ARM["L"] + ARM["R"]) | set(TELE), f"{name}: a sign clip keys arm chains only"
    elif channel == "body":
        assert bones <= CORE - set(TELE) - {"helmet"}, f"{name}: body clip keys {sorted(bones - CORE)}"
    elif channel == "addon":
        assert bones <= set(ADDONS), f"{name}: an addon clip keys add-on bones only"
    elif channel == "signature":
        assert bones <= (CORE - set(TELE)) | set(ADDONS), f"{name}: signature clip keys {sorted(bones)}"
    else:
        raise AssertionError(f"{name}: unknown channel {channel}")
    if row["shared"]:
        assert bones <= CORE, f"shared clip {name} keys a non-shared bone"
    print(f"CLIP {name}: {row['frames']} frames, {len(keys)} channels")
assert [t for r in rows for t in TELE if (t, "translation") in keep[r["name"]] and r["name"] != "thrust-sign"] == [], \
    "only thrust-sign may key tele_*"

# --------------------------------------------------------------------- export
os.makedirs(OUT_DIR, exist_ok=True)
glb_path = os.path.join(OUT_DIR, f"{CHAR}.glb")
js, blob = lib.export_glb(glb_path, rig, objs, keep, max(r["frames"] for r in rows))
print("ANIMATIONS", [(a["name"], len(a["channels"])) for a in js["animations"]])

with open(os.path.join(OUT_DIR, "clips.json"), "w") as f:
    json.dump([{"name": r["name"], "seconds": r["frames"] / FPS, "loop": r["loop"]} for r in rows], f, indent=2)
    f.write("\n")


# ------------------------------------------------- measurements for the sidecar
def gl(v):
    """Armature-space vector -> glTF axes, rounded: [front, up, -left]."""
    return [round(v.x, 5) + 0.0, round(v.z, 5) + 0.0, round(-v.y, 5) + 0.0]


def socket(fn, t, side):
    """(grip head, pole axis) of `side` in armature space with fn(t) posed."""
    P = Poser(rig)
    fn(t, P)
    bpy.context.view_layer.update()
    pb = rig.pose.bones[f"grip_{side}"]
    out = pb.head.copy(), (pb.matrix.to_3x3() @ lib.Y).normalized()
    P.reset()
    return out


by_name = {r["name"]: r for r in rows}
sign = {"default_hand": "R", "sockets": {"L": "grip_L", "R": "grip_R"},
        "pole_axis": "+Y of the socket; world up in sign-hold, rest-sign and thrust-sign",
        "arm_bones": {side: ARM[side] + [f"tele_{side}"] for side in ("L", "R")}}
for side in ("L", "R"):
    hold, axis = socket(by_name["sign-hold"]["fn"], 0.0, side)
    assert axis.z > 0.9999, f"sign-hold pole is not upright on {side}: {tuple(axis)}"
    low, _ = socket(by_name["rest-sign"]["fn"], 1.0, side)
    n = by_name["thrust-sign"]["frames"]
    peak = max((socket(by_name["thrust-sign"]["fn"], f / n, side) for f in range(n + 1)), key=lambda p: p[0].z)
    assert peak[1].z > 0.9999, "thrust-sign pole is not upright at its peak"
    sign[f"hold_{side}"] = gl(hold)
    sign[f"rest_{side}"] = gl(low)
    sign[f"thrust_peak_{side}"] = gl(peak[0])
sign["thrust_rise"] = round(sign["thrust_peak_R"][1] - sign["hold_R"][1], 5)

pos_acc = [js["accessors"][p["attributes"]["POSITION"]] for m in js["meshes"] for p in m["primitives"]]
pos_min = [min(a["min"][i] for a in pos_acc) for i in range(3)]
pos_max = [max(a["max"][i] for a in pos_acc) for i in range(3)]
# A board whose bottom edge is at or above the character's highest point cannot
# touch its head whatever the board's width: `clear.pole_length` is the length
# of pole, from the grip socket up to the board's bottom edge, that puts it
# `margin` above that point in sign-hold. (A short pole keeps the board BESIDE
# the head instead, which only works while the head is narrower than the hold
# is wide: see hold_* against bounds.)
# `tilt_deg` (spec sign.tilt_deg, default 0) leans the pole outward about the
# character's front axis, pivoting at the grip: a prop rotation the runtime
# applies, not a clip. A head wider than the hold (the chick's cap brim) needs it.
SIGN_MARGIN = float((spec.get("sign") or {}).get("clear_margin", 1.0))        # au
SIGN_TILT = float((spec.get("sign") or {}).get("tilt_deg", 0.0))
sign["clear"] = {"top": round(pos_max[1], 5), "margin": round(SIGN_MARGIN * S, 5), "tilt_deg": SIGN_TILT,
                 "pole_length": round((pos_max[1] + SIGN_MARGIN * S - sign["hold_R"][1])
                                      / math.cos(math.radians(SIGN_TILT)), 5),
                 "note": "GLB units, unscaled: top = the mesh's highest point at rest; tilt_deg = how far the "
                         "runtime leans the pole outward (about the front axis, at the grip) to clear the head; "
                         "pole_length = grip socket to the board's bottom edge, along the pole, for that edge "
                         "to sit `margin` above `top` in sign-hold at that tilt"}
# props: mesh objects of their own that rest stowed (shrunk into the body) and
# show only while a clip scales their bone up; `clips` are the clips that do
props = {}
for oname, pr in info["props"].items():
    shown = [r["name"] for r in rows if (pr["bone"], "scale") in keep[r["name"]]]
    props[oname] = {"node": oname, "bone": pr["bone"], "stowed_scale": 1, "shown_scale": pr["factor"],
                    "clips": shown,
                    "note": "a separate mesh object skinned to `bone` alone. At rest it is 1/shown_scale of its "
                            "size, hidden inside the body; the listed clips key the bone's scale to shown_scale "
                            "(times any squash). Start those clips without a cross-fade from a clip that does "
                            "not show it, or it is seen growing. The runtime may also set the object's "
                            "visibility itself."}
face = lib.face_spec(spec)
glass = face["screen"]["glass"]
card_c = lib.face_bones(face)["screen_card"][0]
digests = lib.clip_digests(js, blob)
manifest = {
    "id": CHAR,
    "scale": spec["scale"],
    "glb": f"{CHAR}.glb",
    "clips_json": "clips.json",
    "units": "GLB units; glTF axes: +X front, +Y up, -Z the character's left. 1 au = %.8f" % S,
    "bounds": {"min": [round(v, 5) for v in pos_min], "max": [round(v, 5) for v in pos_max]},
    "skeleton": {"source": "assets/family/skeleton.json", "shared_bones": SHARED_BONES,
                 "family_bones": list(lib.FAMILY_BONES), "addon_bones": ADDONS},
    "face": {
        "hide_nodes": ["eye_L", "eye_R", "brow_L", "brow_R", "mouth"],
        # owner decision FR-13 (plan "Family-ready pass"): a sibling whose
        # costume has a mouth (jaw, beak, teeth) shows no screen mouth; the
        # runtime keeps the `mouth` node at scale 0. Hazbot is not built here.
        "screen_mouth": bool(spec.get("screen_mouth", True)),
        "card": {"node": "screen_card", "material": lib.CARD_MATERIAL, "rest_scale": 0,
                 "centre": gl(card_c), "width": round(2 * glass[0] * S, 5), "height": round(2 * glass[1] * S, 5),
                 "uv": "u 0..1 = the viewer's left..right; v 0..1 = top..bottom (glTF); texture.flipY = false"},
    },
    "props": props,
    "telescope": {"stroke": round(lib.TELE_STROKE * S, 5), "nodes": {"L": ["tele_L", "hand_L"], "R": ["tele_R", "hand_R"]},
                  "axis": "local +Y (the forearm's axis); a translation track holds rest translation + the slide",
                  "note": "tele_* is a sibling of hand_* (Amendment F0-a): thrust-sign slides both by the same amount"},
    "sign": sign,
    # shared_clips is always the 25 names of FK4 (the contract's C-CLIP-1); a
    # name also in replaces_shared holds the character's own clip, not the
    # library's (its entry in `clips` has shared: false, replaces_shared: true)
    "shared_clips": SHARED_NAMES,
    "replaces_shared": [r["name"] for r in rows if r.get("replaces_shared")],
    "own_clips": [r["name"] for r in rows if r["name"] not in SHARED_NAMES],
    "clips": {r["name"]: dict({k: v for k, v in r.items() if k not in ("fn", "name", "seconds")},
                              seconds=r["frames"] / FPS, digest=digests[r["name"]]) for r in rows},
}
with open(os.path.join(OUT_DIR, "manifest.json"), "w") as f:
    json.dump(manifest, f, indent=2)
    f.write("\n")
print("SIGN", json.dumps(sign))
print("WROTE", glb_path, os.path.getsize(glb_path), "bytes")

if opt("--out", True) or opt("--no-renders"):
    print("DONE")
    raise SystemExit(0)

# ------------------------------------------------------------------- previews
# Every clip pose below is played back FROM THE EXPORTED GLB by bone name
# (lib.GlbClips), so the pictures show what the file holds.
cam = lib.setup_preview()
glb = lib.GlbClips(glb_path)
P = Poser(rig)
os.makedirs(RENDERS, exist_ok=True)


def shot(name, az=-35, el=10, size=720, ortho=3.0, look=(0, 0, 1.0)):
    lib.render(cam, os.path.join(RENDERS, f"{CHAR}-{name}.png"), az, el, size=size, ortho=ortho, look=look)


def held(side):
    return lambda node: node.endswith("_" + side)


# spec `renders` (all optional): clear_sign (bool: the stand-in sign's pole is
# sign.clear.pole_length instead of 30 au), rest {ortho, look}, wide {ortho, look}
# (the sign pictures' framing), frames {clip: [fractions of the clip]} and
# frame_view {size, ortho, look} for those.
RSPEC = spec.get("renders") or {}
REST = dict(RSPEC.get("rest") or {})
P.reset()
shot("front", 0, 0, **REST)
shot("side", -90, 0, **REST)
shot("back", 180, 0, **REST)
shot("three-quarter", -35, 12, **REST)
shot("three-quarter-left", 35, 12, **REST)
shot("back-three-quarter", -145, 12, **REST)
# On-stage size beside Hazbot: the camera of assets/hazbot/renders/hazbot-small-160px.png
# (176 px, 80 px per GLB unit, ground 80 px below the centre) with this character's
# manifest scale applied, so the two pictures sit side by side at true relative size.
PX_PER_UNIT = 176 / 2.2 * spec["scale"]
shot("stage-size", -35, 8, size=176, ortho=176 / PX_PER_UNIT, look=(0, 0, 80 / PX_PER_UNIT))
shot("stage-size-front", 0, 0, size=176, ortho=176 / PX_PER_UNIT, look=(0, 0, 80 / PX_PER_UNIT))

# the sign hold, right hand only (the runtime's per-arm filter), with a stand-in sign
WIDE = dict(ortho=4.2, look=(0, -0.25, 1.35))
WIDE.update(RSPEC.get("wide") or {})
WIDE["look"] = tuple(WIDE["look"])
POLE = manifest["sign"]["clear"]["pole_length"] / S if RSPEC.get("clear_sign") else 30.0
_preview_sign = lib.preview_sign
lib.preview_sign = lambda rig_, side_: _preview_sign(
    rig_, side_, pole_au=POLE, tilt_deg=SIGN_TILT if RSPEC.get("clear_sign") else 0.0)
glb.apply(rig, "sign-hold", 0, only=held("R"))
prop = lib.preview_sign(rig, "R")
shot("sign-hold-front", 0, 0, **WIDE)
shot("sign-hold-three-quarter", -35, 12, **WIDE)
shot("sign-hold-side", -90, 0, **WIDE)
lib.remove_objects(prop)
glb.apply(rig, "sign-hold", 0, only=held("L"))
prop = lib.preview_sign(rig, "L")
shot("sign-hold-left-hand-front", 0, 0, ortho=WIDE["ortho"], look=(0, -WIDE["look"][1], WIDE["look"][2]))
lib.remove_objects(prop)
n = glb.frames("thrust-sign")
peak = max(range(n + 1), key=lambda f: (glb.apply(rig, "thrust-sign", f, only=held("R")),
                                        rig.pose.bones["grip_R"].head.z)[1])
glb.apply(rig, "thrust-sign", peak, only=held("R"))
prop = lib.preview_sign(rig, "R")
shot("thrust-sign-front", 0, 0, **WIDE)
shot("thrust-sign-three-quarter", -35, 12, **WIDE)
lib.remove_objects(prop)
glb.apply(rig, "rest-sign", glb.frames("rest-sign"), only=held("R"))
prop = lib.preview_sign(rig, "R")
shot("rest-sign-front", 0, 0, **WIDE)
lib.remove_objects(prop)
glb.apply(rig, "swap-hands", round(glb.frames("swap-hands") * clips_shared.SWAP_CONTACT))
prop = lib.preview_sign(rig, "R")
shot("swap-hands-contact", -35, 12, **WIDE)
lib.remove_objects(prop)
glb.apply(rig, "produce-sign", 2, only=held("R"))
shot("produce-sign-behind", -35, 12, **WIDE)

# the card: hidden (the rest state of the GLB) and shown (what F2's showCard does)
P.reset()
grid = bpy.data.images.new("card_test", 256, 192)
grid.generated_type = 'COLOR_GRID'
mat = bpy.data.materials[lib.CARD_MATERIAL]
tex = mat.node_tree.nodes.new("ShaderNodeTexImage")
tex.image = grid
bsdf = next(nd for nd in mat.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
mat.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
FACE_VIEW = dict(size=480, ortho=1.6, look=(0, 0, 1.25))
shot("card-hidden", 0, 0, **FACE_VIEW)
for bone in manifest["face"]["hide_nodes"]:
    rig.pose.bones[bone].scale = (0, 0, 0)
rig.pose.bones["screen_card"].scale = (1, 1, 1)
shot("card-shown", 0, 0, **FACE_VIEW)
shot("card-shown-three-quarter", -35, 12, **FACE_VIEW)
P.reset()

# one or two frames of every other clip, small, for a contact sheet
FRAMES = os.path.join(RENDERS, "frames")
os.makedirs(FRAMES, exist_ok=True)
SMALL = dict(size=300, ortho=3.6, look=(0, 0, 1.1))
SMALL.update(RSPEC.get("frame_view") or {})
SMALL["look"] = tuple(SMALL["look"])
for row in rows:
    if row["channel"] == "sign":
        continue
    n = glb.frames(row["name"])
    fracs = (RSPEC.get("frames") or {}).get(row["name"]) or (
        (0.5,) if row["channel"] == "eye" else (0.35, 0.7) if n > 8 else (1.0,) if row.get("held") else (0.5,))
    for f in sorted({round(n * frac) for frac in fracs}):
        glb.apply(rig, row["name"], f)
        lib.render(cam, os.path.join(FRAMES, f"{row['name']}-{f:02d}.png"), -40, 6, **SMALL)

if opt("--spike"):
    # Hazbot's eleven clips, read from hazbot.glb, replayed on this rig by bone name
    SPIKE = os.path.join(RENDERS, "hazbot-replay")
    os.makedirs(SPIKE, exist_ok=True)
    haz = lib.GlbClips(os.path.abspath(os.path.join(lib.FAMILY, "..", "hazbot", "hazbot.glb")))
    report = {}
    for name in haz.clips:
        n = haz.frames(name)
        for f in sorted({round(n * 0.4), round(n * 0.75), n}):
            missing = haz.apply(rig, name, f)
            lib.render(cam, os.path.join(SPIKE, f"{name}-{f:02d}.png"), -40, 6, **SMALL)
        report[name] = {"frames": n, "tracks": len(haz.clips[name]["channels"]), "targets_missing": missing}
    with open(os.path.join(SPIKE, "replay.json"), "w") as f:
        json.dump(report, f, indent=2)
        f.write("\n")
    print("HAZBOT REPLAY", json.dumps(report))
P.reset()
print("DONE")

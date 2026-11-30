"""The chick's own clips (plan Unit F3). Loaded by build_character.py because
assets/family/chick/spec.json says `"clips": "clips_chick.py"`; it defines
CLIPS, rows shaped like clips_shared.SHARED: (name, seconds, loop, fn, extras).

    eager-idle   REPLACES the shared clip of that name (plan, Amendment F1-d,
                 widened by owner decision FR-3). Same loop flag and length.
    celebrate, react-positive
                 REPLACE the shared clips (FR-3): the shared V of the arms lies
                 inside the chick's wide head. Same hops; the wings go out, not up.
    speak, react-surprise, react-concern, change-of-mind, scramble-run
                 REPLACE the shared clips (FR-10b, FR-13): the siblings show no
                 screen mouth, the beak is the chick's mouth, and these clips
                 move it. Same lengths and loop flags; see "the beak talks" below
                 and docs/completion/FR-E2-chick.md.
    enter-drop   the closed egg, falling. A loop; the runtime moves the character.
    egg-wobble   the egg lands, squashes, bounces and rocks; ends as it began.
    hatch        from the closed egg to the rest pose: a peek over the rim, the
                 pop, the landing; the lower shell is knocked away and stowed.

All eleven are `signature` clips: shared bones (never eyes, sockets, mouth,
card, root, tele_*) plus the chick's add-on bones
    beak, jaw (child of beak), eggshell_cap, tuft (child of the cap), tail_1,
    eggshell_lower (child of root).

THE LOWER SHELL is a prop that rests STOWED: its mesh is modelled at full size
round the standing chick's feet and then shrunk by 1/STOW about the head of
its bone, which is inside the torso (spec `objects`; lib.realise). A clip
shows it by scaling the bone by STOW. With the bone otherwise at rest the shell
then stands on the ground under the character, centred 4.5 au behind the root
(under the cap). Every frame of enter-drop and egg-wobble, and hatch until the
shell is knocked away, holds the scale at STOW times the squash.

THE EGG POSE (enter-drop frame 0 = egg-wobble's first and last frame = hatch
frame 0): hips dropped EGG_DROP so the cap's teeth mesh with the lower shell's,
legs and wings folded inside, beak slid back into the head.

Durations: FAMILY-RIG.md section 5.2 gives enter-drop 0.5 s, egg-wobble 0.40 s
and hatch 0.40 s. enter-drop keeps 0.5. The other two are authored LONGER
(0.8 s and 1.0 s): at 24 fps a bounce and two rocks in ten frames, or a peek, a
pop and a landing in ten frames, cannot be keyed legibly. The runtime can play
them faster (time scale 2 gives the scramble's timing); it cannot add keys.
"""
import math
from mathutils import Quaternion, Vector

from lib import D, S, X, Y, Z, arm, brows, bump, clamp, ease, out3, plant, stand

sin, cos, pi = math.sin, math.cos, math.pi

STOW = 64.0                     # spec.json objects.eggshell_lower_mesh.stow.factor
EGG_DROP = 8.5                  # au the head sinks for the cap to close the egg
EGG_GROUND = Vector((-4.5, 0.0, 0.0))     # the point of the ground the egg stands on (au)
EGG_ROCK = 11.5                 # au: radius of the egg's rounded bottom, for rocking
RIM = 43.0                      # au: mid height of the meshed rims, for the squash
PEEK = 12.5                     # au the head comes up inside the shell to look over the rim
BEAK_IN = 7.5                   # au the beak slides back to clear the lower shell


def lerp3(a, b, k):
    k = clamp(k)
    return tuple(a[i] + (b[i] - a[i]) * k for i in range(3))


def lerp(a, b, k):
    return a + (b - a) * clamp(k)


# ---- limb poses, as (upper, lower, hand/foot) directions for the LEFT side
ARM_REST = ((0.0, 0.46947, -0.88295),) * 3
ARM_TUCK = ((0.30, 0.10, -0.95), (0.75, -0.50, 0.42), (0.35, -0.85, 0.40))    # wings folded on the chest
ARM_FLING = ((0.05, 0.93, 0.36), (0.05, 0.80, 0.60), (0.05, 0.70, 0.72))      # flung out and up
ARM_READY = ((-0.12, 0.62, -0.78), (0.18, 0.74, -0.65), (0.25, 0.80, -0.55))  # held a little out, elbows back
ARM_FLAP = ((0.0, 0.97, 0.22), (0.05, 0.92, 0.38), (0.05, 0.88, 0.48))
LEG_REST = ((0.0, 0.0, -1.0), (0.0, 0.0, -1.0), (0.96593, 0.0, -0.25882))
LEG_FOLD = ((0.80, 0.42, 0.42), (-0.85, -0.10, 0.50), (0.25, 0.10, 0.96))     # knees up, toes up the belly
LEG_HANG = ((0.20, 0.05, -0.98), (-0.25, 0.0, -0.97), (0.80, 0.0, -0.60))     # dangling, toes down


def limbs(P, bones, a, b=None, k=0.0, q=None):
    """Both sides' three-bone chains at pose a, or mixed toward b by k. Poses
    are directions in the BODY's frame; q is the body's rotation this frame
    (aim() takes armature-space directions)."""
    for side, s in (("L", 1), ("R", -1)):
        for i, bone in enumerate(bones):
            d = lerp3(a[i], b[i], k) if b else a[i]
            v = Vector((d[0], s * d[1], d[2]))
            P.aim(f"{bone}_{side}", (q @ v) if q else v)


def wings(P, a, b=None, k=0.0, q=None):
    limbs(P, ("arm_upper", "arm_lower", "hand"), a, b, k, q)


def legs(P, a, b=None, k=0.0, q=None):
    limbs(P, ("leg_upper", "leg_lower", "foot"), a, b, k, q)


def put(P, bone, q, head):
    """Give a root-space bone (hips, eggshell_lower) the rotation q and put its
    head at `head` (au, armature space)."""
    P._set(bone, q)
    rest = P.HEAD[bone] / S
    P.mv(bone, head.x - rest.x, head.y - rest.y, head.z - rest.z)


def egg_frame(roll=0.0, pitch=0.0, lift=0.0):
    """The egg as a rigid body: rocked on its rounded bottom by roll (+ = its
    left side up) and pitch (+ = tipped to the front), lifted `lift` au.
    Returns fn(point in the upright egg, au) -> point, and the rotation."""
    q = Quaternion(Y, pitch) @ Quaternion(X, roll)
    centre = EGG_GROUND + Z * EGG_ROCK
    # rolling without slipping: the centre of the bottom's curve travels as it turns
    go = centre + Vector((EGG_ROCK * pitch, -EGG_ROCK * roll, lift))
    return (lambda p: go + q @ (Vector(p) - centre)), q


def shell(P, roll=0.0, pitch=0.0, lift=0.0, wide=1.0, tall=1.0):
    """Show the lower shell, moved as egg_frame says and squashed about the
    ground point it stands on."""
    place, q = egg_frame(roll, pitch, lift)
    rest = P.HEAD["eggshell_lower"] / S
    d = rest - EGG_GROUND
    put(P, "eggshell_lower", q, place(EGG_GROUND + Vector((d.x * wide, d.y * wide, d.z * tall))))
    P.scale("eggshell_lower", STOW * wide, STOW * tall, STOW * wide)     # bone axes: left, up, front


def stow_shell(P, at=None, q=None, size=1.0):
    """The shell on its way out: anywhere, any size (1 = stowed, the rest value)."""
    rest = P.HEAD["eggshell_lower"] / S
    put(P, "eggshell_lower", q or Quaternion(), Vector(at) if at is not None else rest)
    P.scale("eggshell_lower", size, size, size)


def body_in_egg(P, roll=0.0, pitch=0.0, lift=0.0, rise=0.0, squash=0.0):
    """The chick folded inside the egg and carried with it. `rise` lifts it
    inside the shell (the peek); `squash` (0..1 of the landing) presses the cap
    down and out with the lower shell."""
    place, q = egg_frame(roll, pitch, lift)
    hips = P.HEAD["hips"] / S + Vector((0, 0, rise - EGG_DROP))
    put(P, "hips", q, place(hips))
    legs(P, LEG_FOLD, q=q)
    wings(P, ARM_TUCK, q=q)
    P.mv("beak", -BEAK_IN, 0, 0)
    if squash:
        P.mv("eggshell_cap", 0, 0, -0.085 * RIM * squash)
        P.scale("eggshell_cap", 1 + 0.07 * squash, 1 - 0.08 * squash, 1 + 0.07 * squash)


def cap_tilt(P, back=0.0, up=0.0):
    """Hinge the cap open about the back of its rim (radians), and lift it."""
    hinge, head = Vector((-25.0, 0.0, 53.5)), P.HEAD["eggshell_cap"] / S
    q = Quaternion(Y, -back)
    P._set("eggshell_cap", q)
    at = hinge + q @ (head - hinge)
    P.mv("eggshell_cap", at.x - head.x, 0, at.z - head.z + up)


# ------------------------------------------------------------------ eager-idle
BOUNCES = 7                     # in 3.0 s: 2.33 Hz (SCRAMBLE.md asks for 2.2; a loop needs a whole number)
TOE = 9.6                       # au from the ankle to the toe tips


def _eager_idle(t, P):
    # never still: bouncing on its toes, tuft and tail going, a double wing flap and two cheeps
    w = 2 * pi * t
    ph = BOUNCES * pi * t
    hop = abs(sin(ph))
    h = 2.3 * hop ** 0.8 - 0.55                       # hips: a dip on each landing, up on the toes between
    lean = 0.5
    P.mv("hips", lean, 0.25 * sin(w), h)
    tip = max(h, 0.0)
    for side in ("L", "R"):
        # the ankle rises with the hop and the foot pitches down, so the toe tips stay on the ground
        plant(P, side, (lean, 0.25 * sin(w), h), foot=(0, 0, tip), toe=math.asin(clamp(tip / TOE)))
    P.turn("torso", pitch=D(6) + D(2) * sin(2 * ph), roll=D(2) * sin(w))
    P.turn("head", pitch=D(-5) + D(2.5) * sin(2 * ph + 0.8), yaw=D(7) * sin(w), roll=D(3.5) * sin(2 * w))
    brows(P, up=0.5 + 0.15 * sin(2 * w))
    flap = sin(pi * clamp((t - 0.30) / 0.11)) ** 2 + sin(pi * clamp((t - 0.41) / 0.11)) ** 2
    flutter = 0.10 * hop
    wings(P, ARM_READY, ARM_FLAP, flap + flutter)
    # two cheeps with the double flap, and two quieter peeps later in the loop (FR-13: more from the beak)
    peep = bump((t - 0.29) / 0.10) + bump((t - 0.41) / 0.10) + 0.55 * (bump((t - 0.71) / 0.07) + bump((t - 0.79) / 0.07))
    gape(P, D(24) * peep + D(3) * hop)
    P.turn("tuft", roll=D(12) * sin(2 * ph), pitch=D(-7) * (hop - 0.5))
    P.turn("tail_1", yaw=D(16) * sin(2 * ph + 1.0), pitch=D(-6) * hop)
    P.mv("eggshell_cap", 0, 0, 0.5 * max(0.0, sin(2 * ph - 0.9)))    # the cap lags each hop


# ------------------------------------------------------------------ the egg
def _enter_drop(t, P):
    # the closed egg in the air: a slow wobble, the tuft streaming up behind
    w = 2 * pi * t
    roll, pitch = D(4) * sin(w), D(3) * sin(2 * w)
    shell(P, roll, pitch)
    body_in_egg(P, roll, pitch)
    P.turn("tuft", pitch=D(-22) * (1 - cos(w)) / 2, roll=D(9) * sin(3 * w))


def _egg_wobble(t, P):
    # lands: squash, a bounce, a second small squash, then two rocks dying away
    hit = bump(t / 0.16)
    hit2 = 0.4 * bump((t - 0.34) / 0.12)
    lift = 4.5 * bump((t - 0.13) / 0.24)
    u = clamp((t - 0.40) / 0.60)
    roll = D(12) * sin(4 * pi * u) * (1 - u) ** 0.8
    sq = hit + hit2
    shell(P, roll, 0.0, lift, wide=1 + 0.07 * sq, tall=1 - 0.085 * sq)
    body_in_egg(P, roll, 0.0, lift, squash=sq)
    P.turn("tuft", roll=-1.6 * roll + D(10) * sq * sin(20 * t), pitch=D(14) * sq)


def _hatch(t, P):
    # 0.00-0.30 the head comes up, cap and all, and the eyes look out over the rim
    # 0.30-0.44 a look to each side
    # 0.44-0.60 the pop: straight up and out, wings flung, beak open
    # 0.52-0.80 the lower shell is knocked away behind and stowed
    # 0.60-0.80 down; 0.80 lands on its toes, tips forward; 0.80-1.00 recovers to rest
    POP, LAND = 0.44, 0.80
    if t < POP:
        peek = out3(t / 0.26)
        rock = D(5) * sin(2 * pi * t / 0.30) * (1 - clamp(t / 0.30))
        shell(P, rock)
        body_in_egg(P, rock, rise=PEEK * peek)
        look = sin(2 * pi * clamp((t - 0.28) / 0.16))
        P.turn("head", yaw=D(22) * look, roll=D(7) * peek + D(4) * look)
        cap_tilt(P, back=D(9) * peek * (1 - 0.6 * ease((t - 0.2) / 0.2)), up=0.8 * peek)
        brows(P, up=0.8 * peek)
        P.turn("tuft", pitch=D(-12) * bump(t / 0.26))
        return
    k = (t - POP) / (LAND - POP)                      # 0..1 over the flight
    out = out3((t - POP) / 0.12)                      # how far it has left the egg pose
    up = (PEEK - EGG_DROP) * (1 - k) + 16.0 * sin(pi * k) if t < LAND else 0.0
    land = bump((t - LAND) / 0.2) if t >= LAND else 0.0
    settle = ease((t - LAND) / 0.2) if t >= LAND else 0.0
    h = up - 1.7 * land
    fwd = 1.2 * land
    P.mv("hips", fwd, 0, h)
    # The legs stay folded until the lower shell has gone (it leaves at 0.52,
    # k = 0.22): unfolding inside it put a toe through its wall at frame 13.
    if t < LAND and k < 0.6:
        legs(P, LEG_FOLD, LEG_HANG, ease((k - 0.3) / 0.3))
    elif t < LAND:
        legs(P, LEG_HANG, LEG_REST, ((k - 0.6) / 0.4) ** 2)
    else:
        for side in ("L", "R"):
            plant(P, side, (fwd, 0, h), toe=D(12) * land)
    fold = ease((t - 0.70) / 0.22)
    if fold <= 0:
        wings(P, ARM_TUCK, ARM_FLING, out3((t - POP - 0.05) / 0.12))     # once the wings are above the rim
    else:
        wings(P, ARM_FLING, ARM_REST, fold)
    P.mv("beak", -BEAK_IN * (1 - out), 0, 0)
    gape(P, D(30) * out * (1 - ease((t - 0.74) / 0.18)))
    P.turn("torso", pitch=D(-6) * sin(pi * clamp(k)) * (t < LAND) + D(11) * land)
    P.turn("head", pitch=D(-8) * sin(pi * clamp(k)) * (t < LAND) - D(7) * land, roll=D(7) * (1 - out))
    brows(P, up=0.8 * (1 - settle))
    # the cap jumps off the head at the top of the pop and drops back on; again, smaller, on landing
    cap_tilt(P, back=D(9) * 0.4 * (1 - out), up=0.8 * (1 - out) + 3.2 * bump((t - 0.50) / 0.26) + 0.9 * land)
    P.turn("tuft", pitch=D(20) * bump((t - POP) / 0.2) - D(16) * land, roll=D(10) * sin(9 * pi * (t - POP)) * (1 - settle))
    P.turn("tail_1", pitch=D(-20) * sin(pi * clamp(k)) * (t < LAND), yaw=D(14) * sin(12 * pi * (t - POP)) * (1 - settle))
    # the lower shell: stands until the feet clear it, then is knocked back and to its right, tumbling and shrinking
    go = clamp((t - 0.52) / 0.26)
    if t >= 1.0:
        stow_shell(P)
    elif go <= 0:
        shell(P, 0.0, 0.0, 1.5 * bump((t - POP) / 0.1), wide=1 + 0.04 * bump((t - POP) / 0.1),
              tall=1 - 0.05 * bump((t - POP) / 0.1))
    else:
        rest = P.HEAD["eggshell_lower"] / S
        e = ease(go)
        at = rest + Vector((-26.0 * go, -30.0 * go, 14.0 * sin(pi * go) - 6.0 * go))
        q = Quaternion(Y, D(-150) * go) @ Quaternion(X, D(-70) * go)
        stow_shell(P, at, q, max(STOW * (1 - e) ** 1.5, 0.02))


# ------------------------------------------------- celebrate, react-positive
# Owner decision FR-3 (plan, "Family-ready pass"): the chick replaces the shared
# `celebrate` and `react-positive`. The shared clips raise the arms in a V
# (lower arm up to (0.1, 0.45, 1.0)); the chick's head is 42 au wide and starts
# 2 au above the shoulders, so that V lies inside the skull. Here the wings go
# OUT and a little FORWARD, turning up only beyond the head's side: the wrist
# ends about 20 au out and 4 au in front of the shoulder line, where the head
# (skull and visor block) is at most 14 au wide. The joy is carried by flapping
# between WING_UP and WING_OUT, the open beak, tuft and tail. Hips and legs move
# exactly as the shared clips move them (same hop heights and timings).
WING_UP = ((0.25, 0.95, 0.15), (0.34, 0.73, 0.59), (0.20, 0.50, 0.85))    # the highest V that clears the head
WING_OUT = ((0.10, 0.99, -0.12), (0.12, 0.98, 0.10), (0.10, 0.93, 0.35))  # the down-stroke: straight out


def hop_legs(P, h, tuck):
    """As clips_shared._hop_legs: planted at or below rest, hanging with a tuck in the air."""
    P.mv("hips", 0, 0, h)
    for side in ("L", "R"):
        if h <= 0:
            plant(P, side, (0, 0, h))
        else:
            P.aim(f"leg_upper_{side}", (0.35 * tuck, 0, -1))
            P.aim(f"leg_lower_{side}", (-0.45 * tuck, 0, -1))
            P.aim(f"foot_{side}", Quaternion(Y, D(20) * tuck) @ P.FOOT_DIR)


def wing_mix(P, up, blend):
    """Both wings at WING_OUT..WING_UP (up 0..1), blended in from rest by `blend`."""
    for side in ("L", "R"):
        arm(P, side, *(lerp3(WING_OUT[i], WING_UP[i], up) for i in range(3)), blend=blend)


def _celebrate(t, P):
    # two jumps, the second higher with a kick (the shared clip's), wings flapping in a wide V, cheeping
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
    hop_legs(P, h, tuck)
    if h > 0 and kick:
        P.aim("leg_upper_L", (0.35 * tuck + 0.5 * kick, 0.35 * kick, -1))
        P.aim("leg_upper_R", (0.35 * tuck - 0.3 * kick, -0.35 * kick, -1))
    a = ease((t - 0.05) / 0.1) * (1 - ease((t - 0.84) / 0.14))
    air = max(h, 0.0) / 3.4
    wing_mix(P, 0.5 + 0.5 * cos(8 * pi * (t - 0.29)), a)     # four flaps; up at the top of each jump (t = 0.29, 0.67)
    P.turn("torso", roll=D(5) * a * sin(4 * pi * t))
    P.turn("head", pitch=D(-8) * a, roll=D(-4) * a * sin(4 * pi * t))
    brows(P, up=0.9 * a)
    gape(P, D(26) * a * (0.35 + 0.65 * air))
    P.turn("tuft", pitch=D(-14) * a * (air - 0.4), roll=D(12) * a * sin(8 * pi * t))
    P.turn("tail_1", yaw=D(16) * a * sin(8 * pi * t), pitch=D(-12) * a * air)
    P.mv("eggshell_cap", 0, 0, 0.9 * bump((t - 0.33) / 0.2) + 1.3 * bump((t - 0.71) / 0.2))   # the cap lags each jump


def _react_positive(t, P):
    # crouch, one happy hop (the shared clip's) with the wings flung out and up, a cheep, land, settle
    if t < 0.18:
        h, tuck = -0.9 * ease(t / 0.18), 0.0
    elif t < 0.6:
        k = (t - 0.18) / 0.42
        h, tuck = -0.9 * (1 - k) + 2.2 * sin(pi * k), sin(pi * k)
    elif t < 0.84:
        h, tuck = -0.6 * bump((t - 0.6) / 0.24), 0.0
    else:
        h, tuck = 0.0, 0.0
    hop_legs(P, h, tuck)
    a = ease((t - 0.12) / 0.18) * (1 - ease((t - 0.58) / 0.3))
    wing_mix(P, 1.0 - 0.45 * bump((t - 0.40) / 0.2), a)       # up, one small beat at the top, up again
    P.turn("head", pitch=D(-6) * a)
    brows(P, up=0.6 * a)
    gape(P, D(24) * bump((t - 0.22) / 0.3))
    P.turn("tuft", pitch=D(12) * bump((t - 0.2) / 0.3) - D(10) * bump((t - 0.6) / 0.24))
    P.turn("tail_1", yaw=D(14) * a * sin(6 * pi * t))
    P.mv("eggshell_cap", 0, 0, 0.8 * bump((t - 0.42) / 0.26))


# ------------------------------------------------------------- the beak talks
# Owner decision FR-13 (plan, "Family-ready pass"): the siblings show no screen
# mouth; the chick's beak is its mouth. The clips below give the beak the
# speaking and reaction movements, and replace the shared clips of the same
# names (FR-10b, FR-13). Each keeps the shared clip's length and loop flag, and
# its hips, legs and arms unless said otherwise.
BEAK_LIFT = 0.22                # the upper beak rises by this share of the jaw's opening


def gape(P, angle):
    """Open the beak by `angle` (radians): the jaw drops, the upper beak lifts a
    little, so the gape shows from the front as well as from the side. `jaw` is
    a child of `beak`, so it is turned by the lift as well as the opening."""
    P.turn("beak", pitch=-BEAK_LIFT * angle)
    P.turn("jaw", pitch=(1 + BEAK_LIFT) * angle)


# speak: three phrases of 5, 3 and 3 syllables with rests between, the last
# rest closing the loop. (start, length, openness), start and length in
# fractions of the 2.5 s clip: 0.05 is 3 frames at 24 fps, the shortest that
# still shows open and shut. STRESS marks the syllables the head and brows hit.
SYLLABLES = (
    (0.030, 0.070, 0.80), (0.100, 0.050, 0.50), (0.150, 0.100, 1.00), (0.250, 0.050, 0.55), (0.300, 0.085, 0.85),
    (0.470, 0.060, 0.60), (0.530, 0.110, 1.00), (0.640, 0.055, 0.45),
    (0.760, 0.050, 0.60), (0.810, 0.050, 0.50), (0.860, 0.100, 0.90),
)
PHRASES = ((0.030, 0.385), (0.470, 0.695), (0.760, 0.960))    # (start, end) of each phrase
STRESS = ((0.200, 0.16), (0.585, 0.18), (0.910, 0.16))        # (centre, width) of each stressed syllable
SPEAK_OPEN = 22.0               # degrees of gape on the loudest syllable
ARM_TALK = ((0.20, 0.75, -0.62), (0.70, 0.62, -0.05), (0.65, 0.50, 0.45))   # a wing held out, palm up: "you see?"


def _speak(t, P):
    # talking: the shared "offer" (lean in, chest forward, a bob) under a chattering beak;
    # the head and brows hit one syllable in each phrase and a wing gestures with it
    w = 2 * pi * t
    beat = (1 - cos(2 * w)) / 2
    talk = max(a * bump((t - s) / n) for s, n, a in SYLLABLES)
    ajar = max(ease((t - s) / 0.03) * (1 - ease((t - e + 0.03) / 0.03)) for s, e in PHRASES)   # never quite shut mid-phrase
    hit = [bump((t - c) / n + 0.5) for c, n in STRESS]
    stress = max(hit)
    stand(P, drop=0.25 * beat, front=0.6)
    P.turn("torso", pitch=D(6) + D(1.5) * beat, yaw=D(2.5) * sin(w))
    P.turn("head", pitch=D(-5) + D(2) * sin(2 * w) + D(4) * stress, roll=D(2.5) * sin(w), yaw=D(4) * (hit[0] - hit[1]))
    brows(P, up=0.3 + 0.15 * beat + 0.4 * stress)
    gape(P, D(SPEAK_OPEN) * max(talk, 0.16 * ajar))
    # phrase 1: the left wing; phrase 2: the right; phrase 3: both
    for side, k in (("L", max(hit[0], hit[2])), ("R", max(hit[1], hit[2]))):
        sway = 0.04 * sin(2 * w + (0 if side == "L" else pi))
        for i, bone in enumerate(("arm_upper", "arm_lower", "hand")):
            d = lerp3(ARM_READY[i], ARM_TALK[i], 0.1 + 0.9 * ease(k))
            P.aim(f"{bone}_{side}", (d[0], (1 if side == "L" else -1) * d[1], d[2] + sway))
    P.turn("tuft", pitch=D(-5) * talk + D(8) * stress, roll=D(5) * sin(2 * w))
    P.turn("tail_1", yaw=D(8) * sin(2 * w), pitch=D(-5) * stress)


def _react_surprise(t, P):
    # pop and freeze (the shared clip's start and hop): the beak drops open, the cap jumps off the head,
    # the tuft stands on end, wings straight out
    a = out3(t / 0.3) * (1 - ease((t - 0.72) / 0.28))
    hop = bump(t / 0.55)
    hop_legs(P, 0.9 * hop, hop)
    P.turn("torso", pitch=D(-5) * a)
    P.turn("head", pitch=D(-7) * a)
    wing_mix(P, 0.3, a)
    brows(P, up=0.9 * a)
    gape(P, D(30) * a)
    P.mv("eggshell_cap", 0, 0, 3.0 * a)
    P.turn("tuft", pitch=D(-10) * a, roll=D(9) * a * sin(6 * pi * t))
    P.turn("tail_1", pitch=D(-22) * a)


def _react_concern(t, P):
    # shrink back, wings to the beak, brows worried (the shared clip's); the beak hangs a little open and
    # quivers, tuft and tail droop, the cap sinks over the brow; returns to rest
    c = ease(t / 0.22) * (1 - ease((t - 0.72) / 0.26))
    stand(P, drop=0.8 * c, front=-0.4 * c)
    P.turn("torso", pitch=D(-5) * c)
    P.turn("head", pitch=D(7) * c, roll=D(6) * c)
    brows(P, up=0.35 * c, worry=D(16) * c)
    for side in ("L", "R"):
        arm(P, side, (0.45, 0.35, -0.8), (0.75, -0.4, 0.55), blend=c)
    gape(P, D(9) * c + D(5) * c * sin(10 * pi * t))            # five quivers in 1.2 s
    P.turn("tuft", pitch=D(48) * c, roll=D(14) * c)
    P.turn("tail_1", pitch=D(26) * c)
    P.mv("eggshell_cap", 0, 0, -0.7 * c)


def _change_of_mind(t, P):
    # the shared clip's stillness, tilt and pop; the beak is shut tight while it thinks ("hm"),
    # then one cheep as the new face comes round; the tuft tips over with the thought and flicks back
    tilt = ease(t / 0.22) * (1 - ease((t - 0.6) / 0.18))
    pop = bump((t - 0.72) / 0.28)
    hop_legs(P, 0.7 * pop - 0.25 * tilt, pop)
    P.turn("head", pitch=D(-9) * tilt - D(4) * pop, yaw=D(14) * tilt, roll=D(6) * tilt)
    P.turn("torso", pitch=D(-2) * tilt + D(3) * pop)
    brows(P, up=0.5 * tilt + 0.6 * pop)
    arm(P, "L", (0.3, 0.4, -0.86), (0.7, -0.1, 0.35), blend=tilt)     # free wing toward the beak
    gape(P, D(5) * bump((t - 0.18) / 0.2) + D(26) * pop)
    P.turn("tuft", roll=D(-20) * tilt + D(14) * pop, pitch=D(-12) * pop)
    P.turn("tail_1", yaw=D(-12) * tilt, pitch=D(-14) * pop)
    P.mv("eggshell_cap", 0, 0, 0.9 * pop)


WING_BACK = ((-0.30, 0.90, -0.25), (-0.55, 0.80, 0.05), (-0.65, 0.70, 0.25))   # swept back, for the run


def _scramble_run(t, P):
    # flat out (the shared clip's body and legs); the wings do not pump: they are held out and back and
    # flap for balance, the beak is open, the tuft streams back and the cap bounces
    w = 2 * pi * t
    P.mv("hips", 0.6, 0, 0.2 + 0.7 * (1 - cos(2 * w)) / 2)
    P.turn("torso", pitch=D(27) + D(3) * sin(2 * w), roll=D(3) * sin(w))
    P.turn("head", pitch=D(-21) + D(2) * sin(2 * w + 0.6))
    for side in ("L", "R"):                                    # clips_shared._gait(P, w, 0.95, 22, 0.8, ...): the legs
        ph = w + (0 if side == "L" else pi)
        up = Vector((0.95 * sin(ph), 0, -1)).normalized()
        P.aim(f"leg_upper_{side}", up)
        P.aim(f"leg_lower_{side}", up + Vector((-0.25 - 0.8 * (1 + cos(ph)) / 2, 0, 0)))
        P.aim(f"foot_{side}", Quaternion(Y, D(22) * (1 + cos(ph)) / 2) @ P.FOOT_DIR)
    flap = (1 - cos(2 * w)) / 2                                # two beats a stride, both wings together
    for side in ("L", "R"):
        arm(P, side, *(lerp3(WING_BACK[i], WING_OUT[i], 0.75 * flap) for i in range(3)))
    brows(P, up=0.4)
    gape(P, D(15) + D(6) * sin(2 * w))
    P.turn("tuft", pitch=D(-30) + D(8) * sin(2 * w + 1.0), roll=D(8) * sin(w))
    P.turn("tail_1", pitch=D(-16), yaw=D(14) * sin(2 * w))
    P.mv("eggshell_cap", 0, 0, 0.5 * (1 - cos(2 * w - 0.9)) / 2)


SIG = {"channel": "signature"}
EGG = "enter-drop"              # the name the manifest gives the egg pose: enter-drop's first frame

# name, seconds, loop, pose function, extras for the sidecar (see clips_shared.SHARED)
CLIPS = [
    ("eager-idle", 3.0, True,  _eager_idle, SIG),
    ("celebrate",      1.6, False, _celebrate,      SIG),
    ("react-positive", 1.0, False, _react_positive, SIG),
    ("speak",          2.5, True,  _speak,          SIG),
    ("react-surprise", 0.30, False, _react_surprise, SIG),
    ("react-concern",  1.2, False, _react_concern,  SIG),
    ("change-of-mind", 0.70, False, _change_of_mind, SIG),
    ("scramble-run",   0.48, True,  _scramble_run,  SIG),
    # travel (contract key; task A4, plan "Family-ready pass"): GLB units the
    # runtime carries the character per play; the egg falls the whole loop.
    ("enter-drop", 0.5, True,  _enter_drop, dict(SIG, shows=["eggshell_lower_mesh"], travel={"forward": 0.0, "up": -5.0, "window": [0.0, 1.0]})),
    ("egg-wobble", 0.8, False, _egg_wobble, dict(SIG, shows=["eggshell_lower_mesh"], **{"from": EGG, "to": EGG})),
    ("hatch",      1.0, False, _hatch,      dict(SIG, shows=["eggshell_lower_mesh"], **{"from": EGG, "to": "rest"})),
]

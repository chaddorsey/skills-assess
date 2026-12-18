"""The owl's own clips. Loaded by build_character.py because
assets/family/owl/spec.json says `"clips": "clips_owl.py"`; it defines CLIPS,
rows shaped like clips_shared.SHARED: (name, seconds, loop, fn, extras).

The owl is the family member that asks (apps/activity/src/features/owl.ts). It
flies down, lands on a branch nobody draws, and a question card hangs from its
talons. THE REST POSE IS THE PERCHED POSE: the ground line is the branch, so
every clip that ends "at rest" ends perched, and the stage's `enter(px, py)`
lands the talons on the perch point.

    eager-idle   REPLACES the shared clip (same loop flag and length). An owl
                 does not bounce on its toes: it sits still, then moves its
                 head all at once. A tilt, a glance, a ruffle, a shift of weight.
    enter-swoop  flight: slow full wing beats, legs hanging, tufts swept back.
                 A loop; the runtime moves the character along its path
                 (FamilyCharacter.enter, the contract key `travel`). Frame 0 is
                 "the flight pose": wings at the top of the stroke.
    perch-land   from the flight pose to rest: the brake (wings flared and
                 cupped, legs swung forward), the grab, a squash, two balance
                 flaps dying away, the fold. The follow-up of enter-swoop.
    take-off     from rest to the flight pose: a crouch, the wings up, one
                 down-stroke that lifts it off the branch.
    ask-tilt     the owl's question mark: the head tips well over to one side,
                 brows up, holds, comes back. Starts and ends at rest.
    hoot-nod     two nods with a shrug of the wings: "thank you, got it".
                 Starts and ends at rest.

All six are `signature` clips: shared bones (never eyes, sockets, mouth, card,
root, tele_*) plus the owl's add-on bones tuft_L, tuft_R (children of head) and
tail_1 (child of torso).

Wings pass BELOW the head. The skull is 44 au wide and starts just above the
shoulders, so (as the chick's FR-3 found) an arm raised in a V lies inside it.
WING_TOP is the highest stroke whose tip clears the skull's side: about 22
degrees above level, swept a little back.

Directions are (front, out, up) for the LEFT side, mirrored for the right, in
armature space. The lean of flight is carried by the torso, never the hips, so
that the legs' aimed poses and the planted (IK) poses agree where a clip hands
from one to the other (perch-land's grab, take-off's leap).
"""
import math
from mathutils import Vector

from lib import D, brows, bump, clamp, ease, out3, plant, stand

sin, cos, pi = math.sin, math.cos, math.pi

ARM_REST = ((0.0, 0.46947, -0.88295),) * 3
WING_TOP = ((-0.10, 0.93, 0.36), (-0.14, 0.88, 0.45), (-0.12, 0.82, 0.56))     # top of the stroke; clears the skull
WING_LOW = ((0.16, 0.86, -0.48), (0.24, 0.76, -0.60), (0.30, 0.66, -0.69))      # bottom of the stroke, cupped
WING_FLARE = ((0.10, 0.97, 0.22), (0.30, 0.88, 0.36), (0.42, 0.76, 0.50))       # the brake: spread wide, cupped forward
WING_HALF = ((0.0, 0.80, -0.60), (0.05, 0.86, -0.50), (0.05, 0.90, -0.43))      # half open: balance, the shrug
LEG_REST = ((0.0, 0.0, -1.0), (0.0, 0.0, -1.0), (0.96593, 0.0, -0.25882))
LEG_HANG = ((0.22, 0.05, -0.97), (-0.28, 0.0, -0.96), (0.78, 0.0, -0.62))       # trailing in flight, toes down
LEG_REACH = ((0.66, 0.12, -0.74), (0.30, 0.0, -0.95), (0.94, 0.0, 0.34))        # swung forward to grab, toes up

FLY_LIFT = 3.0                  # au the body rides above the perch line in the flight pose
FLY_BOB = 1.3                   # au the body rises and sinks with each wing beat
FLY_LEAN = D(-10)               # the torso leans back in flight (pitch + = tip to the front)
FLY_HEAD = D(10)                # and the head tips forward, to keep looking out
# The flight pose: enter-swoop's frame 0, which perch-land starts on and take-off ends on.
BOB0 = FLY_BOB * sin(-0.6 * pi)
TORSO0 = FLY_LEAN + D(2.5) * sin(-0.5 * pi)
HEAD0 = FLY_HEAD - D(2.5) * sin(-0.5 * pi)
TAIL0 = D(10) + D(6) * sin(-0.3 * pi)
SWAY0 = 0.10 * sin(-0.9 * pi)


def lerp(a, b, k):
    return a + (b - a) * clamp(k)


def lerp3(a, b, k):
    k = clamp(k)
    return tuple(a[i] + (b[i] - a[i]) * k for i in range(3))


def mix(a, b, k):
    """Two three-bone poses mixed, bone by bone."""
    return tuple(lerp3(a[i], b[i], k) for i in range(3))


def pulse(t, a, b, ramp=0.05):
    """0 before a, 1 between a and b, 0 after b; `ramp` of t to get there and back."""
    return ease((t - a) / ramp) * (1 - ease((t - b) / ramp))


def limbs(P, bones, pose, side=None):
    for sd, s in (("L", 1), ("R", -1)):
        if side and sd != side:
            continue
        for i, bone in enumerate(bones):
            d = pose[i]
            P.aim(f"{bone}_{sd}", Vector((d[0], s * d[1], d[2])))


def wings(P, pose, side=None):
    limbs(P, ("arm_upper", "arm_lower", "hand"), pose, side)


def legs(P, pose):
    limbs(P, ("leg_upper", "leg_lower", "foot"), pose)


def beat(t):
    """The wing stroke at phase t (one beat per unit): each bone's pose lags the
    one above it, so the stroke runs out along the wing. t = 0 is the top."""
    return tuple(lerp3(WING_LOW[i], WING_TOP[i], 0.5 + 0.5 * cos(2 * pi * (t - 0.07 * i))) for i in range(3))


def hang(sway):
    """LEG_HANG with the thigh and shin swung `sway` to the front."""
    return tuple((d[0] + (sway if i < 2 else 0.0), d[1], d[2]) for i, d in enumerate(LEG_HANG))


def tufts(P, pitch=0.0, roll=0.0, spread=0.0):
    """Both ear tufts: pitch + = tipped to the front; roll + = both lean to the
    character's left; spread + = each leans outward."""
    P.turn("tuft_L", pitch=pitch, roll=roll - spread)
    P.turn("tuft_R", pitch=pitch, roll=roll + spread)


# ------------------------------------------------------------------- flight
def _enter_swoop(t, P):
    w = 2 * pi * t
    P.mv("hips", 0, 0, FLY_LIFT + FLY_BOB * sin(w - 0.6 * pi))     # the body rises after each down-stroke
    P.turn("torso", pitch=FLY_LEAN + D(2.5) * sin(w - 0.5 * pi))
    P.turn("head", pitch=FLY_HEAD - D(2.5) * sin(w - 0.5 * pi))
    wings(P, beat(t))
    legs(P, hang(0.10 * sin(w - 0.9 * pi)))                          # the legs trail and swing a little
    tufts(P, pitch=D(-16) + D(5) * sin(2 * w), spread=D(4))
    P.turn("tail_1", pitch=D(10) + D(6) * sin(w - 0.3 * pi))


def _perch_land(t, P):
    # 0.00-0.40 the brake: wings flare and cup, legs swing forward, the body sinks to the perch
    # 0.40      the grab
    # 0.40-1.00 squash, the torso rocks forward and back, two balance flaps dying away, the fold
    C = 0.40
    if t < C:
        k = t / C
        P.mv("hips", 0, 0, (FLY_LIFT + BOB0) * (1 - ease(k)))
        P.turn("torso", pitch=lerp(TORSO0, D(-17), ease(k)))
        P.turn("head", pitch=lerp(HEAD0, D(15), ease(k)))
        wings(P, mix(beat(0.0), WING_FLARE, out3(t / 0.14)))
        reach = sin(pi * k) ** 0.8 if k < 1 else 0.0
        legs(P, mix(mix(hang(SWAY0), LEG_REST, ease(k)), LEG_REACH, reach * (1 - ease((k - 0.7) / 0.3))))
        tufts(P, pitch=lerp(D(-16), D(-24), k), spread=D(4) + D(6) * k)
        P.turn("tail_1", pitch=lerp(TAIL0, D(30), ease(k)))        # the tail swings under: part of the brake
        brows(P, up=0.8 * ease(k / 0.5))
        return
    k = (t - C) / (1 - C)
    hit = bump(k / 0.42)
    stand(P, drop=2.6 * hit)
    rock = D(-17) * (1 - out3(k / 0.22)) + D(9) * sin(pi * clamp(k / 0.6)) * (1 - 0.5 * k)
    P.turn("torso", pitch=rock)
    P.turn("head", pitch=D(15) * (1 - out3(k / 0.25)) - 0.6 * D(9) * sin(pi * clamp(k / 0.6)) * (1 - 0.5 * k))
    flap = 0.5 - 0.5 * cos(4 * pi * clamp(k / 0.6))                 # two balance flaps
    open_ = mix(mix(WING_FLARE, WING_HALF, ease(k / 0.5)), WING_LOW, 0.6 * flap * (1 - k))
    wings(P, mix(open_, ARM_REST, ease((k - 0.5) / 0.45)))
    settle = 1 - ease(k / 0.8)
    tufts(P, pitch=D(-24) * (1 - out3(k / 0.15)) + D(14) * hit * settle, spread=D(10) * settle)
    P.turn("tail_1", pitch=D(30) * (1 - ease(k / 0.35)) - D(10) * hit * settle, yaw=D(8) * sin(6 * pi * k) * settle)
    brows(P, up=0.8 * (1 - ease(k / 0.6)))


def _take_off(t, P):
    # 0.00-0.40 a crouch, the wings swept up to the top of the stroke
    # 0.25-0.55 the down-stroke; at 0.40 the talons let go
    # 0.40-1.00 up into the flight pose (enter-swoop's frame 0)
    L = 0.40
    if t < L:
        stand(P, drop=2.6 * bump(t / L))
        P.turn("torso", pitch=D(8) * bump(t / L))
        P.turn("head", pitch=D(-6) * bump(t / L))
    else:
        k = (t - L) / (1 - L)
        P.mv("hips", 0, 0, (FLY_LIFT + BOB0) * out3(k))
        legs(P, mix(LEG_REST, hang(SWAY0), ease(k / 0.6)))
        P.turn("torso", pitch=TORSO0 * ease(k / 0.8))
        P.turn("head", pitch=HEAD0 * ease(k / 0.8))
    if t < 0.25:
        wings(P, mix(ARM_REST, WING_TOP, ease(t / 0.25)))
    elif t < 0.55:
        wings(P, mix(WING_TOP, WING_LOW, ease((t - 0.25) / 0.30)))
    else:
        wings(P, mix(WING_LOW, beat(0.0), ease((t - 0.55) / 0.45)))
    air = ease((t - L) / 0.3)
    tufts(P, pitch=D(10) * bump(t / L) - D(16) * air, spread=D(4) * air)
    P.turn("tail_1", pitch=D(-12) * bump(t / L) + TAIL0 * air)
    brows(P, up=0.6 * bump(t / 0.5))


# ------------------------------------------------------------------ perched
def _eager_idle(t, P):
    # perched and watchful. Still, then all at once:
    # 0.14-0.42 the head tips to its left; 0.56-0.76 a glance to its right; 0.84-0.94 a ruffle of the wings
    w = 2 * pi * t
    tilt = pulse(t, 0.14, 0.42)
    glance = pulse(t, 0.56, 0.76, 0.04)
    ruffle = bump((t - 0.84) / 0.10)
    sway = 0.5 * sin(w)                                             # weight from talon to talon
    P.mv("hips", 0, sway, -0.3 * (1 - cos(2 * w)) / 2)
    for side in ("L", "R"):
        plant(P, side, (0, sway, -0.3 * (1 - cos(2 * w)) / 2))
    P.turn("torso", pitch=D(1.2) * sin(2 * w), roll=D(-1.5) * sin(w))
    P.turn("head", roll=D(17) * tilt - D(3) * glance, yaw=D(4) * tilt - D(15) * glance, pitch=D(2) * tilt)
    brows(P, up=0.5 * tilt + 0.3 * glance)
    kick = bump((t - 0.14) / 0.08) + bump((t - 0.42) / 0.08) + bump((t - 0.56) / 0.07) + bump((t - 0.76) / 0.07)
    tufts(P, pitch=D(-5) * kick + D(8) * ruffle, roll=D(-6) * tilt, spread=D(3) * tilt + D(8) * ruffle)
    wings(P, mix(ARM_REST, WING_HALF, 0.22 * ruffle + 0.03 * (1 - cos(2 * w)) / 2))
    P.turn("tail_1", yaw=D(5) * sin(w), pitch=D(4) * ruffle)


def _ask_tilt(t, P):
    # in by 0.18, held to 0.72, back by 0.95
    k = pulse(t, 0.04, 0.76, 0.16)
    over = bump((t - 0.06) / 0.22)                                  # a little past, then back to the hold
    P.turn("head", roll=D(27) * k + D(5) * over, yaw=D(6) * k, pitch=D(3) * k)
    P.turn("torso", pitch=D(5) * k, roll=D(-3) * k)
    stand(P, drop=0.5 * k, front=0.4 * k)
    brows(P, up=0.9 * k)
    P.turn("tuft_L", pitch=D(-6) * over, roll=D(-14) * k)           # the lower tuft folds, the upper one perks
    P.turn("tuft_R", pitch=D(-6) * over, roll=D(8) * k)
    wings(P, mix(ARM_REST, WING_HALF, 0.28 * k), side="R")          # the wing on the high side lifts a little
    P.turn("tail_1", yaw=D(-8) * k)


def _hoot_nod(t, P):
    nod = bump(t / 0.42) + 0.8 * bump((t - 0.42) / 0.42)
    lag = bump((t - 0.06) / 0.42) + 0.8 * bump((t - 0.48) / 0.42)
    stand(P, drop=1.0 * nod)
    P.turn("head", pitch=D(16) * nod)
    P.turn("torso", pitch=D(5) * nod)
    brows(P, up=0.7 * bump(t / 0.9))
    tufts(P, pitch=D(-14) * nod + D(18) * lag * (1 - ease(t / 0.95)), spread=D(5) * bump(t / 0.9))
    wings(P, mix(ARM_REST, WING_HALF, 0.30 * bump(t / 0.9)))
    P.turn("tail_1", pitch=D(-9) * lag)


SIG = {"channel": "signature"}
FLIGHT = "enter-swoop"          # the name the manifest gives the flight pose: enter-swoop's first frame

CLIPS = [
    ("eager-idle", 3.0, True, _eager_idle, SIG),
    # travel (contract key): GLB units the runtime carries the character per
    # beat. The owl comes down on a slant; `enter` is given where it comes from.
    ("enter-swoop", 0.5, True, _enter_swoop, dict(SIG, travel={"forward": 0.0, "up": -1.6, "window": [0.0, 1.0]})),
    ("perch-land", 1.0, False, _perch_land, dict(SIG, **{"from": FLIGHT, "to": "rest"})),
    ("take-off", 0.75, False, _take_off, dict(SIG, to=FLIGHT)),
    ("ask-tilt", 1.5, False, _ask_tilt, SIG),
    ("hoot-nod", 1.0, False, _hoot_nod, SIG),
]

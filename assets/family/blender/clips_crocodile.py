"""The crocodile's own clips (plan Unit F4). Loaded by build_character.py because
assets/family/crocodile/spec.json says `"clips": "clips_crocodile.py"`; it
defines CLIPS, rows shaped like clips_shared.SHARED: (name, seconds, loop, fn, extras).

    eager-idle      REPLACES the shared clip (the only one a character may replace:
                    plan, Amendment F1-d). Same loop flag and length. The patient
                    watcher: a forward hunch, the head slowly scanning, the tail
                    curled round to the character's LEFT (so its tip shows beside
                    the left leg from the front, as the sheet draws it) with a
                    travelling sway and a twitching tip, one small eager jaw clack.
    enter-slide     the belly slide (NOTES.md "Signature entrance" 2-3): pitched
                    nearly flat, snout leading, arms swept back, legs trailing,
                    the tail whipping as a travelling wave. A loop; the runtime
                    moves the character. Frame 0 is "the slide pose".
    prone-to-stand  from the slide pose to rest (NOTES.md 4-5): the feet plant, the
                    body brakes and rocks upright past vertical, the tail overshoots
                    round to one side, the head settles last with a nod, one thump.
    tail-thump      from rest: the tail lifts, slams the ground once, the body jolts.
    jaw-clack       from rest: two snaps of the jaw, the head tossing back on each.

All five are `signature` clips: shared bones (never eyes, sockets, mouth, card,
root, tele_*) plus the crocodile's add-on bones
    jaw (child of head; positive pitch opens it),
    tail_1 (child of torso) .. tail_5, a chain, each the child of the one before.

THE TAIL RESTS STRAIGHT BACK on the centre plane: the family contract requires
unsided bones to rest on it (C-REST-5). The sheet's curl to the left is a pose,
held by eager-idle; the shared clips (which never key add-on bones) show the
tail straight back.

Rotations of the tail are set with `chain()`: each segment's rotation is
pitch (about the parent's left axis; + lifts a backward-pointing segment) THEN
yaw (about the segment's own vertical; + swings it to the character's RIGHT,
since the segment points backward), so a yaw is about the near-vertical even
when the parent is pitched.
"""
import math
from mathutils import Quaternion, Vector

from lib import D, S, X, Y, Z, arm, brows, bump, clamp, ease, out3, plant, stand

sin, cos, pi = math.sin, math.cos, math.pi

TAIL = ("tail_1", "tail_2", "tail_3", "tail_4", "tail_5")


def lerp(a, b, k):
    return a + (b - a) * clamp(k)


def lerp3(a, b, k):
    k = clamp(k)
    return tuple(a[i] + (b[i] - a[i]) * k for i in range(3))


def chain(P, pitch=(0, 0, 0, 0, 0), yaw=(0, 0, 0, 0, 0)):
    """The tail: per segment, pitch (+ lifts) and yaw (+ swings toward the
    character's left -- the sign is flipped here so callers think 'left')."""
    for bone, p, y in zip(TAIL, pitch, yaw):
        P._set(bone, Quaternion(Y, p) @ Quaternion(Z, -y))


# ------------------------------------------------------------------ eager-idle
CURL = (D(-4), D(26), D(30), D(32), D(28))       # yaw toward the left, root to tip: ~120 degrees
CURL_PITCH = (D(2), D(0), D(-2), D(6), D(34))    # the tip turned up


def _eager_idle(t, P):
    # patient but ready: hunched forward, watching, the tail curled and alive
    w = 2 * pi * t
    breathe = (1 - cos(2 * w)) / 2               # two slow breaths
    stand(P, drop=0.5 + 0.25 * breathe, front=0.4)
    P.turn("torso", pitch=D(8) + D(1.2) * sin(2 * w), roll=D(1.2) * sin(w))
    # the head scans slowly (one look each way), a small cock of the head on the turn
    look = sin(w)
    P.turn("head", pitch=D(-7) + D(1.5) * sin(2 * w + 0.7), yaw=D(11) * look, roll=D(3) * sin(2 * w))
    brows(P, up=0.25 + 0.2 * bump((t - 0.52) / 0.16))
    # one small eager clack at t ~ 0.55
    P.turn("jaw", pitch=D(16) * bump((t - 0.50) / 0.08) + D(7) * bump((t - 0.58) / 0.07))
    # hands held ready in front, fingers drumming
    for side, ph in (("L", 0.0), ("R", 1.6)):
        k = sin(6 * w + ph)
        arm(P, side, (0.25, 0.48, -0.84), (0.72, 0.3, -0.42 + 0.08 * k))
    # tail: curled left, a slow wave running down it, and the tip twitching twice
    sway = [D(5) * sin(w - 0.7 * i) for i in range(5)]
    twitch = bump((t - 0.18) / 0.06) - bump((t - 0.24) / 0.06) + bump((t - 0.80) / 0.06)
    chain(P, pitch=[CURL_PITCH[i] + (D(-14) * twitch if i == 4 else 0) for i in range(5)],
          yaw=[CURL[i] + sway[i] + (D(16) * twitch if i == 4 else 0) for i in range(5)])


# ------------------------------------------------------------------ the slide
SLIDE_PITCH = D(68)            # the body, pitched toward the ground about the hips
SLIDE_DROP = 3.3               # au the hips come down: belly just off the ground
SLIDE_HEAD = D(-52)            # the head lifted back so the face still looks ahead
SLIDE_FOOT = (-8.2, 0.0, 3.2)  # au: each ankle trailing behind the hip joint
SLIDE_TOE = D(105)             # the foot pitched so the toes trail
SLIDE_ARM = ((-0.55, 0.55, -0.62), (-0.95, 0.25, -0.05), (-0.95, 0.15, 0.2))     # swept back along the body
# The body's pitch carries the tail root up over the back (to ~15 au) and lifts
# the chain by SLIDE_PITCH; these bring it down to the ground behind, segment
# directions -60, -30, -10, 0, +15 degrees from level (measured with a probe).
SLIDE_TAIL_PITCH = (D(-98), D(27), D(9), D(-2), D(-18))


def slide_body(P, bob=0.0, roll=0.0):
    P._set("hips", Quaternion(X, roll) @ Quaternion(Y, SLIDE_PITCH))
    P.mv("hips", 0, 0, -SLIDE_DROP + bob)
    for side in ("L", "R"):
        plant(P, side, (0, 0, -SLIDE_DROP + bob), foot=SLIDE_FOOT, toe=SLIDE_TOE)


def slide_whip(t):
    # the tail's travelling wave, per segment (it compounds down the chain): two whips per loop
    return [D(13 + 3 * i) * sin(4 * pi * t - 0.95 * i) for i in range(5)]


def slide_roll(t):
    return D(4) * sin(4 * pi * t - 1.2)


def slide_head_yaw(t):
    return D(5) * sin(4 * pi * t + 0.4)


SLIDE_JAW = D(4)               # the jaw a little open on the slide (at its first frame)


def _enter_slide(t, P):
    # shooting in belly-low: a skim and a shimmy, the tail whipping as a wave
    w = 2 * pi * t
    slide_body(P, bob=0.35 * sin(2 * w) ** 2, roll=slide_roll(t))
    P.turn("torso", yaw=D(-4) * sin(2 * w))
    P.turn("head", pitch=SLIDE_HEAD + D(2) * sin(4 * w), yaw=slide_head_yaw(t))
    brows(P, up=0.5)
    P.turn("jaw", pitch=SLIDE_JAW + D(3) * sin(4 * w))
    for side, ph in (("L", 0.0), ("R", pi)):
        f = 0.08 * sin(4 * w + ph)                   # a flutter of the swept-back arms
        arm(P, side, SLIDE_ARM[0], (SLIDE_ARM[1][0], SLIDE_ARM[1][1] + f, SLIDE_ARM[1][2]), SLIDE_ARM[2])
    chain(P, pitch=SLIDE_TAIL_PITCH, yaw=slide_whip(t))


def _prone_to_stand(t, P):
    # 0.00-0.30 the feet plant and the body brakes; 0.18-0.62 it rocks up, past
    # upright (0.50) and back; the tail swings round past the body (0.25-0.70);
    # 0.62-0.86 the head settles with a nod; 0.80-0.95 the tail thumps once.
    # Frame 0 is enter-slide's frame 0 exactly; `fade` takes out what only the slide does.
    fade = 1 - ease(t / 0.25)
    plant_k = out3(t / 0.30)
    rise = ease((t - 0.12) / 0.38)
    over = D(-9) * bump((t - 0.42) / 0.30)         # the rock past upright, backward
    pitch = SLIDE_PITCH * (1 - rise) + over
    drop = SLIDE_DROP * (1 - rise) + 0.9 * bump((t - 0.45) / 0.35)
    P._set("hips", Quaternion(X, slide_roll(0) * fade) @ Quaternion(Y, pitch))
    P.mv("hips", 0, 0, -drop)
    for side in ("L", "R"):
        plant(P, side, (0, 0, -drop), foot=lerp3(SLIDE_FOOT, (0, 0, 0), plant_k), toe=SLIDE_TOE * (1 - plant_k))
    head_settle = ease((t - 0.55) / 0.35)
    nod = D(9) * bump((t - 0.66) / 0.2)
    P.turn("head", pitch=SLIDE_HEAD * (1 - ease((t - 0.10) / 0.45)) + D(6) * bump((t - 0.4) / 0.3) * (1 - head_settle) + nod,
           yaw=slide_head_yaw(0) * fade)
    P.turn("jaw", pitch=SLIDE_JAW * fade + D(12) * bump((t - 0.40) / 0.16))     # a snap as it comes upright
    brows(P, up=0.5 * (1 - ease((t - 0.6) / 0.3)) + 0.3 * bump((t - 0.66) / 0.2))
    back = 1 - ease(t / 0.35)                         # the swept-back arms come forward
    out = bump((t - 0.22) / 0.45)                     # flung a little out for balance as it rocks
    REST = (0.0, 0.46947, -0.88295)
    BAL = ((0.15, 0.85, -0.35), (0.35, 0.8, -0.1), (0.4, 0.75, 0.0))
    for side in ("L", "R"):
        arm(P, side, *[tuple(REST[j] + (SLIDE_ARM[i][j] - REST[j]) * back + (BAL[i][j] - REST[j]) * out
                             for j in range(3)) for i in range(3)])
    # tail: from flat behind, it overshoots round to the character's right, swings
    # back past centre and settles; then one thump
    swing = D(22) * bump((t - 0.22) / 0.34) - D(11) * bump((t - 0.50) / 0.28)
    lift = ease((t - 0.10) / 0.4)
    thump = D(14) * bump((t - 0.72) / 0.1) - D(8) * bump((t - 0.82) / 0.1)     # up, then down onto the ground
    pitches = [SLIDE_TAIL_PITCH[i] * (1 - lift) for i in range(5)]
    pitches[0] += thump
    whip0 = slide_whip(0)
    chain(P, pitch=pitches, yaw=[whip0[i] * fade - swing * (0.6 + 0.1 * i) for i in range(5)])


# ------------------------------------------------------------------ tail-thump
def _tail_thump(t, P):
    # wind up (the tail lifts and curls up behind), slam, a jolt through the body, settle
    up = ease(t / 0.38)
    slam = clamp((t - 0.38) / 0.08)
    hit = bump((t - 0.44) / 0.16)
    recover = ease((t - 0.55) / 0.40)
    lift = up * (1 - slam)
    press = (slam * (1 - recover))
    chain(P, pitch=[D(28) * lift - D(9) * press, D(14) * lift - D(3) * press, D(12) * lift, D(14) * lift, D(22) * lift],
          yaw=[D(4) * sin(pi * t * 2) * (1 - recover)] * 5)
    stand(P, drop=0.3 * up * (1 - slam) + 0.9 * hit)
    P.turn("torso", pitch=D(3) * up * (1 - slam) - D(3) * hit)
    P.turn("head", pitch=D(-5) * up * (1 - slam) + D(7) * hit, roll=D(3) * hit)
    brows(P, up=0.4 * up * (1 - recover) + 0.4 * hit)
    P.turn("jaw", pitch=D(10) * hit)


# ------------------------------------------------------------------ jaw-clack
def _jaw_clack(t, P):
    # two snaps: open wide with the head tossed back, clack shut with a forward nod
    o1 = ease(t / 0.2) * (1 - clamp((t - 0.22) / 0.06))
    o2 = ease((t - 0.36) / 0.14) * (1 - clamp((t - 0.52) / 0.06))
    c1, c2 = bump((t - 0.26) / 0.14), bump((t - 0.56) / 0.14)
    P.turn("jaw", pitch=D(30) * o1 + D(20) * o2)
    P.turn("head", pitch=D(-9) * o1 - D(6) * o2 + D(5) * c1 + D(4) * c2)
    P.turn("torso", pitch=D(-3) * o1 + D(2) * c1)
    stand(P, drop=0.4 * (c1 + c2))
    brows(P, up=0.6 * o1 + 0.4 * o2)
    chain(P, pitch=[0, 0, 0, D(10) * c1, D(18) * c1 + D(12) * c2])


SIG = {"channel": "signature"}
SLIDE = "enter-slide"           # the name the manifest gives the slide pose: enter-slide's first frame

# name, seconds, loop, pose function, extras for the sidecar (see clips_shared.SHARED)
CLIPS = [
    ("eager-idle",     3.0,  True,  _eager_idle,     SIG),
    # travel (contract key; task A4, plan "Family-ready pass"): GLB units the
    # runtime carries the character per play, forward along its facing,
    # during the clip-time window. A belly slide glides the whole loop.
    ("enter-slide",    0.5,  True,  _enter_slide,    dict(SIG, travel={"forward": 1.6, "up": 0.0, "window": [0.0, 1.0]})),
    ("prone-to-stand", 1.0,  False, _prone_to_stand, dict(SIG, **{"from": SLIDE, "to": "rest"})),
    ("tail-thump",     1.0,  False, _tail_thump,     SIG),
    ("jaw-clack",      0.75, False, _jaw_clack,      SIG),
]

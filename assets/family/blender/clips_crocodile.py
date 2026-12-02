"""The crocodile's own clips (plan Unit F4). Loaded by build_character.py because
assets/family/crocodile/spec.json says `"clips": "clips_crocodile.py"`; it
defines CLIPS, rows shaped like clips_shared.SHARED: (name, seconds, loop, fn, extras).

    eager-idle      REPLACES the shared clip (plan, Amendment F1-d). Same loop flag
                    and length. The patient watcher: a forward hunch, a look held
                    one way and then the other, the tail curled round to the
                    character's LEFT (so its tip shows beside the left leg from the
                    front, as the sheet draws it) with a travelling sway and a
                    twitching tip, one eager double clack of the jaw.
    point, indicate-region, react-positive, celebrate
                    REPLACE the shared clips (owner decision FR-3; family-ready
                    pass, 2026-11-30): same length, loop flag and intent, the arms
                    routed where the head leaves room. See "its own arm clips".
    enter-slide     the belly slide (NOTES.md "Signature entrance" 2-3): the body
                    flat, the snout level and leading, arms swept back, legs trailing,
                    the tail whipping as a travelling wave. A loop; the runtime
                    moves the character. Frame 0 is "the slide pose".
    prone-to-stand  from the slide pose to rest (NOTES.md 4-5): the feet plant, the
                    body brakes and rocks upright past vertical, the tail overshoots
                    round to one side, the head settles last with a nod, one thump.
    tail-thump      from rest: the tail lifts out to the left, slams the ground once, the body pops.
    jaw-clack       from rest: two snaps of the jaw, the head tossing back on each.

    speak, react-surprise, react-concern, change-of-mind, scramble-run
                    REPLACE the shared clips (owner decisions FR-10b and FR-13,
                    2026-11-30): the crocodile shows no screen mouth, so the jaw
                    is its mouth. See "the jaw is the mouth".

All fourteen are `signature` clips: shared bones (never eyes, sockets, mouth, card,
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
from clips_shared import _gait, _hop_legs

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
CURL = (D(10), D(30), D(30), D(28), D(24))       # yaw toward the left, root to tip: ~120 degrees, out past the left leg
CURL_PITCH = (D(2), D(0), D(-2), D(6), D(34))    # the tip turned up


def _eager_idle(t, P):
    # patient but ready: hunched forward, WATCHING -- a look held one way, then
    # the other (not a pendulum) -- the tail curled and alive, and once a loop
    # an eager double clack of the jaw with a bounce on the toes
    w = 2 * pi * t
    breathe = (1 - cos(2 * w)) / 2               # two slow breaths
    look = math.tanh(2.4 * sin(w)) / math.tanh(2.4)   # held left, a quick cross, held right
    c1, c2 = bump((t - 0.50) / 0.08), bump((t - 0.60) / 0.08)   # the clacks (while it looks right)
    stand(P, drop=0.5 + 0.25 * breathe + 0.6 * (bump((t - 0.53) / 0.07) + bump((t - 0.63) / 0.07)), front=0.4)
    P.turn("torso", pitch=D(8) + D(1.2) * sin(2 * w), roll=D(1.2) * sin(w), yaw=D(3) * sin(w - 0.5))
    P.turn("head", pitch=D(-7) + D(1.5) * sin(2 * w + 0.7) - D(4) * (c1 + c2), yaw=D(12) * look, roll=D(3.5) * look)
    brows(P, up=0.25 + 0.3 * bump((t - 0.48) / 0.22))
    watch = ease((t - 0.08) / 0.10) * (1 - ease((t - 0.34) / 0.10))   # the mouth hangs a little open while it watches to its left (FR-13)
    P.turn("jaw", pitch=D(16) * c1 + D(13) * c2 + D(4) * watch)
    # hands held ready in front, fingers drumming
    for side, ph in (("L", 0.0), ("R", 1.6)):
        k = sin(6 * w + ph)
        arm(P, side, (0.25, 0.48, -0.84), (0.72, 0.3, -0.42 + 0.08 * k))
    # tail: curled left, a slow wave running down it, and the tip twitching
    sway = [D(5) * sin(w - 0.7 * i) for i in range(5)]
    twitch = bump((t - 0.18) / 0.06) - bump((t - 0.24) / 0.06) + bump((t - 0.52) / 0.06) + bump((t - 0.62) / 0.06) + bump((t - 0.84) / 0.06)
    chain(P, pitch=[CURL_PITCH[i] + (D(-14) * twitch if i == 4 else 0) for i in range(5)],
          yaw=[CURL[i] + sway[i] + (D(16) * twitch if i == 4 else D(5) * twitch if i == 3 else 0) for i in range(5)])


# ------------------------------------------------------------------ the slide
# A belly slide the way a crocodile does it: the body flat, belly a hair off the
# ground, and the head lifted all the way back so the SNOUT is level and leads,
# chin skimming the ground. (Before the family-ready pass the body was at 68
# degrees and the head lifted only 52: the snout pointed 16 degrees into the
# ground -- with the lowered snout it went through it -- and the picture was a
# head rolling along. A head lifted less cannot work: the snout tip is 33 au in
# front of the neck, so any forward pitch of the head buries it.)
SLIDE_PITCH = D(80)            # the body, pitched toward the ground about the hips
SLIDE_DROP = 2.4               # au the hips come down: belly just off the ground
SLIDE_HEAD = D(-81)            # the head lifted back: snout level, the jaw's tip about 2 au up
SLIDE_FOOT = (-7.6, 0.0, 4.6)  # au: each ankle trailing behind the hip joint
SLIDE_KICK = 1.0               # au: the trailing feet flutter up and down, alternately
SLIDE_TOE = D(105)             # the foot pitched so the toes trail
SLIDE_ARM = ((-0.60, 0.78, -0.30), (-0.88, 0.50, -0.10), (-0.90, 0.40, 0.05))     # swept back like fins, low and wide (the shoulders themselves are under the tipped-back head)
# The tail. The body's pitch stands the tail root on top of the back and lifts
# every segment by SLIDE_PITCH. Rest directions of the five segments, degrees
# below level (from the spec's tail bones): 30, 27.5, 17.6, 4.3, -28.5. Wanted,
# degrees above level, root to tip: it streams back off the top of the back, rising to a kicked-up tip, clear of the legs.
_TAIL_REST = (30.0, 27.5, 17.6, 4.3, -28.5)
_TAIL_WANT = (-8.0, 8.0, 20.0, 30.0, 46.0)
_cum = [w - (math.degrees(SLIDE_PITCH) - r) for w, r in zip(_TAIL_WANT, _TAIL_REST)]
SLIDE_TAIL_PITCH = tuple(D(c - (_cum[i - 1] if i else 0.0)) for i, c in enumerate(_cum))


def slide_kick(t):
    k = SLIDE_KICK * sin(4 * pi * t)
    return {"L": k, "R": -k}


def slide_body(P, bob=0.0, roll=0.0, kick=None):
    P._set("hips", Quaternion(X, roll) @ Quaternion(Y, SLIDE_PITCH))
    P.mv("hips", 0, 0, -SLIDE_DROP + bob)
    for side in ("L", "R"):
        f = (SLIDE_FOOT[0], SLIDE_FOOT[1], SLIDE_FOOT[2] + (kick[side] if kick else 0.0))
        plant(P, side, (0, 0, -SLIDE_DROP + bob), foot=f, toe=SLIDE_TOE)


def slide_whip(t):
    # the tail's travelling wave, per segment (it compounds down the chain): two whips per loop
    return [D(14 + 4 * i) * sin(4 * pi * t - 0.95 * i) for i in range(5)]


def slide_roll(t):
    return D(4) * sin(4 * pi * t - 1.2)


def slide_head_yaw(t):
    return D(4) * sin(4 * pi * t + 0.4)


SLIDE_JAW = D(3)               # the jaw a little open on the slide (at its first frame)


def _enter_slide(t, P):
    # shooting in on its belly: snout level and leading, a skim and a shimmy,
    # fins of arms swept back, feet fluttering, the tail whipping as a wave
    w = 2 * pi * t
    slide_body(P, bob=0.3 * sin(2 * w) ** 2, roll=slide_roll(t), kick=slide_kick(t))
    P.turn("torso", yaw=D(-4) * sin(2 * w))
    P.turn("head", pitch=SLIDE_HEAD - D(2.5) * sin(2 * w) ** 2, yaw=slide_head_yaw(t), roll=-slide_roll(t))
    brows(P, up=0.5)
    P.turn("jaw", pitch=SLIDE_JAW * (1 + sin(4 * w)) / 1.0)
    for side, ph in (("L", 0.0), ("R", pi)):
        f = 0.10 * sin(4 * w + ph)                   # a flutter of the swept-back arms
        arm(P, side, SLIDE_ARM[0], (SLIDE_ARM[1][0], SLIDE_ARM[1][1] + f, SLIDE_ARM[1][2] + f), SLIDE_ARM[2])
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
        f0 = (SLIDE_FOOT[0], SLIDE_FOOT[1], SLIDE_FOOT[2] + slide_kick(0)[side])
        plant(P, side, (0, 0, -drop), foot=lerp3(f0, (0, 0, 0), plant_k), toe=SLIDE_TOE * (1 - plant_k))
    head_settle = ease((t - 0.55) / 0.35)
    nod = D(9) * bump((t - 0.66) / 0.2)
    P.turn("head", pitch=SLIDE_HEAD * (1 - ease((t - 0.10) / 0.45)) + D(6) * bump((t - 0.4) / 0.3) * (1 - head_settle) + nod,
           yaw=slide_head_yaw(0) * fade, roll=-slide_roll(0) * fade)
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
THUMP_YAW = (D(34), D(26), D(18), D(12), D(8))    # the wind-up swings the tail out to the LEFT, where the front can see it
THUMP_LIFT = (D(26), D(12), D(10), D(12), D(20))


def _tail_thump(t, P):
    # 0.00-0.34 wind-up: the tail lifts and swings out to the left, the body leans
    # away and the head turns to look at it; 0.34-0.40 held; 0.40-0.47 the slam;
    # 0.47 the jolt: the whole body pops off the ground, the jaw clacks from the
    # shock; 0.62-0.80 landing squash; settled by 0.95. (Before, the tail went up
    # and down on the centre line, behind the body: nothing to see from the front.)
    up = ease(t / 0.34)
    slam = clamp((t - 0.40) / 0.07) ** 2
    recover = ease((t - 0.60) / 0.35)
    lift = up * (1 - slam)
    press = slam * (1 - ease((t - 0.47) / 0.12))
    rebound = bump((t - 0.50) / 0.2) * 0.25
    out = up * (1 - recover)                          # how far it is swung to the side
    chain(P, pitch=[THUMP_LIFT[i] * (lift + rebound) - (D(8), D(3), 0, 0, D(6))[i] * press for i in range(5)],
          yaw=[THUMP_YAW[i] * out for i in range(5)])
    pop = bump((t - 0.46) / 0.16)                     # off the ground
    land = bump((t - 0.62) / 0.2)
    _hop_legs(P, 0.9 * pop - 0.35 * lift - 0.8 * land, 0.4 * pop)
    P.turn("torso", pitch=D(4) * lift - D(4) * pop + D(3) * land, roll=D(-4) * out * (1 - pop), yaw=D(5) * lift)
    P.turn("head", pitch=D(-4) * lift - D(6) * pop + D(6) * land, yaw=D(14) * out * (1 - 0.6 * slam), roll=D(4) * pop)
    brows(P, up=0.4 * up * (1 - recover) + 0.5 * pop)
    P.turn("jaw", pitch=D(14) * bump((t - 0.46) / 0.12))
    for side in ("L", "R"):                           # the arms fly out a little with the jolt
        arm(P, side, (0.0, 0.47 + 0.3 * pop, -0.88 + 0.25 * pop), blend=clamp(pop * 2))


# ------------------------------------------------------------------ jaw-clack
def _jaw_clack(t, P):
    # clack-clack: a small dip first, then two wide snaps -- the head tossed back
    # as the jaw drops (the mouth opens both ways), shut in one frame with a nod
    # and a bounce of the body. 0.75 s: open 0.08-0.26, shut 0.30; open 0.38-0.54, shut 0.59.
    ant = bump(t / 0.14)
    o1 = ease((t - 0.08) / 0.18) * (1 - clamp((t - 0.26) / 0.05))
    o2 = ease((t - 0.38) / 0.16) * (1 - clamp((t - 0.54) / 0.05))
    c1, c2 = bump((t - 0.29) / 0.14), bump((t - 0.57) / 0.18)
    P.turn("jaw", pitch=D(32) * o1 + D(28) * o2)
    P.turn("head", pitch=D(3) * ant - D(10) * o1 - D(8) * o2 + D(6) * c1 + D(5) * c2)
    P.turn("torso", pitch=D(-3) * o1 - D(2) * o2 + D(2.5) * (c1 + c2))
    stand(P, drop=0.3 * ant + 0.6 * (c1 + c2))
    brows(P, up=0.6 * o1 + 0.5 * o2)
    chain(P, pitch=[0, 0, 0, D(10) * (c1 + c2), D(18) * (c1 + c2)])


# ------------------------------------------------- its own arm clips (FR-3)
# The crocodile's head is wider than its arms are long, and the snout bar and
# jowls sit right over the shoulders: the shared point / indicate-region push
# the left arm through the bar, and the shared celebrate / react-positive bury
# both arms in the head. These keep the shared clips' timing, legs and intent,
# and route the arms through the free space there is: UNDER the bar (below
# about 23 au) and OUT past its ends.
CHEER = ((-0.25, 0.86, -0.45), (-0.32, 0.86, 0.40), (-0.15, 0.50, 0.85))   # elbows out and down, fists up beside the jowls


def cheer(P, a, pump=0.0):
    for side in ("L", "R"):
        arm(P, side, CHEER[0], (CHEER[1][0], CHEER[1][1] - 0.2 * pump, CHEER[1][2] + pump),
            (CHEER[2][0], CHEER[2][1] - 0.4 * pump, CHEER[2][2]), blend=a)


def _celebrate(t, P):
    # the shared celebrate's two jumps (the second higher, with the kick), but the
    # joy is in what a crocodile has: the jaw thrown open on each jump and clacked
    # shut on each landing, the tail wagging hard, the fists pumping beside the jowls
    kick = 0.0
    if t < 0.1:
        h, tuck, air = -1.0 * ease(t / 0.1), 0.0, 0.0
    elif t < 0.48:
        k = (t - 0.1) / 0.38
        h, tuck, air = -1.0 * (1 - k) - 0.8 * k + 2.6 * sin(pi * k), sin(pi * k), sin(pi * k)
    elif t < 0.86:
        k = (t - 0.48) / 0.38
        h, tuck, air = -0.8 * (1 - k) + 3.4 * sin(pi * k), sin(pi * k), sin(pi * k)
        kick = sin(pi * k)
    else:
        h, tuck, air = -0.7 * bump((t - 0.86) / 0.14), 0.0, 0.0
    _hop_legs(P, h, tuck)
    if h > 0 and kick:
        P.aim("leg_upper_L", (0.35 * tuck + 0.5 * kick, 0.35 * kick, -1))
        P.aim("leg_upper_R", (0.35 * tuck - 0.3 * kick, -0.35 * kick, -1))
    a = ease((t - 0.05) / 0.1) * (1 - ease((t - 0.84) / 0.14))
    cheer(P, a, pump=0.16 * sin(8 * pi * t) * a)
    P.turn("torso", roll=D(5) * a * sin(4 * pi * t))
    P.turn("head", pitch=D(-9) * a - D(5) * air, roll=D(-4) * a * sin(4 * pi * t))
    P.turn("jaw", pitch=D(30) * air ** 0.7 + D(8) * bump((t - 0.88) / 0.08))
    brows(P, up=0.7 * a)
    wag = [D(10 + 3 * i) * a * sin(8 * pi * t - 0.8 * i) for i in range(5)]
    chain(P, pitch=[D(16) * a, D(6) * a, D(4) * a, D(6) * a, D(10) * a], yaw=wag)


def _react_positive(t, P):
    # the shared react-positive's one happy hop; the jaw pops open at the top, the tail flicks up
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
    cheer(P, a)
    P.turn("head", pitch=D(-8) * a)
    P.turn("jaw", pitch=D(24) * tuck ** 0.7 + D(7) * bump((t - 0.62) / 0.1))
    brows(P, up=0.6 * a)
    flick = bump((t - 0.2) / 0.5)
    chain(P, pitch=[D(18) * flick, D(8) * flick, D(6) * flick, D(8) * flick, D(14) * flick],
          yaw=[D(8) * flick * sin(4 * pi * t - 0.8 * i) for i in range(5)])


# The pointing arm goes under the bar: upper arm forward and down, forearm level,
# and the head tips up and away (left side up) to open the gap it points through.
POINT_ARM = ((0.62, 0.44, -0.65), (0.94, 0.30, 0.22), (0.90, 0.18, 0.44))
POINT_HEAD = dict(pitch=D(-10), roll=D(8))


def _point(t, P):
    # the free (left) arm snaps out toward a target; holdable (0.25 s, as the shared clip)
    e = out3(t / 0.75)
    over = 0.10 * bump((t - 0.4) / 0.6)
    P.turn("torso", pitch=D(5) * e, yaw=D(-9) * e)
    P.turn("head", yaw=D(7) * e, pitch=POINT_HEAD["pitch"] * e, roll=POINT_HEAD["roll"] * e)
    u, l, hd = POINT_ARM
    arm(P, "L", u, (l[0], l[1], l[2] + over), (hd[0], hd[1], hd[2] + over), blend=e)
    arm(P, "R", (-0.28, 0.5, -0.82), blend=e)        # counterbalance
    stand(P, drop=0.35 * e)
    brows(P, up=0.3 * e)
    P.turn("jaw", pitch=D(6) * bump(t / 0.8))        # a small "there!"
    chain(P, pitch=[D(6) * e, 0, 0, 0, D(8) * e])


def _indicate_region(t, P):
    # reach out under the bar, draw one wide circle round the area (the head
    # follows the hand round), finish open-armed; holdable (1.6 s, as the shared clip)
    e = out3(t / 0.22)
    c = clamp((t - 0.18) / 0.6)
    th = 2 * pi * ease(c)
    a = bump(c)
    sw, up = a * sin(th), a * (1 - cos(th)) / 2      # the circle: out and back, up and down
    sw = sw if sw > 0 else 0.25 * sw                 # wide to the outside only: inside is the jaw
    u, l, hd = POINT_ARM
    out = 0.3 * a                                    # the whole circle sits outside the snout
    arm(P, "L", (u[0], u[1] + 0.35 * sw + 0.5 * out, u[2] + 0.10 * up),
        (l[0], l[1] + 0.55 * sw + out, l[2] + 0.30 * up), (hd[0], hd[1] + 0.6 * sw + out, hd[2] + 0.35 * up), blend=e)
    el = ease((t - 0.5) / 0.35)
    arm(P, "R", (0.45, 0.66, -0.62), (0.85, 0.55, -0.08), (0.8, 0.6, 0.05), blend=el)
    P.turn("torso", pitch=D(6) * e, yaw=-(D(6) * e - D(4) * el))
    P.turn("head", yaw=D(5) * e + D(6) * sw, pitch=POINT_HEAD["pitch"] * e - D(5) * up,
           roll=POINT_HEAD["roll"] * e * (1 - el) + D(4) * sw)   # level again for the open arms
    stand(P, drop=0.4 * e)
    brows(P, up=0.4 * e)
    P.turn("jaw", pitch=D(9) * bump((t - 0.24) / 0.5))   # "all of thiiis": open round the circle, shut before the open arms (FR-13)
    chain(P, yaw=[D(5) * a * sin(th - 0.6 * i) for i in range(5)])


# ------------------------------------- the jaw is the mouth (FR-13, FR-10b)
# Since owner decision FR-13 the crocodile shows no screen mouth: what a mouth
# says, the JAW says (with the brows, and the tail for mood). These replace the
# shared speak, react-surprise, react-concern, change-of-mind and scramble-run:
# the shared rows' length, loop flag and intent; arms kept out of the head.

# speak: (start, length, degrees) of each syllable, t in 0..1 of the 2.5 s loop
# (60 frames). Three phrases of uneven syllables with breaths between; a stress
# in each. Nothing straddles t = 0, so the loop closes with the jaw shut.
SYLLABLES = (
    (0.035, 0.085, 10), (0.105, 0.070, 7), (0.165, 0.110, 17), (0.265, 0.075, 8), (0.325, 0.085, 11),
    (0.490, 0.075, 9), (0.550, 0.115, 18), (0.655, 0.070, 7), (0.715, 0.090, 12),
    (0.860, 0.080, 10), (0.925, 0.060, 7),
)
PHRASES = ((0.03, 0.42), (0.48, 0.81), (0.85, 0.99))    # the jaw hangs a little open inside a phrase
STRESS = (0.220, 0.607)                                  # the two strong syllables' peaks


def _speak(t, P):
    # talking: the shared "offer" (lean in, chest forward, a bob, the hands
    # turning over) with the jaw chattering in syllables, the head lifting off
    # the jaw on each one (the mouth opens both ways), a nod and the brows on
    # the stresses, the tail keeping slow time and its tip flicking at each breath
    w = 2 * pi * t
    beat = (1 - cos(2 * w)) / 2
    syl = sum(d * bump((t - a) / n) for a, n, d in SYLLABLES)                  # degrees
    ajar = sum(ease((t - a) / 0.04) * (1 - ease((t - b + 0.04) / 0.04)) for a, b in PHRASES)
    stress = sum(bump((t - c + 0.07) / 0.14) for c in STRESS)
    stand(P, drop=0.25 * beat + 0.3 * stress, front=0.6)
    P.turn("torso", pitch=D(6) + D(1.5) * beat + D(1.5) * stress, yaw=D(2.5) * sin(w))
    P.turn("head", pitch=D(-5) + D(1.5) * sin(2 * w) - D(0.28 * syl) + D(2.0) * stress,
           roll=D(3) * sin(w), yaw=D(4) * sin(w + 0.6))
    P.turn("jaw", pitch=D(syl + 2.0 * ajar))
    brows(P, up=0.3 + 0.15 * beat + 0.35 * stress)
    for side in ("L", "R"):
        k = sin(2 * w + (0 if side == "L" else pi))
        arm(P, side, (0.25, 0.5, -0.83), (0.75, 0.38, -0.38 + 0.13 * k))     # lower than the shared offer: the jaw opens onto the hands
    flick = bump((t - 0.40) / 0.08) + bump((t - 0.80) / 0.08)
    chain(P, pitch=[D(5), D(2), 0, D(2) + D(6) * flick, D(6) + D(16) * flick],
          yaw=[D(6 + i) * sin(w - 0.7 * i) for i in range(5)])


STARTLE = ((-0.15, 0.90, -0.40), (0.05, 0.97, 0.22), (0.10, 0.85, 0.50))   # arms thrown out wide past the bar ends
STIFF = (D(22), D(12), D(10), D(8), D(-6))               # the tail shot up, rigid, in a line


def _react_surprise(t, P):
    # the shared pop and freeze; the jaw DROPS (a gasp held open, shut as it lets
    # go), the head thrown back off it, the tail shot up stiff, the arms out wide
    a = out3(t / 0.3) * (1 - ease((t - 0.72) / 0.28))
    hop = bump(t / 0.55)
    _hop_legs(P, 0.9 * hop, hop)
    P.turn("torso", pitch=D(-5) * a)
    P.turn("head", pitch=D(-9) * a)
    P.turn("jaw", pitch=D(26) * a)
    arm(P, "L", *STARTLE, blend=a)
    arm(P, "R", *STARTLE, blend=a)
    brows(P, up=0.9 * a)
    chain(P, pitch=[p * a for p in STIFF])


TUCK = (D(16), D(34), D(34), D(30), D(26))               # the tail wrapped round to the left, close to the leg
WRING = ((0.22, 0.36, -0.90), (0.62, -0.36, -0.66), (0.55, -0.70, -0.40))   # the hands brought together low, under the chin


def _react_concern(t, P):
    # the shared shrink back, brows worried. The hands cannot reach the chin
    # (they go into the jaw), so they wring low in front; the jaw hangs a little
    # open and the teeth CHATTER (small, fast, even -- not speech); the tail
    # tucks round beside the left leg, its tip trembling. Returns to rest.
    c = ease(t / 0.22) * (1 - ease((t - 0.72) / 0.26))
    hold = ease((t - 0.18) / 0.08) * (1 - ease((t - 0.70) / 0.08))
    chat = hold * (1 - cos(2 * pi * 9.67 * t)) / 2      # 29 frames: 3 frames a chatter
    stand(P, drop=0.5 * c, front=-0.4 * c)
    P.turn("torso", pitch=D(-5) * c)
    P.turn("head", pitch=D(7) * c, roll=D(6) * c)
    P.turn("jaw", pitch=D(5) * c + D(6) * chat)
    brows(P, up=0.35 * c, worry=D(16) * c)
    for side, ph in (("L", 0.0), ("R", pi)):
        k = 0.06 * hold * sin(2 * pi * 4 * t + ph)       # wringing
        u, l, hd = WRING
        arm(P, side, u, (l[0], l[1], l[2] + k), (hd[0], hd[1], hd[2] + k), blend=c)
    chain(P, pitch=[D(-2) * c, 0, 0, D(4) * c, D(14) * c + D(7) * chat],
          yaw=[TUCK[i] * c + (D(6) * chat if i == 4 else 0) for i in range(5)])


def _change_of_mind(t, P):
    # the shared tilt up and to the left, then a small pop. Thinking: the jaw
    # slides ajar and to it comes the free fist, raised beside the jowl (it
    # cannot reach the chin); the tail tip curls up like a question mark.
    # Decided: the jaw CLACKS on the pop, the tail flicks.
    tilt = ease(t / 0.22) * (1 - ease((t - 0.6) / 0.18))
    pop = bump((t - 0.72) / 0.28)
    _hop_legs(P, 0.7 * pop - 0.25 * tilt, pop)
    P.turn("head", pitch=D(-9) * tilt - D(4) * pop, yaw=D(14) * tilt, roll=D(6) * tilt)
    P.turn("torso", pitch=D(-2) * tilt + D(3) * pop)
    P.turn("jaw", pitch=D(8) * tilt + D(15) * bump((t - 0.70) / 0.22))
    brows(P, up=0.5 * tilt + 0.6 * pop)
    arm(P, "L", *CHEER, blend=tilt)
    chain(P, pitch=[D(4) * tilt, D(4) * tilt, D(8) * tilt, D(16) * tilt + D(8) * pop, D(30) * tilt + D(14) * pop],
          yaw=[D(3 * i) * tilt + D(6) * pop * sin(2 * pi * t * 3 - 0.8 * i) * (i > 1) for i in range(5)])


def _scramble_run(t, P):
    # the shared flat-out run (its legs, pitch and bounce), as a crocodile runs:
    # the tail streaming out behind as the counterweight, whipping against each
    # stride; the jaw flapping open as the feet hit; the fists pumping LOW and
    # wide of the bar (the shared pump brushes the bar end and its teeth)
    w = 2 * pi * t
    P.mv("hips", 0.6, 0, 0.2 + 0.7 * (1 - cos(2 * w)) / 2)
    P.turn("torso", pitch=D(27) + D(3) * sin(2 * w), roll=D(3) * sin(w))
    P.turn("head", pitch=D(-21) + D(2) * sin(2 * w + 0.6))
    _gait(P, w, 0.95, 22, 0.8, 0.8)
    for side in ("L", "R"):
        a = -sin(w + (0 if side == "L" else pi))
        arm(P, side, (0.7 * a, 0.50, -0.75), (0.62 + 0.2 * a, 0.42, -0.50 + 0.22 * a))
    brows(P, up=0.4)
    P.turn("jaw", pitch=D(9) + D(6) * cos(2 * w))
    # the body's 27 degrees lift the tail root; the chain levels out and trails
    chain(P, pitch=[D(-6), D(4), D(8), D(8), D(6) + D(8) * sin(2 * w)],
          yaw=[D(9 + 2 * i) * sin(w + pi - 0.8 * i) for i in range(5)])


# ------------------------------------------------ the huddle (FR-16, 2026-11-30)
# Three own clips for the silent squabble before the signs: squabble-talk and
# squabble-listen (2.0 s loops) and squabble-interject (a one-shot from rest to
# rest). The stage turns the character 0.38 pi (about 68 degrees) toward the
# sibling it argues with, to either side, so they are seen in NEAR-PROFILE:
# what reads there is the long snout and the jaw under it (opening, nodding,
# sweeping in a head shake), the body's lean, the tail lifting and slapping
# (its side-to-side swing points at the camera in profile, so emphasis is in
# its PITCH), a foot tapping, and hands that come out in FRONT of the belly or
# out past the bar ends. The arms keep to the free space the arm clips above
# found: under the snout bar and wide of the jaw. The loops are cross-faded
# into each other at random offsets, so both stand on planted feet at nearly
# the same height (hips within 1 au of rest, never off the ground).
def pulse(t, c, w):
    """0 -> 1 -> 0, centred on c, w wide; wraps round the loop (t in 0..1)."""
    d = (t - c + 0.5) % 1.0 - 0.5
    return cos(pi * d / w) ** 2 if abs(d) < w / 2 else 0.0


def snap(t, a, b, c):
    """A jaw snap: eases open from a to b, hangs, and is shut by c (c - b is a frame or two)."""
    return ease((t - a) / (b - a)) * (1 - clamp((t - b) / (c - b)))


# Arm poses, (upper, lower, hand) as `arm` takes them. The arm is 17 au long and
# the snout 33, so in near-profile a hand reads in three places only: forward
# and DOWN (under the shut jaw), up beside the jowl, and back behind the body.
COCK = ((-0.30, 0.52, -0.80), (0.55, 0.40, -0.73), (0.80, 0.30, -0.52))   # elbow back, fist by the ribs
JAB = ((0.60, 0.42, -0.68), (0.90, 0.20, -0.38), (0.92, 0.10, -0.38))     # the fist driven forward and down under the jaw, at the other one's chest
FISTS = ((-0.05, 0.92, -0.40), (0.15, 0.95, 0.28), (0.15, 0.85, 0.50))     # both fists up and out past the bar ends, shaken: "oh, come ON"
TALLY = ((0.30, 0.42, -0.86), (0.80, 0.15, -0.58), (0.85, 0.05, -0.50))   # the right hand held out low in front, to be counted on
HAMMER = ((0.00, 0.92, -0.40), (0.25, 0.93, 0.28), (0.25, 0.83, 0.50))    # the left fist lifted out past the bar end ...
SWING = ((0.30, 0.80, -0.52), (0.55, 0.80, -0.20), (0.55, 0.80, -0.15))    # ... swung round the outside of it (a straight line would cut through the jaw) ...
STRIKE = ((0.50, 0.40, -0.77), (0.72, 0.22, -0.66), (0.76, 0.12, -0.64))  # ... and hammered down in front
AKIMBO = ((-0.34, 0.80, -0.50), (0.38, -0.55, -0.74), (0.45, -0.60, -0.66))  # hands on hips, elbows out and back
PFF = ((0.05, 0.86, -0.51), (0.50, 0.80, 0.33), (0.30, 0.80, 0.52))      # one hand flapped out and up: "pff, listen to this"
FLUNG = ((-0.60, 0.45, -0.66), (-0.75, 0.40, -0.53), (-0.75, 0.40, -0.53))   # an arm thrown straight back, for balance


def mix3(a, b, k):
    k = clamp(k)
    return tuple(tuple(a[i][j] + (b[i][j] - a[i][j]) * k for j in range(3)) for i in range(3))


def arm_layers(P, side, base, *layers):
    """Aim one arm at `base` moved toward each (pose, k) in turn. (`arm`'s own
    `blend` mixes from REST, so layering calls of it does not do this.)"""
    for pose, k in layers:
        base = mix3(base, pose, k)
    arm(P, side, *base)


# squabble-talk: (open from, wide at, shut by, degrees), t in 0..1 of the 2 s
# loop (48 frames, so 0.0208 is one frame). Uneven on purpose: two hard snaps
# with the jabs, a patter, a long held "whaaat" with a wobble, then three
# clipped counts and a last word. Nothing straddles t = 0: the loop closes shut.
TALK_SNAPS = (
    (0.015, 0.060, 0.100, 27), (0.135, 0.180, 0.215, 24),            # with the two jabs
    (0.250, 0.280, 0.310, 10), (0.320, 0.345, 0.375, 13),            # patter
    (0.400, 0.470, 0.640, 30),                                       # "oh come ON" (held wide; see TALK_WOBBLE)
    (0.690, 0.725, 0.750, 16), (0.770, 0.805, 0.830, 18), (0.850, 0.890, 0.915, 22),   # one, two, THREE
    (0.925, 0.950, 0.985, 9),                                        # "...so there"
)
TALK_JABS = (0.105, 0.220)      # t the fist lands, as the jaw clacks shut
TALK_COUNTS = (0.740, 0.820, 0.905)


def _squabble_talk(t, P):
    # A 0.00-0.38 two jabs of the left fist at the other one's chest, the whole
    #   body lunging behind each, the jaw snapping wide and shut on each, the
    #   tail lifted and slapped down with them; a quick patter after.
    # B 0.40-0.66 "oh come ON": both hands thrown out and up past the bar ends,
    #   the body rocked back, the head thrown up off a jaw held wide (it wobbles),
    #   the tail swung out wide and whipped back.
    # C 0.68-0.93 counting: the right hand held out low, the left chopping onto it
    #   three times (the third the hardest), a nod, a jaw snap and a tick of the
    #   tail tip on each; then a last word and the arms fall back toward the cock
    #   for the first jab.
    jaw = sum(d * snap(t, a, b, c) for a, b, c, d in TALK_SNAPS)                 # degrees
    wob = 5 * sin(2 * pi * (t - 0.47) / 0.085) * ease((t - 0.47) / 0.03) * (1 - ease((t - 0.60) / 0.04))
    jaw += wob
    jab = sum(pulse(t, c, 0.11) for c in TALK_JABS)
    hit = sum(pulse(t, c + 0.012, 0.07) for c in TALK_JABS)          # the stop at the end of each jab
    come = ease((t - 0.385) / 0.07) * (1 - ease((t - 0.60) / 0.08))
    shrug = pulse(t, 0.475, 0.16)
    cnt = ease((t - 0.655) / 0.06) * (1 - ease((t - 0.925) / 0.06))
    chop = sum((1.0, 1.0, 1.3)[i] * pulse(t, c, 0.065) for i, c in enumerate(TALK_COUNTS))
    lifted = sum(pulse(t, c - 0.042, 0.06) for c in TALK_COUNTS)
    front = 0.9 + 1.1 * jab - 1.0 * come + 0.3 * cnt                  # weight forward; rocked back for the shrug
    stand(P, drop=0.55 + 0.45 * hit + 0.35 * chop - 0.30 * shrug, front=front, left=0.25 * sin(2 * pi * t))
    P.turn("torso", pitch=D(9) + D(7) * jab - D(11) * come + D(2) * cnt + D(4.5) * chop,
           yaw=D(-9) * jab + D(3) * cnt, roll=D(2.5) * sin(2 * pi * t) + D(3) * come * sin(2 * pi * (t - 0.40) / 0.25))
    P.turn("head", pitch=D(-7) - D(0.26 * jaw) + D(5) * hit - D(5) * come + D(4) * chop,
           yaw=D(6) * jab - D(4) * cnt + D(5) * come * sin(2 * pi * (t - 0.42) / 0.20),
           roll=D(5) * jab - D(5) * shrug + D(3.5) * cnt)
    P.turn("jaw", pitch=D(max(jaw, 0.0)))
    brows(P, up=0.25 + 0.3 * hit + 0.6 * come + 0.3 * chop, worry=D(-7) + D(7) * come)    # brows down and in: cross (up and open for "come ON")
    # the left arm: cocked, jab, cocked, jab; a fist shaken for "come ON"; the hammer for the count.
    # the right arm: a fist by the ribs, pumping against the jabs; shaken; held out to be counted on
    shake = 0.10 * sin(2 * pi * (t - 0.40) / 0.085) * come
    fists = (FISTS[0], (FISTS[1][0], FISTS[1][1], FISTS[1][2] + shake), (FISTS[2][0], FISTS[2][1], FISTS[2][2] + shake))
    arm_layers(P, "L", COCK, (JAB, jab), (fists, come), (mix3(mix3(STRIKE, SWING, 2 * lifted), HAMMER, 2 * lifted - 1), cnt))
    arm_layers(P, "R", mix3(COCK, FLUNG, 0.5 * jab), (fists, come),
               ((TALLY[0], (TALLY[1][0], TALLY[1][1], TALLY[1][2] - 0.10 * chop), (TALLY[2][0], TALLY[2][1], TALLY[2][2] - 0.14 * chop)), cnt))
    # the tail: cocked up behind each jab and slapped down as it lands; swung wide
    # to the left and whipped across for the shrug; the tip ticking the counts
    up = sum(pulse(t, c - 0.035, 0.09) for c in TALK_JABS)
    slap = sum(pulse(t, c + 0.02, 0.06) for c in TALK_JABS)
    swing = come * sin(2 * pi * (t - 0.385) / 0.30)
    tick = sum(pulse(t, c + 0.012, 0.06) for c in TALK_COUNTS)
    sway = [D(5 + i) * sin(2 * pi * t - 0.7 * i) for i in range(5)]
    chain(P, pitch=[D(6) + D(20) * up - D(7) * slap + D(8) * come, D(2) + D(10) * up - D(3) * slap, D(8) * up, D(4) + D(8) * up + D(7) * tick,
                    D(8) + D(12) * up - D(6) * slap + D(20) * tick],
          yaw=[sway[i] + D(13 + 3 * i) * swing for i in range(5)])


# squabble-listen: the head shake, t of each extreme (alternating sides) --
# uneven, and it dies away: "no. no-no. No."
LISTEN_TAPS = (0.06, 0.16, 0.26, 0.40, 0.50, 0.60, 0.86, 0.95)     # the right toes hit the ground (none while it lunges to cut in)
LISTEN_TAIL = (0.11, 0.33, 0.45, 0.80, 0.91)                       # the tail tip slaps the ground, off the foot's beat
LISTEN_MUTTER = ((0.035, 0.07, 0.10, 6), (0.115, 0.145, 0.175, 8), (0.19, 0.215, 0.24, 5),
                 (0.345, 0.375, 0.41, 9), (0.425, 0.45, 0.475, 6),
                 (0.60, 0.66, 0.70, 25),                           # "but--" : cut off
                 (0.80, 0.83, 0.86, 7), (0.875, 0.90, 0.93, 10), (0.94, 0.96, 0.985, 5))


def _squabble_listen(t, P):
    # Not listening so much as waiting to talk. Hands on hips, weight back on
    # the heels, the right foot tapping and the tail tip slapping the ground
    # off its beat, the jaw muttering under its breath.
    # 0.02-0.30 a head shake, three sweeps of the snout, dying away;
    # 0.30-0.52 the head rolls up and away ("unbelievable") and the left hand
    #   flaps out past the bar end: "pff";
    # 0.56-0.74 it lunges in to cut in -- the jaw wide, the left hand off the
    #   hip, a finger coming up -- and is talked over: the jaw clacks shut and it
    #   rocks back onto the heels;
    # 0.76-1.00 seething: muttering, the tapping faster, the tail lashing.
    jaw = sum(d * snap(t, a, b, c) for a, b, c, d in LISTEN_MUTTER)
    shake = (D(15) * pulse(t, 0.07, 0.10) - D(14) * pulse(t, 0.145, 0.09) + D(11) * pulse(t, 0.215, 0.09)
             - D(6) * pulse(t, 0.275, 0.08))
    away = ease((t - 0.30) / 0.08) * (1 - ease((t - 0.47) / 0.08))
    cut = ease((t - 0.555) / 0.08) * (1 - ease((t - 0.685) / 0.06))
    rock = pulse(t, 0.76, 0.14)                                     # thrown back after being talked over
    seethe = ease((t - 0.78) / 0.06) * (1 - ease((t - 0.96) / 0.04))
    tap = sum(pulse(t, c - 0.035, 0.06) for c in LISTEN_TAPS)       # toes lifted before each tap
    huff = pulse(t, 0.36, 0.12)
    front = -0.35 + 1.5 * cut - 0.5 * rock
    drop = 0.40 + 0.20 * (1 - cos(4 * pi * t)) / 2 + 0.4 * pulse(t, 0.70, 0.08) - 0.25 * huff
    P.mv("hips", front, 0.3, -drop)
    plant(P, "L", (front, 0.3, -drop))
    plant(P, "R", (front, 0.3, -drop), foot=(0.7, -0.4, 0.0), toe=D(-24) * tap)     # the tapping foot set a little forward and out
    P.turn("torso", pitch=D(-3) + D(11) * cut - D(4) * rock - D(2) * huff, roll=D(-2.5) + D(1.5) * sin(4 * pi * t),
           yaw=D(-4) * away + D(4) * cut)
    P.turn("head", pitch=D(-3) - D(0.26 * jaw) - D(9) * away + D(3) * cut - D(5) * rock + D(3) * seethe,
           yaw=shake - D(12) * away + D(4) * seethe * sin(2 * pi * (t - 0.78) / 0.09),
           roll=D(2) * away + D(4) * rock + D(2) * sin(2 * pi * t))
    P.turn("jaw", pitch=D(jaw + 1.5 * seethe))
    brows(P, up=0.15 + 0.5 * away + 0.6 * cut, worry=D(-8) + D(5) * away)
    # arms: on the hips, the elbows jerking with the shake; the left flaps out
    # ("pff"), drops back, then comes up for the cut-in and is slapped back on the hip
    el = 0.07 * sin(2 * pi * 6 * t) * seethe
    hips = ((AKIMBO[0][0], AKIMBO[0][1] + el, AKIMBO[0][2] + 0.5 * el), AKIMBO[1], AKIMBO[2])
    arm_layers(P, "L", hips, (PFF, 0.9 * away), (CHEER, cut))
    arm_layers(P, "R", hips)
    # tail: lashing slowly side to side, wider while it seethes; the tip half
    # raised and slapping the ground; shot up stiff when it lunges to cut in
    lash = [D(8 + 2 * i) * (1 + 0.9 * seethe) * sin(2 * pi * t - 0.8 * i) for i in range(5)]
    slap_up = sum(pulse(t, c - 0.04, 0.07) for c in LISTEN_TAIL)
    slap_dn = sum(pulse(t, c + 0.012, 0.05) for c in LISTEN_TAIL)
    chain(P, pitch=[D(3) + D(16) * cut, D(9) * cut, D(4) * slap_up + D(7) * cut, D(6) + D(12) * slap_up - D(4) * slap_dn,
                    D(10) + D(22) * slap_up - D(8) * slap_dn - D(8) * cut],
          yaw=lash)


def _squabble_interject(t, P):
    # "but--!" in 0.625 s (15 frames), rest to rest.
    # 0.00-0.20 the wind-up: a dip, the head pulled back, the tail lifted; 0.20-0.40 the lunge: up on the toes and forward, the
    #   jaw thrown wide, the right fist up beside the jowl (the raised finger)
    #   and the left arm thrown back; 0.47 the tail slams
    #   down and the jaw clacks shut; 0.55-1.00 back onto the heels and to rest.
    ant = bump(t / 0.26)
    go = ease((t - 0.14) / 0.16) * (1 - ease((t - 0.52) / 0.36))
    land = bump((t - 0.50) / 0.30)
    front = -0.6 * ant + 2.6 * go
    stand(P, drop=0.7 * ant + 0.45 * go + 0.5 * land, front=front)      # (the drop under `go` keeps the planted feet in reach)
    P.turn("torso", pitch=D(-4) * ant + D(17) * go + D(2) * land)
    P.turn("head", pitch=D(4) * ant - D(15) * go + D(8) * bump((t - 0.44) / 0.22), roll=D(5) * go)
    P.turn("jaw", pitch=D(33) * snap(t, 0.13, 0.36, 0.47) + D(9) * bump((t - 0.56) / 0.22))
    brows(P, up=0.8 * go, worry=D(-6) * go)
    arm(P, "R", *CHEER, blend=go)                                   # the raised finger
    arm(P, "L", *FLUNG, blend=go)                                   # the other arm thrown back
    up = ease(t / 0.22) * (1 - clamp((t - 0.40) / 0.07) ** 2)
    press = bump((t - 0.44) / 0.14)
    reb = 0.3 * bump((t - 0.54) / 0.26)
    chain(P, pitch=[D(26) * (up + reb) - D(8) * press, D(12) * (up + reb) - D(3) * press, D(10) * (up + reb), D(10) * (up + reb),
                    D(18) * (up + reb) - D(6) * press])


SIG = {"channel": "signature"}
SLIDE = "enter-slide"           # the name the manifest gives the slide pose: enter-slide's first frame

# name, seconds, loop, pose function, extras for the sidecar (see clips_shared.SHARED)
CLIPS = [
    ("eager-idle",     3.0,  True,  _eager_idle,     SIG),
    # replacements of shared clips (FR-3): the shared rows' length, loop flag and extras
    ("point",           0.25, False, _point,           dict(SIG, held=True, sided="left")),
    ("indicate-region", 1.6,  False, _indicate_region, dict(SIG, held=True, sided="left")),
    ("react-positive",  1.0,  False, _react_positive,  SIG),
    ("celebrate",       1.6,  False, _celebrate,       SIG),
    # replacements since FR-10b / FR-13: the jaw carries what a mouth would
    ("speak",           2.5,  True,  _speak,           SIG),
    ("react-concern",   1.2,  False, _react_concern,   SIG),
    ("react-surprise",  0.30, False, _react_surprise,  SIG),
    ("change-of-mind",  0.70, False, _change_of_mind,  SIG),
    ("scramble-run",    0.48, True,  _scramble_run,    SIG),
    # travel (contract key; task A4, plan "Family-ready pass"): GLB units the
    # runtime carries the character per play, forward along its facing,
    # during the clip-time window. A belly slide glides the whole loop.
    ("enter-slide",    0.5,  True,  _enter_slide,    dict(SIG, travel={"forward": 1.6, "up": 0.0, "window": [0.0, 1.0]})),
    ("prone-to-stand", 1.0,  False, _prone_to_stand, dict(SIG, **{"from": SLIDE, "to": "rest"})),
    ("tail-thump",     1.0,  False, _tail_thump,     SIG),
    ("jaw-clack",      0.75, False, _jaw_clack,      SIG),
    # the huddle (FR-16): the silent squabble before the signs
    ("squabble-talk",      2.0,   True,  _squabble_talk,      SIG),
    ("squabble-listen",    2.0,   True,  _squabble_listen,    SIG),
    ("squabble-interject", 0.625, False, _squabble_interject, SIG),
]

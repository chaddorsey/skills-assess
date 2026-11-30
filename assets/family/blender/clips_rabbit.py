"""The rabbit's own clips (plan Unit F5). Loaded by build_character.py because
assets/family/rabbit/spec.json says `"clips": "clips_rabbit.py"`; it defines
CLIPS, rows shaped like clips_shared.SHARED: (name, seconds, loop, fn, extras).

    eager-idle   REPLACES the shared clip of that name (the only one a character
                 may replace: plan, Amendment F1-d). Same loop flag and length.
                 The sprinter who cannot stand still: weight forward, a heel
                 tapping, and the ears testing everything twice -- one ear
                 ticks toward something while the other holds, then they swap.
    enter-hop    one big hop, in place, as a loop; the runtime moves the
                 character (as the chick's enter-drop). The legs open to their
                 full length in the air (the long foot points down and back),
                 the ears stream back flat, and whip forward on the landing.
    hop-back     the overshoot corrected: a crouch, one small neat hop (the
                 runtime moves the character BACK during t 0.22-0.58), a
                 landing, a single tail wag, the ears perking left then right.
                 Starts and ends at rest.
    ears-perk    both ears bolt upright, tips in, the left a beat before the
                 right (NOTES.md "eager"). Held at its last frame.
    ears-pinned  both ears swept flat back along the head. Held.
    ears-fold    "deflated": both ears swing out and their tips flop down in
                 front of the cheek pods. Held.

eager-idle, enter-hop and hop-back are `signature` clips (shared bones other
than eyes, sockets, mouth, card, root, tele_*, plus the add-ons); the three ear
clips are `addon` clips (ear bones only), so the runtime can layer them over
any body clip.

THE EARS. ear_<S>_1 hinges in the mount on the head top; ear_<S>_2 hinges at
the pin halfway up. `ear()` takes, per segment, `fwd` (tip toward the face)
and `out` (tip away from the centre line) in degrees, relative to the segment
below -- the same numbers on both sides give a mirror pose. NOTES.md: the
root leads and the second segment follows a few frames late and overshoots;
the two ears are almost never mirror images.

THE LEGS stay on the shared bones (owner ruling). Their length is stored in the
long foot; it shows when the ankle opens (enter-hop), never at rest.
"""
import math

from lib import D, arm, brows, bump, clamp, ease, out3, plant, side_sign

sin, cos, pi = math.sin, math.cos, math.pi


def ear(P, side, fwd1=0.0, out1=0.0, fwd2=0.0, out2=0.0, stretch=1.0):
    """Pose one ear (degrees). out + = tip away from the centre line."""
    s = side_sign(side)
    P.turn(f"ear_{side}_1", pitch=D(fwd1), roll=-s * D(out1))
    P.turn(f"ear_{side}_2", pitch=D(fwd2), roll=-s * D(out2))
    if stretch != 1.0:
        P.scale(f"ear_{side}_2", 1.0, stretch, 1.0)            # bone axes: Y runs up the ear


def flick(x):
    """0 -> 1 fast, overshoot, settle; exact 0 at x<=0 and 1 at x>=1."""
    x = clamp(x)
    return out3(x) + 0.22 * sin(pi * x) * (1 - x) * 2


# limb directions, written for the LEFT side (front, out, up)
ARM_REST = (0.0, sin(D(28.0)), -cos(D(28.0)))
ARM_COCK = ((0.25, 0.45, -0.86), (0.75, 0.25, -0.15))           # fists cocked, elbows back
ARM_BACK = ((-0.55, 0.35, -0.76), (-0.75, 0.25, -0.6))          # swept back on take-off
ARM_FWD = ((0.65, 0.40, -0.65), (0.85, 0.35, 0.2))              # thrown forward for the landing
LEG_AIR = ((-0.25, 0.04, -0.97), (-0.45, 0.0, -0.89), (-0.55, 0.0, -0.84))   # legs open, foot pointing down-back


def lerp3(a, b, k):
    k = clamp(k)
    return tuple(a[i] + (b[i] - a[i]) * k for i in range(3))


def arms(P, a, b=None, k=0.0):
    for side in ("L", "R"):
        if b is None:
            arm(P, side, *a)
        else:
            arm(P, side, *[lerp3(a[i], b[i], k) for i in range(len(a))])


def legs_air(P, k, side=None):
    """Aim both legs (or one) toward the open in-air pose by k (0 = whatever
    plant() just set is overwritten only by k > 0)."""
    for sd in ((side,) if side else ("L", "R")):
        s = side_sign(sd)
        for i, bone in enumerate(("leg_upper", "leg_lower", "foot")):
            d = LEG_AIR[i]
            P.aim(f"{bone}_{sd}", (d[0], s * d[1], d[2]), blend=k)


# ------------------------------------------------------------------ eager-idle
def _eager_idle(t, P):
    w = 2 * pi * t
    # weight forward and bobbing: six quick bobs in the loop
    bob = (1 - cos(6 * w)) / 2
    shift = 0.6 * sin(w)
    lean = 0.6
    h = -0.35 * bob
    P.mv("hips", lean, shift, h)
    # the heel taps: right foot four taps early, left foot four taps late (toe stays down)
    for side, start in (("R", 0.08), ("L", 0.58)):
        u = (t - start) / 0.30
        tap = abs(sin(4 * pi * u)) if 0 <= u <= 1 else 0.0
        lift = 1.4 * tap
        plant(P, side, (lean, shift, h), foot=(0, 0, lift), toe=math.asin(clamp(lift / 11.0)))
    P.turn("torso", pitch=D(7) + D(1.5) * sin(6 * w), roll=D(1.5) * sin(w))
    # which ear is "testing": the left over 0.12-0.44, the right over 0.56-0.88
    tl = bump((t - 0.12) / 0.32)
    tr = bump((t - 0.56) / 0.32)
    P.turn("head", pitch=D(-4) + D(1.2) * sin(6 * w + 0.8), yaw=D(9) * (tl - tr), roll=D(4) * (tr - tl))
    brows(P, up=0.4 + 0.25 * (tl + tr))
    for side in ("L", "R"):
        k = sin(2 * w + (0 if side == "L" else 1.6))
        arm(P, side, ARM_COCK[0], (0.75, 0.25, -0.15 + 0.12 * k + 0.05 * bob))
    # the ears: a constant small quiver, a tick from the testing ear (root leads,
    # tip lags 0.03 and overshoots), the other ear holding with its tip cocked
    for side, test, hold in (("L", tl, tr), ("R", tr, tl)):
        lag = bump((t - (0.15 if side == "L" else 0.59)) / 0.32)
        quiver = 1.5 * sin(12 * w + (0 if side == "L" else 2.0))
        ear(P, side,
            fwd1=13 * test - 4 * hold + quiver, out1=-6 * test + 4 * hold + 3,
            fwd2=9 * lag - 2 * test + 0.8 * quiver, out2=14 * hold + 6 * (1 - test - hold) - 6 * test)
    P.turn("tail_1", yaw=D(12) * sin(6 * w), pitch=D(-6) * bob)


# ------------------------------------------------------------------ enter-hop
UP, DOWN = 0.12, 0.74            # t of take-off and touch-down
HOP = 12.0                       # au, top of the arc


def _enter_hop(t, P):
    # a crouch at both ends (the loop closes there), one arc between
    air = clamp((t - UP) / (DOWN - UP))
    flying = UP < t < DOWN
    h_air = HOP * sin(pi * air)
    if t <= UP:
        crouch = 2.4 * (1 - ease(t / UP))                  # pushing off
    elif t >= DOWN:
        crouch = 2.4 * ease((t - DOWN) / (1 - DOWN)) + 1.2 * bump((t - DOWN) / (1 - DOWN))   # absorbing
    else:
        crouch = 0.0
    h = (h_air if flying else 0.0) - crouch
    fwd = 1.5 * sin(pi * air) if flying else 0.6 * (crouch / 2.4)
    P.mv("hips", fwd, 0, h)
    stretch = bump(air / 0.9) if flying else 0.0          # legs open fully near the top
    for side in ("L", "R"):
        plant(P, side, (fwd, 0, h), foot=(0, 0, max(h, 0.0)))
    if flying:
        # legs open to full length, then tuck for the landing
        open_k = clamp(ease(air / 0.25)) * (1 - ease((air - 0.7) / 0.3))
        legs_air(P, open_k)
    P.turn("torso", pitch=D(6) + D(10) * crouch / 2.4 - (D(8) * sin(pi * air) if flying else 0.0))
    P.turn("head", pitch=(D(-10) * sin(pi * air) if flying else D(4) * crouch / 2.4))
    brows(P, up=0.8 * stretch)
    # arms: back on the way up, forward for the landing
    if flying:
        arms(P, ARM_BACK, ARM_FWD, ease((air - 0.35) / 0.5))
    else:
        arms(P, ARM_FWD, ARM_BACK, 0.0 if t > DOWN else ease(t / UP) * 0.6)
    # ears: stream back flat in the air (tips lagging), whip forward on the landing
    back = ease(air / 0.35) * (1 - ease((air - 0.75) / 0.25)) if flying else 0.0
    whip = bump((t - DOWN) / (1 - DOWN)) if t > DOWN else 0.0
    pre = bump(t / UP) * 0.4 if t < UP else 0.0
    for side, d in (("L", 0.0), ("R", 4.0)):
        ear(P, side, fwd1=-62 * back + 22 * whip - 10 * pre, out1=6 + d * back,
            fwd2=-18 * back + 30 * bump((t - DOWN - 0.04) / (1 - DOWN - 0.04)) * (t > DOWN) - 6 * pre,
            out2=4 + 4 * back)
    P.turn("tail_1", pitch=D(-15) * back + D(10) * whip)


# ------------------------------------------------------------------ hop-back
def _hop_back(t, P):
    # 0.00-0.22 crouch; 0.22-0.58 a small hop (the runtime moves the
    # character back); 0.58-0.70 lands; tail wag 0.62-0.84; ears perk left
    # (0.66) then right (0.76); settles to rest by 1.0
    crouch = 1.8 * ease(t / 0.2) * (1 - ease((t - 0.22) / 0.06)) if t < 0.3 else 0.0
    air = clamp((t - 0.24) / 0.32)
    flying = 0.24 < t < 0.56
    land = bump((t - 0.56) / 0.22) if t >= 0.56 else 0.0
    settle = ease((t - 0.78) / 0.22)
    h = (5.0 * sin(pi * air) if flying else 0.0) - crouch - 1.4 * land
    lean = -2.0 * sin(pi * air) if flying else 0.0                 # body leans back, toward the travel
    P.mv("hips", lean * 0.3, 0, h)
    for side in ("L", "R"):
        # in the air the feet swing ahead of the body (it is hopping backward)
        plant(P, side, (lean * 0.3, 0, h), foot=(1.2 * sin(pi * air) if flying else 0.0, 0,
                                                    max(h - 1.0, 0.0) if flying else 0.0))
    P.turn("torso", pitch=D(5) * crouch / 1.8 + D(-7) * (sin(pi * air) if flying else 0) + D(6) * land)
    P.turn("head", pitch=D(-4) * crouch / 1.8 + D(6) * (sin(pi * air) if flying else 0) - D(3) * land)
    brows(P, up=0.6 * (sin(pi * air) if flying else 0) + 0.5 * bump((t - 0.62) / 0.3))
    k_arm = (ease(t / 0.2) if t < 0.56 else 1 - ease((t - 0.56) / 0.4))
    for side in ("L", "R"):
        arm(P, side, lerp3(ARM_REST, (0.35, 0.65, -0.68), k_arm),
            lerp3(ARM_REST, (0.7, 0.55, -0.2), k_arm))
    # the tail: one wag
    P.turn("tail_1", yaw=D(25) * sin(2 * pi * clamp((t - 0.62) / 0.22)), pitch=D(-8) * land)
    # ears: drawn back by the hop, then perk one after the other and settle to rest
    back = bump(air) if flying else 0.0
    for side, at in (("L", 0.66), ("R", 0.76)):
        perk = flick((t - at) / 0.12) * (1 - settle)
        ear(P, side, fwd1=-25 * back + 6 * perk, out1=8 * back - 8 * perk,
            fwd2=-12 * back + 8 * bump((t - at - 0.04) / 0.16), out2=-12 * perk + 4 * back,
            stretch=1.0 + 0.06 * bump((t - at) / 0.2))


# ------------------------------------------------------------------ the ear states
PERK = dict(fwd1=4, out1=-6, fwd2=3, out2=-11)
PINNED = dict(fwd1=-72, out1=-4, fwd2=-14, out2=0)
FOLD = dict(fwd1=18, out1=88, fwd2=22, out2=92)


def _ears_perk(t, P):
    # left first, right 0.12 later; each overshoots and settles
    for side, at in (("L", 0.0), ("R", 0.25)):
        u = clamp((t - at) / 0.75)
        k = flick(u)
        root = clamp(u / 0.8)
        ear(P, side, fwd1=PERK["fwd1"] * flick(root), out1=PERK["out1"] * flick(root),
            fwd2=PERK["fwd2"] * k + 10 * bump(u / 0.5) * (1 - u), out2=PERK["out2"] * k,
            stretch=1.0 + 0.07 * bump(u / 0.6))


def _ears_pinned(t, P):
    # both flatten back fast, the right a frame behind; the tips lag and settle
    for side, at in (("L", 0.0), ("R", 0.12)):
        u = clamp((t - at) / 0.88)
        root = out3(u / 0.7)
        tip = flick(u)
        ear(P, side, fwd1=PINNED["fwd1"] * root, out1=PINNED["out1"] * root,
            fwd2=PINNED["fwd2"] * tip, out2=0.0)


def _ears_fold(t, P):
    # deflated: roots swing out, then the tips flop down in front of the cheeks with a bounce
    for side, at in (("L", 0.0), ("R", 0.08)):
        u = clamp((t - at) / 0.92)
        root = ease(u / 0.6)
        tip = clamp((u - 0.25) / 0.75)
        flop = ease(tip / 0.6) + 0.12 * sin(pi * clamp((tip - 0.5) / 0.5)) * (1 - tip) * 2
        ear(P, side, fwd1=FOLD["fwd1"] * root, out1=FOLD["out1"] * root,
            fwd2=FOLD["fwd2"] * flop, out2=FOLD["out2"] * flop)


SIG = {"channel": "signature"}
EARS = {"channel": "addon", "held": True}

# name, seconds, loop, pose function, extras for the sidecar (see clips_shared.SHARED)
CLIPS = [
    ("eager-idle",  3.0,  True,  _eager_idle,  SIG),
    # travel (contract key; task A4, plan "Family-ready pass"): GLB units the
    # runtime carries the character per play of the clip, forward along its
    # facing (negative = back), during the clip-time window. Body width is
    # the bounds' Z extent, 1.2333 units.
    ("enter-hop",   0.5,  True,  _enter_hop,   dict(SIG, travel={"forward": 1.7267, "up": 0.0, "window": [0.12, 0.74]})),  # 1.4 body widths
    ("hop-back",    0.9,  False, _hop_back,    dict(SIG, travel={"forward": -0.6167, "up": 0.0, "window": [0.24, 0.56]})),  # half a body width
    ("ears-perk",   0.4,  False, _ears_perk,   EARS),
    ("ears-pinned", 0.3,  False, _ears_pinned, EARS),
    ("ears-fold",   0.55, False, _ears_fold,   EARS),
]

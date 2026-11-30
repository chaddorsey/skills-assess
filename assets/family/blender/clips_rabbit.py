"""The rabbit's own clips (plan Unit F5). Loaded by build_character.py because
assets/family/rabbit/spec.json says `"clips": "clips_rabbit.py"`; it defines
CLIPS, rows shaped like clips_shared.SHARED: (name, seconds, loop, fn, extras).

    eager-idle   REPLACES the shared clip of that name (plan, Amendment F1-d,
                 widened by owner decision FR-3). Same loop flag and length.
                 The sprinter who cannot stand still: weight forward, a heel
                 tapping, and the ears testing everything twice -- one ear
                 snaps toward something, half returns, snaps again (`twice`)
                 while the other holds, then they swap.
    celebrate, react-positive
                 REPLACE the shared clips (FR-3): the shared ones raise the
                 fists into the rabbit's wide head. Arms flung wide of the
                 head; the ears do the cheering. Same lengths and beats.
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
    ears-think   one ear up, the other folded across it. Held.
    ears-compare the ears copy a two-bar pictogram: one folded short, one
                 stretched tall. Held.
    ears-sweep, ears-sweep-left
                 both ears lean away from a held sign (in the right / the left
                 hand). Held for as long as the sign is out: spec.json
                 sign.clear_margin puts the board where the upright ears
                 would be in its way (docs/completion/FR-E-rabbit.md says when
                 the runtime plays and releases them).

eager-idle, celebrate, react-positive, enter-hop and hop-back are `signature`
clips (shared bones other than eyes, sockets, mouth, card, root, tele_*, plus
the add-ons); the ear clips are `addon` clips (ear bones only), so the runtime can layer them over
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
LEG_AIR = ((-0.25, 0.04, -0.97), (-0.45, 0.0, -0.89), (0.10, 0.0, -0.99))    # legs open and trailing, toes pointing down


LEG_REACH = ((0.55, 0.06, -0.83), (0.1, 0.0, -1.0), (0.93, 0.0, -0.37))       # coming down: knees up, soles to the ground


def twice(u):
    """The ear's double take over u in 0..1: 0 -> snap to 1 -> half back ->
    snap to 1 again -> hold -> ease to 0. Exactly 0 outside 0..1."""
    if u <= 0 or u >= 1:
        return 0.0
    if u < 0.34:
        return flick(u / 0.16)
    if u < 0.44:
        return 1 - 0.55 * ease((u - 0.34) / 0.10)
    if u < 0.78:
        return 0.45 + 0.55 * flick((u - 0.44) / 0.14)
    return 1 - ease((u - 0.78) / 0.22)


def lerp3(a, b, k):
    k = clamp(k)
    return tuple(a[i] + (b[i] - a[i]) * k for i in range(3))


def arms(P, a, b=None, k=0.0):
    for side in ("L", "R"):
        if b is None:
            arm(P, side, *a)
        else:
            arm(P, side, *[lerp3(a[i], b[i], k) for i in range(len(a))])


FOOT_LEN = 13.6                  # au, ankle to toe tip (spec.json: the long foot)


def legs_air(P, k, side=None, reach=0.0, room=None):
    """Aim both legs (or one) toward the open in-air pose by k (0 = whatever
    plant() just set is overwritten only by k > 0). `reach` 0..1 swings that
    pose from LEG_AIR (trailing) to LEG_REACH (feet out ahead for the ground).
    `room` (au) is how far the ankle is above its rest height: the foot only
    points down as far as that leaves the toe above the ground, so it peels
    off heel first on a take-off and the toe touches first on a landing."""
    for sd in ((side,) if side else ("L", "R")):
        s = side_sign(sd)
        for i, bone in enumerate(("leg_upper", "leg_lower", "foot")):
            d = lerp3(LEG_AIR[i], LEG_REACH[i], reach)
            if bone == "foot" and room is not None:
                # world-space: toe down by k of the pose's angle, but never
                # further than the room under the ankle allows
                down = math.asin(clamp(-d[2] / math.sqrt(d[0] ** 2 + d[1] ** 2 + d[2] ** 2)))
                a = min(k * down, math.asin(clamp((room + 0.6) / FOOT_LEN)))
                if k > 0:
                    P.aim(f"foot_{sd}", (cos(a), 0.0, -sin(a)))
                continue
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
    # the ears. One ear TESTS while the other holds, then they swap; and it
    # tests twice: a snap out toward what it is looking at, a half return, a
    # second snap, a hold, a release (`twice`). The root leads; the tip follows
    # 0.02 of the loop later and overshoots. The holding ear stands straight
    # with its tip cocked in. Sized to read at stage size: the tip travels
    # about 40 deg (root 26 + tip 16).
    for side, at in (("L", 0.10), ("R", 0.58)):
        other = 0.58 if side == "L" else 0.10
        test = twice((t - at) / 0.36)
        tip = twice((t - at - 0.02) / 0.36)
        hold = bump(((t - other) % 1.0) / 0.36) if 0 <= (t - other) % 1.0 <= 0.36 else 0.0
        quiver = 1.0 * sin(12 * w + (0 if side == "L" else 2.0))
        ear(P, side,
            fwd1=12 * test - 5 * hold + quiver, out1=3 + 26 * test - 5 * hold,
            fwd2=16 * tip + 0.8 * quiver, out2=5 + 16 * tip - 17 * hold,
            stretch=1.0 + 0.05 * hold)
    P.turn("tail_1", yaw=D(12) * sin(6 * w), pitch=D(-6) * bob)


# ------------------------------------------------------------------ enter-hop
UP, DOWN = 0.12, 0.74            # t of take-off and touch-down
HOP = 12.0                       # au, top of the arc
CROUCH = 2.9                     # au, how far the hips drop at each end


def _enter_hop(t, P):
    # a crouch at both ends (the loop closes there), one arc between.
    # The FACE STAYS ON THE VIEWER: the torso does the pitching (forward in the
    # crouch and on the way up, back on the way down, feet reaching for the
    # ground) and the head counter-turns, so its own pitch against the world
    # stays within a few degrees of level the whole way round.
    air = clamp((t - UP) / (DOWN - UP))
    flying = UP < t < DOWN
    h_air = HOP * sin(pi * air)
    if t <= UP:
        crouch = 1 - 0.55 * ease(t / UP)                   # pushing off: still low at the take-off
    elif t >= DOWN:
        k = (t - DOWN) / (1 - DOWN)
        crouch = ease(k / 0.45) + 0.06 * bump((k - 0.3) / 0.7)   # hits, sinks a touch more, holds
    else:
        crouch = 0.45 * (1 - ease(air / 0.12)) + 0.3 * ease((air - 0.86) / 0.14)
    drop = CROUCH * crouch
    h = (h_air if flying else 0.0) - drop
    fwd = (1.5 * sin(pi * air) if flying else 0.0) + 0.7 * crouch
    P.mv("hips", fwd, 0, h)
    for side in ("L", "R"):
        plant(P, side, (fwd, 0, h), foot=(0, 0, max(h_air - 0.3, 0.0)))
    if flying:
        # legs open to full length behind on the way up, swing through and
        # reach forward for the ground on the way down
        open_k = clamp(ease(air / 0.2)) * (1 - ease((air - 0.8) / 0.2))
        legs_air(P, open_k, reach=ease((air - 0.42) / 0.33), room=h_air)
    # torso: forward in the crouch and the push, level at the top, back for the landing
    rise = bump(air / 0.5) if air < 0.5 else 0.0
    fall = bump((air - 0.5) / 0.5) if air >= 0.5 else 0.0
    torso = 5 + 13 * crouch * (0 if flying else 1) + (9 * rise - 9 * fall + 6 * crouch if flying else 0.0)
    P.turn("torso", pitch=D(torso))
    # head: cancel all but a little of the torso, and look up along the arc
    look = -6 * rise + 3 * fall if flying else 0.0
    P.turn("head", pitch=D(-0.93 * (torso - 5) + look))
    brows(P, up=0.8 * bump(air / 0.9) if flying else 0.25 * crouch)
    # arms: cocked back in the crouch, flung back on the push, thrown forward for the landing
    if flying:
        arms(P, ARM_BACK, ARM_FWD, ease((air - 0.3) / 0.5))
    elif t >= DOWN:
        arms(P, ARM_FWD, ARM_BACK, 0.85 * ease((t - DOWN) / (1 - DOWN) / 0.8))
    else:
        arms(P, ARM_BACK, ARM_FWD, 0.15 * (1 - ease(t / UP)))
    # ears: stream back flat in the air (tips trailing further), whip forward on
    # the landing (root first, tip a beat later), then spring up and lie half
    # back again, loaded, as the next push comes
    back = ease(air / 0.3) * (1 - ease((air - 0.8) / 0.2)) if flying else 0.0
    k = (t - DOWN) / (1 - DOWN) if t >= DOWN else 0.0
    whip = bump(k / 0.8) if t >= DOWN else 0.0
    whip2 = bump((k - 0.15) / 0.85) if t >= DOWN else 0.0
    load = ease((k - 0.6) / 0.4) if t >= DOWN else (1 - ease(t / UP) if t <= UP else 0.0)
    for side, d in (("L", 0.0), ("R", 5.0)):
        ear(P, side, fwd1=-(66 + d) * back + 30 * whip - 16 * load, out1=5 + (4 + d) * back + 3 * whip,
            fwd2=-(22 - d) * back + 38 * whip2 - 12 * load, out2=4 + 4 * back)
    P.turn("tail_1", pitch=D(-18) * back + D(14) * whip)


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
    # ears: flattened back by the hop (tips trailing), flopping forward on the
    # landing, then perking one after the other -- left, then right -- and
    # settling to rest. Each perk is a snap with an overshoot, big enough to
    # read at stage size (tip in by 20 deg and a 9% stretch).
    back = bump(air) if flying else 0.0
    for side, at in (("L", 0.64), ("R", 0.76)):
        perk = flick((t - at) / 0.12) * (1 - settle)
        ear(P, side, fwd1=-40 * back + 14 * land + 5 * perk, out1=7 * back - 9 * perk,
            fwd2=-22 * back + 24 * land + 6 * bump((t - at - 0.03) / 0.16), out2=4 * back - 18 * perk,
            stretch=1.0 + 0.09 * bump((t - at) / 0.2))


# ------------------------------------------------- celebrate, react-positive
# The rabbit's own (owner decision FR-3). The shared clips raise the fists
# beside the head; the rabbit's head is 41 au wide over 18 au shoulders, so
# they sink into it. Here the arms are flung WIDE instead (the fist stays
# outside and below the cheek pod: centre at lateral 24 au, up 29 au) and the ears
# do the cheering overhead. Same lengths, same loop flags, same beats (two
# jumps, the second higher / one happy hop), rest at both ends.
ARM_WIDE = ((0.15, 0.97, 0.12), (0.25, 0.93, 0.33))             # flung out: a wide, low V
ARM_PUMP = ((0.3, 0.93, -0.2), (0.55, 0.55, 0.62))              # elbow out and down, fist up in front of the shoulder
EAR_V = dict(fwd1=-4, out1=27, fwd2=2, out2=7)                  # the stiff wide V ("surprised", cheering)


def _jump(P, h, k, kick=0.0):
    """Hips at height h (au, + = airborne, - = crouch); k = 0..1..0 through the
    air. Airborne, the legs open to their full length and the long feet hang."""
    P.mv("hips", 0.4 * max(-h, 0.0), 0, h)
    for side in ("L", "R"):
        plant(P, side, (0.4 * max(-h, 0.0), 0, h), foot=(0, 0, max(h, 0.0)))
    if h > 0:
        legs_air(P, ease(k / 0.4), reach=0.2, room=h)
        if kick:                                                # a heel click: knees out, feet in
            for side in ("L", "R"):
                sgn = side_sign(side)
                P.aim(f"leg_upper_{side}", (0.25, sgn * 0.75, -0.6), blend=kick)
                P.aim(f"leg_lower_{side}", (-0.35, -sgn * 0.5, -0.8), blend=kick)
                P.aim(f"foot_{side}", (0.5, sgn * 0.35, -0.8), blend=kick)


def _cheer_ears(P, amount, air, land, t, beat=0.0):
    """Ears in the wide V by `amount`; trailing back in the air, tips flopping
    forward on a landing; the right ear a beat behind the left, never a mirror."""
    for side, late in (("L", 0.0), ("R", 1.0)):
        lag = 1 - 0.25 * late
        ear(P, side,
            fwd1=amount * EAR_V["fwd1"] - 16 * air * lag + 12 * land,
            out1=amount * (EAR_V["out1"] + 5 * late) + 5 * sin(beat + 1.3 * late) * amount,
            fwd2=amount * EAR_V["fwd2"] - 20 * air * lag + 30 * land * (0.7 + 0.3 * late),
            out2=amount * (EAR_V["out2"] - 4 * late) - 9 * air,
            stretch=1.0 + 0.06 * air)


def _celebrate(t, P):
    # crouch; jump; land and re-load; a higher jump with a heel click; land; settle
    a = ease((t - 0.04) / 0.1) * (1 - ease((t - 0.85) / 0.13))
    kick = air = land = 0.0
    if t < 0.1:
        h, k = -1.6 * ease(t / 0.1), 0.0
    elif t < 0.46:
        k = (t - 0.1) / 0.36
        h = -1.6 * (1 - k) - 1.4 * k + 6.6 * sin(pi * k)
        air = sin(pi * k)
    elif t < 0.86:
        k = (t - 0.46) / 0.40
        h = -1.4 * (1 - k) - 0.2 * k + 9.0 * sin(pi * k)
        air = sin(pi * k)
        kick = bump((k - 0.2) / 0.6)
        land = bump((t - 0.46) / 0.1)
    else:
        k = 0.0
        h = -1.7 * bump((t - 0.86) / 0.14) * (1 - (t - 0.86) / 0.14)
        land = bump((t - 0.86) / 0.11)
    _jump(P, h, k if h > 0 else 0.0, kick if h > 0 else 0.0)
    wave = sin(8 * pi * t)
    for side in ("L", "R"):
        sgn = side_sign(side)
        up = 0.15 * wave * sgn + 0.08 * air
        arm(P, side, (ARM_WIDE[0][0], ARM_WIDE[0][1], ARM_WIDE[0][2] + 0.5 * up),
            (ARM_WIDE[1][0], ARM_WIDE[1][1], ARM_WIDE[1][2] + up), blend=a)
    P.turn("torso", pitch=D(-4) * a * air + D(7) * land, roll=D(5) * a * sin(4 * pi * t))
    P.turn("head", pitch=D(-7) * a - D(5) * land, roll=D(-4) * a * sin(4 * pi * t))
    brows(P, up=0.75 * a)
    _cheer_ears(P, a, air * a, land * a, t, beat=8 * pi * t)
    P.turn("tail_1", yaw=D(20) * a * sin(8 * pi * t), pitch=D(-12) * air)


def _react_positive(t, P):
    # crouch, one happy hop with the arms flung wide and the ears bolt upright, land, settle
    air = land = k = 0.0
    if t < 0.18:
        h = -1.5 * ease(t / 0.18)
    elif t < 0.6:
        k = (t - 0.18) / 0.42
        h = -1.5 * (1 - k) + 5.2 * sin(pi * k)
        air = sin(pi * k)
    elif t < 0.84:
        h = -1.1 * bump((t - 0.6) / 0.24)
        land = bump((t - 0.6) / 0.16)
    else:
        h = 0.0
    _jump(P, h, k if h > 0 else 0.0)
    a = ease((t - 0.12) / 0.16) * (1 - ease((t - 0.6) / 0.3))
    for side in ("L", "R"):
        arm(P, side, lerp3(ARM_PUMP[0], ARM_WIDE[0], a), lerp3(ARM_PUMP[1], ARM_WIDE[1], a), blend=ease((t - 0.04) / 0.14) * (1 - ease((t - 0.62) / 0.3)))
    P.turn("torso", pitch=D(6) * (1 - a) * ease(t / 0.18) * (1 - ease((t - 0.3) / 0.2)) + D(5) * land)
    P.turn("head", pitch=D(-6) * a - D(4) * land)
    brows(P, up=0.65 * a)
    # ears: both bolt upright, tips in (the "eager" pose), the left a beat before
    # the right; they trail in the air, flop on the landing and settle to rest
    for side, at in (("L", 0.12), ("R", 0.2)):
        p = flick((t - at) / 0.2) * (1 - ease((t - 0.66) / 0.3))
        ear(P, side, fwd1=PERK["fwd1"] * p - 12 * air + 10 * land, out1=PERK["out1"] * p,
            fwd2=PERK["fwd2"] * p - 16 * air + 26 * land, out2=PERK["out2"] * p,
            stretch=1.0 + 0.07 * bump((t - at) / 0.3))
    P.turn("tail_1", yaw=D(18) * sin(2 * pi * clamp((t - 0.6) / 0.25)), pitch=D(-10) * air)


# ------------------------------------------------------------------ the ear states
PERK = dict(fwd1=4, out1=-5, fwd2=3, out2=-15)
PINNED = dict(fwd1=-72, out1=-4, fwd2=-14, out2=0)
FOLD = dict(fwd1=18, out1=88, fwd2=22, out2=92)


def _ears_perk(t, P):
    # left first, right a beat later; each snaps taller (a 12% stretch that
    # settles at 5%), tips in, overshoots and settles
    for side, at in (("L", 0.0), ("R", 0.25)):
        u = clamp((t - at) / 0.75)
        k = flick(u)
        root = clamp(u / 0.8)
        ear(P, side, fwd1=PERK["fwd1"] * flick(root), out1=PERK["out1"] * flick(root),
            fwd2=PERK["fwd2"] * k + 10 * bump(u / 0.5) * (1 - u), out2=PERK["out2"] * k,
            stretch=1.0 + 0.05 * ease(u / 0.4) + 0.07 * bump(u / 0.6))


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


# ---- thinking and compare (expressions.svg), both held
THINK_UP = dict(fwd1=-8, out1=-5, fwd2=-3, out2=4)              # the right ear: up, leaning a little back
THINK_FOLD = dict(fwd1=22, out1=-14, fwd2=0, out2=-100)         # the left ear: tipped forward, its top half folded across
COMPARE_SHORT = dict(fwd1=0, out1=-2, fwd2=6, out2=97)          # the right ear (the viewer's left bar): folded short
COMPARE_TALL = dict(fwd1=2, out1=-3, fwd2=0, out2=-3)           # the left ear: as tall as it goes


def _ears_think(t, P):
    # the right ear settles upright first; the left then tips forward and folds
    # its top half over to cross in front of it, tip trailing and bouncing once
    u = clamp(t / 0.5)
    ear(P, "R", **{k: v * flick(u) for k, v in THINK_UP.items()})
    u = clamp((t - 0.15) / 0.85)
    root = ease(u / 0.55)
    fold = clamp((u - 0.2) / 0.8)
    flop = ease(fold / 0.65) + 0.1 * sin(pi * clamp((fold - 0.55) / 0.45)) * (1 - fold) * 2
    ear(P, "L", fwd1=THINK_FOLD["fwd1"] * root, out1=THINK_FOLD["out1"] * root,
        fwd2=0.0, out2=THINK_FOLD["out2"] * flop)


def _ears_compare(t, P):
    # the ears copy a two-bar pictogram: short on the viewer's left, tall on the
    # right. The tall ear stretches up first, the short one folds a beat later.
    u = clamp(t / 0.6)
    ear(P, "L", **{k: v * flick(u) for k, v in COMPARE_TALL.items()}, stretch=1.0 + 0.1 * flick(u))
    u = clamp((t - 0.2) / 0.8)
    flop = ease(u / 0.65) + 0.1 * sin(pi * clamp((u - 0.55) / 0.45)) * (1 - u) * 2
    ear(P, "R", fwd1=0.0, out1=COMPARE_SHORT["out1"] * ease(u), fwd2=COMPARE_SHORT["fwd2"] * flop,
        out2=COMPARE_SHORT["out2"] * flop)


# ---- the sweep: both ears lean away from a held sign, so the board can sit
# beside them instead of 7 au above their tips (pose-holding-sign.svg).
# NEAR = the ear on the sign's side (it leans in over the head top, past the
# centre line); FAR = the other one (it leans out). `out` is written as "away
# from the sign", in degrees from upright.
SWEEP_NEAR = dict(away1=50, away2=17, fwd1=-7, fwd2=-3)
SWEEP_FAR = dict(away1=43, away2=26, fwd1=-3, fwd2=-6)


def _ears_sweep(hand):
    """The held sweep for a sign in `hand` ("R" = the default hand)."""
    near, far = hand, ("L" if hand == "R" else "R")

    def fn(t, P):
        # the near ear ducks first and fast (it is the one in the way); the far
        # ear follows; each tip trails its root, overshoots and settles
        for side, pose, at, sgn in ((near, SWEEP_NEAR, 0.0, -1), (far, SWEEP_FAR, 0.14, 1)):
            u = clamp((t - at) / 0.86)
            root = flick(u / 0.75)
            tip = flick((u - 0.12) / 0.88)
            ear(P, side, fwd1=pose["fwd1"] * root, out1=sgn * pose["away1"] * root,
                fwd2=pose["fwd2"] * tip, out2=sgn * pose["away2"] * tip)
    return fn


SIG = {"channel": "signature"}
EARS = {"channel": "addon", "held": True}

# name, seconds, loop, pose function, extras for the sidecar (see clips_shared.SHARED)
CLIPS = [
    ("eager-idle",  3.0,  True,  _eager_idle,  SIG),
    # travel (contract key; task A4, plan "Family-ready pass"): GLB units the
    # runtime carries the character per play of the clip, forward along its
    # facing (negative = back), during the clip-time window. The distances
    # were set as 1.4 and 0.5 of the body width when that was 1.2333 units
    # (the bounds' Z extent); the family-ready pass widened the head to 1.3606
    # and kept the distances and windows, as its brief required. The feet are
    # off the ground only inside each window (lowest mesh point, every frame).
    ("enter-hop",   0.5,  True,  _enter_hop,   dict(SIG, travel={"forward": 1.7267, "up": 0.0, "window": [0.12, 0.74]})),
    ("hop-back",    0.9,  False, _hop_back,    dict(SIG, travel={"forward": -0.6167, "up": 0.0, "window": [0.24, 0.56]})),
    # replace the shared clips of these names (FR-3): same seconds, same loop flag
    ("react-positive", 1.0, False, _react_positive, SIG),
    ("celebrate",   1.6,  False, _celebrate,   SIG),
    ("ears-perk",   0.4,  False, _ears_perk,   EARS),
    ("ears-pinned", 0.3,  False, _ears_pinned, EARS),
    ("ears-fold",   0.55, False, _ears_fold,   EARS),
    ("ears-think",       0.5,  False, _ears_think,      EARS),
    ("ears-compare",     0.5,  False, _ears_compare,    EARS),
    # held while a sign is out: `sign_hand` is the hand the sign is in
    ("ears-sweep",       0.45, False, _ears_sweep("R"), dict(EARS, sign_hand="R")),
    ("ears-sweep-left",  0.45, False, _ears_sweep("L"), dict(EARS, sign_hand="L")),
]

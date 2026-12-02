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

    speak, react-surprise, react-concern, change-of-mind, scramble-run
                 REPLACE the shared clips (owner decisions FR-10b and FR-13,
                 docs/completion/FR-E2-rabbit.md). Since FR-13 the rabbit has
                 no screen mouth: its nose light and teeth are its mouth, and
                 these clips work them. Same lengths, loop flags and beats as
                 the shared clips.
    nose-twitch, teeth-chatter
                 one-shots on the muzzle bones alone, for the runtime to layer
                 over any body clip (a sniff in the shared `idle`; a word said
                 while a sign is held). Start and end at rest.

    squabble-talk, squabble-listen, squabble-interject
                 the huddle (owner decision FR-16, docs/completion/
                 FR-H-rabbit.md): a heated, SILENT argument. talk and listen
                 are 2 s loops the runtime cross-fades between; interject is a
                 one-shot "but--!" from rest to rest, played over listen. The
                 runtime turns the character about 68 degrees toward the
                 sibling it argues with, so everything that matters moves in
                 the fore-and-aft plane: lunges, jabs under the chin, ears
                 chopping forward, the long foot thumping.

eager-idle, celebrate, react-positive, speak, react-surprise, react-concern,
change-of-mind, scramble-run, enter-hop, hop-back and the three squabble-*
clips are `signature` clips
(shared bones other than eyes, sockets, mouth, card, root, tele_*, plus the
add-ons); the ear and muzzle clips are `addon` clips (add-on bones only), so
the runtime can layer them over any body clip.

THE MUZZLE (FR-13). Two add-on bones, spec.json `bones`: `muzzle` (child of
`head`; carries the pink nose light and its glint) and `teeth` (child of
`muzzle`; carries the two tooth tabs, its head at their top edge under the
visor block, its axis pointing down). `muzzle()` and `teeth()` below are the
only code that poses them. Two rules they keep:
- the nose never moves UP relative to the head: its top edge at rest is 0.25 au
  above the pictogram card's bottom edge and just under the lowest row of
  card-clear.test.ts's rays, so a twitch is a dip, a sideways rock and a flare
  (wider and further forward), never a lift;
- the teeth only go DOWN and get longer (they hang from under the visor block;
  lifted, they would poke through it beside the nose). `drop` = 1 lowers them
  TEETH_DROP au and stretches them by TEETH_LONG, so their top stays tucked
  under the visor and they stay attached.
A helper touches a channel only when its value is not the rest value: the
build keys every channel a clip ever touches, and the contract rejects a track
that never leaves rest (C-TRACK-0).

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

import clips_shared
from lib import D, arm, brows, bump, clamp, ease, out3, plant, side_sign, stand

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


# ---- the muzzle: the rabbit's mouth since FR-13 (see THE MUZZLE above)
TEETH_DROP = 0.9                 # au the teeth come down at drop = 1
TEETH_LONG = 0.6                 # and how much longer they get (1.6 x)


def muzzle(P, down=0.0, wiggle=0.0, push=0.0, flare=0.0):
    """Nose light, with the teeth hanging from it. down (au, >= 0): the nose
    dips; wiggle (degrees): it rocks about the front axis, + = its left side
    up, and the teeth swing under it like a pendulum; push (au, >= 0): it comes
    forward; flare (0..1): it widens by 22% and deepens by 15% (never taller)."""
    down, push, flare = max(down, 0.0), max(push, 0.0), clamp(flare)
    if wiggle:
        P.turn("muzzle", roll=D(wiggle))
    if down or push:
        P.mv("muzzle", push, 0, -down)
    if flare:
        P.scale("muzzle", 1.0 + 0.22 * flare, 1.0 + 0.15 * flare, 1.0)   # bone axes: X across, Y front, Z up


def teeth(P, drop=0.0):
    """The tooth tabs: drop 0..1 lowers and lengthens them (the mouth opens)."""
    drop = clamp(drop)
    if drop:
        P.mv("teeth", 0, 0, -TEETH_DROP * drop)
        P.scale("teeth", 1.0, 1.0 + TEETH_LONG * drop, 1.0)              # bone axes: Y runs down the tooth


def sniff(u, n=2):
    """n nose twitches over u in 0..1: 0 -> 1 -> 0, n times. 0 outside."""
    return sin(n * pi * u) ** 2 if 0 < u < 1 else 0.0


def said(t, syllables):
    """How far the mouth is open at t for a list of (start, length, size)
    syllables (fractions of the clip): each is one open-and-shut."""
    return sum(a * bump((t - s) / d) for s, d, a in syllables if s < t < s + d)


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
    # the nose tests too: two quick twitches with each snap of the testing ear,
    # rocking toward that ear (FR-13: small touch, docs/completion/FR-E2-rabbit.md)
    for side, at in (("L", 0.10), ("R", 0.58)):
        u = (t - at) / 0.36
        s = sniff(u / 0.28) + sniff((u - 0.44) / 0.28)
        if s:
            muzzle(P, down=0.35 * s, wiggle=side_sign(side) * 8 * s, flare=0.8 * s)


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
    teeth(P, drop=0.6 * whip)                                   # the landing jolts the teeth down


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
    # the muzzle: the teeth jolt on the landing; the nose twitches twice with the tail wag
    s = sniff((t - 0.62) / 0.28)
    teeth(P, drop=0.5 * land)
    muzzle(P, down=0.3 * s, wiggle=7 * s, flare=0.8 * s)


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
    # the mouth: open in the air (teeth down), the nose flared and rocking with the cheer
    teeth(P, drop=0.85 * air * a)
    muzzle(P, wiggle=6 * a * sin(8 * pi * t), flare=0.7 * a)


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
    teeth(P, drop=0.75 * air)                                   # the mouth opens in the air
    muzzle(P, flare=0.7 * a)


# ------------------------------------------------------------------ speak
# The rabbit's own (FR-13; siblings may speak in a bubble, FR-10e). The shared
# clip is a wordless "offer": lean in, chest forward, a bob. This keeps that
# body and adds the talking: the teeth open and shut on SYLLABLES, two phrases
# of four in an uneven rhythm with a breath between and a longer pause at the
# loop point; the nose comes forward with each syllable and twitches in the
# pauses; the head kicks up a little on each syllable; and one ear "talks"
# (leans toward the listener and ticks with the syllables) while the other
# holds, swapping between the phrases. While a sign is up the runtime's
# ears-sweep overrides the ear tracks, and the muzzle and head carry it alone.
# (start, length, size) in fractions of the 2.5 s loop; 0.07 = 4.2 frames.
SYLLABLES = ((0.04, 0.085, 1.0), (0.135, 0.065, 0.55), (0.21, 0.075, 0.8), (0.295, 0.115, 1.0),
             (0.52, 0.07, 0.7), (0.60, 0.105, 1.0), (0.715, 0.06, 0.5), (0.785, 0.10, 0.9))
PHRASES = ((0.02, 0.41), (0.50, 0.89))       # when each phrase runs; the ears swap between them


def _speak(t, P):
    w = 2 * pi * t
    beat = (1 - cos(2 * w)) / 2
    m = said(t, SYLLABLES)                            # mouth open, 0..1
    late = said(t - 0.015, SYLLABLES)                 # what trails it (ear tips)
    p1, p2 = (ease((t - a) / 0.06) * (1 - ease((t - b) / 0.08)) for a, b in PHRASES)
    stand(P, drop=0.25 * beat + 0.12 * m, front=0.6)
    P.turn("torso", pitch=D(6) + D(1.5) * beat, yaw=D(2.5) * sin(w))
    P.turn("head", pitch=D(-5) + D(3) * sin(2 * w) - D(2.5) * m, roll=D(2.5) * sin(w), yaw=D(4) * (p1 - p2))
    brows(P, up=0.3 + 0.2 * beat + 0.25 * m)
    for side in ("L", "R"):
        k = sin(2 * w + (0 if side == "L" else pi))
        arm(P, side, (0.25, 0.5, -0.83), (0.75, 0.3, -0.25 + 0.15 * k + 0.07 * m))
    # the mouth: teeth down on each syllable, nose forward and flared with it;
    # one twitch in the breath (t 0.41-0.50) and one in the pause (0.89-1.0)
    s = sniff((t - 0.415) / 0.085, 1) + sniff((t - 0.905) / 0.085, 1)
    teeth(P, drop=m)
    muzzle(P, down=0.3 * s, wiggle=7 * s * (1 if t < 0.7 else -1), push=0.4 * m, flare=0.45 * m + 0.8 * s)
    # the ears: the left talks through the first phrase, the right through the second
    for side, talk, hold in (("L", p1, p2), ("R", p2, p1)):
        d = 0.0 if side == "L" else 2.0
        ear(P, side,
            fwd1=(9 + d) * talk - 4 * hold + 5 * m * talk, out1=3 + (10 - d) * talk - 3 * hold,
            fwd2=6 * talk + 16 * late * talk, out2=5 + 6 * talk - 13 * hold,
            stretch=1.0 + 0.04 * hold)
    P.turn("tail_1", yaw=D(8) * sin(2 * w))


# ------------------------------------------------------------------ the reactions
# The rabbit's own (FR-10b, FR-13). Same lengths, loop flags and beats as the
# shared clips; rest at both ends. What the screen mouth would have said, the
# ears, the nose and the teeth say.
ARM_START = ((0.15, 0.95, -0.2), (0.3, 0.9, 0.2))               # thrown out to the sides, below the cheek pods
ARM_WRING = ((0.5, 0.3, -0.8), (0.8, -0.45, 0.12))              # fists together in front of the chest, UNDER the teeth
ARM_CHIN = ((0.3, 0.4, -0.86), (0.75, -0.15, 0.2))              # the free fist up toward the chest, under the teeth
DROOP = dict(fwd1=-12, out1=40, fwd2=6, out2=58)                # worried: ears out and back, the tips hanging


def _react_surprise(t, P):
    # pop and freeze (7 frames): a start off the ground, the ears shot up into a
    # stiff wide V and stretched, the mouth dropped open, held, let go
    a = out3(t / 0.3) * (1 - ease((t - 0.72) / 0.28))
    hop = bump(t / 0.55)
    _jump(P, 1.4 * hop, hop)
    P.turn("torso", pitch=D(-5) * a)
    P.turn("head", pitch=D(-7) * a)
    arms(P, (ARM_REST, ARM_REST), ARM_START, a)
    brows(P, up=0.9 * a)
    for side, d in (("L", 0.0), ("R", 1.0)):
        ear(P, side, fwd1=-5 * a, out1=(31 + 6 * d) * a, fwd2=3 * a, out2=(8 - 5 * d) * a, stretch=1.0 + 0.10 * a)
    teeth(P, drop=a)
    muzzle(P, push=0.5 * a, flare=a)
    P.turn("tail_1", pitch=D(-16) * a)


CHATTER = ((0.25, 0.10, 0.5), (0.36, 0.09, 0.4), (0.46, 0.10, 0.55), (0.585, 0.09, 0.4))


def _react_concern(t, P):
    # shrink back, fists wrung under the chin, brows worried; the ears droop out
    # and back with their tips hanging (the right a beat behind), the nose dips
    # and rocks, and the teeth chatter four times; returns to rest
    c = ease(t / 0.22) * (1 - ease((t - 0.72) / 0.26))
    stand(P, drop=0.9 * c, front=-0.5 * c)
    P.turn("torso", pitch=D(-5) * c)
    P.turn("head", pitch=D(7) * c, roll=D(6) * c)
    brows(P, up=0.35 * c, worry=D(16) * c)
    arms(P, (ARM_REST, ARM_REST), ARM_WRING, c)
    for side, late in (("L", 0.0), ("R", 0.05)):
        root = ease((t - late) / 0.22) * (1 - ease((t - 0.72) / 0.26))
        tip = ease((t - late - 0.05) / 0.25) * (1 - ease((t - 0.74) / 0.26))
        sag = bump((t - late - 0.2) / 0.3) * (1 - t)            # the tip overshoots down once, then hangs
        d = 0.0 if side == "L" else 1.0
        ear(P, side, fwd1=DROOP["fwd1"] * root, out1=(DROOP["out1"] + 7 * d) * root,
            fwd2=DROOP["fwd2"] * tip, out2=(DROOP["out2"] - 9 * d) * tip + 14 * sag)
    teeth(P, drop=said(t, CHATTER) * c)
    muzzle(P, down=0.45 * c, wiggle=7 * c * sin(6 * pi * t))
    P.turn("tail_1", pitch=D(9) * c)


def _change_of_mind(t, P):
    # stillness, the head tilts up and to the left while the board's back is
    # out: the nose sniffs twice at the idea, one ear stands and the other tips
    # forward and folds its top half across (the "thinking" ears); then a small
    # pop as the new face comes round: both ears snap upright and the teeth flash
    tilt = ease(t / 0.22) * (1 - ease((t - 0.6) / 0.18))
    pop = bump((t - 0.72) / 0.28)
    h = 1.1 * pop - 0.25 * tilt
    _jump(P, h, pop)
    P.turn("head", pitch=D(-9) * tilt - D(4) * pop, yaw=D(14) * tilt, roll=D(6) * tilt)
    P.turn("torso", pitch=D(-2) * tilt + D(3) * pop)
    brows(P, up=0.5 * tilt + 0.6 * pop)
    arm(P, "L", *ARM_CHIN, blend=tilt)                          # free hand toward the chin
    fold = ease((t - 0.05) / 0.25) * (1 - ease((t - 0.58) / 0.16))   # the tip trails the root
    ear(P, "R", fwd1=THINK_UP["fwd1"] * tilt + PERK["fwd1"] * pop, out1=THINK_UP["out1"] * tilt + PERK["out1"] * pop,
        fwd2=THINK_UP["fwd2"] * tilt + PERK["fwd2"] * pop, out2=THINK_UP["out2"] * tilt + PERK["out2"] * pop,
        stretch=1.0 + 0.10 * pop)
    ear(P, "L", fwd1=THINK_FOLD["fwd1"] * tilt + PERK["fwd1"] * pop, out1=THINK_FOLD["out1"] * tilt + PERK["out1"] * pop,
        fwd2=PERK["fwd2"] * pop, out2=0.75 * THINK_FOLD["out2"] * fold + PERK["out2"] * pop,
        stretch=1.0 + 0.10 * pop)
    s = sniff((t - 0.14) / 0.46)
    teeth(P, drop=0.8 * pop)
    muzzle(P, down=0.3 * s, wiggle=9 * s * (1 if t < 0.37 else -1), flare=0.9 * s + 0.6 * pop)
    P.turn("tail_1", yaw=D(16) * sin(2 * pi * clamp((t - 0.72) / 0.28)))


# ------------------------------------------------------------------ scramble-run
def _scramble_run(t, P):
    # the shared flat-out run, body unchanged (clips_shared._scramble_run is
    # called, so the two cannot drift apart), with what the rabbit adds: ears
    # streaming flat back and fluttering at the stride's pace (tips trailing
    # the roots, the two out of step), the tail up and bobbing, the teeth
    # jolting with each footfall
    clips_shared._scramble_run(t, P)
    w = 2 * pi * t
    for side, ph in (("L", 0.0), ("R", 1.1)):
        ear(P, side, fwd1=-60 + 7 * sin(2 * w + ph), out1=5 + 3 * sin(w + ph),
            fwd2=-20 + 12 * sin(2 * w + ph - 1.0), out2=3 + 4 * sin(w + ph - 1.0))
    P.turn("tail_1", pitch=D(-14) + D(6) * sin(2 * w), yaw=D(8) * sin(w))
    teeth(P, drop=0.4 * (1 + sin(2 * w - 0.6)) / 2)


# ------------------------------------------------------------------ the huddle
# FR-16: the siblings argue, silently, for 3-5 s before the signs come up. The
# runtime turns each one 0.38 pi (68 deg) toward its opponent, so these clips
# are seen in near-profile: they are built from moves in the fore-and-aft
# plane. The rabbit's arms are short (a straight arm ends 17 au ahead of the
# shoulder line, 4 au past the visor) and its head is 41 au wide, so a fist
# can only work UNDER the chin or WIDE of the cheeks; the EARS are its real
# arguing hands. One ear is the pointing finger (it jabs at the opponent with
# the fist), both splay for "come ON!", and one ear's tip ratchets down a notch
# with each point counted on the fists.
# The three share a stance (hips 0.5 au down, feet on their rest marks) so the
# runtime's 0.2 s cross-fades between them do not bob.
ARM_JAB = ((0.85, 0.25, -0.45), (1.0, 0.05, -0.05), (1.0, 0.0, 0.05))        # straight at the opponent, under the teeth
ARM_COMEON = ((0.35, 0.85, -0.40), (0.55, 0.75, 0.35), (0.4, 0.9, 0.25))     # flung wide, forearms turned up
ARM_PALM = ((0.55, 0.30, -0.78), (0.78, -0.60, -0.18), (0.5, -0.85, 0.0))    # the fist that is counted ON, low in front
ARM_COUNT = ((0.50, 0.38, -0.78), (0.70, -0.45, 0.50), (0.5, -0.8, 0.3))     # the counting fist, raised over it
ARM_TAP = ((0.52, 0.34, -0.79), (0.78, -0.60, 0.06), (0.5, -0.85, 0.0))      # ... and brought down on it
ARM_HIP = ((-0.25, 0.80, -0.55), (0.35, -0.55, -0.75), (0.3, -0.7, -0.6))    # fist on the hip, elbow out
ARM_BUT = ((0.70, 0.50, -0.25), (0.75, 0.30, 0.55), (0.3, 0.1, 0.95))        # "but--!": the fist up beside the chin
ARM_FLUNG = ((-0.55, 0.40, -0.73), (-0.70, 0.30, -0.65), (-0.7, 0.3, -0.65))  # the other arm thrown back
LISTEN_PIN = dict(fwd1=-40, out1=6, fwd2=-16, out2=4)           # ears laid half back: cross, not afraid

# (start, length, size) in fractions of the 2 s loop; 0.0625 = 3 frames. Ten
# syllables in three bursts, none the same length as its neighbour.
TALK = ((0.03, 0.065, 0.7), (0.105, 0.06, 0.5), (0.175, 0.10, 1.0), (0.285, 0.06, 0.6),
        (0.36, 0.17, 1.0), (0.535, 0.06, 0.55),
        (0.615, 0.075, 0.9), (0.70, 0.065, 0.75), (0.80, 0.09, 1.0), (0.895, 0.055, 0.5))
COUNTS = (0.635, 0.715, 0.825)                 # when the counting fist lands: one, two ... three
GRIND = ((0.05, 0.06, 0.3), (0.12, 0.065, 0.4), (0.215, 0.06, 0.3), (0.29, 0.06, 0.25), (0.93, 0.055, 0.3))
THUMPS = ((0.335, 0.40, 1.0), (0.405, 0.47, 0.7), (0.50, 0.585, 1.0))   # (foot leaves, foot hits, size)


def hit(u, a=0.3, b=0.65):
    """A struck pose over u in 0..1: 0 -> 1 fast with an overshoot (by u = a),
    held (to u = b), eased back to 0. Exactly 0 outside 0..1."""
    if u <= 0 or u >= 1:
        return 0.0
    if u < a:
        return flick(u / a)
    if u < b:
        return 1.0
    return 1 - ease((u - b) / (1 - b))


def pose3(*steps):
    """Blend arm poses in order: pose3(base, (pose, k), (pose, k), ...)."""
    cur = steps[0]
    for pose, k in steps[1:]:
        cur = tuple(lerp3(cur[i], pose[i], k) for i in range(3))
    return cur


ARM_COCK3 = (ARM_COCK[0], ARM_COCK[1], ARM_COCK[1])
ARM_REST3 = (ARM_REST, ARM_REST, ARM_REST)


def _squabble_talk(t, P):
    # 0.03-0.33  "you, you -- YOU!": a feint, then a jab at the opponent with
    #            the left fist, the body lunging and the LEFT EAR jabbing with it
    # 0.34-0.60  "oh come ON!": rocks back, both arms flung wide with the
    #            forearms up and shaken, ears splayed in a wide V, one long vowel
    # 0.58-0.90  "one, two ... THREE": the left fist counts on the right, the
    #            head nods each one home and the right ear's tip drops a notch a count
    # 0.90-1.00  everything snaps back to the forward stance; the loop closes
    w = 2 * pi * t
    m = said(t, TALK)
    late = said(t - 0.02, TALK)
    feint = 0.45 * hit((t - 0.045) / 0.10, 0.4, 0.6)
    jab = hit((t - 0.165) / 0.16, 0.25, 0.7)
    jab_late = hit((t - 0.185) / 0.16, 0.25, 0.7)
    come = ease((t - 0.34) / 0.06) * (1 - ease((t - 0.535) / 0.06))
    come_late = ease((t - 0.36) / 0.07) * (1 - ease((t - 0.55) / 0.06))
    count = ease((t - 0.575) / 0.05) * (1 - ease((t - 0.90) / 0.07))
    tap = sum(hit((t - b + 0.034) / 0.075, 0.45, 0.6) for b in COUNTS)       # the fist is down AT each count
    notch = sum(flick((t - b) / 0.05) for b in COUNTS) * (1 - ease((t - 0.90) / 0.06))
    shake = come * sin(2 * pi * (t - 0.34) / 0.085)                          # three shakes of the open arms

    front = 1.8 + 1.6 * jab + 0.6 * feint - 2.3 * come + 0.3 * count
    drop = 0.5 + 0.3 * jab - 0.35 * come + 0.3 * tap * count + 0.1 * m
    stand(P, drop=drop, front=front, left=0.3 * sin(w))
    lean = 14 + 8 * jab + 3 * feint - 18 * come + 3 * tap * count + 2 * count
    P.turn("torso", pitch=D(lean), yaw=D(-14) * jab - D(6) * feint, roll=D(1.5) * sin(w))
    P.turn("head", pitch=D(-0.6 * lean - 2.5 * m - 7 * come + 6 * tap * count),
           yaw=D(11) * jab + D(4) * feint + D(4) * shake, roll=D(7) * come - D(3) * count)
    brows(P, up=0.1 + 0.2 * m + 0.7 * come, worry=D(-13) * (1 - come) + D(7) * come)

    wide = (ARM_COMEON[0], lerp3(ARM_COMEON[1], (0.55, 0.75, 0.55), 0.5 + 0.5 * shake), ARM_COMEON[2])
    k = sin(4 * w)
    cock = (ARM_COCK[0], (0.75, 0.25, -0.15 + 0.10 * k + 0.08 * m), (0.75, 0.25, -0.05 + 0.10 * k))
    back = (ARM_COCK[0], (0.55, 0.30, 0.10), (0.55, 0.3, 0.2))                # the right fist cocked back while the left jabs
    beat = clamp(tap)
    arm(P, "L", *pose3(cock, (ARM_JAB, max(feint, jab)), (wide, come),
                       (tuple(lerp3(ARM_COUNT[i], ARM_TAP[i], beat) for i in range(3)), count)))
    arm(P, "R", *pose3(cock, (back, jab), (wide, come), (ARM_PALM, count)))

    # the mouth: fast and uneven; the nose shoves forward with every syllable
    teeth(P, drop=m)
    muzzle(P, push=0.45 * m, flare=0.5 * m + 0.4 * come, wiggle=5 * shake)
    # the ears. LEFT = the pointing finger: it chops forward with each syllable
    # and jabs (root 34 deg forward, the tip 30 more and stretched) with the
    # fist. RIGHT holds back, tip cocked in, during the jab, and keeps the
    # count afterwards. Both splay wide for "come ON!".
    ear(P, "L",
        fwd1=14 + 6 * m + 20 * jab + 9 * feint - 34 * come - 10 * count,
        out1=5 + 30 * come - 2 * jab,
        fwd2=8 + 14 * late * (1 - count) + 22 * jab_late + 8 * feint - 18 * come_late + 10 * tap * count,
        out2=4 + 9 * come_late - 12 * count,
        stretch=1.0 + 0.08 * jab + 0.06 * come + 0.05 * count)
    ear(P, "R",
        fwd1=10 + 5 * m - 16 * jab - 28 * come + 6 * count,
        out1=7 + 36 * come - 3 * jab,
        fwd2=12 + 12 * late * (1 - count) - 6 * jab_late - 20 * come_late + 24 * notch,
        out2=3 + 5 * come_late - 13 * jab,
        stretch=1.0 + 0.06 * come)
    P.turn("tail_1", yaw=D(12) * sin(3 * w), pitch=D(-9) * jab + D(6) * come)


def _squabble_listen(t, P):
    # fists on the hips, ears laid half back, scowling. Not calm:
    # 0.03-0.30  shakes its head, twice ("no. NO."), grinding its teeth, the
    #            ears swinging a beat behind the head
    # 0.33-0.62  THUMPS the long right foot, three times, uneven (da-da ... DUM):
    #            the foot comes up toe-high and is slapped down flat; each hit
    #            jolts the body, the ear tips and the teeth
    # 0.65-0.90  cannot stand it: lunges, ears shoot up, the left fist comes off
    #            the hip, the mouth opens on a "bu--" ... and it is talked over
    # 0.88-1.00  huffs (nose flared), fist back on the hip, ears pinned again
    w = 2 * pi * t
    shake = bump((t - 0.03) / 0.27) * sin(4 * pi * (t - 0.03) / 0.27)
    lag = bump((t - 0.055) / 0.27) * sin(4 * pi * (t - 0.055) / 0.27)
    lift = jolt = 0.0
    for s, h, a in THUMPS:
        k = (t - s) / (h - s)
        if 0 < k < 1:
            lift += a * (ease(k / 0.6) if k < 0.6 else 1 - ((k - 0.6) / 0.4) ** 2)
        k = (t - h) / 0.085
        if 0 <= k < 1:
            jolt += a * (1 - k) ** 2
    stamp = ease((t - 0.31) / 0.05) * (1 - ease((t - 0.62) / 0.06))        # while the foot is at it
    up_l = hit((t - 0.645) / 0.27, 0.3, 0.62)                             # the left ear leads the burst
    up = hit((t - 0.655) / 0.27, 0.3, 0.62)
    up_r = hit((t - 0.675) / 0.27, 0.3, 0.62)
    said_it = hit((t - 0.68) / 0.19, 0.3, 0.6)                            # the mouth: open, then cut off first
    huff = bump((t - 0.88) / 0.11)

    toss = bump((t - 0.03) / 0.27)                                        # the head shake leans away, chin up
    hips = (0.4 - 0.5 * toss - 0.6 * stamp + 2.0 * up, 0.5 * stamp, -(0.5 + 0.35 * jolt - 0.35 * up + 0.3 * huff))
    P.mv("hips", *hips)
    plant(P, "L", hips)
    plant(P, "R", hips, foot=(0.8 * lift, 0, 2.2 * lift), toe=-D(34) * lift)
    lean = 2 - 5 * toss - 5 * stamp + 3 * jolt + 13 * up - 2 * huff
    P.turn("torso", pitch=D(lean), yaw=D(-3) * shake, roll=D(2.5) * stamp)
    P.turn("head", pitch=D(-2 - 4 * toss - 3 * stamp + 3 * jolt - 8 * up + 5 * huff),
           yaw=D(14) * shake, roll=D(5) * stamp - D(3) * up)
    brows(P, up=0.1 + 0.6 * up, worry=D(-14) + D(8) * up)
    hip = (ARM_HIP[0], lerp3(ARM_HIP[1], (0.35, -0.55, -0.6), jolt), ARM_HIP[2])
    arm(P, "L", *pose3(hip, (ARM_BUT, up)))
    arm(P, "R", *hip)

    # the muzzle: the nose works through the head shake and again as the foot
    # starts; the teeth grind small, jolt with the foot and open for the "bu--"
    s = sniff((t - 0.04) / 0.22) + sniff((t - 0.30) / 0.11, 1)
    teeth(P, drop=said(t, GRIND) + 0.5 * jolt + 0.95 * said_it)
    muzzle(P, down=0.35 * s, wiggle=8 * s * (1 if t < 0.15 else -1), push=0.45 * said_it,
           flare=0.8 * s + 0.5 * said_it + 0.9 * huff)
    # the ears: half pinned; each twitches on its own (a quick flick up and
    # back); they swing behind the head shake; the tips jolt with the foot;
    # both shoot bolt upright for the burst (left first) and are slapped back
    # down, past the pin, when it fails
    for side, u, twitches, d in (("L", up_l, (0.325, 0.60), 0.0), ("R", up_r, (0.44, 0.905), 1.0)):
        tw = sum(bump((t - at) / 0.075) for at in twitches)
        tw_late = sum(bump((t - at - 0.02) / 0.075) for at in twitches)
        pin = 1 - u + 0.22 * huff
        swing = side_sign(side) * lag
        ear(P, side,
            fwd1=(LISTEN_PIN["fwd1"] + 7 * d) * pin + 9 * u + 16 * tw + 8 * jolt,
            out1=(LISTEN_PIN["out1"] + 3 * d) * pin + PERK["out1"] * u + 10 * swing,
            fwd2=(LISTEN_PIN["fwd2"] - 4 * d) * pin + 5 * u + 24 * tw_late + 16 * jolt,
            out2=LISTEN_PIN["out2"] * pin + PERK["out2"] * u + 7 * swing,
            stretch=1.0 + 0.10 * u)
    P.turn("tail_1", yaw=D(14) * shake + D(9) * sin(4 * w) * stamp, pitch=D(-10) * jolt - D(12) * up)


def _squabble_interject(t, P):
    # "but--!" in 14 frames, rest to rest: a dip (frames 0-2), then a start off
    # the ground and INTO the opponent: the left fist up beside the chin, the
    # right arm thrown back, ears shot bolt upright and stretched (left first),
    # teeth bared, nose shoved forward. Held 4 frames; lands; back to rest.
    a = out3((t - 0.08) / 0.2) * (1 - ease((t - 0.62) / 0.34))
    a_r = out3((t - 0.13) / 0.2) * (1 - ease((t - 0.62) / 0.34))
    dip = bump(t / 0.2)
    air = clamp((t - 0.14) / 0.42)
    hop = 2.4 * sin(pi * air) if 0.14 < t < 0.56 else 0.0
    land = bump((t - 0.56) / 0.3)
    h = hop - 0.9 * dip * (1 - ease((t - 0.12) / 0.06)) - 0.6 * land
    fwd = 2.2 * a
    P.mv("hips", fwd, 0, h)
    up = max(hop - 0.2, 0.0)
    for side in ("L", "R"):
        # the toes hang as far as the height under them allows (legs_air would
        # snap the foot on the first airborne frame of so small a hop)
        plant(P, side, (fwd, 0, h), foot=(0.5 * fwd * sin(pi * air) if up else 0.0, 0, up),
              toe=math.asin(clamp(0.8 * up / FOOT_LEN)))
    lean = 5 * dip + 16 * a + 3 * land
    P.turn("torso", pitch=D(lean), yaw=D(-6) * a)
    P.turn("head", pitch=D(-0.6 * lean - 3 * a), yaw=D(5) * a)
    brows(P, up=0.5 * a, worry=D(-11) * a)
    arm(P, "L", *pose3(ARM_REST3, (ARM_BUT, a)))
    arm(P, "R", *pose3(ARM_REST3, (ARM_FLUNG, a)))
    said_it = out3((t - 0.10) / 0.15) * (1 - ease((t - 0.52) / 0.26))
    teeth(P, drop=said_it)
    muzzle(P, push=0.5 * said_it, flare=said_it)
    for side, u in (("L", a), ("R", a_r)):
        d = 0.0 if side == "L" else 1.0
        ear(P, side, fwd1=-16 * dip * (1 - u) + (9 - 3 * d) * u + 8 * land,
            out1=(PERK["out1"] + 2 * d) * u,
            fwd2=-8 * dip * (1 - u) + 4 * u + 20 * land,
            out2=(PERK["out2"] + 4 * d) * u,
            stretch=1.0 + 0.13 * u)
    P.turn("tail_1", pitch=D(-14) * a)


# ---- the muzzle one-shots (addon: muzzle bones only; rest at both ends)
def _nose_twitch(t, P):
    # two quick twitches, the second smaller; the teeth swing under the nose
    s = sniff(t / 0.55, 1) + 0.7 * sniff((t - 0.45) / 0.5, 1)
    muzzle(P, down=0.4 * s, wiggle=9 * s * (1 if t < 0.5 else -1), flare=s)


WORD = ((0.03, 0.2, 1.0), (0.25, 0.15, 0.55), (0.42, 0.17, 0.8), (0.64, 0.28, 1.0))


def _teeth_chatter(t, P):
    # four syllables, uneven: a word said without changing the body clip
    m = said(t, WORD)
    teeth(P, drop=m)
    muzzle(P, push=0.4 * m, flare=0.45 * m)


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
MUZZLE = {"channel": "addon"}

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
    # replace the shared clips of these names (FR-10b, FR-13): same seconds, same loop flag
    ("speak",          2.5,  True,  _speak,          SIG),
    ("react-surprise", 0.30, False, _react_surprise, SIG),
    ("react-concern",  1.2,  False, _react_concern,  SIG),
    ("change-of-mind", 0.70, False, _change_of_mind, SIG),
    ("scramble-run",   0.48, True,  _scramble_run,   SIG),
    # the huddle (FR-16): two 2 s loops the runtime cross-fades between, and a 14-frame one-shot
    ("squabble-talk",      2.0, True,  _squabble_talk,      SIG),
    ("squabble-listen",    2.0, True,  _squabble_listen,    SIG),
    ("squabble-interject", 0.6, False, _squabble_interject, SIG),
    ("ears-perk",   0.4,  False, _ears_perk,   EARS),
    ("ears-pinned", 0.3,  False, _ears_pinned, EARS),
    ("ears-fold",   0.55, False, _ears_fold,   EARS),
    ("ears-think",       0.5,  False, _ears_think,      EARS),
    ("ears-compare",     0.5,  False, _ears_compare,    EARS),
    # held while a sign is out: `sign_hand` is the hand the sign is in
    ("ears-sweep",       0.45, False, _ears_sweep("R"), dict(EARS, sign_hand="R")),
    ("ears-sweep-left",  0.45, False, _ears_sweep("L"), dict(EARS, sign_hand="L")),
    # muzzle one-shots (FR-13): add-on bones `muzzle` and `teeth` only, not held
    ("nose-twitch",      0.5,  False, _nose_twitch,     MUZZLE),
    ("teeth-chatter",    0.6,  False, _teeth_chatter,   MUZZLE),
]

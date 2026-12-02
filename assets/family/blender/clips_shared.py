"""The 25 shared family clips (plan FK4), authored once and embedded in every
family GLB byte for byte (FK3).

Imported by build_character.py. Each clip is a pose function `fn(t, P)`:
t runs 0..1 over the clip, P is a lib.Poser. Definitions, loop flags and
durations are docs/design/family/rig/FAMILY-RIG.md section 5.1; the build
rounds each duration to whole frames at 24 fps (as that section says).

RULES (checked by the build and by packages/stage/src/family-contract.ts)
- body clips key core bones other than eyes, tele_*, sockets, mouth and
  screen_card; never `helmet` (it is free for a character's own head-gear);
  never `root` (jumps move `hips`, as Hazbot's do); never a brow's SCALE.
- sign clips key only the arm chains: arm_upper_*, arm_lower_*, hand_*
  (rotation), and in thrust-sign ALONE also tele_* and hand_* translation.
- blink keys only the eye bones' scale.
- one-shots start from the rest pose unless META says `from`; loops close.
- a shared clip never keys a character's add-on bones.

SIDES. The plan fixes the library at exactly 25 animations, so a sided clip
cannot be baked twice under two names. Instead:
- SIGN clips (produce-sign, sign-hold, rest-sign, raise-sign, flip-sign,
  thrust-sign) bake BOTH arms, each doing the hold on its own side, mirror
  images. The runtime plays the tracks of the holding arm only (keep tracks
  whose node ends in the holding side's suffix; `sign.arm_bones` in the
  manifest lists them). No mirroring arithmetic is needed.
- swap-hands is authored RIGHT -> LEFT (right arm hold -> hand-over -> rest,
  left arm rest -> hand-over -> hold) and is symmetric in time, so playing it
  BACKWARDS is the LEFT -> RIGHT swap.
- point, indicate-region and look-at-neighbour gesture with / toward the
  character's LEFT, as Hazbot's do; the stage turns the character. The left
  arm is therefore the free arm of the default (right-hand) sign hold.
"""
import math
from mathutils import Quaternion, Vector

from lib import (D, TELE_STROKE, Y, Z, arm, brows, bump, clamp, ease, mix_reach, out3, plant,
                 reach, rest_reach, side_sign, stand)

sin, cos, pi = math.sin, math.cos, math.pi

REST_ARM = (0.0, sin(D(28.0)), -cos(D(28.0)))     # Hazbot's arm: 28 degrees out
GESTURE = "L"                     # the gesturing arm of point / indicate-region
POINT_DIR = (1.00, 0.05, 0.18)    # (front, out, up) at the held pose -- Hazbot's
REGION_DIR = (1.0, 0.30, 0.30)    # Hazbot's

# ---- sign poses, in `reach` terms: left-arm coordinates (front, OUT, up), au.
# `grip` is where the socket (the pole) sits; `pole` is the socket's +Y.
HOLD = {"grip": (4.0, 23.0, 21.5), "hand": (0.35, 0.94, 0.0), "pole": (0, 0, 1), "elbow": (-0.2, 0.3, -0.9)}
LOW = {"grip": (3.5, 20.0, 15.5), "hand": (0.5, 0.85, 0.0), "pole": (0, 0, 1), "elbow": (-0.5, 0.5, -0.5)}
BEHIND = {"grip": (-7.5, 11.5, 17.0), "hand": (-0.6, 0.6, -0.5), "pole": (0.25, 0.25, 1), "elbow": (-0.6, 0.7, -0.2)}
# HIGH: upper arm straight out to the side, forearm up and 27 degrees outward so it
# clears a head 16 au wide; the wrist is bent so the pole stays upright
HIGH = {"grip": (1.84, 20.96, 31.74), "hand": (0.3, 0.95, 0.0), "pole": (0, 0, 1), "elbow": (0.0, 0.8, -0.6)}
GIVE = {"grip": (10.5, 0.0, 22.0), "hand": (0.5, -0.85, 0.0), "pole": (0, 0, 1), "elbow": (0.2, 0.6, -0.75)}
TAKE = {"grip": (10.5, 0.0, 18.5), "hand": (0.5, -0.85, 0.0), "pole": (0, 0, 1), "elbow": (0.2, 0.6, -0.75)}
SWAP_CONTACT = 0.5                # t at which both hands are on the pole


def sign_reach(P, side, pose):
    reach(P, side, pose["grip"], pose["hand"], pose["pole"], pose["elbow"])


def lifted(pose, up=0.0, out=0.0, swing=0.0):
    """A sign pose nudged: grip raised / moved out (au), hand swung about the pole (radians)."""
    g, h = pose["grip"], Vector(pose["hand"])
    if swing:
        h = Quaternion(Vector(pose["pole"]).normalized(), swing) @ h
    return dict(pose, grip=(g[0], g[1] + out, g[2] + up), hand=tuple(h))


# ------------------------------------------------------------------ body clips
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


def _gait(P, w, stride, lift, tuck, pump):
    for side in ("L", "R"):
        ph = w + (0 if side == "L" else pi)
        swing = sin(ph)
        up = Vector((stride * swing, 0, -1)).normalized()
        P.aim(f"leg_upper_{side}", up)
        P.aim(f"leg_lower_{side}", up + Vector((-0.25 - tuck * (1 + cos(ph)) / 2, 0, 0)))
        P.aim(f"foot_{side}", Quaternion(Y, D(lift) * (1 + cos(ph)) / 2) @ P.FOOT_DIR)
        a = -swing                                   # arms pump against the legs
        arm(P, side, (pump * a, 0.36, -0.75), (0.75 + 0.2 * a, 0.2, -0.25 + 0.3 * a))


def _travel(t, P):
    # an airborne scamper: the stage moves the character; this keeps it busy (Hazbot's)
    w = 2 * pi * t
    P.mv("hips", 0, 0, 0.3 + 0.45 * (1 - cos(2 * w)) / 2)
    P.turn("torso", pitch=D(13) + D(2) * sin(2 * w))
    P.turn("head", pitch=D(-9) + D(1.5) * sin(2 * w + 0.6))
    _gait(P, w, 0.6, 12, 0.55, 0.55)


def _scramble_run(t, P):
    # flat out: body pitched well forward, long stride, head held up to keep the face on the viewer
    w = 2 * pi * t
    P.mv("hips", 0.6, 0, 0.2 + 0.7 * (1 - cos(2 * w)) / 2)
    P.turn("torso", pitch=D(27) + D(3) * sin(2 * w), roll=D(3) * sin(w))
    P.turn("head", pitch=D(-21) + D(2) * sin(2 * w + 0.6))
    _gait(P, w, 0.95, 22, 0.8, 0.8)
    brows(P, up=0.4)


def _skid_stop(t, P):
    # heels in, lean back, rock upright
    a = ease(t / 0.3) * (1 - ease((t - 0.42) / 0.5))
    rock = bump((t - 0.6) / 0.4)
    P.turn("torso", pitch=D(-15) * a + D(5) * rock)
    P.turn("head", pitch=D(8) * a - D(3) * rock)
    P.mv("hips", -1.3 * a + 0.3 * rock, 0, -1.1 * a)
    for side in ("L", "R"):
        plant(P, side, (-1.3 * a + 0.3 * rock, 0, -1.1 * a), toe=D(-22) * a)
        arm(P, side, (0.55, 0.55, -0.6), (0.9, 0.3, 0.1), blend=a)
    brows(P, up=0.5 * a)


def _settle_shuffle(t, P):
    # two small steps onto the slot: left foot, then right
    lift_l, lift_r = bump(t / 0.5), bump((t - 0.5) / 0.5)
    sway = 0.45 * (lift_l - lift_r)
    drop = 0.15 * (lift_l + lift_r)
    P.mv("hips", 0, -sway, -drop)
    P.turn("torso", roll=D(2.5) * (lift_r - lift_l))
    plant(P, "L", (0, -sway, -drop), foot=(0, 0, 0.9 * lift_l))
    plant(P, "R", (0, -sway, -drop), foot=(0, 0, 0.9 * lift_r))
    for side in ("L", "R"):
        arm(P, side, (0.1, 0.55, -0.83), blend=0.5 * (lift_l + lift_r))


def _eager_idle(t, P):
    # plain breathless stand: quick breathing, weight shifting, hands not quite still
    w = 2 * pi * t
    pant = (1 - cos(6 * w)) / 2
    shift = 0.5 * sin(w)
    P.mv("hips", 0.3, shift, -0.3 * pant)
    for side in ("L", "R"):
        plant(P, side, (0.3, shift, -0.3 * pant))
    P.turn("torso", pitch=D(5) + D(1.5) * sin(6 * w), roll=D(1.5) * sin(w))
    P.turn("head", pitch=D(-4) + D(1.5) * sin(6 * w + 0.8), roll=D(2) * sin(w), yaw=D(4) * sin(2 * w))
    brows(P, up=0.3 + 0.1 * sin(2 * w))
    for side in ("L", "R"):
        k = sin(2 * w + (0 if side == "L" else 1.3))
        arm(P, side, (0.2, 0.5, -0.84), (0.6, 0.3, -0.5 + 0.12 * k + 0.05 * pant))


def _look_at_neighbour(t, P):
    # head and shoulders turn to the neighbour on the character's LEFT; holdable
    e = out3(t / 0.8) + 0.05 * bump((t - 0.5) / 0.5)
    P.turn("torso", yaw=D(13) * e, roll=D(-2) * e)
    P.turn("head", yaw=D(34) * e, roll=D(4) * e, pitch=D(-2) * e)
    stand(P, drop=0.2 * e, left=0.4 * e)
    arm(P, "L", (-0.15, 0.5, -0.85), blend=clamp(e))
    arm(P, "R", (0.2, 0.42, -0.88), blend=clamp(e))
    brows(P, up=0.3 * e)


def _point(t, P):
    # the free (left) arm snaps out toward a target; holdable. Hazbot's point,
    # compressed to 0.25 s (no telegraph, one small overshoot) and WITHOUT its
    # telescoping wrist: the family has no rod on the hand (lib.add_telescope).
    g, o = GESTURE, ("R" if GESTURE == "L" else "L")
    s = side_sign(g)
    e = out3(t / 0.75)
    over = 0.16 * bump((t - 0.4) / 0.6)
    unfold = out3(t / 0.85)
    P.turn("torso", pitch=D(5) * e, yaw=-s * D(9) * e)
    P.turn("head", yaw=s * D(7) * e, pitch=D(-2) * e)
    d = (POINT_DIR[0], POINT_DIR[1], POINT_DIR[2] + over)
    arm(P, g, (d[0], d[1], d[2] - 0.5 * (1 - unfold)),
        (0.55 + 0.45 * unfold, d[1] + 0.25 * (1 - unfold), d[2] + 0.75 * (1 - unfold)),
        d, blend=e)
    arm(P, o, (-0.28, 0.5, -0.82), blend=e)          # counterbalance
    stand(P, drop=0.35 * e)
    brows(P, up=0.3 * e)


def _look_hold(t, P):
    e = out3(t / 0.8) + 0.06 * bump((t - 0.5) / 0.5)
    stand(P, drop=0.55 * e, front=0.5 * e)
    P.turn("torso", pitch=D(9) * e)
    P.turn("head", pitch=D(-3) * e, roll=D(7) * e)
    brows(P, up=0.55 * e)
    for side in ("L", "R"):
        arm(P, side, (0.25, 0.42, -0.87), (0.75, 0.05, -0.2), blend=clamp(e))


def _speak(t, P):
    # the family never speaks: this is the wordless "offer" -- lean in, chest forward, a bob
    w = 2 * pi * t
    beat = (1 - cos(2 * w)) / 2
    stand(P, drop=0.25 * beat, front=0.6)
    P.turn("torso", pitch=D(6) + D(1.5) * beat, yaw=D(2.5) * sin(w))
    P.turn("head", pitch=D(-5) + D(3) * sin(2 * w), roll=D(2.5) * sin(w))
    brows(P, up=0.3 + 0.2 * beat)
    for side in ("L", "R"):
        k = sin(2 * w + (0 if side == "L" else pi))
        arm(P, side, (0.25, 0.5, -0.83), (0.75, 0.3, -0.25 + 0.15 * k))


def _indicate_region(t, P):
    # reach out, draw one wide circle round the area, finish open-armed; holdable
    # (Hazbot's, without the telescoping wrist)
    g, o = GESTURE, ("R" if GESTURE == "L" else "L")
    s = side_sign(g)
    e = out3(t / 0.22)
    c = clamp((t - 0.18) / 0.6)
    th = 2 * pi * ease(c)
    a = bump(c)
    d = (REGION_DIR[0], REGION_DIR[1] + 0.5 * a * sin(th), REGION_DIR[2] + 0.3 * a * (1 - cos(th)))
    arm(P, g, d, blend=e)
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
            P.aim(f"foot_{side}", Quaternion(Y, D(20) * tuck) @ P.FOOT_DIR)


def _react_positive(t, P):
    # crouch, one happy hop with the arms flung out, land, settle to rest (Hazbot's)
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
    brows(P, up=0.6 * a)


def _react_concern(t, P):
    # shrink back, hands to the chin, brows worried; returns to rest (Hazbot's)
    c = ease(t / 0.22) * (1 - ease((t - 0.72) / 0.26))
    stand(P, drop=0.5 * c, front=-0.4 * c)
    P.turn("torso", pitch=D(-5) * c)
    P.turn("head", pitch=D(7) * c, roll=D(6) * c)
    brows(P, up=0.35 * c, worry=D(16) * c)
    for side in ("L", "R"):
        arm(P, side, (0.45, 0.35, -0.8), (0.75, -0.4, 0.55), blend=c)


def _react_surprise(t, P):
    # pop and freeze: a start, held, let go
    a = out3(t / 0.3) * (1 - ease((t - 0.72) / 0.28))
    hop = bump(t / 0.55)
    _hop_legs(P, 0.9 * hop, hop)
    P.turn("torso", pitch=D(-5) * a)
    P.turn("head", pitch=D(-7) * a)
    for side in ("L", "R"):
        arm(P, side, (0.15, 0.9, -0.1), (0.35, 0.8, 0.45), blend=a)
    brows(P, up=0.9 * a)


def _change_of_mind(t, P):
    # stillness, the head tilts up and to the left while the board's back is out,
    # then a small pop as the new face comes round
    tilt = ease(t / 0.22) * (1 - ease((t - 0.6) / 0.18))
    pop = bump((t - 0.72) / 0.28)
    _hop_legs(P, 0.7 * pop - 0.25 * tilt, pop)
    P.turn("head", pitch=D(-9) * tilt - D(4) * pop, yaw=D(14) * tilt, roll=D(6) * tilt)
    P.turn("torso", pitch=D(-2) * tilt + D(3) * pop)
    brows(P, up=0.5 * tilt + 0.6 * pop)
    arm(P, "L", (0.3, 0.4, -0.86), (0.7, -0.1, 0.35), blend=tilt)     # free hand toward the chin


def _celebrate(t, P):
    # two jumps, the second higher, arms in a V the whole time; returns to rest (Hazbot's)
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
    brows(P, up=0.7 * a)


def _go_home(t, P):
    # arms tuck, a glance at the way out (the character's left = the viewer's right), a wind-up
    glance = ease(t / 0.3) * (1 - ease((t - 0.66) / 0.3))
    wind = bump((t - 0.25) / 0.75)
    stand(P, drop=0.9 * wind, front=-0.3 * wind)
    P.turn("torso", pitch=D(8) * wind, yaw=D(8) * glance)
    P.turn("head", yaw=D(30) * glance, pitch=D(-3) * wind)
    brows(P, up=0.3 * glance)
    for side in ("L", "R"):
        arm(P, side, (-0.1, 0.35, -0.93), (0.55, 0.15, -0.55), blend=max(glance, wind))


# ------------------------------------------------------------------ sign clips
def _both(P, pose_fn):
    for side in ("L", "R"):
        sign_reach(P, side, pose_fn(side))


def _produce_sign(t, P):
    # from behind the back out to the side hold, with a small overshoot upward
    rest = rest_reach(P)
    if t < 0.36:
        pose = mix_reach(rest, BEHIND, out3(t / 0.36))
    else:
        pose = lifted(mix_reach(BEHIND, HOLD, out3((t - 0.36) / 0.5)), up=1.0 * bump((t - 0.6) / 0.4))
    _both(P, lambda side: pose)


def _sign_hold(t, P):
    # the side hold, breathing. Height, tilt and sway of the stance are the runtime's.
    w = 2 * pi * t
    _both(P, lambda side: lifted(HOLD, up=0.25 * sin(w), swing=D(1.5) * sin(w)))


def _rest_sign(t, P):
    # hold -> pole lowered beside the foot
    _both(P, lambda side: mix_reach(HOLD, LOW, ease(t)))


def _raise_sign(t, P):
    # lowered -> the hold, with a small overshoot
    _both(P, lambda side: lifted(mix_reach(LOW, HOLD, out3(t)), up=0.8 * bump((t - 0.4) / 0.6)))


def _flip_sign(t, P):
    # a wrist accent only: the board's half turn is the prop's
    k = bump(t) * sin(2 * pi * t)
    _both(P, lambda side: lifted(HOLD, up=0.6 * bump(t), swing=D(26) * k))


def _swap_hands(t, P):
    # RIGHT -> LEFT: both hands meet on the pole in front of the chest at t = 0.5.
    # Symmetric in time, so the reversed clip is the LEFT -> RIGHT swap.
    k = ease(1 - abs(2 * t - 1))                      # 0 -> 1 -> 0, peak at the contact
    rest = rest_reach(P)
    sign_reach(P, "R", mix_reach(HOLD if t < SWAP_CONTACT else rest, GIVE, k))
    sign_reach(P, "L", mix_reach(rest if t < SWAP_CONTACT else HOLD, TAKE, k))


def thrust_extension(t):
    """0..1: how far the telescope is out at t."""
    return out3((t - 0.2) / 0.2) * (1 - ease((t - 0.7) / 0.22)) * (1 - 0.04 * bump((t - 0.4) / 0.3) * sin(10 * pi * t))


def _thrust_sign(t, P):
    # the flourish: dip, thrust the sign high with the forearm telescoping, wobble, retract
    if t < 0.14:
        pose = lifted(HOLD, up=-1.6 * bump(t / 0.14))
    elif t < 0.74:
        k = out3((t - 0.14) / 0.22)
        wobble = bump((t - 0.36) / 0.38) * sin(10 * pi * t)
        pose = lifted(mix_reach(HOLD, HIGH, k), out=0.5 * wobble)
    else:
        pose = mix_reach(HIGH, HOLD, ease((t - 0.74) / 0.26))
    ext = thrust_extension(t)
    for side in ("L", "R"):
        sign_reach(P, side, pose)
        # tele_* is a sibling of hand_* (Amendment F0-a): slide both by the same amount
        P.slide(f"tele_{side}", TELE_STROKE * ext)
        P.slide(f"hand_{side}", TELE_STROKE * ext)


# -------------------------------------------------------------------- eye clip
def _blink(t, P):
    # the ONLY clip that keys eye bones: quick close, brief hold, open (Hazbot's).
    # Eye-bone local Z is up, so this squashes the eye to a line.
    v = min(1.0, sin(pi * t) * 1.6)
    for bone in ("eye_L", "eye_R"):
        P.scale(bone, 1, 1, 1 - 0.88 * v)


BODY = {"channel": "body"}
SIGN = {"channel": "sign", "sided": "both-arms"}

# name, seconds per FAMILY-RIG.md 5.1, loop, pose function, extras for the sidecar.
#   held: the runtime holds the last frame          from/to: the pose it starts / ends in
#   sided: "left" = gestures to / with the character's left; "both-arms" = see SIDES above
SHARED = [
    ("idle",              4.0,  True,  _idle,              BODY),
    ("travel",            0.8,  True,  _travel,            BODY),
    ("point",             0.25, False, _point,             dict(BODY, held=True, sided="left")),
    ("look-hold",         0.20, False, _look_hold,         dict(BODY, held=True)),
    ("speak",             2.5,  True,  _speak,             BODY),
    ("indicate-region",   1.6,  False, _indicate_region,   dict(BODY, held=True, sided="left")),
    ("react-positive",    1.0,  False, _react_positive,    BODY),
    ("react-concern",     1.2,  False, _react_concern,     BODY),
    ("celebrate",         1.6,  False, _celebrate,         BODY),
    ("go-home",           0.8,  False, _go_home,           BODY),
    ("scramble-run",      0.48, True,  _scramble_run,      BODY),
    ("skid-stop",         0.25, False, _skid_stop,         BODY),
    ("settle-shuffle",    0.35, False, _settle_shuffle,    BODY),
    ("eager-idle",        3.0,  True,  _eager_idle,        BODY),
    ("look-at-neighbour", 0.25, False, _look_at_neighbour, dict(BODY, held=True, sided="left")),
    ("react-surprise",    0.30, False, _react_surprise,    BODY),
    ("change-of-mind",    0.70, False, _change_of_mind,    BODY),
    ("produce-sign",      0.30, False, _produce_sign,      dict(SIGN, held=True, to="sign-hold")),
    ("sign-hold",         3.0,  True,  _sign_hold,         dict(SIGN, **{"from": "sign-hold"})),
    ("raise-sign",        0.25, False, _raise_sign,        dict(SIGN, held=True, **{"from": "rest-sign", "to": "sign-hold"})),
    ("rest-sign",         0.20, False, _rest_sign,         dict(SIGN, held=True, **{"from": "sign-hold", "to": "rest-sign"})),
    ("flip-sign",         0.30, False, _flip_sign,         dict(SIGN, **{"from": "sign-hold", "to": "sign-hold"})),
    ("swap-hands",        0.6,  False, _swap_hands,        {"channel": "sign", "sided": "right-to-left",
                                                            "from": "sign-hold", "to": "sign-hold",
                                                            "contact": SWAP_CONTACT}),
    ("thrust-sign",       0.9,  False, _thrust_sign,       dict(SIGN, telescope=True, **{"from": "sign-hold", "to": "sign-hold"})),
    ("blink",             0.35, False, _blink,             {"channel": "eye"}),
]

"""Builds ../scramble-storyboard.svg. Run: python3 storyboard.py && rsvg-convert ..."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from standins import *

G = 734                      # ground line = top edge of the sim bottom bar: 800 - 65 - 1 (wildfire-model common.scss)
X = dict(post=640, croc=749, chick=845, rabbit=941, mole=1037, hedge=1133)
CX0, CY0, CW, CH, K = 595, 330, 670, 470, 0.62
PW, PH = CW * K, CH * K
GUT, CAP, TOP = 18, 44, 70
COLS = 5

def arrow(d, dash=True, w=3.2, col=INK):
    da = 'stroke-dasharray="9 6"' if dash else ""
    return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" {da} stroke-linecap="round" marker-end="url(#ah)"/>'

def burst(x, y, r=16):
    import math
    pts = []
    for i in range(16):
        a = math.pi * 2 * i / 16
        rr = r if i % 2 == 0 else r * 0.5
        pts.append(f"{x+rr*math.cos(a):.1f},{y+rr*math.sin(a):.1f}")
    return f'<polygon points="{" ".join(pts)}" fill="#EDE600" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'

def puff(x, y, s=1.0, n=4):
    out = []
    for i in range(n):
        dx = (i - (n - 1) / 2) * 14 * s
        out.append(f'<circle cx="{x+dx}" cy="{y-6*s-(i%2)*6*s}" r="{9*s}" fill="#E8DCC8" stroke="{INK}" stroke-width="2"/>')
    return "".join(out)

def lines(x, y, n=3, length=26, gap=9, dx=1):
    return "".join(f'<path d="M{x},{y+i*gap} l{dx*length},0" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>' for i in range(n))

def bang(x, y):
    return (f'<g transform="translate({x},{y})"><rect x="-4" y="-26" width="8" height="18" rx="4" fill="{INK}"/>'
            f'<circle cy="0" r="4.5" fill="{INK}"/></g>')

def arcs(x, y, r=12, n=2):  # small motion arcs either side (wobble / twitch)
    return "".join(f'<path d="M{x-r-i*6},{y-r} q{-6},{r} 0,{2*r} M{x+r+i*6},{y-r} q6,{r} 0,{2*r}" fill="none" stroke="{INK}" stroke-width="2.2" stroke-linecap="round"/>' for i in range(n))

def stage_bg():
    out = [f'<rect x="0" y="0" width="1280" height="{G}" fill="#A9B1B6"/>',
           f'<rect x="0" y="{G}" width="1280" height="{800-G}" fill="#5E676C"/>',
           f'<line x1="0" y1="{G}" x2="1280" y2="{G}" stroke="{INK}" stroke-width="3"/>']
    for bx in (60, 180, 300, 420, 540, 660):
        out.append(f'<rect x="{bx}" y="{G+30}" width="90" height="36" rx="8" fill="#7E888E"/>')
    for k, x in X.items():
        out.append(f'<line x1="{x}" y1="{G+4}" x2="{x}" y2="{G+16}" stroke="#E6EAEC" stroke-width="3"/>')
    return "".join(out)

def post(x, show=True, h=1.0):
    if not show:
        return ""
    return (f'<rect x="{x-3}" y="{G-110*h}" width="6" height="{110*h}" fill="#C9CFDA" stroke="{INK}" stroke-width="2"/>'
            f'<rect x="{x-26}" y="{G-150*h}" width="52" height="44" rx="7" fill="#FFFFFF" stroke="{INK}" stroke-width="3"/>'
            f'<text x="{x}" y="{G-118*h}" text-anchor="middle" font-family="Helvetica" font-weight="700" font-size="30" fill="{INK}">?</text>')

panels = []

def P(time, cap, body):
    panels.append((time, cap, body))

# ---- P1 0.00-0.30: croc slides in low from the right; rabbit's first hop leaves the right edge
P("0.00–0.30 s", "Croc slides in low; Rabbit's first hop",
  croc_prone(1010, G) + lines(1090, G - 26, 3, 40) +
  arrow(f"M960,{G-40} L790,{G-40}") +
  char("rabbit", 1225, G - 150, gaze=(-1, 0), lean=-14) +
  arrow(f"M1300,{G-60} Q1250,{G-260} 1150,{G-120}"))

# ---- P2 0.60: rabbit lands hop 1, launches hop 2 (overshoot); egg falls; ball enters
P("0.45–0.60 s", "Egg drops from above; Hedgehog rolls in",
  croc_prone(820, G) + lines(900, G - 26, 3, 34) +
  char("rabbit", 1125, G, gaze=(-1, -0.2), lean=-6) +
  arrow(f"M1110,{G-130} Q1000,{G-260} 860,{G-110}") +
  egg(845, 450) + arrow(f"M845,{CY0+2} L845,390", dash=False) +
  arrow(f"M845,470 L845,{G-80}") +
  f'<ellipse cx="845" cy="{G-2}" rx="16" ry="4" fill="#6E777C"/>' +
  hedge_ball(1262, G, rot=30) + arrow(f"M1250,{G-80} L1190,{G-80}"))

# ---- P3 0.80: rabbit overshoots to the egg's landing spot, sees it coming (near miss 1); croc skids
P("0.75–0.85 s", "Rabbit overshoots — right under the egg",
  croc_prone(760, G, skid=True) + puff(800, G, 1.0) +
  f'<path d="M842,{G-30} q14,-14 0,-28 q-14,-14 0,-28" fill="none" stroke="{INK}" stroke-width="2.4"/>' +
  char("rabbit", 852, G, gaze=(0, -1), mood="wide") + bang(908, G - 130) +
  egg(848, 620, rot=8) +
  f'<ellipse cx="848" cy="{G-2}" rx="26" ry="6" fill="#6E777C"/>' +
  hedge_ball(1180, G, rot=120) + lines(1220, G - 40, 3, 26))

# ---- P4 1.00: rabbit hops back; egg lands where it stood; croc stopped
P("0.85–1.00 s", "Hop back! Egg lands where Rabbit stood",
  char("croc", X["croc"], G, gaze=(1, 0)) + puff(712, G, 0.7, 2) +
  egg(845, G) + f'<path d="M806,{G-6} l-14,-8 M884,{G-6} l14,-8 M812,{G-30} l-14,-4 M878,{G-30} l14,-4" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>' +
  char("rabbit", 946, G - 70, gaze=(-1, 0.4), lean=10) +
  arrow(f"M866,{G-120} Q900,{G-190} 940,{G-150}") +
  hedge_ball(1080, G, rot=230) + lines(1118, G - 40, 3, 24))

# ---- P5 1.05-1.15: mole pops up under the rolling ball — ball launched (collision 1)
P("1.05–1.15 s", "Mole pops up under the ball — boing",
  char("croc", X["croc"], G, gaze=(1, -0.4)) +
  egg(845, G, rot=-10) + arcs(845, G - 40, 26, 1) +
  char("rabbit", X["rabbit"], G, gaze=(1, -0.6)) +
  f'<clipPath id="gm5"><rect x="0" y="0" width="1280" height="{G}"/></clipPath>' +
  puff(X["mole"] - 52, G + 2, 0.8, 2) + puff(X["mole"] + 52, G + 2, 0.8, 2) +
  f'<g clip-path="url(#gm5)">{char("mole", X["mole"], G + 10, gaze=(0, -1), mood="wide")}</g>' +
  hedge_ball(1056, G - 104, rot=300) +
  burst(1030, G - 74, 14) +
  arrow(f"M1080,{G-170} Q1120,{G-230} 1135,{G-90}"))

# ---- P6 1.45: chick hatches; ball comes down at S5; mole dizzy
P("1.40–1.65 s", "Chick hatches; ball lands, bounces",
  char("croc", X["croc"], G, gaze=(1, 0)) +
  char("chick", X["chick"], G, gaze=(0, 0), mood="wide") +
  shell_half(808, G, -20) + arrow(f"M824,{G-14} Q800,{G-40} 788,{G-20}") +
  f'<path d="M828,{G-74} l-8,-10 M845,{G-80} l0,-12 M862,{G-74} l8,-10" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>' +
  char("rabbit", X["rabbit"], G, gaze=(-1, 0)) +
  char("mole", X["mole"], G, mood="dizzy", lean=-6) +
  f'<path d="M1020,{G-82} q16,-12 32,0" fill="none" stroke="{INK}" stroke-width="2.4"/>' +
  hedge_ball(X["hedge"], G, rot=20) +
  f'<path d="M1110,{G-76} q24,-22 46,0" fill="none" stroke="{INK}" stroke-width="2.4" stroke-dasharray="6 5"/>')

# ---- P7 1.70-2.30: the jostle
P("1.70–2.30 s", "Jostle: Chick vs Rabbit; Mole meets Hedgehog",
  char("croc", X["croc"], G, gaze=(1, 0)) +
  char("chick", X["chick"] + 14, G - 14, gaze=(1, 0), lean=12) +
  char("rabbit", X["rabbit"] - 6, G, gaze=(-1, 0), lean=-10) +
  burst(892, G - 58, 11) +
  arrow(f"M800,{G-86} L830,{G-86}", dash=False, w=2.6) +
  char("mole", X["mole"] + 8, G, gaze=(1, 0), mood="squint", lean=14) +
  char("hedge", X["hedge"], G, gaze=(-1, 0), mood="wide", sx=1.0) +
  f'<path d="M1090,{G-86} l-10,-10 M1133,{G-96} l0,-14 M1176,{G-86} l10,-10" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>')

# ---- P8 2.30-2.75: croc thumps tail; freeze; heads snap to the student (hedgehog last)
P("2.30–2.75 s", "Croc's tail thump → all snap to the student",
  char("croc", X["croc"], G, gaze=(0, 0.3), mood="wide") +
  f'<path d="M812,{G-6} l12,-12 M818,{G+2} l16,-2" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>' +
  char("chick", X["chick"], G, gaze=(0, 0.3), mood="wide") +
  char("rabbit", X["rabbit"], G, gaze=(0, 0.3), mood="wide") +
  char("mole", X["mole"], G, gaze=(0, 0.3), mood="wide") +
  char("hedge", X["hedge"], G, gaze=(1, 0)) +
  f'<path d="M1100,{G-84} q-14,-10 -4,-24 M1166,{G-84} q14,-10 4,-24" fill="none" stroke="{INK}" stroke-width="2.4"/>' +
  arrow(f"M1150,{G-110} Q1180,{G-130} 1160,{G-150}", dash=False, w=2.4))

# ---- P9 2.75-3.40: settle; signs come up back-out; eager idle
HT = dict(croc=-73, hedge=-62, chick=-62, rabbit=-74, mole=-65)
SIDE = dict(croc=-1, chick=-1, rabbit=1, mole=1, hedge=1)   # SIGNS.md hand rule
def sb(kind, x, gap, g=G, tele=False, tilt=0):
    return sign_side(kind, x, g, HT[kind], gap, SIDE[kind], tele, tilt)
P("2.75–3.40 s", "Settled: signs up, backs out (Chick telescopes!)",
  post(X["post"]) +
  char("croc", X["croc"], G, gaze=(0, 0.3)) + sb("croc", X["croc"], 34) +
  f'<path d="M800,{G-14} q10,-8 18,0" fill="none" stroke="{INK}" stroke-width="2.2"/>' +
  char("chick", X["chick"], G - 10, gaze=(0, 0.3), mood="wide") + sb("chick", X["chick"], 74, G - 10, tele=True) +
  f'<path d="M800,{G-130} l-8,-8 M798,{G-104} l-10,-2" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/>' +
  f'<path d="M832,{G+2} l0,8 M858,{G+2} l0,8" stroke="{INK}" stroke-width="2.4"/>' +
  char("rabbit", X["rabbit"], G, gaze=(0, 0.3)) + sb("rabbit", X["rabbit"], 34) +
  f'<path d="M912,{G-112} l-10,-4 M934,{G-118} l-4,-8" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/>' +
  char("mole", X["mole"], G, gaze=(0, 0.6), lean=6) + sb("mole", X["mole"], 34) +
  char("hedge", X["hedge"], G, gaze=(0, 0.3)) + sb("hedge", X["hedge"], 14, tilt=4) +
  arcs(X["hedge"] + 26, G - 150, 10, 1))

# ---------- key panel: whole screen
def key_panel():
    s = PW / 1280
    body = stage_bg()
    body += f'<rect x="590" y="500" width="580" height="{G-500}" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-dasharray="16 10"/>'
    body += f'<g transform="translate(70,{G})"><rect x="-26" y="-60" width="52" height="60" rx="20" fill="#FF0000" stroke="{INK}" stroke-width="4"/>{visor(0,-36,34,20)}</g>'
    # entry edges
    body += f'<path d="M1270,{G-40} L1200,{G-40}" stroke="{INK}" stroke-width="10" marker-end="url(#ahb)"/>'
    body += f'<path d="M1270,{G-170} L1200,{G-170}" stroke="{INK}" stroke-width="10" marker-end="url(#ahb)"/>'
    body += f'<path d="M845,10 L845,90" stroke="{INK}" stroke-width="10" marker-end="url(#ahb)"/>'
    body += f'<path d="M1037,790 L1037,{G+20}" stroke="{INK}" stroke-width="10" marker-end="url(#ahb)"/>'
    for kind, x in (("croc", X["croc"]), ("chick", X["chick"]), ("rabbit", X["rabbit"]), ("mole", X["mole"]), ("hedge", X["hedge"])):
        body += char(kind, x, G)
    body += post(X["post"])
    return f'<g transform="scale({s})">{body}</g>', 800 * s

parts = []
W = COLS * PW + (COLS + 1) * GUT
rows = 2
Ht = TOP + rows * (PH + CAP + GUT) + GUT
parts.append(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W:.0f}" height="{Ht:.0f}" viewBox="0 0 {W:.0f} {Ht:.0f}">')
parts.append(f'''<defs><marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" fill="{INK}"/></marker>
<marker id="ahb" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="2.6" markerHeight="2.6" orient="auto"><path d="M0,0 L10,5 L0,10 Z" fill="{INK}"/></marker></defs>''')
parts.append(f'<rect width="100%" height="100%" fill="#F4F6F7"/>')
parts.append(f'<text x="{GUT}" y="40" font-family="Helvetica,Arial" font-size="26" font-weight="700" fill="#16323f">The scramble — gang entrance, first appearance (settled by 3.40 s)</text>')
parts.append(f'<text x="{GUT}" y="62" font-family="Helvetica,Arial" font-size="15" fill="#5b6f7a">Stand-ins at stage scale (1280×800). Panels 2–10 show the crop x 595–1265, y 330–800 (bar 66 px tall, from wildfire-model). Grey = simulation, dark band = its bottom control bar; the bar\'s top edge is the ground line. Ticks = slots.</text>')

allp = [("key", "Whole screen: Hazbot home, gang strip, entry edges", None)] + panels
for i, (t, cap, body) in enumerate(allp):
    r, c = divmod(i, COLS)
    x = GUT + c * (PW + GUT)
    y = TOP + r * (PH + CAP + GUT)
    parts.append(f'<g transform="translate({x:.1f},{y:.1f})">')
    parts.append(f'<clipPath id="pc{i}"><rect width="{PW}" height="{PH}"/></clipPath>')
    if body is None:
        kb, kh = key_panel()
        parts.append(f'<rect width="{PW}" height="{PH}" fill="#DDE2E4"/><g clip-path="url(#pc{i})"><g transform="translate(0,{(PH-kh)/2})">{kb}</g></g>')
        label = "1"
    else:
        parts.append(f'<g clip-path="url(#pc{i})"><g transform="scale({K}) translate({-CX0},{-CY0})">{stage_bg()}{body}</g></g>')
        label = str(i + 1)
    parts.append(f'<rect width="{PW}" height="{PH}" fill="none" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<circle cx="20" cy="20" r="14" fill="{INK}"/><text x="20" y="25.5" text-anchor="middle" font-family="Helvetica" font-weight="700" font-size="15" fill="#fff">{label}</text>')
    tt = "" if t == "key" else f'<tspan font-weight="700">{t}</tspan>  '
    parts.append(f'<text x="2" y="{PH+22}" font-family="Helvetica,Arial" font-size="15" fill="#16323f">{tt}{cap}</text>')
    parts.append('</g>')
parts.append('</svg>')
out = os.path.join(os.path.dirname(__file__), "..", "scramble-storyboard.svg")
open(out, "w").write("\n".join(parts))
print("wrote", os.path.abspath(out))

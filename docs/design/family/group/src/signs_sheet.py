"""Builds ../signs-sheet.svg."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from glyphs import G, glyph, badge, INK, o
import standins as st

CELL, PAD, GAP, CONN = 48, 5, 4, 22
SHADE = "#D6E8E8"
FONT = 'font-family="Helvetica,Arial"'

def board(cells, x, y, scale=1.0, back=None):
    """cells: list of (glyph_key, badge or None) or 'conn'. (x,y)= board top-left. Returns svg, width, height."""
    w = PAD * 2 + sum(CONN if c == "conn" else CELL for c in cells) + GAP * (len(cells) - 1)
    h = CELL + PAD * 2
    s = [f'<g transform="translate({x},{y}) scale({scale})">']
    if back:
        L, B, D = st.PAL[back]
        s.append(f'<rect x="0" y="0" width="{w}" height="{h}" rx="9" fill="{B}" {o(stroke_width=3)}/>'
                 f'<rect x="6" y="5" width="{w-12}" height="9" rx="4" fill="{L}"/>'
                 f'<rect x="6" y="{h-12}" width="{w-12}" height="6" rx="3" fill="{D}"/>')
    else:
        s.append(f'<rect x="0" y="0" width="{w}" height="{h}" rx="9" fill="#FFFFFF" {o(stroke_width=3)}/>'
                 f'<rect x="3" y="{h-9}" width="{w-6}" height="6" rx="3" fill="{SHADE}"/>')
        cx = PAD
        for c in cells:
            if c == "conn":
                s.append(f'<g transform="translate({cx},{PAD+CELL/2-CONN/2}) scale({CONN/48})">{G["leadsto"][1]}</g>')
                cx += CONN + GAP
            else:
                k, b = c
                s.append(glyph(k, cx, PAD))
                if b:
                    s.append(badge(b, cx, PAD))
                cx += CELL + GAP
    s.append('</g>')
    return "".join(s), w * scale, h * scale

def pole(x, ytop, length=60, scale=1.0):
    return (f'<g transform="translate({x},{ytop}) scale({scale})"><rect x="-3" y="0" width="6" height="{length}" rx="3" fill="#C9CFDA" {o(stroke_width=2.4)}/>'
            f'<circle cx="0" cy="{length}" r="4" fill="#7C879B" {o(stroke_width=2)}/></g>')

def signed(cells, cx, ytop, scale=1.0, back=None):
    """Board + pole centred on cx, board top at ytop."""
    b, w, h = board(cells, 0, 0, scale, back)
    return pole(cx, ytop + h - 4 * scale, 60, scale) + f'<g transform="translate({cx-w/2},{ytop})">{b}</g>', w, h


HEADTOP = dict(croc=-73, hedge=-62, chick=-62, rabbit=-74, mole=-65)
POLE_X = 30      # pole axis: held one-handed at the character's right side (screen right)
HAND_Y = -30     # mitten at waist/hip height, arm hanging and slightly out
def hold(kind, cx, stance, gk, wob=0, board_gap=None, side=1):
    """One-handed side hold (STYLE.md owner decision 2026-11-20). Stage px, foot at (cx,0).
    The board sits on a long pole at the holder's side, its bottom never below head_top, so it can
    never cover the screen face. Stance = board height above head_top + steadiness + outward lean:
    high 34 px, still; mid 14 px, +-2 deg; low 0 px, pole leaning out 10 deg, +-6 deg.
    'tele' = telescoping-forearm flourish: board 74 px above head_top, the forearm extended."""
    ht = HEADTOP[kind]
    gap = {"high": 34, "mid": 14, "low": 0, "tele": 74}[stance] if board_gap is None else board_gap
    lean = {"high": 0, "mid": 2, "low": 10, "tele": 0}[stance]
    bb, w, h = board([(gk, None)], 0, 0, 1.0)
    top = ht - gap - h
    hand_y = HAND_Y if stance != "tele" else ht - 6
    col = st.PAL[kind][1]
    PX = POLE_X * side
    out = ""
    if stance == "tele":   # extended forearm: a piston from the elbow up to the raised mitten
        out += (f'<rect x="{cx+PX-5}" y="{hand_y}" width="10" height="{HAND_Y-hand_y}" rx="4" fill="#C9CFDA" {o(stroke_width=2.2)}/>'
                + "".join(f'<path d="M{cx+PX-5},{y} h10" stroke="{INK}" stroke-width="2"/>' for y in range(int(hand_y)+12, HAND_Y-4, 14)))
    out += st.char(kind, cx, 0, gaze=(0, 0.3))
    out += (f'<g transform="translate({cx},0) rotate({-lean*side} {PX} {hand_y})">'
            f'<rect x="{PX-3}" y="{top+h-4}" width="6" height="{hand_y-top-h+18}" rx="3" fill="#C9CFDA" {o(stroke_width=2.2)}/>'
            f'<g transform="translate({PX-w/2},{top})">{bb}</g>'
            f'<circle cx="{PX}" cy="{hand_y}" r="8" fill="{col}" {o(stroke_width=2.4)}/></g>')
    if stance == "tele":
        out += f'<path d="M{cx+PX+16*side},{hand_y+30} l{8*side},-14 M{cx+PX+20*side},{hand_y+50} l{10*side},-10" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/>'
    if wob:
        for k in range(1, 1 + (2 if wob > 3 else 1)):
            out += f'<path d="M{cx+PX-30-4*k},{top-8-6*k} q{30+4*k},-10 {60+8*k},0" fill="none" stroke="{INK}" stroke-width="2" stroke-linecap="round"/>'
    return out

def label(x, y, t, size=15, bold=False, anchor="middle", col="#16323f"):
    return f'<text x="{x}" y="{y}" text-anchor="{anchor}" {FONT} font-size="{size}" {"font-weight=\"700\"" if bold else ""} fill="{col}">{t}</text>'

W, H = 1900, 1500
p = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
     f'<rect width="100%" height="100%" fill="#F4F6F7"/>',
     label(30, 44, "Signs — the object, the pictogram vocabulary, composed hypotheses", 28, True, "start"),
     label(30, 70, "Outline #070D28, flat fills, no red, no visor-blue. Every pictogram is drawn in a 48×48 box (its true stage size); sections A and C are shown at 2×.", 16, False, "start", "#5b6f7a")]

# ---------- A. the object
p.append(label(30, 115, "A. The sign object (2×)", 20, True, "start"))
S2 = 2.0
x0 = 120
sv, w, h = signed([("wind", None)], x0, 140, S2); p.append(sv); p.append(label(x0, 420, "front: 1-cell board", 15))
p.append(label(x0, 440, "58×58 px; long pole, one hand", 13, col="#5b6f7a"))
sv, w, h = signed([("wind", None)], x0 + 190, 140, S2, back="rabbit"); p.append(sv); p.append(label(x0 + 190, 420, "back: holder's colour", 15))
p.append(label(x0 + 190, 440, "(here Rabbit's) — 'not shown yet'", 13, col="#5b6f7a"))
# mid-flip: edge-on
fx = x0 + 360
p.append(pole(fx, 140 + 116 - 8, 60, S2))
p.append(f'<g transform="translate({fx},{140})"><rect x="-9" y="0" width="18" height="116" rx="6" fill="#FFFFFF" {o(stroke_width=3)}/></g>')
p.append(f'<path d="M{fx-48},120 C{fx-20},96 {fx+20},96 {fx+48},120" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/><path d="M{fx+40},108 L{fx+52},124 L{fx+34},124 Z" fill="{INK}"/>')
p.append(label(fx, 420, "flip: 0.30 s turn", 15)); p.append(label(fx, 440, "about the pole axis", 13, col="#5b6f7a"))
# full board
fbx = x0 + 600
sv, w, h = signed([("wind", "more"), "conn", ("faster", None)], fbx, 140, S2); p.append(sv)
p.append(label(fbx, 420, "full board: factor → outcome", 15)); p.append(label(fbx, 440, "136×58 px; solo use only", 13, col="#5b6f7a"))
# question post
qx = x0 + 900
p.append(f'<rect x="{qx-5}" y="190" width="10" height="190" rx="4" fill="#C9CFDA" {o(stroke_width=3)}/><path d="M{qx-30},380 H{qx+30}" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>')
bv, w, h = board([("grass", "more"), "conn"], 0, 0, S2)
p.append(f'<g transform="translate({qx-w/2},140)">{bv}</g>')
p.append(f'<g transform="translate({qx+w/2-46},150) scale(0.9)">{G["unknown"][1]}</g>' if False else "")
p.append(label(qx, 420, "question post (planted)", 15)); p.append(label(qx, 440, "the shared half: 'if more grass →'", 13, col="#5b6f7a"))

# hold heights with a stand-in rabbit (stage scale ×1.6)
hx0 = 1330
p.append(label(hx0 + 205, 115, "One-handed side hold. Stance = height + steadiness", 16, True))
for i, (name, stance, wob, note) in enumerate((("CONFIDENT", "high", 0, "34 px above head, still"), ("LEANING", "mid", 2, "14 px above, ±2° sway"), ("UNSURE", "low", 6, "level with head, leans out, ±6°"), ("TELESCOPE", "tele", 0, "rare flourish: +74 px"))):
    cx = hx0 - 40 + i * 150
    p.append(f'<g transform="translate({cx},390) scale(1.3)">{hold("rabbit", 0, stance, "faster", wob)}</g>')
    p.append(label(cx + 25, 420, name, 15, True)); p.append(label(cx + 25, 440, note, 12, col="#5b6f7a"))

# ---------- B. vocabulary
p.append(label(30, 500, "B. Pictogram vocabulary (2× for detail; true 48 px strip below)", 20, True, "start"))
order = ["wind", "drought", "grass", "shrub", "forest", "uphill", "flat", "town", "zone", "more",
         "less", "burns", "faster", "slower", "bigger", "smaller", "same", "depends", "unknown", "leadsto"]
groups = {"wind": "FACTOR", "more": "CHANGE", "burns": "OUTCOME", "same": "RELATION / STANCE"}
for i, k in enumerate(order):
    r, c = divmod(i, 10)
    x = 40 + c * 182
    y = 525 + r * 170
    p.append(f'<rect x="{x}" y="{y}" width="150" height="138" rx="10" fill="#FFFFFF" stroke="#C5CDD1" stroke-width="1.5"/>')
    p.append(glyph(k, x + 27, y + 10, 96))
    p.append(label(x + 75, y + 128, G[k][0], 14))
    p.append(label(x + 6, y - 6, f"{i+1}", 12, True, "start", "#5b6f7a"))
# true-size strip
p.append(label(40, 885, "True size (48 px), as on stage:", 15, True, "start"))
for i, k in enumerate(order):
    x = 290 + i * 62
    p.append(f'<rect x="{x-5}" y="860" width="58" height="58" rx="9" fill="#FFFFFF" {o(stroke_width=3)}/>')
    p.append(glyph(k, x, 865))
p.append(label(290, 945, "Badges: a factor + small more/less badge is ONE cell →", 14, False, "start", "#5b6f7a"))
for i, (k, b) in enumerate((("wind", "more"), ("wind", "less"), ("drought", "more"), ("uphill", None))):
    x = 680 + i * 62
    p.append(f'<rect x="{x-5}" y="925" width="58" height="58" rx="9" fill="#FFFFFF" {o(stroke_width=3)}/>')
    p.append(glyph(k, x, 930));
    if b: p.append(badge(b, x, 930))

# ---------- C. composed
p.append(label(30, 1040, "C. Composed hypotheses (2×)", 20, True, "start"))
ex = [([("wind", "more"), "conn", ("faster", None)], "“Stronger wind → fire spreads faster.”"),
      ([("uphill", None), "conn", ("faster", None)], "“Uphill → fire spreads faster.”"),
      ([("drought", "more"), "conn", ("bigger", None)], "“More drought → bigger burned area.”")]
for i, (cells, cap) in enumerate(ex):
    bv, w, h = board(cells, 0, 0, 2.0)
    x = 60 + i * 330
    p.append(f'<g transform="translate({x},1065)">{bv}</g>')
    p.append(label(x + w / 2, 1210, cap, 15))
# split form: post + five 1-cell boards
sx = 1110
p.append(label(sx, 1062, "Split form at home pitch 96 px (×1.3): the post asks, the boards answer", 15, True, "start"))
g = 1430; sc = 1.3
row = f'<g transform="translate({sx},{g}) scale({sc})">'
row += f'<rect x="-17" y="-96" width="8" height="96" rx="3" fill="#C9CFDA" {o(stroke_width=2.4)}/>'
pb, pw, ph = board([("grass", "more"), "conn"], 0, 0, 1.0)
row += f'<g transform="translate({-13-pw/2},-150)">{pb}</g>'
# hand rule: characters left of the line-up's middle gap hold on the screen-left, the rest on the screen-right,
# so every board leans the same way as its neighbour's and no two boards face each other.
people = [("croc", "faster", "high", 0, -1), ("chick", "faster", "high", 0, -1), ("rabbit", "depends", "mid", 2, 1), ("mole", "bigger", "mid", 2, 1), ("hedge", "unknown", "low", 6, 1)]
for i, (kind, gk, stance, wob, side) in enumerate(people):
    row += hold(kind, 96 + i * 96, stance, gk, wob, side=side)
row += f'<path d="M-30,0 H{96*5+60}" stroke="{INK}" stroke-width="3"/></g>'
p.append(row)
p.append(label(sx - 20, 1470, "MORE GRASS → Croc, Chick: faster (sure) · Rabbit: depends · Mole: bigger area · Hedgehog: don't know yet (unsure)", 13, False, "start", "#5b6f7a"))
p.append('</svg>')
out = os.path.join(os.path.dirname(__file__), "..", "signs-sheet.svg")
open(out, "w").write("\n".join(p))
print("wrote", os.path.abspath(out))

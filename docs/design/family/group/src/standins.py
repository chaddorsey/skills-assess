"""Stand-in shapes for the five family robots, in STAGE pixels (1280x800 reference).

Origin of every draw call is the character's foot point (x, ground y).
These are blobs for storyboarding only; the real art lives in ../<character>/.
"""
import math

INK = "#070D28"
SW = 3  # outline weight in stage px

PAL = {
    "croc":  ("#B6F2A0", "#2FBF4A", "#14803A"),
    "hedge": ("#FFD9A8", "#F39A3C", "#B5601A"),
    "chick": ("#FFF6A8", "#FFD92E", "#E0A800"),
    "rabbit":("#E3D4FF", "#A77BF3", "#6B3FC2"),
    "mole":  ("#C9CFDA", "#7C879B", "#474F63"),
}
PINK = "#FF8FB3"; ORANGE = "#FF8A1E"; QUILL = "#7A4A22"; QTIP = "#F3C58C"
WHITE = "#FFFFFF"; SHADE = "#D6E8E8"

def S(**kw):
    a = {"stroke": INK, "stroke-width": SW, "stroke-linejoin": "round", "stroke-linecap": "round"}
    a.update({k.replace("_", "-"): v for k, v in kw.items()})
    return " ".join(f'{k}="{v}"' for k, v in a.items())

def visor(cx, cy, w, h, gaze=(0, 0), mood="eyes"):
    """Screen face. gaze in -1..1 shifts pupils. mood: eyes|dizzy|squint|wide."""
    out = [f'<rect x="{cx-w/2-3}" y="{cy-h/2-3}" width="{w+6}" height="{h+6}" rx="{h/2.2}" fill="#2BB3EF" {S()}/>',
           f'<rect x="{cx-w/2}" y="{cy-h/2}" width="{w}" height="{h}" rx="{h/2.6}" fill="#96F1FF" {S(stroke_width=2)}/>']
    ex = w * 0.22; r = h * 0.2
    gx, gy = gaze[0] * w * 0.12, gaze[1] * h * 0.15
    for sx in (-1, 1):
        x, y = cx + sx * ex + gx, cy + gy
        if mood == "dizzy":
            out.append(f'<path d="M{x-r},{y} a{r},{r} 0 1 1 {r},{r} a{r*0.6},{r*0.6} 0 1 1 0,{-r*1.2}" fill="none" stroke="#000" stroke-width="1.6"/>')
        elif mood == "squint":
            out.append(f'<path d="M{x-r},{y} L{x+r},{y}" stroke="#000" stroke-width="2.6" stroke-linecap="round"/>')
        else:
            rr = r * (1.25 if mood == "wide" else 1)
            out.append(f'<circle cx="{x}" cy="{y}" r="{rr}" fill="#000"/><circle cx="{x-rr*0.35}" cy="{y-rr*0.35}" r="{rr*0.38}" fill="#fff"/>')
    return "".join(out)

def lamp(x, y, r=5):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{WHITE}" {S(stroke_width=2.4)}/>'

def char(kind, x, g, gaze=(0, 0), mood="eyes", lean=0, sx=1.0, sy=1.0):
    """Upright stand-in at foot (x, g). lean in degrees (positive = toward +x)."""
    L, B, D = PAL.get(kind, PAL["mole"])
    p = []
    if kind == "croc":
        # tail curling out to the character's left (screen right)
        p.append(f'<path d="M14,-12 C40,-10 58,-22 66,-40 C58,-30 44,-26 22,-28 Z" fill="{B}" {S()}/>')
        p.append(f'<rect x="-34" y="-62" width="68" height="62" rx="22" fill="{B}" {S()}/>')
        p.append(f'<rect x="-22" y="-14" width="44" height="12" rx="6" fill="#FFF3A6" {S(stroke_width=2)}/>')
        for ex in (-18, 18):
            p.append(f'<circle cx="{ex}" cy="-64" r="9" fill="{B}" {S()}/><circle cx="{ex}" cy="-65" r="3.5" fill="#EDE600" stroke="{INK}" stroke-width="1.5"/>')
        p.append(lamp(0, -64))
        p.append(visor(0, -40, 40, 22, gaze, mood))
        teeth = "".join(f"L{-20+i*5},{-24 if i%2 else -29}" for i in range(9))
        p.append(f'<path d="M-22,-29 {teeth} L22,-29" fill="{WHITE}" stroke="{INK}" stroke-width="1.6" stroke-linejoin="round"/>')
    elif kind == "hedge":
        spikes = []
        n = 15
        for i in range(n + 1):
            a = math.pi * (1.05 + 0.9 * i / n)
            ro = 40 if i % 2 == 0 else 28
            spikes.append(f"{ro*math.cos(a):.1f},{-30+ro*math.sin(a):.1f}")
        p.append(f'<polygon points="{" ".join(spikes)}" fill="{QUILL}" {S()}/>')
        p.append(f'<circle cx="0" cy="-29" r="28" fill="{B}" {S()}/>')
        p.append(lamp(0, -58))
        p.append(visor(0, -32, 34, 20, gaze, mood))
        p.append(f'<path d="M-6,-19 L6,-19 L0,-9 Z" fill="{L}" {S(stroke_width=2)}/><circle cx="0" cy="-10" r="2.2" fill="{INK}"/>')
    elif kind == "chick":
        p.append(f'<path d="M-12,0 l-5,4 M-12,0 l3,4 M12,0 l-3,4 M12,0 l5,4" stroke="{ORANGE}" stroke-width="3"/>')
        p.append(f'<ellipse cx="0" cy="-26" rx="24" ry="26" fill="{B}" {S()}/>')
        p.append(f'<path d="M-20,-38 C-20,-62 20,-62 20,-38 L14,-44 L8,-37 L2,-44 L-4,-37 L-10,-44 L-16,-37 Z" fill="{WHITE}" {S(stroke_width=2.4)}/>')
        p.append(lamp(0, -57, 4))
        p.append(visor(0, -24, 30, 18, gaze, mood))
        p.append(f'<polygon points="-4,-13 4,-13 0,-7" fill="{ORANGE}" {S(stroke_width=1.6)}/>')
    elif kind == "rabbit":
        for ex, rot in ((-13, -8), (13, 8)):
            p.append(f'<g transform="rotate({rot} {ex} -66)"><ellipse cx="{ex}" cy="-90" rx="9" ry="27" fill="{B}" {S()}/><ellipse cx="{ex}" cy="-88" rx="4" ry="18" fill="{PINK}"/></g>')
        p.append(f'<rect x="-27" y="-70" width="54" height="70" rx="22" fill="{B}" {S()}/>')
        p.append(lamp(0, -70))
        p.append(visor(0, -46, 36, 22, gaze, mood))
        p.append(f'<rect x="-4" y="-22" width="8" height="6" fill="{WHITE}" stroke="{INK}" stroke-width="1.4"/><path d="M0,-22 v6" stroke="{INK}" stroke-width="1.2"/>')
        p.append(f'<circle cx="0" cy="-26" r="3.6" fill="{PINK}" stroke="{INK}" stroke-width="1.6"/><circle cx="-1" cy="-27" r="1.1" fill="#fff"/>')
    elif kind == "mole":
        p.append(f'<rect x="-34" y="-52" width="68" height="52" rx="24" fill="{B}" {S()}/>')
        for hx in (-36, 36):
            p.append(f'<circle cx="{hx}" cy="-18" r="12" fill="{PINK}" {S()}/>')
        p.append(f'<rect x="-9" y="-60" width="18" height="9" rx="4" fill="{D}" {S(stroke_width=2)}/>')
        p.append(lamp(0, -60))
        p.append(visor(0, -32, 38, 20, gaze, mood))
        p.append(f'<path d="M-8,-21 C-8,-13 -5,-9 0,-9 C5,-9 8,-13 8,-21 Z" fill="{L}" {S(stroke_width=2)}/><ellipse cx="0" cy="-10" rx="5" ry="3.5" fill="{PINK}" stroke="{INK}" stroke-width="1.6"/>')
    body = "".join(p)
    return f'<g transform="translate({x},{g}) rotate({lean}) scale({sx},{sy})">{body}</g>'

def croc_prone(x, g, facing=-1, skid=False):
    """Belly-slide pose. facing -1 = snout toward -x."""
    L, B, D = PAL["croc"]
    p = [f'<path d="M30,-14 C60,-14 80,-6 96,-20 C84,-2 60,0 30,0 Z" fill="{B}" {S()}/>',
         f'<rect x="-52" y="-30" width="88" height="30" rx="14" fill="{B}" {S()}/>',
         f'<rect x="-74" y="-22" width="34" height="16" rx="7" fill="{B}" {S()}/>',
         f'<path d="M-72,-8 l4,-5 l4,5 l4,-5 l4,5 l4,-5 l4,5" fill="none" stroke="{WHITE}" stroke-width="2"/>',
         f'<circle cx="-36" cy="-32" r="7" fill="{B}" {S()}/><circle cx="-37" cy="-33" r="2.5" fill="#000"/>',
         visor(-12, -16, 26, 14, (-1, 0))]
    return f'<g transform="translate({x},{g}) scale({-facing},1)">{"".join(p)}</g>'

def hedge_ball(x, g, r=24, rot=0):
    pts = []
    n = 22
    for i in range(n):
        a = 2 * math.pi * i / n
        ro = r + 9 if i % 2 == 0 else r
        pts.append(f"{ro*math.cos(a):.1f},{ro*math.sin(a):.1f}")
    return (f'<g transform="translate({x},{g-r-4}) rotate({rot})"><polygon points="{" ".join(pts)}" fill="{QUILL}" {S()}/>'
            f'<circle r="{r-4}" fill="#F39A3C" {S(stroke_width=2)}/><path d="M{-r+8},0 A{r-8},{r-8} 0 0 1 {r-8},0" fill="none" stroke="#B5601A" stroke-width="3"/></g>')

def egg(x, g, rot=0, crack=False):
    c = '<path d="M-20,-30 l7,-5 l6,6 l7,-6 l6,6 l7,-6 l7,5" fill="none" stroke="#070D28" stroke-width="2"/>' if crack else ""
    return (f'<g transform="translate({x},{g}) rotate({rot} 0 -30)"><ellipse cx="0" cy="-30" rx="23" ry="30" fill="{WHITE}" {S()}/>'
            f'<path d="M10,-52 C18,-44 20,-30 16,-16" fill="none" stroke="{SHADE}" stroke-width="5" stroke-linecap="round"/>{c}</g>')

def shell_half(x, g, rot=0):
    return f'<g transform="translate({x},{g}) rotate({rot})"><path d="M-20,-14 C-20,4 20,4 20,-14 L14,-9 L8,-15 L2,-9 L-4,-15 L-10,-9 L-16,-15 Z" fill="{WHITE}" {S(stroke_width=2.4)}/></g>'

def sign_back(kind, hx, hy, tilt=0, high=True, pole_dx=0):
    """Sign held with its BACK to the student: holder's colour, blank. (hx,hy) = hand point."""
    L, B, D = PAL[kind]
    return (f'<g transform="translate({hx},{hy}) rotate({tilt})">'
            f'<rect x="{pole_dx-2.5}" y="-48" width="5" height="{52 + (40 if pole_dx else 0)}" rx="2" fill="#C9CFDA" {S(stroke_width=2)}/>'
            f'<rect x="-22" y="-86" width="44" height="40" rx="7" fill="{B}" {S()}/>'
            f'<rect x="-17" y="-81" width="34" height="7" rx="3" fill="{L}"/></g>')


def sign_side(kind, x, g, head_top, gap, side=1, tele=False, tilt=0):
    """Back-out sign held ONE-HANDED at the side on a long pole (STYLE.md 2026-11-20).
    x,g = foot; head_top = px above ground (negative); gap = board bottom above head top."""
    L, B, D = PAL[kind]
    px = x + 26 * side
    hand_y = g - 26 if not tele else g + head_top - 4
    top = g + head_top - gap - 40
    out = ""
    if tele:
        out += f'<rect x="{px-4}" y="{hand_y}" width="8" height="{g-26-hand_y}" rx="3" fill="#C9CFDA" {S(stroke_width=2)}/>'
        out += "".join(f'<path d="M{px-4},{y} h8" stroke="{INK}" stroke-width="1.6"/>' for y in range(int(hand_y)+10, g-28, 10))
    out += (f'<g transform="rotate({tilt} {px} {hand_y})"><rect x="{px-2.5}" y="{top+38}" width="5" height="{hand_y-top-30}" rx="2" fill="#C9CFDA" {S(stroke_width=2)}/>'
            f'<rect x="{px-22}" y="{top}" width="44" height="40" rx="7" fill="{B}" {S()}/>'
            f'<rect x="{px-17}" y="{top+5}" width="34" height="7" rx="3" fill="{L}"/></g>'
            f'<circle cx="{px}" cy="{hand_y}" r="7" fill="{B}" {S(stroke_width=2.2)}/>')
    return out

"""Pictogram vocabulary. Every glyph is drawn in a 48 x 48 box (its true display size).
Heavy #070D28 outline (2.6 units), flat fills, three tones at most. Red and visor-blue are not used."""
INK = "#070D28"; OW = 2.6
FLAME = ("#FFF6A8", "#FFD92E", "#FF8A1E")
GREEN = ("#B6F2A0", "#2FBF4A", "#14803A")
TAN = ("#FFD9A8", "#F3C58C", "#B5601A")
GREY = ("#C9CFDA", "#7C879B", "#474F63")

def o(**kw):
    a = {"stroke": INK, "stroke-width": OW, "stroke-linejoin": "round", "stroke-linecap": "round"}
    a.update({k.replace("_", "-"): v for k, v in kw.items()})
    return " ".join(f'{k}="{v}"' for k, v in a.items())

def fat(d, w=4.0, fill="#FFFFFF"):
    """A stroke drawn as an outlined ribbon: ink underlay, light on top."""
    return (f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w+2*OW}" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{d}" fill="none" stroke="{fill}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>')

def flame(cx, cy, s=1.0):
    return (f'<g transform="translate({cx},{cy}) scale({s})">'
            f'<path d="M0,-17 C7,-9 13,-4 11,5 C10,12 5,15 0,15 C-5,15 -11,12 -11,4 C-11,-3 -6,-6 -5,-12 C-2,-8 -1,-6 0,-3 C2,-7 1,-12 0,-17 Z" fill="{FLAME[2]}" {o()}/>'
            f'<path d="M0,0 C4,4 6,7 5,10 C4,13 2,14 0,14 C-3,14 -5,12 -5,9 C-5,6 -2,4 0,0 Z" fill="{FLAME[1]}"/></g>')

def ground(y=40, fill=TAN[1], dark=TAN[2]):
    return f'<rect x="4" y="{y}" width="40" height="{46-y}" rx="3" fill="{fill}" {o()}/>'

G = {}

G["wind"] = ("wind", fat("M6,15 H28 C34,15 36,8 31,7 C27,6 26,10 28,11") + fat("M4,25 H36 C42,25 44,32 39,34 C35,35 33,31 35,30") + fat("M9,35 H24"))
G["drought"] = ("drought (dry)",
    "".join(f'<path d="M{34+12*c},{13+12*s} L{34+16*c},{13+16*s}" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>' for c, s in ((1,0),(-1,0),(0,1),(0,-1),(.7,.7),(-.7,.7),(.7,-.7),(-.7,-.7)))
    + f'<circle cx="34" cy="13" r="7.5" fill="{FLAME[1]}" {o()}/>'
    + f'<path d="M3,30 H45 V44 H3 Z" fill="{TAN[1]}" {o()}/>'
    + f'<path d="M10,30 l4,6 l-3,4 l3,4 M26,30 l-3,5 l4,4 M38,30 l3,5 l-4,4 l2,5" fill="none" stroke="{TAN[2]}" stroke-width="2.4" stroke-linejoin="round"/>')
G["grass"] = ("grass",
    f'<path d="M4,40 H44 V45 H4 Z" fill="{TAN[1]}" {o()}/>'
    + "".join(f'<path d="M{x},40 C{x-1},30 {x+d},24 {x+2*d},18 C{x+d+1},26 {x+5},32 {x+5},40 Z" fill="{GREEN[1]}" {o(stroke_width=2.2)}/>' for x, d in ((6,-1),(14,2),(22,-2),(30,1),(37,2))))
G["shrub"] = ("shrub",
    f'<path d="M4,40 H44 V45 H4 Z" fill="{TAN[1]}" {o()}/>'
    + f'<path d="M7,40 C3,32 9,24 16,27 C17,18 30,16 32,25 C40,22 46,32 41,40 Z" fill="{GREEN[2]}" {o()}/>'
    + f'<path d="M14,31 C16,28 19,28 21,30" fill="none" stroke="{GREEN[0]}" stroke-width="2.4" stroke-linecap="round"/>')
G["forest"] = ("forest",
    f'<path d="M4,41 H44 V45 H4 Z" fill="{TAN[1]}" {o()}/>'
    + "".join(f'<rect x="{x-2.5}" y="34" width="5" height="7" fill="{TAN[2]}" {o(stroke_width=2)}/><path d="M{x},{t} L{x+w},35 L{x-w},35 Z" fill="{GREEN[2]}" {o()}/>' for x, t, w in ((15,6,11),(33,12,10))))
G["uphill"] = ("uphill / steep",
    f'<path d="M3,43 L32,9 L45,43 Z" fill="{GREY[0]}" {o()}/>'
    + f'<path d="M33,13 L44,42" stroke="{GREY[1]}" stroke-width="3"/>'
    + f'<path d="M8,36 L24,17" stroke="{INK}" stroke-width="3.2" stroke-linecap="round"/><path d="M19,16 L26,15 L25,22 Z" fill="{INK}" {o(stroke_width=2)}/>')
G["flat"] = ("flat land",
    f'<rect x="3" y="30" width="42" height="13" rx="3" fill="{GREY[0]}" {o()}/>'
    + f'<path d="M10,20 H38" stroke="{INK}" stroke-width="3.2" stroke-linecap="round"/><path d="M12,15 L5,20 L12,25 Z M36,15 L43,20 L36,25 Z" fill="{INK}" {o(stroke_width=2)}/>')
G["zone"] = ("this zone",
    f'<rect x="4" y="8" width="40" height="32" rx="4" fill="#FFFFFF" {o()}/>'
    + f'<rect x="17.5" y="8" width="13" height="32" fill="{FLAME[0]}" {o()}/>'
    + f'<path d="M24,46 L19,38 L29,38 Z" fill="{INK}" {o(stroke_width=2)}/>')
G["town"] = ("town (houses)",
    "".join(f'<path d="M{x},{y+9} L{x+9},{y} L{x+18},{y+9} V{y+21} H{x} Z" fill="#FFFFFF" {o()}/><rect x="{x+6}" y="{y+13}" width="6" height="8" fill="{GREY[1]}" {o(stroke_width=1.8)}/>' for x, y in ((4,20),(25,13))))
G["more"] = ("more / stronger",
    f'<circle cx="24" cy="24" r="19" fill="#FFFFFF" {o()}/>'
    + f'<path d="M14,24 L24,14 L34,24 M14,34 L24,24 L34,34" fill="none" stroke="{INK}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>')
G["less"] = ("less / weaker",
    f'<circle cx="24" cy="24" r="19" fill="#FFFFFF" {o()}/>'
    + f'<path d="M14,14 L24,24 L34,14 M14,24 L24,34 L34,24" fill="none" stroke="{INK}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>')
G["burns"] = ("fire / it burns", flame(24, 26, 1.25))
G["faster"] = ("spreads faster",
    flame(30, 26, 1.05) + "".join(f'<path d="M{3+i*2},{y} H{15}" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>' for i, y in enumerate((16, 25, 34))))
G["slower"] = ("spreads slower",
    flame(16, 22, 0.85)
    + f'<path d="M22,42 H44 C44,36 40,32 35,32 C29,32 26,37 29,40" fill="{GREEN[0]}" {o()}/>'
    + f'<circle cx="35" cy="37" r="7.5" fill="{TAN[1]}" {o()}/><path d="M35,37 m-3,0 a3,3 0 1 1 3,3" fill="none" stroke="{TAN[2]}" stroke-width="2"/>'
    + f'<path d="M4,42 H22" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>')
def area(big):
    s = 22 if big else 11
    c = f'<rect x="{24-s/2}" y="{24-s/2}" width="{s}" height="{s}" rx="3" fill="{GREY[2]}" {o()}/>'
    c += f'<circle cx="{24-s/6}" cy="{24}" r="{max(1.6,s/9)}" fill="{FLAME[2]}"/>'
    arr = ""
    for dx, dy in ((-1,-1),(1,-1),(-1,1),(1,1)):
        if big:
            a, b = 13, 21   # outward: from near corner to far
        else:
            a, b = 21, 11   # inward
        x1, y1, x2, y2 = 24+dx*a, 24+dy*a, 24+dx*b, 24+dy*b
        arr += f'<path d="M{x1},{y1} L{x2},{y2}" stroke="{INK}" stroke-width="2.8" stroke-linecap="round"/>'
        hx, hy = x2, y2; ux, uy = (dx, dy) if big else (-dx, -dy)
        arr += f'<path d="M{hx},{hy} l{-ux*6},0 M{hx},{hy} l0,{-uy*6}" stroke="{INK}" stroke-width="2.8" stroke-linecap="round"/>'
    return c + arr
G["bigger"] = ("bigger burned area", area(True))
G["smaller"] = ("smaller burned area", area(False))
G["same"] = ("no difference / same",
    f'<circle cx="24" cy="24" r="19" fill="#FFFFFF" {o()}/><path d="M14,19 H34 M14,29 H34" stroke="{INK}" stroke-width="4.6" stroke-linecap="round"/>')
G["depends"] = ("it depends",
    f'<circle cx="24" cy="24" r="19" fill="#FFFFFF" {o()}/>'
    + f'<path d="M24,37 V25 M24,25 L15,15 M24,25 L33,15" fill="none" stroke="{INK}" stroke-width="3.6" stroke-linecap="round"/>'
    + f'<path d="M12,19 L13,12 L19,13 Z M36,19 L35,12 L29,13 Z" fill="{INK}" {o(stroke_width=2)}/>')
G["unknown"] = ("I don't know yet",
    f'<circle cx="24" cy="24" r="19" fill="{FLAME[0]}" {o()}/>'
    + f'<path d="M17,19 C17,11 31,11 31,19 C31,24 24,24 24,30" fill="none" stroke="{INK}" stroke-width="4.4" stroke-linecap="round"/><circle cx="24" cy="36" r="2.8" fill="{INK}"/>')
G["leadsto"] = ("leads to (connector)",
    f'<path d="M6,24 H34" stroke="{INK}" stroke-width="5" stroke-linecap="round"/><path d="M30,14 L42,24 L30,34 Z" fill="{INK}" {o()}/>')

def glyph(key, x, y, size=48):
    return f'<g transform="translate({x},{y}) scale({size/48})">{G[key][1]}</g>'

def badge(kind, x, y, size=48):
    """Corner badge (more/less) on a factor glyph: a 20-unit circle at its lower right."""
    k = size / 48
    path = "M-5,1 L0,-4 L5,1 M-5,6 L0,1 L5,6" if kind == "more" else "M-5,-6 L0,-1 L5,-6 M-5,-1 L0,4 L5,-1"
    return (f'<g transform="translate({x+40*k},{y+40*k}) scale({k})"><circle r="10" fill="#FFFFFF" {o()}/>'
            f'<path d="{path}" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>')

"""
100% Pure Hand-Crafted 16-Bit Anime Pixel Art Sprite Engine for Kaela Kovalskia (2025 Official Redebut).
Features:
  - Refined head-to-body anime proportions & cleaner, simpler cool Kaela expressions
  - FULL Coat-OFF (default sleeveless forge look) AND Coat-ON (long black red-lined coat + scarf)
    animation sets for both Hub (48x64) and Zoomed Forge Stage (160x128)!
  - Complete Hub roster: Idle (6f), Idle Quirks (12f: Goggles Glint, Hammer Bounce, Silent Laugh),
    True 8-Frame Alternating Walk Cycle, 4-Frame Turn, Capstock Coat Toggle (4f),
    Bed Climb/Sleep/Wake (12f, Coat-OFF only!), and Forge Prep (6f)
  - Complete Zoomed Forge roster (both Coat-OFF & Coat-ON):
    BPM Idle (4f), Stage Intro (6f), Hammer Swing (8f: cue -> windup -> peak gleam -> smear -> impact -> recoil -> miss),
    Sword Burn with dynamic orange firelight rim-shading (6f), Bellows Pump (5f),
    Tongs Blade Flip (6f), Water Quench Plunge & Steam Smile (6f), and Results Endings (6f: S-Rank, Clear, Fail!)
  - Official Galon-chan (Ga-chan!) floating water-gallon mascot (32x36) with Coat-OFF & Coat-ON,
    Calm / Happy ^_^ / Surprised o_o / ANGRY RED-WATER states!
  - Reference #1 Pemaloe penguin plushie (24x24, 4f bob & hop)!
"""
import math
from pathlib import Path
from PIL import Image

P = {
    ".": (0, 0, 0, 0),
    # Selective dark ink outlines
    "K": (28, 20, 36, 255),      # main warm plum-black outline
    "k": (76, 52, 68, 255),      # soft inner line / subtle mouth
    "o": (138, 72, 34, 255),     # warm amber hair outline
    "r": (110, 18, 34, 255),     # deep crimson outline

    # Fair Porcelain Skin
    "0": (255, 243, 236, 255),   # porcelain highlight
    "1": (248, 224, 214, 255),   # main fair skin
    "2": (218, 184, 188, 255),   # soft lavender-peach shadow
    "3": (176, 136, 146, 255),   # deeper neck/chin shadow
    "p": (248, 166, 180, 255),   # gentle blush

    # Golden-Yellow -> Warm Orange Tips Hair
    "h": (255, 248, 174, 255),   # lemon highlight
    "y": (255, 224, 72, 255),    # vivid golden-yellow
    "Y": (236, 178, 42, 255),    # golden shade
    "O": (255, 138, 42, 255),    # signature warm orange tips!
    "D": (204, 86, 32, 255),     # deep amber tips

    # Sharp Crimson Eyes
    "w": (255, 255, 255, 255),
    "e": (255, 96, 118, 255),
    "E": (216, 26, 54, 255),
    "d": (104, 12, 30, 255),

    # Crimson Red (Bow, Halter Top, Coat Lining, Left Glove, Boot Straps/Soles, Galon Cap)
    "R": (252, 86, 98, 255),
    "c": (214, 34, 54, 255),
    "C": (150, 20, 38, 255),
    "m": (94, 12, 26, 255),

    # Matte Black (Coat, Shorts, Right Arm Sleeve, Scarf, Boots)
    "b": (82, 78, 98, 255),
    "B": (44, 40, 56, 255),
    "X": (24, 22, 34, 255),

    # Brown Leather (Belt, Hammer Holster, Chest Strap, Goggle Straps)
    "l": (176, 114, 76, 255),
    "L": (124, 74, 48, 255),
    "M": (76, 42, 28, 255),

    # Ornate Gold & Turquoise (Barong Brooch, Collar, Buckles, Armband)
    "g": (255, 242, 150, 255),
    "G": (232, 178, 56, 255),
    "a": (156, 104, 28, 255),
    "t": (122, 234, 246, 255),
    "T": (42, 162, 184, 255),

    # Silver Metal (Goggles Rim, Ingot Earring, Hammer Head, Tongs)
    "s": (238, 244, 252, 255),
    "S": (182, 192, 212, 255),
    "u": (118, 126, 148, 255),
    "U": (66, 72, 92, 255),

    # Oak Wood / Hammer Handle
    "W": (150, 90, 54, 255),
    "v": (92, 50, 32, 255),

    # Fire / Spark / Smear / Water Accents
    "f": (255, 252, 216, 255),
    "F": (255, 206, 74, 255),
    "q": (255, 112, 38, 255),

    # Galon-chan Translucent Sky-Blue Water Jug Palette!
    "z": (214, 244, 255, 255),   # glass shine highlight
    "Z": (132, 212, 252, 255),   # bright sky-blue jug upper
    "n": (76, 168, 228, 255),    # rich water fill mid
    "N": (44, 116, 182, 255),    # deep blue water lower
    "i": (28, 72, 128, 255),     # blue jug outline/deep shade
}


class Grid:
    def __init__(self, w, h):
        self.w = w
        self.h = h
        self.img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        self.px = self.img.load()

    def set(self, x, y, ch):
        ix, iy = int(round(x)), int(round(y))
        if 0 <= ix < self.w and 0 <= iy < self.h:
            rgba = P[ch] if isinstance(ch, str) else ch
            if rgba[3] > 0:
                self.px[ix, iy] = rgba

    def stamp(self, rows, ox, oy, flip_x=False):
        for dy, row in enumerate(rows):
            n = len(row)
            for dx, ch in enumerate(row):
                if ch == "." or ch == " ":
                    continue
                x = ox + (n - 1 - dx if flip_x else dx)
                self.set(x, oy + dy, ch)

    def rect(self, x, y, w, h, ch):
        for yy in range(int(round(y)), int(round(y + h))):
            for xx in range(int(round(x)), int(round(x + w))):
                self.set(xx, yy, ch)

    def hline(self, x, y, length, ch):
        self.rect(x, y, length, 1, ch)

    def vline(self, x, y, length, ch):
        self.rect(x, y, 1, length, ch)

    def circle(self, cx, cy, r, ch):
        cx, cy = int(round(cx)), int(round(cy))
        ri = int(math.ceil(r))
        r2 = (r + 0.3) ** 2
        for dy in range(-ri, ri + 1):
            for dx in range(-ri, ri + 1):
                if dx * dx + dy * dy <= r2:
                    self.set(cx + dx, cy + dy, ch)

    def ellipse(self, cx, cy, rx, ry, ch):
        if rx <= 0 or ry <= 0:
            return
        cxi, cyi = int(round(cx)), int(round(cy))
        rxi, ryi = int(math.ceil(rx)), int(math.ceil(ry))
        for dy in range(-ryi, ryi + 1):
            for dx in range(-rxi, rxi + 1):
                if (dx / rx) ** 2 + (dy / ry) ** 2 <= 1.04:
                    self.set(cxi + dx, cyi + dy, ch)

    def capsule(self, x0, y0, x1, y1, r, ch):
        dist = math.hypot(x1 - x0, y1 - y0)
        steps = max(1, int(dist * 2.5))
        for i in range(steps + 1):
            t = i / steps
            x = x0 + (x1 - x0) * t
            y = y0 + (y1 - y0) * t
            if r <= 0.7:
                self.set(x, y, ch)
            else:
                self.circle(x, y, r, ch)

    def line(self, x0, y0, x1, y1, ch, thick=1):
        x0, y0, x1, y1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
        dx, dy = abs(x1 - x0), abs(y1 - y0)
        sx = 1 if x0 < x1 else -1
        sy = 1 if y0 < y1 else -1
        err = dx - dy
        while True:
            self.set(x0, y0, ch)
            if thick >= 2:
                self.set(x0 + 1, y0, ch)
                self.set(x0, y0 + 1, ch)
            if thick >= 3:
                self.set(x0 - 1, y0, ch)
                self.set(x0, y0 - 1, ch)
                self.set(x0 + 1, y0 + 1, ch)
            if x0 == x1 and y0 == y1:
                break
            e2 = 2 * err
            if e2 > -dy:
                err -= dy
                x0 += sx
            if e2 < dx:
                err += dx
                y0 += sy

    def poly(self, pts, ch):
        if len(pts) < 3:
            return
        ys = [pt[1] for pt in pts]
        ymin = max(0, int(math.floor(min(ys))))
        ymax = min(self.h - 1, int(math.ceil(max(ys))))
        n = len(pts)
        for y in range(ymin, ymax + 1):
            fy = y + 0.5
            xs = []
            for i in range(n):
                x1, y1 = pts[i]
                x2, y2 = pts[(i + 1) % n]
                if (y1 <= fy < y2) or (y2 <= fy < y1):
                    xs.append(x1 + (fy - y1) * (x2 - x1) / (y2 - y1))
            xs.sort()
            for i in range(0, len(xs) - 1, 2):
                for x in range(max(0, int(math.floor(xs[i]))), min(self.w, int(math.ceil(xs[i + 1])) + 1)):
                    self.set(x, y, ch)

    def bezier(self, p0, p1, p2, ch, r=1.0):
        prev = p0
        for i in range(1, 25):
            t = i / 24.0
            u = 1 - t
            x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0]
            y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]
            self.capsule(prev[0], prev[1], x, y, r, ch)
            prev = (x, y)

    def outline(self):
        src = self.img.copy()
        spx = src.load()
        for y in range(self.h):
            for x in range(self.w):
                if spx[x, y][3] > 0:
                    continue
                nbs = []
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < self.w and 0 <= ny < self.h and spx[nx, ny][3] > 0:
                        nbs.append(spx[nx, ny])
                if not nbs:
                    continue
                r = sum(n[0] for n in nbs) / len(nbs)
                g = sum(n[1] for n in nbs) / len(nbs)
                b = sum(n[2] for n in nbs) / len(nbs)
                if r > 210 and g > 130 and b < 160:
                    self.px[x, y] = P["o"]
                elif r > 180 and g < 95 and b < 95:
                    self.px[x, y] = P["r"]
                else:
                    self.px[x, y] = P["K"]

    def rim_light_left(self, strength=0.65):
        """Warm orange-gold furnace rim-lighting along left edges during Sword Burning & Bellows!"""
        src = self.img.copy()
        spx = src.load()
        rc, gc, bc = 255, 138, 46
        for y in range(self.h):
            for x in range(self.w):
                c = spx[x, y]
                if c[3] < 200:
                    continue
                is_edge = (x >= 1 and spx[x - 1, y][3] < 80) or (x >= 2 and spx[x - 2, y][3] < 80)
                if not is_edge:
                    continue
                lum = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
                if lum < 40:
                    self.px[x, y] = (min(255, int(c[0] + 45 * strength)), min(255, int(c[1] + 18 * strength)), c[2], 255)
                else:
                    s = strength * (0.9 if (x >= 1 and spx[x - 1, y][3] < 80) else 0.45)
                    self.px[x, y] = (
                        min(255, int(c[0] * (1 - s) + rc * s)),
                        min(255, int(c[1] * (1 - s) + gc * s)),
                        min(255, int(c[2] * (1 - s) + bc * s)),
                        255,
                    )


def pack_strip(grids, path: Path):
    fw, fh = grids[0].w, grids[0].h
    sheet = Image.new("RGBA", (fw * len(grids), fh), (0, 0, 0, 0))
    for i, gr in enumerate(grids):
        sheet.paste(gr.img, (i * fw, 0))
    sheet.save(path, "PNG")
    return {"file": path.name, "frameWidth": fw, "frameHeight": fh, "frames": len(grids)}


# ==============================================================================
# 1. POLISHED HUB KAELA (48x64) — BOTH COAT-OFF (DEFAULT) AND COAT-ON!
# Refined proportions: cleaner 19px head, slender torso/waist, crisp tall boots,
# simpler cool Kaela expressions!
# ==============================================================================

HUB_HEAD_FRONT = [
    "...........oo.............",  # 0  ahoge
    ".........ooyyoo...........",  # 1
    "......KKssKKssKK..........",  # 2  silver goggles top rims
    ".....KrsUUKKUsUrK.........",  # 3  metallic lenses + red mount
    ".....KrcssccssUrK.........",  # 4  red headband
    ".....oLyyyyyyyyLo.........",  # 5  golden crown + brown straps
    "....oyyhhhyyhhhyyo........",  # 6  bright lemon highlight band
    ".rr.oLyyyyyyyyyyLo.rr.....",  # 7  twin RED-GOLD RIBBON BOW EARS
    "rgcrLyYyyYyyYyyYyLrcgr....",  # 8
    "rcccLy11y1111y11yLcccr....",  # 9  parted bangs
    ".rCCoL1111111111LoCCr.....",  # 10
    "....oy0KKK00KKK0yo........",  # 11 sleek upper lashes
    "....oy0wEd00dEw0yo........",  # 12 cool half-lidded crimson eyes
    "....oyp0ee00ee0pyo........",  # 13 soft blush + ruby glow
    "....oY0000000000Yo........",  # 14 clean porcelain cheek
    "....oO2000k2k002Oo........",  # 15 simple subtle Kaela smirk
    "...oOO2200000022SOo.......",  # 16 clean chin + silver ingot earring
    "...oOD..222222..SSo.......",  # 17 warm orange hair tips
    "...oD.....22.....o........",  # 18 slender neck + asymmetric right lock
    "....o.....................",  # 19
]

HUB_HEAD_SIDE = [
    ".........oo.............",  # 0
    ".......ooyyoo...........",  # 1
    "......KKssKKsK..........",  # 2
    ".....KrsUUKsUrK.........",  # 3
    ".....KrcssccsrK.........",  # 4
    "....oyyyyyyyyLo.........",  # 5
    "...oyyhhhyyhhyyo........",  # 6
    "rr.oyyyyyyyyyyyyo.......",  # 7  red-gold ribbon bow sticking out back
    "gcr.yyyyyYyyyYyyyo......",  # 8
    "ccr.yyYyy11111yYyo......",  # 9
    "CCr.oyyY1111000yo.......",  # 10
    "...oyyY10KKK0000........",  # 11
    "...oyyY10wEd0000........",  # 12
    "...oYY00p0ee0000........",  # 13
    "...oOOS000000000........",  # 14 silver ingot earring + clean profile nose
    "...oOOS2000k20..........",  # 15 subtle smirk
    "...oDD..220000..........",  # 16 warm orange bob tips
    "....o....222............",  # 17
]


def draw_hub_head(g, ox, oy, side=False, expr="calm", glint=False):
    mat = [list(r) for r in (HUB_HEAD_SIDE if side else HUB_HEAD_FRONT)]
    if not side:
        if expr in ("blink", "sleep"):
            mat[11] = list("....oy0000000000yo........")
            mat[12] = list("....oy0KKK00KKK0yo........")
            mat[13] = list("....oyp00000000pyo........")
        elif expr == "laugh":
            mat[11] = list("....oy00K0000K00yo........")
            mat[12] = list("....oy0K0K00K0K0yo........")
            mat[13] = list("....oyp00000000pyo........")
            mat[15] = list("....oO2000kck002Oo........")
        elif expr == "yawn":
            mat[11] = list("....oy0000000000yo........")
            mat[12] = list("....oy0KKK00KKK0yo........")
            mat[15] = list("....oO2000kck002Oo........")
    g.stamp(mat, ox, oy)
    if glint:
        gx, gy = ox + (13 if not side else 12), oy + 3
        g.hline(gx - 2, gy, 5, "w")
        g.vline(gx, gy - 2, 5, "w")
        g.set(gx, gy, "g")


def draw_hub_hammer(g, hx, hy, angle_rad, length=15):
    ca, sa = math.cos(angle_rad), math.sin(angle_rad)
    px, py = -sa, ca
    bx, by = hx - ca * 4, hy - sa * 4
    ex, ey = hx + ca * length, hy + sa * length
    g.line(bx, by, ex, ey, "v", thick=2)
    g.line(bx, by, ex, ey, "W", thick=1)
    pts = [
        (ex - ca * 3 - px * 4.2, ey - sa * 3 - py * 4.2),
        (ex + ca * 3 - px * 4.2, ey + sa * 3 - py * 4.2),
        (ex + ca * 3 + px * 4.2, ey + sa * 3 + py * 4.2),
        (ex - ca * 3 + px * 4.2, ey - sa * 3 + py * 4.2),
    ]
    g.poly(pts, "u")
    g.line(ex - px * 3.5, ey - py * 3.5, ex + px * 3.5, ey + py * 3.5, "S", thick=2)
    g.line(ex + ca * 2 - px * 3, ey + sa * 2 - py * 3, ex + ca * 2 + px * 3, ey + sa * 2 + py * 3, "s", thick=1)
    g.line(ex - ca * 3 - px * 1.5, ey - sa * 3 - py * 1.5, ex - ca * 3 + px * 1.5, ey - sa * 3 + py * 1.5, "c", thick=2)


def draw_hub_kaela_front(coat=False, bob=0, expr="calm", glint=False, quirk=None):
    """48x64 Polished Hub Kaela — supports BOTH Coat-OFF (default) and Coat-ON (from Capstock)!"""
    g = Grid(48, 64)
    cx = 24
    fy = 60
    ty = 21 + bob

    for dx in range(-7, 8):
        g.set(cx + dx, fy + 1, (24, 16, 30, 95))

    # Optional Long Ankle-Length Black Coat BACK + Vivid Crimson Lining (only when Coat ON!)
    if coat:
        g.rect(cx - 8, ty + 2, 17, 33, "B")
        g.vline(cx - 8, ty + 3, 32, "b")
        g.vline(cx + 8, ty + 3, 32, "X")
        g.rect(cx - 6, ty + 16, 13, 19, "c")
        g.vline(cx - 6, ty + 16, 18, "C")
        g.vline(cx + 6, ty + 16, 18, "C")
        g.hline(cx - 7, ty + 34, 15, "C")
        for by in (ty + 8, ty + 14, ty + 21, ty + 28):
            g.set(cx - 6, by, "g")

    # Slender Legs + Tall White Cross-Laced Boots with Red Straps & Red Soles
    for lx in (cx - 3, cx + 3):
        g.rect(lx - 1, ty + 17, 3, 9, "1")
        g.vline(lx - 1, ty + 17, 9, "0")
        g.rect(lx - 2, ty + 26, 4, 12, "B")
        g.vline(lx - 2, ty + 26, 12, "b")
        g.hline(lx - 2, ty + 27, 4, "c")
        g.hline(lx - 2, ty + 29, 4, "C")
        g.set(lx, ty + 27, "G")
        for ly in range(ty + 30, ty + 37, 2):
            g.set(lx - 1, ly, "w")
            g.set(lx, ly + 1, "w")
        g.hline(lx - 2, ty + 38, 4, "c")
        g.hline(lx - 2, ty + 39, 4, "R")

    # Right thigh gold band + Left thigh red harness & white pouch!
    g.hline(cx - 4, ty + 22, 3, "G")
    g.vline(cx + 3, ty + 17, 5, "c")
    g.hline(cx + 2, ty + 21, 3, "c")
    g.rect(cx + 5, ty + 20, 2, 4, "w")

    # High-Waisted Black Shorts + Chunky Brown Leather Belt + Hammer Holster
    g.rect(cx - 5, ty + 14, 11, 5, "B")
    g.hline(cx - 5, ty + 14, 11, "b")
    g.rect(cx - 5, ty + 12, 11, 3, "L")
    g.hline(cx - 5, ty + 12, 11, "l")
    g.rect(cx - 1, ty + 12, 3, 3, "G")
    g.set(cx, ty + 13, "g")
    g.rect(cx - 6, ty + 14, 5, 8, "L")
    g.hline(cx - 6, ty + 21, 5, "M")
    g.set(cx - 5, ty + 21, "g"); g.set(cx - 3, ty + 21, "g")
    g.line(cx - 5, ty + 15, cx - 2, ty + 17, "s")
    g.line(cx - 4, ty + 16, cx - 5, ty + 20, "X")

    # Slender Midriff + Red Ribbed Halter Crop Top + Gold/Turquoise Barong Brooch
    g.rect(cx - 4, ty + 9, 9, 3, "1")
    g.rect(cx - 3, ty + 9, 7, 2, "0")
    if not coat:
        # Exposed porcelain shoulders!
        g.rect(cx - 6, ty + 2, 13, 4, "1")
        g.hline(cx - 5, ty + 2, 11, "0")
    g.rect(cx - 4, ty + 3, 9, 6, "c")
    g.vline(cx - 2, ty + 3, 6, "R")
    g.vline(cx + 1, ty + 3, 6, "C")
    g.hline(cx - 4, ty + 8, 9, "L"); g.set(cx, ty + 8, "G")
    # Barong Brooch on right chest (viewer left!)
    g.rect(cx - 4, ty + 5, 3, 3, "G")
    g.set(cx - 3, ty + 5, "g")
    g.set(cx - 2, ty + 6, "t")

    if coat:
        # Coat lapels + black gold-trimmed neck scarf!
        g.vline(cx - 5, ty + 2, 10, "c")
        g.vline(cx + 5, ty + 2, 10, "c")
        g.vline(cx - 6, ty + 3, 10, "B")
        g.vline(cx + 6, ty + 3, 10, "B")
        g.rect(cx - 4, ty, 9, 3, "B")
        g.hline(cx - 3, ty, 7, "b")
        g.vline(cx + 2, ty, 3, "g")
    else:
        # Black/gold Indonesian halter collar + turquoise necklace!
        g.rect(cx - 3, ty, 7, 3, "B")
        g.hline(cx - 3, ty, 7, "G")
        g.set(cx - 2, ty + 2, "t"); g.set(cx, ty + 2, "g"); g.set(cx + 2, ty + 2, "t")

    # Arms (Coat ON: full black sleeves + red left glove; Coat OFF: bare shoulders + black detached right sleeve + red left arm-warmer & turquoise band!)
    r_top_col = "B" if coat else "1"
    l_top_col = "B" if coat else "1"

    if quirk == "glint":
        g.line(cx - 6, ty + 3, cx - 9, ty - 1, r_top_col, thick=2)
        g.line(cx - 9, ty - 1, cx - 6, ty - 10, "B", thick=2)
        g.set(cx - 6, ty - 11, "0")
        g.line(cx + 6, ty + 3, cx + 9, ty + 8, l_top_col, thick=2)
        g.line(cx + 9, ty + 8, cx + 6, ty + 12, "c", thick=2)
        g.set(cx + 6, ty + 12, "R")
    elif quirk == "laugh":
        g.line(cx - 6, ty + 3, cx - 8, ty + 8, r_top_col, thick=2)
        g.line(cx - 8, ty + 8, cx - 8, ty + 13, "B", thick=2)
        g.set(cx - 8, ty + 14, "0")
        g.line(cx + 6, ty + 3, cx + 9, ty + 6, l_top_col, thick=2)
        g.line(cx + 9, ty + 6, cx + 3, ty - 2, "c", thick=2)
        g.set(cx + 2, ty - 3, "R")
    elif quirk == "hammer":
        draw_hub_hammer(g, cx - 9, ty - 1, -2.55, length=15)
        g.line(cx - 6, ty + 3, cx - 9, ty + 5, r_top_col, thick=2)
        g.line(cx - 9, ty + 5, cx - 9, ty, "B", thick=2)
        g.set(cx - 9, ty - 1, "0")
        g.line(cx + 6, ty + 3, cx + 9, ty + 9, l_top_col, thick=2)
        g.line(cx + 9, ty + 9, cx + 6, ty + 12, "c", thick=2)
    elif quirk == "stretch":
        # Wake up arms stretched high overhead (always Coat OFF!)
        g.line(cx - 6, ty + 3, cx - 10, ty - 5, "1", thick=2)
        g.line(cx - 10, ty - 5, cx - 12, ty - 13, "B", thick=2)
        g.set(cx - 12, ty - 14, "0")
        g.line(cx + 6, ty + 3, cx + 10, ty - 5, "1", thick=2)
        g.line(cx + 10, ty - 5, cx + 12, ty - 13, "c", thick=2)
        g.set(cx + 12, ty - 14, "R")
    elif quirk == "coat_swap":
        # Reaching smoothly toward the capstock coat stand!
        g.line(cx - 6, ty + 3, cx - 11, ty + 2, r_top_col, thick=2)
        g.line(cx - 11, ty + 2, cx - 14, ty - 2, "B", thick=2)
        g.set(cx - 15, ty - 2, "0")
        g.line(cx + 6, ty + 3, cx + 8, ty + 9, l_top_col, thick=2)
        g.line(cx + 8, ty + 9, cx + 7, ty + 14, "c", thick=2)
    else:
        # Relaxed arms
        if coat:
            g.rect(cx - 9, ty + 3, 3, 12, "B"); g.vline(cx - 9, ty + 3, 11, "b")
            g.rect(cx - 9, ty + 15, 2, 3, "0"); g.set(cx - 9, ty + 16, "g")
            g.rect(cx + 7, ty + 3, 3, 9, "B")
            g.rect(cx + 7, ty + 12, 3, 5, "c"); g.vline(cx + 8, ty + 12, 4, "R"); g.set(cx + 8, ty + 16, "B")
        else:
            # Sleeveless bare upper arms -> brown strap + black sleeve (right) & turquoise band + red arm-warmer (left)!
            g.rect(cx - 8, ty + 3, 2, 5, "1"); g.hline(cx - 8, ty + 7, 2, "L")
            g.rect(cx - 8, ty + 8, 2, 7, "B"); g.rect(cx - 8, ty + 15, 2, 3, "0"); g.set(cx - 8, ty + 16, "g")
            g.rect(cx + 7, ty + 3, 2, 5, "1"); g.hline(cx + 7, ty + 7, 2, "t")
            g.rect(cx + 7, ty + 8, 2, 9, "c"); g.vline(cx + 8, ty + 8, 7, "R"); g.set(cx + 7, ty + 16, "B")

    draw_hub_head(g, cx - 11, ty - 18, side=False, expr=expr, glint=glint)
    g.outline()
    return g


def draw_hub_kaela_walk(frame_idx, coat=False):
    """True 8-Frame Alternating Hub Walk Cycle (48x64, facing RIGHT) — supports Coat-OFF & Coat-ON!"""
    g = Grid(48, 64)
    cx = 24
    fy = 60

    poses = [
        ( 7,  0, -7, -1,  0, -6,  7),
        ( 4,  0, -3, -2,  2, -3,  4),
        ( 0,  0,  2, -4,  0,  0,  0),
        (-4,  0,  6, -3, -1,  4, -4),
        (-7, -1,  7,  0,  0,  7, -6),
        (-3, -2,  4,  0,  2,  4, -3),
        ( 2, -4,  0,  0,  0,  0,  0),
        ( 6, -3, -4,  0, -1, -4,  4),
    ]
    nfx, nfy, ffx, ffy, bob, nax, fax = poses[frame_idx % 8]
    ty = 21 + bob
    hip_y = ty + 16

    for dx in range(-8, 9):
        g.set(cx + dx, fy + 1, (24, 16, 30, 95))

    # 1. Far Arm (LEFT ARM = RED GLOVE!) swinging in opposite phase
    sh_y = ty + 4
    g.capsule(cx + 2, sh_y, cx + 2 + fax * 0.55, sh_y + 6, 1.2, "X" if coat else "2")
    g.capsule(cx + 2 + fax * 0.55, sh_y + 6, cx + 2 + fax, sh_y + 12, 1.3, "c")
    g.set(cx + 2 + fax, sh_y + 12, "R")

    # 2. Billowing Black Red-Lined Coat (only when Coat ON!)
    if coat:
        coat_back = -10 - (2 if abs(nfx) >= 6 else 0)
        g.poly([(cx - 5, ty + 2), (cx + 1, ty + 2), (cx + 1, ty + 34), (cx + coat_back, ty + 34)], "B")
        g.poly([(cx - 3, ty + 17), (cx + 2, ty + 17), (cx + 1, ty + 34), (cx + coat_back + 3, ty + 34)], "c")
        g.hline(cx + coat_back, ty + 34, 2 - coat_back, "C")

    def draw_leg(fx, f_lift, is_far):
        foot_x = cx + fx
        foot_y = fy + f_lift
        knee_x = cx + fx * 0.45 + (2.0 if f_lift < 0 else 0.5)
        knee_y = hip_y + 10 + f_lift * 0.4
        skin_c = "2" if is_far else "1"
        boot_c = "X" if is_far else "B"
        g.capsule(cx, hip_y + 1, knee_x, knee_y, 1.5, skin_c)
        g.capsule(knee_x, knee_y, foot_x, foot_y - 2, 1.6, boot_c)
        g.hline(knee_x - 1, knee_y + 1, 3, "C" if is_far else "c")
        if not is_far:
            for t in (0.3, 0.55, 0.8):
                lx = int(round(knee_x + (foot_x - knee_x) * t)) + 1
                ly = int(round(knee_y + (foot_y - 2 - knee_y) * t))
                g.set(lx, ly, "w")
        g.rect(foot_x - 1, foot_y - 2, 5, 2, boot_c)
        g.hline(foot_x - 1, foot_y, 5, "C" if is_far else "c")
        if not is_far:
            g.hline(foot_x, foot_y, 4, "R")

    draw_leg(ffx, ffy, is_far=True)
    draw_leg(nfx, nfy, is_far=False)

    # 3. Side-Profile Torso
    g.rect(cx - 3, hip_y - 2, 7, 5, "B")
    g.rect(cx - 4, hip_y - 4, 8, 3, "L")
    g.set(cx + 3, hip_y - 3, "G")
    g.rect(cx - 4, hip_y - 1, 5, 8, "L")
    g.hline(cx - 4, hip_y + 6, 5, "M")
    g.line(cx - 3, hip_y + 1, cx, hip_y + 3, "s")
    g.rect(cx - 2, ty + 9, 6, 3, "1"); g.vline(cx + 3, ty + 9, 3, "0")
    g.rect(cx - 2, ty + 3, 7, 6, "c"); g.vline(cx + 4, ty + 4, 4, "R")
    g.set(cx + 3, ty + 5, "G"); g.set(cx + 4, ty + 6, "t")
    if coat:
        g.rect(cx - 5, ty + 2, 5, 13, "B"); g.vline(cx, ty + 3, 10, "c")
        g.rect(cx - 3, ty, 7, 3, "B"); g.set(cx + 2, ty + 1, "g")
    else:
        g.rect(cx - 2, ty, 6, 3, "B"); g.hline(cx - 2, ty, 6, "G")

    # 4. Near Arm (RIGHT ARM: bare shoulder + brown strap + black sleeve if Coat OFF, full black coat sleeve if Coat ON!)
    el_x = cx - 1 + nax * 0.55
    el_y = sh_y + 6
    h_x = cx - 1 + nax
    h_y = sh_y + 12
    g.capsule(cx - 2, sh_y, el_x, el_y, 1.5, "B" if coat else "1")
    if not coat:
        g.hline(el_x - 1, el_y - 1, 3, "L")
    else:
        g.line(cx - 2, sh_y, el_x, el_y, "b")
    g.capsule(el_x, el_y, h_x, h_y, 1.3, "B")
    g.rect(h_x - 1, h_y, 2, 2, "0")

    draw_hub_head(g, cx - 10, ty - 17, side=True, expr="calm")
    g.outline()
    return g


def draw_hub_sleeping_kaela(frame_idx):
    """Cozy sleeping Kaela tucked on pillow (ALWAYS Coat OFF — cannot wear coat while asleep!)."""
    g = Grid(48, 64)
    br = [0, 0, -1, -1][frame_idx % 4]
    hx, hy = 15, 39
    # Golden-orange bob hair spread softly on pillow + red bow ear peeking
    g.ellipse(hx - 3, hy + 1, 7, 6, "Y")
    g.ellipse(hx - 2, hy, 6, 5, "y")
    g.ellipse(hx - 5, hy + 3, 3, 3, "O")
    g.rect(hx - 4, hy - 6, 5, 3, "c"); g.hline(hx - 3, hy - 5, 3, "g")  # red-gold bow!
    # Fair face tilted peacefully
    g.ellipse(hx + 2, hy + 1, 5.2, 4.8, "1")
    g.ellipse(hx + 2, hy, 4.2, 3.8, "0")
    g.hline(hx + 1, hy + 1, 3, "K")
    g.hline(hx + 5, hy + 1, 2, "K")
    g.set(hx + 1, hy + 3, "p"); g.set(hx + 5, hy + 3, "p")
    # Bangs (goggles off on nightstand!)
    g.rect(hx - 2, hy - 4, 7, 3, "y"); g.hline(hx - 1, hy - 4, 5, "h")
    # Sleeveless red halter shoulder + pale arm curled near cheek
    g.ellipse(hx + 13, hy + 3 + br, 8, 4.5, "c")
    g.ellipse(hx + 10, hy + 2 + br, 4, 3, "1")
    g.circle(hx + 8, hy + 4 + br, 2.0, "c")  # cozy red glove peeking near chin!
    g.outline()
    return g


# ==============================================================================
# 2. POLISHED ZOOMED FORGE KAELA (160x128) — REFINED ANIME PROPORTIONS + SIMPLER
#    COOL EXPRESSIONS + FULL COAT-OFF & COAT-ON SUPPORT!
# ==============================================================================

# Refined 46x34 Anime-Proportioned Head (cleaner chin, sleeker hair, simpler cool expressions!)
FORGE_HEAD_V4 = [
    ".....................oo.......................",  # 0  ahoge
    "...................ooyyo......................",  # 1
    ".............KKKKKKyyyoKKKKKK.................",  # 2  goggles top rims
    "...........KKssssssKccKssssssKK...............",  # 3  silver rims + red headband
    "..........KrsUUUUssKLLKssUUUUUrK..............",  # 4  dark metallic lenses
    ".........KrcsUUUUUsKLLKsUUUUUscrK.............",  # 5
    ".........KrcssssssKKccKKsssssssrK.............",  # 6  lower rims + red mounts
    "........ooLLyyyyyyyyyyyyyyyyyyLLoo............",  # 7  brown straps + golden hair
    ".......oLyyyyhhhhyyyyyyyhhhhyyyyLo............",  # 8  bright lemon anime highlight
    "....rrr.LyyhhhyyyyhyyyhyyyyhhyyL.rrr..........",  # 9  twin RED-GOLD RIBBON BOW EARS
    "..rrgcr.LyyyyyyyyyyyyyyyyyyyyyyL.rcgrr........",  # 10
    ".rggcccrLyyyyYyyYyyyyyyYyyYyyyyLrcccggr.......",  # 11
    ".rccccccLyYyyY11yYyyyyYy11YyyYyLccccccr.......",  # 12 parted bangs
    "..rCCCCCoLyY11111yYyyYy11111YyLoCCCCCr........",  # 13
    "...rrr..oyY11111111yYy11111111Yyo.rrr.........",  # 14 clean forehead
    ".......oyY110KKKKKK000KKKKKK011yo.............",  # 15 sleek sharp black upper eyelashes!
    ".......oyY10KwwdddK000KdddwwK01yo.............",  # 16 cool half-lidded crimson eyes
    ".......oyY100wEEEd00000dEEEw001yo.............",  # 17 vivid crimson iris
    ".......oYY1000eee0000000eee0001Yo.............",  # 18 subtle ruby glow
    ".......oYY1pp000000000000000pp1Yo.............",  # 19 soft blush
    "......oYYO100000000002000000001OYo............",  # 20 tiny nose dot
    "......oYOO100000000000000000001OOo............",  # 21
    "......oOO.12000000k2222k0000021.SSo...........",  # 22 simple cool gentle smirk + ingot earring!
    ".....oOO...2100000000000000012..SSo...........",  # 23
    ".....oOD....21100000000000112...Suo...........",  # 24 warm orange hair tips
    ".....oOD.....221100000001122.....o............",  # 25 smooth graceful tapered anime chin!
    ".....oD........22211111222....................",  # 26
    "......o..........3322233......................",  # 27 clean neck shadow + asymmetric long right lock!
    "..................21112.......................",  # 28 slender graceful neck!
    "..................21112.......................",  # 29
]

BARONG_BROOCH = [
    ".ttggggtt.",
    "tGgGGGGgGt",
    "tGGgGGgGGt",
    ".tGcGGcGt.",
    "..gGggGg..",
    "..aOOOOa..",
    "...g..g...",
    "....gg....",
]


def draw_forge_head_v4(g, ox, oy, expr="calm", glint=False, soot=False, wet=False):
    """Simpler, cleaner, cooler Kaela expressions (never over-exaggerated!)."""
    mat = [list(r) for r in FORGE_HEAD_V4]
    if expr == "blink":
        mat[15] = list(".......oyY110000000000000000011yo.............")
        mat[16] = list(".......oyY100KKKKKK000KKKKKK001yo.............")
        mat[17] = list(".......oyY100000000000000000001yo.............")
        mat[18] = list(".......oYY100000000000000000001Yo.............")
    elif expr == "happy":
        # Quiet, warm, composed happy smile ^_^
        mat[15] = list(".......oyY1100KKKK00000KKKK0011yo.............")
        mat[16] = list(".......oyY100K0000K000K0000K001yo.............")
        mat[17] = list(".......oyY100000000000000000001yo.............")
        mat[18] = list(".......oYY100000000000000000001Yo.............")
        mat[22] = list("......oOO.12000000k2cc2k0000021.SSo...........")
    elif expr == "focused":
        # Cool composed blacksmith focus (slight brow tilt, calm closed mouth!)
        mat[14] = list("...rrr..oyY11kK0000yYy0000Kk11Yyo.rrr.........")
        mat[22] = list("......oOO.120000000kkkk00000021.SSo...........")
    elif expr == "wince":
        # Clean simple >_< miss wince
        mat[15] = list(".......oyY110K0000000000000K011yo.............")
        mat[16] = list(".......oyY1000KK000000000KK0001yo.............")
        mat[17] = list(".......oyY100000K0000000K000001yo.............")
        mat[18] = list(".......oYY1000KK000000000KK0001Yo.............")
        mat[22] = list("......oOO.120000000k22k00000021.SSo...........")
    elif expr == "deadpan":
        # Classic flat cool Kaela "Get Some Help" stare
        mat[15] = list(".......oyY10KKKKKKKKKKKKKKKKK01yo.............")
        mat[16] = list(".......oyY10KKKKKKKKKKKKKKKKK01yo.............")
        mat[17] = list(".......oyY100wEEEd00000dEEEw001yo.............")
        mat[22] = list("......oOO.120000000kkkk00000021.SSo...........")

    g.stamp(mat, ox, oy)
    if soot:
        g.hline(ox + 12, oy + 19, 3, "B"); g.hline(ox + 13, oy + 20, 2, "b")
        g.hline(ox + 30, oy + 19, 3, "B")
    if wet:
        for wx, wy in ((ox + 12, oy + 18), (ox + 31, oy + 17), (ox + 28, oy + 23)):
            g.vline(wx, wy, 3, "Z"); g.set(wx, wy, "z")
    if glint:
        gx, gy = ox + 27, oy + 4
        g.hline(gx - 5, gy, 11, "w"); g.vline(gx, gy - 5, 11, "w")
        g.line(gx - 3, gy - 3, gx + 3, gy + 3, "g")
        g.line(gx - 3, gy + 3, gx + 3, gy - 3, "g")


def draw_forge_hammer_v4(g, hx, hy, angle_rad, length=32, smear=False, gleam=False):
    ca, sa = math.cos(angle_rad), math.sin(angle_rad)
    px, py = -sa, ca
    bx, by = hx - ca * 7, hy - sa * 7
    ex, ey = hx + ca * length, hy + sa * length

    if smear:
        for deg_off, ch, r in [(-52, "q", 1.7), (-36, "F", 1.9), (-20, "f", 1.5), (-8, "s", 1.0)]:
            a2 = angle_rad + math.radians(deg_off)
            sx = hx + math.cos(a2) * (length + 3)
            sy = hy + math.sin(a2) * (length + 3)
            mx = hx + math.cos(a2 + math.radians(10)) * (length + 7)
            my = hy + math.sin(a2 + math.radians(10)) * (length + 7)
            g.bezier((sx, sy), (mx, my), (ex, ey), ch, r=r)

    g.capsule(bx, by, ex, ey, 1.7, "v")
    g.line(bx, by, ex, ey, "W", thick=1)
    g.capsule(hx - ca * 4, hy - sa * 4, hx + ca * 5, hy + sa * 5, 1.9, "c")
    pts = [
        (ex - ca * 5 - px * 9, ey - sa * 5 - py * 9),
        (ex + ca * 5 - px * 9, ey + sa * 5 - py * 9),
        (ex + ca * 5 + px * 9, ey + sa * 5 + py * 9),
        (ex - ca * 5 + px * 9, ey - sa * 5 + py * 9),
    ]
    g.poly(pts, "U")
    pts_mid = [
        (ex - ca * 4 - px * 7.8, ey - sa * 4 - py * 7.8),
        (ex + ca * 4 - px * 7.8, ey + sa * 4 - py * 7.8),
        (ex + ca * 4 + px * 6.0, ey + sa * 4 + py * 6.0),
        (ex - ca * 4 + px * 6.0, ey - sa * 4 + py * 6.0),
    ]
    g.poly(pts_mid, "u")
    g.line(ex - ca * 2 - px * 6.5, ey - sa * 2 - py * 6.5, ex - ca * 2 + px * 6.5, ey - sa * 2 + py * 6.5, "S", thick=2)
    g.line(ex + ca * 2 - px * 5.5, ey + sa * 2 - py * 5.5, ex + ca * 2 + px * 5.5, ey + sa * 2 + py * 5.5, "s", thick=1)
    g.line(ex - ca * 6 - px * 3, ey - sa * 6 - py * 3, ex - ca * 6 + px * 3, ey - sa * 6 + py * 3, "c", thick=2)
    g.set(ex - ca * 6, ey - sa * 6, "g")

    if gleam:
        gx, gy = ex - px * 8, ey - py * 8
        g.hline(gx - 5, gy, 11, "f"); g.vline(gx, gy - 5, 11, "f")
        g.line(gx - 3, gy - 3, gx + 3, gy + 3, "g")
        g.line(gx - 3, gy + 3, gx + 3, gy - 3, "g")


def draw_forge_tongs_blade(g, hx, hy, angle_rad, blade_heat=None, bent=False):
    """Draw Kaela's steel blacksmith tongs from hand pivot (hx, hy) extending 16px to clamping jaws!"""
    ca, sa = math.cos(angle_rad), math.sin(angle_rad)
    px, py = -sa, ca
    r0x, r0y = hx - ca * 6, hy - sa * 6
    jx, jy = hx + ca * 8, hy + sa * 8
    tx, ty = hx + ca * 16, hy + sa * 16
    g.line(r0x + px, r0y + py, jx, jy, "u", thick=2)
    g.line(r0x - px, r0y - py, jx, jy, "U", thick=2)
    g.circle(jx, jy, 1.8, "S")
    # Twin curved clamping jaws at tip!
    g.line(jx + px, jy + py, tx + px * 1.4, ty + py * 1.4, "S", thick=2)
    g.line(jx - px, jy - py, tx - px * 1.4, ty - py * 1.4, "u", thick=2)
    g.set(tx, ty, "s")


def draw_tongs_clamp_overlay():
    """16x16 foreground tongs-jaw clamp sprite drawn OVER the sword handle on the anvil so tongs physically grip it!"""
    g = Grid(16, 16)
    # Angled steel clamping jaws arriving from top-right (13, 3) clamping handle at (6, 9)
    g.line(13, 2, 8, 7, "u", thick=2)
    g.line(14, 3, 9, 8, "U", thick=2)
    g.circle(9, 7, 1.6, "S")
    # Upper & lower gripping pincer tips wrapping around the sword tang!
    g.line(8, 6, 4, 8, "s", thick=2)
    g.line(9, 8, 5, 11, "S", thick=2)
    g.set(4, 9, "s")
    g.outline()
    return g


def draw_forge_kaela_v4(
    coat=False,
    bob=0,
    lean_x=0,
    expr="calm",
    glint=False,
    soot=False,
    wet=False,
    arm_r_pts=None,
    arm_l_pts=None,
    hammer=None,       # (angle, smear, gleam)
    tongs=None,        # (angle, blade_heat, bent)
    fire_rim=0.0,
    floating_sword=None,  # (fx, fy, ang, heat)
    banner_sword=None,    # "master" | "clear" | "bent"
    sparkles=False,
):
    """
    160x128 Refined Anime-Proportioned Zoomed Forge Kaela (2025 Official Redebut).
    Sleeker shoulders/waist, fuller head ratio, cleaner expressions, supports Coat-OFF & Coat-ON!
    """
    g = Grid(160, 128)
    cx = 80 + lean_x
    hy = 25 + bob      # generous 25px headroom above head
    ny = hy + 30       # collar base (y=55)
    sh_y = ny + 5      # graceful shoulder line (y=60)
    crop_bot = sh_y + 23  # crop hem (y=83)
    waist_y = crop_bot + 10  # belt/shorts (y=93)

    sh_r = (cx - 13, sh_y + 4)  # sleeker graceful shoulders!
    sh_l = (cx + 13, sh_y + 4)
    if arm_r_pts is None:
        arm_r_pts = (-11, 13, -20, 10)
    if arm_l_pts is None:
        arm_l_pts = (11, 14, 5, 25)
    erx, ery = sh_r[0] + arm_r_pts[0], sh_r[1] + arm_r_pts[1]
    hrx, hry = sh_r[0] + arm_r_pts[2], sh_r[1] + arm_r_pts[3]
    elx, ely = sh_l[0] + arm_l_pts[0], sh_l[1] + arm_l_pts[1]
    hlx, hly = sh_l[0] + arm_l_pts[2], sh_l[1] + arm_l_pts[3]

    # 1. Slender Contoured Torso (sleeker waist cx±9.5 -> flared hips cx±13!)
    g.poly([
        (cx - 7, ny + 1), (cx + 7, ny + 1),
        (cx + 14, sh_y + 4), (cx + 12, sh_y + 12),
        (cx - 12, sh_y + 12), (cx - 14, sh_y + 4),
    ], "1")
    g.poly([(cx - 6, ny + 2), (cx + 6, ny + 2), (cx + 12, sh_y + 5), (cx - 12, sh_y + 5)], "0")

    # Slender pale midriff
    g.poly([(cx - 9, crop_bot - 1), (cx + 9, crop_bot - 1), (cx + 11, waist_y + 1), (cx - 11, waist_y + 1)], "1")
    g.poly([(cx - 7, crop_bot), (cx + 7, crop_bot), (cx + 9, waist_y), (cx - 9, waist_y)], "0")
    g.vline(cx - 8, crop_bot, 10, "2"); g.vline(cx + 8, crop_bot, 10, "2")
    g.vline(cx, crop_bot + 5, 3, "2")

    # High-Waisted Black Shorts + Chunky Brown Belt + Mini Hammer Holster
    g.poly([(cx - 11, waist_y), (cx + 11, waist_y), (cx + 14, 127), (cx - 14, 127)], "B")
    g.poly([(cx - 9, waist_y + 2), (cx + 9, waist_y + 2), (cx + 11, 126), (cx - 11, 126)], "b")
    g.poly([(cx - 7, waist_y + 4), (cx + 7, waist_y + 4), (cx + 9, 126), (cx - 9, 126)], "B")
    g.rect(cx - 12, waist_y - 1, 25, 6, "L"); g.hline(cx - 12, waist_y - 1, 25, "l"); g.hline(cx - 12, waist_y + 4, 25, "M")
    g.rect(cx + 1, waist_y - 2, 7, 8, "G"); g.rect(cx + 2, waist_y - 1, 5, 6, "g"); g.rect(cx + 3, waist_y, 3, 4, "L")
    g.poly([(cx - 13, waist_y + 5), (cx - 2, waist_y + 5), (cx - 4, 127), (cx - 15, 127)], "L")
    g.line(cx - 12, waist_y + 6, cx - 14, 126, "l")
    g.line(cx - 10, waist_y + 10, cx - 4, waist_y + 13, "s", thick=2)
    g.line(cx - 7, waist_y + 12, cx - 10, waist_y + 20, "X", thick=2)

    # Fitted Red Ribbed Halter Crop Top
    g.poly([
        (cx - 6, ny + 1), (cx + 6, ny + 1),
        (cx + 12, sh_y + 8), (cx + 10, crop_bot),
        (cx - 10, crop_bot), (cx - 12, sh_y + 8),
    ], "c")
    for rx in range(cx - 8, cx + 9, 3):
        g.vline(rx, sh_y + 7, crop_bot - sh_y - 8, "C")
    for rx in range(cx - 6, cx + 7, 6):
        g.vline(rx, sh_y + 8, crop_bot - sh_y - 10, "R")

    # Collar / Scarf + Chest Straps + Barong Brooch
    g.poly([(cx - 6, ny - 1), (cx + 6, ny - 1), (cx + 8, sh_y + 4), (cx - 8, sh_y + 4)], "B")
    g.hline(cx - 6, ny - 1, 13, "G")
    if coat:
        # Black scarf with gold stripe around neck + open black coat lapels with crimson inner lining!
        g.rect(cx - 9, ny - 1, 19, 6, "B"); g.hline(cx - 8, ny, 17, "b"); g.vline(cx + 4, ny - 1, 6, "g")
        # Open coat sides framing her halter top & shorts!
        g.poly([(cx - 16, sh_y + 2), (cx - 9, sh_y + 3), (cx - 11, 127), (cx - 20, 127)], "B")
        g.poly([(cx + 9, sh_y + 3), (cx + 16, sh_y + 2), (cx + 20, 127), (cx + 11, 127)], "B")
        g.line(cx - 9, sh_y + 3, cx - 11, 127, "c", thick=2)  # crimson inner lining!
        g.line(cx + 9, sh_y + 3, cx + 11, 127, "c", thick=2)
        for by in (sh_y + 12, sh_y + 24, sh_y + 38):
            g.set(cx - 12, by, "g")
    else:
        g.hline(cx - 6, ny + 1, 13, "L"); g.set(cx, ny + 1, "g")
        for nx_o in (-5, -2, 2, 5):
            g.set(cx + nx_o, ny + 3, "t")
        g.rect(cx - 1, ny + 4, 3, 3, "G"); g.set(cx, ny + 5, "t")
        g.rect(cx - 7, sh_y + 1, 3, 3, "G"); g.set(cx - 6, sh_y + 1, "g")
        g.rect(cx + 5, sh_y + 1, 3, 3, "G"); g.set(cx + 6, sh_y + 1, "g")

    g.hline(cx - 10, sh_y + 6, 21, "L"); g.rect(cx - 2, sh_y + 5, 5, 3, "G"); g.set(cx, sh_y + 6, "g")
    g.rect(cx - 10, crop_bot - 2, 21, 3, "L"); g.rect(cx - 2, crop_bot - 3, 5, 4, "G"); g.set(cx, crop_bot - 2, "g")
    g.vline(cx + 5, crop_bot + 1, 5, "g"); g.set(cx + 4, crop_bot + 5, "R")
    g.stamp(BARONG_BROOCH, cx - 10, sh_y + 8)

    # 2. Arms (Viewer-LEFT = her RIGHT hammer arm; Viewer-RIGHT = her LEFT red-gloved tongs arm!)
    if hammer is not None:
        draw_forge_hammer_v4(g, hrx, hry, hammer[0], smear=hammer[1], gleam=hammer[2])
    mid_rx, mid_ry = sh_r[0] + (erx - sh_r[0]) * 0.45, sh_r[1] + (ery - sh_r[1]) * 0.45
    g.capsule(sh_r[0], sh_r[1], mid_rx, mid_ry, 3.0 if coat else 2.8, "B" if coat else "1")
    if not coat:
        g.capsule(sh_r[0] - 0.5, sh_r[1] - 0.7, mid_rx - 0.5, mid_ry - 0.7, 1.7, "0")
    g.capsule(mid_rx, mid_ry, erx, ery, 2.9, "B")
    g.capsule(erx, ery, hrx, hry, 2.6, "B")
    g.line(mid_rx - 1, mid_ry, erx - 1, ery, "b")
    g.line(erx - 1, ery, hrx - 1, hry, "b")
    if not coat:
        g.capsule(mid_rx - 2, mid_ry, mid_rx + 2, mid_ry, 1.2, "L"); g.set(mid_rx - 1, mid_ry, "g")
    g.circle(hrx, hry, 2.8, "1"); g.circle(hrx - 0.5, hry - 0.5, 1.6, "0"); g.set(hrx, hry + 1, "g")

    # Viewer-RIGHT arm (her LEFT red-gloved arm!)
    mid_lx, mid_ly = sh_l[0] + (elx - sh_l[0]) * 0.48, sh_l[1] + (ely - sh_l[1]) * 0.48
    g.capsule(sh_l[0], sh_l[1], mid_lx, mid_ly, 3.0 if coat else 2.8, "B" if coat else "1")
    if not coat:
        g.capsule(sh_l[0] + 0.5, sh_l[1] - 0.7, mid_lx + 0.5, mid_ly - 0.7, 1.7, "0")
        g.capsule(mid_lx - 2, mid_ly - 1, mid_lx + 2, mid_ly - 1, 1.2, "G")
        g.set(mid_lx - 1, mid_ly - 1, "t"); g.set(mid_lx + 1, mid_ly - 1, "t")
        g.capsule(mid_lx, mid_ly + 1, elx, ely, 2.9, "c")
    else:
        g.capsule(mid_lx, mid_ly, elx, ely, 2.9, "B")
    g.capsule(elx, ely, hlx, hly, 2.7, "c")
    g.line(elx + 1, ely, hlx + 1, hly, "R")
    if tongs is not None:
        draw_forge_tongs_blade(g, hlx, hly, tongs[0], tongs[1], tongs[2])
    g.circle(hlx, hly, 2.9, "c"); g.circle(hlx + 0.5, hly - 0.5, 1.6, "R"); g.hline(hlx - 2, hly - 2, 5, "B")

    # Optional mid-air flipping blade (Tongs Flip!)
    if floating_sword is not None:
        fx, fy, fang, fheat = floating_sword
        ca, sa = math.cos(fang), math.sin(fang)
        px, py = -sa, ca
        c_mid = "q" if fheat == "hot" else "F"
        c_hi = "F" if fheat == "hot" else "f"
        pts = [
            (fx - ca * 15 + px * 2.3, fy - sa * 15 + py * 2.3),
            (fx + ca * 12 + px * 2.5, fy + sa * 12 + py * 2.5),
            (fx + ca * 18, fy + sa * 18),
            (fx + ca * 12 - px * 2.5, fy + sa * 12 - py * 2.5),
            (fx - ca * 15 - px * 2.3, fy - sa * 15 - py * 2.3),
        ]
        g.poly(pts, c_mid)
        g.line(fx - ca * 13, fy - sa * 13, fx + ca * 16, fy + sa * 16, c_hi, thick=2)
        g.bezier((fx - 12, fy - 9), (fx, fy - 14), (fx + 12, fy - 9), "t", r=0.8)

    # Optional two-handed finished sword banner (Results!)
    if banner_sword is not None:
        sy = crop_bot + 1
        if banner_sword == "master":
            g.rect(cx - 34, sy - 2, 12, 4, "c"); g.circle(cx - 35, sy, 3, "g")
            g.poly([(cx - 22, sy - 8), (cx - 17, sy - 3), (cx - 17, sy + 4), (cx - 22, sy + 9), (cx - 19, sy)], "G")
            g.circle(cx - 19, sy, 2, "t")
            g.poly([(cx - 17, sy - 3), (cx + 28, sy - 3), (cx + 38, sy), (cx + 28, sy + 4), (cx - 17, sy + 4)], "F")
            g.hline(cx - 16, sy - 1, 48, "f"); g.hline(cx - 16, sy + 1, 44, "t")
        elif banner_sword == "clear":
            g.rect(cx - 30, sy - 1, 10, 4, "W"); g.rect(cx - 20, sy - 6, 3, 13, "G")
            g.poly([(cx - 17, sy - 3), (cx + 24, sy - 3), (cx + 33, sy), (cx + 24, sy + 3), (cx - 17, sy + 3)], "S")
            g.hline(cx - 16, sy - 1, 44, "s")
        elif banner_sword == "bent":
            g.rect(cx - 26, sy, 9, 3, "v"); g.rect(cx - 17, sy - 4, 3, 9, "u")
            pts = [(cx - 14, sy + 1), (cx - 3, sy - 5), (cx + 9, sy + 6), (cx + 20, sy - 4), (cx + 29, sy + 3)]
            for i in range(len(pts) - 1):
                g.capsule(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 2.0, "X")
                g.line(pts[i][0], pts[i][1] - 1, pts[i + 1][0], pts[i + 1][1] - 1, "u")

    # 3. Hand-Pixelled Refined Head!
    draw_forge_head_v4(g, cx - 23, hy, expr=expr, glint=glint, soot=soot, wet=wet)
    g.outline()

    if fire_rim > 0.05:
        g.rim_light_left(fire_rim)

    if sparkles:
        for sx, sy, r in ((cx - 32, hy + 8, 4), (cx + 34, hy + 12, 5), (cx + 26, crop_bot + 6, 3), (cx - 28, crop_bot + 6, 3)):
            g.hline(sx - r, sy, r * 2 + 1, "f")
            g.vline(sx, sy - r, r * 2 + 1, "f")
            g.set(sx, sy, "g")

    return g


# ==============================================================================
# 3. OFFICIAL GALON-CHAN (GA-CHAN!) & PEMALOE PURE 16-BIT PIXEL MASCOTS!
# Drawn faithfully from Reference #1 (top-right, mid-right, bottom-right)!
# ==============================================================================

def draw_galon_chan(mood="calm", coat=False, bob=0):
    """
    32x36 Pure 16-bit Pixel Art Galon-chan (Kaela's official floating water gallon mascot!).
    Faithfully matches Reference #1:
      - Sky-blue translucent 19L water gallon body + signature RED BOTTLE CAP on top!
      - Miniature silver/red goggles perched on forehead!
      - Brown leather strap & tiny tool pouch (plus matching mini BLACK RED-LINED COAT when Kaela wears hers!)
      - Moods: "calm" (:)), "happy" (^_^), "surprised" (o_o), "angry" (WATER TURNS CRIMSON RED!!)
    """
    g = Grid(32, 36)
    cx = 16
    y0 = 4 + bob

    # Water color turns CRIMSON RED when angry/stressed (official Kaela lore!)
    w_hi = "R" if mood == "angry" else "Z"
    w_mid = "c" if mood == "angry" else "n"
    w_sh = "C" if mood == "angry" else "N"

    # Tiny floating legs
    g.rect(cx - 5, y0 + 25, 3, 3, w_sh)
    g.rect(cx + 3, y0 + 25, 3, 3, w_sh)

    # Rounded 19-liter gallon jug body (wider rounded shoulders, slight horizontal water-jug ridges!)
    g.rect(cx - 8, y0 + 8, 17, 17, w_mid)
    g.rect(cx - 9, y0 + 10, 19, 13, w_mid)
    g.rect(cx - 7, y0 + 7, 15, 19, w_mid)
    # Upper translucent bright highlight + water level meniscus!
    g.rect(cx - 7, y0 + 7, 15, 6, w_hi)
    g.rect(cx - 8, y0 + 9, 17, 4, w_hi)
    g.hline(cx - 8, y0 + 13, 17, "z" if mood != "angry" else "R")  # sparkling water line!
    # Vertical glass shine bar on left side
    g.vline(cx - 6, y0 + 9, 12, "z")
    g.vline(cx - 5, y0 + 9, 4, "w")
    # Lower deep shade
    g.rect(cx - 7, y0 + 22, 15, 4, w_sh)

    # Bottle neck & ICONIC BRIGHT RED BOTTLE CAP on top!
    g.rect(cx - 3, y0 + 4, 7, 3, "z")
    g.rect(cx - 4, y0 + 1, 9, 4, "c")
    g.hline(cx - 3, y0 + 1, 7, "R")
    g.hline(cx - 4, y0 + 4, 9, "C")

    # Cute tiny stubby floating arms (raised excitedly on happy/angry!)
    arm_y = y0 + (12 if mood in ("happy", "angry") else 15)
    g.rect(cx - 12, arm_y, 3, 3, w_hi)
    g.rect(cx + 10, arm_y, 3, 3, w_hi)

    # Matching Miniature Silver/Red Goggles perched on forehead! (Ref #1 top-right!)
    g.rect(cx - 7, y0 + 6, 5, 4, "S"); g.rect(cx - 6, y0 + 7, 3, 2, "c"); g.set(cx - 6, y0 + 7, "s")
    g.rect(cx + 3, y0 + 6, 5, 4, "S"); g.rect(cx + 4, y0 + 7, 3, 2, "c"); g.set(cx + 4, y0 + 7, "s")
    g.hline(cx - 2, y0 + 7, 5, "L")

    # Matching Outfit!
    if coat:
        # Adorable tiny BLACK RED-LINED COAT + SCARF with gold trim! (Ref #1 mid-right!)
        g.rect(cx - 9, y0 + 16, 19, 8, "B")
        g.vline(cx - 9, y0 + 17, 7, "b")
        g.hline(cx - 8, y0 + 16, 17, "c")  # red lapel trim!
        g.rect(cx - 4, y0 + 17, 9, 7, "L")  # brown leather belt peeking in middle!
        g.set(cx - 6, y0 + 19, "g"); g.set(cx + 6, y0 + 19, "g")  # tiny gold coat buttons!
    else:
        # Matching Brown Leather Blacksmith Strap & Tiny Tool Pouch! (Ref #1 top-right!)
        g.rect(cx - 8, y0 + 18, 17, 4, "L")
        g.hline(cx - 8, y0 + 18, 17, "l")
        g.rect(cx - 1, y0 + 18, 3, 4, "G"); g.set(cx, y0 + 19, "g")
        g.rect(cx - 7, y0 + 20, 5, 5, "L"); g.hline(cx - 7, y0 + 24, 5, "M")

    # Expressive Cute Face (Ref #1!)
    ey = y0 + 12
    if mood == "happy":
        g.hline(cx - 5, ey, 3, "K"); g.set(cx - 4, ey - 1, "K")
        g.hline(cx + 3, ey, 3, "K"); g.set(cx + 4, ey - 1, "K")
        g.set(cx - 6, ey + 1, "p"); g.set(cx + 6, ey + 1, "p")
        g.rect(cx - 1, ey + 1, 3, 2, "c"); g.set(cx, ey + 1, "R")
    elif mood == "surprised":
        g.rect(cx - 5, ey - 1, 2, 2, "w"); g.set(cx - 4, ey, "K")
        g.rect(cx + 4, ey - 1, 2, 2, "w"); g.set(cx + 4, ey, "K")
        g.rect(cx - 1, ey + 1, 2, 2, "K")
    elif mood == "angry":
        # Fierce slanted angry brows + steaming red water!
        g.line(cx - 5, ey - 1, cx - 3, ey, "K")
        g.line(cx + 5, ey - 1, cx + 3, ey, "K")
        g.set(cx - 4, ey + 1, "f"); g.set(cx + 4, ey + 1, "f")
        g.hline(cx - 2, ey + 2, 5, "K")
    else:
        g.rect(cx - 5, ey, 2, 2, "K"); g.set(cx - 5, ey, "w")
        g.rect(cx + 4, ey, 2, 2, "K"); g.set(cx + 4, ey, "w")
        g.set(cx - 6, ey + 2, "p"); g.set(cx + 6, ey + 2, "p")
        g.hline(cx - 1, ey + 1, 3, "K")

    g.outline()
    return g


def draw_pemaloe_v4(frame_idx):
    """24x24 Chubby Dark-Grey/Black Pemaloe Penguin matching Reference #1 (with cute tiny red ribbon)!"""
    g = Grid(24, 24)
    dy = [0, 1, -2, 0][frame_idx % 4]
    wing = [0, 0, -2, -1][frame_idx % 4]
    cx = 12
    # Shadow
    for dx in range(-5, 6):
        g.set(cx + dx, 22, (24, 16, 30, 95))
    # Feet
    g.rect(cx - 4, 20 + min(0, dy), 3, 2, "G")
    g.rect(cx + 2, 20 + min(0, dy), 3, 2, "G")
    # Chubby dark-charcoal penguin body & cream-white belly (Ref #1!)
    g.ellipse(cx, 13 + dy, 6.5, 7.2, "B")
    g.ellipse(cx, 12 + dy, 5.5, 6.0, "b")
    g.ellipse(cx, 15 + dy, 4.5, 5.0, "w")
    g.ellipse(cx, 16 + dy, 3.8, 3.5, "0")
    # Cute flippers
    g.ellipse(cx - 7, 14 + dy + wing, 2.0, 3.0, "B")
    g.ellipse(cx + 7, 14 + dy + wing, 2.0, 3.0, "B")
    # Beak & cute wide-set dot eyes (Ref #1!)
    g.rect(cx - 1, 11 + dy, 3, 2, "O"); g.hline(cx - 1, 11 + dy, 3, "y")
    if frame_idx == 2:
        g.hline(cx - 4, 9 + dy, 2, "w"); g.hline(cx + 3, 9 + dy, 2, "w")
    else:
        g.set(cx - 4, 9 + dy, "w"); g.set(cx + 4, 9 + dy, "w")
        g.set(cx - 3, 10 + dy, "K"); g.set(cx + 3, 10 + dy, "K")
    # Cute tiny red bow accent on head (matching Ref #1 penguin!)
    g.hline(cx - 3, 5 + dy, 7, "c"); g.set(cx, 5 + dy, "g")
    g.outline()
    return g


# ==============================================================================
# MASTER SPRITE SHEET EXPORTER (BOTH COAT-OFF & COAT-ON!)
# ==============================================================================

def generate_all_v4_characters(out_dir: Path):
    meta = {}

    for coat_mode, suffix in [(False, "nocoat"), (True, "coat")]:
        # 1. Hub Idle (6 frames)
        bobs = [0, 0, 1, 1, 1, 0]
        idle = [draw_hub_kaela_front(coat=coat_mode, bob=bobs[i], expr="blink" if i == 4 else "calm") for i in range(6)]
        meta[f"kaela_hub_idle_{suffix}"] = pack_strip(idle, out_dir / f"kaela_hub_idle_{suffix}.png")

        # 2. Hub Idle Quirks (6f: 0-1 Goggles Glint, 2-3 Hammer Bounce, 4-5 Silent Laugh)
        quirks = [
            draw_hub_kaela_front(coat=coat_mode, bob=0, expr="calm", glint=False, quirk="glint"),
            draw_hub_kaela_front(coat=coat_mode, bob=0, expr="calm", glint=True, quirk="glint"),
            draw_hub_kaela_front(coat=coat_mode, bob=0, expr="calm", quirk="hammer"),
            draw_hub_kaela_front(coat=coat_mode, bob=1, expr="calm", quirk="hammer"),
            draw_hub_kaela_front(coat=coat_mode, bob=0, expr="laugh", quirk="laugh"),
            draw_hub_kaela_front(coat=coat_mode, bob=1, expr="laugh", quirk="laugh"),
        ]
        meta[f"kaela_hub_quirks_{suffix}"] = pack_strip(quirks, out_dir / f"kaela_hub_quirks_{suffix}.png")

        # 3. Hub Walk (True 8-Frame Alternating Walk Cycle!)
        walk = [draw_hub_kaela_walk(i, coat=coat_mode) for i in range(8)]
        meta[f"kaela_hub_walk_{suffix}"] = pack_strip(walk, out_dir / f"kaela_hub_walk_{suffix}.png")

        # 4. Hub Forge Prep (4 frames: step -> heft hammer -> glint ready!)
        prep = [
            draw_hub_kaela_front(coat=coat_mode, bob=0, expr="calm"),
            draw_hub_kaela_front(coat=coat_mode, bob=1, expr="calm", quirk="hammer"),
            draw_hub_kaela_front(coat=coat_mode, bob=0, expr="calm", glint=True, quirk="hammer"),
            draw_hub_kaela_front(coat=coat_mode, bob=0, expr="calm", quirk="hammer"),
        ]
        meta[f"kaela_hub_prep_{suffix}"] = pack_strip(prep, out_dir / f"kaela_hub_prep_{suffix}.png")

        # 5. Zoomed Forge BPM Idle (4f — Left Tongs Arm reaches DOWN to physically clamp Sword Handle on Anvil!)
        # Tongs hand at local (109, 101) -> jaws tip at (97, 111) = world (177, 125) right on the sword handle!
        f_idle = [
            draw_forge_kaela_v4(coat=coat_mode, bob=0, expr="calm",  arm_r_pts=(-11, 13, -20, 10), arm_l_pts=(15, 19, 16, 37), hammer=(-2.15, False, False), tongs=(2.42, None, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=1, expr="calm",  arm_r_pts=(-11, 14, -20, 11), arm_l_pts=(15, 19, 16, 36), hammer=(-2.10, False, False), tongs=(2.42, None, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=2, expr="blink", arm_r_pts=(-11, 14, -20, 12), arm_l_pts=(15, 18, 16, 35), hammer=(-2.08, False, False), tongs=(2.42, None, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=1, expr="calm",  arm_r_pts=(-11, 13, -20, 11), arm_l_pts=(15, 19, 16, 36), hammer=(-2.12, False, False), tongs=(2.42, None, False)),
        ]
        meta[f"kaela_forge_idle_{suffix}"] = pack_strip(f_idle, out_dir / f"kaela_forge_idle_{suffix}.png")

        # 6. Zoomed Forge Intro (4f: enter -> goggles glint -> clamp sword & ready!)
        f_intro = [
            draw_forge_kaela_v4(coat=coat_mode, bob=5, expr="calm",    arm_r_pts=(-11, 15, -18, 22), arm_l_pts=(13, 18, 12, 30), hammer=(-2.4, False, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=1, expr="calm",    glint=True, arm_r_pts=(-11, 13, -20, 10), arm_l_pts=(14, 4, 6, -16), hammer=(-2.15, False, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=0, expr="focused", glint=True, arm_r_pts=(-13, 8, -22, 2), arm_l_pts=(15, 19, 16, 37), hammer=(-1.85, False, True), tongs=(2.42, None, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=0, expr="calm",    arm_r_pts=(-11, 13, -20, 10), arm_l_pts=(15, 19, 16, 37), hammer=(-2.15, False, False), tongs=(2.42, None, False)),
        ]
        meta[f"kaela_forge_intro_{suffix}"] = pack_strip(f_intro, out_dir / f"kaela_forge_intro_{suffix}.png")

        # 7. Zoomed Forge Hammer (7f — Left Tongs ALWAYS clamps the Sword Handle on the Anvil while Right Hand swings & slams!)
        # Impact Frame 4: right hand at local (48, 97), hammer angled +0.30 -> steel face slams squarely onto blade at world (155, 125)!
        f_ham = [
            draw_forge_kaela_v4(coat=coat_mode, bob=1,  lean_x=-1, expr="focused", arm_r_pts=(-13, 10, -22, 6),   arm_l_pts=(16, 19, 17, 36), hammer=(-1.95, False, False), tongs=(2.42, None, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=-1, lean_x=-2, expr="focused", arm_r_pts=(-15, 0,  -23, -10), arm_l_pts=(17, 20, 18, 38), hammer=(-1.62, False, False), tongs=(2.42, None, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=-2, lean_x=-3, expr="focused", arm_r_pts=(-16, -6, -22, -19), arm_l_pts=(18, 21, 19, 39), hammer=(-1.35, False, True),  tongs=(2.42, None, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=1,  lean_x=1,  expr="focused", arm_r_pts=(-15, 12, -21, 22),  arm_l_pts=(15, 19, 15, 36), hammer=(-0.45, True,  False), tongs=(2.42, None, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=3,  lean_x=2,  expr="focused", arm_r_pts=(-15, 17, -21, 30),  arm_l_pts=(14, 18, 14, 34), hammer=(0.24,  False, False), tongs=(2.42, None, False), fire_rim=0.35),
            draw_forge_kaela_v4(coat=coat_mode, bob=1,  lean_x=0,  expr="calm",    arm_r_pts=(-12, 14, -20, 20),  arm_l_pts=(15, 19, 16, 36), hammer=(-1.15, False, False), tongs=(2.42, None, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=4,  lean_x=3,  expr="wince",   arm_r_pts=(-10, 18, -14, 32),  arm_l_pts=(14, 17, 14, 32), hammer=(0.58,  False, False), tongs=(2.35, None, False)),
        ]
        meta[f"kaela_forge_hammer_{suffix}"] = pack_strip(f_ham, out_dir / f"kaela_forge_hammer_{suffix}.png")

        # 8. Zoomed Forge Burn (5f — NO baked fake sword! Tongs reach LEFT into the Furnace so forgeScene draws the ONE real sword!)
        # With kaelaSlideX=-18 in forgeScene, local (38, 89) = world (100, 103), tongs tip at world (84, 103) -> real blade extends into fire (44..84)!
        f_burn = [
            draw_forge_kaela_v4(coat=coat_mode, bob=1, lean_x=-10, expr="focused", arm_r_pts=(-12, 16, -18, 26), arm_l_pts=(-6, 18, -32, 23), hammer=(-2.35, False, False), tongs=(3.14, None, False), fire_rim=0.55),
            draw_forge_kaela_v4(coat=coat_mode, bob=2, lean_x=-14, expr="focused", arm_r_pts=(-12, 16, -18, 27), arm_l_pts=(-8, 18, -36, 23), hammer=(-2.38, False, False), tongs=(3.14, None, False), fire_rim=0.82),
            draw_forge_kaela_v4(coat=coat_mode, bob=1, lean_x=-14, expr="focused", arm_r_pts=(-12, 15, -18, 26), arm_l_pts=(-8, 17, -36, 22), hammer=(-2.38, False, False), tongs=(3.14, None, False), fire_rim=0.95),
            draw_forge_kaela_v4(coat=coat_mode, bob=0, lean_x=-12, expr="calm",    glint=True, arm_r_pts=(-12, 14, -18, 24), arm_l_pts=(-6, 16, -33, 21), hammer=(-2.28, False, False), tongs=(3.12, None, False), fire_rim=1.0),
            draw_forge_kaela_v4(coat=coat_mode, bob=2, lean_x=-6,  expr="deadpan", soot=True,  arm_r_pts=(-12, 16, -18, 26), arm_l_pts=(2,  18, -14, 24), hammer=(-2.40, False, False), tongs=(2.95, None, False), fire_rim=0.30),
        ]
        meta[f"kaela_forge_burn_{suffix}"] = pack_strip(f_burn, out_dir / f"kaela_forge_burn_{suffix}.png")

        # 9. Zoomed Forge Bellows (4f — Right hand directly grips Bellows red handle at world x=112, y=58..70 while Left tongs holds sword on anvil!)
        f_bel = [
            draw_forge_kaela_v4(coat=coat_mode, bob=-1, lean_x=-8,  expr="focused", arm_r_pts=(-15, -5, -27, -18), arm_l_pts=(22, 19, 24, 38), tongs=(2.42, None, False), fire_rim=0.45),
            draw_forge_kaela_v4(coat=coat_mode, bob=2,  lean_x=-10, expr="focused", arm_r_pts=(-16, 0,  -27, -11), arm_l_pts=(24, 18, 26, 35), tongs=(2.42, None, False), fire_rim=0.82),
            draw_forge_kaela_v4(coat=coat_mode, bob=3,  lean_x=-10, expr="calm",    arm_r_pts=(-16, 2,  -27, -8),  arm_l_pts=(24, 17, 26, 34), tongs=(2.42, None, False), fire_rim=0.98),
            draw_forge_kaela_v4(coat=coat_mode, bob=2,  lean_x=-6,  expr="wince",   arm_r_pts=(-13, 0,  -22, -12), arm_l_pts=(20, 18, 22, 35), tongs=(2.42, None, False), fire_rim=0.25),
        ]
        meta[f"kaela_forge_bellows_{suffix}"] = pack_strip(f_bel, out_dir / f"kaela_forge_bellows_{suffix}.png")

        # 10. Zoomed Forge Tongs Flip (5f — NO baked fake sword! forgeScene draws the ONE real sword flipping mid-air!)
        f_flip = [
            draw_forge_kaela_v4(coat=coat_mode, bob=2,  expr="focused", arm_r_pts=(-12, 12, -22, 10), arm_l_pts=(15, 20, 16, 37), hammer=(-2.1, False, False), tongs=(2.45, None, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=-1, expr="focused", arm_r_pts=(-12, 12, -22, 10), arm_l_pts=(14, 8,  11, 12), hammer=(-2.1, False, False), tongs=(-2.2, None, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=-2, expr="calm",    arm_r_pts=(-12, 12, -22, 10), arm_l_pts=(14, 6,  11, 10), hammer=(-2.1, False, False), tongs=(-2.4, None, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=3,  expr="calm",    glint=True, arm_r_pts=(-12, 12, -22, 10), arm_l_pts=(15, 19, 16, 36), hammer=(-2.1, False, False), tongs=(2.42, None, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=3,  expr="wince",   arm_r_pts=(-12, 14, -20, 16), arm_l_pts=(16, 14, 18, 24), hammer=(-2.3, False, False), tongs=(2.25, None, False)),
        ]
        meta[f"kaela_forge_flip_{suffix}"] = pack_strip(f_flip, out_dir / f"kaela_forge_flip_{suffix}.png")

        # 11. Zoomed Forge Water Quench (5f — Body stays cleanly behind anvil while left arm reaches over Water Barrel center!)
        # With kaelaSlideX=+18 in forgeScene (kx=98), body center x=192 (behind anvil heel 212!) & tongs tip reaches world x=264 right over barrel!
        f_quench = [
            draw_forge_kaela_v4(coat=coat_mode, bob=-1, lean_x=14, expr="focused", arm_r_pts=(-10, 15, -16, 24), arm_l_pts=(24, 2,  46, -4),  hammer=(-2.35, False, False), tongs=(1.57, None, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=4,  lean_x=16, expr="focused", arm_r_pts=(-10, 16, -16, 25), arm_l_pts=(26, 8,  46, 12),  hammer=(-2.40, False, False), tongs=(1.57, None, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=2,  lean_x=15, expr="happy",   arm_r_pts=(-10, 15, -16, 24), arm_l_pts=(25, 6,  46, 10),  hammer=(-2.35, False, False), tongs=(1.57, None, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=0,  lean_x=12, expr="calm",    glint=True, sparkles=True, arm_r_pts=(-10, 14, -18, 22), arm_l_pts=(24, 2, 46, -8), hammer=(-2.25, False, False), tongs=(1.57, None, False)),
            draw_forge_kaela_v4(coat=coat_mode, bob=2,  lean_x=14, expr="deadpan", wet=True, arm_r_pts=(-10, 15, -16, 24), arm_l_pts=(24, 10, 42, 14), hammer=(-2.35, False, False), tongs=(1.35, None, False)),
        ]
        meta[f"kaela_forge_quench_{suffix}"] = pack_strip(f_quench, out_dir / f"kaela_forge_quench_{suffix}.png")

        # 12. Zoomed Forge Results Endings (6f: 0-1 S-Rank Masterwork, 2-3 Clear Cool Nod, 4-5 Fail Deadpan — hands empty so the ACTUAL forged gear renders dynamically!)
        f_res = [
            draw_forge_kaela_v4(coat=coat_mode, bob=0,  expr="happy",   glint=True,  sparkles=True, arm_r_pts=(-10, 14, -16, 16), arm_l_pts=(10, 14, 16, 16), banner_sword=None),
            draw_forge_kaela_v4(coat=coat_mode, bob=-2, expr="happy",   glint=False, sparkles=True, arm_r_pts=(-10, 13, -16, 15), arm_l_pts=(10, 13, 16, 15), banner_sword=None),
            draw_forge_kaela_v4(coat=coat_mode, bob=0,  expr="calm",    glint=True,  arm_r_pts=(-10, 14, -15, 17), arm_l_pts=(10, 14, 15, 17), banner_sword=None),
            draw_forge_kaela_v4(coat=coat_mode, bob=1,  expr="calm",    arm_r_pts=(-10, 15, -15, 18), arm_l_pts=(10, 15, 15, 18), banner_sword=None),
            draw_forge_kaela_v4(coat=coat_mode, bob=0,  expr="deadpan", soot=True,   arm_r_pts=(-10, 15, -15, 18), arm_l_pts=(10, 15, 15, 18), banner_sword=None),
            draw_forge_kaela_v4(coat=coat_mode, bob=1,  expr="deadpan", soot=True,   arm_r_pts=(-10, 16, -15, 19), arm_l_pts=(10, 16, 15, 19), banner_sword=None),
        ]
        meta[f"kaela_forge_results_{suffix}"] = pack_strip(f_res, out_dir / f"kaela_forge_results_{suffix}.png")

    # Foreground Tongs Clamp overlay (drawn over sword handle on anvil so tongs physically grip it!)
    meta["tongs_clamp"] = pack_strip([draw_tongs_clamp_overlay()], out_dir / "tongs_clamp.png")

    # Shared Coat-Toggle Animation (reaching to capstock!)
    swap_frames = [
        draw_hub_kaela_front(coat=False, bob=0, quirk="coat_swap"),
        draw_hub_kaela_front(coat=False, bob=1, glint=True, quirk="coat_swap"),
        draw_hub_kaela_front(coat=True, bob=1, glint=True, quirk="coat_swap"),
        draw_hub_kaela_front(coat=True, bob=0, quirk="coat_swap"),
    ]
    meta["kaela_hub_coat_swap"] = pack_strip(swap_frames, out_dir / "kaela_hub_coat_swap.png")

    # Hub Bed Sequence (ALWAYS Coat-OFF — cannot wear coat while asleep!)
    bed_frames = [
        draw_hub_kaela_front(coat=False, bob=3, expr="blink"),
        draw_hub_sleeping_kaela(0),
        draw_hub_sleeping_kaela(1),
        draw_hub_sleeping_kaela(2),
        draw_hub_sleeping_kaela(3),
        draw_hub_kaela_front(coat=False, bob=2, expr="yawn", quirk="stretch"),
        draw_hub_kaela_front(coat=False, bob=0, expr="yawn", quirk="stretch"),
        draw_hub_kaela_front(coat=False, bob=0, expr="calm", glint=True),
    ]
    meta["kaela_hub_bed"] = pack_strip(bed_frames, out_dir / "kaela_hub_bed.png")

    # Official GALON-CHAN (Ga-chan!) Mascot Sheet (both Coat-OFF & Coat-ON!)
    # Frames per sheet: 0-1 Calm float, 2-3 Happy ^_^, 4 Surprised o_o, 5-6 ANGRY RED WATER!
    for coat_mode, suffix in [(False, "nocoat"), (True, "coat")]:
        gal_frames = [
            draw_galon_chan("calm", coat=coat_mode, bob=0),
            draw_galon_chan("calm", coat=coat_mode, bob=-2),
            draw_galon_chan("happy", coat=coat_mode, bob=-1),
            draw_galon_chan("happy", coat=coat_mode, bob=-3),
            draw_galon_chan("surprised", coat=coat_mode, bob=-1),
            draw_galon_chan("angry", coat=coat_mode, bob=0),
            draw_galon_chan("angry", coat=coat_mode, bob=-2),
        ]
        meta[f"galon_{suffix}"] = pack_strip(gal_frames, out_dir / f"galon_{suffix}.png")

    # Official Reference #1 Pemaloe Penguin Plushie (4f bob & hop!)
    pem_frames = [draw_pemaloe_v4(i) for i in range(4)]
    meta["pemaloe"] = pack_strip(pem_frames, out_dir / "pemaloe.png")

    # Native 64x64 V3 Retro Cave Mining Kaela (Coat ON, side-profile facing RIGHT!)
    meta.update(generate_v3_mining_characters(out_dir))
    return meta


# ==============================================================================
# 4. NATIVE V3 RETRO CAVE MINING KAELA (64x64, COAT ON, EXACT V3 PROPORTIONS!)
#    - Replaces funny "drilling" with Two-Handed Heavy Overhead Pickaxe Power-Charge!
#    - Exact block contact at local (51, 36) -> world (147, 120) on 16x16 Minecraft blocks!
# ==============================================================================

def draw_v3_pickaxe(g, hx, hy, angle_rad, length=18, smear=False, gleam=False, charge_aura=False):
    """Crisp V3 Retro Minecraft-inspired Diamond-Trimmed Steel Pickaxe!"""
    ca, sa = math.cos(angle_rad), math.sin(angle_rad)
    px, py = -sa, ca
    bx, by = hx - ca * 4, hy - sa * 4
    ex, ey = hx + ca * length, hy + sa * length

    if smear:
        for deg_off, ch, r in [(-58, "T", 1.3), (-38, "t", 1.5), (-18, "f", 1.2)]:
            a2 = angle_rad + math.radians(deg_off)
            sx = hx + math.cos(a2) * (length + 2)
            sy = hy + math.sin(a2) * (length + 2)
            mx = hx + math.cos(a2 + math.radians(12)) * (length + 5)
            my = hy + math.sin(a2 + math.radians(12)) * (length + 5)
            g.bezier((sx, sy), (mx, my), (ex, ey), ch, r=r)

    # Oak wooden handle + red grip wrap
    g.line(bx, by, ex, ey, "v", thick=2)
    g.line(bx, by, ex, ey, "W", thick=1)
    g.line(hx - ca * 2, hy - sa * 2, hx + ca * 3, hy + sa * 3, "c", thick=2)

    # Curved cyan-steel Minecraft pickaxe blade at tip!
    tip_x, tip_y = ex - ca * 1, ey - sa * 1
    p_top = (tip_x - ca * 3 - px * 9, tip_y - sa * 3 - py * 9)
    p_mid = (tip_x + ca * 2.2,        tip_y + sa * 2.2)
    p_bot = (tip_x - ca * 3 + px * 9, tip_y - sa * 3 + py * 9)
    g.bezier(p_top, p_mid, p_bot, "T", r=1.6)
    g.bezier(p_top, (tip_x + ca * 2.8, tip_y + sa * 2.8), p_bot, "f" if gleam else "t", r=0.9)
    # Gold/steel center socket
    g.circle(tip_x, tip_y, 1.8, "u")
    g.set(tip_x, tip_y, "g")

    if charge_aura:
        # Shimmering power-charge aura around raised pickaxe head!
        for ang_d in range(0, 360, 60):
            ra = math.radians(ang_d)
            g.set(tip_x + math.cos(ra) * 6, tip_y + math.sin(ra) * 6, "g")
        g.hline(tip_x - 4, tip_y, 9, "F")
        g.vline(tip_x, tip_y - 4, 9, "F")
    if gleam:
        gx, gy = p_top[0], p_top[1]
        g.hline(gx - 4, gy, 9, "f"); g.vline(gx, gy - 4, 9, "f")
        g.set(gx, gy, "g")


def draw_v3_held_torch(g, hx, hy, angle_rad=-1.25, phase=0):
    """Crisp V3 Retro lit pixel Torch held in hand!"""
    ca, sa = math.cos(angle_rad), math.sin(angle_rad)
    ex, ey = hx + ca * 11, hy + sa * 11
    g.line(hx - ca * 2, hy - sa * 2, ex, ey, "v", thick=2)
    g.line(hx, hy, ex, ey, "W", thick=1)
    g.circle(ex, ey, 1.5, "B")
    sw = -1 if phase % 2 == 0 else 1
    fx, fy = ex + ca * 2, ey + sa * 2
    g.circle(fx + sw * 0.4, fy - 1, 2.6, "q")
    g.circle(fx + sw * 0.5, fy - 1.5, 1.7, "F")
    g.set(fx, fy - 1, "f")


def draw_v3_mine_kaela(
    stride=0,
    bob=0,
    lean_x=0,
    expr="calm",
    arm_far=None,     # (elx, ely, hx, hy) relative to shoulder (cx+2, sh_y)
    arm_near=None,    # (elx, ely, hx, hy) relative to shoulder (cx-2, sh_y)
    tool=None,        # "pickaxe" | "torch" | "ore" | None
    tool_hand="near", # "near" | "far" | "both"
    tool_angle=-0.6,
    smear=False,
    gleam=False,
    charge_aura=False,
    fire_rim=0.0,
    torch_phase=0,
    glint=False,
):
    """
    80x80 Native V3 Retro Side-Profile Mining Kaela (Coat ON, exact V3 Hub Kaela head & boots!).
    Generous +16px overhead headroom so raised Power-Charge Pickaxe NEVER clips!
    Standing centered at cx=34, feet at fy=76 (world floor y=144 when drawn at KAELA_X=88, KAELA_Y=68!).
    Active block face sits at local x=56, center (62, 52) = world (150, 120)!
    """
    g = Grid(80, 80)
    cx = 34 + lean_x
    fy = 76
    ty = 37 + bob
    hip_y = ty + 16
    sh_y = ty + 4

    # Ground shadow
    for dx in range(-8, 10):
        g.set(cx + dx, fy + 1, (24, 16, 30, 95))

    # Stride leg positions
    nfx = int(round(stride * 7))
    ffx = int(round(-stride * 7))
    nfy = -1 if stride < -0.5 else 0
    ffy = -1 if stride > 0.5 else 0

    # Far arm (LEFT ARM = red blacksmith glove!)
    if arm_far is None:
        fax = int(round(-stride * 6))
        f_el = (cx + 2 + fax * 0.55, sh_y + 6)
        f_hd = (cx + 2 + fax, sh_y + 12)
    else:
        f_el = (cx + 2 + arm_far[0], sh_y + arm_far[1])
        f_hd = (cx + 2 + arm_far[2], sh_y + arm_far[3])

    # Near arm (RIGHT ARM = black coat sleeve + bare hand w/ gold ring!)
    if arm_near is None:
        nax = int(round(stride * 6))
        n_el = (cx - 1 + nax * 0.55, sh_y + 6)
        n_hd = (cx - 1 + nax, sh_y + 12)
    else:
        n_el = (cx - 1 + arm_near[0], sh_y + arm_near[1])
        n_hd = (cx - 1 + arm_near[2], sh_y + arm_near[3])

    # 1. Far Arm (behind body)
    g.capsule(cx + 2, sh_y, f_el[0], f_el[1], 1.3, "X")
    g.capsule(f_el[0], f_el[1], f_hd[0], f_hd[1], 1.4, "c")
    g.set(f_hd[0], f_hd[1], "R")

    # 2. Billowing Long Black Red-Lined Coat Back Skirt!
    coat_back = -10 - (2 if abs(nfx) >= 5 else 0)
    g.poly([(cx - 5, ty + 2), (cx + 2, ty + 2), (cx + 2, ty + 34), (cx + coat_back, ty + 34)], "B")
    g.poly([(cx - 3, ty + 17), (cx + 2, ty + 17), (cx + 2, ty + 34), (cx + coat_back + 3, ty + 34)], "c")
    g.hline(cx + coat_back, ty + 34, 3 - coat_back, "C")

    # 3. Legs & Tall White-Laced Red-Soled Boots!
    def draw_leg(fx, f_lift, is_far):
        foot_x = cx + fx
        foot_y = fy + f_lift
        knee_x = cx + fx * 0.45 + (2.0 if f_lift < 0 else 0.5)
        knee_y = hip_y + 10 + f_lift * 0.4
        skin_c = "2" if is_far else "1"
        boot_c = "X" if is_far else "B"
        g.capsule(cx, hip_y + 1, knee_x, knee_y, 1.5, skin_c)
        g.capsule(knee_x, knee_y, foot_x, foot_y - 2, 1.6, boot_c)
        g.hline(knee_x - 1, knee_y + 1, 3, "C" if is_far else "c")
        if not is_far:
            for t in (0.3, 0.55, 0.8):
                lx = int(round(knee_x + (foot_x - knee_x) * t)) + 1
                ly = int(round(knee_y + (foot_y - 2 - knee_y) * t))
                g.set(lx, ly, "w")
        g.rect(foot_x - 1, foot_y - 2, 5, 2, boot_c)
        g.hline(foot_x - 1, foot_y, 5, "C" if is_far else "c")
        if not is_far:
            g.hline(foot_x, foot_y, 4, "R")

    draw_leg(ffx, ffy, is_far=True)
    draw_leg(nfx, nfy, is_far=False)

    # 4. Side-Profile Torso (Coat ON + Red Halter Peek + Black-Gold Scarf!)
    g.rect(cx - 3, hip_y - 2, 7, 5, "B")
    g.rect(cx - 4, hip_y - 4, 8, 3, "L"); g.set(cx + 3, hip_y - 3, "G")
    g.rect(cx - 4, hip_y - 1, 5, 8, "L"); g.hline(cx - 4, hip_y + 6, 5, "M")
    g.rect(cx - 2, ty + 9, 6, 3, "1"); g.vline(cx + 3, ty + 9, 3, "0")
    g.rect(cx - 2, ty + 3, 7, 6, "c"); g.vline(cx + 4, ty + 4, 4, "R")
    g.set(cx + 3, ty + 5, "G"); g.set(cx + 4, ty + 6, "t")
    g.rect(cx - 5, ty + 2, 5, 13, "B"); g.vline(cx, ty + 3, 10, "c")
    g.rect(cx - 3, ty, 7, 3, "B"); g.set(cx + 2, ty + 1, "g")

    # 5. Exact V3 Hub Kaela Side-Profile Head!
    head_expr = "calm" if expr not in ("laugh", "blink", "yawn") else expr
    draw_hub_head(g, cx - 10, ty - 17, side=True, expr=head_expr, glint=glint)

    # 6. Held Tool (Pickaxe / Torch / Sparkling Ore Gem!)
    thx, thy = f_hd if tool_hand == "far" else n_hd
    if tool == "pickaxe":
        draw_v3_pickaxe(g, thx, thy, tool_angle, length=18, smear=smear, gleam=gleam, charge_aura=charge_aura)
    elif tool == "torch":
        draw_v3_held_torch(g, thx, thy, angle_rad=tool_angle, phase=torch_phase)
    elif tool == "ore":
        ox, oy = thx + 4, thy - 4
        g.poly([(ox, oy - 4), (ox + 3, oy), (ox, oy + 4), (ox - 3, oy)], "t")
        g.set(ox, oy - 2, "f"); g.set(ox - 1, oy, "w")
        g.hline(ox - 4, oy - 4, 5, "g"); g.vline(ox - 2, oy - 6, 5, "g")

    # 7. Near Arm (Black Coat Sleeve + Hand gripping tool!)
    g.capsule(cx - 2, sh_y, n_el[0], n_el[1], 1.5, "B")
    g.line(cx - 2, sh_y, n_el[0], n_el[1], "b")
    g.capsule(n_el[0], n_el[1], n_hd[0], n_hd[1], 1.4, "B")
    g.rect(n_hd[0] - 1, n_hd[1], 2, 2, "0")
    g.set(n_hd[0], n_hd[1] + 1, "g")

    g.outline()
    if fire_rim > 0.05:
        # Warm right-side torchlight rim!
        w, h = g.w, g.h
        src = g.img.copy().load()
        rim_c = (255, 198, 92, 255)
        for yy in range(1, h - 1):
            for xx in range(1, w - 2):
                c0 = src[xx, yy]
                if c0[3] < 180:
                    continue
                if src[xx + 1, yy][3] < 100 or src[xx + 2, yy][3] < 100:
                    t = min(0.7, fire_rim * 0.65)
                    g.px[xx, yy] = (
                        int(c0[0] * (1 - t) + rim_c[0] * t),
                        int(c0[1] * (1 - t) + rim_c[1] * t),
                        int(c0[2] * (1 - t) + rim_c[2] * t),
                        255,
                    )
    return g


def generate_v3_mining_characters(out_dir: Path):
    meta = {}

    # 1. Walk Right with Pickaxe (8f alternating stride!)
    walk_strides = [0.95, 0.55, 0.0, -0.55, -0.95, -0.55, 0.0, 0.55]
    walk_bobs    = [0, 1, 0, -1, 0, 1, 0, -1]
    m_walk = [
        draw_v3_mine_kaela(
            stride=walk_strides[i], bob=walk_bobs[i],
            arm_near=(4, 6, 11, 8), tool="pickaxe", tool_angle=-0.55 + walk_strides[i] * 0.14,
        )
        for i in range(8)
    ]
    meta["kaela_mine_walk"] = pack_strip(m_walk, out_dir / "kaela_mine_walk.png")

    # 2. Pickaxe Multi-Hit Swing (7f: Windup Low -> High -> Peak Gleam -> Fast Smear -> DIRECT BLOCK IMPACT -> Recoil -> Miss!)
    # Frame 4 Impact: hand at (cx-1+14, sh_y+8) = (41, 33) -> pickaxe tip length 18 at +0.18 rad -> local (58, 36)?
    # Better: hand at local (36, 33) -> length 15..17 lands pickaxe edge cleanly at local (51, 36) = active block face!
    m_swing = [
        draw_v3_mine_kaela(stride=-0.25, bob=0,  lean_x=-1, arm_near=(-4, 2, -9, -4),  arm_far=(2, 6, 4, 10),   tool="pickaxe", tool_angle=-2.35),
        draw_v3_mine_kaela(stride=-0.4,  bob=-1, lean_x=-2, arm_near=(-6, -4, -8, -12), arm_far=(1, 5, 2, 8),   tool="pickaxe", tool_angle=-1.95),
        draw_v3_mine_kaela(stride=-0.45, bob=-2, lean_x=-2, arm_near=(-4, -8, -2, -16), arm_far=(0, 4, 1, 6),   tool="pickaxe", tool_angle=-1.55, gleam=True),
        draw_v3_mine_kaela(stride=0.35,  bob=0,  lean_x=1,  arm_near=(6, -1, 12, 1),    arm_far=(4, 5, 8, 6),   tool="pickaxe", tool_angle=-0.35, smear=True),
        draw_v3_mine_kaela(stride=0.55,  bob=1,  lean_x=2,  arm_near=(6, 4,  10, 8),    arm_far=(5, 6, 9, 9),   tool="pickaxe", tool_angle=0.18,  gleam=True),
        draw_v3_mine_kaela(stride=0.2,   bob=0,  lean_x=0,  arm_near=(5, 5,  10, 7),    arm_far=(3, 6, 6, 10),  tool="pickaxe", tool_angle=-0.45),
        draw_v3_mine_kaela(stride=-0.3,  bob=2,  lean_x=-2, expr="blink", arm_near=(3, 8, 8, 15), arm_far=(2, 8, 6, 13), tool="pickaxe", tool_angle=0.85),
    ]
    meta["kaela_mine_swing"] = pack_strip(m_swing, out_dir / "kaela_mine_swing.png")

    # 3. Heavy Two-Handed Overhead Pickaxe Power-Charge (5f — REPLACES funny pickaxe drilling!!)
    # Frame 0: Brace -> Frames 1-2: Two-handed pulled-back overhead power charge w/ aura -> Frame 3: Peak White-Gold DING -> Frame 4: HUGE OVERHEAD CLEAVE!
    m_charge = [
        draw_v3_mine_kaela(stride=-0.4,  bob=1,  lean_x=-2, arm_near=(-5, -2, -9, -8),   arm_far=(-2, -1, -6, -7),  tool="pickaxe", tool_angle=-2.25),
        draw_v3_mine_kaela(stride=-0.65, bob=0,  lean_x=-4, arm_near=(-7, -7, -11, -15), arm_far=(-4, -5, -8, -14), tool="pickaxe", tool_angle=-2.05, charge_aura=True),
        draw_v3_mine_kaela(stride=-0.70, bob=-1, lean_x=-5, arm_near=(-8, -8, -12, -16), arm_far=(-5, -6, -9, -15), tool="pickaxe", tool_angle=-1.95, charge_aura=True),
        draw_v3_mine_kaela(stride=-0.70, bob=-2, lean_x=-5, arm_near=(-7, -9, -10, -17), arm_far=(-4, -7, -7, -16), tool="pickaxe", tool_angle=-1.75, charge_aura=True, gleam=True, glint=True),
        draw_v3_mine_kaela(stride=0.75,  bob=2,  lean_x=3,  arm_near=(6, 4, 11, 8),      arm_far=(5, 5, 10, 8),     tool="pickaxe", tool_angle=0.22,  smear=True, gleam=True),
    ]
    meta["kaela_mine_charge"] = pack_strip(m_charge, out_dir / "kaela_mine_charge.png")

    # 4. Torch Placement in Darkness (5f: Pull Lit Torch -> Reach Wall -> Empty Hand Slapped on Lit Wall Torch w/ Firelight -> Cool Nod -> Dark-Trip Miss!)
    m_torch = [
        draw_v3_mine_kaela(stride=0.1,  bob=0,  arm_near=(4, 5, 9, 5),    tool="torch",   tool_angle=-1.35, torch_phase=0),
        draw_v3_mine_kaela(stride=0.25, bob=-1, arm_near=(7, 0, 14, -4),  tool="torch",   tool_angle=-1.15, fire_rim=0.55, torch_phase=1),
        draw_v3_mine_kaela(stride=0.2,  bob=0,  arm_near=(8, -1, 15, -5), tool=None,      fire_rim=0.95, glint=True),
        draw_v3_mine_kaela(stride=0.0,  bob=0,  expr="laugh", arm_near=(4, 6, 10, 8), tool="pickaxe", tool_angle=-0.65, fire_rim=0.45),
        draw_v3_mine_kaela(stride=-0.4, bob=3,  lean_x=-3, expr="blink", arm_near=(-2, 8, 2, 14), tool=None),
    ]
    meta["kaela_mine_torch"] = pack_strip(m_torch, out_dir / "kaela_mine_torch.png")

    # 5. Ore Discovery Expression (4f: Cool understated sparkle-smirk holding up discovered ore!)
    m_find = [
        draw_v3_mine_kaela(stride=0.1, bob=0,  expr="calm",  arm_near=(5, 4, 11, 2), tool="ore"),
        draw_v3_mine_kaela(stride=0.1, bob=-1, expr="laugh", arm_near=(5, 3, 12, 0), tool="ore", glint=True),
        draw_v3_mine_kaela(stride=0.1, bob=-1, expr="laugh", arm_near=(5, 3, 12, 0), tool="ore", glint=True),
        draw_v3_mine_kaela(stride=0.1, bob=0,  expr="calm",  arm_near=(5, 4, 11, 2), tool="ore"),
    ]
    meta["kaela_mine_find"] = pack_strip(m_find, out_dir / "kaela_mine_find.png")

    # 6. Mining Results Endings (6f: S-Rank 2f, Clear 2f, Fail 2f)
    m_res = [
        draw_v3_mine_kaela(stride=0.0, bob=-1, expr="laugh", arm_near=(5, 2, 12, -2), tool="ore", glint=True),
        draw_v3_mine_kaela(stride=0.0, bob=0,  expr="laugh", arm_near=(5, 3, 12, -1), tool="ore", glint=True),
        draw_v3_mine_kaela(stride=0.1, bob=0,  expr="calm",  arm_near=(4, 5, 10, 6),  tool="pickaxe", tool_angle=-0.85, glint=True),
        draw_v3_mine_kaela(stride=0.1, bob=1,  expr="calm",  arm_near=(4, 6, 10, 7),  tool="pickaxe", tool_angle=-0.80),
        draw_v3_mine_kaela(stride=-0.2, bob=2, expr="blink", arm_near=(2, 8, 6, 14),  tool="pickaxe", tool_angle=0.95),
        draw_v3_mine_kaela(stride=-0.2, bob=3, expr="blink", arm_near=(2, 9, 6, 15),  tool="pickaxe", tool_angle=1.00),
    ]
    meta["kaela_mine_results"] = pack_strip(m_res, out_dir / "kaela_mine_results.png")
    return meta

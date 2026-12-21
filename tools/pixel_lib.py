"""
Crisp 1:1 Pixel Art Raster & Shading Toolkit for Kaela's Forge.
Provides pixel-perfect primitives, Bezier strokes, ordered dithering,
selective outlines (sel-out), dynamic warm firelight rim-lighting,
and sprite-sheet packing.
"""
import math
from PIL import Image

# Unified Warm Forge + Melatonin Dusk + Kaela Kovalskia Color Palette (RGBA)
PAL = {
    "T": (0, 0, 0, 0),
    # Outlines (warm plum-dark, never harsh pure black)
    "INK": (24, 18, 30, 255),
    "INK_W": (44, 27, 36, 255),
    "INK_HAIR": (108, 70, 36, 255),
    "INK_RED": (96, 16, 32, 255),
    "INK_STEEL": (32, 36, 50, 255),

    # Kaela Skin
    "SKIN_HI": (255, 234, 218, 255),
    "SKIN_MID": (245, 206, 184, 255),
    "SKIN_SH": (214, 159, 138, 255),
    "SKIN_DEEP": (176, 118, 104, 255),
    "BLUSH": (242, 134, 146, 255),

    # Kaela Blonde Hair
    "HAIR_SPARK": (255, 250, 224, 255),
    "HAIR_HI": (252, 235, 170, 255),
    "HAIR_MID": (235, 200, 110, 255),
    "HAIR_SH": (196, 148, 68, 255),
    "HAIR_DEEP": (146, 98, 42, 255),

    # Kaela Bright Red Eyes & Accents (Sunglasses, Headband, Belt, Left Glove)
    "EYE_W": (255, 248, 244, 255),
    "EYE_HI": (255, 138, 154, 255),
    "EYE_MID": (228, 42, 74, 255),
    "EYE_DARK": (122, 16, 40, 255),

    "RED_SPARK": (255, 208, 214, 255),
    "RED_HI": (252, 92, 108, 255),
    "RED_MID": (214, 38, 60, 255),
    "RED_SH": (146, 22, 42, 255),
    "RED_DARK": (92, 14, 28, 255),

    # Classic Black/White Dress + Draped Fluffy Jacket + Grey Choker
    "WHT_HI": (255, 250, 246, 255),
    "WHT_MID": (230, 220, 228, 255),
    "WHT_SH": (182, 168, 186, 255),

    "BLK_HI": (80, 74, 98, 255),
    "BLK_MID": (46, 42, 58, 255),
    "BLK_SH": (30, 26, 40, 255),

    "FUR_HI": (218, 212, 226, 255),
    "FUR_MID": (164, 156, 178, 255),
    "FUR_SH": (110, 102, 126, 255),

    "CHOKER_HI": (132, 126, 148, 255),
    "CHOKER_MID": (92, 86, 108, 255),

    # Gold & Metal Accents
    "GOLD_SPARK": (255, 250, 204, 255),
    "GOLD_HI": (255, 222, 114, 255),
    "GOLD_MID": (228, 168, 52, 255),
    "GOLD_SH": (158, 102, 26, 255),

    # Forged Steel / Anvil / Hammer Head / Tongs
    "STEEL_SPARK": (240, 246, 255, 255),
    "STEEL_HI": (190, 200, 218, 255),
    "STEEL_MID": (130, 142, 164, 255),
    "STEEL_SH": (82, 90, 110, 255),
    "STEEL_DARK": (48, 52, 68, 255),

    # Oak Wood / Hammer Handle / Workshop Beams
    "WOOD_HI": (176, 116, 74, 255),
    "WOOD_MID": (130, 78, 48, 255),
    "WOOD_SH": (86, 48, 32, 255),
    "WOOD_DARK": (52, 28, 24, 255),

    # Fire / Molten Hot Steel / Sparks
    "FIRE_W": (255, 252, 224, 255),
    "FIRE_Y": (255, 220, 88, 255),
    "FIRE_O": (255, 132, 42, 255),
    "FIRE_R": (214, 52, 46, 255),
    "FIRE_D": (128, 24, 34, 255),

    # Water / Quench Steam / Ice Sheen
    "WAT_HI": (184, 236, 250, 255),
    "WAT_MID": (98, 174, 206, 255),
    "WAT_SH": (54, 114, 148, 255),
    "WAT_DARK": (32, 68, 96, 255),

    "STM_HI": (246, 248, 255, 255),
    "STM_MID": (204, 214, 234, 255),
    "STM_SH": (150, 164, 192, 255),

    # Cozy Workshop Stone, Brick, Dusk Sky, Bed
    "SKY_TOP": (26, 20, 46, 255),
    "SKY_MID": (46, 35, 76, 255),
    "SKY_LOW": (82, 56, 104, 255),
    "STAR": (255, 244, 206, 255),

    "WALL_DARK": (40, 28, 40, 255),
    "WALL_MID": (60, 42, 54, 255),
    "WALL_HI": (84, 58, 68, 255),
    "BRICK_DARK": (56, 34, 42, 255),
    "BRICK_MID": (88, 50, 56, 255),
    "BRICK_HI": (124, 70, 68, 255),

    "FLOOR_DARK": (48, 30, 34, 255),
    "FLOOR_MID": (74, 46, 44, 255),
    "FLOOR_HI": (104, 66, 56, 255),

    "BED_PIL_HI": (246, 238, 252, 255),
    "BED_PIL_SH": (196, 180, 212, 255),
    "QUILT_HI": (222, 86, 112, 255),
    "QUILT_MID": (178, 46, 74, 255),
    "QUILT_SH": (122, 26, 50, 255),

    # Obsidian / Masterwork Sword Specials
    "OBS_HI": (158, 124, 206, 255),
    "OBS_MID": (96, 68, 144, 255),
    "OBS_SH": (48, 34, 78, 255),
    "STAR_HI": (255, 252, 224, 255),
    "STAR_MID": (132, 232, 255, 255),
    "STAR_SH": (66, 158, 214, 255),

    # Soot / Shadow
    "SOOT": (38, 32, 42, 255),
    "SHADOW": (18, 12, 24, 120),
    "SHADOW_SOFT": (18, 12, 24, 70),
}

BAYER_2X2 = [
    [0, 2],
    [3, 1],
]


def col(c):
    if isinstance(c, str):
        return PAL[c]
    return c


class PixelCanvas:
    """Crisp pixel canvas backed by a PIL RGBA image."""
    def __init__(self, w, h, fill=(0, 0, 0, 0)):
        self.w = int(w)
        self.h = int(h)
        self.img = Image.new("RGBA", (self.w, self.h), col(fill))
        self.px = self.img.load()

    def copy(self):
        c = PixelCanvas(self.w, self.h)
        c.img = self.img.copy()
        c.px = c.img.load()
        return c

    def get(self, x, y):
        ix, iy = int(x), int(y)
        if 0 <= ix < self.w and 0 <= iy < self.h:
            return self.px[ix, iy]
        return (0, 0, 0, 0)

    def p(self, x, y, c, blend=False):
        ix, iy = int(round(x)), int(round(y))
        if 0 <= ix < self.w and 0 <= iy < self.h:
            rgba = col(c)
            if not blend or rgba[3] == 255:
                self.px[ix, iy] = rgba
            elif rgba[3] > 0:
                dr, dg, db, da = self.px[ix, iy]
                a = rgba[3] / 255.0
                inv = 1.0 - a
                out_a = a + (da / 255.0) * inv
                if out_a <= 0:
                    return
                r = int(round((rgba[0] * a + dr * (da / 255.0) * inv) / out_a))
                g = int(round((rgba[1] * a + dg * (da / 255.0) * inv) / out_a))
                b = int(round((rgba[2] * a + db * (da / 255.0) * inv) / out_a))
                self.px[ix, iy] = (
                    max(0, min(255, r)),
                    max(0, min(255, g)),
                    max(0, min(255, b)),
                    max(0, min(255, int(round(out_a * 255)))),
                )

    def rect(self, x, y, w, h, c, blend=False):
        x0, y0 = int(round(x)), int(round(y))
        x1, y1 = x0 + int(round(w)), y0 + int(round(h))
        for yy in range(max(0, y0), min(self.h, y1)):
            for xx in range(max(0, x0), min(self.w, x1)):
                self.p(xx, yy, c, blend=blend)

    def rect_dither(self, x, y, w, h, c1, c2, ratio=0.5):
        x0, y0 = int(round(x)), int(round(y))
        x1, y1 = x0 + int(round(w)), y0 + int(round(h))
        thresh = int(ratio * 4)
        for yy in range(max(0, y0), min(self.h, y1)):
            for xx in range(max(0, x0), min(self.w, x1)):
                b = BAYER_2X2[yy & 1][xx & 1]
                self.p(xx, yy, c2 if b < thresh else c1)

    def hline(self, x, y, length, c, blend=False):
        self.rect(x, y, length, 1, c, blend=blend)

    def vline(self, x, y, length, c, blend=False):
        self.rect(x, y, 1, length, c, blend=blend)

    def line(self, x0, y0, x1, y1, c, thickness=1, blend=False):
        x0, y0, x1, y1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
        dx = abs(x1 - x0)
        dy = abs(y1 - y0)
        sx = 1 if x0 < x1 else -1
        sy = 1 if y0 < y1 else -1
        err = dx - dy
        r = max(0, (thickness - 1) // 2)
        while True:
            if thickness <= 1:
                self.p(x0, y0, c, blend=blend)
            elif thickness == 2:
                self.p(x0, y0, c, blend=blend)
                self.p(x0 + 1, y0, c, blend=blend)
                self.p(x0, y0 + 1, c, blend=blend)
            else:
                self.circle(x0, y0, r, c, blend=blend)
            if x0 == x1 and y0 == y1:
                break
            e2 = 2 * err
            if e2 > -dy:
                err -= dy
                x0 += sx
            if e2 < dx:
                err += dx
                y0 += sy

    def circle(self, cx, cy, r, c, blend=False):
        cx, cy = int(round(cx)), int(round(cy))
        ri = int(round(r))
        r2 = (r + 0.35) ** 2
        for dy in range(-ri - 1, ri + 2):
            for dx in range(-ri - 1, ri + 2):
                if dx * dx + dy * dy <= r2:
                    self.p(cx + dx, cy + dy, c, blend=blend)

    def ellipse(self, cx, cy, rx, ry, c, blend=False):
        if rx <= 0 or ry <= 0:
            return
        cx_i, cy_i = int(round(cx)), int(round(cy))
        rxi, ryi = int(math.ceil(rx)), int(math.ceil(ry))
        for dy in range(-ryi, ryi + 1):
            for dx in range(-rxi, rxi + 1):
                if (dx / rx) ** 2 + (dy / ry) ** 2 <= 1.04:
                    self.p(cx_i + dx, cy_i + dy, c, blend=blend)

    def capsule(self, x0, y0, x1, y1, r, c, blend=False):
        """Draw a thick rounded segment (great for pixel limbs, handles, hammers)."""
        dist = math.hypot(x1 - x0, y1 - y0)
        steps = max(1, int(dist * 2.5))
        for i in range(steps + 1):
            t = i / steps
            x = x0 + (x1 - x0) * t
            y = y0 + (y1 - y0) * t
            if r <= 0.7:
                self.p(x, y, c, blend=blend)
            else:
                self.circle(x, y, r, c, blend=blend)

    def poly(self, pts, c, blend=False):
        """Scanline fill polygon for crisp angled blades, hammers, dresses, arcs."""
        if len(pts) < 3:
            return
        ys = [p[1] for p in pts]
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
                    t = (fy - y1) / (y2 - y1)
                    xs.append(x1 + t * (x2 - x1))
            xs.sort()
            for i in range(0, len(xs) - 1, 2):
                xa = max(0, int(math.floor(xs[i])))
                xb = min(self.w - 1, int(math.ceil(xs[i + 1])))
                for x in range(xa, xb + 1):
                    self.p(x, y, c, blend=blend)

    def bezier(self, p0, p1, p2, c, thickness=1, blend=False):
        steps = 28
        prev = p0
        for i in range(1, steps + 1):
            t = i / steps
            u = 1 - t
            x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0]
            y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]
            self.line(prev[0], prev[1], x, y, c, thickness=thickness, blend=blend)
            prev = (x, y)

    def rot_rect(self, cx, cy, length, width, angle_rad, c):
        """Draw a crisp rotated rectangle centered at (cx, cy)."""
        ca, sa = math.cos(angle_rad), math.sin(angle_rad)
        hl, hw = length / 2.0, width / 2.0
        corners = [(-hl, -hw), (hl, -hw), (hl, hw), (-hl, hw)]
        pts = [(cx + x * ca - y * sa, cy + x * sa + y * ca) for x, y in corners]
        self.poly(pts, c)

    def blit(self, other, dx=0, dy=0):
        """Alpha-composite another PixelCanvas onto this one."""
        self.img.alpha_composite(other.img, (int(round(dx)), int(round(dy))))

    def add_sel_outline(self, default_ink="INK"):
        """
        Apply a clean 4-neighbor selective pixel outline (sel-out):
        uses a context-appropriate dark shade adjacent to hair, red, or skin
        so characters look warm, clean, and pro-indie.
        """
        src = self.img.copy()
        spx = src.load()
        ink_default = col(default_ink)
        ink_hair = col("INK_HAIR")
        ink_red = col("INK_RED")
        ink_warm = col("INK_W")

        for y in range(self.h):
            for x in range(self.w):
                if spx[x, y][3] > 20:
                    continue
                # Inspect 4-neighbors
                neighbors = []
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < self.w and 0 <= ny < self.h:
                        nc = spx[nx, ny]
                        if nc[3] > 180:
                            neighbors.append(nc)
                if not neighbors:
                    continue
                # Pick selective outline tint based on brightest neighbor hue
                r = sum(n[0] for n in neighbors) / len(neighbors)
                g = sum(n[1] for n in neighbors) / len(neighbors)
                b = sum(n[2] for n in neighbors) / len(neighbors)
                if r > 200 and g > 165 and b < 175:
                    # Blonde hair / gold -> warm bronze-brown sel-out
                    self.px[x, y] = ink_hair
                elif r > 175 and g < 110 and b < 110:
                    # Red sunglasses / glove / belt -> deep crimson sel-out
                    self.px[x, y] = ink_red
                elif r > 195 and g > 140 and b > 120:
                    # Skin -> warm brown-plum sel-out
                    self.px[x, y] = ink_warm
                else:
                    self.px[x, y] = ink_default

    def apply_rim_light(self, side="left", color="FIRE_O", strength=0.65, y_min=0, y_max=None):
        """
        Add warm pixel rim-lighting onto the edge pixels facing the forge fire!
        Creates gorgeous Melatonin-like atmosphere during Sword Burning & Bellows.
        """
        if y_max is None:
            y_max = self.h
        src = self.img.copy()
        spx = src.load()
        rc, gc, bc, _ = col(color)
        dx = -1 if side == "left" else 1
        for y in range(max(0, y_min), min(self.h, y_max)):
            for x in range(self.w):
                c = spx[x, y]
                if c[3] < 200:
                    continue
                # Check if 1 or 2 px toward the fire is transparent or outline
                nx1 = x + dx
                nx2 = x + dx * 2
                is_edge = False
                if 0 <= nx1 < self.w and spx[nx1, y][3] < 80:
                    is_edge = True
                elif 0 <= nx2 < self.w and spx[nx2, y][3] < 80:
                    is_edge = True
                if is_edge:
                    # Skip pure outline ink so silhouette stays crisp, warm interior edge
                    lum = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
                    if lum < 36:
                        # Slightly warm up the outline pixel itself
                        self.px[x, y] = (
                            min(255, int(c[0] + 42 * strength)),
                            min(255, int(c[1] + 18 * strength)),
                            c[2],
                            c[3],
                        )
                    else:
                        s = strength * (0.95 if (0 <= nx1 < self.w and spx[nx1, y][3] < 80) else 0.45)
                        nr = min(255, int(c[0] * (1 - s) + rc * s))
                        ng = min(255, int(c[1] * (1 - s) + gc * s))
                        nb = min(255, int(c[2] * (1 - s) + bc * s))
                        self.px[x, y] = (nr, ng, nb, c[3])

    def draw_glow(self, cx, cy, radius, color, max_alpha=70, dither=True):
        """Subtle dithered pixel glow (for forge hearth, lanterns, white-hot steel)."""
        cx_i, cy_i = int(round(cx)), int(round(cy))
        ri = int(math.ceil(radius))
        rc, gc, bc, _ = col(color)
        for dy in range(-ri, ri + 1):
            for dx in range(-ri, ri + 1):
                d = math.hypot(dx, dy)
                if d > radius:
                    continue
                t = 1.0 - (d / radius)
                t = t * t
                xx, yy = cx_i + dx, cy_i + dy
                if dither:
                    # Ordered dither banding for authentic pixel-art light falloff
                    b = BAYER_2X2[yy & 1][xx & 1] / 4.0
                    band = int(t * 4.0 + b * 0.65) / 4.0
                    a = int(max_alpha * min(1.0, band))
                else:
                    a = int(max_alpha * t)
                if a > 4:
                    self.p(xx, yy, (rc, gc, bc, a), blend=True)


def pack_strip(frames, path):
    """Pack a list of PixelCanvas frames horizontally into a crisp PNG sprite sheet."""
    if not frames:
        raise ValueError("No frames to pack")
    fw, fh = frames[0].w, frames[0].h
    sheet = Image.new("RGBA", (fw * len(frames), fh), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        sheet.paste(f.img, (i * fw, 0))
    sheet.save(path, "PNG")
    return {"file": path.name, "frameWidth": fw, "frameHeight": fh, "frames": len(frames)}

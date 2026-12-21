"""
V4 Hi-Bit Pure Pixel Art Drawing Library (640x360 native, exact 2x integer scale to 1280x720).
100% hard-edged handmade pixel primitives with hue-shifted 4-tone anime palettes,
tapered pixel limbs/curves, ordered Bayer dithering, firelight rim-shading,
and selective hue-aware pixel outlines.
"""
import math
from PIL import Image, ImageDraw

# Hue-Shifted Hi-Bit Anime Pixel Palette (Kaela 2025 Redebut + Workshop + Caves)
C = {
    "TRANS": (0, 0, 0, 0),

    # Selective Inks / Outlines
    "INK":      (26, 18, 34, 255),   # Deep plum-black primary ink
    "INK_SOFT": (62, 42, 60, 255),   # Soft inner contour
    "OUT_SKIN": (128, 84, 96, 255),  # Warm rose-plum skin edge
    "OUT_HAIR": (132, 66, 28, 255),  # Warm chestnut hair outline
    "OUT_RED":  (92, 14, 28, 255),   # Deep crimson outline
    "OUT_GOLD": (118, 72, 18, 255),  # Bronze-gold outline
    "OUT_BLUE": (24, 58, 108, 255),  # Deep sapphire Galon outline

    # Fair Porcelain Skin (hue-shifted toward lavender-peach in shadow)
    "SKIN_HI":   (255, 246, 240, 255),
    "SKIN_MID":  (249, 228, 218, 255),
    "SKIN_SH":   (224, 190, 192, 255),
    "SKIN_DEEP": (184, 142, 152, 255),
    "BLUSH":     (250, 168, 184, 255),
    "MOUTH":     (164, 92, 106, 255),

    # Golden-Yellow -> Warm Orange Tips Hair (Kaela signature gradient!)
    "HAIR_SPEC": (255, 252, 204, 255),
    "HAIR_HI":   (255, 232, 92, 255),
    "HAIR_MID":  (248, 200, 52, 255),
    "HAIR_SH":   (220, 150, 34, 255),
    "HAIR_TIPH": (255, 162, 48, 255),
    "HAIR_TIP":  (244, 114, 34, 255),
    "HAIR_TIPD": (192, 72, 26, 255),

    # Sharp Sleek Crimson Eyes
    "EYE_WHT":   (255, 252, 255, 255),
    "EYE_WSH":   (216, 208, 228, 255),
    "EYE_HI":    (255, 116, 134, 255),
    "EYE_MID":   (224, 28, 56, 255),
    "EYE_DARK":  (124, 14, 34, 255),
    "LASH":      (32, 18, 34, 255),

    # Vivid Crimson Red (Bow, Halter Crop Top, Coat Lining, Left Glove/Warmer, Boot Straps/Soles)
    "RED_SPEC":  (255, 132, 136, 255),
    "RED_HI":    (244, 66, 82, 255),
    "RED_MID":   (204, 28, 48, 255),
    "RED_SH":    (148, 18, 36, 255),
    "RED_DARK":  (96, 12, 26, 255),

    # Matte Charcoal-Black (Coat, Scarf, Shorts, Right Sleeve, Boots)
    "BLK_HI":    (96, 92, 114, 255),
    "BLK_MID":   (58, 54, 72, 255),
    "BLK_SH":    (36, 33, 48, 255),
    "BLK_DARK":  (22, 20, 32, 255),

    # Mahogany Leather (Tool Belt, Dual-Hammer Holster, Chest Straps, Goggle Straps)
    "LTH_HI":    (188, 126, 84, 255),
    "LTH_MID":   (140, 84, 52, 255),
    "LTH_SH":    (96, 54, 34, 255),
    "LTH_DARK":  (60, 32, 22, 255),

    # Ornate Gold & Turquoise (Barong Brooch, Collar Trim, Buckles, Armband, Buttons)
    "GOLD_SPEC": (255, 250, 190, 255),
    "GOLD_HI":   (252, 214, 88, 255),
    "GOLD_MID":  (218, 158, 42, 255),
    "GOLD_SH":   (152, 98, 24, 255),
    "TURQ_HI":   (148, 244, 252, 255),
    "TURQ_MID":  (54, 192, 210, 255),
    "TURQ_SH":   (28, 124, 148, 255),

    # Silver / Forged Steel (Goggles Rim, Ingot Earring, Hammer, Pickaxe, Tongs, Anvil)
    "STL_SPEC":  (246, 250, 255, 255),
    "STL_HI":    (204, 214, 232, 255),
    "STL_MID":   (146, 158, 180, 255),
    "STL_SH":    (94, 104, 126, 255),
    "STL_DARK":  (54, 60, 78, 255),

    # Pure White (Boot Laces, Thigh Pouch, Speculars, Steam)
    "WHT_HI":    (252, 250, 255, 255),
    "WHT_MID":   (222, 218, 232, 255),
    "WHT_SH":    (172, 166, 188, 255),

    # Wood / Handles
    "WOOD_HI":   (174, 114, 70, 255),
    "WOOD_MID":  (130, 80, 48, 255),
    "WOOD_SH":   (88, 52, 34, 255),
    "WOOD_DARK": (52, 30, 24, 255),

    # Fire / Molten Glow / Torchlight
    "FIRE_W":    (255, 252, 224, 255),
    "FIRE_Y":    (255, 216, 84, 255),
    "FIRE_O":    (255, 130, 42, 255),
    "FIRE_R":    (216, 48, 36, 255),
    "FIRE_D":    (128, 22, 24, 255),

    # Galon-chan Sky-Blue Water Jug Palette
    "GAL_SPEC":  (228, 248, 255, 255),
    "GAL_HI":    (148, 220, 255, 255),
    "GAL_MID":   (84, 178, 236, 255),
    "GAL_SH":    (48, 126, 192, 255),
    "GAL_DARK":  (30, 82, 140, 255),

    # Galon-chan Angry Crimson Water Palette
    "GALR_SPEC": (255, 202, 206, 255),
    "GALR_HI":   (255, 108, 116, 255),
    "GALR_MID":  (218, 36, 56, 255),
    "GALR_SH":   (152, 20, 38, 255),
    "GALR_DARK": (96, 14, 28, 255),

    # Diamond / Starlight Cyan Pickaxe & Ore Accents
    "DIA_SPEC":  (224, 255, 255, 255),
    "DIA_HI":    (106, 242, 248, 255),
    "DIA_MID":   (44, 196, 216, 255),
    "DIA_SH":    (24, 124, 152, 255),

    # Obsidian / Purple Cave Accents
    "OBS_HI":    (138, 102, 196, 255),
    "OBS_MID":   (78, 52, 122, 255),
    "OBS_SH":    (44, 28, 74, 255),
    "OBS_DARK":  (24, 16, 44, 255),

    # Ancient Debris Cinnamon-Bronze Palette
    "DEB_HI":    (176, 124, 104, 255),
    "DEB_MID":   (126, 82, 68, 255),
    "DEB_SH":    (86, 54, 46, 255),
    "DEB_DARK":  (54, 34, 30, 255),
}

BAYER_2X2 = ((0, 2), (3, 1))
BAYER_4X4 = (
    (0, 8, 2, 10),
    (12, 4, 14, 6),
    (3, 11, 1, 9),
    (15, 7, 13, 5),
)


def col(c):
    if isinstance(c, str):
        return C[c]
    return c


class PxCanvas:
    """Crisp 1-pixel precision RGBA canvas for hi-bit pure pixel art."""

    def __init__(self, w, h, fill=None):
        self.w = int(w)
        self.h = int(h)
        bg = col(fill) if fill is not None else (0, 0, 0, 0)
        self.img = Image.new("RGBA", (self.w, self.h), bg)
        self.px = self.img.load()
        self.draw = ImageDraw.Draw(self.img)

    def copy(self):
        out = PxCanvas(self.w, self.h)
        out.img = self.img.copy()
        out.px = out.img.load()
        out.draw = ImageDraw.Draw(out.img)
        return out

    def p(self, x, y, c):
        ix, iy = int(round(x)), int(round(y))
        if 0 <= ix < self.w and 0 <= iy < self.h:
            rgba = col(c)
            if rgba[3] == 255:
                self.px[ix, iy] = rgba
            elif rgba[3] > 0:
                dst = self.px[ix, iy]
                a = rgba[3] / 255.0
                ia = 1.0 - a
                if dst[3] == 0:
                    self.px[ix, iy] = rgba
                else:
                    self.px[ix, iy] = (
                        int(rgba[0] * a + dst[0] * ia),
                        int(rgba[1] * a + dst[1] * ia),
                        int(rgba[2] * a + dst[2] * ia),
                        min(255, int(rgba[3] + dst[3] * ia)),
                    )

    def erase(self, x, y):
        ix, iy = int(round(x)), int(round(y))
        if 0 <= ix < self.w and 0 <= iy < self.h:
            self.px[ix, iy] = (0, 0, 0, 0)

    def get(self, x, y):
        if 0 <= x < self.w and 0 <= y < self.h:
            return self.px[x, y]
        return (0, 0, 0, 0)

    def hline(self, x, y, length, c):
        ix, iy, n = int(round(x)), int(round(y)), int(round(length))
        for dx in range(n):
            self.p(ix + dx, iy, c)

    def vline(self, x, y, length, c):
        ix, iy, n = int(round(x)), int(round(y)), int(round(length))
        for dy in range(n):
            self.p(ix, iy + dy, c)

    def rect(self, x, y, w, h, c):
        ix, iy = int(round(x)), int(round(y))
        iw, ih = int(round(w)), int(round(h))
        if iw <= 0 or ih <= 0:
            return
        rgba = col(c)
        if rgba[3] == 255:
            x0, y0 = max(0, ix), max(0, iy)
            x1, y1 = min(self.w - 1, ix + iw - 1), min(self.h - 1, iy + ih - 1)
            if x1 >= x0 and y1 >= y0:
                self.draw.rectangle([x0, y0, x1, y1], fill=rgba)
        else:
            for yy in range(iy, iy + ih):
                for xx in range(ix, ix + iw):
                    self.p(xx, yy, rgba)

    def rect_outline(self, x, y, w, h, c):
        self.hline(x, y, w, c)
        self.hline(x, y + h - 1, w, c)
        self.vline(x, y, h, c)
        self.vline(x + w - 1, y, h, c)

    def dither_rect(self, x, y, w, h, c1, c2, ratio=0.5, ordered4=True):
        """Ordered pixel dithering between c1 and c2 (ratio = proportion of c2)."""
        ix, iy, iw, ih = int(round(x)), int(round(y)), int(round(w)), int(round(h))
        r1, r2 = col(c1), col(c2)
        for yy in range(max(0, iy), min(self.h, iy + ih)):
            for xx in range(max(0, ix), min(self.w, ix + iw)):
                if ordered4:
                    thresh = (BAYER_4X4[yy & 3][xx & 3] + 0.5) / 16.0
                else:
                    thresh = (BAYER_2X2[yy & 1][xx & 1] + 0.5) / 4.0
                self.p(xx, yy, r2 if ratio > thresh else r1)

    def vgrad_dither(self, x, y, w, h, c_top, c_bot):
        """Smooth vertical pixel-art dithered gradient between two colors."""
        ix, iy, iw, ih = int(round(x)), int(round(y)), int(round(w)), int(round(h))
        r1, r2 = col(c_top), col(c_bot)
        for dy in range(ih):
            yy = iy + dy
            if yy < 0 or yy >= self.h:
                continue
            t = dy / max(1, ih - 1)
            for xx in range(max(0, ix), min(self.w, ix + iw)):
                thresh = (BAYER_4X4[yy & 3][xx & 3] + 0.5) / 16.0
                self.p(xx, yy, r2 if t > thresh else r1)

    def circle(self, cx, cy, r, c):
        rgba = col(c)
        r2 = r * r
        for yy in range(max(0, int(math.floor(cy - r))), min(self.h, int(math.ceil(cy + r)) + 1)):
            dy = yy - cy
            for xx in range(max(0, int(math.floor(cx - r))), min(self.w, int(math.ceil(cx + r)) + 1)):
                dx = xx - cx
                if dx * dx + dy * dy <= r2:
                    self.p(xx, yy, rgba)

    def ellipse(self, cx, cy, rx, ry, c):
        rgba = col(c)
        if rx <= 0 or ry <= 0:
            return
        for yy in range(max(0, int(math.floor(cy - ry))), min(self.h, int(math.ceil(cy + ry)) + 1)):
            ny = (yy - cy) / ry
            for xx in range(max(0, int(math.floor(cx - rx))), min(self.w, int(math.ceil(cx + rx)) + 1)):
                nx = (xx - cx) / rx
                if nx * nx + ny * ny <= 1.0:
                    self.p(xx, yy, rgba)

    def poly(self, pts, c):
        rgba = col(c)
        ipts = [(int(round(x)), int(round(y))) for x, y in pts]
        if len(ipts) >= 3:
            if rgba[3] == 255:
                self.draw.polygon(ipts, fill=rgba)
            else:
                tmp = Image.new("RGBA", (self.w, self.h), (0, 0, 0, 0))
                ImageDraw.Draw(tmp).polygon(ipts, fill=rgba)
                self.img.alpha_composite(tmp)

    def line(self, x0, y0, x1, y1, c, width=1):
        rgba = col(c)
        dx = x1 - x0
        dy = y1 - y0
        steps = max(1, int(max(abs(dx), abs(dy)) * 1.6))
        rad = (width - 1) * 0.5
        for i in range(steps + 1):
            t = i / steps
            x = x0 + dx * t
            y = y0 + dy * t
            if width <= 1:
                self.p(x, y, rgba)
            else:
                self.circle(x, y, rad, rgba)

    def tapered_limb(self, x0, y0, x1, y1, r0, r1, c, highlight=None, shadow=None, light_dir=(-0.7, -0.7)):
        """Draw a smooth pixel-art tapered limb/sleeve/strap with directional rim highlight & shadow!"""
        dx, dy = x1 - x0, y1 - y0
        dist = math.hypot(dx, dy)
        steps = max(2, int(dist * 2.0))
        nx, ny = (-dy / max(0.01, dist), dx / max(0.01, dist))
        # Ensure normal points toward light_dir
        if nx * light_dir[0] + ny * light_dir[1] < 0:
            nx, ny = -nx, -ny

        # Base silhouette
        for i in range(steps + 1):
            t = i / steps
            cx = x0 + dx * t
            cy = y0 + dy * t
            r = r0 + (r1 - r0) * t
            self.circle(cx, cy, r, c)

        # Directional highlight & shadow strips along the limb
        if shadow is not None:
            for i in range(steps + 1):
                t = i / steps
                r = r0 + (r1 - r0) * t
                cx = x0 + dx * t - nx * max(0.5, r * 0.45)
                cy = y0 + dy * t - ny * max(0.5, r * 0.45)
                self.circle(cx, cy, max(0.5, r * 0.55), shadow)
        if highlight is not None:
            for i in range(steps + 1):
                t = i / steps
                r = r0 + (r1 - r0) * t
                cx = x0 + dx * t + nx * max(0.5, r * 0.48)
                cy = y0 + dy * t + ny * max(0.5, r * 0.48)
                self.circle(cx, cy, max(0.45, r * 0.42), highlight)

    def quad_bezier(self, p0, p1, p2, c, r0=1.2, r1=1.2):
        """Draw a smooth tapered quadratic bezier stroke (hair strands, ribbons, laces, smears)."""
        steps = max(8, int((math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + math.hypot(p2[0] - p1[0], p2[1] - p1[1])) * 1.8))
        for i in range(steps + 1):
            t = i / steps
            u = 1.0 - t
            x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0]
            y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]
            r = r0 + (r1 - r0) * t
            if r <= 0.65:
                self.p(x, y, c)
            else:
                self.circle(x, y, r, c)

    def blit(self, other, ox=0, oy=0, flip_x=False):
        src = other.img if isinstance(other, PxCanvas) else other
        if flip_x:
            src = src.transpose(Image.FLIP_LEFT_RIGHT)
        self.img.alpha_composite(src, (int(round(ox)), int(round(oy))))

    def add_selective_outline(self, default_ink="INK", hue_aware=True):
        """
        Adds a crisp 1-pixel 4-connected outline around opaque pixels.
        When hue_aware=True, automatically chooses warm chestnut around yellow/orange hair,
        deep crimson around bright red fabric, rose-plum around fair skin, and deep plum-black elsewhere!
        """
        src = self.img.copy()
        spx = src.load()
        ink_def = col(default_ink)
        out_hair = col("OUT_HAIR")
        out_red = col("OUT_RED")
        out_skin = col("OUT_SKIN")
        out_blue = col("OUT_BLUE")

        to_paint = []
        for y in range(self.h):
            for x in range(self.w):
                if spx[x, y][3] > 20:
                    continue
                neighbors = []
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < self.w and 0 <= ny < self.h:
                        nc = spx[nx, ny]
                        if nc[3] > 180:
                            neighbors.append(nc)
                if not neighbors:
                    continue
                if not hue_aware:
                    to_paint.append((x, y, ink_def))
                    continue
                # Classify dominant neighbor hue
                r = sum(n[0] for n in neighbors) / len(neighbors)
                g = sum(n[1] for n in neighbors) / len(neighbors)
                b = sum(n[2] for n in neighbors) / len(neighbors)
                if r > 215 and g > 185 and b > 175:
                    # Fair skin or white lace
                    c_out = out_skin if (r > 235 and g < 238 and b < 228) else ink_def
                elif r > 200 and g > 110 and b < 110:
                    # Golden yellow / warm orange hair!
                    c_out = out_hair
                elif r > 175 and g < 85 and b < 95:
                    # Vivid crimson red
                    c_out = out_red
                elif b > 175 and r < 140:
                    # Galon blue / diamond cyan
                    c_out = out_blue
                else:
                    c_out = ink_def
                to_paint.append((x, y, c_out))

        for x, y, c_out in to_paint:
            self.px[x, y] = c_out

    def apply_firelight_rim(self, side="left", strength=0.75):
        """Adds crisp glowing orange/gold rim pixels along the fire-facing silhouette edge."""
        spx = self.img.copy().load()
        rim_hot = col("FIRE_Y")
        rim_warm = col("FIRE_O")
        dx_check = -1 if side == "left" else 1
        for y in range(1, self.h - 1):
            for x in range(1, self.w - 1):
                c0 = spx[x, y]
                if c0[3] < 200:
                    continue
                # Check if facing side is transparent or dark outline (edge pixel!)
                c_out1 = spx[x + dx_check, y]
                c_out2 = spx[max(0, min(self.w - 1, x + dx_check * 2)), y]
                is_edge = c_out1[3] < 100
                is_near = (not is_edge) and c_out2[3] < 100
                if is_edge:
                    t = min(1.0, strength)
                    self.px[x, y] = (
                        int(c0[0] * (1 - t) + rim_hot[0] * t),
                        int(c0[1] * (1 - t) + rim_hot[1] * t),
                        int(c0[2] * (1 - t) + rim_hot[2] * t),
                        255,
                    )
                elif is_near:
                    t = min(0.65, strength * 0.55)
                    self.px[x, y] = (
                        int(c0[0] * (1 - t) + rim_warm[0] * t),
                        int(c0[1] * (1 - t) + rim_warm[1] * t),
                        int(c0[2] * (1 - t) + rim_warm[2] * t),
                        255,
                    )


def pack_strip(frames, out_path):
    """Packs a list of PxCanvas or PIL Images into a crisp horizontal PNG sprite strip."""
    imgs = [f.img if isinstance(f, PxCanvas) else f for f in frames]
    fw, fh = imgs[0].size
    sheet = Image.new("RGBA", (fw * len(imgs), fh), (0, 0, 0, 0))
    for i, im in enumerate(imgs):
        sheet.paste(im, (i * fw, 0))
    sheet.save(out_path)
    return {
        "file": out_path.name,
        "frameWidth": fw,
        "frameHeight": fh,
        "frames": len(imgs),
        "cols": len(imgs),
    }

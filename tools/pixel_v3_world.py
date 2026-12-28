"""
100% Pure Hand-Crafted 16-Bit Pixel Art Workshop Environments, Props & Minecraft-Style Cave Mining Assets (320x180 native V3 Retro!).
Warm cream-sandstone plaster walls inspired by Kaela's real post-redebut workshop (Ref #1)
for ultra-clean Melatonin-grade foreground readability:
  - workshop_hub_bg_day.png   (Sunlit Morning blue sky, clouds, golden sunbeams, arched Front Door slot!)
  - workshop_hub_bg_night.png (Cozy Starry Moonlit Night Workshop, exact 1:1 layout match!)
  - workshop_door.png         (38x70, 3f: Daytime Sunlit Unlocked, Swung Ajar, Nighttime Padlocked!)
  - capstock.png              (32x64, 2f: Long Coat Hanging vs Empty Wooden Pegs!)
  - forge_stage_bg.png        (320x180 Zoomed Forge Stage: bright warm plaster, starry moon window, brick furnace, oak water barrel)
  - cave_tiles.png            (16x16, 24 authentic Minecraft-style biome stone/ore/mineshaft blocks across all 4 sword biomes!)
  - mine_cracks.png           (16x16, 5f progressive Minecraft block fracture overlays!)
  - mine_torch.png            (16x24, 4f flickering wall-mounted pixel torch!)
  - mine_ores.png             (16x16, 12f popped collectible pixel ore items across all 4 biomes!)
"""
import math
from pathlib import Path
from pixel_lib import PixelCanvas, PAL, pack_strip

# Bright Warm Plaster & Library-Smithy Workshop Palette Extensions
W_PLAST_HI   = (224, 206, 178, 255)
W_PLAST_MID  = (202, 180, 152, 255)
W_PLAST_SH   = (172, 148, 124, 255)

W_NPLAST_HI  = (206, 188, 164, 255)
W_NPLAST_MID = (184, 164, 140, 255)
W_NPLAST_SH  = (154, 132, 112, 255)

W_WOOD_HI    = (162, 108, 68, 255)
W_WOOD_MID   = (118, 72, 46, 255)
W_WOOD_SH    = (78, 46, 32, 255)
W_WOOD_DK    = (48, 28, 24, 255)
W_FLR_HI     = (148, 98, 62, 255)
W_FLR_MID    = (116, 74, 48, 255)
W_FLR_DK     = (76, 46, 34, 255)

DAY_TOP      = (86, 174, 242, 255)
DAY_MID      = (142, 214, 255, 255)
DAY_LOW      = (206, 242, 255, 255)
DAY_SUN      = (255, 248, 184, 255)


def draw_plaster_wall(c, x0, y0, w, h, daytime=False):
    hi  = W_PLAST_HI  if daytime else W_NPLAST_HI
    mid = W_PLAST_MID if daytime else W_NPLAST_MID
    sh  = W_PLAST_SH  if daytime else W_NPLAST_SH
    c.rect(x0, y0, w, h, mid)
    c.rect(x0, y0, w, 14, sh)
    c.rect_dither(x0, y0 + 12, w, 6, sh, mid, 0.5)
    c.rect(x0, y0 + 22, w, max(1, h - 42), hi)
    c.rect_dither(x0, y0 + h - 22, w, 8, hi, mid, 0.5)
    for sx, sy, sw, sh_p in [(12, 26, 16, 7), (28, 34, 14, 6), (222, 28, 18, 7), (238, 36, 15, 6), (218, 86, 16, 6)]:
        if x0 <= sx and sx + sw <= x0 + w and y0 <= sy and sy + sh_p <= y0 + h:
            c.rect(sx, sy, sw, sh_p, mid)
            c.hline(sx, sy, sw, sh)


def draw_warm_floor(c, x0, y0, w, h, ph=9):
    c.rect(x0, y0, w, h, W_FLR_DK)
    row = 0
    for y in range(y0, y0 + h, ph):
        c.rect(x0, y + 1, w, min(ph - 1, y0 + h - y - 1), W_FLR_MID)
        c.hline(x0, y + 1, w, W_FLR_HI)
        off = (row * 29) % 52
        for sx in range(x0 + off, x0 + w, 54):
            c.vline(sx, y, min(ph, y0 + h - y), W_FLR_DK)
        row += 1


def draw_arched_window(c, wx, wy, ww, wh, daytime=False):
    """Cozy arched gothic workshop window — Sunlit Blue Morning Sky (Day) vs Starry Moonlit Sky (Night)!"""
    cx = wx + ww // 2
    arch_r = ww // 2
    c.rect(wx - 3, wy + arch_r - 2, ww + 6, wh - arch_r + 5, W_WOOD_DK)
    c.circle(cx, wy + arch_r, arch_r + 3, W_WOOD_DK)
    c.rect(wx - 2, wy + arch_r - 1, ww + 4, wh - arch_r + 3, W_WOOD_MID)
    c.circle(cx, wy + arch_r, arch_r + 2, W_WOOD_MID)

    sky = PixelCanvas(ww, wh)
    if daytime:
        sky.rect(0, 0, ww, wh // 3, DAY_TOP)
        sky.rect_dither(0, wh // 3 - 2, ww, 6, DAY_TOP, DAY_MID, 0.5)
        sky.rect(0, wh // 3 + 4, ww, wh // 3, DAY_MID)
        sky.rect_dither(0, (wh * 2) // 3 - 2, ww, 6, DAY_MID, DAY_LOW, 0.5)
        sky.rect(0, (wh * 2) // 3 + 4, ww, wh, DAY_LOW)
        # Bright Morning Sun + fluffy clouds + green hills!
        sx, sy = int(ww * 0.70), int(wh * 0.30)
        sky.circle(sx, sy, 4.5, DAY_SUN)
        sky.circle(sx - 1, sy - 1, 2.5, "WHT_HI")
        sky.ellipse(int(ww * 0.30), int(wh * 0.48), 7, 3.5, "WHT_HI")
        sky.ellipse(int(ww * 0.66), int(wh * 0.70), 7, 3.2, "WHT_HI")
        sky.ellipse(int(ww * 0.28), wh + 2, int(ww * 0.48), 9, (112, 172, 92, 255))
        sky.ellipse(int(ww * 0.78), wh + 3, int(ww * 0.48), 8, (86, 144, 78, 255))
    else:
        sky.rect(0, 0, ww, wh // 3, "SKY_TOP")
        sky.rect_dither(0, wh // 3 - 2, ww, 6, "SKY_TOP", "SKY_MID", 0.5)
        sky.rect(0, wh // 3 + 4, ww, wh // 3, "SKY_MID")
        sky.rect_dither(0, (wh * 2) // 3 - 2, ww, 6, "SKY_MID", "SKY_LOW", 0.5)
        sky.rect(0, (wh * 2) // 3 + 4, ww, wh, "SKY_LOW")
        mx, my = int(ww * 0.68), int(wh * 0.34)
        sky.circle(mx, my, 5, "STAR")
        sky.circle(mx + 2, my - 1, 4.3, "SKY_TOP")
        for sx, sy in [(ww // 4, wh // 3), (ww // 2 - 4, wh // 2), (ww // 4 + 3, (wh * 3) // 4), (ww - 9, (wh * 2) // 3)]:
            sky.p(sx, sy, "STAR")

    for yy in range(wh):
        for xx in range(ww):
            if yy < arch_r:
                dx = xx - arch_r
                dy = yy - arch_r
                if dx * dx + dy * dy > (arch_r - 0.5) ** 2:
                    continue
            c.p(wx + xx, wy + yy, sky.get(xx, yy))

    c.rect(cx - 1, wy + 2, 2, wh - 2, W_WOOD_SH)
    c.rect(wx, wy + arch_r + 2, ww, 2, W_WOOD_SH)
    c.rect(wx, wy + wh - 12, ww, 2, W_WOOD_SH)
    c.rect(wx - 4, wy + wh + 2, ww + 8, 4, W_WOOD_HI)
    c.hline(wx - 4, wy + wh + 5, ww + 8, "INK")


def draw_bricks_warm(c, x0, y0, w, h, bw=10, bh=5):
    c.rect(x0, y0, w, h, "BRICK_DARK")
    row = 0
    for y in range(y0, y0 + h, bh):
        off = (bw // 2) if (row % 2 == 1) else 0
        for x in range(x0 - off, x0 + w, bw):
            bx0, bx1 = max(x0, x + 1), min(x0 + w, x + bw)
            by0, by1 = y + 1, min(y0 + h, y + bh)
            if bx1 <= bx0 or by1 <= by0:
                continue
            tone = "BRICK_HI" if ((x * 7 + y * 13) % 4 == 0) else "BRICK_MID"
            c.rect(bx0, by0, bx1 - bx0, by1 - by0, tone)
        row += 1


def gen_v3_hub_bg(daytime=False):
    """
    320x180 Native Pure 16-Bit V3 Retro Kaela Workshop Hub (Daytime & Nighttime exact 1:1 layout!):
      - Bed (x=8..70) under Arched Window (x=18..60)
      - Capstock Coat-Stand Spot (x=72..104, center 88) right next to Bed & Front Door!
      - Arched Oak Workshop Front Door Frame (x=105..143, center 124) — animated Door draws cleanly on top!
      - Library Bookshelf + 'EXPLODE SOON' Monitor + Pemaloe Stool (x=148..178, center 163)
      - Wooden Sword Trophy Rack + Hourglass + Gold Ingots (x=186..244, center 202)
      - Oak Water Quench Barrel (x=204..228) & Hub Anvil (x=232..262)
      - Brick Scorching Forge Chimney & Hearth (x=266..320)
    """
    c = PixelCanvas(320, 180, W_PLAST_MID if daytime else W_NPLAST_MID)

    # 1. Warm bright cream-sandstone wall & wooden wainscoting
    draw_plaster_wall(c, 0, 14, 320, 114, daytime=daytime)
    c.rect(0, 102, 320, 26, W_WOOD_SH)
    for px in range(0, 320, 14):
        c.rect(px + 1, 105, 12, 22, W_WOOD_MID)
        c.vline(px + 2, 105, 22, W_WOOD_HI)
    c.rect(0, 100, 320, 4, W_WOOD_HI)
    c.hline(0, 100, 320, "INK")

    # Ceiling timber rafters & support beams
    c.rect(0, 0, 320, 15, W_WOOD_DK)
    c.rect(0, 11, 320, 4, W_WOOD_SH)
    c.hline(0, 15, 320, "INK")
    for bx in (2, 99, 182, 260, 313):
        c.rect(bx, 12, 6, 116, W_WOOD_DK)
        c.rect(bx + 1, 12, 3, 116, W_WOOD_SH)
        c.vline(bx + 2, 12, 116, W_WOOD_MID)

    # 2. Arched Window above Bed (Sunlit Morning vs Starry Moonlit Night!)
    draw_arched_window(c, 18, 21, 42, 54, daytime=daytime)

    # 3. Recessed Archway Frame for Workshop Front Door (x=104..144, y=60..129)
    c.rect(104, 79, 41, 50, W_WOOD_DK)
    c.circle(124, 79, 20.5, W_WOOD_DK)
    c.rect(106, 79, 37, 50, W_WOOD_SH)
    c.circle(124, 79, 18.5, W_WOOD_SH)

    # 4. Cozy Library Shelf + Retro "EXPLODE SOON" Monitor (Ref #1!) (x=148..178, y=29..99)
    c.rect(148, 29, 30, 70, W_WOOD_DK)
    c.rect(150, 31, 26, 66, W_WOOD_SH)
    book_cols = ["RED_MID", "GOLD_MID", "WAT_SH", "QUILT_MID", "BRICK_HI", "STEEL_MID"]
    for sy in (45, 61, 77):
        c.rect(150, sy, 26, 3, W_WOOD_MID)
        for bi, bx_o in enumerate(range(151, 174, 4)):
            bh = 8 + ((bi * 3 + sy) % 4)
            c.rect(bx_o, sy - bh, 3, bh, book_cols[(bi + sy) % len(book_cols)])
    # Tiny cute retro monitor on bottom shelf ("EXPLODE SOON" + Commission screen!)
    c.rect(151, 80, 24, 16, W_WOOD_MID)
    c.rect(153, 82, 20, 12, "BLK_SH")
    c.hline(155, 86, 12, "GOLD_HI" if daytime else "STAR")
    c.hline(155, 89, 9, "WAT_HI" if daytime else "GOLD_HI")
    c.p(170, 91, "RED_HI")

    # 5. Warm Wood Plank Floor (y=128..180)
    draw_warm_floor(c, 0, 128, 320, 52, ph=9)
    c.hline(0, 128, 320, "INK")

    # Cozy crimson woven rug under bed & capstock
    c.rect(9, 148, 86, 17, "QUILT_SH")
    c.rect(12, 150, 80, 13, "QUILT_MID")
    c.hline(12, 152, 80, "GOLD_MID")
    c.hline(12, 160, 80, "GOLD_MID")

    # 6. Cozy Bed on Left (x=9..71, y=96..147)
    c.rect(9, 96, 7, 50, W_WOOD_MID); c.rect(10, 97, 3, 48, W_WOOD_HI)
    c.rect(65, 116, 6, 30, W_WOOD_MID); c.rect(66, 117, 2, 28, W_WOOD_HI)
    c.rect(15, 124, 51, 14, W_WOOD_SH)
    c.rect(16, 114, 49, 12, "BED_PIL_SH")
    c.rect(17, 113, 47, 6, "BED_PIL_HI")
    c.ellipse(25, 114, 8, 4.5, "BED_PIL_HI")
    c.ellipse(25, 116, 7, 2.5, "BED_PIL_SH")
    c.rect(31, 114, 35, 20, "QUILT_MID")
    c.rect(31, 114, 35, 4, "QUILT_HI")
    c.rect(31, 130, 35, 4, "QUILT_SH")
    c.rect(29, 114, 4, 19, "WHT_HI")
    c.hline(9, 146, 62, "INK")

    # 7. Wooden Stool for Pemaloe Penguin (x=152..172, y=125..142)
    c.rect(152, 125, 20, 4, W_WOOD_HI)
    c.rect(154, 129, 3, 13, W_WOOD_SH)
    c.rect(167, 129, 3, 13, W_WOOD_SH)
    c.hline(154, 136, 16, W_WOOD_MID)

    # 8. Wooden Sword Trophy Rack + Gold Ingots + Hourglass Shelf (x=191..253, y=26..90)
    c.rect(191, 36, 62, 4, W_WOOD_MID); c.hline(191, 36, 62, W_WOOD_HI)
    for ix in (196, 210):
        c.poly([(ix, 36), (ix + 10, 36), (ix + 8, 31), (ix + 2, 31)], "GOLD_MID")
        c.hline(ix + 2, 31, 6, "GOLD_HI")
    c.rect(234, 26, 9, 2, W_WOOD_MID); c.rect(234, 34, 9, 2, W_WOOD_MID)
    c.poly([(236, 28), (241, 28), (238.5, 31)], "GOLD_HI")
    c.poly([(236, 34), (241, 34), (238.5, 31)], "GOLD_MID")

    c.rect(191, 51, 62, 38, W_WOOD_DK)
    c.rect(193, 53, 58, 34, W_WOOD_SH)
    for ry in (58, 66, 74, 82):
        c.rect(200, ry, 4, 2, W_WOOD_HI)
        c.rect(240, ry, 4, 2, W_WOOD_HI)

    # 9. Oak Water Quench Barrel (x=204..228) & Hub Horned Anvil (x=232..264)
    c.rect(204, 113, 24, 29, W_WOOD_MID)
    c.rect(204, 113, 6, 29, W_WOOD_HI)
    c.rect(222, 113, 6, 29, W_WOOD_SH)
    for hy in (120, 134):
        c.rect(203, hy, 26, 3, "STEEL_SH"); c.hline(203, hy, 26, "STEEL_HI")
    c.ellipse(216, 113, 11, 3, "WAT_MID"); c.ellipse(216, 112, 8, 2, "WAT_HI")
    c.hline(204, 142, 24, "INK")

    # Hub Anvil
    c.rect(240, 125, 18, 18, W_WOOD_MID); c.rect(240, 125, 5, 18, W_WOOD_HI)
    c.rect(239, 131, 20, 2, "STEEL_SH"); c.rect(239, 138, 20, 2, "STEEL_SH")
    c.poly([(228, 118), (242, 116), (262, 116), (260, 122), (240, 122)], "STEEL_MID")
    c.hline(234, 116, 27, "STEEL_HI"); c.hline(242, 116, 18, "STEEL_SPARK")
    c.rect(243, 122, 12, 5, "STEEL_SH")
    c.hline(238, 143, 22, "INK")

    # 10. Brick Scorching Forge Chimney & Hearth (Far Right: x=266..320)
    draw_bricks_warm(c, 270, 14, 50, 50, bw=12, bh=6)
    c.rect(262, 62, 58, 6, "STEEL_SH"); c.hline(262, 62, 58, "STEEL_HI")
    draw_bricks_warm(c, 266, 68, 54, 78, bw=12, bh=6)
    c.rect(274, 78, 38, 34, "INK"); c.ellipse(293, 80, 19, 9, "INK")
    c.rect(276, 104, 34, 8, "FIRE_D")
    for cx_p in range(278, 308, 5):
        c.ellipse(cx_p, 107 + (cx_p % 2), 3, 2, "FIRE_R"); c.p(cx_p, 106, "FIRE_O")

    # 11. Atmospheric Lighting!
    if daytime:
        # Soft translucent warm golden morning sunbeams slanting from the left window!
        from PIL import Image, ImageDraw
        overlay = Image.new("RGBA", (320, 180), (0, 0, 0, 0))
        od = ImageDraw.Draw(overlay)
        od.polygon([(22, 75), (60, 75), (128, 162), (72, 162)], fill=(255, 246, 194, 34))
        od.polygon([(30, 75), (52, 75), (110, 154), (82, 154)], fill=(255, 250, 218, 26))
        c.img.alpha_composite(overlay)
    else:
        c.draw_glow(290, 96, 68, "FIRE_O", max_alpha=44, dither=True)
    return c


def gen_v3_door_sheet():
    """
    38x70 Native V3 Retro Arched Oak Workshop Front Door (5 frames!):
      Frame 0: DAYTIME UNLOCKED — sunlit blue peep-window + warm sunlight around sill + brass knob!
      Frame 1: DAYTIME OPENING  — swung open revealing sunlit blue morning sky!
      Frame 2: NIGHTTIME LOCKED — starry night peep-window + iron crossbar & gold padlock!
      Frame 3: NIGHTTIME OPENING — swung open revealing starry indigo night sky & crescent moon!
      Frame 4: NIGHTTIME UNLOCKED — dim evening oak door with starry night peep-window & brass knob!
    """
    frames = []
    for mode in (0, 1, 2, 3, 4):
        inner = PixelCanvas(38, 70)
        cx, ar = 19, 17
        if mode == 1:
            inner.rect(0, 0, 38, 70, DAY_MID)
            inner.rect(0, 0, 38, 28, DAY_TOP)
            inner.circle(27, 20, 4.5, DAY_SUN)
            inner.ellipse(24, 64, 18, 14, (112, 172, 92, 255))
            inner.poly([(2, 3), (13, 7), (13, 67), (2, 69)], W_WOOD_MID)
            inner.vline(12, 7, 60, W_WOOD_HI)
        elif mode == 3:
            # Nighttime Open Door (Starry Indigo Sky + Crescent Moon + Dark Silhouette Hills!)
            inner.rect(0, 0, 38, 70, "SKY_MID")
            inner.rect(0, 0, 38, 30, "SKY_TOP")
            inner.circle(27, 20, 4.5, "STAR")
            inner.circle(29, 19, 3.8, "SKY_TOP")
            for sx, sy in [(18, 14), (22, 26), (31, 32), (20, 40), (29, 44)]:
                inner.p(sx, sy, "STAR")
            inner.ellipse(24, 64, 18, 14, (32, 48, 52, 255))
            inner.poly([(2, 3), (13, 7), (13, 67), (2, 69)], W_WOOD_SH)
            inner.vline(12, 7, 60, W_WOOD_MID)
        else:
            is_day_closed = (mode == 0)
            is_locked = (mode == 2)
            base = W_WOOD_MID if is_day_closed else W_WOOD_SH
            hi = W_WOOD_HI if is_day_closed else W_WOOD_MID
            inner.rect(0, 0, 38, 70, base)
            for px in range(2, 36, 7):
                inner.vline(px, 0, 70, W_WOOD_DK)
                inner.vline(px + 1, 0, 70, hi)
            inner.rect(0, 22, 38, 4, W_WOOD_SH)
            inner.rect(0, 54, 38, 4, W_WOOD_SH)
            for hy in (23, 55):
                inner.rect(2, hy, 11, 2, "STEEL_DARK")
                inner.hline(2, hy, 10, "STEEL_MID")
            # Tiny arched peep-window showing Daylight vs Starry Night!
            inner.ellipse(cx, 16, 5.5, 5.5, W_WOOD_DK)
            inner.ellipse(cx, 16, 4.2, 4.2, DAY_MID if is_day_closed else "SKY_TOP")
            if is_day_closed:
                inner.p(cx + 1, 15, DAY_SUN)
                inner.rect(2, 66, 34, 3, (255, 248, 190, 210))
                inner.circle(29, 40, 2.2, "GOLD_MID"); inner.p(28, 39, "GOLD_HI")
            else:
                inner.p(cx - 1, 15, "STAR"); inner.p(cx + 2, 17, "STAR")
                if is_locked:
                    inner.rect(2, 37, 34, 5, "STEEL_DARK"); inner.hline(2, 37, 34, "STEEL_SH")
                    inner.ellipse(cx, 37, 3.5, 3.5, "STEEL_HI"); inner.ellipse(cx, 37, 2.0, 2.0, W_WOOD_SH)
                    inner.rect(cx - 4, 39, 9, 8, "GOLD_MID")
                    inner.rect(cx - 3, 40, 7, 6, "GOLD_HI")
                    inner.vline(cx, 42, 3, "INK")
                else:
                    inner.circle(29, 40, 2.2, "GOLD_MID"); inner.p(28, 39, "GOLD_HI")

        c = PixelCanvas(38, 70)
        for y in range(2, 69):
            for x in range(2, 36):
                if y < 2 + ar:
                    dx, dy = x - cx, y - (2 + ar)
                    if dx * dx + dy * dy > ar * ar:
                        continue
                c.p(x, y, inner.get(x, y))
        c.add_sel_outline("INK")
        frames.append(c)
    return frames


def gen_capstock_sheet():
    """2-Frame Wooden Capstock (Coat Stand, 32x64 px): Frame 0 = Coat Hanging, Frame 1 = Empty Pegs."""
    frames = []
    for has_coat in (True, False):
        c = PixelCanvas(32, 64)
        cx = 16
        c.ellipse(cx, 60, 9, 2.5, "SHADOW")
        c.line(cx, 54, cx - 7, 59, W_WOOD_SH, thickness=2)
        c.line(cx, 54, cx + 7, 59, W_WOOD_SH, thickness=2)
        c.rect(cx - 2, 10, 4, 48, W_WOOD_MID)
        c.vline(cx - 1, 10, 48, W_WOOD_HI)
        c.circle(cx, 9, 2.5, "GOLD_MID"); c.p(cx, 8, "GOLD_HI")
        c.line(cx - 1, 16, cx - 7, 12, W_WOOD_MID, thickness=2)
        c.line(cx + 1, 16, cx + 7, 12, W_WOOD_MID, thickness=2)
        c.p(cx - 7, 12, "GOLD_HI"); c.p(cx + 7, 12, "GOLD_HI")
        c.line(cx - 1, 22, cx - 6, 19, W_WOOD_SH, thickness=2)
        c.line(cx + 1, 22, cx + 6, 19, W_WOOD_SH, thickness=2)

        if has_coat:
            c.poly([(cx - 6, 13), (cx + 7, 13), (cx + 10, 52), (cx - 9, 52)], "BLK_MID")
            c.vline(cx - 6, 15, 36, "BLK_HI")
            c.vline(cx + 7, 15, 36, "BLK_SH")
            c.poly([(cx - 2, 18), (cx + 3, 18), (cx + 4, 51), (cx - 3, 51)], "RED_MID")
            c.hline(cx - 8, 51, 17, "RED_SH")
            for by in (22, 29, 36, 43):
                c.p(cx - 4, by, "GOLD_HI")
            c.ellipse(cx, 14, 5.5, 3.0, "BLK_SH")
            c.hline(cx - 4, 14, 8, "BLK_HI")
            c.vline(cx + 2, 13, 3, "GOLD_HI")
            c.p(cx - 4, 16, "RED_HI"); c.p(cx + 4, 16, "RED_HI")

        c.add_sel_outline("INK")
        frames.append(c)
    return frames


def gen_v3_forge_stage_bg(daytime=False):
    """320x180 Pure 16-Bit Bright & Clean Zoomed Forge Stage (Daytime sunlit window OR Nighttime starry moon)!"""
    c = PixelCanvas(320, 180, W_PLAST_MID if daytime else W_NPLAST_MID)
    draw_plaster_wall(c, 0, 14, 320, 124, daytime=daytime)
    c.rect(0, 0, 320, 15, W_WOOD_DK); c.rect(0, 11, 320, 4, W_WOOD_SH); c.hline(0, 15, 320, "INK")
    for bx in (98, 224):
        c.rect(bx, 13, 7, 124, W_WOOD_DK)
        c.rect(bx + 1, 13, 4, 124, W_WOOD_SH)
        c.vline(bx + 2, 13, 124, W_WOOD_MID)
    c.rect(98, 66, 132, 4, W_WOOD_SH); c.hline(98, 66, 132, W_WOOD_MID)
    c.rect(98, 108, 132, 4, W_WOOD_SH); c.hline(98, 108, 132, W_WOOD_MID)

    draw_arched_window(c, 134, 20, 58, 44, daytime=daytime)

    # Upper-right wooden shelf with gold ingots, hourglass & blueprint
    c.rect(240, 46, 68, 4, W_WOOD_MID); c.hline(240, 46, 68, W_WOOD_HI); c.hline(240, 50, 68, "INK")
    for ix in (244, 256):
        c.poly([(ix, 46), (ix + 10, 46), (ix + 8, 41), (ix + 2, 41)], "GOLD_MID")
        c.hline(ix + 2, 41, 6, "GOLD_HI")
    c.rect(246, 52, 28, 20, "WAT_DARK"); c.rect(248, 54, 24, 16, "WAT_SH")
    c.line(252, 66, 268, 58, "WAT_HI"); c.line(258, 59, 262, 65, "WAT_HI")
    c.rect(284, 36, 9, 2, W_WOOD_MID); c.rect(284, 44, 9, 2, W_WOOD_MID)
    c.poly([(286, 38), (291, 38), (288.5, 41)], "GOLD_HI")
    c.poly([(286, 44), (291, 44), (288.5, 41)], "GOLD_MID")

    draw_warm_floor(c, 0, 136, 320, 44, ph=9)
    c.hline(0, 136, 320, "INK")

    # LEFT: Brick Scorching Furnace Hearth
    draw_bricks_warm(c, 0, 16, 86, 44, bw=14, bh=7)
    c.rect(0, 58, 94, 7, "STEEL_DARK"); c.rect(0, 59, 92, 4, "STEEL_SH"); c.hline(0, 59, 92, "STEEL_HI")
    draw_bricks_warm(c, 0, 65, 90, 110, bw=14, bh=7)
    c.rect(10, 82, 68, 44, "INK"); c.ellipse(44, 84, 34, 15, "INK")
    c.rect(14, 86, 60, 38, "FIRE_D"); c.ellipse(44, 88, 30, 12, "FIRE_D")
    c.rect(14, 114, 60, 12, "FIRE_R")
    for cx_p in range(18, 72, 6):
        c.ellipse(cx_p, 117 + (cx_p % 2), 4, 3, "FIRE_O"); c.p(cx_p, 116, "FIRE_Y")
    c.rect(4, 124, 88, 6, "STEEL_SH"); c.hline(4, 124, 88, "STEEL_HI"); c.hline(4, 130, 88, "INK")

    # RIGHT: Heavy Oak Water Quench Barrel (x=238..308, water top y=110!)
    c.rect(238, 110, 68, 56, W_WOOD_MID)
    c.rect(238, 110, 14, 56, W_WOOD_HI)
    c.rect(290, 110, 16, 56, W_WOOD_SH)
    for sx in (248, 258, 270, 282, 294):
        c.vline(sx, 112, 52, W_WOOD_SH if sx < 285 else W_WOOD_DK)
    for hy in (122, 150):
        c.rect(236, hy, 72, 5, "STEEL_SH"); c.hline(236, hy, 72, "STEEL_HI"); c.hline(236, hy + 4, 72, "INK")
        for rx in (244, 260, 278, 296):
            c.p(rx, hy + 2, "STEEL_SPARK")
    c.ellipse(272, 110, 35, 9, W_WOOD_DK)
    c.ellipse(272, 110, 32, 7, "WAT_DARK")
    c.ellipse(272, 111, 29, 6, "WAT_SH")
    c.ellipse(272, 111, 24, 4, "WAT_MID")
    c.hline(256, 110, 24, "WAT_HI"); c.hline(262, 112, 14, "WAT_HI")
    c.hline(238, 166, 68, "INK")

    c.draw_glow(58, 104, 88, "FIRE_O", max_alpha=40, dither=True)
    return c


# ==============================================================================
# NATIVE 16x16 MINECRAFT-STYLE V3 RETRO CAVE MINING TILES, CRACKS, TORCH & ORES!
# ==============================================================================

def _mc16(base, hi, sh, dk, seed=1, specks=None, brick=False, spiral=False):
    """Authentic 16x16 pure-pixel Minecraft-style block texture for 320x180 V3 Retro!"""
    c = PixelCanvas(16, 16, base)
    for gy in range(16):
        for gx in range(16):
            h = ((gx * 37 + gy * 73 + seed * 19) ^ (gx * 13 - gy * 29 + seed * 7)) & 255
            if brick:
                is_m = (gy in (0, 8)) or (gy < 8 and gx == 0) or (gy >= 8 and gx == 8)
                col_t = dk if is_m else (hi if (gy in (1, 9) or h % 7 == 0) else (sh if h % 3 == 0 else base))
            elif spiral:
                ring = max(abs(gx - 7.5), abs(gy - 7.5))
                if ring > 6.5: col_t = dk
                elif ring > 4.8: col_t = hi if (gx + gy) % 3 != 0 else base
                elif ring > 2.8: col_t = sh if (gx + gy) % 2 == 0 else dk
                else: col_t = hi if h % 3 != 0 else base
            else:
                if gx == 0 or gy == 0: col_t = hi if h % 3 != 0 else base
                elif gx == 15 or gy == 15: col_t = dk if h % 2 == 0 else sh
                elif h % 9 == 0: col_t = hi
                elif h % 4 == 0: col_t = sh
                elif h % 11 == 0: col_t = dk
                else: col_t = base
            c.p(gx, gy, col_t)

    if specks:
        sp_hi, sp_mid, sp_sh, coords = specks
        for (ox, oy, ow, oh) in coords:
            c.rect(ox, oy, ow, oh, sp_mid)
            c.hline(ox, oy, max(1, ow - 1), sp_hi)
            c.hline(ox, oy + oh - 1, ow, sp_sh)

    c.hline(0, 0, 16, dk); c.hline(0, 15, 16, dk)
    c.vline(0, 0, 16, dk); c.vline(15, 0, 16, dk)
    return c


def gen_v3_cave_tiles():
    """28 crisp 16x16 Minecraft-style blocks for Overworld Mineshaft, Deepslate Caverns, The Nether & Fog-of-War!"""
    S_HI, S_MID, S_SH, S_DK   = (146, 150, 164, 255), (112, 116, 130, 255), (84, 88, 102, 255), (56, 58, 72, 255)
    N_HI, N_MID, N_SH, N_DK   = (144, 72, 68, 255),   (112, 50, 50, 255),   (80, 34, 38, 255),  (50, 20, 26, 255)
    B_HI, B_MID, B_SH, B_DK   = (96, 92, 110, 255),   (68, 64, 80, 255),    (46, 44, 58, 255),  (28, 26, 38, 255)
    DS_HI, DS_MID, DS_SH, DS_DK = (104, 112, 138, 255), (72, 78, 102, 255), (48, 52, 74, 255),  (30, 32, 48, 255)

    ore_std   = [(2, 2, 3, 2), (9, 3, 4, 2), (4, 7, 3, 3), (11, 8, 3, 3), (3, 12, 4, 2)]
    ore_dense = [(1, 2, 4, 3), (7, 1, 5, 3), (3, 6, 5, 3), (10, 6, 4, 4), (2, 10, 4, 4), (8, 11, 5, 3)]

    gold_sp = ((255, 250, 186, 255), (248, 198, 54, 255), (168, 112, 24, 255), ore_std)
    iron_sp = ((244, 214, 186, 255), (208, 158, 124, 255), (144, 96, 72, 255), ore_std)
    diam_sp = ((224, 255, 255, 255), (86, 236, 248, 255), (32, 152, 184, 255), ore_std)

    tiles = [
        # 0..4: Overworld Mineshaft (Stone, Back Wall, Coal, Iron, Gold!)
        _mc16(S_MID, S_HI, S_SH, S_DK, 1),
        _mc16((66, 68, 82, 255), (82, 86, 102, 255), (52, 54, 68, 255), (36, 38, 50, 255), 2, brick=True),
        _mc16(S_MID, S_HI, S_SH, S_DK, 3, specks=((82, 80, 96, 255), (44, 42, 54, 255), (22, 20, 30, 255), ore_std)),
        _mc16(S_MID, S_HI, S_SH, S_DK, 4, specks=iron_sp),
        _mc16(S_MID, S_HI, S_SH, S_DK, 5, specks=gold_sp),
        # 5..9: The Nether (Crimson Netherrack, Nether Brick Wall, Nether Quartz, Nether Redstone/Glow, Nether Gold Dense)
        _mc16(N_MID, N_HI, N_SH, N_DK, 11),
        _mc16((58, 28, 34, 255), (76, 38, 44, 255), (42, 20, 26, 255), (28, 14, 18, 255), 12, brick=True),
        _mc16(N_MID, N_HI, N_SH, N_DK, 13, specks=((255, 252, 255, 255), (224, 216, 228, 255), (162, 150, 168, 255), ore_std)),
        _mc16(N_MID, N_HI, N_SH, N_DK, 14, specks=((255, 134, 134, 255), (236, 40, 58, 255), (150, 18, 34, 255), ore_std)),
        _mc16(N_SH,  N_MID, N_DK, (36, 16, 22, 255), 15, specks=((255, 250, 186, 255), (248, 198, 54, 255), (168, 112, 24, 255), ore_dense)),
        # 10..14: Deep Basalt & Obsidian + Iconic Ancient Debris (14)!
        _mc16(B_MID, B_HI, B_SH, B_DK, 21),
        _mc16((42, 38, 52, 255), (56, 50, 68, 255), (32, 28, 42, 255), (20, 18, 28, 255), 22, brick=True),
        _mc16((52, 34, 84, 255), (78, 52, 122, 255), (36, 22, 62, 255), (22, 14, 42, 255), 23,
              specks=((216, 166, 255, 255), (156, 86, 236, 255), (96, 44, 164, 255), ore_std)),
        _mc16((42, 26, 72, 255), (92, 62, 148, 255), (28, 16, 52, 255), (18, 10, 34, 255), 24,
              specks=((176, 134, 242, 255), (112, 72, 178, 255), (56, 34, 98, 255), ore_std)),
        _mc16((126, 82, 68, 255), (176, 124, 104, 255), (86, 54, 46, 255), (54, 34, 30, 255), 25, spiral=True),
        # 15..19: Deepslate Caverns (Deepslate, Wall, Deepslate Gold, Deepslate Diamond, Dense Diamond Vein!)
        _mc16(DS_MID, DS_HI, DS_SH, DS_DK, 31),
        _mc16((38, 42, 62, 255), (52, 58, 84, 255), (28, 32, 48, 255), (18, 20, 34, 255), 32, brick=True),
        _mc16(DS_MID, DS_HI, DS_SH, DS_DK, 33, specks=gold_sp),
        _mc16(DS_MID, DS_HI, DS_SH, DS_DK, 34, specks=diam_sp),
        _mc16(DS_SH, DS_MID, DS_DK, (20, 22, 36, 255), 35, specks=((232, 255, 255, 255), (86, 244, 252, 255), (28, 142, 178, 255), ore_dense)),
    ]

    # 20 Oak Pillar, 21 Crossbeam, 22 Lava/Magma, 23 Mossy Stone
    pil = PixelCanvas(16, 16)
    pil.rect(4, 0, 8, 16, W_WOOD_SH); pil.rect(5, 0, 6, 16, W_WOOD_MID); pil.vline(5, 0, 16, W_WOOD_HI)
    pil.rect(4, 0, 8, 2, "STEEL_SH"); pil.rect(4, 14, 8, 2, "STEEL_SH")
    tiles.append(pil)

    beam = PixelCanvas(16, 16)
    beam.rect(0, 3, 16, 8, W_WOOD_SH); beam.rect(0, 4, 16, 6, W_WOOD_MID); beam.hline(0, 4, 16, W_WOOD_HI)
    tiles.append(beam)

    tiles.append(_mc16((236, 98, 34, 255), (255, 206, 72, 255), (186, 46, 28, 255), (124, 24, 24, 255), 44))
    tiles.append(_mc16(S_MID, S_HI, S_SH, S_DK, 45, specks=((128, 186, 96, 255), (86, 144, 68, 255), (54, 98, 48, 255), ore_std)))

    # 24: Stone Diamond Ore (rare shallow Mineshaft spawn!)
    tiles.append(_mc16(S_MID, S_HI, S_SH, S_DK, 46, specks=diam_sp))
    # 25: Deepslate Iron Ore
    tiles.append(_mc16(DS_MID, DS_HI, DS_SH, DS_DK, 47, specks=iron_sp))
    # 26: Nether Gold Ore (standard gold nuggets in Crimson Netherrack!)
    tiles.append(_mc16(N_MID, N_HI, N_SH, N_DK, 48, specks=gold_sp))
    # 27: Fog-of-War Unexplored Rock Block (opaque shadowed silhouette hiding unmined ores ahead!)
    tiles.append(_mc16((20, 16, 28, 255), (28, 23, 38, 255), (14, 11, 20, 255), (9, 7, 14, 255), 49))
    # 28: Stone Lapis Lazuli Ore (Overworld Mineshaft)
    lapis_sp = ((116, 174, 255, 255), (42, 92, 232, 255), (20, 44, 138, 255), ore_std)
    tiles.append(_mc16(S_MID, S_HI, S_SH, S_DK, 50, specks=lapis_sp))
    # 29: Deepslate Lapis Lazuli Ore (Deepslate Caverns)
    tiles.append(_mc16(DS_MID, DS_HI, DS_SH, DS_DK, 51, specks=lapis_sp))

    # 30..35: Badlands Gold Mesa (Terracotta Rock, Striped Mesa Wall, Mesa Gold, Dense Gold Vein, Mesa Coal, Mesa Iron!)
    M_HI, M_MID, M_SH, M_DK = (212, 122, 74, 255), (176, 88, 52, 255), (132, 62, 40, 255), (84, 38, 28, 255)
    mesa_rock = _mc16(M_MID, M_HI, M_SH, M_DK, 60)
    # Horizontal terracotta strata bands!
    for gx in range(1, 15):
        mesa_rock.p(gx, 4, (226, 152, 92, 255)); mesa_rock.p(gx, 5, M_HI)
        mesa_rock.p(gx, 11, (148, 66, 46, 255))
    tiles.append(mesa_rock)  # 30: Terracotta Mesa Rock

    mesa_wall = _mc16((96, 48, 36, 255), (124, 64, 44, 255), (72, 34, 28, 255), (48, 22, 20, 255), 61, brick=True)
    for gx in range(1, 15):
        mesa_wall.p(gx, 3, (146, 82, 52, 255))
        mesa_wall.p(gx, 11, (112, 54, 40, 255))
    tiles.append(mesa_wall)  # 31: Mesa Back Wall

    tiles.append(_mc16(M_MID, M_HI, M_SH, M_DK, 62, specks=gold_sp))  # 32: Mesa Gold Ore
    tiles.append(_mc16(M_SH, M_MID, M_DK, (58, 26, 20, 255), 63,
                       specks=((255, 250, 186, 255), (248, 198, 54, 255), (168, 112, 24, 255), ore_dense)))  # 33: Mesa Dense Gold Vein
    tiles.append(_mc16(M_MID, M_HI, M_SH, M_DK, 64,
                       specks=((82, 80, 96, 255), (44, 42, 54, 255), (22, 20, 30, 255), ore_std)))  # 34: Mesa Coal Ore
    tiles.append(_mc16(M_MID, M_HI, M_SH, M_DK, 65, specks=iron_sp))  # 35: Mesa Iron Ore
    return tiles


def gen_v3_gear_sheet():
    """
    Native 48x24 Pure 16-Bit Pixel Sheet of ALL 20 Forgeable Minecraft Tools & Weapons x 7 Stages!
      - Layout: cols = 7 (Stages 0..6), rows = 20 (matIdx * 5 + shapeIdx)
      - Stages:
          0 = Cold Raw Material Ingot
          1 = Shape-Specific Glowing Hot Blank (Sword blade, Pick T-bar, Axe wedge, Shovel spade, Hoe L-hook!)
          2 = Orange-Hot Rough Forged Gear
          3 = White-Hot Peak Tempered Gear
          4 = Finished Masterwork / Standard Gear (crisp silhouette + Netherite gold trim + glint!)
          5 = Defective / Cracked Gear (dull scorched metal + visible dark jagged cracks!)
          6 = Broken / Snapped Scrap (snapped handle + shattered detached head — unsellable!)
      - Materials (matIdx 0..3): 0=Iron, 1=Gold, 2=Diamond, 3=Netherite
      - Shapes  (shapeIdx 0..4): 0=Sword, 1=Pickaxe, 2=Axe, 3=Shovel, 4=Hoe
      - Orientation: Handle on LEFT, Blade/Tool Head on RIGHT
        so `flipX: true` on the anvil places the wooden handle on the RIGHT inside Kaela's tongs!
    """
    fw, fh = 48, 24
    sheet = PixelCanvas(fw * 7, fh * 20)

    materials = [
        # (hi, mid, sh, accent, handle_hi, handle_mid, handle_sh)
        ((244, 248, 255, 255), (188, 200, 218, 255), (112, 124, 146, 255), (255, 255, 255, 255), W_WOOD_HI, W_WOOD_MID, W_WOOD_SH),
        ((255, 252, 196, 255), (248, 202, 56, 255),  (170, 110, 22, 255),  (255, 246, 168, 255), W_WOOD_HI, W_WOOD_MID, W_WOOD_SH),
        ((226, 255, 255, 255), (72, 234, 246, 255),  (24, 138, 172, 255),  (248, 255, 255, 255), W_WOOD_HI, W_WOOD_MID, W_WOOD_SH),
        ((156, 140, 174, 255), (92, 80, 106, 255),   (48, 40, 60, 255),    (255, 196, 82, 255),  (114, 74, 60, 255), (80, 50, 44, 255), (48, 28, 28, 255)),
    ]

    def dull(col, f=0.68):
        return (int(col[0] * f), int(col[1] * f), int(col[2] * f), 255)

    for mat_idx, (m_hi, m_mid, m_sh, m_acc, h_hi, h_mid, h_sh) in enumerate(materials):
        for shape_idx in range(5):
            row = mat_idx * 5 + shape_idx
            for stage in range(7):
                c = PixelCanvas(fw, fh)

                if stage == 0:
                    b_hi, b_mid, b_sh, b_acc = m_mid, m_sh, (38, 34, 48, 255), m_hi
                elif stage == 1:
                    b_hi, b_mid, b_sh, b_acc = PAL["FIRE_Y"], PAL["FIRE_O"], PAL["FIRE_R"], PAL["FIRE_W"]
                elif stage == 2:
                    b_hi, b_mid, b_sh, b_acc = PAL["FIRE_Y"], PAL["FIRE_O"], PAL["FIRE_D"], PAL["FIRE_W"]
                elif stage == 3:
                    b_hi, b_mid, b_sh, b_acc = PAL["FIRE_W"], PAL["FIRE_Y"], PAL["FIRE_O"], PAL["FIRE_W"]
                elif stage == 4:
                    b_hi, b_mid, b_sh, b_acc = m_hi, m_mid, m_sh, m_acc
                elif stage == 5:
                    # Defective: tarnished dull metal + scorched edges
                    b_hi, b_mid, b_sh, b_acc = dull(m_hi, 0.80), dull(m_mid, 0.76), dull(m_sh, 0.65), dull(m_acc, 0.72)
                else:
                    # Broken scrap: burnt dark shattered metal
                    b_hi, b_mid, b_sh, b_acc = dull(m_hi, 0.62), dull(m_mid, 0.56), (34, 28, 42, 255), dull(m_sh, 0.65)

                if stage == 0:
                    # Raw material ingot bar
                    c.rect(12, 9, 24, 6, b_mid)
                    c.hline(13, 9, 22, b_hi)
                    c.hline(12, 14, 24, b_sh)
                    c.p(16, 11, m_hi); c.p(23, 12, m_hi); c.p(30, 11, m_acc)
                    if mat_idx == 3:
                        c.p(20, 11, m_acc); c.p(27, 12, m_acc)
                elif stage == 1:
                    # SHAPE-SPECIFIC Glowing Hot Rough Blank!
                    if shape_idx == 0:
                        # Sword glowing tapered billet
                        c.poly([(8, 10), (38, 8), (43, 12), (38, 16), (8, 14)], b_mid)
                        c.hline(10, 10, 28, b_hi); c.hline(14, 12, 23, b_acc); c.hline(10, 14, 26, b_sh)
                    elif shape_idx == 1:
                        # Pickaxe glowing T-bar curved rough billet!
                        c.rect(8, 10, 26, 4, b_sh); c.hline(8, 11, 26, b_mid)
                        c.poly([(30, 4), (37, 6), (40, 12), (37, 18), (30, 20), (34, 12)], b_mid)
                        c.line(32, 5, 39, 12, b_hi); c.line(39, 12, 32, 19, b_hi)
                        c.rect(33, 10, 5, 4, b_acc)
                    elif shape_idx == 2:
                        # Axe glowing wedge head billet!
                        c.rect(8, 11, 24, 3, b_sh); c.hline(8, 11, 24, b_mid)
                        c.poly([(28, 5), (38, 4), (41, 10), (39, 16), (31, 16), (29, 10)], b_mid)
                        c.hline(29, 5, 10, b_hi); c.rect(31, 7, 7, 5, b_acc)
                    elif shape_idx == 3:
                        # Shovel glowing rounded spade paddle billet!
                        c.rect(8, 11, 20, 3, b_sh); c.hline(8, 11, 20, b_mid)
                        c.poly([(28, 7), (38, 7), (43, 10), (43, 14), (38, 17), (28, 17)], b_mid)
                        c.hline(29, 8, 10, b_hi); c.rect(31, 10, 8, 4, b_acc)
                    else:
                        # Hoe glowing L-hook rough billet!
                        c.rect(8, 11, 28, 3, b_sh); c.hline(8, 11, 28, b_mid)
                        c.poly([(26, 6), (39, 4), (40, 14), (35, 14), (35, 9), (28, 9)], b_mid)
                        c.hline(28, 6, 10, b_hi); c.hline(30, 7, 7, b_acc)
                elif stage == 6:
                    # STAGE 6: BROKEN / SNAPPED SCRAP! Unmistakably broken into two jagged halves!
                    # Snapped left wooden/hilt stub
                    c.rect(4, 12, 13, 3, h_sh); c.hline(4, 12, 12, h_mid)
                    c.p(17, 11, h_hi); c.p(16, 15, h_sh)
                    if shape_idx == 0:
                        # Broken sword: snapped hilt + cracked detached crooked blade shard!
                        c.rect(12, 8, 3, 10, b_sh)
                        c.poly([(15, 10), (22, 10), (20, 15), (15, 15)], b_mid)
                        c.poly([(27, 7), (39, 9), (44, 14), (37, 17), (26, 13), (29, 10)], b_mid)
                        c.line(28, 8, 41, 12, b_hi); c.line(26, 13, 38, 16, b_sh)
                    elif shape_idx == 1:
                        # Broken pickaxe: snapped shaft + cracked split pick wings!
                        c.rect(20, 13, 12, 3, h_sh)
                        c.poly([(29, 3), (36, 5), (39, 10), (33, 10)], b_mid); c.line(30, 4, 38, 9, b_hi)
                        c.poly([(33, 14), (41, 15), (36, 21), (29, 20)], b_mid); c.line(33, 15, 37, 20, b_sh)
                    elif shape_idx == 2:
                        # Broken axe: chipped split axe blade shard!
                        c.rect(20, 13, 12, 3, h_sh)
                        c.poly([(28, 5), (39, 4), (41, 10), (35, 11), (31, 9)], b_mid)
                        c.poly([(33, 13), (40, 14), (37, 18), (31, 17)], b_sh)
                        c.line(29, 5, 39, 5, b_hi)
                    elif shape_idx == 3:
                        # Broken shovel: snapped shaft + cracked split spade!
                        c.rect(19, 13, 9, 3, h_sh)
                        c.poly([(29, 7), (38, 7), (36, 12), (29, 12)], b_mid)
                        c.poly([(34, 13), (44, 12), (41, 18), (32, 18)], b_mid)
                        c.hline(30, 8, 7, b_hi)
                    else:
                        # Broken hoe: snapped shaft + broken hook tip!
                        c.rect(20, 13, 13, 3, h_sh)
                        c.poly([(25, 5), (33, 4), (33, 9), (26, 8)], b_mid)
                        c.poly([(36, 6), (41, 7), (40, 15), (35, 14)], b_mid)
                        c.hline(26, 5, 6, b_hi)
                else:
                    # Stages 2, 3, 4 (Clean), and 5 (Defective Cracked)!
                    if shape_idx == 0:
                        # 0: SWORD (Handle x=4..12, Guard x=12..15, Broad Blade x=15..45)
                        c.rect(4, 11, 8, 3, h_mid); c.hline(4, 11, 8, h_hi); c.hline(4, 13, 8, h_sh)
                        c.rect(3, 10, 3, 5, m_sh if stage >= 4 else b_sh)
                        c.p(4, 11, m_acc if stage >= 4 else b_hi)
                        g_col = m_acc if (stage == 4 and mat_idx == 3) else (m_hi if stage == 4 else b_hi)
                        c.rect(12, 6, 3, 13, b_sh)
                        c.rect(12, 7, 3, 11, g_col if mat_idx != 0 else b_mid)
                        c.vline(13, 7, 11, b_hi)
                        c.poly([(15, 8), (38, 8), (45, 12), (38, 16), (15, 16)], b_mid)
                        c.hline(15, 9, 25, b_hi); c.hline(15, 15, 24, b_sh); c.hline(16, 12, 23, b_acc)
                    elif shape_idx == 1:
                        # 1: PICKAXE (Long Handle x=3..33, Sweeping Curved Dual-Point Head x=27..42, y=2..21!)
                        c.rect(3, 11, 32, 3, h_mid); c.hline(3, 11, 32, h_hi); c.hline(3, 13, 32, h_sh)
                        c.poly([
                            (28, 3), (34, 4), (39, 7), (41, 12), (39, 17), (34, 20), (28, 21),
                            (33, 17), (36, 14), (36, 10), (33, 7),
                        ], b_mid)
                        c.line(30, 4, 38, 8, b_hi); c.line(39, 8, 40, 12, b_hi)
                        c.line(40, 12, 38, 16, b_hi); c.line(38, 16, 30, 20, b_hi)
                        c.rect(34, 9, 6, 6, b_mid); c.rect(35, 10, 4, 4, b_hi)
                        c.vline(34, 10, 4, b_sh)
                        if mat_idx == 3 and stage >= 4:
                            c.vline(37, 9, 6, m_acc)  # Netherite gold socket inlay!
                        c.p(28, 3, b_acc); c.p(28, 21, b_acc); c.p(40, 12, b_acc)
                    elif shape_idx == 2:
                        # 2: AXE (Redesigned crisp single-bit MC Axe! Sharp bearded downward-sweeping blade + compact poll!)
                        c.rect(3, 11, 35, 3, h_mid); c.hline(3, 11, 35, h_hi); c.hline(3, 13, 35, h_sh)
                        # Compact hammer-poll on bottom of eye (y=14..16)
                        c.rect(33, 14, 5, 3, b_sh); c.hline(34, 14, 4, b_mid)
                        # Crisp curved single-bit Axe Blade sweeping UP & BACK (bearded cutting edge y=3..11!)
                        c.poly([
                            (25, 4), (30, 2), (38, 3), (42, 7), (41, 13), (33, 13), (33, 9), (28, 9), (25, 6),
                        ], b_mid)
                        # Razor bright cutting edge arc!
                        c.line(25, 4, 30, 2, b_acc)
                        c.line(30, 2, 38, 3, b_acc)
                        c.line(38, 3, 41, 6, b_hi)
                        c.line(26, 5, 31, 4, b_hi)
                        c.hline(31, 4, 7, b_hi)
                        c.rect(34, 9, 5, 4, b_sh)  # Eye collar
                        if mat_idx == 3 and stage >= 4:
                            c.hline(34, 10, 5, m_acc)  # Netherite gold trim!
                    elif shape_idx == 3:
                        # 3: SHOVEL (Long Handle x=3..29, Rounded-Tip Spade Scoop x=30..45, y=6..18!)
                        c.rect(3, 11, 27, 3, h_mid); c.hline(3, 11, 27, h_hi); c.hline(3, 13, 27, h_sh)
                        c.rect(28, 10, 3, 5, m_acc if (mat_idx == 3 and stage >= 4) else b_sh)
                        c.poly([(30, 6), (39, 6), (44, 9), (45, 12), (44, 15), (39, 18), (30, 18)], b_mid)
                        c.hline(31, 7, 9, b_hi); c.hline(31, 17, 9, b_sh)
                        c.rect(33, 9, 8, 6, b_hi); c.hline(34, 12, 8, b_acc)
                    else:
                        # 4: HOE (Redesigned sharp unmistakable L-hook MC Hoe blade!)
                        c.rect(3, 11, 36, 3, h_mid); c.hline(3, 11, 36, h_hi); c.hline(3, 13, 36, h_sh)
                        c.rect(35, 10, 5, 5, b_sh)
                        if mat_idx == 3 and stage >= 4:
                            c.vline(37, 10, 5, m_acc)
                        # Sharp thin curved farming hook reaching cleanly forward-left!
                        c.poly([
                            (23, 7), (27, 4), (34, 3), (40, 4), (40, 11), (36, 11), (36, 7), (29, 7), (25, 9),
                        ], b_mid)
                        c.line(23, 7, 27, 4, b_acc)
                        c.hline(27, 4, 11, b_hi)
                        c.hline(29, 6, 7, b_sh)
                        c.p(23, 7, b_acc); c.p(24, 6, b_acc)

                    # Stage 5 DEFECTIVE cracks & chip notch directly on the blade/head!
                    if stage == 5:
                        crack = (28, 20, 36, 255)
                        if shape_idx == 0:
                            c.line(24, 9, 27, 13, crack); c.line(27, 13, 25, 15, crack)
                            c.line(35, 10, 33, 14, crack); c.p(31, 8, (0, 0, 0, 0))
                        elif shape_idx == 1:
                            c.line(35, 6, 38, 10, crack); c.line(36, 14, 39, 17, crack)
                        elif shape_idx == 2:
                            c.line(30, 4, 34, 8, crack); c.line(36, 5, 38, 10, crack); c.p(33, 3, (0, 0, 0, 0))
                        elif shape_idx == 3:
                            c.line(34, 8, 38, 13, crack); c.line(38, 13, 36, 16, crack)
                        else:
                            c.line(29, 4, 32, 7, crack); c.line(36, 5, 38, 9, crack)

                c.add_sel_outline("INK")

                # Crisp un-outlined glint star floating cleanly off-blade ONLY on finished Masterwork/Standard Stage 4!
                if stage == 4:
                    sx, sy = (38, 4) if shape_idx == 0 else (43, 4)
                    c.p(sx, sy, "STAR")
                    c.p(sx - 1, sy, b_acc); c.p(sx + 1, sy, b_acc)
                    c.p(sx, sy - 1, b_acc); c.p(sx, sy + 1, b_acc)

                sheet.blit(c, stage * fw, row * fh)
    return sheet


def gen_v3_mine_cracks():
    """16x16 progressive Minecraft crack overlays (5f)."""
    frames = [PixelCanvas(16, 16)]
    stages = [
        [((8, 8), (5, 6)), ((8, 8), (11, 7))],
        [((8, 8), (4, 4)), ((8, 8), (12, 5)), ((8, 8), (6, 12))],
        [((8, 8), (2, 3)), ((8, 8), (14, 4)), ((8, 8), (3, 14)), ((8, 8), (13, 13)), ((5, 6), (2, 9))],
        [((8, 8), (1, 2)), ((8, 8), (15, 2)), ((8, 8), (2, 15)), ((8, 8), (14, 14)), ((5, 6), (1, 9)), ((11, 7), (15, 9)), ((8, 5), (8, 1))],
    ]
    for idx, segs in enumerate(stages):
        c = PixelCanvas(16, 16)
        for p0, p1 in segs:
            c.line(p0[0] + 1, p0[1] + 1, p1[0] + 1, p1[1] + 1, (255, 255, 255, 110))
            c.line(p0[0], p0[1], p1[0], p1[1], (18, 14, 24, 235))
        if idx >= 2:
            c.rect(7, 7, 2, 2, (18, 14, 24, 225))
        frames.append(c)
    return frames


def gen_v3_mine_torch():
    """16x24 Flickering Pixel Wall Torch (4f)."""
    frames = []
    for f in range(4):
        c = PixelCanvas(16, 24)
        cx = 8
        c.circle(cx, 8, 6 + (f % 2), (255, 180, 62, 62))
        c.rect(cx - 2, 17, 5, 3, "STEEL_DARK"); c.hline(cx - 2, 17, 5, "STEEL_MID")
        c.rect(cx - 1, 9, 3, 12, W_WOOD_MID); c.vline(cx - 1, 9, 12, W_WOOD_HI)
        c.rect(cx - 1, 7, 3, 3, "BLK_SH")
        sw = (-1, 0, 1, 0)[f]
        c.ellipse(cx + sw * 0.4, 6, 2.5, 3.2, "FIRE_O")
        c.ellipse(cx + sw * 0.5, 5.5, 1.6, 2.2, "FIRE_Y")
        c.p(cx, 6, "FIRE_W")
        c.p(cx + sw, 2 - (f % 2), "FIRE_Y")
        frames.append(c)
    return frames


def gen_v3_mine_ores():
    """16x16 Popped Collectible Ore Drops (12f = 3 ores x 4 biomes!)."""
    specs = [
        ("chunk", (92, 90, 110, 255), (48, 46, 62, 255), (24, 22, 34, 255)),
        ("chunk", (252, 226, 200, 255), (212, 164, 128, 255), (144, 98, 72, 255)),
        ("gem",   (255, 250, 236, 255), (228, 194, 160, 255), (148, 116, 92, 255)),
        ("gem",   (255, 255, 255, 255), (226, 218, 236, 255), (160, 150, 174, 255)),
        ("dust",  (255, 140, 146, 255), (232, 36, 56, 255), (144, 16, 32, 255)),
        ("gem",   (255, 206, 214, 255), (255, 50, 82, 255), (162, 16, 42, 255)),
        ("gem",   (224, 178, 255, 255), (156, 86, 238, 255), (86, 42, 156, 255)),
        ("chunk", (142, 102, 206, 255), (76, 48, 122, 255), (36, 22, 66, 255)),
        ("scrap", (176, 124, 104, 255), (126, 82, 68, 255), (54, 34, 30, 255)),
        ("chunk", (255, 250, 190, 255), (252, 214, 88, 255), (152, 98, 24, 255)),
        ("gem",   (224, 255, 255, 255), (106, 242, 248, 255), (24, 124, 152, 255)),
        ("star",  (255, 252, 224, 255), (106, 242, 248, 255), (218, 158, 42, 255)),
        ("gem",   (126, 184, 255, 255), (42, 94, 236, 255),   (18, 42, 138, 255)),  # 12: Lapis Lazuli!
    ]
    frames = []
    for kind, hi, mid, sh in specs:
        c = PixelCanvas(16, 16)
        if kind == "gem":
            c.poly([(8, 2), (13, 7), (10, 13), (6, 13), (3, 7)], mid)
            c.poly([(8, 2), (11, 6), (8, 8), (5, 6)], hi)
        elif kind == "chunk":
            c.poly([(5, 4), (11, 3), (13, 8), (11, 13), (5, 12), (3, 8)], mid)
            c.hline(5, 4, 6, hi); c.hline(5, 11, 6, sh)
        elif kind == "dust":
            c.circle(8, 10, 4.2, sh); c.circle(8, 9, 3.6, mid); c.circle(7, 7, 2.0, hi)
        elif kind == "scrap":
            c.poly([(3, 6), (9, 3), (13, 6), (12, 12), (6, 13), (3, 10)], mid)
            c.line(5, 6, 10, 5, hi); c.line(5, 10, 11, 9, sh)
        else:
            c.poly([(8, 1), (10, 6), (15, 8), (10, 10), (8, 15), (6, 10), (1, 8), (6, 6)], mid)
            c.circle(8, 8, 2.5, hi)
        c.add_sel_outline("INK")
        frames.append(c)
    return frames


def gen_v3_backyard_farm_bg(daytime=True):
    """
    320x180 Pure 16-Bit V3 Backyard Farm behind Kaela's Workshop (Daytime Sunlit & Nighttime Moonlit!):
      - Left (x=0..56): Rear brick/timber wall of Kaela's Workshop + Arched Back Door (x=14..46)
      - Center (x=64..252): Picket fence, lush hills, oak tree, cozy stone well & 6-plot garden bed (y=128..154)
      - Right (x=258..318): Outdoor Farm Kitchen Stove & Prep Table for cooking Food Buffs!
    """
    c = PixelCanvas(320, 180, DAY_MID if daytime else "SKY_MID")
    if daytime:
        c.rect(0, 0, 320, 38, DAY_TOP)
        c.rect_dither(0, 34, 320, 8, DAY_TOP, DAY_MID, 0.5)
        c.rect(0, 42, 320, 34, DAY_MID)
        c.rect_dither(0, 72, 320, 8, DAY_MID, DAY_LOW, 0.5)
        c.rect(0, 80, 320, 32, DAY_LOW)
        c.circle(248, 26, 11, DAY_SUN); c.circle(246, 24, 6, "WHT_HI")
        c.ellipse(110, 26, 22, 8, "WHT_HI"); c.ellipse(126, 29, 16, 6, "WHT_HI")
        c.ellipse(196, 38, 18, 6, "WHT_HI")
    else:
        c.rect(0, 0, 320, 44, "SKY_TOP")
        c.rect_dither(0, 40, 320, 8, "SKY_TOP", "SKY_MID", 0.5)
        c.rect(0, 48, 320, 38, "SKY_MID")
        c.rect_dither(0, 82, 320, 8, "SKY_MID", "SKY_LOW", 0.5)
        c.rect(0, 90, 320, 24, "SKY_LOW")
        c.circle(246, 28, 10, "STAR"); c.circle(250, 25, 8.5, "SKY_TOP")
        for sx, sy in [(78, 18), (112, 34), (144, 16), (176, 28), (208, 14), (284, 24), (298, 44)]:
            c.p(sx, sy, "STAR")

    # Distant rolling green hills & cozy oak trees
    hill_far = (98, 158, 86, 255) if daytime else (38, 64, 58, 255)
    hill_near = (74, 134, 68, 255) if daytime else (28, 48, 46, 255)
    c.ellipse(120, 108, 92, 26, hill_far)
    c.ellipse(246, 110, 98, 28, hill_far)
    c.ellipse(180, 116, 132, 22, hill_near)

    # Background Oak Tree behind center-right fence
    trunk = W_WOOD_MID if daytime else W_WOOD_DK
    leaf_dk = (48, 102, 54, 255) if daytime else (22, 42, 40, 255)
    leaf_md = (76, 142, 68, 255) if daytime else (32, 62, 52, 255)
    leaf_hi = (114, 178, 86, 255) if daytime else (46, 84, 66, 255)
    c.rect(206, 70, 12, 40, trunk)
    c.circle(212, 58, 22, leaf_dk); c.circle(196, 66, 15, leaf_dk); c.circle(228, 66, 15, leaf_dk)
    c.circle(210, 54, 18, leaf_md); c.circle(196, 62, 12, leaf_md); c.circle(226, 62, 12, leaf_md)
    c.circle(208, 48, 10, leaf_hi); c.circle(220, 56, 8, leaf_hi)

    # Cozy Wooden Picket Fence across yard (y=96..118)
    f_mid = W_WOOD_HI if daytime else W_WOOD_SH
    f_sh = W_WOOD_MID if daytime else W_WOOD_DK
    c.rect(52, 102, 268, 3, f_sh); c.rect(52, 112, 268, 3, f_sh)
    for fx in range(58, 316, 12):
        c.rect(fx, 96, 5, 22, f_mid)
        c.vline(fx + 4, 96, 22, f_sh)
        c.hline(fx, 96, 5, "INK")

    # Lush Grass Lawn (y=116..180)
    g_hi = (114, 176, 84, 255) if daytime else (44, 72, 60, 255)
    g_md = (88, 148, 68, 255) if daytime else (34, 58, 50, 255)
    g_sh = (64, 116, 54, 255) if daytime else (24, 42, 38, 255)
    c.rect(0, 116, 320, 64, g_md)
    c.hline(0, 116, 320, g_hi)
    c.rect(0, 156, 320, 24, g_sh)
    for gx in range(8, 314, 19):
        c.p(gx, 122 + (gx % 5), g_hi); c.p(gx + 1, 121 + (gx % 5), g_hi)
        c.p(gx + 7, 164 + (gx % 7), g_md)

    # Raised Wooden Garden Bed Frame (holds 6 plots at x=76, 104, 132, 160, 188, 216, y=126..152!)
    c.rect(68, 124, 178, 30, W_WOOD_DK)
    c.rect(70, 126, 174, 26, W_WOOD_SH)
    c.hline(68, 124, 178, W_WOOD_HI)
    c.hline(68, 154, 178, "INK")

    # Left: Rear Wall of Kaela's Workshop + Back Door! (x=0..56)
    draw_bricks_warm(c, 0, 20, 56, 116, bw=12, bh=6)
    c.poly([(0, 12), (62, 12), (56, 24), (0, 24)], "RED_SH")
    c.hline(0, 23, 56, "INK")
    # Arched Back Door (x=14..44, y=72..134)
    c.rect(12, 86, 34, 48, W_WOOD_DK); c.circle(29, 86, 17, W_WOOD_DK)
    c.rect(14, 86, 30, 48, W_WOOD_MID); c.circle(29, 86, 15, W_WOOD_MID)
    for px in (20, 28, 36):
        c.vline(px, 74, 60, W_WOOD_SH)
    c.circle(38, 108, 2.0, "GOLD_HI")
    # Warm glow window beside roof
    c.rect(18, 40, 22, 18, W_WOOD_DK)
    c.rect(20, 42, 18, 14, "FIRE_Y" if not daytime else DAY_LOW)
    c.vline(29, 42, 14, W_WOOD_SH); c.hline(20, 49, 18, W_WOOD_SH)
    # Stone stepping path from back door
    for sx in (18, 32, 48):
        c.ellipse(sx, 140, 6, 3, "STEEL_MID"); c.ellipse(sx, 139, 5, 2, "STEEL_HI")

    # Right: Outdoor Stone Hearth Stove & Food Prep Counter (x=258..314, y=94..148)
    draw_bricks_warm(c, 262, 102, 48, 44, bw=10, bh=5)
    c.rect(258, 98, 56, 6, W_WOOD_HI); c.hline(258, 98, 56, "INK"); c.hline(258, 104, 56, "INK")
    # Brick oven fire opening + golden bread loaf / soup pot!
    c.rect(272, 116, 22, 18, "INK"); c.ellipse(283, 116, 11, 5, "INK")
    c.rect(275, 126, 16, 7, "FIRE_R"); c.rect(277, 124, 12, 5, "FIRE_O"); c.rect(280, 125, 6, 3, "FIRE_Y")
    # Simmering iron pot & bread basket on counter
    c.rect(266, 88, 14, 10, "STEEL_DARK"); c.hline(266, 88, 14, "STEEL_HI")
    c.ellipse(294, 94, 9, 4, "GOLD_MID"); c.ellipse(293, 93, 6, 2.5, "GOLD_HI")
    if not daytime:
        c.draw_glow(283, 122, 46, "FIRE_O", max_alpha=42, dither=True)
    return c


def gen_v3_basement_enchant_bg():
    """
    320x180 Pure 16-Bit V3 Underground Enchanting Table Cellar beneath Kaela's Workshop!
      - Left (x=14..58): Wooden Cellar Ladder/Stairs climbing up into Kaela's Workshop
      - Center (x=90..230): Stone brick alcove with glowing floor runes + space for up to 15 Bookshelves & Enchanting Table!
      - Right (x=242..306): Enchanted Book Pedestal, Lapis Chest & Glowing Amethyst Soul Lantern!
    """
    c = PixelCanvas(320, 180, (34, 28, 48, 255))
    # Deep Cellar Stone Brick Walls (y=14..128)
    for y in range(14, 128, 8):
        off = 8 if ((y // 8) % 2 == 1) else 0
        for x in range(-off, 320, 16):
            bx0, bx1 = max(0, x + 1), min(320, x + 16)
            by0, by1 = y + 1, min(128, y + 8)
            if bx1 <= bx0 or by1 <= by0:
                continue
            h = (x * 13 + y * 29) & 7
            col = (54, 46, 74, 255) if h == 0 else ((42, 36, 60, 255) if h < 4 else (34, 28, 50, 255))
            c.rect(bx0, by0, bx1 - bx0, by1 - by0, col)
            c.hline(bx0, by0, bx1 - bx0, (66, 56, 88, 255))

    # Ceiling timber beams + cellar hatch at top-left
    c.rect(0, 0, 320, 15, W_WOOD_DK); c.rect(0, 11, 320, 4, W_WOOD_SH); c.hline(0, 15, 320, "INK")
    for bx in (4, 82, 234, 310):
        c.rect(bx, 12, 6, 116, W_WOOD_DK); c.rect(bx + 1, 12, 3, 116, W_WOOD_SH)

    # Dark Slate Stone Flagstone Floor (y=128..180)
    c.rect(0, 128, 320, 52, (28, 24, 42, 255))
    for y in range(128, 180, 10):
        c.hline(0, y, 320, (18, 14, 28, 255))
        c.hline(0, y + 1, 320, (44, 38, 62, 255))
        for x in range((y * 7) % 24, 320, 26):
            c.vline(x, y, 10, (18, 14, 28, 255))
    c.hline(0, 128, 320, "INK")

    # Left: Wooden Cellar Ladder & Overhead Trapdoor Shaft leading UP to Workshop!
    c.rect(16, 4, 34, 12, (88, 62, 42, 255))
    c.rect(20, 12, 4, 124, W_WOOD_MID); c.vline(21, 12, 124, W_WOOD_HI)
    c.rect(42, 12, 4, 124, W_WOOD_MID); c.vline(43, 12, 124, W_WOOD_HI)
    for ry in range(22, 134, 12):
        c.rect(22, ry, 22, 3, W_WOOD_HI); c.hline(22, ry + 3, 22, "INK")

    # Center Carpet & Enchanting Pedestal Rug (crimson & gold rune trim)
    c.rect(96, 134, 128, 28, "QUILT_SH")
    c.rect(100, 136, 120, 24, "QUILT_MID")
    c.hline(100, 138, 120, "GOLD_MID"); c.hline(100, 157, 120, "GOLD_MID")

    # Arcane Violet Lanterns hanging left & right of enchanting alcove
    for lx in (96, 224):
        c.vline(lx, 14, 18, "STEEL_DARK")
        c.rect(lx - 4, 32, 9, 2, "STEEL_SH")
        c.rect(lx - 3, 34, 7, 9, (118, 226, 255, 255))
        c.rect(lx - 1, 36, 3, 5, "WHT_HI")
        c.rect(lx - 4, 43, 9, 2, "STEEL_SH")
        c.draw_glow(lx, 38, 42, (98, 186, 255, 255), max_alpha=46, dither=True)

    # Right: Lapis & Enchanted Book Alcove Pedestal (x=248..298)
    c.rect(248, 114, 46, 24, W_WOOD_DK)
    c.rect(250, 116, 42, 20, W_WOOD_SH)
    c.rect(246, 110, 50, 5, W_WOOD_HI); c.hline(246, 110, 50, "INK")
    # Glowing Lapis Bowl & Enchanted Purple Book on right desk!
    c.ellipse(262, 108, 7, 3, "STEEL_MID")
    c.circle(260, 106, 2.2, (42, 94, 236, 255)); c.circle(264, 106, 2.2, (116, 174, 255, 255))
    c.rect(274, 103, 14, 7, (142, 76, 228, 255)); c.hline(275, 104, 12, (226, 186, 255, 255))
    c.vline(280, 103, 7, "GOLD_HI")

    # Center Mystical Glow around Enchanting Table spot!
    c.draw_glow(160, 108, 68, (158, 92, 248, 255), max_alpha=42, dither=True)
    return c


def gen_v3_farm_tiles():
    """
    24x24 Pure 16-Bit Farm Plot Tiles (10 frames!):
      0: Overgrown Gravel/Weeds (Shovel to clear!)
      1: Plain Dirt (Hoe to till!)
      2: Tilled Farmland (Ready for Seeds!)
      3: Planted Sprout (Stage 1)
      4: Mid-Growth Leafy (Stage 2)
      5: Mature Wheat (Golden sheaves!)
      6: Mature Carrots (Orange tops + green plume!)
      7: Mature Potatoes (Lush green + golden spuds!)
      8: Mature Pumpkin (Plump orange MC pumpkin!)
      9: Moist Watered Overlay Gleam
    """
    D_HI, D_MD, D_SH = (146, 104, 70, 255), (114, 78, 52, 255), (76, 48, 34, 255)
    T_HI, T_MD, T_SH = (110, 72, 46, 255),  (82, 52, 34, 255),  (54, 32, 22, 255)
    frames = []

    def base_soil(tilled=False):
        c = PixelCanvas(24, 24)
        c.rect(1, 10, 22, 13, T_MD if tilled else D_MD)
        c.hline(1, 10, 22, T_HI if tilled else D_HI)
        c.hline(1, 22, 22, T_SH if tilled else D_SH)
        if tilled:
            for ry in (13, 17, 20):
                c.hline(2, ry, 20, T_SH)
        else:
            for gx, gy in [(5, 13), (11, 16), (17, 13), (8, 19), (16, 20)]:
                c.p(gx, gy, D_SH); c.p(gx + 1, gy - 1, D_HI)
        c.hline(1, 9, 22, "INK"); c.hline(1, 23, 22, "INK")
        c.vline(0, 10, 13, "INK"); c.vline(23, 10, 13, "INK")
        return c

    # 0: Overgrown Gravel & Weeds (needs Shovel!)
    c0 = base_soil(False)
    for rx, ry, r in [(7, 15, 3.2), (16, 17, 3.4), (12, 13, 2.5)]:
        c0.circle(rx, ry, r, "STEEL_SH"); c0.p(rx - 1, ry - 1, "STEEL_HI")
    for wx in (5, 11, 18):
        c0.line(wx, 12, wx - 2, 7, (68, 134, 58, 255))
        c0.line(wx, 12, wx + 2, 6, (98, 168, 72, 255))
    frames.append(c0)

    # 1: Clean Plain Dirt (needs Hoe!)
    frames.append(base_soil(False))

    # 2: Tilled Farmland (ready for Seeds!)
    frames.append(base_soil(True))

    # 3: Sprout Stage 1
    c3 = base_soil(True)
    for sx in (6, 12, 18):
        c3.vline(sx, 8, 5, (72, 148, 58, 255))
        c3.p(sx - 1, 8, (124, 204, 84, 255)); c3.p(sx + 1, 9, (124, 204, 84, 255))
    frames.append(c3)

    # 4: Mid-Growth Stage 2
    c4 = base_soil(True)
    for sx in (5, 10, 15, 19):
        c4.vline(sx, 5, 8, (54, 122, 48, 255))
        c4.rect(sx - 1, 5, 3, 3, (96, 174, 68, 255))
        c4.p(sx, 4, (142, 214, 96, 255))
    frames.append(c4)

    # 5: Mature Wheat!
    c5 = base_soil(True)
    for sx in (4, 8, 12, 16, 20):
        c5.vline(sx, 5, 9, (186, 148, 46, 255))
        c5.rect(sx - 1, 2, 3, 5, "GOLD_MID")
        c5.p(sx, 2, "GOLD_HI"); c5.p(sx, 4, "GOLD_HI")
    frames.append(c5)

    # 6: Mature Carrots!
    c6 = base_soil(True)
    for sx in (6, 12, 18):
        c6.poly([(sx - 2, 10), (sx + 2, 10), (sx, 16)], "FIRE_O")
        c6.p(sx, 11, "FIRE_Y")
        c6.line(sx, 10, sx - 2, 5, (64, 148, 56, 255))
        c6.line(sx, 10, sx + 2, 4, (112, 196, 78, 255))
        c6.vline(sx, 4, 6, (82, 168, 64, 255))
    frames.append(c6)

    # 7: Mature Potatoes!
    c7 = base_soil(True)
    for sx in (6, 12, 18):
        c7.ellipse(sx, 14, 3, 2, (206, 164, 92, 255)); c7.p(sx - 1, 13, (238, 204, 132, 255))
        c7.circle(sx, 7, 3.2, (58, 134, 52, 255)); c7.circle(sx, 6, 2.0, (108, 188, 76, 255))
    frames.append(c7)

    # 8: Mature Pumpkin!
    c8 = base_soil(True)
    c8.line(4, 12, 9, 10, (58, 128, 48, 255))
    c8.rect(7, 5, 11, 10, (226, 112, 28, 255))
    c8.vline(10, 5, 10, (176, 76, 18, 255)); c8.vline(14, 5, 10, (176, 76, 18, 255))
    c8.hline(8, 5, 9, "FIRE_O"); c8.p(9, 7, "FIRE_Y"); c8.p(13, 7, "FIRE_Y")
    c8.rect(11, 2, 3, 3, (78, 138, 54, 255))
    c8.hline(7, 15, 11, "INK")
    frames.append(c8)

    # 9: Watered Moisture Sparkle Overlay
    c9 = PixelCanvas(24, 24)
    c9.rect(2, 11, 20, 11, (36, 98, 178, 72))
    for wx, wy in [(5, 14), (13, 18), (19, 13)]:
        c9.p(wx, wy, "WAT_HI"); c9.p(wx, wy + 1, "WAT_MID")
    frames.append(c9)
    return frames


def gen_v3_enchant_table():
    """48x48 Animated Minecraft Enchanting Table w/ Floating Crimson Spellbook & Glowing Glyphs (4f)!"""
    frames = []
    for f in range(4):
        c = PixelCanvas(48, 48)
        bob = (0, -2, -3, -1)[f]
        # Obsidian Base Block (y=24..44)
        c.rect(8, 24, 32, 20, (34, 22, 54, 255))
        c.rect(10, 26, 28, 16, (50, 32, 78, 255))
        c.hline(8, 24, 32, (88, 62, 132, 255))
        # Iconic Red Velvet Tablecloth + 4 Cyan Diamond Corners!
        c.rect(10, 24, 28, 6, "RED_MID"); c.hline(12, 24, 24, "RED_HI")
        c.rect(12, 30, 24, 4, "RED_SH")
        for dx, dy in [(9, 24), (36, 24), (9, 28), (36, 28)]:
            c.rect(dx, dy, 3, 3, (72, 236, 246, 255)); c.p(dx, dy, "WHT_HI")

        # Floating Open Crimson/Gold Spellbook!
        by = 12 + bob
        c.poly([(13, by + 4), (24, by + 7), (35, by + 4), (35, by + 9), (24, by + 12), (13, by + 9)], "RED_MID")
        c.poly([(15, by + 2), (24, by + 5), (33, by + 2), (33, by + 7), (24, by + 10), (15, by + 7)], "WHT_HI")
        c.vline(24, by + 5, 6, "GOLD_MID")
        c.hline(17, by + 5, 5, "STEEL_MID"); c.hline(26, by + 5, 5, "STEEL_MID")

        # Orbiting Cyan/Gold Arcane Glyphs!
        glyphs = [(8, 8 + (f % 2)), (38, 10 - (f % 2)), (14, 4 + ((f + 1) % 2)), (33, 5 + (f % 2))]
        for gx, gy in glyphs:
            c.p(gx, gy, (132, 232, 255, 255) if (gx + f) % 2 == 0 else "GOLD_HI")
            c.p(gx + 1, gy, "WHT_HI")
        c.add_sel_outline("INK")
        frames.append(c)
    return frames


def gen_v3_bookshelf_prop():
    """24x24 Individual Minecraft Bookshelf block (drawn progressively up to 15 in Basement!)."""
    c = PixelCanvas(24, 24)
    c.rect(1, 1, 22, 22, W_WOOD_MID)
    c.hline(1, 1, 22, W_WOOD_HI); c.hline(1, 11, 22, W_WOOD_HI); c.hline(1, 21, 22, W_WOOD_SH)
    c.rect(2, 3, 20, 8, W_WOOD_DK); c.rect(2, 13, 20, 8, W_WOOD_DK)
    bcols = ["RED_MID", "WAT_MID", "GOLD_MID", (142, 86, 226, 255), (78, 168, 84, 255), "RED_HI"]
    for row_y in (3, 13):
        for i, bx in enumerate(range(3, 21, 3)):
            bh = 6 + ((i + row_y) % 2)
            c.rect(bx, row_y + (8 - bh), 2, bh, bcols[(i + row_y) % len(bcols)])
            c.p(bx, row_y + (8 - bh) + 1, "GOLD_HI")
    c.add_sel_outline("INK")
    return [c]


def gen_v3_trapdoor_prop():
    """28x14 Wooden Cellar Trapdoor (placed on Workshop floor to enter Basement Enchanting Room!)."""
    c = PixelCanvas(28, 14)
    c.rect(2, 2, 24, 10, W_WOOD_SH)
    c.rect(4, 3, 20, 8, W_WOOD_MID)
    c.hline(4, 3, 20, W_WOOD_HI)
    c.vline(10, 3, 8, W_WOOD_DK); c.vline(18, 3, 8, W_WOOD_DK)
    c.rect(12, 6, 4, 2, "GOLD_HI")  # Brass pull ring!
    c.add_sel_outline("INK")
    return [c]


def gen_v3_grindstone_prop():
    """32x32 Animated Minecraft-Style Grindstone (2f: idle & spark glint) for Basement Disenchant & Salvage!"""
    frames = []
    for f in range(2):
        c = PixelCanvas(32, 32)
        # Wooden A-frame stand legs
        c.rect(6, 16, 4, 14, W_WOOD_SH); c.vline(7, 16, 14, W_WOOD_MID)
        c.rect(22, 16, 4, 14, W_WOOD_SH); c.vline(23, 16, 14, W_WOOD_MID)
        c.rect(5, 28, 6, 2, W_WOOD_DK); c.rect(21, 28, 6, 2, W_WOOD_DK)
        c.rect(6, 15, 20, 3, W_WOOD_MID); c.hline(6, 15, 20, W_WOOD_HI)
        # Heavy Circular Stone Grinding Wheel
        c.circle(16, 13, 8.5, "STEEL_SH")
        c.circle(16, 13, 7.0, "STEEL_MID")
        c.circle(15, 11, 4.5, "STEEL_HI")
        # Wheel groove lines rotating between f=0 and f=1
        if f == 0:
            c.hline(11, 10, 10, "STEEL_SH"); c.hline(10, 15, 12, "STEEL_SH")
        else:
            c.hline(10, 12, 12, "STEEL_SH"); c.hline(12, 17, 8, "STEEL_SH")
        # Stone side mounting brackets & axle
        c.rect(8, 12, 3, 6, "STEEL_DARK"); c.rect(21, 12, 3, 6, "STEEL_DARK")
        c.circle(16, 13, 2.0, W_WOOD_DK); c.p(16, 13, "GOLD_HI")
        c.add_sel_outline("INK")
        if f == 1:
            c.p(10, 6, "GOLD_HI"); c.p(22, 7, "STAR"); c.p(16, 4, "FIRE_Y")
        frames.append(c)
    return frames


def generate_all_v3_world(out_dir: Path):
    from gen_backgrounds import (
        draw_anvil_sprite,
        gen_furnace_fire_sheet,
        gen_bellows_sheet,
        gen_quench_fx_sheet,
        gen_bed_quilt_and_zzz,
        gen_swords_sheet,
        gen_vfx_and_ui_sheet,
    )
    meta = {}

    hub_day = gen_v3_hub_bg(daytime=True)
    hub_day.img.save(out_dir / "workshop_hub_bg_day.png")
    meta["workshop_hub_bg_day"] = {"file": "workshop_hub_bg_day.png", "frameWidth": 320, "frameHeight": 180, "frames": 1, "cols": 1}

    hub_night = gen_v3_hub_bg(daytime=False)
    hub_night.img.save(out_dir / "workshop_hub_bg_night.png")
    hub_night.img.save(out_dir / "workshop_hub_bg.png")
    meta["workshop_hub_bg_night"] = {"file": "workshop_hub_bg_night.png", "frameWidth": 320, "frameHeight": 180, "frames": 1, "cols": 1}
    meta["workshop_hub_bg"]       = {"file": "workshop_hub_bg.png",       "frameWidth": 320, "frameHeight": 180, "frames": 1, "cols": 1}

    forge = gen_v3_forge_stage_bg(daytime=False)
    forge.img.save(out_dir / "forge_stage_bg.png")
    meta["forge_stage_bg"] = {"file": "forge_stage_bg.png", "frameWidth": 320, "frameHeight": 180, "frames": 1, "cols": 1}

    forge_day = gen_v3_forge_stage_bg(daytime=True)
    forge_day.img.save(out_dir / "forge_stage_bg_day.png")
    meta["forge_stage_bg_day"] = {"file": "forge_stage_bg_day.png", "frameWidth": 320, "frameHeight": 180, "frames": 1, "cols": 1}

    meta["workshop_door"] = pack_strip(gen_v3_door_sheet(), out_dir / "workshop_door.png")
    meta["capstock"]      = pack_strip(gen_capstock_sheet(), out_dir / "capstock.png")
    meta["anvil_fg"]      = pack_strip([draw_anvil_sprite(False), draw_anvil_sprite(True)], out_dir / "anvil_fg.png")
    meta["furnace_fire"]  = pack_strip(gen_furnace_fire_sheet(), out_dir / "furnace_fire.png")
    meta["bellows"]       = pack_strip(gen_bellows_sheet(), out_dir / "bellows.png")
    meta["quench_fx"]     = pack_strip(gen_quench_fx_sheet(), out_dir / "quench_fx.png")

    quilt, zzz_frames = gen_bed_quilt_and_zzz()
    quilt.img.save(out_dir / "bed_quilt.png")
    meta["bed_quilt"] = {"file": "bed_quilt.png", "frameWidth": 44, "frameHeight": 22, "frames": 1, "cols": 1}
    meta["zzz_fx"]    = pack_strip(zzz_frames, out_dir / "zzz_fx.png")

    swords = gen_swords_sheet()
    swords.img.save(out_dir / "swords_sheet.png")
    meta["swords_sheet"] = {"file": "swords_sheet.png", "frameWidth": 48, "frameHeight": 24, "cols": 5, "rows": 4, "frames": 20}

    gear = gen_v3_gear_sheet()
    gear.img.save(out_dir / "gear_sheet.png")
    meta["gear_sheet"] = {"file": "gear_sheet.png", "frameWidth": 48, "frameHeight": 24, "cols": 7, "rows": 20, "frames": 140}

    meta["vfx_sheet"]    = pack_strip(gen_vfx_and_ui_sheet(), out_dir / "vfx_sheet.png")

    # Native 16x16 V3 Retro Cave Mining Assets!
    meta["cave_tiles"]  = pack_strip(gen_v3_cave_tiles(), out_dir / "cave_tiles.png")
    meta["mine_cracks"] = pack_strip(gen_v3_mine_cracks(), out_dir / "mine_cracks.png")
    meta["mine_torch"]  = pack_strip(gen_v3_mine_torch(), out_dir / "mine_torch.png")
    meta["mine_ores"]   = pack_strip(gen_v3_mine_ores(), out_dir / "mine_ores.png")

    # Backyard Farm & Basement Enchanting Sub-Rooms + Props!
    farm_day = gen_v3_backyard_farm_bg(daytime=True)
    farm_day.img.save(out_dir / "backyard_farm_bg_day.png")
    meta["backyard_farm_bg_day"] = {"file": "backyard_farm_bg_day.png", "frameWidth": 320, "frameHeight": 180, "frames": 1, "cols": 1}

    farm_night = gen_v3_backyard_farm_bg(daytime=False)
    farm_night.img.save(out_dir / "backyard_farm_bg_night.png")
    meta["backyard_farm_bg_night"] = {"file": "backyard_farm_bg_night.png", "frameWidth": 320, "frameHeight": 180, "frames": 1, "cols": 1}

    base_bg = gen_v3_basement_enchant_bg()
    base_bg.img.save(out_dir / "basement_enchant_bg.png")
    meta["basement_enchant_bg"] = {"file": "basement_enchant_bg.png", "frameWidth": 320, "frameHeight": 180, "frames": 1, "cols": 1}

    meta["farm_tiles"]     = pack_strip(gen_v3_farm_tiles(), out_dir / "farm_tiles.png")
    meta["enchant_table"]  = pack_strip(gen_v3_enchant_table(), out_dir / "enchant_table.png")
    meta["bookshelf_prop"] = pack_strip(gen_v3_bookshelf_prop(), out_dir / "bookshelf_prop.png")
    meta["trapdoor_prop"]  = pack_strip(gen_v3_trapdoor_prop(), out_dir / "trapdoor_prop.png")
    meta["grindstone_prop"] = pack_strip(gen_v3_grindstone_prop(), out_dir / "grindstone_prop.png")
    return meta

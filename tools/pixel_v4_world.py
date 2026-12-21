"""
V4 Hi-Bit Pure Pixel Art Workshop Environments, Animated Props, Swords & Minecraft-Style Cave Mining Assets!
Native resolution: 640x360 (exact 2x integer scale to 1280x720).
Includes:
  - workshop_hub_bg_day.png   (Sunlit Morning Library-Smithy w/ blue sky, clouds, diagonal sunbeams!)
  - workshop_hub_bg_night.png (Cozy Melatonin Starry Night Workshop w/ glowing crescent moon!)
  - workshop_door.png         (76x140, 3f: Daytime Unlocked Sunlit Door, Opening Ajar, Nighttime Padlocked!)
  - capstock.png              (64x128, 2f: Long Coat Hanging vs Empty Wooden Stand)
  - forge_stage_bg.png        (640x360 Zoomed Forge Stage w/ warm sandstone plaster, arched moon window, brick hearth, oak water barrel)
  - anvil_fg.png              (256x128, 2f: Normal + Hit Flash)
  - furnace_fire.png          (128x96, 12f: Smoldering Daytime -> Medium -> Roaring Peak)
  - bellows.png               (96x72, 4f)
  - quench_fx.png             (144x144, 8f)
  - bed_quilt.png             (88x56, 1f) & zzz_fx.png (48x48, 4f)
  - swords_sheet.png          (96x48, 20f = 4 Swords x 5 Forging Stages)
  - cave_tiles.png            (32x32, 24 Minecraft-style biome stone/ore/beam tiles across all 4 sword biomes!)
  - mine_cracks.png           (32x32, 5f progressive Minecraft block fracture overlays!)
  - mine_torch.png            (32x48, 4f flickering wall-mounted pixel torch!)
  - mine_ores.png             (32x32, 12f popped collectible ore gems across all 4 biomes!)
"""
import math
from pathlib import Path
from pixel_v4_lib import PxCanvas, C, pack_strip

# Warm Cream-Sandstone Workshop Palette (High Readability!)
PLAST_HI   = (232, 214, 186, 255)
PLAST_MID  = (210, 188, 160, 255)
PLAST_SH   = (180, 156, 130, 255)
PLAST_DK   = (146, 122, 102, 255)

PLAST_N_HI  = (208, 190, 166, 255)
PLAST_N_MID = (184, 164, 142, 255)
PLAST_N_SH  = (152, 132, 114, 255)

BRK_HI  = (158, 86, 74, 255)
BRK_MID = (122, 62, 56, 255)
BRK_SH  = (88, 44, 44, 255)
BRK_DK  = (54, 28, 34, 255)

WD_HI   = (176, 118, 74, 255)
WD_MID  = (132, 82, 50, 255)
WD_SH   = (88, 52, 36, 255)
WD_DK   = (52, 30, 26, 255)

FLR_HI  = (162, 108, 68, 255)
FLR_MID = (126, 80, 50, 255)
FLR_SH  = (96, 60, 40, 255)
FLR_DK  = (66, 38, 28, 255)

# Daytime & Nighttime Sky Palettes
DAY_TOP  = (86, 174, 242, 255)
DAY_MID  = (138, 212, 255, 255)
DAY_LOW  = (204, 240, 255, 255)
DAY_SUN  = (255, 248, 184, 255)

NGT_TOP  = (28, 22, 58, 255)
NGT_MID  = (54, 38, 92, 255)
NGT_LOW  = (92, 62, 126, 255)
MOON_COL = (255, 246, 206, 255)

WAT_HI   = (146, 234, 255, 255)
WAT_MID  = (68, 172, 226, 255)
WAT_SH   = (38, 108, 166, 255)

Q_HI     = (212, 76, 98, 255)
Q_MID    = (166, 46, 72, 255)
Q_SH     = (114, 28, 52, 255)


def draw_plaster_wall(c, x0, y0, w, h, daytime=True):
    hi = PLAST_HI if daytime else PLAST_N_HI
    mid = PLAST_MID if daytime else PLAST_N_MID
    sh = PLAST_SH if daytime else PLAST_N_SH
    c.rect(x0, y0, w, h, mid)
    c.rect(x0, y0, w, 26, sh)
    c.dither_rect(x0, y0 + 22, w, 12, sh, mid, 0.5)
    c.rect(x0, y0 + 40, w, max(1, h - 82), hi)
    c.dither_rect(x0, y0 + h - 44, w, 14, hi, mid, 0.5)
    # Subtle tasteful exposed stone patches
    for sx, sy, sw, sh_p in [(24, 52, 34, 14), (58, 68, 28, 12), (456, 56, 36, 14), (492, 72, 28, 12), (446, 162, 32, 12)]:
        if x0 <= sx and sx + sw <= x0 + w and y0 <= sy and sy + sh_p <= y0 + h:
            c.rect(sx, sy, sw, sh_p, mid)
            c.hline(sx, sy, sw, sh)
            c.hline(sx, sy + sh_p - 1, sw, hi)


def draw_wood_floor(c, x0, y0, w, h, ph=18, daytime=True):
    c.rect(x0, y0, w, h, FLR_DK)
    row = 0
    for y in range(y0, y0 + h, ph):
        p_h = min(ph - 2, y0 + h - y - 2)
        if p_h <= 0:
            break
        c.rect(x0, y + 2, w, p_h, FLR_MID)
        c.hline(x0, y + 2, w, FLR_HI)
        c.hline(x0, y + 3, w, FLR_HI if daytime else FLR_MID)
        c.hline(x0, y + p_h, w, FLR_SH)
        off = (row * 57) % 104
        for sx in range(x0 + off, x0 + w, 108):
            c.vline(sx, y, min(ph, y0 + h - y), FLR_DK)
            c.vline(sx + 1, y + 2, p_h, FLR_SH)
            if sx + 4 < x0 + w and y + 6 < y0 + h:
                c.rect(sx + 4, y + 6, 2, 2, FLR_DK)
            if sx - 6 >= x0 and y + 6 < y0 + h:
                c.rect(sx - 6, y + 6, 2, 2, FLR_DK)
        # Subtle wood grain streaks
        for gx in range(x0 + ((row * 31) % 40), x0 + w, 74):
            c.hline(gx, y + 7, 22, FLR_SH)
            c.hline(gx + 10, y + 11, 14, FLR_HI)
        row += 1


def draw_bricks(c, x0, y0, w, h, bw=20, bh=10):
    c.rect(x0, y0, w, h, BRK_DK)
    row = 0
    for y in range(y0, y0 + h, bh):
        off = (bw // 2) if (row % 2 == 1) else 0
        for x in range(x0 - off, x0 + w, bw):
            bx0, bx1 = max(x0, x + 2), min(x0 + w, x + bw)
            by0, by1 = y + 2, min(y0 + h, y + bh)
            if bx1 <= bx0 or by1 <= by0:
                continue
            hv = (x * 11 + y * 17) % 7
            tone = BRK_HI if hv == 0 else (BRK_SH if hv == 3 else BRK_MID)
            c.rect(bx0, by0, bx1 - bx0, by1 - by0, tone)
            if by1 - by0 >= 4:
                c.hline(bx0, by0, bx1 - bx0, BRK_HI if tone == BRK_MID else tone)
                c.hline(bx0, by1 - 1, bx1 - bx0, BRK_SH)
        row += 1


def draw_arched_window(c, wx, wy, ww, wh, daytime=True):
    """Hi-Bit Arched Gothic Window — Sunny Blue Morning Sky + Clouds (Day) vs Starry Moon Sky (Night)!"""
    cx = wx + ww // 2
    ar = ww // 2
    # Deep walnut frame
    c.rect(wx - 6, wy + ar - 4, ww + 12, wh - ar + 10, WD_DK)
    c.circle(cx, wy + ar, ar + 6, WD_DK)
    c.rect(wx - 4, wy + ar - 2, ww + 8, wh - ar + 6, WD_MID)
    c.circle(cx, wy + ar, ar + 4, WD_MID)

    sky = PxCanvas(ww, wh)
    if daytime:
        sky.rect(0, 0, ww, wh // 3, DAY_TOP)
        sky.vgrad_dither(0, wh // 3 - 4, ww, 16, DAY_TOP, DAY_MID)
        sky.rect(0, wh // 3 + 10, ww, wh // 3, DAY_MID)
        sky.vgrad_dither(0, (wh * 2) // 3 - 4, ww, 16, DAY_MID, DAY_LOW)
        sky.rect(0, (wh * 2) // 3 + 10, ww, wh, DAY_LOW)
        # Warm glowing morning sun!
        sx, sy = int(ww * 0.70), int(wh * 0.30)
        sky.circle(sx, sy, 13, (255, 250, 210, 95))
        sky.circle(sx, sy, 8.5, DAY_SUN)
        sky.circle(sx - 1, sy - 1, 5.5, "WHT_HI")
        # Soft fluffy sunlit pixel clouds!
        for clx, cly, cr in [(int(ww * 0.28), int(wh * 0.48), 9), (int(ww * 0.40), int(wh * 0.50), 7),
                             (int(ww * 0.68), int(wh * 0.72), 10), (int(ww * 0.54), int(wh * 0.74), 7)]:
            sky.ellipse(clx, cly, cr + 4, cr * 0.65, "WHT_HI")
            sky.ellipse(clx, cly + 2, cr + 2, cr * 0.4, DAY_LOW)
        # Distant sunny green hills at window sill!
        sky.ellipse(int(ww * 0.25), wh + 4, int(ww * 0.45), 18, (112, 168, 92, 255))
        sky.ellipse(int(ww * 0.78), wh + 5, int(ww * 0.45), 15, (86, 144, 78, 255))
    else:
        sky.rect(0, 0, ww, wh // 3, NGT_TOP)
        sky.vgrad_dither(0, wh // 3 - 4, ww, 16, NGT_TOP, NGT_MID)
        sky.rect(0, wh // 3 + 10, ww, wh // 3, NGT_MID)
        sky.vgrad_dither(0, (wh * 2) // 3 - 4, ww, 16, NGT_MID, NGT_LOW)
        sky.rect(0, (wh * 2) // 3 + 10, ww, wh, NGT_LOW)
        # Crescent moon & twinkling stars!
        mx, my = int(ww * 0.68), int(wh * 0.32)
        sky.circle(mx, my, 13, (255, 246, 206, 48))
        sky.circle(mx, my, 9.5, MOON_COL)
        sky.circle(mx + 4.5, my - 2, 8.2, NGT_TOP)
        for sx_p, sy_p, big in [(0.24, 0.32, True), (0.46, 0.24, False), (0.34, 0.56, False),
                                (0.78, 0.60, True), (0.22, 0.74, False), (0.56, 0.78, False)]:
            px_s, py_s = int(ww * sx_p), int(wh * sy_p)
            sky.p(px_s, py_s, MOON_COL)
            if big:
                sky.hline(px_s - 2, py_s, 5, MOON_COL)
                sky.vline(px_s, py_s - 2, 5, MOON_COL)

    # Mask into gothic arch cleanly
    for yy in range(wh):
        for xx in range(ww):
            if yy < ar:
                dx = xx - ar
                dy = yy - ar
                if dx * dx + dy * dy > (ar - 0.5) ** 2:
                    continue
            c.p(wx + xx, wy + yy, sky.get(xx, yy))

    # Crisp mullions & bevelled sill
    c.rect(cx - 2, wy + 2, 4, wh - 2, WD_SH); c.vline(cx - 1, wy + 2, wh - 2, WD_MID)
    c.rect(wx, wy + ar + 2, ww, 4, WD_SH); c.hline(wx, wy + ar + 2, ww, WD_MID)
    c.rect(wx, wy + wh - 24, ww, 4, WD_SH)
    c.rect(wx - 8, wy + wh + 2, ww + 16, 8, WD_HI)
    c.rect(wx - 8, wy + wh + 7, ww + 16, 3, WD_SH)
    c.hline(wx - 8, wy + wh + 10, ww + 16, "INK")


def gen_v4_hub_bg(daytime=True):
    """
    640x360 Hi-Bit Pure Pixel Kaela Workshop Hub (Daytime Sunlit & Nighttime Twilight variants!).
    Layout (640px wide = 2x virtual 320px):
      - Bed (x=18..140) beneath Arched Gothic Window (x=36..120, y=42..150)
      - Capstock Coat-Stand Spot (x=152..204) right beside Bed & Door!
      - Arched Oak Workshop Front Door Frame (x=214..284, y=126..258) — animated Door prop draws over!
      - Library Bookshelf + Crisp "EXPLODE SOON" Retro Monitor + Pemaloe Stool (x=298..362)
      - Sword Trophy Rack + Gold Ingots + Hourglass Shelf (x=372..468)
      - Water Quench Barrel (x=414..456) & Horned Steel Anvil (x=468..528)
      - Brick Scorching Forge Chimney & Hearth (x=534..640)
    """
    c = PxCanvas(640, 360, PLAST_MID if daytime else PLAST_N_MID)

    # 1. Warm Cream-Sandstone Plaster Wall + Wainscoting
    draw_plaster_wall(c, 0, 28, 640, 228, daytime=daytime)
    c.rect(0, 204, 640, 52, WD_SH)
    for px in range(0, 640, 28):
        c.rect(px + 2, 210, 24, 44, WD_MID)
        c.vline(px + 4, 210, 44, WD_HI)
        c.vline(px + 24, 210, 44, WD_DK)
    c.rect(0, 200, 640, 8, WD_HI)
    c.hline(0, 200, 640, "INK"); c.hline(0, 207, 640, WD_SH)

    # Exposed timber ceiling rafters & vertical structural beams
    c.rect(0, 0, 640, 30, WD_DK)
    c.rect(0, 22, 640, 8, WD_SH)
    c.hline(0, 22, 640, WD_MID)
    c.hline(0, 30, 640, "INK")
    for bx in (4, 198, 364, 524, 626):
        c.rect(bx, 24, 14, 232, WD_DK)
        c.rect(bx + 2, 24, 9, 232, WD_SH)
        c.vline(bx + 4, 24, 232, WD_MID)

    # 2. Arched Window above Bed (Sunlit Morning vs Starry Twilight!)
    draw_arched_window(c, 36, 42, 84, 108, daytime=daytime)

    # 3. Recessed Stone Archway Frame for Workshop Front Door (x=212..286, y=124..258)
    c.rect(208, 158, 82, 100, WD_DK)
    c.circle(249, 158, 41, WD_DK)
    c.rect(212, 158, 74, 100, WD_SH)
    c.circle(249, 158, 37, WD_SH)

    # 4. Cozy Library Bookshelf + "EXPLODE SOON" Retro Monitor (x=298..360, y=58..198)
    c.rect(298, 58, 62, 140, WD_DK)
    c.rect(302, 62, 54, 132, WD_SH)
    bcols = ["RED_MID", "GOLD_MID", "GAL_SH", Q_MID, BRK_HI, "STL_MID", "TURQ_SH"]
    for sy in (90, 122, 154):
        c.rect(302, sy, 54, 5, WD_MID)
        c.hline(302, sy, 54, WD_HI)
        for bi, bx_o in enumerate(range(305, 352, 7)):
            bh = 16 + ((bi * 5 + sy) % 9)
            c.rect(bx_o, sy - bh, 5, bh, bcols[(bi + sy) % len(bcols)])
            c.vline(bx_o, sy - bh, bh, "WHT_MID" if bi % 4 == 0 else bcols[(bi + sy) % len(bcols)])
            c.hline(bx_o, sy - bh + 4, 5, "GOLD_HI")
    # Crisp Retro CRT Monitor on bottom shelf ("EXPLODE SOON" Ref #1 Easter Egg + Commission Terminal!)
    c.rect(305, 160, 48, 32, WD_MID)
    c.rect_outline(305, 160, 48, 32, WD_DK)
    c.rect(309, 164, 40, 24, "BLK_DARK")
    c.rect(311, 166, 36, 20, (24, 38, 34, 255) if daytime else (26, 22, 38, 255))
    # Tiny glowing pixel scanlines / sword icon on monitor screen!
    c.hline(314, 171, 24, "GOLD_HI" if daytime else "FIRE_Y")
    c.hline(314, 175, 18, "TURQ_HI" if daytime else "RED_HI")
    c.hline(314, 179, 28, "WHT_MID")
    c.rect(344, 184, 3, 3, "RED_HI")  # glowing red CRT power LED!

    # 5. Warm Wood Plank Floor (y=256..360)
    draw_wood_floor(c, 0, 256, 640, 104, ph=18, daytime=daytime)
    c.hline(0, 256, 640, "INK")

    # Cozy Crimson-Gold Woven Rug under Bed & Capstock
    c.rect(18, 294, 178, 36, Q_SH)
    c.rect(24, 298, 166, 28, Q_MID)
    c.hline(24, 302, 166, "GOLD_MID"); c.hline(24, 320, 166, "GOLD_MID")
    c.hline(26, 303, 162, "GOLD_HI")

    # 6. Cozy Bed on Left (x=18..144, y=194..294)
    c.rect(18, 190, 14, 102, WD_MID); c.rect(20, 192, 6, 98, WD_HI)
    c.rect(134, 232, 12, 60, WD_MID); c.rect(136, 234, 4, 56, WD_HI)
    c.rect(30, 246, 106, 28, WD_SH)
    c.rect(32, 226, 102, 24, "WHT_SH")
    c.rect(34, 224, 98, 12, "WHT_HI")
    c.ellipse(52, 226, 17, 9, "WHT_HI"); c.ellipse(52, 230, 14, 5, "WHT_MID")
    c.rect(64, 226, 72, 42, Q_MID)
    c.rect(64, 226, 72, 8, Q_HI)
    c.rect(64, 260, 72, 8, Q_SH)
    c.rect(60, 226, 8, 40, "WHT_HI")
    c.hline(18, 292, 128, "INK")

    # 7. Wooden Stool for Pemaloe Penguin (x=304..346, y=250..284)
    c.rect(304, 250, 42, 8, WD_HI); c.hline(304, 257, 42, WD_SH)
    c.rect(308, 258, 6, 26, WD_SH); c.rect(336, 258, 6, 26, WD_SH)
    c.hline(308, 272, 34, WD_MID)

    # 8. Trophy Sword Rack + Top Shelf (Gold Ingots & Ref #1 Hourglass!) (x=384..510, y=68..184)
    c.rect(384, 72, 126, 8, WD_MID); c.hline(384, 72, 126, WD_HI)
    for ix in (394, 424):
        c.poly([(ix, 72), (ix + 22, 72), (ix + 18, 61), (ix + 4, 61)], "GOLD_MID")
        c.hline(ix + 4, 61, 14, "GOLD_HI"); c.hline(ix + 5, 62, 12, "GOLD_SPEC")
    # Detailed Hourglass (Ref #1!)
    c.rect(470, 50, 20, 4, WD_MID); c.rect(470, 68, 20, 4, WD_MID)
    c.vline(472, 54, 14, WD_SH); c.vline(488, 54, 14, WD_SH)
    c.poly([(475, 54), (485, 54), (480, 61)], "GOLD_HI")
    c.poly([(475, 68), (485, 68), (480, 61)], "GOLD_MID")

    # Horizontal 4-Sword Trophy Rack Board!
    c.rect(384, 102, 126, 76, WD_DK)
    c.rect(388, 106, 118, 68, WD_SH)
    for ry in (118, 134, 150, 166):
        c.rect(402, ry, 8, 4, WD_HI)
        c.rect(482, ry, 8, 4, WD_HI)

    # 9. Oak Water Quench Barrel (x=408..456) & Hub Horned Anvil (x=468..532)
    c.rect(408, 226, 48, 58, WD_MID)
    c.rect(408, 226, 12, 58, WD_HI); c.rect(444, 226, 12, 58, WD_SH)
    for hy in (240, 268):
        c.rect(406, hy, 52, 6, "STL_SH"); c.hline(406, hy, 52, "STL_HI")
        for rx in (414, 432, 450):
            c.rect(rx, hy + 2, 2, 2, "STL_SPEC")
    c.ellipse(432, 226, 22, 6, WAT_MID); c.ellipse(432, 224, 16, 4, WAT_HI)
    c.hline(408, 284, 48, "INK")

    # Hub Horned Anvil on banded stump
    c.rect(480, 250, 36, 36, WD_MID); c.rect(480, 250, 10, 36, WD_HI)
    c.rect(478, 262, 40, 4, "STL_SH"); c.rect(478, 276, 40, 4, "STL_SH")
    c.poly([(460, 236), (484, 232), (524, 232), (520, 244), (480, 244)], "STL_MID")
    c.hline(468, 232, 55, "STL_HI"); c.hline(484, 232, 38, "STL_SPEC")
    c.rect(486, 244, 24, 10, "STL_SH")
    c.hline(476, 286, 44, "INK")

    # 10. Brick Scorching Forge Chimney & Hearth on Right (x=536..640)
    draw_bricks(c, 542, 26, 98, 100, bw=22, bh=12)
    c.rect(528, 120, 112, 12, "STL_MID"); c.hline(528, 120, 112, "STL_HI")
    draw_bricks(c, 534, 132, 106, 156, bw=20, bh=12)
    # Recessed black fire hearth arch!
    c.rect(548, 156, 82, 72, "BLK_DARK")
    c.ellipse(589, 158, 41, 18, "BLK_DARK")
    # Glowing coal bed inside hearth
    c.rect(552, 214, 74, 14, "FIRE_D")
    for cx_c in range(556, 622, 8):
        c.ellipse(cx_c, 220, 5, 3, "FIRE_R" if daytime else "FIRE_O")

    # 11. Atmospheric Lighting Pass!
    if daytime:
        # Soft diagonal warm golden morning sunbeams streaming from the arched window!
        c.poly([(42, 150), (120, 150), (260, 326), (146, 326)], (255, 246, 198, 28))
        c.poly([(58, 150), (104, 150), (222, 312), (168, 312)], (255, 250, 220, 22))
    else:
        # Cool moonlight wash near window + warm golden hearth glow near right forge!
        c.poly([(42, 150), (120, 150), (210, 290), (110, 290)], (146, 168, 255, 18))
        c.circle(578, 200, 96, (255, 142, 54, 24))
        c.circle(578, 200, 56, (255, 178, 72, 24))

    return c


def draw_workshop_door_v4():
    """
    76x140 Arched Oak Workshop Front Door (3 frames!):
      Frame 0: DAYTIME UNLOCKED — warm oak door with bright morning sunlight peeking around sill + gleaming brass handle!
      Frame 1: DAYTIME OPENING  — door swung ajar revealing bright sunny blue sky & green hills outside!
      Frame 2: NIGHTTIME LOCKED — dim evening oak door barred with heavy dark iron crossbar & gleaming gold padlock!
    """
    frames = []
    for mode in (0, 1, 2):
        c = PxCanvas(76, 140)
        cx, ar = 38, 34

        def mask_arch(src):
            out = PxCanvas(76, 140)
            for y in range(4, 138):
                for x in range(4, 72):
                    if y < 4 + ar:
                        dx = x - cx
                        dy = y - (4 + ar)
                        if dx * dx + dy * dy > ar * ar:
                            continue
                    out.p(x, y, src.get(x, y))
            return out

        inner = PxCanvas(76, 140)
        if mode == 1:
            # Swung open: bright sunny morning sky + hills outside!
            inner.rect(0, 0, 76, 140, DAY_MID)
            inner.rect(0, 0, 76, 56, DAY_TOP)
            inner.circle(54, 42, 9, DAY_SUN)
            inner.ellipse(46, 128, 38, 28, (112, 172, 92, 255))
            # Partially opened oak door leaf angled on left!
            inner.poly([(4, 6), (26, 14), (26, 134), (4, 138)], WD_MID)
            inner.vline(24, 14, 120, WD_HI)
        else:
            # Closed heavy arched oak planks!
            base_c = WD_MID if mode == 0 else WD_SH
            hi_c = WD_HI if mode == 0 else WD_MID
            inner.rect(0, 0, 76, 140, base_c)
            for px in range(4, 72, 13):
                inner.vline(px, 0, 140, WD_DK)
                inner.vline(px + 2, 0, 140, hi_c)
            # Decorative gothic oak cross-bracing & wrought-iron hinges!
            inner.rect(0, 44, 76, 8, WD_SH)
            inner.rect(0, 108, 76, 8, WD_SH)
            for hy in (46, 110):
                inner.rect(4, hy, 22, 4, "STL_DARK")
                inner.hline(4, hy, 20, "STL_MID")
                inner.rect(12, hy + 1, 2, 2, "STL_HI")
            # Tiny arched peep-window near top showing Daylight vs Starry Night!
            inner.ellipse(cx, 32, 11, 11, WD_DK)
            inner.ellipse(cx, 32, 8.5, 8.5, DAY_MID if mode == 0 else NGT_TOP)
            if mode == 0:
                inner.circle(cx + 3, 30, 3, DAY_SUN)
                # Warm golden sunlit crack under door & gleaming brass handle!
                inner.rect(4, 133, 68, 5, (255, 248, 190, 210))
                inner.circle(58, 80, 4.5, "GOLD_MID"); inner.circle(57, 79, 2.5, "GOLD_HI")
            else:
                inner.p(cx - 2, 29, MOON_COL); inner.p(cx + 3, 33, MOON_COL)
                # Heavy iron locking crossbar & shiny gold PADLOCK!
                inner.rect(4, 74, 68, 9, "STL_DARK")
                inner.hline(4, 75, 68, "STL_SH")
                # Padlock shackle & body right at center!
                inner.ellipse(cx, 74, 7, 7, "STL_HI")
                inner.ellipse(cx, 74, 4, 4, WD_SH)
                inner.rect(cx - 9, 77, 18, 16, "GOLD_MID")
                inner.rect(cx - 7, 79, 14, 12, "GOLD_HI")
                inner.circle(cx, 84, 2.2, "INK")
                inner.vline(cx, 85, 4, "INK")

        c = mask_arch(inner)
        c.add_selective_outline("INK", hue_aware=False)
        frames.append(c)
    return frames


def draw_capstock_v4():
    """64x128 Hi-Bit Wooden Capstock (Coat Stand): Frame 0 = Coat Hanging ON, Frame 1 = Empty Pegs!"""
    frames = []
    for has_coat in (True, False):
        c = PxCanvas(64, 128)
        cx = 32
        # Tripod walnut base + turned upright pole!
        c.poly([(cx - 18, 122), (cx + 18, 122), (cx + 10, 112), (cx - 10, 112)], WD_SH)
        c.hline(cx - 16, 120, 32, WD_MID)
        c.rect(cx - 4, 22, 8, 94, WD_MID)
        c.vline(cx - 3, 22, 94, WD_HI)
        c.vline(cx + 3, 22, 94, WD_DK)
        # Decorative brass finial knob at top!
        c.circle(cx, 16, 6, "GOLD_MID"); c.circle(cx - 1.5, 14.5, 3, "GOLD_HI")
        # Curved brass/oak coat pegs
        for sx in (-1, 1):
            c.line(cx + sx * 3, 30, cx + sx * 16, 22, WD_MID, width=4)
            c.circle(cx + sx * 16, 22, 3, "GOLD_HI")
            c.line(cx + sx * 3, 44, cx + sx * 12, 38, WD_SH, width=3)

        if has_coat:
            # Kaela's long black red-lined coat draped neatly over the Capstock!
            c.poly([(cx - 16, 26), (cx + 16, 26), (cx + 22, 108), (cx - 22, 108)], "BLK_MID")
            c.line(cx - 14, 28, cx - 20, 106, "BLK_HI", width=3)
            c.line(cx + 14, 28, cx + 20, 106, "BLK_DARK", width=3)
            # Vivid crimson inner coat lining peek down center!
            c.poly([(cx - 7, 28), (cx + 7, 28), (cx + 10, 106), (cx - 10, 106)], "RED_MID")
            c.vline(cx - 4, 30, 74, "RED_HI")
            # Wrapped black-gold scarf & gold buttons!
            c.ellipse(cx, 26, 12, 5, "BLK_SH")
            c.vline(cx + 4, 22, 8, "GOLD_HI")
            for by in (44, 62, 80, 96):
                c.circle(cx - 11, by, 1.8, "GOLD_HI")

        c.add_selective_outline(hue_aware=False)
        frames.append(c)
    return frames


def gen_v4_forge_bg():
    """640x360 Hi-Bit Zoomed Forge Stage Background (bright warm plaster, moon window, brick hearth, oak water barrel)!"""
    c = PxCanvas(640, 360, PLAST_N_MID)

    draw_plaster_wall(c, 0, 28, 640, 252, daytime=False)
    # Ceiling timber & structural vertical beams
    c.rect(0, 0, 640, 28, WD_DK)
    c.rect(0, 20, 640, 8, WD_SH); c.hline(0, 28, 640, "INK")
    for bx in (196, 446):
        c.rect(bx, 24, 14, 256, WD_DK)
        c.rect(bx + 2, 24, 8, 256, WD_SH)
        c.vline(bx + 4, 24, 256, WD_MID)
    # Horizontal wainscoting shelf rail behind Kaela
    c.rect(180, 134, 280, 8, WD_SH); c.hline(180, 134, 280, WD_MID)
    c.rect(180, 214, 280, 8, WD_SH); c.hline(180, 214, 280, WD_MID)

    # Central Arched Starry Moon Window behind Kaela!
    draw_arched_window(c, 264, 36, 112, 106, daytime=False)

    # Warm Wood Floor (y=272..360)
    draw_wood_floor(c, 0, 272, 640, 88, ph=18, daytime=False)
    c.hline(0, 272, 640, "INK")

    # Left Brick Scorching Furnace (x=0..176, y=28..360)
    draw_bricks(c, 0, 28, 174, 332, bw=26, bh=14)
    c.rect(0, 118, 184, 14, "STL_MID"); c.hline(0, 118, 184, "STL_HI")
    c.rect(0, 250, 184, 14, "STL_MID"); c.hline(0, 250, 184, "STL_HI")
    # Recessed black arched hearth opening!
    c.rect(20, 160, 138, 90, "BLK_DARK")
    c.ellipse(89, 164, 69, 26, "BLK_DARK")
    # Glowing coal bed
    c.rect(26, 232, 126, 18, "FIRE_D")
    for cx_c in range(32, 146, 12):
        c.ellipse(cx_c, 240, 8, 5, "FIRE_O")

    # Right Upper Shelf: Gold Ingots, Hourglass, Blueprint Frame!
    c.rect(480, 92, 148, 8, WD_MID); c.hline(480, 92, 148, WD_HI)
    for ix in (494, 526):
        c.poly([(ix, 92), (ix + 24, 92), (ix + 20, 80), (ix + 4, 80)], "GOLD_MID")
        c.hline(ix + 4, 80, 16, "GOLD_HI")
    # Hourglass
    c.rect(570, 68, 22, 4, WD_MID); c.rect(570, 88, 22, 4, WD_MID)
    c.poly([(574, 72), (588, 72), (581, 80)], "GOLD_HI")
    c.poly([(574, 88), (588, 88), (581, 80)], "GOLD_MID")
    # Blueprint frame on wall
    c.rect(492, 114, 58, 44, (44, 84, 126, 255))
    c.rect_outline(492, 114, 58, 44, WD_DK)
    c.line(504, 146, 538, 124, "WHT_HI", width=2)
    c.line(510, 130, 524, 144, "WHT_MID", width=2)

    # Right Oak Water Quench Barrel (x=472..616, y=206..340)
    c.rect(476, 222, 136, 116, WD_MID)
    for px in range(476, 612, 17):
        c.vline(px, 222, 116, WD_DK)
        c.vline(px + 2, 222, 116, WD_HI if px < 530 else WD_MID)
    c.rect(584, 222, 28, 116, WD_SH)
    for hy in (250, 304):
        c.rect(472, hy, 144, 10, "STL_SH"); c.hline(472, hy, 144, "STL_HI")
        for rx in range(486, 608, 24):
            c.circle(rx, hy + 5, 2.0, "STL_SPEC")
    # Shimmering open water surface!
    c.ellipse(544, 222, 68, 18, WD_DK)
    c.ellipse(544, 222, 62, 14, WAT_SH)
    c.ellipse(544, 220, 54, 11, WAT_MID)
    c.ellipse(538, 218, 36, 6, WAT_HI)
    c.hline(522, 216, 26, "WHT_HI")

    # Warm hearth glow spill on left wall/floor
    c.circle(110, 220, 120, (255, 136, 46, 26))
    return c


def draw_anvil_v4():
    """256x128 Hi-Bit Foreground Horned Anvil on Banded Oak Stump (2f: Normal + Hit Flash!)."""
    frames = []
    for flash in (False, True):
        c = PxCanvas(256, 128)
        # Heavy oak stump (x=72..184, y=72..126)
        c.rect(72, 72, 112, 54, WD_MID)
        c.rect(72, 72, 26, 54, WD_HI)
        c.rect(152, 72, 32, 54, WD_SH)
        for gx in (84, 100, 118, 136, 158, 172):
            c.vline(gx, 74, 50, WD_SH if gx < 150 else WD_DK)
        for by in (84, 110):
            c.rect(70, by, 116, 7, "STL_SH"); c.hline(70, by, 116, "STL_HI")
            for rx in (80, 108, 140, 168):
                c.circle(rx, by + 3, 1.8, "STL_SPEC")

        s_sp = "FIRE_W" if flash else "STL_SPEC"
        s_hi = "FIRE_Y" if flash else "STL_HI"
        s_md = "FIRE_O" if flash else "STL_MID"
        s_sh = "STL_HI" if flash else "STL_SH"
        s_dk = "STL_MID" if flash else "STL_DARK"

        # Anvil base feet & sculpted waist
        c.poly([(68, 74), (188, 74), (172, 62), (84, 62)], s_dk)
        c.poly([(88, 64), (168, 64), (160, 44), (96, 44)], s_sh)
        c.rect(100, 46, 24, 16, s_md)
        # Main block + left tapered horn + right heel with hardy hole!
        c.rect(68, 28, 124, 20, s_md)
        c.poly([(16, 34), (70, 28), (70, 46), (36, 44)], s_md)
        c.poly([(18, 34), (70, 28), (70, 34), (32, 36)], s_hi)
        c.poly([(192, 28), (232, 28), (224, 44), (192, 46)], s_sh)
        c.rect(192, 28, 36, 6, s_hi)
        # Bright polished top face (y=28..34)
        c.rect(68, 28, 128, 6, s_hi)
        c.hline(72, 28, 120, s_sp)
        c.hline(72, 29, 118, s_sp)
        c.rect(202, 30, 8, 4, "INK")  # hardy hole!
        c.hline(68, 46, 124, s_dk)
        c.add_selective_outline(hue_aware=False)
        frames.append(c)
    return frames


def draw_furnace_fire_v4():
    """128x96 Animated Pixel Fire (12f: 0..3 low smolder, 4..7 lively mid, 8..11 roaring blaze!)."""
    frames = []
    for level in range(3):
        for f in range(4):
            c = PxCanvas(128, 96)
            base_h = 26 + level * 18
            glow_r = 34 + level * 16
            c.circle(64, 72, glow_r, (255, 145, 42, 40 + level * 18))
            for idx, tx in enumerate((26, 46, 64, 82, 102)):
                sw = math.sin(f * math.pi * 0.5 + idx * 1.4) * (4 + level * 2)
                h = base_h + ((idx * 11 + f * 7) % 14) + (10 if idx == 2 else 0)
                w = 13 + level * 3
                c.poly([(tx - w, 86), (tx + w, 86), (tx + sw, 86 - h)], "FIRE_R")
                c.poly([(tx - w * 0.72, 86), (tx + w * 0.72, 86), (tx + sw * 0.8, 86 - h * 0.78)], "FIRE_O")
                c.poly([(tx - w * 0.44, 86), (tx + w * 0.44, 86), (tx + sw * 0.5, 86 - h * 0.52)], "FIRE_Y")
                if level >= 1:
                    c.poly([(tx - w * 0.22, 86), (tx + w * 0.22, 86), (tx + sw * 0.3, 86 - h * 0.28)], "FIRE_W")
            # Rising sparks
            for s in range(3 + level * 2):
                sx = 28 + ((s * 23 + f * 17) % 72)
                sy = 78 - ((s * 17 + f * 13) % (base_h + 14))
                c.rect(sx, sy, 2, 2, "FIRE_W" if s % 2 == 0 else "FIRE_Y")
            frames.append(c)
    return frames


def draw_bellows_v4():
    """96x72 Leather & Brass Forge Bellows (4f)."""
    frames = []
    spreads = [18, 28, 10, 14]
    for idx, sp in enumerate(spreads):
        c = PxCanvas(96, 72)
        cy = 38
        # Nozzle pointing left into furnace
        c.poly([(6, cy - 4), (28, cy - 7), (28, cy + 7), (6, cy + 4)], "STL_MID")
        c.hline(8, cy - 4, 20, "STL_HI")
        # Accordion leather folds
        c.poly([(28, cy - 7), (74, cy - sp), (74, cy + sp), (28, cy + 7)], "LTH_SH")
        for gx in range(36, 70, 9):
            t = (gx - 28) / 46.0
            hh = 7 + (sp - 7) * t
            c.line(gx, cy - hh, gx, cy + hh, "LTH_DARK", width=2)
        # Upper & lower carved oak paddles + red handles
        c.line(26, cy - 8, 88, cy - sp - 4, WD_MID, width=7)
        c.line(26, cy - 9, 86, cy - sp - 5, WD_HI, width=2)
        c.line(26, cy + 8, 88, cy + sp + 4, WD_MID, width=7)
        c.circle(88, cy - sp - 4, 4.5, "RED_MID")
        c.circle(88, cy + sp + 4, 4.5, "RED_MID")
        if idx == 2:
            # Air puff!
            c.circle(6, cy, 5, "WHT_HI")
        c.add_selective_outline(hue_aware=False)
        frames.append(c)
    return frames


def draw_quench_fx_v4():
    """144x144 Water Splash & Billowing Steam Plume (8f)."""
    frames = []
    for f in range(8):
        c = PxCanvas(144, 144)
        t = f / 7.0
        # Water splash droplets (frames 0..3)
        if f < 4:
            for i in range(9):
                ang = -math.pi * (0.15 + 0.70 * (i / 8.0))
                dist = 16 + f * 15 + (i % 3) * 6
                dx = 72 + math.cos(ang) * dist
                dy = 114 + math.sin(ang) * dist + f * f * 2.5
                c.circle(dx, dy, 4.5 - f * 0.7, WAT_HI if i % 2 == 0 else WAT_MID)
        # Billowing hi-bit pixel steam clouds rising!
        for k in range(7):
            rad = (10 + k * 2.5) * (0.6 + t * 0.9) * (1.0 - max(0.0, t - 0.55) * 1.1)
            if rad <= 2:
                continue
            sx = 72 + math.sin(k * 1.7 + f * 0.5) * (14 + t * 24)
            sy = 112 - t * 68 - k * 7
            c.circle(sx, sy, rad + 2, "WHT_SH")
            c.circle(sx - 2, sy - 2, rad, "WHT_HI")
        frames.append(c)
    return frames


def draw_swords_v4():
    """
    96x48 Swords Sheet (20 frames = 4 Swords x 5 Forging Stages):
      0: Iron Shortsword      (Steel Silver + Blue Gem Pommel)
      1: Crimson Katana       (Curved Crimson-Edge Blade + Gold Tsuba)
      2: Obsidian Greatsword  (Broad Violet-Obsidian Blade + Gold Runes)
      3: Kovalskia Masterwork (Gleaming Starlight Gold-Cyan Legendary Blade!)
    Stages: 0=Raw Ingot, 1=Glowing Molten Blank, 2=Rough Hammered Blade, 3=Tempered Blade, 4=Finished Masterwork!
    """
    palettes = [
        ("STL_HI",  "STL_SPEC", "STL_SH",  "GOLD_MID", "GAL_HI"),   # Iron Shortsword
        ("RED_HI",  "STL_SPEC", "RED_SH",  "GOLD_HI",  "RED_MID"),  # Crimson Katana
        ("OBS_HI",  "WHT_HI",   "OBS_SH",  "GOLD_HI",  "OBS_MID"),  # Obsidian Greatsword
        ("DIA_HI",  "FIRE_W",   "GOLD_MID","GOLD_HI",  "DIA_SPEC"), # Kovalskia Masterwork
    ]
    frames = []
    for sid, (b_mid, b_hi, b_sh, guard, gem) in enumerate(palettes):
        for st in range(5):
            c = PxCanvas(96, 48)
            cy = 24
            if st == 0:
                # Raw ore ingot bar!
                c.poly([(24, cy + 8), (72, cy + 8), (66, cy - 8), (30, cy - 8)], b_sh)
                c.poly([(28, cy + 4), (68, cy + 4), (64, cy - 8), (32, cy - 8)], b_mid)
                c.hline(32, cy - 7, 32, b_hi)
            elif st == 1:
                # White-orange glowing molten ingot blank!
                c.poly([(16, cy + 7), (78, cy + 7), (74, cy - 7), (20, cy - 7)], "FIRE_R")
                c.poly([(20, cy + 5), (74, cy + 5), (71, cy - 5), (23, cy - 5)], "FIRE_O")
                c.rect(24, cy - 2, 46, 5, "FIRE_Y")
                c.hline(26, cy, 42, "FIRE_W")
            else:
                # Forged Sword Shape! (Stage 2 hot orange-tinted, Stage 3 tempered steel, Stage 4 gleaming masterwork!)
                m_c = "FIRE_O" if st == 2 else b_mid
                h_c = "FIRE_W" if st == 2 else b_hi
                s_c = "FIRE_R" if st == 2 else b_sh

                # Handle & Pommel (left side x=10..28)
                c.rect(10, cy - 3, 18, 6, "LTH_SH" if sid != 1 else "RED_SH")
                c.hline(12, cy - 2, 14, "LTH_HI" if sid != 1 else "RED_HI")
                c.circle(10, cy, 4.5, guard); c.circle(10, cy, 2.2, gem)
                # Crossguard
                if sid == 1:  # Katana circular tsuba!
                    c.rect(26, cy - 9, 5, 18, guard)
                elif sid == 2:  # Broad Greatsword winged guard!
                    c.poly([(24, cy - 13), (32, cy - 10), (32, cy + 10), (24, cy + 13)], guard)
                else:
                    c.rect(26, cy - 11, 6, 22, guard)
                c.vline(28, cy - 9, 18, "GOLD_SPEC")

                # Blade profile unique per sword type!
                if sid == 0:  # Iron Shortsword
                    c.poly([(32, cy - 5), (72, cy - 4), (84, cy), (72, cy + 4), (32, cy + 5)], m_c)
                    c.hline(32, cy - 3, 44, h_c); c.hline(32, cy + 3, 40, s_c)
                elif sid == 1:  # Curved Crimson Katana!
                    c.poly([(31, cy - 3), (62, cy - 5), (86, cy - 8), (82, cy - 1), (60, cy + 2), (31, cy + 3)], m_c)
                    c.quad_bezier((32, cy - 2), (62, cy - 4), (84, cy - 7), h_c, r0=1.2, r1=0.9)
                    c.quad_bezier((32, cy + 2), (60, cy + 1), (81, cy - 1), s_c, r0=1.0, r1=0.8)
                elif sid == 2:  # Heavy Obsidian Greatsword!
                    c.poly([(32, cy - 8), (74, cy - 7), (88, cy), (74, cy + 7), (32, cy + 8)], m_c)
                    c.hline(34, cy - 5, 44, h_c); c.hline(34, cy + 5, 44, s_c)
                    # Glowing rune strip down center fuller!
                    c.hline(36, cy, 38, "GOLD_HI" if st >= 3 else "FIRE_Y")
                else:  # Kovalskia Masterwork Legendary Starlight Blade!
                    c.poly([(32, cy - 7), (76, cy - 6), (90, cy), (76, cy + 6), (32, cy + 7)], m_c)
                    c.poly([(32, cy - 7), (76, cy - 6), (88, cy), (32, cy)], h_c)
                    c.hline(36, cy, 42, "GOLD_HI")
                if st == 4:
                    # Masterwork specular glint stars!
                    for gx, gy in ((52, cy - 4), (74, cy - 2)):
                        c.hline(gx - 3, gy, 7, "FIRE_W"); c.vline(gx, gy - 3, 7, "FIRE_W")

            c.add_selective_outline(hue_aware=False)
            frames.append(c)
    return frames


# =============================================================================
# MINECRAFT-INSPIRED 2D FLAT CAVE MINING ASSETS (32x32 BLOCKS, CRACKS, TORCH, ORES!)
# =============================================================================

def _make_minecraft_block(base, hi, sh, dk, seed=1, specks=None, brick=False, spiral=False):
    """Generates a crisp 32x32 Minecraft-style pixel block (16x16 texture rendered at exact 2x pixel crispness!)."""
    c = PxCanvas(32, 32, base)
    # 16x16 logical pixel grid (each texel = 2x2 crisp pixels for authentic Minecraft block feel!)
    for gy in range(16):
        for gx in range(16):
            h = ((gx * 37 + gy * 73 + seed * 19) ^ (gx * 13 - gy * 29 + seed * 7)) & 255
            if brick:
                is_mortar = (gy in (0, 8)) or (gy < 8 and gx == 0) or (gy >= 8 and gx == 8)
                col_t = dk if is_mortar else (hi if (gy in (1, 9) or h % 7 == 0) else (sh if h % 3 == 0 else base))
            elif spiral:
                # Classic Minecraft Ancient Debris spiral layers!
                ring = max(abs(gx - 7.5), abs(gy - 7.5))
                if ring > 6.5:
                    col_t = dk
                elif ring > 4.8:
                    col_t = hi if (gx + gy) % 3 != 0 else base
                elif ring > 2.8:
                    col_t = sh if (gx + gy) % 2 == 0 else dk
                else:
                    col_t = hi if h % 3 != 0 else base
            else:
                # Authentic Minecraft horizontal stone strata / bevelled pixel clusters!
                edge = (gx == 0 or gy == 0)
                bot_e = (gx == 15 or gy == 15)
                if edge:
                    col_t = hi if h % 3 != 0 else base
                elif bot_e:
                    col_t = dk if h % 2 == 0 else sh
                elif h % 9 == 0:
                    col_t = hi
                elif h % 4 == 0:
                    col_t = sh
                elif h % 11 == 0:
                    col_t = dk
                else:
                    col_t = base
            c.rect(gx * 2, gy * 2, 2, 2, col_t)

    # Optional Minecraft Ore Flecks (2-tone embedded crystal/metal nuggets!)
    if specks:
        sp_hi, sp_mid, sp_sh, coords = specks
        for (ox, oy, ow, oh) in coords:
            c.rect(ox * 2, oy * 2, ow * 2, oh * 2, sp_mid)
            c.rect(ox * 2, oy * 2, max(2, (ow - 1) * 2), 2, sp_hi)
            c.rect(ox * 2, (oy + oh - 1) * 2, ow * 2, 2, sp_sh)

    # Crisp subtle 1px border so stacked blocks read unmistakably as Minecraft blocks!
    c.rect_outline(0, 0, 32, 32, dk)
    return c


def draw_cave_tiles_v4():
    """24 crisp 32x32 Minecraft-style cave blocks across all 4 Sword Request Biomes!"""
    S_HI, S_MID, S_SH, S_DK = (146, 150, 164, 255), (112, 116, 130, 255), (84, 88, 102, 255), (56, 58, 72, 255)
    D_HI, D_MID, D_SH, D_DK = (150, 118, 100, 255), (116, 86, 74, 255), (86, 62, 54, 255), (56, 38, 36, 255)
    B_HI, B_MID, B_SH, B_DK = (96, 92, 110, 255), (68, 64, 80, 255), (46, 44, 58, 255), (28, 26, 38, 255)
    DS_HI, DS_MID, DS_SH, DS_DK = (104, 112, 138, 255), (72, 78, 102, 255), (48, 52, 74, 255), (30, 32, 48, 255)

    ore_std = [(2, 2, 3, 2), (9, 3, 4, 2), (4, 7, 3, 3), (11, 8, 3, 3), (3, 12, 4, 2), (9, 12, 3, 2)]
    ore_dense = [(1, 2, 4, 3), (7, 1, 5, 3), (3, 6, 5, 3), (10, 6, 4, 4), (2, 10, 4, 4), (8, 11, 5, 3)]

    tiles = [
        # --- BIOME 0: IRON CAVERN (Iron Shortsword) ---
        _make_minecraft_block(S_MID, S_HI, S_SH, S_DK, seed=1),                                                        # 0 Stone
        _make_minecraft_block((66, 68, 82, 255), (82, 86, 102, 255), (52, 54, 68, 255), (36, 38, 50, 255), seed=2, brick=True), # 1 Back Wall
        _make_minecraft_block(S_MID, S_HI, S_SH, S_DK, seed=3, specks=((82, 80, 96, 255), (44, 42, 54, 255), (22, 20, 30, 255), ore_std)),  # 2 Coal Ore
        _make_minecraft_block(S_MID, S_HI, S_SH, S_DK, seed=4, specks=((244, 214, 186, 255), (208, 158, 124, 255), (144, 96, 72, 255), ore_std)), # 3 Iron Ore
        _make_minecraft_block(S_SH,  S_MID, S_DK, (42, 44, 58, 255), seed=5, specks=((255, 248, 232, 255), (228, 184, 146, 255), (156, 110, 82, 255), ore_dense)), # 4 Rich Iron Vein!

        # --- BIOME 1: CRIMSON DRIPSTONE CAVE (Crimson Katana) ---
        _make_minecraft_block(D_MID, D_HI, D_SH, D_DK, seed=11),                                                       # 5 Dripstone
        _make_minecraft_block((68, 48, 46, 255), (86, 62, 58, 255), (52, 36, 36, 255), (36, 24, 26, 255), seed=12, brick=True), # 6 Back Wall
        _make_minecraft_block(D_MID, D_HI, D_SH, D_DK, seed=13, specks=((255, 252, 255, 255), (224, 216, 228, 255), (162, 150, 168, 255), ore_std)), # 7 Quartz Ore
        _make_minecraft_block(D_MID, D_HI, D_SH, D_DK, seed=14, specks=((255, 134, 134, 255), (236, 40, 58, 255), (150, 18, 34, 255), ore_std)),     # 8 Redstone Ore
        _make_minecraft_block(D_SH,  D_MID, D_DK, (40, 24, 28, 255), seed=15, specks=((255, 198, 206, 255), (255, 52, 82, 255), (168, 16, 44, 255), ore_dense)), # 9 Dense Ruby Vein!

        # --- BIOME 2: DEEP OBSIDIAN & BASALT CAVERN (Obsidian Greatsword) ---
        _make_minecraft_block(B_MID, B_HI, B_SH, B_DK, seed=21),                                                       # 10 Basalt
        _make_minecraft_block((42, 38, 52, 255), (56, 50, 68, 255), (32, 28, 42, 255), (20, 18, 28, 255), seed=22, brick=True), # 11 Back Wall
        _make_minecraft_block((52, 34, 84, 255), (78, 52, 122, 255), (36, 22, 62, 255), (22, 14, 42, 255), seed=23,
                              specks=((216, 166, 255, 255), (156, 86, 236, 255), (96, 44, 164, 255), ore_std)),        # 12 Crying Obsidian
        _make_minecraft_block((42, 26, 72, 255), (92, 62, 148, 255), (28, 16, 52, 255), (18, 10, 34, 255), seed=24,
                              specks=((176, 134, 242, 255), (112, 72, 178, 255), (56, 34, 98, 255), ore_std)),         # 13 Obsidian Block
        _make_minecraft_block(C["DEB_MID"], C["DEB_HI"], C["DEB_SH"], C["DEB_DARK"], seed=25, spiral=True),            # 14 ANCIENT DEBRIS!

        # --- BIOME 3: CRYSTAL DEEPSLATE CAVERN (Kovalskia Masterwork) ---
        _make_minecraft_block(DS_MID, DS_HI, DS_SH, DS_DK, seed=31),                                                   # 15 Deepslate
        _make_minecraft_block((38, 42, 62, 255), (52, 58, 84, 255), (28, 32, 48, 255), (18, 20, 34, 255), seed=32, brick=True), # 16 Back Wall
        _make_minecraft_block(DS_MID, DS_HI, DS_SH, DS_DK, seed=33, specks=((255, 250, 186, 255), (248, 198, 54, 255), (168, 112, 24, 255), ore_std)), # 17 Gold Ore
        _make_minecraft_block(DS_MID, DS_HI, DS_SH, DS_DK, seed=34, specks=((224, 255, 255, 255), (86, 236, 248, 255), (32, 152, 184, 255), ore_std)), # 18 Diamond Ore
        _make_minecraft_block(DS_SH, DS_MID, DS_DK, (20, 22, 36, 255), seed=35, specks=((255, 252, 212, 255), (110, 246, 252, 255), (242, 190, 56, 255), ore_dense)), # 19 Starlight Mythril Vein!
    ]

    # 20: Oak Mineshaft Pillar, 21: Crossbeam, 22: Glowing Lava/Magma, 23: Mossy Stone
    pil = PxCanvas(32, 32)
    pil.rect(8, 0, 16, 32, WD_SH); pil.rect(10, 0, 12, 32, WD_MID); pil.rect(11, 0, 4, 32, WD_HI)
    pil.rect(8, 0, 16, 4, "STL_SH"); pil.rect(8, 28, 16, 4, "STL_SH")
    tiles.append(pil)

    beam = PxCanvas(32, 32)
    beam.rect(0, 6, 32, 16, WD_SH); beam.rect(0, 8, 32, 12, WD_MID); beam.rect(0, 8, 32, 4, WD_HI)
    beam.rect(0, 22, 32, 2, WD_DK)
    tiles.append(beam)

    lava = _make_minecraft_block((236, 98, 34, 255), (255, 206, 72, 255), (186, 46, 28, 255), (124, 24, 24, 255), seed=44)
    tiles.append(lava)

    moss = _make_minecraft_block(S_MID, S_HI, S_SH, S_DK, seed=45, specks=((128, 186, 96, 255), (86, 144, 68, 255), (54, 98, 48, 255), ore_std))
    tiles.append(moss)
    return tiles


def draw_mine_cracks_v4():
    """32x32 Minecraft-style progressive block crack overlays (5 frames: 0=none .. 4=shattering!)."""
    frames = [PxCanvas(32, 32)]  # Frame 0: intact
    lines_stages = [
        [((16, 16), (11, 12)), ((16, 16), (21, 14)), ((16, 16), (14, 21))],
        [((16, 16), (7, 9)),   ((16, 16), (25, 11)), ((16, 16), (11, 25)), ((16, 16), (23, 22))],
        [((16, 16), (3, 6)),   ((16, 16), (28, 7)),  ((16, 16), (6, 28)),  ((16, 16), (27, 26)), ((11, 12), (4, 18)), ((21, 14), (29, 17))],
        [((16, 16), (1, 3)),   ((16, 16), (30, 4)),  ((16, 16), (3, 30)),  ((16, 16), (29, 29)), ((11, 12), (2, 18)), ((21, 14), (30, 18)), ((14, 21), (16, 31)), ((16, 10), (15, 1))],
    ]
    for st_idx, segs in enumerate(lines_stages):
        c = PxCanvas(32, 32)
        for p0, p1 in segs:
            c.line(p0[0] + 1, p0[1] + 1, p1[0] + 1, p1[1] + 1, (255, 255, 255, 115), width=1)
            c.line(p0[0], p0[1], p1[0], p1[1], (18, 14, 24, 235), width=2 if st_idx >= 2 else 1)
        if st_idx >= 2:
            c.rect(14, 14, 4, 4, (18, 14, 24, 220))
        frames.append(c)
    return frames


def draw_mine_torch_v4():
    """32x48 Wall-Mounted Flickering Minecraft Pixel Torch (4f)."""
    frames = []
    for f in range(4):
        c = PxCanvas(32, 48)
        cx = 16
        # Warm radial golden glow behind torch!
        r_g = 14 + (f % 2) * 2
        c.circle(cx, 16, r_g, (255, 176, 62, 58))
        c.circle(cx, 16, r_g - 5, (255, 214, 96, 68))
        # Iron wall sconce bracket
        c.rect(cx - 5, 34, 10, 5, "STL_DARK"); c.hline(cx - 4, 35, 8, "STL_MID")
        # Square Minecraft wooden torch stick!
        c.rect(cx - 3, 18, 6, 24, WD_MID)
        c.vline(cx - 2, 18, 24, WD_HI)
        c.vline(cx + 2, 18, 24, WD_DK)
        c.rect(cx - 3, 15, 6, 5, "BLK_SH")
        # Animated flickering flame!
        sw = (-2, 0, 2, -1)[f]
        c.ellipse(cx + sw * 0.4, 12, 5.0, 6.5, "FIRE_O")
        c.ellipse(cx + sw * 0.6, 11, 3.3, 4.8, "FIRE_Y")
        c.circle(cx + sw * 0.3, 12, 2.0, "FIRE_W")
        # Tiny rising ember speck
        c.rect(cx + sw * 2, 4 - (f % 2), 2, 2, "FIRE_Y")
        frames.append(c)
    return frames


def draw_mine_ores_v4():
    """32x32 Collectible Popped Pixel Ore Drops (12 frames = 3 distinct ores x 4 sword biomes!)."""
    # (shape, hi, mid, sh)
    specs = [
        # Biome 0: Coal, Raw Iron, Rich Iron Cluster
        ("chunk", (92, 90, 110, 255), (48, 46, 62, 255), (24, 22, 34, 255)),
        ("chunk", (252, 226, 200, 255), (212, 164, 128, 255), (144, 98, 72, 255)),
        ("gem",   (255, 250, 236, 255), (228, 194, 160, 255), (148, 116, 92, 255)),
        # Biome 1: Quartz, Redstone, Ruby Crystal
        ("gem",   (255, 255, 255, 255), (226, 218, 236, 255), (160, 150, 174, 255)),
        ("dust",  (255, 140, 146, 255), (232, 36, 56, 255), (144, 16, 32, 255)),
        ("gem",   (255, 206, 214, 255), (255, 50, 82, 255), (162, 16, 42, 255)),
        # Biome 2: Crying Shard, Obsidian Chunk, Ancient Debris Scrap
        ("gem",   (224, 178, 255, 255), (156, 86, 238, 255), (86, 42, 156, 255)),
        ("chunk", (142, 102, 206, 255), (76, 48, 122, 255), (36, 22, 66, 255)),
        ("scrap", C["DEB_HI"], C["DEB_MID"], C["DEB_DARK"]),
        # Biome 3: Raw Gold, Diamond, Starlight Mythril Gem
        ("chunk", C["GOLD_SPEC"], C["GOLD_HI"], C["GOLD_SH"]),
        ("gem",   C["DIA_SPEC"],  C["DIA_HI"],  C["DIA_SH"]),
        ("star",  C["FIRE_W"],    C["DIA_HI"],  C["GOLD_MID"]),
    ]
    frames = []
    for kind, hi, mid, sh in specs:
        c = PxCanvas(32, 32)
        cx, cy = 16, 16
        if kind == "gem":
            c.poly([(cx, 5), (25, 14), (20, 26), (12, 26), (7, 14)], mid)
            c.poly([(cx, 5), (22, 13), (cx, 16), (10, 13)], hi)
            c.poly([(cx, 16), (25, 14), (20, 26), (12, 26)], sh)
        elif kind == "chunk":
            c.poly([(10, 8), (22, 7), (26, 16), (21, 25), (9, 24), (6, 15)], mid)
            c.poly([(10, 8), (21, 7), (22, 14), (10, 15)], hi)
            c.poly([(10, 20), (24, 18), (21, 25), (9, 24)], sh)
        elif kind == "dust":
            c.circle(cx, 19, 8.5, sh); c.circle(cx, 17, 7.5, mid)
            c.circle(cx - 2, 14, 4.5, hi); c.circle(cx + 4, 15, 3.0, hi)
        elif kind == "scrap":
            # Curved Ancient Debris / Netherite Scrap plates!
            c.poly([(6, 11), (18, 7), (26, 13), (24, 23), (12, 26), (6, 20)], mid)
            c.poly([(8, 12), (18, 9), (23, 14), (13, 17)], hi)
            c.line(9, 19, 22, 17, sh, width=3)
        elif kind == "star":
            c.poly([(cx, 3), (20, 12), (29, 16), (20, 20), (cx, 29), (12, 20), (3, 16), (12, 12)], mid)
            c.poly([(cx, 6), (18, 14), (25, 16), (18, 18), (cx, 25), (14, 18), (7, 16), (14, 14)], hi)
            c.circle(cx, cy, 3.5, sh)
        c.add_selective_outline(hue_aware=False)
        frames.append(c)
    return frames


def generate_all_v4_world(out_dir):
    out_dir = Path(out_dir)
    meta = {}

    day_bg = gen_v4_hub_bg(daytime=True)
    day_bg.img.save(out_dir / "workshop_hub_bg_day.png")
    meta["workshop_hub_bg_day"] = {"file": "workshop_hub_bg_day.png", "frameWidth": 640, "frameHeight": 360, "frames": 1, "cols": 1}

    night_bg = gen_v4_hub_bg(daytime=False)
    night_bg.img.save(out_dir / "workshop_hub_bg_night.png")
    meta["workshop_hub_bg_night"] = {"file": "workshop_hub_bg_night.png", "frameWidth": 640, "frameHeight": 360, "frames": 1, "cols": 1}
    # Alias key for compatibility
    meta["workshop_hub_bg"] = {"file": "workshop_hub_bg_night.png", "frameWidth": 640, "frameHeight": 360, "frames": 1, "cols": 1}

    fbg = gen_v4_forge_bg()
    fbg.img.save(out_dir / "forge_stage_bg.png")
    meta["forge_stage_bg"] = {"file": "forge_stage_bg.png", "frameWidth": 640, "frameHeight": 360, "frames": 1, "cols": 1}

    meta["workshop_door"] = pack_strip(draw_workshop_door_v4(), out_dir / "workshop_door.png")
    meta["capstock"]      = pack_strip(draw_capstock_v4(), out_dir / "capstock.png")
    meta["anvil_fg"]      = pack_strip(draw_anvil_v4(), out_dir / "anvil_fg.png")
    meta["furnace_fire"]  = pack_strip(draw_furnace_fire_v4(), out_dir / "furnace_fire.png")
    meta["bellows"]       = pack_strip(draw_bellows_v4(), out_dir / "bellows.png")
    meta["quench_fx"]     = pack_strip(draw_quench_fx_v4(), out_dir / "quench_fx.png")
    meta["swords_sheet"]  = pack_strip(draw_swords_v4(), out_dir / "swords_sheet.png")

    # Bed Quilt (88x56) & Zzz FX (48x48, 4f)
    quilt = PxCanvas(88, 56)
    quilt.rect(10, 6, 74, 42, Q_MID)
    quilt.rect(10, 6, 74, 8, Q_HI)
    quilt.rect(10, 40, 74, 8, Q_SH)
    quilt.rect(4, 6, 10, 40, "WHT_HI")
    quilt.add_selective_outline(hue_aware=False)
    meta["bed_quilt"] = pack_strip([quilt], out_dir / "bed_quilt.png")

    zzzs = []
    for i in range(4):
        zc = PxCanvas(48, 48)
        dy = -i * 4
        # Cute pixel 'Z'
        zc.rect(20, 26 + dy, 12, 3, "WHT_HI")
        zc.line(31, 28 + dy, 21, 36 + dy, "WHT_HI", width=3)
        zc.rect(20, 35 + dy, 12, 3, "WHT_HI")
        if i >= 1:
            zc.rect(32, 12 + dy, 8, 2, "GOLD_HI")
            zc.line(39, 13 + dy, 33, 19 + dy, "GOLD_HI", width=2)
            zc.rect(32, 18 + dy, 8, 2, "GOLD_HI")
        zzzs.append(zc)
    meta["zzz_fx"] = pack_strip(zzzs, out_dir / "zzz_fx.png")

    # Minecraft-Style Cave Mining Assets!
    meta["cave_tiles"]  = pack_strip(draw_cave_tiles_v4(), out_dir / "cave_tiles.png")
    meta["mine_cracks"] = pack_strip(draw_mine_cracks_v4(), out_dir / "mine_cracks.png")
    meta["mine_torch"]  = pack_strip(draw_mine_torch_v4(), out_dir / "mine_torch.png")
    meta["mine_ores"]   = pack_strip(draw_mine_ores_v4(), out_dir / "mine_ores.png")
    return meta

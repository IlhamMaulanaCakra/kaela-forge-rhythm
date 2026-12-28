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
    480x180 Wider Scrollable Pure 16-Bit V3 Kaela Workshop & Home (exact Point 6 & 8 blueprint!):
      1. Bed & Arched Window (x=12..84) + Nightstand w/ Lantern (x=84..96)
      2. Storage Chest & Ore Shelf (x=98..128)
      3. Capstock Coat-Stand Spot (x=132..166)
      4. Arched Oak Front Door to Mines & Pemaloe Courier (x=172..210)
      5. Commission Corkboard, Bookshelf, Retro Monitor & Pemaloe Stool (x=216..264)
      6. Ga-chan Corner & Weapon Trophy Rack (x=268..314)
      7. Smithing Bay 1:1 Synced w/ Forge Stage: Furnace (318..360) -> Anvil (362..392) -> Water Barrel (394..416)
      8. Basement Wooden & Stone Staircase descending underground (x=420..450)
      9. Side Door to Front-Yard Farm w/ Herb Planters (x=454..478)
    """
    W = 480
    c = PixelCanvas(W, 180, W_PLAST_MID if daytime else W_NPLAST_MID)

    # 1. Warm bright cream-sandstone wall & wooden wainscoting across full 480px width!
    draw_plaster_wall(c, 0, 14, W, 114, daytime=daytime)
    c.rect(0, 102, W, 26, W_WOOD_SH)
    for px in range(0, W, 14):
        c.rect(px + 1, 105, 12, 22, W_WOOD_MID)
        c.vline(px + 2, 105, 22, W_WOOD_HI)
    c.rect(0, 100, W, 4, W_WOOD_HI)
    c.hline(0, 100, W, "INK")

    # Ceiling timber rafters & support beams
    c.rect(0, 0, W, 15, W_WOOD_DK)
    c.rect(0, 11, W, 4, W_WOOD_SH)
    c.hline(0, 15, W, "INK")
    for bx in (2, 92, 166, 212, 264, 314, 416, 450, 474):
        c.rect(bx, 12, 5, 116, W_WOOD_DK)
        c.rect(bx + 1, 12, 3, 116, W_WOOD_SH)
        c.vline(bx + 2, 12, 116, W_WOOD_MID)

    # Hanging warm ceiling lanterns for rich workshop atmosphere!
    for lx in (148, 290, 380):
        c.vline(lx, 14, 12, "STEEL_DARK")
        c.rect(lx - 3, 26, 7, 2, "STEEL_SH")
        c.rect(lx - 2, 28, 5, 7, "FIRE_Y" if not daytime else "GOLD_HI")
        c.p(lx, 31, "WHT_HI")
        c.rect(lx - 3, 35, 7, 2, "STEEL_SH")
        if not daytime:
            c.draw_glow(lx, 31, 32, "FIRE_O", max_alpha=30, dither=True)

    # 2. Arched Window above Bed overlooking the sunlit/starry Farm hills!
    draw_arched_window(c, 22, 21, 44, 54, daytime=daytime)
    # Cozy crimson wall banner beside bed window
    c.rect(72, 30, 14, 24, "QUILT_SH"); c.rect(74, 32, 10, 19, "QUILT_MID")
    c.hline(73, 30, 12, "GOLD_HI"); c.circle(79, 41, 2.5, "GOLD_MID"); c.p(79, 41, "GOLD_HI")

    # 3. Supply Shelf & Ore Jars above Storage Chest (x=100..128)
    c.rect(99, 46, 28, 4, W_WOOD_MID); c.hline(99, 46, 28, W_WOOD_HI)
    c.rect(102, 38, 6, 8, "WAT_MID"); c.hline(103, 39, 4, "WAT_HI")
    c.rect(110, 40, 7, 6, "GOLD_MID"); c.hline(111, 40, 5, "GOLD_HI")
    c.rect(119, 37, 6, 9, "RED_MID"); c.p(121, 39, "WHT_HI")
    # Small framed anvil art on wall
    c.rect(101, 60, 24, 18, W_WOOD_DK); c.rect(103, 62, 20, 14, "WAT_DARK")
    c.rect(106, 68, 14, 4, "STEEL_HI"); c.rect(110, 72, 6, 3, "STEEL_MID")

    # 4. Recessed Archway Frame for Front Door (x=171..211, center 191)
    c.rect(171, 79, 41, 50, W_WOOD_DK)
    c.circle(191, 79, 20.5, W_WOOD_DK)
    c.rect(173, 79, 37, 50, W_WOOD_SH)
    c.circle(191, 79, 18.5, W_WOOD_SH)

    # 5. Commission Corkboard + Bookshelf + Retro Monitor (x=218..262)
    c.rect(218, 22, 42, 32, W_WOOD_DK)
    c.rect(220, 24, 38, 28, (166, 114, 72, 255))
    # Pinned colorful order slips on the commission board!
    for ox, oy, col in [(223, 27, "WHT_HI"), (234, 26, "GOLD_HI"), (246, 28, "WHT_HI"), (225, 39, "GOLD_HI"), (239, 38, "WHT_HI")]:
        c.rect(ox, oy, 9, 10, col); c.p(ox + 4, oy, "RED_HI")
        c.hline(ox + 2, oy + 4, 5, "STEEL_SH"); c.hline(ox + 2, oy + 7, 4, "STEEL_MID")
    # Library shelf + Retro Monitor below corkboard
    c.rect(220, 58, 38, 42, W_WOOD_DK); c.rect(222, 60, 34, 38, W_WOOD_SH)
    book_cols = ["RED_MID", "GOLD_MID", "WAT_SH", "QUILT_MID", "BRICK_HI", "STEEL_MID"]
    c.rect(222, 74, 34, 3, W_WOOD_MID)
    for bi, bx_o in enumerate(range(224, 254, 4)):
        bh = 8 + (bi % 4)
        c.rect(bx_o, 74 - bh, 3, bh, book_cols[bi % len(book_cols)])
    c.rect(226, 79, 26, 17, W_WOOD_MID); c.rect(228, 81, 22, 13, "BLK_SH")
    c.hline(230, 85, 13, "GOLD_HI" if daytime else "STAR")
    c.hline(230, 88, 10, "WAT_HI" if daytime else "GOLD_HI")
    c.p(247, 91, "RED_HI")

    # 6. Trophy Rack + Hourglass + Gold Ingots Shelf (Ga-chan Corner, x=268..312)
    c.rect(268, 36, 44, 4, W_WOOD_MID); c.hline(268, 36, 44, W_WOOD_HI)
    for ix in (272, 285):
        c.poly([(ix, 36), (ix + 10, 36), (ix + 8, 31), (ix + 2, 31)], "GOLD_MID")
        c.hline(ix + 2, 31, 6, "GOLD_HI")
    c.rect(300, 26, 9, 2, W_WOOD_MID); c.rect(300, 34, 9, 2, W_WOOD_MID)
    c.poly([(302, 28), (307, 28), (304.5, 31)], "GOLD_HI")
    c.poly([(302, 34), (307, 34), (304.5, 31)], "GOLD_MID")

    c.rect(268, 50, 44, 40, W_WOOD_DK); c.rect(270, 52, 40, 36, W_WOOD_SH)
    for ry in (58, 66, 74, 82):
        c.rect(275, ry, 4, 2, W_WOOD_HI); c.rect(301, ry, 4, 2, W_WOOD_HI)

    # 7. Warm Wood Plank Floor across full 480px width!
    draw_warm_floor(c, 0, 128, W, 52, ph=9)
    c.hline(0, 128, W, "INK")

    # Rugs: crimson rug under bed + small woven doormat at Front Door + hearth mat
    c.rect(10, 148, 86, 17, "QUILT_SH"); c.rect(13, 150, 80, 13, "QUILT_MID")
    c.hline(13, 152, 80, "GOLD_MID"); c.hline(13, 160, 80, "GOLD_MID")
    c.rect(175, 133, 32, 9, W_WOOD_SH); c.rect(177, 135, 28, 5, "GOLD_MID")

    # 8. Cozy Bed on Far Left (x=12..83, exact alignment w/ pillow x=20..36 & quilt x=34..78!)
    c.rect(12, 96, 7, 51, W_WOOD_MID); c.rect(13, 97, 3, 49, W_WOOD_HI)      # Headboard x=12..18
    c.rect(77, 114, 6, 33, W_WOOD_MID); c.rect(78, 115, 2, 31, W_WOOD_HI)     # Footboard x=77..82
    c.rect(18, 125, 60, 14, W_WOOD_SH)                                         # Bed rail
    c.rect(19, 116, 58, 12, "BED_PIL_SH"); c.rect(20, 115, 56, 6, "BED_PIL_HI")
    # Plush Pillow (x=20..36, y=111..120 — dead-center under sleeping Kaela's head!)
    c.ellipse(28, 115, 8.5, 4.5, "BED_PIL_HI"); c.ellipse(28, 117, 7.5, 2.5, "BED_PIL_SH")
    # Cozy Crimson Quilt (x=34..77, exact match to bed_quilt overlay!)
    c.rect(36, 115, 41, 20, "QUILT_MID"); c.rect(36, 115, 41, 4, "QUILT_HI")
    c.rect(36, 131, 41, 4, "QUILT_SH"); c.rect(34, 115, 4, 20, "WHT_HI")
    c.hline(12, 147, 71, "INK")

    # Nightstand beside bed w/ tiny brass lamp & goggles cushion
    c.rect(84, 124, 12, 18, W_WOOD_MID); c.hline(84, 124, 12, W_WOOD_HI); c.hline(84, 142, 12, "INK")
    c.rect(86, 129, 8, 4, W_WOOD_SH); c.p(90, 131, "GOLD_HI")
    c.rect(87, 117, 6, 7, "GOLD_MID"); c.rect(88, 118, 4, 4, "FIRE_Y")

    # 9. Iron-Banded Oak Storage Chest (Station #2: x=100..126, y=118..142)
    c.rect(100, 118, 26, 24, W_WOOD_MID); c.rect(100, 118, 26, 6, W_WOOD_HI)
    c.rect(100, 124, 26, 2, "STEEL_DARK"); c.hline(100, 125, 26, "STEEL_SH")
    c.vline(103, 118, 24, "STEEL_SH"); c.vline(122, 118, 24, "STEEL_SH")
    c.rect(111, 122, 4, 6, "GOLD_HI"); c.p(112, 125, "INK")
    c.hline(100, 142, 26, "INK")

    # 10. Pemaloe Oak Stool (Station #5: x=230..250, y=125..142)
    c.rect(230, 125, 20, 4, W_WOOD_HI)
    c.rect(232, 129, 3, 13, W_WOOD_SH); c.rect(245, 129, 3, 13, W_WOOD_SH)
    c.hline(232, 136, 16, W_WOOD_MID)

    # 11. SMITHING BAY (Station #7 — 1:1 SYNCED WITH FORGE STAGE: FURNACE LEFT -> ANVIL CENTER -> WATER BARREL RIGHT!)
    # 11a. Brick Scorching Furnace & Chimney (x=318..360)
    draw_bricks_warm(c, 322, 14, 36, 48, bw=10, bh=6)
    c.rect(318, 62, 44, 6, "STEEL_SH"); c.hline(318, 62, 44, "STEEL_HI")
    draw_bricks_warm(c, 320, 68, 40, 76, bw=10, bh=6)
    c.rect(325, 79, 30, 32, "INK"); c.ellipse(340, 81, 15, 7, "INK")
    c.rect(327, 103, 26, 8, "FIRE_D")
    for cx_p in range(329, 351, 5):
        c.ellipse(cx_p, 106 + (cx_p % 2), 3, 2, "FIRE_R"); c.p(cx_p, 105, "FIRE_O")

    # Wall Tool Rack & Blueprint right behind Anvil (matches Forge Stage!)
    c.rect(365, 58, 30, 4, W_WOOD_MID); c.hline(365, 58, 30, W_WOOD_HI)
    c.rect(369, 62, 3, 12, W_WOOD_SH); c.rect(367, 62, 7, 4, "STEEL_MID")
    c.rect(382, 62, 12, 10, "WAT_DARK"); c.line(384, 69, 392, 65, "WAT_HI")

    # 11b. Hub Horned Anvil (x=362..392)
    c.rect(369, 125, 18, 18, W_WOOD_MID); c.rect(369, 125, 5, 18, W_WOOD_HI)
    c.rect(368, 131, 20, 2, "STEEL_SH"); c.rect(368, 138, 20, 2, "STEEL_SH")
    c.poly([(358, 118), (371, 116), (391, 116), (389, 122), (370, 122)], "STEEL_MID")
    c.hline(363, 116, 27, "STEEL_HI"); c.hline(371, 116, 18, "STEEL_SPARK")
    c.rect(372, 122, 12, 5, "STEEL_SH")
    c.hline(367, 143, 22, "INK")

    # 11c. Oak Water Quench Barrel on RIGHT of Anvil (x=393..415)
    c.rect(393, 114, 22, 28, W_WOOD_MID); c.rect(393, 114, 5, 28, W_WOOD_HI); c.rect(410, 114, 5, 28, W_WOOD_SH)
    for hy in (121, 134):
        c.rect(392, hy, 24, 3, "STEEL_SH"); c.hline(392, hy, 24, "STEEL_HI")
    c.ellipse(404, 114, 10, 3, "WAT_MID"); c.ellipse(404, 113, 7, 2, "WAT_HI")
    c.hline(393, 142, 22, "INK")

    # 12. BASEMENT STAIRCASE (Station #8: x=421..450 — real descending stairs + stone arch + handrail!)
    c.rect(422, 64, 26, 66, (30, 24, 44, 255)); c.circle(435, 64, 13, (30, 24, 44, 255))
    c.rect(424, 66, 22, 64, (20, 16, 32, 255))
    # Subtle arcane violet glow rising from the enchanting cellar below!
    c.draw_glow(435, 118, 24, (158, 92, 248, 255), max_alpha=46, dither=True)
    # Descending stone/oak stair treads inside stairwell!
    for si in range(6):
        sy = 96 + si * 6
        c.rect(424 + si * 2, sy, 22 - si * 2, 4, W_WOOD_MID if si % 2 == 0 else W_WOOD_SH)
        c.hline(424 + si * 2, sy, 22 - si * 2, W_WOOD_HI)
    # Staircase wooden balustrade railing on workshop floor
    c.rect(420, 118, 3, 24, W_WOOD_MID); c.rect(447, 118, 3, 24, W_WOOD_MID)
    c.line(421, 119, 448, 128, W_WOOD_HI, thickness=2)
    # Hanging arcane sign above stairs
    c.rect(426, 40, 18, 10, W_WOOD_SH); c.rect(428, 42, 14, 6, (44, 32, 68, 255))
    c.p(435, 45, (148, 232, 255, 255)); c.p(432, 45, (186, 126, 255, 255)); c.p(438, 45, (186, 126, 255, 255))

    # 13. SIDE DOOR TO FRONT-YARD FARM (Station #9: x=454..476)
    c.rect(455, 74, 21, 56, W_WOOD_DK)
    c.rect(457, 76, 17, 52, W_WOOD_MID if daytime else W_WOOD_SH)
    for px in (461, 466, 471):
        c.vline(px, 76, 52, W_WOOD_DK)
    # Garden door glass pane showing bright Farm sky / starry night!
    c.rect(460, 82, 11, 14, DAY_MID if daytime else "SKY_TOP")
    if daytime:
        c.circle(467, 86, 2.2, DAY_SUN); c.rect(460, 92, 11, 4, (104, 168, 86, 255))
    else:
        c.p(463, 86, "STAR"); c.p(468, 89, "STAR")
    c.circle(460, 106, 1.8, "GOLD_HI")
    # Hanging leafy herb pot above Farm Door!
    c.rect(458, 60, 15, 5, (162, 88, 56, 255))
    for lx in (460, 464, 468, 471):
        c.circle(lx, 58, 2.5, (86, 158, 70, 255))

    # 14. Atmospheric Lighting!
    if daytime:
        from PIL import Image, ImageDraw
        overlay = Image.new("RGBA", (W, 180), (0, 0, 0, 0))
        od = ImageDraw.Draw(overlay)
        od.polygon([(26, 75), (64, 75), (132, 162), (76, 162)], fill=(255, 246, 194, 34))
        od.polygon([(34, 75), (56, 75), (114, 154), (86, 154)], fill=(255, 250, 218, 26))
        c.img.alpha_composite(overlay)
    else:
        c.draw_glow(340, 96, 66, "FIRE_O", max_alpha=44, dither=True)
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
    """
    320x180 Pure 16-Bit Zoomed Forge Stage — 1:1 Blueprint Synced with Workshop Smithing Bay!
      - NO phantom window behind Kaela (matches Workshop's Smithing Bay plaster wall, hammer rack & shelves!)
      - LEFT: Brick Scorching Furnace Hearth
      - CENTER: Smithing wall w/ Hammer & Tongs Rack, Blueprints, Ore Ingot Shelf & Lantern/Daylight beams
      - RIGHT: Heavy Oak Water Quench Barrel
    """
    c = PixelCanvas(320, 180, W_PLAST_MID if daytime else W_NPLAST_MID)
    draw_plaster_wall(c, 0, 14, 320, 124, daytime=daytime)
    c.rect(0, 0, 320, 15, W_WOOD_DK); c.rect(0, 11, 320, 4, W_WOOD_SH); c.hline(0, 15, 320, "INK")
    for bx in (98, 224):
        c.rect(bx, 13, 7, 124, W_WOOD_DK)
        c.rect(bx + 1, 13, 4, 124, W_WOOD_SH)
        c.vline(bx + 2, 13, 124, W_WOOD_MID)
    c.rect(98, 66, 132, 4, W_WOOD_SH); c.hline(98, 66, 132, W_WOOD_MID)
    c.rect(98, 108, 132, 4, W_WOOD_SH); c.hline(98, 108, 132, W_WOOD_MID)

    # Center Smithy Wall Tool Rack & Hanging Blacksmith Tools (replaces phantom window!)
    c.rect(112, 24, 102, 5, W_WOOD_MID); c.hline(112, 24, 102, W_WOOD_HI); c.hline(112, 29, 102, "INK")
    # Hanging spare hammers, tongs & wrench on pegboard
    for hx in (122, 142):
        c.rect(hx, 31, 3, 18, W_WOOD_SH); c.rect(hx - 3, 29, 9, 5, "STEEL_MID"); c.hline(hx - 3, 29, 9, "STEEL_HI")
    c.line(164, 31, 160, 50, "STEEL_SH", thickness=2); c.line(166, 31, 170, 50, "STEEL_SH", thickness=2)
    c.circle(165, 36, 2, "STEEL_HI")
    # Framed forging blueprint & ore jars on center shelf
    c.rect(182, 32, 26, 20, W_WOOD_DK); c.rect(184, 34, 22, 16, "WAT_DARK")
    c.line(187, 45, 202, 38, "WAT_HI"); c.line(195, 38, 199, 44, "WAT_HI")
    # Warm wall-mounted smithy lantern (lit at night, brass idle by day!)
    c.rect(110, 42, 8, 2, "STEEL_SH")
    c.rect(111, 44, 6, 8, "FIRE_Y" if not daytime else "GOLD_MID")
    c.p(114, 47, "WHT_HI")
    c.rect(110, 52, 8, 2, "STEEL_SH")

    # Upper-right wooden shelf with gold ingots, hourglass & hanging leather apron / horseshoe
    c.rect(240, 46, 68, 4, W_WOOD_MID); c.hline(240, 46, 68, W_WOOD_HI); c.hline(240, 50, 68, "INK")
    for ix in (244, 256):
        c.poly([(ix, 46), (ix + 10, 46), (ix + 8, 41), (ix + 2, 41)], "GOLD_MID")
        c.hline(ix + 2, 41, 6, "GOLD_HI")
    # Hanging iron horseshoe & coiled blacksmith strap below right shelf (no duplicate blueprint!)
    c.ellipse(256, 62, 6.5, 7.5, "STEEL_DARK")
    c.ellipse(256, 62, 5.2, 6.2, "STEEL_MID")
    c.ellipse(256, 62, 3.0, 4.0, W_PLAST_MID if daytime else W_NPLAST_MID)
    c.rect(250, 66, 13, 5, W_PLAST_MID if daytime else W_NPLAST_MID)
    c.p(252, 59, "STEEL_HI"); c.p(260, 59, "STEEL_HI"); c.p(256, 56, "STEEL_SPARK")
    # Small oil/tempering bottle on right shelf + hourglass
    c.rect(270, 38, 6, 8, (112, 68, 48, 255)); c.rect(271, 35, 4, 3, W_WOOD_HI); c.p(272, 40, "GOLD_HI")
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

    if daytime:
        from PIL import Image, ImageDraw
        ov = Image.new("RGBA", (320, 180), (0, 0, 0, 0))
        od = ImageDraw.Draw(ov)
        od.polygon([(110, 15), (195, 15), (240, 140), (140, 140)], fill=(255, 246, 200, 24))
        c.img.alpha_composite(ov)
    else:
        c.draw_glow(114, 48, 42, "FIRE_O", max_alpha=32, dither=True)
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
                    # STAGE 0: Raw Ore Chunk / Unshaped Metal Billet (gripped at left edge x=8..13 by tongs!)
                    c.poly([(8, 9), (14, 7), (26, 7), (32, 10), (31, 16), (24, 17), (12, 17), (8, 14)], b_mid)
                    c.hline(14, 8, 12, b_hi); c.hline(12, 16, 14, b_sh)
                    c.rect(13, 10, 4, 3, m_hi); c.rect(21, 9, 5, 3, m_acc); c.rect(18, 13, 4, 2, m_hi)
                    c.p(27, 12, m_acc); c.p(11, 12, m_hi)
                    if mat_idx == 3:
                        c.p(15, 11, m_acc); c.p(24, 14, m_acc)
                elif stage == 1:
                    # STAGE 1: Glowing Heated Ore Billet starting to shift into rough metal shape (ZERO HANDLE ROD!)
                    if shape_idx == 0:
                        c.poly([(8, 9), (34, 8), (41, 12), (34, 16), (8, 15)], b_mid)
                        c.hline(10, 9, 24, b_hi); c.hline(13, 12, 22, b_acc); c.hline(10, 15, 24, b_sh)
                    elif shape_idx == 1:
                        # Thick glowing heated billet flaring up/down into rough pick prongs — NO thin handle!
                        c.poly([(8, 9), (18, 8), (27, 4), (34, 6), (37, 12), (34, 18), (27, 20), (18, 16), (8, 15)], b_mid)
                        c.line(18, 9, 27, 5, b_hi); c.line(27, 5, 35, 11, b_hi)
                        c.rect(14, 10, 14, 4, b_acc); c.hline(10, 14, 10, b_sh)
                    elif shape_idx == 2:
                        # Thick glowing wedge billet flaring into rough axe head — NO thin handle!
                        c.poly([(8, 9), (19, 8), (28, 4), (36, 5), (39, 12), (35, 18), (22, 17), (8, 15)], b_mid)
                        c.hline(20, 6, 14, b_hi); c.rect(16, 9, 15, 5, b_acc); c.hline(10, 15, 14, b_sh)
                    elif shape_idx == 3:
                        # Thick glowing teardrop paddle billet — NO thin handle!
                        c.poly([(8, 9), (18, 8), (26, 6), (36, 7), (40, 12), (36, 17), (26, 18), (18, 16), (8, 15)], b_mid)
                        c.hline(20, 8, 14, b_hi); c.rect(16, 10, 16, 4, b_acc); c.hline(10, 15, 16, b_sh)
                    else:
                        # Thick glowing bent L-billet for hoe head — NO thin handle!
                        c.poly([(8, 9), (20, 8), (28, 4), (37, 5), (38, 13), (28, 14), (20, 16), (8, 15)], b_mid)
                        c.hline(22, 6, 13, b_hi); c.rect(14, 10, 16, 4, b_acc); c.hline(10, 15, 12, b_sh)
                elif stage in (2, 3):
                    # STAGES 2 & 3: PURE FORGED HOT / WHITE-HOT METAL HEAD ONLY (ZERO HANDLE ROD!)
                    # Tongs clamp directly onto the forged metal tang/collar at x=8..15; wooden handle attaches ONLY on Stage 4!
                    if shape_idx == 0:
                        # Forged glowing Sword Blade + Bare Metal Tang (no wooden grip or pommel!)
                        c.rect(7, 10, 7, 4, b_sh); c.hline(7, 10, 7, b_mid)
                        c.rect(13, 7, 3, 11, b_sh); c.vline(14, 8, 9, b_hi)
                        c.poly([(16, 8), (38, 8), (45, 12), (38, 16), (16, 16)], b_mid)
                        c.hline(16, 9, 24, b_hi); c.hline(16, 15, 23, b_sh); c.hline(17, 12, 22, b_acc)
                    elif shape_idx == 1:
                        # Forged glowing Pickaxe Metal Head ONLY (central forged eye-boss at x=8..22 + sweeping curved prongs!)
                        c.rect(8, 9, 13, 6, b_sh); c.hline(9, 9, 11, b_mid)
                        c.poly([
                            (18, 2), (28, 3), (36, 7), (41, 12), (36, 17), (28, 21), (18, 22),
                            (25, 17), (31, 14), (31, 10), (25, 7),
                        ], b_mid)
                        c.line(20, 3, 35, 8, b_hi); c.line(36, 8, 40, 12, b_hi)
                        c.line(40, 12, 35, 16, b_hi); c.line(35, 16, 20, 21, b_hi)
                        c.rect(17, 9, 15, 6, b_mid); c.hline(18, 9, 13, b_hi)
                        c.rect(20, 10, 5, 4, "INK")  # Hollow forged socket eye waiting for wood handle!
                        c.p(18, 2, b_acc); c.p(18, 22, b_acc); c.p(40, 12, b_acc)
                    elif shape_idx == 2:
                        # Forged glowing Axe Metal Head ONLY (heavy rear poll + eye socket at x=8..18 + broad curved blade!)
                        c.rect(8, 8, 12, 8, b_sh); c.hline(9, 8, 10, b_mid)
                        c.poly([
                            (17, 4), (27, 2), (38, 4), (42, 10), (40, 17), (31, 20), (20, 18), (16, 14),
                        ], b_mid)
                        c.line(18, 4, 27, 2, b_acc); c.line(27, 2, 38, 4, b_acc); c.line(38, 4, 41, 9, b_hi)
                        c.line(41, 9, 39, 16, b_hi); c.line(39, 16, 31, 19, b_sh)
                        c.rect(22, 6, 13, 8, b_hi); c.hline(25, 9, 10, b_acc)
                        c.rect(12, 10, 5, 4, "INK")  # Hollow axe eye socket!
                    elif shape_idx == 3:
                        # Forged glowing Shovel Metal Scoop Blade + Hollow Metal Collar Socket (no wooden shaft!)
                        c.poly([(8, 9), (18, 8), (18, 16), (8, 15)], b_sh)
                        c.hline(9, 9, 9, b_mid); c.rect(11, 11, 5, 2, "INK")  # Hollow metal collar!
                        c.poly([(18, 5), (33, 5), (41, 8), (43, 12), (41, 16), (33, 19), (18, 19)], b_mid)
                        c.hline(19, 6, 15, b_hi); c.hline(19, 18, 15, b_sh)
                        c.rect(22, 8, 14, 8, b_hi); c.hline(24, 12, 14, b_acc)
                    else:
                        # Forged glowing Hoe Metal Head ONLY (rear eye collar + sweeping angled farming blade!)
                        c.rect(8, 9, 12, 6, b_sh); c.hline(9, 9, 10, b_mid)
                        c.rect(12, 10, 4, 4, "INK")  # Hollow hoe eye socket!
                        c.poly([
                            (18, 4), (31, 3), (40, 5), (41, 12), (35, 16), (31, 10), (22, 10), (18, 14),
                        ], b_mid)
                        c.line(19, 4, 31, 3, b_acc); c.hline(20, 5, 18, b_hi); c.line(39, 6, 40, 12, b_hi)
                        c.hline(24, 9, 10, b_sh)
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
    320x180 Pure 16-Bit V3 Front-Side Farm synced to Kaela's House Blueprint (Points 9 & 23!):
      - RIGHT (x=214..320): Kaela's House side wall + Farm Door (x=278..308) + Shingle Roof Overhang sheltering
        Outdoor Brick Furnace/Kitchen Stove (x=242..270) + Wooden Tool Shed Rack & Farm Chest (x=216..242)!
      - LEFT (x=0..212): Farm stretching further LEFT! 6 framed plots (x=24, 52, 80, 108, 136, 164),
        stone watering well, scarecrow, oak tree, picket fence & sunlit/moonlit hills!
    """
    c = PixelCanvas(320, 180, DAY_MID if daytime else "SKY_MID")
    if daytime:
        c.rect(0, 0, 320, 38, DAY_TOP)
        c.rect_dither(0, 34, 320, 8, DAY_TOP, DAY_MID, 0.5)
        c.rect(0, 42, 320, 34, DAY_MID)
        c.rect_dither(0, 72, 320, 8, DAY_MID, DAY_LOW, 0.5)
        c.rect(0, 80, 320, 32, DAY_LOW)
        c.circle(56, 26, 11, DAY_SUN); c.circle(54, 24, 6, "WHT_HI")
        c.ellipse(116, 28, 22, 7, "WHT_HI"); c.ellipse(132, 31, 15, 5, "WHT_HI")
        c.ellipse(190, 24, 18, 6, "WHT_HI")
    else:
        c.rect(0, 0, 320, 44, "SKY_TOP")
        c.rect_dither(0, 40, 320, 8, "SKY_TOP", "SKY_MID", 0.5)
        c.rect(0, 48, 320, 38, "SKY_MID")
        c.rect_dither(0, 82, 320, 8, "SKY_MID", "SKY_LOW", 0.5)
        c.rect(0, 90, 320, 24, "SKY_LOW")
        c.circle(58, 28, 10, "STAR"); c.circle(62, 25, 8.5, "SKY_TOP")
        for sx, sy in [(24, 18), (94, 24), (128, 16), (164, 28), (196, 14), (218, 36)]:
            c.p(sx, sy, "STAR")

    # Distant rolling green hills stretching left!
    hill_far = (98, 158, 86, 255) if daytime else (38, 64, 58, 255)
    hill_near = (74, 134, 68, 255) if daytime else (28, 48, 46, 255)
    c.ellipse(70, 108, 96, 26, hill_far)
    c.ellipse(180, 110, 94, 26, hill_far)
    c.ellipse(110, 116, 136, 22, hill_near)

    # Background Oak Tree & Cozy Garden Scarecrow on Left
    trunk = W_WOOD_MID if daytime else W_WOOD_DK
    leaf_dk = (48, 102, 54, 255) if daytime else (22, 42, 40, 255)
    leaf_md = (76, 142, 68, 255) if daytime else (32, 62, 52, 255)
    leaf_hi = (114, 178, 86, 255) if daytime else (46, 84, 66, 255)
    c.rect(64, 68, 12, 42, trunk)
    c.circle(70, 56, 22, leaf_dk); c.circle(54, 64, 15, leaf_dk); c.circle(86, 64, 15, leaf_dk)
    c.circle(68, 52, 18, leaf_md); c.circle(54, 60, 12, leaf_md); c.circle(84, 60, 12, leaf_md)
    c.circle(66, 46, 10, leaf_hi); c.circle(78, 54, 8, leaf_hi)

    # Cute Wooden Scarecrow behind center-left plots
    c.rect(148, 76, 3, 28, W_WOOD_SH); c.rect(139, 82, 21, 3, W_WOOD_SH)
    c.rect(144, 81, 11, 10, "QUILT_MID"); c.circle(149, 75, 4, "GOLD_MID")
    c.rect(143, 70, 13, 2, W_WOOD_MID); c.rect(146, 66, 7, 4, W_WOOD_MID)

    # Cozy Wooden Picket Fence across left yard (x=0..216)
    f_mid = W_WOOD_HI if daytime else W_WOOD_SH
    f_sh = W_WOOD_MID if daytime else W_WOOD_DK
    c.rect(0, 102, 216, 3, f_sh); c.rect(0, 112, 216, 3, f_sh)
    for fx in range(4, 214, 12):
        c.rect(fx, 96, 5, 22, f_mid); c.vline(fx + 4, 96, 22, f_sh); c.hline(fx, 96, 5, "INK")

    # Lush Grass Lawn (y=116..180) + Wildflowers!
    g_hi = (114, 176, 84, 255) if daytime else (44, 72, 60, 255)
    g_md = (88, 148, 68, 255) if daytime else (34, 58, 50, 255)
    g_sh = (64, 116, 54, 255) if daytime else (24, 42, 38, 255)
    c.rect(0, 116, 320, 64, g_md); c.hline(0, 116, 320, g_hi); c.rect(0, 156, 320, 24, g_sh)
    for gx, fc in [(12, "GOLD_HI"), (38, "RED_HI"), (116, "WHT_HI"), (188, "GOLD_HI"), (204, "RED_HI")]:
        c.p(gx, 162, fc); c.p(gx, 163, g_hi)

    # Far-Left Cozy Stone Garden Well (x=2..20)
    c.rect(2, 118, 16, 18, "STEEL_MID"); c.hline(2, 118, 16, "STEEL_HI")
    c.rect(4, 100, 2, 18, W_WOOD_MID); c.rect(14, 100, 2, 18, W_WOOD_MID)
    c.poly([(0, 102), (10, 94), (20, 102)], "RED_SH")

    # Raised Wooden Garden Bed Frame stretching LEFT (holds 6 plots at x=24, 52, 80, 108, 136, 164!)
    c.rect(18, 124, 176, 30, W_WOOD_DK)
    c.rect(20, 126, 172, 26, W_WOOD_SH)
    c.hline(18, 124, 176, W_WOOD_HI); c.hline(18, 154, 176, "INK")

    # RIGHT SIDE: Kaela's House Wall (x=266..320) + Roofed Furnace & Tool Shed + Chest beside wall (x=208..266)!
    draw_bricks_warm(c, 268, 22, 52, 116, bw=12, bh=6)
    c.poly([(260, 12), (320, 12), (320, 24), (266, 24)], "RED_SH"); c.hline(266, 23, 54, "INK")
    # Glowing upper house window
    c.rect(282, 38, 22, 18, W_WOOD_DK)
    c.rect(284, 40, 18, 14, "FIRE_Y" if not daytime else DAY_LOW)
    c.vline(293, 40, 14, W_WOOD_SH); c.hline(284, 47, 18, W_WOOD_SH)
    # Arched Farm Door entering Kaela's Workshop (x=276..308, y=74..134)
    c.rect(275, 86, 34, 48, W_WOOD_DK); c.circle(292, 86, 17, W_WOOD_DK)
    c.rect(277, 86, 30, 48, W_WOOD_MID); c.circle(292, 86, 15, W_WOOD_MID)
    for px in (283, 291, 299):
        c.vline(px, 74, 60, W_WOOD_SH)
    c.circle(282, 108, 2.0, "GOLD_HI")
    # Stone stepping stones from Farm Door leftward toward garden
    for sx in (286, 268, 248, 212):
        c.ellipse(sx, 142, 6, 3, "STEEL_MID"); c.ellipse(sx, 141, 5, 2, "STEEL_HI")

    # Slanted Roof Overhang beside House Wall sheltering Furnace, Tool Shed & Chest! (x=206..270)
    c.rect(210, 82, 4, 56, W_WOOD_SH); c.rect(264, 72, 4, 66, W_WOOD_SH)
    c.poly([(204, 84), (268, 66), (268, 76), (204, 92)], "RED_SH")
    c.line(204, 84, 268, 66, "RED_MID", thickness=2); c.hline(204, 91, 64, "INK")

    # Under Roof (left half, x=214..238): Wooden Tool Shed Rack + Farm Chest!
    c.rect(216, 94, 22, 42, W_WOOD_DK); c.rect(218, 96, 18, 24, W_WOOD_SH)
    # Hanging watering can, rake & hoe inside shed!
    c.vline(222, 99, 14, W_WOOD_HI); c.hline(220, 99, 5, "STEEL_HI")
    c.vline(229, 98, 16, W_WOOD_HI); c.rect(227, 98, 4, 3, "GOLD_HI")
    # Iron-banded Farm Chest at bottom of Tool Shed (x=215..238, y=122..138)
    c.rect(215, 122, 22, 16, W_WOOD_MID); c.hline(215, 122, 22, W_WOOD_HI)
    c.rect(215, 127, 22, 2, "STEEL_DARK"); c.rect(224, 126, 4, 4, "GOLD_HI")
    c.hline(215, 138, 22, "INK")

    # Under Roof (right half beside house wall, x=240..266): Outdoor Brick Furnace / Farm Oven!
    draw_bricks_warm(c, 240, 86, 26, 52, bw=9, bh=5)
    c.rect(239, 102, 28, 4, W_WOOD_HI); c.hline(239, 102, 28, "INK")
    c.rect(245, 114, 16, 18, "INK"); c.ellipse(253, 114, 8, 4, "INK")
    c.rect(247, 124, 12, 6, "FIRE_R"); c.rect(249, 123, 8, 4, "FIRE_O"); c.p(253, 124, "FIRE_Y")
    # Simmering pot & bread loaf on oven ledge
    c.rect(243, 94, 10, 8, "STEEL_DARK"); c.hline(243, 94, 10, "STEEL_HI")
    c.ellipse(258, 98, 6, 3, "GOLD_MID"); c.ellipse(258, 97, 4, 2, "GOLD_HI")

    if not daytime:
        c.draw_glow(253, 122, 46, "FIRE_O", max_alpha=44, dither=True)
    return c


def gen_v3_basement_enchant_bg():
    """
    320x180 Pure 16-Bit V3 Underground Enchanting Cellar — Real Staircase + Richer Arcane Furniture (Points 7 & 23!):
      - Left (x=6..66): Descending Wooden & Stone Staircase synced with Workshop's Basement Staircase!
      - Center (x=86..236): Stone brick vault, inlaid golden arcane floor circle, glowing amethyst shelf,
        soul lanterns, Grindstone spot, 0..15 Bookshelves & Enchanting Table!
      - Right (x=244..314): Expanded Alchemist Book Pedestal, Potion Rack & Wall Scroll Tapestry!
    """
    c = PixelCanvas(320, 180, (34, 28, 48, 255))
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

    # Ceiling timber beams + stone pillars
    c.rect(0, 0, 320, 15, W_WOOD_DK); c.rect(0, 11, 320, 4, W_WOOD_SH); c.hline(0, 15, 320, "INK")
    for bx in (4, 80, 236, 310):
        c.rect(bx, 12, 6, 116, W_WOOD_DK); c.rect(bx + 1, 12, 3, 116, W_WOOD_SH)

    # Dark Slate Stone Flagstone Floor (y=128..180)
    c.rect(0, 128, 320, 52, (28, 24, 42, 255))
    for y in range(128, 180, 10):
        c.hline(0, y, 320, (18, 14, 28, 255)); c.hline(0, y + 1, 320, (44, 38, 62, 255))
        for x in range((y * 7) % 24, 320, 26):
            c.vline(x, y, 10, (18, 14, 28, 255))
    c.hline(0, 128, 320, "INK")

    # LEFT: Real Descending Wooden & Stone Basement Staircase synced w/ Workshop! (x=6..66)
    c.rect(8, 14, 48, 114, (22, 18, 34, 255))
    # Warm Workshop light spilling down from the upper-left doorway!
    c.draw_glow(20, 22, 36, "GOLD_HI", max_alpha=46, dither=True)
    # 10 crisp descending oak stair steps from top-left (x=10, y=32) down to floor (x=54, y=126)!
    for si in range(10):
        sx = 10 + si * 5
        sy = 34 + si * 9
        c.rect(sx, sy, 22, 9, W_WOOD_SH)
        c.rect(sx, sy, 22, 4, W_WOOD_MID)
        c.hline(sx, sy, 22, W_WOOD_HI)
        c.hline(sx, sy + 8, 22, "INK")
    # Slanted wooden handrail & banister posts
    c.line(12, 26, 66, 112, W_WOOD_HI, thickness=2)
    for px, py in [(20, 38), (38, 66), (56, 94), (66, 112)]:
        c.rect(px, py, 3, max(4, 130 - py), W_WOOD_MID)

    # Center Carpet & Inlaid Arcane Rune Trim
    c.rect(96, 134, 128, 28, "QUILT_SH"); c.rect(100, 136, 120, 24, "QUILT_MID")
    c.hline(100, 138, 120, "GOLD_MID"); c.hline(100, 157, 120, "GOLD_MID")
    c.ellipse(160, 148, 34, 7, "GOLD_HI"); c.ellipse(160, 148, 30, 5, "QUILT_MID")

    # Arcane Cyan Soul Lanterns + Glowing Amethyst Crystal Cluster on stone alcove shelf!
    for lx in (96, 224):
        c.vline(lx, 14, 18, "STEEL_DARK")
        c.rect(lx - 4, 32, 9, 2, "STEEL_SH")
        c.rect(lx - 3, 34, 7, 9, (118, 226, 255, 255)); c.rect(lx - 1, 36, 3, 5, "WHT_HI")
        c.rect(lx - 4, 43, 9, 2, "STEEL_SH")
        c.draw_glow(lx, 38, 42, (98, 186, 255, 255), max_alpha=46, dither=True)

    # Right Wall: Arcane Tapestry Banner + Alchemy Potion Shelf!
    c.rect(254, 24, 34, 34, (64, 36, 108, 255)); c.rect(257, 27, 28, 28, (88, 50, 148, 255))
    c.hline(253, 24, 36, "GOLD_HI"); c.circle(271, 40, 5, "GOLD_MID"); c.p(271, 40, (132, 232, 255, 255))
    c.rect(248, 72, 54, 4, W_WOOD_MID); c.hline(248, 72, 54, W_WOOD_HI)
    # Glowing potion vials & amethyst shard on shelf!
    for px, col in [(253, "RED_HI"), (261, (116, 226, 255, 255)), (269, (124, 238, 138, 255)), (277, (206, 132, 255, 255))]:
        c.rect(px, 64, 5, 8, col); c.p(px + 1, 65, "WHT_HI"); c.rect(px + 1, 62, 3, 2, W_WOOD_HI)
    c.poly([(288, 72), (291, 61), (295, 72)], (188, 118, 255, 255))
    c.poly([(293, 72), (297, 64), (300, 72)], (228, 186, 255, 255))

    # Right: Lapis & Enchanted Book Alcove Pedestal (x=246..300)
    c.rect(248, 114, 46, 24, W_WOOD_DK); c.rect(250, 116, 42, 20, W_WOOD_SH)
    c.rect(246, 110, 50, 5, W_WOOD_HI); c.hline(246, 110, 50, "INK")
    c.ellipse(262, 108, 7, 3, "STEEL_MID")
    c.circle(260, 106, 2.2, (42, 94, 236, 255)); c.circle(264, 106, 2.2, (116, 174, 255, 255))
    c.rect(274, 103, 14, 7, (142, 76, 228, 255)); c.hline(275, 104, 12, (226, 186, 255, 255))
    c.vline(280, 103, 7, "GOLD_HI")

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


def gen_v3_delivery_chest():
    """18x16 Compact Iron-Banded Oak Delivery Chest handed between inside & outside Pemaloe couriers!"""
    c = PixelCanvas(18, 16)
    c.rect(2, 3, 14, 11, W_WOOD_MID)
    c.rect(2, 3, 14, 4, W_WOOD_HI)
    c.rect(2, 7, 14, 2, "STEEL_DARK"); c.hline(2, 8, 14, "STEEL_SH")
    c.vline(4, 3, 11, "STEEL_SH"); c.vline(13, 3, 11, "STEEL_SH")
    c.rect(8, 6, 3, 4, "GOLD_HI"); c.p(9, 8, "INK")
    c.add_sel_outline("INK")
    return [c]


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
    meta["workshop_hub_bg_day"] = {"file": "workshop_hub_bg_day.png", "frameWidth": 480, "frameHeight": 180, "frames": 1, "cols": 1}

    hub_night = gen_v3_hub_bg(daytime=False)
    hub_night.img.save(out_dir / "workshop_hub_bg_night.png")
    hub_night.img.save(out_dir / "workshop_hub_bg.png")
    meta["workshop_hub_bg_night"] = {"file": "workshop_hub_bg_night.png", "frameWidth": 480, "frameHeight": 180, "frames": 1, "cols": 1}
    meta["workshop_hub_bg"]       = {"file": "workshop_hub_bg.png",       "frameWidth": 480, "frameHeight": 180, "frames": 1, "cols": 1}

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
    meta["bookshelf_prop"]  = pack_strip(gen_v3_bookshelf_prop(), out_dir / "bookshelf_prop.png")
    meta["trapdoor_prop"]   = pack_strip(gen_v3_trapdoor_prop(), out_dir / "trapdoor_prop.png")
    meta["grindstone_prop"] = pack_strip(gen_v3_grindstone_prop(), out_dir / "grindstone_prop.png")
    meta["delivery_chest"]  = pack_strip(gen_v3_delivery_chest(), out_dir / "delivery_chest.png")
    return meta

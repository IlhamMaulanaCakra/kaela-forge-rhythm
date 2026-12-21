"""
Generates pixel-art Workshop Hub background, zoomed Forge Stage background,
foreground Anvil, animated Workshop Props (furnace fire, bellows, quench splash/steam,
lantern, bed quilt, Zzz, Pemaloe penguin plushie), 4x5 forgeable Swords, and VFX/UI icons.
"""
import math
from pathlib import Path
from pixel_lib import PixelCanvas, PAL, pack_strip


def draw_bricks(c, x0, y0, w, h, dark="BRICK_DARK", mid="BRICK_MID", hi="BRICK_HI", bw=10, bh=5):
    c.rect(x0, y0, w, h, dark)
    row = 0
    for y in range(y0, y0 + h, bh):
        off = (bw // 2) if (row % 2 == 1) else 0
        for x in range(x0 - off, x0 + w, bw):
            bx0 = max(x0, x + 1)
            bx1 = min(x0 + w, x + bw)
            by0 = y + 1
            by1 = min(y0 + h, y + bh)
            if bx1 <= bx0 or by1 <= by0:
                continue
            tone = hi if ((x * 7 + y * 13) % 5 == 0) else mid
            c.rect(bx0, by0, bx1 - bx0, by1 - by0, tone)
            if by1 - by0 >= 2:
                c.hline(bx0, by0, bx1 - bx0, hi if tone == mid else "WALL_HI")
        row += 1


def draw_wood_planks(c, x0, y0, w, h, dark="FLOOR_DARK", mid="FLOOR_MID", hi="FLOOR_HI", ph=7):
    c.rect(x0, y0, w, h, dark)
    row = 0
    for y in range(y0, y0 + h, ph):
        c.rect(x0, y + 1, w, min(ph - 1, y0 + h - y - 1), mid)
        c.hline(x0, y + 1, w, hi)
        # Plank joints
        seam_off = (row * 23) % 44
        for sx in range(x0 + seam_off, x0 + w, 46):
            c.vline(sx, y, min(ph, y0 + h - y), dark)
            # tiny nail dots
            if sx + 2 < x0 + w and y + 3 < y0 + h:
                c.p(sx + 2, y + 3, dark)
            if sx - 2 >= x0 and y + 3 < y0 + h:
                c.p(sx - 2, y + 3, dark)
        row += 1


def draw_anvil_sprite(flash=False):
    """128x64 foreground anvil on a heavy banded oak stump (for zoomed Forge Stage)."""
    c = PixelCanvas(128, 64)
    # Heavy oak stump base (centered x=64, y=34..62)
    c.rect(36, 36, 56, 26, "WOOD_MID")
    c.rect(36, 36, 12, 26, "WOOD_HI")
    c.rect(76, 36, 16, 26, "WOOD_SH")
    # Vertical bark/grain lines
    for gx in (42, 50, 59, 68, 79, 86):
        c.vline(gx, 37, 24, "WOOD_SH" if gx < 75 else "WOOD_DARK")
    # Iron reinforcing bands around stump
    for by in (42, 55):
        c.rect(35, by, 58, 3, "STEEL_SH")
        c.hline(35, by, 58, "STEEL_HI")
        for rx in (40, 54, 70, 84):
            c.p(rx, by + 1, "STEEL_SPARK")
    # Stump outline
    c.hline(35, 36, 58, "INK")
    c.vline(35, 36, 26, "INK")
    c.vline(92, 36, 26, "INK")

    # Massive Blacksmith Horned Anvil (top working face y=14, x=24..102)
    s_hi = "FIRE_W" if flash else "STEEL_HI"
    s_mid = "FIRE_Y" if flash else "STEEL_MID"
    s_sh = "STEEL_HI" if flash else "STEEL_SH"
    s_dk = "STEEL_MID" if flash else "STEEL_DARK"

    # Anvil feet resting on stump
    c.poly([(34, 37), (94, 37), (86, 31), (42, 31)], s_dk)
    c.hline(36, 36, 56, "INK")
    # Anvil waist
    c.poly([(44, 32), (84, 32), (80, 22), (48, 22)], s_sh)
    c.rect(50, 23, 12, 8, s_mid)
    # Main top block
    c.rect(34, 14, 62, 10, s_mid)
    # Left tapered horn (classic blacksmith horn)
    c.poly([(8, 17), (35, 14), (35, 23), (18, 22)], s_mid)
    c.poly([(9, 17), (35, 14), (35, 17), (16, 18)], s_hi)
    # Right heel & hardy hole
    c.poly([(96, 14), (116, 14), (112, 22), (96, 23)], s_sh)
    c.rect(96, 14, 18, 3, s_hi)
    # Bright flat working face along y=14..16
    c.rect(34, 14, 64, 3, s_hi)
    c.hline(36, 14, 60, "STEEL_SPARK" if not flash else "FIRE_W")
    # Hardy/pritchel hole detail on right heel
    c.rect(101, 15, 4, 2, "INK")
    # Crisp shaded underside lip
    c.hline(34, 23, 62, s_dk)
    c.add_sel_outline("INK")
    return c


def gen_workshop_hub_bg():
    """320x180 cozy pixel-art Blacksmith Workshop Hub (Melatonin dusk + warm forge)."""
    c = PixelCanvas(320, 180, "WALL_DARK")

    # 1. Back wall masonry + wainscoting
    draw_bricks(c, 0, 14, 320, 114, "WALL_DARK", "WALL_MID", "WALL_HI", bw=16, bh=8)
    # Wooden horizontal dado rail & lower wall paneling
    c.rect(0, 96, 320, 32, "WOOD_DARK")
    for px in range(0, 320, 12):
        c.rect(px + 1, 99, 10, 27, "WOOD_SH")
        c.vline(px + 2, 99, 27, "WOOD_MID")
    c.rect(0, 94, 320, 4, "WOOD_MID")
    c.hline(0, 94, 320, "WOOD_HI")

    # Exposed timber ceiling rafters & vertical support beams
    c.rect(0, 0, 320, 16, "WOOD_DARK")
    c.rect(0, 12, 320, 4, "WOOD_SH")
    c.hline(0, 15, 320, "INK")
    for bx in (4, 106, 214, 308):
        c.rect(bx, 12, 8, 116, "WOOD_DARK")
        c.rect(bx + 1, 12, 5, 116, "WOOD_SH")
        c.vline(bx + 2, 12, 116, "WOOD_MID")

    # 2. Starry Melatonin Dusk Window (x=28..88, y=28..76) above bed!
    wx, wy, ww, wh = 26, 26, 62, 46
    c.rect(wx - 3, wy - 3, ww + 6, wh + 6, "WOOD_DARK")
    c.rect(wx - 2, wy - 2, ww + 4, wh + 4, "WOOD_MID")
    # Night sky gradient with dithering
    c.rect(wx, wy, ww, 16, "SKY_TOP")
    c.rect_dither(wx, wy + 14, ww, 6, "SKY_TOP", "SKY_MID", 0.5)
    c.rect(wx, wy + 20, ww, 14, "SKY_MID")
    c.rect_dither(wx, wy + 32, ww, 6, "SKY_MID", "SKY_LOW", 0.5)
    c.rect(wx, wy + 38, ww, 8, "SKY_LOW")
    # Crescent moon & twinkling stars
    c.circle(wx + 46, wy + 12, 6, "STAR")
    c.circle(wx + 49, wy + 10, 5, "SKY_TOP")
    for sx, sy, big in [(wx + 10, wy + 8, True), (wx + 24, wy + 14, False),
                        (wx + 18, wy + 26, False), (wx + 36, wy + 22, True),
                        (wx + 53, wy + 28, False), (wx + 8, wy + 31, False)]:
        c.p(sx, sy, "STAR")
        if big:
            for ddx, ddy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                c.p(sx + ddx, sy + ddy, "GOLD_HI")
    # Distant starry village silhouette in window
    c.rect(wx, wy + 40, ww, 6, "INK")
    c.poly([(wx + 8, wy + 40), (wx + 16, wy + 33), (wx + 24, wy + 40)], "INK")
    c.p(wx + 16, wy + 38, "GOLD_HI")
    # Window muntins & sill
    c.rect(wx + ww // 2 - 1, wy, 3, wh, "WOOD_SH")
    c.rect(wx, wy + wh // 2 - 1, ww, 3, "WOOD_SH")
    c.rect(wx - 4, wy + wh + 2, ww + 8, 4, "WOOD_HI")
    c.hline(wx - 4, wy + wh + 5, ww + 8, "INK")

    # 3. Cozy Workshop Wooden Plank Floor (y=128..180)
    draw_wood_planks(c, 0, 128, 320, 52, "FLOOR_DARK", "FLOOR_MID", "FLOOR_HI", ph=8)
    c.hline(0, 128, 320, "INK")

    # Woven cozy rug under the bed & center
    c.rect(14, 146, 86, 18, "QUILT_SH")
    c.rect(17, 148, 80, 14, "QUILT_MID")
    c.hline(17, 150, 80, "GOLD_MID")
    c.hline(17, 159, 80, "GOLD_MID")

    # 4. Cozy Bed on the Left (x=16..84, y=104..148) — Kaela can walk here & sleep!
    # Headboard & footboard
    c.rect(14, 96, 8, 50, "WOOD_MID")
    c.rect(15, 97, 3, 48, "WOOD_HI")
    c.rect(14, 94, 10, 4, "WOOD_HI")
    c.rect(76, 114, 7, 32, "WOOD_MID")
    c.rect(77, 115, 3, 30, "WOOD_HI")
    # Bed frame & mattress
    c.rect(20, 122, 58, 16, "WOOD_SH")
    c.rect(21, 114, 56, 12, "BED_PIL_SH")
    c.rect(22, 113, 54, 6, "BED_PIL_HI")
    # Fluffy pillow on left
    c.ellipse(30, 114, 9, 5, "BED_PIL_HI")
    c.ellipse(30, 116, 8, 3, "BED_PIL_SH")
    # Crimson-berry quilt base (tucked neatly; Kaela's bed quilt overlay layers over her when sleeping)
    c.rect(36, 114, 41, 20, "QUILT_MID")
    c.rect(36, 114, 41, 4, "QUILT_HI")
    c.rect(36, 130, 41, 4, "QUILT_SH")
    # Folded white sheet trim
    c.rect(34, 114, 5, 19, "WHT_HI")
    c.vline(38, 114, 19, "WHT_SH")
    # Bed outline details
    c.hline(14, 146, 69, "INK")

    # 5. Sword Trophy Rack + Practice Mode Desk/Shelf (x=118..198)
    # Upper wooden shelf with ingots & blueprints
    c.rect(118, 42, 86, 5, "WOOD_MID")
    c.hline(118, 42, 86, "WOOD_HI")
    c.hline(118, 47, 86, "INK")
    # Stacked gold/iron ingots on shelf
    for ix, col_hi, col_mid in [(124, "GOLD_HI", "GOLD_MID"), (136, "GOLD_HI", "GOLD_MID"),
                                (130, "GOLD_SPARK", "GOLD_HI"), (152, "STEEL_HI", "STEEL_MID"),
                                (164, "STEEL_HI", "STEEL_MID")]:
        c.poly([(ix, 42), (ix + 10, 42), (ix + 8, 37), (ix + 2, 37)], col_mid)
        c.hline(ix + 2, 37, 6, col_hi)
    # Little potion/oil bottle on shelf
    c.rect(182, 33, 7, 9, "WAT_MID")
    c.rect(184, 30, 3, 3, "WOOD_HI")
    c.p(184, 35, "WAT_HI")

    # Sword Trophy Display Board (x=122..196, y=56..92)
    c.rect(122, 56, 74, 34, "WOOD_DARK")
    c.rect(124, 58, 70, 30, "WOOD_SH")
    c.hline(124, 58, 70, "WOOD_MID")
    # 4 horizontal wooden sword pegs (game fills with earned swords!)
    for ry in (63, 70, 77, 84):
        c.rect(134, ry, 4, 2, "WOOD_HI")
        c.rect(180, ry, 4, 2, "WOOD_HI")

    # Little wooden stool for Pemaloe penguin plushie (x=90..108, y=126..142)
    c.rect(90, 126, 16, 4, "WOOD_HI")
    c.rect(92, 130, 3, 12, "WOOD_SH")
    c.rect(101, 130, 3, 12, "WOOD_SH")
    c.hline(92, 135, 12, "WOOD_MID")

    # 6. Anvil & Water Quench Barrel (Right-Center: x=186..248)
    # Water quench barrel (x=176..200, y=112..142)
    c.rect(176, 114, 24, 28, "WOOD_MID")
    c.rect(176, 114, 6, 28, "WOOD_HI")
    c.rect(194, 114, 6, 28, "WOOD_SH")
    for hy in (119, 134):
        c.rect(175, hy, 26, 3, "STEEL_SH")
        c.hline(175, hy, 26, "STEEL_HI")
    # Glowing blue water surface inside barrel top
    c.ellipse(188, 114, 11, 3, "WAT_MID")
    c.ellipse(188, 113, 8, 2, "WAT_HI")
    c.hline(176, 142, 24, "INK")

    # Hub Anvil on oak stump (x=212..246, y=114..144)
    c.rect(220, 126, 18, 18, "WOOD_MID")
    c.rect(220, 126, 5, 18, "WOOD_HI")
    c.rect(219, 132, 20, 2, "STEEL_SH")
    c.rect(219, 139, 20, 2, "STEEL_SH")
    # Anvil head
    c.poly([(208, 118), (222, 116), (244, 116), (242, 122), (220, 122)], "STEEL_MID")
    c.hline(214, 116, 29, "STEEL_HI")
    c.hline(222, 116, 20, "STEEL_SPARK")
    c.rect(223, 122, 12, 5, "STEEL_SH")
    c.hline(218, 144, 22, "INK")

    # 7. Scorching Brick Forge Chimney & Hearth (Far Right: x=254..320)
    # Chimney hood rising to ceiling
    c.poly([(264, 12), (318, 12), (318, 66), (254, 66)], "BRICK_DARK")
    draw_bricks(c, 264, 14, 54, 52, "BRICK_DARK", "BRICK_MID", "BRICK_HI", bw=12, bh=6)
    # Heavy stone mantel ledge
    c.rect(250, 64, 70, 6, "STEEL_SH")
    c.hline(250, 64, 70, "STEEL_HI")
    # Forge lower brick hearth base (y=70..146)
    draw_bricks(c, 254, 70, 66, 76, "BRICK_DARK", "BRICK_MID", "BRICK_HI", bw=12, bh=6)
    # Dark arched firebox opening (x=264..308, y=76..114) — animated fire layers here!
    c.rect(264, 80, 44, 34, "INK")
    c.ellipse(286, 82, 22, 10, "INK")
    # Glowing bed of hot coals at bottom of hearth
    c.rect(266, 106, 40, 8, "FIRE_D")
    for cx_p in range(268, 304, 5):
        c.ellipse(cx_p, 109 + (cx_p % 2), 3, 2, "FIRE_R")
        c.p(cx_p, 108, "FIRE_O")
    # Coal pile at base of hearth
    for dx, dy, r in [(262, 142, 5), (270, 143, 6), (278, 144, 5), (266, 139, 4)]:
        c.circle(dx, dy, r, "BLK_SH")
        c.p(dx - 1, dy - 1, "BLK_HI")

    # Hanging forge tools on back wall near anvil (x=224..248, y=42..80)
    c.rect(222, 46, 26, 3, "WOOD_MID")
    # Hanging tongs
    c.vline(229, 49, 22, "STEEL_MID")
    c.vline(231, 49, 22, "STEEL_SH")
    c.rect(228, 49, 5, 4, "STEEL_HI")
    # Hanging spare hammer
    c.vline(241, 49, 20, "WOOD_MID")
    c.rect(237, 66, 9, 5, "STEEL_MID")
    c.hline(237, 66, 9, "STEEL_HI")

    # 8. Warm Atmospheric Lighting (Forge Glow + Moonbeam + Hanging Lantern Fixtures)
    # Hanging chains & lantern frames (lights animated by prop overlay)
    for lx in (74, 160, 232):
        c.vline(lx, 12, 14, "STEEL_DARK")
        c.rect(lx - 4, 26, 9, 2, "STEEL_SH")
        c.rect(lx - 3, 28, 7, 8, "GOLD_SH")
        c.rect(lx - 4, 36, 9, 2, "STEEL_SH")
        c.draw_glow(lx, 32, 28, "FIRE_Y", max_alpha=36, dither=True)

    # Strong warm orange forge radiance spilling across anvil & wooden floor!
    c.draw_glow(284, 98, 78, "FIRE_O", max_alpha=54, dither=True)
    c.draw_glow(260, 132, 62, "FIRE_R", max_alpha=36, dither=True)
    # Soft cool lavender moonlight spilling onto bed!
    c.draw_glow(56, 86, 48, "SKY_LOW", max_alpha=34, dither=True)

    return c


def gen_forge_stage_bg():
    """
    320x180 zoomed-in Melatonin-style Forge Rhythm Stage!
    Left: Scorching Brick Furnace + Bellows anchor (x=0..96)
    Center: Cozy warm dusk-lit workshop space for HUGE 112x112 Kaela + Foreground Anvil
    Right: Water Quench Barrel/Trough (x=232..314) + Tool rack
    """
    c = PixelCanvas(320, 180, "WALL_DARK")

    # Warm dusky brick workshop back wall (slightly darkened so Kaela & glowing steel POP!)
    draw_bricks(c, 0, 14, 320, 136, "WALL_DARK", "WALL_MID", "BRICK_DARK", bw=18, bh=9)

    # Top timber beam & starry high clerestory window behind Kaela (Melatonin dreamy mood!)
    c.rect(0, 0, 320, 16, "WOOD_DARK")
    c.rect(0, 13, 320, 3, "WOOD_SH")
    wx, wy, ww, wh = 128, 22, 82, 34
    c.rect(wx - 3, wy - 3, ww + 6, wh + 6, "WOOD_DARK")
    c.rect(wx - 2, wy - 2, ww + 4, wh + 4, "WOOD_SH")
    c.rect(wx, wy, ww, 14, "SKY_TOP")
    c.rect_dither(wx, wy + 12, ww, 6, "SKY_TOP", "SKY_MID", 0.5)
    c.rect(wx, wy + 18, ww, 16, "SKY_MID")
    # Stars & soft moon
    c.circle(wx + 66, wy + 11, 5, "STAR")
    c.circle(wx + 69, wy + 9, 4, "SKY_TOP")
    for sx, sy in [(wx + 12, wy + 9), (wx + 28, wy + 15), (wx + 44, wy + 8),
                   (wx + 20, wy + 24), (wx + 52, wy + 22)]:
        c.p(sx, sy, "STAR")
    c.rect(wx + ww // 2 - 1, wy, 2, wh, "WOOD_DARK")
    c.rect(wx - 4, wy + wh + 2, ww + 8, 3, "WOOD_MID")

    # Subtle background tool rack on upper right wall (x=234..304, y=32..72)
    c.rect(236, 40, 68, 4, "WOOD_SH")
    c.hline(236, 40, 68, "WOOD_MID")
    # Decorative blueprints & ingots
    c.rect(242, 48, 24, 18, "WAT_DARK")
    c.rect(244, 50, 20, 14, "WAT_SH")
    c.line(248, 60, 260, 53, "WAT_HI")
    c.line(252, 55, 256, 59, "WAT_HI")
    for ix in (274, 286):
        c.poly([(ix, 40), (ix + 10, 40), (ix + 8, 35), (ix + 2, 35)], "GOLD_MID")
        c.hline(ix + 2, 35, 6, "GOLD_HI")

    # Workshop plank floor / workbench surface below y=136
    draw_wood_planks(c, 0, 136, 320, 44, "FLOOR_DARK", "FLOOR_MID", "FLOOR_HI", ph=9)
    c.hline(0, 136, 320, "INK")

    # LEFT: Massive Zoomed Scorching Brick Furnace Hearth (x=0..92, y=14..176)
    draw_bricks(c, 0, 16, 86, 46, "BRICK_DARK", "BRICK_MID", "BRICK_HI", bw=14, bh=7)
    # Heavy stone hood lip
    c.rect(0, 58, 94, 8, "STEEL_DARK")
    c.rect(0, 59, 92, 5, "STEEL_SH")
    c.hline(0, 59, 92, "STEEL_HI")
    # Hearth brick pillar & side wall
    draw_bricks(c, 0, 66, 90, 108, "BRICK_DARK", "BRICK_MID", "BRICK_HI", bw=14, bh=7)
    # Huge glowing arched furnace mouth facing Kaela! (x=10..80, y=72..126)
    c.rect(10, 82, 70, 44, "INK")
    c.ellipse(45, 84, 35, 16, "INK")
    # Inner glowing brick lining inside furnace arch
    c.rect(14, 86, 62, 38, "FIRE_D")
    c.ellipse(45, 88, 31, 13, "FIRE_D")
    # Glowing molten coal bed inside furnace mouth
    c.rect(14, 114, 62, 12, "FIRE_R")
    for cx_p in range(18, 74, 6):
        c.ellipse(cx_p, 117 + (cx_p % 2), 4, 3, "FIRE_O")
        c.p(cx_p, 116, "FIRE_Y")
    # Stone hearth sill ledge sticking out toward anvil
    c.rect(4, 124, 88, 6, "STEEL_SH")
    c.hline(4, 124, 88, "STEEL_HI")
    c.hline(4, 130, 88, "INK")

    # RIGHT: Zoomed Water Quench Barrel/Trough (x=236..308, y=104..168)
    # Heavy oak stave trough with iron bands
    c.rect(238, 110, 68, 56, "WOOD_MID")
    c.rect(238, 110, 14, 56, "WOOD_HI")
    c.rect(290, 110, 16, 56, "WOOD_SH")
    for sx in (248, 258, 270, 282, 294):
        c.vline(sx, 112, 52, "WOOD_SH" if sx < 285 else "WOOD_DARK")
    # Iron hoops with rivets
    for hy in (122, 150):
        c.rect(236, hy, 72, 5, "STEEL_SH")
        c.hline(236, hy, 72, "STEEL_HI")
        c.hline(236, hy + 4, 72, "INK")
        for rx in (244, 260, 278, 296):
            c.p(rx, hy + 2, "STEEL_SPARK")
    # Trough wooden rim & shimmering teal-blue water interior!
    c.ellipse(272, 110, 35, 9, "WOOD_DARK")
    c.ellipse(272, 110, 32, 7, "WAT_DARK")
    c.ellipse(272, 111, 29, 6, "WAT_SH")
    c.ellipse(272, 111, 24, 4, "WAT_MID")
    c.hline(256, 110, 24, "WAT_HI")
    c.hline(262, 112, 14, "WAT_HI")
    # Crisp base outline
    c.hline(238, 166, 68, "INK")

    # Cozy ambient forge fire glow radiating rightward onto the workspace + soft cool quench sheen
    c.draw_glow(56, 104, 108, "FIRE_O", max_alpha=58, dither=True)
    c.draw_glow(74, 112, 60, "FIRE_Y", max_alpha=34, dither=True)
    c.draw_glow(272, 108, 42, "WAT_MID", max_alpha=24, dither=True)
    # Soft warm overhead lamp glow above Kaela
    c.draw_glow(166, 36, 74, "GOLD_MID", max_alpha=20, dither=True)

    return c


def gen_furnace_fire_sheet():
    """
    12 frames of 64x48 scorching furnace fire (rows/states packed as 12 horizontal frames):
    0..3: Low glowing embers
    4..7: Medium stoked fire
    8..11: Roaring white-hot blaze!
    """
    frames = []
    for state in range(3):
        for f in range(4):
            c = PixelCanvas(64, 48)
            phase = f * math.pi / 2.0
            height_scale = [0.45, 0.78, 1.05][state]
            # Base glowing coal bed
            c.ellipse(32, 43, 26, 5, "FIRE_R")
            c.ellipse(32, 43, 20, 4, "FIRE_O")
            # Multi-tongue animated pixel flames
            tongues = [
                (16, 14, 0.0), (24, 22, 1.2), (32, 27, 2.3),
                (40, 23, 0.7), (48, 15, 1.9),
            ]
            for tx, th, off in tongues:
                h = th * height_scale + math.sin(phase + off) * (3 + state * 2)
                sway = math.cos(phase + off * 1.3) * (2.2 + state)
                # Outer crimson-orange flame tongue
                pts = [
                    (tx - 7 - state, 44),
                    (tx + 7 + state, 44),
                    (tx + sway + 3, 44 - h * 0.55),
                    (tx + sway * 1.4, 44 - h),
                    (tx + sway - 3, 44 - h * 0.55),
                ]
                c.poly(pts, "FIRE_R")
                # Inner bright orange flame
                pts2 = [
                    (tx - 5, 44),
                    (tx + 5, 44),
                    (tx + sway * 1.1, 44 - h * 0.76),
                ]
                c.poly(pts2, "FIRE_O")
                # Core yellow flame
                if state >= 1 or tx == 32:
                    pts3 = [
                        (tx - 3, 44),
                        (tx + 3, 44),
                        (tx + sway * 0.7, 44 - h * 0.52),
                    ]
                    c.poly(pts3, "FIRE_Y")
                # White-hot blinding core when roaring!
                if state == 2 and abs(tx - 32) <= 10:
                    c.ellipse(tx + sway * 0.3, 40, 4, max(3, int(h * 0.25)), "FIRE_W")
            # Rising sparks/embers
            for ei in range(3 + state * 3):
                ex = 14 + ((ei * 11 + f * 7) % 36)
                ey = int(40 - ((ei * 9 + f * 10) % int(22 + state * 12)))
                c.p(ex, ey, "FIRE_W" if state == 2 and ei % 2 == 0 else "FIRE_Y")
            frames.append(c)
    return frames


def gen_bellows_sheet():
    """4 frames of 48x36 mounted forge bellows (resting, raised/inhale, pushed/squeeze, blast!)."""
    frames = []
    openings = [8, 15, 4, 6]
    for i, op in enumerate(openings):
        c = PixelCanvas(48, 36)
        # Iron nozzle pointing left into furnace wall (x=2..14, y=22)
        c.poly([(2, 21), (14, 19), (14, 25), (2, 23)], "STEEL_MID")
        c.hline(3, 21, 10, "STEEL_HI")
        # Accordion leather folds between top & bottom boards
        top_y = 22 - op
        bot_y = 24 + op // 3
        c.poly([(13, 20), (36, top_y), (36, bot_y), (13, 24)], "WOOD_SH")
        # Accordion ribs
        for ry in range(top_y + 2, bot_y, 3):
            c.line(15, 22, 35, ry, "WOOD_DARK")
        # Bottom wooden board (fixed)
        c.poly([(13, 24), (40, bot_y), (40, bot_y + 3), (13, 26)], "WOOD_MID")
        # Top hinged wooden board + handle extending right (for Kaela to pump!)
        c.poly([(13, 20), (44, top_y - 2), (44, top_y + 1), (13, 22)], "WOOD_HI")
        c.poly([(36, top_y - 2), (45, top_y - 3), (45, top_y), (36, top_y + 1)], "RED_MID")
        # Rivet dots on leather
        for rx in (20, 27, 33):
            c.p(rx, top_y + 1, "GOLD_HI")
        # Air blast puff on frame 2 & 3!
        if i in (2, 3):
            for px_o, py_o in [(0, 21), (1, 19), (1, 24), (3, 18), (3, 25)]:
                c.p(px_o, py_o, "FIRE_W" if i == 2 else "FIRE_Y")
        c.add_sel_outline("INK")
        frames.append(c)
    return frames


def gen_quench_fx_sheet():
    """8 frames of 64x64 water quench plunge splash + billowing pixel steam cloud!"""
    frames = []
    for f in range(8):
        c = PixelCanvas(64, 64)
        # Base splash droplets (frames 0..3)
        if f <= 3:
            spread = 6 + f * 6
            h_drop = [10, 20, 24, 16][f]
            for side in (-1, 1):
                c.capsule(32 + side * 4, 54, 32 + side * spread, 54 - h_drop, 2 - f * 0.3, "WAT_HI")
                c.circle(32 + side * (spread + 3), 52 - h_drop // 2, 2, "WAT_MID")
            c.ellipse(32, 55, 10 + f * 3, 3, "WAT_HI")
        # Billowing cozy pixel steam clouds rising up! (frames 1..7)
        if f >= 1:
            t = (f - 1) / 6.0
            puffs = [
                (32, 52 - t * 34, 9 + t * 5),
                (22 - t * 8, 50 - t * 28, 7 + t * 4),
                (42 + t * 8, 49 - t * 30, 8 + t * 4),
                (30 + math.sin(f) * 4, 44 - t * 36, 7 + t * 3),
                (37 - math.sin(f) * 3, 54 - t * 22, 6 + t * 2),
            ]
            # Fade out on last 2 frames by shrinking / dithering
            scale = 1.0 if f < 6 else (0.7 if f == 6 else 0.4)
            for px, py, r in puffs:
                rr = max(2, r * scale)
                c.circle(px, py + 1, rr, "STM_SH")
                c.circle(px, py, rr * 0.85, "STM_MID")
                c.circle(px - rr * 0.25, py - rr * 0.25, rr * 0.55, "STM_HI")
        frames.append(c)
    return frames


def gen_pemaloe_sheet():
    """4 frames of 20x24 cute Pemaloe / Penguin plushie (idle bob + happy beat hop!)."""
    frames = []
    for f in range(4):
        c = PixelCanvas(20, 24)
        dy = [0, 1, -2, 0][f]
        wing = [0, 0, -2, -1][f]
        # Shadow
        c.ellipse(10, 21, 6, 2, "SHADOW")
        # Feet
        c.rect(6, 19 + min(0, dy), 3, 2, "GOLD_MID")
        c.rect(11, 19 + min(0, dy), 3, 2, "GOLD_MID")
        # Chubby penguin body (black back, white belly — matches Kaela's palette!)
        c.ellipse(10, 13 + dy, 6, 7, "BLK_MID")
        c.ellipse(10, 14 + dy, 4, 5, "WHT_HI")
        # Flippers
        c.ellipse(4, 13 + dy + wing, 2, 3, "BLK_HI")
        c.ellipse(16, 13 + dy + wing, 2, 3, "BLK_HI")
        # Cute beak & eyes
        c.rect(9, 11 + dy, 3, 2, "GOLD_HI")
        if f == 2:
            # Happy ^_^ eyes on hop!
            c.hline(6, 9 + dy, 2, "EYE_MID")
            c.hline(12, 9 + dy, 2, "EYE_MID")
        else:
            c.p(7, 9 + dy, "EYE_MID")
            c.p(13, 9 + dy, "EYE_MID")
            c.p(7, 8 + dy, "EYE_W")
            c.p(13, 8 + dy, "EYE_W")
        # Tiny red headband nod to Kaela!
        c.hline(6, 6 + dy, 9, "RED_MID")
        c.p(10, 6 + dy, "RED_HI")
        c.add_sel_outline("INK")
        frames.append(c)
    return frames


def gen_bed_quilt_and_zzz():
    """Bed quilt overlay (44x22) for tucking Kaela under + 4-frame Zzz bubble sheet (24x24)."""
    q = PixelCanvas(44, 22)
    q.rect(2, 2, 40, 18, "QUILT_MID")
    q.rect(2, 2, 40, 4, "QUILT_HI")
    q.rect(2, 16, 40, 4, "QUILT_SH")
    # Folded white top edge
    q.rect(1, 2, 5, 18, "WHT_HI")
    q.vline(5, 2, 18, "WHT_SH")
    # Cute diamond stitch pattern
    for sx in range(10, 38, 8):
        q.p(sx, 9, "QUILT_HI")
        q.p(sx + 4, 13, "QUILT_SH")
    q.add_sel_outline("INK")

    zzz_frames = []
    for f in range(4):
        c = PixelCanvas(24, 24)
        lift = f * 3
        # Small z
        c.hline(4, 18 - lift // 2, 4, "BED_PIL_HI")
        c.line(7, 18 - lift // 2, 4, 21 - lift // 2, "BED_PIL_HI")
        c.hline(4, 21 - lift // 2, 4, "BED_PIL_HI")
        # Big Z
        y2 = max(2, 12 - lift)
        c.hline(12, y2, 6, "STAR")
        c.line(17, y2, 12, y2 + 5, "STAR")
        c.hline(12, y2 + 5, 6, "STAR")
        c.add_sel_outline("INK")
        zzz_frames.append(c)
    return q, zzz_frames


def gen_swords_sheet():
    """
    4 Swords x 5 Progression/Heat States = 20 sprites of 48x24 each!
    Packed as 5 columns x 4 rows (240x96 PNG):
      Row 0: Iron Shortsword
      Row 1: Crimson Katana
      Row 2: Obsidian Greatsword
      Row 3: Kovalskia Starlight Masterwork
      Col 0: Raw Ingot / Blank
      Col 1: Heated Cherry-Red in Furnace
      Col 2: Semi-Hammered Glowing Orange
      Col 3: Forged White-Hot Ready to Quench!
      Col 4: Tempered Gleaming Finished Blade!
    """
    fw, fh = 48, 24
    sheet = PixelCanvas(fw * 5, fh * 4)

    for sword_id in range(4):
        for stage in range(5):
            c = PixelCanvas(fw, fh)
            # Determine blade palette based on heat stage (0..3) or finished sword identity (4)
            if stage == 0:
                b_hi, b_mid, b_sh = "STEEL_MID", "STEEL_SH", "STEEL_DARK"
            elif stage == 1:
                b_hi, b_mid, b_sh = "FIRE_O", "FIRE_R", "FIRE_D"
            elif stage == 2:
                b_hi, b_mid, b_sh = "FIRE_Y", "FIRE_O", "FIRE_R"
            elif stage == 3:
                b_hi, b_mid, b_sh = "FIRE_W", "FIRE_Y", "FIRE_O"
            else:
                if sword_id == 0:  # Iron Shortsword
                    b_hi, b_mid, b_sh = "STEEL_SPARK", "STEEL_HI", "STEEL_MID"
                elif sword_id == 1:  # Crimson Katana
                    b_hi, b_mid, b_sh = "RED_SPARK", "STEEL_SPARK", "RED_MID"
                elif sword_id == 2:  # Obsidian Greatsword
                    b_hi, b_mid, b_sh = "OBS_HI", "OBS_MID", "OBS_SH"
                else:  # Kovalskia Starlight Masterwork
                    b_hi, b_mid, b_sh = "STAR_HI", "GOLD_HI", "STAR_MID"

            if stage == 0:
                # Raw rough metal ingot bar
                c.poly([(11, 15), (37, 15), (34, 9), (14, 9)], b_mid)
                c.hline(14, 9, 20, b_hi)
                c.hline(11, 15, 26, b_sh)
                if sword_id == 2:
                    c.p(20, 12, "OBS_HI"); c.p(28, 12, "OBS_HI")
                elif sword_id == 3:
                    c.p(19, 12, "GOLD_HI"); c.p(25, 11, "STAR_MID"); c.p(30, 12, "GOLD_HI")
            elif stage == 1:
                # Heated glowing rough bar
                c.poly([(9, 15), (39, 15), (36, 9), (12, 9)], b_mid)
                c.hline(12, 10, 24, b_hi)
                c.hline(10, 14, 28, b_sh)
            elif stage == 2:
                # Half-drawn glowing sword blank (tapered tip + rough tang)
                c.rect(6, 11, 8, 3, "STEEL_SH")  # tang
                c.poly([(14, 9), (38, 10), (43, 12), (38, 14), (14, 15)], b_mid)
                c.hline(15, 11, 25, b_hi)
                c.hline(15, 14, 23, b_sh)
            else:
                # Full sword geometry (stage 3 white-hot OR stage 4 finished tempered!)
                hilt_col = "WOOD_MID" if sword_id == 0 else ("RED_MID" if sword_id == 1 else ("BLK_MID" if sword_id == 2 else "RED_HI"))
                guard_col = "GOLD_MID" if sword_id in (0, 3) else ("GOLD_HI" if sword_id == 1 else "GOLD_SH")

                if sword_id == 0:  # Iron Shortsword
                    c.rect(5, 11, 8, 3, hilt_col)
                    c.circle(5, 12, 2, guard_col)
                    c.rect(13, 7, 3, 11, guard_col)
                    c.poly([(16, 9), (37, 9), (43, 12), (37, 15), (16, 15)], b_mid)
                    c.hline(16, 10, 22, b_hi)
                    c.hline(16, 14, 21, b_sh)
                elif sword_id == 1:  # Crimson Katana (sleek curved!)
                    c.rect(4, 12, 10, 3, hilt_col)
                    for wx in (6, 9, 12):
                        c.p(wx, 13, "GOLD_HI")
                    c.rect(14, 9, 2, 8, guard_col)
                    # Curved katana blade
                    c.poly([(16, 11), (32, 10), (44, 7), (43, 11), (32, 14), (16, 14)], b_mid)
                    c.line(16, 11, 42, 8, b_hi)
                    c.line(17, 14, 42, 11, b_sh)
                elif sword_id == 2:  # Obsidian Greatsword (heavy broadblade!)
                    c.rect(3, 11, 9, 3, hilt_col)
                    c.rect(12, 5, 4, 15, guard_col)
                    c.poly([(16, 7), (38, 7), (45, 12), (38, 17), (16, 17)], b_mid)
                    c.hline(16, 8, 23, b_hi)
                    c.hline(16, 16, 22, b_sh)
                    c.hline(18, 12, 18, "GOLD_HI" if stage == 4 else "FIRE_W")
                else:  # Kovalskia Starlight Masterwork (legendary golden/red-gemmed blade!)
                    c.rect(4, 11, 8, 3, hilt_col)
                    c.circle(4, 12, 2, "GOLD_HI")
                    c.poly([(11, 5), (16, 8), (16, 16), (11, 19), (14, 12)], "GOLD_HI")
                    c.p(13, 12, "RED_HI")
                    c.poly([(16, 8), (37, 8), (45, 12), (37, 16), (16, 16)], b_mid)
                    c.hline(16, 9, 23, b_hi)
                    c.hline(16, 15, 22, b_sh)
                    c.hline(17, 12, 20, "FIRE_W" if stage == 3 else "STAR_HI")

            # Add sparkle stars on white-hot (3) and finished (4)
            if stage == 4:
                for sx, sy in [(25, 6), (39, 17)]:
                    c.p(sx, sy, "STAR")
                    c.p(sx - 1, sy, "GOLD_HI")
                    c.p(sx + 1, sy, "GOLD_HI")
                    c.p(sx, sy - 1, "GOLD_HI")
                    c.p(sx, sy + 1, "GOLD_HI")
            c.add_sel_outline("INK")
            sheet.blit(c, stage * fw, sword_id * fh)

    return sheet


def gen_vfx_and_ui_sheet():
    """
    8 tiles of 32x32 pixel VFX & crisp UI badges packed horizontally:
      0: Small anvil spark burst
      1: Perfect gold starburst
      2: Miss grey puff
      3: Tongs flip glint star
      4: Star Rank Filled
      5: Star Rank Empty
      6: Music note / Beat icon
      7: Cozy lantern flame glow (2x2? single clean glowing lantern tile)
    """
    frames = []
    # 0: Small anvil spark burst
    c = PixelCanvas(32, 32)
    for ang in (0.2, 1.0, 1.9, 2.7, 3.6, 4.5, 5.4):
        x1 = 16 + math.cos(ang) * 11
        y1 = 16 + math.sin(ang) * 11
        x0 = 16 + math.cos(ang) * 4
        y0 = 16 + math.sin(ang) * 4
        c.line(x0, y0, x1, y1, "FIRE_O")
        c.p(x0, y0, "FIRE_W")
    c.circle(16, 16, 3, "FIRE_Y")
    c.circle(16, 16, 1, "FIRE_W")
    frames.append(c)

    # 1: Perfect gold starburst
    c = PixelCanvas(32, 32)
    for ang_deg in range(0, 360, 45):
        ang = math.radians(ang_deg)
        length = 14 if ang_deg % 90 == 0 else 10
        c.line(16, 16, 16 + math.cos(ang) * length, 16 + math.sin(ang) * length, "GOLD_HI", thickness=2 if length == 14 else 1)
    c.circle(16, 16, 4, "FIRE_W")
    frames.append(c)

    # 2: Miss dull grey smoke puff
    c = PixelCanvas(32, 32)
    for cx, cy, r in [(12, 18, 5), (20, 17, 5), (16, 13, 6)]:
        c.circle(cx, cy, r, "STEEL_SH")
        c.circle(cx - 1, cy - 1, r - 2, "STEEL_MID")
    c.add_sel_outline("INK")
    frames.append(c)

    # 3: Flip glint diamond star
    c = PixelCanvas(32, 32)
    c.poly([(16, 2), (19, 13), (30, 16), (19, 19), (16, 30), (13, 19), (2, 16), (13, 13)], "STAR_HI")
    c.poly([(16, 6), (18, 14), (26, 16), (18, 18), (16, 26), (14, 18), (6, 16), (14, 14)], "STAR_MID")
    c.circle(16, 16, 2, "FIRE_W")
    frames.append(c)

    # 4: Filled Gold Star
    def draw_star(canvas, fill_c, hi_c):
        pts = []
        for i in range(10):
            ang = math.radians(-90 + i * 36)
            r = 12 if i % 2 == 0 else 5.2
            pts.append((16 + math.cos(ang) * r, 17 + math.sin(ang) * r))
        canvas.poly(pts, fill_c)
        canvas.circle(15, 14, 3, hi_c)
        canvas.add_sel_outline("INK")

    c = PixelCanvas(32, 32)
    draw_star(c, "GOLD_MID", "GOLD_SPARK")
    frames.append(c)

    # 5: Empty Star
    c = PixelCanvas(32, 32)
    draw_star(c, "BLK_MID", "BLK_HI")
    frames.append(c)

    # 6: Beat musical eighth-note
    c = PixelCanvas(32, 32)
    c.ellipse(10, 22, 4, 3, "RED_HI")
    c.ellipse(22, 20, 4, 3, "RED_HI")
    c.rect(13, 8, 2, 14, "RED_MID")
    c.rect(25, 6, 2, 14, "RED_MID")
    c.poly([(13, 8), (27, 5), (27, 9), (13, 12)], "RED_HI")
    c.add_sel_outline("INK")
    frames.append(c)

    # 7: Hanging lantern flame flicker tile
    c = PixelCanvas(32, 32)
    c.draw_glow(16, 16, 14, "FIRE_Y", max_alpha=90, dither=True)
    c.ellipse(16, 16, 3, 4, "FIRE_O")
    c.ellipse(16, 15, 2, 2, "FIRE_W")
    frames.append(c)

    return frames


def generate_all_environments(out_dir: Path):
    meta = {}
    hub_bg = gen_workshop_hub_bg()
    hub_bg.img.save(out_dir / "workshop_hub_bg.png")
    meta["workshop_hub_bg"] = {"file": "workshop_hub_bg.png", "frameWidth": 320, "frameHeight": 180, "frames": 1}

    forge_bg = gen_forge_stage_bg()
    forge_bg.img.save(out_dir / "forge_stage_bg.png")
    meta["forge_stage_bg"] = {"file": "forge_stage_bg.png", "frameWidth": 320, "frameHeight": 180, "frames": 1}

    meta["anvil_fg"] = pack_strip([draw_anvil_sprite(False), draw_anvil_sprite(True)], out_dir / "anvil_fg.png")
    meta["furnace_fire"] = pack_strip(gen_furnace_fire_sheet(), out_dir / "furnace_fire.png")
    meta["bellows"] = pack_strip(gen_bellows_sheet(), out_dir / "bellows.png")
    meta["quench_fx"] = pack_strip(gen_quench_fx_sheet(), out_dir / "quench_fx.png")
    meta["pemaloe"] = pack_strip(gen_pemaloe_sheet(), out_dir / "pemaloe.png")

    quilt, zzz_frames = gen_bed_quilt_and_zzz()
    quilt.img.save(out_dir / "bed_quilt.png")
    meta["bed_quilt"] = {"file": "bed_quilt.png", "frameWidth": 44, "frameHeight": 22, "frames": 1}
    meta["zzz_fx"] = pack_strip(zzz_frames, out_dir / "zzz_fx.png")

    swords = gen_swords_sheet()
    swords.img.save(out_dir / "swords_sheet.png")
    meta["swords_sheet"] = {"file": "swords_sheet.png", "frameWidth": 48, "frameHeight": 24, "cols": 5, "rows": 4, "frames": 20}

    meta["vfx_sheet"] = pack_strip(gen_vfx_and_ui_sheet(), out_dir / "vfx_sheet.png")
    return meta

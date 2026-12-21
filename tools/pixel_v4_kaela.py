"""
V4 Hi-Bit Pure Pixel Art Character Engine for Kaela Kovalskia (2025 Official Redebut),
Galon-chan (Ga-chan!), and Pemaloe!
Native resolution: 640x360 world (exact 2x integer scale to 1280x720):
  - Hub Kaela:    96x128  (Coat-OFF & Coat-ON: Idle, 3/4 Side Walk, Quirks, Prep, Coat Swap, Bed)
  - Forge Kaela:  320x256 (Coat-OFF & Coat-ON: Idle, Intro, Hammer, Burn w/ firelight, Bellows, Flip, Quench, Results)
  - Mining Kaela: 128x128 (Coat-ON side-profile facing right: Walk, Pickaxe Swing, Hold-Vein Drill, Torch Place, Ore Find, Results)
  - Galon-chan:   64x72   (Coat-OFF & Coat-ON: Calm, Happy, Surprised, ANGRY RED-WATER)
  - Pemaloe:      48x48   (4f BPM bob & hop)
100% pure handmade pixel art — zero AI images, zero blurry anti-aliasing!
"""
import math
from pathlib import Path
from pixel_v4_lib import PxCanvas, C, pack_strip


# =============================================================================
# SHARED HI-BIT DETAIL HELPERS
# =============================================================================

def draw_star_sparkle(c, cx, cy, r=5, col_core="FIRE_W", col_tip="GOLD_HI"):
    c.vline(cx, cy - r, r * 2 + 1, col_tip)
    c.hline(cx - r, cy, r * 2 + 1, col_tip)
    if r >= 3:
        c.vline(cx, cy - r + 2, (r - 2) * 2 + 1, col_core)
        c.hline(cx - r + 2, cy, (r - 2) * 2 + 1, col_core)
        for dx, dy in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
            c.p(cx + dx, cy + dy, col_core)


def draw_hammer_pixel(c, hx, hy, angle_deg, length=62, head_w=28, head_h=16, gleam=False):
    """Draw Kaela's detailed blacksmith cross-peen / sledge hammer at any angle from hand pivot (hx, hy)."""
    rad = math.radians(angle_deg)
    ux, uy = math.cos(rad), math.sin(rad)
    px, py = -uy, ux  # perpendicular

    # Handle tail extending slightly behind grip
    tx0, ty0 = hx - ux * 10, hy - uy * 10
    tx1, ty1 = hx + ux * length, hy + uy * length
    c.tapered_limb(tx0, ty0, tx1, ty1, 3.3, 3.0, "WOOD_MID", highlight="WOOD_HI", shadow="WOOD_SH")
    # Leather grip wrap near hand
    gx0, gy0 = hx - ux * 5, hy - uy * 5
    gx1, gy1 = hx + ux * 10, hy + uy * 10
    c.tapered_limb(gx0, gy0, gx1, gy1, 3.6, 3.6, "RED_SH", highlight="RED_MID", shadow="RED_DARK")
    # Gold pommel cap
    c.circle(tx0, ty0, 3.2, "GOLD_MID")
    c.circle(tx0 - 0.8, ty0 - 0.8, 1.5, "GOLD_HI")

    # Heavy Forged Steel Hammer Head centered at tip
    cx = hx + ux * (length - 4)
    cy = hy + uy * (length - 4)
    hw = head_w * 0.5
    hh = head_h * 0.5

    def pt(a, b):
        return (cx + ux * a + px * b, cy + uy * a + py * b)

    # Dark outer bezel + bevelled hammer head
    poly_main = [pt(-hh, -hw + 2), pt(-hh + 2, -hw), pt(hh - 2, -hw), pt(hh, -hw + 2),
                 pt(hh, hw - 2), pt(hh - 2, hw), pt(-hh + 2, hw), pt(-hh, hw - 2)]
    c.poly(poly_main, "STL_MID")
    # Upper-facing bevel highlight
    c.poly([pt(-hh + 1, -hw + 1), pt(hh - 1, -hw + 1), pt(hh - 2, -hw + 5), pt(-hh + 2, -hw + 5)],
           "STL_SPEC" if gleam else "STL_HI")
    # Lower shaded underside
    c.poly([pt(-hh + 1, hw - 4), pt(hh - 1, hw - 4), pt(hh - 2, hw - 1), pt(-hh + 2, hw - 1)], "STL_SH")
    # Striking face plates on both ends
    c.poly([pt(-hh + 1, -hw), pt(hh - 1, -hw), pt(hh - 1, -hw + 2), pt(-hh + 1, -hw + 2)], "STL_SPEC")
    c.poly([pt(-hh + 1, hw - 2), pt(hh - 1, hw - 2), pt(hh - 1, hw), pt(-hh + 1, hw)], "STL_DARK")
    # Central iron collar band with gold rivet!
    c.poly([pt(-hh, -3), pt(hh, -3), pt(hh, 3), pt(-hh, 3)], "STL_SH")
    c.circle(cx, cy, 2.2, "GOLD_HI")
    if gleam:
        draw_star_sparkle(c, int(cx + px * (-hw - 2)), int(cy + py * (-hw - 2)), r=7)


def draw_pickaxe_pixel(c, hx, hy, angle_deg, length=38, gleam=False):
    """Draw Kaela's crisp Minecraft-inspired hi-bit Diamond-Trimmed Steel Pickaxe!"""
    rad = math.radians(angle_deg)
    ux, uy = math.cos(rad), math.sin(rad)
    px, py = -uy, ux

    # Oak handle
    tx0, ty0 = hx - ux * 6, hy - uy * 6
    tx1, ty1 = hx + ux * length, hy + uy * length
    c.tapered_limb(tx0, ty0, tx1, ty1, 2.3, 2.0, "WOOD_MID", highlight="WOOD_HI", shadow="WOOD_SH")
    # Red leather grip
    c.tapered_limb(hx - ux * 3, hy - uy * 3, hx + ux * 7, hy + uy * 7, 2.6, 2.6, "RED_MID", highlight="RED_HI", shadow="RED_DARK")

    # Curved Minecraft-meets-blacksmith pickaxe head at tip!
    tip_x, tip_y = hx + ux * (length - 2), hy + uy * (length - 2)

    def pt(a, b):
        return (tip_x + ux * a + px * b, tip_y + uy * a + py * b)

    # Curved two-winged pickaxe blade (curved back slightly toward handle like Minecraft icon!)
    blade_pts = [
        pt(-5, -18), pt(-1, -14), pt(3, -8), pt(4.5, 0), pt(3, 8), pt(-1, 14), pt(-5, 18),
        pt(-7, 15), pt(-3, 9), pt(-1.5, 0), pt(-3, -9), pt(-7, -15),
    ]
    c.poly(blade_pts, "DIA_MID")
    # Bright cyan crystalline front edge & tips
    c.quad_bezier(pt(-5, -17), pt(4, 0), pt(-5, 17), "DIA_SPEC" if gleam else "DIA_HI", r0=1.2, r1=1.2)
    c.quad_bezier(pt(-6, -15), pt(-1.5, 0), pt(-6, 15), "DIA_SH", r0=1.0, r1=1.0)
    # Forged gold/steel center socket binding
    c.circle(tip_x + ux * 1, tip_y + uy * 1, 3.6, "STL_SH")
    c.circle(tip_x + ux * 1.4, tip_y + uy * 1.4, 2.1, "GOLD_HI")
    if gleam:
        draw_star_sparkle(c, int(pt(-4, -18)[0]), int(pt(-4, -18)[1]), r=6, col_core="DIA_SPEC", col_tip="DIA_HI")


def draw_torch_pixel(c, hx, hy, angle_deg=-70, lit=True, flame_phase=0):
    """Draw a glowing Minecraft-inspired square pixel wooden Torch held in hand!"""
    rad = math.radians(angle_deg)
    ux, uy = math.cos(rad), math.sin(rad)
    tx0, ty0 = hx - ux * 4, hy - uy * 4
    tx1, ty1 = hx + ux * 20, hy + uy * 20
    c.tapered_limb(tx0, ty0, tx1, ty1, 2.3, 2.5, "WOOD_MID", highlight="WOOD_HI", shadow="WOOD_DARK")
    # Charred coal tip
    c.circle(tx1, ty1, 2.9, "BLK_SH")
    if lit:
        fx, fy = tx1 + ux * 4, ty1 + uy * 4
        sway = -1.5 if (flame_phase % 2 == 0) else 1.5
        c.circle(fx, fy, 7.5, (255, 165, 50, 75))
        c.ellipse(fx + sway * 0.4, fy - 1, 4.2, 5.5, "FIRE_O")
        c.ellipse(fx + sway * 0.6, fy - 2, 2.8, 4.0, "FIRE_Y")
        c.circle(fx + sway * 0.3, fy - 1.5, 1.8, "FIRE_W")


# =============================================================================
# 1. HUB KAELA (96x128 PURE HI-BIT PIXEL — COAT OFF & COAT ON!)
# =============================================================================

def draw_hub_head_front(c, cx, cy, expr="calm", hair_sway=0, blink=False, glint=False):
    """Refined anime front head for Hub Kaela (96x128 scale, ~24px wide face)."""
    # 1. Twin Horizontal Red-Gold Striped Ribbon Bow behind head (Ref #2, #3, #5 — sleek tapered loops!)
    for side in (-1, 1):
        bx = cx + side * 11
        by = cy - 3
        bow_pts = [
            (bx, by - 3),
            (bx + side * 8, by - 5 + hair_sway * 0.3),
            (bx + side * 10, by - 1 + hair_sway * 0.3),
            (bx + side * 7, by + 3),
            (bx, by + 2),
        ]
        c.poly(bow_pts, "RED_MID")
        c.poly([(bx + side * 2, by - 2), (bx + side * 8, by - 4), (bx + side * 8, by - 1), (bx + side * 2, by)], "RED_HI")
        c.line(bx + side * 6, by - 4, bx + side * 7, by + 2, "GOLD_HI", width=1)

    # 2. Back hair bob mass (golden -> warm orange tips!)
    c.ellipse(cx, cy - 2, 14.5, 13.5, "HAIR_MID")
    # Warm orange bob tips behind cheeks
    c.poly([(cx - 14, cy + 2), (cx - 10, cy + 12), (cx - 5, cy + 8)], "HAIR_TIP")
    c.poly([(cx + 14, cy + 2), (cx + 11, cy + 11), (cx + 6, cy + 8)], "HAIR_TIP")
    # Signature longer asymmetric golden-to-orange right strand (viewer's left!)
    c.quad_bezier((cx - 12, cy + 1), (cx - 14 + hair_sway * 0.4, cy + 11), (cx - 10 + hair_sway * 0.6, cy + 20), "HAIR_TIP", r0=3.0, r1=1.4)
    c.quad_bezier((cx - 11, cy + 2), (cx - 12 + hair_sway * 0.3, cy + 9), (cx - 10 + hair_sway * 0.5, cy + 15), "HAIR_MID", r0=2.0, r1=1.1)

    # 3. Sculpted Anime V-Chin Porcelain Face!
    face_pts = [
        (cx - 10, cy - 8), (cx + 10, cy - 8),
        (cx + 10, cy + 2), (cx + 8, cy + 7),
        (cx + 3, cy + 11), (cx, cy + 12), (cx - 3, cy + 11),
        (cx - 8, cy + 7), (cx - 10, cy + 2),
    ]
    c.poly(face_pts, "SKIN_MID")
    # Soft forehead highlight & cheek porcelain sheen
    c.ellipse(cx - 2, cy - 1, 6, 4, "SKIN_HI")
    # Subtle hair-cast shadow across upper brow
    c.poly([(cx - 10, cy - 8), (cx + 10, cy - 8), (cx + 9, cy - 2), (cx - 9, cy - 2)], "SKIN_SH")
    # Left ear + Silver Ingot Earring (viewer's right, Ref #4!)
    c.ellipse(cx + 10, cy + 2, 2.0, 2.8, "SKIN_MID")
    c.rect(cx + 10, cy + 5, 3, 6, "STL_HI")
    c.vline(cx + 12, cy + 5, 6, "STL_SH")
    c.p(cx + 10, cy + 6, "STL_SPEC")

    # 4. Crisp Half-Lidded Sharp Crimson Eyes (Ref #3 & #4 — sleek & understated!)
    ey = cy + 1
    if blink or expr == "sleep":
        for sx in (-1, 1):
            ex = cx + sx * 5
            c.quad_bezier((ex - 3, ey + 1), (ex, ey + 2.5), (ex + 3, ey + 1), "LASH", r0=0.8, r1=0.8)
    elif expr == "smile":
        for sx in (-1, 1):
            ex = cx + sx * 5
            c.quad_bezier((ex - 3, ey + 1), (ex, ey - 1.5), (ex + 3, ey + 1), "LASH", r0=0.8, r1=0.8)
    else:
        for sx in (-1, 1):
            ex = cx + sx * 5
            # Sclera
            c.rect(ex - 2, ey, 5, 3, "EYE_WHT")
            c.hline(ex - 2, ey, 5, "EYE_WSH")
            # Rich crimson iris
            c.rect(ex - 1, ey, 3, 3, "EYE_MID")
            c.p(ex, ey + 1, "EYE_DARK")
            c.p(ex - sx, ey + 2, "EYE_HI")
            c.p(ex + sx, ey, "EYE_WHT")  # tiny specular catchlight!
            # Sleek winged upper eyelash (half-lidded cool Kaela look!)
            c.hline(ex - 3, ey - 1, 6, "LASH")
            c.p(ex + sx * 3, ey - 1, "LASH")
            if expr == "focus":
                c.p(ex - sx * 2, ey, "LASH")

    # Delicate rosy cheek blush & understated mouth
    c.hline(cx - 8, ey + 4, 2, "BLUSH")
    c.hline(cx + 7, ey + 4, 2, "BLUSH")
    my = cy + 8
    if expr == "smirk" or expr == "smile":
        c.hline(cx - 1, my, 3, "MOUTH")
        c.p(cx + 2, my - 1, "MOUTH")
    elif expr == "gsh":
        c.hline(cx - 2, my, 5, "MOUTH")
    else:
        c.hline(cx - 1, my, 3, "MOUTH")

    # 5. Fluffy Layered Golden Front Bangs & Curled Cheek Locks!
    c.ellipse(cx, cy - 11, 13.5, 7.5, "HAIR_MID")
    c.ellipse(cx - 2, cy - 13, 9.5, 4.2, "HAIR_HI")
    c.hline(cx - 6, cy - 14, 9, "HAIR_SPEC")
    # Choppy swept bangs draping cleanly over brow
    for bx, tipx, tipy in [(-9, -11, cy + 4), (-5, -6, cy - 1), (-1, -3, cy), (3, 1, cy - 1), (7, 9, cy + 2), (10, 11, cy + 4)]:
        c.quad_bezier((cx + bx, cy - 11), (cx + (bx + tipx) * 0.5, cy - 5), (cx + tipx, tipy), "HAIR_HI", r0=2.2, r1=0.9)
    # Inward cheek curl highlights + warm orange lower tips
    c.quad_bezier((cx - 11, cy - 5), (cx - 13, cy + 3), (cx - 9, cy + 7), "HAIR_TIPH", r0=1.6, r1=1.0)
    c.quad_bezier((cx + 11, cy - 5), (cx + 13, cy + 3), (cx + 9, cy + 6), "HAIR_TIPH", r0=1.6, r1=1.0)
    # Little signature top ahoge hair tuft!
    c.quad_bezier((cx - 1, cy - 18), (cx + 1, cy - 21), (cx + 4, cy - 19), "HAIR_HI", r0=1.2, r1=0.6)

    # 6. Red Headband + Metallic Silver-Rimmed Goggles perched cleanly on forehead (Ref #2 & #3!)
    c.quad_bezier((cx - 12, cy - 9), (cx, cy - 16), (cx + 12, cy - 9), "RED_MID", r0=1.8, r1=1.8)
    # Brown side straps
    c.line(cx - 11, cy - 9, cx - 12, cy - 2, "LTH_SH", width=2)
    c.line(cx + 11, cy - 9, cx + 12, cy - 2, "LTH_SH", width=2)
    # Twin metallic silver goggles lenses
    for sx in (-1, 1):
        gx = cx + sx * 5.5
        gy = cy - 13.5
        c.ellipse(gx, gy, 4.4, 3.6, "STL_DARK")
        c.ellipse(gx, gy, 3.5, 2.8, "STL_HI")
        c.ellipse(gx, gy, 2.2, 1.7, "RED_SH")
        c.p(gx - 1, gy - 1, "STL_SPEC")
        if glint:
            c.p(gx, gy, "FIRE_W")
    # Leather goggle bridge
    c.rect(cx - 2, cy - 15, 4, 3, "LTH_MID")
    if glint:
        draw_star_sparkle(c, int(cx - 6), int(cy - 14), r=5)


def draw_hub_body_front(c, cx, body_y, coat=False, expr="calm", breath=0, arm_pose="idle", hair_sway=0, blink=False, glint=False):
    """Draw Hub Kaela front/3/4 pose (96x128) with crisp Ref #2/#5/#7 details!"""
    y = body_y + breath
    hip_y = y + 32
    knee_y = y + 54
    foot_y = 122

    # 1. Back Coat Skirt (behind legs when Coat ON!)
    if coat:
        c.poly([(cx - 15, y + 8), (cx + 15, y + 8), (cx + 20, foot_y - 6), (cx - 20, foot_y - 6)], "BLK_SH")
        c.poly([(cx - 13, y + 10), (cx + 13, y + 10), (cx + 16, foot_y - 8), (cx - 16, foot_y - 8)], "RED_MID")
        c.poly([(cx - 11, y + 14), (cx + 11, y + 14), (cx + 13, foot_y - 10), (cx - 13, foot_y - 10)], "RED_SH")

    # 2. Slender Legs + Knee-High Laced Red-Soled Boots (Ref #2 & #5!)
    for side in (-1, 1):
        lx = cx + side * 6.5
        # Thigh (fair skin)
        c.tapered_limb(lx, hip_y + 4, lx, knee_y + 2, 4.3, 3.6, "SKIN_MID", highlight="SKIN_HI", shadow="SKIN_SH")
        if side == -1:
            # Right thigh gold band (viewer's left!)
            c.hline(lx - 4, hip_y + 15, 8, "GOLD_HI")
            c.hline(lx - 4, hip_y + 16, 8, "GOLD_SH")
        else:
            # Left thigh crimson harness + cute white thigh pouch (viewer's right!)
            c.vline(lx + 1, hip_y + 4, 10, "RED_MID")
            c.line(lx - 3, hip_y + 16, lx + 1, hip_y + 12, "RED_MID", width=1)
            c.line(lx + 4, hip_y + 16, lx + 1, hip_y + 12, "RED_MID", width=1)
            c.hline(lx - 4, hip_y + 19, 8, "RED_MID")
            c.p(lx, hip_y + 19, "GOLD_HI")
            # White zippered thigh pouch on outer left thigh
            c.rect(lx + 3, hip_y + 14, 5, 9, "WHT_MID")
            c.vline(lx + 4, hip_y + 15, 7, "WHT_HI")
            c.p(lx + 5, hip_y + 17, "GOLD_MID")

        # Tall black knee-high boots (y=knee_y..foot_y)
        c.tapered_limb(lx, knee_y, lx, foot_y - 4, 3.8, 3.3, "BLK_MID", highlight="BLK_HI", shadow="BLK_DARK")
        # Foot toe & vivid crimson platform sole!
        c.ellipse(lx + side * 0.5, foot_y - 3, 4.4, 2.5, "BLK_SH")
        c.hline(lx - 4, foot_y - 1, 9, "RED_MID")
        c.hline(lx - 3, foot_y - 2, 7, "RED_HI")
        # Twin crimson cuff buckle straps at top of boot
        c.hline(lx - 4, knee_y + 2, 8, "RED_MID")
        c.hline(lx - 4, knee_y + 6, 8, "RED_MID")
        c.p(lx, knee_y + 2, "GOLD_HI")
        c.p(lx, knee_y + 6, "GOLD_HI")
        # Crisp white criss-cross laces down front of boot!
        for ly in range(int(knee_y) + 9, int(foot_y) - 5, 4):
            c.p(lx - 1, ly, "WHT_HI")
            c.p(lx + 1, ly, "WHT_HI")
            c.p(lx, ly + 1, "WHT_MID")
            c.p(lx - 1, ly + 2, "WHT_HI")
            c.p(lx + 1, ly + 2, "WHT_HI")

    # 3. High-Waisted Black Shorts + Chunky Brown Belt + Dual-Hammer Holster (Ref #5 & #7!)
    c.poly([(cx - 11, hip_y - 3), (cx + 11, hip_y - 3), (cx + 12, hip_y + 9),
            (cx + 2, hip_y + 9), (cx, hip_y + 6), (cx - 2, hip_y + 9), (cx - 12, hip_y + 9)], "BLK_SH")
    c.hline(cx - 10, hip_y - 2, 20, "BLK_MID")
    # Chunky brown leather tool belt + ornate gold buckle
    c.rect(cx - 11, hip_y - 4, 22, 5, "LTH_MID")
    c.hline(cx - 11, hip_y - 4, 22, "LTH_HI")
    c.rect(cx - 2, hip_y - 5, 6, 7, "GOLD_MID")
    c.rect(cx - 1, hip_y - 4, 4, 5, "GOLD_HI")
    c.rect(cx, hip_y - 3, 2, 3, "LTH_DARK")
    # Angled Brown Leather Dual-Hammer Holster on Right Hip (viewer's left!)
    c.poly([(cx - 13, hip_y), (cx - 2, hip_y + 1), (cx - 5, hip_y + 20), (cx - 15, hip_y + 18)], "LTH_MID")
    c.line(cx - 13, hip_y + 1, cx - 15, hip_y + 17, "LTH_HI", width=1)
    c.line(cx - 5, hip_y + 19, cx - 14, hip_y + 17, "GOLD_MID", width=1)  # bottom rivets
    # Tiny twin steel hammer heads tucked in holster!
    c.line(cx - 11, hip_y + 15, cx - 7, hip_y + 5, "WOOD_DARK", width=2)
    c.rect(cx - 9, hip_y + 3, 6, 3, "STL_HI")
    c.rect(cx - 13, hip_y + 1, 5, 2, "STL_MID")

    # 4. Slender Exposed Fair Midriff + Ribbed Crimson Halter Crop Top (Ref #4 & #7!)
    # Exposed midriff
    c.poly([(cx - 8, y + 20), (cx + 8, y + 20), (cx + 9, hip_y - 3), (cx - 9, hip_y - 3)], "SKIN_MID")
    c.rect(cx - 5, y + 21, 9, 6, "SKIN_HI")
    c.p(cx, y + 26, "SKIN_SH")  # subtle belly button
    # Ribbed red halter crop top
    c.poly([(cx - 8, y + 3), (cx + 8, y + 3), (cx + 10, y + 20), (cx - 10, y + 20)], "RED_MID")
    for rx in range(cx - 8, cx + 9, 3):
        c.vline(rx, y + 8, 12, "RED_SH")
    c.ellipse(cx - 3, y + 13, 4.5, 4.2, "RED_HI")
    c.ellipse(cx + 3, y + 13, 4.0, 4.0, "RED_HI")
    # Indonesian black-and-gold halter neck collar + turquoise beads (Ref #4!)
    c.poly([(cx - 6, y + 1), (cx + 6, y + 1), (cx + 8, y + 8), (cx - 8, y + 8)], "BLK_SH")
    c.hline(cx - 6, y + 1, 12, "GOLD_HI")
    c.p(cx - 4, y + 4, "TURQ_HI"); c.p(cx, y + 5, "GOLD_HI"); c.p(cx + 4, y + 4, "TURQ_HI")
    c.p(cx - 2, y + 6, "RED_HI"); c.p(cx + 2, y + 6, "RED_HI")
    # Brown leather chest strap & waist belt under crop top
    c.rect(cx - 9, y + 8, 18, 2, "LTH_MID"); c.rect(cx - 2, y + 7, 4, 3, "GOLD_HI")
    c.rect(cx - 10, y + 19, 20, 3, "LTH_SH"); c.rect(cx - 2, y + 19, 4, 3, "GOLD_HI")
    # Ornate Gold & Turquoise BARONG BROOCH + hanging gold chains on right chest (viewer's left!)
    c.ellipse(cx - 5, y + 13, 4.0, 3.5, "GOLD_HI")
    c.p(cx - 6, y + 12, "TURQ_HI"); c.p(cx - 3, y + 12, "TURQ_MID")
    c.p(cx - 5, y + 13, "RED_HI"); c.p(cx - 5, y + 11, "GOLD_SPEC")
    c.quad_bezier((cx - 7, y + 16), (cx - 5, y + 19), (cx - 3, y + 16), "GOLD_MID", r0=0.6, r1=0.6)
    # Dangling crimson tassel charm on lower left waist
    c.vline(cx + 5, y + 22, 4, "GOLD_MID"); c.p(cx + 5, y + 26, "RED_HI")

    # 5. Neck (slim porcelain)
    c.rect(cx - 3, y - 5, 6, 8, "SKIN_MID")
    c.hline(cx - 3, y - 4, 6, "SKIN_SH")

    # 6. Arms (or Coat Front + Sleeves!)
    if not coat:
        # Shoulders (fair skin)
        c.circle(cx - 10, y + 5, 3.6, "SKIN_MID")
        c.circle(cx + 10, y + 5, 3.6, "SKIN_MID")
        # Right Arm (viewer's left): black detached sleeve + leather straps + bare hand w/ gold ring!
        if arm_pose == "hammer_up":
            rx_el, ry_el = cx - 17, y + 13
            rx_hd, ry_hd = cx - 22, y + 2
        elif arm_pose == "prep":
            rx_el, ry_el = cx - 16, y + 18
            rx_hd, ry_hd = cx - 20, y + 10
        else:
            rx_el, ry_el = cx - 14, y + 19
            rx_hd, ry_hd = cx - 16, y + 32
        c.tapered_limb(cx - 10, y + 6, rx_el, ry_el, 3.2, 2.7, "SKIN_MID", highlight="SKIN_HI", shadow="SKIN_SH")
        c.tapered_limb(cx - 12, y + 12, rx_el, ry_el, 3.0, 2.7, "BLK_MID", highlight="BLK_HI", shadow="BLK_DARK")
        c.tapered_limb(rx_el, ry_el, rx_hd, ry_hd, 2.7, 2.2, "BLK_MID", highlight="BLK_HI", shadow="BLK_DARK")
        c.hline(cx - 15, y + 12, 6, "LTH_MID")  # upper leather bicep strap
        c.circle(rx_hd, ry_hd, 2.7, "SKIN_MID")
        c.p(rx_hd - 1, ry_hd + 1, "GOLD_HI")  # gold ring!

        # Left Arm (viewer's right): turquoise beaded armband + bright red arm-warmer & glove!
        lx_el, ly_el = cx + 14, y + 19
        lx_hd, ly_hd = cx + 16, y + 32
        if arm_pose == "prep":
            lx_el, ly_el = cx + 15, y + 17
            lx_hd, ly_hd = cx + 12, y + 25
        c.tapered_limb(cx + 10, y + 6, lx_el, ly_el, 3.2, 2.7, "SKIN_MID", highlight="SKIN_HI", shadow="SKIN_SH")
        c.hline(cx + 10, y + 11, 6, "TURQ_HI"); c.hline(cx + 10, y + 12, 6, "GOLD_MID")  # turquoise armband!
        c.tapered_limb(lx_el, ly_el, lx_hd, ly_hd, 3.1, 2.6, "RED_MID", highlight="RED_HI", shadow="RED_SH")
        c.circle(lx_hd, ly_hd, 2.8, "RED_MID"); c.p(lx_hd + 1, ly_hd + 1, "BLK_SH")
    else:
        # COAT ON (Ref #2 & #3!): Black-gold wrapped scarf, open black coat front w/ vivid crimson lapel, gold buttons & red tassels!
        # Left & Right front coat panels
        for sx in (-1, 1):
            # Crimson inner lapel strip
            c.poly([(cx + sx * 8, y + 3), (cx + sx * 12, y + 3),
                    (cx + sx * 15, foot_y - 8), (cx + sx * 10, foot_y - 8)], "RED_MID")
            # Outer black coat panel
            c.poly([(cx + sx * 10, y + 3), (cx + sx * 16, y + 5),
                    (cx + sx * 21, foot_y - 6), (cx + sx * 13, foot_y - 6)], "BLK_MID")
            c.line(cx + sx * 15, y + 6, cx + sx * 20, foot_y - 7, "BLK_HI", width=2)
            # Red braided hood drawstring + tassel!
            c.line(cx + sx * 10, y + 5, cx + sx * 11, y + 25, "RED_HI", width=1)
            c.rect(cx + sx * 10, y + 25, 2, 4, "RED_MID")
            # Gold snap buttons along coat front
            if sx == -1:
                for by_b in (y + 16, y + 32, y + 50, y + 68):
                    c.p(cx - 12, by_b, "GOLD_HI")

        # Cozy wrapped black neck scarf with vertical gold stripes!
        c.ellipse(cx, y + 1, 9.5, 4.8, "BLK_SH")
        c.ellipse(cx - 1, y, 8.2, 3.5, "BLK_MID")
        c.vline(cx + 3, y - 3, 7, "GOLD_HI")
        c.vline(cx + 5, y - 2, 6, "GOLD_MID")

        # Black coat sleeves
        if arm_pose == "hammer_up":
            rx_el, ry_el = cx - 18, y + 13
            rx_hd, ry_hd = cx - 23, y + 2
        elif arm_pose == "prep":
            rx_el, ry_el = cx - 17, y + 18
            rx_hd, ry_hd = cx - 21, y + 10
        else:
            rx_el, ry_el = cx - 16, y + 19
            rx_hd, ry_hd = cx - 19, y + 32
        c.tapered_limb(cx - 12, y + 5, rx_el, ry_el, 4.2, 3.6, "BLK_MID", highlight="BLK_HI", shadow="BLK_DARK")
        c.tapered_limb(rx_el, ry_el, rx_hd, ry_hd, 3.6, 3.0, "BLK_MID", highlight="BLK_HI", shadow="BLK_DARK")
        c.circle(rx_hd, ry_hd, 2.7, "SKIN_MID"); c.p(rx_hd - 1, ry_hd + 1, "GOLD_HI")

        lx_el, ly_el = cx + 16, y + 19
        lx_hd, ly_hd = cx + 19, y + 32
        if arm_pose == "prep":
            lx_el, ly_el = cx + 16, y + 17
            lx_hd, ly_hd = cx + 13, y + 25
        c.tapered_limb(cx + 12, y + 5, lx_el, ly_el, 4.2, 3.6, "BLK_MID", highlight="BLK_HI", shadow="BLK_DARK")
        c.tapered_limb(lx_el, ly_el, lx_hd, ly_hd, 3.6, 3.0, "BLK_MID", highlight="BLK_HI", shadow="BLK_DARK")
        # Red glove cuff peeking from left coat sleeve!
        c.circle(lx_hd, ly_hd, 3.2, "RED_MID"); c.p(lx_hd + 1, ly_hd + 1, "BLK_SH")

    # Optional Hammer in right hand for quirks / forge prep!
    if arm_pose == "hammer_up":
        draw_hammer_pixel(c, rx_hd, ry_hd, -125, length=24, head_w=12, head_h=7, gleam=glint)
    elif arm_pose == "prep":
        draw_hammer_pixel(c, rx_hd, ry_hd, -145, length=25, head_w=12, head_h=7, gleam=glint)

    # 7. Head cleanly on top!
    draw_hub_head_front(c, cx, y - 16, expr=expr, hair_sway=hair_sway, blink=blink, glint=glint)
    c.add_selective_outline(hue_aware=True)


def draw_hub_side_profile(c, cx, foot_y, coat=False, stride=0.0, bob=0.0,
                          expr="calm", arm_r=None, arm_l=None, tool=None,
                          tool_angle=-40, gleam=False, fire_rim=False, torch_phase=0,
                          scale=1.0):
    """
    True 3/4-Side-Profile Kaela Facing RIGHT (faithful to Ref #5 & Ref #6 side turnarounds!).
    Used for BOTH Hub 8-frame Walk Cycle (96x128, scale=1.0) AND Cave Mining Stage (128x128, scale=1.05)!
    stride in [-1..+1]: swings front/back legs & arms naturally!
    """
    S = scale
    y = foot_y - int(80 * S) + int(bob * S)
    hip_y = y + int(31 * S)
    knee_len = 22 * S
    shin_len = 24 * S

    # Leg angles from stride
    a_front = stride * 0.44
    a_back = -stride * 0.44
    bend_f = max(0.0, -stride) * 0.35
    bend_b = max(0.0, stride) * 0.35

    def draw_leg(angle, knee_bend, is_back=False):
        kx = cx + math.sin(angle) * knee_len
        ky = hip_y + math.cos(angle) * knee_len
        fx = kx + math.sin(angle - knee_bend) * shin_len
        fy = min(foot_y - 2, ky + math.cos(angle - knee_bend) * shin_len)
        sk = "SKIN_SH" if is_back else "SKIN_MID"
        sk_hi = "SKIN_MID" if is_back else "SKIN_HI"
        bk = "BLK_SH" if is_back else "BLK_MID"
        bk_hi = "BLK_MID" if is_back else "BLK_HI"
        # Thigh
        c.tapered_limb(cx, hip_y + 2, kx, ky, 4.4 * S, 3.6 * S, sk, highlight=sk_hi, shadow="SKIN_DEEP" if is_back else "SKIN_SH")
        if not is_back:
            # Red thigh harness & white pouch on outer/front left leg!
            mx, my = (cx + kx) * 0.5, (hip_y + 2 + ky) * 0.5
            c.line(mx - 4 * S, my, mx + 4 * S, my, "RED_MID", width=2)
            c.rect(mx - 3 * S, my - 3 * S, 5 * S, 8 * S, "WHT_MID")
            c.p(mx - 1 * S, my - 1 * S, "WHT_HI")
        # Knee-high boot
        c.tapered_limb(kx, ky, fx, fy - 2 * S, 3.8 * S, 3.2 * S, bk, highlight=bk_hi, shadow="BLK_DARK")
        # Twin crimson cuff straps
        c.line(kx - 3.5 * S, ky + 2 * S, kx + 3.5 * S, ky + 2 * S, "RED_MID", width=2)
        c.line(kx - 3.5 * S, ky + 6 * S, kx + 3.5 * S, ky + 6 * S, "RED_MID", width=2)
        # White front laces along shin edge
        for t_l in (0.35, 0.52, 0.69, 0.84):
            lx_p = kx + (fx - kx) * t_l + 2.2 * S
            ly_p = ky + (fy - ky) * t_l
            c.p(lx_p, ly_p, "WHT_HI")
        # Boot foot facing right + vivid crimson platform sole!
        c.ellipse(fx + 3 * S, fy - 2 * S, 5.5 * S, 2.7 * S, bk)
        c.hline(fx - 2 * S, fy, 11 * S, "RED_MID")
        c.hline(fx - 1 * S, fy - 1, 9 * S, "RED_HI")

    # 1. Back Arm (Right arm — viewer's far side!)
    sh_x, sh_y = cx + 1 * S, y + 6 * S
    if arm_r is not None:
        r_el, r_hd = arm_r
    else:
        r_ang = -stride * 0.45 + 0.15
        r_el = (sh_x + math.sin(r_ang) * 14 * S, sh_y + math.cos(r_ang) * 14 * S)
        r_hd = (r_el[0] + math.sin(r_ang + 0.3) * 13 * S, r_el[1] + math.cos(r_ang + 0.3) * 13 * S)

    if coat:
        c.tapered_limb(sh_x, sh_y, r_el[0], r_el[1], 3.8 * S, 3.2 * S, "BLK_SH", shadow="BLK_DARK")
        c.tapered_limb(r_el[0], r_el[1], r_hd[0], r_hd[1], 3.2 * S, 2.7 * S, "BLK_SH", shadow="BLK_DARK")
    else:
        c.tapered_limb(sh_x, sh_y, r_el[0], r_el[1], 3.0 * S, 2.5 * S, "BLK_SH", shadow="BLK_DARK")
        c.tapered_limb(r_el[0], r_el[1], r_hd[0], r_hd[1], 2.5 * S, 2.1 * S, "BLK_SH", shadow="BLK_DARK")
    c.circle(r_hd[0], r_hd[1], 2.6 * S, "SKIN_MID")

    # 2. Back Coat Tail + Back Leg
    coat_sway = -abs(stride) * 7 * S - 3 * S
    if coat:
        # Flowing long black coat trailing behind legs + glowing crimson inner lining!
        c.poly([
            (cx - 8 * S, y + 4 * S), (cx + 6 * S, y + 4 * S),
            (cx + 8 * S + stride * 4 * S, foot_y - 8 * S),
            (cx - 18 * S + coat_sway, foot_y - 7 * S),
        ], "BLK_SH")
        c.poly([
            (cx - 2 * S, y + 16 * S), (cx + 7 * S, y + 16 * S),
            (cx + 7 * S + stride * 4 * S, foot_y - 9 * S),
            (cx - 6 * S + coat_sway * 0.5, foot_y - 9 * S),
        ], "RED_MID")

    draw_leg(a_back, bend_b, is_back=True)

    # 3. Side Torso (Halter Top + Midriff + Shorts + Belt!)
    # Shorts
    c.poly([(cx - 8 * S, hip_y - 3 * S), (cx + 8 * S, hip_y - 3 * S),
            (cx + 9 * S, hip_y + 9 * S), (cx - 8 * S, hip_y + 9 * S)], "BLK_SH")
    # Fair midriff
    c.poly([(cx - 6 * S, y + 20 * S), (cx + 7 * S, y + 20 * S),
            (cx + 7 * S, hip_y - 2 * S), (cx - 7 * S, hip_y - 2 * S)], "SKIN_MID")
    # Ribbed red halter crop top (natural curved side profile per Ref #5!)
    c.poly([(cx - 7 * S, y + 3 * S), (cx + 7 * S, y + 3 * S),
            (cx + 11 * S, y + 14 * S), (cx + 8 * S, y + 21 * S), (cx - 7 * S, y + 21 * S)], "RED_MID")
    c.ellipse(cx + 5 * S, y + 13 * S, 5.2 * S, 5.0 * S, "RED_HI")
    # Gold Barong brooch glint on right-front chest
    c.circle(cx + 7 * S, y + 12 * S, 2.8 * S, "GOLD_HI")
    c.p(cx + 8 * S, y + 12 * S, "TURQ_HI")
    # Leather waist belt & holster glimpse
    c.rect(cx - 8 * S, hip_y - 4 * S, 17 * S, 4.5 * S, "LTH_MID")
    c.rect(cx + 5 * S, hip_y - 5 * S, 4 * S, 6 * S, "GOLD_HI")

    # 4. Front Leg
    draw_leg(a_front, bend_f, is_back=False)

    # 5. Coat Outer Side Panel & Scarf (Coat ON — Ref #6 side turnaround!)
    if coat:
        # Outer black coat sweeping smoothly from shoulder down past knee!
        c.poly([
            (cx - 9 * S, y + 3 * S), (cx + 4 * S, y + 4 * S),
            (cx + 2 * S + stride * 3 * S, foot_y - 8 * S),
            (cx - 19 * S + coat_sway, foot_y - 7 * S),
        ], "BLK_MID")
        c.line(cx - 8 * S, y + 5 * S, cx - 17 * S + coat_sway, foot_y - 8 * S, "BLK_HI", width=2)
        # Crimson lapel & red hood tassel hanging down chest front!
        c.line(cx + 4 * S, y + 4 * S, cx + 6 * S, y + 28 * S, "RED_HI", width=2)
        c.line(cx + 3 * S, y + 4 * S, cx + 2 * S + stride * 3 * S, foot_y - 8 * S, "RED_MID", width=2)
        # Black-gold wrapped scarf around neck
        c.ellipse(cx + 1 * S, y + 2 * S, 8.5 * S, 4.6 * S, "BLK_SH")
        c.ellipse(cx + 2 * S, y + 1 * S, 7.2 * S, 3.2 * S, "BLK_MID")
        c.line(cx + 4 * S, y - 2 * S, cx + 5 * S, y + 5 * S, "GOLD_HI", width=2)
        # Hood resting neatly behind neck with red lining peek!
        c.ellipse(cx - 7 * S, y + 5 * S, 5.5 * S, 4.2 * S, "BLK_MID")
        c.ellipse(cx - 5 * S, y + 4 * S, 3.0 * S, 2.2 * S, "RED_MID")
    else:
        # Halter neck black/gold collar
        c.rect(cx - 4 * S, y, 9 * S, 5 * S, "BLK_SH")
        c.hline(cx - 4 * S, y, 9 * S, "GOLD_HI")

    # 6. Slim Neck + Side-Profile Head Facing RIGHT (Ref #5/#6!)
    hx, hy = cx + 2 * S, y - 16 * S
    c.rect(cx - 2 * S, y - 6 * S, 5.5 * S, 8 * S, "SKIN_MID")

    # Back red-gold ribbon bow wing sticking cleanly out the back of her head!
    c.poly([
        (hx - 8 * S, hy - 3 * S), (hx - 20 * S, hy - 7 * S),
        (hx - 21 * S, hy + 1 * S), (hx - 12 * S, hy + 4 * S),
    ], "RED_MID")
    c.line(hx - 17 * S, hy - 5 * S, hx - 18 * S, hy + 2 * S, "GOLD_HI", width=2)

    # Back hair bob & warm orange neck tips!
    c.ellipse(hx - 3 * S, hy - 2 * S, 13.5 * S, 13.0 * S, "HAIR_MID")
    c.poly([(hx - 14 * S, hy + 2 * S), (hx - 10 * S, hy + 14 * S), (hx - 2 * S, hy + 9 * S)], "HAIR_TIP")

    # Sculpted Side-Profile Anime Face Facing RIGHT!
    face_r = [
        (hx - 3 * S, hy - 8 * S), (hx + 8 * S, hy - 7 * S),
        (hx + 10 * S, hy + 1 * S),   # delicate nose bridge/tip
        (hx + 8.5 * S, hy + 5 * S),  # lips
        (hx + 7.5 * S, hy + 9 * S),  # crisp anime chin!
        (hx + 1 * S, hy + 11 * S),
        (hx - 4 * S, hy + 6 * S),
    ]
    c.poly(face_r, "SKIN_MID")
    c.ellipse(hx + 3 * S, hy, 4.5 * S, 4.0 * S, "SKIN_HI")

    # Crisp Side-Profile Half-Lidded Crimson Eye!
    ex, ey = hx + 5 * S, hy + 0.5 * S
    if expr == "smile" or expr == "find":
        c.quad_bezier((ex - 2.5 * S, ey + 1), (ex + 0.5 * S, ey - 1.8 * S), (ex + 3 * S, ey + 0.5), "LASH", r0=1.0, r1=0.9)
    elif expr == "miss":
        c.line(ex - 2 * S, ey - 1 * S, ex + 2.5 * S, ey + 1.5 * S, "LASH", width=2)
        c.line(ex - 2 * S, ey + 1.5 * S, ex + 2.5 * S, ey - 1 * S, "LASH", width=2)
    else:
        c.rect(ex - 2 * S, ey, 5 * S, 3.2 * S, "EYE_WHT")
        c.rect(ex, ey, 2.8 * S, 3.2 * S, "EYE_MID")
        c.p(ex + 1.5 * S, ey + 1 * S, "EYE_DARK")
        c.p(ex + 0.5 * S, ey + 2 * S, "EYE_HI")
        c.p(ex + 2 * S, ey, "EYE_WHT")
        c.hline(ex - 3 * S, ey - 1 * S, 6.5 * S, "LASH")
    # Subtle cheek blush & cool smirk
    c.hline(ex - 2 * S, ey + 4 * S, 2.5 * S, "BLUSH")
    if expr in ("smile", "find"):
        c.line(hx + 5.5 * S, hy + 7 * S, hx + 8 * S, hy + 6 * S, "MOUTH", width=1)
    else:
        c.hline(hx + 6 * S, hy + 7 * S, 2.5 * S, "MOUTH")

    # Layered Golden Front Bangs & Side Curl + Silver Ingot Earring!
    c.ellipse(hx - 1 * S, hy - 10 * S, 13 * S, 7 * S, "HAIR_HI")
    c.hline(hx - 6 * S, hy - 13 * S, 10 * S, "HAIR_SPEC")
    c.quad_bezier((hx + 3 * S, hy - 10 * S), (hx + 10 * S, hy - 5 * S), (hx + 10 * S, hy + 1 * S), "HAIR_HI", r0=2.2, r1=0.9)
    c.quad_bezier((hx - 2 * S, hy - 7 * S), (hx + 2 * S, hy + 3 * S), (hx - 1 * S, hy + 13 * S), "HAIR_TIPH", r0=2.4, r1=1.2)
    # Silver ingot earring visible near ear!
    c.rect(hx - 3 * S, hy + 5 * S, 2.5 * S, 5.5 * S, "STL_HI")
    # Red headband & perched metallic silver goggles!
    c.quad_bezier((hx - 9 * S, hy - 9 * S), (hx, hy - 15 * S), (hx + 9 * S, hy - 8 * S), "RED_MID", r0=1.8, r1=1.8)
    c.ellipse(hx + 3 * S, hy - 13.5 * S, 4.8 * S, 3.6 * S, "STL_DARK")
    c.ellipse(hx + 3 * S, hy - 13.5 * S, 3.8 * S, 2.8 * S, "STL_HI")
    c.ellipse(hx + 3.5 * S, hy - 13.5 * S, 2.3 * S, 1.7 * S, "RED_SH")
    c.p(hx + 2.5 * S, hy - 14.5 * S, "STL_SPEC")

    # 7. Tool (Pickaxe / Torch / Ore) & Front Left Arm (Red Glove!)
    if arm_l is not None:
        l_el, l_hd = arm_l
    else:
        l_ang = stride * 0.48 - 0.1
        l_el = (cx - 1 * S + math.sin(l_ang) * 14 * S, sh_y + math.cos(l_ang) * 14 * S)
        l_hd = (l_el[0] + math.sin(l_ang + 0.35) * 13 * S, l_el[1] + math.cos(l_ang + 0.35) * 13 * S)

    if tool == "pickaxe":
        draw_pickaxe_pixel(c, l_hd[0], l_hd[1], tool_angle, length=int(36 * S), gleam=gleam)
    elif tool == "torch":
        draw_torch_pixel(c, l_hd[0], l_hd[1], angle_deg=tool_angle, lit=True, flame_phase=torch_phase)
    elif tool == "ore":
        # Glowing rare discovered ore gem held proudly in hand!
        ox, oy = l_hd[0] + 6 * S, l_hd[1] - 6 * S
        c.circle(ox, oy, 7 * S, (120, 245, 255, 80))
        c.poly([(ox, oy - 6 * S), (ox + 5 * S, oy), (ox, oy + 6 * S), (ox - 5 * S, oy)], "DIA_HI")
        c.poly([(ox, oy - 6 * S), (ox + 4 * S, oy - 1 * S), (ox, oy + 1 * S), (ox - 4 * S, oy - 1 * S)], "DIA_SPEC")
        draw_star_sparkle(c, int(ox + 5 * S), int(oy - 6 * S), r=5, col_core="FIRE_W", col_tip="DIA_HI")

    # Front Arm (Left arm: coat sleeve + crimson blacksmith glove, OR sleeveless red warmer + turquoise armband!)
    if coat:
        c.tapered_limb(cx - 2 * S, sh_y, l_el[0], l_el[1], 4.2 * S, 3.6 * S, "BLK_MID", highlight="BLK_HI", shadow="BLK_DARK")
        c.tapered_limb(l_el[0], l_el[1], l_hd[0], l_hd[1], 3.6 * S, 3.1 * S, "BLK_MID", highlight="BLK_HI", shadow="BLK_DARK")
    else:
        c.tapered_limb(cx - 2 * S, sh_y, l_el[0], l_el[1], 3.2 * S, 2.8 * S, "SKIN_MID", highlight="SKIN_HI", shadow="SKIN_SH")
        c.line(cx - 4 * S, sh_y + 6 * S, cx + 2 * S, sh_y + 6 * S, "TURQ_HI", width=2)
        c.tapered_limb(l_el[0], l_el[1], l_hd[0], l_hd[1], 3.1 * S, 2.7 * S, "RED_MID", highlight="RED_HI", shadow="RED_SH")
    # Iconic crimson red-and-black left blacksmith glove!
    c.circle(l_hd[0], l_hd[1], 3.3 * S, "RED_MID")
    c.p(l_hd[0] + 1, l_hd[1] - 1, "RED_HI")
    c.p(l_hd[0] + 1, l_hd[1] + 1, "BLK_SH")

    c.add_selective_outline(hue_aware=True)
    if fire_rim:
        c.apply_firelight_rim(side="right", strength=0.68)


def generate_hub_kaela_sheets(out_dir):
    meta = {}
    for coat in (False, True):
        sfx = "coat" if coat else "nocoat"

        # 1. Idle (6f: subtle breathing, soft hair sway, frame 4 calm blink!)
        frames = []
        for i in range(6):
            c = PxCanvas(96, 128)
            breath = -1 if i in (2, 3) else 0
            sway = math.sin(i * math.pi / 3.0) * 1.2
            draw_hub_body_front(c, 48, 42, coat=coat, expr="calm", breath=breath, hair_sway=sway, blink=(i == 4))
            frames.append(c)
        meta[f"kaela_hub_idle_{sfx}"] = pack_strip(frames, out_dir / f"kaela_hub_idle_{sfx}.png")

        # 2. True 8-Frame 3/4 Side-Profile Walk Cycle (96x128!)
        frames = []
        for i in range(8):
            c = PxCanvas(96, 128)
            ang = (i / 8.0) * math.pi * 2.0
            stride = math.sin(ang)
            bob = -abs(math.cos(ang)) * 3.0
            draw_hub_side_profile(c, 48, 122, coat=coat, stride=stride, bob=bob, expr="calm", scale=1.0)
            frames.append(c)
        meta[f"kaela_hub_walk_{sfx}"] = pack_strip(frames, out_dir / f"kaela_hub_walk_{sfx}.png")

        # 3. Quirks (6f: Goggles Glint 2f, Hammer Bounce 2f, Cool Silent-Laugh Smirk 2f)
        frames = []
        for i in range(6):
            c = PxCanvas(96, 128)
            if i < 2:
                draw_hub_body_front(c, 48, 42, coat=coat, expr="smirk", breath=-i, glint=(i == 1))
            elif i < 4:
                draw_hub_body_front(c, 48, 42, coat=coat, expr="smirk", breath=-(i - 2), arm_pose="hammer_up", glint=(i == 3))
            else:
                draw_hub_body_front(c, 48, 42, coat=coat, expr="smile", breath=-(i - 4))
            frames.append(c)
        meta[f"kaela_hub_quirks_{sfx}"] = pack_strip(frames, out_dir / f"kaela_hub_quirks_{sfx}.png")

        # 4. Forge Prep (4f: Grabbing hammer & gleaming ready!)
        frames = []
        for i in range(4):
            c = PxCanvas(96, 128)
            pose = "idle" if i == 0 else ("prep" if i < 3 else "hammer_up")
            draw_hub_body_front(c, 48, 42, coat=coat, expr="focus" if i >= 2 else "calm", breath=-1 if i == 3 else 0, arm_pose=pose, glint=(i == 3))
            frames.append(c)
        meta[f"kaela_hub_prep_{sfx}"] = pack_strip(frames, out_dir / f"kaela_hub_prep_{sfx}.png")

    # 5. Capstock Coat Swap (4f: Coat-OFF -> draping coat -> Coat-ON!)
    frames = []
    for i in range(4):
        c = PxCanvas(96, 128)
        draw_hub_body_front(c, 48, 42, coat=(i >= 2), expr="smirk" if i >= 2 else "calm",
                            breath=-1 if i in (1, 2) else 0, arm_pose="prep" if i in (1, 2) else "idle", glint=(i == 3))
        frames.append(c)
    meta["kaela_hub_coat_swap"] = pack_strip(frames, out_dir / "kaela_hub_coat_swap.png")

    # 6. Cozy Bed Sleep & Wake (8f, Coat-OFF ONLY!)
    frames = []
    # Frame 0: climbing into bed
    c0 = PxCanvas(96, 128)
    draw_hub_body_front(c0, 48, 46, coat=False, expr="calm", blink=True)
    frames.append(c0)
    # Frames 1..4: peaceful curled sleeping Kaela on bed pillow (head on left, body under quilt!)
    for i in range(4):
        cs = PxCanvas(96, 128)
        br = -1 if i in (1, 2) else 0
        # Resting golden-to-orange hair & head on pillow
        cs.ellipse(32, 74 + br, 16, 14, "HAIR_MID")
        cs.poly([(16, 76 + br), (22, 92 + br), (30, 84 + br)], "HAIR_TIP")
        cs.ellipse(34, 76 + br, 11, 10, "SKIN_MID")
        # Closed peaceful eyelashes + blush
        cs.quad_bezier((28, 76 + br), (31, 78 + br), (34, 76 + br), "LASH", r0=0.9, r1=0.9)
        cs.quad_bezier((37, 76 + br), (40, 78 + br), (42, 76 + br), "LASH", r0=0.9, r1=0.9)
        cs.hline(28, 80 + br, 3, "BLUSH"); cs.hline(38, 80 + br, 3, "BLUSH")
        cs.hline(34, 82 + br, 3, "MOUTH")
        # Bangs + goggles resting pushed up + red bow
        cs.ellipse(33, 66 + br, 12, 6, "HAIR_HI")
        cs.poly([(18, 66 + br), (10, 62 + br), (11, 71 + br), (20, 71 + br)], "RED_MID")
        cs.ellipse(29, 63 + br, 4.2, 3.2, "STL_HI"); cs.ellipse(38, 63 + br, 4.2, 3.2, "STL_HI")
        # Resting red-top shoulder peeking out from quilt
        cs.ellipse(54, 80 + br, 15, 9, "RED_MID")
        cs.ellipse(50, 79 + br, 6, 5, "SKIN_MID")
        cs.add_selective_outline(hue_aware=True)
        frames.append(cs)
    # Frames 5..7: Waking up stretch!
    for i in range(3):
        cw = PxCanvas(96, 128)
        draw_hub_body_front(cw, 48, 46 - i * 2, coat=False, expr="smile" if i == 2 else "calm",
                            blink=(i == 0), arm_pose="hammer_up" if i == 1 else "idle", glint=(i == 2))
        frames.append(cw)
    meta["kaela_hub_bed"] = pack_strip(frames, out_dir / "kaela_hub_bed.png")
    return meta


# =============================================================================
# 2. ZOOMED FORGE STAGE KAELA (320x256 HI-BIT SHOWPIECE — COAT OFF & COAT ON!)
# =============================================================================

def draw_forge_head(c, cx, cy, expr="calm", look_x=0, hair_sway=0, glint=False):
    """Hi-Bit 320x256 Anime Head for Zoomed Forge Stage (~52px wide face, clean Ref #3/#4 likeness!)."""
    # 1. Twin Horizontal Crimson-Gold Striped Ribbon Bow behind head (sleek tapered anime bow loops!)
    for sx in (-1, 1):
        bx = cx + sx * 24
        by = cy - 4
        bow_pts = [
            (bx, by - 5),
            (bx + sx * 19, by - 12 + hair_sway * 0.5),
            (bx + sx * 24, by - 4 + hair_sway * 0.5),
            (bx + sx * 20, by + 6 + hair_sway * 0.4),
            (bx + sx * 8, by + 7),
            (bx, by + 4),
        ]
        c.poly(bow_pts, "RED_MID")
        c.poly([(bx + sx * 2, by - 4), (bx + sx * 18, by - 10), (bx + sx * 20, by - 3), (bx + sx * 2, by)], "RED_HI")
        c.line(bx + sx * 3, by + 2, bx + sx * 16, by + 3, "RED_SH", width=2)
        # Clean diagonal golden ribbon stripe near outer tip!
        c.line(bx + sx * 16, by - 9, bx + sx * 19, by + 4, "GOLD_HI", width=2)
        c.line(bx + sx * 19, by - 8, bx + sx * 21, by + 2, "GOLD_MID", width=1)

    # 2. Full Golden Bob Back Hair + Warm Sunset Orange Tips (Ref #3 & #4!)
    c.ellipse(cx, cy - 4, 33, 30, "HAIR_MID")
    # Fluffy back cheek tips fading smoothly into sunset orange
    c.poly([(cx - 32, cy + 4), (cx - 25, cy + 28), (cx - 14, cy + 20)], "HAIR_TIP")
    c.poly([(cx + 32, cy + 4), (cx + 26, cy + 26), (cx + 14, cy + 19)], "HAIR_TIP")
    c.poly([(cx - 29, cy + 8), (cx - 23, cy + 24), (cx - 17, cy + 16)], "HAIR_TIPH")
    # Signature longer wavy asymmetric golden-to-orange strand draping down right shoulder (viewer's left!)
    c.quad_bezier((cx - 27, cy + 5), (cx - 31 + hair_sway, cy + 24), (cx - 21 + hair_sway * 1.3, cy + 44), "HAIR_TIP", r0=6.2, r1=1.8)
    c.quad_bezier((cx - 26, cy + 3), (cx - 28 + hair_sway * 0.7, cy + 19), (cx - 22 + hair_sway * 0.9, cy + 34), "HAIR_TIPH", r0=4.2, r1=1.5)
    c.quad_bezier((cx - 24, cy + 1), (cx - 25 + hair_sway * 0.4, cy + 13), (cx - 22 + hair_sway * 0.5, cy + 22), "HAIR_HI", r0=3.2, r1=1.0)

    # 3. Sculpted Sleek Anime V-Chin Porcelain Face (Ref #3 & #4!)
    face_pts = [
        (cx - 23, cy - 16), (cx + 23, cy - 16),
        (cx + 23, cy + 5),  (cx + 19, cy + 16),
        (cx + 11, cy + 24), (cx + 4, cy + 28), (cx, cy + 29),
        (cx - 4, cy + 28),  (cx - 11, cy + 24),
        (cx - 19, cy + 16), (cx - 23, cy + 5),
    ]
    c.poly(face_pts, "SKIN_MID")
    c.ellipse(cx - 3, cy + 6, 14, 11, "SKIN_HI")
    # Subtle soft fringe shadow across upper brow
    c.poly([(cx - 23, cy - 16), (cx + 23, cy - 16), (cx + 21, cy - 4), (cx - 21, cy - 4)], "SKIN_SH")
    c.quad_bezier((cx - 18, cy + 16), (cx, cy + 28), (cx + 18, cy + 16), "SKIN_SH", r0=1.0, r1=1.0)

    # Left Ear + Crisp Silver Ingot Earring (viewer's right, Ref #4!)
    c.ellipse(cx + 23, cy + 6, 4.0, 6.0, "SKIN_MID")
    c.ellipse(cx + 22.5, cy + 6, 2.0, 3.5, "SKIN_SH")
    c.poly([(cx + 23, cy + 13), (cx + 28, cy + 13), (cx + 29, cy + 24), (cx + 24, cy + 25)], "STL_MID")
    c.poly([(cx + 23, cy + 13), (cx + 26, cy + 13), (cx + 27, cy + 23), (cx + 24, cy + 24)], "STL_HI")
    c.line(cx + 24, cy + 14, cx + 25, cy + 22, "STL_SPEC", width=1)

    # 4. Crisp Half-Lidded Sharp Crimson Anime Eyes (positioned cleanly BELOW bangs — Ref #3 & #4!)
    ey = cy + 6
    if expr == "smile":
        for sx in (-1, 1):
            ex = cx + sx * 12 + look_x
            c.quad_bezier((ex - 7, ey + 2), (ex, ey - 3.5), (ex + 7, ey + 2), "LASH", r0=1.8, r1=1.6)
    elif expr == "fail":
        for sx in (-1, 1):
            ex = cx + sx * 12
            c.quad_bezier((ex - 6, ey + 1), (ex, ey + 2.5), (ex + 6, ey + 1), "LASH", r0=1.5, r1=1.5)
            c.hline(ex - 5, ey + 5, 10, "SKIN_SH")
    else:
        for sx in (-1, 1):
            ex = cx + sx * 12 + look_x
            eye_box = [(ex - 7, ey - 2), (ex + 7, ey - 2), (ex + 6, ey + 5), (ex - 6, ey + 5)]
            c.poly(eye_box, "EYE_WHT")
            c.hline(ex - 7, ey - 2, 14, "EYE_WSH")
            c.hline(ex - 6, ey - 1, 12, "EYE_WSH")
            ix = ex + look_x * 0.5
            c.ellipse(ix, ey + 2, 4.4, 3.6, "EYE_MID")
            c.ellipse(ix, ey + 1, 3.0, 2.0, "EYE_DARK")
            c.ellipse(ix, ey + 3.6, 2.8, 1.3, "EYE_HI")
            c.rect(ix - 2, ey, 2, 2, "EYE_WHT")
            c.p(ix + 2, ey + 3, "EYE_WHT")
            c.quad_bezier((ex - 8, ey - 2), (ex, ey - 4.5), (ex + 8, ey - 2), "LASH", r0=1.8, r1=1.7)
            c.line(ex + sx * 6, ey - 3, ex + sx * 9, ey - 4, "LASH", width=2)
            c.hline(ex - 4, ey + 5, 8, "OUT_SKIN")
            by_off = -8 if expr in ("calm", "smirk") else (-7 if expr == "focus" else -9)
            if expr == "focus":
                c.line(ex - sx * 6, ey + by_off + 2, ex + sx * 5, ey + by_off, "OUT_HAIR", width=1)
            else:
                c.quad_bezier((ex - 5, ey + by_off + 1), (ex, ey + by_off - 1), (ex + 5, ey + by_off + 1), "OUT_HAIR", r0=0.9, r1=0.9)

    # Subtle nose & gentle cheek blush + understated cool smirk!
    c.p(cx, cy + 14, "SKIN_SH")
    c.ellipse(cx - 16, ey + 8, 3.8, 1.8, "BLUSH")
    c.ellipse(cx + 16, ey + 8, 3.8, 1.8, "BLUSH")
    my = cy + 20
    if expr == "smirk" or expr == "smile":
        c.quad_bezier((cx - 5, my), (cx, my + 2.0), (cx + 6, my - 1), "MOUTH", r0=0.9, r1=0.9)
    elif expr == "focus":
        c.hline(cx - 4, my, 8, "MOUTH")
    elif expr == "fail":
        c.quad_bezier((cx - 4, my + 1), (cx, my - 1), (cx + 4, my + 1), "MOUTH", r0=0.9, r1=0.9)
    else:
        c.quad_bezier((cx - 4, my), (cx, my + 1.4), (cx + 4, my), "MOUTH", r0=0.85, r1=0.85)

    # 5. Smooth Solid Layered Anime Crown & Parted Sweeping Bangs (ZERO gaps, ZERO eye-clutter — Ref #3/#4!)
    c.ellipse(cx, cy - 21, 31, 16, "HAIR_MID")
    c.ellipse(cx - 3, cy - 24, 24, 11, "HAIR_HI")
    # Solid continuous upper fringe base above eyebrows (clean parted arch in center!)
    c.poly([
        (cx - 26, cy - 16), (cx + 26, cy - 16),
        (cx + 25, cy + 2),  (cx + 18, cy - 4),
        (cx + 8, cy - 5),   (cx + 3, cy - 12),   # clean natural right-center part!
        (cx - 2, cy - 4),   (cx - 12, cy - 2),
        (cx - 18, cy - 4),  (cx - 25, cy + 3),
    ], "HAIR_HI")
    # Soft golden-amber strand contour creases & silky lemon top specular!
    c.quad_bezier((cx - 18, cy - 24), (cx - 2, cy - 28), (cx + 16, cy - 23), "HAIR_SPEC", r0=1.8, r1=1.4)
    c.quad_bezier((cx - 2, cy - 20), (cx - 6, cy - 8), (cx - 14, cy + 2), "HAIR_HI", r0=3.4, r1=1.0)
    c.quad_bezier((cx - 3, cy - 18), (cx - 6, cy - 8), (cx - 13, cy + 1), "HAIR_SH", r0=0.8, r1=0.6)
    c.quad_bezier((cx + 7, cy - 19), (cx + 12, cy - 10), (cx + 19, cy - 2), "HAIR_HI", r0=3.2, r1=1.0)
    # Soft curved cheek-framing golden-to-orange locks!
    c.quad_bezier((cx - 24, cy - 8), (cx - 29, cy + 10), (cx - 18, cy + 17), "HAIR_MID", r0=4.2, r1=1.6)
    c.quad_bezier((cx - 25, cy - 4), (cx - 29, cy + 11), (cx - 19, cy + 17), "HAIR_TIPH", r0=2.2, r1=1.4)
    c.quad_bezier((cx + 24, cy - 8), (cx + 29, cy + 9), (cx + 18, cy + 16), "HAIR_MID", r0=4.0, r1=1.6)
    c.quad_bezier((cx + 25, cy - 4), (cx + 29, cy + 10), (cx + 19, cy + 16), "HAIR_TIPH", r0=2.2, r1=1.4)
    # Signature top ahoge hair tuft!
    c.quad_bezier((cx - 2, cy - 35), (cx + 2, cy - 42), (cx + 9, cy - 39), "HAIR_HI", r0=2.2, r1=0.8)

    # 6. Red Headband + High-Detail Metallic Silver Goggles!
    c.quad_bezier((cx - 25, cy - 17), (cx, cy - 31), (cx + 25, cy - 17), "RED_MID", r0=3.8, r1=3.8)
    c.quad_bezier((cx - 23, cy - 18), (cx, cy - 31), (cx + 23, cy - 18), "RED_HI", r0=1.8, r1=1.8)
    c.quad_bezier((cx - 24, cy - 17), (cx - 26, cy - 6), (cx - 26, cy + 3), "LTH_SH", r0=2.0, r1=1.8)
    c.quad_bezier((cx + 24, cy - 17), (cx + 26, cy - 6), (cx + 26, cy + 3), "LTH_SH", r0=2.0, r1=1.8)
    for sx in (-1, 1):
        gx = cx + sx * 12.0
        gy = cy - 27
        c.ellipse(gx, gy + 1, 11.0, 8.2, "RED_SH")
        c.ellipse(gx, gy, 10.0, 7.2, "RED_MID")
        c.ellipse(gx, gy - 0.5, 9.2, 6.8, "STL_DARK")
        c.ellipse(gx, gy - 0.5, 8.2, 5.9, "STL_HI")
        c.ellipse(gx, gy - 0.5, 6.2, 4.4, "STL_SH")
        c.ellipse(gx, gy - 0.5, 5.2, 3.6, "RED_DARK")
        c.ellipse(gx - 1.5, gy - 1.2, 3.0, 1.8, "LTH_MID")
        c.ellipse(gx - 2.0, gy - 1.8, 1.6, 1.0, "STL_SPEC")
        if glint:
            c.line(gx - 4, gy + 2, gx + 4, gy - 3, "FIRE_W", width=2)
    c.rect(cx - 4, cy - 30, 8, 5, "LTH_MID")
    c.hline(cx - 4, cy - 30, 8, "LTH_HI")
    if glint:
        draw_star_sparkle(c, int(cx - 14), int(cy - 28), r=10)


def draw_forge_kaela(c, coat=False, expr="calm", look_x=0, body_dx=0, body_dy=0,
                     r_elbow=None, r_hand=None, l_elbow=None, l_hand=None,
                     hammer_angle=None, hammer_gleam=False, smear=None,
                     tongs=None, held_sword=None, fire_rim=0.0, glint=False):
    """
    320x256 Zoomed Forge Stage Kaela!
    Waist/hips are cleanly bounded at y <= 236 so she sits naturally BEHIND the foreground Anvil
    while her arms, hammer, and tongs extend cleanly over the sword!
    """
    cx = 160 + body_dx
    neck_y = 104 + body_dy
    sh_y = 122 + body_dy
    waist_y = 186 + body_dy
    hip_y = 212 + body_dy
    bot_y = 240  # cleanly sits behind anvil face!

    # 1. Back Hair & Coat Backdrop (rounded coat shoulders behind torso — no square corners!)
    if coat:
        c.poly([(cx - 32, sh_y - 4), (cx + 32, sh_y - 4), (cx + 46, bot_y), (cx - 46, bot_y)], "BLK_SH")
        c.ellipse(cx - 32, sh_y + 4, 12, 10, "BLK_SH")
        c.ellipse(cx + 32, sh_y + 4, 12, 10, "BLK_SH")
        c.poly([(cx - 28, sh_y + 6), (cx + 28, sh_y + 6), (cx + 34, bot_y), (cx - 34, bot_y)], "RED_SH")

    # 2. Natural Sculpted Shoulders, Collarbones & Connected Neck (Ref #4 & #7!)
    c.poly([(cx - 32, sh_y), (cx + 32, sh_y), (cx + 27, sh_y + 24), (cx - 27, sh_y + 24)], "SKIN_MID")
    c.ellipse(cx - 29, sh_y + 4, 10, 9, "SKIN_MID")
    c.ellipse(cx + 29, sh_y + 4, 10, 9, "SKIN_MID")
    c.ellipse(cx - 27, sh_y + 2, 6, 4, "SKIN_HI")
    c.ellipse(cx + 27, sh_y + 2, 6, 4, "SKIN_HI")
    # Graceful slender neck connecting seamlessly right up into jawline (y=90..124)!
    c.poly([(cx - 8, neck_y - 14), (cx + 8, neck_y - 14), (cx + 11, sh_y + 4), (cx - 11, sh_y + 4)], "SKIN_MID")
    c.poly([(cx - 8, neck_y - 14), (cx + 8, neck_y - 14), (cx + 7, neck_y + 3), (cx - 7, neck_y + 3)], "SKIN_SH")

    # 3. High-Waisted Black Shorts + Chunky Brown Belt + Dual-Hammer Holster (waist..bot_y)
    c.poly([(cx - 28, hip_y - 6), (cx + 28, hip_y - 6), (cx + 34, bot_y), (cx - 34, bot_y)], "BLK_SH")
    c.poly([(cx - 26, hip_y - 4), (cx + 26, hip_y - 4), (cx + 29, bot_y), (cx - 29, bot_y)], "BLK_MID")
    # Chunky brown leather belt & big ornate gold buckle!
    c.rect(cx - 30, hip_y - 10, 60, 12, "LTH_MID")
    c.hline(cx - 30, hip_y - 10, 60, "LTH_HI")
    c.hline(cx - 30, hip_y + 1, 60, "LTH_DARK")
    for hole_x in range(cx - 24, cx - 8, 6):
        c.circle(hole_x, hip_y - 4, 1.3, "LTH_DARK")
    # Ornate belt buckle
    c.rect(cx - 7, hip_y - 13, 16, 17, "GOLD_MID")
    c.rect(cx - 5, hip_y - 11, 12, 13, "GOLD_HI")
    c.rect(cx - 2, hip_y - 8, 6, 7, "LTH_DARK")
    # Angled Brown Leather Dual-Hammer Holster on Right Hip (viewer's left!)
    c.poly([(cx - 34, hip_y - 2), (cx - 6, hip_y), (cx - 12, bot_y), (cx - 38, bot_y)], "LTH_MID")
    c.line(cx - 33, hip_y, cx - 37, bot_y, "LTH_HI", width=2)
    # Tiny tucked claw hammer detail visible on holster!
    c.line(cx - 26, hip_y + 22, cx - 18, hip_y + 6, "WOOD_DARK", width=3)
    c.rect(cx - 22, hip_y + 3, 12, 5, "STL_HI")
    c.hline(cx - 22, hip_y + 3, 12, "STL_SPEC")

    # 4. Slender Fair Midriff + Ribbed Crimson Halter Crop Top + Barong Brooch (Ref #7!)
    # Exposed midriff
    c.poly([(cx - 22, waist_y - 4), (cx + 22, waist_y - 4), (cx + 25, hip_y - 9), (cx - 25, hip_y - 9)], "SKIN_MID")
    c.ellipse(cx - 2, (waist_y + hip_y) * 0.5 - 6, 13, 8, "SKIN_HI")
    c.hline(cx - 21, waist_y - 3, 42, "SKIN_SH")
    c.vline(cx, waist_y + 6, 4, "SKIN_SH")  # subtle belly button

    # Ribbed vivid crimson halter crop top (smoothly shaded knit contour, Ref #7!)
    c.poly([(cx - 16, sh_y - 2), (cx + 16, sh_y - 2), (cx + 27, sh_y + 34),
            (cx + 24, waist_y - 2), (cx - 24, waist_y - 2), (cx - 27, sh_y + 34)], "RED_MID")
    c.poly([(cx - 21, sh_y + 20), (cx + 21, sh_y + 20), (cx + 23, sh_y + 44), (cx - 23, sh_y + 44)], "RED_HI")
    c.poly([(cx - 24, sh_y + 44), (cx + 24, sh_y + 44), (cx + 23, waist_y - 2), (cx - 23, waist_y - 2)], "RED_MID")
    # Crisp vertical knit ribbing across the full crimson top!
    for rx in range(cx - 22, cx + 23, 4):
        c.vline(rx, sh_y + 16, waist_y - sh_y - 18, "RED_SH")
    c.vline(cx, sh_y + 28, 18, "RED_SH")  # subtle central fabric shadow
    # Indonesian black-and-gold embroidered halter neckline + turquoise bead necklace!
    c.poly([(cx - 13, sh_y - 8), (cx + 13, sh_y - 8), (cx + 21, sh_y + 18), (cx - 21, sh_y + 18)], "BLK_SH")
    c.quad_bezier((cx - 13, sh_y - 8), (cx, sh_y - 4), (cx + 13, sh_y - 8), "GOLD_HI", r0=1.6, r1=1.6)
    # Gold Indonesian filigree swirls on left & right of neckline
    for sx in (-1, 1):
        c.circle(cx + sx * 12, sh_y + 10, 4.5, "GOLD_HI")
        c.circle(cx + sx * 12, sh_y + 10, 2.2, "BLK_SH")
    # Turquoise beaded necklace + round gold central medallion!
    c.quad_bezier((cx - 10, sh_y - 1), (cx, sh_y + 6), (cx + 10, sh_y - 1), "LTH_MID", r0=1.2, r1=1.2)
    for bx_o, by_o in ((-8, 2), (-5, 4), (5, 4), (8, 2)):
        c.circle(cx + bx_o, sh_y + by_o, 1.8, "TURQ_HI")
    c.circle(cx, sh_y + 7, 4.2, "GOLD_MID"); c.circle(cx, sh_y + 7, 2.4, "GOLD_HI"); c.p(cx, sh_y + 7, "TURQ_HI")

    # Brown leather upper chest strap & lower waist belt with ornate gold buckles!
    c.rect(cx - 24, sh_y + 17, 48, 5, "LTH_MID")
    c.hline(cx - 24, sh_y + 17, 48, "LTH_HI")
    c.rect(cx - 6, sh_y + 15, 12, 8, "GOLD_MID"); c.rect(cx - 4, sh_y + 16, 8, 6, "GOLD_HI")
    c.rect(cx - 24, waist_y - 6, 48, 6, "LTH_SH")
    c.hline(cx - 24, waist_y - 6, 48, "LTH_MID")
    c.rect(cx - 6, waist_y - 8, 12, 9, "GOLD_MID"); c.rect(cx - 4, waist_y - 7, 8, 7, "GOLD_HI")
    # Hanging crimson gem & gold charm rods on lower left waist (Ref #7!)
    c.vline(cx + 11, waist_y + 1, 11, "GOLD_HI")
    c.ellipse(cx + 11, waist_y + 13, 2.2, 3.2, "RED_HI")
    for gi in range(3):
        c.vline(cx + 15 + gi * 2, waist_y + 1, 9 + gi, "GOLD_MID")

    # Signature Gold & Turquoise BARONG BROOCH + Hanging Gold Chains (viewer's left chest, Ref #7!)
    bx_b, by_b = cx - 14, sh_y + 29
    c.ellipse(bx_b, by_b, 7.5, 6.8, "GOLD_MID")
    c.ellipse(bx_b, by_b - 1, 5.8, 5.2, "GOLD_HI")
    c.circle(bx_b - 3, by_b - 2, 2.2, "TURQ_HI")
    c.circle(bx_b + 3, by_b - 1, 2.2, "TURQ_MID")
    c.rect(bx_b - 2, by_b + 1, 4, 2, "RED_HI")
    c.p(bx_b, by_b - 2, "GOLD_SPEC")
    for drop in (5, 8, 11):
        c.quad_bezier((bx_b - 5, by_b + 5), (bx_b, by_b + 5 + drop), (bx_b + 5, by_b + 4), "GOLD_HI", r0=0.65, r1=0.65)

    # 5. Coat ON Front Panels, Crimson Lapels, Red Hood Drawstrings & Wrapped Black-Gold Scarf!
    if coat:
        for sx in (-1, 1):
            c.poly([(cx + sx * 19, sh_y - 2), (cx + sx * 27, sh_y),
                    (cx + sx * 32, bot_y), (cx + sx * 22, bot_y)], "RED_MID")
            c.line(cx + sx * 21, sh_y + 1, cx + sx * 25, bot_y, "RED_HI", width=2)
            # Smooth sloped black outer coat body (rounded into shoulders — zero blocky corner!)
            c.poly([(cx + sx * 25, sh_y - 2), (cx + sx * 36, sh_y + 6),
                    (cx + sx * 44, bot_y), (cx + sx * 30, bot_y)], "BLK_MID")
            c.line(cx + sx * 34, sh_y + 8, cx + sx * 41, bot_y, "BLK_HI", width=2)
            c.line(cx + sx * 23, sh_y + 2, cx + sx * 25, waist_y + 2, "RED_HI", width=2)
            c.rect(cx + sx * 24 - 2, waist_y + 2, 5, 9, "RED_MID")
            c.hline(cx + sx * 24 - 2, waist_y + 2, 5, "GOLD_HI")
        for by_btn in (sh_y + 24, sh_y + 52, sh_y + 82, sh_y + 110):
            c.circle(cx - 28, by_btn, 2.0, "GOLD_HI")
        # Cozy wrapped black neck scarf rising cleanly onto neck (Ref #3!)
        c.ellipse(cx, sh_y - 10, 21, 11, "BLK_SH")
        c.ellipse(cx - 2, sh_y - 12, 18, 8, "BLK_MID")
        c.line(cx + 7, sh_y - 19, cx + 9, sh_y, "GOLD_HI", width=2)
        c.line(cx + 11, sh_y - 18, cx + 13, sh_y - 1, "GOLD_MID", width=2)

    # 6. Head Drawn Cleanly Connected Onto Neck (cy = 76 -> chin at 105 overlapping neck 90..124!)
    draw_forge_head(c, cx, 76 + body_dy, expr=expr, look_x=look_x, hair_sway=body_dx * 0.25, glint=glint)

    # 7. Default Natural Arm Coordinates if omitted
    if r_elbow is None:
        r_elbow = (cx - 52, sh_y + 38)
    if r_hand is None:
        r_hand = (cx - 42, sh_y + 68)
    if l_elbow is None:
        l_elbow = (cx + 50, sh_y + 38)
    if l_hand is None:
        l_hand = (cx + 30, sh_y + 72)

    # Optional Hammer Smear Motion Arc behind hammer!
    if smear is not None:
        p0, p1, p2 = smear
        c.quad_bezier(p0, p1, p2, "FIRE_O", r0=10, r1=5)
        c.quad_bezier(p0, p1, p2, "FIRE_Y", r0=6, r1=3)
        c.quad_bezier(p0, p1, p2, "FIRE_W", r0=3, r1=1.5)

    # Optional Held Glowing Sword (for Burn / Flip / Quench!)
    if held_sword is not None:
        sx0, sy0, sang, scol = held_sword
        rad = math.radians(sang)
        ux, uy = math.cos(rad), math.sin(rad)
        px, py = -uy, ux
        # Glowing sword blade extending from tongs!
        pts = [
            (sx0 - px * 4, sy0 - py * 4),
            (sx0 + ux * 68 - px * 4, sy0 + uy * 68 - py * 4),
            (sx0 + ux * 82, sy0 + uy * 82),
            (sx0 + ux * 68 + px * 4, sy0 + uy * 68 + py * 4),
            (sx0 + px * 4, sy0 + py * 4),
        ]
        c.poly(pts, scol)
        c.line(sx0 + ux * 6, sy0 + uy * 6, sx0 + ux * 74, sy0 + uy * 74, "FIRE_W" if scol != "STL_HI" else "STL_SPEC", width=2)

    # Optional Blacksmith Tongs in Left Hand!
    if tongs is not None:
        tx, ty, tang = tongs
        rad = math.radians(tang)
        ux, uy = math.cos(rad), math.sin(rad)
        c.tapered_limb(tx - ux * 12, ty - uy * 12, tx + ux * 28, ty + uy * 28, 2.8, 2.2, "STL_MID", highlight="STL_HI", shadow="STL_DARK")
        c.circle(tx + ux * 12, ty + uy * 12, 3.0, "STL_HI")

    # 8. LEFT ARM (Viewer's Right — Red Arm-Warmer + Crimson/Black Blacksmith Glove + Turquoise Armband!)
    l_sh = (cx + 32, sh_y + 4)
    if coat:
        c.tapered_limb(l_sh[0], l_sh[1], l_elbow[0], l_elbow[1], 10.5, 8.8, "BLK_MID", highlight="BLK_HI", shadow="BLK_DARK")
        c.tapered_limb(l_elbow[0], l_elbow[1], l_hand[0], l_hand[1], 8.8, 7.2, "BLK_MID", highlight="BLK_HI", shadow="BLK_DARK")
        # Red glove cuff + hand!
        c.tapered_limb(l_elbow[0] + (l_hand[0] - l_elbow[0]) * 0.65,
                       l_elbow[1] + (l_hand[1] - l_elbow[1]) * 0.65,
                       l_hand[0], l_hand[1], 7.8, 6.8, "RED_MID", highlight="RED_HI", shadow="RED_SH")
    else:
        c.tapered_limb(l_sh[0], l_sh[1], l_elbow[0], l_elbow[1], 8.0, 6.8, "SKIN_MID", highlight="SKIN_HI", shadow="SKIN_SH")
        # Turquoise beaded upper armband!
        amx, amy = (l_sh[0] + l_elbow[0]) * 0.5, (l_sh[1] + l_elbow[1]) * 0.5
        c.ellipse(amx, amy, 8.2, 3.2, "GOLD_MID")
        for dx_t in (-4, 0, 4):
            c.circle(amx + dx_t, amy, 2.0, "TURQ_HI")
        # Vivid ribbed crimson red arm-warmer & glove!
        c.tapered_limb(l_elbow[0], l_elbow[1], l_hand[0], l_hand[1], 7.8, 6.6, "RED_MID", highlight="RED_HI", shadow="RED_SH")
    c.circle(l_hand[0], l_hand[1], 7.2, "RED_MID")
    c.circle(l_hand[0] - 1, l_hand[1] - 1, 3.5, "RED_HI")
    c.circle(l_hand[0] + 2, l_hand[1] + 2, 3.0, "BLK_SH")

    # 9. RIGHT ARM (Viewer's Left — Detached Black Sleeve + Leather Straps + Bare Hand w/ Gold Ring + Hammer!)
    if hammer_angle is not None:
        draw_hammer_pixel(c, r_hand[0], r_hand[1], hammer_angle, length=62, head_w=28, head_h=16, gleam=hammer_gleam)

    r_sh = (cx - 32, sh_y + 4)
    if coat:
        c.tapered_limb(r_sh[0], r_sh[1], r_elbow[0], r_elbow[1], 10.5, 8.8, "BLK_MID", highlight="BLK_HI", shadow="BLK_DARK")
        c.tapered_limb(r_elbow[0], r_elbow[1], r_hand[0], r_hand[1], 8.8, 7.0, "BLK_MID", highlight="BLK_HI", shadow="BLK_DARK")
    else:
        c.tapered_limb(r_sh[0], r_sh[1], r_elbow[0], r_elbow[1], 8.0, 6.8, "SKIN_MID", highlight="SKIN_HI", shadow="SKIN_SH")
        # Detached black right sleeve starting mid-bicep with double brown buckled leather straps (Ref #7!)
        mid_x, mid_y = r_sh[0] + (r_elbow[0] - r_sh[0]) * 0.38, r_sh[1] + (r_elbow[1] - r_sh[1]) * 0.38
        c.tapered_limb(mid_x, mid_y, r_elbow[0], r_elbow[1], 7.4, 6.8, "BLK_MID", highlight="BLK_HI", shadow="BLK_DARK")
        c.tapered_limb(r_elbow[0], r_elbow[1], r_hand[0], r_hand[1], 6.8, 5.8, "BLK_MID", highlight="BLK_HI", shadow="BLK_DARK")
        c.ellipse(mid_x, mid_y, 7.6, 3.0, "LTH_MID"); c.circle(mid_x - 3, mid_y, 1.8, "GOLD_HI")
    # Bare fair right hand gripping hammer + signature gold diamond ring!
    c.circle(r_hand[0], r_hand[1], 7.0, "SKIN_MID")
    c.circle(r_hand[0] - 1, r_hand[1] - 1, 3.6, "SKIN_HI")
    c.circle(r_hand[0] - 3, r_hand[1] + 2, 2.0, "GOLD_HI")

    c.add_selective_outline(hue_aware=True)
    if fire_rim > 0.01:
        c.apply_firelight_rim(side="left", strength=fire_rim)


def generate_forge_kaela_sheets(out_dir):
    meta = {}
    for coat in (False, True):
        sfx = "coat" if coat else "nocoat"

        # 1. BPM Idle (4f)
        frames = []
        for i in range(4):
            c = PxCanvas(320, 256)
            dy = -3 if i in (1, 2) else 0
            draw_forge_kaela(
                c, coat=coat, expr="calm", body_dy=dy,
                r_elbow=(106, 158 + dy), r_hand=(118, 186 + dy),
                l_elbow=(212, 160 + dy), l_hand=(192, 194 + dy),
                hammer_angle=-126 + (i % 2) * 3, tongs=(192, 194 + dy, 162),
            )
            frames.append(c)
        meta[f"kaela_forge_idle_{sfx}"] = pack_strip(frames, out_dir / f"kaela_forge_idle_{sfx}.png")

        # 2. Stage Intro (4f: cool goggles-shine & raise hammer!)
        frames = []
        intro_cfg = [
            ("calm", 0, (108, 160), (118, 190), -130, False),
            ("smirk", -2, (100, 150), (112, 174), -118, False),
            ("smirk", -3, (96, 138), (110, 152), -102, True),
            ("focus", -1, (104, 154), (116, 182), -122, False),
        ]
        for expr, dy, rel, rhd, hang, gl in intro_cfg:
            c = PxCanvas(320, 256)
            draw_forge_kaela(
                c, coat=coat, expr=expr, body_dy=dy,
                r_elbow=rel, r_hand=rhd, l_elbow=(212, 160 + dy), l_hand=(192, 194 + dy),
                hammer_angle=hang, hammer_gleam=gl, tongs=(192, 194 + dy, 162), glint=gl,
            )
            frames.append(c)
        meta[f"kaela_forge_intro_{sfx}"] = pack_strip(frames, out_dir / f"kaela_forge_intro_{sfx}.png")

        # 3. Hammer Swing (7f: Windup Low, Mid, Peak Gleam, Blazing Smear, Impact Slam, Recoil, Miss!)
        frames = []
        ham_cfg = [
            # (expr, dx, dy, r_el, r_hd, l_el, l_hd, hang, gleam, smear)
            ("focus", -2, -2, (102, 152), (104, 158), (212, 162), (192, 196), -118, False, None),
            ("focus", -4, -5, (98, 134),  (98, 122),  (214, 162), (192, 196), -96,  False, None),
            ("focus", -5, -7, (102, 118), (108, 96),  (214, 160), (192, 194), -72,  True,  None),
            ("focus",  2,  0, (108, 152), (132, 178), (210, 164), (190, 198), -18,  False, ((108, 42), (186, 86), (176, 196))),
            ("smirk",  4,  4, (116, 166), (144, 200), (208, 166), (188, 200),  12,  True,  None),
            ("calm",   1,  1, (110, 162), (130, 192), (210, 162), (190, 196), -48,  False, None),
            ("fail",  -3,  4, (106, 170), (126, 206), (216, 170), (202, 206),  32,  False, None),
        ]
        for expr, dx, dy, rel, rhd, lel, lhd, hang, gl, sm in ham_cfg:
            c = PxCanvas(320, 256)
            draw_forge_kaela(
                c, coat=coat, expr=expr, body_dx=dx, body_dy=dy,
                r_elbow=rel, r_hand=rhd, l_elbow=lel, l_hand=lhd,
                hammer_angle=hang, hammer_gleam=gl, smear=sm, tongs=(lhd[0], lhd[1], 165),
            )
            frames.append(c)
        meta[f"kaela_forge_hammer_{sfx}"] = pack_strip(frames, out_dir / f"kaela_forge_hammer_{sfx}.png")

        # 4. Sword Burn (5f: Lean Left -> Hold Heating A/B w/ vivid orange firelight rim -> White-Hot Peak -> Miss!)
        frames = []
        burn_cfg = [
            ("focus", -8,  0, (106, 162), (120, 192), (192, 166), (146, 186), "FIRE_O", 0.35, False),
            ("focus", -14, 2, (102, 164), (116, 196), (182, 168), (118, 182), "FIRE_O", 0.72, False),
            ("focus", -15, 1, (100, 162), (114, 194), (180, 166), (114, 180), "FIRE_Y", 0.85, False),
            ("smirk", -10, -2, (104, 158), (118, 188), (188, 160), (134, 174), "FIRE_W", 0.95, True),
            ("fail",  -6,  4, (108, 168), (122, 200), (196, 172), (148, 196), "BLK_HI", 0.25, False),
        ]
        for expr, dx, dy, rel, rhd, lel, lhd, scol, rim, gl in burn_cfg:
            c = PxCanvas(320, 256)
            draw_forge_kaela(
                c, coat=coat, expr=expr, look_x=-3, body_dx=dx, body_dy=dy,
                r_elbow=rel, r_hand=rhd, l_elbow=lel, l_hand=lhd,
                hammer_angle=-135, tongs=(lhd[0], lhd[1], 178),
                held_sword=(lhd[0] - 10, lhd[1], 180, scol),
                fire_rim=rim, glint=gl,
            )
            frames.append(c)
        meta[f"kaela_forge_burn_{sfx}"] = pack_strip(frames, out_dir / f"kaela_forge_burn_{sfx}.png")

        # 5. Bellows Pump (4f: Reach Left -> Pump Down -> Flare Up -> Miss!)
        frames = []
        bel_cfg = [
            ("calm",  -8,  0, (96, 146),  (74, 134),  (210, 164), (192, 196), 0.25),
            ("focus", -12, 4, (94, 162),  (72, 164),  (208, 168), (190, 200), 0.72),
            ("smirk", -8, -2, (98, 144),  (76, 132),  (210, 160), (192, 194), 0.50),
            ("fail",  -6,  4, (100, 164), (82, 170),  (212, 170), (196, 202), 0.15),
        ]
        for expr, dx, dy, rel, rhd, lel, lhd, rim in bel_cfg:
            c = PxCanvas(320, 256)
            draw_forge_kaela(
                c, coat=coat, expr=expr, look_x=-3, body_dx=dx, body_dy=dy,
                r_elbow=rel, r_hand=rhd, l_elbow=lel, l_hand=lhd,
                hammer_angle=None, tongs=(lhd[0], lhd[1], 160), fire_rim=rim,
            )
            frames.append(c)
        meta[f"kaela_forge_bellows_{sfx}"] = pack_strip(frames, out_dir / f"kaela_forge_bellows_{sfx}.png")

        # 6. Tongs Blade Flip (5f: Glint Ready -> Flick Up -> Midair Spin -> Catch Smirk -> Miss!)
        frames = []
        flip_cfg = [
            ("focus", 0,  0, (212, 164), (192, 196), (170, 190, 180, "FIRE_Y"), True),
            ("focus", 2, -4, (210, 150), (196, 166), (168, 142, 145, "FIRE_W"), False),
            ("smirk", 2, -5, (208, 144), (194, 158), (162, 128, 35,  "FIRE_W"), True),
            ("smirk", 0,  1, (212, 162), (190, 194), (168, 190, 180, "FIRE_Y"), False),
            ("fail", -2,  4, (218, 172), (206, 204), (176, 202, 205, "STL_SH"), False),
        ]
        for expr, dx, dy, lel, lhd, hsw, gl in flip_cfg:
            c = PxCanvas(320, 256)
            draw_forge_kaela(
                c, coat=coat, expr=expr, body_dx=dx, body_dy=dy,
                r_elbow=(106 + dx, 158 + dy), r_hand=(118 + dx, 188 + dy),
                l_elbow=lel, l_hand=lhd, hammer_angle=-130,
                tongs=(lhd[0], lhd[1], 160), held_sword=hsw, glint=gl,
            )
            frames.append(c)
        meta[f"kaela_forge_flip_{sfx}"] = pack_strip(frames, out_dir / f"kaela_forge_flip_{sfx}.png")

        # 7. Water Quench (5f: Hover Right -> Plunge -> Steam Smile -> Proud Lift -> Miss!)
        frames = []
        quench_cfg = [
            ("focus", 10, -2, (218, 152), (242, 162), (250, 158, 72, "FIRE_Y"), False),
            ("focus", 14,  5, (220, 166), (248, 198), (254, 196, 86, "FIRE_W"), False),
            ("smile", 12,  2, (220, 162), (246, 190), (252, 186, 84, "STL_HI"), True),
            ("smirk",  8, -3, (216, 148), (236, 156), (242, 152, 20, "STL_HI"), True),
            ("fail",   8,  4, (222, 172), (244, 204), (248, 200, 95, "STL_SH"), False),
        ]
        for expr, dx, dy, lel, lhd, hsw, gl in quench_cfg:
            c = PxCanvas(320, 256)
            draw_forge_kaela(
                c, coat=coat, expr=expr, look_x=3, body_dx=dx, body_dy=dy,
                r_elbow=(112 + dx, 160 + dy), r_hand=(126 + dx, 190 + dy),
                l_elbow=lel, l_hand=lhd, hammer_angle=-135,
                tongs=(lhd[0], lhd[1], 30), held_sword=hsw, glint=gl,
            )
            frames.append(c)
        meta[f"kaela_forge_quench_{sfx}"] = pack_strip(frames, out_dir / f"kaela_forge_quench_{sfx}.png")

        # 8. Results Endings (6f: S-Rank 2f, Clear 2f, Fail "GSH..." 2f!)
        frames = []
        res_cfg = [
            # S-Rank: Proud hammer rested cleanly over shoulder + cool smile & star gleam!
            ("smile", 0, -2, (102, 148), (112, 134), (210, 160), (192, 186), -138, True),
            ("smile", 0,  0, (102, 150), (112, 136), (210, 162), (192, 188), -135, True),
            # Clear (A/B): Satisfied cool smirk + hammer ready!
            ("smirk", 0, -1, (106, 156), (118, 184), (212, 160), (192, 192), -122, False),
            ("smirk", 0,  1, (106, 158), (118, 186), (212, 162), (192, 194), -120, False),
            # Fail (C): Tired slumped "GSH..."
            ("fail",  0,  5, (112, 174), (126, 206), (214, 174), (198, 208),  36, False),
            ("fail",  0,  7, (112, 176), (126, 208), (214, 176), (198, 210),  40, False),
        ]
        for expr, dx, dy, rel, rhd, lel, lhd, hang, gl in res_cfg:
            c = PxCanvas(320, 256)
            draw_forge_kaela(
                c, coat=coat, expr=expr, body_dx=dx, body_dy=dy,
                r_elbow=rel, r_hand=rhd, l_elbow=lel, l_hand=lhd,
                hammer_angle=hang, hammer_gleam=gl, glint=gl,
            )
            frames.append(c)
        meta[f"kaela_forge_results_{sfx}"] = pack_strip(frames, out_dir / f"kaela_forge_results_{sfx}.png")

    return meta


# =============================================================================
# 3. CAVE MINING KAELA (128x128 PURE HI-BIT SIDE-PROFILE FACING RIGHT, COAT ON!)
# =============================================================================

def generate_mining_kaela_sheets(out_dir):
    """
    2D Flat Side-View Cave Mining Kaela (128x128, Coat ON per A3!).
    Kaela stands centered around x=52, feet on y=120, facing RIGHT toward the 32x32 cave blocks!
    """
    meta = {}
    CX, FY, S = 52, 120, 1.04

    # 1. Walk Right with Pickaxe (8f smooth stride!)
    frames = []
    for i in range(8):
        c = PxCanvas(128, 128)
        ang = (i / 8.0) * math.pi * 2.0
        stride = math.sin(ang)
        bob = -abs(math.cos(ang)) * 3.2
        l_el = (CX + 4 + stride * 4, 62 + bob)
        l_hd = (CX + 20 + stride * 5, 68 + bob)
        draw_hub_side_profile(
            c, CX, FY, coat=True, stride=stride, bob=bob, expr="calm",
            arm_l=(l_el, l_hd), tool="pickaxe", tool_angle=-36 + stride * 7, scale=S,
        )
        frames.append(c)
    meta["kaela_mine_walk"] = pack_strip(frames, out_dir / "kaela_mine_walk.png")

    # 2. Pickaxe Multi-Hit Swing (7f: Windup Low -> Windup High -> Peak Gleam -> Smear Arc -> Crunch Impact -> Recoil -> Stumble Miss!)
    frames = []
    swing_cfg = [
        # (expr, stride, bob, l_el, l_hd, p_ang, gleam, smear)
        ("focus", -0.2,  0, (44, 56), (34, 44), -138, False, None),
        ("focus", -0.35, -3, (40, 44), (32, 26), -118, False, None),
        ("focus", -0.4,  -4, (44, 38), (44, 18), -96,  True,  None),
        ("focus",  0.3,  -1, (64, 52), (82, 56), -12,  False, ((48, 12), (96, 26), (112, 66))),
        ("smirk",  0.45,  2, (66, 60), (86, 70),  12,  True,  None),
        ("calm",   0.15,  0, (60, 62), (76, 68), -28,  False, None),
        ("miss",  -0.25,  3, (56, 70), (68, 86),  48,  False, None),
    ]
    for expr, st, bob, lel, lhd, pang, gl, sm in swing_cfg:
        c = PxCanvas(128, 128)
        if sm is not None:
            p0, p1, p2 = sm
            c.quad_bezier(p0, p1, p2, "DIA_MID", r0=6, r1=3)
            c.quad_bezier(p0, p1, p2, "DIA_SPEC", r0=2.5, r1=1.2)
        draw_hub_side_profile(
            c, CX, FY, coat=True, stride=st, bob=bob, expr=expr,
            arm_l=(lel, lhd), tool="pickaxe", tool_angle=pang, gleam=gl, scale=S,
        )
        frames.append(c)
    meta["kaela_mine_swing"] = pack_strip(frames, out_dir / "kaela_mine_swing.png")

    # 3. Hold-Release Dense Ore Vein Drill/Chip (5f: Brace -> Vibrate A -> Vibrate B -> Peak Charge Gleam -> Shatter Pop!)
    frames = []
    hold_cfg = [
        ("focus",  0.35, 2, (62, 62), (80, 66), -6,  False, False),
        ("focus",  0.42, 3, (65, 60), (86, 64),  2,  False, True),
        ("focus",  0.38, 1, (61, 63), (82, 67), -8,  False, True),
        ("focus",  0.45, 2, (66, 58), (88, 62),  4,  True,  True),
        ("find",  -0.1, -3, (56, 50), (74, 42), -58, True,  False),
    ]
    for expr, st, bob, lel, lhd, pang, gl, sparks in hold_cfg:
        c = PxCanvas(128, 128)
        draw_hub_side_profile(
            c, CX, FY, coat=True, stride=st, bob=bob, expr=expr,
            arm_l=(lel, lhd), tool="pickaxe", tool_angle=pang, gleam=gl, scale=S,
        )
        if sparks:
            draw_star_sparkle(c, 114, 64, r=5 if not gl else 8, col_core="FIRE_W", col_tip="DIA_HI")
        frames.append(c)
    meta["kaela_mine_hold"] = pack_strip(frames, out_dir / "kaela_mine_hold.png")

    # 4. Torch Placement in Darkness (5f: Pull Torch Ready -> Reach Wall -> Slap Wall w/ Warm Firelight -> Cool Nod -> Dark-Trip Miss!)
    frames = []
    torch_cfg = [
        ("focus",  0.1,  0, (56, 62), (72, 60), -72, False, 0),
        ("focus",  0.25, -2, (64, 52), (84, 44), -62, True,  1),
        ("smirk",  0.2,  -1, (68, 50), (90, 42), -80, True,  0),
        ("smile",  0.0,   0, (58, 64), (72, 68), -45, True,  1),
        ("miss",  -0.3,   4, (44, 68), (58, 84),  35, False, 0),
    ]
    for idx, (expr, st, bob, lel, lhd, tang, rim, ph) in enumerate(torch_cfg):
        c = PxCanvas(128, 128)
        tl = "torch" if idx < 3 else ("pickaxe" if idx == 3 else None)
        draw_hub_side_profile(
            c, CX, FY, coat=True, stride=st, bob=bob, expr=expr,
            arm_l=(lel, lhd), tool=tl, tool_angle=tang, fire_rim=rim, torch_phase=ph, scale=S,
        )
        frames.append(c)
    meta["kaela_mine_torch"] = pack_strip(frames, out_dir / "kaela_mine_torch.png")

    # 5. Ore Discovery Expression (4f: Cool understated sparkle-smirk holding up discovered ore!)
    frames = []
    for i in range(4):
        c = PxCanvas(128, 128)
        bob = -2 if i in (1, 2) else 0
        draw_hub_side_profile(
            c, CX, FY, coat=True, stride=0.1, bob=bob, expr="find",
            arm_l=((60, 56 + bob), (78, 48 + bob)), tool="ore", gleam=(i in (1, 2)), scale=S,
        )
        frames.append(c)
    meta["kaela_mine_find"] = pack_strip(frames, out_dir / "kaela_mine_find.png")

    # 6. Mining Results (6f: S-Rank 2f, Clear 2f, Fail 2f)
    frames = []
    mres = [
        ("find",  0.0, -2, (56, 50), (74, 38), "ore",     -40, True),
        ("find",  0.0,  0, (56, 52), (74, 40), "ore",     -40, True),
        ("smile", 0.1, -1, (58, 60), (74, 62), "pickaxe", -45, False),
        ("smile", 0.1,  1, (58, 62), (74, 64), "pickaxe", -42, False),
        ("miss", -0.1,  3, (52, 70), (64, 84), "pickaxe",  50, False),
        ("miss", -0.1,  5, (52, 72), (64, 86), "pickaxe",  54, False),
    ]
    for expr, st, bob, lel, lhd, tl, ang, gl in mres:
        c = PxCanvas(128, 128)
        draw_hub_side_profile(
            c, CX, FY, coat=True, stride=st, bob=bob, expr=expr,
            arm_l=(lel, lhd), tool=tl, tool_angle=ang, gleam=gl, scale=S,
        )
        frames.append(c)
    meta["kaela_mine_results"] = pack_strip(frames, out_dir / "kaela_mine_results.png")

    return meta


# =============================================================================
# 4. V4 HI-BIT GALON-CHAN (64x72) & PEMALOE (48x48)
# =============================================================================

def draw_galon_v4(coat=False, mood="calm", phase=0):
    """Official Galon-chan (Ga-chan!) 64x72 Hi-Bit Pure Pixel Sprite (Ref #1)!"""
    c = PxCanvas(64, 72)
    cx, cy = 32, 41 + (phase % 2)
    angry = (mood == "angry")

    g_spec = "GALR_SPEC" if angry else "GAL_SPEC"
    g_hi   = "GALR_HI"   if angry else "GAL_HI"
    g_mid  = "GALR_MID"  if angry else "GAL_MID"
    g_sh   = "GALR_SH"   if angry else "GAL_SH"
    g_dk   = "GALR_DARK" if angry else "GAL_DARK"

    # Tiny floating stubby feet & side flipper arms!
    for sx in (-1, 1):
        c.ellipse(cx + sx * 9, cy + 20, 4.5, 4.5, g_sh)
        c.ellipse(cx + sx * 21, cy - 3 + (phase % 2), 5.5, 4.2, g_mid)
        c.ellipse(cx + sx * 21, cy - 4 + (phase % 2), 3.5, 2.2, g_hi)

    # Plump translucent 19L Water Gallon jug body!
    c.ellipse(cx, cy + 1, 20, 21, g_mid)
    c.ellipse(cx, cy - 6, 17, 13, g_hi)
    # Lower deeper water fill meniscus!
    c.ellipse(cx, cy + 10, 17.5, 11, g_sh)
    c.ellipse(cx, cy + 14, 14, 7, g_dk)
    # Crisp vertical glass jug specular glare & tiny water bubbles!
    c.quad_bezier((cx - 13, cy - 11), (cx - 15, cy + 1), (cx - 12, cy + 11), g_spec, r0=2.2, r1=1.4)
    c.circle(cx - 8, cy + 10 - (phase % 2) * 2, 1.8, g_spec)
    c.circle(cx + 10, cy + 7 + (phase % 2), 1.4, g_spec)

    # Bottle Neck + Iconic Crimson Red Water Gallon Cap!
    c.rect(cx - 7, cy - 26, 14, 8, g_hi)
    c.rect(cx - 5, cy - 25, 4, 6, g_spec)
    c.rect(cx - 9, cy - 33, 18, 9, "RED_MID")
    c.hline(cx - 9, cy - 33, 18, "RED_HI")
    c.hline(cx - 9, cy - 25, 18, "RED_SH")
    for rx in range(cx - 7, cx + 8, 3):
        c.vline(rx, cy - 32, 7, "RED_SH")

    # Miniature Silver/Red Goggles perched on Galon-chan's brow (Ref #1!)
    c.hline(cx - 16, cy - 16, 32, "LTH_SH")
    for sx in (-1, 1):
        gx = cx + sx * 8
        gy = cy - 17
        c.ellipse(gx, gy, 6.2, 4.6, "STL_DARK")
        c.ellipse(gx, gy, 5.2, 3.8, "STL_HI")
        c.ellipse(gx, gy, 3.4, 2.3, "RED_MID")
        c.p(gx - 1, gy - 1, "STL_SPEC")

    # Adorable Kaela-Synced Face!
    ey = cy - 6
    if mood == "happy":
        for sx in (-1, 1):
            ex = cx + sx * 7
            c.quad_bezier((ex - 3, ey + 1), (ex, ey - 2.5), (ex + 3, ey + 1), "INK", r0=1.2, r1=1.2)
        c.ellipse(cx, ey + 3, 3.0, 2.2, "RED_HI")  # happy open :D mouth
    elif mood == "surprised":
        for sx in (-1, 1):
            c.circle(cx + sx * 7, ey, 2.6, "WHT_HI")
            c.p(cx + sx * 7, ey, "INK")
        c.circle(cx, ey + 3, 2.2, "INK")
    elif mood == "angry":
        # Fierce slanted angry brows + steaming mad face!
        c.line(cx - 10, ey - 3, cx - 4, ey, "INK", width=2)
        c.line(cx + 10, ey - 3, cx + 4, ey, "INK", width=2)
        c.circle(cx - 6, ey + 1, 1.8, "INK")
        c.circle(cx + 6, ey + 1, 1.8, "INK")
        c.quad_bezier((cx - 4, ey + 5), (cx, ey + 3), (cx + 4, ey + 5), "INK", r0=1.1, r1=1.1)
    else:
        for sx in (-1, 1):
            c.circle(cx + sx * 7, ey, 2.1, "INK")
            c.p(cx + sx * 7 - 1, ey - 1, "WHT_HI")
        c.quad_bezier((cx - 3, ey + 2), (cx, ey + 3.5), (cx + 3, ey + 2), "INK", r0=0.9, r1=0.9)
    # Cute pink blush dots
    c.ellipse(cx - 12, ey + 2, 2.5, 1.3, "BLUSH")
    c.ellipse(cx + 12, ey + 2, 2.5, 1.3, "BLUSH")

    # Brown Leather Tool Belt + Pouches (Ref #1!)
    c.rect(cx - 19, cy + 4, 38, 6, "LTH_MID")
    c.hline(cx - 19, cy + 4, 38, "LTH_HI")
    c.rect(cx - 4, cy + 3, 8, 8, "GOLD_HI")
    c.rect(cx - 2, cy + 5, 4, 4, "LTH_DARK")
    c.rect(cx - 15, cy + 7, 10, 9, "LTH_SH")
    c.hline(cx - 15, cy + 7, 10, "LTH_HI")

    # Optional Matching Mini Black Red-Lined Coat + Gold Scarf (Ref #1 middle screenshot!)
    if coat:
        # Mini scarf
        c.rect(cx - 17, cy + 1, 34, 4, "BLK_SH")
        c.hline(cx - 17, cy + 4, 34, "RED_MID")
        # Open mini black coat panels with gold buttons!
        for sx in (-1, 1):
            c.poly([(cx + sx * 10, cy + 3), (cx + sx * 20, cy + 3),
                    (cx + sx * 21, cy + 19), (cx + sx * 8, cy + 19)], "BLK_MID")
            c.vline(cx + sx * 9, cy + 4, 15, "RED_MID")
            c.circle(cx + sx * 13, cy + 9, 1.4, "GOLD_HI")
            c.circle(cx + sx * 13, cy + 15, 1.4, "GOLD_HI")

    c.add_selective_outline(hue_aware=True)
    return c


def draw_pemaloe_v4(frame_idx):
    """Reference #1 Pemaloe Penguin Plushie (48x48 Hi-Bit Pure Pixel, 4f bob & hop!)."""
    c = PxCanvas(48, 48)
    cx = 24
    hop = -5 if frame_idx == 2 else (-1 if frame_idx == 1 else 0)
    cy = 27 + hop

    # Plump dark-charcoal penguin body + cute stubby flippers!
    wing_up = -4 if frame_idx == 2 else 0
    c.ellipse(cx - 14, cy + 1 + wing_up, 5.5, 7.5, "BLK_MID")
    c.ellipse(cx + 14, cy + 1 + wing_up, 5.5, 7.5, "BLK_MID")
    c.ellipse(cx, cy, 14.5, 15.5, "BLK_MID")
    c.ellipse(cx - 3, cy - 4, 10, 10, "BLK_HI")
    # Plump snowy white belly & soft cheek mask!
    c.ellipse(cx, cy + 4, 10.5, 10.5, "WHT_HI")
    c.ellipse(cx, cy + 7, 9.5, 7.5, "WHT_MID")
    # Cute tiny round dark eyes + bright white catchlight + golden-orange beak!
    for sx in (-1, 1):
        c.circle(cx + sx * 5.5, cy - 4, 2.2, "INK")
        c.p(cx + sx * 5.5 - 1, cy - 5, "WHT_HI")
        c.ellipse(cx + sx * 8, cy - 1, 2.0, 1.2, "BLUSH")
    c.poly([(cx - 4, cy - 1), (cx + 4, cy - 1), (cx, cy + 4)], "GOLD_HI")
    c.hline(cx - 3, cy - 1, 6, "GOLD_SPEC")
    # Orange-yellow penguin feet!
    c.ellipse(cx - 6, cy + 15, 4.5, 2.5, "GOLD_MID")
    c.ellipse(cx + 6, cy + 15, 4.5, 2.5, "GOLD_MID")
    # Iconic tiny crimson red ribbon bow on top of head!
    c.poly([(cx - 7, cy - 15), (cx - 1, cy - 13), (cx - 6, cy - 11)], "RED_HI")
    c.poly([(cx + 7, cy - 15), (cx + 1, cy - 13), (cx + 6, cy - 11)], "RED_HI")
    c.circle(cx, cy - 13, 2.2, "GOLD_HI")

    c.add_selective_outline(hue_aware=True)
    return c


def generate_all_v4_characters(out_dir):
    out_dir = Path(out_dir)
    meta = {}
    meta.update(generate_hub_kaela_sheets(out_dir))
    meta.update(generate_forge_kaela_sheets(out_dir))
    meta.update(generate_mining_kaela_sheets(out_dir))

    # Galon-chan (7f: Calm 0..1, Happy 2..3, Surprised 4, Angry RED-WATER 5..6)
    for coat in (False, True):
        sfx = "coat" if coat else "nocoat"
        frames = [
            draw_galon_v4(coat, "calm", 0),
            draw_galon_v4(coat, "calm", 1),
            draw_galon_v4(coat, "happy", 0),
            draw_galon_v4(coat, "happy", 1),
            draw_galon_v4(coat, "surprised", 0),
            draw_galon_v4(coat, "angry", 0),
            draw_galon_v4(coat, "angry", 1),
        ]
        meta[f"galon_{sfx}"] = pack_strip(frames, out_dir / f"galon_{sfx}.png")

    # Pemaloe (4f)
    meta["pemaloe"] = pack_strip([draw_pemaloe_v4(i) for i in range(4)], out_dir / "pemaloe.png")
    return meta

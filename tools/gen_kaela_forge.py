"""
Generates all Zoomed Forge Gameplay Pixel Art Sprite Sheets for Kaela Kovalskia (192x120 per frame).
Screen anchor: (64, 22) in 320x180 Forge Stage:
  - Local (96, 108) -> Screen (160, 130) exact Anvil top working face!
  - Local (14, 82)  -> Screen (78, 104)  inside Scorching Furnace mouth!
  - Local (48, 52)  -> Screen (112, 74)  exact Bellows handle!
  - Local (182, 88) -> Screen (246, 110) exact Water Quench Trough surface!

Sheets generated (66 total precision frames):
  - kaela_forge_idle.png    (6 frames: BPM-synced head/body bob, blink)
  - kaela_forge_intro.png   (8 frames: step in, adjust red sunglasses glint, grip hammer & tongs)
  - kaela_forge_hammer.png  (10 frames: cue -> wind-up -> peak telegraph -> SMEAR -> CLANK impact -> rebound -> recovery -> miss bonk/recoil)
  - kaela_forge_burn.png    (8 frames: lean to furnace -> insert blade -> 3 firelight hold frames -> white-hot ding -> crisp pullout -> singed miss)
  - kaela_forge_bellows.png (6 frames: reach handle -> lift telegraph -> push pump -> full squeeze flare -> rebound -> miss)
  - kaela_forge_flip.png    (8 frames: cue dip -> tongs flick -> midair spin 1/2 -> catch slam -> smirk glint -> fumble miss 1/2)
  - kaela_forge_quench.png  (8 frames: lift turning right -> hover telegraph -> PLUNGE -> 3 steam bath frames -> lift tempered blade -> wet splash miss)
  - kaela_forge_results.png (12 frames: 0-3 S-Rank Masterwork Triumph, 4-7 Clear Cool Nod, 8-11 Fail Bent Sword 'Get Some Help')
"""
import math
from pathlib import Path
from pixel_lib import PixelCanvas, pack_strip


def draw_forge_hammer(c, hx, hy, angle_rad, length=34, smear=False, gleam=False):
    """Draw Kaela's large detailed blacksmith hammer at zoomed Forge scale."""
    ca, sa = math.cos(angle_rad), math.sin(angle_rad)
    px, py = -sa, ca  # perpendicular vector

    bx, by = hx - ca * 7, hy - sa * 7
    ex, ey = hx + ca * length, hy + sa * length

    # Optional dramatic pixel smear arc behind downswing (sweeping from upper-right OVER top down-left onto anvil!)
    if smear:
        for deg_off, col_s, rad_ext in [(58, "FIRE_O", 4), (42, "FIRE_Y", 5), (26, "STEEL_HI", 4), (12, "STEEL_SPARK", 2)]:
            a2 = angle_rad + math.radians(deg_off)
            sx = hx + math.cos(a2) * (length + rad_ext)
            sy = hy + math.sin(a2) * (length + rad_ext)
            mx = hx + math.cos(a2 - math.radians(8)) * (length + rad_ext + 3)
            my = hy + math.sin(a2 - math.radians(8)) * (length + rad_ext + 3)
            c.bezier((sx, sy), (mx, my), (ex, ey), col_s, thickness=3 if col_s in ("FIRE_Y", "STEEL_HI") else 2)

    # Sturdy oak handle
    c.capsule(bx, by, ex, ey, 2.0, "WOOD_SH")
    c.capsule(bx, by - 0.8, ex, ey - 0.8, 1.3, "WOOD_MID")
    c.line(bx + px * 0.8, by + py * 0.8, ex + px * 0.8, ey + py * 0.8, "WOOD_HI")
    # Leather grip wrap near bottom
    gx0, gy0 = hx - ca * 4, hy - sa * 4
    gx1, gy1 = hx + ca * 5, hy + sa * 5
    c.capsule(gx0, gy0, gx1, gy1, 2.2, "RED_SH")
    c.line(gx0, gy0, gx1, gy1, "RED_MID")
    # Pommel cap
    c.circle(bx, by, 2.3, "GOLD_MID")

    # Massive faceted forged steel hammer head!
    c.rot_rect(ex, ey, 11, 22, angle_rad, "STEEL_DARK")
    c.rot_rect(ex - ca * 0.5, ey - sa * 0.5, 9, 20, angle_rad, "STEEL_SH")
    c.rot_rect(ex - px * 1.5, ey - py * 1.5, 8, 16, angle_rad, "STEEL_MID")
    # Gleaming flat striking face + chamfered top edge
    c.line(ex - ca * 3 - px * 9, ey - sa * 3 - py * 9,
           ex - ca * 3 + px * 9, ey - sa * 3 + py * 9, "STEEL_HI", thickness=2)
    c.line(ex + ca * 3 - px * 8, ey + sa * 3 - py * 8,
           ex + ca * 3 + px * 8, ey + sa * 3 + py * 8, "STEEL_SPARK")
    # Signature red & gold Kaela collar band on the hammer neck!
    c.rot_rect(ex - ca * 6.5, ey - sa * 6.5, 3, 7, angle_rad, "RED_MID")
    c.rot_rect(ex - ca * 6.5, ey - sa * 6.5, 2, 3, angle_rad, "GOLD_HI")

    # Peak telegraph gleam starburst!
    if gleam:
        gx, gy = ex + px * 8, ey + py * 8
        c.line(gx - 6, gy, gx + 6, gy, "FIRE_W")
        c.line(gx, gy - 6, gx, gy + 6, "FIRE_W")
        c.circle(gx, gy, 2, "GOLD_HI")


def draw_tongs_and_blade(c, hx, hy, angle_rad, blade_heat=None, blade_bent=False, blade_master=False):
    """Draw blacksmith iron tongs held in Kaela's left red-gloved hand, optionally gripping a glowing blade."""
    ca, sa = math.cos(angle_rad), math.sin(angle_rad)
    px, py = -sa, ca
    # Handle reins behind hand
    r0x, r0y = hx - ca * 10, hy - sa * 10
    j_x, j_y = hx + ca * 10, hy + sa * 10
    tip_x, tip_y = hx + ca * 18, hy + sa * 18
    c.line(r0x + px * 1.5, r0y + py * 1.5, j_x, j_y, "STEEL_MID", thickness=2)
    c.line(r0x - px * 1.5, r0y - py * 1.5, j_x, j_y, "STEEL_SH", thickness=2)
    # Pivot bolt
    c.circle(j_x, j_y, 2.0, "STEEL_HI")
    # Jaws clamping forward
    c.line(j_x + px * 1.5, j_y + py * 1.5, tip_x + px * 1.2, tip_y + py * 1.2, "STEEL_HI", thickness=2)
    c.line(j_x - px * 1.5, j_y - py * 1.5, tip_x - px * 1.2, tip_y - py * 1.2, "STEEL_MID", thickness=2)

    if blade_heat is not None:
        # Draw glowing / tempered sword extending from jaws!
        b_len = 30
        if blade_heat == "hot":
            b_hi, b_mid, b_sh = "FIRE_Y", "FIRE_O", "FIRE_R"
        elif blade_heat == "white":
            b_hi, b_mid, b_sh = "FIRE_W", "FIRE_Y", "FIRE_O"
        elif blade_heat == "tempered":
            b_hi, b_mid, b_sh = "STEEL_SPARK", "STEEL_HI", "STEEL_MID"
        elif blade_heat == "master":
            b_hi, b_mid, b_sh = "STAR_HI", "GOLD_HI", "STAR_MID"
        else:  # charred/raw
            b_hi, b_mid, b_sh = "STEEL_MID", "STEEL_SH", "SOOT"

        if blade_bent:
            # Hilariously crooked/wiggly fail blade!
            p0 = (tip_x, tip_y)
            p1 = (tip_x + ca * 11 + px * 6, tip_y + sa * 11 + py * 6)
            p2 = (tip_x + ca * 20 - px * 7, tip_y + sa * 20 - py * 7)
            p3 = (tip_x + ca * 28 + px * 3, tip_y + sa * 28 + py * 3)
            c.capsule(p0[0], p0[1], p1[0], p1[1], 2.2, b_sh)
            c.capsule(p1[0], p1[1], p2[0], p2[1], 2.0, b_mid)
            c.capsule(p2[0], p2[1], p3[0], p3[1], 1.5, b_hi)
        else:
            b_end_x = tip_x + ca * b_len
            b_end_y = tip_y + sa * b_len
            pts = [
                (tip_x + px * 3.5, tip_y + py * 3.5),
                (tip_x + ca * (b_len - 7) + px * 3.2, tip_y + sa * (b_len - 7) + py * 3.2),
                (b_end_x, b_end_y),
                (tip_x + ca * (b_len - 7) - px * 3.2, tip_y + sa * (b_len - 7) - py * 3.2),
                (tip_x - px * 3.5, tip_y - py * 3.5),
            ]
            c.poly(pts, b_mid)
            c.line(tip_x + px * 1.5, tip_y + py * 1.5, b_end_x, b_end_y, b_hi, thickness=2)
            c.line(tip_x - px * 2.2, tip_y - py * 2.2,
                   tip_x + ca * (b_len - 8) - px * 2.2, tip_y + sa * (b_len - 8) - py * 2.2, b_sh)
            if blade_master:
                # Guard & gold pommel detail
                c.line(tip_x - px * 6, tip_y - py * 6, tip_x + px * 6, tip_y + py * 6, "GOLD_HI", thickness=3)
                c.circle(tip_x, tip_y, 2, "RED_HI")


def draw_forge_kaela(
    cx=96,
    base_y=114,
    lean_x=0,
    bob_y=0,
    head_tilt_x=0,
    head_tilt_y=0,
    look_dir=0,            # -1 left (furnace), 0 center/anvil, +1 right (quench)
    expr="calm",           # "calm", "blink", "focused", "fierce", "happy", "smirk", "wince", "deadpan", "startled"
    arm_l=None,            # (el_x, el_y, h_x, h_y) absolute or offset from left shoulder
    arm_r=None,            # (el_x, el_y, h_x, h_y) offset from right shoulder
    arm_l_in_front=True,
    arm_r_in_front=True,
    hammer=None,           # None or (angle_rad, smear, gleam)
    tongs=None,            # None or (angle_rad, blade_heat, bent, master)
    glasses_glint=False,
    fire_rim=0.0,          # 0..1 warm firelight rim lighting on left side!
    fire_rim_side="left",
    hair_lift=0,
    hair_sway=0,
    sweat=False,
    soot=False,
    wet=False,
    floating_sword=None,   # None or (sx, sy, angle_rad, heat) for mid-air flip!
    steam_overlay=0,       # 0..3 rising translucent steam wisps on quench!
    sparkles=False,
    hold_sword_banner=None,# None or "master"/"clear"/"bent" for two-handed result poses!
):
    c = PixelCanvas(192, 120)

    tx = cx + lean_x
    waist_y = base_y - 16 + bob_y
    chest_y = waist_y - 18
    sh_y = chest_y - 8
    neck_y = sh_y - 4
    head_cx = tx + head_tilt_x
    head_cy = neck_y - 17 + head_tilt_y

    # Shoulders (left shoulder = screen left = Kaela's right? Keep visually clear:
    # Screen-LEFT arm = her Red-gloved tongs/bellows arm (reaches left to furnace & bellows!)
    # Screen-RIGHT arm = her Black/red-fingered Hammer arm (swings big dramatic arcs onto anvil!))
    sh_l = (tx - 15, sh_y + 2)
    sh_r = (tx + 15, sh_y + 2)

    if arm_l is None:
        arm_l = (-10, 14, -14, 24)
    if arm_r is None:
        arm_r = (12, 12, 18, 22)

    el_lx, el_ly = sh_l[0] + arm_l[0], sh_l[1] + arm_l[1]
    h_lx, h_ly = sh_l[0] + arm_l[2], sh_l[1] + arm_l[3]
    el_rx, el_ry = sh_r[0] + arm_r[0], sh_r[1] + arm_r[1]
    h_rx, h_ry = sh_r[0] + arm_r[2], sh_r[1] + arm_r[3]

    # 1. Back Blonde Hair Flowing Behind Shoulders
    c.ellipse(head_cx + hair_sway, head_cy + 12 - hair_lift * 0.3, 19, 18, "HAIR_SH")
    c.ellipse(head_cx + hair_sway, head_cy + 10 - hair_lift * 0.3, 17, 16, "HAIR_MID")
    # Lower back hair locks framing neck & shoulders
    c.poly([
        (head_cx - 18 + hair_sway, head_cy + 10),
        (head_cx + 18 + hair_sway, head_cy + 10),
        (head_cx + 21 + hair_sway * 1.4, sh_y + 18 - hair_lift),
        (head_cx - 21 + hair_sway * 1.4, sh_y + 18 - hair_lift),
    ], "HAIR_SH")
    c.poly([
        (head_cx - 15 + hair_sway, head_cy + 10),
        (head_cx + 15 + hair_sway, head_cy + 10),
        (head_cx + 16 + hair_sway * 1.2, sh_y + 14 - hair_lift),
        (head_cx - 16 + hair_sway * 1.2, sh_y + 14 - hair_lift),
    ], "HAIR_MID")

    # Helper to draw arms so we can layer behind or in front of torso!
    def draw_left_arm():
        # Screen-left arm: Black draped jacket sleeve + FULL RED GLOVE (tongs/bellows hand!)
        c.capsule(sh_l[0], sh_l[1], el_lx, el_ly, 4.6, "BLK_MID")
        c.capsule(sh_l[0] - 1, sh_l[1] - 1, el_lx - 1, el_ly - 1, 2.8, "BLK_HI")
        # Fluffy sleeve cuff
        c.circle(el_lx, el_ly, 4.8, "FUR_MID")
        c.circle(el_lx - 1, el_ly - 1, 3.2, "FUR_HI")
        # Forearm & FULL RED GLOVE
        c.capsule(el_lx, el_ly, h_lx, h_ly, 3.8, "RED_SH")
        c.capsule(el_lx - 0.6, el_ly - 0.8, h_lx - 0.6, h_ly - 0.8, 2.8, "RED_MID")
        # Tongs drawn gripped in hand
        if tongs is not None:
            t_ang, b_heat, b_bent, b_master = tongs
            draw_tongs_and_blade(c, h_lx, h_ly, t_ang, b_heat, b_bent, b_master)
        # Red gloved fist/fingers wrapping over handle
        c.circle(h_lx, h_ly, 4.2, "RED_MID")
        c.circle(h_lx - 1, h_ly - 1, 2.5, "RED_HI")

    def draw_right_arm():
        # Screen-right arm: Black jacket sleeve + BLACK GLOVE WITH RED FINGERS (Hammer hand!)
        if hammer is not None:
            h_ang, h_smear, h_gleam = hammer
            draw_forge_hammer(c, h_rx, h_ry, h_ang, smear=h_smear, gleam=h_gleam)
        c.capsule(sh_r[0], sh_r[1], el_rx, el_ry, 4.8, "BLK_MID")
        c.capsule(sh_r[0] + 1, sh_r[1] - 1, el_rx + 1, el_ry - 1, 2.8, "BLK_HI")
        # Fluffy cuff
        c.circle(el_rx, el_ry, 4.8, "FUR_MID")
        c.circle(el_rx + 1, el_ry - 1, 3.2, "FUR_HI")
        # Forearm & Black Glove
        c.capsule(el_rx, el_ry, h_rx, h_ry, 3.8, "BLK_SH")
        c.capsule(el_rx + 0.5, el_ry - 0.8, h_rx + 0.5, h_ry - 0.8, 2.6, "BLK_MID")
        # Hand with signature RED FINGERS!
        c.circle(h_rx, h_ry, 4.3, "BLK_MID")
        c.circle(h_rx - 1, h_ry + 1.5, 2.5, "RED_MID")
        c.p(h_rx - 2, h_ry + 1, "RED_HI")
        c.p(h_rx, h_ry + 2, "RED_HI")

    if not arm_l_in_front:
        draw_left_arm()
    if not arm_r_in_front:
        draw_right_arm()

    # 2. Torso: Iconic Black/White Dress + Black Draped Fluffy-Hood Jacket + Red Blacksmith Belt!
    # Outer black draped jacket silhouette
    c.poly([
        (tx - 18, sh_y + 2),
        (tx + 18, sh_y + 2),
        (tx + 24, base_y + 4),
        (tx - 24, base_y + 4),
    ], "BLK_SH")
    c.poly([
        (tx - 16, sh_y + 2),
        (tx + 16, sh_y + 2),
        (tx + 21, base_y + 4),
        (tx - 21, base_y + 4),
    ], "BLK_MID")
    # Jacket highlight folds on left/right lapels
    c.poly([(tx - 16, sh_y + 4), (tx - 10, sh_y + 4), (tx - 14, base_y + 2), (tx - 19, base_y + 2)], "BLK_HI")
    c.poly([(tx + 10, sh_y + 4), (tx + 16, sh_y + 4), (tx + 19, base_y + 2), (tx + 14, base_y + 2)], "BLK_HI")

    # Crisp WHITE Front Dress Panel (signature penguin-contrast silhouette!)
    c.poly([
        (tx - 10, sh_y + 3),
        (tx + 10, sh_y + 3),
        (tx + 13, base_y + 4),
        (tx - 13, base_y + 4),
    ], "WHT_MID")
    c.poly([
        (tx - 8, sh_y + 4),
        (tx + 8, sh_y + 4),
        (tx + 10, base_y + 4),
        (tx - 10, base_y + 4),
    ], "WHT_HI")
    # Subtle chest/dress shading lines
    c.hline(tx - 8, chest_y + 6, 16, "WHT_SH")
    c.vline(tx - 9, sh_y + 5, base_y - sh_y - 2, "WHT_SH")
    c.vline(tx + 9, sh_y + 5, base_y - sh_y - 2, "WHT_SH")

    # Iconic Red Blacksmith Utility Belt + Gold Buckle + Mini Hammer/Ingot Holster!
    c.rect(tx - 14, waist_y, 29, 5, "RED_SH")
    c.rect(tx - 14, waist_y, 29, 3, "RED_MID")
    c.hline(tx - 13, waist_y, 27, "RED_HI")
    # Gold buckle center
    c.rect(tx - 3, waist_y - 1, 7, 7, "GOLD_SH")
    c.rect(tx - 2, waist_y, 5, 5, "GOLD_HI")
    c.rect(tx - 1, waist_y + 1, 3, 3, "RED_SH")
    # Tiny silver ingots clipped to belt
    c.rect(tx - 12, waist_y + 3, 5, 6, "STEEL_MID")
    c.hline(tx - 12, waist_y + 3, 5, "STEEL_HI")
    c.rect(tx + 8, waist_y + 3, 5, 6, "GOLD_MID")
    c.hline(tx + 8, waist_y + 3, 5, "GOLD_HI")

    # Fluffy Light-Grey Draped Hood Collar around shoulders!
    c.ellipse(tx, sh_y + 3, 19, 6.5, "FUR_SH")
    c.ellipse(tx, sh_y + 1.5, 18, 5.2, "FUR_MID")
    for fx in range(tx - 14, tx + 15, 5):
        c.circle(fx, sh_y + 1, 3.2, "FUR_HI")

    # Neck + Signature Thick Grey Choker!
    c.rect(tx - 5, neck_y - 3, 11, 8, "SKIN_SH")
    c.rect(tx - 4, neck_y - 2, 9, 7, "SKIN_MID")
    c.rect(tx - 6, neck_y, 13, 5, "CHOKER_MID")
    c.hline(tx - 6, neck_y, 13, "CHOKER_HI")
    c.rect(tx - 2, neck_y + 1, 5, 3, "GOLD_HI")  # metallic clasp detail

    # 3. Expressive Zoomed Anime-Pixel Head & Face!
    # Graceful tapered anime face shape
    c.ellipse(head_cx, head_cy - 1, 14.5, 14.2, "SKIN_SH")
    c.ellipse(head_cx + look_dir * 0.8, head_cy - 1.5, 13.4, 13.2, "SKIN_MID")
    c.ellipse(head_cx + look_dir * 1.2, head_cy - 2.5, 10.8, 10.6, "SKIN_HI")
    # Soft tapered anime chin
    c.poly([
        (head_cx - 10, head_cy + 7),
        (head_cx + 10, head_cy + 7),
        (head_cx + 4 + look_dir, head_cy + 15),
        (head_cx - 4 + look_dir, head_cy + 15),
    ], "SKIN_MID")
    c.hline(head_cx - 3 + look_dir, head_cy + 14, 6, "SKIN_SH")
    # Ears + Signature Metal Ingot Earring on left ear!
    c.ellipse(head_cx - 14, head_cy + 2, 2.2, 3.6, "SKIN_MID")
    c.ellipse(head_cx + 14, head_cy + 2, 2.2, 3.6, "SKIN_MID")
    # Left ingot earring!
    c.rect(head_cx - 16, head_cy + 5, 3, 5, "GOLD_MID")
    c.vline(head_cx - 16, head_cy + 5, 4, "GOLD_HI")

    # Bright Red Expressive Pixel Eyes!
    el_x = head_cx - 6 + look_dir * 2.5
    er_x = head_cx + 6 + look_dir * 2.5
    eye_y = head_cy + 2

    if expr == "blink":
        for ex in (el_x, er_x):
            c.hline(ex - 3, eye_y + 1, 7, "INK")
            c.hline(ex - 2, eye_y + 2, 5, "SKIN_SH")
    elif expr == "happy":
        for ex in (el_x, er_x):
            c.bezier((ex - 3, eye_y + 2), (ex, eye_y - 2), (ex + 3, eye_y + 2), "INK", thickness=2)
        c.ellipse(el_x - 3, eye_y + 5, 2.5, 1.3, "BLUSH")
        c.ellipse(er_x + 3, eye_y + 5, 2.5, 1.3, "BLUSH")
    elif expr == "wince":
        # >_< on hammer miss bonk!
        c.line(el_x - 3, eye_y - 2, el_x + 2, eye_y + 1, "INK", thickness=2)
        c.line(el_x + 2, eye_y + 1, el_x - 3, eye_y + 4, "INK", thickness=2)
        c.line(er_x + 3, eye_y - 2, er_x - 2, eye_y + 1, "INK", thickness=2)
        c.line(er_x - 2, eye_y + 1, er_x + 3, eye_y + 4, "INK", thickness=2)
    elif expr == "deadpan":
        # Iconic Kaela flat half-lidded "Get Some Help" stare!
        for ex in (el_x, er_x):
            c.rect(ex - 3, eye_y, 7, 4, "EYE_W")
            c.rect(ex - 2, eye_y + 1, 5, 3, "EYE_MID")
            c.rect(ex - 1, eye_y + 1, 3, 2, "EYE_DARK")
            c.p(ex - 2, eye_y + 1, "EYE_HI")
            # Heavy flat upper eyelid!
            c.rect(ex - 4, eye_y - 1, 9, 2, "INK")
            c.hline(ex - 3, eye_y - 2, 7, "SKIN_SH")
    else:
        # Full vibrant anime-pixel red eyes!
        for ex in (el_x, er_x):
            h_eye = 7 if expr == "startled" else (5 if expr in ("focused", "fierce") else 6)
            y_top = eye_y - (3 if expr == "startled" else 2)
            # Sclera
            c.rect(ex - 3, y_top, 7, h_eye, "EYE_W")
            # Rich red iris gradient
            c.rect(ex - 2 + look_dir * 0.6, y_top + 1, 5, h_eye - 1, "EYE_MID")
            c.rect(ex - 1 + look_dir * 0.6, y_top + 1, 3, max(2, h_eye - 3), "EYE_DARK")
            c.hline(ex - 2 + look_dir * 0.6, y_top + h_eye - 1, 5, "EYE_HI")
            # Crisp white specular catchlights!
            c.rect(ex - 2 + look_dir * 0.5, y_top + 1, 2, 2, "EYE_W")
            c.p(ex + 2, y_top + h_eye - 2, "EYE_W")
            # Sharp upper eyelash
            c.hline(ex - 4, y_top, 9, "INK")
            c.hline(ex - 3, y_top - 1, 7, "INK")
            # Expressive eyebrows!
            if expr in ("focused", "fierce"):
                slope = 2 if ex == el_x else -2
                c.line(ex - 3, y_top - 4 - slope // 2, ex + 3, y_top - 4 + slope // 2, "HAIR_DEEP", thickness=2)
            elif expr == "startled":
                c.hline(ex - 3, y_top - 4, 6, "HAIR_DEEP")
            else:
                c.hline(ex - 3, y_top - 3, 6, "HAIR_DEEP")
        # Subtle soft rosy cheek blush (1px warm accent)
        c.hline(el_x - 4, eye_y + 5, 3, "BLUSH")
        c.hline(er_x + 2, eye_y + 5, 3, "BLUSH")

    # Subtle nose dot & expressive mouth
    c.p(head_cx + look_dir * 2, head_cy + 7, "SKIN_SH")
    mx = head_cx + look_dir * 2
    my = head_cy + 11
    if expr == "fierce":
        c.rect(mx - 3, my - 1, 6, 3, "RED_SH")
        c.hline(mx - 2, my - 1, 4, "EYE_W")
    elif expr == "happy":
        c.bezier((mx - 3, my - 1), (mx, my + 2), (mx + 3, my - 1), "RED_SH", thickness=2)
    elif expr == "smirk":
        c.line(mx - 2, my + 1, mx + 3, my - 1, "INK_W")
    elif expr == "wince":
        c.bezier((mx - 3, my + 1), (mx, my - 1), (mx + 3, my + 1), "INK_W")
    elif expr == "startled":
        c.circle(mx, my, 2, "RED_SH")
    elif expr == "deadpan":
        c.hline(mx - 3, my, 6, "INK_W")
    else:
        c.hline(mx - 2, my, 4, "SKIN_DEEP")

    # Optional cute soot scuffs on cheeks (cleanly away from mouth!)
    if soot:
        c.hline(head_cx - 10, head_cy + 7, 4, "SOOT")
        c.hline(head_cx - 9, head_cy + 8, 3, "SOOT")
        c.hline(head_cx + 7, head_cy + 6, 3, "SOOT")
        c.p(head_cx + 8, head_cy + 7, "SOOT")

    # Optional wet water drips (quench splash miss!)
    if wet:
        for wx, wy in [(head_cx - 7, head_cy + 6), (head_cx + 8, head_cy + 5), (head_cx + 2, head_cy + 13)]:
            c.capsule(wx, wy, wx, wy + 3, 1.0, "WAT_HI")

    # 4. Iconic Blonde Hair Crown, Sweeping Bangs & Twin Cat-Ear Hair Tufts!
    c.ellipse(head_cx, head_cy - 10, 17.5, 9.5, "HAIR_MID")
    c.ellipse(head_cx, head_cy - 12, 14.5, 6.5, "HAIR_HI")
    c.hline(head_cx - 7, head_cy - 15, 14, "HAIR_SPARK")
    # Iconic twin cat-ear-like hair tufts perched on top!
    c.poly([(head_cx - 14, head_cy - 12), (head_cx - 12, head_cy - 23 - hair_lift * 0.4), (head_cx - 5, head_cy - 15)], "HAIR_MID")
    c.poly([(head_cx - 13, head_cy - 13), (head_cx - 12, head_cy - 20 - hair_lift * 0.4), (head_cx - 8, head_cy - 15)], "HAIR_HI")
    c.poly([(head_cx + 14, head_cy - 12), (head_cx + 12, head_cy - 23 - hair_lift * 0.4), (head_cx + 5, head_cy - 15)], "HAIR_MID")
    c.poly([(head_cx + 13, head_cy - 13), (head_cx + 12, head_cy - 20 - hair_lift * 0.4), (head_cx + 8, head_cy - 15)], "HAIR_HI")

    # Side framing blonde hair locks tapering gracefully past cheeks!
    c.poly([
        (head_cx - 16, head_cy - 8),
        (head_cx - 11, head_cy - 8),
        (head_cx - 12 + hair_sway * 0.5, head_cy + 10),
        (head_cx - 15 + hair_sway * 0.8, head_cy + 17),
        (head_cx - 18 + hair_sway * 0.6, head_cy + 9),
    ], "HAIR_MID")
    c.vline(head_cx - 14, head_cy - 6, 16, "HAIR_HI")
    c.poly([
        (head_cx + 11, head_cy - 8),
        (head_cx + 16, head_cy - 8),
        (head_cx + 18 + hair_sway * 0.6, head_cy + 9),
        (head_cx + 15 + hair_sway * 0.8, head_cy + 17),
        (head_cx + 12 + hair_sway * 0.5, head_cy + 10),
    ], "HAIR_MID")
    c.vline(head_cx + 14, head_cy - 6, 16, "HAIR_SH")

    # Detailed layered forehead bangs
    bangs = [(-10, 7), (-6, 9), (-2, 8), (2, 10), (6, 8), (10, 6)]
    for bx_o, b_len in bangs:
        c.poly([
            (head_cx + bx_o - 2.2, head_cy - 11),
            (head_cx + bx_o + 2.2, head_cy - 11),
            (head_cx + bx_o + look_dir * 0.8, head_cy - 11 + b_len),
        ], "HAIR_MID")
        c.vline(head_cx + bx_o, head_cy - 10, max(2, b_len - 4), "HAIR_HI")

    # Signature Red Headband + Iconic Red Sunglasses resting on her hair!
    c.bezier((head_cx - 15, head_cy - 11), (head_cx, head_cy - 15), (head_cx + 15, head_cy - 11), "RED_SH", thickness=3)
    c.bezier((head_cx - 14, head_cy - 12), (head_cx, head_cy - 16), (head_cx + 14, head_cy - 12), "RED_MID", thickness=2)
    # Red Sunglasses lenses perched stylishly on head!
    sg_x = head_cx + look_dir * 2
    sg_y = head_cy - 17
    for lx_off in (-7, 7):
        c.ellipse(sg_x + lx_off, sg_y, 5.2, 3.6, "RED_SH")
        c.ellipse(sg_x + lx_off, sg_y - 0.4, 4.4, 2.8, "RED_MID")
        c.ellipse(sg_x + lx_off - 1, sg_y - 1.0, 2.6, 1.4, "RED_HI")
        # Diagonal lens specular shine!
        c.line(sg_x + lx_off - 2, sg_y - 1, sg_x + lx_off, sg_y + 1, "RED_SPARK")
    # Gold bridge connecting lenses
    c.rect(sg_x - 2, sg_y - 1, 5, 2, "GOLD_HI")

    # 5. Foreground Arms (Hammer / Tongs / Bellows / Quench!)
    if arm_l_in_front:
        draw_left_arm()
    if arm_r_in_front:
        draw_right_arm()

    # Optional two-handed finished sword presentation (for Results animations!)
    if hold_sword_banner is not None:
        sy = chest_y + 2
        if hold_sword_banner == "master":
            # Radiant golden/starlight masterwork sword held proudly horizontally!
            c.rect(tx - 38, sy - 2, 14, 5, "RED_MID")
            c.circle(tx - 39, sy, 3.5, "GOLD_HI")
            c.poly([(tx - 24, sy - 10), (tx - 18, sy - 4), (tx - 18, sy + 5), (tx - 24, sy + 11), (tx - 21, sy)], "GOLD_HI")
            c.circle(tx - 21, sy, 2, "RED_HI")
            c.poly([(tx - 18, sy - 4), (tx + 34, sy - 4), (tx + 46, sy), (tx + 34, sy + 5), (tx - 18, sy + 5)], "STAR_MID")
            c.hline(tx - 17, sy - 2, 54, "STAR_HI")
            c.hline(tx - 17, sy, 58, "FIRE_W")
            c.hline(tx - 17, sy + 3, 50, "GOLD_HI")
        elif hold_sword_banner == "clear":
            # Sleek tempered blade resting cleanly across hands
            c.rect(tx - 34, sy - 1, 12, 4, "WOOD_MID")
            c.rect(tx - 22, sy - 7, 4, 15, "GOLD_MID")
            c.poly([(tx - 18, sy - 3), (tx + 28, sy - 3), (tx + 38, sy), (tx + 28, sy + 4), (tx - 18, sy + 4)], "STEEL_MID")
            c.hline(tx - 17, sy - 1, 48, "STEEL_SPARK")
        elif hold_sword_banner == "bent":
            # Hilariously crooked, wiggly, charred noodle sword ("Get Some Help"!)
            c.rect(tx - 30, sy, 10, 4, "WOOD_SH")
            c.rect(tx - 20, sy - 4, 3, 10, "STEEL_SH")
            pts = [(tx - 17, sy + 1), (tx - 4, sy - 6), (tx + 10, sy + 8), (tx + 24, sy - 5), (tx + 34, sy + 4)]
            for i in range(len(pts) - 1):
                c.capsule(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 2.3, "SOOT")
                c.line(pts[i][0], pts[i][1] - 1, pts[i + 1][0], pts[i + 1][1] - 1, "STEEL_SH")

    # Optional mid-air flipping blade (Tongs Flip frames!)
    if floating_sword is not None:
        fx, fy, fang, fheat = floating_sword
        ca, sa = math.cos(fang), math.sin(fang)
        px, py = -sa, ca
        col_m = "FIRE_O" if fheat == "hot" else "FIRE_Y"
        col_h = "FIRE_Y" if fheat == "hot" else "FIRE_W"
        pts = [
            (fx - ca * 18 + px * 2.5, fy - sa * 18 + py * 2.5),
            (fx + ca * 14 + px * 2.8, fy + sa * 14 + py * 2.8),
            (fx + ca * 21, fy + sa * 21),
            (fx + ca * 14 - px * 2.8, fy + sa * 14 - py * 2.8),
            (fx - ca * 18 - px * 2.5, fy - sa * 18 - py * 2.5),
        ]
        c.poly(pts, col_m)
        c.line(fx - ca * 16, fy - sa * 16, fx + ca * 19, fy + sa * 19, col_h, thickness=2)
        # Spin motion swoosh lines!
        c.bezier((fx - 14, fy - 10), (fx, fy - 16), (fx + 14, fy - 10), "STAR", thickness=1)

    # Apply crisp selective pixel outline!
    c.add_sel_outline("INK")

    # Apply dynamic warm orange-gold firelight rim lighting when near scorching forge!
    if fire_rim > 0.01:
        c.apply_rim_light(side=fire_rim_side, color="FIRE_O", strength=fire_rim, y_min=10, y_max=118)
        if fire_rim > 0.7:
            c.apply_rim_light(side=fire_rim_side, color="FIRE_Y", strength=(fire_rim - 0.5) * 0.8, y_min=14, y_max=96)

    # Post-outline anime/Melatonin visual polish FX (sunglasses glint, sweat drop, steam, sparkles)
    if glasses_glint:
        gx, gy = head_cx + 7 + look_dir * 2, head_cy - 17
        c.line(gx - 7, gy, gx + 7, gy, "FIRE_W")
        c.line(gx, gy - 7, gx, gy + 7, "FIRE_W")
        c.line(gx - 4, gy - 4, gx + 4, gy + 4, "GOLD_HI")
        c.line(gx - 4, gy + 4, gx + 4, gy - 4, "GOLD_HI")
        c.circle(gx, gy, 2, "FIRE_W")

    if sweat:
        swx, swy = head_cx + 18, head_cy - 6
        c.poly([(swx, swy - 4), (swx + 3, swy + 2), (swx, swy + 4), (swx - 3, swy + 2)], "WAT_HI")
        c.p(swx - 1, swy + 1, "EYE_W")

    if steam_overlay > 0:
        # Subtle crisp pixel-art water-mist sparkles near the plunged blade (main billowing cloud rendered via quench_fx.png!)
        for sx, sy in [(166, 94 - steam_overlay * 5), (178, 84 - steam_overlay * 6), (172, 74 - steam_overlay * 5)]:
            c.p(sx, sy, "STM_HI")
            c.p(sx + 1, sy, "STM_MID")
            c.p(sx, sy - 1, "STM_HI")

    if sparkles:
        for sx, sy, r in [(tx - 34, head_cy - 12, 5), (tx + 36, head_cy - 4, 6), (tx + 28, chest_y + 12, 4), (tx - 30, chest_y + 10, 4)]:
            c.line(sx - r, sy, sx + r, sy, "GOLD_SPARK")
            c.line(sx, sy - r, sx, sy + r, "GOLD_SPARK")
            c.circle(sx, sy, 1.4, "FIRE_W")

    return c


def generate_all_forge_kaela(out_dir: Path):
    meta = {}

    # 1. BPM-Synced Forge Idle (6 frames: groovy head/body bob, blink on frame 4)
    idle = []
    bobs = [0, 1, 3, 2, 1, 0]
    for i in range(6):
        b = bobs[i]
        idle.append(draw_forge_kaela(
            bob_y=b,
            head_tilt_y=b * 0.4,
            expr="blink" if i == 4 else "calm",
            arm_l=(-10, 14, -8, 28 + b * 0.5),
            arm_r=(14, 10 - b * 0.4, 24, 18 - b * 0.5),
            tongs=(0.28, None, False, False),
            hammer=(-1.15 + b * 0.04, False, False),
            hair_sway=math.sin(i * math.pi / 3) * 1.2,
            fire_rim=0.22,
        ))
    meta["kaela_forge_idle"] = pack_strip(idle, out_dir / "kaela_forge_idle.png")

    # 2. Start Gameplay Intro (8 frames: step up -> adjust red sunglasses glint -> heft hammer & ready!)
    intro = [
        draw_forge_kaela(bob_y=8, expr="calm", arm_l=(-12, 16, -16, 28), arm_r=(12, 16, 16, 28), fire_rim=0.15),
        draw_forge_kaela(bob_y=4, expr="calm", arm_l=(-10, 15, -12, 26), arm_r=(14, 12, 20, 22), hammer=(-0.6, False, False), fire_rim=0.2),
        draw_forge_kaela(bob_y=1, expr="calm", arm_l=(-14, 6, -4, -18), arm_r=(16, 10, 24, 18), hammer=(-1.1, False, False), fire_rim=0.22),
        draw_forge_kaela(bob_y=0, expr="smirk", glasses_glint=True, arm_l=(-14, 4, -2, -20), arm_r=(16, 8, 25, 16), hammer=(-1.25, False, False), fire_rim=0.25),
        draw_forge_kaela(bob_y=1, expr="focused", glasses_glint=True, arm_l=(-12, 10, -8, 18), arm_r=(18, 4, 26, 6), hammer=(-1.65, False, True), tongs=(0.2, None, False, False), fire_rim=0.28),
        draw_forge_kaela(bob_y=-1, expr="focused", arm_l=(-10, 14, -8, 26), arm_r=(16, 8, 25, 12), hammer=(-1.35, False, False), tongs=(0.25, None, False, False), fire_rim=0.25),
        draw_forge_kaela(bob_y=2, expr="happy", arm_l=(-10, 14, -8, 28), arm_r=(14, 10, 24, 18), hammer=(-1.15, False, False), tongs=(0.28, None, False, False), fire_rim=0.22),
        draw_forge_kaela(bob_y=0, expr="calm", arm_l=(-10, 14, -8, 28), arm_r=(14, 10, 24, 18), hammer=(-1.15, False, False), tongs=(0.28, None, False, False), fire_rim=0.22),
    ]
    meta["kaela_forge_intro"] = pack_strip(intro, out_dir / "kaela_forge_intro.png")

    # 3. HAMMERING / CLANK (10 ultra-precise Melatonin frames!)
    # Screen anchor (64, 16): anvil top is at screen y=130 -> sprite local y=114!
    # So hammer head at local (96, 103) slams VISIBLY RIGHT ON TOP of the sword on the anvil!
    hammer_frames = [
        # 0: Cue Anticipation (elbow dips slightly, sharp focus)
        draw_forge_kaela(bob_y=2, lean_x=2, expr="focused",
                         arm_l=(-10, 14, -8, 28), tongs=(0.25, None, False, False),
                         arm_r=(15, 11, 26, 18), hammer=(-1.0, False, False), fire_rim=0.25),
        # 1: Wind-up Low (arm lifting right)
        draw_forge_kaela(bob_y=0, lean_x=3, head_tilt_x=1, expr="focused",
                         arm_l=(-10, 14, -8, 27), tongs=(0.26, None, False, False),
                         arm_r=(18, 2, 30, 0), hammer=(-1.35, False, False), hair_lift=1, fire_rim=0.25),
        # 2: Wind-up Mid (sweeping high over shoulder)
        draw_forge_kaela(bob_y=-2, lean_x=4, head_tilt_x=2, expr="focused",
                         arm_l=(-11, 15, -9, 28), tongs=(0.26, None, False, False),
                         arm_r=(20, -6, 30, -16), hammer=(-1.72, False, False), hair_lift=2, fire_rim=0.28),
        # 3: PEAK WIND-UP TELEGRAPH (hammer poised high back-right with bright gleam!)
        draw_forge_kaela(bob_y=-3, lean_x=5, head_tilt_x=2, head_tilt_y=-1, expr="focused",
                         arm_l=(-11, 15, -9, 28), tongs=(0.28, None, False, False),
                         arm_r=(22, -10, 28, -24), hammer=(-2.12, False, True), hair_lift=4, fire_rim=0.3),
        # 4: DOWNSWING SMEAR FRAME! (Massive sweeping fiery/silver crescent arc crashing down-left!)
        draw_forge_kaela(bob_y=1, lean_x=-1, head_tilt_x=-1, expr="fierce",
                         arm_l=(-10, 15, -8, 28), tongs=(0.26, None, False, False),
                         arm_r=(16, 4, 24, 14), hammer=(-3.48, True, False), hair_lift=5, hair_sway=2, fire_rim=0.35),
        # 5: IMPACT CLANK! (Hammer head visibly smashes squarely ON TOP of the sword at local (96, 102)!)
        draw_forge_kaela(bob_y=4, lean_x=-2, head_tilt_y=2, expr="fierce",
                         arm_l=(-10, 14, -10, 27), tongs=(0.28, None, False, False),
                         arm_r=(14, 10, 22, 22), hammer=(-3.26, False, False), hair_lift=3, hair_sway=3, fire_rim=0.58),
        # 6: Impact Rebound Follow-through (slight bounce up off steel!)
        draw_forge_kaela(bob_y=2, lean_x=-1, head_tilt_y=1, expr="smirk",
                         arm_l=(-10, 14, -9, 27), tongs=(0.28, None, False, False),
                         arm_r=(15, 8, 24, 17), hammer=(-2.78, False, False), hair_lift=1, fire_rim=0.35),
        # 7: Smooth Recovery
        draw_forge_kaela(bob_y=1, lean_x=0, expr="calm",
                         arm_l=(-10, 14, -8, 27), tongs=(0.28, None, False, False),
                         arm_r=(15, 10, 24, 18), hammer=(-1.45, False, False), fire_rim=0.24),
        # 8: MISS BONK! (Awkward glancing hit off anvil edge, startled wince >_<)
        draw_forge_kaela(bob_y=5, lean_x=-4, head_tilt_x=-2, head_tilt_y=2, expr="wince", sweat=True,
                         arm_l=(-12, 12, -16, 23), tongs=(0.55, None, False, False),
                         arm_r=(12, 14, 18, 26), hammer=(-3.58, False, False), hair_lift=4, fire_rim=0.2),
        # 9: Miss Vibrating Recoil
        draw_forge_kaela(bob_y=2, lean_x=3, head_tilt_x=2, expr="startled", sweat=True,
                         arm_l=(-11, 13, -13, 24), tongs=(0.40, None, False, False),
                         arm_r=(17, 10, 28, 14), hammer=(-0.65, False, False), fire_rim=0.2),
    ]
    meta["kaela_forge_hammer"] = pack_strip(hammer_frames, out_dir / "kaela_forge_hammer.png")

    # 4. SWORD BURNING / FURNACE HEATING (8 frames — tongs & glowing sword cleanly inside furnace mouth!)
    burn_frames = [
        # 0: Turn left toward scorching furnace
        draw_forge_kaela(lean_x=-6, bob_y=1, look_dir=-1, head_tilt_x=-2, expr="focused",
                         arm_l=(-12, 12, -20, 16), tongs=(3.05, "hot", False, False),
                         arm_r=(12, 14, 18, 24), hammer=(-0.85, False, False), fire_rim=0.45),
        # 1: Thrust blade deep into scorching furnace mouth (sword extends cleanly x=8..54 -> screen 72..118!)
        draw_forge_kaela(lean_x=-10, bob_y=2, look_dir=-1, head_tilt_x=-3, expr="focused",
                         arm_l=(-14, 10, -26, 15), tongs=(3.12, "hot", False, False),
                         arm_r=(11, 14, 17, 25), hammer=(-0.75, False, False), fire_rim=0.72),
        # 2: Hold in Fire 1
        draw_forge_kaela(lean_x=-11, bob_y=2, look_dir=-1, head_tilt_x=-3, expr="focused",
                         arm_l=(-15, 10, -28, 15), tongs=(3.14, "hot", False, False),
                         arm_r=(11, 15, 16, 25), hammer=(-0.7, False, False), hair_sway=2, fire_rim=0.84),
        # 3: Hold in Fire 2 (fire flickering brighter!)
        draw_forge_kaela(lean_x=-11, bob_y=3, look_dir=-1, head_tilt_x=-3, expr="focused",
                         arm_l=(-15, 11, -28, 16), tongs=(3.12, "hot", False, False),
                         arm_r=(11, 15, 17, 26), hammer=(-0.72, False, False), hair_sway=3, fire_rim=0.92),
        # 4: Hold in Fire 3 (glowing white-hot!)
        draw_forge_kaela(lean_x=-11, bob_y=2, look_dir=-1, head_tilt_x=-3, expr="focused",
                         arm_l=(-15, 10, -28, 15), tongs=(3.14, "white", False, False),
                         arm_r=(11, 14, 16, 25), hammer=(-0.7, False, False), hair_sway=2, fire_rim=0.96),
        # 5: PEAK WHITE-HOT DING! (Bright golden glare + sunglasses glint release cue!)
        draw_forge_kaela(lean_x=-10, bob_y=1, look_dir=-1, head_tilt_x=-2, expr="smirk", glasses_glint=True,
                         arm_l=(-14, 9, -26, 14), tongs=(3.10, "white", False, False),
                         arm_r=(12, 13, 19, 22), hammer=(-0.95, False, False), hair_lift=2, hair_sway=3, fire_rim=1.0),
        # 6: Crisp Pull Out! (Swinging white-hot glowing blade cleanly back onto anvil!)
        draw_forge_kaela(lean_x=-3, bob_y=0, look_dir=0, expr="smirk",
                         arm_l=(-12, 12, -14, 24), tongs=(0.32, "white", False, False),
                         arm_r=(14, 10, 24, 18), hammer=(-1.25, False, False), hair_sway=-2, fire_rim=0.55),
        # 7: Overheated / Singed Miss! (Cute soot scuffs on cheeks, deadpan stare!)
        draw_forge_kaela(lean_x=-8, bob_y=3, look_dir=-1, expr="deadpan", soot=True,
                         arm_l=(-14, 13, -22, 20), tongs=(2.85, "charred", True, False),
                         arm_r=(12, 15, 18, 25), hammer=(-0.6, False, False), fire_rim=0.35),
    ]
    meta["kaela_forge_burn"] = pack_strip(burn_frames, out_dir / "kaela_forge_burn.png")

    # 5. BELLOWS PUMPING (6 frames: hand grabs bellows red handle cleanly at local (48..52, 42..56)!)
    bellows_frames = [
        # 0: Reach up-left onto bellows red handle
        draw_forge_kaela(lean_x=-6, bob_y=0, look_dir=-1, expr="calm",
                         arm_l=(-14, -4, -26, -14), arm_r=(14, 12, 22, 22), hammer=(-0.9, False, False), fire_rim=0.35),
        # 1: Lift Bellows High (Cue Telegraph!)
        draw_forge_kaela(lean_x=-7, bob_y=-2, look_dir=-1, head_tilt_y=-1, expr="focused",
                         arm_l=(-14, -10, -26, -24), arm_r=(14, 11, 22, 21), hammer=(-0.95, False, False), hair_lift=2, fire_rim=0.45),
        # 2: PUMP DOWN ON BEAT!
        draw_forge_kaela(lean_x=-8, bob_y=4, look_dir=-1, head_tilt_y=1, expr="fierce",
                         arm_l=(-14, 0, -26, -6), arm_r=(13, 14, 21, 24), hammer=(-0.85, False, False), hair_lift=3, fire_rim=0.78),
        # 3: Full Squeeze + Roaring Furnace Flare Glow!
        draw_forge_kaela(lean_x=-8, bob_y=5, look_dir=-1, head_tilt_y=1, expr="smirk",
                         arm_l=(-14, 3, -26, -2), arm_r=(13, 15, 21, 25), hammer=(-0.8, False, False), hair_sway=3, fire_rim=0.98),
        # 4: Spring Rebound Up (ready for chained pump!)
        draw_forge_kaela(lean_x=-7, bob_y=1, look_dir=-1, expr="calm",
                         arm_l=(-14, -4, -26, -14), arm_r=(14, 12, 22, 22), hammer=(-0.9, False, False), fire_rim=0.55),
        # 5: Whiff / Squeaky Miss
        draw_forge_kaela(lean_x=-6, bob_y=3, look_dir=-1, expr="wince", sweat=True,
                         arm_l=(-12, -2, -20, -10), arm_r=(14, 14, 22, 24), hammer=(-0.75, False, False), fire_rim=0.25),
    ]
    meta["kaela_forge_bellows"] = pack_strip(bellows_frames, out_dir / "kaela_forge_bellows.png")

    # 6. TONGS BLADE FLIP (8 frames: sword flips clearly above the anvil without blocking Kaela's face!)
    flip_frames = [
        # 0: Cue Dip (tongs drop low, sharp eyes on blade)
        draw_forge_kaela(bob_y=3, expr="focused",
                         arm_l=(-12, 16, -12, 30), tongs=(0.45, "hot", False, False),
                         arm_r=(16, 10, 26, 16), hammer=(-1.35, False, False), fire_rim=0.3),
        # 1: Crisp Red-Glove Wrist Flick Up!
        draw_forge_kaela(bob_y=-1, expr="focused",
                         arm_l=(-14, 8, -14, 14), tongs=(-0.55, None, False, False),
                         arm_r=(16, 10, 26, 16), hammer=(-1.35, False, False),
                         floating_sword=(96, 90, -0.45, "hot"), hair_lift=2, fire_rim=0.35),
        # 2: Mid-Air Spin 1 (sword spinning right over anvil in front of chest!)
        draw_forge_kaela(bob_y=-2, head_tilt_y=-1, expr="smirk",
                         arm_l=(-14, 7, -14, 12), tongs=(-0.35, None, False, False),
                         arm_r=(16, 10, 26, 16), hammer=(-1.3, False, False),
                         floating_sword=(96, 78, 1.05, "white"), hair_lift=3, fire_rim=0.4),
        # 3: Mid-Air Spin 2 (inverted tumble descending cleanly!)
        draw_forge_kaela(bob_y=0, head_tilt_y=-1, expr="smirk",
                         arm_l=(-13, 11, -12, 19), tongs=(0.05, None, False, False),
                         arm_r=(16, 10, 26, 16), hammer=(-1.25, False, False),
                         floating_sword=(96, 86, 2.55, "white"), hair_lift=1, fire_rim=0.35),
        # 4: Catch & Snap Flat onto Anvil!
        draw_forge_kaela(bob_y=4, expr="smirk", glasses_glint=True,
                         arm_l=(-10, 15, -8, 28), tongs=(0.22, "white", False, False),
                         arm_r=(15, 11, 25, 18), hammer=(-1.2, False, False), fire_rim=0.4),
        # 5: Cool Composed Settle
        draw_forge_kaela(bob_y=1, expr="happy",
                         arm_l=(-10, 14, -8, 27), tongs=(0.25, None, False, False),
                         arm_r=(14, 10, 24, 18), hammer=(-1.15, False, False), fire_rim=0.25),
        # 6: Fumble Clatter Miss 1
        draw_forge_kaela(bob_y=-1, expr="startled", sweat=True,
                         arm_l=(-14, 8, -16, 14), tongs=(-0.4, None, False, False),
                         arm_r=(16, 12, 26, 20), hammer=(-0.9, False, False),
                         floating_sword=(112, 82, 0.8, "hot"), fire_rim=0.22),
        # 7: Fumble Miss 2 (awkward bonk catch)
        draw_forge_kaela(bob_y=4, expr="wince", sweat=True,
                         arm_l=(-8, 16, -4, 29), tongs=(0.65, "hot", False, False),
                         arm_r=(16, 13, 25, 22), hammer=(-0.8, False, False), fire_rim=0.22),
    ]
    meta["kaela_forge_flip"] = pack_strip(flip_frames, out_dir / "kaela_forge_flip.png")

    # 7. SWORD COOLING / WATER TROUGH QUENCH (8 frames — right hammer hand tucked back cleanly behind!)
    quench_frames = [
        # 0: Cue Lift (turns right toward water barrel lifting glowing sword)
        draw_forge_kaela(lean_x=10, bob_y=0, look_dir=1, head_tilt_x=2, expr="focused",
                         arm_l=(-4, 12, 18, 12), tongs=(-0.35, "white", False, False),
                         arm_r=(10, 18, 12, 30), arm_l_in_front=True, arm_r_in_front=False, fire_rim=0.25),
        # 1: Hover Vertically Over Water Trough (Telegraph Cue!)
        draw_forge_kaela(lean_x=24, bob_y=-2, look_dir=1, head_tilt_x=3, expr="focused",
                         arm_l=(6, 4, 52, 0), tongs=(1.42, "white", False, False),
                         arm_r=(8, 18, 10, 30), arm_l_in_front=True, arm_r_in_front=False, hair_lift=2, fire_rim=0.2),
        # 2: PLUNGE INTO WATER ON BEAT! (Blade dives straight into water trough!)
        draw_forge_kaela(lean_x=28, bob_y=4, look_dir=1, head_tilt_x=4, head_tilt_y=2, expr="fierce",
                         arm_l=(12, 12, 56, 20), tongs=(1.48, "hot", False, False),
                         arm_r=(6, 18, 8, 30), arm_l_in_front=True, arm_r_in_front=False, hair_lift=4, steam_overlay=1),
        # 3: Steam Bath 1 (TSSSSSS! Billowing bright steam rising over trough!)
        draw_forge_kaela(lean_x=26, bob_y=3, look_dir=1, head_tilt_x=3, expr="happy",
                         arm_l=(10, 12, 54, 22), tongs=(1.48, "tempered", False, False),
                         arm_r=(6, 18, 8, 30), arm_l_in_front=True, arm_r_in_front=False, hair_sway=-3, steam_overlay=2),
        # 4: Steam Bath 2 (Hair fluttering in warm steam!)
        draw_forge_kaela(lean_x=24, bob_y=2, look_dir=1, head_tilt_x=2, expr="happy",
                         arm_l=(10, 11, 52, 20), tongs=(1.45, "tempered", False, False),
                         arm_r=(6, 18, 8, 30), arm_l_in_front=True, arm_r_in_front=False, hair_sway=-4, hair_lift=2, steam_overlay=3),
        # 5: Steam Clearing (Satisfied calm smile)
        draw_forge_kaela(lean_x=20, bob_y=1, look_dir=1, head_tilt_x=2, expr="smirk",
                         arm_l=(8, 10, 46, 14), tongs=(1.25, "tempered", False, False),
                         arm_r=(8, 18, 10, 30), arm_l_in_front=True, arm_r_in_front=False, hair_sway=-2, steam_overlay=1),
        # 6: Lift Gleaming Tempered Blade Out of Water!
        draw_forge_kaela(lean_x=12, bob_y=0, look_dir=1, head_tilt_x=2, expr="smirk", glasses_glint=True, sparkles=True,
                         arm_l=(4, 8, 34, 6), tongs=(-0.55, "tempered", False, True),
                         arm_r=(10, 16, 16, 26), hammer=(-0.85, False, False), arm_l_in_front=True, arm_r_in_front=False),
        # 7: Wet Splash Miss! (Water splashed on face, deadpan wet hair!)
        draw_forge_kaela(lean_x=22, bob_y=3, look_dir=1, expr="deadpan", wet=True,
                         arm_l=(10, 14, 48, 22), tongs=(1.35, "charred", True, False),
                         arm_r=(8, 18, 10, 30), arm_l_in_front=True, arm_r_in_front=False),
    ]
    meta["kaela_forge_quench"] = pack_strip(quench_frames, out_dir / "kaela_forge_quench.png")

    # 8. END GAMEPLAY RESULTS ANIMATIONS (12 frames: 0-3 S-Rank, 4-7 Clear, 8-11 Fail "Get Some Help")
    results = []
    # 0-3: S-Rank / Perfect Triumph! Holding radiant Kovalskia Masterwork with golden sparkles!
    for i in range(4):
        b = [0, -2, -1, 0][i]
        results.append(draw_forge_kaela(
            bob_y=b, expr="happy", glasses_glint=(i in (1, 2)), sparkles=True,
            arm_l=(-10, 14, -18, 10 + b), arm_r=(10, 14, 18, 10 + b),
            hold_sword_banner="master", hair_lift=1 if i == 1 else 0, fire_rim=0.25,
        ))
    # 4-7: Clear / Good Rank! Composed cool Kaela nod holding sleek tempered sword
    for i in range(4):
        b = [0, 1, 0, 0][i]
        results.append(draw_forge_kaela(
            bob_y=b, head_tilt_y=[0, 2, 0, 0][i], expr="smirk" if i != 2 else "happy",
            glasses_glint=(i == 1),
            arm_l=(-10, 14, -16, 12 + b), arm_r=(10, 14, 16, 12 + b),
            hold_sword_banner="clear", fire_rim=0.2,
        ))
    # 8-11: Rough / Fail Rank ("Get Some Help") — Deadpan stare holding hilariously crooked charred sword!
    for i in range(4):
        b = [0, 1, 1, 0][i]
        results.append(draw_forge_kaela(
            bob_y=b, expr="deadpan", soot=True, sweat=(i in (1, 2)),
            arm_l=(-10, 15, -16, 14 + b), arm_r=(10, 15, 16, 14 + b),
            hold_sword_banner="bent", fire_rim=0.15,
        ))
    meta["kaela_forge_results"] = pack_strip(results, out_dir / "kaela_forge_results.png")

    return meta

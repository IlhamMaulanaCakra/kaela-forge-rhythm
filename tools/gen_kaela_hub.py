"""
Generates all Hub / Overworld Pixel Art Sprite Sheets for Kaela Kovalskia (48x64 per frame):
  - kaela_hub_idle.png         (6 frames: breathing, jacket sway, blink)
  - kaela_hub_idle_quirks.png  (12 frames: sunglasses glint, hammer shoulder bounce, silent laugh)
  - kaela_hub_walk.png         (8 frames: full contact/down/passing/up walk cycle)
  - kaela_hub_turn.png         (4 frames: crisp turn-around)
  - kaela_hub_bed.png          (14 frames: climb-in, sleeping loop, wake-up & stretch)
  - kaela_hub_forge_prep.png   (8 frames: pick up blacksmith hammer & ready stance)
"""
import math
from pathlib import Path
from pixel_lib import PixelCanvas, pack_strip


def draw_hub_hammer(c, hx, hy, angle_rad, length=18):
    """Draw Kaela's signature heavy blacksmith hammer at hub scale."""
    ca, sa = math.cos(angle_rad), math.sin(angle_rad)
    # Wooden oak handle extending from hand (hx, hy) toward head (ex, ey)
    bx, by = hx - ca * 4, hy - sa * 4
    ex, ey = hx + ca * length, hy + sa * length
    c.capsule(bx, by, ex, ey, 1.1, "WOOD_MID")
    c.line(bx, by - 1, ex, ey - 1, "WOOD_HI")
    # Heavy steel hammer head perpendicular to handle
    px, py = -sa, ca
    c.rot_rect(ex, ey, 6, 11, angle_rad, "STEEL_SH")
    c.rot_rect(ex - ca * 0.5 - px * 0.6, ey - sa * 0.5 - py * 0.6, 5, 9, angle_rad, "STEEL_MID")
    # Bright metallic highlight on face
    c.line(ex - px * 4, ey - py * 4, ex + px * 4, ey + py * 4, "STEEL_HI")
    # Red & gold Kaela accent band around collar
    c.rot_rect(ex - ca * 3.5, ey - sa * 3.5, 2, 4, angle_rad, "RED_MID")
    c.p(ex - ca * 3.5, ey - sa * 3.5, "GOLD_HI")


def draw_hub_kaela(
    cx=24,
    foot_y=58,
    bob_y=0,
    facing="right",        # "right", "front", "front_r", "front_l"
    stride=0.0,            # -1..1 walk cycle phase
    arm_l_pose=None,       # (dx_elbow, dy_elbow, dx_hand, dy_hand) relative to shoulder
    arm_r_pose=None,
    expr="calm",           # "calm", "blink", "happy", "laugh", "sleep", "focused", "yawn"
    glasses_glint=False,
    hammer=None,           # None or (hand="right"/"shoulder", angle_rad)
    hair_sway=0,
    coat_sway=0,
    lean_x=0,
    show_shadow=True,
):
    c = PixelCanvas(48, 64)
    if show_shadow:
        c.ellipse(cx, foot_y + 1, 9, 2.5, "SHADOW")

    dir_x = 1 if facing in ("right", "front_r") else (-1 if facing == "front_l" else 0)
    is_front = facing == "front"

    # Base vertical landmarks (tall slender Kaela proportions!)
    hip_y = foot_y - 19 + bob_y
    waist_y = hip_y - 4
    sh_y = waist_y - 10
    neck_y = sh_y - 2
    head_y = neck_y - 8
    tx = cx + lean_x

    # 1. Back Blonde Hair (behind neck & shoulders)
    c.ellipse(tx - dir_x * 2 + hair_sway, head_y + 5, 7, 8, "HAIR_SH")
    c.ellipse(tx - dir_x * 2 + hair_sway, head_y + 4, 6, 7, "HAIR_MID")
    # Flowing lower back locks
    c.poly([
        (tx - 6 + hair_sway, head_y + 6),
        (tx + 6 + hair_sway, head_y + 6),
        (tx + 7 + hair_sway * 1.3, sh_y + 5),
        (tx - 7 + hair_sway * 1.3, sh_y + 5),
    ], "HAIR_SH")
    c.poly([
        (tx - 5 + hair_sway, head_y + 6),
        (tx + 5 + hair_sway, head_y + 6),
        (tx + 5 + hair_sway * 1.2, sh_y + 4),
        (tx - 5 + hair_sway * 1.2, sh_y + 4),
    ], "HAIR_MID")

    # 2. Legs & Tall Boots (walk stride kinematics!)
    if is_front:
        lx, rx = tx - 3, tx + 3
        ly, ry = foot_y, foot_y
    else:
        lx = tx + stride * 6
        rx = tx - stride * 6
        ly = foot_y - max(0, math.sin(stride * math.pi) * 3) if stride > 0 else foot_y
        ry = foot_y - max(0, math.sin(-stride * math.pi) * 3) if stride < 0 else foot_y

    # Back leg first
    back_x, back_y = (rx, ry) if dir_x >= 0 else (lx, ly)
    front_x, front_y = (lx, ly) if dir_x >= 0 else (rx, ry)

    for leg_x, leg_y, is_back in [(back_x, back_y, True), (front_x, front_y, False)]:
        knee_x = (tx + leg_x) * 0.5 + dir_x * (1 if not is_back else -0.5)
        knee_y = (hip_y + leg_y) * 0.5
        # Thigh / tights
        c.capsule(tx, hip_y + 1, knee_x, knee_y, 1.8, "BLK_SH" if is_back else "SKIN_SH")
        # Knee-high black boots with red trim
        c.capsule(knee_x, knee_y, leg_x, leg_y - 2, 1.8, "BLK_SH" if is_back else "BLK_MID")
        c.p(knee_x, knee_y, "RED_SH" if is_back else "RED_MID")
        # Boot foot
        c.ellipse(leg_x + dir_x * 1.5, leg_y - 1, 3.0, 1.5, "BLK_SH" if is_back else "BLK_MID")
        if not is_back:
            c.p(leg_x + dir_x * 2, leg_y - 2, "BLK_HI")

    # 3. Back Arm (Left arm if facing right -> RED GLOVE!)
    sh_back_x = tx + (-3 if dir_x >= 0 else 3)
    if arm_l_pose is None:
        swing = -stride * 5
        al_ex, al_ey = sh_back_x + swing * 0.5, sh_y + 6
        al_hx, al_hy = sh_back_x + swing, sh_y + 12
    else:
        al_ex = sh_back_x + arm_l_pose[0]
        al_ey = sh_y + arm_l_pose[1]
        al_hx = sh_back_x + arm_l_pose[2]
        al_hy = sh_y + arm_l_pose[3]

    # Draw back arm behind torso if normal walk/idle
    if arm_l_pose is None or arm_l_pose[3] >= 0:
        c.capsule(sh_back_x, sh_y + 1, al_ex, al_ey, 1.7, "BLK_SH")
        c.capsule(al_ex, al_ey, al_hx, al_hy, 1.6, "RED_SH")
        c.circle(al_hx, al_hy, 1.8, "RED_MID")

    # 4. Iconic Black/White Dress + Black Draped Fluffy-Hood Jacket + Red Belt!
    # Flowing black coat tails behind dress
    c.poly([
        (tx - 6, sh_y + 3),
        (tx + 6, sh_y + 3),
        (tx + 8 + coat_sway, hip_y + 11),
        (tx - 8 + coat_sway, hip_y + 11),
    ], "BLK_MID")
    c.poly([
        (tx - 5, sh_y + 3),
        (tx - 2, sh_y + 3),
        (tx - 5 + coat_sway, hip_y + 10),
        (tx - 7 + coat_sway, hip_y + 10),
    ], "BLK_HI")
    # Crisp White Front Dress Panel (signature penguin contrast!)
    if is_front:
        c.poly([(tx - 4, sh_y + 1), (tx + 4, sh_y + 1), (tx + 5 + coat_sway * 0.5, hip_y + 9), (tx - 5 + coat_sway * 0.5, hip_y + 9)], "WHT_HI")
        c.rect(tx - 3, sh_y + 2, 6, 7, "WHT_MID")
        c.hline(tx - 4, hip_y + 8, 9, "WHT_SH")
    else:
        wx_off = dir_x * 2
        c.poly([(tx - 2 + wx_off, sh_y + 1), (tx + 3 + wx_off, sh_y + 1),
                (tx + 4 + wx_off + coat_sway * 0.5, hip_y + 9), (tx - 2 + wx_off + coat_sway * 0.5, hip_y + 9)], "WHT_HI")
        c.vline(tx - 2 + wx_off, sh_y + 2, 16, "WHT_SH")

    # Red blacksmith utility belt & gold buckle + mini ingot pouch
    c.rect(tx - 5, waist_y, 11, 2, "RED_MID")
    c.hline(tx - 5, waist_y, 11, "RED_HI")
    c.rect(tx + dir_x * 2 - 1, waist_y, 3, 2, "GOLD_HI")
    c.rect(tx - dir_x * 3 - 1, waist_y + 1, 3, 3, "STEEL_HI")  # little hanging ingot!

    # Fluffy light-grey draped jacket hood collar around shoulders!
    c.ellipse(tx, sh_y + 1, 7.5, 3.0, "FUR_SH")
    c.ellipse(tx, sh_y + 0.5, 7.0, 2.3, "FUR_MID")
    c.hline(tx - 5, sh_y - 1, 10, "FUR_HI")

    # Thick Grey Neckband / Choker
    c.rect(tx - 2, neck_y - 1, 5, 3, "SKIN_MID")
    c.rect(tx - 2, neck_y, 5, 2, "CHOKER_MID")
    c.hline(tx - 2, neck_y, 5, "CHOKER_HI")

    # Hammer BEHIND head if resting over shoulder so it never covers Kaela's eyes!
    sh_front_x = tx + (3 if dir_x >= 0 else -3)
    if arm_r_pose is None:
        swing = stride * 5
        ar_ex, ar_ey = sh_front_x + swing * 0.5, sh_y + 6
        ar_hx, ar_hy = sh_front_x + swing, sh_y + 12
    else:
        ar_ex = sh_front_x + arm_r_pose[0]
        ar_ey = sh_y + arm_r_pose[1]
        ar_hx = sh_front_x + arm_r_pose[2]
        ar_hy = sh_y + arm_r_pose[3]

    if hammer is not None and hammer[0] == "shoulder":
        draw_hub_hammer(c, ar_hx, ar_hy, hammer[1])

    # 5. Head, Face, Bright Red Eyes, Blonde Cat-Tuft Hair & Red Sunglasses!
    # Head base
    c.ellipse(tx, head_y, 6.2, 6.5, "SKIN_MID")
    c.ellipse(tx + dir_x * 0.8, head_y - 0.5, 5.2, 5.4, "SKIN_HI")
    # Chin shadow
    c.hline(tx - 3, head_y + 5, 6, "SKIN_SH")
    # Metal ingot earring on left ear
    if facing in ("front", "front_r", "right"):
        c.vline(tx - 6, head_y + 2, 3, "GOLD_HI")

    # Eyes & Expression (bright red eyes!)
    eye_y = head_y + 1
    if is_front:
        ex1, ex2 = tx - 3, tx + 2
        eye_xs = [ex1, ex2]
    elif dir_x > 0:
        eye_xs = [tx, tx + 4]
    else:
        eye_xs = [tx - 4, tx]

    if expr in ("blink", "sleep"):
        for ex in eye_xs:
            c.hline(ex - 1, eye_y + 1, 3, "INK_W")
    elif expr in ("happy", "laugh"):
        for ex in eye_xs:
            c.p(ex - 1, eye_y + 1, "INK_W")
            c.p(ex, eye_y, "INK_W")
            c.p(ex + 1, eye_y + 1, "INK_W")
        c.p(tx - 4 if is_front else tx - 1, eye_y + 2, "BLUSH")
        c.p(tx + 4 if is_front else tx + 5, eye_y + 2, "BLUSH")
    else:
        for ex in eye_xs:
            c.rect(ex - 1, eye_y - 1, 3, 3, "EYE_W")
            c.rect(ex, eye_y, 2, 2, "EYE_MID")
            c.p(ex, eye_y, "EYE_HI")
            c.p(ex + (1 if dir_x >= 0 else 0), eye_y - 1, "EYE_W")
            c.hline(ex - 1, eye_y - 1, 3, "INK")
        if expr == "focused":
            # Sharp determined brow
            for ex in eye_xs:
                c.hline(ex - 1, eye_y - 2, 3, "HAIR_DEEP")

    # Mouth
    mx = tx + dir_x * 2
    my = head_y + 4
    if expr == "laugh":
        c.rect(mx - 1, my, 3, 2, "RED_SH")
        c.p(mx, my, "BLUSH")
    elif expr == "yawn":
        c.ellipse(mx, my, 1.8, 1.8, "RED_SH")
        c.p(mx, my, "BLUSH")
    elif expr == "happy":
        c.hline(mx - 1, my, 3, "SKIN_DEEP")
    elif expr == "sleep":
        c.p(mx, my, "SKIN_DEEP")
    else:
        c.hline(mx - 1, my, 2, "SKIN_DEEP")

    # Blonde Top Hair, Side Framing Bangs & Iconic Cat-Ear-Like Hair Tufts!
    c.ellipse(tx, head_y - 4, 7.2, 4.2, "HAIR_MID")
    c.ellipse(tx, head_y - 5, 6.0, 2.8, "HAIR_HI")
    c.hline(tx - 3, head_y - 6, 6, "HAIR_SPARK")
    # Iconic twin subtle cat-ear hair tufts!
    c.poly([(tx - 6, head_y - 5), (tx - 5, head_y - 10), (tx - 2, head_y - 6)], "HAIR_MID")
    c.p(tx - 5, head_y - 8, "HAIR_HI")
    c.poly([(tx + 6, head_y - 5), (tx + 5, head_y - 10), (tx + 2, head_y - 6)], "HAIR_MID")
    c.p(tx + 5, head_y - 8, "HAIR_HI")
    # Bangs & side framing locks
    c.poly([(tx - 7, head_y - 3), (tx - 5, head_y - 3), (tx - 6, head_y + 5), (tx - 8, head_y + 4)], "HAIR_MID")
    c.poly([(tx + 5, head_y - 3), (tx + 7, head_y - 3), (tx + 8, head_y + 4), (tx + 6, head_y + 5)], "HAIR_MID")
    c.vline(tx - 6, head_y - 2, 6, "HAIR_HI")
    c.vline(tx + 6, head_y - 2, 6, "HAIR_SH")
    # Forehead bangs
    for bx_o in (-3, -1, 1, 3):
        c.vline(tx + bx_o, head_y - 4, 3 + (1 if bx_o in (-1, 1) else 0), "HAIR_MID")
        c.p(tx + bx_o, head_y - 4, "HAIR_HI")

    # Red Headband + Iconic Red Sunglasses resting on head!
    c.hline(tx - 6, head_y - 5, 13, "RED_SH")
    c.hline(tx - 5, head_y - 6, 11, "RED_MID")
    # Sunglasses lenses
    c.rect(tx - 5 + dir_x, head_y - 8, 4, 3, "RED_MID")
    c.rect(tx + 1 + dir_x, head_y - 8, 4, 3, "RED_MID")
    c.hline(tx - 4 + dir_x, head_y - 8, 3, "RED_HI")
    c.hline(tx + 2 + dir_x, head_y - 8, 3, "RED_HI")
    c.hline(tx - 1 + dir_x, head_y - 7, 2, "GOLD_HI")  # bridge
    # Lens specular glint
    c.p(tx - 4 + dir_x, head_y - 7, "RED_SPARK")
    c.p(tx + 2 + dir_x, head_y - 7, "RED_SPARK")

    # 6. Front Arm (Right arm if facing right -> BLACK GLOVE WITH RED FINGERS!)
    # If back arm was raised above chest (e.g. silent laugh or stretch), draw it in front now
    if arm_l_pose is not None and arm_l_pose[3] < 0:
        c.capsule(sh_back_x, sh_y + 1, al_ex, al_ey, 1.7, "BLK_MID")
        c.capsule(al_ex, al_ey, al_hx, al_hy, 1.6, "RED_MID")
        c.circle(al_hx, al_hy, 1.8, "RED_HI")

    # Hammer in front if held forward (non-shoulder)
    if hammer is not None and hammer[0] != "shoulder":
        h_mode, h_ang = hammer
        draw_hub_hammer(c, ar_hx, ar_hy, h_ang)

    # Draped black jacket sleeve + black glove with red fingertips!
    c.capsule(sh_front_x, sh_y + 1, ar_ex, ar_ey, 2.0, "BLK_MID")
    c.line(sh_front_x, sh_y, ar_ex, ar_ey - 1, "BLK_HI")
    c.capsule(ar_ex, ar_ey, ar_hx, ar_hy, 1.6, "BLK_SH")
    c.circle(ar_hx, ar_hy, 1.8, "BLK_MID")
    c.p(ar_hx + dir_x, ar_hy + 1, "RED_HI")  # iconic red fingertips!
    c.p(ar_hx, ar_hy + 1, "RED_MID")

    c.add_sel_outline("INK")

    # Optional anime sparkle glint on sunglasses (drawn after sel-out so it stays bright!)
    if glasses_glint:
        gx, gy = tx + 3 + dir_x, head_y - 8
        c.line(gx - 4, gy, gx + 4, gy, "STAR")
        c.line(gx, gy - 4, gx, gy + 4, "STAR")
        c.circle(gx, gy, 1, "FIRE_W")

    return c


def draw_sleeping_kaela(frame_idx):
    """Horizontal cozy sleeping Kaela tucked on her bed pillow (48x64 canvas aligned to bed)."""
    c = PixelCanvas(48, 64)
    breath = [0, 0, -1, -1][frame_idx % 4]
    # Head resting peacefully on left pillow (x=14, y=38)
    hx, hy = 15, 38
    # Spread blonde hair across pillow
    c.ellipse(hx - 3, hy + 1, 8, 7, "HAIR_SH")
    c.ellipse(hx - 2, hy, 7, 6, "HAIR_MID")
    c.ellipse(hx - 3, hy - 2, 5, 3, "HAIR_HI")
    # Face tilted peacefully
    c.ellipse(hx + 2, hy + 1, 5.5, 5.2, "SKIN_MID")
    c.ellipse(hx + 2, hy, 4.5, 4.2, "SKIN_HI")
    # Closed serene eyes + rosy blush
    c.hline(hx + 1, hy + 1, 3, "INK_W")
    c.hline(hx + 5, hy + 1, 2, "INK_W")
    c.p(hx + 1, hy + 3, "BLUSH")
    c.p(hx + 5, hy + 3, "BLUSH")
    # Bangs & red headband resting on pillow (sunglasses off to the side!)
    c.poly([(hx - 3, hy - 4), (hx + 5, hy - 4), (hx + 4, hy - 1), (hx - 2, hy - 1)], "HAIR_MID")
    c.hline(hx - 2, hy - 4, 6, "HAIR_HI")
    c.vline(hx - 3, hy - 3, 7, "RED_MID")
    # Shoulders & curled arm tucked near chin rising gently with breath!
    c.ellipse(hx + 12, hy + 3 + breath, 9, 5, "WHT_HI")
    c.ellipse(hx + 14, hy + 4 + breath, 8, 4, "BLK_MID")
    # Cozy red-gloved hand peeking out by her cheek
    c.circle(hx + 8, hy + 3 + breath, 2.2, "RED_MID")
    c.p(hx + 8, hy + 2 + breath, "RED_HI")
    c.add_sel_outline("INK")
    return c


def generate_all_hub_kaela(out_dir: Path):
    meta = {}

    # 1. Idle (6 frames: smooth breathing, subtle coat sway, blink on frame 4)
    idle_frames = []
    bobs = [0, 0, 1, 1, 1, 0]
    sways = [0, 0.5, 1, 0.5, 0, -0.5]
    for i in range(6):
        f = draw_hub_kaela(
            bob_y=bobs[i],
            facing="front_r",
            expr="blink" if i == 4 else "calm",
            hair_sway=sways[i],
            coat_sway=sways[i],
            arm_l_pose=(-2, 6, -3, 12 + bobs[i] * 0.5),
            arm_r_pose=(2, 6, 3, 12 + bobs[i] * 0.5),
        )
        idle_frames.append(f)
    meta["kaela_hub_idle"] = pack_strip(idle_frames, out_dir / "kaela_hub_idle.png")

    # 2. Idle Quirks (12 frames: 0-3 Sunglasses Glint, 4-7 Hammer Shoulder Bounce, 8-11 Silent Laugh!)
    quirk_frames = []
    # 0-3: Tap red sunglasses with glint
    for i in range(4):
        raise_t = [0.4, 1.0, 1.0, 0.4][i]
        f = draw_hub_kaela(
            bob_y=0 if i in (1, 2) else 1,
            facing="front_r",
            expr="happy" if i in (1, 2) else "calm",
            glasses_glint=(i == 2),
            arm_r_pose=(5 * raise_t, 2 - 6 * raise_t, 2, 10 - 25 * raise_t),
            arm_l_pose=(-2, 6, -3, 12),
        )
        quirk_frames.append(f)
    # 4-7: Rest blacksmith hammer on shoulder & bounce playfully
    for i in range(4):
        bounce = [0, -2, 1, 0][i]
        f = draw_hub_kaela(
            bob_y=1 if i == 2 else 0,
            facing="front_r",
            expr="focused" if i == 1 else "calm",
            arm_r_pose=(4, 2 + bounce, 2, -4 + bounce),
            hammer=("shoulder", -2.35 + bounce * 0.08),
            arm_l_pose=(-3, 6, -4, 11),
        )
        quirk_frames.append(f)
    # 8-11: Iconic Kaela Silent Laugh (shoulders shaking, hand by mouth, closed happy eyes!)
    for i in range(4):
        shake = [0, -1, 1, -1][i]
        f = draw_hub_kaela(
            bob_y=shake,
            facing="front",
            expr="laugh",
            arm_l_pose=(-4, 3 + shake, -1, -4 + shake),
            arm_r_pose=(4, 5 + shake, 3, 10 + shake),
            hair_sway=shake * 0.8,
        )
        # Tiny comic silent-laugh sparkle lines
        if i in (1, 3):
            f.line(34, 14, 38, 12, "STAR")
            f.line(35, 18, 39, 18, "GOLD_HI")
        quirk_frames.append(f)
    meta["kaela_hub_idle_quirks"] = pack_strip(quirk_frames, out_dir / "kaela_hub_idle_quirks.png")

    # 3. Walk Cycle (8 frames — crisp classic 8-frame pixel walk!)
    walk_frames = []
    # Contact, Down, Passing, Up (Left forward), Contact, Down, Passing, Up (Right forward)
    strides = [0.85, 0.45, 0.0, -0.45, -0.85, -0.45, 0.0, 0.45]
    bobs_w = [0, 2, 0, -1, 0, 2, 0, -1]
    for i in range(8):
        f = draw_hub_kaela(
            bob_y=bobs_w[i],
            facing="right",
            stride=strides[i],
            expr="calm",
            hair_sway=-1.5 + bobs_w[i] * 0.4,
            coat_sway=-2.2 - abs(strides[i]) * 1.2,
            lean_x=1,
        )
        walk_frames.append(f)
    meta["kaela_hub_walk"] = pack_strip(walk_frames, out_dir / "kaela_hub_walk.png")

    # 4. Turn-around (4 frames: right -> front_r -> front -> front_l)
    turn_frames = [
        draw_hub_kaela(facing="right", bob_y=0, coat_sway=-1),
        draw_hub_kaela(facing="front_r", bob_y=1, coat_sway=0.5),
        draw_hub_kaela(facing="front", bob_y=1, coat_sway=1),
        draw_hub_kaela(facing="front_l", bob_y=0, coat_sway=1.5),
    ]
    meta["kaela_hub_turn"] = pack_strip(turn_frames, out_dir / "kaela_hub_turn.png")

    # 5. Bed Interaction (14 frames: 0-3 climb in, 4-7 sleep loop, 8-13 wake up & big stretch!)
    bed_frames = []
    # 0-3: Step up & sit on bed edge, then lie down
    bed_frames.append(draw_hub_kaela(facing="front_l", bob_y=-1, stride=0.4, expr="calm"))
    bed_frames.append(draw_hub_kaela(facing="front", bob_y=4, expr="blink", arm_l_pose=(-4, 5, -5, 10), arm_r_pose=(4, 5, 5, 10)))
    bed_frames.append(draw_hub_kaela(facing="front", bob_y=7, expr="sleep", arm_l_pose=(-3, 4, -2, 8), arm_r_pose=(3, 4, 2, 8)))
    bed_frames.append(draw_sleeping_kaela(0))
    # 4-7: Cozy sleeping breathing loop
    for i in range(4):
        bed_frames.append(draw_sleeping_kaela(i))
    # 8-13: Wake up -> yawn & big arms-up stretch -> hop up ready!
    bed_frames.append(draw_hub_kaela(facing="front", bob_y=6, expr="blink", arm_l_pose=(-4, 4, -5, 9), arm_r_pose=(4, 4, 5, 9)))
    bed_frames.append(draw_hub_kaela(facing="front", bob_y=4, expr="yawn", arm_l_pose=(-5, -2, -7, -12), arm_r_pose=(5, -2, 7, -12)))
    bed_frames.append(draw_hub_kaela(facing="front", bob_y=2, expr="yawn", arm_l_pose=(-6, -5, -9, -15), arm_r_pose=(6, -5, 9, -15)))
    bed_frames.append(draw_hub_kaela(facing="front", bob_y=1, expr="happy", arm_l_pose=(-5, 0, -7, -8), arm_r_pose=(5, 0, 7, -8)))
    bed_frames.append(draw_hub_kaela(facing="front_r", bob_y=-1, expr="calm", arm_l_pose=(-3, 5, -4, 11), arm_r_pose=(3, 5, 4, 11)))
    bed_frames.append(draw_hub_kaela(facing="front_r", bob_y=0, expr="focused", glasses_glint=True))
    meta["kaela_hub_bed"] = pack_strip(bed_frames, out_dir / "kaela_hub_bed.png")

    # 6. Forge Prep / Start Forging at Anvil (8 frames)
    prep_frames = [
        draw_hub_kaela(facing="right", bob_y=0, stride=0.3, expr="calm"),
        draw_hub_kaela(facing="right", bob_y=2, lean_x=2, arm_r_pose=(5, 6, 8, 12), expr="calm"),
        draw_hub_kaela(facing="right", bob_y=3, lean_x=3, arm_r_pose=(6, 7, 10, 11), hammer=("right", 0.3), expr="focused"),
        draw_hub_kaela(facing="right", bob_y=1, lean_x=1, arm_r_pose=(5, 3, 7, 3), hammer=("right", -0.8), expr="focused"),
        draw_hub_kaela(facing="front_r", bob_y=-1, arm_r_pose=(4, 0, 4, -4), hammer=("shoulder", -2.1), expr="focused"),
        draw_hub_kaela(facing="front_r", bob_y=0, arm_r_pose=(4, 1, 3, -3), hammer=("shoulder", -2.4), expr="focused", glasses_glint=True),
        draw_hub_kaela(facing="front_r", bob_y=1, arm_r_pose=(3, 2, 2, -2), hammer=("shoulder", -2.45), expr="happy"),
        draw_hub_kaela(facing="front_r", bob_y=0, arm_r_pose=(3, 1, 2, -3), hammer=("shoulder", -2.4), expr="focused"),
    ]
    meta["kaela_hub_forge_prep"] = pack_strip(prep_frames, out_dir / "kaela_hub_forge_prep.png")

    return meta

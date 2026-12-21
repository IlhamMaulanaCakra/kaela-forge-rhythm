"""
HD Pixel Art Asset Pipeline (640x360 world, razor-sharp crisp sprites) for Kaela's Forge!
Processes the generated 2025 Redebut Kaela sprite sheets and Eastward/Melatonin-style
workshop backgrounds with:
  - Flood-fill chroma-keying + anti-halo magenta despill (zero pink fringes!)
  - Seamless head-to-toe leg/boot splicing from the reference sheet onto standing hub poses
  - Rock-solid bottom-center pivot anchoring (zero animation wobble/jitter!)
  - Foreground anvil occlusion extraction & cozy bed blanket overlay extraction
  - Clean 2x nearest-neighbor HD animated props (furnace fire, quench steam, 4x5 swords, Zzz)
  - Visual inspection composite previews for both Hub & Forge Stage!
"""
import json
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageEnhance

BRAIN = Path(r"C:\Users\MyBook Z Series\.gemini\antigravity\brain\699cfca0-f162-4233-86b1-6f2a5f4518d9")
ROOT = Path(r"C:\Users\MyBook Z Series\.gemini\antigravity\scratch\kaela-forge-rhythm")
OLD_SPRITES = ROOT / "assets" / "sprites"
OUT_DIR = ROOT / "assets" / "sprites_hd"
PREV_DIR = ROOT / "assets" / "previews_hd"
OUT_DIR.mkdir(parents=True, exist_ok=True)
PREV_DIR.mkdir(parents=True, exist_ok=True)

RAW_FILES = {
    "hub_bg": BRAIN / "workshop_hub_bg_raw_v2_1797796252815.jpg",
    "forge_bg": BRAIN / "forge_stage_bg_raw_1797796236542.jpg",
    "ref": BRAIN / "kaela_redebut_ref_v2_1797796254649.jpg",
    "hub_walk": BRAIN / "sheet_hub_walk_1797796361772.jpg",
    "hub_actions": BRAIN / "sheet_hub_actions_1797796374662.jpg",
    "forge_hammer": BRAIN / "sheet_forge_hammer_1797796390695.jpg",
    "forge_moves": BRAIN / "sheet_forge_moves_1797796441660.jpg",
    "forge_quench_end": BRAIN / "sheet_forge_quench_end_1797796369235.jpg",
}


def chroma_key_magenta(img: Image.Image) -> Image.Image:
    """
    Remove solid #FF00FF magenta background cleanly from JPEG sprite sheets
    using border flood-fill + anti-halo despill so ZERO pink fringes remain
    while preserving crimson gloves, red goggles, and red eyes 100% intact!
    """
    arr = np.array(img.convert("RGBA"), dtype=np.int16)
    h, w, _ = arr.shape
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    # Magenta score: pure magenta has R~255, B~255, G~0 -> min(R,B) - G ~ 255
    # Crimson red gloves have R~210, G~40, B~55 -> min(R,B) - G ~ 15 (completely safe!)
    mag = np.minimum(r, b) - g
    is_bg_cand = (mag > 42) & (r > 95) & (b > 95)

    # Flood-fill from all 4 outer edges of the cell so interior details are never touched
    visited = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        if is_bg_cand[0, x]:
            visited[0, x] = True; q.append((0, x))
        if is_bg_cand[h - 1, x]:
            visited[h - 1, x] = True; q.append((h - 1, x))
    for y in range(h):
        if is_bg_cand[y, 0]:
            visited[y, 0] = True; q.append((y, 0))
        if is_bg_cand[y, w - 1]:
            visited[y, w - 1] = True; q.append((y, w - 1))

    # Also seed enclosed magenta holes (e.g. between arm and waist / between legs!)
    strong_mag = (mag > 125) & (r > 170) & (b > 170) & (g < 80)
    ys_s, xs_s = np.where(strong_mag)
    for y, x in zip(ys_s.tolist(), xs_s.tolist()):
        if not visited[y, x]:
            visited[y, x] = True
            q.append((y, x))

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg_cand[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    alpha = np.where(visited, 0, 255).astype(np.uint8)

    # 1-pixel edge cleanup + magenta halo despill!
    # Erode 1px where boundary pixel still has noticeable magenta JPEG bleed
    bg_mask = alpha == 0
    dilated_bg = np.zeros_like(bg_mask)
    dilated_bg[1:, :] |= bg_mask[:-1, :]
    dilated_bg[:-1, :] |= bg_mask[1:, :]
    dilated_bg[:, 1:] |= bg_mask[:, :-1]
    dilated_bg[:, :-1] |= bg_mask[:, 1:]

    edge = (~bg_mask) & dilated_bg
    # Kill strongly magenta fringe pixels on the 1px boundary
    fringe_kill = edge & (mag > 22) & (b > 80)
    alpha[fringe_kill] = 0

    # Recompute 1px edge after kill and neutralize any faint purple/pink tint into dark ink
    bg_mask2 = alpha == 0
    dil2 = np.zeros_like(bg_mask2)
    dil2[1:, :] |= bg_mask2[:-1, :]
    dil2[:-1, :] |= bg_mask2[1:, :]
    dil2[:, 1:] |= bg_mask2[:, :-1]
    dil2[:, :-1] |= bg_mask2[:, 1:]
    edge2 = (~bg_mask2) & dil2

    out = arr.copy()
    tint = edge2 & (b > g + 16) & (r > g + 16) & (mag > 8)
    # Despill magenta toward dark plum-espresso pixel outline
    out[tint, 0] = np.clip(out[tint, 0] * 0.42, 24, 180)
    out[tint, 1] = np.clip(out[tint, 1] * 0.55, 18, 160)
    out[tint, 2] = np.clip(out[tint, 2] * 0.40, 28, 175)

    out[:, :, 3] = alpha
    return Image.fromarray(out.astype(np.uint8), "RGBA")


def trim_alpha(img: Image.Image, pad=0) -> Image.Image:
    bbox = img.getbbox()
    if not bbox:
        return img
    x0, y0, x1, y1 = bbox
    x0 = max(0, x0 - pad)
    y0 = max(0, y0 - pad)
    x1 = min(img.width, x1 + pad)
    y1 = min(img.height, y1 + pad)
    return img.crop((x0, y0, x1, y1))


def drop_border_strays(img: Image.Image) -> Image.Image:
    """
    Remove any tiny disconnected neighbor-cell stray slivers touching the left/right
    border of a sliced grid cell (e.g. an adjacent sprite's hammer tip grazing the edge!).
    """
    arr = np.array(img)
    h, w, _ = arr.shape
    fg = arr[:, :, 3] > 128
    visited = np.zeros((h, w), dtype=bool)
    comps = []

    for y in range(h):
        for x in range(w):
            if fg[y, x] and not visited[y, x]:
                q = deque([(y, x)])
                visited[y, x] = True
                pts = []
                touches_lr = False
                while q:
                    cy, cx = q.popleft()
                    pts.append((cy, cx))
                    if cx <= 2 or cx >= w - 3:
                        touches_lr = True
                    for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                        if 0 <= ny < h and 0 <= nx < w and fg[ny, nx] and not visited[ny, nx]:
                            visited[ny, nx] = True
                            q.append((ny, nx))
                comps.append((len(pts), touches_lr, pts))

    if not comps:
        return img
    max_area = max(c[0] for c in comps)
    for area, touches_lr, pts in comps:
        # Drop tiny border strays (< 3% of main character touching cell edge) or 1-4px dust
        if (touches_lr and area < max_area * 0.04) or area < 6:
            for py, px in pts:
                arr[py, px, 3] = 0
    return Image.fromarray(arr, "RGBA")


def slice_grid(img: Image.Image, cols=4, rows=2):
    """Slice a uniform grid sprite sheet into clean chroma-keyed trimmed RGBA sprites."""
    w, h = img.size
    cw, ch = w / cols, h / rows
    cells = []
    for r in range(rows):
        for c in range(cols):
            box = (int(round(c * cw)), int(round(r * ch)), int(round((c + 1) * cw)), int(round((r + 1) * ch)))
            cell = img.crop(box)
            keyed = drop_border_strays(chroma_key_magenta(cell))
            cells.append(keyed)
    return cells


def crisp_resize(img: Image.Image, new_w: int, new_h: int) -> Image.Image:
    """
    Resize an RGBA pixel sprite cleanly to target HD pixel size with crisp alpha threshold
    so outlines stay razor-sharp with ZERO fuzzy semi-transparent edges!
    """
    # Use BOX / LANCZOS for color, crisp threshold on alpha
    resized = img.resize((new_w, new_h), Image.LANCZOS)
    arr = np.array(resized, dtype=np.uint8)
    # Hard pixel-art alpha cutoff!
    a = arr[:, :, 3]
    arr[:, :, 3] = np.where(a >= 115, 255, 0)
    # Clean any darkened semi-transparent edge pixels
    return Image.fromarray(arr, "RGBA")


def fit_to_frame(sprite: Image.Image, fw: int, fh: int, target_h: int = None, anchor_x_ratio=0.5, bottom_y=None, scale_override=None, x_shift=0):
    """
    Place a trimmed sprite into an (fw, fh) frame with exact shared height scale
    and bottom-center anchoring so animations never wobble!
    """
    sp = trim_alpha(sprite)
    sw, sh = sp.size
    if sw == 0 or sh == 0:
        return Image.new("RGBA", (fw, fh), (0, 0, 0, 0))

    if scale_override is not None:
        scale = scale_override
    elif target_h is not None:
        scale = target_h / sh
    else:
        scale = min((fw - 4) / sw, (fh - 4) / sh)

    # Clamp so sprite never clips outside frame width/height
    if sw * scale > fw - 2:
        scale = (fw - 2) / sw
    if sh * scale > fh - 2:
        scale = (fh - 2) / sh

    nw = max(1, int(round(sw * scale)))
    nh = max(1, int(round(sh * scale)))
    sp_r = crisp_resize(sp, nw, nh)

    canvas = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
    # Compute horizontal center of mass near torso/head (ignore outstretched hammers/swords skewing center!)
    arr = np.array(sp_r)
    # Use upper-middle torso/head band (top 10%..55%) to find Kaela's true body centerline!
    y_a, y_b = int(nh * 0.08), max(int(nh * 0.55), 1)
    band = arr[y_a:y_b, :, 3] > 128
    xs = np.where(band)[1]
    body_cx = float(np.median(xs)) if len(xs) > 10 else nw / 2.0

    dx = int(round(fw * anchor_x_ratio - body_cx + x_shift))
    dx = max(0, min(fw - nw, dx))
    by = fh - 2 if bottom_y is None else bottom_y
    dy = by - nh
    dy = max(0, min(fh - nh, dy))

    canvas.alpha_composite(sp_r, (dx, dy))
    return canvas


def pack_frames(frames, path: Path):
    fw, fh = frames[0].size
    sheet = Image.new("RGBA", (fw * len(frames), fh), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        sheet.paste(f, (i * fw, 0))
    sheet.save(path, "PNG")
    return {"file": path.name, "frameWidth": fw, "frameHeight": fh, "frames": len(frames)}


def splice_standing_legs(upper_cell: Image.Image, ref_legs: Image.Image) -> Image.Image:
    """
    For standing poses in sheet_hub_actions that cropped cleanly at mid-thigh,
    seamlessly attach Kaela's matching lower legs & buckled boots from the reference sheet!
    """
    sp = trim_alpha(upper_cell)
    uw, uh = sp.size
    arr = np.array(sp)

    # Measure thigh span near the bottom 8% of the cropped pose
    bot_band = arr[int(uh * 0.90):, :, 3] > 128
    xs = np.where(bot_band)[1]
    if len(xs) < 10:
        return sp
    thigh_cx = float(np.mean(xs))
    thigh_span = float(np.percentile(xs, 95) - np.percentile(xs, 5))

    # Measure ref_legs top thigh span
    larr = np.array(ref_legs)
    top_band = larr[:max(6, int(ref_legs.height * 0.12)), :, 3] > 128
    lxs = np.where(top_band)[1]
    ref_cx = float(np.mean(lxs)) if len(lxs) > 4 else ref_legs.width / 2
    ref_span = float(np.percentile(lxs, 95) - np.percentile(lxs, 5)) if len(lxs) > 10 else ref_legs.width * 0.6

    scale = (thigh_span / max(10.0, ref_span)) * 1.03
    lw = max(1, int(round(ref_legs.width * scale)))
    lh = max(1, int(round(ref_legs.height * scale)))
    legs_r = crisp_resize(ref_legs, lw, lh)

    # Overlap smoothly by ~10px at the thigh so seam is invisible!
    overlap = max(4, int(round(lh * 0.10)))
    total_h = uh + lh - overlap
    total_w = max(uw, lw + 40)
    out = Image.new("RGBA", (total_w, total_h), (0, 0, 0, 0))

    ux = (total_w - uw) // 2
    lx = int(round(ux + thigh_cx - ref_cx * scale))
    # Draw legs FIRST, then upper body cleanly over top!
    out.alpha_composite(legs_r, (max(0, min(total_w - lw, lx)), uh - overlap))
    out.alpha_composite(sp, (ux, 0))
    return trim_alpha(out)


def build_backgrounds():
    meta = {}

    # 1. Workshop Hub HD Background (640x360)
    hub_raw = Image.open(RAW_FILES["hub_bg"]).convert("RGBA")
    hub_hd = hub_raw.resize((640, 360), Image.LANCZOS)
    hub_hd.save(OUT_DIR / "workshop_hub_bg.png", "PNG")
    meta["workshop_hub_bg"] = {"file": "workshop_hub_bg.png", "frameWidth": 640, "frameHeight": 360, "frames": 1}

    # Extract real pixel-art crimson Bed Quilt overlay from hub_hd so sleeping Kaela tucks UNDER it!
    # In hub_hd (640x360): bed crimson blanket sits around x=66..182, y=230..302
    quilt_crop = hub_hd.crop((68, 232, 184, 296))
    qarr = np.array(quilt_crop)
    # Keep crimson blanket & cream folded top sheet, make background pixels transparent
    r, g, b = qarr[:, :, 0].astype(int), qarr[:, :, 1].astype(int), qarr[:, :, 2].astype(int)
    is_quilt = ((r > g + 28) & (r > b + 20) & (r > 85)) | ((r > 175) & (g > 145) & (b > 110))
    # Mask top corners nicely
    yy, xx = np.mgrid[0:quilt_crop.height, 0:quilt_crop.width]
    in_ellipse = ((xx - 58) / 56.0) ** 2 + ((yy - 34) / 30.0) ** 2 <= 1.15
    qarr[:, :, 3] = np.where(is_quilt & in_ellipse, 255, 0)
    Image.fromarray(qarr, "RGBA").save(OUT_DIR / "bed_quilt.png", "PNG")
    meta["bed_quilt"] = {"file": "bed_quilt.png", "frameWidth": quilt_crop.width, "frameHeight": quilt_crop.height, "frames": 1}

    # 2. Forge Stage HD Background (640x360)
    forge_raw = Image.open(RAW_FILES["forge_bg"]).convert("RGBA")
    forge_hd = forge_raw.resize((640, 360), Image.LANCZOS)
    forge_hd.save(OUT_DIR / "forge_stage_bg.png", "PNG")
    meta["forge_stage_bg"] = {"file": "forge_stage_bg.png", "frameWidth": 640, "frameHeight": 360, "frames": 1}

    # Extract Foreground Anvil + Oak Stump (centered x=276..430, y=232..360) + Bright Flash Frame!
    # So Kaela's lower waist tucks cleanly BEHIND the real anvil while hammer & swords shine ON TOP!
    ax0, ay0, ax1, ay1 = 276, 232, 430, 360
    anvil_crop = forge_hd.crop((ax0, ay0, ax1, ay1))
    aarr = np.array(anvil_crop)
    ah, aw, _ = aarr.shape
    # Segment steel anvil + wooden stump cleanly against the warm cream/plank background
    # Using luminance/saturation + flood fill from top-left & top-right cream wall corners!
    r, g, b = aarr[:, :, 0].astype(int), aarr[:, :, 1].astype(int), aarr[:, :, 2].astype(int)
    # Cream wall / floor around the upper anvil sides is light warm beige (r>165, g>145, b>110)
    # While anvil is cool blue-grey steel (b >= g - 12 or dark outline) and stump is below y=48
    wall_cand = (r > 155) & (g > 130) & (b > 95) & ((r - b) > 15)
    # Flood fill wall from top row & upper side edges (y < 60)
    vis = np.zeros((ah, aw), dtype=bool)
    q = deque()
    for x in range(aw):
        if wall_cand[0, x]:
            vis[0, x] = True; q.append((0, x))
    for y in range(min(ah, 72)):
        if wall_cand[y, 0]:
            vis[y, 0] = True; q.append((y, 0))
        if wall_cand[y, aw - 1]:
            vis[y, aw - 1] = True; q.append((y, aw - 1))
    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < min(ah, 80) and 0 <= nx < aw and not vis[ny, nx] and wall_cand[ny, nx]:
                vis[ny, nx] = True
                q.append((ny, nx))
    # Also mask out wooden floor planks to the left/right of the oak stump (y >= 58, outside x=18..136)
    yy, xx = np.mgrid[0:ah, 0:aw]
    vis |= (yy >= 55) & ((xx < 16) | (xx > 138))
    aarr[:, :, 3] = np.where(vis, 0, 255)
    anvil_norm = Image.fromarray(aarr, "RGBA")

    # Bright gold-white hit-flash variant on Perfect clank!
    farr = aarr.copy().astype(np.float32)
    fg = farr[:, :, 3] > 0
    top_anvil = fg & (yy < 58)
    farr[top_anvil, 0] = np.clip(farr[top_anvil, 0] * 0.4 + 255 * 0.6, 0, 255)
    farr[top_anvil, 1] = np.clip(farr[top_anvil, 1] * 0.4 + 235 * 0.6, 0, 255)
    farr[top_anvil, 2] = np.clip(farr[top_anvil, 2] * 0.5 + 160 * 0.5, 0, 255)
    anvil_flash = Image.fromarray(farr.astype(np.uint8), "RGBA")

    meta["anvil_fg"] = pack_frames([anvil_norm, anvil_flash], OUT_DIR / "anvil_fg.png")
    return meta


def build_hub_sprites():
    meta = {}
    FW, FH = 128, 144  # Crisp HD Hub Kaela frames (displayed right on 640x360 workshop!)

    # Extract reference full-body standing pose & its clean lower legs + boots!
    ref_img = Image.open(RAW_FILES["ref"])
    rw, rh = ref_img.size
    ref_stand = trim_alpha(chroma_key_magenta(ref_img.crop((0, 0, int(rw * 0.34), rh))))
    # Lower legs + buckled boots start cleanly at upper thighs below shorts hem (68%)
    ref_legs = trim_alpha(ref_stand.crop((0, int(ref_stand.height * 0.68), ref_stand.width, ref_stand.height)))

    # 1. Walk Cycle (Use Row 2 of sheet_hub_walk_1797796361772.jpg — 4 super crisp, consistent frames!)
    walk_img = Image.open(RAW_FILES["hub_walk"])
    walk_cells = slice_grid(walk_img, cols=4, rows=2)
    # Row 2 (indices 4, 5, 6, 7) has 100% accurate red front glove + black back glove + crisp stride!
    walk_frames = [
        fit_to_frame(walk_cells[4], FW, FH, target_h=126, bottom_y=140),
        fit_to_frame(walk_cells[5], FW, FH, target_h=124, bottom_y=140),
        fit_to_frame(walk_cells[6], FW, FH, target_h=126, bottom_y=140),
        fit_to_frame(walk_cells[7], FW, FH, target_h=127, bottom_y=140),
    ]
    meta["kaela_hub_walk"] = pack_frames(walk_frames, OUT_DIR / "kaela_hub_walk.png")

    # 2. Hub Actions (Idle, Blink, Goggles Glint, Silent Laugh, Sit, Sleep, Stretch, Forge Prep)
    act_img = Image.open(RAW_FILES["hub_actions"])
    act_cells = slice_grid(act_img, cols=4, rows=2)

    # Splice matching legs & buckled boots onto the 6 standing poses (0,1,2,3,6,7)!
    p_idle = splice_standing_legs(act_cells[0], ref_legs)
    p_blink = splice_standing_legs(act_cells[1], ref_legs)
    p_glint = splice_standing_legs(act_cells[2], ref_legs)
    p_laugh = splice_standing_legs(act_cells[3], ref_legs)
    p_sit = trim_alpha(act_cells[4])
    p_sleep = trim_alpha(act_cells[5])
    p_stretch = splice_standing_legs(act_cells[6], ref_legs)
    p_prep = splice_standing_legs(act_cells[7], ref_legs)

    # Smooth 4-frame Idle breathing loop (idle -> slight 1px dip -> blink -> rise)
    idle_0 = fit_to_frame(p_idle, FW, FH, target_h=126, bottom_y=140)
    idle_1 = fit_to_frame(p_idle, FW, FH, target_h=125, bottom_y=140)
    idle_2 = fit_to_frame(p_blink, FW, FH, target_h=125, bottom_y=140)
    idle_3 = fit_to_frame(p_idle, FW, FH, target_h=126, bottom_y=140)
    meta["kaela_hub_idle"] = pack_frames([idle_0, idle_1, idle_2, idle_3], OUT_DIR / "kaela_hub_idle.png")

    # Hub Idle Quirks (6 frames: 0-1 Goggles Glint, 2-3 Hammer Bounce from ref_stand, 4-5 Silent Laugh!)
    q_glint0 = fit_to_frame(p_glint, FW, FH, target_h=127, bottom_y=140)
    q_glint1 = fit_to_frame(p_glint, FW, FH, target_h=126, bottom_y=140)
    q_ham0 = fit_to_frame(ref_stand, FW, FH, target_h=127, bottom_y=140)
    q_ham1 = fit_to_frame(ref_stand, FW, FH, target_h=125, bottom_y=140)
    q_laugh0 = fit_to_frame(p_laugh, FW, FH, target_h=126, bottom_y=140)
    q_laugh1 = fit_to_frame(p_laugh, FW, FH, target_h=124, bottom_y=140)
    meta["kaela_hub_idle_quirks"] = pack_frames(
        [q_glint0, q_glint1, q_ham0, q_ham1, q_laugh0, q_laugh1],
        OUT_DIR / "kaela_hub_idle_quirks.png",
    )

    # Hub Bed Sequence (6 frames: 0 Sit on edge, 1-2 Cozy Sleeping breathe, 3-4 Big Yawn Stretch, 5 Ready!)
    bed_0 = fit_to_frame(p_sit, FW, FH, target_h=102, bottom_y=136)
    bed_1 = fit_to_frame(p_sleep, FW, FH, target_h=62, bottom_y=124)
    bed_2 = fit_to_frame(p_sleep, FW, FH, target_h=61, bottom_y=125)
    bed_3 = fit_to_frame(p_stretch, FW, FH, target_h=130, bottom_y=140)
    bed_4 = fit_to_frame(p_stretch, FW, FH, target_h=133, bottom_y=140)
    bed_5 = fit_to_frame(p_glint, FW, FH, target_h=126, bottom_y=140)
    meta["kaela_hub_bed"] = pack_frames([bed_0, bed_1, bed_2, bed_3, bed_4, bed_5], OUT_DIR / "kaela_hub_bed.png")

    # Hub Forge Prep (4 frames: calm -> grip -> heft hammer on shoulder -> confident grin!)
    prep_0 = idle_0
    prep_1 = fit_to_frame(ref_stand, FW, FH, target_h=126, bottom_y=140)
    prep_2 = fit_to_frame(p_prep, FW, FH, target_h=128, bottom_y=140)
    prep_3 = fit_to_frame(p_prep, FW, FH, target_h=127, bottom_y=140)
    meta["kaela_hub_forge_prep"] = pack_frames([prep_0, prep_1, prep_2, prep_3], OUT_DIR / "kaela_hub_forge_prep.png")

    return meta


def build_forge_sprites():
    meta = {}
    FW, FH = 240, 196  # Huge, ultra-readable zoomed Forge Kaela frames on 640x360 stage!

    ham_cells = slice_grid(Image.open(RAW_FILES["forge_hammer"]), cols=4, rows=2)
    mov_cells = slice_grid(Image.open(RAW_FILES["forge_moves"]), cols=4, rows=2)
    qch_cells = slice_grid(Image.open(RAW_FILES["forge_quench_end"]), cols=4, rows=2)

    # Consistent character scale across ALL zoomed Forge frames!
    BASE_H = 178

    # 1. Forge Idle (4 frames BPM bob: Idle1 -> subtle dip -> Idle2 blink -> rise)
    f_idle = [
        fit_to_frame(ham_cells[0], FW, FH, target_h=BASE_H, bottom_y=FH),
        fit_to_frame(ham_cells[0], FW, FH, target_h=BASE_H - 3, bottom_y=FH),
        fit_to_frame(ham_cells[1], FW, FH, target_h=BASE_H - 4, bottom_y=FH),
        fit_to_frame(ham_cells[0], FW, FH, target_h=BASE_H - 1, bottom_y=FH),
    ]
    meta["kaela_forge_idle"] = pack_frames(f_idle, OUT_DIR / "kaela_forge_idle.png")

    # 2. Forge Intro (4 frames: calm -> goggles adjust sparkle -> ready grin!)
    f_intro = [
        fit_to_frame(ham_cells[0], FW, FH, target_h=BASE_H - 4, bottom_y=FH),
        fit_to_frame(ham_cells[2], FW, FH, target_h=BASE_H, bottom_y=FH),
        fit_to_frame(ham_cells[2], FW, FH, target_h=BASE_H + 2, bottom_y=FH),
        fit_to_frame(ham_cells[0], FW, FH, target_h=BASE_H, bottom_y=FH),
    ]
    meta["kaela_forge_intro"] = pack_frames(f_intro, OUT_DIR / "kaela_forge_intro.png")

    # 3. Hammering (6 super-crisp Melatonin frames!):
    # 0: Wind-Up Mid | 1: PEAK TELEGRAPH (star gleam!) | 2: DOWNSWING SMEAR ARC!
    # 3: IMPACT CLANK SQUASH! | 4: Recovery | 5: Miss Bonk >_<
    f_hammer = [
        fit_to_frame(ham_cells[3], FW, FH, target_h=BASE_H + 2, bottom_y=FH),
        fit_to_frame(ham_cells[4], FW, FH, target_h=BASE_H + 8, bottom_y=FH),  # Peak hammer tall!
        fit_to_frame(ham_cells[5], FW, FH, target_h=BASE_H + 6, bottom_y=FH),  # Smear arc!
        fit_to_frame(ham_cells[6], FW, FH, target_h=BASE_H - 6, bottom_y=FH),  # Dynamic squash impact!
        fit_to_frame(ham_cells[0], FW, FH, target_h=BASE_H - 2, bottom_y=FH),  # Recovery
        fit_to_frame(ham_cells[7], FW, FH, target_h=BASE_H, bottom_y=FH),      # Miss >_< bonk!
    ]
    meta["kaela_forge_hammer"] = pack_frames(f_hammer, OUT_DIR / "kaela_forge_hammer.png")

    # 4. Sword Burning (4 frames: 0 Insert glowing red, 1 Hold pulse, 2 WHITE-HOT DING sparkle!, 3 Singed Soot Miss!)
    f_burn = [
        fit_to_frame(mov_cells[0], FW, FH, target_h=BASE_H, bottom_y=FH, x_shift=-10),
        fit_to_frame(mov_cells[0], FW, FH, target_h=BASE_H - 2, bottom_y=FH, x_shift=-12),
        fit_to_frame(mov_cells[1], FW, FH, target_h=BASE_H + 2, bottom_y=FH, x_shift=-10),
        fit_to_frame(mov_cells[2], FW, FH, target_h=BASE_H, bottom_y=FH, x_shift=-4),
    ]
    meta["kaela_forge_burn"] = pack_frames(f_burn, OUT_DIR / "kaela_forge_burn.png")

    # 5. Bellows Pumping (4 frames: 0 Lift high telegraph, 1 Pump down fierce!, 2 Full squeeze dip, 3 Miss wince)
    # Mirror horizontally so her pumping red-gloved arm reaches LEFT directly toward the furnace bellows!
    bel_lift = mov_cells[3].transpose(Image.FLIP_LEFT_RIGHT)
    bel_pump = mov_cells[4].transpose(Image.FLIP_LEFT_RIGHT)
    f_bellows = [
        fit_to_frame(bel_lift, FW, FH, target_h=BASE_H + 8, bottom_y=FH, x_shift=-12),
        fit_to_frame(bel_pump, FW, FH, target_h=BASE_H - 2, bottom_y=FH, x_shift=-14),
        fit_to_frame(bel_pump, FW, FH, target_h=BASE_H - 6, bottom_y=FH, x_shift=-14),
        fit_to_frame(ham_cells[7], FW, FH, target_h=BASE_H, bottom_y=FH, x_shift=-6),
    ]
    meta["kaela_forge_bellows"] = pack_frames(f_bellows, OUT_DIR / "kaela_forge_bellows.png")

    # 6. Tongs Blade Flip (4 frames: 0 Cue Dip, 1 Mid-Air Spin Cyan Glint!, 2 Catch Slam Sparkle!, 3 Fumble Miss)
    f_flip = [
        fit_to_frame(mov_cells[5], FW, FH, target_h=BASE_H - 2, bottom_y=FH),
        fit_to_frame(mov_cells[6], FW, FH, target_h=BASE_H + 2, bottom_y=FH),
        fit_to_frame(mov_cells[7], FW, FH, target_h=BASE_H, bottom_y=FH),
        fit_to_frame(ham_cells[7], FW, FH, target_h=BASE_H, bottom_y=FH),
    ]
    meta["kaela_forge_flip"] = pack_frames(f_flip, OUT_DIR / "kaela_forge_flip.png")

    # 7. Sword Cooling / Water Quench (4 frames: 0 Hover Vertical over barrel, 1 Plunge Strike, 2 Happy Steam Smile + Tempered Blade, 3 Wet Splash Miss!)
    f_quench = [
        fit_to_frame(qch_cells[0], FW, FH, target_h=BASE_H + 2, bottom_y=FH, x_shift=16),
        fit_to_frame(qch_cells[0], FW, FH, target_h=BASE_H - 4, bottom_y=FH + 10, x_shift=22),  # Plunges blade deep into water barrel!
        fit_to_frame(qch_cells[2], FW, FH, target_h=BASE_H, bottom_y=FH, x_shift=14),          # Happy ^_^ tempered sword!
        fit_to_frame(qch_cells[3], FW, FH, target_h=BASE_H, bottom_y=FH, x_shift=10),          # Wet deadpan miss!
    ]
    meta["kaela_forge_quench"] = pack_frames(f_quench, OUT_DIR / "kaela_forge_quench.png")

    # 8. End Gameplay Results (6 frames: 0-1 S-Rank Masterwork, 2-3 Clear Cool Smirk, 4-5 Fail 'Get Some Help'!)
    f_res = [
        fit_to_frame(qch_cells[4], FW, FH, target_h=BASE_H, bottom_y=FH),
        fit_to_frame(qch_cells[4], FW, FH, target_h=BASE_H + 3, bottom_y=FH),
        fit_to_frame(qch_cells[5], FW, FH, target_h=BASE_H, bottom_y=FH),
        fit_to_frame(qch_cells[5], FW, FH, target_h=BASE_H - 2, bottom_y=FH),
        fit_to_frame(qch_cells[6], FW, FH, target_h=BASE_H, bottom_y=FH),
        fit_to_frame(qch_cells[6], FW, FH, target_h=BASE_H - 2, bottom_y=FH),
    ]
    meta["kaela_forge_results"] = pack_frames(f_res, OUT_DIR / "kaela_forge_results.png")

    # 9. Upgraded Cute Pemaloe Penguin Plushie (4 frames: idle, squish, happy hop, bounce!)
    pem_raw = trim_alpha(qch_cells[7])
    PFW, PFH = 44, 48
    pem_frames = [
        fit_to_frame(pem_raw, PFW, PFH, target_h=38, bottom_y=46),
        fit_to_frame(pem_raw, PFW, PFH, target_h=36, bottom_y=46),
        fit_to_frame(pem_raw, PFW, PFH, target_h=39, bottom_y=40),  # Happy hop!
        fit_to_frame(pem_raw, PFW, PFH, target_h=37, bottom_y=44),
    ]
    meta["pemaloe"] = pack_frames(pem_frames, OUT_DIR / "pemaloe.png")

    return meta


def generate_hd_swords_sheet():
    """
    Native HD 96x48 pixel swords (4 swords x 5 heat/shaping states) with fine 1px outlines
    and smooth metallic/molten shading matching the exact pixel density of the HD workshop!
    """
    from pixel_lib import PixelCanvas
    fw, fh = 96, 48
    sheet = PixelCanvas(fw * 5, fh * 4)

    for sid in range(4):
        for st in range(5):
            c = PixelCanvas(fw, fh)
            if st == 0:
                hi, mid, sh, dk = (176, 186, 206, 255), (118, 128, 150, 255), (72, 78, 98, 255), (42, 46, 62, 255)
            elif st == 1:
                hi, mid, sh, dk = (255, 148, 62, 255), (226, 62, 46, 255), (146, 26, 36, 255), (78, 16, 28, 255)
            elif st == 2:
                hi, mid, sh, dk = (255, 228, 112, 255), (255, 134, 42, 255), (206, 54, 42, 255), (112, 24, 30, 255)
            elif st == 3:
                hi, mid, sh, dk = (255, 254, 232, 255), (255, 224, 98, 255), (255, 142, 44, 255), (192, 62, 34, 255)
            else:
                if sid == 0:  # Iron Shortsword
                    hi, mid, sh, dk = (242, 248, 255, 255), (186, 198, 218, 255), (118, 132, 156, 255), (68, 76, 98, 255)
                elif sid == 1:  # Crimson Katana
                    hi, mid, sh, dk = (255, 244, 246, 255), (242, 194, 202, 255), (206, 46, 72, 255), (122, 20, 42, 255)
                elif sid == 2:  # Obsidian Greatsword
                    hi, mid, sh, dk = (210, 178, 250, 255), (128, 88, 186, 255), (72, 46, 118, 255), (38, 24, 68, 255)
                else:  # Kovalskia Starlight Masterwork
                    hi, mid, sh, dk = (255, 252, 224, 255), (255, 214, 92, 255), (218, 144, 38, 255), (132, 78, 22, 255)

            if st <= 1:
                # Detailed beveled metal ingot bar
                c.poly([(20, 30), (76, 30), (70, 18), (26, 18)], mid)
                c.poly([(26, 18), (70, 18), (66, 21), (30, 21)], hi)
                c.poly([(20, 30), (76, 30), (72, 27), (24, 27)], sh)
                c.hline(26, 18, 44, hi)
                if sid == 2 and st == 0:
                    c.circle(42, 24, 2, (168, 128, 224, 255))
                    c.circle(56, 24, 2, (168, 128, 224, 255))
                elif sid == 3 and st == 0:
                    c.circle(40, 24, 2, (255, 222, 114, 255))
                    c.circle(50, 23, 2, (132, 232, 255, 255))
                    c.circle(60, 24, 2, (255, 222, 114, 255))
            elif st == 2:
                # Half-drawn glowing blade blank with forged tang
                c.rect(12, 22, 16, 5, (72, 78, 98, 255))
                c.hline(12, 22, 16, (130, 142, 164, 255))
                c.poly([(28, 19), (74, 20), (86, 24), (74, 28), (28, 29)], mid)
                c.poly([(29, 20), (74, 21), (84, 24), (74, 24), (29, 24)], hi)
                c.hline(29, 28, 45, sh)
            else:
                # Full ornate HD swords!
                hilt_c = (130, 78, 48, 255) if sid == 0 else ((188, 36, 58, 255) if sid == 1 else ((52, 46, 68, 255) if sid == 2 else (196, 38, 60, 255)))
                hilt_hi = (176, 116, 74, 255) if sid == 0 else ((242, 82, 102, 255) if sid == 1 else ((92, 84, 116, 255) if sid == 2 else (252, 92, 108, 255)))
                guard_c = (228, 168, 52, 255) if sid != 2 else (188, 138, 46, 255)
                guard_hi = (255, 226, 128, 255)

                if sid == 0:  # Iron Shortsword
                    c.rect(10, 22, 16, 5, hilt_c); c.hline(10, 22, 16, hilt_hi)
                    c.circle(9, 24, 3.5, guard_c); c.circle(8, 23, 1.8, guard_hi)
                    c.rect(26, 14, 5, 21, guard_c); c.vline(27, 15, 19, guard_hi)
                    c.poly([(31, 19), (74, 19), (86, 24), (74, 29), (31, 29)], mid)
                    c.poly([(31, 19), (74, 19), (85, 24), (74, 24), (31, 24)], hi)
                    c.hline(32, 24, 42, dk)  # fuller groove
                    c.hline(31, 28, 43, sh)
                elif sid == 1:  # Crimson Katana (sleek curved!)
                    c.rect(8, 23, 20, 5, hilt_c); c.hline(8, 23, 20, hilt_hi)
                    for wx in (11, 16, 21, 25):
                        c.line(wx, 23, wx + 2, 27, guard_hi)
                    c.rect(28, 17, 4, 16, guard_c); c.vline(29, 18, 14, guard_hi)
                    c.poly([(32, 21), (62, 19), (88, 14), (86, 20), (62, 26), (32, 27)], mid)
                    c.line(32, 21, 86, 15, hi, thickness=2)
                    c.line(33, 26, 84, 20, sh, thickness=2)
                elif sid == 2:  # Obsidian Greatsword
                    c.rect(6, 21, 18, 6, hilt_c); c.hline(6, 21, 18, hilt_hi)
                    c.circle(5, 24, 3.5, guard_c)
                    c.poly([(24, 11), (31, 15), (31, 33), (24, 37), (26, 24)], guard_c)
                    c.vline(27, 14, 20, guard_hi)
                    c.poly([(31, 15), (75, 15), (90, 24), (75, 33), (31, 33)], mid)
                    c.poly([(31, 16), (74, 16), (88, 24), (74, 24), (31, 24)], hi)
                    c.hline(33, 24, 42, (255, 222, 114, 255) if st == 4 else (255, 252, 224, 255))
                    c.hline(31, 32, 44, dk)
                else:  # Kovalskia Starlight Masterwork (ornate winged guard + cyan fuller!)
                    c.rect(8, 22, 16, 5, hilt_c); c.hline(8, 22, 16, hilt_hi)
                    c.circle(7, 24, 4, guard_hi); c.circle(7, 24, 2, (252, 92, 108, 255))
                    c.poly([(22, 10), (32, 16), (32, 32), (22, 38), (27, 24)], guard_c)
                    c.poly([(24, 13), (31, 17), (31, 31), (24, 35), (27, 24)], guard_hi)
                    c.circle(28, 24, 2.5, (132, 232, 255, 255))
                    c.poly([(32, 17), (76, 17), (90, 24), (76, 31), (32, 31)], mid)
                    c.poly([(32, 18), (75, 18), (88, 24), (75, 24), (32, 24)], hi)
                    c.hline(34, 24, 42, (132, 232, 255, 255) if st == 4 else (255, 254, 232, 255))
                    c.hline(32, 30, 44, sh)

            if st == 4:
                for sx, sy in [(48, 12), (78, 34)]:
                    c.line(sx - 3, sy, sx + 3, sy, (255, 252, 214, 255))
                    c.line(sx, sy - 3, sx, sy + 3, (255, 252, 214, 255))
                    c.p(sx, sy, (255, 255, 255, 255))
            c.add_sel_outline("INK")
            sheet.blit(c, st * fw, sid * fh)

    sheet.img.save(OUT_DIR / "swords_sheet.png", "PNG")
    return {"file": "swords_sheet.png", "frameWidth": fw, "frameHeight": fh, "cols": 5, "rows": 4, "frames": 20}


def upscale_clean_props():
    """Generate HD native swords + cleanly scaled animated pixel FX props for 640x360."""
    meta = {}
    meta["swords_sheet"] = generate_hd_swords_sheet()
    specs = [
        ("furnace_fire", 64, 48, 12, 1, 2),
        ("quench_fx", 64, 64, 8, 1, 2),
        ("zzz_fx", 24, 24, 4, 1, 2),
        ("vfx_sheet", 32, 32, 8, 1, 2),
    ]
    for name, fw, fh, cols, rows, sc in specs:
        src = Image.open(OLD_SPRITES / f"{name}.png").convert("RGBA")
        up = src.resize((src.width * sc, src.height * sc), Image.NEAREST)
        up.save(OUT_DIR / f"{name}.png", "PNG")
        entry = {"file": f"{name}.png", "frameWidth": fw * sc, "frameHeight": fh * sc, "frames": cols * rows}
        if rows > 1:
            entry["cols"] = cols
            entry["rows"] = rows
        meta[name] = entry
    return meta


def build_manifest(raw_meta):
    animations = [
        {"id": "hub_idle", "label": "Hub: Idle Breathing (Redebut)", "sheet": "kaela_hub_idle", "start": 0, "end": 3, "fps": 5, "loop": True, "category": "Hub Kaela (2025 Redebut)"},
        {"id": "hub_quirk_glint", "label": "Hub: Goggles Glint", "sheet": "kaela_hub_idle_quirks", "start": 0, "end": 1, "fps": 4, "loop": True, "category": "Hub Kaela (2025 Redebut)"},
        {"id": "hub_quirk_hammer", "label": "Hub: Hammer Shoulder Rest", "sheet": "kaela_hub_idle_quirks", "start": 2, "end": 3, "fps": 4, "loop": True, "category": "Hub Kaela (2025 Redebut)"},
        {"id": "hub_quirk_laugh", "label": "Hub: Silent Laugh", "sheet": "kaela_hub_idle_quirks", "start": 4, "end": 5, "fps": 6, "loop": True, "category": "Hub Kaela (2025 Redebut)"},
        {"id": "hub_walk", "label": "Hub: Walk Cycle", "sheet": "kaela_hub_walk", "start": 0, "end": 3, "fps": 8, "loop": True, "category": "Hub Kaela (2025 Redebut)"},
        {"id": "hub_bed_sleep", "label": "Hub: Bed Sit / Sleep / Stretch", "sheet": "kaela_hub_bed", "start": 0, "end": 5, "fps": 3, "loop": True, "category": "Hub Kaela (2025 Redebut)"},
        {"id": "hub_forge_prep", "label": "Hub: Start Forging Prep", "sheet": "kaela_hub_forge_prep", "start": 0, "end": 3, "fps": 5, "loop": True, "category": "Hub Kaela (2025 Redebut)"},

        {"id": "forge_idle", "label": "Forge: BPM Idle Bob", "sheet": "kaela_forge_idle", "start": 0, "end": 3, "fps": 6, "loop": True, "category": "Forge Stage (2025 Redebut)"},
        {"id": "forge_intro", "label": "Forge: Start Stage Intro", "sheet": "kaela_forge_intro", "start": 0, "end": 3, "fps": 5, "loop": True, "category": "Forge Stage (2025 Redebut)"},
        {"id": "forge_hammer", "label": "Forge: Hammer Swing & Clank", "sheet": "kaela_forge_hammer", "start": 0, "end": 4, "fps": 7, "loop": True, "category": "Forge Moves"},
        {"id": "forge_hammer_miss", "label": "Forge: Hammer Miss Bonk", "sheet": "kaela_forge_hammer", "start": 5, "end": 5, "fps": 4, "loop": True, "category": "Forge Moves"},
        {"id": "forge_burn", "label": "Forge: Sword Burning (Heat)", "sheet": "kaela_forge_burn", "start": 0, "end": 2, "fps": 5, "loop": True, "category": "Forge Moves"},
        {"id": "forge_burn_miss", "label": "Forge: Burn Soot Miss", "sheet": "kaela_forge_burn", "start": 3, "end": 3, "fps": 4, "loop": True, "category": "Forge Moves"},
        {"id": "forge_bellows", "label": "Forge: Bellows Pump", "sheet": "kaela_forge_bellows", "start": 0, "end": 2, "fps": 6, "loop": True, "category": "Forge Moves"},
        {"id": "forge_flip", "label": "Forge: Tongs Blade Flip", "sheet": "kaela_forge_flip", "start": 0, "end": 2, "fps": 6, "loop": True, "category": "Forge Moves"},
        {"id": "forge_quench", "label": "Forge: Sword Cooling (Quench)", "sheet": "kaela_forge_quench", "start": 0, "end": 2, "fps": 5, "loop": True, "category": "Forge Moves"},
        {"id": "forge_quench_miss", "label": "Forge: Quench Wet Splash Miss", "sheet": "kaela_forge_quench", "start": 3, "end": 3, "fps": 4, "loop": True, "category": "Forge Moves"},

        {"id": "res_s", "label": "Result: S-Rank Masterwork", "sheet": "kaela_forge_results", "start": 0, "end": 1, "fps": 4, "loop": True, "category": "Endings"},
        {"id": "res_clear", "label": "Result: Clear Cool Smirk", "sheet": "kaela_forge_results", "start": 2, "end": 3, "fps": 4, "loop": True, "category": "Endings"},
        {"id": "res_fail", "label": "Result: Fail 'Get Some Help'", "sheet": "kaela_forge_results", "start": 4, "end": 5, "fps": 4, "loop": True, "category": "Endings"},

        {"id": "prop_pemaloe", "label": "Prop: Pemaloe Penguin Plushie", "sheet": "pemaloe", "start": 0, "end": 3, "fps": 6, "loop": True, "category": "Workshop Props"},
        {"id": "prop_fire", "label": "Prop: Furnace Roaring Fire", "sheet": "furnace_fire", "start": 8, "end": 11, "fps": 10, "loop": True, "category": "Workshop Props"},
        {"id": "prop_quench_fx", "label": "Prop: Quench Splash & Steam", "sheet": "quench_fx", "start": 0, "end": 7, "fps": 10, "loop": True, "category": "Workshop Props"},
    ]
    return {"sheets": raw_meta, "animations": animations}


def make_previews():
    # 1. Hub Composite Preview (640x360 -> 1280x720 nearest)
    hub = Image.open(OUT_DIR / "workshop_hub_bg.png").convert("RGBA")
    pem = Image.open(OUT_DIR / "pemaloe.png").convert("RGBA").crop((0, 0, 44, 48))
    hub.alpha_composite(pem, (224, 210))
    khub = Image.open(OUT_DIR / "kaela_hub_idle.png").convert("RGBA").crop((0, 0, 128, 144))
    hub.alpha_composite(khub, (268, 168))
    sw = Image.open(OUT_DIR / "swords_sheet.png").convert("RGBA").crop((4 * 96, 3 * 48, 5 * 96, 4 * 48))
    hub.alpha_composite(sw.resize((72, 36), Image.NEAREST), (264, 130))
    hub.resize((1280, 720), Image.NEAREST).save(PREV_DIR / "preview_hub_hd.png")

    # 2. Forge Stage Composite Preview (Hammer Impact + Anvil FG + Sword!)
    forge = Image.open(OUT_DIR / "forge_stage_bg.png").convert("RGBA")
    # Kaela behind anvil waist!
    kh = Image.open(OUT_DIR / "kaela_forge_hammer.png").convert("RGBA").crop((3 * 240, 0, 4 * 240, 196))
    forge.alpha_composite(kh, (232, 74))
    anvil = Image.open(OUT_DIR / "anvil_fg.png").convert("RGBA").crop((0, 0, 154, 128))
    forge.alpha_composite(anvil, (276, 232))
    sw_hot = Image.open(OUT_DIR / "swords_sheet.png").convert("RGBA").crop((3 * 96, 0, 4 * 96, 48))
    forge.alpha_composite(sw_hot, (310, 214))
    forge.resize((1280, 720), Image.NEAREST).save(PREV_DIR / "preview_forge_hd.png")

    # 3. Forge Burn + Quench + S-Rank side-by-side quality check
    grid = Image.new("RGBA", (240 * 4, 196 * 2), (24, 18, 32, 255))
    samples = [
        ("kaela_forge_hammer.png", 1),
        ("kaela_forge_hammer.png", 2),
        ("kaela_forge_hammer.png", 3),
        ("kaela_forge_hammer.png", 5),
        ("kaela_forge_burn.png", 2),
        ("kaela_forge_bellows.png", 1),
        ("kaela_forge_flip.png", 1),
        ("kaela_forge_results.png", 0),
    ]
    for i, (fn, idx) in enumerate(samples):
        im = Image.open(OUT_DIR / fn).convert("RGBA").crop((idx * 240, 0, (idx + 1) * 240, 196))
        grid.alpha_composite(im, ((i % 4) * 240, (i // 4) * 196))
    grid.save(PREV_DIR / "preview_forge_sprites_hd.png")

    # 4. Hub sprites check (Walk 0,2, Idle, Glint, Laugh, Sleep, Stretch, Prep)
    hgrid = Image.new("RGBA", (128 * 4, 144 * 2), (24, 18, 32, 255))
    hsamples = [
        ("kaela_hub_walk.png", 0),
        ("kaela_hub_walk.png", 3),
        ("kaela_hub_idle.png", 0),
        ("kaela_hub_idle_quirks.png", 0),
        ("kaela_hub_idle_quirks.png", 4),
        ("kaela_hub_bed.png", 1),
        ("kaela_hub_bed.png", 3),
        ("kaela_hub_forge_prep.png", 2),
    ]
    for i, (fn, idx) in enumerate(hsamples):
        im = Image.open(OUT_DIR / fn).convert("RGBA").crop((idx * 128, 0, (idx + 1) * 128, 144))
        hgrid.alpha_composite(im, ((i % 4) * 128, (i // 4) * 144))
    hgrid.save(PREV_DIR / "preview_hub_sprites_hd.png")


def main():
    meta = {}
    meta.update(build_backgrounds())
    meta.update(build_hub_sprites())
    meta.update(build_forge_sprites())
    meta.update(upscale_clean_props())

    manifest = build_manifest(meta)
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    total = sum(v["frames"] for v in meta.values())
    print(f"Built {len(meta)} HD pixel art assets ({total} frames) -> {OUT_DIR}")
    make_previews()
    print("Generated HD visual inspection previews!")


if __name__ == "__main__":
    main()

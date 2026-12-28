"""
Master Native V3 Retro Pure 16-Bit Pixel Art Generator (320x180 exact 4x scale to 1280x720)!
Generates ALL 100% unified native 320x180 V3 sheets into assets/sprites_v3/ + manifest.json:
  - Workshop Hub Daytime & Nighttime + Front Door + Capstock + Bed + Galon-chan + Pemaloe
  - Zoomed Forge Stage (NO duplicate baked swords, handle on RIGHT matching tongs hand, tongs gripping sword on anvil, bellows hand synced!)
  - 2D Minecraft-Style Cave Mining (16x16 blocks, 64x64 V3 Kaela Coat-ON w/ Heavy Overhead Pickaxe Power-Charge!)
Also renders multi-panel visual QA inspection sheets into assets/previews_v3/ to verify EVERY move's visual alignment!
"""
import json
from pathlib import Path
from PIL import Image

from pixel_v3_kaela import generate_all_v4_characters
from pixel_v3_world import generate_all_v3_world

ROOT = Path(r"C:\Users\MyBook Z Series\.gemini\antigravity\scratch\kaela-forge-rhythm")
OUT_DIR = ROOT / "assets" / "sprites_v3"
PREV_DIR = ROOT / "assets" / "previews_v3"
OUT_DIR.mkdir(parents=True, exist_ok=True)
PREV_DIR.mkdir(parents=True, exist_ok=True)


def build_manifest(meta):
    animations = [
        # Hub Kaela (Coat OFF — Default)
        {"id": "hub_idle_nocoat",   "label": "Hub (No Coat): Idle Breathing",      "sheet": "kaela_hub_idle_nocoat",   "start": 0, "end": 5, "fps": 6,  "loop": True, "category": "Hub Kaela (No Coat)"},
        {"id": "hub_walk_nocoat",   "label": "Hub (No Coat): 8f Walk Cycle",       "sheet": "kaela_hub_walk_nocoat",   "start": 0, "end": 7, "fps": 10, "loop": True, "category": "Hub Kaela (No Coat)"},
        {"id": "hub_quirks_nocoat", "label": "Hub (No Coat): Idle Emotes",         "sheet": "kaela_hub_quirks_nocoat", "start": 0, "end": 5, "fps": 5,  "loop": True, "category": "Hub Kaela (No Coat)"},
        {"id": "hub_prep_nocoat",   "label": "Hub (No Coat): Forge Prep",          "sheet": "kaela_hub_prep_nocoat",   "start": 0, "end": 3, "fps": 6,  "loop": True, "category": "Hub Kaela (No Coat)"},
        {"id": "hub_bed",           "label": "Hub: Bed Sleep & Wake (No Coat)",    "sheet": "kaela_hub_bed",           "start": 0, "end": 7, "fps": 4,  "loop": True, "category": "Hub Kaela (No Coat)"},

        # Hub Kaela (Coat ON — Required Outdoors!)
        {"id": "hub_idle_coat",     "label": "Hub (Coat ON): Idle Breathing",      "sheet": "kaela_hub_idle_coat",     "start": 0, "end": 5, "fps": 6,  "loop": True, "category": "Hub Kaela (Coat ON)"},
        {"id": "hub_walk_coat",     "label": "Hub (Coat ON): 8f Walk Cycle",       "sheet": "kaela_hub_walk_coat",     "start": 0, "end": 7, "fps": 10, "loop": True, "category": "Hub Kaela (Coat ON)"},
        {"id": "hub_quirks_coat",   "label": "Hub (Coat ON): Idle Emotes",         "sheet": "kaela_hub_quirks_coat",   "start": 0, "end": 5, "fps": 5,  "loop": True, "category": "Hub Kaela (Coat ON)"},
        {"id": "hub_coat_swap",     "label": "Hub: Capstock Coat On/Off",          "sheet": "kaela_hub_coat_swap",     "start": 0, "end": 3, "fps": 6,  "loop": True, "category": "Hub Kaela (Coat ON)"},

        # Cave Mining Kaela (Coat ON — Native 64x64 V3 Retro!)
        {"id": "mine_walk",         "label": "Mining: Walk Right w/ Pickaxe",      "sheet": "kaela_mine_walk",         "start": 0, "end": 7, "fps": 10, "loop": True, "category": "Cave Mining (Daytime)"},
        {"id": "mine_swing",        "label": "Mining: Pickaxe Multi-Hit Swing",    "sheet": "kaela_mine_swing",        "start": 0, "end": 6, "fps": 8,  "loop": True, "category": "Cave Mining (Daytime)"},
        {"id": "mine_charge",       "label": "Mining: Heavy Pickaxe Power-Charge", "sheet": "kaela_mine_charge",       "start": 0, "end": 4, "fps": 6,  "loop": True, "category": "Cave Mining (Daytime)"},
        {"id": "mine_torch",        "label": "Mining: Place Torch in Dark",        "sheet": "kaela_mine_torch",        "start": 0, "end": 4, "fps": 6,  "loop": True, "category": "Cave Mining (Daytime)"},
        {"id": "mine_find",         "label": "Mining: Rare Ore Discovery",         "sheet": "kaela_mine_find",         "start": 0, "end": 3, "fps": 5,  "loop": True, "category": "Cave Mining (Daytime)"},
        {"id": "mine_results",      "label": "Mining: S / Clear / Fail Endings",   "sheet": "kaela_mine_results",      "start": 0, "end": 5, "fps": 4,  "loop": True, "category": "Cave Mining (Daytime)"},

        # Zoomed Forge Kaela (No Coat)
        {"id": "forge_idle_nc",     "label": "Forge (No Coat): BPM Idle",          "sheet": "kaela_forge_idle_nocoat",    "start": 0, "end": 3, "fps": 6, "loop": True, "category": "Forge Stage (No Coat)"},
        {"id": "forge_intro_nc",    "label": "Forge (No Coat): Intro Glint",       "sheet": "kaela_forge_intro_nocoat",   "start": 0, "end": 3, "fps": 6, "loop": True, "category": "Forge Stage (No Coat)"},
        {"id": "forge_hammer_nc",   "label": "Forge (No Coat): Hammer Swing",      "sheet": "kaela_forge_hammer_nocoat",  "start": 0, "end": 6, "fps": 8, "loop": True, "category": "Forge Stage (No Coat)"},
        {"id": "forge_burn_nc",     "label": "Forge (No Coat): Sword Burning",     "sheet": "kaela_forge_burn_nocoat",    "start": 0, "end": 4, "fps": 5, "loop": True, "category": "Forge Stage (No Coat)"},
        {"id": "forge_bellows_nc",  "label": "Forge (No Coat): Bellows Pump",      "sheet": "kaela_forge_bellows_nocoat", "start": 0, "end": 3, "fps": 6, "loop": True, "category": "Forge Stage (No Coat)"},
        {"id": "forge_flip_nc",     "label": "Forge (No Coat): Tongs Flip",        "sheet": "kaela_forge_flip_nocoat",    "start": 0, "end": 4, "fps": 7, "loop": True, "category": "Forge Stage (No Coat)"},
        {"id": "forge_quench_nc",   "label": "Forge (No Coat): Water Quench",      "sheet": "kaela_forge_quench_nocoat",  "start": 0, "end": 4, "fps": 6, "loop": True, "category": "Forge Stage (No Coat)"},
        {"id": "forge_res_nc",      "label": "Forge (No Coat): S / Clear / Fail",  "sheet": "kaela_forge_results_nocoat", "start": 0, "end": 5, "fps": 4, "loop": True, "category": "Forge Stage (No Coat)"},

        # Zoomed Forge Kaela (Coat ON)
        {"id": "forge_idle_c",      "label": "Forge (Coat ON): BPM Idle",          "sheet": "kaela_forge_idle_coat",      "start": 0, "end": 3, "fps": 6, "loop": True, "category": "Forge Stage (Coat ON)"},
        {"id": "forge_hammer_c",    "label": "Forge (Coat ON): Hammer Swing",      "sheet": "kaela_forge_hammer_coat",    "start": 0, "end": 6, "fps": 8, "loop": True, "category": "Forge Stage (Coat ON)"},
        {"id": "forge_burn_c",      "label": "Forge (Coat ON): Sword Burning",     "sheet": "kaela_forge_burn_coat",      "start": 0, "end": 4, "fps": 5, "loop": True, "category": "Forge Stage (Coat ON)"},
        {"id": "forge_quench_c",    "label": "Forge (Coat ON): Water Quench",      "sheet": "kaela_forge_quench_coat",    "start": 0, "end": 4, "fps": 6, "loop": True, "category": "Forge Stage (Coat ON)"},
        {"id": "forge_res_c",       "label": "Forge (Coat ON): S / Clear / Fail",  "sheet": "kaela_forge_results_coat",   "start": 0, "end": 5, "fps": 4, "loop": True, "category": "Forge Stage (Coat ON)"},

        # Mascots, Doors & Cave Props
        {"id": "galon_nc",          "label": "Galon-chan (No Coat): All Moods",    "sheet": "galon_nocoat",   "start": 0, "end": 6, "fps": 4,  "loop": True, "category": "Mascots & Props"},
        {"id": "galon_c",           "label": "Galon-chan (Mini Coat): All Moods",  "sheet": "galon_coat",     "start": 0, "end": 6, "fps": 4,  "loop": True, "category": "Mascots & Props"},
        {"id": "pemaloe",           "label": "Pemaloe Penguin Plushie",            "sheet": "pemaloe",        "start": 0, "end": 3, "fps": 6,  "loop": True, "category": "Mascots & Props"},
        {"id": "capstock",          "label": "Capstock (Coat Stand On/Off)",       "sheet": "capstock",       "start": 0, "end": 1, "fps": 2,  "loop": True, "category": "Mascots & Props"},
        {"id": "workshop_door",     "label": "Front Door (Day / Night / Locked)",  "sheet": "workshop_door",  "start": 0, "end": 4, "fps": 2,  "loop": True, "category": "Mascots & Props"},
        {"id": "mine_torch",        "label": "Cave Wall Torch (Flickering)",       "sheet": "mine_torch",     "start": 0, "end": 3, "fps": 8,  "loop": True, "category": "Mascots & Props"},
        {"id": "mine_cracks",       "label": "Minecraft Block Crack Stages",       "sheet": "mine_cracks",    "start": 0, "end": 4, "fps": 4,  "loop": True, "category": "Mascots & Props"},
        {"id": "mine_ores",         "label": "All 13 Collectible Cave Ores",       "sheet": "mine_ores",      "start": 0, "end": 12,"fps": 4,  "loop": True, "category": "Mascots & Props"},
        {"id": "farm_tiles",        "label": "Backyard Farm Plots & Crops",        "sheet": "farm_tiles",     "start": 0, "end": 9, "fps": 3,  "loop": True, "category": "Mascots & Props"},
        {"id": "enchant_table",     "label": "Basement Enchanting Table",          "sheet": "enchant_table",  "start": 0, "end": 3, "fps": 6,  "loop": True, "category": "Mascots & Props"},
        {"id": "grindstone_prop",   "label": "Basement Grindstone (Salvage/XP)",   "sheet": "grindstone_prop","start": 0, "end": 1, "fps": 6,  "loop": True, "category": "Mascots & Props"},
        {"id": "furnace_fire",      "label": "Furnace Fire (Roaring)",             "sheet": "furnace_fire",   "start": 8, "end": 11,"fps": 10, "loop": True, "category": "Mascots & Props"},
        {"id": "bellows",           "label": "Forge Bellows",                      "sheet": "bellows",        "start": 0, "end": 3, "fps": 6,  "loop": True, "category": "Mascots & Props"},
        {"id": "quench_fx",         "label": "Quench Splash & Steam",              "sheet": "quench_fx",      "start": 0, "end": 7, "fps": 10, "loop": True, "category": "Mascots & Props"},

        # All 20 Minecraft Gear Forge Progressions (7 stages each: Ingot -> Shape Blank -> Hot -> White-Hot -> Clean -> Defective -> Broken!)
        {"id": "gear_iron",         "label": "Iron Tools & Sword (5x7 Stages)",    "sheet": "gear_sheet",     "start": 0,  "end": 34,  "fps": 4, "loop": True, "category": "Forgeable Gear (20 Items)"},
        {"id": "gear_gold",         "label": "Gold Tools & Sword (5x7 Stages)",    "sheet": "gear_sheet",     "start": 35, "end": 69,  "fps": 4, "loop": True, "category": "Forgeable Gear (20 Items)"},
        {"id": "gear_diamond",      "label": "Diamond Tools & Sword (5x7 Stages)", "sheet": "gear_sheet",     "start": 70, "end": 104, "fps": 4, "loop": True, "category": "Forgeable Gear (20 Items)"},
        {"id": "gear_netherite",    "label": "Netherite Tools & Sword (5x7)",      "sheet": "gear_sheet",     "start": 105,"end": 139, "fps": 4, "loop": True, "category": "Forgeable Gear (20 Items)"},
    ]
    return {"version": 3, "pixelScale": 1, "canvasWidth": 320, "canvasHeight": 180, "sheets": meta, "animations": animations}


def make_qa_previews():
    """Renders 2x2 QA Composite Grids to inspect EVERY Stage & Move pixel-by-pixel!"""
    # --- 1. Hub Daytime vs Nighttime (+ Bed Sleep, 480x180 full wide room!) ---
    hub_grid = Image.new("RGBA", (960, 180), (18, 12, 26, 255))
    cap = Image.open(OUT_DIR / "capstock.png").convert("RGBA")
    door = Image.open(OUT_DIR / "workshop_door.png").convert("RGBA")
    fire = Image.open(OUT_DIR / "furnace_fire.png").convert("RGBA")
    pem = Image.open(OUT_DIR / "pemaloe.png").convert("RGBA").crop((0, 0, 24, 24))
    gal = Image.open(OUT_DIR / "galon_nocoat.png").convert("RGBA").crop((2 * 32, 0, 3 * 32, 36))
    khub = Image.open(OUT_DIR / "kaela_hub_idle_nocoat.png").convert("RGBA").crop((0, 0, 48, 64))
    kbed = Image.open(OUT_DIR / "kaela_hub_bed.png").convert("RGBA").crop((1 * 48, 0, 2 * 48, 64))
    quilt = Image.open(OUT_DIR / "bed_quilt.png").convert("RGBA")

    # Left: Daytime Unlocked
    hd = Image.open(OUT_DIR / "workshop_hub_bg_day.png").convert("RGBA")
    hd.alpha_composite(door.crop((0, 0, 38, 70)), (172, 60))
    hd.alpha_composite(fire.crop((1 * 64, 0, 2 * 64, 48)).resize((36, 30), Image.NEAREST), (322, 80))
    hd.alpha_composite(cap.crop((0, 0, 32, 64)), (134, 87))
    hd.alpha_composite(pem, (228, 104))
    hd.alpha_composite(gal, (276, 73))
    hd.alpha_composite(khub, (168, 88))
    hub_grid.paste(hd, (0, 0))

    # Right: Nighttime Locked + Sleeping in Bed (zero clipping!)
    hn = Image.open(OUT_DIR / "workshop_hub_bg_night.png").convert("RGBA")
    hn.alpha_composite(door.crop((2 * 38, 0, 3 * 38, 70)), (172, 60))
    hn.alpha_composite(fire.crop((6 * 64, 0, 7 * 64, 48)).resize((36, 30), Image.NEAREST), (322, 80))
    hn.alpha_composite(cap.crop((0, 0, 32, 64)), (134, 87))
    hn.alpha_composite(pem, (228, 104))
    hn.alpha_composite(gal, (276, 73))
    hn.alpha_composite(kbed, (13, 76))
    hn.alpha_composite(quilt, (34, 115))
    hub_grid.paste(hn, (480, 0))
    hub_grid.resize((960, 180), Image.NEAREST).save(PREV_DIR / "qa_v3_hub_day_night.png")

    # --- 2. Forge Stage 4-Move Visual Continuity Grid (Hammer Impact, Bellows, Burn, Quench!) ---
    forge_grid = Image.new("RGBA", (640, 360), (18, 12, 26, 255))
    fbg = Image.open(OUT_DIR / "forge_stage_bg.png").convert("RGBA")
    ffire = fire.crop((9 * 64, 0, 10 * 64, 48))
    bel_img = Image.open(OUT_DIR / "bellows.png").convert("RGBA")
    anvil = Image.open(OUT_DIR / "anvil_fg.png").convert("RGBA").crop((0, 0, 128, 64))
    sw_sheet = Image.open(OUT_DIR / "swords_sheet.png").convert("RGBA")
    sw_katana = sw_sheet.crop((3 * 48, 1 * 24, 4 * 48, 2 * 24)).transpose(Image.FLIP_LEFT_RIGHT)  # Handle on RIGHT!
    clamp = Image.open(OUT_DIR / "tongs_clamp.png").convert("RGBA")

    def base_forge(bel_f=0):
        im = fbg.copy()
        im.alpha_composite(ffire, (12, 76))
        im.alpha_composite(bel_img.crop((bel_f * 48, 0, (bel_f + 1) * 48, 36)), (70, 52))
        im.alpha_composite(gal, (208, 56))
        return im

    # Panel A (Top-Left): Hammer Impact + Tongs Physically Grabbing Right Handle!
    pA = base_forge(0)
    kh4 = Image.open(OUT_DIR / "kaela_forge_hammer_nocoat.png").convert("RGBA").crop((4 * 160, 0, 5 * 160, 128))
    pA.alpha_composite(kh4.crop((0, 0, 160, 118)), (80, 14))
    pA.alpha_composite(anvil, (96, 118))
    pA.alpha_composite(sw_katana, (136, 115))
    pA.alpha_composite(clamp, (171, 118))
    forge_grid.paste(pA, (0, 0))

    # Panel B (Top-Right): Bellows Pump (Right hand on red handle, Left tongs holding sword on anvil!)
    pB = base_forge(2)
    kb2 = Image.open(OUT_DIR / "kaela_forge_bellows_nocoat.png").convert("RGBA").crop((2 * 160, 0, 3 * 160, 128))
    pB.alpha_composite(kb2.crop((0, 0, 160, 118)), (80, 14))
    pB.alpha_composite(anvil, (96, 118))
    pB.alpha_composite(sw_katana, (136, 115))
    pB.alpha_composite(clamp, (171, 118))
    forge_grid.paste(pB, (320, 0))

    # Panel C (Bottom-Left): Burn Hold (Anvil EMPTY! ONE real sword thrust straight INTO the Furnace fire!)
    pC = base_forge(0)
    kbu = Image.open(OUT_DIR / "kaela_forge_burn_nocoat.png").convert("RGBA").crop((2 * 160, 0, 3 * 160, 128))
    pC.alpha_composite(kbu.crop((0, 0, 160, 118)), (62, 14))
    pC.alpha_composite(anvil, (96, 118))
    pC.alpha_composite(sw_katana, (44, 91))  # Handle at x=88 in tongs, blade inside fire x=44..78!
    forge_grid.paste(pC, (0, 180))

    # Panel D (Bottom-Right): Water Quench (Anvil EMPTY! Body behind anvil! Handle UP in tongs, BLADE DOWN submerged into Water!)
    pD = base_forge(0)
    kq1 = Image.open(OUT_DIR / "kaela_forge_quench_nocoat.png").convert("RGBA").crop((1 * 160, 0, 2 * 160, 128))
    pD.alpha_composite(kq1.crop((0, 0, 160, 118)), (98, 14))
    pD.alpha_composite(anvil, (96, 118))
    # Rotate CLOCKWISE (-90 deg) from right-handle sw_katana -> Handle UP in tongs, Blade pointing STRAIGHT DOWN!
    sw_vert = sw_katana.rotate(-90, expand=True)
    # Clip sword cleanly at water surface y=111! (top of sword at y=86, handle in tongs at (260, 92), blade plunges into water!)
    sw_vis = sw_vert.crop((0, 0, 24, max(1, 111 - 86)))
    pD.alpha_composite(sw_vis, (248, 86))
    forge_grid.paste(pD, (320, 180))
    forge_grid.resize((640 * 2, 360 * 2), Image.NEAREST).save(PREV_DIR / "qa_v3_forge_moves.png")

    # --- 3. Native 320x180 Cave Mining QA Grid (80x80 Unclipped Power-Charge, Swing Impact, Torch Slap!) ---
    mine_grid = Image.new("RGBA", (640, 360), (18, 12, 26, 255))
    tiles = Image.open(OUT_DIR / "cave_tiles.png").convert("RGBA")
    cracks = Image.open(OUT_DIR / "mine_cracks.png").convert("RGBA")
    torch = Image.open(OUT_DIR / "mine_torch.png").convert("RGBA")

    def base_cave(biome_offset=0, crack_f=0):
        cv = Image.new("RGBA", (320, 180), (26, 28, 38, 255))
        def tl(idx): return tiles.crop((idx * 16, 0, (idx + 1) * 16, 16))
        for gx in range(20):
            for gy in range(12):
                t_i = biome_offset if (gy <= 2 or gy >= 9) else (biome_offset + 1)
                cv.alpha_composite(tl(t_i), (gx * 16, gy * 16))
        for gy in range(3, 9): cv.alpha_composite(tl(20), (3 * 16, gy * 16))
        for gx in range(2, 9): cv.alpha_composite(tl(21), (gx * 16, 3 * 16))
        cv.alpha_composite(torch.crop((0, 0, 16, 24)), (5 * 16, 5 * 16))
        for gx in range(9, 20):
            for gy in range(3, 9):
                t_i = (biome_offset + 4) if (gx == 9 and gy in (6, 7)) else biome_offset
                cv.alpha_composite(tl(t_i), (gx * 16, gy * 16))
        if crack_f > 0:
            cv.alpha_composite(cracks.crop((crack_f * 16, 0, (crack_f + 1) * 16, 16)), (9 * 16, 7 * 16))
        return cv

    # Panel 1: Pickaxe Impact touching exact block face!
    c1 = base_cave(0, 3)
    c1.alpha_composite(Image.open(OUT_DIR / "kaela_mine_swing.png").convert("RGBA").crop((4 * 80, 0, 5 * 80, 80)), (88, 68))
    mine_grid.paste(c1, (0, 0))

    # Panel 2: Heavy Two-Handed Overhead Pickaxe Power-Charge (100% UNCLIPPED w/ golden aura!)
    c2 = base_cave(10, 0)  # Obsidian + Ancient Debris biome!
    c2.alpha_composite(Image.open(OUT_DIR / "kaela_mine_charge.png").convert("RGBA").crop((3 * 80, 0, 4 * 80, 80)), (88, 68))
    mine_grid.paste(c2, (320, 0))

    # Panel 3: Heavy Overhead Cleave Impact!
    c3 = base_cave(10, 4)
    c3.alpha_composite(Image.open(OUT_DIR / "kaela_mine_charge.png").convert("RGBA").crop((4 * 80, 0, 5 * 80, 80)), (88, 68))
    mine_grid.paste(c3, (0, 180))

    # Panel 4: Torch Slap right onto wall spot (SINGLE torch, ZERO duplicate!)
    c4 = base_cave(15, 0)  # Crystal Deepslate biome!
    c4.alpha_composite(torch.crop((16, 0, 32, 24)), (8 * 16, 5 * 16))
    c4.alpha_composite(Image.open(OUT_DIR / "kaela_mine_torch.png").convert("RGBA").crop((2 * 80, 0, 3 * 80, 80)), (88, 68))
    mine_grid.paste(c4, (320, 180))
    mine_grid.resize((640 * 2, 360 * 2), Image.NEAREST).save(PREV_DIR / "qa_v3_cave_mining.png")


def main():
    meta = {}
    meta.update(generate_all_v3_world(OUT_DIR))
    meta.update(generate_all_v4_characters(OUT_DIR))
    manifest = build_manifest(meta)
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    total = sum(v["frames"] for v in meta.values())
    print(f"Built {len(meta)} native 320x180 V3 Retro assets ({total} frames) -> {OUT_DIR}")
    make_qa_previews()
    print("Generated all V3 QA composite previews!")


if __name__ == "__main__":
    main()

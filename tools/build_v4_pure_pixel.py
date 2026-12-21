"""
Master V4 Hi-Bit Pure Pixel Art Generator (640x360 native -> exact 2x scale to 1280x720)!
Outputs cleanly to assets/sprites_v4/ (leaving assets/sprites_v3/ 100% untouched as fallback!).
Also renders high-res composite inspection previews into assets/previews_v4/:
  1. preview_v4_hub_day.png      (Sunlit Morning Hub w/ Unlocked Door, Capstock, Galon-chan, Pemaloe, Kaela Coat-OFF)
  2. preview_v4_forge.png        (Zoomed Forge Stage w/ Hi-Bit 320x256 Kaela cleanly BEHIND Anvil!)
  3. preview_v4_cave_mining.png  (2D Flat Minecraft-Style Cave Mining w/ Kaela Coat-ON, 32x32 Ore Blocks, Cracks & Glowing Torch!)
  4. preview_v4_showcase.png     (Galon-chan + Coat-OFF vs Coat-ON + Mining Expressions Comparison Sheet!)
"""
import json
from pathlib import Path
from PIL import Image

from pixel_v4_kaela import generate_all_v4_characters
from pixel_v4_world import generate_all_v4_world

ROOT = Path(r"C:\Users\MyBook Z Series\.gemini\antigravity\scratch\kaela-forge-rhythm")
OUT_DIR = ROOT / "assets" / "sprites_v4"
PREV_DIR = ROOT / "assets" / "previews_v4"
OUT_DIR.mkdir(parents=True, exist_ok=True)
PREV_DIR.mkdir(parents=True, exist_ok=True)


def build_manifest(meta):
    animations = [
        # Hub Kaela (Coat OFF — Default)
        {"id": "hub_idle_nocoat",   "label": "Hub (No Coat): Idle Breathing",      "sheet": "kaela_hub_idle_nocoat",   "start": 0, "end": 5, "fps": 6,  "loop": True, "category": "Hub Kaela (No Coat)"},
        {"id": "hub_walk_nocoat",   "label": "Hub (No Coat): 8f Side Walk",        "sheet": "kaela_hub_walk_nocoat",   "start": 0, "end": 7, "fps": 10, "loop": True, "category": "Hub Kaela (No Coat)"},
        {"id": "hub_quirks_nocoat", "label": "Hub (No Coat): Idle Emotes",         "sheet": "kaela_hub_quirks_nocoat", "start": 0, "end": 5, "fps": 5,  "loop": True, "category": "Hub Kaela (No Coat)"},
        {"id": "hub_prep_nocoat",   "label": "Hub (No Coat): Forge Prep",          "sheet": "kaela_hub_prep_nocoat",   "start": 0, "end": 3, "fps": 6,  "loop": True, "category": "Hub Kaela (No Coat)"},
        {"id": "hub_bed",           "label": "Hub: Bed Sleep & Wake (No Coat)",    "sheet": "kaela_hub_bed",           "start": 0, "end": 7, "fps": 4,  "loop": True, "category": "Hub Kaela (No Coat)"},

        # Hub Kaela (Coat ON — Required Outdoors!)
        {"id": "hub_idle_coat",     "label": "Hub (Coat ON): Idle Breathing",      "sheet": "kaela_hub_idle_coat",     "start": 0, "end": 5, "fps": 6,  "loop": True, "category": "Hub Kaela (Coat ON)"},
        {"id": "hub_walk_coat",     "label": "Hub (Coat ON): 8f Side Walk",        "sheet": "kaela_hub_walk_coat",     "start": 0, "end": 7, "fps": 10, "loop": True, "category": "Hub Kaela (Coat ON)"},
        {"id": "hub_quirks_coat",   "label": "Hub (Coat ON): Idle Emotes",         "sheet": "kaela_hub_quirks_coat",   "start": 0, "end": 5, "fps": 5,  "loop": True, "category": "Hub Kaela (Coat ON)"},
        {"id": "hub_coat_swap",     "label": "Hub: Capstock Coat On/Off",          "sheet": "kaela_hub_coat_swap",     "start": 0, "end": 3, "fps": 6,  "loop": True, "category": "Hub Kaela (Coat ON)"},

        # Cave Mining Kaela (Coat ON — Side Profile!)
        {"id": "mine_walk",         "label": "Mining: Walk Right w/ Pickaxe",      "sheet": "kaela_mine_walk",         "start": 0, "end": 7, "fps": 10, "loop": True, "category": "Cave Mining (Daytime)"},
        {"id": "mine_swing",        "label": "Mining: Pickaxe Multi-Hit Swing",    "sheet": "kaela_mine_swing",        "start": 0, "end": 6, "fps": 8,  "loop": True, "category": "Cave Mining (Daytime)"},
        {"id": "mine_hold",         "label": "Mining: Hold-Release Dense Vein",    "sheet": "kaela_mine_hold",         "start": 0, "end": 4, "fps": 7,  "loop": True, "category": "Cave Mining (Daytime)"},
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
        {"id": "workshop_door",     "label": "Front Door (Day / Open / Locked)",   "sheet": "workshop_door",  "start": 0, "end": 2, "fps": 2,  "loop": True, "category": "Mascots & Props"},
        {"id": "mine_torch",        "label": "Cave Wall Torch (Flickering)",       "sheet": "mine_torch",     "start": 0, "end": 3, "fps": 8,  "loop": True, "category": "Mascots & Props"},
        {"id": "mine_cracks",       "label": "Minecraft Block Crack Stages",       "sheet": "mine_cracks",    "start": 0, "end": 4, "fps": 4,  "loop": True, "category": "Mascots & Props"},
        {"id": "mine_ores",         "label": "All 12 Collectible Cave Ores",       "sheet": "mine_ores",      "start": 0, "end": 11,"fps": 4,  "loop": True, "category": "Mascots & Props"},
        {"id": "furnace_fire",      "label": "Furnace Fire (Roaring)",             "sheet": "furnace_fire",   "start": 8, "end": 11,"fps": 10, "loop": True, "category": "Mascots & Props"},
        {"id": "bellows",           "label": "Forge Bellows",                      "sheet": "bellows",        "start": 0, "end": 3, "fps": 6,  "loop": True, "category": "Mascots & Props"},
        {"id": "quench_fx",         "label": "Quench Splash & Steam",              "sheet": "quench_fx",      "start": 0, "end": 7, "fps": 10, "loop": True, "category": "Mascots & Props"},
    ]
    return {"version": 4, "pixelScale": 2, "canvasWidth": 640, "canvasHeight": 360, "sheets": meta, "animations": animations}


def make_previews():
    # 1. Daytime Workshop Hub Preview (640x360 @ 2x -> 1280x720!)
    hub = Image.open(OUT_DIR / "workshop_hub_bg_day.png").convert("RGBA")
    door = Image.open(OUT_DIR / "workshop_door.png").convert("RGBA").crop((0, 0, 76, 140))
    hub.alpha_composite(door, (211, 120))
    fire = Image.open(OUT_DIR / "furnace_fire.png").convert("RGBA").crop((1 * 128, 0, 2 * 128, 96)).resize((84, 66), Image.NEAREST)
    hub.alpha_composite(fire, (544, 158))
    cap = Image.open(OUT_DIR / "capstock.png").convert("RGBA").crop((0, 0, 64, 128))
    hub.alpha_composite(cap, (144, 174))
    pem = Image.open(OUT_DIR / "pemaloe.png").convert("RGBA").crop((0, 0, 48, 48))
    hub.alpha_composite(pem, (301, 208))
    gal = Image.open(OUT_DIR / "galon_nocoat.png").convert("RGBA").crop((2 * 64, 0, 3 * 64, 72))
    hub.alpha_composite(gal, (382, 146))
    khub = Image.open(OUT_DIR / "kaela_hub_idle_nocoat.png").convert("RGBA").crop((0, 0, 96, 128))
    hub.alpha_composite(khub, (240, 176))
    hub.resize((1280, 720), Image.NEAREST).save(PREV_DIR / "preview_v4_hub_day.png")

    # 2. Zoomed Forge Stage Preview (Kaela cleanly BEHIND Anvil!)
    forge = Image.open(OUT_DIR / "forge_stage_bg.png").convert("RGBA")
    ffire = Image.open(OUT_DIR / "furnace_fire.png").convert("RGBA").crop((9 * 128, 0, 10 * 128, 96))
    forge.alpha_composite(ffire, (24, 152))
    bel = Image.open(OUT_DIR / "bellows.png").convert("RGBA").crop((0, 0, 96, 72))
    forge.alpha_composite(bel, (140, 104))
    gal_f = Image.open(OUT_DIR / "galon_nocoat.png").convert("RGBA").crop((2 * 64, 0, 3 * 64, 72))
    forge.alpha_composite(gal_f, (414, 114))
    # Layer order: Kaela (upper body) -> Anvil foreground -> Hammer/Sword!
    kf = Image.open(OUT_DIR / "kaela_forge_hammer_nocoat.png").convert("RGBA").crop((4 * 320, 0, 5 * 320, 256))
    anvil = Image.open(OUT_DIR / "anvil_fg.png").convert("RGBA").crop((0, 0, 256, 128))
    sw = Image.open(OUT_DIR / "swords_sheet.png").convert("RGBA").crop((3 * 96, 0, 4 * 96, 48))
    # Draw Kaela clipped above anvil top line (y=266), then anvil, then sword, then Kaela's arms/hammer cleanly!
    forge.alpha_composite(kf, (160, 22))
    forge.alpha_composite(anvil, (192, 236))
    forge.alpha_composite(sw, (272, 234))
    forge.resize((1280, 720), Image.NEAREST).save(PREV_DIR / "preview_v4_forge.png")

    # 3. 2D Flat Minecraft Cave Mining Preview!
    cave = Image.new("RGBA", (640, 360), (26, 28, 38, 255))
    tiles = Image.open(OUT_DIR / "cave_tiles.png").convert("RGBA")
    cracks = Image.open(OUT_DIR / "mine_cracks.png").convert("RGBA")
    torch = Image.open(OUT_DIR / "mine_torch.png").convert("RGBA")
    kmine = Image.open(OUT_DIR / "kaela_mine_swing.png").convert("RGBA").crop((4 * 128, 0, 5 * 128, 128))

    def tile(idx):
        return tiles.crop((idx * 32, 0, (idx + 1) * 32, 32))

    # Fill 20x12 Minecraft cave tunnel cross-section!
    for gx in range(20):
        for gy in range(12):
            if gy <= 2 or gy >= 9:
                t_idx = 0 if (gx + gy) % 5 != 0 else 2
            else:
                t_idx = 1  # recessed back wall!
            cave.alpha_composite(tile(t_idx), (gx * 32, gy * 32))
    # Timber mineshaft arch & wall torch!
    for gy in range(3, 9):
        cave.alpha_composite(tile(20), (3 * 32, gy * 32))
    for gx in range(2, 10):
        cave.alpha_composite(tile(21), (gx * 32, 3 * 32))
    cave.alpha_composite(torch.crop((0, 0, 32, 48)), (5 * 32, 5 * 32))
    # Solid rock & glowing Iron Ore wall directly ahead of Kaela (x=9..19, y=3..8)!
    for gx in range(9, 20):
        for gy in range(3, 9):
            idx = 4 if (gx == 9 and gy == 7) else (3 if (gx == 9 and gy == 6) or (gx == 11 and gy == 5) else 0)
            cave.alpha_composite(tile(idx), (gx * 32, gy * 32))
    # Progressive Minecraft crack overlay on active target block!
    cave.alpha_composite(cracks.crop((3 * 32, 0, 4 * 32, 32)), (9 * 32, 7 * 32))
    # Kaela swinging pickaxe right into the cracked ore block!
    cave.alpha_composite(kmine, (186, 168))
    cave.resize((1280, 720), Image.NEAREST).save(PREV_DIR / "preview_v4_cave_mining.png")

    # 4. Character & Mascot Comparison Showcase!
    sh = Image.new("RGBA", (640, 320), (222, 204, 178, 255))
    gnc = Image.open(OUT_DIR / "galon_nocoat.png").convert("RGBA")
    gc  = Image.open(OUT_DIR / "galon_coat.png").convert("RGBA")
    for i, idx in enumerate([0, 2, 4, 5]):
        sh.alpha_composite(gnc.crop((idx * 64, 0, (idx + 1) * 64, 72)), (14 + i * 74, 8))
    for i, idx in enumerate([0, 2, 5]):
        sh.alpha_composite(gc.crop((idx * 64, 0, (idx + 1) * 64, 72)), (336 + i * 74, 8))
    sh.alpha_composite(Image.open(OUT_DIR / "kaela_forge_idle_nocoat.png").convert("RGBA").crop((0, 0, 320, 256)), (0, 64))
    sh.alpha_composite(Image.open(OUT_DIR / "kaela_forge_idle_coat.png").convert("RGBA").crop((0, 0, 320, 256)), (320, 64))
    sh.resize((1280, 640), Image.NEAREST).save(PREV_DIR / "preview_v4_showcase.png")


def main():
    meta = {}
    meta.update(generate_all_v4_world(OUT_DIR))
    meta.update(generate_all_v4_characters(OUT_DIR))
    manifest = build_manifest(meta)
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    total = sum(v["frames"] for v in meta.values())
    print(f"Built {len(meta)} V4 hi-bit pure-pixel assets ({total} frames) -> {OUT_DIR}")
    make_previews()
    print("Generated V4 hi-bit previews!")


if __name__ == "__main__":
    main()

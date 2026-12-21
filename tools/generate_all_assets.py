"""
Master Pixel Art Asset Generator for Kaela's Forge.
Generates all 19 PNG sprite sheets / backgrounds + manifest.json + inspection previews.
"""
import json
from pathlib import Path
from PIL import Image

from gen_backgrounds import generate_all_environments
from gen_kaela_hub import generate_all_hub_kaela
from gen_kaela_forge import generate_all_forge_kaela

OUT_DIR = Path(r"C:\Users\MyBook Z Series\.gemini\antigravity\scratch\kaela-forge-rhythm\assets\sprites")
OUT_DIR.mkdir(parents=True, exist_ok=True)


def build_manifest(raw_meta):
    """Attach semantic animation clip definitions for both gameplay and the in-game Sprite Viewer."""
    animations = [
        # Hub / Overworld Kaela
        {"id": "hub_idle", "label": "Hub: Idle Breathing", "sheet": "kaela_hub_idle", "start": 0, "end": 5, "fps": 6, "loop": True, "category": "Hub Kaela"},
        {"id": "hub_quirk_glasses", "label": "Hub: Sunglasses Glint", "sheet": "kaela_hub_idle_quirks", "start": 0, "end": 3, "fps": 6, "loop": True, "category": "Hub Kaela"},
        {"id": "hub_quirk_hammer", "label": "Hub: Hammer Bounce", "sheet": "kaela_hub_idle_quirks", "start": 4, "end": 7, "fps": 6, "loop": True, "category": "Hub Kaela"},
        {"id": "hub_quirk_laugh", "label": "Hub: Silent Laugh", "sheet": "kaela_hub_idle_quirks", "start": 8, "end": 11, "fps": 8, "loop": True, "category": "Hub Kaela"},
        {"id": "hub_walk", "label": "Hub: Walk Cycle (8f)", "sheet": "kaela_hub_walk", "start": 0, "end": 7, "fps": 10, "loop": True, "category": "Hub Kaela"},
        {"id": "hub_turn", "label": "Hub: Turn Around", "sheet": "kaela_hub_turn", "start": 0, "end": 3, "fps": 10, "loop": True, "category": "Hub Kaela"},
        {"id": "hub_bed_enter", "label": "Hub: Climb Into Bed", "sheet": "kaela_hub_bed", "start": 0, "end": 3, "fps": 6, "loop": False, "category": "Hub Bed"},
        {"id": "hub_bed_sleep", "label": "Hub: Sleeping Loop", "sheet": "kaela_hub_bed", "start": 4, "end": 7, "fps": 4, "loop": True, "category": "Hub Bed"},
        {"id": "hub_bed_wake", "label": "Hub: Wake Up & Stretch", "sheet": "kaela_hub_bed", "start": 8, "end": 13, "fps": 6, "loop": False, "category": "Hub Bed"},
        {"id": "hub_forge_prep", "label": "Hub: Start Forging Prep", "sheet": "kaela_hub_forge_prep", "start": 0, "end": 7, "fps": 8, "loop": False, "category": "Hub Kaela"},

        # Forge Gameplay Kaela
        {"id": "forge_idle", "label": "Forge: BPM Idle Bob", "sheet": "kaela_forge_idle", "start": 0, "end": 5, "fps": 8, "loop": True, "category": "Forge Stage"},
        {"id": "forge_intro", "label": "Forge: Start Stage Intro", "sheet": "kaela_forge_intro", "start": 0, "end": 7, "fps": 8, "loop": False, "category": "Forge Stage"},
        {"id": "forge_hammer", "label": "Forge: Hammer Swing & Clank", "sheet": "kaela_forge_hammer", "start": 0, "end": 7, "fps": 10, "loop": True, "category": "Forge Moves"},
        {"id": "forge_hammer_miss", "label": "Forge: Hammer Miss Bonk", "sheet": "kaela_forge_hammer", "start": 8, "end": 9, "fps": 6, "loop": True, "category": "Forge Moves"},
        {"id": "forge_burn", "label": "Forge: Sword Burning (Heat)", "sheet": "kaela_forge_burn", "start": 0, "end": 6, "fps": 7, "loop": True, "category": "Forge Moves"},
        {"id": "forge_burn_miss", "label": "Forge: Burn Overheat Soot", "sheet": "kaela_forge_burn", "start": 7, "end": 7, "fps": 4, "loop": True, "category": "Forge Moves"},
        {"id": "forge_bellows", "label": "Forge: Bellows Pump", "sheet": "kaela_forge_bellows", "start": 0, "end": 4, "fps": 8, "loop": True, "category": "Forge Moves"},
        {"id": "forge_bellows_miss", "label": "Forge: Bellows Whiff", "sheet": "kaela_forge_bellows", "start": 5, "end": 5, "fps": 4, "loop": True, "category": "Forge Moves"},
        {"id": "forge_flip", "label": "Forge: Tongs Blade Flip", "sheet": "kaela_forge_flip", "start": 0, "end": 5, "fps": 9, "loop": True, "category": "Forge Moves"},
        {"id": "forge_flip_miss", "label": "Forge: Flip Fumble Miss", "sheet": "kaela_forge_flip", "start": 6, "end": 7, "fps": 6, "loop": True, "category": "Forge Moves"},
        {"id": "forge_quench", "label": "Forge: Sword Cooling (Quench)", "sheet": "kaela_forge_quench", "start": 0, "end": 6, "fps": 7, "loop": True, "category": "Forge Moves"},
        {"id": "forge_quench_miss", "label": "Forge: Quench Splash Miss", "sheet": "kaela_forge_quench", "start": 7, "end": 7, "fps": 4, "loop": True, "category": "Forge Moves"},
        {"id": "forge_result_s", "label": "Result: S-Rank Masterwork", "sheet": "kaela_forge_results", "start": 0, "end": 3, "fps": 5, "loop": True, "category": "Endings"},
        {"id": "forge_result_clear", "label": "Result: Clear Cool Nod", "sheet": "kaela_forge_results", "start": 4, "end": 7, "fps": 5, "loop": True, "category": "Endings"},
        {"id": "forge_result_fail", "label": "Result: Fail 'Get Some Help'", "sheet": "kaela_forge_results", "start": 8, "end": 11, "fps": 5, "loop": True, "category": "Endings"},

        # Props & FX
        {"id": "prop_fire_roar", "label": "Prop: Furnace Roaring Fire", "sheet": "furnace_fire", "start": 8, "end": 11, "fps": 10, "loop": True, "category": "Workshop Props"},
        {"id": "prop_bellows", "label": "Prop: Forge Bellows", "sheet": "bellows", "start": 0, "end": 3, "fps": 6, "loop": True, "category": "Workshop Props"},
        {"id": "prop_quench_steam", "label": "Prop: Quench Splash & Steam", "sheet": "quench_fx", "start": 0, "end": 7, "fps": 10, "loop": True, "category": "Workshop Props"},
        {"id": "prop_pemaloe", "label": "Prop: Pemaloe Plushie", "sheet": "pemaloe", "start": 0, "end": 3, "fps": 6, "loop": True, "category": "Workshop Props"},
    ]
    return {"sheets": raw_meta, "animations": animations}


def make_inspection_previews(out_dir: Path):
    """Create crisp 3x upscaled composite mockups of Hub & Forge scenes so we can inspect them visually."""
    prev_dir = out_dir.parent / "previews"
    prev_dir.mkdir(parents=True, exist_ok=True)

    # 1. Mockup Hub Workshop scene with Kaela, Pemaloe, Furnace Fire
    hub = Image.open(out_dir / "workshop_hub_bg.png").convert("RGBA")
    fire = Image.open(out_dir / "furnace_fire.png").convert("RGBA").crop((4 * 64, 0, 5 * 64, 48)).resize((44, 34), Image.NEAREST)
    hub.alpha_composite(fire, (264, 78))
    pem = Image.open(out_dir / "pemaloe.png").convert("RGBA").crop((0, 0, 20, 24))
    hub.alpha_composite(pem, (88, 105))
    khub = Image.open(out_dir / "kaela_hub_idle.png").convert("RGBA").crop((0, 0, 48, 64))
    hub.alpha_composite(khub, (132, 86))
    hub.resize((320 * 3, 180 * 3), Image.NEAREST).save(prev_dir / "preview_hub_scene.png")

    # 2. Mockup Forge Stage with Kaela Impact, Fire, Bellows, Sword & Anvil FG!
    forge = Image.open(out_dir / "forge_stage_bg.png").convert("RGBA")
    ffire = Image.open(out_dir / "furnace_fire.png").convert("RGBA").crop((9 * 64, 0, 10 * 64, 48))
    forge.alpha_composite(ffire, (13, 76))
    bel = Image.open(out_dir / "bellows.png").convert("RGBA").crop((0, 0, 48, 36))
    forge.alpha_composite(bel, (70, 52))
    # Foreground anvil drawn behind hammer impact top OR Kaela anchored at y=18 so hammer smashes VISIBLY on top of anvil!
    anvil = Image.open(out_dir / "anvil_fg.png").convert("RGBA").crop((0, 0, 128, 64))
    forge.alpha_composite(anvil, (96, 118))
    # Glowing sword on anvil top!
    sw = Image.open(out_dir / "swords_sheet.png").convert("RGBA").crop((3 * 48, 0, 4 * 48, 24))
    forge.alpha_composite(sw, (136, 116))
    # Kaela hammer impact frame (frame 5) — notice her waist sits cleanly right behind anvil lip & hammer smashes ON TOP!
    khammer = Image.open(out_dir / "kaela_forge_hammer.png").convert("RGBA").crop((5 * 192, 0, 6 * 192, 120))
    # Draw Kaela clipped cleanly above anvil base? Actually Kaela sits at y=16 -> bottom y=136 right at anvil top!
    forge.alpha_composite(khammer, (64, 16))
    forge.resize((320 * 3, 180 * 3), Image.NEAREST).save(prev_dir / "preview_forge_scene.png")

    # 3. Upscaled contact strip of key Forge Kaela poses (Idle, Hammer Peak, Smear, Impact, Burn Firelight, Bellows, Flip Midair, Quench Plunge, S-Rank, Fail)
    key_frames = [
        ("kaela_forge_idle.png", 0),
        ("kaela_forge_hammer.png", 3),
        ("kaela_forge_hammer.png", 4),
        ("kaela_forge_hammer.png", 5),
        ("kaela_forge_burn.png", 4),
        ("kaela_forge_bellows.png", 3),
        ("kaela_forge_flip.png", 2),
        ("kaela_forge_quench.png", 2),
        ("kaela_forge_results.png", 1),
        ("kaela_forge_results.png", 9),
    ]
    grid = Image.new("RGBA", (192 * 5, 120 * 2), (28, 20, 34, 255))
    for idx, (fname, fidx) in enumerate(key_frames):
        im = Image.open(out_dir / fname).convert("RGBA").crop((fidx * 192, 0, (fidx + 1) * 192, 120))
        grid.alpha_composite(im, ((idx % 5) * 192, (idx // 5) * 120))
    grid.resize((192 * 5 * 2, 120 * 2 * 2), Image.NEAREST).save(prev_dir / "preview_forge_poses.png")

    # 4. Upscaled contact strip of Hub Kaela poses (Idle, Walk 0/2/4/6, Glint, Hammer Quirk, Silent Laugh, Sleep, Stretch, Forge Prep)
    hub_keys = [
        ("kaela_hub_idle.png", 0),
        ("kaela_hub_walk.png", 0),
        ("kaela_hub_walk.png", 2),
        ("kaela_hub_walk.png", 4),
        ("kaela_hub_idle_quirks.png", 2),
        ("kaela_hub_idle_quirks.png", 5),
        ("kaela_hub_idle_quirks.png", 9),
        ("kaela_hub_bed.png", 5),
        ("kaela_hub_bed.png", 10),
        ("kaela_hub_forge_prep.png", 5),
    ]
    hgrid = Image.new("RGBA", (48 * 5, 64 * 2), (28, 20, 34, 255))
    for idx, (fname, fidx) in enumerate(hub_keys):
        im = Image.open(out_dir / fname).convert("RGBA").crop((fidx * 48, 0, (fidx + 1) * 48, 64))
        hgrid.alpha_composite(im, ((idx % 5) * 48, (idx // 5) * 64))
    hgrid.resize((48 * 5 * 3, 64 * 2 * 3), Image.NEAREST).save(prev_dir / "preview_hub_poses.png")


def main():
    meta = {}
    meta.update(generate_all_environments(OUT_DIR))
    meta.update(generate_all_hub_kaela(OUT_DIR))
    meta.update(generate_all_forge_kaela(OUT_DIR))

    manifest = build_manifest(meta)
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    total_frames = sum(v["frames"] for v in meta.values())
    print(f"Generated {len(meta)} pixel art assets ({total_frames} total frames) -> {OUT_DIR}")
    make_inspection_previews(OUT_DIR)
    print("Generated visual inspection previews!")


if __name__ == "__main__":
    main()

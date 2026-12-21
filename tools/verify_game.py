import json
import re
from pathlib import Path
from PIL import Image

root = Path(r"C:\Users\MyBook Z Series\.gemini\antigravity\scratch\kaela-forge-rhythm")
pack_dir = root / "assets/sprites_v3"
manifest = json.loads((pack_dir / "manifest.json").read_text(encoding="utf-8"))

# 1. Verify every native 320x180 V3 Retro sheet exists and matches exact dimensions
total_frames = 0
for name, info in manifest["sheets"].items():
    p = pack_dir / info["file"]
    assert p.exists(), f"Missing sprite file: {p}"
    im = Image.open(p)
    cols = info.get("cols", info["frames"])
    rows = info.get("rows", 1)
    exp_w, exp_h = info["frameWidth"] * cols, info["frameHeight"] * rows
    assert im.size == (exp_w, exp_h), f"v3/{name}: expected {(exp_w, exp_h)}, got {im.size}"
    total_frames += info["frames"]

# 2. Verify every animation clip references valid sheet & frame bounds
for a in manifest["animations"]:
    assert a["sheet"] in manifest["sheets"], f"Unknown sheet in anim: {a}"
    info = manifest["sheets"][a["sheet"]]
    assert 0 <= a["start"] <= a["end"] < info["frames"], f"Invalid anim range: {a}"

# 3. Verify BOTH BGMs exist
bgm_forge = root / "assets/audio/bgm.mp3"
bgm_mine = root / "assets/audio/explore_bgm.mp3"
assert bgm_forge.exists() and bgm_forge.stat().st_size > 1_000_000, "Forge BGM missing or truncated"
assert bgm_mine.exists() and bgm_mine.stat().st_size > 1_000_000, "Explore Mining BGM missing or truncated"

# 4. Verify every getElementById in src/*.js exists in index.html
html = (root / "index.html").read_text(encoding="utf-8")
html_ids = set(re.findall(r'id="([^"]+)"', html))
js_ids = set()
for js in (root / "src").glob("*.js"):
    js_ids.update(re.findall(r'getElementById\("([^"]+)"\)', js.read_text(encoding="utf-8")))
missing_ids = js_ids - html_ids
assert not missing_ids, f"Missing DOM IDs: {missing_ids}"

# 5. Verify EVERY sheet name referenced in src/*.js exists in native V3 manifest!
used_sheets = set()
for js in (root / "src").glob("*.js"):
    src = js.read_text(encoding="utf-8")
    for m in re.findall(r'(?:drawFrame|drawVirtual|getImage|getSheetInfo)\([^"\n]*"([^"]+)"', src):
        used_sheets.add(m)
    for m in re.findall(r'sheet:\s*"([^"]+)"', src):
        used_sheets.add(m)
missing_sheets = used_sheets - set(manifest["sheets"].keys())
assert not missing_sheets, f"Missing sprite sheets in V3 manifest: {missing_sheets}"

print("ALL NATIVE V3 RETRO PYTHON ASSET & DOM CHECKS PASSED!")
print(f"  Native V3 pack: {len(manifest['sheets'])} sheets ({total_frames} frames), {len(manifest['animations'])} animations")
print(f"  DOM IDs matched: {len(js_ids)}")
print(f"  JS sheet refs matched: {len(used_sheets)}")
print(f"  Forge BGM: {bgm_forge.stat().st_size:,} bytes | Explore BGM: {bgm_mine.stat().st_size:,} bytes")

/**
 * Crisp Nearest-Neighbor Pure 16-Bit Pixel Sprite Loader & Renderer (Native 320x180 V3 Retro!).
 * Features:
 *   - Draws 7-stage gear_sheet (0=Ingot, 1=Shape Blank, 2=Hot, 3=White-Hot, 4=Clean, 5=Defective, 6=Broken)
 *   - Runtime pixel-accurate Pickaxe Tier recoloring for Mining Kaela (wood / iron / gold / diamond / netherite)
 *   - Cached crisp pixel gear icon Data URLs for UI modals!
 */

const PICKAXE_TIER_PALETTE = {
  wood:      { hi: [204, 152, 98],  mid: [138, 86, 48] },
  iron:      { hi: [238, 244, 252], mid: [152, 166, 190] },
  gold:      { hi: [255, 246, 162], mid: [236, 180, 42] },
  diamond:   null, // Native original cyan pickaxe pixels!
  netherite: { hi: [158, 144, 180], mid: [76, 64, 92] },
};

export class SpriteBank {
  constructor() {
    this.manifest = null;
    this.images = new Map();
    this._tintedCache = new Map();
    this._gearIconCache = new Map();
    this._oreIconCache = new Map();
    this.baseDir = "assets/sprites_v3";
    this.pixelScale = 1;
    this.activeVersion = "v3";
    this.loaded = false;
  }

  get canvasWidth() {
    return this.manifest?.canvasWidth || 320;
  }

  get canvasHeight() {
    return this.manifest?.canvasHeight || 180;
  }

  async load(manifestUrl = "assets/sprites_v3/manifest.json", onProgress = null) {
    this.baseDir = manifestUrl.substring(0, manifestUrl.lastIndexOf("/"));
    const resp = await fetch(manifestUrl);
    if (!resp.ok) throw new Error(`Failed to load sprite manifest: ${resp.status}`);
    this.manifest = await resp.json();
    this.pixelScale = this.manifest.pixelScale || 1;
    this.images.clear();
    this._tintedCache.clear();
    this._gearIconCache.clear();
    this._oreIconCache.clear();

    const entries = Object.entries(this.manifest.sheets);
    let done = 0;
    await Promise.all(
      entries.map(([key, info]) => {
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            this.images.set(key, img);
            done++;
            if (onProgress) onProgress(done / entries.length);
            resolve();
          };
          img.onerror = (err) => reject(new Error(`Failed to load ${info.file}: ${err}`));
          img.src = `${this.baseDir}/${info.file}`;
        });
      })
    );
    this.loaded = true;
    return this.manifest;
  }

  getSheetInfo(name) {
    return this.manifest?.sheets?.[name] || null;
  }

  getImage(name) {
    return this.images.get(name) || null;
  }

  /**
   * Returns a pixel-accurate palette-swapped Mining Kaela sprite sheet matching Kaela's equipped pickaxe tier!
   * Only swaps the exact 2 cyan pickaxe blade colors: (122,234,246) and (42,162,184).
   * On `kaela_mine_results`, skips frames 0..1 (where she holds a glowing diamond gem, not a pickaxe).
   */
  _getPickaxeTintedImage(sheetName, tier) {
    const baseImg = this.images.get(sheetName);
    const pal = PICKAXE_TIER_PALETTE[tier];
    if (!baseImg || !pal) return baseImg;

    const cacheKey = `${sheetName}__${tier}`;
    if (this._tintedCache.has(cacheKey)) return this._tintedCache.get(cacheKey);

    const w = baseImg.naturalWidth || baseImg.width;
    const h = baseImg.naturalHeight || baseImg.height;
    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    const octx = off.getContext("2d");
    octx.imageSmoothingEnabled = false;
    octx.drawImage(baseImg, 0, 0);

    const info = this.manifest?.sheets?.[sheetName];
    const skipX = sheetName === "kaela_mine_results" && info ? info.frameWidth * 2 : 0;

    const imgData = octx.getImageData(0, 0, w, h);
    const d = imgData.data;
    for (let y = 0; y < h; y++) {
      for (let x = skipX; x < w; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3] === 0) continue;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        if (r === 122 && g === 234 && b === 246) {
          d[i] = pal.hi[0]; d[i + 1] = pal.hi[1]; d[i + 2] = pal.hi[2];
        } else if (r === 42 && g === 162 && b === 184) {
          d[i] = pal.mid[0]; d[i + 1] = pal.mid[1]; d[i + 2] = pal.mid[2];
        }
      }
    }
    octx.putImageData(imgData, 0, 0);
    this._tintedCache.set(cacheKey, off);
    return off;
  }

  _drawImageSource(ctx, img, info, frameIndex, dx, dy, opts = {}) {
    if (!img || !info) return;

    const fw = info.frameWidth;
    const fh = info.frameHeight;
    const cols = info.cols || info.frames || 1;
    const idx = Math.max(0, Math.min((info.frames || 1) - 1, Math.floor(frameIndex)));
    const sx = (idx % cols) * fw;
    const sy = Math.floor(idx / cols) * fh;

    const scale = opts.scale ?? 1;
    const dw = Math.round(opts.dw ?? fw * scale);
    const dh = Math.round(opts.dh ?? fh * scale);
    const rx = Math.round(dx);
    const ry = Math.round(dy);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

    if (opts.rotation) {
      const cx = rx + dw / 2;
      const cy = ry + dh / 2;
      ctx.translate(cx, cy);
      ctx.rotate(opts.rotation);
      if (opts.flipX) ctx.scale(-1, 1);
      ctx.drawImage(img, sx, sy, fw, fh, -dw / 2, -dh / 2, dw, dh);
    } else if (opts.flipX) {
      ctx.translate(rx + dw, ry);
      ctx.scale(-1, 1);
      ctx.drawImage(img, sx, sy, fw, fh, 0, 0, dw, dh);
    } else {
      ctx.drawImage(img, sx, sy, fw, fh, rx, ry, dw, dh);
    }
    ctx.restore();
  }

  drawFrame(ctx, sheetName, frameIndex, dx, dy, opts = {}) {
    const img = this.images.get(sheetName);
    const info = this.manifest?.sheets?.[sheetName];
    this._drawImageSource(ctx, img, info, frameIndex, dx, dy, opts);
  }

  drawMineFrame(ctx, sheetName, frameIndex, dx, dy, pickaxeTier = "diamond", opts = {}) {
    const img = this._getPickaxeTintedImage(sheetName, pickaxeTier);
    const info = this.manifest?.sheets?.[sheetName];
    this._drawImageSource(ctx, img, info, frameIndex, dx, dy, opts);
  }

  drawVirtual(ctx, sheetName, frameIndex, vx, vy, opts = {}) {
    this.drawFrame(ctx, sheetName, frameIndex, vx, vy, opts);
  }

  drawSword(ctx, swordId, stage, dx, dy, opts = {}) {
    const idx = Math.max(0, Math.min(3, swordId)) * 5 + Math.max(0, Math.min(4, stage));
    this.drawFrame(ctx, "swords_sheet", idx, dx, dy, opts);
  }

  /**
   * Draws any of the 20 Minecraft Gear items across all 7 Forge/Quality stages:
   *   0=Ingot, 1=Shape Blank, 2=Hot, 3=White-Hot, 4=Clean/Masterwork, 5=Defective Cracked, 6=Broken Scrap!
   */
  drawGear(ctx, materialIdx, shapeIdx, stage, dx, dy, opts = {}) {
    const info = this.manifest?.sheets?.gear_sheet;
    const cols = info?.cols || 7;
    const m = Math.max(0, Math.min(3, materialIdx));
    const s = Math.max(0, Math.min(4, shapeIdx));
    const st = Math.max(0, Math.min(cols - 1, stage));
    const row = m * 5 + s;
    this.drawFrame(ctx, "gear_sheet", row * cols + st, dx, dy, opts);
  }

  /**
   * Draws a crisp nearest-neighbor pixel mineral icon from `mine_ores` directly onto the 1280x720 UI canvas!
   */
  drawOreIconUI(uiCtx, iconIdx, dx, dy, size = 24) {
    const img = this.images.get("mine_ores");
    const info = this.manifest?.sheets?.mine_ores;
    if (!img || !info) return;
    const fw = info.frameWidth;
    const fh = info.frameHeight;
    const cols = info.cols || info.frames || 1;
    const idx = Math.max(0, Math.min((info.frames || 1) - 1, Math.floor(iconIdx)));
    const sx = (idx % cols) * fw;
    const sy = Math.floor(idx / cols) * fh;
    uiCtx.save();
    uiCtx.imageSmoothingEnabled = false;
    uiCtx.drawImage(img, sx, sy, fw, fh, Math.round(dx), Math.round(dy), Math.round(size), Math.round(size));
    uiCtx.restore();
  }

  /**
   * Draws a crisp nearest-neighbor pixel gear sprite from `gear_sheet` directly onto the 1280x720 UI canvas!
   */
  drawGearIconUI(uiCtx, materialIdx, shapeIdx, stage, dx, dy, dw = 48, dh = 24) {
    const img = this.images.get("gear_sheet");
    const info = this.manifest?.sheets?.gear_sheet;
    if (!img || !info) return;
    const fw = info.frameWidth;
    const fh = info.frameHeight;
    const cols = info.cols || 7;
    const m = Math.max(0, Math.min(3, materialIdx));
    const s = Math.max(0, Math.min(4, shapeIdx));
    const st = Math.max(0, Math.min(cols - 1, stage));
    const sx = st * fw;
    const sy = (m * 5 + s) * fh;
    uiCtx.save();
    uiCtx.imageSmoothingEnabled = false;
    uiCtx.drawImage(img, sx, sy, fw, fh, Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh));
    uiCtx.restore();
  }

  /**
   * Returns a cached 16x16 crisp pixel data URL for rendering mineral icons inside HTML panels!
   */
  getOreIconDataUrl(iconIdx) {
    if (this._oreIconCache.has(iconIdx)) return this._oreIconCache.get(iconIdx);
    const img = this.images.get("mine_ores");
    const info = this.manifest?.sheets?.mine_ores;
    if (!img || !info) return "";
    const fw = info.frameWidth;
    const fh = info.frameHeight;
    const cols = info.cols || info.frames || 1;
    const idx = Math.max(0, Math.min((info.frames || 1) - 1, Math.floor(iconIdx)));
    const off = document.createElement("canvas");
    off.width = fw;
    off.height = fh;
    const octx = off.getContext("2d");
    octx.imageSmoothingEnabled = false;
    octx.drawImage(img, (idx % cols) * fw, Math.floor(idx / cols) * fh, fw, fh, 0, 0, fw, fh);
    const url = off.toDataURL("image/png");
    this._oreIconCache.set(iconIdx, url);
    return url;
  }

  /**
   * Returns a cached 48x24 crisp pixel data URL for rendering real gear icons inside HTML modals!
   */
  getGearIconDataUrl(materialId, shapeIdx, stage = 4) {
    const matMap = { wood: -1, iron: 0, gold: 1, diamond: 2, netherite: 3 };
    const mIdx = matMap[materialId] ?? 0;
    const key = `${mIdx}_${shapeIdx}_${stage}`;
    if (this._gearIconCache.has(key)) return this._gearIconCache.get(key);

    const img = this.images.get("gear_sheet");
    const info = this.manifest?.sheets?.gear_sheet;
    if (!img || !info) return "";

    const fw = info.frameWidth;
    const fh = info.frameHeight;
    const cols = info.cols || 7;
    const useMat = mIdx < 0 ? 0 : mIdx;
    const st = Math.max(0, Math.min(cols - 1, stage));
    const row = useMat * 5 + Math.max(0, Math.min(4, shapeIdx));
    const sx = st * fw;
    const sy = row * fh;

    const off = document.createElement("canvas");
    off.width = fw;
    off.height = fh;
    const octx = off.getContext("2d");
    octx.imageSmoothingEnabled = false;
    octx.drawImage(img, sx, sy, fw, fh, 0, 0, fw, fh);

    // Warm wood recolor for free Wooden backup tools!
    if (mIdx < 0) {
      const id = octx.getImageData(0, 0, fw, fh);
      const d = id.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] === 0) continue;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        // Iron steel highlights/mids/shades -> oak wood palette
        if (r === 244 && g === 248 && b === 255) { d[i] = 210; d[i + 1] = 160; d[i + 2] = 104; }
        else if (r === 188 && g === 200 && b === 218) { d[i] = 166; d[i + 1] = 112; d[i + 2] = 68; }
        else if (r === 112 && g === 124 && b === 146) { d[i] = 110; d[i + 1] = 68; d[i + 2] = 42; }
      }
      octx.putImageData(id, 0, 0);
    }

    const url = off.toDataURL("image/png");
    this._gearIconCache.set(key, url);
    return url;
  }
}

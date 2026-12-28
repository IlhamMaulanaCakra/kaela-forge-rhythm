/**
 * Crisp Nearest-Neighbor Pure 16-Bit Pixel Sprite Loader & Renderer (Native 320x180 V3 Retro!).
 * Loads assets/sprites_v3/manifest.json and draws exact crisp nearest-neighbor sprites.
 */

export class SpriteBank {
  constructor() {
    this.manifest = null;
    this.images = new Map();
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

  drawFrame(ctx, sheetName, frameIndex, dx, dy, opts = {}) {
    const img = this.images.get(sheetName);
    const info = this.manifest?.sheets?.[sheetName];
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

  drawVirtual(ctx, sheetName, frameIndex, vx, vy, opts = {}) {
    this.drawFrame(ctx, sheetName, frameIndex, vx, vy, opts);
  }

  drawSword(ctx, swordId, stage, dx, dy, opts = {}) {
    const idx = Math.max(0, Math.min(3, swordId)) * 5 + Math.max(0, Math.min(4, stage));
    this.drawFrame(ctx, "swords_sheet", idx, dx, dy, opts);
  }

  drawGear(ctx, materialIdx, shapeIdx, stage, dx, dy, opts = {}) {
    const m = Math.max(0, Math.min(3, materialIdx));
    const s = Math.max(0, Math.min(4, shapeIdx));
    const st = Math.max(0, Math.min(4, stage));
    const row = m * 5 + s;
    this.drawFrame(ctx, "gear_sheet", row * 5 + st, dx, dy, opts);
  }
}

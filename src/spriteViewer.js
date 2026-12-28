/**
 * Built-in Pixel Sprite & Animation Studio Viewer.
 * Lets the player inspect every single sprite sheet and animation frame
 * of Kaela Kovalskia & her Workshop frame-by-frame!
 */

export class SpriteViewer {
  constructor(app) {
    this.app = app;
    this.el = document.getElementById("sprite-viewer-modal");
    this.listEl = document.getElementById("sv-anim-list");
    this.canvas = document.getElementById("sv-canvas");
    this.ctx = this.canvas.getContext("2d");
    this.stripCanvas = document.getElementById("sv-strip");
    this.stripCtx = this.stripCanvas.getContext("2d");
    this.metaEl = document.getElementById("sv-meta");
    this.frameLabelEl = document.getElementById("sv-frame-label");

    this.activeAnim = null;
    this.playing = true;
    this.speed = 1.0;
    this.zoom = 2;
    this.showGrid = false;
    this.frameOffset = 0;
    this.accum = 0;
    this.open = false;

    this._bindEvents();
  }

  _bindEvents() {
    document.getElementById("sv-close").addEventListener("click", () => this.hide());
    document.getElementById("sv-play").addEventListener("click", () => {
      this.playing = !this.playing;
      document.getElementById("sv-play").textContent = this.playing ? "Pause" : "Play";
    });
    document.getElementById("sv-prev").addEventListener("click", () => {
      this.playing = false;
      document.getElementById("sv-play").textContent = "Play";
      this.step(-1);
    });
    document.getElementById("sv-next").addEventListener("click", () => {
      this.playing = false;
      document.getElementById("sv-play").textContent = "Play";
      this.step(1);
    });
    document.getElementById("sv-speed").addEventListener("change", (e) => {
      this.speed = parseFloat(e.target.value);
    });
    document.getElementById("sv-grid").addEventListener("change", (e) => {
      this.showGrid = e.target.checked;
      this.render();
    });

    // Click frame in horizontal strip to jump directly to that frame!
    this.stripCanvas.addEventListener("click", (e) => {
      if (!this.activeAnim) return;
      const rect = this.stripCanvas.getBoundingClientRect();
      const total = this.activeAnim.end - this.activeAnim.start + 1;
      const relX = (e.clientX - rect.left) / rect.width;
      this.frameOffset = Math.max(0, Math.min(total - 1, Math.floor(relX * total)));
      this.playing = false;
      document.getElementById("sv-play").textContent = "Play";
      this.render();
    });
  }

  populate() {
    const anims = this.app.sprites.manifest?.animations || [];
    const titleEl = document.getElementById("sv-title");
    if (titleEl) {
      const sheets = Object.values(this.app.sprites.manifest?.sheets || {});
      const totalFrames = sheets.reduce((acc, s) => acc + (s.frames || 0), 0);
      const verLabel = this.app.sprites.activeVersion === "v4" ? "V4 HI-BIT (640×360)" : "V3 RETRO (320×180)";
      titleEl.textContent = `KAELA'S FORGE — ${verLabel} PURE PIXEL SPRITE STUDIO (${totalFrames} FRAMES • 2025 REDEBUT)`;
    }
    this.listEl.innerHTML = "";
    const groups = new Map();
    for (const a of anims) {
      if (!groups.has(a.category)) groups.set(a.category, []);
      groups.get(a.category).push(a);
    }

    for (const [cat, items] of groups.entries()) {
      const hdr = document.createElement("div");
      hdr.className = "sv-cat";
      hdr.textContent = cat;
      this.listEl.appendChild(hdr);

      for (const a of items) {
        const btn = document.createElement("button");
        btn.className = "sv-item";
        btn.dataset.id = a.id;
        const count = a.end - a.start + 1;
        btn.innerHTML = `<span>${a.label}</span><small>${count}f</small>`;
        btn.addEventListener("click", () => this.select(a));
        this.listEl.appendChild(btn);
      }
    }
    if (anims.length > 0) this.select(anims[0]);
  }

  select(anim) {
    this.activeAnim = anim;
    this.frameOffset = 0;
    this.accum = 0;
    this.playing = true;
    document.getElementById("sv-play").textContent = "Pause";

    for (const el of this.listEl.querySelectorAll(".sv-item")) {
      el.classList.toggle("active", el.dataset.id === anim.id);
    }

    const info = this.app.sprites.getSheetInfo(anim.sheet);
    const total = anim.end - anim.start + 1;
    this.metaEl.textContent = `${info.file}  •  ${info.frameWidth}×${info.frameHeight}px  •  Frames ${anim.start}–${anim.end} (${total}f @ ${anim.fps} FPS)`;
    this.render();
  }

  step(delta) {
    if (!this.activeAnim) return;
    const total = this.activeAnim.end - this.activeAnim.start + 1;
    this.frameOffset = (this.frameOffset + delta + total) % total;
    this.render();
  }

  show() {
    if (!this.listEl.children.length) this.populate();
    this.open = true;
    this.el.classList.remove("hidden");
    this.render();
  }

  hide() {
    this.open = false;
    this.el.classList.add("hidden");
  }

  update(dt) {
    if (!this.open || !this.activeAnim || !this.playing) return;
    const total = this.activeAnim.end - this.activeAnim.start + 1;
    this.accum += dt * this.activeAnim.fps * this.speed;
    if (this.accum >= 1) {
      const steps = Math.floor(this.accum);
      this.accum -= steps;
      this.frameOffset = (this.frameOffset + steps) % total;
      this.render();
    }
  }

  render() {
    if (!this.activeAnim) return;
    const info = this.app.sprites.getSheetInfo(this.activeAnim.sheet);
    const img = this.app.sprites.getImage(this.activeAnim.sheet);
    if (!info || !img) return;

    const absFrame = this.activeAnim.start + this.frameOffset;
    const total = this.activeAnim.end - this.activeAnim.start + 1;
    this.frameLabelEl.textContent = `Frame ${this.frameOffset + 1} / ${total} (Sheet #${absFrame})`;

    // Main preview stage canvas (480x300)
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, cw, ch);
    // Subtle checkerboard backdrop
    for (let y = 0; y < ch; y += 12) {
      for (let x = 0; x < cw; x += 12) {
        ctx.fillStyle = ((x / 12 + y / 12) & 1) === 0 ? "#201729" : "#281d33";
        ctx.fillRect(x, y, 12, 12);
      }
    }

    const scale = Math.max(1, Math.floor(Math.min((cw - 24) / info.frameWidth, (ch - 24) / info.frameHeight)));
    const dw = info.frameWidth * scale;
    const dh = info.frameHeight * scale;
    const dx = Math.floor((cw - dw) / 2);
    const dy = Math.floor((ch - dh) / 2);

    const cols = info.cols || info.frames || 1;
    const sx = (absFrame % cols) * info.frameWidth;
    const sy = Math.floor(absFrame / cols) * info.frameHeight;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, sx, sy, info.frameWidth, info.frameHeight, dx, dy, dw, dh);

    if (this.showGrid && scale >= 2) {
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 1;
      for (let gx = dx; gx <= dx + dw; gx += scale) {
        ctx.beginPath();
        ctx.moveTo(gx + 0.5, dy);
        ctx.lineTo(gx + 0.5, dy + dh);
        ctx.stroke();
      }
      for (let gy = dy; gy <= dy + dh; gy += scale) {
        ctx.beginPath();
        ctx.moveTo(dx, gy + 0.5);
        ctx.lineTo(dx + dw, gy + 0.5);
        ctx.stroke();
      }
    }

    // Horizontal filmstrip of ALL frames in this clip!
    const sw = this.stripCanvas.width;
    const sh = this.stripCanvas.height;
    const sctx = this.stripCtx;
    sctx.clearRect(0, 0, sw, sh);
    sctx.fillStyle = "#171120";
    sctx.fillRect(0, 0, sw, sh);

    const cellW = sw / total;
    sctx.imageSmoothingEnabled = false;
    for (let i = 0; i < total; i++) {
      const fIdx = this.activeAnim.start + i;
      const fit = Math.min((cellW - 8) / info.frameWidth, (sh - 10) / info.frameHeight);
      const fw = Math.round(info.frameWidth * fit);
      const fh = Math.round(info.frameHeight * fit);
      const fx = Math.round(i * cellW + (cellW - fw) / 2);
      const fy = Math.round((sh - fh) / 2);

      if (i === this.frameOffset) {
        sctx.fillStyle = "rgba(255, 224, 116, 0.16)";
        sctx.fillRect(Math.round(i * cellW) + 1, 1, Math.round(cellW) - 2, sh - 2);
      }
      const fsx = (fIdx % cols) * info.frameWidth;
      const fsy = Math.floor(fIdx / cols) * info.frameHeight;
      sctx.drawImage(img, fsx, fsy, info.frameWidth, info.frameHeight, fx, fy, fw, fh);
      sctx.strokeStyle = i === this.frameOffset ? "#ffe074" : "#3b2c4a";
      sctx.lineWidth = i === this.frameOffset ? 2 : 1;
      sctx.strokeRect(Math.round(i * cellW) + 1, 1, Math.round(cellW) - 2, sh - 2);
    }
  }
}

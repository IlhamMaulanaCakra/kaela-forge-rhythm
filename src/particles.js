/**
 * Pure 16-Bit Pixel Particle System (320x180 pixel canvas) +
 * Razor-Sharp Floating Judgment Text Overlay (1280x720 high-DPI UI canvas, exact 4x mapping!).
 */

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.texts = [];
    this.flashes = [];
  }

  clear() {
    this.particles.length = 0;
    this.texts.length = 0;
    this.flashes.length = 0;
  }

  spawnSparks(x, y, count = 16, quality = "perfect") {
    const colors =
      quality === "perfect"
        ? ["#fffce0", "#ffe074", "#ffaa33", "#ff6830"]
        : quality === "good"
        ? ["#ffe074", "#ff8c38", "#e84a3c"]
        : ["#9ba6bd", "#646e85"];

    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * (0.08 + Math.random() * 0.84);
      const spd = (quality === "miss" ? 22 : 48) + Math.random() * (quality === "perfect" ? 92 : 52);
      this.particles.push({
        kind: "spark",
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 4,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (quality === "perfect" ? 18 : 6),
        grav: quality === "miss" ? 45 : 190,
        bounceY: y + 5,
        life: 0.28 + Math.random() * 0.35,
        maxLife: 0.63,
        size: quality === "perfect" && Math.random() < 0.38 ? 2 : 1,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }

  spawnEmber(x, y, boost = 1) {
    this.particles.push({
      kind: "ember",
      x: x + (Math.random() - 0.5) * 32,
      y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.35) * 14 * boost,
      vy: -(10 + Math.random() * 20 * boost),
      grav: -4,
      life: 0.85 + Math.random() * 1.1,
      maxLife: 1.95,
      size: Math.random() < 0.25 ? 2 : 1,
      color: Math.random() < 0.45 ? "#ffdc58" : "#ff7e2e",
    });
  }

  spawnSteamPuffs(x, y, count = 12) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: "steam",
        x: x + (Math.random() - 0.5) * 28,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 18,
        vy: -(16 + Math.random() * 26),
        grav: -6,
        life: 0.68 + Math.random() * 0.55,
        maxLife: 1.23,
        size: 3 + Math.floor(Math.random() * 4),
        color: Math.random() < 0.55 ? "#f4f7ff" : "#c8d6eb",
      });
    }
  }

  spawnSparkles(x, y, count = 10, spreadX = 36, spreadY = 20) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: "star",
        x: x + (Math.random() - 0.5) * spreadX,
        y: y + (Math.random() - 0.5) * spreadY,
        vx: (Math.random() - 0.5) * 14,
        vy: -(8 + Math.random() * 16),
        grav: 0,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        size: 2,
        color: Math.random() < 0.5 ? "#fffce0" : "#ffd66b",
      });
    }
  }

  spawnText(text, x, y, color = "#fffce0", sub = "") {
    this.texts.push({
      text,
      sub,
      x,
      y,
      vy: -16,
      life: 0.78,
      maxLife: 0.78,
      color,
    });
  }

  spawnRing(x, y, color = "#ffe074", maxR = 24) {
    this.flashes.push({ x, y, r: 4, maxR, color, life: 0.28, maxLife: 0.28 });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === "spark" && p.bounceY && p.y > p.bounceY && p.vy > 0) {
        p.y = p.bounceY;
        p.vy *= -0.42;
        p.vx *= 0.72;
      }
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= 0.92;
    }

    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.life -= dt;
      if (f.life <= 0) {
        this.flashes.splice(i, 1);
        continue;
      }
      const prog = 1 - f.life / f.maxLife;
      f.r = 4 + (f.maxR - 4) * (1 - (1 - prog) * (1 - prog));
    }
  }

  /** Render pure pixel particles & rings onto the 320x180 pixel canvas. */
  renderPixels(ctx) {
    ctx.save();
    for (const f of this.flashes) {
      const alpha = Math.max(0, f.life / f.maxLife);
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(Math.round(f.x), Math.round(f.y), Math.round(f.r), 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const p of this.particles) {
      const alpha = Math.min(1, p.life / (p.maxLife * 0.45));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      const rx = Math.round(p.x);
      const ry = Math.round(p.y);
      if (p.kind === "star") {
        ctx.fillRect(rx - 2, ry, 5, 1);
        ctx.fillRect(rx, ry - 2, 1, 5);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(rx, ry, 1, 1);
      } else if (p.kind === "steam") {
        const s = Math.max(1, Math.round(p.size * (0.6 + 0.5 * alpha)));
        ctx.fillRect(rx - Math.floor(s / 2), ry - Math.floor(s / 2), s, s);
      } else {
        ctx.fillRect(rx, ry, p.size, p.size);
      }
    }
    ctx.restore();
  }

  /** Render razor-sharp floating text popups onto the 1280x720 high-DPI UI overlay canvas (4x scale)! */
  renderTextsUI(uiCtx, scale = 1) {
    uiCtx.save();
    uiCtx.textAlign = "center";
    uiCtx.textBaseline = "middle";
    const mainPx = Math.round(26 * scale);
    const subPx = Math.round(15 * scale);
    const strokeW = Math.round(5 * scale);
    const subOffset = Math.round(22 * scale);

    for (const t of this.texts) {
      const alpha = Math.min(1, t.life / (t.maxLife * 0.42));
      uiCtx.globalAlpha = alpha;
      const rx = Math.round(t.x * 4);
      const ry = Math.round(t.y * 4);

      uiCtx.font = `900 ${mainPx}px "Segoe UI", system-ui, sans-serif`;
      uiCtx.lineWidth = strokeW;
      uiCtx.lineJoin = "round";
      uiCtx.strokeStyle = "#181122";
      uiCtx.strokeText(t.text, rx, ry);
      uiCtx.fillStyle = t.color;
      uiCtx.fillText(t.text, rx, ry);

      if (t.sub) {
        uiCtx.font = `800 ${subPx}px "Segoe UI", system-ui, sans-serif`;
        uiCtx.lineWidth = Math.max(3, Math.round(4 * scale));
        uiCtx.strokeText(t.sub, rx, ry + subOffset);
        uiCtx.fillStyle = "#fff3e0";
        uiCtx.fillText(t.sub, rx, ry + subOffset);
      }
    }
    uiCtx.restore();
  }
}

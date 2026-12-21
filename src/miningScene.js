/**
 * Daytime 2D Flat Minecraft-Style Cave Mining Rhythm Stage (Native 320x180 V3 Retro Pure 16-Bit Pixel Art!).
 * Plays "Time to Explore!" (126.000 BPM, exact analyzed timing).
 *
 * Strictly 1-Button (SPACE / Z / Left-Click):
 *   - Tap on Beat:        Multi-hit Pickaxe Mining (same spot 2-4x w/ 16x16 Minecraft crack stages -> SHATTER & walk right!)
 *   - Tap on Dark Cue:    Place a flickering Wall Torch when the tunnel gets dark (single torch hand-off — zero duplicate!)
 *   - Hold & Release:     Two-Handed Heavy Overhead Pickaxe Power-Charge -> Release on DING for a MASSIVE Cleave shattering dense Ore Veins!
 */
import { ParticleSystem } from "./particles.js";
import {
  MINE_BIOMES,
  MINE_TOTAL_BEATS,
  mineBeatToSec,
  mineSecToBeat,
  buildMiningBeatmap,
} from "./miningBeatmap.js";

const PERFECT_WIN = 0.072;
const GOOD_WIN = 0.155;
const RELEASE_WIN = 0.175;

const TILE = 16;          // Native 16x16 authentic Minecraft blocks on 320x180 V3 Retro canvas!
const TUNNEL_TOP = 3;     // rows 0..2 solid ceiling
const TUNNEL_BOT = 8;     // rows 3..8 open tunnel; rows 9..11 solid stone floor (y=144..180)!
const KAELA_X = 88;       // 80x80 V3 Mining Kaela -> feet at y=68+76=144 flush on floor!
const KAELA_Y = 68;
const ACTIVE_COL_X = 144; // Active rock/ore block face directly touching Kaela's pickaxe impact!

export class MiningScene {
  constructor(app) {
    this.app = app;
    this.particles = new ParticleSystem();

    this.biomeId = 0;
    this.biome = MINE_BIOMES[0];
    this.notes = [];
    this.columns = [];

    this.started = false;
    this.paused = false;
    this.finished = false;
    this.resultShown = false;
    this.fadeOutTriggered = false;

    this.songSec = 0;
    this.songBeat = 0;
    this.localTime = 0;

    // 2D Cave Scroll & World Progression (in columns)
    this.currentCol = 0;
    this.visualCol = 0;
    this.placedTorches = [-4, -1];
    this.pendingTorchCol = null; // Placed right on frame 2 of torch_hit so there are NEVER 2 torches at once!
    this.darkness = 0;
    this.torchFlash = 0;
    this.darkTripTimer = 0;

    this.poppedOres = [];
    this.oresCollected = [0, 0, 0];

    // Rhythm Scoring & State
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.counts = { perfect: 0, early: 0, late: 0, miss: 0 };
    this.recentDeltas = [];

    this.action = null; // swing_hit | swing_miss | vein_cleave | vein_miss | torch_hit | torch_miss | find_ore
    this.actionTimer = 0;
    this.actionDuration = 0;
    this.activeHoldNote = null;

    this.shakeTimer = 0;
    this.shakeMag = 0;
    this.fadeIn = 1.0;
    this.toast = { title: "", subtitle: "", timer: 0 };
    this.earnedRank = "S";
    this.resultAnimTime = 0;
  }

  enter(biomeId = 0) {
    this.biomeId = Math.max(0, Math.min(3, biomeId));
    const built = buildMiningBeatmap(this.biomeId);
    this.biome = built.biome;
    this.notes = built.notes;
    this.columns = built.columns;

    this.particles.clear();
    this.started = false;
    this.paused = false;
    this.finished = false;
    this.resultShown = false;
    this.fadeOutTriggered = false;

    this.songSec = 0;
    this.songBeat = 0;
    this.localTime = 0;

    this.currentCol = 0;
    this.visualCol = -2.2;
    this.placedTorches = [-4, -1];
    this.pendingTorchCol = null;
    this.darkness = 0;
    this.torchFlash = 0;
    this.darkTripTimer = 0;

    this.poppedOres = [];
    this.oresCollected = [0, 0, 0];

    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.counts = { perfect: 0, early: 0, late: 0, miss: 0 };
    this.recentDeltas = [];

    this.action = null;
    this.actionTimer = 0;
    this.activeHoldNote = null;
    this.shakeTimer = 0;
    this.fadeIn = 1.0;
    this.resultAnimTime = 0;
    this.toast = {
      title: `DAYTIME EXPEDITION  •  ${this.biome.name.toUpperCase()}`,
      subtitle: this.biome.subtitle,
      timer: 4.8,
    };

    this.app.audio.startBGM(0, "mining");
    this.started = true;
  }

  exit() {
    this.app.audio.stopBGM();
  }

  togglePause() {
    if (this.resultShown) return;
    this.paused = !this.paused;
    if (this.paused) this.app.audio.pauseBGM();
    else this.app.audio.resumeBGM();
    this.app.updatePauseUI(this.paused);
  }

  handleKeyDown(e) {
    if (e.repeat) return;
    const code = e.code;

    if (code === "Escape" || code === "KeyP") {
      if (this.resultShown) this.returnToHub();
      else this.togglePause();
      return;
    }

    if (this.resultShown) {
      if (code === "Space" || code === "Enter") {
        this.app.audio.playUISelect(true);
        this.returnToHub();
      }
      return;
    }

    if (this.paused) return;
    if (code === "Space" || code === "KeyZ" || code === "KeyJ" || code === "Enter") {
      this.onPrimaryPress();
    }
  }

  handleKeyUp(e) {
    if (this.paused || this.resultShown) return;
    const code = e.code;
    if (code === "Space" || code === "KeyZ" || code === "KeyJ" || code === "Enter") {
      this.onPrimaryRelease();
    }
  }

  handlePointerDown() {
    if (this.paused || this.resultShown) return;
    this.onPrimaryPress();
  }

  handlePointerUp() {
    if (this.paused || this.resultShown) return;
    this.onPrimaryRelease();
  }

  // ==================== 1-BUTTON INPUT & JUDGMENT ====================

  onPrimaryPress() {
    if (!this.started || this.finished) return;
    if (this.activeHoldNote) return;

    const nowSec = this.songSec;
    let best = null;
    let bestAbs = Infinity;

    for (const n of this.notes) {
      if (n.state !== "upcoming") continue;
      const dt = nowSec - mineBeatToSec(n.beat);
      const adt = Math.abs(dt);
      if (adt <= GOOD_WIN && adt < bestAbs) {
        best = { note: n, delta: dt };
        bestAbs = adt;
      }
    }

    if (!best) {
      this.app.audio.playPickaxeHit("miss");
      this._setAction("swing_miss", 0.22);
      return;
    }

    const { note, delta } = best;
    const quality = Math.abs(delta) <= PERFECT_WIN ? "perfect" : delta < 0 ? "early" : "late";

    if (note.type === "vein") {
      // Begin Two-Handed Overhead Power-Charge (ZERO premature rock cracking!)
      note.state = "holding";
      note.judgment = quality;
      note.deltaMs = Math.round(delta * 1000);
      this.activeHoldNote = note;
      this.app.audio.startVeinLoop();
      this._recordHit(quality, delta, ACTIVE_COL_X, 98, "CHARGE!");
      this.particles.spawnSparkles(116, 84, 5, 16, 12);
      return;
    }

    note.state = "hit";
    note.judgment = quality;
    note.deltaMs = Math.round(delta * 1000);

    if (note.type === "torch") {
      this._resolveTorchHit(note, quality, delta);
    } else {
      this._resolveMineHit(note, quality, delta);
    }
  }

  onPrimaryRelease() {
    if (!this.activeHoldNote) return;
    const note = this.activeHoldNote;
    this.activeHoldNote = null;

    const delta = this.songSec - mineBeatToSec(note.endBeat);
    const absD = Math.abs(delta);

    if (absD <= RELEASE_WIN) {
      const quality = absD <= PERFECT_WIN * 1.15 ? "perfect" : delta < 0 ? "early" : "late";
      note.state = "hit";
      note.judgment = quality;
      this.app.audio.playVeinShatter(quality);
      this._spawnBlockChips(20, true);
      this._breakColumn(note.colIndex, true);
      // Heavy Overhead Cleave frame (0.20s) followed seamlessly by Ore Discovery Smirk!
      this._setAction("vein_cleave", 0.56);
      this.shakeTimer = 0.22;
      this.shakeMag = 3.2;
      this._recordHit(quality, delta, ACTIVE_COL_X, 96, "CLEAVE!");
    } else {
      note.state = "miss";
      note.judgment = "miss";
      this.app.audio.playVeinShatter("miss");
      this._breakColumn(note.colIndex, false);
      this._setAction("vein_miss", 0.34);
      this._recordMiss(ACTIVE_COL_X, 102, delta < 0 ? "TOO EARLY!" : "TOO LATE!");
    }
  }

  _resolveMineHit(note, quality, delta) {
    const colObj = this.columns[note.colIndex];
    if (colObj) {
      colObj.hitsDone = Math.min(colObj.hitsTotal, colObj.hitsDone + 1);
      colObj.shakeTimer = 0.14;
    }

    const isOre = note.oreTier >= 0;
    this.app.audio.playPickaxeHit(quality, note.isBreak, isOre);
    this._spawnBlockChips(note.isBreak ? 14 : 7, isOre);

    if (note.isBreak) {
      this._breakColumn(note.colIndex, true);
      this.shakeTimer = 0.13;
      this.shakeMag = quality === "perfect" ? 2.5 : 1.5;
      if (isOre) {
        this._setAction("find_ore", 0.42);
        const oreName = this.biome.oreNames[note.oreTier];
        this._recordHit(quality, delta, ACTIVE_COL_X, 98, `+${oreName.toUpperCase()}!`);
      } else {
        this._setAction("swing_hit", 0.28);
        this._recordHit(quality, delta, ACTIVE_COL_X, 104);
      }
    } else {
      this.shakeTimer = 0.08;
      this.shakeMag = 1.2;
      this._setAction("swing_hit", 0.26);
      this._recordHit(quality, delta, ACTIVE_COL_X, 108);
    }
  }

  _resolveTorchHit(note, quality, delta) {
    this.app.audio.playTorchPlace(quality);
    // Queue mounting the permanent wall torch right when frame 2 slaps the wall (zero duplicate held+wall torch!)
    this.pendingTorchCol = Math.max(0, this.currentCol - 1);
    this.darkness = 0;
    this.torchFlash = 0.42;
    this._setAction("torch_hit", 0.44);
    this.particles.spawnSparks(136, 94, 12, "perfect");
    this._recordHit(quality, delta, 134, 86, "TORCH LIT!");
  }

  _breakColumn(colIndex, collectOre = true) {
    const colObj = this.columns[colIndex];
    if (!colObj || colObj.broken) return;
    colObj.broken = true;
    colObj.hitsDone = colObj.hitsTotal;

    if (colIndex >= this.currentCol) {
      this.currentCol = colIndex + 1;
    }

    if (collectOre && colObj.oreTier >= 0) {
      const count = colObj.oreTier === 2 ? 3 : 1;
      this.oresCollected[colObj.oreTier] += count;
      const iconIdx = this.biome.oreIcons[colObj.oreTier];
      for (let i = 0; i < count; i++) {
        this.poppedOres.push({
          iconIdx,
          x: ACTIVE_COL_X + 4 + (Math.random() - 0.5) * 8,
          y: 112 + (Math.random() - 0.5) * 8,
          vx: -24 - Math.random() * 24,
          vy: -68 - Math.random() * 34,
          life: 0,
          maxLife: 0.72 + i * 0.08,
        });
      }
      this.particles.spawnSparkles(ACTIVE_COL_X + 6, 114, colObj.oreTier === 2 ? 14 : 7, 22, 18);
    }
  }

  _spawnBlockChips(count, isOre) {
    this.particles.spawnSparks(ACTIVE_COL_X + 3, 118, count, isOre ? "perfect" : "good");
  }

  _setAction(name, dur) {
    this.action = name;
    this.actionTimer = 0;
    this.actionDuration = dur;
  }

  _recordHit(quality, delta, vx, vy, customText = null) {
    this.counts[quality]++;
    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    const pts = quality === "perfect" ? 100 : 65;
    this.score += pts + Math.min(50, this.combo * 2);

    this.recentDeltas.push({ delta, quality });
    if (this.recentDeltas.length > 10) this.recentDeltas.shift();

    const label = customText || (quality === "perfect" ? "PERFECT!" : quality === "early" ? "EARLY" : "LATE");
    const color = quality === "perfect" ? "#ffe074" : quality === "early" ? "#84e8ff" : "#ff9b54";
    this.particles.spawnText(label, vx, vy, color);
  }

  _recordMiss(vx, vy, label = "MISS") {
    this.counts.miss++;
    this.combo = 0;
    this.particles.spawnText(label, vx, vy, "#ff6874");
  }

  // ==================== UPDATE LOOP ====================

  update(dt) {
    if (!this.started || this.paused) return;
    this.localTime += dt;
    if (this.fadeIn > 0) this.fadeIn = Math.max(0, this.fadeIn - dt * 2.2);
    if (this.toast.timer > 0) this.toast.timer = Math.max(0, this.toast.timer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.torchFlash > 0) this.torchFlash = Math.max(0, this.torchFlash - dt);
    if (this.darkTripTimer > 0) this.darkTripTimer = Math.max(0, this.darkTripTimer - dt);

    if (this.resultShown) {
      this.resultAnimTime += dt;
      this.particles.update(dt);
      return;
    }

    this.songSec = this.app.audio.getSongTime();
    this.songBeat = mineSecToBeat(this.songSec);

    if (this.action) {
      this.actionTimer += dt;
      // Mount the permanent wall torch cleanly on frame 2 of torch_hit (exact slap moment!)
      if (this.action === "torch_hit" && this.pendingTorchCol !== null && this.actionTimer >= 0.11) {
        if (!this.placedTorches.includes(this.pendingTorchCol)) {
          this.placedTorches.push(this.pendingTorchCol);
        }
        this.pendingTorchCol = null;
      }
      if (this.actionTimer >= this.actionDuration) {
        if (this.pendingTorchCol !== null) {
          if (!this.placedTorches.includes(this.pendingTorchCol)) this.placedTorches.push(this.pendingTorchCol);
          this.pendingTorchCol = null;
        }
        this.action = null;
      }
    }

    // Smoothly auto-walk Kaela rightward between rock columns!
    const targetCol = this.songBeat < 8 ? Math.min(0, -2.2 + (this.songBeat / 8) * 2.2) : this.currentCol;
    const diff = targetCol - this.visualCol;
    if (Math.abs(diff) > 0.005) {
      this.visualCol += diff * Math.min(1, dt * 7.5);
    } else {
      this.visualCol = targetCol;
    }

    // Active Two-Handed Power-Charge pitch & sparkle aura!
    if (this.activeHoldNote) {
      const n = this.activeHoldNote;
      const dur = Math.max(0.1, n.endBeat - n.beat);
      const prog = (this.songBeat - n.beat) / dur;
      this.app.audio.updateVeinPitch(prog);
      if (Math.random() < dt * 10) {
        this.particles.spawnSparkles(112, 82, 1, 14, 12);
      }
      if (!n.dingPlayed && this.songBeat >= n.endBeat - 0.04) {
        n.dingPlayed = true;
        this.app.audio.playCue("vein_ding");
        this.particles.spawnSparkles(112, 78, 6, 18, 14);
      }
      if (this.songSec > mineBeatToSec(n.endBeat) + RELEASE_WIN) {
        this.activeHoldNote = null;
        n.state = "miss";
        n.judgment = "miss";
        this.app.audio.playVeinShatter("miss");
        this._breakColumn(n.colIndex, false);
        this._setAction("vein_miss", 0.34);
        this._recordMiss(ACTIVE_COL_X, 102, "OVERCHARGED!");
      }
    }

    // Dynamic Cave Darkness approaching upcoming Torch notes!
    let targetDark = this.darkTripTimer > 0 ? 0.52 : 0;
    for (const n of this.notes) {
      if (n.type === "torch" && n.state === "upcoming") {
        if (this.songBeat >= n.darkStartBeat && this.songBeat <= n.beat + 1.0) {
          const prog = Math.max(0, Math.min(1, (this.songBeat - n.darkStartBeat) / Math.max(1, n.beat - n.darkStartBeat)));
          targetDark = Math.max(targetDark, prog * 0.84);
        }
      }
    }
    this.darkness += (targetDark - this.darkness) * Math.min(1, dt * 6.5);

    // Melatonin audio cues & auto-miss expiration
    for (const n of this.notes) {
      if (n.state !== "upcoming") continue;
      const beatsUntil = n.beat - this.songBeat;

      if (!n.cuePlayed0 && beatsUntil <= n.cueBeats && beatsUntil > 0.3) {
        n.cuePlayed0 = true;
        if (n.type === "torch") this.app.audio.playCue("torch_cue", 0);
        else if (n.type === "vein") this.app.audio.playCue("vein_start");
        else if (n.hitIndex === 0) this.app.audio.playCue("mine_tick", 0);
      }
      if (!n.cuePlayed1 && beatsUntil <= 1.0 && beatsUntil > 0.15) {
        n.cuePlayed1 = true;
        if (n.type === "torch") this.app.audio.playCue("torch_cue", 1);
        else if (n.type === "mine" && n.hitIndex === 0) this.app.audio.playCue("mine_tick", 1);
      }

      if (this.songSec > mineBeatToSec(n.beat) + GOOD_WIN) {
        n.state = "miss";
        n.judgment = "miss";
        if (n.type === "torch") {
          this.app.audio.playTorchPlace("miss");
          this.darkTripTimer = 1.6;
          this._setAction("torch_miss", 0.38);
          this._recordMiss(134, 92, "DARK TRIP!");
        } else {
          this.app.audio.playPickaxeHit("miss");
          if (n.isBreak) this._breakColumn(n.colIndex, false);
          this._setAction("swing_miss", 0.28);
          this._recordMiss(ACTIVE_COL_X, 104, "MISS");
        }
      }
    }

    // Popped flying ore items!
    for (let i = this.poppedOres.length - 1; i >= 0; i--) {
      const o = this.poppedOres[i];
      o.life += dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.vy += 190 * dt;
      if (o.life >= o.maxLife) this.poppedOres.splice(i, 1);
    }

    for (const colObj of this.columns) {
      if (colObj.shakeTimer > 0) colObj.shakeTimer = Math.max(0, colObj.shakeTimer - dt);
    }

    this.particles.update(dt);

    if (!this.fadeOutTriggered && this.songBeat >= MINE_TOTAL_BEATS - 1) {
      this.fadeOutTriggered = true;
      this.app.audio.fadeOutBGM(1.8);
    }
    if (!this.finished && this.songBeat >= MINE_TOTAL_BEATS + 3.5) {
      this._finishExpedition();
    }
  }

  _finishExpedition() {
    this.finished = true;
    this.resultShown = true;
    this.app.audio.stopBGM();
    this.app.audio.playSwordComplete();

    const summary = this.getResultSummary();
    this.earnedRank = summary.rank;
    this.app.updateResultsUI(summary);
  }

  getResultSummary() {
    const total = Math.max(1, this.notes.length);
    const weighted = this.counts.perfect + (this.counts.early + this.counts.late) * 0.7;
    const accuracy = Math.round((weighted / total) * 100);
    const rank = accuracy >= 90 ? "S" : accuracy >= 78 ? "A" : accuracy >= 60 ? "B" : "C";
    const totalOres = this.oresCollected[0] + this.oresCollected[1] + this.oresCollected[2];

    return {
      stage: "mining",
      biomeId: this.biomeId,
      biomeName: this.biome.name,
      swordName: this.biome.swordName,
      rank,
      score: this.score,
      accuracy,
      maxCombo: this.maxCombo,
      oresCollected: [...this.oresCollected],
      totalOres,
      counts: { ...this.counts },
    };
  }

  returnToHub() {
    this.app.returnToHub(this.resultShown ? this.getResultSummary() : null);
  }

  _getApproachingCueNote() {
    let best = null;
    for (const n of this.notes) {
      if (n.state !== "upcoming") continue;
      const beatsUntil = n.beat - this.songBeat;
      if (beatsUntil <= n.cueBeats && beatsUntil >= -0.35) {
        if (!best || beatsUntil < best.beatsUntil) {
          best = { note: n, beatsUntil };
        }
      }
    }
    return best;
  }

  // ==================== NATIVE 320x180 V3 RETRO CAVE RENDERING ====================

  render(ctx) {
    const sprites = this.app.sprites;

    ctx.save();
    if (this.shakeTimer > 0) {
      const sx = Math.round((Math.random() - 0.5) * 2 * this.shakeMag);
      const sy = Math.round((Math.random() - 0.5) * 2 * this.shakeMag);
      ctx.translate(sx, sy);
    }

    ctx.fillStyle = this.biome.bgColor;
    ctx.fillRect(0, 0, 320, 180);

    const minCol = Math.floor(this.visualCol - ACTIVE_COL_X / TILE) - 2;
    const maxCol = Math.ceil(this.visualCol + (320 - ACTIVE_COL_X) / TILE) + 2;

    // 1. Native 16x16 Minecraft-Style Cave Tunnel Grid!
    for (let c = minCol; c <= maxCol; c++) {
      const sx = Math.round(ACTIVE_COL_X + (c - this.visualCol) * TILE);

      // Ceiling (0..2) & Floor (9..11)
      for (let r = 0; r < 12; r++) {
        if (r >= TUNNEL_TOP && r <= TUNNEL_BOT) continue;
        const hash = Math.abs((c * 37 + r * 17) ^ (c * 11));
        let tIdx = this.biome.stoneTile;
        if (r === 9 && hash % 7 === 0) tIdx = this.biome.floorAccentTile;
        else if (hash % 11 === 0) tIdx = this.biome.oreTiles[0];
        sprites.drawFrame(ctx, "cave_tiles", tIdx, sx, r * TILE);
      }

      // Recessed Back Wall (rows 3..8)
      for (let r = TUNNEL_TOP; r <= TUNNEL_BOT; r++) {
        sprites.drawFrame(ctx, "cave_tiles", this.biome.wallTile, sx, r * TILE);
      }

      // Oak Mineshaft Arches in open tunnel
      const isOpen = c < 0 || (c < this.columns.length && this.columns[c].broken);
      if (isOpen && ((c % 5) + 5) % 5 === 2) {
        for (let r = TUNNEL_TOP; r <= TUNNEL_BOT; r++) {
          sprites.drawFrame(ctx, "cave_tiles", 20, sx, r * TILE);
        }
      }
      if (isOpen) {
        sprites.drawFrame(ctx, "cave_tiles", 21, sx, TUNNEL_TOP * TILE);
      }

      // Unmined Solid Rock & Ore Wall ahead of Kaela!
      if (c >= 0) {
        const colObj = c < this.columns.length ? this.columns[c] : null;
        const solid = colObj ? !colObj.broken : true;
        if (solid) {
          const jitterX = colObj && colObj.shakeTimer > 0 ? Math.round((Math.random() - 0.5) * 2) : 0;
          for (let r = TUNNEL_TOP; r <= TUNNEL_BOT; r++) {
            const isTargetRow = (r === 7);
            let tIdx = this.biome.stoneTile;
            if (colObj && isTargetRow) {
              tIdx = colObj.tileIdx;
            } else if (colObj && r === 6 && colObj.oreTier >= 1) {
              tIdx = colObj.tileIdx;
            } else if (((c * 13 + r * 29) & 15) === 0) {
              tIdx = this.biome.oreTiles[0];
            }
            sprites.drawFrame(ctx, "cave_tiles", tIdx, sx + jitterX, r * TILE);

            // Progressive Minecraft Crack Overlay ONLY from actual pickaxe hits (never premature cracks during windup!)
            if (colObj && (isTargetRow || (r === 6 && colObj.oreTier >= 1)) && colObj.hitsDone > 0) {
              const crackFrame = Math.min(4, Math.ceil((colObj.hitsDone / Math.max(1, colObj.hitsTotal)) * 4));
              sprites.drawFrame(ctx, "mine_cracks", crackFrame, sx + jitterX, r * TILE);
            }
          }

          // Shimmering Energy Pulse on Active Dense Ore Vein (brightens while Kaela charges her heavy pickaxe cleave!)
          if (colObj && colObj.isVein && c === this.currentCol) {
            const charging = this.activeHoldNote && this.activeHoldNote.colIndex === c;
            const pulse = charging ? 0.55 + 0.35 * Math.sin(this.localTime * 18) : 0.28 + 0.25 * Math.sin(this.localTime * 8);
            ctx.fillStyle = `rgba(255, 242, 148, ${pulse})`;
            ctx.fillRect(sx + 3 + jitterX, 7 * TILE + 3, 2, 2);
            ctx.fillRect(sx + 10 + jitterX, 7 * TILE + 9, 2, 2);
            ctx.fillRect(sx + 7 + jitterX, 6 * TILE + 7, 2, 2);
            if (charging) {
              ctx.strokeStyle = `rgba(255, 248, 190, ${pulse})`;
              ctx.lineWidth = 1;
              ctx.strokeRect(sx + 0.5, 6 * TILE + 0.5, TILE - 1, TILE * 2 - 1);
            }
          }
        }
      }
    }

    // 2. Flickering Mounted Wall Torches!
    const torchFrame = Math.floor(this.localTime * 8) % 4;
    for (const tc of this.placedTorches) {
      const tx = Math.round(ACTIVE_COL_X + (tc - this.visualCol) * TILE);
      if (tx < -24 || tx > 344) continue;
      const grad = ctx.createRadialGradient(tx + 8, 89, 4, tx + 8, 89, 54);
      grad.addColorStop(0, "rgba(255, 186, 72, 0.28)");
      grad.addColorStop(1, "rgba(255, 130, 32, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(tx - 48, 35, 112, 108);
      sprites.drawFrame(ctx, "mine_torch", torchFrame, tx, 80);
    }

    // 3. Native 80x80 V3 Retro Mining Kaela (Coat ON, unclipped overhead Power-Charge!)
    const cue = this._getApproachingCueNote();
    const pose = this._resolveKaelaPose(cue);
    sprites.drawFrame(ctx, pose.sheet, pose.frame, KAELA_X, KAELA_Y);

    // 4. Popped Collectible 16x16 Ore Drops!
    for (const o of this.poppedOres) {
      sprites.drawFrame(ctx, "mine_ores", o.iconIdx, o.x, o.y);
    }

    // 5. Pixel Sparks & Stone Chips
    this.particles.renderPixels(ctx);

    // 6. Dynamic Cave Darkness Vignette!
    if (this.darkness > 0.02) {
      const rad = ctx.createRadialGradient(120, 112, 22, 120, 112, 170);
      rad.addColorStop(0, `rgba(10, 8, 22, ${this.darkness * 0.32})`);
      rad.addColorStop(0.55, `rgba(8, 6, 18, ${this.darkness * 0.82})`);
      rad.addColorStop(1, `rgba(6, 4, 14, ${Math.min(0.95, this.darkness * 1.08)})`);
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, 320, 180);
    }

    if (this.torchFlash > 0) {
      ctx.fillStyle = `rgba(255, 224, 130, ${this.torchFlash * 0.45})`;
      ctx.fillRect(0, 0, 320, 180);
    }

    if (this.fadeIn > 0) {
      ctx.fillStyle = `rgba(18, 12, 26, ${this.fadeIn})`;
      ctx.fillRect(0, 0, 320, 180);
    }
    ctx.restore();
  }

  _resolveKaelaPose(cue) {
    if (this.resultShown) {
      const f = Math.floor(this.resultAnimTime * 3.5) % 2;
      if (this.earnedRank === "S") return { sheet: "kaela_mine_results", frame: f };
      if (this.earnedRank === "A" || this.earnedRank === "B") return { sheet: "kaela_mine_results", frame: 2 + f };
      return { sheet: "kaela_mine_results", frame: 4 + f };
    }

    // Active Two-Handed Overhead Pickaxe Power-Charge!
    if (this.activeHoldNote && this.activeHoldNote.state === "holding") {
      const beatsLeft = this.activeHoldNote.endBeat - this.songBeat;
      if (beatsLeft <= 0.36) return { sheet: "kaela_mine_charge", frame: 3 }; // Peak white-gold DING gleam!
      return { sheet: "kaela_mine_charge", frame: 1 + (Math.floor(this.localTime * 8) % 2) };
    }

    // Active hit/cleave/torch/discovery animation!
    if (this.action) {
      const p = Math.min(0.999, this.actionTimer / Math.max(0.05, this.actionDuration));
      if (this.action === "vein_cleave") {
        // Massive Overhead Cleave (0..0.38) -> Proud Ore Discovery Smirk (0.38..1.0)!
        if (p < 0.38) return { sheet: "kaela_mine_charge", frame: 4 };
        const ff = Math.min(3, Math.floor(((p - 0.38) / 0.62) * 4));
        return { sheet: "kaela_mine_find", frame: ff };
      }
      if (this.action === "swing_hit") {
        const seq = [3, 4, 4, 5];
        return { sheet: "kaela_mine_swing", frame: seq[Math.floor(p * seq.length)] };
      }
      if (this.action === "swing_miss" || this.action === "vein_miss") {
        return { sheet: "kaela_mine_swing", frame: 6 };
      }
      if (this.action === "torch_hit") {
        // Frame 1 (reach w/ lit torch) -> Frame 2 (hand on mounted wall torch — zero double torch!) -> Frame 3 (cool nod)!
        const f = p < 0.24 ? 1 : p < 0.68 ? 2 : 3;
        return { sheet: "kaela_mine_torch", frame: f };
      }
      if (this.action === "torch_miss") return { sheet: "kaela_mine_torch", frame: 4 };
      if (this.action === "find_ore") {
        return { sheet: "kaela_mine_find", frame: Math.min(3, Math.floor(p * 4)) };
      }
    }

    // Approaching Cue Windup!
    if (cue) {
      const { note, beatsUntil } = cue;
      const prog = 1 - Math.max(0, beatsUntil) / Math.max(0.5, note.cueBeats);
      if (note.type === "torch") {
        return { sheet: "kaela_mine_torch", frame: prog > 0.65 ? 1 : 0 };
      }
      if (note.type === "vein") {
        return { sheet: "kaela_mine_charge", frame: 0 };
      }
      return { sheet: "kaela_mine_swing", frame: Math.min(2, Math.floor(prog * 3)) };
    }

    const walking = Math.abs(this.currentCol - this.visualCol) > 0.08 || this.songBeat < 8;
    if (walking) {
      const wf = Math.floor(this.songBeat * 2.5) % 8;
      return { sheet: "kaela_mine_walk", frame: ((wf % 8) + 8) % 8 };
    }
    return { sheet: "kaela_mine_walk", frame: Math.floor(this.songBeat) % 2 === 0 ? 0 : 4 };
  }

  getMobileCueState() {
    const oreSummary = `${this.biome.oreNames[0]}: ${this.oresCollected[0]}  •  ${this.biome.oreNames[1]}: ${this.oresCollected[1]}  •  ${this.biome.oreNames[2]}: ${this.oresCollected[2]}`;
    let cueText = "TAP / HOLD ON THE BEAT!";
    let cueTone = "";
    let holdProgress = null;
    let holding = false;

    if (this.activeHoldNote && this.activeHoldNote.state === "holding") {
      holding = true;
      const n = this.activeHoldNote;
      const dur = Math.max(0.1, n.endBeat - n.beat);
      const prog = Math.max(0, Math.min(1, (this.songBeat - n.beat) / dur));
      holdProgress = prog;
      if (prog >= 0.84) {
        cueText = "RELEASE NOW TO CLEAVE!";
        cueTone = "cue-release";
      } else {
        cueText = "HOLDING — CHARGING PICKAXE...";
        cueTone = "cue-gold";
      }
    } else {
      const cue = this._getApproachingCueNote();
      if (cue && (this.app.settings.practiceMode || Boolean(cue.note.label) || cue.note.type === "torch")) {
        const n = cue.note;
        if (n.type === "torch") {
          cueText = "TAP NOW — PLACE TORCH!";
          cueTone = "cue-orange";
        } else if (n.type === "vein") {
          cueText = `HOLD & RELEASE — CLEAVE ${this.biome.oreNames[2].toUpperCase()}!`;
          cueTone = "cue-gold";
        } else if (n.isBreak) {
          cueText = `TAP — BREAK BLOCK! (${n.hitTotal}/${n.hitTotal})`;
          cueTone = "cue-gold";
        } else {
          cueText = `TAP — MINE BLOCK (${n.hitIndex + 1}/${n.hitTotal})`;
          cueTone = "cue-cyan";
        }
      } else if (this.songBeat < 8) {
        cueText = "ENTERING CAVE — GET READY!";
        cueTone = "cue-cyan";
      }
    }

    return {
      title: this.biome.name.toUpperCase(),
      sub: oreSummary,
      score: this.score,
      combo: this.combo,
      cueText,
      cueTone,
      holdProgress,
      holding,
      padMain: holding ? "HOLDING — RELEASE ON DING!" : "TAP / HOLD TO MINE",
      padSub: "Tap to Mine & Torch • Hold → Release for Ore Veins",
    };
  }

  // ==================== 1280x720 RAZOR-SHARP UI OVERLAY (exact 4x map!) ====================

  renderUI(uiCtx) {
    const compact = this.app.isCompactPortrait();
    this.particles.renderTextsUI(uiCtx, compact ? 1.32 : 1);
    if (this.resultShown) return;

    const cue = this._getApproachingCueNote();
    const practice = this.app.settings.practiceMode;

    // 1. Active Power-Charge Gauge directly above Kaela & Dense Ore Vein!
    if (this.activeHoldNote && this.activeHoldNote.state === "holding") {
      const n = this.activeHoldNote;
      const dur = Math.max(0.1, n.endBeat - n.beat);
      const prog = Math.max(0, Math.min(1.15, (this.songBeat - n.beat) / dur));
      const bx = compact ? 420 : 460, by = compact ? 276 : 292, bw = compact ? 300 : 240, bh = compact ? 28 : 22;

      uiCtx.save();
      this._roundRect(uiCtx, bx - 4, by - 4, bw + 8, bh + 8, 6);
      uiCtx.fillStyle = "rgba(18, 12, 26, 0.92)";
      uiCtx.fill();
      uiCtx.strokeStyle = prog >= 0.85 ? "#fffce0" : "#72f2ff";
      uiCtx.lineWidth = 3;
      uiCtx.stroke();

      uiCtx.fillStyle = prog >= 0.86 ? "#fffce0" : this.biome.accent;
      uiCtx.fillRect(bx, by, Math.round(Math.min(1, prog) * bw), bh);
      uiCtx.strokeStyle = "#ffffff";
      uiCtx.lineWidth = 3;
      uiCtx.strokeRect(bx + bw - 26, by - 2, 26, bh + 4);

      uiCtx.font = compact ? '900 24px "Segoe UI", system-ui, sans-serif' : '900 18px "Segoe UI", system-ui, sans-serif';
      uiCtx.textAlign = "center";
      uiCtx.lineWidth = 5;
      uiCtx.strokeStyle = "#181122";
      const lbl = prog >= 0.84 ? "RELEASE TO CLEAVE!" : `CHARGING PICKAXE...`;
      uiCtx.strokeText(lbl, bx + bw / 2, by - 16);
      uiCtx.fillStyle = prog >= 0.84 ? "#fffce0" : "#72f2ff";
      uiCtx.fillText(lbl, bx + bw / 2, by - 16);
      uiCtx.restore();
    }

    // 2. Melatonin Shrinking Cue Ring & Crisp Action Prompt!
    if (cue) {
      const { note, beatsUntil } = cue;
      const showRing = practice || Boolean(note.label) || note.type === "torch";
      if (showRing) {
        let tx = (ACTIVE_COL_X + 8) * 4; // 608
        let ty = (7 * TILE + 8) * 4;     // 480
        let col = "#72f2ff";
        const tapWord = compact ? "TAP" : "SPACE";
        const holdWord = compact ? "HOLD" : "HOLD SPACE";
        let badge = `${tapWord}  •  MINE (${note.hitIndex + 1}/${note.hitTotal})`;
        if (note.type === "torch") {
          tx = 134 * 4;
          ty = 92 * 4;
          col = "#ffae42";
          badge = `${tapWord}  •  PLACE TORCH!`;
        } else if (note.type === "vein") {
          col = "#ffe074";
          badge = `${holdWord}  •  POWER CLEAVE ${this.biome.oreNames[2].toUpperCase()}`;
        } else if (note.isBreak) {
          col = this.biome.accent;
          badge = `${tapWord}  •  BREAK! (${note.hitTotal}/${note.hitTotal})`;
        }

        const norm = Math.max(0, beatsUntil / Math.max(0.5, note.cueBeats));
        const r = 24 + norm * 62;

        uiCtx.save();
        uiCtx.strokeStyle = col;
        uiCtx.lineWidth = beatsUntil < 0.16 ? (compact ? 6.5 : 5) : (compact ? 4.5 : 3.5);
        uiCtx.beginPath();
        uiCtx.arc(tx, ty, r, 0, Math.PI * 2);
        uiCtx.stroke();

        uiCtx.globalAlpha = 0.78;
        uiCtx.strokeStyle = "#ffffff";
        uiCtx.lineWidth = compact ? 3.5 : 2.5;
        uiCtx.beginPath();
        uiCtx.arc(tx, ty, 24, 0, Math.PI * 2);
        uiCtx.stroke();

        const text = note.label && !practice ? note.label : badge;
        uiCtx.globalAlpha = 1;
        uiCtx.font = compact ? '900 22px "Segoe UI", system-ui, sans-serif' : '800 16px "Segoe UI", system-ui, sans-serif';
        const tw = uiCtx.measureText(text).width + (compact ? 36 : 28);
        const th = compact ? 42 : 32;
        const px = Math.max(16, Math.min(1264 - tw, tx - tw / 2));
        const py = Math.max(compact ? 34 : 66, ty - (compact ? 112 : 96));

        this._roundRect(uiCtx, px, py, tw, th, 8);
        uiCtx.fillStyle = "rgba(18, 12, 26, 0.92)";
        uiCtx.fill();
        uiCtx.lineWidth = compact ? 3 : 2.5;
        uiCtx.strokeStyle = col;
        uiCtx.stroke();

        uiCtx.fillStyle = col;
        uiCtx.textAlign = "center";
        uiCtx.textBaseline = "middle";
        uiCtx.fillText(text, px + tw / 2, py + th / 2);
        uiCtx.restore();
      }
    }

    // 3. Practice Mode Melatonin Timing Meter
    if (practice) {
      const mw = compact ? 420 : 340, mx = (1280 - mw) / 2, my = 676;
      uiCtx.save();
      this._roundRect(uiCtx, mx - 90, my - 22, mw + 180, 44, 8);
      uiCtx.fillStyle = "rgba(18, 12, 26, 0.88)";
      uiCtx.fill();
      uiCtx.strokeStyle = "rgba(255, 255, 255, 0.18)";
      uiCtx.lineWidth = 1.5;
      uiCtx.stroke();

      uiCtx.fillStyle = "#4d3c5c";
      uiCtx.fillRect(mx, my - 4, mw, 8);
      const sweetW = Math.round((PERFECT_WIN / GOOD_WIN) * mw);
      uiCtx.fillStyle = "#72f2ff";
      uiCtx.fillRect(Math.round(mx + (mw - sweetW) / 2), my - 6, sweetW, 12);
      uiCtx.fillStyle = "#ffffff";
      uiCtx.fillRect(639, my - 13, 3, 26);

      this.recentDeltas.forEach((d, idx) => {
        const clamped = Math.max(-GOOD_WIN, Math.min(GOOD_WIN, d.delta));
        const px = Math.round(640 + (clamped / GOOD_WIN) * (mw / 2));
        const isNewest = idx === this.recentDeltas.length - 1;
        uiCtx.fillStyle = d.quality === "perfect" ? "#ffffff" : d.quality === "early" ? "#84e8ff" : "#ff9b54";
        uiCtx.globalAlpha = isNewest ? 1.0 : 0.4;
        uiCtx.fillRect(px - (isNewest ? 4 : 2), my - (isNewest ? 13 : 8), isNewest ? 8 : 4, isNewest ? 26 : 16);
      });

      uiCtx.globalAlpha = 0.94;
      uiCtx.font = compact ? '900 17px "Segoe UI", system-ui, sans-serif' : '800 13px "Segoe UI", system-ui, sans-serif';
      uiCtx.textBaseline = "middle";
      uiCtx.fillStyle = "#84e8ff";
      uiCtx.textAlign = "right";
      uiCtx.fillText("EARLY", mx - 14, my);
      uiCtx.fillStyle = "#ff9b54";
      uiCtx.textAlign = "left";
      uiCtx.fillText("LATE", mx + mw + 14, my);
      uiCtx.restore();
    }

    // 4. Clean Top HUD Strip (slim progress + beat pulse on mobile portrait since full HUD sits right below!)
    const prog = Math.max(0, Math.min(1, this.songBeat / MINE_TOTAL_BEATS));
    uiCtx.save();
    if (compact) {
      uiCtx.fillStyle = "#362742";
      uiCtx.fillRect(0, 0, 1280, 10);
      uiCtx.fillStyle = this.biome.accent;
      uiCtx.fillRect(0, 0, Math.round(1280 * prog), 10);
    } else {
      uiCtx.fillStyle = "rgba(18, 12, 26, 0.84)";
      uiCtx.fillRect(0, 0, 1280, 46);
      uiCtx.fillStyle = "#362742";
      uiCtx.fillRect(0, 0, 1280, 5);
      uiCtx.fillStyle = this.biome.accent;
      uiCtx.fillRect(0, 0, Math.round(1280 * prog), 5);

      uiCtx.textBaseline = "middle";
      uiCtx.font = '800 15px "Segoe UI", system-ui, sans-serif';
      uiCtx.textAlign = "left";
      uiCtx.fillStyle = this.biome.accent;
      const oreSummary = `${this.biome.oreNames[0]}: ${this.oresCollected[0]}  •  ${this.biome.oreNames[1]}: ${this.oresCollected[1]}  •  ${this.biome.oreNames[2]}: ${this.oresCollected[2]}`;
      uiCtx.fillText(`${this.biome.name.toUpperCase()}   |   ${oreSummary}`, 18, 26);

      uiCtx.textAlign = "right";
      const comboStr = this.combo >= 2 ? `${this.combo}x COMBO   •   ` : "";
      uiCtx.fillStyle = "#fff5e2";
      uiCtx.fillText(`${comboStr}${this.score} PTS   •   [ESC] PAUSE`, 1262, 26);
    }

    const beatPulse = 1 - ((this.songBeat % 1) + 1) % 1;
    const pulseR = (compact ? 6.5 : 4.5) + beatPulse * beatPulse * (compact ? 7 : 5.5);
    uiCtx.fillStyle = "#72f2ff";
    uiCtx.beginPath();
    uiCtx.arc(640, compact ? 28 : 26, pulseR, 0, Math.PI * 2);
    uiCtx.fill();

    if (this.toast.timer > 0) {
      const alpha = Math.min(1, this.toast.timer * 1.8);
      uiCtx.globalAlpha = alpha;
      const bw = compact ? 660 : 540, bh = compact ? 78 : 62;
      const bx = (1280 - bw) / 2, by = compact ? 48 : 60;
      this._roundRect(uiCtx, bx, by, bw, bh, 10);
      uiCtx.fillStyle = "rgba(18, 12, 26, 0.92)";
      uiCtx.fill();
      uiCtx.lineWidth = 2.5;
      uiCtx.strokeStyle = this.biome.accent;
      uiCtx.stroke();

      uiCtx.textAlign = "center";
      uiCtx.font = compact ? '900 22px "Segoe UI", system-ui, sans-serif' : '900 18px "Segoe UI", system-ui, sans-serif';
      uiCtx.fillStyle = this.biome.accent;
      uiCtx.fillText(this.toast.title, 640, by + (compact ? 28 : 23));
      uiCtx.font = compact ? '700 17px "Segoe UI", system-ui, sans-serif' : '600 14px "Segoe UI", system-ui, sans-serif';
      uiCtx.fillStyle = "#efe2f5";
      uiCtx.fillText(this.toast.subtitle, 640, by + (compact ? 56 : 45));
    }
    uiCtx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}

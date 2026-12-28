/**
 * Pure 16-Bit Pixel Art Melatonin-Style Zoomed Forge Rhythm Stage!
 *   - 320x180 pixel canvas (#game-canvas): Draws the EXACT Minecraft Tool or Weapon currently being forged
 *     (Sword, Pickaxe, Axe, Shovel, Hoe x Iron, Gold, Diamond, Netherite = 20 items x 5 heat stages!)
 *     with single-item visual continuity (handle ALWAYS on RIGHT inside Kaela's Tongs!).
 *   - Forges ANY ordered player queue of 1 to 8 gear items in one song:
 *       * 1-4 items: Normal 80 BPM musical flow
 *       * 5-8 items: DOUBLE-TIME 2× RUSH SHIFT (twice the quota, twice the beat density!)
 *   - Tracks per-item accuracy -> delivers fulfilled Orders for Coins or stores Free-Craft gear in Stock!
 */
import { ParticleSystem } from "./particles.js";
import { beatToSec, secToBeat, buildForgeQueueBeatmap } from "./beatmap.js";
import {
  evaluateForgeQuality,
  getDayPhaseMeta,
  getGearStageForQuality,
} from "./gameData.js";

const PERFECT_WIN_NORMAL = 0.075;
const GOOD_WIN_NORMAL = 0.160;
const RELEASE_WIN_NORMAL = 0.180;

const PERFECT_WIN_RUSH = 0.068;
const GOOD_WIN_RUSH = 0.145;
const RELEASE_WIN_RUSH = 0.165;

const KAELA_BASE_X = 80;
const KAELA_BASE_Y = 14;
const ANVIL_X = 96;
const ANVIL_Y = 118;
const GEAR_ANVIL_X = 136;
const GEAR_ANVIL_Y = 115;

export class ForgeScene {
  constructor(app) {
    this.app = app;
    this.particles = new ParticleSystem();

    this.queue = [];
    this.chapters = [];
    this.notes = [];
    this.isRush = false;
    this.endBeatLimit = 64.5;

    this.started = false;
    this.paused = false;
    this.finished = false;
    this.resultShown = false;
    this.fadeOutTriggered = false;

    this.songSec = 0;
    this.songBeat = 0;
    this.localTime = 0;

    this.currentQueueIdx = 0;
    this.gearStage = 0;
    this.itemStats = [];
    this.itemCompletedFlags = [];
    this.itemOutcomesCache = [];
    this.gearToast = { title: "", subtitle: "", timer: 0 };

    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.counts = { perfect: 0, early: 0, late: 0, miss: 0 };
    this.recentDeltas = [];

    this.fireLevel = 0;
    this.fireBoostTimer = 0;
    this.bellowsFrame = 0;
    this.bellowsAnimTimer = 0;
    this.anvilFlashTimer = 0;
    this.shakeTimer = 0;
    this.shakeMag = 0;
    this.quenchFxTimer = -1;
    this.emberAccum = 0;

    this.galonMood = "calm";
    this.galonMoodTimer = 0;

    this.action = null;
    this.actionTimer = 0;
    this.actionDuration = 0;
    this.activeHoldNote = null;

    this.kaelaSlideX = 0;
    this.fadeIn = 1.0;
    this.earnedRank = "S";
    this.resultAnimTime = 0;
    this.finalSummary = null;
    this.forceDoubleTime = false;
    this.activeFoodBuff = null;
  }

  get perfectWin() {
    const base = this.isRush ? PERFECT_WIN_RUSH : PERFECT_WIN_NORMAL;
    return base + (this.activeFoodBuff === "steady_hands" ? 0.012 : 0);
  }

  get goodWin() {
    const base = this.isRush ? GOOD_WIN_RUSH : GOOD_WIN_NORMAL;
    const bonus = this.activeFoodBuff === "steady_hands" ? 0.018 : 0;
    return Math.min(this.isRush ? 0.165 : 0.195, base + bonus);
  }

  get releaseWin() {
    return (this.isRush ? RELEASE_WIN_RUSH : RELEASE_WIN_NORMAL) + (this.activeFoodBuff === "steady_hands" ? 0.018 : 0);
  }

  get currentItem() {
    return this.queue[this.currentQueueIdx] || this.queue[0];
  }

  enter(queue = [], options = {}) {
    this.queue = queue.map((q) => ({ ...q }));
    this.forceDoubleTime = Boolean(options.doubleTime);
    this.activeFoodBuff = this.app.state.activeBuff || null;
    const built = buildForgeQueueBeatmap(this.queue, this.forceDoubleTime);
    this.notes = built.notes;
    this.chapters = built.chapters;
    this.isRush = built.isRush;
    this.endBeatLimit = built.endBeatLimit;

    this.particles.clear();
    this.started = false;
    this.paused = false;
    this.finished = false;
    this.resultShown = false;
    this.fadeOutTriggered = false;
    this.finalSummary = null;

    this.songSec = 0;
    this.songBeat = 0;
    this.localTime = 0;

    this.currentQueueIdx = 0;
    this.gearStage = 0;
    this.itemStats = this.queue.map(() => ({ hits: 0, total: 0, misses: 0, quenched: false, quenchMissed: false }));
    for (const n of this.notes) {
      if (this.itemStats[n.queueIndex]) this.itemStats[n.queueIndex].total++;
    }
    this.itemCompletedFlags = this.queue.map(() => false);
    this.itemOutcomesCache = this.queue.map(() => null);

    const first = this.currentItem;
    this.gearToast = {
      title: `${this.isRush ? "2× RUSH FORGE  •  " : ""}1/${this.queue.length}  ${first.name.toUpperCase()}`,
      subtitle: first.orderId ? `Target: ${first.client}'s Order (Deliver via Pemaloe after forging!)` : "Forging into Workshop Stock",
      timer: 4.2,
    };

    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.counts = { perfect: 0, early: 0, late: 0, miss: 0 };
    this.recentDeltas = [];

    this.fireLevel = this.isRush ? 1 : 0;
    this.fireBoostTimer = 0;
    this.bellowsFrame = 0;
    this.bellowsAnimTimer = 0;
    this.anvilFlashTimer = 0;
    this.shakeTimer = 0;
    this.quenchFxTimer = -1;
    this.galonMood = "calm";
    this.galonMoodTimer = 0;

    this.action = null;
    this.actionTimer = 0;
    this.activeHoldNote = null;
    this.kaelaSlideX = 0;
    this.fadeIn = 1.0;
    this.resultAnimTime = 0;

    this.app.audio.startBGM(0, "forge");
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
      if (code === "Space" || code === "Enter" || code === "KeyW" || code === "Backspace") {
        this.app.audio.playUISelect(true);
        this.returnToHub();
      }
      return;
    }

    if (this.paused) return;

    const isPrimary = code === "Space" || code === "KeyZ" || code === "KeyJ" || code === "Enter";
    const isFlip = code === "KeyX" || code === "KeyK" || code === "ArrowUp" || code === "ShiftLeft" || code === "ShiftRight";

    if (isPrimary) this.onPrimaryPress();
    else if (isFlip) this.onFlipPress();
  }

  handleKeyUp(e) {
    if (this.paused || this.resultShown) return;
    const code = e.code;
    if (code === "Space" || code === "KeyZ" || code === "KeyJ" || code === "Enter") {
      this.onPrimaryRelease();
    }
  }

  handlePointerDown(px, py, button = 0) {
    if (this.paused || this.resultShown) return;
    if (button === 2 && !this.app.settings.oneButtonMode) this.onFlipPress();
    else this.onPrimaryPress();
  }

  handlePointerUp(button = 0) {
    if (this.paused || this.resultShown) return;
    if (button !== 2 || this.app.settings.oneButtonMode) this.onPrimaryRelease();
  }

  _findClosestUpcoming(allowedTypes) {
    let best = null;
    let bestAbs = Infinity;
    const win = this.goodWin;
    for (const n of this.notes) {
      if (n.state !== "upcoming") continue;
      if (!allowedTypes.includes(n.type)) continue;
      const dt = this.songSec - beatToSec(n.beat);
      const adt = Math.abs(dt);
      if (adt <= win && adt < bestAbs) {
        best = { note: n, delta: dt, abs: adt };
        bestAbs = adt;
      }
    }
    return best;
  }

  _setGalonMood(mood, dur = 1.2) {
    this.galonMood = mood;
    this.galonMoodTimer = dur;
  }

  onPrimaryPress() {
    const oneBtn = this.app.settings.oneButtonMode;
    const allowed = oneBtn ? ["hammer", "bellows", "burn", "quench", "flip"] : ["hammer", "bellows", "burn", "quench"];
    const match = this._findClosestUpcoming(allowed);

    if (!match) {
      if (!oneBtn) {
        const flipNear = this._findClosestUpcoming(["flip"]);
        if (flipNear) {
          this.particles.spawnText("USE [X]!", 160, 88, "#84e8ff");
          this._markMiss(flipNear.note, "flip");
          return;
        }
      }
      this.app.audio.playHammerClank("good");
      this._setAction("hammer_hit", 0.30);
      this.particles.spawnSparks(160, 122, 6, "good");
      return;
    }

    const { note, delta, abs } = match;
    if (note.type === "flip") {
      this._resolveFlipHit(note, delta, abs);
      return;
    }

    if (note.type === "burn") {
      note.state = "holding";
      note.startDelta = delta;
      this.activeHoldNote = note;
      this.fireLevel = 2;
      this.fireBoostTimer = 2.8;
      this.app.audio.startBurnLoop();
      this._setAction("burn_hold", beatToSec(note.endBeat) - this.songSec + 0.5);
      this._setGalonMood("surprised", 1.5);
      this.particles.spawnRing(58, 104, "#ffaa33", 24);
      for (let i = 0; i < 5; i++) this.particles.spawnEmber(60, 102, 1.8);
      return;
    }

    const quality = abs <= this.perfectWin ? "perfect" : delta < 0 ? "early" : "late";
    this._recordJudgment(note, quality, delta);

    if (note.type === "hammer") {
      this.app.audio.playHammerClank(quality === "perfect" ? "perfect" : "good");
      this._setAction("hammer_hit", this.isRush ? 0.28 : 0.36);
      this.anvilFlashTimer = quality === "perfect" ? 0.09 : 0.05;
      this._triggerShake(quality === "perfect" ? 2.4 : 1.2, 0.10);
      this.particles.spawnSparks(160, 122, quality === "perfect" ? 18 : 10, quality === "perfect" ? "perfect" : "good");
      this.particles.spawnRing(160, 122, quality === "perfect" ? "#ffe074" : "#ff9b42", quality === "perfect" ? 24 : 16);
      this._spawnJudgmentText(quality, 160, 94, quality === "perfect" ? "CLANK!" : "");
    } else if (note.type === "bellows") {
      this.app.audio.playBellowsPump(quality === "perfect" ? "perfect" : "good");
      this._setAction("bellows_hit", 0.40);
      this.bellowsFrame = 2;
      this.bellowsAnimTimer = 0.34;
      this.fireLevel = Math.min(2, this.fireLevel + 1);
      this.fireBoostTimer = 6.2;
      this._triggerShake(1.4, 0.09);
      for (let i = 0; i < 8; i++) this.particles.spawnEmber(52, 102, 2.0);
      this.particles.spawnRing(100, 64, "#ff8c38", 22);
      this._spawnJudgmentText(quality, 96, 54, "WHOOSH!");
    } else if (note.type === "quench") {
      this.app.audio.playQuenchPlunge(quality === "perfect" ? "perfect" : "good");
      this._setAction("quench_hit", this.isRush ? 1.15 : 1.50);
      this.quenchFxTimer = 0;
      this._triggerShake(2.0, 0.14);
      this._setGalonMood("happy", 2.2);
      this.particles.spawnSteamPuffs(270, 106, 16);
      this.particles.spawnSparkles(270, 84, 10, 34, 22);
      this.particles.spawnRing(270, 110, "#84e8ff", 28);
      this._spawnJudgmentText(quality, 260, 78, "TSSSS!");
      if (this.itemStats[note.queueIndex]) this.itemStats[note.queueIndex].quenched = true;
      this._completeQueuedItem(note.queueIndex);
    }

    if (note.stageAfter !== null) {
      if (note.type !== "quench") {
        this.gearStage = Math.max(this.gearStage, note.stageAfter);
      }
    }
  }

  onPrimaryRelease() {
    const note = this.activeHoldNote;
    if (!note || note.state !== "holding") return;

    this.activeHoldNote = null;
    const endSec = beatToSec(note.endBeat);
    const delta = this.songSec - endSec;
    const abs = Math.abs(delta);

    if (abs <= this.releaseWin) {
      const quality = abs <= this.perfectWin + 0.025 ? "perfect" : delta < 0 ? "early" : "late";
      this._recordJudgment(note, quality, delta);
      this.app.audio.playBurnRelease(quality === "perfect" ? "perfect" : "good");
      this._setAction("burn_out", 0.34);
      this.particles.spawnSparks(126, 114, 14, quality === "perfect" ? "perfect" : "good");
      this.particles.spawnRing(64, 102, "#fffce0", 28);
      this._spawnJudgmentText(quality, 96, 76, "WHITE HOT!");
      if (note.stageAfter !== null) this.gearStage = Math.max(this.gearStage, note.stageAfter);
    } else {
      this.app.audio.playBurnRelease("miss");
      this._markMiss(note, "burn");
    }
  }

  onFlipPress() {
    const match = this._findClosestUpcoming(["flip"]);
    if (!match) {
      this.app.audio.playTongsFlip("good");
      this._setAction("flip_hit", 0.38);
      return;
    }
    this._resolveFlipHit(match.note, match.delta, match.abs);
  }

  _resolveFlipHit(note, delta, abs) {
    const quality = abs <= this.perfectWin + 0.01 ? "perfect" : delta < 0 ? "early" : "late";
    this._recordJudgment(note, quality, delta);
    this.app.audio.playTongsFlip(quality === "perfect" ? "perfect" : "good");
    this._setAction("flip_hit", this.isRush ? 0.38 : 0.48);
    this.particles.spawnSparkles(160, 96, quality === "perfect" ? 10 : 5, 24, 16);
    this.particles.spawnRing(160, 102, "#84e8ff", 24);
    this._spawnJudgmentText(quality, 160, 80, "SHING!");
    if (note.stageAfter !== null) this.gearStage = Math.max(this.gearStage, note.stageAfter);
  }

  _recordJudgment(note, quality, deltaSec) {
    note.state = "hit";
    note.judgment = quality;
    note.deltaMs = Math.round(deltaSec * 1000);

    if (this.itemStats[note.queueIndex]) {
      this.itemStats[note.queueIndex].hits += quality === "perfect" ? 1.0 : 0.72;
    }

    if (quality === "perfect") {
      this.counts.perfect++;
      this.score += (this.isRush ? 125 : 100) + Math.min(50, this.combo * 2);
      this._setGalonMood("happy", 1.1);
    } else if (quality === "early") {
      this.counts.early++;
      this.score += (this.isRush ? 85 : 70) + Math.min(30, this.combo);
    } else {
      this.counts.late++;
      this.score += (this.isRush ? 85 : 70) + Math.min(30, this.combo);
    }

    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.recentDeltas.push({ delta: deltaSec, quality });
    if (this.recentDeltas.length > 10) this.recentDeltas.shift();
  }

  _markMiss(note, kind) {
    if (note.state === "hit" || note.state === "miss") return;
    note.state = "miss";
    note.judgment = "miss";
    this.counts.miss++;
    this.combo = 0;
    if (this.itemStats[note.queueIndex]) {
      this.itemStats[note.queueIndex].misses++;
      if (kind === "quench") this.itemStats[note.queueIndex].quenchMissed = true;
    }

    this._setGalonMood("angry", 1.5);

    if (kind === "hammer") {
      this.app.audio.playHammerClank("miss");
      this._setAction("hammer_miss", 0.38);
      this.particles.spawnSparks(160, 122, 6, "miss");
      this.particles.spawnText("MISS", 160, 94, "#ff6b78");
    } else if (kind === "bellows") {
      this.app.audio.playBellowsPump("miss");
      this._setAction("bellows_miss", 0.38);
      this.particles.spawnText("MISS", 100, 56, "#ff6b78");
    } else if (kind === "burn") {
      this.app.audio.stopBurnLoop();
      this._setAction("burn_miss", 0.50);
      this.particles.spawnSparks(78, 102, 7, "miss");
      this.particles.spawnText("SINGED!", 100, 76, "#ff6b78");
    } else if (kind === "flip") {
      this.app.audio.playTongsFlip("miss");
      this._setAction("flip_miss", 0.42);
      this.particles.spawnText("CLATTER!", 160, 82, "#ff6b78");
    } else if (kind === "quench") {
      this.app.audio.playQuenchPlunge("miss");
      this._setAction("quench_miss", 0.54);
      this.particles.spawnText("SPLASH!", 258, 82, "#ff6b78");
      this._completeQueuedItem(note.queueIndex);
    }

    if (note.stageAfter !== null) {
      this.gearStage = Math.max(this.gearStage, Math.min(3, note.stageAfter));
    }
  }

  _completeQueuedItem(qIdx) {
    if (this.itemCompletedFlags[qIdx]) return;
    this.itemCompletedFlags[qIdx] = true;
    const item = this.queue[qIdx];
    const st = this.itemStats[qIdx];
    const evalRes = evaluateForgeQuality(st);
    this.itemOutcomesCache[qIdx] = evalRes;
    this.gearStage = getGearStageForQuality(evalRes.quality);

    if (evalRes.quality === "masterwork") {
      this.app.audio.playSwordComplete();
      this.gearToast = {
        title: `★ MASTERWORK ${item.name.toUpperCase()}!`,
        subtitle: "Stored in Chest (+20% Delivery Bonus & +8 Rep) — Hand to Pemaloe Courier!",
        timer: 2.6,
      };
    } else if (evalRes.quality === "standard") {
      this.app.audio.playSwordComplete();
      this.gearToast = {
        title: `${item.name.toUpperCase()} FORGED!`,
        subtitle: "Stored in Workshop Stock — Deliver via Pemaloe Courier for Coins!",
        timer: 2.5,
      };
    } else if (evalRes.quality === "defective") {
      const cutPct = Math.round(evalRes.defectPenalty * 100);
      this.app.audio.playDoorLocked();
      this.gearToast = {
        title: `⚠ DEFECTIVE ${item.name.toUpperCase()} (-${cutPct}%)!`,
        subtitle: `${evalRes.misses} missed beat(s) cracked it — Reduced payout or Reforge at Anvil!`,
        timer: 2.8,
      };
    } else {
      this.app.audio.playDoorLocked();
      this.gearToast = {
        title: `✗ BROKEN SCRAP: ${item.name.toUpperCase()}!`,
        subtitle: "Shattered & Unsellable — Salvage at Basement Grindstone for 1 ore + XP!",
        timer: 2.8,
      };
    }
  }

  _spawnJudgmentText(quality, x, y, flavor = "") {
    if (quality === "perfect") this.particles.spawnText(flavor || "PERFECT!", x, y, "#ffe074");
    else if (quality === "early") this.particles.spawnText("EARLY", x, y, "#84e8ff", flavor);
    else this.particles.spawnText("LATE", x, y, "#ff9b54", flavor);
  }

  _setAction(name, dur) {
    this.action = name;
    this.actionTimer = 0;
    this.actionDuration = dur;
  }

  _triggerShake(mag, dur) {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeTimer = Math.max(this.shakeTimer, dur);
  }

  update(dt) {
    this.localTime += dt;
    if (this.fadeIn > 0) this.fadeIn = Math.max(0, this.fadeIn - dt * 2.2);
    if (this.paused) return;

    this.particles.update(dt);

    this.emberAccum += dt;
    const emberRate = this.fireLevel === 2 ? 0.08 : this.fireLevel === 1 ? 0.16 : 0.28;
    if (this.emberAccum >= emberRate) {
      this.emberAccum = 0;
      this.particles.spawnEmber(46, 108, 0.75 + this.fireLevel * 0.65);
    }

    if (this.fireBoostTimer > 0) {
      this.fireBoostTimer -= dt;
      if (this.fireBoostTimer <= 0 && this.fireLevel > 1) this.fireLevel = 1;
    }
    if (this.bellowsAnimTimer > 0) {
      this.bellowsAnimTimer -= dt;
      if (this.bellowsAnimTimer <= 0) this.bellowsFrame = 0;
    }
    if (this.galonMoodTimer > 0) {
      this.galonMoodTimer -= dt;
      if (this.galonMoodTimer <= 0) this.galonMood = this.combo >= 6 ? "happy" : "calm";
    }
    if (this.anvilFlashTimer > 0) this.anvilFlashTimer = Math.max(0, this.anvilFlashTimer - dt);
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer <= 0) this.shakeMag = 0;
    }
    if (this.gearToast.timer > 0) this.gearToast.timer = Math.max(0, this.gearToast.timer - dt);

    if (this.quenchFxTimer >= 0) {
      this.quenchFxTimer += dt;
      if (this.quenchFxTimer >= 0.85) this.quenchFxTimer = -1;
    }

    if (this.action) {
      this.actionTimer += dt;
      if (this.actionTimer >= this.actionDuration && this.action !== "burn_hold") {
        this.action = null;
      }
    }

    if (this.resultShown) {
      this.resultAnimTime += dt;
      this.kaelaSlideX += (-22 - this.kaelaSlideX) * Math.min(1, dt * 10);
      if (this.earnedRank === "S" && Math.random() < dt * 8) {
        this.particles.spawnSparkles(145, 74, 1, 80, 44);
      }
      return;
    }

    this.songSec = this.app.audio.getSongTime();
    this.songBeat = secToBeat(this.songSec);

    const cue = this._getApproachingCueNote();
    let targetSlide = 0;
    if (this.activeHoldNote || this.action === "burn_hold" || this.action === "burn_out" || this.action === "burn_miss" || (cue && cue.note.type === "burn")) {
      targetSlide = -18;
    } else if (this.action === "bellows_hit" || this.action === "bellows_miss" || (cue && cue.note.type === "bellows")) {
      targetSlide = -12;
    } else if (this.action === "quench_hit" || this.action === "quench_miss" || (cue && cue.note.type === "quench")) {
      targetSlide = 22;
    }
    this.kaelaSlideX += (targetSlide - this.kaelaSlideX) * Math.min(1, dt * 11);

    // Advance active chapter through the player's ordered Forge Queue!
    for (let i = this.chapters.length - 1; i >= 0; i--) {
      if (this.songBeat >= this.chapters[i].startBeat) {
        if (this.currentQueueIdx !== i) {
          this.currentQueueIdx = i;
          this.gearStage = 0;
          this.fireLevel = 1;
          const it = this.queue[i];
          this.gearToast = {
            title: `${i + 1}/${this.queue.length}  •  ${it.name.toUpperCase()}`,
            subtitle: it.orderId ? `Order for ${it.client} (+${it.reward}c)` : "Crafting into Workshop Stock",
            timer: 2.6,
          };
        }
        break;
      }
    }

    const win = this.goodWin;
    const relWin = this.releaseWin;

    for (const n of this.notes) {
      const targetSec = beatToSec(n.beat);

      if (n.state === "upcoming") {
        if (n.type === "hammer" || n.type === "quench") {
          if (!n.cuePlayed0 && this.songBeat >= n.beat - 2.0 && n.cueBeats >= 1.5) {
            n.cuePlayed0 = true;
            this.app.audio.playCue(n.type, 0);
          }
          if (!n.cuePlayed1 && this.songBeat >= n.beat - 1.0 && n.cueBeats >= 0.85) {
            n.cuePlayed1 = true;
            this.app.audio.playCue(n.type, 1);
          }
        } else if (n.type === "bellows") {
          if (!n.cuePlayed1 && this.songBeat >= n.beat - 1.0) {
            n.cuePlayed1 = true;
            this.app.audio.playCue("bellows", 0);
          }
        } else if (n.type === "burn") {
          if (!n.cuePlayed1 && this.songBeat >= n.beat - 1.0) {
            n.cuePlayed1 = true;
            this.app.audio.playCue("burn_start", 0);
          }
        } else if (n.type === "flip") {
          if (!n.cuePlayed1 && this.songBeat >= n.beat - 1.0) {
            n.cuePlayed1 = true;
            this.app.audio.playCue("flip", 0);
          }
        }

        if (this.songSec > targetSec + win) {
          this._markMiss(n, n.type);
        }
      } else if (n.state === "holding") {
        const durSec = Math.max(0.2, beatToSec(n.endBeat) - beatToSec(n.beat));
        const prog = (this.songSec - beatToSec(n.beat)) / durSec;
        this.app.audio.updateBurnPitch(prog);

        if (!n.dingPlayed && this.songSec >= beatToSec(n.endBeat) - 0.03) {
          n.dingPlayed = true;
          this.app.audio.playCue("burn_ding", 0);
          this.particles.spawnSparkles(68, 98, 6, 26, 20);
        }
        if (this.songSec > beatToSec(n.endBeat) + relWin + 0.08) {
          this.activeHoldNote = null;
          this.app.audio.playBurnRelease("miss");
          this._markMiss(n, "burn");
        }
      }
    }

    if (!this.fadeOutTriggered && this.songBeat >= this.endBeatLimit - 2.4) {
      this.fadeOutTriggered = true;
      this.app.audio.fadeOutBGM(1.8);
    }

    if (!this.resultShown && this.songBeat >= this.endBeatLimit) {
      this._finishStage();
    }
  }

  _finishStage() {
    this.finished = true;
    this.resultShown = true;
    this.activeHoldNote = null;
    this.app.audio.stopBurnLoop();

    const acc = this.getAccuracy();
    const xpMult = (this.isRush ? 1.35 : 1.0) * (this.activeFoodBuff === "xp_boost" ? 1.30 : 1.0);

    let totalXpEarned = 0;
    const itemOutcomes = this.queue.map((item, idx) => {
      const evalRes = this.itemOutcomesCache[idx] || evaluateForgeQuality(this.itemStats[idx]);
      this.itemOutcomesCache[idx] = evalRes;
      const isBroken = evalRes.quality === "broken";
      if (!isBroken) {
        totalXpEarned += Math.max(1, Math.round((item.forgeXp || 3) * xpMult));
      } else {
        totalXpEarned += 1;
      }
      return {
        ...item,
        itemAcc: evalRes.itemAcc,
        misses: evalRes.misses,
        quality: evalRes.quality,
        defectPenalty: evalRes.defectPenalty,
        success: !isBroken,
      };
    });

    const forgedCount = itemOutcomes.filter((o) => o.quality !== "broken").length;
    const brokenCount = itemOutcomes.filter((o) => o.quality === "broken").length;
    const defectiveCount = itemOutcomes.filter((o) => o.quality === "defective").length;

    if (forgedCount === 0) this.earnedRank = "C";
    else if (acc >= 90 && brokenCount === 0 && defectiveCount === 0) this.earnedRank = "S";
    else if (acc >= 78 && brokenCount === 0) this.earnedRank = "A";
    else if (acc >= 62) this.earnedRank = "B";
    else this.earnedRank = "C";

    this.galonMood = this.earnedRank === "C" ? "angry" : "happy";

    this.finalSummary = {
      stage: "forge",
      isRush: this.isRush,
      rank: this.earnedRank,
      score: this.score,
      accuracy: acc,
      maxCombo: this.maxCombo,
      counts: { ...this.counts },
      itemOutcomes,
      forgedCount,
      brokenCount,
      defectiveCount,
      targetCount: this.queue.length,
      totalCoinsEarned: 0, // Manual Delivery required via Pemaloe Courier!
      xpGained: totalXpEarned,
    };

    this.app.commitForgeResults(this.finalSummary);

    if (this.earnedRank === "S" || this.earnedRank === "A") {
      this.app.audio.playSwordComplete();
    }
    this.app.updateResultsUI(this.finalSummary);
  }

  getAccuracy() {
    const total = Math.max(1, this.counts.perfect + this.counts.early + this.counts.late + this.counts.miss);
    const pts = this.counts.perfect * 1.0 + (this.counts.early + this.counts.late) * 0.72;
    return Math.round((pts / total) * 100);
  }

  getResultSummary() {
    return this.finalSummary;
  }

  returnToHub() {
    this.app.audio.stopBGM();
    this.app.updatePauseUI(false);
    this.app.updateResultsUI(null);
    this.app.returnToHub(this.resultShown ? this.finalSummary : null);
  }

  _getApproachingCueNote() {
    for (const n of this.notes) {
      if (n.state !== "upcoming") continue;
      const beatsUntil = n.beat - this.songBeat;
      if (beatsUntil >= -0.22 && beatsUntil <= n.cueBeats) {
        return { note: n, beatsUntil };
      }
    }
    return null;
  }

  // ==================== NATIVE 320x180 PURE V3 RETRO PIXEL RENDERING ====================

  render(ctx) {
    const sprites = this.app.sprites;
    const cue = this._getApproachingCueNote();
    const coatSuffix = this.app.wearingCoat ? "coat" : "nocoat";

    ctx.save();
    if (this.shakeTimer > 0) {
      const sx = Math.round((Math.random() - 0.5) * 2 * this.shakeMag);
      const sy = Math.round((Math.random() - 0.5) * 2 * this.shakeMag);
      ctx.translate(sx, sy);
    }

    const phase = getDayPhaseMeta(this.app.state.slotsUsed);
    sprites.drawFrame(ctx, phase.isDay ? "forge_stage_bg_day" : "forge_stage_bg", 0, 0, 0);

    const fireBase = this.fireLevel * 4;
    const fireF = fireBase + (Math.floor(this.localTime * (8 + this.fireLevel * 3)) % 4);
    sprites.drawFrame(ctx, "furnace_fire", fireF, 12, 76);

    let belFrame = this.bellowsFrame;
    if (this.bellowsAnimTimer > 0) belFrame = this.bellowsAnimTimer > 0.18 ? 2 : 3;
    else if (cue && cue.note.type === "bellows") belFrame = 1;
    sprites.drawFrame(ctx, "bellows", belFrame, 70, 52);

    const beatFrac = ((this.songBeat % 1) + 1) % 1;
    const galBounce = -Math.round(Math.sin(beatFrac * Math.PI) * 3.5);
    let galF = beatFrac < 0.5 ? 0 : 1;
    if (this.galonMood === "happy") galF = beatFrac < 0.5 ? 2 : 3;
    else if (this.galonMood === "surprised") galF = 4;
    else if (this.galonMood === "angry") galF = 5 + (Math.floor(this.localTime * 10) % 2);
    const galX = this.resultShown ? 186 : 208;
    sprites.drawFrame(ctx, `galon_${coatSuffix}`, galF, galX, 56 + galBounce);

    const kaelaAnim = this._resolveKaelaPose(cue, coatSuffix);
    const kx = Math.round(KAELA_BASE_X + this.kaelaSlideX);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 320, 132);
    ctx.clip();
    sprites.drawFrame(ctx, kaelaAnim.sheet, kaelaAnim.frame, kx, KAELA_BASE_Y);
    ctx.restore();

    const anvilFrame = this.anvilFlashTimer > 0 ? 1 : 0;
    sprites.drawFrame(ctx, "anvil_fg", anvilFrame, ANVIL_X, ANVIL_Y);

    // Single Real Gear Piece (Sword / Pickaxe / Axe / Shovel / Hoe x Iron / Gold / Diamond / Netherite!)
    this._renderSingleGear(ctx, sprites, kaelaAnim, kx);

    if (this.quenchFxTimer >= 0) {
      const qf = Math.min(7, Math.floor((this.quenchFxTimer / 0.85) * 8));
      sprites.drawFrame(ctx, "quench_fx", qf, 240, 56);
    }

    this.particles.renderPixels(ctx);

    if (this.fadeIn > 0) {
      ctx.fillStyle = `rgba(18, 12, 26, ${this.fadeIn})`;
      ctx.fillRect(0, 0, 320, 180);
    }
    ctx.restore();
  }

  _renderSingleGear(ctx, sprites, kaelaAnim, kx) {
    // RESULTS SCREEN: Dynamically present Kaela's ACTUAL finished forged gear across her open hands!
    if (this.resultShown) {
      const outcomes = this.finalSummary?.itemOutcomes || [];
      const showcase = outcomes[outcomes.length - 1] || this.currentItem;
      if (!showcase) return;
      const stage = getGearStageForQuality(showcase.quality || "standard");
      const rf = kaelaAnim.frame % 2;
      const bob = this.earnedRank === "S" ? (rf === 1 ? -2 : 0) : (rf === 1 ? 1 : 0);
      // Center of Kaela's open hands in kaela_forge_results is (kx + 80, KAELA_BASE_Y + 84 + bob)
      sprites.drawGear(ctx, showcase.materialIdx ?? 0, showcase.shapeIdx ?? 0, stage, kx + 50, KAELA_BASE_Y + 71 + bob, {
        dw: 60,
        dh: 30,
      });
      return;
    }
    if (this.songBeat < 4) return;
    const item = this.currentItem;
    if (!item) return;

    const base = kaelaAnim.base;
    const f = kaelaAnim.frame;
    const mIdx = item.materialIdx ?? 0;
    const sIdx = item.shapeIdx ?? 0;

    // A. BURN: Thrusts head-first LEFT into Brick Furnace fire!
    if (base === "burn") {
      const heatStage = f >= 2 ? 3 : (f === 4 ? 0 : Math.max(1, this.gearStage));
      const bx = f === 4 ? kx + 26 : kx - 15;
      const by = f === 3 ? 89 : 91;
      sprites.drawGear(ctx, mIdx, sIdx, heatStage, bx, by, { flipX: true });
      return;
    }

    // B. TONGS FLIP: Spins cleanly mid-air above empty anvil!
    if (base === "flip") {
      const st = Math.max(2, this.gearStage);
      if (f === 0) {
        sprites.drawGear(ctx, mIdx, sIdx, st, GEAR_ANVIL_X, GEAR_ANVIL_Y - 3, { flipX: true });
        sprites.drawFrame(ctx, "tongs_clamp", 0, 171, 115);
      } else if (f === 1 || f === 2) {
        const p = Math.min(1, this.actionTimer / Math.max(0.05, this.actionDuration));
        const rot = -p * Math.PI * 2;
        const arcY = 104 - Math.sin(Math.min(1, p * 1.25) * Math.PI) * 28;
        ctx.save();
        ctx.strokeStyle = "rgba(132, 232, 255, 0.78)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(160, arcY + 10, 16, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.restore();
        sprites.drawGear(ctx, mIdx, sIdx, Math.min(3, st + (f === 2 ? 1 : 0)), 136, arcY, { flipX: true, rotation: rot });
      } else if (f === 3) {
        sprites.drawGear(ctx, mIdx, sIdx, st, GEAR_ANVIL_X, GEAR_ANVIL_Y, { flipX: true });
        sprites.drawFrame(ctx, "tongs_clamp", 0, 171, 118);
      } else {
        sprites.drawGear(ctx, mIdx, sIdx, st, GEAR_ANVIL_X + 6, GEAR_ANVIL_Y - 6, { flipX: true, rotation: -0.45 });
      }
      return;
    }

    // C. WATER QUENCH: Handle UP inside tongs, tool/blade head plunges STRAIGHT DOWN into Oak Water Barrel!
    if (base === "quench") {
      const qx = kx + 158 - 24;
      const doneStage = this.gearStage >= 4 ? this.gearStage : 4;
      if (f === 0) {
        // Hover cleanly above the oak barrel surface ready to plunge!
        sprites.drawGear(ctx, mIdx, sIdx, 3, qx, 72, { flipX: true, rotation: -Math.PI / 2 });
      } else if (f === 1 || f === 2) {
        // Submerge cleanly INSIDE the blue water ellipse, clipped tightly at water line y=110 (never over front wooden rim!)
        const qStage = f === 1 ? 3 : doneStage;
        ctx.save();
        ctx.beginPath();
        ctx.rect(240, 56, 66, 54);
        ctx.clip();
        sprites.drawGear(ctx, mIdx, sIdx, qStage, qx, 96, { flipX: true, rotation: -Math.PI / 2 });
        ctx.restore();
      } else if (f === 3) {
        sprites.drawGear(ctx, mIdx, sIdx, doneStage, qx - 2, 70, { flipX: true, rotation: -Math.PI / 2 });
      } else {
        sprites.drawGear(ctx, mIdx, sIdx, this.gearStage >= 5 ? this.gearStage : 5, qx - 4, 84, { flipX: true, rotation: -Math.PI / 2 + 0.35 });
      }
      return;
    }

    // D. ANVIL GEAR (Idle, Intro, Hammer, Bellows): Handle ALWAYS on RIGHT gripped by Kaela's Tongs!
    sprites.drawGear(ctx, mIdx, sIdx, this.gearStage, GEAR_ANVIL_X, GEAR_ANVIL_Y, { flipX: true });
    const tongsGripping =
      base === "idle" ||
      base === "bellows" ||
      (base === "intro" && f >= 2) ||
      (base === "hammer" && f <= 5);
    if (tongsGripping) {
      sprites.drawFrame(ctx, "tongs_clamp", 0, 171, 118);
    }
  }

  _resolveKaelaPose(cue, sfx) {
    if (this.resultShown) {
      const f = Math.floor(this.resultAnimTime * 3.5) % 2;
      if (this.earnedRank === "S") return { base: "results", sheet: `kaela_forge_results_${sfx}`, frame: f };
      if (this.earnedRank === "A" || this.earnedRank === "B") return { base: "results", sheet: `kaela_forge_results_${sfx}`, frame: 2 + f };
      return { base: "results", sheet: `kaela_forge_results_${sfx}`, frame: 4 + f };
    }

    if (this.songBeat < (this.isRush ? 5.5 : 6.5) && !this.action) {
      const idx = Math.min(3, Math.floor((Math.max(0, this.songBeat) / 5.5) * 4));
      return { base: "intro", sheet: `kaela_forge_intro_${sfx}`, frame: idx };
    }

    if (this.activeHoldNote && this.activeHoldNote.state === "holding") {
      const beatsLeft = this.activeHoldNote.endBeat - this.songBeat;
      if (beatsLeft <= 0.38) return { base: "burn", sheet: `kaela_forge_burn_${sfx}`, frame: 3 };
      return { base: "burn", sheet: `kaela_forge_burn_${sfx}`, frame: 1 + (Math.floor(this.localTime * 7) % 2) };
    }

    if (this.action) {
      const p = Math.min(0.999, this.actionTimer / Math.max(0.05, this.actionDuration));
      if (this.action === "hammer_hit") {
        const seq = [3, 4, 4, 5];
        return { base: "hammer", sheet: `kaela_forge_hammer_${sfx}`, frame: seq[Math.floor(p * seq.length)] };
      }
      if (this.action === "hammer_miss") return { base: "hammer", sheet: `kaela_forge_hammer_${sfx}`, frame: 6 };
      if (this.action === "burn_out") return { base: "burn", sheet: `kaela_forge_burn_${sfx}`, frame: 3 };
      if (this.action === "burn_miss") return { base: "burn", sheet: `kaela_forge_burn_${sfx}`, frame: 4 };
      if (this.action === "bellows_hit") return { base: "bellows", sheet: `kaela_forge_bellows_${sfx}`, frame: p < 0.5 ? 1 : 2 };
      if (this.action === "bellows_miss") return { base: "bellows", sheet: `kaela_forge_bellows_${sfx}`, frame: 3 };
      if (this.action === "flip_hit") {
        const seq = [1, 2, 3, 3];
        return { base: "flip", sheet: `kaela_forge_flip_${sfx}`, frame: seq[Math.floor(p * seq.length)] };
      }
      if (this.action === "flip_miss") return { base: "flip", sheet: `kaela_forge_flip_${sfx}`, frame: 4 };
      if (this.action === "quench_hit") {
        const seq = [1, 2, 2, 3, 3];
        return { base: "quench", sheet: `kaela_forge_quench_${sfx}`, frame: seq[Math.floor(p * seq.length)] };
      }
      if (this.action === "quench_miss") return { base: "quench", sheet: `kaela_forge_quench_${sfx}`, frame: 4 };
    }

    if (cue) {
      const { note, beatsUntil } = cue;
      const prog = 1 - Math.max(0, beatsUntil) / Math.max(0.5, note.cueBeats);
      if (note.type === "hammer") {
        const f = Math.min(2, Math.floor(prog * 3));
        return { base: "hammer", sheet: `kaela_forge_hammer_${sfx}`, frame: f };
      }
      if (note.type === "burn") return { base: "burn", sheet: `kaela_forge_burn_${sfx}`, frame: 0 };
      if (note.type === "bellows") return { base: "bellows", sheet: `kaela_forge_bellows_${sfx}`, frame: 0 };
      if (note.type === "flip") return { base: "flip", sheet: `kaela_forge_flip_${sfx}`, frame: 0 };
      if (note.type === "quench") return { base: "quench", sheet: `kaela_forge_quench_${sfx}`, frame: 0 };
    }

    const beatFrac = ((this.songBeat % 2) + 2) % 2;
    const idleF = Math.floor((beatFrac / 2) * 4) % 4;
    return { base: "idle", sheet: `kaela_forge_idle_${sfx}`, frame: idleF };
  }

  getMobileCueState() {
    const item = this.currentItem || { name: "Gear", client: "", accent: "#ffe074" };
    const oneBtn = this.app.settings.oneButtonMode;
    const rushTag = this.isRush ? "2× RUSH • " : "";
    const title = `${rushTag}${this.currentQueueIdx + 1}/${this.queue.length} ${item.name.toUpperCase()}`;
    const sub = item.orderId ? `Order: ${item.client} (+${item.reward}c)` : "Crafting to Workshop Stock";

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
        cueText = "RELEASE NOW — WHITE HOT!";
        cueTone = "cue-release";
      } else {
        cueText = "HOLDING — HEATING METAL...";
        cueTone = "cue-orange";
      }
    } else {
      const cue = this._getApproachingCueNote();
      if (cue && (this.app.settings.practiceMode || Boolean(cue.note.label))) {
        const n = cue.note;
        if (n.type === "hammer") {
          cueText = "TAP — HAMMER CLANK!";
          cueTone = "cue-gold";
        } else if (n.type === "bellows") {
          cueText = "TAP — PUMP BELLOWS!";
          cueTone = "cue-orange";
        } else if (n.type === "burn") {
          cueText = "HOLD & RELEASE — HEAT IN FURNACE!";
          cueTone = "cue-orange";
        } else if (n.type === "flip") {
          cueText = oneBtn ? "TAP — TONGS FLIP!" : "TAP [FLIP] — FLIP GEAR!";
          cueTone = "cue-cyan";
        } else if (n.type === "quench") {
          cueText = "TAP — WATER QUENCH!";
          cueTone = "cue-cyan";
        }
      } else if (this.songBeat < 6) {
        cueText = "WARMING UP THE ANVIL...";
        cueTone = "cue-gold";
      }
    }

    return {
      title,
      sub,
      score: this.score,
      combo: this.combo,
      cueText,
      cueTone,
      holdProgress,
      holding,
      padMain: holding ? "HOLDING — RELEASE ON DING!" : (oneBtn ? "CLANK / HOLD TO BURN" : "CLANK / BURN"),
      padSub: oneBtn ? "Tap for Clank, Pump, Flip & Cool • Hold for Burn" : "Tap Clank/Pump/Cool • Hold Burn • Right pad Flips",
    };
  }

  // ==================== 1280x720 RAZOR-SHARP UI OVERLAY RENDERING ====================

  renderUI(uiCtx) {
    const compact = this.app.isCompactPortrait();
    this.particles.renderTextsUI(uiCtx, compact ? 1.32 : 1);
    if (this.resultShown) return;

    const cue = this._getApproachingCueNote();
    const practice = this.app.settings.practiceMode;
    const oneBtn = this.app.settings.oneButtonMode;
    const item = this.currentItem || { name: "Gear", accent: "#ffe074" };

    // 1. Active Burn Hold Heat Gauge
    if (this.activeHoldNote && this.activeHoldNote.state === "holding") {
      const n = this.activeHoldNote;
      const dur = Math.max(0.1, n.endBeat - n.beat);
      const prog = Math.max(0, Math.min(1.15, (this.songBeat - n.beat) / dur));
      const bx = compact ? 64 : 76, by = compact ? 256 : 266, bw = compact ? 280 : 220, bh = compact ? 28 : 22;

      uiCtx.save();
      this._roundRect(uiCtx, bx - 4, by - 4, bw + 8, bh + 8, 6);
      uiCtx.fillStyle = "rgba(18, 12, 26, 0.90)";
      uiCtx.fill();
      uiCtx.strokeStyle = prog >= 0.85 ? "#fffce0" : "#ff9b42";
      uiCtx.lineWidth = 3;
      uiCtx.stroke();

      uiCtx.fillStyle = prog >= 0.86 ? "#fffce0" : prog >= 0.5 ? "#ffaa33" : "#e63c3c";
      uiCtx.fillRect(bx, by, Math.round(Math.min(1, prog) * bw), bh);
      uiCtx.strokeStyle = "#ffffff";
      uiCtx.lineWidth = 3;
      uiCtx.strokeRect(bx + bw - 24, by - 2, 24, bh + 4);

      uiCtx.font = compact ? '900 24px "Segoe UI", system-ui, sans-serif' : '900 18px "Segoe UI", system-ui, sans-serif';
      uiCtx.textAlign = "center";
      uiCtx.lineWidth = 5;
      uiCtx.strokeStyle = "#181122";
      const lbl = prog >= 0.84 ? "RELEASE NOW!" : "HOLD TO HEAT...";
      uiCtx.strokeText(lbl, bx + bw / 2, by - 16);
      uiCtx.fillStyle = prog >= 0.84 ? "#fffce0" : "#ffd685";
      uiCtx.fillText(lbl, bx + bw / 2, by - 16);
      uiCtx.restore();
    }

    // 2. Melatonin Shrinking Beat Rings & Key Badges
    if (cue) {
      const { note, beatsUntil } = cue;
      const showRing = practice || Boolean(note.label);
      if (showRing) {
        const tapWord = compact ? "TAP" : "SPACE";
        const holdWord = compact ? "HOLD" : "HOLD SPACE";
        let tx = 160 * 4, ty = 122 * 4, col = "#ffe074", badge = `${tapWord}  •  CLANK`;
        if (note.type === "bellows") {
          tx = 100 * 4; ty = 64 * 4; col = "#ff9b42"; badge = `${tapWord}  •  PUMP`;
        } else if (note.type === "burn") {
          tx = 48 * 4; ty = 104 * 4; col = "#ff6854"; badge = `${holdWord}  •  BURN`;
        } else if (note.type === "flip") {
          tx = 160 * 4; ty = 100 * 4; col = "#84e8ff"; badge = oneBtn ? `${tapWord}  •  FLIP!` : (compact ? "FLIP PAD!" : "X  •  FLIP!");
        } else if (note.type === "quench") {
          tx = 270 * 4; ty = 110 * 4; col = "#84e8ff"; badge = `${tapWord}  •  COOL!`;
        }

        const norm = Math.max(0, beatsUntil / Math.max(0.5, note.cueBeats));
        const r = 24 + norm * 66;

        uiCtx.save();
        uiCtx.strokeStyle = col;
        uiCtx.lineWidth = beatsUntil < 0.16 ? (compact ? 6.5 : 5) : (compact ? 4.5 : 3.5);
        uiCtx.globalAlpha = 0.95;
        uiCtx.beginPath();
        uiCtx.arc(tx, ty, r, 0, Math.PI * 2);
        uiCtx.stroke();

        uiCtx.globalAlpha = 0.78;
        uiCtx.strokeStyle = "#ffffff";
        uiCtx.lineWidth = compact ? 3.5 : 2.5;
        uiCtx.beginPath();
        uiCtx.arc(tx, ty, 24, 0, Math.PI * 2);
        uiCtx.stroke();

        let text = badge;
        if (note.label && !practice) text = note.label;
        uiCtx.globalAlpha = 1;
        uiCtx.font = compact ? '900 22px "Segoe UI", system-ui, sans-serif' : '800 16px "Segoe UI", system-ui, sans-serif';
        const tw = uiCtx.measureText(text).width + (compact ? 36 : 28);
        const th = compact ? 42 : 32;
        const px = Math.max(16, Math.min(1264 - tw, tx - tw / 2));
        const py = Math.max(compact ? 34 : 66, ty - (compact ? 110 : 92));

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

    // 3. Practice Mode Timing Meter
    if (practice) {
      const mw = compact ? 420 : 340, mx = (1280 - mw) / 2, my = 676;
      const gWin = this.goodWin;
      const pWin = this.perfectWin;
      uiCtx.save();
      this._roundRect(uiCtx, mx - 90, my - 22, mw + 180, 44, 8);
      uiCtx.fillStyle = "rgba(18, 12, 26, 0.88)";
      uiCtx.fill();
      uiCtx.strokeStyle = "rgba(255, 255, 255, 0.18)";
      uiCtx.lineWidth = 1.5;
      uiCtx.stroke();

      uiCtx.fillStyle = "#4d3c5c";
      uiCtx.fillRect(mx, my - 4, mw, 8);
      const sweetW = Math.round((pWin / gWin) * mw);
      uiCtx.fillStyle = "#ffe074";
      uiCtx.fillRect(Math.round(mx + (mw - sweetW) / 2), my - 6, sweetW, 12);
      uiCtx.fillStyle = "#ffffff";
      uiCtx.fillRect(639, my - 13, 3, 26);

      this.recentDeltas.forEach((d, idx) => {
        const clamped = Math.max(-gWin, Math.min(gWin, d.delta));
        const px = Math.round(640 + (clamped / gWin) * (mw / 2));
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

    // 4. Clean Top HUD Strip
    const prog = Math.max(0, Math.min(1, this.songBeat / Math.max(1, this.endBeatLimit)));
    uiCtx.save();
    if (compact) {
      uiCtx.fillStyle = "#362742";
      uiCtx.fillRect(0, 0, 1280, 10);
      uiCtx.fillStyle = item.accent;
      uiCtx.fillRect(0, 0, Math.round(1280 * prog), 10);
    } else {
      uiCtx.fillStyle = "rgba(18, 12, 26, 0.84)";
      uiCtx.fillRect(0, 0, 1280, 44);
      uiCtx.fillStyle = "#362742";
      uiCtx.fillRect(0, 0, 1280, 5);
      uiCtx.fillStyle = item.accent;
      uiCtx.fillRect(0, 0, Math.round(1280 * prog), 5);

      uiCtx.textBaseline = "middle";
      uiCtx.font = '800 15px "Segoe UI", system-ui, sans-serif';
      uiCtx.textAlign = "left";
      uiCtx.fillStyle = item.accent;
      const rushTag = this.isRush ? "2× RUSH  •  " : "";
      uiCtx.fillText(`${rushTag}GEAR ${this.currentQueueIdx + 1} / ${this.queue.length}  •  ${item.name.toUpperCase()}`, 18, 25);

      uiCtx.textAlign = "right";
      const comboStr = this.combo >= 2 ? `${this.combo}x COMBO  •  ` : "";
      uiCtx.fillStyle = "#fff5e2";
      uiCtx.fillText(`${comboStr}${this.score} PTS  •  [ESC] PAUSE`, 1262, 25);
    }

    const beatPulse = 1 - ((this.songBeat % 1) + 1) % 1;
    const pulseR = (compact ? 6.5 : 4.5) + beatPulse * beatPulse * (compact ? 7 : 5.5);
    uiCtx.fillStyle = this.isRush ? "#ffe074" : "#ff596c";
    uiCtx.beginPath();
    uiCtx.arc(640, compact ? 28 : 25, pulseR, 0, Math.PI * 2);
    uiCtx.fill();

    if (this.gearToast.timer > 0) {
      const alpha = Math.min(1, this.gearToast.timer * 1.8);
      uiCtx.globalAlpha = alpha;
      const bw = compact ? 640 : 490, bh = compact ? 78 : 62;
      const bx = (1280 - bw) / 2, by = compact ? 48 : 60;
      this._roundRect(uiCtx, bx, by, bw, bh, 10);
      uiCtx.fillStyle = "rgba(18, 12, 26, 0.92)";
      uiCtx.fill();
      uiCtx.lineWidth = 2.5;
      uiCtx.strokeStyle = item.accent;
      uiCtx.stroke();

      uiCtx.textAlign = "center";
      uiCtx.font = compact ? '900 22px "Segoe UI", system-ui, sans-serif' : '900 18px "Segoe UI", system-ui, sans-serif';
      uiCtx.fillStyle = item.accent;
      uiCtx.fillText(this.gearToast.title, 640, by + (compact ? 28 : 23));
      uiCtx.font = compact ? '700 16px "Segoe UI", system-ui, sans-serif' : '600 14px "Segoe UI", system-ui, sans-serif';
      uiCtx.fillStyle = "#efe2f5";
      uiCtx.fillText(this.gearToast.subtitle, 640, by + (compact ? 56 : 45));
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

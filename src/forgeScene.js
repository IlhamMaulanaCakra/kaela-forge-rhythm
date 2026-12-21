/**
 * Pure 16-Bit Pixel Art Melatonin-Style Zoomed Forge Rhythm Stage!
 *   - 320x180 pixel canvas (#game-canvas): 100% unified 1:1 handmade pixel art
 *     (Kaela 2025 Redebut Coat-OFF or Coat-ON, live BPM-bobbing Galon-chan turning
 *     RED WATER on misses, roaring furnace fire, squeezing bellows, foreground anvil,
 *     evolving 4x5 swords, quench steam, flying pixel sparks!)
 *   - 1280x720 razor-sharp UI overlay (#ui-canvas): Crisp Melatonin shrinking beat rings,
 *     keycap prompts, Burn heat bar, Early/Perfect/Late timing meter, floating hit popups, HUD!
 *   - 1-Button Default (Space / Z / Click): Tap for Clank, Pump, Flip & Cool; Hold & Release for Burn!
 */
import { ParticleSystem } from "./particles.js";
import { SWORDS, TOTAL_BEATS, COMMISSION_END_BEAT, beatToSec, secToBeat, buildBeatmap } from "./beatmap.js";

const PERFECT_WIN = 0.075;
const GOOD_WIN = 0.160;
const RELEASE_WIN = 0.180;

// Exact 320x180 Pure-Pixel V3 Retro Stage Anchors
const KAELA_BASE_X = 80;
const KAELA_BASE_Y = 14;
const ANVIL_X = 96;
const ANVIL_Y = 118;
const SWORD_ANVIL_X = 136;
const SWORD_ANVIL_Y = 115; // Flipped horizontally so HANDLE sits on RIGHT (x=172..182) inside Kaela's Tongs!

export class ForgeScene {
  constructor(app) {
    this.app = app;
    this.particles = new ParticleSystem();

    this.notes = [];
    this.started = false;
    this.paused = false;
    this.finished = false;
    this.resultShown = false;

    this.songSec = 0;
    this.songBeat = 0;
    this.localTime = 0;

    this.currentSwordId = 0;
    this.requestedSwordId = null; // null = Full 4-Sword Gauntlet; 0..3 = Single Requested Sword Commission!
    this.endBeatLimit = 234.5;
    this.fadeOutTriggered = false;
    this.swordStage = 0;
    this.swordsForgedThisRun = [false, false, false, false];
    this.swordToast = { title: "", subtitle: "", timer: 0 };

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

    // Live Galon-chan mood synced to gameplay!
    this.galonMood = "calm"; // calm | happy | surprised | angry
    this.galonMoodTimer = 0;

    this.action = null;
    this.actionTimer = 0;
    this.actionDuration = 0;
    this.activeHoldNote = null;

    this.kaelaSlideX = 0;
    this.fadeIn = 1.0;
    this.earnedRank = "S";
    this.resultAnimTime = 0;
  }

  enter(requestedSwordId = null) {
    this.requestedSwordId = requestedSwordId;
    this.notes = buildBeatmap(requestedSwordId);
    this.endBeatLimit = requestedSwordId !== null ? COMMISSION_END_BEAT : 234.5;
    this.fadeOutTriggered = false;
    this.particles.clear();
    this.started = false;
    this.paused = false;
    this.finished = false;
    this.resultShown = false;
    this.songSec = 0;
    this.songBeat = 0;
    this.localTime = 0;

    const startId = requestedSwordId !== null ? requestedSwordId : 0;
    this.currentSwordId = startId;
    this.swordStage = 0;
    this.swordsForgedThisRun = [false, false, false, false];
    this.swordToast = {
      title: requestedSwordId !== null ? `COMMISSION  •  ${SWORDS[startId].name.toUpperCase()}` : SWORDS[0].name,
      subtitle: SWORDS[startId].subtitle,
      timer: 4.5,
    };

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
      if (code === "Space" || code === "Enter") {
        this.app.audio.playUISelect(true);
        this.enter();
      } else if (code === "KeyW" || code === "Backspace") {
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
    for (const n of this.notes) {
      if (n.state !== "upcoming") continue;
      if (!allowedTypes.includes(n.type)) continue;
      const dt = this.songSec - beatToSec(n.beat);
      const adt = Math.abs(dt);
      if (adt <= GOOD_WIN && adt < bestAbs) {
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
      this._setAction("hammer_hit", 0.34);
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

    const quality = abs <= PERFECT_WIN ? "perfect" : delta < 0 ? "early" : "late";
    this._recordJudgment(note, quality, delta);

    if (note.type === "hammer") {
      this.app.audio.playHammerClank(quality === "perfect" ? "perfect" : "good");
      this._setAction("hammer_hit", 0.38);
      this.anvilFlashTimer = quality === "perfect" ? 0.09 : 0.05;
      this._triggerShake(quality === "perfect" ? 2.4 : 1.2, 0.11);
      this.particles.spawnSparks(160, 122, quality === "perfect" ? 18 : 10, quality === "perfect" ? "perfect" : "good");
      this.particles.spawnRing(160, 122, quality === "perfect" ? "#ffe074" : "#ff9b42", quality === "perfect" ? 24 : 16);
      this._spawnJudgmentText(quality, 160, 94, quality === "perfect" ? "CLANK!" : "");
    } else if (note.type === "bellows") {
      this.app.audio.playBellowsPump(quality === "perfect" ? "perfect" : "good");
      this._setAction("bellows_hit", 0.44);
      this.bellowsFrame = 2;
      this.bellowsAnimTimer = 0.36;
      this.fireLevel = Math.min(2, this.fireLevel + 1);
      this.fireBoostTimer = 6.2;
      this._triggerShake(1.4, 0.09);
      for (let i = 0; i < 8; i++) this.particles.spawnEmber(52, 102, 2.0);
      this.particles.spawnRing(100, 64, "#ff8c38", 22);
      this._spawnJudgmentText(quality, 96, 54, "WHOOSH!");
    } else if (note.type === "quench") {
      this.app.audio.playQuenchPlunge(quality === "perfect" ? "perfect" : "good");
      this._setAction("quench_hit", 1.55);
      this.quenchFxTimer = 0;
      this._triggerShake(2.0, 0.14);
      this._setGalonMood("happy", 2.4);
      this.particles.spawnSteamPuffs(270, 106, 16);
      this.particles.spawnSparkles(270, 84, 10, 34, 22);
      this.particles.spawnRing(270, 110, "#84e8ff", 28);
      this._spawnJudgmentText(quality, 260, 78, "TSSSS!");
      this._completeSword(note.swordId);
    }

    if (note.stageAfter !== null) {
      this.swordStage = Math.max(this.swordStage, note.stageAfter);
    }
  }

  onPrimaryRelease() {
    const note = this.activeHoldNote;
    if (!note || note.state !== "holding") return;

    this.activeHoldNote = null;
    const endSec = beatToSec(note.endBeat);
    const delta = this.songSec - endSec;
    const abs = Math.abs(delta);

    if (abs <= RELEASE_WIN) {
      const quality = abs <= PERFECT_WIN + 0.025 ? "perfect" : delta < 0 ? "early" : "late";
      this._recordJudgment(note, quality, delta);
      this.app.audio.playBurnRelease(quality === "perfect" ? "perfect" : "good");
      this._setAction("burn_out", 0.36);
      this.particles.spawnSparks(126, 114, 14, quality === "perfect" ? "perfect" : "good");
      this.particles.spawnRing(64, 102, "#fffce0", 28);
      this._spawnJudgmentText(quality, 96, 76, "WHITE HOT!");
      if (note.stageAfter !== null) this.swordStage = Math.max(this.swordStage, note.stageAfter);
    } else {
      this.app.audio.playBurnRelease("miss");
      this._markMiss(note, "burn");
    }
  }

  onFlipPress() {
    const match = this._findClosestUpcoming(["flip"]);
    if (!match) {
      this.app.audio.playTongsFlip("good");
      this._setAction("flip_hit", 0.42);
      return;
    }
    this._resolveFlipHit(match.note, match.delta, match.abs);
  }

  _resolveFlipHit(note, delta, abs) {
    const quality = abs <= PERFECT_WIN + 0.01 ? "perfect" : delta < 0 ? "early" : "late";
    this._recordJudgment(note, quality, delta);
    this.app.audio.playTongsFlip(quality === "perfect" ? "perfect" : "good");
    this._setAction("flip_hit", 0.50);
    this.particles.spawnSparkles(160, 96, quality === "perfect" ? 10 : 5, 24, 16);
    this.particles.spawnRing(160, 102, "#84e8ff", 24);
    this._spawnJudgmentText(quality, 160, 80, "SHING!");
    if (note.stageAfter !== null) this.swordStage = Math.max(this.swordStage, note.stageAfter);
  }

  _recordJudgment(note, quality, deltaSec) {
    note.state = "hit";
    note.judgment = quality;
    note.deltaMs = Math.round(deltaSec * 1000);

    if (quality === "perfect") {
      this.counts.perfect++;
      this.score += 100 + Math.min(50, this.combo * 2);
      this._setGalonMood("happy", 1.1);
    } else if (quality === "early") {
      this.counts.early++;
      this.score += 70 + Math.min(30, this.combo);
    } else {
      this.counts.late++;
      this.score += 70 + Math.min(30, this.combo);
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

    // Galon-chan's water turns ANGRY CRIMSON RED on misses!
    this._setGalonMood("angry", 1.5);

    if (kind === "hammer") {
      this.app.audio.playHammerClank("miss");
      this._setAction("hammer_miss", 0.44);
      this.particles.spawnSparks(160, 122, 6, "miss");
      this.particles.spawnText("MISS", 160, 94, "#ff6b78");
    } else if (kind === "bellows") {
      this.app.audio.playBellowsPump("miss");
      this._setAction("bellows_miss", 0.42);
      this.particles.spawnText("MISS", 100, 56, "#ff6b78");
    } else if (kind === "burn") {
      this.app.audio.stopBurnLoop();
      this._setAction("burn_miss", 0.56);
      this.particles.spawnSparks(78, 102, 7, "miss");
      this.particles.spawnText("SINGED!", 100, 76, "#ff6b78");
    } else if (kind === "flip") {
      this.app.audio.playTongsFlip("miss");
      this._setAction("flip_miss", 0.46);
      this.particles.spawnText("CLATTER!", 160, 82, "#ff6b78");
    } else if (kind === "quench") {
      this.app.audio.playQuenchPlunge("miss");
      this._setAction("quench_miss", 0.62);
      this.particles.spawnText("SPLASH!", 258, 82, "#ff6b78");
    }

    if (note.stageAfter !== null) {
      this.swordStage = Math.max(this.swordStage, Math.min(3, note.stageAfter));
    }
  }

  _completeSword(swordId) {
    this.swordStage = 4;
    this.swordsForgedThisRun[swordId] = true;
    this.app.progress.forgedSwords[swordId] = true;
    this.app.saveProgress();
    this.app.audio.playSwordComplete();
    this.swordToast = {
      title: `${SWORDS[swordId].name.toUpperCase()} FORGED!`,
      subtitle: "Added to Workshop Trophy Rack",
      timer: 2.9,
    };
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
    if (this.swordToast.timer > 0) this.swordToast.timer = Math.max(0, this.swordToast.timer - dt);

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

    // Smoothly slide Kaela left for Burn (blade into Furnace), right for Quench (blade over Water Barrel), or centered at Anvil!
    const cueNow = this._getApproachingCueNote();
    let targetSlideX = 0;
    if (this.resultShown) {
      targetSlideX = -22;
    } else if (
      (this.activeHoldNote && this.activeHoldNote.state === "holding") ||
      this.action === "burn_out" ||
      this.action === "burn_miss" ||
      (cueNow && cueNow.note.type === "burn")
    ) {
      targetSlideX = -18;
    } else if (
      this.action === "quench_hit" ||
      this.action === "quench_miss" ||
      (cueNow && cueNow.note.type === "quench")
    ) {
      targetSlideX = 18;
    }
    this.kaelaSlideX += (targetSlideX - this.kaelaSlideX) * Math.min(1, dt * 10);

    if (this.resultShown) {
      this.resultAnimTime += dt;
      if (this.earnedRank === "S" && Math.random() < dt * 8) {
        this.particles.spawnSparkles(145, 74, 1, 80, 44);
      }
      return;
    }

    this.songSec = this.app.audio.getSongTime();
    this.songBeat = secToBeat(this.songSec);

    const cue = this._getApproachingCueNote();
    let targetSlide = 0;
    if (this.activeHoldNote || this.action === "burn_hold" || this.action === "burn_miss" || (cue && cue.note.type === "burn")) {
      targetSlide = -16;
    } else if (this.action === "bellows_hit" || this.action === "bellows_miss" || (cue && cue.note.type === "bellows")) {
      targetSlide = -12;
    } else if (this.action === "quench_hit" || this.action === "quench_miss" || (cue && cue.note.type === "quench")) {
      targetSlide = 24;
    }
    this.kaelaSlideX += (targetSlide - this.kaelaSlideX) * Math.min(1, dt * 11);

    if (this.requestedSwordId === null) {
      for (let i = SWORDS.length - 1; i >= 0; i--) {
        if (this.songBeat >= SWORDS[i].startBeat) {
          if (this.currentSwordId !== i) {
            this.currentSwordId = i;
            this.swordStage = 0;
            this.fireLevel = 1;
            this.swordToast = { title: SWORDS[i].name, subtitle: SWORDS[i].subtitle, timer: 3.4 };
          }
          break;
        }
      }
    }

    for (const n of this.notes) {
      const targetSec = beatToSec(n.beat);

      if (n.state === "upcoming") {
        if (n.type === "hammer" || n.type === "quench") {
          if (!n.cuePlayed0 && this.songBeat >= n.beat - 2.0 && n.cueBeats >= 1.5) {
            n.cuePlayed0 = true;
            this.app.audio.playCue(n.type, 0);
          }
          if (!n.cuePlayed1 && this.songBeat >= n.beat - 1.0) {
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

        if (this.songSec > targetSec + GOOD_WIN) {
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
        if (this.songSec > beatToSec(n.endBeat) + RELEASE_WIN + 0.08) {
          this.activeHoldNote = null;
          this.app.audio.playBurnRelease("miss");
          this._markMiss(n, "burn");
        }
      }
    }

    if (this.requestedSwordId !== null && !this.fadeOutTriggered && this.songBeat >= this.endBeatLimit - 2.5) {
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
    if (acc >= 90) this.earnedRank = "S";
    else if (acc >= 78) this.earnedRank = "A";
    else if (acc >= 62) this.earnedRank = "B";
    else this.earnedRank = "C";

    this.galonMood = this.earnedRank === "C" ? "angry" : "happy";

    if (this.score > this.app.progress.bestScore) {
      this.app.progress.bestScore = this.score;
      this.app.progress.bestRank = this.earnedRank;
      this.app.saveProgress();
    }

    if (this.earnedRank === "S" || this.earnedRank === "A") {
      this.app.audio.playSwordComplete();
    }
    this.app.updateResultsUI(this.getResultSummary());
  }

  getAccuracy() {
    const total = Math.max(1, this.counts.perfect + this.counts.early + this.counts.late + this.counts.miss);
    const pts = this.counts.perfect * 1.0 + (this.counts.early + this.counts.late) * 0.72;
    return Math.round((pts / total) * 100);
  }

  getResultSummary() {
    return {
      stage: "forge",
      requestedSwordId: this.requestedSwordId,
      swordName: SWORDS[this.currentSwordId].name,
      rank: this.earnedRank,
      score: this.score,
      accuracy: this.getAccuracy(),
      maxCombo: this.maxCombo,
      counts: { ...this.counts },
      swordsForged: this.swordsForgedThisRun.filter(Boolean).length,
      swordsTarget: this.requestedSwordId !== null ? 1 : 4,
      bestScore: this.app.progress.bestScore,
    };
  }

  returnToHub() {
    this.app.audio.stopBGM();
    this.app.updatePauseUI(false);
    this.app.updateResultsUI(null);
    this.app.returnToHub(this.resultShown ? this.getResultSummary() : null);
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
  // Visual Continuity Guarantees:
  //   1. ONLY ONE real sword (matching currentSwordId & swordStage) is EVER drawn per frame — zero double swords!
  //   2. Sword handle is ALWAYS on the RIGHT side (flipX: true on anvil/burn) matching Kaela's Tongs Hand!
  //   3. Kaela's Tongs physically clamp the sword handle on the anvil during Idle, Intro, Hammer, and Bellows!
  //   4. Burn thrusts the real sword straight into the Brick Furnace flames; Flip spins it cleanly mid-air;
  //      Quench plunges the real blade vertically DOWN (handle UP in tongs!) into the Oak Water Barrel!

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

    // 1. Pure-Pixel Bright Forge Stage Background (320x180)
    sprites.drawFrame(ctx, "forge_stage_bg", 0, 0, 0);

    // 2. Animated Scorching Furnace Fire (Low / Med / Roaring!)
    const fireBase = this.fireLevel * 4;
    const fireF = fireBase + (Math.floor(this.localTime * (8 + this.fireLevel * 3)) % 4);
    sprites.drawFrame(ctx, "furnace_fire", fireF, 12, 76);

    // 3. Animated Physical Forge Bellows!
    let belFrame = this.bellowsFrame;
    if (this.bellowsAnimTimer > 0) belFrame = this.bellowsAnimTimer > 0.18 ? 2 : 3;
    else if (cue && cue.note.type === "bellows") belFrame = 1;
    sprites.drawFrame(ctx, "bellows", belFrame, 70, 52);

    // 4. Live Floating GALON-CHAN (BPM-synced diegetic metronome + mood + matching mini coat!)
    const beatFrac = ((this.songBeat % 1) + 1) % 1;
    const galBounce = -Math.round(Math.sin(beatFrac * Math.PI) * 3.5);
    let galF = beatFrac < 0.5 ? 0 : 1;
    if (this.galonMood === "happy") galF = beatFrac < 0.5 ? 2 : 3;
    else if (this.galonMood === "surprised") galF = 4;
    else if (this.galonMood === "angry") galF = 5 + (Math.floor(this.localTime * 10) % 2);
    const galX = this.resultShown ? 186 : 208;
    sprites.drawFrame(ctx, `galon_${coatSuffix}`, galF, galX, 56 + galBounce);

    // 5. Zoomed Forge Kaela (clipped cleanly at anvil top y=132 so her waist tucks cleanly BEHIND the anvil!)
    const kaelaAnim = this._resolveKaelaPose(cue, coatSuffix);
    const kx = Math.round(KAELA_BASE_X + this.kaelaSlideX);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 320, 132);
    ctx.clip();
    sprites.drawFrame(ctx, kaelaAnim.sheet, kaelaAnim.frame, kx, KAELA_BASE_Y);
    ctx.restore();

    // 6. Foreground Heavy Horned Anvil (flashes bright white-gold on Perfect clank!)
    const anvilFrame = this.anvilFlashTimer > 0 ? 1 : 0;
    sprites.drawFrame(ctx, "anvil_fg", anvilFrame, ANVIL_X, ANVIL_Y);

    // 7. THE ONE SINGLE REAL SWORD (drawn at the exact physical spot matching Kaela's current move!)
    this._renderSingleSword(ctx, sprites, kaelaAnim, kx);

    // 8. Quench Splash & Billowing Pure-Pixel Steam over Right Oak Water Barrel!
    if (this.quenchFxTimer >= 0) {
      const qf = Math.min(7, Math.floor((this.quenchFxTimer / 0.85) * 8));
      sprites.drawFrame(ctx, "quench_fx", qf, 240, 56);
    }

    // 9. Flying Pixel Sparks, Embers & Sparkles
    this.particles.renderPixels(ctx);

    if (this.fadeIn > 0) {
      ctx.fillStyle = `rgba(18, 12, 26, ${this.fadeIn})`;
      ctx.fillRect(0, 0, 320, 180);
    }
    ctx.restore();
  }

  _renderSingleSword(ctx, sprites, kaelaAnim, kx) {
    if (this.resultShown || this.songBeat < 4) return;
    const base = kaelaAnim.base;
    const f = kaelaAnim.frame;
    const sid = this.currentSwordId;

    // A. SWORD BURNING: Anvil is EMPTY! Real sword thrust LEFT straight INTO the Brick Furnace fire!
    if (base === "burn") {
      const heatStage = f >= 2 ? 3 : (f === 4 ? 0 : Math.max(1, this.swordStage));
      const bx = f === 4 ? kx + 26 : kx - 15;
      const by = f === 3 ? 89 : 91;
      sprites.drawSword(ctx, sid, heatStage, bx, by, { flipX: true });
      return;
    }

    // B. TONGS BLADE FLIP: Anvil is EMPTY across ALL 5 frames! Real sword lifts, spins mid-air, and lands back!
    if (base === "flip") {
      const st = Math.max(2, this.swordStage);
      if (f === 0) {
        sprites.drawSword(ctx, sid, st, SWORD_ANVIL_X, SWORD_ANVIL_Y - 3, { flipX: true });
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
        sprites.drawSword(ctx, sid, Math.min(3, st + (f === 2 ? 1 : 0)), 136, arcY, { flipX: true, rotation: rot });
      } else if (f === 3) {
        sprites.drawSword(ctx, sid, st, SWORD_ANVIL_X, SWORD_ANVIL_Y, { flipX: true });
        sprites.drawFrame(ctx, "tongs_clamp", 0, 171, 118);
      } else {
        sprites.drawSword(ctx, sid, st, SWORD_ANVIL_X + 6, SWORD_ANVIL_Y - 6, { flipX: true, rotation: -0.45 });
      }
      return;
    }

    // C. WATER QUENCH: Anvil is EMPTY across ALL 5 frames! Handle UP inside tongs, BLADE plunges DOWN into Water!
    if (base === "quench") {
      // With flipX:true (handle on RIGHT) + rotation:-Math.PI/2 (CCW in +Y down Canvas2D) -> HANDLE UP, BLADE TIP DOWN!
      const qx = kx + 154 - 24;
      if (f === 0) {
        sprites.drawSword(ctx, sid, 3, qx, 82, { flipX: true, rotation: -Math.PI / 2 });
      } else if (f === 1 || f === 2) {
        const qStage = f === 1 ? 3 : 4;
        ctx.save();
        ctx.beginPath();
        ctx.rect(226, 56, 94, 55); // y=56..111 clips blade cleanly right at water barrel surface!
        ctx.clip();
        sprites.drawSword(ctx, sid, qStage, qx, 96, { flipX: true, rotation: -Math.PI / 2 });
        ctx.restore();
      } else if (f === 3) {
        sprites.drawSword(ctx, sid, 4, qx - 2, 74, { flipX: true, rotation: -Math.PI / 2 });
      } else {
        sprites.drawSword(ctx, sid, 0, qx - 4, 88, { flipX: true, rotation: -Math.PI / 2 + 0.35 });
      }
      return;
    }

    // D. ANVIL SWORD (Idle, Intro, Hammer, Bellows):
    // Handle ALWAYS on RIGHT (flipX: true) physically clamped by Kaela's Tongs Jaws!
    sprites.drawSword(ctx, sid, this.swordStage, SWORD_ANVIL_X, SWORD_ANVIL_Y, { flipX: true });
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

    if (this.songBeat < 6.5 && !this.action) {
      const idx = Math.min(3, Math.floor((Math.max(0, this.songBeat) / 6.0) * 4));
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
        const seq = [3, 4, 4, 5]; // Smear -> Impact -> Impact -> Recovery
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
        const f = Math.min(2, Math.floor(prog * 3)); // 0 Windup Low -> 1 Mid -> 2 PEAK GLEAM!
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
    const sword = SWORDS[this.currentSwordId];
    const oneBtn = this.app.settings.oneButtonMode;
    const title =
      this.requestedSwordId !== null
        ? sword.name.toUpperCase()
        : `SWORD ${this.currentSwordId + 1}/4 • ${sword.name.toUpperCase()}`;
    const sub = this.requestedSwordId !== null ? "COMMISSION FORGE • 80 BPM" : `${sword.subtitle} • 80 BPM`;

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
        cueText = "HOLDING — HEATING SWORD...";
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
          cueText = "HOLD & RELEASE — BURN SWORD!";
          cueTone = "cue-orange";
        } else if (n.type === "flip") {
          cueText = oneBtn ? "TAP — TONGS FLIP!" : "TAP [FLIP] — FLIP BLADE!";
          cueTone = "cue-cyan";
        } else if (n.type === "quench") {
          cueText = "TAP — WATER QUENCH!";
          cueTone = "cue-cyan";
        }
      } else if (this.songBeat < 6.5) {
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

    // 1. Active Burn Hold Heat Gauge directly above the Brick Furnace!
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

    // 2. Melatonin Shrinking Beat Rings & Crisp Key Badges (world x4 -> 1280x720!)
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
        if (note.label && !practice) {
          text = note.type === "flip" && oneBtn ? `TAP [${tapWord}] TO FLIP THE BLADE!` : note.label;
        }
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

    // 3. Practice Mode Bottom Melatonin Timing Meter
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
      uiCtx.fillStyle = "#ffe074";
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

    // 4. Clean Top HUD Strip (slim progress bar + beat dot on mobile portrait!)
    const totalB = this.requestedSwordId !== null ? COMMISSION_END_BEAT : TOTAL_BEATS;
    const prog = Math.max(0, Math.min(1, this.songBeat / totalB));
    uiCtx.save();
    if (compact) {
      uiCtx.fillStyle = "#362742";
      uiCtx.fillRect(0, 0, 1280, 10);
      uiCtx.fillStyle = SWORDS[this.currentSwordId].accent;
      uiCtx.fillRect(0, 0, Math.round(1280 * prog), 10);
    } else {
      uiCtx.fillStyle = "rgba(18, 12, 26, 0.80)";
      uiCtx.fillRect(0, 0, 1280, 44);
      uiCtx.fillStyle = "#362742";
      uiCtx.fillRect(0, 0, 1280, 5);
      uiCtx.fillStyle = SWORDS[this.currentSwordId].accent;
      uiCtx.fillRect(0, 0, Math.round(1280 * prog), 5);

      uiCtx.textBaseline = "middle";
      uiCtx.font = '800 16px "Segoe UI", system-ui, sans-serif';
      uiCtx.textAlign = "left";
      uiCtx.fillStyle = SWORDS[this.currentSwordId].accent;
      const hdrText =
        this.requestedSwordId !== null
          ? `COMMISSION FORGE   •   ${SWORDS[this.currentSwordId].name.toUpperCase()}`
          : `SWORD ${this.currentSwordId + 1} / 4   •   ${SWORDS[this.currentSwordId].name.toUpperCase()}`;
      uiCtx.fillText(hdrText, 18, 25);

      uiCtx.textAlign = "right";
      const comboStr = this.combo >= 2 ? `${this.combo}x COMBO   •   ` : "";
      uiCtx.fillStyle = "#fff5e2";
      uiCtx.fillText(`${comboStr}${this.score} PTS   •   [ESC] PAUSE`, 1262, 25);
    }

    const beatPulse = 1 - ((this.songBeat % 1) + 1) % 1;
    const pulseR = (compact ? 6.5 : 4.5) + beatPulse * beatPulse * (compact ? 7 : 5.5);
    uiCtx.fillStyle = "#ff596c";
    uiCtx.beginPath();
    uiCtx.arc(640, compact ? 28 : 25, pulseR, 0, Math.PI * 2);
    uiCtx.fill();

    if (this.swordToast.timer > 0) {
      const alpha = Math.min(1, this.swordToast.timer * 1.8);
      uiCtx.globalAlpha = alpha;
      const bw = compact ? 620 : 460, bh = compact ? 78 : 62;
      const bx = (1280 - bw) / 2, by = compact ? 48 : 60;
      this._roundRect(uiCtx, bx, by, bw, bh, 10);
      uiCtx.fillStyle = "rgba(18, 12, 26, 0.90)";
      uiCtx.fill();
      uiCtx.lineWidth = 2.5;
      uiCtx.strokeStyle = SWORDS[this.currentSwordId].accent;
      uiCtx.stroke();

      uiCtx.textAlign = "center";
      uiCtx.font = compact ? '900 24px "Segoe UI", system-ui, sans-serif' : '900 20px "Segoe UI", system-ui, sans-serif';
      uiCtx.fillStyle = SWORDS[this.currentSwordId].accent;
      uiCtx.fillText(this.swordToast.title, 640, by + (compact ? 28 : 23));
      uiCtx.font = compact ? '700 17px "Segoe UI", system-ui, sans-serif' : '600 14px "Segoe UI", system-ui, sans-serif';
      uiCtx.fillStyle = "#efe2f5";
      uiCtx.fillText(this.swordToast.subtitle, 640, by + (compact ? 56 : 45));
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

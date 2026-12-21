/**
 * Main Game Controller for Kaela's Forge — Pure 16-Bit V3 Retro Melatonin-Style Rhythm Game!
 * Dual-canvas pipeline + Responsive Mobile Portrait Handheld Touch Deck:
 *   - #game-canvas (320x180 native pure 16-bit pixel art)
 *   - #ui-canvas   (1280x720) for razor-sharp typography, prompts & Melatonin beat cues!
 *   - #mobile-deck (visible in portrait/mobile viewports) for crisp mobile HUD & ergonomic touch play,
 *     synced 1:1 with direct touch-on-canvas controls!
 */
import { SpriteBank } from "./sprites.js";
import { AudioEngine } from "./audio.js";
import { HubScene } from "./hubScene.js";
import { MiningScene } from "./miningScene.js";
import { ForgeScene } from "./forgeScene.js";
import { SpriteViewer } from "./spriteViewer.js";

const STORAGE_SETTINGS = "kaela_forge_settings_v4";
const STORAGE_PROGRESS = "kaela_forge_progress_v4";
const PORTRAIT_MEDIA_QUERY = "(max-width: 780px), (orientation: portrait) and (max-width: 1024px)";

class KaelaForgeApp {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.ctx = this.canvas.getContext("2d");
    this.ctx.imageSmoothingEnabled = false;

    this.uiCanvas = document.getElementById("ui-canvas");
    this.uiCtx = this.uiCanvas.getContext("2d");

    this.portraitMQ = window.matchMedia ? window.matchMedia(PORTRAIT_MEDIA_QUERY) : null;
    this._compactPortrait = this.portraitMQ ? this.portraitMQ.matches : false;

    this.sprites = new SpriteBank();
    this.audio = new AudioEngine();
    this.hub = new HubScene(this);
    this.mining = new MiningScene(this);
    this.forge = new ForgeScene(this);
    this.viewer = new SpriteViewer(this);

    this.mode = "splash"; // splash | hub | mining | forge
    this.wearingCoat = false; // Always wakes up Coat-OFF!

    // Day <-> Night Looping Progression State
    this.dayNumber = 1;
    this.timeOfDay = "day"; // "day" | "night"
    this.activeRequestSwordId = 0; // 0..3
    this.minedToday = false;
    this.forgedToday = false;

    this.keys = new Set();
    this.touchKeys = new Set();
    this.activePrimaryPointers = new Set();
    this.leftPointers = new Set();
    this.rightPointers = new Set();
    this.hubDragPointerId = null;
    this.hubDragStartX = 0;
    this.hubDragActive = false;

    this.lastTime = performance.now();
    this.ready = false;

    this.settings = this.loadSettings();
    this.progress = this.loadProgress();
    this.audio.offsetMs = this.settings.offsetMs;

    this._mobCache = {};
    this._mobEls = this._grabMobileElements();

    this._bindDOM();
    this._boot();
  }

  isCompactPortrait() {
    return this._compactPortrait;
  }

  _vibrate(ms = 10, pointerType = "touch") {
    if (pointerType !== "touch") return;
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (_) {}
    }
  }

  _grabMobileElements() {
    return {
      deck: document.getElementById("mobile-deck"),
      hubPanel: document.getElementById("mob-hub-panel"),
      rhythmPanel: document.getElementById("mob-rhythm-panel"),
      phasePill: document.getElementById("mob-phase-pill"),
      coatPill: document.getElementById("mob-coat-pill"),
      swordsPill: document.getElementById("mob-swords-pill"),
      goalText: document.getElementById("mob-goal-text"),
      dialogueBox: document.getElementById("mob-dialogue-box"),
      actBtn: document.getElementById("mob-act"),
      actSub: document.getElementById("mob-act-sub"),
      actMain: document.getElementById("mob-act-main"),
      leftBtn: document.getElementById("mob-left"),
      rightBtn: document.getElementById("mob-right"),
      quirkBtn: document.getElementById("mob-quirk"),
      gauntletBtn: document.getElementById("mob-gauntlet"),
      stations: {
        bed: document.getElementById("mob-st-bed"),
        capstock: document.getElementById("mob-st-capstock"),
        door: document.getElementById("mob-st-door"),
        monitor: document.getElementById("mob-st-monitor"),
        galon: document.getElementById("mob-st-galon"),
        anvil: document.getElementById("mob-st-anvil"),
      },
      stageTitle: document.getElementById("mob-stage-title"),
      stageSub: document.getElementById("mob-stage-sub"),
      stageCombo: document.getElementById("mob-stage-combo"),
      stageScore: document.getElementById("mob-stage-score"),
      pauseBtn: document.getElementById("mob-pause-btn"),
      cueStrip: document.getElementById("mob-cue-strip"),
      cueText: document.getElementById("mob-cue-text"),
      holdBarWrap: document.getElementById("mob-hold-bar-wrap"),
      holdBarFill: document.getElementById("mob-hold-bar-fill"),
      hitBtn: document.getElementById("mob-hit-btn"),
      padMain: document.getElementById("mob-pad-main"),
      padSub: document.getElementById("mob-pad-sub"),
      flipBtn: document.getElementById("mob-flip-btn"),
    };
  }

  _clearTouchInputs() {
    this.touchKeys.clear();
    this.leftPointers.clear();
    this.rightPointers.clear();
    this.hubDragPointerId = null;
    this.hubDragActive = false;

    if (this.activePrimaryPointers.size > 0) {
      this.activePrimaryPointers.clear();
      if (this.mode === "mining") this.mining.handlePointerUp(0);
      else if (this.mode === "forge") this.forge.handlePointerUp(0);
    }

    const m = this._mobEls;
    if (m.leftBtn) m.leftBtn.classList.remove("pressed");
    if (m.rightBtn) m.rightBtn.classList.remove("pressed");
    if (m.hitBtn) m.hitBtn.classList.remove("pressed");
    if (m.flipBtn) m.flipBtn.classList.remove("pressed");
  }

  loadSettings() {
    const defaults = { practiceMode: true, oneButtonMode: true, offsetMs: 0 };
    try {
      const raw = localStorage.getItem(STORAGE_SETTINGS);
      return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
    } catch {
      return defaults;
    }
  }

  saveSettings() {
    try {
      localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(this.settings));
    } catch (_) {}
  }

  loadProgress() {
    const defaults = { forgedSwords: [false, false, false, false], bestScore: 0, bestRank: "-" };
    try {
      const raw = localStorage.getItem(STORAGE_PROGRESS);
      return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
    } catch {
      return defaults;
    }
  }

  saveProgress() {
    try {
      localStorage.setItem(STORAGE_PROGRESS, JSON.stringify(this.progress));
    } catch (_) {}
  }

  _syncCanvasResolution() {
    this.canvas.width = this.sprites.canvasWidth;
    this.canvas.height = this.sprites.canvasHeight;
    this.ctx.imageSmoothingEnabled = false;
  }

  async _boot() {
    const loadStatus = document.getElementById("splash-status");
    const startBtn = document.getElementById("btn-enter-workshop");
    try {
      loadStatus.textContent = "Loading Kaela's 307 pure 16-bit V3 Retro pixel frames...";
      await this.sprites.load("assets/sprites_v3/manifest.json", (p) => {
        loadStatus.textContent = `Loading pure 16-bit pixel art... ${Math.round(p * 100)}%`;
      });
      this._syncCanvasResolution();
      loadStatus.textContent = this.isCompactPortrait()
        ? "Workshop ready! Tap below to wake up."
        : "Workshop ready! Click below (or press Space) to wake up.";
      startBtn.disabled = false;
      startBtn.textContent = "WAKE UP IN KAELA'S WORKSHOP";
      this.ready = true;
      this.updateToolbarUI();
    } catch (err) {
      loadStatus.textContent = `Load error: ${err.message}`;
      console.error(err);
    }
    requestAnimationFrame((t) => this._loop(t));
  }

  async enterWorkshopFromSplash() {
    if (!this.ready || this.mode !== "splash") return;
    const status = document.getElementById("splash-status");
    const btn = document.getElementById("btn-enter-workshop");
    btn.disabled = true;
    status.textContent = "Tuning anvil & decoding Kaela's Daytime + Nighttime BGMs...";

    try {
      this.audio.ensureContext();
      await Promise.all([
        this.audio.loadBGM("assets/audio/bgm.mp3", "forge"),
        this.audio.loadBGM("assets/audio/explore_bgm.mp3", "mining"),
      ]);
      this.audio.playUISelect(true);
    } catch (err) {
      status.textContent = `Audio decode error: ${err.message}`;
      btn.disabled = false;
      return;
    }

    document.getElementById("splash-overlay").classList.add("hidden");
    this._clearTouchInputs();
    this.mode = "hub";
    this.timeOfDay = "day";
    this.wearingCoat = false;
    this.minedToday = false;
    this.forgedToday = false;
    this.hub.enter(null, true); // Starts waking up from Bed in Sunlit Morning!
    this.updateToolbarUI();
  }

  cycleSwordRequest() {
    this.activeRequestSwordId = (this.activeRequestSwordId + 1) % 4;
    this.updateToolbarUI();
  }

  advanceToNextMorning() {
    this.dayNumber++;
    this.timeOfDay = "day";
    this.activeRequestSwordId = (this.dayNumber - 1) % 4;
    this.minedToday = false;
    this.forgedToday = false;
    this.wearingCoat = false;
    this.updateToolbarUI();
  }

  startMiningStage(biomeId = 0) {
    this._clearTouchInputs();
    this.mode = "mining";
    this.updateResultsUI(null);
    this.updatePauseUI(false);
    this.mining.enter(biomeId);
    this.updateToolbarUI();
  }

  startForgeStage(requestedSwordId = null) {
    this._clearTouchInputs();
    this.mode = "forge";
    this.updateResultsUI(null);
    this.updatePauseUI(false);
    this.forge.enter(requestedSwordId);
    this.updateToolbarUI();
  }

  returnToHub(resultSummary = null) {
    this._clearTouchInputs();
    if (this.mode === "mining") {
      this.mining.exit();
      if (resultSummary && resultSummary.stage === "mining") {
        // Returning from Cave Mining advances cleanly to Nighttime with mined ores ready!
        this.timeOfDay = "night";
        this.minedToday = true;
      }
    } else if (this.mode === "forge") {
      this.forge.exit();
      if (resultSummary && resultSummary.stage === "forge") {
        this.forgedToday = true;
      }
    }

    this.mode = "hub";
    this.updatePauseUI(false);
    this.updateResultsUI(null);
    this.hub.enter(resultSummary, false);
    this.updateToolbarUI();
  }

  openSpriteViewer() {
    this._clearTouchInputs();
    if (this.mode === "forge" && !this.forge.paused && !this.forge.resultShown) {
      this.forge.togglePause();
    } else if (this.mode === "mining" && !this.mining.paused && !this.mining.resultShown) {
      this.mining.togglePause();
    }
    this.viewer.show();
  }

  updateToolbarUI() {
    const compact = this.isCompactPortrait();

    const pBtn = document.getElementById("btn-practice");
    pBtn.textContent = compact
      ? `Prac:${this.settings.practiceMode ? "ON" : "OFF"}`
      : `Practice: ${this.settings.practiceMode ? "ON" : "OFF"}`;
    pBtn.classList.toggle("active", this.settings.practiceMode);

    const oBtn = document.getElementById("btn-onebtn");
    oBtn.textContent = compact
      ? (this.settings.oneButtonMode ? "1-Btn" : "2-Btn")
      : (this.settings.oneButtonMode ? "1-Button (Space)" : "2-Button (Space+X)");
    oBtn.classList.toggle("active", this.settings.oneButtonMode);

    const wBtn = document.getElementById("btn-workshop");
    wBtn.textContent = compact ? "Hub" : "Workshop";
    wBtn.classList.toggle("hidden", this.mode !== "forge" && this.mode !== "mining");

    const sBtn = document.getElementById("btn-sprites");
    sBtn.textContent = compact ? "Sprites" : "Sprites (V)";

    const hBtn = document.getElementById("btn-help");
    hBtn.textContent = compact ? "?" : "How to Play";

    const resumeBtn = document.getElementById("pause-resume");
    if (resumeBtn) resumeBtn.textContent = compact ? "Resume" : "Resume (ESC)";

    const bestEl = document.getElementById("hud-best");
    const forgedCount = this.progress.forgedSwords.filter(Boolean).length;
    const tod = this.timeOfDay === "day" ? "Day" : "Night";
    bestEl.textContent = `Day ${this.dayNumber} (${tod})  •  Swords: ${forgedCount}/4  •  Best: ${this.progress.bestScore}`;

    document.getElementById("offset-slider").value = this.settings.offsetMs;
    document.getElementById("offset-val").textContent = `${this.settings.offsetMs >= 0 ? "+" : ""}${this.settings.offsetMs} ms`;
  }

  updatePauseUI(paused) {
    if (paused) this._clearTouchInputs();
    const el = document.getElementById("pause-overlay");
    el.classList.toggle("hidden", !paused);
    const title = document.getElementById("pause-title");
    if (title) {
      title.textContent = this.mode === "mining" ? "MINING PAUSED" : "FORGE PAUSED";
    }
    if (paused) this.updateToolbarUI();
  }

  updateResultsUI(summary) {
    const el = document.getElementById("results-overlay");
    if (!summary) {
      el.classList.add("hidden");
      return;
    }
    this._clearTouchInputs();
    el.classList.remove("hidden");
    const rankEl = document.getElementById("res-rank");
    rankEl.textContent = summary.rank;
    rankEl.className = `res-rank rank-${summary.rank.toLowerCase()}`;

    const isMining = summary.stage === "mining";
    const titleEl = document.getElementById("res-title");
    const statLabelEl = document.getElementById("res-extra-label");
    const replayBtn = document.getElementById("res-replay");
    const hubBtn = document.getElementById("res-hub");

    if (isMining) {
      if (titleEl) titleEl.textContent = "EXPEDITION COMPLETE!";
      if (statLabelEl) statLabelEl.textContent = "Ores Mined";
      document.getElementById("res-swords").textContent = `${summary.totalOres} Ores`;
      if (replayBtn) replayBtn.textContent = "Mine Again";
      if (hubBtn) hubBtn.textContent = "Return Home (Night)";
      const quip =
        summary.rank === "S"
          ? `EZGGWP! Motherlode haul from ${summary.biomeName} — ready to forge!`
          : summary.rank === "A"
          ? `Solid ore haul for the ${summary.swordName}! Head back before nightfall.`
          : summary.rank === "B"
          ? `Ores collected! Watch out for dark cave corners next time.`
          : `GET SOME HELP. (Try Practice Mode & don't forget your torches!)`;
      document.getElementById("res-quip").textContent = quip;
    } else {
      if (titleEl) titleEl.textContent = "FORGING COMPLETE!";
      if (statLabelEl) statLabelEl.textContent = "Swords";
      document.getElementById("res-swords").textContent = `${summary.swordsForged} / ${summary.swordsTarget || 4}`;
      if (replayBtn) replayBtn.textContent = "Forge Again";
      if (hubBtn) hubBtn.textContent = "Workshop Hub";
      const quip =
        summary.rank === "S"
          ? "MASTERWORK! Kaela is impressed. Zero sleep wasted."
          : summary.rank === "A"
          ? "Crisp clanks! A true Blacksmith's Apprentice."
          : summary.rank === "B"
          ? "Solid craft! Hang your coat & rest up for tomorrow."
          : "GET SOME HELP. (Try Practice Mode or a quick nap!)";
      document.getElementById("res-quip").textContent = quip;
    }

    document.getElementById("res-score").textContent = summary.score;
    document.getElementById("res-acc").textContent = `${summary.accuracy}%`;
    document.getElementById("res-combo").textContent = `${summary.maxCombo}x`;
    document.getElementById("res-breakdown").textContent =
      `PERFECT ${summary.counts.perfect}  •  EARLY ${summary.counts.early}  •  LATE ${summary.counts.late}  •  MISS ${summary.counts.miss}`;
  }

  _setTextCached(key, el, text) {
    if (!el || this._mobCache[key] === text) return;
    this._mobCache[key] = text;
    el.textContent = text;
  }

  _setClassCached(key, el, cls) {
    if (!el || this._mobCache[key] === cls) return;
    this._mobCache[key] = cls;
    el.className = cls;
  }

  updateMobileUI() {
    if (!this.isCompactPortrait()) return;
    const m = this._mobEls;
    if (!m.deck) return;

    const isRhythm = this.mode === "mining" || this.mode === "forge";
    m.hubPanel.classList.toggle("hidden", isRhythm);
    m.rhythmPanel.classList.toggle("hidden", !isRhythm);

    if (!isRhythm) {
      const isDay = this.timeOfDay === "day";
      const forgedCount = this.progress.forgedSwords.filter(Boolean).length;

      this._setTextCached("phaseTxt", m.phasePill, isDay ? `☀ DAY ${this.dayNumber} MORNING` : `☾ DAY ${this.dayNumber} NIGHT`);
      this._setClassCached("phaseCls", m.phasePill, `mob-badge ${isDay ? "day" : "night"}`);

      this._setTextCached("coatTxt", m.coatPill, this.wearingCoat ? "COAT: ON" : "COAT: OFF");
      this._setClassCached("coatCls", m.coatPill, `mob-badge ${this.wearingCoat ? "coat-on" : ""}`);

      this._setTextCached("swordsTxt", m.swordsPill, `${forgedCount}/4 SWORDS`);
      this._setTextCached("goalTxt", m.goalText, this.hub.getGoalSummary());

      const diag = this.hub.bubbleTimer > 0 && this.hub.bubbleText
        ? this.hub.bubbleText
        : "Tap anywhere on the workshop to walk & interact, or use the buttons below!";
      this._setTextCached("diagTxt", m.dialogueBox, diag);

      const actMeta = this.hub.getPrimaryActionMeta();
      this._setTextCached("actSub", m.actSub, actMeta.sub);
      this._setTextCached("actMain", m.actMain, actMeta.main);
      const actPressed = m.actBtn.classList.contains("pressed") ? " pressed" : "";
      this._setClassCached("actCls", m.actBtn, `mob-btn mob-act${actMeta.tone ? ` ${actMeta.tone}` : ""}${actPressed}`);

      const activeSt = this.hub.getActiveStation();
      const activeId = this.hub.state === "sleeping" ? "bed" : (activeSt ? activeSt.id : null);
      for (const [id, btn] of Object.entries(m.stations)) {
        if (!btn) continue;
        const locked =
          (id === "door" && (!isDay || !this.wearingCoat)) ||
          (id === "bed" && this.wearingCoat) ||
          (id === "anvil" && isDay && !this.minedToday);
        const cls = `mob-station-btn${activeId === id ? " active" : ""}${locked ? " locked" : ""}`;
        this._setClassCached(`st_${id}`, btn, cls);
      }
      return;
    }

    // Rhythm Stage (Mining or Forge)
    const state = this.mode === "mining" ? this.mining.getMobileCueState() : this.forge.getMobileCueState();
    this._setTextCached("stTitle", m.stageTitle, state.title);
    this._setTextCached("stSub", m.stageSub, state.sub);
    this._setTextCached("stScore", m.stageScore, `${state.score} PTS`);

    const showCombo = state.combo >= 2;
    m.stageCombo.classList.toggle("hidden", !showCombo);
    if (showCombo) this._setTextCached("stCombo", m.stageCombo, `${state.combo}x COMBO`);

    this._setTextCached("cueTxt", m.cueText, state.cueText);
    this._setClassCached("cueCls", m.cueStrip, `mob-cue-strip${state.cueTone ? ` ${state.cueTone}` : ""}`);

    const showHold = state.holdProgress !== null;
    m.holdBarWrap.classList.toggle("hidden", !showHold);
    if (showHold) {
      const pct = `${Math.round(state.holdProgress * 100)}%`;
      if (this._mobCache.holdPct !== pct) {
        this._mobCache.holdPct = pct;
        m.holdBarFill.style.width = pct;
      }
    }

    this._setTextCached("padMain", m.padMain, state.padMain);
    this._setTextCached("padSub", m.padSub, state.padSub);

    const isMining = this.mode === "mining";
    m.hitBtn.classList.toggle("mode-mining", isMining);
    m.hitBtn.classList.toggle("holding", state.holding);
    m.flipBtn.classList.toggle("hidden", isMining || this.settings.oneButtonMode);
  }

  _stepAudioOffset(delta) {
    const next = Math.max(-120, Math.min(120, this.settings.offsetMs + delta));
    this.settings.offsetMs = next;
    this.audio.offsetMs = next;
    this.saveSettings();
    this.updateToolbarUI();
    if (this.audio.ctx) this.audio.playUISelect(delta > 0);
  }

  _handlePrimaryDown(pointerId, pointerType = "mouse") {
    this.audio.ensureContext();
    if (this.mode === "mining") {
      if (this.mining.paused || this.mining.resultShown) return;
      this.activePrimaryPointers.add(pointerId);
      if (this._mobEls.hitBtn) this._mobEls.hitBtn.classList.add("pressed");
      this._vibrate(10, pointerType);
      this.mining.onPrimaryPress();
    } else if (this.mode === "forge") {
      if (this.forge.paused || this.forge.resultShown) return;
      this.activePrimaryPointers.add(pointerId);
      if (this._mobEls.hitBtn) this._mobEls.hitBtn.classList.add("pressed");
      this._vibrate(10, pointerType);
      this.forge.onPrimaryPress();
    }
  }

  _handlePrimaryUp(pointerId) {
    if (!this.activePrimaryPointers.has(pointerId)) return;
    this.activePrimaryPointers.delete(pointerId);
    if (this.activePrimaryPointers.size === 0) {
      if (this._mobEls.hitBtn) this._mobEls.hitBtn.classList.remove("pressed");
      if (this.mode === "mining") this.mining.handlePointerUp(0);
      else if (this.mode === "forge") this.forge.handlePointerUp(0);
    }
  }

  _bindDOM() {
    // Sync compact portrait mode dynamically on resize / device rotation!
    const syncPortraitMode = () => {
      this._compactPortrait = this.portraitMQ ? this.portraitMQ.matches : window.innerWidth <= 780;
      this.updateToolbarUI();
    };
    if (this.portraitMQ) {
      if (this.portraitMQ.addEventListener) this.portraitMQ.addEventListener("change", syncPortraitMode);
      else if (this.portraitMQ.addListener) this.portraitMQ.addListener(syncPortraitMode);
    }
    window.addEventListener("resize", syncPortraitMode);

    document.getElementById("btn-enter-workshop").addEventListener("click", () => {
      this.enterWorkshopFromSplash();
    });

    document.getElementById("btn-practice").addEventListener("click", () => {
      this.settings.practiceMode = !this.settings.practiceMode;
      this.saveSettings();
      this.updateToolbarUI();
      if (this.audio.ctx) this.audio.playUISelect(this.settings.practiceMode);
    });
    document.getElementById("btn-onebtn").addEventListener("click", () => {
      this.settings.oneButtonMode = !this.settings.oneButtonMode;
      this.saveSettings();
      this.updateToolbarUI();
      if (this.audio.ctx) this.audio.playUISelect(true);
    });
    document.getElementById("btn-sprites").addEventListener("click", () => {
      if (this.ready) this.openSpriteViewer();
    });
    document.getElementById("btn-workshop").addEventListener("click", () => {
      if (this.mode === "forge" || this.mode === "mining") this.returnToHub();
    });
    document.getElementById("btn-help").addEventListener("click", () => {
      document.getElementById("help-modal").classList.toggle("hidden");
    });
    document.getElementById("help-close").addEventListener("click", () => {
      document.getElementById("help-modal").classList.add("hidden");
    });

    document.getElementById("pause-resume").addEventListener("click", () => {
      this.audio.ensureContext();
      if (this.mode === "mining") this.mining.togglePause();
      else if (this.mode === "forge") this.forge.togglePause();
    });
    document.getElementById("pause-restart").addEventListener("click", () => {
      this.audio.ensureContext();
      this.updatePauseUI(false);
      if (this.mode === "mining") this.mining.enter(this.mining.biomeId);
      else if (this.mode === "forge") this.forge.enter(this.forge.requestedSwordId);
    });
    document.getElementById("pause-hub").addEventListener("click", () => this.returnToHub());
    document.getElementById("offset-slider").addEventListener("input", (e) => {
      this.settings.offsetMs = parseInt(e.target.value, 10) || 0;
      this.audio.offsetMs = this.settings.offsetMs;
      this.saveSettings();
      this.updateToolbarUI();
    });
    document.getElementById("offset-minus").addEventListener("click", () => this._stepAudioOffset(-5));
    document.getElementById("offset-plus").addEventListener("click", () => this._stepAudioOffset(5));

    document.getElementById("res-replay").addEventListener("click", () => {
      this.audio.ensureContext();
      this.audio.playUISelect(true);
      this.updateResultsUI(null);
      if (this.mode === "mining") this.mining.enter(this.mining.biomeId);
      else if (this.mode === "forge") this.forge.enter(this.forge.requestedSwordId);
    });
    document.getElementById("res-hub").addEventListener("click", () => {
      this.audio.ensureContext();
      this.audio.playUISelect(true);
      if (this.mode === "mining") this.returnToHub(this.mining.getResultSummary());
      else if (this.mode === "forge") this.returnToHub(this.forge.getResultSummary());
    });

    // ==================== MOBILE HANDHELD TOUCH DECK ====================
    const m = this._mobEls;
    if (m.deck) {
      m.deck.addEventListener("contextmenu", (e) => e.preventDefault());
    }

    const bindHoldWalk = (btn, keyCode, pointerSet) => {
      if (!btn) return;
      const onDown = (e) => {
        e.preventDefault();
        if (this.mode !== "hub" || this.viewer.open) return;
        this.audio.ensureContext();
        if (this.hub.state === "sleeping") {
          this.hub.triggerPrimaryAction();
          return;
        }
        pointerSet.add(e.pointerId);
        this.touchKeys.add(keyCode);
        btn.classList.add("pressed");
        try { btn.setPointerCapture(e.pointerId); } catch (_) {}
      };
      const onUp = (e) => {
        if (!pointerSet.has(e.pointerId)) return;
        pointerSet.delete(e.pointerId);
        if (pointerSet.size === 0) {
          this.touchKeys.delete(keyCode);
          btn.classList.remove("pressed");
        }
      };
      btn.addEventListener("pointerdown", onDown);
      btn.addEventListener("pointerup", onUp);
      btn.addEventListener("pointercancel", onUp);
      btn.addEventListener("lostpointercapture", onUp);
    };
    bindHoldWalk(m.leftBtn, "ArrowLeft", this.leftPointers);
    bindHoldWalk(m.rightBtn, "ArrowRight", this.rightPointers);

    if (m.actBtn) {
      m.actBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (this.mode !== "hub" || this.viewer.open) return;
        this.audio.ensureContext();
        m.actBtn.classList.add("pressed");
        this._vibrate(12, e.pointerType);
        this.hub.triggerPrimaryAction();
      });
      const clearAct = () => m.actBtn.classList.remove("pressed");
      m.actBtn.addEventListener("pointerup", clearAct);
      m.actBtn.addEventListener("pointercancel", clearAct);
      m.actBtn.addEventListener("pointerleave", clearAct);
    }

    if (m.quirkBtn) {
      m.quirkBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (this.mode !== "hub" || this.viewer.open) return;
        this.audio.ensureContext();
        this._vibrate(8, e.pointerType);
        if (this.hub.state === "idle" || this.hub.state === "quirk") {
          this.hub.triggerQuirk();
        }
      });
    }

    if (m.gauntletBtn) {
      m.gauntletBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (this.mode !== "hub" || this.viewer.open) return;
        this.audio.ensureContext();
        this._vibrate(14, e.pointerType);
        this.hub.triggerGauntlet();
      });
    }

    for (const [stationId, btn] of Object.entries(m.stations)) {
      if (!btn) continue;
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (this.mode !== "hub" || this.viewer.open) return;
        this.audio.ensureContext();
        this._vibrate(8, e.pointerType);
        this.hub.goToStation(stationId);
      });
    }

    if (m.pauseBtn) {
      m.pauseBtn.addEventListener("click", () => {
        if (this.mode === "mining") this.mining.togglePause();
        else if (this.mode === "forge") this.forge.togglePause();
      });
    }

    if (m.hitBtn) {
      m.hitBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (this.viewer.open) return;
        try { m.hitBtn.setPointerCapture(e.pointerId); } catch (_) {}
        this._handlePrimaryDown(e.pointerId, e.pointerType);
      });
      const releasePad = (e) => this._handlePrimaryUp(e.pointerId);
      m.hitBtn.addEventListener("pointerup", releasePad);
      m.hitBtn.addEventListener("pointercancel", releasePad);
      m.hitBtn.addEventListener("lostpointercapture", releasePad);
    }

    if (m.flipBtn) {
      m.flipBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (this.viewer.open || this.mode !== "forge") return;
        if (this.forge.paused || this.forge.resultShown) return;
        this.audio.ensureContext();
        m.flipBtn.classList.add("pressed");
        this._vibrate(10, e.pointerType);
        this.forge.onFlipPress();
      });
      const clearFlip = () => m.flipBtn.classList.remove("pressed");
      m.flipBtn.addEventListener("pointerup", clearFlip);
      m.flipBtn.addEventListener("pointercancel", clearFlip);
      m.flipBtn.addEventListener("pointerleave", clearFlip);
    }

    // ==================== KEYBOARD & CANVAS POINTER/TOUCH ====================
    window.addEventListener("keydown", (e) => {
      if (["Space", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.code)) {
        e.preventDefault();
      }
      if (this.viewer.open) {
        if (e.code === "Escape" || e.code === "KeyV") this.viewer.hide();
        else if (e.code === "ArrowLeft") this.viewer.step(-1);
        else if (e.code === "ArrowRight") this.viewer.step(1);
        return;
      }
      const helpModal = document.getElementById("help-modal");
      if (!helpModal.classList.contains("hidden")) {
        if (e.code === "Escape") helpModal.classList.add("hidden");
        return;
      }
      if (this.mode === "splash") {
        if (this.ready && (e.code === "Space" || e.code === "Enter")) {
          this.enterWorkshopFromSplash();
        }
        return;
      }

      this.keys.add(e.code);
      if (this.mode === "hub") this.hub.handleKeyDown(e);
      else if (this.mode === "mining") this.mining.handleKeyDown(e);
      else if (this.mode === "forge") this.forge.handleKeyDown(e);
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
      if (this.mode === "mining") this.mining.handleKeyUp(e);
      else if (this.mode === "forge") this.forge.handleKeyUp(e);
    });

    const toWorldCoords = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * 320,
        y: ((e.clientY - rect.top) / rect.height) * 180,
      };
    };

    this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    this.canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (this.viewer.open || this.mode === "splash") return;
      this.audio.ensureContext();
      const { x, y } = toWorldCoords(e);
      if (this.mode === "hub") {
        this.hubDragPointerId = e.pointerId;
        this.hubDragStartX = x;
        this.hubDragActive = false;
        this._vibrate(8, e.pointerType);
        this.hub.handlePointerDown(x, y);
      } else if (this.mode === "mining") {
        this._handlePrimaryDown(e.pointerId, e.pointerType);
      } else if (this.mode === "forge") {
        if (e.button === 2 && !this.settings.oneButtonMode) {
          this.forge.handlePointerDown(x, y, 2);
        } else {
          this._handlePrimaryDown(e.pointerId, e.pointerType);
        }
      }
    });

    this.canvas.addEventListener("pointermove", (e) => {
      if (this.mode !== "hub" || e.pointerId !== this.hubDragPointerId) return;
      const { x } = toWorldCoords(e);
      if (!this.hubDragActive && Math.abs(x - this.hubDragStartX) >= 10) {
        this.hubDragActive = true;
      }
      if (this.hubDragActive) {
        this.hub.handlePointerDrag(x);
      }
    });

    const handleGlobalPointerEnd = (e) => {
      if (e.pointerId === this.hubDragPointerId) {
        this.hubDragPointerId = null;
        this.hubDragActive = false;
      }
      this._handlePrimaryUp(e.pointerId);
    };
    window.addEventListener("pointerup", handleGlobalPointerEnd);
    window.addEventListener("pointercancel", handleGlobalPointerEnd);

    window.addEventListener("blur", () => {
      this.keys.clear();
      this._clearTouchInputs();
    });

    // Auto-pause active rhythm stage when mobile browser switches apps / screen locks
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) return;
      this.keys.clear();
      this._clearTouchInputs();
      if (this.mode === "mining" && !this.mining.paused && !this.mining.resultShown) {
        this.mining.togglePause();
      } else if (this.mode === "forge" && !this.forge.paused && !this.forge.resultShown) {
        this.forge.togglePause();
      }
    });
  }

  _loop(now) {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.viewer.open) {
      this.viewer.update(dt);
    }

    if (this.ready) {
      this.uiCtx.clearRect(0, 0, this.uiCanvas.width, this.uiCanvas.height);

      if (this.mode === "hub" || this.mode === "splash") {
        let activeKeys = this.keys;
        if (this.mode === "hub" && this.touchKeys.size > 0) {
          activeKeys = new Set([...this.keys, ...this.touchKeys]);
        }
        this.hub.update(dt, this.mode === "hub" ? activeKeys : new Set());
        this.hub.render(this.ctx);
        if (this.mode === "hub") this.hub.renderUI(this.uiCtx);
      } else if (this.mode === "mining") {
        this.mining.update(dt);
        this.mining.render(this.ctx);
        this.mining.renderUI(this.uiCtx);
      } else if (this.mode === "forge") {
        this.forge.update(dt);
        this.forge.render(this.ctx);
        this.forge.renderUI(this.uiCtx);
      }

      this.updateMobileUI();
    }

    requestAnimationFrame((t) => this._loop(t));
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.kaelaForge = new KaelaForgeApp();
});

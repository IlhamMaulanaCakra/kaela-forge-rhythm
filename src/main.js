/**
 * Main Game Controller for Kaela's Forge — V4 Hi-Bit Pure Pixel Melatonin-Style Rhythm Game!
 * Dual-canvas pipeline:
 *   - #game-canvas (640x360 V4 Hi-Bit exact 2x scale, or 320x180 V3 Retro exact 4x fallback!)
 *   - #ui-canvas   (1280x720) for razor-sharp typography, prompts & Melatonin beat cues!
 *
 * Complete 2-Stage Day <-> Night Looping Flow:
 *   1. Wake up in Sunlit Morning (Coat OFF) -> Sword Commission received!
 *   2. Grab Long Coat from Capstock (required outdoors!) -> Exit Unlocked Front Door
 *   3. Daytime 2D Minecraft-Style Cave Mining ("Time to Explore!", 126 BPM, 1-Button!)
 *   4. Return Home at Nighttime (Front Door locked!) -> Forge Requested Sword at Anvil
 *      ("The Blacksmith's Apprentice", 80 BPM, 1-Button!)
 *   5. Hang Coat on Capstock -> Sleep in Bed -> Wake up to Next Morning & Next Sword Request!
 */
import { SpriteBank } from "./sprites.js";
import { AudioEngine } from "./audio.js";
import { HubScene } from "./hubScene.js";
import { MiningScene } from "./miningScene.js";
import { ForgeScene } from "./forgeScene.js";
import { SpriteViewer } from "./spriteViewer.js";

const STORAGE_SETTINGS = "kaela_forge_settings_v4";
const STORAGE_PROGRESS = "kaela_forge_progress_v4";

class KaelaForgeApp {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.ctx = this.canvas.getContext("2d");
    this.ctx.imageSmoothingEnabled = false;

    this.uiCanvas = document.getElementById("ui-canvas");
    this.uiCtx = this.uiCanvas.getContext("2d");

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
    this.lastTime = performance.now();
    this.ready = false;

    this.settings = this.loadSettings();
    this.progress = this.loadProgress();
    this.audio.offsetMs = this.settings.offsetMs;

    this._bindDOM();
    this._boot();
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
      loadStatus.textContent = "Workshop ready! Click below (or press Space) to wake up.";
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
    this.mode = "mining";
    this.updateResultsUI(null);
    this.updatePauseUI(false);
    this.mining.enter(biomeId);
    this.updateToolbarUI();
  }

  startForgeStage(requestedSwordId = null) {
    this.mode = "forge";
    this.updateResultsUI(null);
    this.updatePauseUI(false);
    this.forge.enter(requestedSwordId);
    this.updateToolbarUI();
  }

  returnToHub(resultSummary = null) {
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
    if (this.mode === "forge" && !this.forge.paused && !this.forge.resultShown) {
      this.forge.togglePause();
    } else if (this.mode === "mining" && !this.mining.paused && !this.mining.resultShown) {
      this.mining.togglePause();
    }
    this.viewer.show();
  }

  updateToolbarUI() {
    const pBtn = document.getElementById("btn-practice");
    pBtn.textContent = `Practice: ${this.settings.practiceMode ? "ON" : "OFF"}`;
    pBtn.classList.toggle("active", this.settings.practiceMode);

    const oBtn = document.getElementById("btn-onebtn");
    oBtn.textContent = this.settings.oneButtonMode ? "1-Button (Space)" : "2-Button (Space+X)";
    oBtn.classList.toggle("active", this.settings.oneButtonMode);

    const wBtn = document.getElementById("btn-workshop");
    wBtn.classList.toggle("hidden", this.mode !== "forge" && this.mode !== "mining");

    const bestEl = document.getElementById("hud-best");
    const forgedCount = this.progress.forgedSwords.filter(Boolean).length;
    const tod = this.timeOfDay === "day" ? "Day" : "Night";
    bestEl.textContent = `Day ${this.dayNumber} (${tod})  •  Swords: ${forgedCount}/4  •  Best: ${this.progress.bestScore}`;

    document.getElementById("offset-slider").value = this.settings.offsetMs;
    document.getElementById("offset-val").textContent = `${this.settings.offsetMs >= 0 ? "+" : ""}${this.settings.offsetMs} ms`;
  }

  updatePauseUI(paused) {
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

  _bindDOM() {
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
      if (this.mode === "mining") this.mining.togglePause();
      else if (this.mode === "forge") this.forge.togglePause();
    });
    document.getElementById("pause-restart").addEventListener("click", () => {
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

    document.getElementById("res-replay").addEventListener("click", () => {
      this.audio.playUISelect(true);
      this.updateResultsUI(null);
      if (this.mode === "mining") this.mining.enter(this.mining.biomeId);
      else if (this.mode === "forge") this.forge.enter(this.forge.requestedSwordId);
    });
    document.getElementById("res-hub").addEventListener("click", () => {
      this.audio.playUISelect(true);
      if (this.mode === "mining") this.returnToHub(this.mining.getResultSummary());
      else if (this.mode === "forge") this.returnToHub(this.forge.getResultSummary());
    });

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
      if (this.viewer.open || this.mode === "splash") return;
      const { x, y } = toWorldCoords(e);
      if (this.mode === "hub") this.hub.handlePointerDown(x, y);
      else if (this.mode === "mining") this.mining.handlePointerDown(x, y, e.button);
      else if (this.mode === "forge") this.forge.handlePointerDown(x, y, e.button);
    });
    window.addEventListener("pointerup", (e) => {
      if (this.mode === "mining") this.mining.handlePointerUp(e.button);
      else if (this.mode === "forge") this.forge.handlePointerUp(e.button);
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
        this.hub.update(dt, this.mode === "hub" ? this.keys : new Set());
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
    }

    requestAnimationFrame((t) => this._loop(t));
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.kaelaForge = new KaelaForgeApp();
});

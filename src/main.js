/**
 * Main Game Controller for Kaela's Forge — Pure 16-Bit V3 Retro Blacksmith & Mining Rhythm Game!
 * Full Loop:
 *   - 4-Quarter Daily Cap: 3/4 Active Slots (Mining or Forging in any order) + 1/4 Mandatory Sleep!
 *   - Persistent Order Board (Max 8, 2-4 RNG daily, max 2 declines/day, 3-day expiry)
 *   - 3 Minecraft Mines (Mineshaft, Deepslate, The Nether — 1 per trip, strict MC RNG + Fog-of-War!)
 *   - MC-Accurate Recipes across 20 Tools & Weapons (Sword, Pickaxe, Axe, Shovel, Hoe x Iron/Gold/Diamond/Netherite)
 *   - Dynamic Queue Forging (1-4 Normal flow or 5-8 Double-Time 2x Rush!)
 *   - Coins Economy -> Mining Backpack Upgrades (12->20->30->45) & Workshop Forge Upgrades (2->4->6->8)!
 */
import { SpriteBank } from "./sprites.js";
import { AudioEngine } from "./audio.js";
import { HubScene } from "./hubScene.js";
import { MiningScene } from "./miningScene.js";
import { ForgeScene } from "./forgeScene.js";
import { SpriteViewer } from "./spriteViewer.js";
import {
  ACTIONS_PER_DAY,
  BACKPACK_UPGRADES,
  GEAR_SHAPES,
  MATERIALS,
  MAX_DECLINES_PER_DAY,
  MAX_ORDERS,
  MINES,
  MINE_BY_ID,
  ORES,
  ORE_LIST,
  WORKSHOP_UPGRADES,
  applyCraftCost,
  checkCraftAffordability,
  createEmptyInventory,
  formatOreCost,
  gearKey,
  generateDailyOrders,
  getDayPhaseMeta,
  getGearMeta,
  refundCraftCost,
} from "./gameData.js";

const STORAGE_SETTINGS = "kaela_forge_settings_v5";
const STORAGE_STATE = "kaela_forge_state_v5";
const PORTRAIT_MEDIA_QUERY = "(max-width: 780px), (orientation: portrait) and (max-width: 1024px)";

function createFreshState() {
  return {
    dayNumber: 1,
    slotsUsed: 0, // 0..3 (3 active slots + 1/4 sleep!)
    coins: 0,
    backpackLevel: 0,
    workshopLevel: 0,
    declinesLeftToday: MAX_DECLINES_PER_DAY,
    inventory: createEmptyInventory(),
    craftedStock: {}, // { iron_sword: 1, diamond_pickaxe: 1, ... }
    orders: generateDailyOrders(1, 0),
    forgedGallery: [], // unique gear keys forged (shown on Workshop Trophy Rack!)
    totalCompletedOrders: 0,
    bestScore: 0,
  };
}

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
    this.wearingCoat = false;

    this.settings = this.loadSettings();
    this.state = this.loadState();
    this.audio.offsetMs = this.settings.offsetMs;

    // Active Workshop Modal UI state
    this.ledgerOpen = false;
    this.ledgerTab = "orders"; // orders | chest | shop
    this.mineModalOpen = false;
    this.forgeModalOpen = false;
    this.forgePickerTab = "orders"; // orders | free
    this.forgeFreeMat = "iron";
    this.draftForgeQueue = [];
    this.resetConfirmArmed = false;

    // Input & Touch Tracking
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

    this._mobCache = {};
    this._mobEls = this._grabMobileElements();

    this._bindDOM();
    this._boot();
  }

  isCompactPortrait() {
    return this._compactPortrait;
  }

  hasOpenModal() {
    const helpOpen = !document.getElementById("help-modal").classList.contains("hidden");
    return this.viewer.open || helpOpen || this.ledgerOpen || this.mineModalOpen || this.forgeModalOpen;
  }

  getActionsLeft() {
    return Math.max(0, ACTIONS_PER_DAY - this.state.slotsUsed);
  }

  getBackpackCapacity() {
    const tier = BACKPACK_UPGRADES[this.state.backpackLevel] || BACKPACK_UPGRADES[0];
    return tier.capacity;
  }

  getMaxForgeSlots() {
    const tier = WORKSHOP_UPGRADES[this.state.workshopLevel] || WORKSHOP_UPGRADES[0];
    return tier.maxForge;
  }

  canCraftOrder(order) {
    const key = gearKey(order.material, order.shape);
    if ((this.state.craftedStock[key] || 0) > 0) return true;
    return checkCraftAffordability(this.state.inventory, this.state.craftedStock, order.material, order.shape).canCraft;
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
      slotsPill: document.getElementById("mob-slots-pill"),
      coinsPill: document.getElementById("mob-coins-pill"),
      coatPill: document.getElementById("mob-coat-pill"),
      goalText: document.getElementById("mob-goal-text"),
      dialogueBox: document.getElementById("mob-dialogue-box"),
      actBtn: document.getElementById("mob-act"),
      actSub: document.getElementById("mob-act-sub"),
      actMain: document.getElementById("mob-act-main"),
      leftBtn: document.getElementById("mob-left"),
      rightBtn: document.getElementById("mob-right"),
      quirkBtn: document.getElementById("mob-quirk"),
      ledgerBtn: document.getElementById("mob-ledger-btn"),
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
    try { localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(this.settings)); } catch (_) {}
  }

  loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_STATE);
      if (!raw) return createFreshState();
      const parsed = JSON.parse(raw);
      const fresh = createFreshState();
      return {
        ...fresh,
        ...parsed,
        inventory: { ...createEmptyInventory(), ...(parsed.inventory || {}) },
        craftedStock: { ...(parsed.craftedStock || {}) },
        orders: Array.isArray(parsed.orders) ? parsed.orders.slice(0, MAX_ORDERS) : fresh.orders,
        forgedGallery: Array.isArray(parsed.forgedGallery) ? parsed.forgedGallery : [],
      };
    } catch {
      return createFreshState();
    }
  }

  saveState() {
    try { localStorage.setItem(STORAGE_STATE, JSON.stringify(this.state)); } catch (_) {}
  }

  resetSaveState() {
    this.state = createFreshState();
    this.wearingCoat = false;
    this.saveState();
    this.closeAllWorkshopModals();
    this.hub.enter(null, true);
    this.updateToolbarUI();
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
      loadStatus.textContent = "Loading Kaela's 411 pure 16-bit V3 pixel frames (incl. 20 Minecraft gear)...";
      await this.sprites.load("assets/sprites_v3/manifest.json", (p) => {
        loadStatus.textContent = `Loading pure 16-bit pixel art... ${Math.round(p * 100)}%`;
      });
      this._syncCanvasResolution();
      loadStatus.textContent = this.isCompactPortrait()
        ? "Workshop ready! Tap below to start your blacksmith shift."
        : "Workshop ready! Click below (or press Space) to enter Kaela's Workshop.";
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
    status.textContent = "Tuning anvil & decoding Kaela's Mining + Forging BGMs...";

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
    this.wearingCoat = false;
    this.hub.enter(null, this.state.slotsUsed === 0);
    this.updateToolbarUI();
  }

  // ==================== DAY LIFECYCLE, LOOT & ORDER ECONOMY ====================

  advanceToNextMorning() {
    this.state.dayNumber++;
    this.state.slotsUsed = 0;
    this.state.declinesLeftToday = MAX_DECLINES_PER_DAY;
    this.wearingCoat = false;

    // Decrement order deadlines & expire any that reached 0!
    let expiredCount = 0;
    const kept = [];
    for (const ord of this.state.orders) {
      const nextDays = (ord.daysLeft ?? 3) - 1;
      if (nextDays <= 0) expiredCount++;
      else kept.push({ ...ord, daysLeft: nextDays });
    }

    const fresh = generateDailyOrders(this.state.dayNumber, kept.length);
    this.state.orders = [...kept, ...fresh].slice(0, MAX_ORDERS);
    this.saveState();
    this.updateToolbarUI();
    return { expiredCount, addedCount: fresh.length };
  }

  commitMiningLoot(summary) {
    // 1/4 day spent!
    this.state.slotsUsed = Math.min(ACTIONS_PER_DAY, this.state.slotsUsed + 1);
    for (const [ore, amt] of Object.entries(summary.bag || {})) {
      if (amt > 0) {
        this.state.inventory[ore] = (this.state.inventory[ore] || 0) + amt;
      }
    }
    if (summary.score > this.state.bestScore) this.state.bestScore = summary.score;
    this.saveState();
    this.updateToolbarUI();
  }

  commitForgeResults(summary) {
    // 1/4 day spent!
    this.state.slotsUsed = Math.min(ACTIONS_PER_DAY, this.state.slotsUsed + 1);
    this.state.coins += summary.totalCoinsEarned || 0;

    const fulfilledIds = new Set();
    for (const out of summary.itemOutcomes || []) {
      if (!out.success) continue;
      const gKey = gearKey(out.material, out.shape);
      if (!this.state.forgedGallery.includes(gKey)) {
        this.state.forgedGallery.push(gKey);
      }
      if (out.orderId) {
        fulfilledIds.add(out.orderId);
        this.state.totalCompletedOrders++;
      } else {
        this.state.craftedStock[gKey] = (this.state.craftedStock[gKey] || 0) + 1;
      }
    }

    if (fulfilledIds.size > 0) {
      this.state.orders = this.state.orders.filter((o) => !fulfilledIds.has(o.id));
    }
    if (summary.score > this.state.bestScore) this.state.bestScore = summary.score;
    this.saveState();
    this.updateToolbarUI();
  }

  deliverOrderFromStock(orderId) {
    const idx = this.state.orders.findIndex((o) => o.id === orderId);
    if (idx < 0) return false;
    const ord = this.state.orders[idx];
    const key = gearKey(ord.material, ord.shape);
    if ((this.state.craftedStock[key] || 0) <= 0) return false;

    this.state.craftedStock[key]--;
    if (this.state.craftedStock[key] <= 0) delete this.state.craftedStock[key];
    this.state.orders.splice(idx, 1);
    this.state.coins += ord.reward;
    this.state.totalCompletedOrders++;
    this.saveState();
    this.audio.playSwordComplete();
    this.updateToolbarUI();
    return true;
  }

  declineOrder(orderId) {
    if (this.state.declinesLeftToday <= 0) return false;
    const idx = this.state.orders.findIndex((o) => o.id === orderId);
    if (idx < 0) return false;
    this.state.orders.splice(idx, 1);
    this.state.declinesLeftToday--;
    this.saveState();
    this.audio.playUISelect(false);
    this.updateToolbarUI();
    return true;
  }

  sellOre(oreId, amount = 1) {
    const info = ORES[oreId];
    if (!info) return false;
    const have = this.state.inventory[oreId] || 0;
    const qty = Math.min(have, amount);
    if (qty <= 0) return false;
    this.state.inventory[oreId] -= qty;
    this.state.coins += qty * info.sellCoins;
    this.saveState();
    this.audio.playUISelect(true);
    this.updateToolbarUI();
    return true;
  }

  buyBackpackUpgrade() {
    const next = BACKPACK_UPGRADES[this.state.backpackLevel + 1];
    if (!next || this.state.coins < next.cost) return false;
    this.state.coins -= next.cost;
    this.state.backpackLevel = next.level;
    this.saveState();
    this.audio.playSwordComplete();
    this.updateToolbarUI();
    return true;
  }

  buyWorkshopUpgrade() {
    const next = WORKSHOP_UPGRADES[this.state.workshopLevel + 1];
    if (!next || this.state.coins < next.cost) return false;
    this.state.coins -= next.cost;
    this.state.workshopLevel = next.level;
    this.saveState();
    this.audio.playSwordComplete();
    this.updateToolbarUI();
    return true;
  }

  // ==================== STAGE TRANSITIONS ====================

  startMiningStage(mineId = "mineshaft") {
    this._clearTouchInputs();
    this.closeAllWorkshopModals();
    this.mode = "mining";
    this.updateResultsUI(null);
    this.updatePauseUI(false);
    this.mining.enter(mineId);
    this.updateToolbarUI();
  }

  startForgeStage(queue = []) {
    this._clearTouchInputs();
    this.closeAllWorkshopModals();
    this.mode = "forge";
    this.updateResultsUI(null);
    this.updatePauseUI(false);
    this.forge.enter(queue);
    this.updateToolbarUI();
  }

  returnToHub(resultSummary = null, abandoned = false) {
    this._clearTouchInputs();
    if (this.mode === "mining") {
      this.mining.exit();
    } else if (this.mode === "forge") {
      // If abandoning mid-shift before results, refund all queued craft ores/stock!
      if (abandoned && !this.forge.resultShown) {
        for (const q of this.forge.queue) {
          refundCraftCost(this.state.inventory, this.state.craftedStock, q.paidCost);
        }
        this.saveState();
      }
      this.forge.exit();
    }

    this.mode = "hub";
    this.updatePauseUI(false);
    this.updateResultsUI(null);
    this.hub.enter(resultSummary, false);
    this.updateToolbarUI();
  }

  openSpriteViewer() {
    this._clearTouchInputs();
    this.closeAllWorkshopModals();
    if (this.mode === "forge" && !this.forge.paused && !this.forge.resultShown) {
      this.forge.togglePause();
    } else if (this.mode === "mining" && !this.mining.paused && !this.mining.resultShown) {
      this.mining.togglePause();
    }
    this.viewer.show();
  }

  // ==================== WORKSHOP MODALS (LEDGER, MINE PICKER, FORGE QUEUE) ====================

  closeAllWorkshopModals() {
    this.ledgerOpen = false;
    this.mineModalOpen = false;
    this.forgeModalOpen = false;
    this.resetConfirmArmed = false;
    document.getElementById("ledger-modal").classList.add("hidden");
    document.getElementById("mine-modal").classList.add("hidden");
    document.getElementById("forge-modal").classList.add("hidden");
  }

  openLedgerModal(tab = "orders") {
    if (this.mode !== "hub") return;
    this._clearTouchInputs();
    this.closeAllWorkshopModals();
    this.ledgerOpen = true;
    this.ledgerTab = tab;
    this.resetConfirmArmed = false;
    document.getElementById("ledger-modal").classList.remove("hidden");
    this.renderLedgerModal();
  }

  renderLedgerModal() {
    if (!this.ledgerOpen) return;
    document.getElementById("ledger-summary").textContent =
      `Day ${this.state.dayNumber} • ${this.getActionsLeft()}/${ACTIONS_PER_DAY} Actions Left • Coins: ${this.state.coins}c • Declines: ${this.state.declinesLeftToday}/${MAX_DECLINES_PER_DAY}`;
    document.getElementById("tab-orders-cnt").textContent = String(this.state.orders.length);

    document.getElementById("tab-orders").classList.toggle("active", this.ledgerTab === "orders");
    document.getElementById("tab-chest").classList.toggle("active", this.ledgerTab === "chest");
    document.getElementById("tab-shop").classList.toggle("active", this.ledgerTab === "shop");

    const body = document.getElementById("ledger-body");
    body.innerHTML = "";

    if (this.ledgerTab === "orders") {
      if (this.state.orders.length === 0) {
        const empty = document.createElement("div");
        empty.className = "ws-empty";
        empty.textContent = "No active orders right now! Sleep in Bed (1/4 Rest) to receive 2–4 fresh orders tomorrow morning.";
        body.appendChild(empty);
        return;
      }

      const sorted = [...this.state.orders].sort((a, b) => a.daysLeft - b.daysLeft);
      for (const ord of sorted) {
        const meta = getGearMeta(ord.material, ord.shape);
        const key = gearKey(ord.material, ord.shape);
        const inStock = (this.state.craftedStock[key] || 0) > 0;
        const afford = checkCraftAffordability(this.state.inventory, this.state.craftedStock, ord.material, ord.shape);

        const card = document.createElement("div");
        card.className = `ws-card${inStock || afford.canCraft ? " ready" : ""}${ord.daysLeft === 1 ? " urgent" : ""}`;

        const info = document.createElement("div");
        info.className = "ws-card-info";

        const title = document.createElement("div");
        title.className = "ws-card-title";
        title.innerHTML = `<span style="color:${meta.accent}">${meta.name}</span>
          <span class="ws-tag gold">+${ord.reward}c</span>
          <span class="ws-tag ${ord.daysLeft === 1 ? "red" : "cyan"}">${ord.daysLeft === 1 ? "LAST DAY!" : `${ord.daysLeft}d left`}</span>`;

        const sub = document.createElement("div");
        sub.className = "ws-card-meta";
        sub.textContent = `Client: ${ord.client}  •  Recipe: ${afford.costText}`;

        const status = document.createElement("div");
        status.className = "ws-card-meta";
        if (inStock) {
          status.innerHTML = `<span class="ws-tag green">IN WORKSHOP STOCK — DELIVER NOW!</span>`;
        } else if (afford.canCraft) {
          status.innerHTML = `<span class="ws-tag green">ORES READY TO FORGE!</span>`;
        } else {
          const hintMine = ord.material === "netherite" ? "Needs Deepslate + The Nether" : ord.material === "diamond" ? "Mine in Deepslate Caverns" : "Mine in Overworld Mineshaft";
          status.textContent = `Missing ores (${hintMine})`;
        }

        info.append(title, sub, status);

        const acts = document.createElement("div");
        acts.className = "ws-card-actions";

        if (inStock) {
          const delBtn = document.createElement("button");
          delBtn.className = "px-btn primary";
          delBtn.textContent = `Deliver (+${ord.reward}c)`;
          delBtn.addEventListener("click", () => {
            if (this.deliverOrderFromStock(ord.id)) this.renderLedgerModal();
          });
          acts.appendChild(delBtn);
        } else if (afford.canCraft && this.getActionsLeft() > 0) {
          const qBtn = document.createElement("button");
          qBtn.className = "px-btn active";
          qBtn.textContent = "Forge at Anvil";
          qBtn.addEventListener("click", () => {
            this.openForgeModal(ord.id);
          });
          acts.appendChild(qBtn);
        }

        const decBtn = document.createElement("button");
        decBtn.className = "px-btn";
        decBtn.textContent = `Decline`;
        decBtn.disabled = this.state.declinesLeftToday <= 0;
        decBtn.addEventListener("click", () => {
          if (this.declineOrder(ord.id)) this.renderLedgerModal();
        });
        acts.appendChild(decBtn);

        card.append(info, acts);
        body.appendChild(card);
      }
      return;
    }

    if (this.ledgerTab === "chest") {
      const oreHdr = document.createElement("div");
      oreHdr.className = "ws-card-meta";
      oreHdr.innerHTML = `<b>WORKSHOP ORE CHEST</b> (Persists across days • Sell surplus Coal &amp; Quartz for Coins!)`;
      body.appendChild(oreHdr);

      const grid = document.createElement("div");
      grid.className = "ws-grid-2";
      for (const oreId of ORE_LIST) {
        const info = ORES[oreId];
        const qty = this.state.inventory[oreId] || 0;
        const tile = document.createElement("div");
        tile.className = "ws-ore-tile";
        tile.innerHTML = `<div><div style="color:${info.color}; font-weight:bold; font-size:12.5px;">${info.name}</div><div class="ws-card-meta">In Chest: <b style="color:#fff">${qty}</b></div></div>`;

        if (oreId === "coal" || oreId === "quartz") {
          const sellBtn = document.createElement("button");
          sellBtn.className = "px-btn";
          sellBtn.disabled = qty <= 0;
          sellBtn.textContent = qty > 0 ? `Sell All (+${qty * info.sellCoins}c)` : `${info.sellCoins}c ea`;
          sellBtn.addEventListener("click", () => {
            if (this.sellOre(oreId, qty)) this.renderLedgerModal();
          });
          tile.appendChild(sellBtn);
        }
        grid.appendChild(tile);
      }
      body.appendChild(grid);

      const stockHdr = document.createElement("div");
      stockHdr.className = "ws-card-meta";
      stockHdr.style.marginTop = "6px";
      stockHdr.innerHTML = `<b>FINISHED GEAR IN STOCK</b> (Deliver directly to matching Orders or upgrade Diamond → Netherite!)`;
      body.appendChild(stockHdr);

      const stockEntries = Object.entries(this.state.craftedStock).filter(([, c]) => c > 0);
      if (stockEntries.length === 0) {
        const empty = document.createElement("div");
        empty.className = "ws-empty";
        empty.textContent = "No spare finished gear in stock. Use 'Free Craft' at the Anvil to build reserve tools or Diamond upgrade bases!";
        body.appendChild(empty);
      } else {
        for (const [k, cnt] of stockEntries) {
          const [m, s] = k.split("_");
          const meta = getGearMeta(m, s);
          const row = document.createElement("div");
          row.className = "ws-card";
          row.innerHTML = `<div class="ws-card-info"><div class="ws-card-title" style="color:${meta.accent}">${meta.name} × ${cnt}</div><div class="ws-card-meta">${m === "diamond" ? "Can fulfill a Diamond Order OR upgrade into Netherite (+4 Gold + 4 Debris)!" : "Ready for instant delivery on matching Orders!"}</div></div>`;
          body.appendChild(row);
        }
      }
      return;
    }

    // Shop Tab (Mining Backpack & Workshop Forge Upgrades!)
    const curBag = BACKPACK_UPGRADES[this.state.backpackLevel];
    const nextBag = BACKPACK_UPGRADES[this.state.backpackLevel + 1];
    const bagCard = document.createElement("div");
    bagCard.className = `ws-card${nextBag && this.state.coins >= nextBag.cost ? " ready" : ""}`;
    bagCard.innerHTML = `
      <div class="ws-card-info">
        <div class="ws-card-title">
          <span style="color:var(--cyan)">MINING BACKPACK</span>
          <span class="ws-tag cyan">Lv ${curBag.level + 1}/${BACKPACK_UPGRADES.length} • ${curBag.capacity} Ores</span>
        </div>
        <div class="ws-card-meta">Current: <b>${curBag.name}</b> — ${curBag.desc}</div>
        ${nextBag ? `<div class="ws-card-meta" style="color:var(--gold)">Next: <b>${nextBag.name}</b> (${nextBag.capacity} ores/trip)</div>` : `<div class="ws-card-meta" style="color:#7ef2a6">MAX LEVEL REACHED!</div>`}
        <div class="ws-shop-bar"><div class="ws-shop-fill" style="width:${Math.round(((curBag.level + 1) / BACKPACK_UPGRADES.length) * 100)}%"></div></div>
      </div>`;
    const bagAct = document.createElement("div");
    bagAct.className = "ws-card-actions";
    if (nextBag) {
      const btn = document.createElement("button");
      btn.className = "px-btn primary";
      btn.disabled = this.state.coins < nextBag.cost;
      btn.textContent = `Buy (${nextBag.cost}c)`;
      btn.addEventListener("click", () => {
        if (this.buyBackpackUpgrade()) this.renderLedgerModal();
      });
      bagAct.appendChild(btn);
    }
    bagCard.appendChild(bagAct);
    body.appendChild(bagCard);

    const curWs = WORKSHOP_UPGRADES[this.state.workshopLevel];
    const nextWs = WORKSHOP_UPGRADES[this.state.workshopLevel + 1];
    const wsCard = document.createElement("div");
    wsCard.className = `ws-card${nextWs && this.state.coins >= nextWs.cost ? " ready" : ""}`;
    wsCard.innerHTML = `
      <div class="ws-card-info">
        <div class="ws-card-title">
          <span style="color:var(--gold)">WORKSHOP FORGE CAPACITY</span>
          <span class="ws-tag gold">Lv ${curWs.level + 1}/${WORKSHOP_UPGRADES.length} • Max ${curWs.maxForge}/Shift</span>
        </div>
        <div class="ws-card-meta">Current: <b>${curWs.name}</b> — ${curWs.desc}</div>
        ${nextWs ? `<div class="ws-card-meta" style="color:var(--gold)">Next: <b>${nextWs.name}</b> (Max ${nextWs.maxForge} gear/shift${nextWs.rush ? " • 2× RUSH!" : ""})</div>` : `<div class="ws-card-meta" style="color:#7ef2a6">MAX DOUBLE-QUOTA FORGE UNLOCKED!</div>`}
        <div class="ws-shop-bar"><div class="ws-shop-fill" style="width:${Math.round(((curWs.level + 1) / WORKSHOP_UPGRADES.length) * 100)}%"></div></div>
      </div>`;
    const wsAct = document.createElement("div");
    wsAct.className = "ws-card-actions";
    if (nextWs) {
      const btn = document.createElement("button");
      btn.className = "px-btn primary";
      btn.disabled = this.state.coins < nextWs.cost;
      btn.textContent = `Buy (${nextWs.cost}c)`;
      btn.addEventListener("click", () => {
        if (this.buyWorkshopUpgrade()) this.renderLedgerModal();
      });
      wsAct.appendChild(btn);
    }
    wsCard.appendChild(wsAct);
    body.appendChild(wsCard);

    // Save Stats & Clean Reset Option
    const footerRow = document.createElement("div");
    footerRow.className = "ws-danger-row";
    footerRow.innerHTML = `<span>Orders Completed: <b style="color:var(--gold)">${this.state.totalCompletedOrders}</b> • Best Score: <b>${this.state.bestScore}</b></span>`;
    const rstBtn = document.createElement("button");
    rstBtn.className = "px-btn";
    rstBtn.textContent = this.resetConfirmArmed ? "Tap Again to Confirm Reset" : "New Game (Reset)";
    rstBtn.addEventListener("click", () => {
      if (!this.resetConfirmArmed) {
        this.resetConfirmArmed = true;
        this.renderLedgerModal();
      } else {
        this.resetSaveState();
      }
    });
    footerRow.appendChild(rstBtn);
    body.appendChild(footerRow);
  }

  openMineModal() {
    if (this.mode !== "hub" || this.getActionsLeft() <= 0) return;
    this._clearTouchInputs();
    this.closeAllWorkshopModals();
    this.mineModalOpen = true;
    document.getElementById("mine-modal").classList.remove("hidden");
    this.renderMineModal();
  }

  renderMineModal() {
    if (!this.mineModalOpen) return;
    const cap = this.getBackpackCapacity();
    document.getElementById("mine-modal-sub").textContent =
      `Choose 1 Mine (1/4 Day) • Backpack Capacity: ${cap} ores • Strict MC RNG + Fog-of-War`;

    const list = document.getElementById("mine-list");
    list.innerHTML = "";

    for (const mine of MINES) {
      const matchingOrders = this.state.orders.filter((o) => mine.usefulFor.includes(o.material));
      const card = document.createElement("div");
      card.className = `ws-card${matchingOrders.length > 0 ? " ready" : ""}`;

      const matchSummary =
        matchingOrders.length > 0
          ? `Useful for ${matchingOrders.length} active order${matchingOrders.length === 1 ? "" : "s"} (${matchingOrders
              .slice(0, 3)
              .map((o) => getGearMeta(o.material, o.shape).name)
              .join(", ")}${matchingOrders.length > 3 ? "…" : ""})`
          : "Great for stockpiling ores for upcoming orders!";

      card.innerHTML = `
        <div class="ws-card-info">
          <div class="ws-card-title">
            <span style="color:${mine.accent}">${mine.name}</span>
            <span class="ws-tag">${mine.depthLabel}</span>
          </div>
          <div class="ws-card-meta">${mine.subtitle}</div>
          <div class="ws-card-meta" style="color:${matchingOrders.length > 0 ? "#7ef2a6" : "var(--muted)"}">${matchSummary}</div>
        </div>`;

      const acts = document.createElement("div");
      acts.className = "ws-card-actions";
      const goBtn = document.createElement("button");
      goBtn.className = "px-btn primary";
      goBtn.textContent = "Enter Mine →";
      goBtn.addEventListener("click", () => {
        this.closeAllWorkshopModals();
        this.hub.beginMineExit(mine.id);
      });
      acts.appendChild(goBtn);
      card.appendChild(acts);
      list.appendChild(card);
    }
  }

  openForgeModal(preselectOrderId = null) {
    if (this.mode !== "hub" || this.getActionsLeft() <= 0) return;
    this._clearTouchInputs();
    this.closeAllWorkshopModals();
    this.forgeModalOpen = true;
    this.forgePickerTab = "orders";
    this.draftForgeQueue = [];

    if (preselectOrderId) {
      const ord = this.state.orders.find((o) => o.id === preselectOrderId);
      if (ord) this._tryAddDraftItem(ord.material, ord.shape, ord);
    }

    document.getElementById("forge-modal").classList.remove("hidden");
    this.renderForgeModal();
  }

  _computeSimulatedResources() {
    const inv = { ...this.state.inventory };
    const stk = { ...this.state.craftedStock };
    for (const q of this.draftForgeQueue) {
      if (q.simCost) {
        if (q.simCost.usesStockBase) stk[q.simCost.usesStockBase] = Math.max(0, (stk[q.simCost.usesStockBase] || 0) - 1);
        for (const [ore, amt] of Object.entries(q.simCost.oreCost)) {
          inv[ore] = Math.max(0, (inv[ore] || 0) - amt);
        }
      }
    }
    return { inv, stk };
  }

  _tryAddDraftItem(materialId, shapeId, orderObj = null) {
    if (this.draftForgeQueue.length >= this.getMaxForgeSlots()) return false;
    if (orderObj && this.draftForgeQueue.some((q) => q.orderId === orderObj.id)) return false;

    const { inv, stk } = this._computeSimulatedResources();
    const simCost = checkCraftAffordability(inv, stk, materialId, shapeId);
    if (!simCost.canCraft) return false;

    const meta = getGearMeta(materialId, shapeId);
    this.draftForgeQueue.push({
      ...meta,
      orderId: orderObj ? orderObj.id : null,
      client: orderObj ? orderObj.client : "Workshop Stock",
      reward: orderObj ? orderObj.reward : 0,
      simCost,
    });
    this.audio.playUISelect(true);
    return true;
  }

  _revalidateDraftQueue() {
    // Re-evaluate costs in order after reorder or removal!
    const inv = { ...this.state.inventory };
    const stk = { ...this.state.craftedStock };
    const valid = [];
    for (const q of this.draftForgeQueue) {
      const paid = applyCraftCost(inv, stk, q.material, q.shape);
      if (paid) valid.push({ ...q, simCost: paid });
    }
    this.draftForgeQueue = valid;
  }

  renderForgeModal() {
    if (!this.forgeModalOpen) return;
    const maxSlots = this.getMaxForgeSlots();
    const { inv, stk } = this._computeSimulatedResources();

    document.getElementById("forge-modal-sub").textContent =
      `Choose 1–${maxSlots} gear in forging order (${maxSlots > 4 ? "5+ items activates 2× Beat Rush!" : "Upgrade Workshop for 4–8 slots!"})`;

    // 1. Live Remaining Ore Bar
    const oreBar = document.getElementById("forge-ore-bar");
    oreBar.innerHTML = "";
    for (const oreId of ["iron", "gold", "diamond", "debris"]) {
      const info = ORES[oreId];
      const chip = document.createElement("span");
      chip.className = "ws-ore-chip";
      chip.innerHTML = `<span style="color:${info.color}">${info.short}:</span> <b>${inv[oreId] || 0}</b>`;
      oreBar.appendChild(chip);
    }
    const diamondStockCount = Object.entries(stk)
      .filter(([k, v]) => k.startsWith("diamond_") && v > 0)
      .reduce((s, [, v]) => s + v, 0);
    if (diamondStockCount > 0) {
      const dChip = document.createElement("span");
      dChip.className = "ws-ore-chip";
      dChip.innerHTML = `<span style="color:#68eef8">Diamond Stock:</span> <b>${diamondStockCount}</b>`;
      oreBar.appendChild(dChip);
    }

    // 2. Selected Ordered Queue Box
    const qBox = document.getElementById("forge-queue-box");
    qBox.innerHTML = "";
    const qHdr = document.createElement("div");
    qHdr.className = "ws-queue-header";
    qHdr.innerHTML = `<span><b>FORGE ORDER QUEUE (${this.draftForgeQueue.length}/${maxSlots})</b> — Forged left-to-right!</span>`;
    if (this.draftForgeQueue.length > 0) {
      const clr = document.createElement("button");
      clr.className = "px-btn";
      clr.style.padding = "2px 7px";
      clr.textContent = "Clear";
      clr.addEventListener("click", () => {
        this.draftForgeQueue = [];
        this.renderForgeModal();
      });
      qHdr.appendChild(clr);
    }
    qBox.appendChild(qHdr);

    const qList = document.createElement("div");
    qList.className = "ws-queue-list";
    if (this.draftForgeQueue.length === 0) {
      qList.innerHTML = `<span class="ws-card-meta">Tap an Order or Free Craft item below to add it to tonight's Forge Queue!</span>`;
    } else {
      this.draftForgeQueue.forEach((item, idx) => {
        const pill = document.createElement("div");
        pill.className = "ws-q-pill";
        pill.innerHTML = `<b style="color:${item.accent}">#${idx + 1} ${item.name}</b>`;
        if (idx > 0) {
          const leftBtn = document.createElement("button");
          leftBtn.textContent = "◀";
          leftBtn.title = "Forge Earlier";
          leftBtn.addEventListener("click", () => {
            const tmp = this.draftForgeQueue[idx - 1];
            this.draftForgeQueue[idx - 1] = this.draftForgeQueue[idx];
            this.draftForgeQueue[idx] = tmp;
            this._revalidateDraftQueue();
            this.renderForgeModal();
          });
          pill.appendChild(leftBtn);
        }
        const rmBtn = document.createElement("button");
        rmBtn.textContent = "×";
        rmBtn.title = "Remove";
        rmBtn.addEventListener("click", () => {
          this.draftForgeQueue.splice(idx, 1);
          this._revalidateDraftQueue();
          this.renderForgeModal();
        });
        pill.appendChild(rmBtn);
        qList.appendChild(pill);
      });
    }
    qBox.appendChild(qList);

    // 3. Picker Tabs
    document.getElementById("ftab-orders").classList.toggle("active", this.forgePickerTab === "orders");
    document.getElementById("ftab-free").classList.toggle("active", this.forgePickerTab === "free");

    const body = document.getElementById("forge-picker-body");
    body.innerHTML = "";
    const queueFull = this.draftForgeQueue.length >= maxSlots;

    if (this.forgePickerTab === "orders") {
      if (this.state.orders.length === 0) {
        body.innerHTML = `<div class="ws-empty">No active orders! Switch to "Free Craft" to pre-craft gear into Stock, or Sleep for new orders.</div>`;
      } else {
        for (const ord of this.state.orders) {
          const alreadyQueued = this.draftForgeQueue.some((q) => q.orderId === ord.id);
          const meta = getGearMeta(ord.material, ord.shape);
          const afford = checkCraftAffordability(inv, stk, ord.material, ord.shape);
          const card = document.createElement("div");
          card.className = `ws-card${afford.canCraft && !alreadyQueued ? " ready" : ""}`;
          card.innerHTML = `
            <div class="ws-card-info">
              <div class="ws-card-title">
                <span style="color:${meta.accent}">${meta.name}</span>
                <span class="ws-tag gold">+${ord.reward}c</span>
                <span class="ws-tag ${ord.daysLeft === 1 ? "red" : "cyan"}">${ord.daysLeft}d left</span>
              </div>
              <div class="ws-card-meta">${ord.client}  •  Cost: ${afford.costText}</div>
            </div>`;
          const acts = document.createElement("div");
          acts.className = "ws-card-actions";
          const addBtn = document.createElement("button");
          addBtn.className = "px-btn" + (afford.canCraft && !alreadyQueued && !queueFull ? " active" : "");
          addBtn.disabled = alreadyQueued || queueFull || !afford.canCraft;
          addBtn.textContent = alreadyQueued ? "Queued ✓" : !afford.canCraft ? "Need Ores" : queueFull ? "Queue Full" : "+ Queue";
          addBtn.addEventListener("click", () => {
            if (this._tryAddDraftItem(ord.material, ord.shape, ord)) this.renderForgeModal();
          });
          acts.appendChild(addBtn);
          card.appendChild(acts);
          body.appendChild(card);
        }
      }
    } else {
      // Free Craft to Stock (choose material tab -> pick any of 5 shapes!)
      const matBar = document.createElement("div");
      matBar.className = "ws-mat-bar";
      for (const m of MATERIALS) {
        const mb = document.createElement("button");
        mb.className = `px-btn${this.forgeFreeMat === m.id ? " active" : ""}`;
        mb.style.color = m.accent;
        mb.textContent = m.name;
        mb.addEventListener("click", () => {
          this.forgeFreeMat = m.id;
          this.renderForgeModal();
        });
        matBar.appendChild(mb);
      }
      body.appendChild(matBar);

      for (const shp of GEAR_SHAPES) {
        const meta = getGearMeta(this.forgeFreeMat, shp.id);
        const afford = checkCraftAffordability(inv, stk, this.forgeFreeMat, shp.id);
        const inStock = stk[gearKey(this.forgeFreeMat, shp.id)] || 0;
        const card = document.createElement("div");
        card.className = `ws-card${afford.canCraft ? " ready" : ""}`;
        card.innerHTML = `
          <div class="ws-card-info">
            <div class="ws-card-title">
              <span style="color:${meta.accent}">${meta.name}</span>
              ${inStock > 0 ? `<span class="ws-tag cyan">In Stock: ${inStock}</span>` : ""}
            </div>
            <div class="ws-card-meta">Cost: ${afford.costText}</div>
          </div>`;
        const acts = document.createElement("div");
        acts.className = "ws-card-actions";
        const addBtn = document.createElement("button");
        addBtn.className = "px-btn" + (afford.canCraft && !queueFull ? " active" : "");
        addBtn.disabled = queueFull || !afford.canCraft;
        addBtn.textContent = !afford.canCraft ? "Need Ores" : queueFull ? "Queue Full" : "+ Queue to Stock";
        addBtn.addEventListener("click", () => {
          if (this._tryAddDraftItem(this.forgeFreeMat, shp.id, null)) this.renderForgeModal();
        });
        acts.appendChild(addBtn);
        card.appendChild(acts);
        body.appendChild(card);
      }
    }

    // 4. Footer Rush Note + Start Button
    const count = this.draftForgeQueue.length;
    const isRush = count > 4;
    const rushNote = document.getElementById("forge-rush-note");
    rushNote.textContent =
      count === 0
        ? "Pick at least 1 gear piece to forge"
        : isRush
        ? `⚡ 2× DOUBLE-TIME RUSH! (${count} items • Twice the beat density!)`
        : `Normal Forge Flow (${count} item${count === 1 ? "" : "s"} • 80 BPM)`;
    rushNote.classList.toggle("rush", isRush);

    const startBtn = document.getElementById("forge-start-btn");
    startBtn.disabled = count === 0;
    startBtn.textContent = `START FORGING (${count}/${maxSlots})`;
  }

  confirmAndLaunchForgeQueue() {
    if (this.draftForgeQueue.length === 0 || this.getActionsLeft() <= 0) return;

    // Deduct real inventory/stock cleanly in queue order!
    const paidQueue = [];
    for (const item of this.draftForgeQueue) {
      const paidCost = applyCraftCost(this.state.inventory, this.state.craftedStock, item.material, item.shape);
      if (!paidCost) {
        // Rollback anything already deducted if state mismatched
        for (const p of paidQueue) refundCraftCost(this.state.inventory, this.state.craftedStock, p.paidCost);
        this.renderForgeModal();
        return;
      }
      paidQueue.push({ ...item, paidCost });
    }
    this.saveState();
    this.closeAllWorkshopModals();
    this.hub.beginForgeLaunch(paidQueue);
  }

  // ==================== TOOLBAR, PAUSE & RESULTS UI ====================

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

    const lBtn = document.getElementById("btn-ledger");
    lBtn.classList.toggle("hidden", this.mode !== "hub");
    lBtn.textContent = `Orders (${this.state.orders.length}/8) & Shop`;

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
    const phase = getDayPhaseMeta(this.state.slotsUsed);
    bestEl.textContent = `Day ${this.state.dayNumber} (${phase.label}) • ${this.getActionsLeft()}/${ACTIONS_PER_DAY} Act • ${this.state.coins}c • Orders ${this.state.orders.length}/8`;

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
    const detailsEl = document.getElementById("res-details");
    const hubBtn = document.getElementById("res-hub");
    detailsEl.innerHTML = "";

    const slotsLeft = this.getActionsLeft();
    if (hubBtn) {
      hubBtn.textContent = slotsLeft <= 0 ? "Return to Workshop (Bedtime!)" : `Back to Workshop (${slotsLeft} Act Left)`;
    }

    if (isMining) {
      titleEl.textContent = `${summary.mineName.toUpperCase()} DONE!`;
      statLabelEl.textContent = "Backpack";
      document.getElementById("res-swords").textContent = `${summary.bagCount} / ${summary.bagCapacity}`;
      const quip =
        summary.rank === "S"
          ? "EZGGWP! Stored every ore safely in Kaela's Workshop Chest!"
          : summary.rank === "A"
          ? "Solid mining haul! Head home to check which Orders are ready."
          : summary.rank === "B"
          ? "Back from the tunnels! Watch dark corners for torches."
          : "GET SOME HELP. (Try Practice Mode & watch for Torch cues!)";
      document.getElementById("res-quip").textContent = quip;

      for (const oreId of ["debris", "diamond", "gold", "iron", "quartz", "coal"]) {
        const cnt = summary.bag[oreId] || 0;
        if (cnt <= 0) continue;
        const row = document.createElement("div");
        row.className = "res-detail-row ok";
        row.innerHTML = `<span style="color:${ORES[oreId].color}">${ORES[oreId].name}</span><b>+${cnt}</b>`;
        detailsEl.appendChild(row);
      }
      if (detailsEl.children.length === 0) {
        const row = document.createElement("div");
        row.className = "res-detail-row warn";
        row.textContent = "Tough MC cave RNG (or missed ore breaks) — 0 ores stored!";
        detailsEl.appendChild(row);
      }
      if (summary.droppedOres > 0) {
        const row = document.createElement("div");
        row.className = "res-detail-row warn";
        row.textContent = `Backpack full! ${summary.droppedOres} lower ore(s) couldn't fit — upgrade Backpack in Shop!`;
        detailsEl.appendChild(row);
      }
    } else {
      titleEl.textContent = summary.isRush ? "2× RUSH FORGE COMPLETE!" : "FORGE SHIFT COMPLETE!";
      statLabelEl.textContent = "Coins Earned";
      document.getElementById("res-swords").textContent = `+${summary.totalCoinsEarned}c`;
      const quip =
        summary.rank === "S"
          ? `MASTERWORK! +25% S-Rank Client Tip! (${summary.forgedCount}/${summary.targetCount} forged)`
          : summary.rank === "A"
          ? `Crisp clanks! +10% A-Rank Client Tip! (${summary.forgedCount}/${summary.targetCount} forged)`
          : summary.rank === "B"
          ? `Solid craft! (${summary.forgedCount}/${summary.targetCount} forged)`
          : `Rough shift... (${summary.forgedCount}/${summary.targetCount} forged — Try Practice Mode!)`;
      document.getElementById("res-quip").textContent = quip;

      for (const out of summary.itemOutcomes || []) {
        const row = document.createElement("div");
        row.className = `res-detail-row ${out.success ? "ok" : "fail"}`;
        const rightTxt = !out.success
          ? `✗ WARPED (${out.itemAcc}%)`
          : out.orderId
          ? `✓ +${out.earnedCoins}c`
          : `✓ TO STOCK`;
        row.innerHTML = `<span style="color:${out.accent}">${out.name}</span><b>${rightTxt}</b>`;
        detailsEl.appendChild(row);
      }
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
      const phase = getDayPhaseMeta(this.state.slotsUsed);
      const tired = phase.tired;
      const slotsLeft = this.getActionsLeft();

      this._setTextCached("phaseTxt", m.phasePill, `${phase.icon} D${this.state.dayNumber} ${phase.label}`);
      this._setClassCached("phaseCls", m.phasePill, `mob-badge ${phase.isDay ? "day" : "night"}`);

      this._setTextCached("slotsTxt", m.slotsPill, tired ? "SLEEP!" : `${slotsLeft}/${ACTIONS_PER_DAY} ACT`);
      this._setClassCached("slotsCls", m.slotsPill, `mob-badge ${tired ? "coat-on" : "gold"}`);

      this._setTextCached("coinsTxt", m.coinsPill, `${this.state.coins}c`);

      this._setTextCached("coatTxt", m.coatPill, this.wearingCoat ? "COAT:ON" : "COAT:OFF");
      this._setClassCached("coatCls", m.coatPill, `mob-badge ${this.wearingCoat ? "coat-on" : ""}`);

      this._setTextCached("goalTxt", m.goalText, this.hub.getGoalSummary());

      const diag = this.hub.bubbleTimer > 0 && this.hub.bubbleText
        ? this.hub.bubbleText
        : "Tap anywhere on the workshop or use the buttons below!";
      this._setTextCached("diagTxt", m.dialogueBox, diag);

      const actMeta = this.hub.getPrimaryActionMeta();
      this._setTextCached("actSub", m.actSub, actMeta.sub);
      this._setTextCached("actMain", m.actMain, actMeta.main);
      const actPressed = m.actBtn.classList.contains("pressed") ? " pressed" : "";
      this._setClassCached("actCls", m.actBtn, `mob-btn mob-act${actMeta.tone ? ` ${actMeta.tone}` : ""}${actPressed}`);

      this._setTextCached("ledgerBtnTxt", m.ledgerBtn, `Orders (${this.state.orders.length}/8) • Chest • Shop`);

      const activeSt = this.hub.getActiveStation();
      const activeId = this.hub.state === "sleeping" ? "bed" : (activeSt ? activeSt.id : null);
      for (const [id, btn] of Object.entries(m.stations)) {
        if (!btn) continue;
        const locked =
          (id === "door" && (tired || !this.wearingCoat)) ||
          (id === "bed" && this.wearingCoat) ||
          (id === "anvil" && tired);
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

    document.getElementById("btn-ledger").addEventListener("click", () => {
      if (this.mode === "hub") {
        this.audio.playUISelect(true);
        this.openLedgerModal("orders");
      }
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
      if (this.mode === "forge" || this.mode === "mining") this.returnToHub(null, true);
    });
    document.getElementById("btn-help").addEventListener("click", () => {
      document.getElementById("help-modal").classList.toggle("hidden");
    });
    document.getElementById("help-close").addEventListener("click", () => {
      document.getElementById("help-modal").classList.add("hidden");
    });

    // Workshop Ledger Modal Controls
    document.getElementById("ledger-close").addEventListener("click", () => this.closeAllWorkshopModals());
    document.getElementById("tab-orders").addEventListener("click", () => {
      this.ledgerTab = "orders";
      this.renderLedgerModal();
    });
    document.getElementById("tab-chest").addEventListener("click", () => {
      this.ledgerTab = "chest";
      this.renderLedgerModal();
    });
    document.getElementById("tab-shop").addEventListener("click", () => {
      this.ledgerTab = "shop";
      this.resetConfirmArmed = false;
      this.renderLedgerModal();
    });

    // Mine Picker Modal Controls
    document.getElementById("mine-close").addEventListener("click", () => this.closeAllWorkshopModals());

    // Forge Queue Planner Modal Controls
    document.getElementById("forge-close").addEventListener("click", () => this.closeAllWorkshopModals());
    document.getElementById("ftab-orders").addEventListener("click", () => {
      this.forgePickerTab = "orders";
      this.renderForgeModal();
    });
    document.getElementById("ftab-free").addEventListener("click", () => {
      this.forgePickerTab = "free";
      this.renderForgeModal();
    });
    document.getElementById("forge-start-btn").addEventListener("click", () => {
      this.confirmAndLaunchForgeQueue();
    });

    // Pause & Results Controls
    document.getElementById("pause-resume").addEventListener("click", () => {
      this.audio.ensureContext();
      if (this.mode === "mining") this.mining.togglePause();
      else if (this.mode === "forge") this.forge.togglePause();
    });
    document.getElementById("pause-restart").addEventListener("click", () => {
      this.audio.ensureContext();
      this.updatePauseUI(false);
      if (this.mode === "mining") this.mining.enter(this.mining.mineId);
      else if (this.mode === "forge") this.forge.enter(this.forge.queue);
    });
    document.getElementById("pause-hub").addEventListener("click", () => this.returnToHub(null, true));
    document.getElementById("offset-slider").addEventListener("input", (e) => {
      this.settings.offsetMs = parseInt(e.target.value, 10) || 0;
      this.audio.offsetMs = this.settings.offsetMs;
      this.saveSettings();
      this.updateToolbarUI();
    });
    document.getElementById("offset-minus").addEventListener("click", () => this._stepAudioOffset(-5));
    document.getElementById("offset-plus").addEventListener("click", () => this._stepAudioOffset(5));

    document.getElementById("res-hub").addEventListener("click", () => {
      this.audio.ensureContext();
      this.audio.playUISelect(true);
      if (this.mode === "mining") this.returnToHub(this.mining.getResultSummary(), false);
      else if (this.mode === "forge") this.returnToHub(this.forge.getResultSummary(), false);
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
        if (this.mode !== "hub" || this.hasOpenModal()) return;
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
        if (this.mode !== "hub" || this.hasOpenModal()) return;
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
        if (this.mode !== "hub" || this.hasOpenModal()) return;
        this.audio.ensureContext();
        this._vibrate(8, e.pointerType);
        if (this.hub.state === "idle" || this.hub.state === "quirk") {
          this.hub.triggerQuirk();
        }
      });
    }

    if (m.ledgerBtn) {
      m.ledgerBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (this.mode !== "hub" || this.hasOpenModal()) return;
        this.audio.ensureContext();
        this._vibrate(10, e.pointerType);
        this.audio.playUISelect(true);
        this.openLedgerModal("orders");
      });
    }

    for (const [stationId, btn] of Object.entries(m.stations)) {
      if (!btn) continue;
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (this.mode !== "hub" || this.hasOpenModal()) return;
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
        if (this.hasOpenModal()) return;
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
        if (this.hasOpenModal() || this.mode !== "forge") return;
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
      if (this.ledgerOpen || this.mineModalOpen || this.forgeModalOpen) {
        if (e.code === "Escape" || (e.code === "KeyO" && this.ledgerOpen)) {
          this.closeAllWorkshopModals();
        }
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
      if (this.hasOpenModal() || this.mode === "splash") return;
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

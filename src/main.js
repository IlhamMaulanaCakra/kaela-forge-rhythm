/**
 * Main Game Controller for Kaela's Forge — Pure 16-Bit V3 Retro Blacksmith & Mining Rhythm RPG!
 * Complete Loop:
 *   - 3 Walkable Pixel Rooms: Main Workshop, Backyard Farm (0 day cost), Basement Enchanting Room (0 day cost)
 *   - 4-Quarter Daily Cap: 3/4 Active (Mining / Forging) + 1/4 Mandatory Sleep!
 *   - Coal Essential for Forging (8 starter Coal), MC Pickaxe Harvest Gating + Per-Block Durability + Wood Fallback
 *   - Day-1 2× Double-Time Mode on BOTH Mining (~48 rapid blocks) & Forging (1-8 items!) + Graceful Auto-End on Full Bag
 *   - Market (Buy/Sell Minerals, Tools/Gear, Seeds/Crops/Food, Daily Enchanted Books)
 *   - Backyard Farm (Shovel weeds, Hoe till, Seeds, Water, Harvest + Cookable Shift Food Buffs)
 *   - Basement Enchanting Room (MC XP curve, Lapis Lazuli, 0..15 Bookshelves, 3-Slot MC Table & Enchanted Books)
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
  BOOKSHELF_COST,
  BOOKSHELF_MAX,
  CROPS,
  CROP_LIST,
  ENCHANTMENTS,
  FOODS,
  FOOD_LIST,
  GEAR_SHAPES,
  MATERIALS,
  MAX_DECLINES_PER_DAY,
  MAX_ORDERS,
  MINES,
  ORES,
  ORE_LIST,
  QUALITY_META,
  TOOL_STATS,
  WORKSHOP_UPGRADES,
  applyCraftCost,
  applyEnchantToItem,
  canCombineToolsOnAnvil,
  checkCraftAffordability,
  createGearItem,
  createStarterFarmPlots,
  createStarterInventory,
  doesGearMatchOrder,
  formatEnchantList,
  generateDailyOrders,
  generateMarketBooks,
  getAnvilOreRepairInfo,
  getDayPhaseMeta,
  getEnchantLevel,
  getEnchantTableOffers,
  getGearMeta,
  getGearSellPrice,
  getGearStageForQuality,
  getGrindstoneDisenchantXp,
  getGrindstoneSalvage,
  getOrderDeliveryPayout,
  getReputationInfo,
  getSpareToolAdvice,
  getToolMarketBuyPrice,
  grantXpToState,
  refundCraftCost,
  romanNum,
  xpForNextLevel,
} from "./gameData.js";

const STORAGE_SETTINGS = "kaela_forge_settings_v6";
const STORAGE_STATE = "kaela_forge_state_v6";
const PORTRAIT_MEDIA_QUERY = "(max-width: 780px), (orientation: portrait) and (max-width: 1024px)";

function createFreshState() {
  return {
    dayNumber: 1,
    slotsUsed: 0,
    coins: 30, // Tiny starter pocket change (can buy seeds or save for upgrades!)
    reputation: 0, // Shop Reputation Rank (0..120)
    xpLevel: 0,
    xpPoints: 0,
    bookshelves: 0,
    enchantSeed: Math.floor(Math.random() * 900000) + 1000,
    backpackLevel: 0,
    workshopLevel: 0,
    declinesLeftToday: MAX_DECLINES_PER_DAY,
    inventory: createStarterInventory(), // Starts with 8 Coal fuel!
    equipped: {
      pickaxe: createGearItem("iron", "pickaxe"),
      hoe: createGearItem("wood", "hoe"),
      shovel: createGearItem("wood", "shovel"),
    },
    gearItems: [], // Individual crafted/bought spare gear instances (with durability & enchantments!)
    books: [],     // Market-bought Enchanted Books ready to apply in Basement!
    marketBooks: generateMarketBooks(1),
    seeds: { wheat: 3, carrot: 1, potato: 0, pumpkin: 0 },
    crops: { wheat: 0, carrot: 0, potato: 0, pumpkin: 0 },
    foods: { bread: 0, baked_potato: 0, golden_carrot: 0, pumpkin_pie: 0 },
    activeBuff: null, // "xp_boost" | "steady_hands" | "ore_luck" | "coin_tip" | null
    farmPlots: createStarterFarmPlots(),
    orders: generateDailyOrders(1, 0),
    forgedGallery: [],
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
    this.audio.setBgmVolume((this.settings.bgmVol ?? 78) / 100);
    this.audio.setSfxVolume((this.settings.sfxVol ?? 90) / 100);
    this.seenGuides = {};

    // Interactive Modal & Toggle State
    this.settingsOpen = false;
    this._settingsPausedStage = false;
    this.ledgerOpen = false;
    this.ledgerTab = "orders"; // orders | chest | market | shop
    this.marketSubTab = "minerals"; // minerals | tools | farm | books
    this.mineModalOpen = false;
    this.mineDoubleTime = false;
    this.forgeModalOpen = false;
    this.forgeDoubleTime = false;
    this.forgePickerTab = "orders"; // orders | free | repair
    this.forgeFreeMat = "iron";
    this.draftForgeQueue = [];
    this.kitchenModalOpen = false;
    this.selectedSeed = "wheat";
    this.enchantModalOpen = false;
    this.enchantTab = "table"; // table | books | grindstone
    this.selectedEnchantUid = null;
    this.selectedBookUid = null;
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
    return (
      this.viewer.open ||
      this.settingsOpen ||
      helpOpen ||
      this.ledgerOpen ||
      this.mineModalOpen ||
      this.forgeModalOpen ||
      this.kitchenModalOpen ||
      this.enchantModalOpen
    );
  }

  getActionsLeft() {
    return Math.max(0, ACTIONS_PER_DAY - this.state.slotsUsed);
  }

  getBackpackCapacity() {
    return (BACKPACK_UPGRADES[this.state.backpackLevel] || BACKPACK_UPGRADES[0]).capacity;
  }

  getMaxForgeSlots() {
    return (WORKSHOP_UPGRADES[this.state.workshopLevel] || WORKSHOP_UPGRADES[0]).maxForge;
  }

  getEquippedTool(shape) {
    if (!this.state.equipped) this.state.equipped = {};
    if (!this.state.equipped[shape] || this.state.equipped[shape].durability <= 0) {
      this.state.equipped[shape] = createGearItem("wood", shape);
    }
    return this.state.equipped[shape];
  }

  canCraftOrder(order) {
    if (this.state.gearItems.some((g) => doesGearMatchOrder(g, order))) return true;
    return checkCraftAffordability(this.state.inventory, this.state.gearItems, order.material, order.shape).canCraft;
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
      xpPill: document.getElementById("mob-xp-pill"),
      goalText: document.getElementById("mob-goal-text"),
      dialogueBox: document.getElementById("mob-dialogue-box"),
      rmWorkshop: document.getElementById("mob-rm-workshop"),
      rmFarm: document.getElementById("mob-rm-farm"),
      rmBasement: document.getElementById("mob-rm-basement"),
      stationsGrid: document.getElementById("mob-stations-grid"),
      actBtn: document.getElementById("mob-act"),
      actSub: document.getElementById("mob-act-sub"),
      actMain: document.getElementById("mob-act-main"),
      leftBtn: document.getElementById("mob-left"),
      rightBtn: document.getElementById("mob-right"),
      quirkBtn: document.getElementById("mob-quirk"),
      ledgerBtn: document.getElementById("mob-ledger-btn"),
      stations: {
        bed: document.getElementById("mob-st-bed"),
        chest: document.getElementById("mob-st-chest"),
        capstock: document.getElementById("mob-st-capstock"),
        door: document.getElementById("mob-st-door"),
        monitor: document.getElementById("mob-st-monitor"),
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
      holdBarTarget: document.getElementById("mob-hold-bar-target"),
      holdBarFill: document.getElementById("mob-hold-bar-fill"),
      hitBtn: document.getElementById("mob-hit-btn"),
      padMain: document.getElementById("mob-pad-main"),
      padSub: document.getElementById("mob-pad-sub"),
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
  }

  loadSettings() {
    const defaults = { bgmVol: 78, sfxVol: 90, offsetMs: 0, orderSidebarOpen: true };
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
      const normGear = (g) => (g ? { quality: "standard", defectPenalty: 0, enchantments: [], ...g } : g);
      const eq = { ...fresh.equipped, ...(parsed.equipped || {}) };
      for (const k of ["pickaxe", "hoe", "shovel"]) eq[k] = normGear(eq[k]);
      return {
        ...fresh,
        ...parsed,
        reputation: typeof parsed.reputation === "number" ? parsed.reputation : 0,
        inventory: { ...fresh.inventory, ...(parsed.inventory || {}) },
        equipped: eq,
        seeds: { ...fresh.seeds, ...(parsed.seeds || {}) },
        crops: { ...fresh.crops, ...(parsed.crops || {}) },
        foods: { ...fresh.foods, ...(parsed.foods || {}) },
        gearItems: Array.isArray(parsed.gearItems) ? parsed.gearItems.map(normGear) : [],
        books: Array.isArray(parsed.books) ? parsed.books : [],
        marketBooks: Array.isArray(parsed.marketBooks) && parsed.marketBooks.length ? parsed.marketBooks : fresh.marketBooks,
        farmPlots: Array.isArray(parsed.farmPlots) && parsed.farmPlots.length === 6 ? parsed.farmPlots : fresh.farmPlots,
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
      loadStatus.textContent = "Loading workshop...";
      await this.sprites.load("assets/sprites_v3/manifest.json", (p) => {
        loadStatus.textContent = `Loading workshop... ${Math.round(p * 100)}%`;
      });
      this._syncCanvasResolution();
      loadStatus.textContent = this.isCompactPortrait()
        ? "Ready! Tap below to begin."
        : "Ready! Click below or press Space to enter.";
      startBtn.disabled = false;
      startBtn.textContent = "ENTER WORKSHOP";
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

  // ==================== DAY LIFECYCLE, FARM GROWTH, LOOT & ECONOMY ====================

  advanceToNextMorning() {
    this.state.dayNumber++;
    this.state.slotsUsed = 0;
    this.state.declinesLeftToday = MAX_DECLINES_PER_DAY;
    this.wearingCoat = false;
    this.state.marketBooks = generateMarketBooks(this.state.dayNumber);

    // Advance Backyard Farm crops overnight (watered plots get +50% chance for bonus growth stage!)
    let maturedCrops = 0;
    for (const p of this.state.farmPlots || []) {
      if (p.crop) {
        const def = CROPS[p.crop];
        if (def && p.stage < def.growDays) {
          const boost = p.watered && Math.random() < 0.5 ? 2 : 1;
          p.stage = Math.min(def.growDays, p.stage + boost);
          if (p.stage >= def.growDays) maturedCrops++;
        }
      }
      p.watered = false;
    }

    // Decrement order deadlines & expire any hitting 0 (-6 Reputation each!)
    let expiredCount = 0;
    const kept = [];
    for (const ord of this.state.orders) {
      const nextDays = (ord.daysLeft ?? 3) - 1;
      if (nextDays <= 0) expiredCount++;
      else kept.push({ ...ord, daysLeft: nextDays });
    }
    if (expiredCount > 0) {
      this.state.reputation = Math.max(0, (this.state.reputation || 0) - expiredCount * 6);
    }

    const fresh = generateDailyOrders(this.state.dayNumber, kept.length, this.state.reputation || 0);
    this.state.orders = [...kept, ...fresh].slice(0, MAX_ORDERS);
    this.saveState();
    this.updateToolbarUI();
    return { expiredCount, addedCount: fresh.length, maturedCrops };
  }

  commitMiningLoot(summary) {
    this.state.slotsUsed = Math.min(ACTIONS_PER_DAY, this.state.slotsUsed + 1);
    this.state.activeBuff = null; // Shift buff consumed!

    for (const [ore, amt] of Object.entries(summary.bag || {})) {
      if (amt > 0) this.state.inventory[ore] = (this.state.inventory[ore] || 0) + amt;
    }

    // Commit Pickaxe durability / breakage!
    const pick = this.getEquippedTool("pickaxe");
    if (summary.pickaxeBroke) {
      this.state.equipped.pickaxe = createGearItem("wood", "pickaxe");
    } else if (pick.material !== "wood") {
      pick.durability = Math.max(1, summary.pickaxeRemainingDur);
    }

    grantXpToState(this.state, summary.xpGained || 0);
    if (summary.score > this.state.bestScore) this.state.bestScore = summary.score;
    this.saveState();
    this.updateToolbarUI();
  }

  commitForgeResults(summary) {
    this.state.slotsUsed = Math.min(ACTIONS_PER_DAY, this.state.slotsUsed + 1);
    // Keep Pumpkin Pie ("coin_tip") buff for manual Order Delivery; consume Forge timing/XP buffs!
    if (this.state.activeBuff && this.state.activeBuff !== "coin_tip") {
      this.state.activeBuff = null;
    }

    // Manual Delivery Rule: ALL forged items (Masterwork, Standard, Defective, & Broken Scrap)
    // go into Workshop Stock first — Kaela hands matching gear to the Pemaloe Courier to collect Coins!
    for (const out of summary.itemOutcomes || []) {
      const q = out.quality || (out.success ? "standard" : "broken");
      const preserved = q === "broken" ? [] : (out.paidCost?.preservedEnchants || []);
      const created = createGearItem(out.material, out.shape, preserved, q, out.defectPenalty || 0);
      this.state.gearItems.push(created);

      if (q !== "broken") {
        const gKey = `${out.material}_${out.shape}`;
        if (!this.state.forgedGallery.includes(gKey)) {
          this.state.forgedGallery.push(gKey);
        }
      }
    }

    grantXpToState(this.state, summary.xpGained || 0);
    if (summary.score > this.state.bestScore) this.state.bestScore = summary.score;
    this.saveState();
    this.updateToolbarUI();
  }

  // ==================== BACKYARD FARM ACTIONS (0 DAY COST!) ====================

  _damageFarmTool(shape) {
    const tool = this.getEquippedTool(shape);
    if (tool.material === "wood") {
      tool.durability = Math.max(1, tool.durability - 1);
      return tool;
    }
    const unb = getEnchantLevel(tool, "unbreaking");
    const save = unb === 1 ? 0.25 : unb === 2 ? 0.40 : unb >= 3 ? 0.55 : 0;
    if (Math.random() < save) return tool;
    tool.durability = Math.max(0, tool.durability - 1);
    if (tool.durability <= 0) {
      this.state.equipped[shape] = createGearItem("wood", shape);
    }
    return this.state.equipped[shape];
  }

  interactFarmPlot(plotIdx) {
    const plot = this.state.farmPlots?.[plotIdx];
    if (!plot) return null;

    if (plot.state === "weeds") {
      const sh = this.getEquippedTool("shovel");
      this._damageFarmTool("shovel");
      plot.state = "dirt";
      const bonusCoins = 8 + Math.floor(Math.random() * 11) + (sh.material === "diamond" || sh.material === "netherite" ? 10 : 0);
      this.state.coins += bonusCoins;
      this.state.seeds.wheat = (this.state.seeds.wheat || 0) + 1;
      this.audio.playPickaxeHit("perfect", true, false);
      this.saveState();
      this.updateToolbarUI();
      return {
        popup: `CLEARED! +${bonusCoins}c +1 SEED`,
        color: "#ffe074",
        sparkle: true,
        bubble: `Cleared weeds with ${TOOL_STATS[sh.material].name} Shovel! Found ${bonusCoins}c & 1 Wheat Seed!`,
      };
    }

    if (plot.state === "dirt") {
      const ho = this.getEquippedTool("hoe");
      this._damageFarmTool("hoe");
      plot.state = "tilled";
      this.audio.playPickaxeHit("good", false, false);
      this.saveState();
      this.updateToolbarUI();
      return {
        popup: "TILLED!",
        color: "#c8a47e",
        sparkle: false,
        bubble: `Tilled farmland with ${TOOL_STATS[ho.material].name} Hoe! Tap again to plant ${CROPS[this.selectedSeed].seedName}.`,
      };
    }

    if (plot.state === "tilled" && !plot.crop) {
      let seedKey = this.selectedSeed;
      if ((this.state.seeds[seedKey] || 0) <= 0) {
        const fallback = CROP_LIST.find((k) => (this.state.seeds[k] || 0) > 0);
        if (!fallback) {
          this.audio.playUISelect(false);
          this.openKitchenModal();
          return {
            popup: "OUT OF SEEDS!",
            color: "#ff9b54",
            sparkle: false,
            bubble: "No seeds left! Buy Wheat, Carrot, Potato, or Pumpkin seeds in the Market!",
          };
        }
        seedKey = fallback;
        this.selectedSeed = fallback;
      }
      this.state.seeds[seedKey]--;
      plot.crop = seedKey;
      plot.stage = 0;
      plot.watered = false;
      this.audio.playUISelect(true);
      this.saveState();
      this.updateToolbarUI();
      return {
        popup: `PLANTED ${CROPS[seedKey].name.toUpperCase()}!`,
        color: "#84e8ff",
        sparkle: false,
        bubble: `Planted ${CROPS[seedKey].name}! Tap again to Water it (grows overnight when Kaela sleeps!).`,
      };
    }

    // Planted crop: Harvest if mature, else Water!
    const def = CROPS[plot.crop];
    if (def && plot.stage >= def.growDays) {
      const ho = this.getEquippedTool("hoe");
      const fort = getEnchantLevel(ho, "fortune");
      const extraCrop = (fort > 0 && Math.random() < fort * 0.30) || (ho.material === "diamond" || ho.material === "netherite") ? 1 : 0;
      const cropYield = def.harvestMin + Math.floor(Math.random() * (def.harvestMax - def.harvestMin + 1)) + extraCrop;
      const seedYield = def.seedDropMin + Math.floor(Math.random() * (def.seedDropMax - def.seedDropMin + 1));

      this.state.crops[def.id] = (this.state.crops[def.id] || 0) + cropYield;
      this.state.seeds[def.id] = (this.state.seeds[def.id] || 0) + seedYield;
      grantXpToState(this.state, def.xp);

      plot.crop = null;
      plot.stage = 0;
      plot.watered = false;
      plot.state = "tilled";
      this.audio.playSwordComplete();
      this.saveState();
      this.updateToolbarUI();
      return {
        popup: `+${cropYield} ${def.name.toUpperCase()} +${seedYield} SEED +${def.xp}XP`,
        color: "#ffe074",
        sparkle: true,
        bubble: `Harvested ${cropYield} ${def.name}, ${seedYield} ${def.seedName} & +${def.xp} XP! Cook at the Oven or sell at Market!`,
      };
    }

    if (!plot.watered) {
      plot.watered = true;
      this.audio.playQuenchPlunge("good");
      this.saveState();
      return {
        popup: "WATERED! 💧",
        color: "#84e8ff",
        sparkle: true,
        bubble: `Watered ${def?.name || "plot"}! Chance for bonus overnight growth when Kaela sleeps.`,
      };
    }

    this.audio.playUISelect(false);
    return {
      popup: `GROWING (${plot.stage}/${def?.growDays || 2})`,
      color: "#b7a6c2",
      sparkle: false,
      bubble: `${def?.name || "Crop"} is watered and growing (${plot.stage}/${def?.growDays || 2} days).`,
    };
  }

  cookFood(foodId) {
    const f = FOODS[foodId];
    if (!f) return false;
    for (const [c, amt] of Object.entries(f.recipe.crops || {})) {
      if ((this.state.crops[c] || 0) < amt) return false;
    }
    for (const [o, amt] of Object.entries(f.recipe.ores || {})) {
      if ((this.state.inventory[o] || 0) < amt) return false;
    }
    for (const [c, amt] of Object.entries(f.recipe.crops || {})) this.state.crops[c] -= amt;
    for (const [o, amt] of Object.entries(f.recipe.ores || {})) this.state.inventory[o] -= amt;
    this.state.foods[foodId] = (this.state.foods[foodId] || 0) + 1;
    grantXpToState(this.state, 2);
    this.audio.playSwordComplete();
    this.saveState();
    this.updateToolbarUI();
    return true;
  }

  eatFoodBuff(foodId) {
    const f = FOODS[foodId];
    if (!f || (this.state.foods[foodId] || 0) <= 0) return false;
    this.state.foods[foodId]--;
    this.state.activeBuff = f.buffId;
    this.audio.playUISelect(true);
    this.saveState();
    this.updateToolbarUI();
    return true;
  }

  // ==================== ORDERS, EQUIPMENT, MARKET & ENCHANTING ACTIONS ====================

  deliverOrderFromStock(orderId, specificUid = null) {
    const idx = this.state.orders.findIndex((o) => o.id === orderId);
    if (idx < 0) return false;
    const ord = this.state.orders[idx];

    const rankOrder = { masterwork: 0, standard: 1, defective: 2 };
    const candidates = this.state.gearItems
      .map((g, gi) => ({ g, gi }))
      .filter(({ g }) => doesGearMatchOrder(g, ord))
      .sort((a, b) => (rankOrder[a.g.quality || "standard"] ?? 1) - (rankOrder[b.g.quality || "standard"] ?? 1));

    const picked = specificUid ? candidates.find((c) => c.g.uid === specificUid) : candidates[0];
    if (!picked) return false;

    const item = this.state.gearItems.splice(picked.gi, 1)[0];
    this.state.orders.splice(idx, 1);

    const payout = getOrderDeliveryPayout(ord, item, this.state.reputation || 0, this.state.activeBuff);
    if (this.state.activeBuff === "coin_tip") this.state.activeBuff = null;
    this.state.coins += payout.coins;
    this.state.reputation = Math.max(0, Math.min(120, (this.state.reputation || 0) + payout.repDelta));
    this.state.totalCompletedOrders++;
    this.saveState();
    this.audio.playSwordComplete();
    this.updateToolbarUI();

    const meta = getGearMeta(item.material, item.shape);
    this.closeAllWorkshopModals();
    this.hub.playDeliveryCameo({
      count: 1,
      label: `${meta.name} for ${ord.client}`,
      totalCoins: payout.coins,
      totalRepDelta: payout.repDelta,
      bestQuality: item.quality || "standard",
    });
    return true;
  }

  /**
   * Point 22: Bulk Deliver ALL Ready Orders in one realistic Two-Pemaloe Doorway Chest Handoff!
   */
  deliverAllReadyOrders() {
    const rankOrder = { masterwork: 0, standard: 1, defective: 2 };
    const sorted = [...this.state.orders].sort((a, b) => a.daysLeft - b.daysLeft);
    let deliveredCount = 0;
    let totalCoins = 0;
    let totalRepDelta = 0;
    let bestQualityRank = 99;
    let bestQuality = "standard";
    let lastLabel = "Order";

    for (const ord of sorted) {
      const candidates = this.state.gearItems
        .map((g, gi) => ({ g, gi }))
        .filter(({ g }) => doesGearMatchOrder(g, ord))
        .sort((a, b) => (rankOrder[a.g.quality || "standard"] ?? 1) - (rankOrder[b.g.quality || "standard"] ?? 1));
      if (candidates.length === 0) continue;

      const picked = candidates[0];
      const item = this.state.gearItems.splice(picked.gi, 1)[0];
      const oIdx = this.state.orders.findIndex((o) => o.id === ord.id);
      if (oIdx >= 0) this.state.orders.splice(oIdx, 1);

      const payout = getOrderDeliveryPayout(ord, item, this.state.reputation || 0, this.state.activeBuff);
      if (this.state.activeBuff === "coin_tip") this.state.activeBuff = null;
      this.state.coins += payout.coins;
      this.state.reputation = Math.max(0, Math.min(120, (this.state.reputation || 0) + payout.repDelta));
      this.state.totalCompletedOrders++;

      deliveredCount++;
      totalCoins += payout.coins;
      totalRepDelta += payout.repDelta;
      const q = item.quality || "standard";
      const qr = rankOrder[q] ?? 1;
      if (qr < bestQualityRank) {
        bestQualityRank = qr;
        bestQuality = q;
      }
      lastLabel = `${getGearMeta(item.material, item.shape).name} for ${ord.client}`;
    }

    if (deliveredCount === 0) return false;
    this.saveState();
    this.audio.playSwordComplete();
    this.updateToolbarUI();
    this.closeAllWorkshopModals();
    this.hub.playDeliveryCameo({
      count: deliveredCount,
      label: deliveredCount === 1 ? lastLabel : `${deliveredCount} Orders`,
      totalCoins,
      totalRepDelta,
      bestQuality,
    });
    return true;
  }

  // ==================== ANVIL REPAIR & COMBINE + BASEMENT GRINDSTONE ====================

  anvilRepairItem(itemUid) {
    const found = this._getAllEnchantableItems().find((e) => e.item.uid === itemUid);
    if (!found) return false;
    const info = getAnvilOreRepairInfo(found.item);
    if (!info) return false;
    if ((this.state.inventory[info.oreId] || 0) < info.oreQty) return false;
    if (this.state.xpLevel < info.xpLevelCost) return false;

    this.state.inventory[info.oreId] -= info.oreQty;
    this.state.xpLevel -= info.xpLevelCost;
    found.item.durability = Math.min(found.item.maxDurability, found.item.durability + info.restoreAmt);
    if (info.fixesDefect) {
      found.item.quality = "standard";
      found.item.defectPenalty = 0;
    }
    this.saveState();
    this.audio.playHammerClank("perfect");
    this.updateToolbarUI();
    return true;
  }

  anvilCombineItems(primaryUid, sacrificeUid) {
    const all = this._getAllEnchantableItems();
    const pEntry = all.find((e) => e.item.uid === primaryUid);
    const sIdx = this.state.gearItems.findIndex((g) => g.uid === sacrificeUid);
    if (!pEntry || sIdx < 0) return false;
    const sac = this.state.gearItems[sIdx];
    if (!canCombineToolsOnAnvil(pEntry.item, sac)) return false;
    if (this.state.xpLevel < 2) return false;

    this.state.xpLevel -= 2;
    this.state.gearItems.splice(sIdx, 1);
    const bonus = Math.ceil(pEntry.item.maxDurability * 0.15);
    pEntry.item.durability = Math.min(pEntry.item.maxDurability, pEntry.item.durability + sac.durability + bonus);
    // Keep the superior quality tier!
    const qRank = { masterwork: 3, standard: 2, defective: 1, broken: 0 };
    if ((qRank[sac.quality || "standard"] || 2) > (qRank[pEntry.item.quality || "standard"] || 2)) {
      pEntry.item.quality = sac.quality || "standard";
      pEntry.item.defectPenalty = sac.defectPenalty || 0;
    }
    for (const ench of sac.enchantments || []) {
      applyEnchantToItem(pEntry.item, ench);
    }
    this.saveState();
    this.audio.playSwordComplete();
    this.updateToolbarUI();
    return true;
  }

  grindstoneDisenchant(itemUid) {
    const found = this._getAllEnchantableItems().find((e) => e.item.uid === itemUid);
    if (!found) return false;
    const xp = getGrindstoneDisenchantXp(found.item);
    if (xp <= 0) return false;
    found.item.enchantments = [];
    grantXpToState(this.state, xp);
    this.saveState();
    this.audio.playUISelect(true);
    this.updateToolbarUI();
    return true;
  }

  grindstoneSalvageBroken(itemUid) {
    const idx = this.state.gearItems.findIndex((g) => g.uid === itemUid);
    if (idx < 0) return false;
    const item = this.state.gearItems[idx];
    const salv = getGrindstoneSalvage(item);
    if (!salv) return false;
    this.state.gearItems.splice(idx, 1);
    this.state.inventory[salv.oreId] = (this.state.inventory[salv.oreId] || 0) + salv.oreQty;
    grantXpToState(this.state, salv.xp);
    this.saveState();
    this.audio.playPickaxeHit("perfect", true, true);
    this.updateToolbarUI();
    return true;
  }

  discardBrokenItem(itemUid) {
    const idx = this.state.gearItems.findIndex((g) => g.uid === itemUid && g.quality === "broken");
    if (idx < 0) return false;
    this.state.gearItems.splice(idx, 1);
    this.saveState();
    this.audio.playUISelect(false);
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

  equipFromStock(uid) {
    const idx = this.state.gearItems.findIndex((g) => g.uid === uid);
    if (idx < 0) return false;
    const item = this.state.gearItems[idx];
    if (item.quality === "broken") return false;
    if (!["pickaxe", "hoe", "shovel"].includes(item.shape)) return false;
    const old = this.state.equipped[item.shape];
    this.state.gearItems.splice(idx, 1);
    if (old && old.material !== "wood" && old.durability > 0) {
      this.state.gearItems.push(old);
    }
    this.state.equipped[item.shape] = item;
    this.audio.playUISelect(true);
    this.saveState();
    this.updateToolbarUI();
    return true;
  }

  sellOre(oreId, amount = 1) {
    const info = ORES[oreId];
    if (!info) return false;
    const qty = Math.min(this.state.inventory[oreId] || 0, amount);
    if (qty <= 0) return false;
    this.state.inventory[oreId] -= qty;
    this.state.coins += qty * info.sellCoins;
    this.saveState();
    this.audio.playUISelect(true);
    this.updateToolbarUI();
    return true;
  }

  buyOre(oreId, amount = 1) {
    const info = ORES[oreId];
    if (!info) return false;
    const cost = info.buyCoins * amount;
    if (this.state.coins < cost) return false;
    this.state.coins -= cost;
    this.state.inventory[oreId] = (this.state.inventory[oreId] || 0) + amount;
    this.saveState();
    this.audio.playUISelect(true);
    this.updateToolbarUI();
    return true;
  }

  sellGearItem(uid) {
    const idx = this.state.gearItems.findIndex((g) => g.uid === uid);
    if (idx < 0) return false;
    const item = this.state.gearItems[idx];
    const price = getGearSellPrice(item);
    if (price <= 0) return false;
    this.state.gearItems.splice(idx, 1);
    this.state.coins += price;
    this.saveState();
    this.audio.playUISelect(true);
    this.updateToolbarUI();
    return true;
  }

  buyMarketTool(materialId, shapeId) {
    const price = getToolMarketBuyPrice(materialId, shapeId);
    if (this.state.coins < price) return false;
    this.state.coins -= price;
    const item = createGearItem(materialId, shapeId);
    // Auto-equip if currently holding Wooden fallback!
    if (["pickaxe", "hoe", "shovel"].includes(shapeId) && this.getEquippedTool(shapeId).material === "wood") {
      this.state.equipped[shapeId] = item;
    } else {
      this.state.gearItems.push(item);
    }
    this.saveState();
    this.audio.playSwordComplete();
    this.updateToolbarUI();
    return true;
  }

  buySeed(cropId, qty = 1) {
    const def = CROPS[cropId];
    if (!def) return false;
    const cost = def.seedBuy * qty;
    if (this.state.coins < cost) return false;
    this.state.coins -= cost;
    this.state.seeds[cropId] = (this.state.seeds[cropId] || 0) + qty;
    this.saveState();
    this.audio.playUISelect(true);
    this.updateToolbarUI();
    return true;
  }

  sellCrop(cropId, qty = 1) {
    const def = CROPS[cropId];
    if (!def) return false;
    const n = Math.min(this.state.crops[cropId] || 0, qty);
    if (n <= 0) return false;
    this.state.crops[cropId] -= n;
    this.state.coins += n * def.cropSell;
    this.saveState();
    this.audio.playUISelect(true);
    this.updateToolbarUI();
    return true;
  }

  buyFood(foodId) {
    const f = FOODS[foodId];
    if (!f || this.state.coins < f.buyCoins) return false;
    this.state.coins -= f.buyCoins;
    this.state.foods[foodId] = (this.state.foods[foodId] || 0) + 1;
    this.saveState();
    this.audio.playUISelect(true);
    this.updateToolbarUI();
    return true;
  }

  sellFood(foodId) {
    const f = FOODS[foodId];
    if (!f || (this.state.foods[foodId] || 0) <= 0) return false;
    this.state.foods[foodId]--;
    this.state.coins += f.sellCoins;
    this.saveState();
    this.audio.playUISelect(true);
    this.updateToolbarUI();
    return true;
  }

  buyMarketBook(bookId) {
    const idx = (this.state.marketBooks || []).findIndex((b) => b.bookId === bookId);
    if (idx < 0) return false;
    const bk = this.state.marketBooks[idx];
    if (this.state.coins < bk.price) return false;
    this.state.coins -= bk.price;
    this.state.marketBooks.splice(idx, 1);
    this.state.books.push({ ...bk, uid: `ubk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}` });
    this.saveState();
    this.audio.playSwordComplete();
    this.updateToolbarUI();
    return true;
  }

  buyBookshelf() {
    if (this.state.bookshelves >= BOOKSHELF_MAX || this.state.coins < BOOKSHELF_COST) return false;
    this.state.coins -= BOOKSHELF_COST;
    this.state.bookshelves++;
    this.saveState();
    this.audio.playSwordComplete();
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

  _getAllEnchantableItems() {
    const list = [];
    for (const slot of ["pickaxe", "hoe", "shovel"]) {
      const t = this.getEquippedTool(slot);
      if (t && t.material !== "wood" && t.quality !== "broken") list.push({ item: t, equippedSlot: slot });
    }
    for (const g of this.state.gearItems) {
      if (g.material !== "wood" && g.quality !== "broken") list.push({ item: g, equippedSlot: null });
    }
    return list;
  }

  _makeGearIconEl(materialId, shapeId, quality = "standard", enchantments = [], small = false) {
    const meta = getGearMeta(materialId, shapeId);
    const stg = getGearStageForQuality(quality);
    const url = this.sprites.getGearIconDataUrl(materialId, meta.shapeIdx, stg);
    const wrap = document.createElement("div");
    const hasEnch = Array.isArray(enchantments) && enchantments.length > 0;
    wrap.className = `gear-ico-wrap${small ? " sm" : ""}${quality === "masterwork" ? " masterwork" : ""}${quality === "defective" ? " defective" : ""}${quality === "broken" ? " broken" : ""}${hasEnch ? " enchanted" : ""}`;
    if (url) {
      const img = document.createElement("img");
      img.className = "gear-ico-img";
      img.src = url;
      img.alt = meta.name;
      wrap.appendChild(img);
    }
    return wrap;
  }

  _makeOreIconEl(oreId) {
    const info = ORES[oreId];
    const img = document.createElement("img");
    img.className = "ore-ico-img";
    img.src = info ? this.sprites.getOreIconDataUrl(info.iconIdx) : "";
    img.alt = info ? info.short : oreId;
    return img;
  }

  _qualityBadgeHtml(item) {
    const q = item?.quality || "standard";
    if (q === "masterwork") return `<span class="ws-tag gold">★ MASTERWORK</span>`;
    if (q === "defective") return `<span class="ws-tag red">⚠ DEFECT -${Math.round((item.defectPenalty || 0.25) * 100)}%</span>`;
    if (q === "broken") return `<span class="ws-tag red">✗ BROKEN SCRAP</span>`;
    return "";
  }

  _makeSpareAdviceBanner(withCraftJump = false) {
    const adv = getSpareToolAdvice(this.state);
    if (!adv) return null;
    const el = document.createElement("div");
    el.className = `ws-advice-banner ${adv.level}`;
    const txt = document.createElement("span");
    txt.textContent = adv.text;
    el.appendChild(txt);
    if (withCraftJump && this.getActionsLeft() > 0) {
      const btn = document.createElement("button");
      btn.className = "px-btn forge sm";
      btn.style.flexShrink = "0";
      btn.textContent = "Forge Spare";
      btn.addEventListener("click", () => {
        this.openForgeModal(null, "free");
      });
      el.appendChild(btn);
    }
    return el;
  }

  performTableEnchant(itemUid, slotIdx) {
    const found = this._getAllEnchantableItems().find((e) => e.item.uid === itemUid);
    if (!found || (found.item.enchantments?.length || 0) > 0) return false;
    const offers = getEnchantTableOffers(this.state.enchantSeed, found.item.shape, this.state.bookshelves);
    const offer = offers[slotIdx];
    if (!offer) return false;
    if (this.state.xpLevel < offer.minLevel) return false;
    if ((this.state.inventory.lapis || 0) < offer.lapisCost) return false;

    this.state.inventory.lapis -= offer.lapisCost;
    this.state.xpLevel = Math.max(0, this.state.xpLevel - offer.levelCost);
    for (const ench of offer.result) {
      applyEnchantToItem(found.item, ench);
    }
    this.state.enchantSeed = (this.state.enchantSeed * 1664525 + 1013904223) >>> 0;
    this.saveState();
    this.audio.playSwordComplete();
    this.updateToolbarUI();
    return true;
  }

  applyBookToGear(bookUid, itemUid) {
    const bIdx = this.state.books.findIndex((b) => b.uid === bookUid);
    const found = this._getAllEnchantableItems().find((e) => e.item.uid === itemUid);
    if (bIdx < 0 || !found) return false;
    const book = this.state.books[bIdx];
    if (this.state.xpLevel < book.applyXpCost) return false;
    if (!applyEnchantToItem(found.item, book)) return false;

    this.state.xpLevel -= book.applyXpCost;
    this.state.books.splice(bIdx, 1);
    this.saveState();
    this.audio.playSwordComplete();
    this.updateToolbarUI();
    return true;
  }

  // ==================== STAGE TRANSITIONS ====================

  startMiningStage(mineId = "mineshaft", options = {}) {
    this._clearTouchInputs();
    this.closeAllWorkshopModals();
    this.mode = "mining";
    this.updateResultsUI(null);
    this.updatePauseUI(false);
    this.mining.enter(mineId, options);
    this.updateToolbarUI();
  }

  startForgeStage(queue = [], options = {}) {
    this._clearTouchInputs();
    this.closeAllWorkshopModals();
    this.mode = "forge";
    this.updateResultsUI(null);
    this.updatePauseUI(false);
    this.forge.enter(queue, options);
    this.updateToolbarUI();
  }

  returnToHub(resultSummary = null, abandoned = false) {
    this._clearTouchInputs();
    if (this.mode === "mining") {
      this.mining.exit();
    } else if (this.mode === "forge") {
      if (abandoned && !this.forge.resultShown) {
        for (const q of this.forge.queue) {
          refundCraftCost(this.state.inventory, this.state.gearItems, q.paidCost);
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
    if (this.mode === "forge" && !this.forge.paused && !this.forge.resultShown) this.forge.togglePause();
    else if (this.mode === "mining" && !this.mining.paused && !this.mining.resultShown) this.mining.togglePause();
    this.viewer.show();
  }

  // ==================== WORKSHOP MODALS & SETTINGS GEAR ====================

  closeAllWorkshopModals() {
    this.settingsOpen = false;
    this.ledgerOpen = false;
    this.mineModalOpen = false;
    this.forgeModalOpen = false;
    this.kitchenModalOpen = false;
    this.enchantModalOpen = false;
    this.resetConfirmArmed = false;
    document.getElementById("settings-modal").classList.add("hidden");
    document.getElementById("ledger-modal").classList.add("hidden");
    document.getElementById("mine-modal").classList.add("hidden");
    document.getElementById("forge-modal").classList.add("hidden");
    document.getElementById("kitchen-modal").classList.add("hidden");
    document.getElementById("enchant-modal").classList.add("hidden");
  }

  openSettingsModal() {
    this._clearTouchInputs();
    this.closeAllWorkshopModals();
    this._settingsPausedStage = false;
    if (this.mode === "mining" && !this.mining.paused && !this.mining.resultShown && !this.mining.bagFullClosing) {
      this.mining.paused = true;
      this.audio.pauseBGM();
      this._settingsPausedStage = true;
    } else if (this.mode === "forge" && !this.forge.paused && !this.forge.resultShown) {
      this.forge.paused = true;
      this.audio.pauseBGM();
      this._settingsPausedStage = true;
    }
    this.settingsOpen = true;
    this.resetConfirmArmed = false;
    document.getElementById("settings-modal").classList.remove("hidden");
    this.renderSettingsModal();
  }

  closeSettingsModal() {
    if (!this.settingsOpen) return;
    this.settingsOpen = false;
    this.resetConfirmArmed = false;
    document.getElementById("settings-modal").classList.add("hidden");
    if (this._settingsPausedStage) {
      this._settingsPausedStage = false;
      if (this.mode === "mining" && this.mining.paused) {
        this.mining.paused = false;
        this.audio.resumeBGM();
      } else if (this.mode === "forge" && this.forge.paused) {
        this.forge.paused = false;
        this.audio.resumeBGM();
      }
    }
  }

  renderSettingsModal() {
    const bgm = Math.round(this.settings.bgmVol ?? 78);
    const sfx = Math.round(this.settings.sfxVol ?? 90);
    const off = Math.round(this.settings.offsetMs ?? 0);
    document.getElementById("set-bgm-vol").value = bgm;
    document.getElementById("set-bgm-val").textContent = `${bgm}%`;
    document.getElementById("set-sfx-vol").value = sfx;
    document.getElementById("set-sfx-val").textContent = `${sfx}%`;
    document.getElementById("set-offset-slider").value = off;
    document.getElementById("set-offset-val").textContent = `${off >= 0 ? "+" : ""}${off} ms`;
    const inStage = this.mode === "mining" || this.mode === "forge";
    document.getElementById("set-return-hub").classList.toggle("hidden", !inStage);
    const rstBtn = document.getElementById("set-reset-save");
    rstBtn.textContent = this.resetConfirmArmed ? "Confirm Reset Save" : "Reset Save";
  }

  /**
   * Point 10: Translucent Collapsible Order Tracker Sidebar (Hub Screen Right Edge)
   */
  renderOrderSidebar() {
    const wrap = document.getElementById("order-sidebar");
    if (!wrap) return;
    const show = this.mode === "hub" && !this.isCompactPortrait();
    wrap.classList.toggle("hidden", !show);
    if (!show) return;

    const isOpen = this.settings.orderSidebarOpen !== false;
    wrap.classList.toggle("collapsed", !isOpen);
    document.getElementById("os-toggle-arrow").textContent = isOpen ? "▾" : "▸";

    const orders = [...(this.state.orders || [])].sort((a, b) => a.daysLeft - b.daysLeft);
    const rankOrder = { masterwork: 0, standard: 1, defective: 2 };
    const stockPool = [...(this.state.gearItems || [])];
    const readyList = [];
    const rowsData = orders.map((ord) => {
      const cands = stockPool
        .map((g, gi) => ({ g, gi }))
        .filter(({ g }) => doesGearMatchOrder(g, ord))
        .sort((a, b) => (rankOrder[a.g.quality || "standard"] ?? 1) - (rankOrder[b.g.quality || "standard"] ?? 1));
      let match = null;
      if (cands.length > 0) {
        match = stockPool.splice(cands[0].gi, 1)[0];
        readyList.push({ ord, match });
      }
      return { ord, match };
    });

    const toggleBtn = document.getElementById("order-sidebar-toggle");
    toggleBtn.classList.toggle("has-ready", readyList.length > 0);
    document.getElementById("os-toggle-label").textContent =
      readyList.length > 0 ? `ORDERS (${readyList.length} READY)` : `ORDERS (${orders.length})`;
    document.getElementById("os-head-title").textContent = `ORDERS (${orders.length}/${MAX_ORDERS})`;

    const bulkBtn = document.getElementById("os-deliver-all");
    bulkBtn.classList.toggle("hidden", readyList.length === 0);
    if (readyList.length > 0) {
      bulkBtn.textContent = readyList.length > 1 ? `Deliver All (${readyList.length})` : "Deliver (1)";
    }

    const listEl = document.getElementById("os-list");
    listEl.innerHTML = "";
    if (rowsData.length === 0) {
      const em = document.createElement("div");
      em.className = "os-empty";
      em.textContent = "No active orders. Rest in Bed for new morning requests!";
      listEl.appendChild(em);
      return;
    }

    for (const { ord, match } of rowsData) {
      const meta = getGearMeta(ord.material, ord.shape);
      const afford = !match && checkCraftAffordability(this.state.inventory, this.state.gearItems, ord.material, ord.shape).canCraft;
      const itemEl = document.createElement("div");
      itemEl.className = `os-item${match ? " ready" : ""}${ord.daysLeft === 1 ? " urgent" : ""}`;

      itemEl.appendChild(
        this._makeGearIconEl(
          ord.material,
          ord.shape,
          match ? match.quality : "standard",
          match ? match.enchantments : (ord.requiredEnchant ? [{ id: "sharpness", level: 1 }] : []),
          true
        )
      );

      const info = document.createElement("div");
      info.className = "os-item-info";
      info.innerHTML = `
        <div class="os-item-name" style="color:${meta.accent}">${meta.name}${ord.requiredEnchant ? " ✦" : ""}</div>
        <div class="os-item-sub">
          <span style="color:var(--gold)">${ord.reward}c</span>
          <span style="color:${ord.daysLeft === 1 ? "#ff8896" : "var(--muted)"}">${ord.daysLeft}d left</span>
        </div>`;
      itemEl.appendChild(info);

      if (match) {
        const dBtn = document.createElement("button");
        dBtn.className = "px-btn buy sm";
        dBtn.textContent = "Deliver";
        dBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.deliverOrderFromStock(ord.id, match.uid);
        });
        itemEl.appendChild(dBtn);
      } else if (afford && this.getActionsLeft() > 0) {
        const fBtn = document.createElement("button");
        fBtn.className = "px-btn forge sm";
        fBtn.textContent = "Forge";
        fBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.openForgeModal(ord.id);
        });
        itemEl.appendChild(fBtn);
      }
      listEl.appendChild(itemEl);
    }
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
    const repInfo = getReputationInfo(this.state.reputation);
    document.getElementById("ledger-summary").textContent =
      `Day ${this.state.dayNumber} • ${this.state.coins}c • ${repInfo.title} (${repInfo.rep} Rep) • Lv ${this.state.xpLevel}`;
    document.getElementById("tab-orders-cnt").textContent = String(this.state.orders.length);

    for (const [id, tabName] of [["tab-orders", "orders"], ["tab-chest", "chest"], ["tab-market", "market"], ["tab-shop", "shop"]]) {
      document.getElementById(id).classList.toggle("active", this.ledgerTab === tabName);
    }

    const body = document.getElementById("ledger-body");
    body.innerHTML = "";

    if (this.ledgerTab === "orders") {
      this._renderOrdersTab(body);
    } else if (this.ledgerTab === "chest") {
      this._renderChestToolsTab(body);
    } else if (this.ledgerTab === "market") {
      this._renderMarketTab(body);
    } else {
      this._renderUpgradesTab(body);
    }
  }

  _renderOrdersTab(body) {
    const repInfo = getReputationInfo(this.state.reputation);
    const repCard = document.createElement("div");
    repCard.className = "ws-card";
    const pct = repInfo.next
      ? Math.min(100, Math.round(((repInfo.rep - repInfo.min) / Math.max(1, repInfo.next.min - repInfo.min)) * 100))
      : 100;
    repCard.innerHTML = `
      <div class="ws-card-info">
        <div class="ws-card-title">
          <span style="color:${repInfo.color}">★ ${repInfo.title.toUpperCase()}</span>
          <span class="ws-tag gold">${repInfo.rep} Rep • +${Math.round(repInfo.tipBonus * 100)}% Tips</span>
          ${repInfo.next ? `<span class="ws-tag">Next: ${repInfo.next.title} (${repInfo.next.min})</span>` : `<span class="ws-tag green">MAX RANK</span>`}
        </div>
        <div class="ws-card-meta">Masterwork +8 Rep • Standard +4 Rep • Defective -5 Rep • Expired -6 Rep</div>
        <div class="ws-rep-bar"><div class="ws-rep-fill" style="width:${pct}%"></div></div>
      </div>`;
    body.appendChild(repCard);

    // Point 22: Bulk Delivery Banner whenever 2+ orders are ready in Chest!
    const rankOrder = { masterwork: 0, standard: 1, defective: 2 };
    const sorted = [...this.state.orders].sort((a, b) => a.daysLeft - b.daysLeft);
    const stockSim = [...this.state.gearItems];
    let readyCount = 0;
    let estBulkCoins = 0;
    for (const ord of sorted) {
      const cands = stockSim
        .map((g, gi) => ({ g, gi }))
        .filter(({ g }) => doesGearMatchOrder(g, ord))
        .sort((a, b) => (rankOrder[a.g.quality || "standard"] ?? 1) - (rankOrder[b.g.quality || "standard"] ?? 1));
      if (cands.length > 0) {
        const it = stockSim.splice(cands[0].gi, 1)[0];
        readyCount++;
        estBulkCoins += getOrderDeliveryPayout(ord, it, this.state.reputation, readyCount === 1 ? this.state.activeBuff : null).coins;
      }
    }
    if (readyCount >= 2) {
      const bulkCard = document.createElement("div");
      bulkCard.className = "ws-card ready";
      bulkCard.innerHTML = `
        <div class="ws-card-info">
          <div class="ws-card-title"><span style="color:var(--emerald)">BULK SHIPMENT READY</span><span class="ws-tag green">${readyCount} Orders</span></div>
          <div class="ws-card-meta">Pack all ready pieces into the Delivery Chest for the Pemaloe courier.</div>
        </div>`;
      const acts = document.createElement("div");
      acts.className = "ws-card-actions";
      const allBtn = document.createElement("button");
      allBtn.className = "px-btn buy";
      allBtn.textContent = `Deliver All (${readyCount} • +${estBulkCoins}c)`;
      allBtn.addEventListener("click", () => this.deliverAllReadyOrders());
      acts.appendChild(allBtn);
      bulkCard.appendChild(acts);
      body.appendChild(bulkCard);
    }

    if (this.state.orders.length === 0) {
      const em = document.createElement("div");
      em.className = "ws-empty";
      em.textContent = "No active orders right now. Rest in Bed to receive fresh morning commissions.";
      body.appendChild(em);
      return;
    }

    for (const ord of sorted) {
      const meta = getGearMeta(ord.material, ord.shape);
      const matchingItems = this.state.gearItems
        .filter((g) => doesGearMatchOrder(g, ord))
        .sort((a, b) => (rankOrder[a.quality || "standard"] ?? 1) - (rankOrder[b.quality || "standard"] ?? 1));
      const bestMatch = matchingItems[0] || null;
      const afford = checkCraftAffordability(this.state.inventory, this.state.gearItems, ord.material, ord.shape);
      const payout = bestMatch ? getOrderDeliveryPayout(ord, bestMatch, this.state.reputation, this.state.activeBuff) : null;

      const card = document.createElement("div");
      card.className = `ws-card${bestMatch || afford.canCraft ? " ready" : ""}${ord.daysLeft === 1 ? " urgent" : ""}`;

      const lead = document.createElement("div");
      lead.className = "ws-card-lead";
      const iconEl = this._makeGearIconEl(
        ord.material,
        ord.shape,
        bestMatch ? bestMatch.quality : "standard",
        bestMatch ? bestMatch.enchantments : (ord.requiredEnchant ? [{ id: "sharpness", level: 1 }] : [])
      );
      const info = document.createElement("div");
      info.className = "ws-card-info";
      const enchBadge = ord.requiredEnchant ? `<span class="ws-tag violet">${ord.requiredEnchant.label}</span>` : "";
      const matchBadge = bestMatch ? this._qualityBadgeHtml(bestMatch) : "";
      info.innerHTML = `
        <div class="ws-card-title">
          <span style="color:${meta.accent}">${meta.name}</span>
          ${enchBadge}
          ${matchBadge}
          <span class="ws-tag gold">${ord.reward}c</span>
          <span class="ws-tag ${ord.daysLeft === 1 ? "red" : "cyan"}">${ord.daysLeft === 1 ? "LAST DAY" : `${ord.daysLeft}d left`}</span>
        </div>
        <div class="ws-card-meta">Client: ${ord.client}  •  Needs: ${afford.costText}</div>
        <div class="ws-card-meta">${
          bestMatch
            ? bestMatch.quality === "defective"
              ? `<span class="ws-tag red">Defective in Chest — ${payout.coins}c or Reforge at Anvil</span>`
              : `<span class="ws-tag green">Ready in Chest — +${payout.coins}c (+${payout.repDelta} Rep)</span>`
            : ord.requiredEnchant
            ? `<span style="color:#d8a8ff">Forge base piece, then enchant in the Basement.</span>`
            : afford.canCraft
            ? `<span class="ws-tag green">Materials ready to forge</span>`
            : `Gather missing ores or check the Market.`
        }</div>`;
      lead.append(iconEl, info);

      const acts = document.createElement("div");
      acts.className = "ws-card-actions";
      if (bestMatch) {
        const delBtn = document.createElement("button");
        delBtn.className = "px-btn buy";
        delBtn.textContent = `Deliver (+${payout.coins}c)`;
        delBtn.addEventListener("click", () => {
          this.deliverOrderFromStock(ord.id, bestMatch.uid);
        });
        acts.appendChild(delBtn);
      } else if (afford.canCraft && this.getActionsLeft() > 0) {
        const qBtn = document.createElement("button");
        qBtn.className = "px-btn forge";
        qBtn.textContent = ord.requiredEnchant ? "Forge Base" : "Forge";
        qBtn.addEventListener("click", () => this.openForgeModal(ord.id));
        acts.appendChild(qBtn);
      }

      const decBtn = document.createElement("button");
      decBtn.className = "px-btn danger sm";
      decBtn.textContent = "Decline";
      decBtn.disabled = this.state.declinesLeftToday <= 0;
      decBtn.addEventListener("click", () => {
        if (this.declineOrder(ord.id)) this.renderLedgerModal();
      });
      acts.appendChild(decBtn);

      card.append(lead, acts);
      body.appendChild(card);
    }
  }

  _renderChestToolsTab(body) {
    const spareBanner = this._makeSpareAdviceBanner(true);
    if (spareBanner) body.appendChild(spareBanner);

    const eqHdr = document.createElement("div");
    eqHdr.className = "ws-card-meta";
    eqHdr.innerHTML = `<b>KAELA'S EQUIPPED TOOLS</b> (Repair at Anvil • Enchant/Disenchant in Basement!)`;
    body.appendChild(eqHdr);

    const eqGrid = document.createElement("div");
    eqGrid.className = "ws-grid-2";
    for (const slot of ["pickaxe", "hoe", "shovel"]) {
      const t = this.getEquippedTool(slot);
      const meta = getGearMeta(t.material, slot);
      const ench = formatEnchantList(t.enchantments);
      const tile = document.createElement("div");
      tile.className = "ws-ore-tile";
      const lead = document.createElement("div");
      lead.className = "ws-card-lead";
      const ico = this._makeGearIconEl(t.material, slot, t.quality || "standard", t.enchantments, true);
      const txt = document.createElement("div");
      txt.innerHTML = `
        <div style="color:${meta.accent};font-weight:bold;font-size:12px;">${meta.name} ${this._qualityBadgeHtml(t)}</div>
        <div class="ws-card-meta">Durability: <b>${t.durability}/${t.maxDurability}</b>${ench ? `<br/><span style="color:#d8a8ff">${ench}</span>` : ""}</div>`;
      lead.append(ico, txt);
      tile.appendChild(lead);
      eqGrid.appendChild(tile);
    }
    body.appendChild(eqGrid);

    const activeBuffDef = Object.values(FOODS).find((f) => f.buffId === this.state.activeBuff);
    const buffCard = document.createElement("div");
    buffCard.className = `ws-card${activeBuffDef ? " ready" : ""}`;
    buffCard.innerHTML = `
      <div class="ws-card-info">
        <div class="ws-card-title"><span style="color:var(--gold)">ACTIVE SHIFT FOOD BUFF</span></div>
        <div class="ws-card-meta">${activeBuffDef ? `<b>${activeBuffDef.name}</b> — ${activeBuffDef.buffLabel}` : "None active — cook Food in Backyard Farm or buy at Market!"}</div>
      </div>`;
    body.appendChild(buffCard);

    const oreHdr = document.createElement("div");
    oreHdr.className = "ws-card-meta";
    oreHdr.innerHTML = `<b>ORE STORAGE CHEST</b> (Coal fuels Forging • Lapis fuels Enchanting)`;
    body.appendChild(oreHdr);

    const grid = document.createElement("div");
    grid.className = "ws-grid-2";
    for (const oreId of ORE_LIST) {
      const info = ORES[oreId];
      const qty = this.state.inventory[oreId] || 0;
      const tile = document.createElement("div");
      tile.className = "ws-ore-tile";
      const lead = document.createElement("div");
      lead.className = "ws-card-lead";
      lead.appendChild(this._makeOreIconEl(oreId));
      const txt = document.createElement("div");
      txt.innerHTML = `<div style="color:${info.color};font-weight:700;font-size:12.5px;">${info.name}</div><div class="ws-card-meta">Owned: <b style="color:#fff">${qty}</b></div>`;
      lead.appendChild(txt);
      const tag = document.createElement("span");
      tag.className = "ws-tag gold";
      tag.textContent = `${info.sellCoins}c`;
      tile.append(lead, tag);
      grid.appendChild(tile);
    }
    body.appendChild(grid);

    const stkHdr = document.createElement("div");
    stkHdr.className = "ws-card-meta";
    stkHdr.innerHTML = `<b>GEAR STOCK (${this.state.gearItems.length})</b> — Equip Tools, Deliver to Pemaloe, Repair Defective at Anvil, or Salvage Broken at Grindstone!`;
    body.appendChild(stkHdr);

    if (this.state.gearItems.length === 0) {
      const em = document.createElement("div");
      em.className = "ws-empty";
      em.textContent = "No spare tools/weapons in stock. Forge a spare Pickaxe in Free Craft or buy from Market!";
      body.appendChild(em);
    } else {
      for (const g of this.state.gearItems) {
        const meta = getGearMeta(g.material, g.shape);
        const ench = formatEnchantList(g.enchantments);
        const sellP = getGearSellPrice(g);
        const isBroken = g.quality === "broken";
        const row = document.createElement("div");
        row.className = `ws-card${isBroken ? " urgent" : ""}`;

        const lead = document.createElement("div");
        lead.className = "ws-card-lead";
        const ico = this._makeGearIconEl(g.material, g.shape, g.quality || "standard", g.enchantments);
        const info = document.createElement("div");
        info.className = "ws-card-info";
        info.innerHTML = `
          <div class="ws-card-title">
            <span style="color:${meta.accent}">${meta.name}</span>
            ${this._qualityBadgeHtml(g)}
            ${!isBroken ? `<span class="ws-tag">${g.durability}/${g.maxDurability}d</span>` : ""}
            ${ench ? `<span class="ws-tag" style="color:#d8a8ff">${ench}</span>` : ""}
          </div>
          <div class="ws-card-meta">${
            isBroken
              ? "Unsellable & Un-deliverable! Salvage at Basement Grindstone for 1 ore + XP."
              : `Market Sell Value: ${sellP}c`
          }</div>`;
        lead.append(ico, info);

        const acts = document.createElement("div");
        acts.className = "ws-card-actions";
        if (isBroken) {
          const grBtn = document.createElement("button");
          grBtn.className = "px-btn enchant sm";
          grBtn.textContent = "Grindstone →";
          grBtn.addEventListener("click", () => {
            this.closeAllWorkshopModals();
            this.hub.switchRoom("basement");
            this.openEnchantModal("grindstone");
          });
          const dsBtn = document.createElement("button");
          dsBtn.className = "px-btn danger sm";
          dsBtn.textContent = "Discard";
          dsBtn.addEventListener("click", () => {
            if (this.discardBrokenItem(g.uid)) this.renderLedgerModal();
          });
          acts.append(grBtn, dsBtn);
        } else {
          if (["pickaxe", "hoe", "shovel"].includes(g.shape)) {
            const eqBtn = document.createElement("button");
            eqBtn.className = "px-btn buy sm";
            eqBtn.textContent = "Equip";
            eqBtn.addEventListener("click", () => {
              if (this.equipFromStock(g.uid)) this.renderLedgerModal();
            });
            acts.appendChild(eqBtn);
          }
          const slBtn = document.createElement("button");
          slBtn.className = "px-btn sell sm";
          slBtn.textContent = `Sell (+${sellP}c)`;
          slBtn.addEventListener("click", () => {
            if (this.sellGearItem(g.uid)) this.renderLedgerModal();
          });
          acts.appendChild(slBtn);
        }
        row.append(lead, acts);
        body.appendChild(row);
      }
    }
  }

  _renderMarketTab(body) {
    const subBar = document.createElement("div");
    subBar.className = "ws-mat-bar";
    for (const [key, label] of [["minerals", "Minerals"], ["tools", "Tools & Gear"], ["farm", "Seeds, Crops & Food"], ["books", "Enchant Books"]]) {
      const b = document.createElement("button");
      b.className = `px-btn${this.marketSubTab === key ? " active" : ""}`;
      b.textContent = label;
      b.addEventListener("click", () => {
        this.marketSubTab = key;
        this.renderLedgerModal();
      });
      subBar.appendChild(b);
    }
    body.appendChild(subBar);

    if (this.marketSubTab === "minerals") {
      for (const oreId of ORE_LIST) {
        const info = ORES[oreId];
        const qty = this.state.inventory[oreId] || 0;
        const card = document.createElement("div");
        card.className = "ws-card";
        const lead = document.createElement("div");
        lead.className = "ws-card-lead";
        lead.appendChild(this._makeOreIconEl(oreId));
        const infoEl = document.createElement("div");
        infoEl.className = "ws-card-info";
        infoEl.innerHTML = `
          <div class="ws-card-title"><span style="color:${info.color}">${info.name}</span><span class="ws-tag">Owned: ${qty}</span></div>
          <div class="ws-card-meta">Buy: <b style="color:var(--emerald)">${info.buyCoins}c</b> • Sell: <b style="color:var(--gold)">${info.sellCoins}c</b></div>`;
        lead.appendChild(infoEl);
        const acts = document.createElement("div");
        acts.className = "ws-card-actions";
        const buy1 = document.createElement("button");
        buy1.className = "px-btn buy sm";
        buy1.disabled = this.state.coins < info.buyCoins;
        buy1.textContent = `Buy 1 (${info.buyCoins}c)`;
        buy1.addEventListener("click", () => { if (this.buyOre(oreId, 1)) this.renderLedgerModal(); });
        const sell1 = document.createElement("button");
        sell1.className = "px-btn sell sm";
        sell1.disabled = qty <= 0;
        sell1.textContent = `Sell 1 (+${info.sellCoins}c)`;
        sell1.addEventListener("click", () => { if (this.sellOre(oreId, 1)) this.renderLedgerModal(); });
        const sellAll = document.createElement("button");
        sellAll.className = "px-btn sell sm";
        sellAll.disabled = qty <= 0;
        sellAll.textContent = qty > 0 ? `Sell All (+${qty * info.sellCoins}c)` : "Sell All";
        sellAll.addEventListener("click", () => { if (this.sellOre(oreId, qty)) this.renderLedgerModal(); });
        acts.append(buy1, sell1, sellAll);
        card.append(lead, acts);
        body.appendChild(card);
      }
      return;
    }

    if (this.marketSubTab === "tools") {
      const hdr = document.createElement("div");
      hdr.className = "ws-card-meta";
      hdr.innerHTML = `<b>BUY TOOLS</b> (Or forge your own at the Anvil for less!)`;
      body.appendChild(hdr);
      const offerings = [
        ["iron", "pickaxe"], ["gold", "pickaxe"], ["diamond", "pickaxe"],
        ["iron", "hoe"], ["diamond", "hoe"], ["iron", "shovel"], ["diamond", "shovel"],
      ];
      for (const [mat, shp] of offerings) {
        const meta = getGearMeta(mat, shp);
        const price = getToolMarketBuyPrice(mat, shp);
        const dur = TOOL_STATS[mat].maxDurability;
        const card = document.createElement("div");
        card.className = "ws-card";
        const lead = document.createElement("div");
        lead.className = "ws-card-lead";
        lead.appendChild(this._makeGearIconEl(mat, shp, "standard", []));
        const info = document.createElement("div");
        info.className = "ws-card-info";
        info.innerHTML = `
          <div class="ws-card-title"><span style="color:${meta.accent}">${meta.name}</span><span class="ws-tag">${dur} Dur</span></div>
          <div class="ws-card-meta">${shp === "pickaxe" ? (mat === "diamond" ? "Harvests Ancient Debris & ALL ores!" : mat === "iron" ? "Harvests up to Diamond & Lapis!" : "Fragile, +15% bonus ore luck!") : "Upgraded Backyard Farm tool!"}</div>`;
        lead.appendChild(info);
        const acts = document.createElement("div");
        acts.className = "ws-card-actions";
        const bBtn = document.createElement("button");
        bBtn.className = "px-btn buy";
        bBtn.disabled = this.state.coins < price;
        bBtn.textContent = `Buy (${price}c)`;
        bBtn.addEventListener("click", () => { if (this.buyMarketTool(mat, shp)) this.renderLedgerModal(); });
        acts.appendChild(bBtn);
        card.append(lead, acts);
        body.appendChild(card);
      }

      const sellable = this.state.gearItems.filter((g) => g.quality !== "broken");
      if (sellable.length > 0) {
        const sHdr = document.createElement("div");
        sHdr.className = "ws-card-meta";
        sHdr.innerHTML = `<b>SELL YOUR INTACT GEAR</b> (Masterwork &amp; Enchants boost payout • Broken Scrap cannot be sold!)`;
        body.appendChild(sHdr);
        for (const g of sellable) {
          const meta = getGearMeta(g.material, g.shape);
          const sellP = getGearSellPrice(g);
          const ench = formatEnchantList(g.enchantments);
          const card = document.createElement("div");
          card.className = "ws-card";
          const lead = document.createElement("div");
          lead.className = "ws-card-lead";
          lead.appendChild(this._makeGearIconEl(g.material, g.shape, g.quality || "standard", g.enchantments));
          const info = document.createElement("div");
          info.className = "ws-card-info";
          info.innerHTML = `<div class="ws-card-title"><span style="color:${meta.accent}">${meta.name}</span>${this._qualityBadgeHtml(g)}${ench ? `<span class="ws-tag" style="color:#d8a8ff">${ench}</span>` : ""}</div><div class="ws-card-meta">Durability ${g.durability}/${g.maxDurability}</div>`;
          lead.appendChild(info);
          const acts = document.createElement("div");
          acts.className = "ws-card-actions";
          const sBtn = document.createElement("button");
          sBtn.className = "px-btn sell";
          sBtn.textContent = `Sell (+${sellP}c)`;
          sBtn.addEventListener("click", () => { if (this.sellGearItem(g.uid)) this.renderLedgerModal(); });
          acts.appendChild(sBtn);
          card.append(lead, acts);
          body.appendChild(card);
        }
      }
      return;
    }

    if (this.marketSubTab === "farm") {
      const hdr = document.createElement("div");
      hdr.className = "ws-card-meta";
      hdr.innerHTML = `<b>SEEDS &amp; HARVESTED CROPS</b>`;
      body.appendChild(hdr);
      for (const cid of CROP_LIST) {
        const def = CROPS[cid];
        const sQty = this.state.seeds[cid] || 0;
        const cQty = this.state.crops[cid] || 0;
        const card = document.createElement("div");
        card.className = "ws-card";
        card.innerHTML = `
          <div class="ws-card-info">
            <div class="ws-card-title"><span style="color:#9ef28c">${def.name}</span><span class="ws-tag">Seeds: ${sQty}</span><span class="ws-tag gold">Crops: ${cQty}</span></div>
            <div class="ws-card-meta">Grows in ${def.growDays} sleeps • Seed: ${def.seedBuy}c • Sell Crop: +${def.cropSell}c</div>
          </div>`;
        const acts = document.createElement("div");
        acts.className = "ws-card-actions";
        const b1 = document.createElement("button");
        b1.className = "px-btn buy sm";
        b1.disabled = this.state.coins < def.seedBuy;
        b1.textContent = `Buy Seed (${def.seedBuy}c)`;
        b1.addEventListener("click", () => { if (this.buySeed(cid, 1)) this.renderLedgerModal(); });
        const sAll = document.createElement("button");
        sAll.className = "px-btn sell sm";
        sAll.disabled = cQty <= 0;
        sAll.textContent = cQty > 0 ? `Sell Crops (+${cQty * def.cropSell}c)` : "No Crops";
        sAll.addEventListener("click", () => { if (this.sellCrop(cid, cQty)) this.renderLedgerModal(); });
        acts.append(b1, sAll);
        card.appendChild(acts);
        body.appendChild(card);
      }

      const fHdr = document.createElement("div");
      fHdr.className = "ws-card-meta";
      fHdr.innerHTML = `<b>SHIFT FOOD BUFFS (Buy, Sell, or Eat!)</b>`;
      body.appendChild(fHdr);
      for (const fid of FOOD_LIST) {
        const f = FOODS[fid];
        const qty = this.state.foods[fid] || 0;
        const card = document.createElement("div");
        card.className = "ws-card";
        card.innerHTML = `
          <div class="ws-card-info">
            <div class="ws-card-title"><span style="color:var(--gold)">${f.name}</span><span class="ws-tag">Owned: ${qty}</span></div>
            <div class="ws-card-meta">${f.buffLabel} • Buy: ${f.buyCoins}c • Sell: +${f.sellCoins}c</div>
          </div>`;
        const acts = document.createElement("div");
        acts.className = "ws-card-actions";
        const bBtn = document.createElement("button");
        bBtn.className = "px-btn buy sm";
        bBtn.disabled = this.state.coins < f.buyCoins;
        bBtn.textContent = `Buy (${f.buyCoins}c)`;
        bBtn.addEventListener("click", () => { if (this.buyFood(fid)) this.renderLedgerModal(); });
        const sBtn = document.createElement("button");
        sBtn.className = "px-btn sell sm";
        sBtn.disabled = qty <= 0;
        sBtn.textContent = `Sell (+${f.sellCoins}c)`;
        sBtn.addEventListener("click", () => { if (this.sellFood(fid)) this.renderLedgerModal(); });
        const eBtn = document.createElement("button");
        eBtn.className = "px-btn forge sm";
        eBtn.disabled = qty <= 0;
        eBtn.textContent = "Eat Meal";
        eBtn.addEventListener("click", () => { if (this.eatFoodBuff(fid)) this.renderLedgerModal(); });
        acts.append(bBtn, sBtn, eBtn);
        card.appendChild(acts);
        body.appendChild(card);
      }
      return;
    }

    // Enchanted Books Daily Rotation
    const bHdr = document.createElement("div");
    bHdr.className = "ws-card-meta";
    bHdr.innerHTML = `<b>DAILY ENCHANTED BOOKS</b> (Restocks every morning • Apply in Basement Enchanting Room!)`;
    body.appendChild(bHdr);
    if (!this.state.marketBooks || this.state.marketBooks.length === 0) {
      const em = document.createElement("div");
      em.className = "ws-empty";
      em.textContent = "Sold out for today! Sleep to restock fresh Enchanted Books tomorrow.";
      body.appendChild(em);
    } else {
      for (const bk of this.state.marketBooks) {
        const def = ENCHANTMENTS[bk.id];
        const card = document.createElement("div");
        card.className = "ws-card";
        card.innerHTML = `
          <div class="ws-card-info">
            <div class="ws-card-title"><span style="color:#d8a8ff">${bk.name}</span><span class="ws-tag gold">${bk.price}c</span></div>
            <div class="ws-card-meta">${def?.desc || ""} (Fits: ${def?.shapes.join(", ")} • Apply cost: ${bk.applyXpCost} XP Lv)</div>
          </div>`;
        const acts = document.createElement("div");
        acts.className = "ws-card-actions";
        const buyBtn = document.createElement("button");
        buyBtn.className = "px-btn buy";
        buyBtn.disabled = this.state.coins < bk.price;
        buyBtn.textContent = `Buy (${bk.price}c)`;
        buyBtn.addEventListener("click", () => { if (this.buyMarketBook(bk.bookId)) this.renderLedgerModal(); });
        acts.appendChild(buyBtn);
        card.appendChild(acts);
        body.appendChild(card);
      }
    }
  }

  _renderUpgradesTab(body) {
    // 1. Backpack Upgrade
    const curBag = BACKPACK_UPGRADES[this.state.backpackLevel];
    const nextBag = BACKPACK_UPGRADES[this.state.backpackLevel + 1];
    const bagCard = document.createElement("div");
    bagCard.className = `ws-card${nextBag && this.state.coins >= nextBag.cost ? " ready" : ""}`;
    bagCard.innerHTML = `
      <div class="ws-card-info">
        <div class="ws-card-title"><span style="color:var(--cyan)">MINING BACKPACK</span><span class="ws-tag cyan">Lv ${curBag.level + 1}/${BACKPACK_UPGRADES.length} • ${curBag.capacity} Ores</span></div>
        <div class="ws-card-meta">Current: <b>${curBag.name}</b> — ${curBag.desc}</div>
        ${nextBag ? `<div class="ws-card-meta" style="color:var(--gold)">Next: <b>${nextBag.name}</b> (${nextBag.capacity} ores/trip)</div>` : `<div class="ws-card-meta" style="color:#7ef2a6">MAX LEVEL!</div>`}
        <div class="ws-shop-bar"><div class="ws-shop-fill" style="width:${Math.round(((curBag.level + 1) / BACKPACK_UPGRADES.length) * 100)}%"></div></div>
      </div>`;
    const bagAct = document.createElement("div");
    bagAct.className = "ws-card-actions";
    if (nextBag) {
      const btn = document.createElement("button");
      btn.className = "px-btn buy";
      btn.disabled = this.state.coins < nextBag.cost;
      btn.textContent = `Buy (${nextBag.cost}c)`;
      btn.addEventListener("click", () => { if (this.buyBackpackUpgrade()) this.renderLedgerModal(); });
      bagAct.appendChild(btn);
    }
    bagCard.appendChild(bagAct);
    body.appendChild(bagCard);

    // 2. Workshop Forge Capacity Upgrade
    const curWs = WORKSHOP_UPGRADES[this.state.workshopLevel];
    const nextWs = WORKSHOP_UPGRADES[this.state.workshopLevel + 1];
    const wsCard = document.createElement("div");
    wsCard.className = `ws-card${nextWs && this.state.coins >= nextWs.cost ? " ready" : ""}`;
    wsCard.innerHTML = `
      <div class="ws-card-info">
        <div class="ws-card-title"><span style="color:var(--gold)">WORKSHOP FORGE CAPACITY</span><span class="ws-tag gold">Lv ${curWs.level + 1}/${WORKSHOP_UPGRADES.length} • Max ${curWs.maxForge}/Shift</span></div>
        <div class="ws-card-meta">Current: <b>${curWs.name}</b> — ${curWs.desc}</div>
        ${nextWs ? `<div class="ws-card-meta" style="color:var(--gold)">Next: <b>${nextWs.name}</b> (Max ${nextWs.maxForge} gear/shift)</div>` : `<div class="ws-card-meta" style="color:#7ef2a6">MAX QUOTA UNLOCKED!</div>`}
        <div class="ws-shop-bar"><div class="ws-shop-fill" style="width:${Math.round(((curWs.level + 1) / WORKSHOP_UPGRADES.length) * 100)}%"></div></div>
      </div>`;
    const wsAct = document.createElement("div");
    wsAct.className = "ws-card-actions";
    if (nextWs) {
      const btn = document.createElement("button");
      btn.className = "px-btn buy";
      btn.disabled = this.state.coins < nextWs.cost;
      btn.textContent = `Buy (${nextWs.cost}c)`;
      btn.addEventListener("click", () => { if (this.buyWorkshopUpgrade()) this.renderLedgerModal(); });
      wsAct.appendChild(btn);
    }
    wsCard.appendChild(wsAct);
    body.appendChild(wsCard);

    // 3. Basement Bookshelves (0..15)
    const shelves = this.state.bookshelves || 0;
    const shCard = document.createElement("div");
    shCard.className = `ws-card${shelves < BOOKSHELF_MAX && this.state.coins >= BOOKSHELF_COST ? " ready" : ""}`;
    shCard.innerHTML = `
      <div class="ws-card-info">
        <div class="ws-card-title"><span style="color:#d8a8ff">BASEMENT BOOKSHELVES</span><span class="ws-tag">${shelves}/${BOOKSHELF_MAX} Placed</span></div>
        <div class="ws-card-meta">Boosts Basement Enchanting Table up to Lv 30 Tier-III enchantments (visually added around the table!).</div>
        <div class="ws-shop-bar"><div class="ws-shop-fill" style="width:${Math.round((shelves / BOOKSHELF_MAX) * 100)}%"></div></div>
      </div>`;
    const shAct = document.createElement("div");
    shAct.className = "ws-card-actions";
    if (shelves < BOOKSHELF_MAX) {
      const btn = document.createElement("button");
      btn.className = "px-btn buy";
      btn.disabled = this.state.coins < BOOKSHELF_COST;
      btn.textContent = `+1 Shelf (${BOOKSHELF_COST}c)`;
      btn.addEventListener("click", () => { if (this.buyBookshelf()) this.renderLedgerModal(); });
      shAct.appendChild(btn);
    }
    shCard.appendChild(shAct);
    body.appendChild(shCard);

    const footerRow = document.createElement("div");
    footerRow.className = "ws-danger-row";
    footerRow.innerHTML = `<span>Orders Completed: <b style="color:var(--gold)">${this.state.totalCompletedOrders}</b> • Best Score: <b>${this.state.bestScore}</b></span>`;
    body.appendChild(footerRow);
  }

  // ==================== MINE EXPEDITION PICKER MODAL ====================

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
    const pick = this.getEquippedTool("pickaxe");
    const pMeta = getGearMeta(pick.material, "pickaxe");
    const ench = formatEnchantList(pick.enchantments);

    document.getElementById("mine-modal-sub").textContent = `Satchel Capacity: ${cap} ores`;
    document.getElementById("mine-pick-info").innerHTML =
      `Equipped: <b style="color:${pMeta.accent}">${pMeta.name}</b> (${pick.durability}/${pick.maxDurability})${ench ? ` • <span style="color:#d8a8ff">${ench}</span>` : ""}`;

    const dtBtn = document.getElementById("mine-dt-toggle");
    dtBtn.className = this.mineDoubleTime ? "px-btn forge" : "px-btn";
    dtBtn.textContent = this.mineDoubleTime ? "Hurry" : "Normal";

    const list = document.getElementById("mine-list");
    list.innerHTML = "";

    const spareBanner = this._makeSpareAdviceBanner(true);
    if (spareBanner) list.appendChild(spareBanner);

    for (const mine of MINES) {
      const matchingOrders = this.state.orders.filter((o) => mine.usefulFor.includes(o.material));
      const card = document.createElement("div");
      card.className = `ws-card${matchingOrders.length > 0 ? " ready" : ""}`;

      const tierWarn =
        mine.id === "nether" && TOOL_STATS[pick.material].harvestLevel < 3
          ? `<div class="ws-card-meta" style="color:#ff8896">⚠ ${pMeta.name} cannot mine Ancient Debris — Diamond Pickaxe needed.</div>`
          : mine.id === "deepslate" && TOOL_STATS[pick.material].harvestLevel < 2
          ? `<div class="ws-card-meta" style="color:#ff8896">⚠ ${pMeta.name} cannot mine Diamonds — Iron or Diamond Pickaxe needed.</div>`
          : "";

      card.innerHTML = `
        <div class="ws-card-info">
          <div class="ws-card-title"><span style="color:${mine.accent}">${mine.name}</span><span class="ws-tag">${mine.depthLabel}</span></div>
          <div class="ws-card-meta">${mine.subtitle}</div>
          ${tierWarn}
          <div class="ws-card-meta" style="color:${matchingOrders.length > 0 ? "#7ef2a6" : "var(--muted)"}">${
            matchingOrders.length > 0
              ? `Supplies ${matchingOrders.length} active order${matchingOrders.length === 1 ? "" : "s"}`
              : mine.dropsLabel
          }</div>
        </div>`;

      const acts = document.createElement("div");
      acts.className = "ws-card-actions";
      const goBtn = document.createElement("button");
      goBtn.className = "px-btn buy";
      goBtn.textContent = "Enter Mine →";
      goBtn.addEventListener("click", () => {
        const dtMode = this.mineDoubleTime;
        this.closeAllWorkshopModals();
        this.hub.beginMineExit(mine.id, { doubleTime: dtMode });
      });
      acts.appendChild(goBtn);
      card.appendChild(acts);
      list.appendChild(card);
    }
  }

  // ==================== FORGE QUEUE PLANNER + ANVIL REPAIR MODAL ====================

  openForgeModal(preselectOrderId = null, defaultTab = null) {
    if (this.mode !== "hub") return;
    this._clearTouchInputs();
    this.closeAllWorkshopModals();
    this.forgeModalOpen = true;
    const tired = this.getActionsLeft() <= 0;
    this.forgePickerTab = defaultTab || (tired ? "repair" : "orders");
    this.draftForgeQueue = [];

    if (preselectOrderId && !tired) {
      const ord = this.state.orders.find((o) => o.id === preselectOrderId);
      if (ord) this._tryAddDraftItem(ord.material, ord.shape, ord);
    }

    document.getElementById("forge-modal").classList.remove("hidden");
    this.renderForgeModal();
  }

  _computeSimulatedResources() {
    const inv = { ...this.state.inventory };
    const gear = this.state.gearItems.map((g) => ({ ...g }));
    for (const q of this.draftForgeQueue) {
      if (q.simCost) {
        if (q.simCost.usesGearUid) {
          const gi = gear.findIndex((x) => x.uid === q.simCost.usesGearUid);
          if (gi >= 0) gear.splice(gi, 1);
        }
        for (const [ore, amt] of Object.entries(q.simCost.oreCost)) {
          inv[ore] = Math.max(0, (inv[ore] || 0) - amt);
        }
      }
    }
    return { inv, gear };
  }

  _tryAddDraftItem(materialId, shapeId, orderObj = null) {
    if (this.draftForgeQueue.length >= this.getMaxForgeSlots()) return false;
    if (orderObj && this.draftForgeQueue.some((q) => q.orderId === orderObj.id)) return false;

    const { inv, gear } = this._computeSimulatedResources();
    const simCost = checkCraftAffordability(inv, gear, materialId, shapeId);
    if (!simCost.canCraft) return false;

    const meta = getGearMeta(materialId, shapeId);
    // If order requires an enchantment, craft into Stock unless upgrading an already-matching enchanted Diamond base!
    let directOrder = orderObj;
    if (orderObj && orderObj.requiredEnchant) {
      const fakeItem = { material: materialId, shape: shapeId, enchantments: simCost.preservedEnchants || [] };
      if (!doesGearMatchOrder(fakeItem, orderObj)) directOrder = null;
    }

    this.draftForgeQueue.push({
      ...meta,
      orderId: directOrder ? directOrder.id : null,
      client: directOrder ? directOrder.client : "Workshop Stock",
      reward: directOrder ? directOrder.reward : 0,
      simCost,
    });
    this.audio.playUISelect(true);
    return true;
  }

  _revalidateDraftQueue() {
    const inv = { ...this.state.inventory };
    const gear = this.state.gearItems.map((g) => ({ ...g }));
    const valid = [];
    for (const q of this.draftForgeQueue) {
      const paid = applyCraftCost(inv, gear, q.material, q.shape);
      if (paid) valid.push({ ...q, simCost: paid });
    }
    this.draftForgeQueue = valid;
  }

  renderForgeModal() {
    if (!this.forgeModalOpen) return;
    const maxSlots = this.getMaxForgeSlots();
    const { inv, gear } = this._computeSimulatedResources();

    document.getElementById("forge-modal-sub").textContent =
      `Coal fuels the furnace • Queue up to ${maxSlots} pieces in order`;

    const oreBar = document.getElementById("forge-ore-bar");
    oreBar.innerHTML = "";
    for (const oreId of ["coal", "iron", "gold", "diamond", "debris"]) {
      const info = ORES[oreId];
      const chip = document.createElement("span");
      chip.className = "ws-ore-chip";
      chip.appendChild(this._makeOreIconEl(oreId));
      const lbl = document.createElement("span");
      lbl.innerHTML = `<span style="color:${info.color}">${info.short}:</span> <b>${inv[oreId] || 0}</b>`;
      chip.appendChild(lbl);
      oreBar.appendChild(chip);
    }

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
      qList.innerHTML = `<span class="ws-card-meta">Tap an Order or Free Craft item below to add it to this Forge shift!</span>`;
    } else {
      this.draftForgeQueue.forEach((item, idx) => {
        const pill = document.createElement("div");
        pill.className = "ws-q-pill";
        pill.innerHTML = `<b style="color:${item.accent}">#${idx + 1} ${item.name}</b>`;
        if (idx > 0) {
          const leftBtn = document.createElement("button");
          leftBtn.textContent = "◀";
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

    document.getElementById("ftab-orders").classList.toggle("active", this.forgePickerTab === "orders");
    document.getElementById("ftab-free").classList.toggle("active", this.forgePickerTab === "free");
    document.getElementById("ftab-repair").classList.toggle("active", this.forgePickerTab === "repair");

    const isRepairTab = this.forgePickerTab === "repair";
    qBox.classList.toggle("hidden", isRepairTab);
    document.getElementById("forge-footer").classList.toggle("hidden", isRepairTab);

    const body = document.getElementById("forge-picker-body");
    body.innerHTML = "";
    const tired = this.getActionsLeft() <= 0;
    const queueFull = tired || this.draftForgeQueue.length >= maxSlots;

    if (isRepairTab) {
      this._renderAnvilRepairTab(body);
      return;
    }

    if (tired) {
      const warn = document.createElement("div");
      warn.className = "ws-advice-banner urgent";
      warn.textContent = "Time to rest! Sleep in Bed before starting another forging session (Repair & Combine is always open).";
      body.appendChild(warn);
    }

    if (this.forgePickerTab === "orders") {
      if (this.state.orders.length === 0) {
        const em = document.createElement("div");
        em.className = "ws-empty";
        em.textContent = `No active orders! Switch to "Free Craft" to forge spare Pickaxes/Tools or Stock!`;
        body.appendChild(em);
      } else {
        for (const ord of this.state.orders) {
          const alreadyQueued = this.draftForgeQueue.some((q) => q.orderId === ord.id);
          const meta = getGearMeta(ord.material, ord.shape);
          const afford = checkCraftAffordability(inv, gear, ord.material, ord.shape);
          const card = document.createElement("div");
          card.className = `ws-card${afford.canCraft && !alreadyQueued && !tired ? " ready" : ""}`;
          const lead = document.createElement("div");
          lead.className = "ws-card-lead";
          lead.appendChild(this._makeGearIconEl(ord.material, ord.shape, "standard", ord.requiredEnchant ? [{ id: "sharpness", level: 1 }] : []));
          const info = document.createElement("div");
          info.className = "ws-card-info";
          const enchNote = ord.requiredEnchant ? `<span class="ws-tag" style="color:#d8a8ff">${ord.requiredEnchant.label}</span>` : "";
          info.innerHTML = `
            <div class="ws-card-title">
              <span style="color:${meta.accent}">${meta.name}</span>
              ${enchNote}
              <span class="ws-tag gold">Base ${ord.reward}c</span>
            </div>
            <div class="ws-card-meta">${ord.client} • Cost: ${afford.costText} • Stored in Chest → Deliver via Pemaloe!</div>`;
          lead.appendChild(info);
          const acts = document.createElement("div");
          acts.className = "ws-card-actions";
          const addBtn = document.createElement("button");
          addBtn.className = "px-btn" + (afford.canCraft && !alreadyQueued && !queueFull ? " active" : "");
          addBtn.disabled = alreadyQueued || queueFull || !afford.canCraft;
          addBtn.textContent = tired ? "Need Sleep" : alreadyQueued ? "Queued ✓" : !afford.canCraft ? "Need Ores/Coal" : queueFull ? "Queue Full" : "+ Queue";
          addBtn.addEventListener("click", () => {
            if (this._tryAddDraftItem(ord.material, ord.shape, ord)) this.renderForgeModal();
          });
          acts.appendChild(addBtn);
          card.append(lead, acts);
          body.appendChild(card);
        }
      }
    } else {
      const spareBanner = this._makeSpareAdviceBanner(false);
      if (spareBanner) body.appendChild(spareBanner);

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
        const afford = checkCraftAffordability(inv, gear, this.forgeFreeMat, shp.id);
        const inStock = gear.filter((g) => g.material === this.forgeFreeMat && g.shape === shp.id && g.quality !== "broken").length;
        const recPick = shp.id === "pickaxe" && this.state.gearItems.filter((g) => g.shape === "pickaxe" && g.quality !== "broken").length === 0;
        const card = document.createElement("div");
        card.className = `ws-card${afford.canCraft && !tired ? " ready" : ""}`;
        const lead = document.createElement("div");
        lead.className = "ws-card-lead";
        lead.appendChild(this._makeGearIconEl(this.forgeFreeMat, shp.id, "standard", []));
        const info = document.createElement("div");
        info.className = "ws-card-info";
        info.innerHTML = `
          <div class="ws-card-title">
            <span style="color:${meta.accent}">${meta.name}</span>
            ${recPick ? `<span class="ws-tag gold">SPARE RECOMMENDED!</span>` : ""}
            ${inStock > 0 ? `<span class="ws-tag cyan">In Stock: ${inStock}</span>` : ""}
          </div>
          <div class="ws-card-meta">Cost: ${afford.costText}</div>`;
        lead.appendChild(info);
        const acts = document.createElement("div");
        acts.className = "ws-card-actions";
        const addBtn = document.createElement("button");
        addBtn.className = "px-btn" + (afford.canCraft && !queueFull ? " active" : "");
        addBtn.disabled = queueFull || !afford.canCraft;
        addBtn.textContent = tired ? "Need Sleep" : !afford.canCraft ? "Need Ores/Coal" : queueFull ? "Queue Full" : "+ Queue to Stock";
        addBtn.addEventListener("click", () => {
          if (this._tryAddDraftItem(this.forgeFreeMat, shp.id, null)) this.renderForgeModal();
        });
        acts.appendChild(addBtn);
        card.append(lead, acts);
        body.appendChild(card);
      }
    }

    const count = this.draftForgeQueue.length;
    const isRush = this.forgeDoubleTime || count > 4;
    const dtBtn = document.getElementById("forge-dt-toggle");
    dtBtn.className = isRush ? "px-btn forge" : "px-btn";
    dtBtn.disabled = count > 4;
    dtBtn.textContent = isRush ? "Hurry" : "Normal";

    const rushNote = document.getElementById("forge-rush-note");
    rushNote.textContent =
      count === 0
        ? "Queue at least 1 piece"
        : isRush
        ? "Hurry Pace (+35% XP)"
        : "Normal Pace";
    rushNote.classList.toggle("rush", isRush);

    const startBtn = document.getElementById("forge-start-btn");
    startBtn.disabled = tired || count === 0;
    startBtn.textContent = `START FORGING (${count}/${maxSlots})`;
  }

  _renderAnvilRepairTab(body) {
    const hdr = document.createElement("div");
    hdr.className = "ws-card-meta";
    hdr.innerHTML = `<b>ANVIL REPAIR &amp; REFORGE</b> — Current Level: <b style="color:#8cff84">Lv ${this.state.xpLevel}</b>`;
    body.appendChild(hdr);

    const all = this._getAllEnchantableItems();
    const repairable = all.filter((e) => Boolean(getAnvilOreRepairInfo(e.item)));

    if (repairable.length === 0) {
      const em = document.createElement("div");
      em.className = "ws-empty";
      em.textContent = "All intact tools & gear are at full durability with zero defects! (Salvage Broken Scrap in the Basement Grindstone.)";
      body.appendChild(em);
    } else {
      for (const entry of repairable) {
        const g = entry.item;
        const meta = getGearMeta(g.material, g.shape);
        const rInfo = getAnvilOreRepairInfo(g);
        const oreName = ORES[rInfo.oreId]?.short || rInfo.oreId;
        const hasOre = (this.state.inventory[rInfo.oreId] || 0) >= rInfo.oreQty;
        const hasXp = this.state.xpLevel >= rInfo.xpLevelCost;
        const can = hasOre && hasXp;
        const card = document.createElement("div");
        card.className = `ws-card${can ? " ready" : ""}`;
        const lead = document.createElement("div");
        lead.className = "ws-card-lead";
        lead.appendChild(this._makeGearIconEl(g.material, g.shape, g.quality || "standard", g.enchantments));
        const info = document.createElement("div");
        info.className = "ws-card-info";
        info.innerHTML = `
          <div class="ws-card-title">
            <span style="color:${meta.accent}">${meta.name}${entry.equippedSlot ? " [Equipped]" : ""}</span>
            ${this._qualityBadgeHtml(g)}
            <span class="ws-tag">${g.durability}/${g.maxDurability}d</span>
          </div>
          <div class="ws-card-meta">Cost: ${rInfo.oreQty} ${oreName} + ${rInfo.xpLevelCost} XP Lv → +${rInfo.restoreAmt} Dur${rInfo.fixesDefect ? " + Fixes Defect → Standard!" : ""}</div>`;
        lead.appendChild(info);
        const acts = document.createElement("div");
        acts.className = "ws-card-actions";
        const btn = document.createElement("button");
        btn.className = "px-btn primary";
        btn.disabled = !can;
        btn.textContent = rInfo.fixesDefect ? `Reforge & Repair` : `Repair`;
        btn.addEventListener("click", () => { if (this.anvilRepairItem(g.uid)) this.renderForgeModal(); });
        acts.appendChild(btn);
        card.append(lead, acts);
        body.appendChild(card);
      }
    }

    const cHdr = document.createElement("div");
    cHdr.className = "ws-card-meta";
    cHdr.style.marginTop = "6px";
    cHdr.innerHTML = `<b>COMBINE TWO MATCHING TOOLS (2 XP Lv)</b> — Merges Durability (+15% bonus) &amp; Upgrades Enchantments!`;
    body.appendChild(cHdr);

    let pairsFound = 0;
    const seenPairs = new Set();
    for (const pEntry of all) {
      for (const sac of this.state.gearItems) {
        if (!canCombineToolsOnAnvil(pEntry.item, sac)) continue;
        const pairKey = [pEntry.item.uid, sac.uid].sort().join("|");
        if (seenPairs.has(pairKey)) continue;
        seenPairs.add(pairKey);
        pairsFound++;
        const meta = getGearMeta(pEntry.item.material, pEntry.item.shape);
        const can = this.state.xpLevel >= 2;
        const card = document.createElement("div");
        card.className = `ws-card${can ? " ready" : ""}`;
        const lead = document.createElement("div");
        lead.className = "ws-card-lead";
        lead.appendChild(this._makeGearIconEl(pEntry.item.material, pEntry.item.shape, pEntry.item.quality || "standard", pEntry.item.enchantments));
        const info = document.createElement("div");
        info.className = "ws-card-info";
        info.innerHTML = `
          <div class="ws-card-title"><span style="color:${meta.accent}">Combine 2× ${meta.name}</span><span class="ws-tag cyan">2 XP Lv</span></div>
          <div class="ws-card-meta">${pEntry.equippedSlot ? "[Equipped] " : ""}${pEntry.item.durability}d + Stock ${sac.durability}d → Merges enchants &amp; keeps better quality!</div>`;
        lead.appendChild(info);
        const acts = document.createElement("div");
        acts.className = "ws-card-actions";
        const cBtn = document.createElement("button");
        cBtn.className = "px-btn primary";
        cBtn.disabled = !can;
        cBtn.textContent = "Combine (-2 Lv)";
        cBtn.addEventListener("click", () => { if (this.anvilCombineItems(pEntry.item.uid, sac.uid)) this.renderForgeModal(); });
        acts.appendChild(cBtn);
        card.append(lead, acts);
        body.appendChild(card);
      }
    }
    if (pairsFound === 0) {
      const em = document.createElement("div");
      em.className = "ws-empty";
      em.textContent = "No duplicate matching gear pairs in Chest to combine yet.";
      body.appendChild(em);
    }
  }

  confirmAndLaunchForgeQueue() {
    if (this.draftForgeQueue.length === 0 || this.getActionsLeft() <= 0) return;

    const paidQueue = [];
    for (const item of this.draftForgeQueue) {
      const paidCost = applyCraftCost(this.state.inventory, this.state.gearItems, item.material, item.shape);
      if (!paidCost) {
        for (const p of paidQueue) refundCraftCost(this.state.inventory, this.state.gearItems, p.paidCost);
        this.renderForgeModal();
        return;
      }
      paidQueue.push({ ...item, paidCost });
    }
    const useDT = this.forgeDoubleTime || paidQueue.length > 4;
    this.saveState();
    this.closeAllWorkshopModals();
    this.hub.beginForgeLaunch(paidQueue, { doubleTime: useDT });
  }

  // ==================== BACKYARD FARM KITCHEN & SEED MODAL ====================

  openKitchenModal() {
    if (this.mode !== "hub") return;
    this._clearTouchInputs();
    this.closeAllWorkshopModals();
    this.kitchenModalOpen = true;
    document.getElementById("kitchen-modal").classList.remove("hidden");
    this.renderKitchenModal();
  }

  renderKitchenModal() {
    if (!this.kitchenModalOpen) return;
    const sh = this.getEquippedTool("shovel");
    const ho = this.getEquippedTool("hoe");
    document.getElementById("kitchen-sub").textContent =
      `Shovel: ${TOOL_STATS[sh.material].name} (${sh.durability}/${sh.maxDurability}) • Hoe: ${TOOL_STATS[ho.material].name} (${ho.durability}/${ho.maxDurability})`;

    const body = document.getElementById("kitchen-body");
    body.innerHTML = "";

    // 1. Active Seed Selector
    const sHdr = document.createElement("div");
    sHdr.className = "ws-card-meta";
    sHdr.innerHTML = `<b>SELECT ACTIVE PLANTING SEED</b> (Tap any tilled plot in the garden to plant!)`;
    body.appendChild(sHdr);

    const seedRow = document.createElement("div");
    seedRow.className = "ws-mat-bar";
    for (const cid of CROP_LIST) {
      const def = CROPS[cid];
      const cnt = this.state.seeds[cid] || 0;
      const b = document.createElement("button");
      b.className = `px-btn${this.selectedSeed === cid ? " active" : ""}`;
      b.textContent = `${def.name} Seeds (${cnt})`;
      b.addEventListener("click", () => {
        this.selectedSeed = cid;
        this.renderKitchenModal();
      });
      seedRow.appendChild(b);
    }
    const goMkt = document.createElement("button");
    goMkt.className = "px-btn";
    goMkt.textContent = "Buy Seeds → Market";
    goMkt.addEventListener("click", () => {
      this.marketSubTab = "farm";
      this.openLedgerModal("market");
    });
    seedRow.appendChild(goMkt);
    body.appendChild(seedRow);

    // 2. Harvested Crops Bar
    const cropBar = document.createElement("div");
    cropBar.className = "ws-ore-bar";
    cropBar.style.borderRadius = "6px";
    for (const cid of CROP_LIST) {
      cropBar.innerHTML += `<span class="ws-ore-chip">${CROPS[cid].name}: <b>${this.state.crops[cid] || 0}</b></span>`;
    }
    cropBar.innerHTML += `<span class="ws-ore-chip">Coal: <b>${this.state.inventory.coal || 0}</b></span><span class="ws-ore-chip">Gold: <b>${this.state.inventory.gold || 0}</b></span>`;
    body.appendChild(cropBar);

    // 3. Cookable Shift Food Buffs
    const fHdr = document.createElement("div");
    fHdr.className = "ws-card-meta";
    fHdr.innerHTML = `<b>COOK &amp; EAT SHIFT FOOD BUFFS</b> (Active Buff: <b style="color:var(--gold)">${
      Object.values(FOODS).find((f) => f.buffId === this.state.activeBuff)?.name || "None"
    }</b>)`;
    body.appendChild(fHdr);

    for (const fid of FOOD_LIST) {
      const f = FOODS[fid];
      const owned = this.state.foods[fid] || 0;
      let canCook = true;
      for (const [c, amt] of Object.entries(f.recipe.crops || {})) if ((this.state.crops[c] || 0) < amt) canCook = false;
      for (const [o, amt] of Object.entries(f.recipe.ores || {})) if ((this.state.inventory[o] || 0) < amt) canCook = false;

      const card = document.createElement("div");
      card.className = `ws-card${canCook || owned > 0 ? " ready" : ""}`;
      card.innerHTML = `
        <div class="ws-card-info">
          <div class="ws-card-title"><span style="color:var(--gold)">${f.name}</span><span class="ws-tag">Owned: ${owned}</span><span class="ws-tag cyan">Sell ${f.sellCoins}c</span></div>
          <div class="ws-card-meta">Recipe: ${f.recipeText} • <b>${f.buffLabel}</b></div>
        </div>`;
      const acts = document.createElement("div");
      acts.className = "ws-card-actions";
      const cookBtn = document.createElement("button");
      cookBtn.className = "px-btn forge sm";
      cookBtn.disabled = !canCook;
      cookBtn.textContent = "Cook";
      cookBtn.addEventListener("click", () => { if (this.cookFood(fid)) this.renderKitchenModal(); });
      const eatBtn = document.createElement("button");
      eatBtn.className = "px-btn buy sm";
      eatBtn.disabled = owned <= 0;
      eatBtn.textContent = this.state.activeBuff === f.buffId ? "Active ✓" : "Eat Meal";
      eatBtn.addEventListener("click", () => { if (this.eatFoodBuff(fid)) this.renderKitchenModal(); });
      acts.append(cookBtn, eatBtn);
      card.appendChild(acts);
      body.appendChild(card);
    }
  }

  // ==================== BASEMENT ENCHANTING ROOM MODAL (0 DAY COST!) ====================

  openEnchantModal(tab = "table") {
    if (this.mode !== "hub") return;
    this._clearTouchInputs();
    this.closeAllWorkshopModals();
    this.enchantModalOpen = true;
    this.enchantTab = tab;
    const all = this._getAllEnchantableItems();
    if (!all.some((e) => e.item.uid === this.selectedEnchantUid)) {
      this.selectedEnchantUid = all[0]?.item.uid || null;
    }
    if (!this.state.books.some((b) => b.uid === this.selectedBookUid)) {
      this.selectedBookUid = this.state.books[0]?.uid || null;
    }
    document.getElementById("enchant-modal").classList.remove("hidden");
    this.renderEnchantModal();
  }

  renderEnchantModal() {
    if (!this.enchantModalOpen) return;
    document.getElementById("enchant-sub").textContent =
      `Lv ${this.state.xpLevel} • Lapis: ${this.state.inventory.lapis || 0} • Bookshelves: ${this.state.bookshelves}/${BOOKSHELF_MAX}`;
    document.getElementById("etab-books-cnt").textContent = String(this.state.books.length);
    document.getElementById("etab-table").classList.toggle("active", this.enchantTab === "table");
    document.getElementById("etab-books").classList.toggle("active", this.enchantTab === "books");
    document.getElementById("etab-grindstone").classList.toggle("active", this.enchantTab === "grindstone");

    const body = document.getElementById("enchant-body");
    body.innerHTML = "";

    // Point 13: Show XP Level only (no XP bar outside Mining!) + Quick Buy Bookshelf
    const topCard = document.createElement("div");
    topCard.className = "ws-card";
    topCard.innerHTML = `
      <div class="ws-card-info">
        <div class="ws-card-title">
          <span style="color:#8cff84">LEVEL ${this.state.xpLevel}</span>
          <span class="ws-tag cyan">Lapis: ${this.state.inventory.lapis || 0}</span>
          <span class="ws-tag violet">Bookshelves: ${this.state.bookshelves}/${BOOKSHELF_MAX}</span>
        </div>
        <div class="ws-card-meta">More Bookshelves unlock stronger Table enchantments downstairs.</div>
      </div>`;
    if (this.state.bookshelves < BOOKSHELF_MAX) {
      const acts = document.createElement("div");
      acts.className = "ws-card-actions";
      const shBtn = document.createElement("button");
      shBtn.className = "px-btn buy";
      shBtn.disabled = this.state.coins < BOOKSHELF_COST;
      shBtn.textContent = `+1 Bookshelf (${BOOKSHELF_COST}c)`;
      shBtn.addEventListener("click", () => { if (this.buyBookshelf()) this.renderEnchantModal(); });
      acts.appendChild(shBtn);
      topCard.appendChild(acts);
    }
    body.appendChild(topCard);

    const allGear = this._getAllEnchantableItems();

    if (this.enchantTab === "grindstone") {
      this._renderGrindstoneTab(body, allGear);
      return;
    }

    if (this.enchantTab === "table") {
      const unenchanted = allGear.filter((e) => (e.item.enchantments?.length || 0) === 0);
      if (unenchanted.length === 0) {
        const em = document.createElement("div");
        em.className = "ws-empty";
        em.textContent = "No unenchanted Iron/Gold/Diamond/Netherite gear! Forge or buy a tool/weapon, or apply Enchanted Books in the second tab.";
        body.appendChild(em);
        return;
      }
      if (!unenchanted.some((e) => e.item.uid === this.selectedEnchantUid)) {
        this.selectedEnchantUid = unenchanted[0].item.uid;
      }

      const pickHdr = document.createElement("div");
      pickHdr.className = "ws-card-meta";
      pickHdr.innerHTML = `<b>1. SELECT UNENCHANTED GEAR TO PLACE ON THE TABLE</b>`;
      body.appendChild(pickHdr);

      const gearBar = document.createElement("div");
      gearBar.className = "ws-mat-bar";
      for (const entry of unenchanted) {
        const meta = getGearMeta(entry.item.material, entry.item.shape);
        const btn = document.createElement("button");
        btn.className = `px-btn${entry.item.uid === this.selectedEnchantUid ? " active" : ""}`;
        btn.style.color = meta.accent;
        btn.textContent = `${meta.name}${entry.equippedSlot ? " [Equipped]" : ""}`;
        btn.addEventListener("click", () => {
          this.selectedEnchantUid = entry.item.uid;
          this.renderEnchantModal();
        });
        gearBar.appendChild(btn);
      }
      body.appendChild(gearBar);

      const target = unenchanted.find((e) => e.item.uid === this.selectedEnchantUid)?.item;
      if (!target) return;

      const offerHdr = document.createElement("div");
      offerHdr.className = "ws-card-meta";
      offerHdr.innerHTML = `<b>2. CHOOSE ENCHANTMENT SLOT</b> (Classic MC 3-Slot Preview • More Bookshelves = Higher Tier!)`;
      body.appendChild(offerHdr);

      const offers = getEnchantTableOffers(this.state.enchantSeed, target.shape, this.state.bookshelves);
      for (const off of offers) {
        const hasLv = this.state.xpLevel >= off.minLevel;
        const hasLapis = (this.state.inventory.lapis || 0) >= off.lapisCost;
        const can = hasLv && hasLapis;
        const card = document.createElement("div");
        card.className = `ws-card${can ? " ready" : ""}`;
        card.innerHTML = `
          <div class="ws-card-info">
            <div class="ws-card-title">
              <span style="color:#d8a8ff">Slot ${off.slot + 1}: ${off.clue}</span>
              <span class="ws-tag ${hasLv ? "green" : "red"}">Req Lv ${off.minLevel}</span>
              <span class="ws-tag ${hasLapis ? "cyan" : "red"}">${off.lapisCost} Lapis + ${off.levelCost} Lv</span>
            </div>
            <div class="ws-card-meta">${off.slot === 2 ? "Highest tier + high chance of bonus 2nd enchantment!" : off.slot === 1 ? "Mid-tier enchantment roll." : "Basic entry-level enchantment."}</div>
          </div>`;
        const acts = document.createElement("div");
        acts.className = "ws-card-actions";
        const encBtn = document.createElement("button");
        encBtn.className = "px-btn enchant";
        encBtn.disabled = !can;
        encBtn.textContent = "Enchant";
        encBtn.addEventListener("click", () => {
          if (this.performTableEnchant(target.uid, off.slot)) this.renderEnchantModal();
        });
        acts.appendChild(encBtn);
        card.appendChild(acts);
        body.appendChild(card);
      }
      return;
    }

    // Tab 2: Apply Market Enchanted Books directly to any compatible gear!
    if (this.state.books.length === 0) {
      const em = document.createElement("div");
      em.className = "ws-empty";
      em.textContent = "You don't own any Enchanted Books yet! Buy daily rotating Enchanted Books in the Market.";
      body.appendChild(em);
      return;
    }

    if (!this.state.books.some((b) => b.uid === this.selectedBookUid)) {
      this.selectedBookUid = this.state.books[0].uid;
    }

    const bkHdr = document.createElement("div");
    bkHdr.className = "ws-card-meta";
    bkHdr.innerHTML = `<b>1. SELECT OWNED ENCHANTED BOOK</b>`;
    body.appendChild(bkHdr);

    const bkBar = document.createElement("div");
    bkBar.className = "ws-mat-bar";
    for (const bk of this.state.books) {
      const btn = document.createElement("button");
      btn.className = `px-btn${bk.uid === this.selectedBookUid ? " active" : ""}`;
      btn.style.color = "#d8a8ff";
      btn.textContent = `${ENCHANTMENTS[bk.id]?.name || bk.id} ${romanNum(bk.level)} (${bk.applyXpCost} Lv)`;
      btn.addEventListener("click", () => {
        this.selectedBookUid = bk.uid;
        this.renderEnchantModal();
      });
      bkBar.appendChild(btn);
    }
    body.appendChild(bkBar);

    const selBook = this.state.books.find((b) => b.uid === this.selectedBookUid);
    if (!selBook) return;
    const def = ENCHANTMENTS[selBook.id];

    const compatGear = allGear.filter((e) => def && def.shapes.includes(e.item.shape));
    if (compatGear.length === 0) {
      const em = document.createElement("div");
      em.className = "ws-empty";
      em.textContent = `No compatible gear for ${def?.name || selBook.id} (fits: ${def?.shapes.join(", ")}).`;
      body.appendChild(em);
      return;
    }

    const gHdr = document.createElement("div");
    gHdr.className = "ws-card-meta";
    gHdr.innerHTML = `<b>2. APPLY TO COMPATIBLE GEAR</b> (Requires ${selBook.applyXpCost} XP Levels)`;
    body.appendChild(gHdr);

    for (const entry of compatGear) {
      const g = entry.item;
      const meta = getGearMeta(g.material, g.shape);
      const ench = formatEnchantList(g.enchantments);
      const can = this.state.xpLevel >= selBook.applyXpCost;
      const card = document.createElement("div");
      card.className = `ws-card${can ? " ready" : ""}`;
      const lead = document.createElement("div");
      lead.className = "ws-card-lead";
      lead.appendChild(this._makeGearIconEl(g.material, g.shape, g.quality || "standard", g.enchantments));
      const info = document.createElement("div");
      info.className = "ws-card-info";
      info.innerHTML = `
        <div class="ws-card-title">
          <span style="color:${meta.accent}">${meta.name}${entry.equippedSlot ? " [Equipped]" : ""}</span>
          ${this._qualityBadgeHtml(g)}
          ${ench ? `<span class="ws-tag" style="color:#d8a8ff">${ench}</span>` : ""}
        </div>
        <div class="ws-card-meta">${def.desc}</div>`;
      lead.appendChild(info);
      const acts = document.createElement("div");
      acts.className = "ws-card-actions";
      const apBtn = document.createElement("button");
      apBtn.className = "px-btn enchant";
      apBtn.disabled = !can;
      apBtn.textContent = `Apply (-${selBook.applyXpCost} Lv)`;
      apBtn.addEventListener("click", () => {
        if (this.applyBookToGear(selBook.uid, g.uid)) this.renderEnchantModal();
      });
      acts.appendChild(apBtn);
      card.append(lead, acts);
      body.appendChild(card);
    }
  }

  _renderGrindstoneTab(body, allGear) {
    const brokenList = this.state.gearItems.filter((g) => g.quality === "broken");
    const sHdr = document.createElement("div");
    sHdr.className = "ws-card-meta";
    sHdr.innerHTML = `<b>SALVAGE BROKEN SCRAP (${brokenList.length})</b> — Recover 1 raw ore + MC XP from broken gear!`;
    body.appendChild(sHdr);

    if (brokenList.length === 0) {
      const em = document.createElement("div");
      em.className = "ws-empty";
      em.textContent = "No Broken Scrap in Chest — nice forging!";
      body.appendChild(em);
    } else {
      for (const b of brokenList) {
        const meta = getGearMeta(b.material, b.shape);
        const salv = getGrindstoneSalvage(b);
        const oreLabel = ORES[salv.oreId]?.short || salv.oreId;
        const card = document.createElement("div");
        card.className = "ws-card ready";
        const lead = document.createElement("div");
        lead.className = "ws-card-lead";
        lead.appendChild(this._makeGearIconEl(b.material, b.shape, "broken", []));
        const info = document.createElement("div");
        info.className = "ws-card-info";
        info.innerHTML = `
          <div class="ws-card-title"><span style="color:${meta.accent}">${meta.name}</span><span class="ws-tag red">✗ BROKEN SCRAP</span></div>
          <div class="ws-card-meta">Salvage recovers: <b style="color:var(--gold)">+${salv.oreQty} ${oreLabel}</b> &amp; <b style="color:#8cff84">+${salv.xp} XP</b></div>`;
        lead.appendChild(info);
        const acts = document.createElement("div");
        acts.className = "ws-card-actions";
        const sBtn = document.createElement("button");
        sBtn.className = "px-btn forge";
        sBtn.textContent = `Salvage (+1 ${oreLabel})`;
        sBtn.addEventListener("click", () => { if (this.grindstoneSalvageBroken(b.uid)) this.renderEnchantModal(); });
        acts.appendChild(sBtn);
        card.append(lead, acts);
        body.appendChild(card);
      }
    }

    const enchanted = allGear.filter((e) => (e.item.enchantments?.length || 0) > 0);
    const dHdr = document.createElement("div");
    dHdr.className = "ws-card-meta";
    dHdr.style.marginTop = "6px";
    dHdr.innerHTML = `<b>DISENCHANT GEAR FOR MC XP (${enchanted.length})</b> — Strips enchantments so you can re-roll at the Table!`;
    body.appendChild(dHdr);

    if (enchanted.length === 0) {
      const em = document.createElement("div");
      em.className = "ws-empty";
      em.textContent = "No enchanted gear currently owned.";
      body.appendChild(em);
    } else {
      for (const entry of enchanted) {
        const g = entry.item;
        const meta = getGearMeta(g.material, g.shape);
        const xpGain = getGrindstoneDisenchantXp(g);
        const ench = formatEnchantList(g.enchantments);
        const card = document.createElement("div");
        card.className = "ws-card";
        const lead = document.createElement("div");
        lead.className = "ws-card-lead";
        lead.appendChild(this._makeGearIconEl(g.material, g.shape, g.quality || "standard", g.enchantments));
        const info = document.createElement("div");
        info.className = "ws-card-info";
        info.innerHTML = `
          <div class="ws-card-title"><span style="color:${meta.accent}">${meta.name}${entry.equippedSlot ? " [Equipped]" : ""}</span><span class="ws-tag" style="color:#d8a8ff">${ench}</span></div>
          <div class="ws-card-meta">Removes all enchantments and awards <b style="color:#8cff84">+${xpGain} MC XP</b>!</div>`;
        lead.appendChild(info);
        const acts = document.createElement("div");
        acts.className = "ws-card-actions";
        const gBtn = document.createElement("button");
        gBtn.className = "px-btn enchant";
        gBtn.textContent = `Disenchant (+${xpGain} XP)`;
        gBtn.addEventListener("click", () => { if (this.grindstoneDisenchant(g.uid)) this.renderEnchantModal(); });
        acts.appendChild(gBtn);
        card.append(lead, acts);
        body.appendChild(card);
      }
    }
  }

  // ==================== HUD, SETTINGS GEAR, SIDEBAR, PAUSE & RESULTS UI ====================

  updateToolbarUI() {
    const compact = this.isCompactPortrait();

    const gearBtn = document.getElementById("btn-settings");
    if (gearBtn) gearBtn.classList.toggle("hidden", this.mode === "splash");

    const resumeBtn = document.getElementById("pause-resume");
    if (resumeBtn) resumeBtn.textContent = compact ? "Resume" : "Resume (ESC)";

    this.renderOrderSidebar();
    if (this.settingsOpen) this.renderSettingsModal();
  }

  updatePauseUI(paused) {
    if (paused) this._clearTouchInputs();
    const el = document.getElementById("pause-overlay");
    el.classList.toggle("hidden", !paused);
    const title = document.getElementById("pause-title");
    if (title) title.textContent = this.mode === "mining" ? "MINING PAUSED" : "FORGE PAUSED";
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
      hubBtn.textContent = slotsLeft <= 0 ? "Back to Workshop (Rest)" : "Back to Workshop";
    }

    document.getElementById("res-xp").textContent = `Lv ${this.state.xpLevel} (+${summary.xpGained || 0})`;

    if (isMining) {
      titleEl.textContent = summary.endedByFullBag
        ? "SATCHEL FULL!"
        : `${summary.doubleTime ? "HURRY • " : ""}${summary.mineName.toUpperCase()}`;
      statLabelEl.textContent = "Satchel";
      document.getElementById("res-swords").textContent = `${summary.bagCount} / ${summary.bagCapacity}`;
      const quip = summary.endedByFullBag
        ? "Packed to the brim! Returned home with every slot filled."
        : summary.rank === "S"
        ? "Clean expedition! Every ore is stored safely in your chest."
        : summary.rank === "A"
        ? "Solid mining haul! Head back to the forge or cellar."
        : "Back from the tunnels! Watch the dark corners and keep a spare pickaxe.";
      document.getElementById("res-quip").textContent = quip;

      for (const oreId of ["debris", "diamond", "lapis", "gold", "iron", "quartz", "coal"]) {
        const cnt = summary.bag[oreId] || 0;
        if (cnt <= 0) continue;
        const row = document.createElement("div");
        row.className = "res-detail-row ok";
        const left = document.createElement("span");
        left.style.display = "inline-flex";
        left.style.alignItems = "center";
        left.style.gap = "6px";
        left.appendChild(this._makeOreIconEl(oreId));
        const nm = document.createElement("span");
        nm.style.color = ORES[oreId].color;
        nm.textContent = ORES[oreId].name;
        left.appendChild(nm);
        const right = document.createElement("b");
        right.textContent = `+${cnt}`;
        row.append(left, right);
        detailsEl.appendChild(row);
      }
      if (detailsEl.children.length === 0) {
        const row = document.createElement("div");
        row.className = "res-detail-row warn";
        row.textContent = "No ores gathered this outing.";
        detailsEl.appendChild(row);
      }
      if (summary.pickaxeBroke) {
        const row = document.createElement("div");
        row.className = "res-detail-row fail";
        row.textContent = "Your Pickaxe broke! Equip or craft a replacement.";
        detailsEl.appendChild(row);
      }
      if (summary.blockedByTierCount > 0) {
        const row = document.createElement("div");
        row.className = "res-detail-row warn";
        row.textContent = `${summary.blockedByTierCount} ore vein(s) needed a higher-tier Pickaxe!`;
        detailsEl.appendChild(row);
      }
    } else {
      titleEl.textContent = summary.isRush ? "HURRY FORGE COMPLETE" : "FORGE COMPLETE";
      statLabelEl.textContent = "Forged";
      document.getElementById("res-swords").textContent = `${summary.forgedCount} / ${summary.targetCount}`;
      const quip =
        summary.brokenCount === summary.targetCount
          ? "Shattered on the anvil — salvage scrap at the Basement Grindstone."
          : summary.rank === "S"
          ? "Masterwork craft! Deliver via the Order Sidebar or Commission Board."
          : "Stored in your Chest! Ready to deliver or sell at the Market.";
      document.getElementById("res-quip").textContent = quip;

      for (const out of summary.itemOutcomes || []) {
        const q = out.quality || "standard";
        const row = document.createElement("div");
        row.className = `res-detail-row ${q === "broken" ? "fail" : q === "defective" ? "warn" : "ok"}`;
        const leftWrap = document.createElement("span");
        leftWrap.style.display = "inline-flex";
        leftWrap.style.alignItems = "center";
        leftWrap.style.gap = "6px";
        leftWrap.appendChild(this._makeGearIconEl(out.material, out.shape, q, out.paidCost?.preservedEnchants || [], true));
        const nameSpan = document.createElement("span");
        nameSpan.style.color = out.accent;
        nameSpan.textContent = out.name;
        leftWrap.appendChild(nameSpan);

        const rightB = document.createElement("b");
        if (q === "broken") rightB.textContent = `✗ BROKEN`;
        else if (q === "defective") rightB.textContent = `⚠ DEFECT -${Math.round((out.defectPenalty || 0.25) * 100)}%`;
        else if (q === "masterwork") rightB.textContent = `★ MASTER`;
        else rightB.textContent = `✓ DONE`;

        row.append(leftWrap, rightB);
        detailsEl.appendChild(row);
      }
    }

    document.getElementById("res-score").textContent = summary.score;
    document.getElementById("res-acc").textContent = `${summary.accuracy}%`;
    document.getElementById("res-breakdown").textContent =
      `PERFECT ${summary.counts.perfect}  •  EARLY ${summary.counts.early}  •  LATE ${summary.counts.late}  •  MISS ${summary.counts.miss}  •  MAX COMBO ${summary.maxCombo}x`;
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
      this._setTextCached("slotsTxt", m.slotsPill, tired ? "REST" : `${slotsLeft}/${ACTIONS_PER_DAY}`);
      this._setClassCached("slotsCls", m.slotsPill, `mob-badge ${tired ? "coat-on" : "gold"}`);
      this._setTextCached("coinsTxt", m.coinsPill, `${this.state.coins}c`);
      this._setTextCached("xpTxt", m.xpPill, `Lv ${this.state.xpLevel}`);
      this._setTextCached("goalTxt", m.goalText, this.hub.getGoalSummary());

      const diag = this.hub.bubbleTimer > 0 && this.hub.bubbleText
        ? this.hub.bubbleText
        : "Tap anywhere on the screen or use the controls below.";
      this._setTextCached("diagTxt", m.dialogueBox, diag);

      m.rmWorkshop.classList.toggle("active", this.hub.room === "workshop");
      m.rmFarm.classList.toggle("active", this.hub.room === "farm");
      m.rmBasement.classList.toggle("active", this.hub.room === "basement");
      m.stationsGrid.classList.toggle("hidden", this.hub.room !== "workshop");

      const actMeta = this.hub.getPrimaryActionMeta();
      this._setTextCached("actSub", m.actSub, actMeta.sub);
      this._setTextCached("actMain", m.actMain, actMeta.main);
      const actPressed = m.actBtn.classList.contains("pressed") ? " pressed" : "";
      this._setClassCached("actCls", m.actBtn, `mob-btn mob-act${actMeta.tone ? ` ${actMeta.tone}` : ""}${actPressed}`);
      this._setTextCached("ledgerBtnTxt", m.ledgerBtn, `Orders (${this.state.orders.length}/8) • Market`);

      if (this.hub.room === "workshop") {
        const activeSt = this.hub.getActiveStation();
        const activeId = this.hub.state === "sleeping" ? "bed" : (activeSt ? activeSt.id : null);
        for (const [id, btn] of Object.entries(m.stations)) {
          if (!btn) continue;
          const locked =
            (id === "door" && (tired || !this.wearingCoat)) ||
            (id === "bed" && this.wearingCoat);
          const cls = `mob-station-btn${activeId === id ? " active" : ""}${locked ? " locked" : ""}`;
          this._setClassCached(`st_${id}`, btn, cls);
        }
      }
      return;
    }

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
      if (m.holdBarTarget && state.holdTargetPct) {
        const tPct = `${Math.round(state.holdTargetPct * 100)}%`;
        if (this._mobCache.holdTgt !== tPct) {
          this._mobCache.holdTgt = tPct;
          m.holdBarTarget.style.left = tPct;
        }
      }
    }

    this._setTextCached("padMain", m.padMain, state.padMain);
    this._setTextCached("padSub", m.padSub, state.padSub);

    const isMining = this.mode === "mining";
    m.hitBtn.classList.toggle("mode-mining", isMining);
    m.hitBtn.classList.toggle("holding", state.holding);
  }

  _stepAudioOffset(delta) {
    const next = Math.max(-120, Math.min(120, this.settings.offsetMs + delta));
    this.settings.offsetMs = next;
    this.audio.offsetMs = next;
    this.saveSettings();
    this.renderSettingsModal();
    if (this.audio.ctx) this.audio.playUISelect(delta > 0);
  }

  _handlePrimaryDown(pointerId, pointerType = "mouse") {
    this.audio.ensureContext();
    if (this.mode === "mining") {
      if (this.mining.paused || this.mining.resultShown || this.mining.bagFullClosing) return;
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

    document.getElementById("btn-enter-workshop").addEventListener("click", () => this.enterWorkshopFromSplash());

    // Floating Gear Settings Button & Modal
    document.getElementById("btn-settings").addEventListener("click", () => {
      this.audio.ensureContext();
      this.audio.playUISelect(true);
      this.openSettingsModal();
    });
    document.getElementById("settings-close").addEventListener("click", () => this.closeSettingsModal());
    document.getElementById("set-bgm-vol").addEventListener("input", (e) => {
      const v = Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0));
      this.settings.bgmVol = v;
      this.audio.setBgmVolume(v / 100);
      this.saveSettings();
      document.getElementById("set-bgm-val").textContent = `${v}%`;
    });
    document.getElementById("set-sfx-vol").addEventListener("input", (e) => {
      const v = Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0));
      this.settings.sfxVol = v;
      this.audio.setSfxVolume(v / 100);
      this.saveSettings();
      document.getElementById("set-sfx-val").textContent = `${v}%`;
    });
    document.getElementById("set-offset-slider").addEventListener("input", (e) => {
      this.settings.offsetMs = parseInt(e.target.value, 10) || 0;
      this.audio.offsetMs = this.settings.offsetMs;
      this.saveSettings();
      this.renderSettingsModal();
    });
    document.getElementById("set-offset-minus").addEventListener("click", () => this._stepAudioOffset(-5));
    document.getElementById("set-offset-plus").addEventListener("click", () => this._stepAudioOffset(5));
    document.getElementById("set-open-sprites").addEventListener("click", () => {
      this.closeSettingsModal();
      if (this.ready) this.openSpriteViewer();
    });
    document.getElementById("set-open-help").addEventListener("click", () => {
      this.closeSettingsModal();
      document.getElementById("help-modal").classList.remove("hidden");
    });
    document.getElementById("set-return-hub").addEventListener("click", () => {
      this._settingsPausedStage = false;
      this.closeSettingsModal();
      this.returnToHub(null, true);
    });
    document.getElementById("set-reset-save").addEventListener("click", () => {
      if (!this.resetConfirmArmed) {
        this.resetConfirmArmed = true;
        this.renderSettingsModal();
      } else {
        this._settingsPausedStage = false;
        this.resetSaveState();
      }
    });

    // Translucent Collapsible Order Tracker Sidebar
    document.getElementById("order-sidebar-toggle").addEventListener("click", () => {
      this.settings.orderSidebarOpen = this.settings.orderSidebarOpen === false;
      this.saveSettings();
      if (this.audio.ctx) this.audio.playUISelect(this.settings.orderSidebarOpen);
      this.renderOrderSidebar();
    });
    document.getElementById("os-deliver-all").addEventListener("click", () => {
      this.deliverAllReadyOrders();
    });

    document.getElementById("help-close").addEventListener("click", () => {
      document.getElementById("help-modal").classList.add("hidden");
    });

    // Ledger Modal Tabs
    document.getElementById("ledger-close").addEventListener("click", () => this.closeAllWorkshopModals());
    document.getElementById("tab-orders").addEventListener("click", () => { this.ledgerTab = "orders"; this.renderLedgerModal(); });
    document.getElementById("tab-chest").addEventListener("click", () => { this.ledgerTab = "chest"; this.renderLedgerModal(); });
    document.getElementById("tab-market").addEventListener("click", () => { this.ledgerTab = "market"; this.renderLedgerModal(); });
    document.getElementById("tab-shop").addEventListener("click", () => { this.ledgerTab = "shop"; this.resetConfirmArmed = false; this.renderLedgerModal(); });

    // Mine Modal & Normal/Hurry Pace Toggle
    document.getElementById("mine-close").addEventListener("click", () => this.closeAllWorkshopModals());
    document.getElementById("mine-dt-toggle").addEventListener("click", () => {
      this.mineDoubleTime = !this.mineDoubleTime;
      this.audio.playUISelect(this.mineDoubleTime);
      this.renderMineModal();
    });

    // Forge Queue Modal & Anvil Repair Tab + Normal/Hurry Pace Toggle
    document.getElementById("forge-close").addEventListener("click", () => this.closeAllWorkshopModals());
    document.getElementById("ftab-orders").addEventListener("click", () => { this.forgePickerTab = "orders"; this.renderForgeModal(); });
    document.getElementById("ftab-free").addEventListener("click", () => { this.forgePickerTab = "free"; this.renderForgeModal(); });
    document.getElementById("ftab-repair").addEventListener("click", () => { this.forgePickerTab = "repair"; this.renderForgeModal(); });
    document.getElementById("forge-dt-toggle").addEventListener("click", () => {
      if (this.draftForgeQueue.length > 4) return;
      this.forgeDoubleTime = !this.forgeDoubleTime;
      this.audio.playUISelect(this.forgeDoubleTime);
      this.renderForgeModal();
    });
    document.getElementById("forge-start-btn").addEventListener("click", () => this.confirmAndLaunchForgeQueue());

    // Outdoor Furnace Kitchen & Basement Enchanting/Grindstone Modals
    document.getElementById("kitchen-close").addEventListener("click", () => this.closeAllWorkshopModals());
    document.getElementById("enchant-close").addEventListener("click", () => this.closeAllWorkshopModals());
    document.getElementById("etab-table").addEventListener("click", () => { this.enchantTab = "table"; this.renderEnchantModal(); });
    document.getElementById("etab-books").addEventListener("click", () => { this.enchantTab = "books"; this.renderEnchantModal(); });
    document.getElementById("etab-grindstone").addEventListener("click", () => { this.enchantTab = "grindstone"; this.renderEnchantModal(); });

    // Pause & Results Controls
    document.getElementById("pause-resume").addEventListener("click", () => {
      this.audio.ensureContext();
      if (this.mode === "mining") this.mining.togglePause();
      else if (this.mode === "forge") this.forge.togglePause();
    });
    document.getElementById("pause-settings").addEventListener("click", () => {
      this.openSettingsModal();
    });
    document.getElementById("pause-restart").addEventListener("click", () => {
      this.audio.ensureContext();
      this.updatePauseUI(false);
      if (this.mode === "mining") this.mining.enter(this.mining.mineId, { doubleTime: this.mining.doubleTime });
      else if (this.mode === "forge") this.forge.enter(this.forge.queue, { doubleTime: this.forge.forceDoubleTime });
    });
    document.getElementById("pause-hub").addEventListener("click", () => this.returnToHub(null, true));

    document.getElementById("res-hub").addEventListener("click", () => {
      this.audio.ensureContext();
      this.audio.playUISelect(true);
      if (this.mode === "mining") this.returnToHub(this.mining.finalSummary, false);
      else if (this.mode === "forge") this.returnToHub(this.forge.finalSummary, false);
    });

    // ==================== MOBILE HANDHELD TOUCH DECK ====================
    const m = this._mobEls;
    if (m.deck) m.deck.addEventListener("contextmenu", (e) => e.preventDefault());

    if (m.rmWorkshop) m.rmWorkshop.addEventListener("pointerdown", (e) => { e.preventDefault(); this.hub.switchRoom("workshop"); });
    if (m.rmFarm) m.rmFarm.addEventListener("pointerdown", (e) => { e.preventDefault(); this.hub.switchRoom("farm"); });
    if (m.rmBasement) m.rmBasement.addEventListener("pointerdown", (e) => { e.preventDefault(); this.hub.switchRoom("basement"); });

    const bindHoldWalk = (btn, keyCode, pointerSet) => {
      if (!btn) return;
      const onDown = (e) => {
        e.preventDefault();
        if (this.mode !== "hub" || this.hasOpenModal()) return;
        this.audio.ensureContext();
        if (this.hub.state === "sleeping") { this.hub.triggerPrimaryAction(); return; }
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
        if (this.hub.state === "idle" || this.hub.state === "quirk") this.hub.triggerQuirk();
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

    // ==================== KEYBOARD & CANVAS POINTER/TOUCH ====================
    window.addEventListener("keydown", (e) => {
      if (["Space", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
      if (this.viewer.open) {
        if (e.code === "Escape" || e.code === "KeyV") this.viewer.hide();
        else if (e.code === "ArrowLeft") this.viewer.step(-1);
        else if (e.code === "ArrowRight") this.viewer.step(1);
        return;
      }
      if (this.settingsOpen) {
        if (e.code === "Escape") this.closeSettingsModal();
        return;
      }
      const helpModal = document.getElementById("help-modal");
      if (!helpModal.classList.contains("hidden")) {
        if (e.code === "Escape") helpModal.classList.add("hidden");
        return;
      }
      if (this.ledgerOpen || this.mineModalOpen || this.forgeModalOpen || this.kitchenModalOpen || this.enchantModalOpen) {
        if (e.code === "Escape" || (e.code === "KeyO" && this.ledgerOpen)) this.closeAllWorkshopModals();
        return;
      }
      if (this.mode === "splash") {
        if (this.ready && (e.code === "Space" || e.code === "Enter")) this.enterWorkshopFromSplash();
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
        this._handlePrimaryDown(e.pointerId, e.pointerType);
      }
    });

    this.canvas.addEventListener("pointermove", (e) => {
      if (this.mode !== "hub" || e.pointerId !== this.hubDragPointerId) return;
      const { x } = toWorldCoords(e);
      if (!this.hubDragActive && Math.abs(x - this.hubDragStartX) >= 10) this.hubDragActive = true;
      if (this.hubDragActive) this.hub.handlePointerDrag(x);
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
      if (this.mode === "mining" && !this.mining.paused && !this.mining.resultShown && !this.mining.bagFullClosing) {
        this.mining.togglePause();
      } else if (this.mode === "forge" && !this.forge.paused && !this.forge.resultShown) {
        this.forge.togglePause();
      }
    });
  }

  _loop(now) {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.viewer.open) this.viewer.update(dt);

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

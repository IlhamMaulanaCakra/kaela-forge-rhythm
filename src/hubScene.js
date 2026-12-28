/**
 * Pure 16-Bit V3 Retro 3-Room Interactive Home & Workshop Hub (Native 320x180 viewport + 1280x720 HD UI!)
 *   1. Wider Scrollable Main Workshop (480x180, smooth camera pan):
 *      Bed -> Chest -> Capstock -> Front Door (Mines & Courier Handoff) -> Commission Board & Pemaloe ->
 *      Ga-chan & Trophy Rack -> Smithing Bay (Furnace -> Anvil -> Water Barrel) -> Basement Stairs -> Door to Farm!
 *   2. Front-Yard Farm (320x180, House + Roofed Furnace + Shed/Chest on RIGHT, 6 Plots stretching LEFT!).
 *   3. Underground Enchanting Basement (320x180, Descending Staircase on LEFT, Grindstone, Enchanting Table, Book Pedestal!).
 */
import { ParticleSystem } from "./particles.js";
import { BEAT_SEC } from "./beatmap.js";
import {
  ACTIONS_PER_DAY,
  BOOKSHELF_MAX,
  CROPS,
  FOODS,
  doesGearMatchOrder,
  getDayPhaseMeta,
  getGearMeta,
  getReputationInfo,
  getSpareToolAdvice,
} from "./gameData.js";

const WORKSHOP_WIDTH = 480;
const VIEWPORT_WIDTH = 320;
const MAX_CAM_X = WORKSHOP_WIDTH - VIEWPORT_WIDTH; // 160px smooth scroll

// Exact Point 6 left-to-right order matching 480x180 workshop_hub_bg!
const WORKSHOP_STATIONS = [
  { id: "bed",             x: 46,  minX: 12,  maxX: 89,  promptY: 84, label: "COZY BED",              action: "Sleep until Morning" },
  { id: "chest",           x: 113, minX: 90,  maxX: 129, promptY: 96, label: "STORAGE CHEST",         action: "Open Chest & Tools" },
  { id: "capstock",        x: 150, minX: 130, maxX: 167, promptY: 78, label: "CAPSTOCK",              action: "Wear Long Coat" },
  { id: "door",            x: 191, minX: 168, maxX: 213, promptY: 54, label: "FRONT DOOR",            action: "Head to the Mines" },
  { id: "monitor",         x: 240, minX: 214, maxX: 265, promptY: 84, label: "COMMISSION BOARD",      action: "Orders, Market & Shop" },
  { id: "galon",           x: 290, minX: 266, maxX: 315, promptY: 52, label: "GA-CHAN & TROPHIES",    action: "Chat with Ga-chan" },
  { id: "anvil",           x: 376, minX: 316, maxX: 415, promptY: 94, label: "SMITHING BAY",          action: "Forge or Repair Gear" },
  { id: "basement_stairs", x: 435, minX: 416, maxX: 451, promptY: 52, label: "BASEMENT STAIRS",       action: "Go Downstairs" },
  { id: "farm_door",       x: 464, minX: 452, maxX: 480, promptY: 66, label: "DOOR TO FARM",          action: "Step Out to Farm" },
];

// Point 9 Blueprint Sync: House + Outdoor Furnace + Shed/Chest on RIGHT, 6 Plots stretching LEFT!
const FARM_PLOT_XS = [24, 52, 80, 108, 136, 164];
const FARM_STATIONS = [
  ...FARM_PLOT_XS.map((px, idx) => ({
    id: `plot_${idx}`,
    plotIdx: idx,
    x: px + 12,
    minX: px - 2,
    maxX: px + 26,
    promptY: 110,
    label: `FARM PLOT #${idx + 1}`,
    action: "Tend Plot",
  })),
  { id: "farm_chest", x: 226, minX: 196, maxX: 239, promptY: 88, label: "TOOL SHED & CHEST", action: "Open Chest & Tools" },
  { id: "kitchen",    x: 253, minX: 240, maxX: 268, promptY: 80, label: "OUTDOOR FURNACE",   action: "Cook Food & Pick Seed" },
  { id: "farm_door",  x: 290, minX: 269, maxX: 318, promptY: 66, label: "WORKSHOP DOOR",     action: "Return Inside" },
];

// Point 7 Blueprint Sync: Real Descending Staircase on LEFT!
const BASEMENT_STATIONS = [
  { id: "base_stairs",   x: 38,  minX: 6,   maxX: 64,  promptY: 56, label: "BASEMENT STAIRS",   action: "Go Upstairs to Workshop" },
  { id: "grindstone",    x: 86,  minX: 65,  maxX: 112, promptY: 92, label: "GRINDSTONE",        action: "Disenchant or Salvage" },
  { id: "enchant_table", x: 162, minX: 113, maxX: 220, promptY: 74, label: "ENCHANTING TABLE",  action: "Enchant Gear" },
  { id: "book_desk",     x: 272, minX: 221, maxX: 314, promptY: 88, label: "BOOK PEDESTAL",     action: "Apply Enchanted Books" },
];

const BOOKSHELF_SLOTS = [
  [86, 102], [210, 102], [110, 102], [186, 102], [134, 80],
  [162, 80], [86, 78],   [210, 78],  [110, 78],  [186, 78],
  [86, 54],  [210, 54],  [110, 54],  [186, 54],  [148, 54],
];

const SLEEP_QUIPS = [
  "Even a master blacksmith needs her rest... Zzz...",
  "A good night's sleep keeps the hammer clanks sharp...",
  "Dreaming of shiny Diamond veins and flawless blades...",
  "Zzz... clank... clank... mine... torch... tssss...",
];

const GALON_QUIPS = [
  "Ga-chan cheers you on! Keep a spare Pickaxe in the chest before diving deep.",
  "Ga-chan bobs happily! Hand finished orders to Pemaloe at the Board to ship them out.",
  "Coal keeps the forge burning, while Lapis and Quartz bring plenty of enchanting power!",
  "Fresh crops from the yard make tasty meals before a big mining or forging shift!",
];

export class HubScene {
  constructor(app) {
    this.app = app;
    this.particles = new ParticleSystem();
    this.time = 0;

    this.room = "workshop"; // "workshop" | "farm" | "basement"
    this.x = 46;
    this.y = 88;
    this.camX = 0;
    this.facing = 1;
    this.state = "idle"; // idle | walk | quirk | coat_swap | bed_enter | sleeping | bed_wake | door_exit | forge_prep
    this.stateTime = 0;
    this.idleQuirkTimer = 4.5;
    this.quirkKind = 0;

    this.walkSpeed = 86;
    this.footstepAccum = 0;
    this.emberAccum = 0;

    this.clickTargetX = null;
    this.clickStation = null;

    this.pemaloeHop = 0;
    this.deliveryCameo = null; // { timer, duration, count, label, totalCoins, totalRepDelta, bestQuality, coinPopped }
    this.galonMood = "calm";
    this.galonMoodTimer = 0;
    this.galonQuipIdx = 0;

    this.bubbleText = "";
    this.bubbleTimer = 0;
    this.sleepQuipIdx = 0;

    this.transitionTimer = 0;
    this.transitionTarget = null; // "mining" | "forge"
    this.transitionPayload = null;
    this.transitionActive = false;

    this.morningSlipTimer = 0;
    this.morningSlipSummary = "";
  }

  _clampCam(x) {
    return Math.max(0, Math.min(MAX_CAM_X, x));
  }

  enter(fromStageResult = null, isFreshMorningWake = false) {
    this.room = "workshop";
    this.state = "idle";
    this.stateTime = 0;
    this.transitionActive = false;
    this.transitionTarget = null;
    this.transitionPayload = null;
    this.transitionTimer = 0;
    this.clickTargetX = null;
    this.clickStation = null;
    this.idleQuirkTimer = 4.2;
    this.galonMood = "calm";
    this.galonMoodTimer = 0;

    const slotsLeft = this.app.getActionsLeft();
    const orderCount = this.app.state.orders.length;

    if (isFreshMorningWake) {
      this.x = 46;
      this.camX = 0;
      this.facing = 1;
      this.state = "bed_wake";
      this.stateTime = 0;
      this.morningSlipTimer = 5.4;
      this.morningSlipSummary = `${orderCount} Commission${orderCount === 1 ? "" : "s"}  •  ${this.app.state.inventory.coal || 0} Coal  •  Ready for Day ${this.app.state.dayNumber}`;
      this.galonMood = "happy";
      this.galonMoodTimer = 3.0;
      this.showBubble(
        `Good morning, Day ${this.app.state.dayNumber}! Check the Commission Board, tend the Farm, or grab your Coat to head out!`,
        5.5
      );
      return;
    }

    if (fromStageResult && fromStageResult.stage === "mining") {
      this.x = 191;
      this.camX = this._clampCam(this.x - 160);
      this.facing = 1;
      this.galonMood = fromStageResult.rank === "C" ? "angry" : "happy";
      this.galonMoodTimer = 3.2;
      this.particles.spawnSparkles(191, 110, 12, 34, 24);
      const xpNote = fromStageResult.xpGained > 0 ? ` (+${fromStageResult.xpGained} XP)` : "";
      const fullNote = fromStageResult.endedByFullBag ? "Satchel full! " : "";
      if (slotsLeft <= 0) {
        this.showBubble(
          `${fullNote}Stored ${fromStageResult.bagCount} ores${xpNote}. Time to hang up your coat and get some sleep!`,
          5.6
        );
      } else {
        this.showBubble(
          `${fullNote}Stored ${fromStageResult.bagCount} ores${xpNote}. ${slotsLeft} shift${slotsLeft === 1 ? "" : "s"} left today.`,
          5.2
        );
      }
      return;
    }

    if (fromStageResult && fromStageResult.stage === "forge") {
      this.x = 376;
      this.camX = this._clampCam(this.x - 160);
      this.facing = -1;
      this.galonMood = fromStageResult.rank === "C" ? "angry" : "happy";
      this.galonMoodTimer = 3.4;
      if (fromStageResult.forgedCount > 0) this.particles.spawnSparkles(290, 72, 16, 48, 26);
      const xpNote = fromStageResult.xpGained > 0 ? ` (+${fromStageResult.xpGained} XP)` : "";
      const delivReady = this.getDeliverableOrderCount();
      const delivHint = delivReady > 0 ? ` • ${delivReady} ready to deliver!` : "";
      const brokeHint = fromStageResult.brokenCount > 0 ? ` • ${fromStageResult.brokenCount} broken (Grindstone downstairs)` : "";
      this.showBubble(
        `Stored ${fromStageResult.forgedCount}/${fromStageResult.targetCount} gear in Chest${xpNote}${delivHint}${brokeHint}`,
        5.8
      );
      return;
    }

    this.x = 240;
    this.camX = this._clampCam(this.x - 160);
    this.facing = 1;
    const phase = getDayPhaseMeta(this.app.state.slotsUsed);
    this.showBubble(
      phase.tired
        ? `Day ${this.app.state.dayNumber} — Feeling sleepy! Hang your Coat and rest in Bed.`
        : `Day ${this.app.state.dayNumber} (${phase.label}) — ${slotsLeft} shift${slotsLeft === 1 ? "" : "s"} left • ${orderCount} orders waiting.`,
      4.4
    );
  }

  switchRoom(targetRoom) {
    if (this.transitionActive || this.state === "sleeping" || this.state === "bed_enter") return;
    if (!["workshop", "farm", "basement"].includes(targetRoom)) return;
    if (this.room === targetRoom) return;

    const prevRoom = this.room;
    this.clickTargetX = null;
    this.clickStation = null;
    this.state = "idle";
    this.stateTime = 0;
    this.room = targetRoom;
    this.particles.clear();
    this.app.audio.playDoorOpen();

    if (targetRoom === "farm") {
      // Point 9: Exit right-side house door onto the farm facing LEFT toward the plots!
      this.x = 278;
      this.camX = 0;
      this.facing = -1;
      this.showBubble(
        "Stepped out to the Farm! Tend plots to the left, or use the Outdoor Furnace & Tool Shed by the house.",
        4.6
      );
    } else if (targetRoom === "basement") {
      // Point 7: Descend left-side basement stairs!
      this.x = 56;
      this.camX = 0;
      this.facing = 1;
      this.showBubble(
        `Enchanting Basement — Level ${this.app.state.xpLevel} • ${this.app.state.inventory.lapis || 0} Lapis • ${this.app.state.bookshelves}/${BOOKSHELF_MAX} Bookshelves.`,
        4.6
      );
    } else {
      // Returning to Workshop at the exact door/staircase we came from!
      if (prevRoom === "farm") {
        this.x = 456;
        this.facing = -1;
      } else if (prevRoom === "basement") {
        this.x = 432;
        this.facing = -1;
      } else {
        this.x = 240;
        this.facing = 1;
      }
      this.camX = this._clampCam(this.x - 160);
      this.showBubble("Back inside the Workshop!", 2.4);
    }
    this.app.updateToolbarUI();
  }

  beginMineExit(mineId, options = {}) {
    if (this.transitionActive) return;
    this.room = "workshop";
    this.clickTargetX = null;
    this.clickStation = null;
    this.x = 191;
    this.camX = this._clampCam(this.x - 160);
    this.facing = 1;
    this.state = "door_exit";
    this.stateTime = 0;
    this.transitionTarget = "mining";
    this.transitionPayload = { mineId, options };
    this.app.audio.playDoorOpen();
    this.galonMood = "happy";
    this.galonMoodTimer = 2.0;
    this.particles.spawnSparkles(191, 96, 12, 30, 36);
    this.showBubble(`Heading out to ${mineId.toUpperCase()}${options.doubleTime ? " (Hurry Pace!)" : ""}!`, 2.0);
  }

  beginForgeLaunch(queue, options = {}) {
    if (this.transitionActive) return;
    this.room = "workshop";
    this.clickTargetX = null;
    this.clickStation = null;
    this.x = 376;
    this.camX = this._clampCam(this.x - 160);
    this.facing = 1;
    this.state = "forge_prep";
    this.stateTime = 0;
    this.transitionTarget = "forge";
    this.transitionPayload = { queue, options };
    this.galonMood = "happy";
    this.galonMoodTimer = 2.0;
    this.app.audio.playHammerClank("perfect");
    this.particles.spawnSparks(376, 118, 12, "perfect");
    const rushNote = options.doubleTime || queue.length > 4 ? " (Hurry Pace!)" : "";
    this.showBubble(`Heating up the forge for ${queue.length} piece${queue.length === 1 ? "" : "s"}${rushNote}!`, 1.8);
  }

  getDeliverableOrderCount() {
    const orders = this.app.state.orders || [];
    const items = this.app.state.gearItems || [];
    return orders.filter((o) => items.some((g) => doesGearMatchOrder(g, o))).length;
  }

  /**
   * Point 22: Realistic Two-Pemaloe Doorway Chest Handoff!
   * Inside Pemaloe carries an iron-banded Delivery Chest to the open Front Door and hands it
   * across the threshold to an Outside Courier Pemaloe who runs off outside with the shipment!
   */
  playDeliveryCameo({ count = 1, label = "Order", totalCoins = 0, totalRepDelta = 0, bestQuality = "standard" }) {
    this.room = "workshop";
    this.deliveryCameo = {
      timer: 0,
      duration: 3.15,
      count,
      label,
      totalCoins,
      totalRepDelta,
      bestQuality,
      doorOpenedSfx: false,
      coinPopped: false,
    };
    this.pemaloeHop = 1.2;
    this.galonMood = bestQuality === "defective" ? "surprised" : "happy";
    this.galonMoodTimer = 3.2;
    const repStr = totalRepDelta >= 0 ? `+${totalRepDelta} Rep` : `${totalRepDelta} Rep`;
    if (count > 1) {
      this.showBubble(`Packed ${count} orders into the Delivery Chest! Pemaloe handed it off for +${totalCoins}c (${repStr})!`, 5.4);
    } else if (bestQuality === "masterwork") {
      this.showBubble(`Courier cheered! Handed off ★ Masterwork ${label} for +${totalCoins}c (${repStr})!`, 5.0);
    } else if (bestQuality === "defective") {
      this.showBubble(`Handed off ${label} (Defective) for +${totalCoins}c (${repStr}).`, 5.0);
    } else {
      this.showBubble(`Pemaloe handed off ${label} at the door for +${totalCoins}c (${repStr})!`, 4.8);
    }
  }

  showBubble(text, dur = 3.8) {
    this.bubbleText = text;
    this.bubbleTimer = dur;
  }

  _getCurrentStations() {
    if (this.room === "farm") return FARM_STATIONS;
    if (this.room === "basement") return BASEMENT_STATIONS;
    return WORKSHOP_STATIONS;
  }

  getActiveStation() {
    for (const s of this._getCurrentStations()) {
      if (this.x >= s.minX && this.x <= s.maxX) return s;
    }
    return null;
  }

  getStationById(id) {
    return this._getCurrentStations().find((s) => s.id === id) || null;
  }

  getGoalSummary() {
    if (this.room === "farm") {
      const ripe = (this.app.state.farmPlots || []).filter((p) => p.crop && p.stage >= (CROPS[p.crop]?.growDays || 2)).length;
      const seedName = CROPS[this.app.selectedSeed]?.seedName || "Seeds";
      const seedCnt = this.app.state.seeds?.[this.app.selectedSeed] || 0;
      return ripe > 0
        ? `${ripe} Mature Crop${ripe === 1 ? "" : "s"} Ready to Harvest`
        : `Selected: ${seedName} (${seedCnt})`;
    }
    if (this.room === "basement") {
      return `${this.app.state.inventory.lapis || 0} Lapis • ${this.app.state.bookshelves}/${BOOKSHELF_MAX} Shelves`;
    }

    const slotsLeft = this.app.getActionsLeft();
    const buff = this.app.state.activeBuff ? ` • ${Object.values(FOODS).find((f) => f.buffId === this.app.state.activeBuff)?.name || "Meal"}` : "";
    const delivReady = this.getDeliverableOrderCount();
    if (delivReady > 0) {
      return `${delivReady} Order${delivReady === 1 ? "" : "s"} Ready for Delivery!`;
    }
    const spareAdv = getSpareToolAdvice(this.app.state);
    if (spareAdv && spareAdv.level === "urgent") {
      const pick = this.app.getEquippedTool("pickaxe");
      return pick.material === "wood"
        ? "Using Wooden Pickaxe — Forge or Buy an upgrade!"
        : `Pickaxe low (${pick.durability}/${pick.maxDurability}) — Repair or forge a spare!`;
    }
    if (slotsLeft <= 0) {
      return this.app.wearingCoat
        ? "Time to rest — Hang up Coat, then sleep in Bed!"
        : `Day ${this.app.state.dayNumber} complete — Rest in Bed!`;
    }
    const coal = this.app.state.inventory.coal || 0;
    const craftableOrders = this.app.state.orders.filter((o) => this.app.canCraftOrder(o)).length;
    if (craftableOrders > 0) {
      return `${craftableOrders} Order${craftableOrders === 1 ? "" : "s"} Ready to Forge • Coal: ${coal}${buff}`;
    }
    return `Coal: ${coal} • Orders: ${this.app.state.orders.length}/8${buff}`;
  }

  _getFarmPlotActionLabel(plot) {
    if (!plot) return { sub: "PLOT", main: "TEND", tone: "" };
    if (plot.state === "weeds") return { sub: "SHOVEL", main: "CLEAR WEEDS", tone: "ready-gold" };
    if (plot.state === "dirt") return { sub: "HOE", main: "TILL SOIL", tone: "ready-gold" };
    if (plot.state === "tilled" && !plot.crop) {
      const c = CROPS[this.app.selectedSeed];
      const cnt = this.app.state.seeds?.[this.app.selectedSeed] || 0;
      return { sub: `SEED (${cnt})`, main: cnt > 0 ? `PLANT ${c.name.toUpperCase()}` : "GET SEEDS", tone: cnt > 0 ? "ready-cyan" : "" };
    }
    const def = CROPS[plot.crop];
    if (def && plot.stage >= def.growDays) {
      return { sub: "RIPE", main: `HARVEST ${def.name.toUpperCase()}`, tone: "ready-gold" };
    }
    if (!plot.watered) return { sub: def?.name.toUpperCase() || "CROP", main: "WATER PLOT", tone: "ready-cyan" };
    return { sub: def?.name.toUpperCase() || "CROP", main: "WATERED ✓", tone: "" };
  }

  getPrimaryActionMeta() {
    if (this.state === "sleeping") return { sub: "RESTING", main: "WAKE UP", tone: "ready-gold" };
    const st = this.getActiveStation();
    if (!st) return { sub: this.room.toUpperCase(), main: "EMOTE", tone: "" };

    if (this.room === "farm") {
      if (st.id === "farm_door") return { sub: "WORKSHOP", main: "GO INSIDE", tone: "ready-cyan" };
      if (st.id === "farm_chest") return { sub: "TOOL SHED", main: "OPEN CHEST", tone: "ready-cyan" };
      if (st.id === "kitchen") return { sub: "FURNACE", main: "COOK / SEEDS", tone: "ready-gold" };
      if (st.plotIdx !== undefined) return this._getFarmPlotActionLabel(this.app.state.farmPlots[st.plotIdx]);
      return { sub: "FARM", main: "TEND", tone: "" };
    }
    if (this.room === "basement") {
      if (st.id === "base_stairs") return { sub: "STAIRS", main: "TO WORKSHOP", tone: "ready-cyan" };
      if (st.id === "grindstone") return { sub: "GRINDSTONE", main: "SALVAGE / XP", tone: "ready-gold" };
      if (st.id === "enchant_table") return { sub: "ENCHANTING", main: "OPEN TABLE", tone: "ready-gold" };
      if (st.id === "book_desk") return { sub: "BOOKS", main: "APPLY BOOKS", tone: "ready-cyan" };
      return { sub: "BASEMENT", main: "INSPECT", tone: "" };
    }

    const tired = this.app.getActionsLeft() <= 0;
    if (st.id === "bed") {
      if (this.app.wearingCoat) return { sub: "COZY BED", main: "HANG COAT 1ST", tone: "" };
      return { sub: "REST", main: `SLEEP → DAY ${this.app.state.dayNumber + 1}`, tone: "ready-gold" };
    }
    if (st.id === "chest") return { sub: "STORAGE", main: "OPEN CHEST", tone: "ready-cyan" };
    if (st.id === "capstock") return { sub: "CAPSTOCK", main: this.app.wearingCoat ? "HANG COAT" : "WEAR COAT", tone: "ready-gold" };
    if (st.id === "door") {
      if (tired) return { sub: "FRONT DOOR", main: "REST FIRST", tone: "" };
      if (!this.app.wearingCoat) return { sub: "FRONT DOOR", main: "NEED COAT", tone: "" };
      return { sub: "FRONT DOOR", main: "GO MINING", tone: "ready-cyan" };
    }
    if (st.id === "monitor") return { sub: "BOARD", main: "ORDERS & MARKET", tone: "ready-gold" };
    if (st.id === "galon") return { sub: "GA-CHAN", main: "GREET", tone: "ready-cyan" };
    if (st.id === "anvil") {
      if (tired) return { sub: "ANVIL", main: "REPAIR / COMBINE", tone: "ready-cyan" };
      return { sub: "SMITHING", main: "FORGE / REPAIR", tone: "ready-gold" };
    }
    if (st.id === "basement_stairs") return { sub: "STAIRS", main: "TO BASEMENT", tone: "ready-cyan" };
    if (st.id === "farm_door") return { sub: "FARM DOOR", main: "OUT TO FARM", tone: "ready-gold" };
    return { sub: st.label, main: "INTERACT", tone: "" };
  }

  triggerPrimaryAction() {
    if (this.transitionActive || this.app.hasOpenModal()) return;
    if (this.state === "sleeping") {
      this._wakeFromBed();
      return;
    }
    if (["bed_enter", "bed_wake", "forge_prep", "coat_swap", "door_exit"].includes(this.state)) return;
    const station = this.getActiveStation();
    if (station) this.interactWith(station);
    else this.triggerQuirk();
  }

  goToStation(stationId) {
    if (this.transitionActive || this.app.hasOpenModal()) return;
    if (this.state === "sleeping") {
      this._wakeFromBed();
      return;
    }
    if (["bed_enter", "bed_wake", "forge_prep", "coat_swap", "door_exit"].includes(this.state)) return;
    const st = this.getStationById(stationId);
    if (!st) return;
    if (Math.abs(this.x - st.x) < 20) {
      this.interactWith(st);
    } else {
      this.clickTargetX = st.x;
      this.clickStation = st;
      this.particles.spawnRing(st.x, 134, "#ffe074", 10);
    }
  }

  handleKeyDown(e) {
    if (this.transitionActive) return;

    const code = e.code;
    if (code === "KeyO" || code === "KeyB") {
      this.app.audio.playUISelect(true);
      this.app.openLedgerModal("orders");
      return;
    }
    if (code === "KeyM") {
      this.app.audio.playUISelect(true);
      this.app.openLedgerModal("market");
      return;
    }
    if (code === "KeyQ" && (this.state === "idle" || this.state === "quirk")) {
      this.triggerQuirk();
      return;
    }

    if (this.state === "sleeping") {
      if (["Space", "KeyE", "Enter", "ArrowLeft", "ArrowRight", "KeyA", "KeyD"].includes(code)) {
        this._wakeFromBed();
      }
      return;
    }
    if (["bed_enter", "bed_wake", "forge_prep", "coat_swap", "door_exit"].includes(this.state)) return;
    if (code === "Space" || code === "KeyE" || code === "Enter") {
      this.triggerPrimaryAction();
    }
  }

  handlePointerDown(px, py) {
    if (this.transitionActive || this.app.hasOpenModal()) return;
    if (this.state === "sleeping") {
      this._wakeFromBed();
      return;
    }
    if (["bed_enter", "bed_wake", "forge_prep", "coat_swap", "door_exit"].includes(this.state)) return;

    const worldX = px + (this.room === "workshop" ? this.camX : 0);
    const maxW = this.room === "workshop" ? 466 : 294;
    const clampedX = Math.max(24, Math.min(maxW, worldX));

    let targetStation = null;
    if (py >= 24) {
      for (const s of this._getCurrentStations()) {
        if (worldX >= s.minX && worldX <= s.maxX) {
          targetStation = s;
          break;
        }
      }
    }

    this.particles.spawnRing(targetStation ? targetStation.x : clampedX, 136, targetStation ? "#84e8ff" : "#ffe074", 10);

    if (targetStation && Math.abs(this.x - targetStation.x) < 22) {
      this.interactWith(targetStation);
    } else {
      this.clickTargetX = targetStation ? targetStation.x : clampedX;
      this.clickStation = targetStation;
    }
  }

  handlePointerDrag(px) {
    if (this.transitionActive || this.app.hasOpenModal()) return;
    if (["sleeping", "bed_enter", "bed_wake", "forge_prep", "coat_swap", "door_exit"].includes(this.state)) return;
    const worldX = px + (this.room === "workshop" ? this.camX : 0);
    const maxW = this.room === "workshop" ? 466 : 294;
    this.clickTargetX = Math.max(24, Math.min(maxW, worldX));
    this.clickStation = null;
  }

  _wakeFromBed() {
    this.state = "bed_wake";
    this.stateTime = 0;
    this.app.audio.playUISelect(true);

    const report = this.app.advanceToNextMorning();
    this.morningSlipTimer = 5.4;
    const expNote = report.expiredCount > 0 ? ` • ${report.expiredCount} expired` : "";
    const cropNote = report.maturedCrops > 0 ? ` • ${report.maturedCrops} crops ripe!` : "";
    this.morningSlipSummary = `+${report.addedCount} Orders${expNote}${cropNote} • Market restocked`;
    this.galonMood = "happy";
    this.galonMoodTimer = 3.0;
    this.showBubble(
      `Good morning, Day ${this.app.state.dayNumber}! +${report.addedCount} new commissions arrived${cropNote}`,
      5.4
    );
  }

  triggerQuirk() {
    this.state = "quirk";
    this.stateTime = 0;
    this.quirkKind = (this.quirkKind + 1) % 3;
    if (this.quirkKind === 0) {
      this.app.audio.playUISelect(true);
      this.particles.spawnSparkles(this.x + 2, this.y + 8, 5, 16, 10);
    } else if (this.quirkKind === 1) {
      this.app.audio.playHammerClank("good");
    } else {
      this.app.audio.playUISelect(false);
    }
  }

  interactWith(station) {
    this.clickTargetX = null;
    this.clickStation = null;

    if (this.room === "farm") {
      if (station.id === "farm_door") {
        this.switchRoom("workshop");
        return;
      }
      if (station.id === "farm_chest") {
        this.app.audio.playUISelect(true);
        this.app.openLedgerModal("chest");
        return;
      }
      if (station.id === "kitchen") {
        this.app.audio.playUISelect(true);
        this.app.openKitchenModal();
        return;
      }
      if (station.plotIdx !== undefined) {
        const res = this.app.interactFarmPlot(station.plotIdx);
        if (res) {
          this.particles.spawnText(res.popup, station.x, 118, res.color || "#ffe074");
          if (res.sparkle) this.particles.spawnSparkles(station.x, 134, 9, 24, 14);
          if (res.bubble) this.showBubble(res.bubble, 4.2);
        }
        return;
      }
      return;
    }

    if (this.room === "basement") {
      if (station.id === "base_stairs") {
        this.switchRoom("workshop");
        return;
      }
      if (station.id === "grindstone") {
        this.app.audio.playUISelect(true);
        this.app.openEnchantModal("grindstone");
        return;
      }
      if (station.id === "enchant_table") {
        this.app.audio.playUISelect(true);
        this.app.openEnchantModal("table");
        return;
      }
      if (station.id === "book_desk") {
        this.app.audio.playUISelect(true);
        this.app.openEnchantModal("books");
        return;
      }
      return;
    }

    // Main Workshop (exact 9 stations!)
    const tired = this.app.getActionsLeft() <= 0;
    if (station.id === "bed") {
      if (this.app.wearingCoat) {
        this.app.audio.playUISelect(false);
        this.galonMood = "surprised";
        this.galonMoodTimer = 2.2;
        this.particles.spawnText("HANG COAT FIRST!", 150, 76, "#ff9b54");
        this.showBubble("Too warm to sleep in my coat — hang it on the Capstock first!", 4.2);
        return;
      }
      this.x = 46;
      this.facing = -1;
      this.state = "bed_enter";
      this.stateTime = 0;
      this.app.audio.playUISelect(false);
      this.showBubble(
        `${SLEEP_QUIPS[this.sleepQuipIdx % SLEEP_QUIPS.length]} (Tap or SPACE to wake up)`,
        5.2
      );
      this.sleepQuipIdx++;
    } else if (station.id === "chest") {
      this.app.audio.playUISelect(true);
      this.particles.spawnSparkles(113, 120, 6, 18, 12);
      this.app.openLedgerModal("chest");
    } else if (station.id === "capstock") {
      this.x = 150;
      this.facing = -1;
      this.state = "coat_swap";
      this.stateTime = 0;
      this.app.audio.playUISelect(true);
      this.particles.spawnSparkles(150, 112, 7, 22, 28);
    } else if (station.id === "door") {
      if (tired) {
        this.app.audio.playDoorLocked();
        this.galonMood = "angry";
        this.galonMoodTimer = 2.4;
        this.particles.spawnText("TIME TO SLEEP!", 191, 62, "#ff7888");
        this.showBubble("Long day! Hang your coat and get some rest before heading out again.", 4.6);
        return;
      }
      if (!this.app.wearingCoat) {
        this.app.audio.playDoorLocked();
        this.galonMood = "surprised";
        this.galonMoodTimer = 2.4;
        this.particles.spawnText("GRAB COAT FIRST!", 166, 68, "#ff9b54");
        this.showBubble("Better put on my long coat from the Capstock before heading into the mines!", 4.4);
        return;
      }
      this.app.audio.playUISelect(true);
      this.app.openMineModal();
    } else if (station.id === "monitor") {
      this.pemaloeHop = 0.78;
      this.app.audio.playUISelect(true);
      this.particles.spawnSparkles(240, 108, 8, 20, 18);
      this.app.openLedgerModal("orders");
    } else if (station.id === "galon") {
      this.app.audio.playUISelect(true);
      this.galonMood = tired ? "surprised" : "happy";
      this.galonMoodTimer = 2.6;
      this.particles.spawnSparkles(290, 92, 8, 34, 22);
      const q = tired
        ? "Ga-chan yawns softly — hang up your coat and get some rest for tomorrow!"
        : GALON_QUIPS[this.galonQuipIdx % GALON_QUIPS.length];
      this.galonQuipIdx++;
      this.showBubble(q, 4.4);
    } else if (station.id === "anvil") {
      if (tired) {
        this.app.audio.playUISelect(true);
        this.app.openForgeModal(null, "repair");
        return;
      }
      this.app.audio.playUISelect(true);
      this.app.openForgeModal();
    } else if (station.id === "basement_stairs") {
      this.switchRoom("basement");
    } else if (station.id === "farm_door") {
      this.switchRoom("farm");
    }
  }

  update(dt, keys) {
    this.time += dt;
    this.stateTime += dt;
    if (this.pemaloeHop > 0) this.pemaloeHop = Math.max(0, this.pemaloeHop - dt);

    if (this.deliveryCameo) {
      const dc = this.deliveryCameo;
      dc.timer += dt;
      if (!dc.doorOpenedSfx && dc.timer >= 0.42) {
        dc.doorOpenedSfx = true;
        this.app.audio.playDoorOpen();
      }
      if (!dc.coinPopped && dc.timer >= 0.98) {
        dc.coinPopped = true;
        const color = dc.bestQuality === "masterwork" ? "#ffe074" : dc.bestQuality === "defective" ? "#ff9b54" : "#84e8ff";
        const repTxt = dc.totalRepDelta >= 0 ? `+${dc.totalRepDelta} REP` : `${dc.totalRepDelta} REP`;
        const boxTxt = dc.count > 1 ? ` (${dc.count}×)` : "";
        this.particles.spawnText(`+${dc.totalCoins}c${boxTxt}  ${repTxt}`, 191, 78, color);
        if (dc.bestQuality === "masterwork") {
          this.particles.spawnSparkles(191, 102, 18, 36, 26);
        } else if (dc.bestQuality === "standard") {
          this.particles.spawnSparkles(191, 102, 10, 28, 20);
        }
      }
      if (dc.timer >= dc.duration) {
        this.deliveryCameo = null;
      }
    }

    if (this.morningSlipTimer > 0) this.morningSlipTimer = Math.max(0, this.morningSlipTimer - dt);
    if (this.galonMoodTimer > 0) {
      this.galonMoodTimer -= dt;
      if (this.galonMoodTimer <= 0) this.galonMood = "calm";
    }
    if (this.bubbleTimer > 0) this.bubbleTimer = Math.max(0, this.bubbleTimer - dt);

    const phase = getDayPhaseMeta(this.app.state.slotsUsed);
    this.emberAccum += dt;
    if (this.room === "workshop" && this.emberAccum > (phase.isDay ? 0.55 : 0.22)) {
      this.emberAccum = 0;
      this.particles.spawnEmber(340, 102, phase.isDay ? 0.45 : 0.95);
    } else if (this.room === "basement" && this.emberAccum > 0.35) {
      this.emberAccum = 0;
      this.particles.spawnSparkles(160, 106, 1, 86, 36);
    } else if (this.room === "farm" && this.emberAccum > 0.50) {
      this.emberAccum = 0;
      this.particles.spawnEmber(253, 122, 0.55);
    }
    this.particles.update(dt);

    // Smooth Workshop Camera Tracking (pans to doorway during Delivery Handoff!)
    if (this.room === "workshop") {
      const targetCam = this.deliveryCameo
        ? this._clampCam(208 - 160)
        : this._clampCam(this.x - 160);
      this.camX += (targetCam - this.camX) * Math.min(1, dt * 7.5);
    } else {
      this.camX = 0;
    }

    if (this.transitionActive) {
      this.transitionTimer += dt;
      if (this.transitionTimer >= 0.48) {
        const tgt = this.transitionTarget;
        const payload = this.transitionPayload;
        this.transitionActive = false;
        this.transitionTarget = null;
        this.transitionPayload = null;
        if (tgt === "mining") this.app.startMiningStage(payload.mineId, payload.options);
        else if (tgt === "forge") this.app.startForgeStage(payload.queue, payload.options);
      }
      return;
    }

    if (this.state === "coat_swap") {
      if (this.stateTime >= 0.40) {
        this.app.wearingCoat = !this.app.wearingCoat;
        this.app.updateToolbarUI();
        this.galonMood = "happy";
        this.galonMoodTimer = 2.2;
        this.showBubble(
          this.app.wearingCoat
            ? "Long coat ON! Ready to head into the mines."
            : "Coat hung on the Capstock — comfy for smithing or resting.",
          3.6
        );
        this.state = "idle";
        this.stateTime = 0;
      }
      return;
    }
    if (this.state === "bed_enter") {
      if (this.stateTime >= 0.35) {
        this.state = "sleeping";
        this.stateTime = 0;
      }
      return;
    }
    if (this.state === "sleeping") return;
    if (this.state === "bed_wake") {
      if (this.stateTime >= 0.88) {
        this.state = "idle";
        this.stateTime = 0;
        this.x = 64;
        this.facing = 1;
      }
      return;
    }
    if (this.state === "door_exit") {
      if (this.stateTime >= 0.44) {
        this.transitionActive = true;
        this.transitionTimer = 0;
      }
      return;
    }
    if (this.state === "forge_prep") {
      if (this.stateTime >= 0.56) {
        this.transitionActive = true;
        this.transitionTimer = 0;
      }
      return;
    }

    if (this.app.hasOpenModal()) return;

    let moveDir = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) moveDir -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) moveDir += 1;

    if (moveDir !== 0) {
      this.clickTargetX = null;
      this.clickStation = null;
    } else if (this.clickTargetX !== null) {
      const diff = this.clickTargetX - this.x;
      if (Math.abs(diff) <= 3) {
        this.x = this.clickTargetX;
        const st = this.clickStation;
        this.clickTargetX = null;
        this.clickStation = null;
        if (st) {
          this.interactWith(st);
          return;
        }
      } else {
        moveDir = diff > 0 ? 1 : -1;
      }
    }

    if (moveDir !== 0) {
      this.facing = moveDir;
      this.state = "walk";
      this.idleQuirkTimer = 4.5 + Math.random() * 2.5;
      const minX = 24;
      const maxX = this.room === "workshop" ? 466 : 294;
      this.x = Math.max(minX, Math.min(maxX, this.x + moveDir * this.walkSpeed * dt));

      this.footstepAccum += dt;
      if (this.footstepAccum >= 0.28) {
        this.footstepAccum = 0;
        this.app.audio.playFootstep();
      }
    } else {
      if (this.state === "walk") {
        this.state = "idle";
        this.stateTime = 0;
        this.footstepAccum = 0.2;
      }
      if (this.state === "quirk") {
        if (this.stateTime >= 1.1) {
          this.state = "idle";
          this.stateTime = 0;
          this.idleQuirkTimer = 4.5 + Math.random() * 2.5;
        }
      } else if (this.state === "idle") {
        this.idleQuirkTimer -= dt;
        if (this.idleQuirkTimer <= 0) this.triggerQuirk();
      }
    }
  }

  /** Render pure pixel art 3-Room Hub (320x180 viewport, 480x180 scrollable Workshop!) */
  render(ctx) {
    const sprites = this.app.sprites;
    const phase = getDayPhaseMeta(this.app.state.slotsUsed);
    const isDay = phase.isDay;
    const tired = phase.tired;
    const coatSuffix = this.app.wearingCoat ? "coat" : "nocoat";
    const camOff = this.room === "workshop" ? Math.round(this.camX) : 0;

    ctx.save();
    if (this.transitionActive) {
      const p = Math.min(1, this.transitionTimer / 0.48);
      const ease = p * p * (3 - 2 * p);
      const scale = 1 + ease * 1.15;
      const focusWorldX = this.transitionTarget === "mining" ? 191 : 376;
      const focusX = Math.max(40, Math.min(280, focusWorldX - camOff));
      const focusY = this.transitionTarget === "mining" ? 96 : 114;
      ctx.translate(160, 90);
      ctx.scale(scale, scale);
      ctx.translate(-focusX * ease - 160 * (1 - ease), -focusY * ease - 90 * (1 - ease));
    }

    ctx.save();
    if (camOff !== 0) ctx.translate(-camOff, 0);

    if (this.room === "farm") {
      this._renderFarmRoom(ctx, sprites, isDay, phase, coatSuffix);
    } else if (this.room === "basement") {
      this._renderBasementRoom(ctx, sprites, coatSuffix);
    } else {
      this._renderWorkshopRoom(ctx, sprites, isDay, tired, phase, coatSuffix);
    }

    this.particles.renderPixels(ctx);
    ctx.restore();

    if (this.transitionActive) {
      const fade = Math.max(0, (this.transitionTimer - 0.24) / 0.24);
      ctx.fillStyle = `rgba(18, 12, 26, ${fade})`;
      ctx.fillRect(0, 0, 320, 180);
    }
    ctx.restore();
  }

  _drawKaelaSprite(ctx, sprites, coatSuffix, drawY = this.y) {
    const drawX = Math.round(this.x - 24);
    if (this.state === "sleeping") {
      // Exact pillow & quilt alignment — zero headboard/footboard clipping!
      const sf = 1 + (Math.floor(this.stateTime * 2.5) % 4);
      sprites.drawFrame(ctx, "kaela_hub_bed", sf, 13, 76);
      sprites.drawFrame(ctx, "bed_quilt", 0, 34, 115);
      const zf = Math.floor(this.stateTime * 3) % 4;
      sprites.drawFrame(ctx, "zzz_fx", zf, 20, 82);
    } else if (this.state === "bed_enter") {
      sprites.drawFrame(ctx, "kaela_hub_bed", 0, drawX, drawY);
    } else if (this.state === "bed_wake") {
      const wf = this.stateTime < 0.36 ? 5 : this.stateTime < 0.70 ? 6 : 7;
      sprites.drawFrame(ctx, "kaela_hub_bed", wf, 38, drawY);
    } else if (this.state === "coat_swap") {
      const cf = Math.min(3, Math.floor((this.stateTime / 0.40) * 4));
      const frame = this.app.wearingCoat ? 3 - cf : cf;
      sprites.drawFrame(ctx, "kaela_hub_coat_swap", frame, drawX, drawY);
    } else if (this.state === "door_exit") {
      const wf = Math.floor(this.stateTime * 10) % 8;
      sprites.drawFrame(ctx, `kaela_hub_walk_${coatSuffix}`, wf, drawX, drawY);
    } else if (this.state === "forge_prep") {
      const pf = Math.min(3, Math.floor((this.stateTime / 0.56) * 4));
      sprites.drawFrame(ctx, `kaela_hub_prep_${coatSuffix}`, pf, drawX, drawY);
    } else if (this.state === "walk") {
      const wf = Math.floor(this.stateTime * 10) % 8;
      sprites.drawFrame(ctx, `kaela_hub_walk_${coatSuffix}`, wf, drawX, drawY, { flipX: this.facing < 0 });
    } else if (this.state === "quirk") {
      const base = this.quirkKind * 2;
      const qf = base + (Math.floor(this.stateTime * 4) % 2);
      sprites.drawFrame(ctx, `kaela_hub_quirks_${coatSuffix}`, qf, drawX, drawY);
    } else {
      const idf = Math.floor(this.stateTime * 5) % 6;
      sprites.drawFrame(ctx, `kaela_hub_idle_${coatSuffix}`, idf, drawX, drawY);
    }
  }

  _renderWorkshopRoom(ctx, sprites, isDay, tired, phase, coatSuffix) {
    sprites.drawFrame(ctx, isDay ? "workshop_hub_bg_day" : "workshop_hub_bg_night", 0, 0, 0);
    if (phase.tint === "afternoon") {
      ctx.fillStyle = "rgba(255, 168, 72, 0.11)";
      ctx.fillRect(0, 0, WORKSHOP_WIDTH, 180);
    }

    // Station #4: Front Door at (172, 60)
    const doorAjarForCourier = this.deliveryCameo && this.deliveryCameo.timer >= 0.42 && this.deliveryCameo.timer <= 2.38;
    const doorOpeningMine = this.state === "door_exit" || (this.transitionActive && this.transitionTarget === "mining");
    const doorFrame =
      doorAjarForCourier || doorOpeningMine
        ? (isDay ? 1 : 3)
        : tired
        ? 2
        : (isDay ? 0 : 4);
    sprites.drawFrame(ctx, "workshop_door", doorFrame, 172, 60);

    // Station #7: Furnace Fire at (322, 80) — 1:1 synced left of Anvil!
    const fireBase = isDay ? 0 : 4;
    const fireF = fireBase + (Math.floor(this.time * (isDay ? 5 : 8)) % 4);
    sprites.drawFrame(ctx, "furnace_fire", fireF, 322, 80, { dw: 36, dh: 30 });

    // Station #3: Capstock at (134, 87)
    sprites.drawFrame(ctx, "capstock", this.app.wearingCoat ? 1 : 0, 134, 87);

    // Station #6: Trophy Rack Display Gear (up to 4 recently forged items)
    const gallery = this.app.state.forgedGallery || [];
    const displayGear = gallery.slice(-4);
    for (let i = 0; i < displayGear.length; i++) {
      const [mat, shp] = displayGear[i].split("_");
      const meta = getGearMeta(mat, shp);
      sprites.drawGear(ctx, meta.materialIdx, meta.shapeIdx, 4, 274, 51 + i * 8, { dw: 32, dh: 16 });
    }

    // Station #5 & #4: Two-Pemaloe Doorway Chest Handoff (Point 22)!
    if (this.deliveryCameo) {
      const dc = this.deliveryCameo;
      const t = dc.timer;

      // 1. Outside Courier Pemaloe appears inside open doorway (0.45..2.32s), receives chest, runs off outside!
      if (t >= 0.45 && t <= 2.32) {
        let outX = 180;
        let outY = 109;
        let outFrame = 0;
        let outAlpha = 1;
        let outScale = 0.88;
        let outFlip = false;
        let carryingChest = false;

        if (t < 0.78) {
          // Steps up into open doorway from outside
          const p = (t - 0.45) / 0.33;
          outX = Math.round(176 + p * 6);
          outY = Math.round(105 + p * 5);
          outScale = 0.72 + p * 0.16;
          outAlpha = Math.min(1, p * 1.4);
          outFrame = 2;
        } else if (t < 1.55) {
          // Receives chest & celebrates (or sweats on defective)
          outX = 182;
          const hop = dc.bestQuality === "defective" ? 0 : Math.abs(Math.sin((t - 0.78) * 14)) * (dc.bestQuality === "masterwork" ? 6 : 3.5);
          outY = Math.round(110 - hop);
          outFrame = dc.bestQuality === "defective" ? 3 : 2;
          carryingChest = t >= 1.05;
        } else {
          // Runs off outside through doorway carrying the Delivery Chest!
          const p = Math.min(1, (t - 1.55) / 0.77);
          outX = Math.round(182 - p * 10);
          outY = Math.round(110 - p * 14 - Math.abs(Math.sin(p * Math.PI * 3)) * 4);
          outScale = Math.max(0.55, 0.88 - p * 0.33);
          outAlpha = Math.max(0, 1 - p * 1.15);
          outFrame = 2;
          outFlip = true;
          carryingChest = true;
        }

        // Clip outside courier cleanly inside doorway arch so they look genuinely outside!
        ctx.save();
        ctx.beginPath();
        ctx.rect(174, 62, 34, 68);
        ctx.clip();
        sprites.drawFrame(ctx, "pemaloe", outFrame, outX, outY, {
          dw: Math.round(24 * outScale),
          dh: Math.round(24 * outScale),
          alpha: outAlpha,
          flipX: outFlip,
        });
        if (carryingChest) {
          sprites.drawFrame(ctx, "delivery_chest", 0, outX + 4, outY - 7, {
            dw: Math.round(16 * outScale),
            dh: Math.round(14 * outScale),
            alpha: outAlpha,
          });
        }
        ctx.restore();
      }

      // 2. Inside Shop Pemaloe carries Delivery Chest from stool (228,104) to doorway (202,113), hands off, hops back!
      let inX = 228;
      let inY = 104;
      let inFrame = 0;
      let inFlip = false;
      let showChest = false;
      let chestX = 0;
      let chestY = 0;

      if (t < 0.75) {
        const p = t / 0.75;
        inX = Math.round(228 + (202 - 228) * p);
        inY = Math.round(104 + (113 - 104) * p - Math.abs(Math.sin(p * Math.PI * 3)) * 5);
        inFrame = 2;
        inFlip = true;
        showChest = true;
        chestX = inX - 9;
        chestY = inY + 4;
      } else if (t < 1.08) {
        // Passing Delivery Chest across doorway threshold!
        const p = (t - 0.75) / 0.33;
        inX = 202;
        inY = 113;
        inFrame = 2;
        inFlip = true;
        showChest = true;
        chestX = Math.round(193 + (184 - 193) * p);
        chestY = Math.round(115 - Math.sin(p * Math.PI) * 5);
      } else if (t < 2.05) {
        // Waves happily at doorway while outside courier runs off!
        inX = 202;
        inY = Math.round(113 - Math.abs(Math.sin((t - 1.08) * 10)) * 3);
        inFrame = dc.bestQuality === "defective" ? 3 : 2;
        inFlip = true;
      } else {
        // Hops back to the oak stool
        const p = Math.min(1, (t - 2.05) / (dc.duration - 2.05));
        inX = Math.round(202 + (228 - 202) * p);
        inY = Math.round(113 + (104 - 113) * p - Math.abs(Math.sin(p * Math.PI * 3)) * 5);
        inFrame = 2;
        inFlip = false;
      }

      sprites.drawFrame(ctx, "pemaloe", inFrame, inX, inY, { flipX: inFlip });
      if (showChest) {
        sprites.drawFrame(ctx, "delivery_chest", 0, chestX, chestY, { dw: 16, dh: 14 });
      }
    } else {
      const pemFrame = this.pemaloeHop > 0 ? 2 : (Math.floor(this.time / BEAT_SEC) % 2);
      sprites.drawFrame(ctx, "pemaloe", pemFrame, 228, 104);
    }

    // Station #6: Galon-chan floating at (276, 73)
    const galBob = Math.round(Math.sin((this.time / BEAT_SEC) * Math.PI) * 2.2);
    let galFrame = Math.floor(this.time / BEAT_SEC) % 2;
    if (this.galonMood === "happy") galFrame = 2 + (Math.floor(this.time * 6) % 2);
    else if (this.galonMood === "surprised") galFrame = 4;
    else if (this.galonMood === "angry") galFrame = 5 + (Math.floor(this.time * 8) % 2);
    sprites.drawFrame(ctx, `galon_${coatSuffix}`, galFrame, 276, 73 + galBob);

    this._drawKaelaSprite(ctx, sprites, coatSuffix, this.y);

    if (tired && this.state !== "sleeping" && this.state !== "bed_enter") {
      const zf = Math.floor(this.time * 2.5) % 4;
      sprites.drawFrame(ctx, "zzz_fx", zf, Math.round(this.x + 6), this.y - 4);
    }
  }

  _renderFarmRoom(ctx, sprites, isDay, phase, coatSuffix) {
    sprites.drawFrame(ctx, isDay ? "backyard_farm_bg_day" : "backyard_farm_bg_night", 0, 0, 0);
    if (phase.tint === "afternoon") {
      ctx.fillStyle = "rgba(255, 168, 72, 0.12)";
      ctx.fillRect(0, 0, 320, 180);
    }

    // Galon-chan keeping Kaela company near the house & garden!
    const galBob = Math.round(Math.sin((this.time / BEAT_SEC) * Math.PI) * 2.2);
    const galFrame = Math.floor(this.time / BEAT_SEC) % 2;
    sprites.drawFrame(ctx, `galon_${coatSuffix}`, galFrame, 206, 56 + galBob);

    // Draw Kaela behind the raised garden bed
    this._drawKaelaSprite(ctx, sprites, coatSuffix, 78);

    // Draw all 6 interactive Farm Plots stretching LEFT of the house!
    const plots = this.app.state.farmPlots || [];
    const activeSt = this.getActiveStation();
    for (let i = 0; i < FARM_PLOT_XS.length; i++) {
      const px = FARM_PLOT_XS[i];
      const py = 126;
      const plot = plots[i];
      let tile = 1;
      if (plot) {
        if (plot.state === "weeds") tile = 0;
        else if (plot.state === "dirt") tile = 1;
        else if (!plot.crop) tile = 2;
        else {
          const def = CROPS[plot.crop];
          if (def && plot.stage >= def.growDays) tile = def.tileIdx;
          else tile = plot.stage <= 0 ? 3 : 4;
        }
      }
      sprites.drawFrame(ctx, "farm_tiles", tile, px, py);
      if (plot && plot.watered && plot.crop) {
        sprites.drawFrame(ctx, "farm_tiles", 9, px, py);
      }
      if (activeSt && activeSt.plotIdx === i) {
        ctx.strokeStyle = "#ffe074";
        ctx.lineWidth = 1;
        ctx.strokeRect(px - 0.5, py + 8.5, 25, 16);
      }
    }
  }

  _renderBasementRoom(ctx, sprites, coatSuffix) {
    sprites.drawFrame(ctx, "basement_enchant_bg", 0, 0, 0);

    const shelves = Math.min(BOOKSHELF_MAX, this.app.state.bookshelves || 0);
    for (let i = 0; i < shelves; i++) {
      const [bx, by] = BOOKSHELF_SLOTS[i];
      sprites.drawFrame(ctx, "bookshelf_prop", 0, bx, by);
    }

    const ef = Math.floor(this.time * 5.5) % 4;
    sprites.drawFrame(ctx, "enchant_table", ef, 136, 94);

    const activeSt = this.getActiveStation();
    const gf = activeSt && activeSt.id === "grindstone" ? (Math.floor(this.time * 8) % 2) : 0;
    sprites.drawFrame(ctx, "grindstone_prop", gf, 70, 108);

    const galBob = Math.round(Math.sin((this.time / BEAT_SEC) * Math.PI) * 2.2);
    sprites.drawFrame(ctx, `galon_${coatSuffix}`, 2 + (Math.floor(this.time * 4) % 2), 112, 60 + galBob);

    this._drawKaelaSprite(ctx, sprites, coatSuffix, 88);
  }

  // ==================== 1280x720 RAZOR-SHARP UI OVERLAY ====================

  renderUI(uiCtx) {
    if (this.transitionActive || this.app.hasOpenModal()) return;

    const compact = this.app.isCompactPortrait();
    const verb = compact ? "TAP" : "SPACE";
    const camOff = this.room === "workshop" ? Math.round(this.camX) : 0;

    // World-anchored floating texts follow Workshop scroll!
    uiCtx.save();
    if (camOff !== 0) uiCtx.translate(-camOff * 4, 0);
    this.particles.renderTextsUI(uiCtx, compact ? 1.32 : 1);
    uiCtx.restore();

    const phase = getDayPhaseMeta(this.app.state.slotsUsed);
    const tired = phase.tired;

    // 1. Contextual Floating Station Prompt
    if (!["forge_prep", "bed_enter", "bed_wake", "coat_swap", "door_exit"].includes(this.state)) {
      if (this.state === "sleeping") {
        this._drawPromptUI(
          uiCtx, (46 - camOff) * 4, 72 * 4,
          `RESTING → DAY ${this.app.state.dayNumber + 1}`,
          `${verb}  •  Wake Up`, "#e2c8ff", compact ? 1.28 : 1
        );
      } else {
        const st = this.getActiveStation();
        if (st) {
          let act = `${verb}  •  ${st.action}`;
          let accent = "#84e8ff";
          if (this.room === "farm") {
            if (st.id === "farm_door") { act = `${verb}  •  Return to Workshop`; accent = "#84e8ff"; }
            else if (st.id === "farm_chest") { act = `${verb}  •  Open Chest & Tools`; accent = "#84e8ff"; }
            else if (st.id === "kitchen") { act = `${verb}  •  Cook Meals & Pick Seed`; accent = "#ffe074"; }
            else if (st.plotIdx !== undefined) {
              const meta = this._getFarmPlotActionLabel(this.app.state.farmPlots[st.plotIdx]);
              act = `${verb}  •  ${meta.main}`;
              accent = meta.tone === "ready-gold" ? "#ffe074" : "#84e8ff";
            }
          } else if (this.room === "basement") {
            if (st.id === "base_stairs") { act = `${verb}  •  Up to Workshop`; accent = "#84e8ff"; }
            else if (st.id === "grindstone") { act = `${verb}  •  Disenchant or Salvage Scrap`; accent = "#ffe074"; }
            else if (st.id === "enchant_table") { act = `${verb}  •  Enchant Gear (${this.app.state.bookshelves}/${BOOKSHELF_MAX} Shelves)`; accent = "#d8a8ff"; }
            else if (st.id === "book_desk") { act = `${verb}  •  Apply Books (${this.app.state.books.length})`; accent = "#84e8ff"; }
          } else {
            if (st.id === "bed") {
              if (this.app.wearingCoat) { act = "Hang Coat on Capstock First"; accent = "#ff9b54"; }
              else { act = `${verb}  •  Sleep to Day ${this.app.state.dayNumber + 1}`; accent = "#e2c8ff"; }
            } else if (st.id === "chest") {
              act = `${verb}  •  Ores, Tools & Gear Stock`;
              accent = "#84e8ff";
            } else if (st.id === "capstock") {
              act = this.app.wearingCoat ? `${verb}  •  Hang Coat Up` : `${verb}  •  Put On Coat`;
              accent = "#ff6b78";
            } else if (st.id === "door") {
              if (tired) { act = "Rest in Bed First"; accent = "#ff7888"; }
              else if (!this.app.wearingCoat) { act = "Put On Coat First"; accent = "#ff9b54"; }
              else { act = `${verb}  •  Choose a Mine`; accent = "#72f2ff"; }
            } else if (st.id === "monitor") {
              act = `${verb}  •  Orders (${this.app.state.orders.length}/8) • Market • Upgrades`;
              accent = "#ffe074";
            } else if (st.id === "galon") {
              act = `${verb}  •  Greet Ga-chan`;
              accent = "#7de8f5";
            } else if (st.id === "anvil") {
              if (tired) { act = `${verb}  •  Repair & Combine Gear`; accent = "#84e8ff"; }
              else { act = `${verb}  •  Forge Gear (Coal: ${this.app.state.inventory.coal || 0})`; accent = "#ffe074"; }
            } else if (st.id === "basement_stairs") {
              act = `${verb}  •  Down to Enchanting Basement`;
              accent = "#d8a8ff";
            } else if (st.id === "farm_door") {
              act = `${verb}  •  Step Out to Farm`;
              accent = "#8ef29c";
            }
          }
          const screenX = (st.x - camOff) * 4;
          if (screenX >= -80 && screenX <= 1360) {
            this._drawPromptUI(uiCtx, screenX, st.promptY * 4, st.label, act, accent, compact ? 1.28 : 1);
          }
        }
      }
    }

    // Floating Delivery Ready indicator above Pemaloe in Workshop!
    if (this.room === "workshop" && this.state !== "sleeping") {
      const delivCnt = this.getDeliverableOrderCount();
      const pemScreenX = (240 - camOff) * 4;
      if (delivCnt > 0 && !this.deliveryCameo && pemScreenX > 40 && pemScreenX < 1240) {
        uiCtx.save();
        const bob = Math.sin(this.time * 6) * 4;
        uiCtx.fillStyle = "#ffe074";
        uiCtx.font = compact ? '900 17px "Chakra Petch", "Segoe UI", sans-serif' : '800 14px "Chakra Petch", "Segoe UI", sans-serif';
        uiCtx.textAlign = "center";
        uiCtx.lineWidth = 4;
        uiCtx.strokeStyle = "#140e1c";
        const txt = `★ ${delivCnt} READY TO SHIP`;
        uiCtx.strokeText(txt, pemScreenX, 98 * 4 + bob);
        uiCtx.fillText(txt, pemScreenX, 98 * 4 + bob);
        uiCtx.restore();
      }

      // Subtle room scroll chevrons so players see the wider workshop extends left/right
      if (!compact) {
        uiCtx.save();
        uiCtx.font = '800 22px "Chakra Petch", "Segoe UI", sans-serif';
        uiCtx.textBaseline = "middle";
        const pulse = 0.42 + 0.25 * Math.sin(this.time * 4);
        uiCtx.fillStyle = `rgba(255, 224, 116, ${pulse})`;
        if (this.camX > 8) {
          uiCtx.textAlign = "left";
          uiCtx.fillText("◀", 14, 360);
        }
        if (this.camX < MAX_CAM_X - 8) {
          uiCtx.textAlign = "right";
          uiCtx.fillText("▶", 1266, 360);
        }
        uiCtx.restore();
      }
    }

    // 2. Morning Ledger Toast
    if (this.morningSlipTimer > 0 && this.morningSlipSummary && this.room === "workshop") {
      const alpha = Math.min(1, this.morningSlipTimer * 1.5);
      uiCtx.save();
      uiCtx.globalAlpha = alpha;
      const bw = compact ? 660 : 540, bh = compact ? 74 : 62;
      const bx = (1280 - bw) / 2, by = compact ? 20 : 72;
      this._roundRect(uiCtx, bx, by, bw, bh, 10);
      uiCtx.fillStyle = "rgba(22, 16, 30, 0.94)";
      uiCtx.fill();
      uiCtx.lineWidth = 2.5;
      uiCtx.strokeStyle = "#ffe074";
      uiCtx.stroke();

      uiCtx.textAlign = "center";
      uiCtx.font = compact ? '700 18px "Silkscreen", "Chakra Petch", sans-serif' : '700 15px "Silkscreen", "Chakra Petch", sans-serif';
      uiCtx.fillStyle = "#ffe074";
      uiCtx.fillText(`DAY ${this.app.state.dayNumber} MORNING`, 640, by + (compact ? 25 : 22));
      uiCtx.font = compact ? '700 17px "Chakra Petch", "Segoe UI", sans-serif' : '700 14px "Chakra Petch", "Segoe UI", sans-serif';
      uiCtx.fillStyle = "#efe2f5";
      uiCtx.fillText(this.morningSlipSummary, 640, by + (compact ? 53 : 45));
      uiCtx.restore();
    }

    if (compact) return;

    // 3. Cozy Dialogue Banner at Bottom
    if (this.bubbleTimer > 0) {
      const alpha = Math.min(1, this.bubbleTimer * 2);
      uiCtx.save();
      uiCtx.globalAlpha = alpha;
      const bw = 920, bh = 44;
      const bx = (1280 - bw) / 2, by = 660;
      this._roundRect(uiCtx, bx, by, bw, bh, 8);
      uiCtx.fillStyle = "rgba(18, 13, 26, 0.92)";
      uiCtx.fill();
      uiCtx.lineWidth = 2;
      uiCtx.strokeStyle = this.room === "basement" ? "#c89bff" : (phase.isDay ? "#ffd474" : "#c88a70");
      uiCtx.stroke();

      uiCtx.fillStyle = "#fff5e2";
      uiCtx.font = '700 15px "Chakra Petch", "Segoe UI", sans-serif';
      uiCtx.textAlign = "center";
      uiCtx.textBaseline = "middle";
      uiCtx.fillText(this.bubbleText, 640, by + bh / 2);
      uiCtx.restore();
    }

    // 4. Clean Top-Left Compact RPG Status Card (XP Level Only per Point 13! Zero Topbar Clutter!)
    uiCtx.save();
    const ox = 14, oy = 12, ow = 456, oh = 50;
    this._roundRect(uiCtx, ox, oy, ow, oh, 8);
    uiCtx.fillStyle = "rgba(18, 13, 26, 0.88)";
    uiCtx.fill();
    uiCtx.strokeStyle = tired ? "#ff7888" : (phase.isDay ? "#e6b85c" : "#b890f0");
    uiCtx.lineWidth = 2;
    uiCtx.stroke();

    uiCtx.textAlign = "left";
    uiCtx.textBaseline = "middle";
    uiCtx.font = '700 13.5px "Chakra Petch", "Segoe UI", sans-serif';
    const repInfo = getReputationInfo(this.app.state.reputation);
    uiCtx.fillStyle = tired ? "#ff8896" : (phase.isDay ? "#ffe074" : "#d8b4ff");
    uiCtx.fillText(
      `${phase.icon} Day ${this.app.state.dayNumber} ${phase.label}  •  ${this.app.state.coins}c  •  Lv ${this.app.state.xpLevel}`,
      ox + 12,
      oy + 17
    );

    // 4-Quarter Day Pips (3 shifts + 1 sleep)
    const used = this.app.state.slotsUsed;
    for (let q = 0; q < 4; q++) {
      const px = ox + ow - 114 + q * 25;
      const py = oy + 10;
      uiCtx.fillStyle = q === 3 ? (tired ? "#e2c8ff" : "#3a2b4d") : (q < used ? "#4e3e5e" : "#ffe074");
      uiCtx.fillRect(px, py, 20, 13);
      uiCtx.strokeStyle = q === 3 ? "#c89bff" : "#ffe074";
      uiCtx.lineWidth = 1.2;
      uiCtx.strokeRect(px, py, 20, 13);
      uiCtx.fillStyle = "#140e1c";
      uiCtx.font = '800 10px "Chakra Petch", "Segoe UI", sans-serif';
      uiCtx.textAlign = "center";
      uiCtx.fillText(q === 3 ? "Z" : String(q + 1), px + 10, py + 7);
    }

    uiCtx.textAlign = "left";
    uiCtx.font = '600 12.5px "Chakra Petch", "Segoe UI", sans-serif';
    uiCtx.fillStyle = "#e8dced";
    const roomTag = this.room === "workshop" ? `${repInfo.title}` : (this.room === "farm" ? "Front-Yard Farm" : "Enchanting Basement");
    uiCtx.fillText(`${roomTag}  •  ${this.getGoalSummary()}`, ox + 12, oy + 36, ow - 24);
    uiCtx.restore();
  }

  _drawPromptUI(uiCtx, cx, y, title, action, accentColor, scale = 1) {
    const bob = Math.sin(this.time * 4.5) * 4;
    const py = Math.max(82, y + bob);
    const f1 = Math.round(12 * scale);
    const f2 = Math.round(15 * scale);

    uiCtx.save();
    uiCtx.font = `700 ${f1}px "Silkscreen", "Chakra Petch", sans-serif`;
    const w1 = uiCtx.measureText(title).width;
    uiCtx.font = `700 ${f2}px "Chakra Petch", "Segoe UI", sans-serif`;
    const w2 = uiCtx.measureText(action).width;
    const w = Math.max(w1, w2) + Math.round(34 * scale);
    const h = Math.round(48 * scale);
    const x = Math.max(16, Math.min(1264 - w, cx - w / 2));

    this._roundRect(uiCtx, x, py - h, w, h, 8);
    uiCtx.fillStyle = "rgba(20, 14, 28, 0.92)";
    uiCtx.fill();
    uiCtx.lineWidth = Math.max(2.5, 2.5 * scale);
    uiCtx.strokeStyle = accentColor;
    uiCtx.stroke();

    uiCtx.textAlign = "center";
    uiCtx.textBaseline = "middle";
    const mid = x + w / 2;
    uiCtx.font = `700 ${f1}px "Silkscreen", "Chakra Petch", sans-serif`;
    uiCtx.fillStyle = accentColor;
    uiCtx.fillText(title, mid, py - h + Math.round(15 * scale));
    uiCtx.font = `700 ${f2}px "Chakra Petch", "Segoe UI", sans-serif`;
    uiCtx.fillStyle = "#ffffff";
    uiCtx.fillText(action, mid, py - h + Math.round(34 * scale));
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

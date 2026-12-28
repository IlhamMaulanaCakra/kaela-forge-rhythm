/**
 * Pure 16-Bit V3 Retro 3-Room Interactive Home & Workshop Hub (320x180 pixel canvas + 1280x720 HD UI!)
 * Walkable Pixel Rooms (ZERO day-slot cost for Backyard Farm & Basement Enchanting Room!):
 *   1. Main Workshop (`room = "workshop"`):
 *      Bed (1/4 Sleep), Capstock (Coat), Front Door (Mines), Monitor (Orders/Market/Shop),
 *      Cellar Trapdoor (Basement), Galon-chan & Trophy Rack, Anvil (Forge Queue), Backyard Edge!
 *   2. Backyard Farm (`room = "farm"`):
 *      Back Door (Workshop), 6 Interactive MC Farm Plots (Shovel weeds -> Hoe till -> Plant Seeds -> Water -> Harvest!),
 *      Outdoor Farm Kitchen Stove (Cook & Eat Shift Food Buffs + Select Seed!).
 *   3. Basement Enchanting Room (`room = "basement"`):
 *      Cellar Ladder (Workshop), Animated MC Enchanting Table surrounded by 0..15 progressive Bookshelves,
 *      Lapis & Enchanted Book Pedestal (Apply Market Enchanted Books!).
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
  getGearStageForQuality,
  getReputationInfo,
  getSpareToolAdvice,
} from "./gameData.js";

const WORKSHOP_STATIONS = [
  { id: "bed",      x: 40,  minX: 16,  maxX: 68,  promptY: 84, label: "COZY BED",                 action: "SPACE  •  Sleep (1/4 Day)" },
  { id: "capstock", x: 88,  minX: 69,  maxX: 103, promptY: 78, label: "CAPSTOCK (COAT STAND)",    action: "SPACE  •  Put On Coat" },
  { id: "door",     x: 124, minX: 104, maxX: 144, promptY: 56, label: "WORKSHOP FRONT DOOR",      action: "SPACE  •  Choose Mine!" },
  { id: "monitor",  x: 164, minX: 145, maxX: 184, promptY: 88, label: "ORDERS, MARKET & SHOP",    action: "SPACE  •  Open Ledger" },
  { id: "galon",    x: 202, minX: 185, maxX: 218, promptY: 46, label: "TROPHY RACK & GALON-CHAN", action: "SPACE  •  Practice / Greet" },
  { id: "anvil",    x: 246, minX: 219, maxX: 280, promptY: 94, label: "ANVIL & FORGE",            action: "SPACE  •  Plan Forge Queue!" },
];

const FARM_PLOT_XS = [76, 104, 132, 160, 188, 216]; // 6 plots of 24x24 inside garden bed (y=127)
const FARM_STATIONS = [
  { id: "farm_door", x: 32, minX: 8, maxX: 62, promptY: 72, label: "BACK DOOR", action: "SPACE  •  Enter Workshop" },
  ...FARM_PLOT_XS.map((px, idx) => ({
    id: `plot_${idx}`,
    plotIdx: idx,
    x: px + 12,
    minX: px - 2,
    maxX: px + 26,
    promptY: 112,
    label: `FARM PLOT #${idx + 1}`,
    action: "SPACE  •  Tend Plot",
  })),
  { id: "kitchen", x: 282, minX: 252, maxX: 312, promptY: 86, label: "FARM KITCHEN & SEEDS", action: "SPACE  •  Cook Food / Seeds" },
];

const BASEMENT_STATIONS = [
  { id: "base_stairs",   x: 32,  minX: 6,   maxX: 58,  promptY: 66, label: "CELLAR LADDER",          action: "SPACE  •  Climb to Workshop" },
  { id: "grindstone",    x: 86,  minX: 60,  maxX: 112, promptY: 92, label: "GRINDSTONE",             action: "SPACE  •  Disenchant / Salvage" },
  { id: "enchant_table", x: 162, minX: 114, maxX: 220, promptY: 74, label: "MC ENCHANTING TABLE",    action: "SPACE  •  Enchant Gear / Shelves" },
  { id: "book_desk",     x: 272, minX: 222, maxX: 312, promptY: 92, label: "ENCHANTED BOOK PEDESTAL",action: "SPACE  •  Apply Market Books" },
];

// Coordinates for up to 15 progressive Minecraft Bookshelves around the Basement Enchanting Table!
const BOOKSHELF_SLOTS = [
  [86, 102], [210, 102], [110, 102], [186, 102], [134, 80],
  [162, 80], [86, 78],   [210, 78],  [110, 78],  [186, 78],
  [86, 54],  [210, 54],  [110, 54],  [186, 54],  [148, 54],
];

const SLEEP_QUIPS = [
  "Even a legendary blacksmith takes her 1/4 rest... Zzz...",
  "No sleep? Nah — 1/4 nap keeps the hammer clanks crispy!",
  "Dreaming of Ancient Debris veins and Fortune III drops...",
  "Zzz... clank... clank... mine... torch... tssss...",
];

const GALON_QUIPS = [
  "Galon-chan reminds you: forge at least 1 spare Pickaxe so you never break mid-mine!",
  "Ga-chan bobs happily! Hand forged orders to the Pemaloe Courier to earn Coins & Reputation!",
  "Mine Coal, Lapis & Quartz for XP — use the Basement Grindstone to salvage Broken Scrap!",
];

export class HubScene {
  constructor(app) {
    this.app = app;
    this.particles = new ParticleSystem();
    this.time = 0;

    this.room = "workshop"; // "workshop" | "farm" | "basement"
    this.x = 46;
    this.y = 88;
    this.facing = 1;
    this.state = "idle"; // idle | walk | quirk | coat_swap | bed_enter | sleeping | bed_wake | door_exit | forge_prep
    this.stateTime = 0;
    this.idleQuirkTimer = 4.5;
    this.quirkKind = 0;

    this.walkSpeed = 78;
    this.footstepAccum = 0;
    this.emberAccum = 0;

    this.clickTargetX = null;
    this.clickStation = null;

    this.pemaloeHop = 0;
    this.deliveryCameo = null; // { timer, duration, item, coins, repDelta, quality, client, coinPopped }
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
      this.facing = 1;
      this.state = "bed_wake";
      this.stateTime = 0;
      this.morningSlipTimer = 6.2;
      this.morningSlipSummary = `${orderCount} Active Order${orderCount === 1 ? "" : "s"}  •  ${this.app.state.inventory.coal || 0} Coal Fuel  •  3/4 Actions Ready!`;
      this.galonMood = "happy";
      this.galonMoodTimer = 3.0;
      this.showBubble(
        `Day ${this.app.state.dayNumber} Morning! Check Orders/Market, tend the Backyard Farm (free!), or wear Coat to Mine!`,
        6.2
      );
      return;
    }

    if (fromStageResult && fromStageResult.stage === "mining") {
      this.x = 124;
      this.facing = 1;
      this.galonMood = fromStageResult.rank === "C" ? "angry" : "happy";
      this.galonMoodTimer = 3.2;
      this.particles.spawnSparkles(124, 110, 12, 34, 24);
      const xpNote = fromStageResult.xpGained > 0 ? ` (+${fromStageResult.xpGained} XP)` : "";
      const fullNote = fromStageResult.endedByFullBag ? "Backpack filled! " : "";
      if (slotsLeft <= 0) {
        this.showBubble(
          `${fullNote}Stored ${fromStageResult.bagCount} ores${xpNote}! 3/4 day spent — hang Coat & take 1/4 Sleep (or visit Farm/Basement free)!`,
          6.2
        );
      } else {
        this.showBubble(
          `${fullNote}Stored ${fromStageResult.bagCount} ores${xpNote}! ${slotsLeft} action${slotsLeft === 1 ? "" : "s"} left today.`,
          5.8
        );
      }
      return;
    }

    if (fromStageResult && fromStageResult.stage === "forge") {
      this.x = 236;
      this.facing = -1;
      this.galonMood = fromStageResult.rank === "C" ? "angry" : "happy";
      this.galonMoodTimer = 3.4;
      if (fromStageResult.forgedCount > 0) this.particles.spawnSparkles(202, 72, 16, 48, 26);
      const xpNote = fromStageResult.xpGained > 0 ? ` +${fromStageResult.xpGained} XP` : "";
      const delivReady = this.getDeliverableOrderCount();
      const delivHint = delivReady > 0 ? ` • ${delivReady} ready for Pemaloe Courier!` : "";
      const brokeHint = fromStageResult.brokenCount > 0 ? ` (${fromStageResult.brokenCount} broken → Basement Grindstone)` : "";
      if (slotsLeft <= 0) {
        this.showBubble(
          `Stored ${fromStageResult.forgedCount}/${fromStageResult.targetCount} gear in Chest!${xpNote}${delivHint}${brokeHint} — 3/4 day done!`,
          6.4
        );
      } else {
        this.showBubble(
          `Stored ${fromStageResult.forgedCount}/${fromStageResult.targetCount} gear in Chest!${xpNote}${delivHint}${brokeHint}`,
          5.8
        );
      }
      return;
    }

    this.x = 160;
    this.facing = 1;
    const phase = getDayPhaseMeta(this.app.state.slotsUsed);
    this.showBubble(
      phase.tired
        ? `Day ${this.app.state.dayNumber} Bedtime — 3/4 actions spent! Farm/Basement are free, then Sleep in Bed.`
        : `Day ${this.app.state.dayNumber} (${phase.label}) — ${slotsLeft}/${ACTIONS_PER_DAY} actions left • ${orderCount} orders waiting.`,
      4.5
    );
  }

  switchRoom(targetRoom) {
    if (this.transitionActive || this.state === "sleeping" || this.state === "bed_enter") return;
    if (!["workshop", "farm", "basement"].includes(targetRoom)) return;
    if (this.room === targetRoom) return;

    this.clickTargetX = null;
    this.clickStation = null;
    this.state = "idle";
    this.stateTime = 0;
    this.room = targetRoom;
    this.particles.clear();
    this.app.audio.playDoorOpen();

    if (targetRoom === "farm") {
      this.x = 46;
      this.facing = 1;
      const sh = this.app.getEquippedTool("shovel");
      const ho = this.app.getEquippedTool("hoe");
      this.showBubble(
        `Backyard Farm (0 Day Cost)! Shovel clears weeds (${sh.durability}d), Hoe tills dirt (${ho.durability}d) — tap any plot or Oven!`,
        5.0
      );
    } else if (targetRoom === "basement") {
      this.x = 50;
      this.facing = 1;
      this.showBubble(
        `Underground Enchanting Cellar (0 Day Cost)! Level ${this.app.state.xpLevel} • ${this.app.state.inventory.lapis || 0} Lapis • ${this.app.state.bookshelves}/${BOOKSHELF_MAX} Bookshelves.`,
        5.0
      );
    } else {
      this.x = 164;
      this.facing = 1;
      this.showBubble("Back inside Kaela's Workshop!", 2.5);
    }
    this.app.updateToolbarUI();
  }

  beginMineExit(mineId, options = {}) {
    if (this.transitionActive) return;
    this.room = "workshop";
    this.clickTargetX = null;
    this.clickStation = null;
    this.x = 124;
    this.facing = 1;
    this.state = "door_exit";
    this.stateTime = 0;
    this.transitionTarget = "mining";
    this.transitionPayload = { mineId, options };
    this.app.audio.playDoorOpen();
    this.galonMood = "happy";
    this.galonMoodTimer = 2.0;
    this.particles.spawnSparkles(124, 96, 12, 30, 36);
    this.showBubble(`Heading to ${mineId.toUpperCase()}${options.doubleTime ? " (2× DOUBLE-TIME!)" : ""}!`, 2.0);
  }

  beginForgeLaunch(queue, options = {}) {
    if (this.transitionActive) return;
    this.room = "workshop";
    this.clickTargetX = null;
    this.clickStation = null;
    this.x = 236;
    this.facing = 1;
    this.state = "forge_prep";
    this.stateTime = 0;
    this.transitionTarget = "forge";
    this.transitionPayload = { queue, options };
    this.galonMood = "happy";
    this.galonMoodTimer = 2.0;
    this.app.audio.playHammerClank("perfect");
    this.particles.spawnSparks(246, 118, 12, "perfect");
    const rushNote = options.doubleTime || queue.length > 4 ? " (2× RUSH!)" : "";
    this.showBubble(`Firing up the Forge for ${queue.length} piece${queue.length === 1 ? "" : "s"}${rushNote}!`, 1.8);
  }

  getDeliverableOrderCount() {
    const orders = this.app.state.orders || [];
    const items = this.app.state.gearItems || [];
    return orders.filter((o) => items.some((g) => doesGearMatchOrder(g, o))).length;
  }

  /**
   * Triggers a live Front-Door Pemaloe Courier hand-off & reaction cameo right inside the Workshop Hub!
   */
  playDeliveryCameo({ order, item, coins, repDelta, quality }) {
    this.room = "workshop";
    this.deliveryCameo = {
      timer: 0,
      duration: 2.55,
      order,
      item,
      coins,
      repDelta,
      quality: quality || "standard",
      coinPopped: false,
    };
    this.pemaloeHop = 1.2;
    this.galonMood = quality === "defective" ? "surprised" : "happy";
    this.galonMoodTimer = 2.8;
    const meta = getGearMeta(item.material, item.shape);
    const repStr = repDelta >= 0 ? `+${repDelta} Rep` : `${repDelta} Rep`;
    if (quality === "masterwork") {
      this.showBubble(`Pemaloe Courier cheered! Delivered ★ MASTERWORK ${meta.name} to ${order.client} for +${coins}c (${repStr})!`, 5.2);
    } else if (quality === "defective") {
      const pct = Math.round((item.defectPenalty || 0.25) * 100);
      this.showBubble(`Pemaloe sweated! ${order.client} accepted Defective ${meta.name} (-${pct}%) for +${coins}c (${repStr}).`, 5.2);
    } else {
      this.showBubble(`Pemaloe Courier delivered ${meta.name} to ${order.client} for +${coins}c (${repStr})!`, 4.8);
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
        ? `Backyard Farm (Free!) • ${ripe} Mature Crop${ripe === 1 ? "" : "s"} Ready to Harvest!`
        : `Backyard Farm (Free!) • Selected: ${seedName} (${seedCnt}) • Tap plots to tend!`;
    }
    if (this.room === "basement") {
      return `Enchanting Room (Free!) • Lv ${this.app.state.xpLevel} • ${this.app.state.inventory.lapis || 0} Lapis • ${this.app.state.bookshelves}/${BOOKSHELF_MAX} Shelves`;
    }

    const slotsLeft = this.app.getActionsLeft();
    const buff = this.app.state.activeBuff ? ` • Buff: ${Object.values(FOODS).find((f) => f.buffId === this.app.state.activeBuff)?.name || "Food"}` : "";
    const delivReady = this.getDeliverableOrderCount();
    if (delivReady > 0) {
      return `📦 ${delivReady} Order${delivReady === 1 ? "" : "s"} Ready! Hand to Pemaloe Courier (Orders) for Coins!`;
    }
    const spareAdv = getSpareToolAdvice(this.app.state);
    if (spareAdv && spareAdv.level === "urgent") {
      const pick = this.app.getEquippedTool("pickaxe");
      return pick.material === "wood"
        ? "⚠ On Wood Backup Pickaxe — Forge or Buy a Pickaxe!"
        : `⚠ Pickaxe low (${pick.durability}/${pick.maxDurability}) & NO spare — Repair or Forge!`;
    }
    if (slotsLeft <= 0) {
      return this.app.wearingCoat
        ? "3/4 Day Done! Hang Coat → Sleep in Bed (1/4 Rest)!"
        : `3/4 Day Done! Sleep in Bed (1/4) for Day ${this.app.state.dayNumber + 1}!`;
    }
    const coal = this.app.state.inventory.coal || 0;
    const craftableOrders = this.app.state.orders.filter((o) => this.app.canCraftOrder(o)).length;
    if (craftableOrders > 0) {
      return `${slotsLeft}/${ACTIONS_PER_DAY} Act • ${craftableOrders} Craftable Order${craftableOrders === 1 ? "" : "s"} • Coal: ${coal}${buff}`;
    }
    return `${slotsLeft}/${ACTIONS_PER_DAY} Act • Coal: ${coal} • Lv ${this.app.state.xpLevel} XP${buff}`;
  }

  _getFarmPlotActionLabel(plot) {
    if (!plot) return { sub: "PLOT", main: "TEND", tone: "" };
    if (plot.state === "weeds") return { sub: "SHOVEL", main: "CLEAR WEEDS", tone: "ready-gold" };
    if (plot.state === "dirt") return { sub: "HOE", main: "TILL SOIL", tone: "ready-gold" };
    if (plot.state === "tilled" && !plot.crop) {
      const c = CROPS[this.app.selectedSeed];
      const cnt = this.app.state.seeds?.[this.app.selectedSeed] || 0;
      return { sub: `PLANT (${cnt})`, main: cnt > 0 ? `PLANT ${c.name.toUpperCase()}` : "BUY SEEDS", tone: cnt > 0 ? "ready-cyan" : "" };
    }
    const def = CROPS[plot.crop];
    if (def && plot.stage >= def.growDays) {
      return { sub: "MATURE!", main: `HARVEST ${def.name.toUpperCase()}`, tone: "ready-gold" };
    }
    if (!plot.watered) return { sub: def?.name.toUpperCase() || "CROP", main: "WATER PLOT", tone: "ready-cyan" };
    return { sub: def?.name.toUpperCase() || "CROP", main: "WATERED ✓", tone: "" };
  }

  getPrimaryActionMeta() {
    if (this.state === "sleeping") return { sub: "1/4 SLEEP", main: "WAKE UP!", tone: "ready-gold" };
    const st = this.getActiveStation();
    if (!st) return { sub: this.room.toUpperCase(), main: "EMOTE", tone: "" };

    if (this.room === "farm") {
      if (st.id === "farm_door") return { sub: "BACK DOOR", main: "TO WORKSHOP", tone: "ready-cyan" };
      if (st.id === "kitchen") return { sub: "FARM STOVE", main: "COOK / SEEDS", tone: "ready-gold" };
      if (st.plotIdx !== undefined) return this._getFarmPlotActionLabel(this.app.state.farmPlots[st.plotIdx]);
      return { sub: "FARM", main: "TEND", tone: "" };
    }
    if (this.room === "basement") {
      if (st.id === "base_stairs") return { sub: "LADDER", main: "TO WORKSHOP", tone: "ready-cyan" };
      if (st.id === "grindstone") return { sub: "GRINDSTONE", main: "SALVAGE / XP", tone: "ready-gold" };
      if (st.id === "enchant_table") return { sub: "ENCHANTING", main: "OPEN TABLE", tone: "ready-gold" };
      if (st.id === "book_desk") return { sub: "BOOKS", main: "APPLY BOOKS", tone: "ready-cyan" };
      return { sub: "BASEMENT", main: "INSPECT", tone: "" };
    }

    const tired = this.app.getActionsLeft() <= 0;
    if (st.id === "bed") {
      if (this.app.wearingCoat) return { sub: "COZY BED", main: "HANG COAT 1ST", tone: "" };
      return { sub: "1/4 SLEEP", main: `SLEEP → DAY ${this.app.state.dayNumber + 1}`, tone: "ready-gold" };
    }
    if (st.id === "capstock") return { sub: "CAPSTOCK", main: this.app.wearingCoat ? "HANG COAT" : "WEAR COAT", tone: "ready-gold" };
    if (st.id === "door") {
      if (tired) return { sub: "FRONT DOOR", main: "TOO TIRED!", tone: "" };
      if (!this.app.wearingCoat) return { sub: "FRONT DOOR", main: "NEED COAT!", tone: "" };
      return { sub: "FRONT DOOR", main: "CHOOSE MINE!", tone: "ready-cyan" };
    }
    if (st.id === "monitor") return { sub: "LEDGER", main: `ORDERS / MARKET`, tone: "ready-gold" };
    if (st.id === "galon") return { sub: "GALON-CHAN", main: "GREET / PRAC", tone: "ready-cyan" };
    if (st.id === "anvil") {
      if (tired) return { sub: "ANVIL (FREE)", main: "REPAIR / COMBINE", tone: "ready-cyan" };
      return { sub: "ANVIL & FORGE", main: "FORGE / REPAIR", tone: "ready-gold" };
    }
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
    if (code === "KeyV") {
      this.app.audio.playUISelect(true);
      this.app.openSpriteViewer();
      return;
    }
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
    if (code === "Digit1") { this.switchRoom("workshop"); return; }
    if (code === "Digit2") { this.switchRoom("farm"); return; }
    if (code === "Digit3") { this.switchRoom("basement"); return; }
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

    // Direct tap on Workshop Floor Cellar Trapdoor -> Basement Enchanting Room!
    if (this.room === "workshop" && px >= 178 && px <= 220 && py >= 140) {
      this.switchRoom("basement");
      return;
    }

    const clampedX = Math.max(24, Math.min(286, px));
    let targetStation = null;
    if (py >= 26) {
      for (const s of this._getCurrentStations()) {
        if (px >= s.minX && px <= s.maxX) {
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
    this.clickTargetX = Math.max(24, Math.min(286, px));
    this.clickStation = null;
  }

  _wakeFromBed() {
    this.state = "bed_wake";
    this.stateTime = 0;
    this.app.audio.playUISelect(true);

    const report = this.app.advanceToNextMorning();
    this.morningSlipTimer = 6.2;
    const expNote = report.expiredCount > 0 ? ` • ${report.expiredCount} exp` : "";
    const cropNote = report.maturedCrops > 0 ? ` • ${report.maturedCrops} crops ready!` : "";
    this.morningSlipSummary = `+${report.addedCount} Orders${expNote}${cropNote} • Market restocked!`;
    this.galonMood = "happy";
    this.galonMoodTimer = 3.0;
    this.showBubble(
      `Good morning, Day ${this.app.state.dayNumber}! +${report.addedCount} new requests (${this.app.state.orders.length}/8), fresh Market books${cropNote}`,
      5.8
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

    // Backyard Farm interactions (0 Day Cost!)
    if (this.room === "farm") {
      if (station.id === "farm_door") {
        this.switchRoom("workshop");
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

    // Basement Enchanting Room interactions (0 Day Cost!)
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

    // Main Workshop interactions
    const tired = this.app.getActionsLeft() <= 0;
    if (station.id === "bed") {
      if (this.app.wearingCoat) {
        this.app.audio.playUISelect(false);
        this.galonMood = "surprised";
        this.galonMoodTimer = 2.2;
        this.particles.spawnText("HANG COAT FIRST!", 88, 74, "#ff9b54");
        this.showBubble("Too hot to sleep in my coat — hang it on the Capstock right next to the bed first!", 4.4);
        return;
      }
      this.x = 46;
      this.facing = -1;
      this.state = "bed_enter";
      this.stateTime = 0;
      this.app.audio.playUISelect(false);
      this.showBubble(
        `${SLEEP_QUIPS[this.sleepQuipIdx % SLEEP_QUIPS.length]} (Tap/SPACE to wake up on Day ${this.app.state.dayNumber + 1}!)`,
        5.5
      );
      this.sleepQuipIdx++;
    } else if (station.id === "capstock") {
      this.x = 88;
      this.facing = -1;
      this.state = "coat_swap";
      this.stateTime = 0;
      this.app.audio.playUISelect(true);
      this.particles.spawnSparkles(88, 114, 7, 22, 28);
    } else if (station.id === "door") {
      if (tired) {
        this.app.audio.playDoorLocked();
        this.galonMood = "angry";
        this.galonMoodTimer = 2.4;
        this.particles.spawnText("NEED 1/4 SLEEP!", 124, 62, "#ff7888");
        this.showBubble("3/4 daily actions used! Hang Coat & Sleep in Bed (Backyard Farm & Basement are still free!).", 4.8);
        return;
      }
      if (!this.app.wearingCoat) {
        this.app.audio.playDoorLocked();
        this.galonMood = "surprised";
        this.galonMoodTimer = 2.4;
        this.particles.spawnText("PUT ON COAT FIRST!", 106, 68, "#ff9b54");
        this.showBubble("Grab my long coat from the Capstock before heading into the mines!", 4.6);
        return;
      }
      this.app.audio.playUISelect(true);
      this.app.openMineModal();
    } else if (station.id === "monitor") {
      this.pemaloeHop = 0.78;
      this.app.audio.playUISelect(true);
      this.particles.spawnSparkles(162, 108, 8, 20, 18);
      this.app.openLedgerModal("orders");
    } else if (station.id === "galon") {
      this.app.settings.practiceMode = !this.app.settings.practiceMode;
      this.app.saveSettings();
      this.app.updateToolbarUI();
      this.app.audio.playUISelect(this.app.settings.practiceMode);
      this.galonMood = tired ? "angry" : (this.galonQuipIdx % 3 === 2 ? "angry" : "happy");
      this.galonMoodTimer = 2.6;
      this.particles.spawnSparkles(202, 92, 8, 34, 22);
      const q = tired
        ? "Ga-chan says: 3/4 day is over! Hang up your coat & take your 1/4 sleep!"
        : GALON_QUIPS[this.galonQuipIdx % GALON_QUIPS.length];
      this.galonQuipIdx++;
      this.showBubble(`Practice Mode ${this.app.settings.practiceMode ? "ON" : "OFF"}!  —  ${q}`, 4.0);
    } else if (station.id === "anvil") {
      if (tired) {
        // Still allow Anvil Repair & Combine (0 day cost!) even when tired!
        this.app.audio.playUISelect(true);
        this.app.openForgeModal(null, "repair");
        return;
      }
      this.app.audio.playUISelect(true);
      this.app.openForgeModal();
    }
  }

  update(dt, keys) {
    this.time += dt;
    this.stateTime += dt;
    if (this.pemaloeHop > 0) this.pemaloeHop = Math.max(0, this.pemaloeHop - dt);
    if (this.deliveryCameo) {
      const dc = this.deliveryCameo;
      dc.timer += dt;
      if (!dc.coinPopped && dc.timer >= 0.72) {
        dc.coinPopped = true;
        const color = dc.quality === "masterwork" ? "#ffe074" : dc.quality === "defective" ? "#ff9b54" : "#84e8ff";
        const repTxt = dc.repDelta >= 0 ? `+${dc.repDelta} REP` : `${dc.repDelta} REP`;
        this.particles.spawnText(`+${dc.coins}c  (${repTxt})`, 124, 82, color);
        if (dc.quality === "masterwork") {
          this.particles.spawnSparkles(124, 102, 16, 34, 24);
        } else if (dc.quality === "standard") {
          this.particles.spawnSparkles(124, 102, 9, 26, 18);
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
      this.particles.spawnEmber(288, 104, phase.isDay ? 0.45 : 0.95);
    } else if (this.room === "basement" && this.emberAccum > 0.35) {
      this.emberAccum = 0;
      this.particles.spawnSparkles(160, 106, 1, 86, 36);
    } else if (this.room === "farm" && this.emberAccum > 0.50) {
      this.emberAccum = 0;
      this.particles.spawnEmber(283, 122, 0.55);
    }
    this.particles.update(dt);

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
            ? "Long coat ON! Ready to enter the Mines!"
            : "Hung the coat back on the Capstock — comfy for forging or sleeping!",
          3.8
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
        this.x = 66;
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
      const minX = this.room === "workshop" ? 28 : 26;
      const maxX = this.room === "workshop" ? 264 : 286;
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

  /** Render pure pixel art 3-Room Hub (320x180 V3 Retro!) */
  render(ctx) {
    const sprites = this.app.sprites;
    const phase = getDayPhaseMeta(this.app.state.slotsUsed);
    const isDay = phase.isDay;
    const tired = phase.tired;
    const coatSuffix = this.app.wearingCoat ? "coat" : "nocoat";

    ctx.save();
    if (this.transitionActive) {
      const p = Math.min(1, this.transitionTimer / 0.48);
      const ease = p * p * (3 - 2 * p);
      const scale = 1 + ease * 1.15;
      const focusX = this.transitionTarget === "mining" ? 124 : 246;
      const focusY = this.transitionTarget === "mining" ? 96 : 114;
      ctx.translate(160, 90);
      ctx.scale(scale, scale);
      ctx.translate(-focusX * ease - 160 * (1 - ease), -focusY * ease - 90 * (1 - ease));
    }

    if (this.room === "farm") {
      this._renderFarmRoom(ctx, sprites, isDay, phase, coatSuffix);
    } else if (this.room === "basement") {
      this._renderBasementRoom(ctx, sprites, coatSuffix);
    } else {
      this._renderWorkshopRoom(ctx, sprites, isDay, tired, phase, coatSuffix);
    }

    this.particles.renderPixels(ctx);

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
      const sf = 1 + (Math.floor(this.stateTime * 2.5) % 4);
      sprites.drawFrame(ctx, "kaela_hub_bed", sf, 11, 75);
      sprites.drawFrame(ctx, "bed_quilt", 0, 29, 113);
      const zf = Math.floor(this.stateTime * 3) % 4;
      sprites.drawFrame(ctx, "zzz_fx", zf, 18, 80);
    } else if (this.state === "bed_enter") {
      sprites.drawFrame(ctx, "kaela_hub_bed", 0, drawX, drawY);
    } else if (this.state === "bed_wake") {
      const wf = this.stateTime < 0.36 ? 5 : this.stateTime < 0.70 ? 6 : 7;
      sprites.drawFrame(ctx, "kaela_hub_bed", wf, 36, drawY);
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
      ctx.fillRect(0, 0, 320, 180);
    }

    const doorAjarForCourier = this.deliveryCameo && this.deliveryCameo.timer >= 0.55 && this.deliveryCameo.timer <= 1.75;
    const doorOpeningMine = this.state === "door_exit" || (this.transitionActive && this.transitionTarget === "mining");
    const doorFrame =
      doorAjarForCourier || doorOpeningMine
        ? (isDay ? 1 : 3)
        : tired
        ? 2
        : (isDay ? 0 : 4);
    sprites.drawFrame(ctx, "workshop_door", doorFrame, 105, 60);

    const fireBase = isDay ? 0 : 4;
    const fireF = fireBase + (Math.floor(this.time * (isDay ? 5 : 8)) % 4);
    sprites.drawFrame(ctx, "furnace_fire", fireF, 274, 79, { dw: 40, dh: 32 });

    sprites.drawFrame(ctx, "capstock", this.app.wearingCoat ? 1 : 0, 72, 87);

    // Cellar Trapdoor on wooden workshop floor leading down to Basement Enchanting Room!
    sprites.drawFrame(ctx, "trapdoor_prop", 0, 184, 152);

    const gallery = this.app.state.forgedGallery || [];
    const displayGear = gallery.slice(-4);
    for (let i = 0; i < displayGear.length; i++) {
      const [mat, shp] = displayGear[i].split("_");
      const meta = getGearMeta(mat, shp);
      sprites.drawGear(ctx, meta.materialIdx, meta.shapeIdx, 4, 198, 49 + i * 8);
    }

    let pemX = 150;
    let pemY = 104;
    let pemFrame = Math.floor(this.time / BEAT_SEC) % 2;
    let pemFlip = false;
    if (this.deliveryCameo) {
      const dc = this.deliveryCameo;
      const t = dc.timer;
      if (t < 0.65) {
        const p = t / 0.65;
        pemX = Math.round(150 + (116 - 150) * p);
        pemY = Math.round(104 + (114 - 104) * p - Math.abs(Math.sin(p * Math.PI * 3)) * 6);
        pemFrame = 2;
        pemFlip = true;
      } else if (t < 1.70) {
        pemX = 116;
        const reactHop = dc.quality === "defective" ? 0 : Math.abs(Math.sin((t - 0.65) * 14)) * (dc.quality === "masterwork" ? 7 : 4);
        pemY = Math.round(114 - reactHop);
        pemFrame = dc.quality === "defective" ? 3 : 2;
        pemFlip = false;
      } else {
        const p = Math.min(1, (t - 1.70) / (dc.duration - 1.70));
        pemX = Math.round(116 + (150 - 116) * p);
        pemY = Math.round(114 + (104 - 114) * p - Math.abs(Math.sin(p * Math.PI * 3)) * 5);
        pemFrame = 2;
        pemFlip = false;
      }
      sprites.drawFrame(ctx, "pemaloe", pemFrame, pemX, pemY, { flipX: pemFlip });
      // Draw the ACTUAL delivered gear floating with Pemaloe during hand-off!
      if (t < 1.35 && dc.item) {
        const meta = getGearMeta(dc.item.material, dc.item.shape);
        const stg = getGearStageForQuality(dc.quality);
        sprites.drawGear(ctx, meta.materialIdx, meta.shapeIdx, stg, pemX - 6, pemY - 14, { dw: 36, dh: 18 });
      }
    } else {
      if (this.pemaloeHop > 0) pemFrame = 2;
      sprites.drawFrame(ctx, "pemaloe", pemFrame, pemX, pemY);
    }

    const galBob = Math.round(Math.sin((this.time / BEAT_SEC) * Math.PI) * 2.2);
    let galFrame = Math.floor(this.time / BEAT_SEC) % 2;
    if (this.galonMood === "happy") galFrame = 2 + (Math.floor(this.time * 6) % 2);
    else if (this.galonMood === "surprised") galFrame = 4;
    else if (this.galonMood === "angry") galFrame = 5 + (Math.floor(this.time * 8) % 2);
    sprites.drawFrame(ctx, `galon_${coatSuffix}`, galFrame, 191, 73 + galBob);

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

    // Floating Galon-chan keeping Kaela company in the garden!
    const galBob = Math.round(Math.sin((this.time / BEAT_SEC) * Math.PI) * 2.2);
    const galFrame = Math.floor(this.time / BEAT_SEC) % 2;
    sprites.drawFrame(ctx, `galon_${coatSuffix}`, galFrame, 240, 62 + galBob);

    // Draw Kaela behind the raised garden bed
    this._drawKaelaSprite(ctx, sprites, coatSuffix, 78);

    // Draw all 6 interactive Minecraft Farm Plots!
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

    // Draw progressive Minecraft Bookshelves (0..15) behind the Enchanting Table!
    const shelves = Math.min(BOOKSHELF_MAX, this.app.state.bookshelves || 0);
    for (let i = 0; i < shelves; i++) {
      const [bx, by] = BOOKSHELF_SLOTS[i];
      sprites.drawFrame(ctx, "bookshelf_prop", 0, bx, by);
    }

    // Animated Minecraft Enchanting Table w/ hovering spellbook!
    const ef = Math.floor(this.time * 5.5) % 4;
    sprites.drawFrame(ctx, "enchant_table", ef, 136, 94);

    // Clickable Minecraft Grindstone (Disenchant for XP & Salvage Broken Scrap!)
    const activeSt = this.getActiveStation();
    const gf = activeSt && activeSt.id === "grindstone" ? (Math.floor(this.time * 8) % 2) : 0;
    sprites.drawFrame(ctx, "grindstone_prop", gf, 70, 108);

    // Floating Galon-chan enchanted buddy
    const galBob = Math.round(Math.sin((this.time / BEAT_SEC) * Math.PI) * 2.2);
    sprites.drawFrame(ctx, `galon_${coatSuffix}`, 2 + (Math.floor(this.time * 4) % 2), 68, 66 + galBob);

    this._drawKaelaSprite(ctx, sprites, coatSuffix, 88);
  }

  // ==================== 1280x720 RAZOR-SHARP UI OVERLAY ====================

  renderUI(uiCtx) {
    if (this.transitionActive || this.app.hasOpenModal()) return;

    const compact = this.app.isCompactPortrait();
    const verb = compact ? "TAP" : "SPACE";
    this.particles.renderTextsUI(uiCtx, compact ? 1.32 : 1);
    const phase = getDayPhaseMeta(this.app.state.slotsUsed);
    const tired = phase.tired;

    // 1. Contextual Floating Station Prompt
    if (!["forge_prep", "bed_enter", "bed_wake", "coat_swap", "door_exit"].includes(this.state)) {
      if (this.state === "sleeping") {
        this._drawPromptUI(
          uiCtx, 42 * 4, 72 * 4,
          `1/4 SLEEP → DAY ${this.app.state.dayNumber + 1}`,
          `${verb}  •  Wake Up Refreshed!`, "#e2c8ff", compact ? 1.28 : 1
        );
      } else {
        const st = this.getActiveStation();
        if (st) {
          let act = st.action;
          let accent = "#84e8ff";
          if (this.room === "farm") {
            if (st.id === "farm_door") {
              act = `${verb}  •  Return to Workshop`;
              accent = "#84e8ff";
            } else if (st.id === "kitchen") {
              act = `${verb}  •  Cook Food Buffs & Pick Seed`;
              accent = "#ffe074";
            } else if (st.plotIdx !== undefined) {
              const meta = this._getFarmPlotActionLabel(this.app.state.farmPlots[st.plotIdx]);
              act = `${verb}  •  ${meta.main}`;
              accent = meta.tone === "ready-gold" ? "#ffe074" : "#84e8ff";
            }
          } else if (this.room === "basement") {
            if (st.id === "base_stairs") { act = `${verb}  •  Climb to Workshop`; accent = "#84e8ff"; }
            else if (st.id === "grindstone") { act = `${verb}  •  Disenchant for XP / Salvage Broken Scrap`; accent = "#ffe074"; }
            else if (st.id === "enchant_table") { act = `${verb}  •  3-Slot Enchanting & Shelves (${this.app.state.bookshelves}/15)`; accent = "#d8a8ff"; }
            else if (st.id === "book_desk") { act = `${verb}  •  Apply Market Enchanted Books (${this.app.state.books.length})`; accent = "#84e8ff"; }
          } else {
            if (st.id === "bed") {
              if (this.app.wearingCoat) { act = "Hang Coat on Capstock First!"; accent = "#ff9b54"; }
              else { act = `${verb}  •  Sleep to Day ${this.app.state.dayNumber + 1} (1/4 Rest)`; accent = "#e2c8ff"; }
            } else if (st.id === "capstock") {
              act = this.app.wearingCoat ? `${verb}  •  Hang Coat Up` : `${verb}  •  Wear Long Coat (For Mines!)`;
              accent = "#ff6b78";
            } else if (st.id === "door") {
              if (tired) { act = "3/4 DAY SPENT — SLEEP FIRST!"; accent = "#ff7888"; }
              else if (!this.app.wearingCoat) { act = "Wear Coat at Capstock First!"; accent = "#ff9b54"; }
              else { act = `${verb}  •  Choose Mine (1/4 Day)`; accent = "#72f2ff"; }
            } else if (st.id === "monitor") {
              act = `${verb}  •  Orders (${this.app.state.orders.length}/8) • Market • Tools • Shop`;
              accent = "#ffe074";
            } else if (st.id === "galon") {
              act = `${verb}  •  Practice: ${this.app.settings.practiceMode ? "ON" : "OFF"} (Greet Galon)`;
              accent = "#7de8f5";
            } else if (st.id === "anvil") {
              if (tired) { act = `${verb}  •  Anvil Repair & Combine (0 Day Cost!)`; accent = "#84e8ff"; }
              else { act = `${verb}  •  Forge Queue / Anvil Repair (Max ${this.app.getMaxForgeSlots()} • Coal: ${this.app.state.inventory.coal || 0})`; accent = "#ffe074"; }
            }
          }
          this._drawPromptUI(uiCtx, st.x * 4, st.promptY * 4, st.label, act, accent, compact ? 1.28 : 1);
        }
      }
    }

    // Subtle cellar trapdoor label + Pemaloe Courier ready badge on Workshop!
    if (this.room === "workshop" && this.state !== "sleeping") {
      uiCtx.save();
      uiCtx.font = compact ? '800 13px "Segoe UI", system-ui, sans-serif' : '800 11px "Segoe UI", system-ui, sans-serif';
      uiCtx.textAlign = "center";
      uiCtx.fillStyle = "rgba(216, 168, 255, 0.9)";
      uiCtx.fillText("▼ BASEMENT", 198 * 4, 171 * 4);

      const delivCnt = this.getDeliverableOrderCount();
      if (delivCnt > 0 && !this.deliveryCameo) {
        const bob = Math.sin(this.time * 6) * 4;
        uiCtx.fillStyle = "#ffe074";
        uiCtx.font = compact ? '900 16px "Segoe UI", system-ui, sans-serif' : '900 13px "Segoe UI", system-ui, sans-serif';
        uiCtx.fillText(`📦 DELIVER (${delivCnt})`, 162 * 4, 100 * 4 + bob);
      }
      uiCtx.restore();
    }

    // 2. Morning Orders Slip Toast
    if (this.morningSlipTimer > 0 && this.morningSlipSummary && this.room === "workshop") {
      const alpha = Math.min(1, this.morningSlipTimer * 1.5);
      uiCtx.save();
      uiCtx.globalAlpha = alpha;
      const bw = compact ? 680 : 580, bh = compact ? 76 : 66;
      const bx = (1280 - bw) / 2, by = compact ? 20 : 72;
      this._roundRect(uiCtx, bx, by, bw, bh, 10);
      uiCtx.fillStyle = "rgba(22, 16, 30, 0.93)";
      uiCtx.fill();
      uiCtx.lineWidth = 2.5;
      uiCtx.strokeStyle = "#ffe074";
      uiCtx.stroke();

      uiCtx.textAlign = "center";
      uiCtx.font = compact ? '900 18px "Segoe UI", system-ui, sans-serif' : '800 15px "Segoe UI", system-ui, sans-serif';
      uiCtx.fillStyle = "#ffe074";
      uiCtx.fillText(`DAY ${this.app.state.dayNumber} MORNING LEDGER`, 640, by + (compact ? 26 : 22));
      uiCtx.font = compact ? '700 17px "Segoe UI", system-ui, sans-serif' : '700 14px "Segoe UI", system-ui, sans-serif';
      uiCtx.fillStyle = "#efe2f5";
      uiCtx.fillText(this.morningSlipSummary, 640, by + (compact ? 54 : 46));
      uiCtx.restore();
    }

    if (compact) return;

    // 3. Dialogue Banner at Bottom
    if (this.bubbleTimer > 0) {
      const alpha = Math.min(1, this.bubbleTimer * 2);
      uiCtx.save();
      uiCtx.globalAlpha = alpha;
      const bw = 960, bh = 44;
      const bx = (1280 - bw) / 2, by = 656;
      this._roundRect(uiCtx, bx, by, bw, bh, 8);
      uiCtx.fillStyle = "rgba(20, 14, 28, 0.92)";
      uiCtx.fill();
      uiCtx.lineWidth = 2;
      uiCtx.strokeStyle = this.room === "basement" ? "#c89bff" : (phase.isDay ? "#ffd474" : "#c88a70");
      uiCtx.stroke();

      uiCtx.fillStyle = "#fff5e2";
      uiCtx.font = '700 15px "Segoe UI", system-ui, sans-serif';
      uiCtx.textAlign = "center";
      uiCtx.textBaseline = "middle";
      uiCtx.fillText(this.bubbleText, 640, by + bh / 2);
      uiCtx.restore();
    }

    // 4. Top-Left Controls Pill
    uiCtx.save();
    this._roundRect(uiCtx, 16, 14, 650, 30, 6);
    uiCtx.fillStyle = "rgba(18, 12, 26, 0.86)";
    uiCtx.fill();
    uiCtx.strokeStyle = "rgba(255, 224, 116, 0.38)";
    uiCtx.lineWidth = 1.5;
    uiCtx.stroke();

    uiCtx.fillStyle = "#f2e5f5";
    uiCtx.font = '700 12.5px "Segoe UI", system-ui, sans-serif';
    uiCtx.textAlign = "left";
    uiCtx.textBaseline = "middle";
    const coatTag = this.app.wearingCoat ? "Coat: ON" : "Coat: OFF";
    uiCtx.fillText(`A/D Walk • SPACE Act • 1 Workshop / 2 Farm / 3 Basement • O Orders • M Market • ${coatTag}`, 26, 29);
    uiCtx.restore();

    // 5. Top-Right 4-Quarter Day Clock + XP Level + Goal Tracker!
    uiCtx.save();
    const ox = 796, oy = 12, ow = 468, oh = 52;
    this._roundRect(uiCtx, ox, oy, ow, oh, 8);
    uiCtx.fillStyle = "rgba(18, 12, 26, 0.90)";
    uiCtx.fill();
    uiCtx.strokeStyle = tired ? "#ff7888" : (phase.isDay ? "#80d4ff" : "#c89bff");
    uiCtx.lineWidth = 2;
    uiCtx.stroke();

    uiCtx.textAlign = "left";
    uiCtx.textBaseline = "middle";
    uiCtx.font = '800 12.5px "Segoe UI", system-ui, sans-serif';
    const repInfo = getReputationInfo(this.app.state.reputation);
    uiCtx.fillStyle = tired ? "#ff8896" : (phase.isDay ? "#80d4ff" : "#d8b4ff");
    uiCtx.fillText(`${phase.icon} D${this.app.state.dayNumber} ${phase.label} • ${repInfo.title} • Lv${this.app.state.xpLevel}`, ox + 12, oy + 17);

    const used = this.app.state.slotsUsed;
    for (let q = 0; q < 4; q++) {
      const px = ox + ow - 134 + q * 30;
      const py = oy + 9;
      uiCtx.fillStyle = q === 3 ? (tired ? "#e2c8ff" : "#3a2b4d") : (q < used ? "#4e3e5e" : "#ffe074");
      uiCtx.fillRect(px, py, 24, 14);
      uiCtx.strokeStyle = q === 3 ? "#c89bff" : "#ffe074";
      uiCtx.lineWidth = 1.2;
      uiCtx.strokeRect(px, py, 24, 14);
      uiCtx.fillStyle = "#140e1c";
      uiCtx.font = '900 10px "Segoe UI", system-ui, sans-serif';
      uiCtx.textAlign = "center";
      uiCtx.fillText(q === 3 ? "Z" : String(q + 1), px + 12, py + 8);
    }

    uiCtx.textAlign = "left";
    uiCtx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    uiCtx.fillStyle = "#fff5e2";
    uiCtx.fillText(this.getGoalSummary(), ox + 14, oy + 38, ow - 26);
    uiCtx.restore();
  }

  _drawPromptUI(uiCtx, cx, y, title, action, accentColor, scale = 1) {
    const bob = Math.sin(this.time * 4.5) * 4;
    const py = y + bob;
    const f1 = Math.round(13 * scale);
    const f2 = Math.round(15 * scale);

    uiCtx.save();
    uiCtx.font = `800 ${f1}px "Segoe UI", system-ui, sans-serif`;
    const w1 = uiCtx.measureText(title).width;
    uiCtx.font = `700 ${f2}px "Segoe UI", system-ui, sans-serif`;
    const w2 = uiCtx.measureText(action).width;
    const w = Math.max(w1, w2) + Math.round(34 * scale);
    const h = Math.round(50 * scale);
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
    uiCtx.font = `800 ${f1}px "Segoe UI", system-ui, sans-serif`;
    uiCtx.fillStyle = accentColor;
    uiCtx.fillText(title, mid, py - h + Math.round(16 * scale));
    uiCtx.font = `700 ${f2}px "Segoe UI", system-ui, sans-serif`;
    uiCtx.fillStyle = "#ffffff";
    uiCtx.fillText(action, mid, py - h + Math.round(35 * scale));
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

/**
 * 2D Flat Minecraft-Style Cave Mining Rhythm Stage (Native 320x180 V3 Retro Pure 16-Bit Pixel Art!).
 * Plays "Time to Explore!" (126.000 BPM, exact analyzed timing).
 *
 * New Mechanics Integrated:
 *   - Normal (25 blocks) vs Double-Time 2× (48 rapid blocks, +35% XP!) selectable from Day 1!
 *   - Pickaxe Harvest Tier Gating (Wood -> Iron/Gold -> Diamond/Netherite) & Per-Block Durability Drain
 *     with Unbreaking / Fortune / Efficiency enchantments + Free Wooden Fallback on snap!
 *   - Minecraft XP Drops from Mining (Coal +1, Iron +1, Gold +2, Lapis +3, Quartz +4, Diamond +5, Debris +6)
 *   - Graceful Auto-End Transition when Backpack fills completely (smooth BGM fade-out + victory pack-up!)
 */
import { ParticleSystem } from "./particles.js";
import {
  ORES,
  TOOL_STATS,
  MINE_BY_ID,
  canPickaxeHarvest,
  createEmptyInventory,
  doesGearMatchOrder,
  getEnchantLevel,
  getGearRecipe,
  requiredPickaxeName,
  xpForNextLevel,
} from "./gameData.js";
import {
  MINE_TOTAL_BEATS,
  mineBeatToSec,
  mineSecToBeat,
  buildMiningBeatmap,
} from "./miningBeatmap.js";

const PERFECT_WIN_NORMAL = 0.072;
const GOOD_WIN_NORMAL = 0.155;
const RELEASE_WIN_NORMAL = 0.175;

// 2x Mining now uses strict 1.0-beat (476ms) on-beat spacing -> crisp fair timing windows with zero overlap!
const PERFECT_WIN_DOUBLE = 0.068;
const GOOD_WIN_DOUBLE = 0.132;
const RELEASE_WIN_DOUBLE = 0.155;

const TILE = 16;
const FOG_TILE = 27;
const TUNNEL_TOP = 3;
const TUNNEL_BOT = 8;
const KAELA_X = 88;
const KAELA_Y = 68;
const ACTIVE_COL_X = 144;

export class MiningScene {
  constructor(app) {
    this.app = app;
    this.particles = new ParticleSystem();

    this.mineId = "mineshaft";
    this.mine = MINE_BY_ID.mineshaft;
    this.doubleTime = false;
    this.notes = [];
    this.columns = [];

    this.started = false;
    this.paused = false;
    this.finished = false;
    this.resultShown = false;
    this.fadeOutTriggered = false;

    // Graceful Auto-End on Backpack Full!
    this.bagFullClosing = false;
    this.closingTimer = 0;
    this.closingDuration = 2.15;

    this.songSec = 0;
    this.songBeat = 0;
    this.localTime = 0;

    // Active Pickaxe Snapshot (committed to save ONLY on completion!)
    this.pickaxeMaterial = "iron";
    this.pickaxeDurability = 60;
    this.pickaxeMaxDurability = 60;
    this.pickaxeEnchants = [];
    this.pickaxeBrokeThisRun = false;
    this.activeFoodBuff = null;

    // 2D Cave Scroll, Fog-of-War, Backpack & XP
    this.currentCol = 0;
    this.visualCol = 0;
    this.placedTorches = [-4, -1];
    this.pendingTorchCol = null;
    this.darkness = 0;
    this.torchFlash = 0;
    this.darkTripTimer = 0;

    this.poppedOres = [];
    this.sessionBag = createEmptyInventory();
    this.bagCount = 0;
    this.bagCapacity = 12;
    this.sessionXp = 0;
    this.blockedByTierCount = 0;
    this.chippedOresLost = 0;

    // Rhythm Scoring
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.counts = { perfect: 0, early: 0, late: 0, miss: 0 };
    this.recentDeltas = [];

    this.action = null;
    this.actionTimer = 0;
    this.actionDuration = 0;
    this.activeHoldNote = null;

    this.shakeTimer = 0;
    this.shakeMag = 0;
    this.fadeIn = 1.0;
    this.toast = { title: "", subtitle: "", timer: 0 };
    this.earnedRank = "S";
    this.resultAnimTime = 0;
    this.finalSummary = null;
    this.orderOreNeeds = [];
  }

  _getEnchantLv(id) {
    const f = (this.pickaxeEnchants || []).find((e) => e.id === id);
    return f ? f.level : 0;
  }

  get perfectWin() {
    const base = this.doubleTime ? PERFECT_WIN_DOUBLE : PERFECT_WIN_NORMAL;
    const bonus = this._getEnchantLv("efficiency") * 0.006 + (this.activeFoodBuff === "steady_hands" ? 0.012 : 0);
    return Math.min(this.doubleTime ? 0.082 : 0.105, base + bonus);
  }

  get goodWin() {
    const base = this.doubleTime ? GOOD_WIN_DOUBLE : GOOD_WIN_NORMAL;
    const bonus = this._getEnchantLv("efficiency") * 0.008 + (this.activeFoodBuff === "steady_hands" ? 0.016 : 0);
    // Strict upper cap well below half of 476ms (238ms) so consecutive on-beat notes NEVER overlap!
    return Math.min(this.doubleTime ? 0.165 : 0.195, base + bonus);
  }

  get releaseWin() {
    return (this.doubleTime ? RELEASE_WIN_DOUBLE : RELEASE_WIN_NORMAL) + (this.activeFoodBuff === "steady_hands" ? 0.018 : 0);
  }

  enter(mineId = "mineshaft", options = {}) {
    this.mineId = MINE_BY_ID[mineId] ? mineId : "mineshaft";
    this.doubleTime = Boolean(options.doubleTime);

    const eqPick = this.app.getEquippedTool("pickaxe");
    this.pickaxeMaterial = eqPick.material;
    this.pickaxeDurability = eqPick.durability;
    this.pickaxeMaxDurability = eqPick.maxDurability;
    this.pickaxeEnchants = (eqPick.enchantments || []).map((e) => ({ ...e }));
    this.pickaxeBrokeThisRun = false;
    this.activeFoodBuff = this.app.state.activeBuff || null;

    const effLv = getEnchantLevel(eqPick, "efficiency");
    const built = buildMiningBeatmap(this.mineId, { doubleTime: this.doubleTime, efficiencyLv: effLv });
    this.mine = built.mine;
    this.notes = built.notes;
    this.columns = built.columns;

    this.particles.clear();
    this.started = false;
    this.paused = false;
    this.finished = false;
    this.resultShown = false;
    this.fadeOutTriggered = false;
    this.bagFullClosing = false;
    this.closingTimer = 0;
    this.finalSummary = null;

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
    this.sessionBag = createEmptyInventory();
    this.bagCount = 0;
    this.bagCapacity = this.app.getBackpackCapacity();
    this.sessionXp = 0;
    this.blockedByTierCount = 0;
    this.chippedOresLost = 0;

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
    const pickLabel = `${TOOL_STATS[this.pickaxeMaterial]?.name || "Iron"} Pickaxe (${this.pickaxeDurability}/${this.pickaxeMaxDurability})`;
    this.toast = {
      title: `${this.doubleTime ? "HURRY  •  " : ""}${this.mine.name.toUpperCase()}`,
      subtitle: `${pickLabel}  •  Bag: 0/${this.bagCapacity}`,
      timer: 3.6,
    };
    this.orderOreNeeds = this._computeOrderOreNeeds();

    if (this.columns[0]) this.columns[0].revealFlash = 0.5;
    this.app.audio.startBGM(0, "mining");
    this.started = true;
  }

  _computeOrderOreNeeds() {
    const orders = this.app.state.orders || [];
    const stock = [...(this.app.state.gearItems || [])];
    const totals = {};
    for (const ord of orders) {
      // Skip orders already fulfilled by an intact matching piece in Chest
      const mIdx = stock.findIndex((g) => doesGearMatchOrder(g, ord));
      if (mIdx >= 0) {
        stock.splice(mIdx, 1);
        continue;
      }
      const rec = getGearRecipe(ord.material, ord.shape);
      for (const [oreId, amt] of Object.entries(rec.ores || {})) {
        totals[oreId] = (totals[oreId] || 0) + amt;
      }
      if (ord.requiredEnchant) {
        totals.lapis = (totals.lapis || 0) + 2;
      }
    }
    return ["debris", "diamond", "gold", "iron", "lapis", "quartz", "coal"]
      .filter((id) => (totals[id] || 0) > 0)
      .map((id) => ({
        oreId: id,
        needed: totals[id],
        startOwned: this.app.state.inventory?.[id] || 0,
      }));
  }

  _shouldShowGuideText(note) {
    const key = `mine_${note.type}`;
    if (!note._guideTagged) {
      note._guideTagged = true;
      const seen = this.app.seenGuides || (this.app.seenGuides = {});
      const prev = seen[key] || 0;
      note._showGuideText = prev < 2;
      seen[key] = prev + 1;
    }
    return Boolean(note._showGuideText);
  }

  exit() {
    this.app.audio.stopBGM();
  }

  togglePause() {
    if (this.resultShown || this.bagFullClosing) return;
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

    if (this.paused || this.bagFullClosing) return;
    if (code === "Space" || code === "KeyZ" || code === "KeyJ" || code === "Enter") {
      this.onPrimaryPress();
    }
  }

  handleKeyUp(e) {
    if (this.paused || this.resultShown || this.bagFullClosing) return;
    const code = e.code;
    if (code === "Space" || code === "KeyZ" || code === "KeyJ" || code === "Enter") {
      this.onPrimaryRelease();
    }
  }

  handlePointerDown() {
    if (this.paused || this.resultShown || this.bagFullClosing) return;
    this.onPrimaryPress();
  }

  handlePointerUp() {
    if (this.paused || this.resultShown || this.bagFullClosing) return;
    this.onPrimaryRelease();
  }

  // ==================== 1-BUTTON INPUT & JUDGMENT ====================

  onPrimaryPress() {
    if (!this.started || this.finished || this.bagFullClosing) return;
    if (this.activeHoldNote) return;

    const nowSec = this.songSec;
    const win = this.goodWin;
    let best = null;
    let bestAbs = Infinity;

    for (const n of this.notes) {
      if (n.state !== "upcoming") continue;
      const dt = nowSec - mineBeatToSec(n.beat);
      const adt = Math.abs(dt);
      if (adt <= win && adt < bestAbs) {
        best = { note: n, delta: dt };
        bestAbs = adt;
      }
    }

    if (!best) {
      this.app.audio.playPickaxeHit("miss");
      this._setAction("swing_miss", 0.20);
      return;
    }

    const { note, delta } = best;
    const quality = Math.abs(delta) <= this.perfectWin ? "perfect" : delta < 0 ? "early" : "late";

    if (note.type === "vein") {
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

    if (absD <= this.releaseWin) {
      const quality = absD <= this.perfectWin * 1.15 ? "perfect" : delta < 0 ? "early" : "late";
      note.state = "hit";
      note.judgment = quality;
      this.app.audio.playVeinShatter(quality);
      this._spawnBlockChips(20, true);
      const lootMsg = this._breakColumn(note.colIndex, true);
      this._setAction("vein_cleave", this.doubleTime ? 0.36 : 0.56);
      this.shakeTimer = 0.20;
      this.shakeMag = 3.2;
      this._recordHit(quality, delta, ACTIVE_COL_X, 94, lootMsg || "CLEAVE!");
    } else {
      note.state = "miss";
      note.judgment = "miss";
      this.app.audio.playVeinShatter("miss");
      this._breakColumn(note.colIndex, false);
      this._setAction("vein_miss", 0.30);
      this._recordMiss(ACTIVE_COL_X, 102, delta < 0 ? "TOO EARLY!" : "TOO LATE!");
    }
  }

  _resolveMineHit(note, quality, delta) {
    const colObj = this.columns[note.colIndex];
    if (colObj) {
      colObj.hitsDone = Math.min(colObj.hitsTotal, colObj.hitsDone + 1);
      colObj.shakeTimer = 0.12;
    }

    const isOre = Boolean(note.oreId);
    this.app.audio.playPickaxeHit(quality, note.isBreak, isOre);
    this._spawnBlockChips(note.isBreak ? 14 : 7, isOre);

    if (note.isBreak) {
      const lootMsg = this._breakColumn(note.colIndex, true);
      this.shakeTimer = 0.12;
      this.shakeMag = quality === "perfect" ? 2.5 : 1.5;
      if (isOre) {
        this._setAction("find_ore", this.doubleTime ? 0.28 : 0.42);
        this._recordHit(quality, delta, ACTIVE_COL_X, 96, lootMsg || `+${ORES[note.oreId].short.toUpperCase()}!`);
      } else {
        this._setAction("swing_hit", this.doubleTime ? 0.18 : 0.28);
        this._recordHit(quality, delta, ACTIVE_COL_X, 104);
      }
    } else {
      this.shakeTimer = 0.07;
      this.shakeMag = 1.2;
      this._setAction("swing_hit", this.doubleTime ? 0.16 : 0.24);
      this._recordHit(quality, delta, ACTIVE_COL_X, 108);
    }
  }

  _resolveTorchHit(note, quality, delta) {
    this.app.audio.playTorchPlace(quality);
    this.pendingTorchCol = Math.max(0, this.currentCol - 1);
    this.darkness = 0;
    this.torchFlash = 0.42;
    this._setAction("torch_hit", 0.42);
    this.particles.spawnSparks(136, 94, 12, "perfect");
    this._recordHit(quality, delta, 134, 86, "TORCH LIT!");
  }

  _consumePickaxeDurability() {
    if (this.pickaxeMaterial === "wood") {
      // Free emergency Wooden fallback never locks you out, just shows low durability!
      this.pickaxeDurability = Math.max(1, this.pickaxeDurability - 1);
      return;
    }
    const unb = this._getEnchantLv("unbreaking");
    const saveChance = unb === 1 ? 0.25 : unb === 2 ? 0.40 : unb >= 3 ? 0.55 : 0;
    if (Math.random() < saveChance) return;

    this.pickaxeDurability = Math.max(0, this.pickaxeDurability - 1);
    if (this.pickaxeDurability <= 0) {
      this.pickaxeBrokeThisRun = true;
      this.pickaxeMaterial = "wood";
      this.pickaxeDurability = TOOL_STATS.wood.maxDurability;
      this.pickaxeMaxDurability = TOOL_STATS.wood.maxDurability;
      this.pickaxeEnchants = [];
      this.app.audio.playDoorLocked();
      this.particles.spawnText("PICKAXE BROKE! (WOOD BACKUP)", 130, 74, "#ff6874");
      this.toast = {
        title: "PICKAXE BROKE!",
        subtitle: "Switched to Wooden Pickaxe (Iron & Coal only)",
        timer: 3.0,
      };
    }
  }

  _startBagFullClose() {
    if (this.bagFullClosing || this.finished) return;
    this.bagFullClosing = true;
    this.closingTimer = 0;
    this.activeHoldNote = null;
    this.app.audio.stopVeinLoop();
    this.app.audio.fadeOutBGM(1.85);
    this.app.audio.playSwordComplete();

    // Mark remaining unplayed future notes as skipped so Accuracy & Rank stay 100% fair!
    for (const n of this.notes) {
      if (n.state === "upcoming" || n.state === "holding") {
        n.state = "skipped";
      }
    }

    this.particles.spawnSparkles(128, 92, 18, 44, 34);
    this._setAction("find_ore", 1.2);
    this.toast = {
      title: `BAG FULL (${this.bagCount}/${this.bagCapacity})!`,
      subtitle: "Heading back to Kaela's Workshop with your haul...",
      timer: 2.2,
    };
  }

  _breakColumn(colIndex, collectOre = true) {
    const colObj = this.columns[colIndex];
    if (!colObj || colObj.broken) return "";
    colObj.broken = true;
    colObj.hitsDone = colObj.hitsTotal;

    if (collectOre) {
      this._consumePickaxeDurability();
    }

    if (colIndex >= this.currentCol) {
      this.currentCol = colIndex + 1;
      const nextCol = this.columns[this.currentCol];
      if (nextCol) {
        nextCol.revealFlash = 0.55;
        if (nextCol.oreId === "diamond" || nextCol.oreId === "debris" || nextCol.oreId === "lapis") {
          this.particles.spawnSparkles(ACTIVE_COL_X + 18, 114, 8, 16, 16);
        }
      }
    }

    if (!collectOre || !colObj.oreId || colObj.yieldCount <= 0) return "";

    // MC Harvest Tier Gating!
    if (!canPickaxeHarvest(this.pickaxeMaterial, colObj.oreId)) {
      this.blockedByTierCount++;
      return `NEED ${requiredPickaxeName(colObj.oreId).toUpperCase()}!`;
    }

    const oreInfo = ORES[colObj.oreId];
    let totalYield = colObj.yieldCount;

    // Fortune Enchantment + Tool Luck + Golden Carrot Food Buff!
    const fortLv = this._getEnchantLv("fortune");
    const fortChance = fortLv === 1 ? 0.25 : fortLv === 2 ? 0.50 : fortLv >= 3 ? 0.80 : 0;
    if (fortChance > 0 && Math.random() < fortChance) totalYield++;
    const luckBonus = (TOOL_STATS[this.pickaxeMaterial]?.bonusLuck || 0) + (this.activeFoodBuff === "ore_luck" ? 0.30 : 0);
    if (luckBonus > 0 && Math.random() < luckBonus) totalYield++;

    // MISS PUNISHMENT: Each missed beat on this ore block has a 42% chance to chip -1 ore (can shatter to 0)!
    let lostFromMisses = 0;
    const missedOnBlock = colObj.missedHits || 0;
    for (let m = 0; m < missedOnBlock; m++) {
      if (totalYield > 0 && Math.random() < 0.42) {
        totalYield--;
        lostFromMisses++;
      }
    }
    this.chippedOresLost += lostFromMisses;

    if (totalYield <= 0) {
      return `SHATTERED ${oreInfo.short.toUpperCase()}!`;
    }

    // Grant MC Mining XP (Coal, Lapis, Quartz, Diamond, Debris!)
    const xpMult = (this.doubleTime ? 1.35 : 1.0) * (this.activeFoodBuff === "xp_boost" ? 1.30 : 1.0);
    this.sessionXp += Math.max(1, Math.round(oreInfo.xp * xpMult));

    // Add to Backpack (up to capacity) -> Gracefully Auto-End Expedition when Full!
    const spaceLeft = Math.max(0, this.bagCapacity - this.bagCount);
    const kept = Math.min(spaceLeft, totalYield);
    if (kept > 0) {
      this.sessionBag[colObj.oreId] = (this.sessionBag[colObj.oreId] || 0) + kept;
      this.bagCount += kept;
      for (let i = 0; i < kept; i++) {
        this.poppedOres.push({
          iconIdx: oreInfo.iconIdx,
          x: ACTIVE_COL_X + 4 + (Math.random() - 0.5) * 8,
          y: 112 + (Math.random() - 0.5) * 8,
          vx: -24 - Math.random() * 24,
          vy: -68 - Math.random() * 34,
          life: 0,
          maxLife: 0.72 + i * 0.08,
        });
      }
      this.particles.spawnSparkles(ACTIVE_COL_X + 6, 114, colObj.isVein ? 14 : 7, 22, 18);
    }

    if (this.bagCount >= this.bagCapacity) {
      this._startBagFullClose();
      return `+${kept} ${oreInfo.short.toUpperCase()} • BAG FULL!`;
    }
    if (lostFromMisses > 0) {
      return `+${kept} ${oreInfo.short.toUpperCase()} (-${lostFromMisses} CHIPPED!)`;
    }
    return kept > 0 ? `+${kept} ${oreInfo.short.toUpperCase()}!` : "";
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
    const pts = (quality === "perfect" ? 100 : 65) * (this.doubleTime ? 1.25 : 1.0);
    this.score += Math.round(pts) + Math.min(50, this.combo * 2);

    this.recentDeltas.push({ delta, quality });
    if (this.recentDeltas.length > 10) this.recentDeltas.shift();

    const label = customText || (quality === "perfect" ? "PERFECT!" : quality === "early" ? "EARLY" : "LATE");
    const color =
      customText && (customText.startsWith("NEED ") || customText.startsWith("SHATTERED"))
        ? "#ff6874"
        : customText && customText.includes("CHIPPED")
        ? "#ff9b54"
        : quality === "perfect"
        ? "#ffe074"
        : quality === "early"
        ? "#84e8ff"
        : "#ff9b54";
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

    // Graceful Auto-End Transition when Backpack is Full!
    if (this.bagFullClosing) {
      this.closingTimer += dt;
      this.darkness = Math.max(0, this.darkness - dt * 2.5);
      for (let i = this.poppedOres.length - 1; i >= 0; i--) {
        const o = this.poppedOres[i];
        o.life += dt;
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.vy += 190 * dt;
        if (o.life >= o.maxLife) this.poppedOres.splice(i, 1);
      }
      this.particles.update(dt);
      if (this.closingTimer >= this.closingDuration) {
        this._finishExpedition(true);
      }
      return;
    }

    this.songSec = this.app.audio.getSongTime();
    this.songBeat = mineSecToBeat(this.songSec);

    if (this.action) {
      this.actionTimer += dt;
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

    const targetCol = this.songBeat < 8 ? Math.min(0, -2.2 + (this.songBeat / 8) * 2.2) : this.currentCol;
    const diff = targetCol - this.visualCol;
    if (Math.abs(diff) > 0.005) {
      this.visualCol += diff * Math.min(1, dt * (this.doubleTime ? 11 : 7.5));
    } else {
      this.visualCol = targetCol;
    }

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
      if (this.songSec > mineBeatToSec(n.endBeat) + this.releaseWin) {
        this.activeHoldNote = null;
        n.state = "miss";
        n.judgment = "miss";
        this.app.audio.playVeinShatter("miss");
        this._breakColumn(n.colIndex, false);
        this._setAction("vein_miss", 0.30);
        this._recordMiss(ACTIVE_COL_X, 102, "OVERCHARGED!");
      }
    }

    let targetDark = this.darkTripTimer > 0 ? 0.52 : 0;
    for (const n of this.notes) {
      if (n.type === "torch" && n.state === "upcoming") {
        if (this.songBeat >= n.darkStartBeat && this.songBeat <= n.beat + 1.0) {
          const prog = Math.max(0, Math.min(1, (this.songBeat - n.darkStartBeat) / Math.max(1, n.beat - n.darkStartBeat)));
          targetDark = Math.max(targetDark, prog * this.mine.darknessLevel);
        }
      }
    }
    this.darkness += (targetDark - this.darkness) * Math.min(1, dt * 6.5);

    const win = this.goodWin;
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

      if (this.songSec > mineBeatToSec(n.beat) + win) {
        n.state = "miss";
        n.judgment = "miss";
        if (n.type === "torch") {
          this.app.audio.playTorchPlace("miss");
          this.darkTripTimer = 1.6;
          this._setAction("torch_miss", 0.36);
          this._recordMiss(134, 92, "DARK TRIP!");
        } else {
          this.app.audio.playPickaxeHit("miss");
          const colObj = this.columns[n.colIndex];
          if (colObj) colObj.missedHits = (colObj.missedHits || 0) + 1;
          if (n.isBreak) {
            if (colObj && colObj.oreId && colObj.yieldCount > 0) {
              this.chippedOresLost += colObj.yieldCount;
            }
            this._breakColumn(n.colIndex, false);
          }
          this._setAction("swing_miss", 0.24);
          this._recordMiss(ACTIVE_COL_X, 104, n.isBreak && n.oreId ? "LOST ORE!" : (n.oreId ? "MISS! (CHIP)" : "MISS"));
        }
      }
    }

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
      if (colObj.revealFlash > 0) colObj.revealFlash = Math.max(0, colObj.revealFlash - dt);
    }

    this.particles.update(dt);

    if (!this.fadeOutTriggered && this.songBeat >= MINE_TOTAL_BEATS - 1) {
      this.fadeOutTriggered = true;
      this.app.audio.fadeOutBGM(1.8);
    }
    if (!this.finished && this.songBeat >= MINE_TOTAL_BEATS + 3.5) {
      this._finishExpedition(false);
    }
  }

  _finishExpedition(endedByFullBag = false) {
    this.finished = true;
    this.resultShown = true;
    this.bagFullClosing = false;
    this.app.audio.stopBGM();
    if (!endedByFullBag) this.app.audio.playSwordComplete();

    const summary = this.getResultSummary(endedByFullBag);
    this.finalSummary = summary;
    this.earnedRank = summary.rank;
    this.app.commitMiningLoot(summary);
    this.app.updateResultsUI(summary);
  }

  getBagSummaryText() {
    const parts = [];
    for (const key of ["debris", "diamond", "lapis", "gold", "iron", "quartz", "coal"]) {
      if ((this.sessionBag[key] || 0) > 0) {
        parts.push(`${ORES[key].short}:${this.sessionBag[key]}`);
      }
    }
    return parts.length ? parts.join(" • ") : "No ores mined yet";
  }

  getResultSummary(endedByFullBag = false) {
    const played = Math.max(1, this.counts.perfect + this.counts.early + this.counts.late + this.counts.miss);
    const weighted = this.counts.perfect + (this.counts.early + this.counts.late) * 0.72;
    const accuracy = Math.round((weighted / played) * 100);
    const rank = accuracy >= 90 ? "S" : accuracy >= 78 ? "A" : accuracy >= 60 ? "B" : "C";

    return {
      stage: "mining",
      mineId: this.mineId,
      mineName: this.mine.name,
      doubleTime: this.doubleTime,
      endedByFullBag,
      rank,
      score: this.score,
      accuracy,
      maxCombo: this.maxCombo,
      bag: { ...this.sessionBag },
      bagCount: this.bagCount,
      bagCapacity: this.bagCapacity,
      xpGained: this.sessionXp,
      pickaxeRemainingDur: this.pickaxeBrokeThisRun ? 0 : this.pickaxeDurability,
      pickaxeBroke: this.pickaxeBrokeThisRun,
      blockedByTierCount: this.blockedByTierCount,
      chippedOresLost: this.chippedOresLost,
      bagSummaryText: this.getBagSummaryText(),
      counts: { ...this.counts },
    };
  }

  returnToHub() {
    this.app.returnToHub(this.resultShown ? this.finalSummary : null);
  }

  _getApproachingCueNote() {
    if (this.bagFullClosing) return null;
    let best = null;
    for (const n of this.notes) {
      if (n.state !== "upcoming") continue;
      const beatsUntil = n.beat - this.songBeat;
      if (beatsUntil <= n.cueBeats && beatsUntil >= -0.30) {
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

    ctx.fillStyle = this.mine.bgColor;
    ctx.fillRect(0, 0, 320, 180);

    const minCol = Math.floor(this.visualCol - ACTIVE_COL_X / TILE) - 2;
    const maxCol = Math.ceil(this.visualCol + (320 - ACTIVE_COL_X) / TILE) + 2;

    for (let c = minCol; c <= maxCol; c++) {
      const sx = Math.round(ACTIVE_COL_X + (c - this.visualCol) * TILE);
      const isHiddenBehindWall = c > this.currentCol;

      for (let r = 0; r < 12; r++) {
        if (r >= TUNNEL_TOP && r <= TUNNEL_BOT) continue;
        if (isHiddenBehindWall) {
          sprites.drawFrame(ctx, "cave_tiles", FOG_TILE, sx, r * TILE);
          continue;
        }
        const hash = Math.abs((c * 37 + r * 17) ^ (c * 11));
        let tIdx = this.mine.stoneTile;
        if (r === 9 && hash % 6 === 0) tIdx = this.mine.floorAccentTile;
        sprites.drawFrame(ctx, "cave_tiles", tIdx, sx, r * TILE);
      }

      for (let r = TUNNEL_TOP; r <= TUNNEL_BOT; r++) {
        sprites.drawFrame(ctx, "cave_tiles", isHiddenBehindWall ? FOG_TILE : this.mine.wallTile, sx, r * TILE);
      }

      const isOpen = c < 0 || (c < this.columns.length && this.columns[c].broken);
      if (isOpen && this.mine.hasBeams && ((c % 5) + 5) % 5 === 2) {
        for (let r = TUNNEL_TOP; r <= TUNNEL_BOT; r++) {
          sprites.drawFrame(ctx, "cave_tiles", 20, sx, r * TILE);
        }
      }
      if (isOpen && this.mine.hasBeams) {
        sprites.drawFrame(ctx, "cave_tiles", 21, sx, TUNNEL_TOP * TILE);
      }

      if (c >= 0) {
        const colObj = c < this.columns.length ? this.columns[c] : null;
        const solid = colObj ? !colObj.broken : true;
        if (solid) {
          if (isHiddenBehindWall) {
            for (let r = TUNNEL_TOP; r <= TUNNEL_BOT; r++) {
              sprites.drawFrame(ctx, "cave_tiles", FOG_TILE, sx, r * TILE);
            }
            continue;
          }

          const jitterX = colObj && colObj.shakeTimer > 0 ? Math.round((Math.random() - 0.5) * 2) : 0;
          for (let r = TUNNEL_TOP; r <= TUNNEL_BOT; r++) {
            const isTargetRow = r === 7;
            let tIdx = this.mine.stoneTile;
            if (colObj && isTargetRow) {
              tIdx = colObj.tileIdx;
            } else if (colObj && r === 6 && (colObj.isVein || colObj.oreId === "diamond" || colObj.oreId === "debris" || colObj.oreId === "lapis")) {
              tIdx = colObj.tileIdx;
            }
            sprites.drawFrame(ctx, "cave_tiles", tIdx, sx + jitterX, r * TILE);

            if (colObj && (isTargetRow || (r === 6 && colObj.isVein)) && colObj.hitsDone > 0) {
              const crackFrame = Math.min(4, Math.ceil((colObj.hitsDone / Math.max(1, colObj.hitsTotal)) * 4));
              sprites.drawFrame(ctx, "mine_cracks", crackFrame, sx + jitterX, r * TILE);
            }
          }

          if (colObj && colObj.revealFlash > 0) {
            ctx.fillStyle = `rgba(255, 250, 224, ${Math.min(0.42, colObj.revealFlash * 0.75)})`;
            ctx.fillRect(sx, TUNNEL_TOP * TILE, TILE, (TUNNEL_BOT - TUNNEL_TOP + 1) * TILE);
          }

          if (colObj && colObj.isVein && c === this.currentCol) {
            const charging = this.activeHoldNote && this.activeHoldNote.colIndex === c;
            const pulse = charging ? 0.55 + 0.35 * Math.sin(this.localTime * 18) : 0.30 + 0.25 * Math.sin(this.localTime * 8);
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

    const fogEdgeX = Math.round(ACTIVE_COL_X + (this.currentCol - this.visualCol + 1) * TILE);
    if (fogEdgeX < 320) {
      const fogGrad = ctx.createLinearGradient(fogEdgeX - 4, 0, Math.min(320, fogEdgeX + 26), 0);
      fogGrad.addColorStop(0, "rgba(10, 7, 16, 0.25)");
      fogGrad.addColorStop(1, "rgba(8, 6, 14, 0.92)");
      ctx.fillStyle = fogGrad;
      ctx.fillRect(Math.max(0, fogEdgeX - 4), 0, 324 - Math.max(0, fogEdgeX - 4), 180);
    }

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

    const cue = this._getApproachingCueNote();
    const pose = this._resolveKaelaPose(cue);
    // Smooth walk-out glide during graceful Backpack-Full closing + pixel-synced Pickaxe tier!
    const walkOutShift = this.bagFullClosing ? Math.round(Math.max(0, this.closingTimer - 0.85) * 42) : 0;
    sprites.drawMineFrame(ctx, pose.sheet, pose.frame, KAELA_X - walkOutShift, KAELA_Y, this.pickaxeMaterial, {
      flipX: this.bagFullClosing && this.closingTimer > 0.85,
    });

    for (const o of this.poppedOres) {
      sprites.drawFrame(ctx, "mine_ores", o.iconIdx, o.x, o.y);
    }

    this.particles.renderPixels(ctx);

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

    if (this.bagFullClosing && this.closingTimer > 1.2) {
      const fadeOut = Math.min(0.88, ((this.closingTimer - 1.2) / (this.closingDuration - 1.2)) * 0.88);
      ctx.fillStyle = `rgba(18, 12, 26, ${fadeOut})`;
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

    if (this.bagFullClosing) {
      if (this.closingTimer <= 0.85) {
        return { sheet: "kaela_mine_find", frame: Math.min(3, Math.floor((this.closingTimer / 0.85) * 4)) };
      }
      return { sheet: "kaela_mine_walk", frame: Math.floor(this.closingTimer * 10) % 8 };
    }

    if (this.activeHoldNote && this.activeHoldNote.state === "holding") {
      const beatsLeft = this.activeHoldNote.endBeat - this.songBeat;
      if (beatsLeft <= 0.36) return { sheet: "kaela_mine_charge", frame: 3 };
      return { sheet: "kaela_mine_charge", frame: 1 + (Math.floor(this.localTime * 8) % 2) };
    }

    if (this.action) {
      const p = Math.min(0.999, this.actionTimer / Math.max(0.05, this.actionDuration));
      if (this.action === "vein_cleave") {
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
        const f = p < 0.24 ? 1 : p < 0.68 ? 2 : 3;
        return { sheet: "kaela_mine_torch", frame: f };
      }
      if (this.action === "torch_miss") return { sheet: "kaela_mine_torch", frame: 4 };
      if (this.action === "find_ore") {
        return { sheet: "kaela_mine_find", frame: Math.min(3, Math.floor(p * 4)) };
      }
    }

    if (cue) {
      const { note, beatsUntil } = cue;
      const prog = 1 - Math.max(0, beatsUntil) / Math.max(0.4, note.cueBeats);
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
    const dtTag = this.doubleTime ? "HURRY • " : "";
    const pickTag = `${TOOL_STATS[this.pickaxeMaterial]?.name || "Iron"} ${this.pickaxeDurability}d`;
    const bagTag = `BAG ${this.bagCount}/${this.bagCapacity}`;
    const loot = `${pickTag} • ${this.getBagSummaryText()}`;
    let cueText = this.bagFullClosing ? "BAG FULL — HEADING HOME!" : "TAP / HOLD ON THE BEAT";
    let cueTone = this.bagFullClosing ? "cue-gold" : "";
    let holdProgress = null;
    let holdTargetPct = null;
    let holding = false;

    if (!this.bagFullClosing && this.activeHoldNote && this.activeHoldNote.state === "holding") {
      holding = true;
      const n = this.activeHoldNote;
      const dur = Math.max(0.1, n.endBeat - n.beat);
      const rawProg = Math.max(0, (this.songBeat - n.beat) / dur);
      const targetPct = ORES[n.oreId]?.holdTargetPct ?? 0.66;
      holdTargetPct = targetPct;
      holdProgress = Math.max(0, Math.min(1, rawProg * targetPct));
      if (rawProg >= 0.86 && rawProg <= 1.15) {
        cueText = "RELEASE NOW!";
        cueTone = "cue-release";
      } else if (rawProg > 1.15) {
        cueText = "OVERCHARGED!";
        cueTone = "cue-orange";
      } else {
        cueText = "HOLD — AIM FOR THE SQUARE";
        cueTone = "cue-gold";
      }
    } else if (!this.bagFullClosing) {
      const cue = this._getApproachingCueNote();
      if (cue && this._shouldShowGuideText(cue.note)) {
        const n = cue.note;
        const oreLabel = n.oreId ? ORES[n.oreId].short.toUpperCase() : "ROCK";
        if (n.type === "torch") {
          cueText = "TAP — PLACE TORCH";
          cueTone = "cue-orange";
        } else if (n.type === "vein") {
          cueText = `HOLD — ${oreLabel} VEIN`;
          cueTone = "cue-gold";
        } else if (n.isBreak) {
          cueText = `TAP — BREAK ${oreLabel}`;
          cueTone = "cue-gold";
        } else {
          cueText = `TAP — MINE ${oreLabel}`;
          cueTone = "cue-cyan";
        }
      } else if (this.songBeat < 8) {
        cueText = `ENTERING ${this.mine.shortName.toUpperCase()}...`;
        cueTone = "cue-cyan";
      }
    }

    return {
      title: `${dtTag}${this.mine.shortName.toUpperCase()} • ${bagTag}`,
      sub: loot,
      score: this.score,
      combo: this.combo,
      cueText,
      cueTone,
      holdProgress,
      holdTargetPct,
      holding,
      padMain: this.bagFullClosing ? "HEADING HOME..." : (holding ? "RELEASE IN THE SQUARE" : "MINE / HOLD"),
      padSub: "Tap to Mine & Light Torch • Hold for Dense Veins",
    };
  }

  // ==================== 1280x720 RAZOR-SHARP UI OVERLAY ====================

  renderUI(uiCtx) {
    const compact = this.app.isCompactPortrait();
    this.particles.renderTextsUI(uiCtx, compact ? 1.32 : 1);
    if (this.resultShown) return;

    const cue = this._getApproachingCueNote();

    // 1. Desktop Left & Right Translucent Side Overlays (Points 11 & 13!)
    if (!compact) {
      this._renderMiningSidePanels(uiCtx);
    }

    // 2. Challenging 50%-80% Sweet-Spot Hold Bar for Dense Ore Veins (Point 20!)
    if (this.activeHoldNote && this.activeHoldNote.state === "holding") {
      const n = this.activeHoldNote;
      const durBeats = Math.max(0.1, n.endBeat - n.beat);
      const durSec = Math.max(0.2, mineBeatToSec(n.endBeat) - mineBeatToSec(n.beat));
      const rawProg = Math.max(0, (this.songBeat - n.beat) / durBeats);
      const targetPct = ORES[n.oreId]?.holdTargetPct ?? 0.66;
      const fillPct = Math.max(0, Math.min(1.0, rawProg * targetPct));
      const bx = compact ? 420 : 460, by = compact ? 276 : 292, bw = compact ? 320 : 256, bh = compact ? 30 : 24;

      const halfPerfPx = Math.max(14, (this.perfectWin / durSec) * targetPct * bw);
      const sqCenter = bx + targetPct * bw;
      const sqLeft = Math.max(bx + 12, Math.round(sqCenter - halfPerfPx));
      const sqW = Math.min(bx + bw - 12 - sqLeft, Math.round(halfPerfPx * 2));
      const inSweet = rawProg >= 0.86 && rawProg <= 1.14;
      const overheated = rawProg > 1.14;

      uiCtx.save();
      this._roundRect(uiCtx, bx - 5, by - 5, bw + 10, bh + 10, 7);
      uiCtx.fillStyle = "rgba(16, 11, 24, 0.92)";
      uiCtx.fill();
      uiCtx.strokeStyle = overheated ? "#ff596c" : inSweet ? "#fffce0" : "#72f2ff";
      uiCtx.lineWidth = 3;
      uiCtx.stroke();

      // Base dark bar + Red Overcharge Danger Tail past the Perfect Square!
      uiCtx.fillStyle = "#261b34";
      uiCtx.fillRect(bx, by, bw, bh);
      const dangerX = sqLeft + sqW;
      if (dangerX < bx + bw) {
        uiCtx.fillStyle = "rgba(218, 48, 68, 0.36)";
        uiCtx.fillRect(dangerX, by, bx + bw - dangerX, bh);
      }

      // Live charge fill
      uiCtx.fillStyle = overheated ? "#ff4d64" : inSweet ? "#fffce0" : this.mine.accent;
      uiCtx.fillRect(bx, by, Math.round(fillPct * bw), bh);

      // Glowing Perfect Release Square (50%-80% based on ore!)
      uiCtx.fillStyle = inSweet ? "rgba(255, 252, 224, 0.38)" : "rgba(255, 224, 116, 0.18)";
      uiCtx.fillRect(sqLeft, by - 2, sqW, bh + 4);
      uiCtx.strokeStyle = inSweet ? "#ffffff" : "#ffe074";
      uiCtx.lineWidth = 3;
      uiCtx.strokeRect(sqLeft, by - 2, sqW, bh + 4);

      uiCtx.font = compact ? '700 22px "Chakra Petch", sans-serif' : '800 17px "Chakra Petch", sans-serif';
      uiCtx.textAlign = "center";
      uiCtx.lineWidth = 5;
      uiCtx.strokeStyle = "#140e1c";
      const lbl = overheated ? "TOO LATE!" : inSweet ? "RELEASE NOW!" : `CHARGE ${Math.round(targetPct * 100)}%`;
      uiCtx.strokeText(lbl, bx + bw / 2, by - 14);
      uiCtx.fillStyle = overheated ? "#ff6878" : inSweet ? "#fffce0" : "#ffe074";
      uiCtx.fillText(lbl, bx + bw / 2, by - 14);
      uiCtx.restore();
    }

    // 3. Visual Beat Rings (Always ON per Point 15!) + First-Time Only Text Guide (Point 18!)
    if (cue) {
      const { note, beatsUntil } = cue;
      let tx = (ACTIVE_COL_X + 8) * 4;
      let ty = (7 * TILE + 8) * 4;
      let col = "#72f2ff";
      const tapWord = compact ? "TAP" : "SPACE";
      const holdWord = compact ? "HOLD" : "HOLD SPACE";
      const oreTag = note.oreId ? ORES[note.oreId].short.toUpperCase() : "ROCK";
      let badge = `${tapWord}  •  MINE`;
      if (note.type === "torch") {
        tx = 134 * 4;
        ty = 92 * 4;
        col = "#ffae42";
        badge = `${tapWord}  •  TORCH`;
      } else if (note.type === "vein") {
        col = "#ffe074";
        badge = `${holdWord}  •  ${oreTag} VEIN`;
      } else if (note.isBreak) {
        col = note.oreId ? ORES[note.oreId].color : this.mine.accent;
        badge = `${tapWord}  •  BREAK`;
      }

      const norm = Math.max(0, beatsUntil / Math.max(0.4, note.cueBeats));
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

      // Point 18: Only show distracting text badge on first 2 occurrences per cue type!
      if (this._shouldShowGuideText(note)) {
        uiCtx.globalAlpha = 1;
        uiCtx.font = compact ? '800 21px "Chakra Petch", sans-serif' : '800 15px "Chakra Petch", sans-serif';
        const tw = uiCtx.measureText(badge).width + (compact ? 34 : 26);
        const th = compact ? 40 : 30;
        const px = Math.max(16, Math.min(1264 - tw, tx - tw / 2 + (compact ? 0 : 32)));
        const py = Math.max(compact ? 42 : 64, ty - (compact ? 152 : 178));

        this._roundRect(uiCtx, px, py, tw, th, 8);
        uiCtx.fillStyle = "rgba(18, 12, 26, 0.92)";
        uiCtx.fill();
        uiCtx.lineWidth = compact ? 3 : 2.5;
        uiCtx.strokeStyle = col;
        uiCtx.stroke();

        uiCtx.fillStyle = col;
        uiCtx.textAlign = "center";
        uiCtx.textBaseline = "middle";
        uiCtx.fillText(badge, px + tw / 2, py + th / 2);
      }
      uiCtx.restore();
    }

    // 4. Bottom Timing Meter (Always ON per Point 15!)
    if (!this.bagFullClosing) {
      const mw = compact ? 420 : 340, mx = (1280 - mw) / 2, my = 678;
      const gWin = this.goodWin;
      const pWin = this.perfectWin;
      uiCtx.save();
      this._roundRect(uiCtx, mx - 88, my - 20, mw + 176, 40, 8);
      uiCtx.fillStyle = "rgba(18, 12, 26, 0.86)";
      uiCtx.fill();
      uiCtx.strokeStyle = "rgba(255, 255, 255, 0.18)";
      uiCtx.lineWidth = 1.5;
      uiCtx.stroke();

      uiCtx.fillStyle = "#4d3c5c";
      uiCtx.fillRect(mx, my - 4, mw, 8);
      const sweetW = Math.round((pWin / gWin) * mw);
      uiCtx.fillStyle = "#72f2ff";
      uiCtx.fillRect(Math.round(mx + (mw - sweetW) / 2), my - 6, sweetW, 12);
      uiCtx.fillStyle = "#ffffff";
      uiCtx.fillRect(639, my - 12, 3, 24);

      this.recentDeltas.forEach((d, idx) => {
        const clamped = Math.max(-gWin, Math.min(gWin, d.delta));
        const px = Math.round(640 + (clamped / gWin) * (mw / 2));
        const isNewest = idx === this.recentDeltas.length - 1;
        uiCtx.fillStyle = d.quality === "perfect" ? "#ffffff" : d.quality === "early" ? "#84e8ff" : "#ff9b54";
        uiCtx.globalAlpha = isNewest ? 1.0 : 0.4;
        uiCtx.fillRect(px - (isNewest ? 4 : 2), my - (isNewest ? 12 : 7), isNewest ? 8 : 4, isNewest ? 24 : 14);
      });

      uiCtx.globalAlpha = 0.94;
      uiCtx.font = compact ? '800 16px "Chakra Petch", sans-serif' : '800 13px "Chakra Petch", sans-serif';
      uiCtx.textBaseline = "middle";
      uiCtx.fillStyle = "#84e8ff";
      uiCtx.textAlign = "right";
      uiCtx.fillText("EARLY", mx - 14, my);
      uiCtx.fillStyle = "#ff9b54";
      uiCtx.textAlign = "left";
      uiCtx.fillText("LATE", mx + mw + 14, my);
      uiCtx.restore();
    }

    // 5. Clean Top Progress Strip (leaves top-right clear for floating Gear button!)
    const prog = Math.max(0, Math.min(1, this.songBeat / MINE_TOTAL_BEATS));
    uiCtx.save();
    if (compact) {
      uiCtx.fillStyle = "#362742";
      uiCtx.fillRect(0, 0, 1280, 10);
      uiCtx.fillStyle = this.mine.accent;
      uiCtx.fillRect(0, 0, Math.round(1280 * prog), 10);
    } else {
      uiCtx.fillStyle = "rgba(18, 12, 26, 0.84)";
      uiCtx.fillRect(0, 0, 1280, 44);
      uiCtx.fillStyle = "#362742";
      uiCtx.fillRect(0, 0, 1280, 5);
      uiCtx.fillStyle = this.mine.accent;
      uiCtx.fillRect(0, 0, Math.round(1280 * prog), 5);

      uiCtx.textBaseline = "middle";
      uiCtx.font = '700 14px "Silkscreen", "Chakra Petch", sans-serif';
      uiCtx.textAlign = "left";
      const dtTag = this.doubleTime ? "HURRY • " : "";
      uiCtx.fillStyle = this.mine.accent;
      uiCtx.fillText(`${dtTag}${this.mine.shortName.toUpperCase()}`, 18, 25);

      uiCtx.textAlign = "right";
      uiCtx.font = '800 15px "Chakra Petch", sans-serif';
      const comboStr = this.combo >= 2 ? `${this.combo}x  •  ` : "";
      uiCtx.fillStyle = "#fff5e2";
      uiCtx.fillText(`${comboStr}${this.score} PTS`, 1204, 25);
    }

    const beatPulse = 1 - ((this.songBeat % 1) + 1) % 1;
    const pulseR = (compact ? 6.5 : 4.5) + beatPulse * beatPulse * (compact ? 7 : 5.5);
    uiCtx.fillStyle = this.doubleTime ? "#ffe074" : "#72f2ff";
    uiCtx.beginPath();
    uiCtx.arc(640, compact ? 28 : 25, pulseR, 0, Math.PI * 2);
    uiCtx.fill();

    if (this.toast.timer > 0) {
      const alpha = Math.min(1, this.toast.timer * 1.8);
      uiCtx.globalAlpha = alpha;
      const bw = compact ? 680 : 540, bh = compact ? 76 : 60;
      const bx = (1280 - bw) / 2, by = compact ? 52 : 62;
      this._roundRect(uiCtx, bx, by, bw, bh, 10);
      uiCtx.fillStyle = "rgba(18, 12, 26, 0.94)";
      uiCtx.fill();
      uiCtx.lineWidth = 2.5;
      uiCtx.strokeStyle = this.bagFullClosing ? "#ffe074" : this.mine.accent;
      uiCtx.stroke();

      uiCtx.textAlign = "center";
      uiCtx.font = compact ? '700 20px "Silkscreen", "Chakra Petch", sans-serif' : '700 16px "Silkscreen", "Chakra Petch", sans-serif';
      uiCtx.fillStyle = this.bagFullClosing ? "#ffe074" : this.mine.accent;
      uiCtx.fillText(this.toast.title, 640, by + (compact ? 26 : 22));
      uiCtx.font = compact ? '700 16px "Chakra Petch", sans-serif' : '700 14px "Chakra Petch", sans-serif';
      uiCtx.fillStyle = "#efe2f5";
      uiCtx.fillText(this.toast.subtitle, 640, by + (compact ? 54 : 44));
    }
    uiCtx.restore();
  }

  /**
   * Points 11 & 13: Translucent Left (Order Ore Goals) & Right (Gained Haul + Pickaxe + Mining XP Bar!) Side Overlays!
   */
  _renderMiningSidePanels(uiCtx) {
    const sprites = this.app.sprites;

    // --- LEFT PANEL: ORES NEEDED FOR ACTIVE ORDERS ---
    const lx = 14, ly = 60, lw = 248;
    const goalRows = this.orderOreNeeds.slice(0, 6);
    const lh = goalRows.length > 0 ? 44 + goalRows.length * 34 + 12 : 92;

    uiCtx.save();
    this._roundRect(uiCtx, lx, ly, lw, lh, 8);
    uiCtx.fillStyle = "rgba(16, 12, 24, 0.80)";
    uiCtx.fill();
    uiCtx.strokeStyle = "rgba(255, 224, 116, 0.48)";
    uiCtx.lineWidth = 2;
    uiCtx.stroke();

    uiCtx.fillStyle = "#ffe074";
    uiCtx.font = '700 12px "Silkscreen", "Chakra Petch", sans-serif';
    uiCtx.textAlign = "left";
    uiCtx.textBaseline = "middle";
    uiCtx.fillText("ORDER ORE GOALS", lx + 12, ly + 22);

    uiCtx.strokeStyle = "rgba(255, 224, 116, 0.22)";
    uiCtx.lineWidth = 1;
    uiCtx.beginPath();
    uiCtx.moveTo(lx + 10, ly + 36);
    uiCtx.lineTo(lx + lw - 10, ly + 36);
    uiCtx.stroke();

    if (goalRows.length === 0) {
      uiCtx.fillStyle = "#cfc1da";
      uiCtx.font = '600 13px "Chakra Petch", sans-serif';
      uiCtx.fillText("All active orders supplied!", lx + 12, ly + 60);
      uiCtx.fillStyle = "#9d8db0";
      uiCtx.font = '600 12px "Chakra Petch", sans-serif';
      uiCtx.fillText("Stockpile extra ores & XP.", lx + 12, ly + 78);
    } else {
      goalRows.forEach((row, idx) => {
        const ore = ORES[row.oreId];
        const ry = ly + 44 + idx * 34;
        const have = row.startOwned + (this.sessionBag[row.oreId] || 0);
        const done = have >= row.needed;
        sprites.drawOreIconUI(uiCtx, ore.iconIdx, lx + 12, ry + 3, 24);

        uiCtx.font = '700 14px "Chakra Petch", sans-serif';
        uiCtx.textAlign = "left";
        uiCtx.fillStyle = ore.color;
        uiCtx.fillText(ore.short, lx + 44, ry + 15);

        uiCtx.textAlign = "right";
        uiCtx.fillStyle = done ? "#7ef2a6" : "#fff5ea";
        uiCtx.fillText(`${have} / ${row.needed}${done ? " ✓" : ""}`, lx + lw - 12, ry + 15);
      });
    }
    uiCtx.restore();

    // --- RIGHT PANEL OVER FOG-OF-WAR: GAINED HAUL + BAG + PICKAXE + LIVE XP BAR! ---
    const rx = 994, ry = 60, rw = 272;
    const gainedList = ["debris", "diamond", "gold", "lapis", "iron", "quartz", "coal"].filter(
      (id) => (this.sessionBag[id] || 0) > 0
    );
    const gridRows = Math.max(1, Math.ceil(gainedList.length / 2));
    const rh = 196 + gridRows * 32;

    uiCtx.save();
    this._roundRect(uiCtx, rx, ry, rw, rh, 8);
    uiCtx.fillStyle = "rgba(14, 11, 22, 0.84)";
    uiCtx.fill();
    uiCtx.strokeStyle = "rgba(132, 232, 255, 0.46)";
    uiCtx.lineWidth = 2;
    uiCtx.stroke();

    // Header + Bag count
    uiCtx.textBaseline = "middle";
    uiCtx.textAlign = "left";
    uiCtx.font = '700 12px "Silkscreen", "Chakra Petch", sans-serif';
    uiCtx.fillStyle = "#84e8ff";
    uiCtx.fillText("HAUL GAINED", rx + 12, ry + 22);

    uiCtx.textAlign = "right";
    uiCtx.font = '800 14px "Chakra Petch", sans-serif';
    uiCtx.fillStyle = this.bagCount >= this.bagCapacity ? "#ffe074" : "#fff5ea";
    uiCtx.fillText(`BAG ${this.bagCount}/${this.bagCapacity}`, rx + rw - 12, ry + 22);

    // Bag Fill Meter
    const bagBarX = rx + 12, bagBarY = ry + 36, bagBarW = rw - 24;
    uiCtx.fillStyle = "#261b34";
    uiCtx.fillRect(bagBarX, bagBarY, bagBarW, 8);
    uiCtx.fillStyle = this.bagCount >= this.bagCapacity ? "#ffe074" : "#68eef8";
    uiCtx.fillRect(bagBarX, bagBarY, Math.round(Math.min(1, this.bagCount / Math.max(1, this.bagCapacity)) * bagBarW), 8);

    // Gained Ores Grid w/ crisp pixel icons!
    const listTop = ry + 54;
    if (gainedList.length === 0) {
      uiCtx.textAlign = "left";
      uiCtx.font = '600 13px "Chakra Petch", sans-serif';
      uiCtx.fillStyle = "#9e8fb2";
      uiCtx.fillText("No ores gathered yet...", rx + 12, listTop + 14);
    } else {
      gainedList.forEach((oreId, i) => {
        const ore = ORES[oreId];
        const col = i % 2;
        const row = Math.floor(i / 2);
        const ox = rx + 12 + col * 126;
        const oy = listTop + row * 32;
        sprites.drawOreIconUI(uiCtx, ore.iconIdx, ox, oy + 2, 24);
        uiCtx.textAlign = "left";
        uiCtx.font = '700 14px "Chakra Petch", sans-serif';
        uiCtx.fillStyle = ore.color;
        uiCtx.fillText(`+${this.sessionBag[oreId]} ${ore.short}`, ox + 30, oy + 14);
      });
    }

    // Pickaxe Durability Section
    const pickY = listTop + gridRows * 32 + 10;
    uiCtx.strokeStyle = "rgba(132, 232, 255, 0.2)";
    uiCtx.lineWidth = 1;
    uiCtx.beginPath();
    uiCtx.moveTo(rx + 10, pickY);
    uiCtx.lineTo(rx + rw - 10, pickY);
    uiCtx.stroke();

    const pTool = TOOL_STATS[this.pickaxeMaterial] || TOOL_STATS.iron;
    const durRatio = Math.max(0, Math.min(1, this.pickaxeDurability / Math.max(1, this.pickaxeMaxDurability)));
    uiCtx.textAlign = "left";
    uiCtx.font = '700 13px "Chakra Petch", sans-serif';
    uiCtx.fillStyle = pTool.accent;
    uiCtx.fillText(`${pTool.name} Pickaxe`, rx + 12, pickY + 18);
    uiCtx.textAlign = "right";
    uiCtx.fillStyle = durRatio <= 0.25 ? "#ff7888" : "#efe2f5";
    uiCtx.fillText(`${this.pickaxeDurability}/${this.pickaxeMaxDurability}`, rx + rw - 12, pickY + 18);

    uiCtx.fillStyle = "#261b34";
    uiCtx.fillRect(rx + 12, pickY + 30, rw - 24, 7);
    uiCtx.fillStyle = durRatio <= 0.25 ? "#ff596c" : durRatio <= 0.5 ? "#ffe074" : "#7ef2a6";
    uiCtx.fillRect(rx + 12, pickY + 30, Math.round(durRatio * (rw - 24)), 7);

    // Point 13: LIVE MINING XP PROGRESS BAR!
    const xpY = pickY + 52;
    let simLv = this.app.state.xpLevel || 0;
    let simPts = (this.app.state.xpPoints || 0) + this.sessionXp;
    while (simPts >= xpForNextLevel(simLv)) {
      simPts -= xpForNextLevel(simLv);
      simLv++;
    }
    const needPts = Math.max(1, xpForNextLevel(simLv));
    const xpRatio = Math.max(0, Math.min(1, simPts / needPts));

    uiCtx.textAlign = "left";
    uiCtx.font = '800 13px "Chakra Petch", sans-serif';
    uiCtx.fillStyle = "#8cff84";
    uiCtx.fillText(`EXP  Lv ${simLv}`, rx + 12, xpY + 8);
    uiCtx.textAlign = "right";
    uiCtx.fillStyle = "#c8ffc4";
    uiCtx.fillText(`+${this.sessionXp} XP`, rx + rw - 12, xpY + 8);

    uiCtx.fillStyle = "#16241b";
    uiCtx.fillRect(rx + 12, xpY + 20, rw - 24, 10);
    uiCtx.strokeStyle = "#3f7d4d";
    uiCtx.lineWidth = 1.2;
    uiCtx.strokeRect(rx + 12, xpY + 20, rw - 24, 10);
    uiCtx.fillStyle = "#62eb76";
    uiCtx.fillRect(rx + 13, xpY + 21, Math.round(xpRatio * (rw - 26)), 8);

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

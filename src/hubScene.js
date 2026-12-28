/**
 * Pure 16-Bit V3 Retro Interactive Workshop Hub (320x180 pixel canvas + 1280x720 crisp HD UI!)
 * Lore & Daily Loop:
 *   Kaela Kovalskia, the legendary Blacksmith living peacefully in her home & workshop.
 *   - 4-Quarter Daily Cap: 3/4 Active Slots (Mining or Forging in any order!) + 1/4 Mandatory Sleep!
 *     * Slot 0 (Morning) -> Slot 1 (Afternoon) -> Slot 2 (Night) -> Slot 3 (Bedtime: must hang Coat & Sleep!)
 *   - 6 Interactive Stations:
 *     1. Cozy Bed          -> Take 1/4 Sleep (Coat OFF required) -> advances to Next Morning & rolls 2-4 fresh Orders!
 *     2. Capstock          -> Put On / Hang Up Long Coat (required outdoors to enter Mines, must be OFF to sleep!)
 *     3. Front Door        -> Choose 1 Mine per Session (Overworld Mineshaft / Deepslate Caverns / The Nether!)
 *     4. Request Board     -> Open Workshop Ledger (Active Orders up to 8, Chest & Stock, Backpack & Forge Upgrades Shop!)
 *     5. Galon-chan & Rack -> Toggle Practice Mode, Greet Galon-chan & view Forged Gear Trophy Rack!
 *     6. Anvil & Forge     -> Open Forge Queue Planner (pick 1..maxForge items in order; 5-8 unlocks 2x Rush Tempo!)
 */
import { ParticleSystem } from "./particles.js";
import { BEAT_SEC } from "./beatmap.js";
import { ACTIONS_PER_DAY, getDayPhaseMeta, getGearMeta } from "./gameData.js";

const STATIONS = [
  { id: "bed",      x: 40,  minX: 16,  maxX: 68,  promptY: 84, label: "COZY BED",                 action: "SPACE  •  Sleep (1/4 Day)" },
  { id: "capstock", x: 88,  minX: 69,  maxX: 103, promptY: 78, label: "CAPSTOCK (COAT STAND)",    action: "SPACE  •  Put On Coat" },
  { id: "door",     x: 124, minX: 104, maxX: 144, promptY: 56, label: "WORKSHOP FRONT DOOR",      action: "SPACE  •  Choose Mine!" },
  { id: "monitor",  x: 164, minX: 145, maxX: 184, promptY: 88, label: "ORDERS, CHEST & SHOP",     action: "SPACE  •  Open Ledger" },
  { id: "galon",    x: 202, minX: 185, maxX: 218, promptY: 46, label: "TROPHY RACK & GALON-CHAN", action: "SPACE  •  Practice / Greet" },
  { id: "anvil",    x: 246, minX: 219, maxX: 280, promptY: 94, label: "ANVIL & FORGE",            action: "SPACE  •  Plan Forge Queue!" },
];

const SLEEP_QUIPS = [
  "Even a legendary blacksmith takes her 1/4 rest... Zzz...",
  "No sleep? Nah — 1/4 nap keeps the hammer clanks crispy!",
  "Dreaming of Ancient Debris veins and S-Rank tips...",
  "Zzz... clank... clank... mine... torch... tssss...",
];

const GALON_QUIPS = [
  "Galon-chan reminds you: check the Order Board before picking a Mine!",
  "Ga-chan bobs happily! Upgrade your Backpack so rare ores fit!",
  "Don't miss beats or Galon-chan's water turns crimson red!",
];

export class HubScene {
  constructor(app) {
    this.app = app;
    this.particles = new ParticleSystem();
    this.time = 0;

    this.x = 46;
    this.y = 88;
    this.facing = 1;
    this.state = "idle"; // idle | walk | quirk | coat_swap | bed_enter | sleeping | bed_wake | door_exit | forge_prep
    this.stateTime = 0;
    this.idleQuirkTimer = 4.5;
    this.quirkKind = 0;

    this.walkSpeed = 76;
    this.footstepAccum = 0;
    this.emberAccum = 0;

    this.clickTargetX = null;
    this.clickStation = null;

    this.pemaloeHop = 0;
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
      this.morningSlipSummary = `${orderCount} Active Order${orderCount === 1 ? "" : "s"} on the Board  •  3/4 Active Slots Ready!`;
      this.galonMood = "happy";
      this.galonMoodTimer = 3.0;
      this.showBubble(
        `Day ${this.app.state.dayNumber} Morning! Check the Order Board (${orderCount} orders), grab your Coat & pick a Mine!`,
        6.0
      );
      return;
    }

    if (fromStageResult && fromStageResult.stage === "mining") {
      this.x = 124;
      this.facing = 1;
      this.galonMood = fromStageResult.rank === "C" ? "angry" : "happy";
      this.galonMoodTimer = 3.2;
      this.particles.spawnSparkles(124, 110, 12, 34, 24);
      if (slotsLeft <= 0) {
        this.showBubble(
          `Stored ${fromStageResult.bagCount} ores (${fromStageResult.bagSummaryText})! 3/4 day spent — hang up your Coat & take your 1/4 Sleep!`,
          6.2
        );
      } else {
        this.showBubble(
          `Stored ${fromStageResult.bagCount} ores (${fromStageResult.bagSummaryText})! ${slotsLeft} action${slotsLeft === 1 ? "" : "s"} left — Mine again or head to the Anvil!`,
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
      if (fromStageResult.forgedCount > 0) {
        this.particles.spawnSparkles(202, 72, 16, 48, 26);
      }
      const coinNote = fromStageResult.totalCoinsEarned > 0 ? ` Earned +${fromStageResult.totalCoinsEarned}c!` : "";
      if (slotsLeft <= 0) {
        this.showBubble(
          `Forged ${fromStageResult.forgedCount}/${fromStageResult.targetCount} gear!${coinNote} 3/4 day done — hang your Coat & Sleep in Bed!`,
          6.0
        );
      } else {
        this.showBubble(
          `Forged ${fromStageResult.forgedCount}/${fromStageResult.targetCount} gear!${coinNote} ${slotsLeft} action${slotsLeft === 1 ? "" : "s"} left today.`,
          5.4
        );
      }
      return;
    }

    this.x = 160;
    this.facing = 1;
    const phase = getDayPhaseMeta(this.app.state.slotsUsed);
    this.showBubble(
      phase.tired
        ? `Day ${this.app.state.dayNumber} Bedtime — 3/4 actions spent! Hang Coat & sleep in Bed for Day ${this.app.state.dayNumber + 1}.`
        : `Day ${this.app.state.dayNumber} (${phase.label}) — ${slotsLeft}/${ACTIONS_PER_DAY} actions left • ${orderCount} orders waiting.`,
      4.5
    );
  }

  beginMineExit(mineId) {
    if (this.transitionActive) return;
    this.clickTargetX = null;
    this.clickStation = null;
    this.x = 124;
    this.facing = 1;
    this.state = "door_exit";
    this.stateTime = 0;
    this.transitionTarget = "mining";
    this.transitionPayload = mineId;
    this.app.audio.playDoorOpen();
    this.galonMood = "happy";
    this.galonMoodTimer = 2.0;
    this.particles.spawnSparkles(124, 96, 12, 30, 36);
    this.showBubble(`Heading out to ${mineId.toUpperCase()}! Watch the Fog-of-War!`, 2.0);
  }

  beginForgeLaunch(queue) {
    if (this.transitionActive) return;
    this.clickTargetX = null;
    this.clickStation = null;
    this.x = 236;
    this.facing = 1;
    this.state = "forge_prep";
    this.stateTime = 0;
    this.transitionTarget = "forge";
    this.transitionPayload = queue;
    this.galonMood = "happy";
    this.galonMoodTimer = 2.0;
    this.app.audio.playHammerClank("perfect");
    this.particles.spawnSparks(246, 118, 12, "perfect");
    const rushNote = queue.length > 4 ? " (2× RUSH!)" : "";
    this.showBubble(`Firing up the Forge for ${queue.length} piece${queue.length === 1 ? "" : "s"}${rushNote}!`, 1.8);
  }

  showBubble(text, dur = 3.8) {
    this.bubbleText = text;
    this.bubbleTimer = dur;
  }

  getActiveStation() {
    for (const s of STATIONS) {
      if (this.x >= s.minX && this.x <= s.maxX) return s;
    }
    return null;
  }

  getStationById(id) {
    return STATIONS.find((s) => s.id === id) || null;
  }

  getGoalSummary() {
    const slotsLeft = this.app.getActionsLeft();
    const orders = this.app.state.orders;
    if (slotsLeft <= 0) {
      return this.app.wearingCoat
        ? "3/4 Day Done! Hang Coat on Capstock → Take 1/4 Sleep in Bed!"
        : `3/4 Day Done! Sleep in Bed (1/4) to start Day ${this.app.state.dayNumber + 1}!`;
    }
    const craftableOrders = orders.filter((o) => this.app.canCraftOrder(o)).length;
    if (craftableOrders > 0) {
      return `${slotsLeft}/${ACTIONS_PER_DAY} Actions Left • ${craftableOrders} Order${craftableOrders === 1 ? "" : "s"} Ready at Anvil!`;
    }
    if (!this.app.wearingCoat) {
      return `${slotsLeft}/${ACTIONS_PER_DAY} Actions Left • Check Orders, Wear Coat & Mine!`;
    }
    return `${slotsLeft}/${ACTIONS_PER_DAY} Actions Left • Exit Front Door to pick a Mine!`;
  }

  getPrimaryActionMeta() {
    if (this.state === "sleeping") {
      return { sub: "1/4 SLEEP", main: "WAKE UP!", tone: "ready-gold" };
    }
    const st = this.getActiveStation();
    if (!st) {
      return { sub: "WORKSHOP", main: "EMOTE", tone: "" };
    }
    const tired = this.app.getActionsLeft() <= 0;
    if (st.id === "bed") {
      if (this.app.wearingCoat) return { sub: "COZY BED", main: "HANG COAT 1ST", tone: "" };
      return { sub: "1/4 SLEEP", main: `SLEEP → DAY ${this.app.state.dayNumber + 1}`, tone: "ready-gold" };
    }
    if (st.id === "capstock") {
      return { sub: "CAPSTOCK", main: this.app.wearingCoat ? "HANG COAT" : "WEAR COAT", tone: "ready-gold" };
    }
    if (st.id === "door") {
      if (tired) return { sub: "FRONT DOOR", main: "TOO TIRED!", tone: "" };
      if (!this.app.wearingCoat) return { sub: "FRONT DOOR", main: "NEED COAT!", tone: "" };
      return { sub: "FRONT DOOR", main: "CHOOSE MINE!", tone: "ready-cyan" };
    }
    if (st.id === "monitor") {
      return { sub: "LEDGER & SHOP", main: `ORDERS (${this.app.state.orders.length}/8)`, tone: "ready-gold" };
    }
    if (st.id === "galon") {
      return { sub: "GALON-CHAN", main: "GREET / PRAC", tone: "ready-cyan" };
    }
    if (st.id === "anvil") {
      if (tired) return { sub: "ANVIL & FORGE", main: "TOO TIRED!", tone: "" };
      return { sub: "ANVIL & FORGE", main: "FORGE QUEUE!", tone: "ready-gold" };
    }
    return { sub: st.label, main: "INTERACT", tone: "" };
  }

  triggerPrimaryAction() {
    if (this.transitionActive || this.app.hasOpenModal()) return;
    if (this.state === "sleeping") {
      this._wakeFromBed();
      return;
    }
    if (["bed_enter", "bed_wake", "forge_prep", "coat_swap", "door_exit"].includes(this.state)) {
      return;
    }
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
    if (["bed_enter", "bed_wake", "forge_prep", "coat_swap", "door_exit"].includes(this.state)) {
      return;
    }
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
    if (code === "KeyQ" && (this.state === "idle" || this.state === "quirk")) {
      this.triggerQuirk();
      return;
    }

    if (this.state === "sleeping") {
      if (
        code === "Space" || code === "KeyE" || code === "Enter" ||
        code === "ArrowLeft" || code === "ArrowRight" || code === "KeyA" || code === "KeyD"
      ) {
        this._wakeFromBed();
      }
      return;
    }

    if (["bed_enter", "bed_wake", "forge_prep", "coat_swap", "door_exit"].includes(this.state)) {
      return;
    }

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
    if (["bed_enter", "bed_wake", "forge_prep", "coat_swap", "door_exit"].includes(this.state)) {
      return;
    }

    const clampedX = Math.max(28, Math.min(264, px));
    let targetStation = null;
    if (py >= 28) {
      if (px <= 68) {
        targetStation = STATIONS[0];
      } else if (px >= 219) {
        targetStation = STATIONS[5];
      } else {
        for (const s of STATIONS) {
          if (px >= s.minX && px <= s.maxX) {
            targetStation = s;
            break;
          }
        }
      }
    }

    this.particles.spawnRing(targetStation ? targetStation.x : clampedX, 134, targetStation ? "#84e8ff" : "#ffe074", 10);

    if (targetStation && Math.abs(this.x - targetStation.x) < 20) {
      this.interactWith(targetStation);
    } else {
      this.clickTargetX = targetStation ? targetStation.x : clampedX;
      this.clickStation = targetStation;
    }
  }

  handlePointerDrag(px) {
    if (this.transitionActive || this.app.hasOpenModal()) return;
    if (["sleeping", "bed_enter", "bed_wake", "forge_prep", "coat_swap", "door_exit"].includes(this.state)) {
      return;
    }
    this.clickTargetX = Math.max(28, Math.min(264, px));
    this.clickStation = null;
  }

  _wakeFromBed() {
    this.state = "bed_wake";
    this.stateTime = 0;
    this.app.audio.playUISelect(true);

    const report = this.app.advanceToNextMorning();
    this.morningSlipTimer = 6.2;
    const expNote = report.expiredCount > 0 ? `  •  ${report.expiredCount} expired` : "";
    this.morningSlipSummary = `+${report.addedCount} New Order${report.addedCount === 1 ? "" : "s"}${expNote}  •  Total: ${this.app.state.orders.length}/8`;
    this.galonMood = "happy";
    this.galonMoodTimer = 3.0;
    this.showBubble(
      `Good morning, Day ${this.app.state.dayNumber}! +${report.addedCount} new requests on the board (${this.app.state.orders.length}/8 total). 3/4 action slots ready!`,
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
        this.showBubble("3/4 daily actions used! Kaela needs her 1/4 sleep — hang up the coat & hit the Bed!", 4.8);
        return;
      }
      if (!this.app.wearingCoat) {
        this.app.audio.playDoorLocked();
        this.galonMood = "surprised";
        this.galonMoodTimer = 2.4;
        this.particles.spawnText("PUT ON COAT FIRST!", 106, 68, "#ff9b54");
        this.showBubble("Chilly in the mines (and hot in the Nether!) — grab my long coat from the Capstock first!", 4.6);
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
        this.app.audio.playDoorLocked();
        this.galonMood = "angry";
        this.galonMoodTimer = 2.4;
        this.particles.spawnText("NEED 1/4 SLEEP!", 242, 84, "#ff7888");
        this.showBubble("Arms are tired after 3/4 shifts! Hang up your coat & sleep in Bed to recharge for tomorrow.", 4.8);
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
    if (this.morningSlipTimer > 0) this.morningSlipTimer = Math.max(0, this.morningSlipTimer - dt);
    if (this.galonMoodTimer > 0) {
      this.galonMoodTimer -= dt;
      if (this.galonMoodTimer <= 0) this.galonMood = "calm";
    }
    if (this.bubbleTimer > 0) this.bubbleTimer = Math.max(0, this.bubbleTimer - dt);

    const phase = getDayPhaseMeta(this.app.state.slotsUsed);
    this.emberAccum += dt;
    if (this.emberAccum > (phase.isDay ? 0.55 : 0.22)) {
      this.emberAccum = 0;
      this.particles.spawnEmber(288, 104, phase.isDay ? 0.45 : 0.95);
    }
    this.particles.update(dt);

    if (this.transitionActive) {
      this.transitionTimer += dt;
      if (this.transitionTimer >= 0.50) {
        const tgt = this.transitionTarget;
        const payload = this.transitionPayload;
        this.transitionActive = false;
        this.transitionTarget = null;
        this.transitionPayload = null;
        if (tgt === "mining") this.app.startMiningStage(payload);
        else if (tgt === "forge") this.app.startForgeStage(payload);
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
            ? "Long coat ON! Galon-chan matched too — Front Door is ready to pick a Mine!"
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
    if (this.state === "sleeping") {
      return;
    }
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
      if (this.stateTime >= 0.46) {
        this.transitionActive = true;
        this.transitionTimer = 0;
      }
      return;
    }
    if (this.state === "forge_prep") {
      if (this.stateTime >= 0.60) {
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
      this.x = Math.max(28, Math.min(264, this.x + moveDir * this.walkSpeed * dt));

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

  /** Render pure pixel art Workshop Hub (320x180 V3 Retro!) */
  render(ctx) {
    const sprites = this.app.sprites;
    const phase = getDayPhaseMeta(this.app.state.slotsUsed);
    const isDay = phase.isDay;
    const tired = phase.tired;
    const coatSuffix = this.app.wearingCoat ? "coat" : "nocoat";

    ctx.save();
    if (this.transitionActive) {
      const p = Math.min(1, this.transitionTimer / 0.50);
      const ease = p * p * (3 - 2 * p);
      const scale = 1 + ease * 1.15;
      const focusX = this.transitionTarget === "mining" ? 124 : 246;
      const focusY = this.transitionTarget === "mining" ? 96 : 114;
      ctx.translate(160, 90);
      ctx.scale(scale, scale);
      ctx.translate(-focusX * ease - 160 * (1 - ease), -focusY * ease - 90 * (1 - ease));
    }

    // 1. Morning/Afternoon Sunlit vs Night/Bedtime Moonlit Background
    const bgKey = isDay ? "workshop_hub_bg_day" : "workshop_hub_bg_night";
    sprites.drawFrame(ctx, bgKey, 0, 0, 0);

    // Subtle warm golden afternoon wash on Slot 1!
    if (phase.tint === "afternoon") {
      ctx.fillStyle = "rgba(255, 168, 72, 0.11)";
      ctx.fillRect(0, 0, 320, 180);
    }

    // 2. Workshop Front Door (0 = Unlocked, 1 = Open Exit, 2 = Padlocked when Tired/0 slots left!)
    const doorFrame = tired
      ? 2
      : (this.state === "door_exit" || (this.transitionActive && this.transitionTarget === "mining") ? 1 : 0);
    sprites.drawFrame(ctx, "workshop_door", doorFrame, 105, 60);

    // 3. Animated Furnace Fire
    const fireBase = isDay ? 0 : 4;
    const fireF = fireBase + (Math.floor(this.time * (isDay ? 5 : 8)) % 4);
    sprites.drawFrame(ctx, "furnace_fire", fireF, 274, 79, { dw: 40, dh: 32 });

    // 4. Wooden Capstock
    const capFrame = this.app.wearingCoat ? 1 : 0;
    sprites.drawFrame(ctx, "capstock", capFrame, 72, 87);

    // 5. Trophy Wall Rack: displays up to 4 recently forged gear pieces from `forgedGallery`!
    const gallery = this.app.state.forgedGallery || [];
    const displayGear = gallery.slice(-4);
    for (let i = 0; i < displayGear.length; i++) {
      const [mat, shp] = displayGear[i].split("_");
      const meta = getGearMeta(mat, shp);
      sprites.drawGear(ctx, meta.materialIdx, meta.shapeIdx, 4, 198, 49 + i * 8);
    }

    // 6. Pemaloe Penguin Plushie on stool
    let pemFrame = Math.floor(this.time / BEAT_SEC) % 2;
    if (this.pemaloeHop > 0) pemFrame = 2;
    sprites.drawFrame(ctx, "pemaloe", pemFrame, 150, 104);

    // 7. Floating GALON-CHAN
    const galSheet = `galon_${coatSuffix}`;
    const galBob = Math.round(Math.sin((this.time / BEAT_SEC) * Math.PI) * 2.2);
    let galFrame = Math.floor(this.time / BEAT_SEC) % 2;
    if (this.galonMood === "happy") galFrame = 2 + (Math.floor(this.time * 6) % 2);
    else if (this.galonMood === "surprised") galFrame = 4;
    else if (this.galonMood === "angry") galFrame = 5 + (Math.floor(this.time * 8) % 2);
    sprites.drawFrame(ctx, galSheet, galFrame, 191, 73 + galBob);

    // 8. Kaela 2025 Redebut Hub Sprite
    const drawX = Math.round(this.x - 24);
    const drawY = this.y;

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
      const pf = Math.min(3, Math.floor((this.stateTime / 0.60) * 4));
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

    // Little sleepy Zzz bubble above Kaela when 3/4 day is spent and she's walking around!
    if (tired && this.state !== "sleeping" && this.state !== "bed_enter") {
      const zf = Math.floor(this.time * 2.5) % 4;
      sprites.drawFrame(ctx, "zzz_fx", zf, Math.round(this.x + 6), drawY - 4);
    }

    this.particles.renderPixels(ctx);

    if (this.transitionActive) {
      const fade = Math.max(0, (this.transitionTimer - 0.25) / 0.25);
      ctx.fillStyle = `rgba(18, 12, 26, ${fade})`;
      ctx.fillRect(0, 0, 320, 180);
    }
    ctx.restore();
  }

  /** Render razor-sharp 1280x720 UI prompts, 4-Quarter Day Clock & Dialogue! */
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
          if (st.id === "bed") {
            if (this.app.wearingCoat) {
              act = "Hang Coat on Capstock First!";
              accent = "#ff9b54";
            } else {
              act = `${verb}  •  Sleep to Day ${this.app.state.dayNumber + 1} (1/4 Rest)`;
              accent = "#e2c8ff";
            }
          } else if (st.id === "capstock") {
            act = this.app.wearingCoat ? `${verb}  •  Hang Coat Up` : `${verb}  •  Wear Long Coat (For Mines!)`;
            accent = "#ff6b78";
          } else if (st.id === "door") {
            if (tired) {
              act = "3/4 DAY SPENT — SLEEP FIRST!";
              accent = "#ff7888";
            } else if (!this.app.wearingCoat) {
              act = "Wear Coat at Capstock First!";
              accent = "#ff9b54";
            } else {
              act = `${verb}  •  Choose Mine (1/4 Day)`;
              accent = "#72f2ff";
            }
          } else if (st.id === "monitor") {
            act = `${verb}  •  Orders (${this.app.state.orders.length}/8) • Chest • Shop`;
            accent = "#ffe074";
          } else if (st.id === "galon") {
            act = `${verb}  •  Practice: ${this.app.settings.practiceMode ? "ON" : "OFF"} (Greet Galon)`;
            accent = "#7de8f5";
          } else if (st.id === "anvil") {
            if (tired) {
              act = "3/4 DAY SPENT — SLEEP FIRST!";
              accent = "#ff7888";
            } else {
              act = `${verb}  •  Plan Forge Queue (Max ${this.app.getMaxForgeSlots()})`;
              accent = "#ffe074";
            }
          }
          this._drawPromptUI(uiCtx, st.x * 4, st.promptY * 4, st.label, act, accent, compact ? 1.28 : 1);
        }
      }
    }

    // 2. Morning Orders Slip Toast
    if (this.morningSlipTimer > 0 && this.morningSlipSummary) {
      const alpha = Math.min(1, this.morningSlipTimer * 1.5);
      uiCtx.save();
      uiCtx.globalAlpha = alpha;
      const bw = compact ? 680 : 560, bh = compact ? 76 : 66;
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

    // Mobile Portrait renders status, 4-quarter clock & dialogue in the native handheld deck below!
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
      uiCtx.strokeStyle = phase.isDay ? "#ffd474" : "#c88a70";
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
    this._roundRect(uiCtx, 16, 14, 592, 30, 6);
    uiCtx.fillStyle = "rgba(18, 12, 26, 0.84)";
    uiCtx.fill();
    uiCtx.strokeStyle = "rgba(255, 224, 116, 0.38)";
    uiCtx.lineWidth = 1.5;
    uiCtx.stroke();

    uiCtx.fillStyle = "#f2e5f5";
    uiCtx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    uiCtx.textAlign = "left";
    uiCtx.textBaseline = "middle";
    const coatTag = this.app.wearingCoat ? "Coat: ON" : "Coat: OFF";
    uiCtx.fillText(`A/D Walk  •  SPACE Act  •  O Orders/Shop  •  Q Emote  •  ${coatTag}`, 28, 29);
    uiCtx.restore();

    // 5. Top-Right 4-Quarter Day Clock & Goal Tracker!
    uiCtx.save();
    const ox = 804, oy = 12, ow = 460, oh = 52;
    this._roundRect(uiCtx, ox, oy, ow, oh, 8);
    uiCtx.fillStyle = "rgba(18, 12, 26, 0.90)";
    uiCtx.fill();
    uiCtx.strokeStyle = tired ? "#ff7888" : (phase.isDay ? "#80d4ff" : "#c89bff");
    uiCtx.lineWidth = 2;
    uiCtx.stroke();

    uiCtx.textAlign = "left";
    uiCtx.textBaseline = "middle";
    uiCtx.font = '800 13px "Segoe UI", system-ui, sans-serif';
    uiCtx.fillStyle = tired ? "#ff8896" : (phase.isDay ? "#80d4ff" : "#d8b4ff");
    uiCtx.fillText(`${phase.icon} DAY ${this.app.state.dayNumber} ${phase.label}`, ox + 14, oy + 17);

    // 4-Quarter visual pips (3 Active + 1 Sleep!)
    const used = this.app.state.slotsUsed;
    for (let q = 0; q < 4; q++) {
      const px = ox + ow - 134 + q * 30;
      const py = oy + 9;
      uiCtx.fillStyle =
        q === 3
          ? (tired ? "#e2c8ff" : "#3a2b4d")
          : (q < used ? "#4e3e5e" : "#ffe074");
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
    uiCtx.font = '700 12.5px "Segoe UI", system-ui, sans-serif';
    uiCtx.fillStyle = "#fff5e2";
    uiCtx.fillText(this.getGoalSummary(), ox + 14, oy + 38);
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

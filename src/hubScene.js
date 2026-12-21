/**
 * V4 Hi-Bit Pure Pixel Interactive Workshop Hub (640x360 V4 / 320x180 V3 fallback + 1280x720 crisp HD UI!)
 * Complete Day <-> Night Looping Flow:
 *   1. MORNING WAKE-UP (Daytime, Sunlit Window): Kaela wakes up from Bed (Coat OFF!) and receives a Sword Request!
 *   2. CAPSTOCK (Outdoor Coat Rule): Must put on her Long Coat before going out the Front Door to mine!
 *   3. FRONT DOOR (Daytime-Only): Unlocked during Daytime -> skips directly into 2D Cave Mining ("Time to Explore!")
 *      for the requested sword's Biome! Padlocked at Nighttime!
 *   4. RETURN HOME AT NIGHTTIME: Window shows starry moonlit sky, Door is locked, Forge roars bright orange!
 *   5. ANVIL & FORGE: Craft the requested Sword ("The Blacksmith's Apprentice") using the mined ores!
 *   6. SLEEP IN BED (Coat OFF only!): Hang coat on Capstock -> sleep -> wake up next Morning to the next Sword Request!
 *
 * Also features:
 *   - "EXPLODE SOON" Retro Monitor + Pemaloe Penguin: cycle Sword Commission or toggle Full 4-Sword Gauntlet!
 *   - Floating Galon-chan (Ga-chan!) & Trophy Sword Rack: toggle Practice Mode & watch your forged collection grow!
 */
import { ParticleSystem } from "./particles.js";
import { BEAT_SEC, SWORDS } from "./beatmap.js";

const STATIONS = [
  { id: "bed",      x: 40,  minX: 16,  maxX: 68,  promptY: 84, label: "COZY BED",               action: "SPACE  •  Sleep" },
  { id: "capstock", x: 88,  minX: 69,  maxX: 103, promptY: 78, label: "CAPSTOCK (COAT STAND)",  action: "SPACE  •  Put On Coat" },
  { id: "door",     x: 124, minX: 104, maxX: 144, promptY: 56, label: "WORKSHOP FRONT DOOR",    action: "SPACE  •  Go Mining!" },
  { id: "monitor",  x: 164, minX: 145, maxX: 184, promptY: 88, label: "REQUEST BOARD & PEMALOE", action: "SPACE  •  Next Request" },
  { id: "galon",    x: 202, minX: 185, maxX: 218, promptY: 46, label: "TROPHY RACK & GALON-CHAN", action: "SPACE  •  Practice / Greet" },
  { id: "anvil",    x: 246, minX: 219, maxX: 280, promptY: 94, label: "ANVIL & FORGE",          action: "SPACE  •  Start Forging!" },
];

const SLEEP_QUIPS = [
  "No sleep... just a quick nap until tomorrow morning's grind...",
  "GSH... Get Some Help (and a cozy nap until sunrise)...",
  "Dreaming of Ancient Debris and perfect anvil clanks...",
  "Zzz... clank... clank... mine... torch... tssss...",
];

const GALON_QUIPS = [
  "Galon-chan reminds you: stay hydrated while mining & forging!",
  "Ga-chan bobs happily! *glug glug*",
  "Don't miss beats or Galon-chan's water turns red!",
];

export class HubScene {
  constructor(app) {
    this.app = app;
    this.particles = new ParticleSystem();
    this.time = 0;

    // Kaela Hub position in canonical 320x180 virtual coordinates
    this.x = 46;
    this.y = 88;
    this.facing = 1;
    this.state = "idle"; // idle | walk | quirk | coat_swap | bed_enter | sleeping | bed_wake | door_exit | forge_prep
    this.stateTime = 0;
    this.idleQuirkTimer = 4.5;
    this.quirkKind = 0;

    this.walkSpeed = 72;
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
    this.transitionTarget = null; // "mining" | "forge" | "gauntlet"
    this.transitionActive = false;

    this.morningSlipTimer = 0; // Crisp Morning Commission Slip banner!
    this.sleepAdvancesDay = false;
  }

  enter(fromStageResult = null, isFreshMorningWake = false) {
    this.state = "idle";
    this.stateTime = 0;
    this.transitionActive = false;
    this.transitionTarget = null;
    this.transitionTimer = 0;
    this.clickTargetX = null;
    this.clickStation = null;
    this.idleQuirkTimer = 4.2;
    this.galonMood = "calm";
    this.galonMoodTimer = 0;

    const req = SWORDS[this.app.activeRequestSwordId];

    if (isFreshMorningWake) {
      // Begin Day waking up from Bed in sunlit Morning (Coat OFF!)
      this.x = 46;
      this.facing = 1;
      this.state = "bed_wake";
      this.stateTime = 0;
      this.morningSlipTimer = 6.2;
      this.galonMood = "happy";
      this.galonMoodTimer = 3.0;
      this.showBubble(
        `Day ${this.app.dayNumber} Morning! New Request: ${req.name} — grab your Coat at the Capstock & exit the Door to mine!`,
        6.0
      );
      return;
    }

    if (fromStageResult && fromStageResult.stage === "mining") {
      // Returned home from Cave Mining -> Now it's NIGHTTIME!
      this.x = 124;
      this.facing = 1;
      this.galonMood = fromStageResult.rank === "C" ? "angry" : "happy";
      this.galonMoodTimer = 3.5;
      this.particles.spawnSparkles(124, 110, 12, 34, 24);
      this.showBubble(
        `Back home by Nightfall with ${fromStageResult.totalOres} ores! Door's locked — head to the Anvil to forge the ${req.name}!`,
        5.8
      );
      return;
    }

    if (fromStageResult && fromStageResult.stage === "forge") {
      // Returned from Forging at Night!
      this.x = 236;
      this.facing = -1;
      if (fromStageResult.rank === "S") {
        this.galonMood = "happy";
        this.galonMoodTimer = 4.0;
        this.particles.spawnSparkles(202, 72, 16, 48, 26);
        this.showBubble(
          `Masterwork ${fromStageResult.swordName}! Hang up your coat & sleep in Bed to start Day ${this.app.dayNumber + 1}!`,
          5.6
        );
      } else if (fromStageResult.rank === "C") {
        this.galonMood = "angry";
        this.galonMoodTimer = 3.0;
        this.showBubble("Get Some Help... hang up your coat & rest in Bed for tomorrow's shift!", 5.0);
      } else {
        this.galonMood = "happy";
        this.galonMoodTimer = 2.8;
        this.showBubble(
          `${fromStageResult.swordName} forged! Hang your coat on the Capstock & sleep in Bed for Day ${this.app.dayNumber + 1}.`,
          5.2
        );
      }
      return;
    }

    this.x = 124;
    this.facing = 1;
    this.showBubble(`Day ${this.app.dayNumber} (${this.app.timeOfDay === "day" ? "Morning" : "Night"}) — Active Request: ${req.name}.`, 4.2);
  }

  showBubble(text, dur = 3.6) {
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
    const isDay = this.app.timeOfDay === "day";
    const req = SWORDS[this.app.activeRequestSwordId];
    if (isDay) {
      return this.app.wearingCoat
        ? `Goal: Exit Front Door -> Mine ${req.biomeName}!`
        : "Goal: Grab Coat at Capstock -> Exit Front Door!";
    }
    if (!this.app.forgedToday) {
      return `Goal: Forge ${req.name} at the Anvil!`;
    }
    return this.app.wearingCoat
      ? "Goal: Hang Coat on Capstock -> Sleep in Bed!"
      : `Goal: Sleep in Bed for Day ${this.app.dayNumber + 1}!`;
  }

  getPrimaryActionMeta() {
    if (this.state === "sleeping") {
      return { sub: "COZY BED", main: "WAKE UP!", tone: "ready-gold" };
    }
    const st = this.getActiveStation();
    if (!st) {
      return { sub: "WORKSHOP", main: "EMOTE", tone: "" };
    }
    const isDay = this.app.timeOfDay === "day";
    const req = SWORDS[this.app.activeRequestSwordId];
    if (st.id === "bed") {
      if (this.app.wearingCoat) return { sub: "COZY BED", main: "HANG COAT 1ST", tone: "" };
      return { sub: "COZY BED", main: isDay ? "QUICK NAP" : `SLEEP TO DAY ${this.app.dayNumber + 1}`, tone: "ready-gold" };
    }
    if (st.id === "capstock") {
      return { sub: "CAPSTOCK", main: this.app.wearingCoat ? "HANG COAT" : "WEAR COAT", tone: "ready-gold" };
    }
    if (st.id === "door") {
      if (!isDay) return { sub: "FRONT DOOR", main: "LOCKED (NIGHT)", tone: "" };
      if (!this.app.wearingCoat) return { sub: "FRONT DOOR", main: "NEED COAT!", tone: "" };
      return { sub: "FRONT DOOR", main: "GO MINING!", tone: "ready-cyan" };
    }
    if (st.id === "monitor") {
      return { sub: "REQUEST BOARD", main: "NEXT ORDER", tone: "ready-gold" };
    }
    if (st.id === "galon") {
      return { sub: "GALON-CHAN", main: "GREET / PRAC", tone: "ready-cyan" };
    }
    if (st.id === "anvil") {
      if (isDay && !this.app.minedToday) return { sub: "ANVIL & FORGE", main: "MINE 1ST", tone: "" };
      return { sub: "ANVIL & FORGE", main: `FORGE ${req.name.split(" ")[0].toUpperCase()}!`, tone: "ready-gold" };
    }
    return { sub: st.label, main: "INTERACT", tone: "" };
  }

  triggerPrimaryAction() {
    if (this.transitionActive) return;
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

  triggerGauntlet() {
    if (this.transitionActive) return;
    if (this.state === "sleeping") {
      this._wakeFromBed();
      return;
    }
    if (this.state !== "idle" && this.state !== "walk" && this.state !== "quirk") return;
    this.clickTargetX = null;
    this.clickStation = null;
    this.x = 236;
    this.facing = 1;
    this.state = "forge_prep";
    this.stateTime = 0;
    this.transitionTarget = "gauntlet";
    this.app.audio.playHammerClank("perfect");
    this.showBubble("Launching Full 4-Sword Forge Gauntlet!", 1.8);
  }

  goToStation(stationId) {
    if (this.transitionActive) return;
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
    if (code === "KeyG" && (this.state === "idle" || this.state === "walk")) {
      this.triggerGauntlet();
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
    if (this.transitionActive) return;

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
        targetStation = STATIONS[0]; // Forgiving full left Bed zone
      } else if (px >= 219) {
        targetStation = STATIONS[5]; // Forgiving full right Anvil & Furnace zone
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
    if (this.transitionActive) return;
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

    if (this.sleepAdvancesDay) {
      this.sleepAdvancesDay = false;
      this.app.advanceToNextMorning();
      const req = SWORDS[this.app.activeRequestSwordId];
      this.morningSlipTimer = 6.0;
      this.galonMood = "happy";
      this.galonMoodTimer = 3.0;
      this.showBubble(
        `Good morning! Day ${this.app.dayNumber} Request: ${req.name} — grab your Coat & head out the Front Door!`,
        5.8
      );
    } else {
      this.showBubble("Alright, no sleep! Back to grinding!", 2.8);
    }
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
    const isDay = this.app.timeOfDay === "day";
    const req = SWORDS[this.app.activeRequestSwordId];

    if (station.id === "bed") {
      // Cannot wear coat while asleep!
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
      this.sleepAdvancesDay = !isDay; // Sleeping at Nighttime advances cleanly into Next Sunlit Morning!
      this.app.audio.playUISelect(false);
      this.showBubble(
        this.sleepAdvancesDay
          ? `Sleeping until Day ${this.app.dayNumber + 1} sunrise... press SPACE to wake up!`
          : SLEEP_QUIPS[this.sleepQuipIdx % SLEEP_QUIPS.length],
        5.0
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
      // FRONT DOOR: Unlocked ONLY during Daytime AND requires Coat ON (per A3)!
      if (!isDay) {
        this.app.audio.playDoorLocked();
        this.galonMood = "surprised";
        this.galonMoodTimer = 2.0;
        this.particles.spawnText("LOCKED AT NIGHT!", 124, 62, "#ff7888");
        this.showBubble(
          `Front Door is locked at Nighttime! Forge the ${req.name} at the Anvil, then sleep until morning.`,
          4.5
        );
        return;
      }
      if (!this.app.wearingCoat) {
        this.app.audio.playDoorLocked();
        this.galonMood = "surprised";
        this.galonMoodTimer = 2.4;
        this.particles.spawnText("PUT ON COAT FIRST!", 106, 68, "#ff9b54");
        this.showBubble(
          "Chilly in the caves — grab my long coat from the Capstock right beside the door first!",
          4.6
        );
        return;
      }
      // Daytime + Coat ON -> Open Front Door & Head straight into 2D Cave Mining!
      this.x = 124;
      this.facing = 1;
      this.state = "door_exit";
      this.stateTime = 0;
      this.transitionTarget = "mining";
      this.app.audio.playDoorOpen();
      this.galonMood = "happy";
      this.galonMoodTimer = 2.0;
      this.particles.spawnSparkles(124, 96, 12, 30, 36);
      this.showBubble(`Time to explore ${req.biomeName}! Mining ores for ${req.name}!`, 2.0);
    } else if (station.id === "monitor") {
      // Bookshelf + Pemaloe + "EXPLODE SOON" Commission Terminal!
      this.pemaloeHop = 0.78;
      this.app.cycleSwordRequest();
      const nextReq = SWORDS[this.app.activeRequestSwordId];
      this.app.audio.playUISelect(true);
      this.particles.spawnSparkles(162, 108, 8, 20, 18);
      this.morningSlipTimer = 4.2;
      this.showBubble(
        `Commission switched -> ${nextReq.name} (${nextReq.biomeName})! Pemaloe cheers you on! [G] Full 4-Sword Gauntlet`,
        4.6
      );
    } else if (station.id === "galon") {
      this.app.settings.practiceMode = !this.app.settings.practiceMode;
      this.app.saveSettings();
      this.app.updateToolbarUI();
      this.app.audio.playUISelect(this.app.settings.practiceMode);
      this.galonMood = this.galonQuipIdx % 3 === 2 ? "angry" : "happy";
      this.galonMoodTimer = 2.6;
      this.particles.spawnSparkles(202, 92, 8, 34, 22);
      const q = GALON_QUIPS[this.galonQuipIdx % GALON_QUIPS.length];
      this.galonQuipIdx++;
      this.showBubble(`Practice Mode ${this.app.settings.practiceMode ? "ON" : "OFF"}!  —  ${q}`, 3.8);
    } else if (station.id === "anvil") {
      if (isDay && !this.app.minedToday) {
        // Gentle Day -> Mine -> Night -> Forge loop reminder!
        this.app.audio.playUISelect(false);
        this.particles.spawnText("MINE ORES FIRST!", 242, 86, "#ffe074");
        this.showBubble(
          `Need fresh ${req.biomeName} ores first! Put on your coat & head out the Front Door! (Or press G for 4-Sword Gauntlet)`,
          4.8
        );
        return;
      }
      this.x = 236;
      this.facing = 1;
      this.state = "forge_prep";
      this.stateTime = 0;
      this.transitionTarget = "forge";
      this.galonMood = "happy";
      this.galonMoodTimer = 2.0;
      this.app.audio.playHammerClank("perfect");
      this.particles.spawnSparks(246, 118, 12, "perfect");
      this.showBubble(`Time to forge the ${req.name}! Let's hit the beat.`, 1.8);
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

    const isDay = this.app.timeOfDay === "day";
    this.emberAccum += dt;
    if (this.emberAccum > (isDay ? 0.55 : 0.22)) {
      this.emberAccum = 0;
      this.particles.spawnEmber(288, 104, isDay ? 0.45 : 0.95);
    }
    this.particles.update(dt);

    if (this.transitionActive) {
      this.transitionTimer += dt;
      if (this.transitionTimer >= 0.52) {
        const tgt = this.transitionTarget;
        this.transitionActive = false;
        this.transitionTarget = null;
        if (tgt === "mining") this.app.startMiningStage(this.app.activeRequestSwordId);
        else if (tgt === "gauntlet") this.app.startForgeStage(null);
        else this.app.startForgeStage(this.app.activeRequestSwordId);
      }
      return;
    }

    if (this.state === "coat_swap") {
      if (this.stateTime >= 0.42) {
        this.app.wearingCoat = !this.app.wearingCoat;
        this.app.updateToolbarUI();
        this.galonMood = "happy";
        this.galonMoodTimer = 2.2;
        this.showBubble(
          this.app.wearingCoat
            ? (isDay
                ? "Long coat ON! Galon-chan matched too — the Front Door is ready for Cave Mining!"
                : "Long coat ON! Galon-chan put on her matching mini coat too.")
            : "Hung the coat back on the Capstock — ready to smith or sleep!",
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
      if (this.stateTime >= 0.92) {
        this.state = "idle";
        this.stateTime = 0;
        this.x = 66;
        this.facing = 1;
      }
      return;
    }
    if (this.state === "door_exit") {
      if (this.stateTime >= 0.48) {
        this.transitionActive = true;
        this.transitionTimer = 0;
      }
      return;
    }
    if (this.state === "forge_prep") {
      if (this.stateTime >= 0.65) {
        this.transitionActive = true;
        this.transitionTimer = 0;
      }
      return;
    }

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
      if (this.footstepAccum >= 0.30) {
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

  /** Render pure pixel art Workshop Hub (640x360 V4 Hi-Bit OR 320x180 V3 Retro!) */
  render(ctx) {
    const sprites = this.app.sprites;
    const S = sprites.pixelScale;
    const isDay = this.app.timeOfDay === "day";
    const coatSuffix = this.app.wearingCoat ? "coat" : "nocoat";

    ctx.save();
    if (this.transitionActive) {
      const p = Math.min(1, this.transitionTimer / 0.52);
      const ease = p * p * (3 - 2 * p);
      const scale = 1 + ease * 1.15;
      const focusX = (this.transitionTarget === "mining" ? 124 : 246) * S;
      const focusY = (this.transitionTarget === "mining" ? 96 : 114) * S;
      ctx.translate(160 * S, 90 * S);
      ctx.scale(scale, scale);
      ctx.translate(-focusX * ease - 160 * S * (1 - ease), -focusY * ease - 90 * S * (1 - ease));
    }

    // 1. Daytime Sunlit vs Nighttime Twilight Workshop Background (320x180 native V3 Retro!)
    const bgKey = isDay ? "workshop_hub_bg_day" : "workshop_hub_bg_night";
    sprites.drawFrame(ctx, bgKey, 0, 0, 0);

    // 2. Workshop Front Door (Frame 0 = Daytime Unlocked, Frame 1 = Swung Ajar, Frame 2 = Nighttime Padlocked!)
    const doorFrame = !isDay ? 2 : (this.state === "door_exit" || (this.transitionActive && this.transitionTarget === "mining") ? 1 : 0);
    sprites.drawFrame(ctx, "workshop_door", doorFrame, 105, 60);

    // 3. Animated Furnace Fire (Low gentle smolder in Daytime; Roaring orange blaze at Nighttime!)
    const fireBase = isDay ? 0 : 4;
    const fireF = fireBase + (Math.floor(this.time * (isDay ? 5 : 8)) % 4);
    sprites.drawFrame(ctx, "furnace_fire", fireF, 274, 79, { dw: 40, dh: 32 });

    // 4. Wooden Capstock (Coat Stand!) — Frame 0 = Coat Hanging, Frame 1 = Empty Pegs!
    const capFrame = this.app.wearingCoat ? 1 : 0;
    sprites.drawFrame(ctx, "capstock", capFrame, 72, 87);

    // 5. Forged Trophy Swords displayed on wall rack!
    const unlocked = this.app.progress.forgedSwords;
    for (let s = 0; s < 4; s++) {
      if (unlocked[s]) {
        sprites.drawSword(ctx, s, 4, 198, 49 + s * 8);
      }
    }

    // 6. Pemaloe Penguin Plushie on wooden stool (80 BPM bob + happy hop!)
    let pemFrame = Math.floor(this.time / BEAT_SEC) % 2;
    if (this.pemaloeHop > 0) pemFrame = 2;
    sprites.drawFrame(ctx, "pemaloe", pemFrame, 150, 104);

    // 7. Floating GALON-CHAN bobbing cleanly on 80 BPM + matching Kaela's Coat state!
    const galSheet = `galon_${coatSuffix}`;
    const galBob = Math.round(Math.sin((this.time / BEAT_SEC) * Math.PI) * 2.2);
    let galFrame = Math.floor(this.time / BEAT_SEC) % 2;
    if (this.galonMood === "happy") galFrame = 2 + (Math.floor(this.time * 6) % 2);
    else if (this.galonMood === "surprised") galFrame = 4;
    else if (this.galonMood === "angry") galFrame = 5 + (Math.floor(this.time * 8) % 2);
    sprites.drawFrame(ctx, galSheet, galFrame, 191, 73 + galBob);

    // 8. Kaela 2025 Redebut Hub Sprite!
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
      const cf = Math.min(3, Math.floor((this.stateTime / 0.42) * 4));
      const frame = this.app.wearingCoat ? 3 - cf : cf;
      sprites.drawFrame(ctx, "kaela_hub_coat_swap", frame, drawX, drawY);
    } else if (this.state === "door_exit") {
      const wf = Math.floor(this.stateTime * 10) % 8;
      sprites.drawFrame(ctx, `kaela_hub_walk_${coatSuffix}`, wf, drawX, drawY);
    } else if (this.state === "forge_prep") {
      const pf = Math.min(3, Math.floor((this.stateTime / 0.65) * 4));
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

    // 9. Pure Pixel Particles (embers, sparks, sparkles)
    this.particles.renderPixels(ctx);

    if (this.transitionActive) {
      const fade = Math.max(0, (this.transitionTimer - 0.26) / 0.26);
      ctx.fillStyle = `rgba(18, 12, 26, ${fade})`;
      ctx.fillRect(0, 0, 320, 180);
    }
    ctx.restore();
  }

  /** Render razor-sharp 1280x720 UI prompts, Day/Night Commission Tracker & dialogue! */
  renderUI(uiCtx) {
    if (this.transitionActive) return;

    const compact = this.app.isCompactPortrait();
    const verb = compact ? "TAP" : "SPACE";
    this.particles.renderTextsUI(uiCtx, compact ? 1.32 : 1);
    const isDay = this.app.timeOfDay === "day";
    const req = SWORDS[this.app.activeRequestSwordId];

    // 1. Contextual Floating Station Prompt
    if (!["forge_prep", "bed_enter", "bed_wake", "coat_swap", "door_exit"].includes(this.state)) {
      if (this.state === "sleeping") {
        this._drawPromptUI(
          uiCtx, 42 * 4, 72 * 4,
          this.sleepAdvancesDay ? `SLEEPING UNTIL DAY ${this.app.dayNumber + 1}...` : "POWER NAPPING...",
          `${verb}  •  Wake Up!`, "#e2c8ff", compact ? 1.28 : 1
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
              act = isDay ? `${verb}  •  Quick Nap` : `${verb}  •  Sleep to Day ${this.app.dayNumber + 1} Morning`;
              accent = "#e2c8ff";
            }
          } else if (st.id === "capstock") {
            act = this.app.wearingCoat
              ? `${verb}  •  Hang Coat Up`
              : (isDay ? `${verb}  •  Wear Long Coat (For Caves!)` : `${verb}  •  Wear Long Coat`);
            accent = "#ff6b78";
          } else if (st.id === "door") {
            if (!isDay) {
              act = "LOCKED AT NIGHTTIME";
              accent = "#ff7888";
            } else if (!this.app.wearingCoat) {
              act = "Wear Coat at Capstock First!";
              accent = "#ff9b54";
            } else {
              act = `${verb}  •  Explore ${req.biomeName}!`;
              accent = "#72f2ff";
            }
          } else if (st.id === "monitor") {
            act = `${verb}  •  Switch Commission (${req.name})`;
            accent = req.accent;
          } else if (st.id === "galon") {
            act = `${verb}  •  Practice: ${this.app.settings.practiceMode ? "ON" : "OFF"} (Greet Galon)`;
            accent = "#7de8f5";
          } else if (st.id === "anvil") {
            if (isDay && !this.app.minedToday) {
              act = compact ? "Mine Ores Outside First!" : "Mine Ores Outside First! (or [G] Gauntlet)";
              accent = "#ff9b54";
            } else {
              act = `${verb}  •  Forge ${req.name}!`;
              accent = "#ffe074";
            }
          }
          this._drawPromptUI(uiCtx, st.x * 4, st.promptY * 4, st.label, act, accent, compact ? 1.28 : 1);
        }
      }
    }

    // 2. Morning Commission Order Slip Toast (on wake-up / commission switch!)
    if (this.morningSlipTimer > 0 && isDay) {
      const alpha = Math.min(1, this.morningSlipTimer * 1.5);
      uiCtx.save();
      uiCtx.globalAlpha = alpha;
      const bw = compact ? 660 : 540, bh = compact ? 88 : 74;
      const bx = (1280 - bw) / 2, by = compact ? 22 : 70;
      this._roundRect(uiCtx, bx, by, bw, bh, 10);
      uiCtx.fillStyle = "rgba(22, 16, 30, 0.93)";
      uiCtx.fill();
      uiCtx.lineWidth = 2.5;
      uiCtx.strokeStyle = req.accent;
      uiCtx.stroke();

      uiCtx.textAlign = "center";
      uiCtx.font = compact ? '800 16px "Segoe UI", system-ui, sans-serif' : '800 13px "Segoe UI", system-ui, sans-serif';
      uiCtx.fillStyle = "#ffe074";
      uiCtx.fillText(`DAY ${this.app.dayNumber} MORNING SWORD COMMISSION`, 640, by + (compact ? 22 : 18));
      uiCtx.font = compact ? '900 24px "Segoe UI", system-ui, sans-serif' : '900 20px "Segoe UI", system-ui, sans-serif';
      uiCtx.fillStyle = req.accent;
      uiCtx.fillText(`${req.name.toUpperCase()}  ←  ${req.biomeName}`, 640, by + (compact ? 50 : 42));
      uiCtx.font = compact ? '700 15px "Segoe UI", system-ui, sans-serif' : '600 13px "Segoe UI", system-ui, sans-serif';
      uiCtx.fillStyle = "#efe2f5";
      uiCtx.fillText(`Mine: ${req.oreNames.join(" • ")}  (Grab Coat -> Exit Door!)`, 640, by + (compact ? 74 : 62));
      uiCtx.restore();
    }

    // On Mobile Portrait, the native crisp Mobile Deck renders the Phase/Goal/Dialogue & Controls directly below the stage!
    if (compact) return;

    // 3. Crisp Dialogue Banner at Bottom
    if (this.bubbleTimer > 0) {
      const alpha = Math.min(1, this.bubbleTimer * 2);
      uiCtx.save();
      uiCtx.globalAlpha = alpha;
      const bw = 920, bh = 44;
      const bx = (1280 - bw) / 2, by = 656;
      this._roundRect(uiCtx, bx, by, bw, bh, 8);
      uiCtx.fillStyle = "rgba(20, 14, 28, 0.92)";
      uiCtx.fill();
      uiCtx.lineWidth = 2;
      uiCtx.strokeStyle = isDay ? "#ffd474" : "#c88a70";
      uiCtx.stroke();

      uiCtx.fillStyle = "#fff5e2";
      uiCtx.font = '700 16px "Segoe UI", system-ui, sans-serif';
      uiCtx.textAlign = "center";
      uiCtx.textBaseline = "middle";
      uiCtx.fillText(this.bubbleText, 640, by + bh / 2);
      uiCtx.restore();
    }

    // 4. Top-Left Controls Pill
    uiCtx.save();
    this._roundRect(uiCtx, 16, 14, 598, 30, 6);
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
    uiCtx.fillText(`A/D Walk  •  SPACE Act  •  Q Emote  •  G 4-Sword Gauntlet  •  ${coatTag}`, 28, 29);
    uiCtx.restore();

    // 5. Top-Right Day/Night Objective Tracker Badge!
    uiCtx.save();
    const ox = 858, oy = 12, ow = 406, oh = 48;
    this._roundRect(uiCtx, ox, oy, ow, oh, 8);
    uiCtx.fillStyle = "rgba(18, 12, 26, 0.88)";
    uiCtx.fill();
    uiCtx.strokeStyle = isDay ? "#80d4ff" : "#c89bff";
    uiCtx.lineWidth = 2;
    uiCtx.stroke();

    uiCtx.textAlign = "left";
    uiCtx.textBaseline = "middle";
    uiCtx.font = '800 13px "Segoe UI", system-ui, sans-serif';
    uiCtx.fillStyle = isDay ? "#80d4ff" : "#d8b4ff";
    const phaseLabel = isDay ? `☀ DAY ${this.app.dayNumber} MORNING` : `☾ DAY ${this.app.dayNumber} NIGHT`;
    uiCtx.fillText(`${phaseLabel}   •   ${req.name}`, ox + 14, oy + 16);

    uiCtx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    uiCtx.fillStyle = "#fff5e2";
    uiCtx.fillText(this.getGoalSummary(), ox + 14, oy + 35);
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

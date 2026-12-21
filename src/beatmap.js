/**
 * Musical Beatmap for "The Blacksmith's Apprentice" (Kaela Kovalskia BGM)
 * Exact analyzed timing:
 *   BPM = 80.000 | Beat Period = 0.75000s | 1 Bar = 3.00000s | Total = 60 Bars (240 Beats, 180.0s)
 *
 * Supports BOTH:
 *   1. Single-Sword Commission Mode (`requestedSwordId = 0..3`, Day -> Night loop default!):
 *      Forges ONLY the requested sword type across a tight ~1:36 musical arc (Bars 0-32, 128 beats,
 *      with smooth fade-out right before the chorus transition) tailored to that sword's tier!
 *   2. Full 4-Sword Gauntlet Mode (`requestedSwordId = null`, optional via Workshop Monitor!):
 *      Forges all 4 swords back-to-back across the full 3:00 track!
 */

export const BPM = 80.0;
export const BEAT_SEC = 60.0 / BPM; // 0.75s exactly
export const FIRST_BEAT_OFFSET = 0.004;
export const TOTAL_BEATS = 240;
export const COMMISSION_END_BEAT = 128; // Bar 32 (~96s natural musical phrase boundary!)

export const SWORDS = [
  {
    id: 0,
    name: "Iron Shortsword",
    subtitle: "Stone Cavern Iron Commission",
    biomeName: "Iron Cavern",
    oreNames: ["Coal", "Iron Ore", "Rich Iron"],
    requestText: "Pemaloe Guard requests a crisp Iron Shortsword!",
    startBeat: 6,
    endBeat: 62,
    quenchBeat: 58,
    accent: "#b8d0e8",
  },
  {
    id: 1,
    name: "Crimson Katana",
    subtitle: "Dripstone Redstone & Ruby Commission",
    biomeName: "Crimson Dripstone",
    oreNames: ["Quartz", "Redstone", "Ruby Crystal"],
    requestText: "Guild Blade Request: Crimson Katana forged from Redstone & Ruby!",
    startBeat: 64,
    endBeat: 126,
    quenchBeat: 122,
    accent: "#ff667a",
  },
  {
    id: 2,
    name: "Obsidian Greatsword",
    subtitle: "Basalt Obsidian & Ancient Debris Commission",
    biomeName: "Deep Basalt & Obsidian",
    oreNames: ["Crying Shard", "Obsidian", "Ancient Debris"],
    requestText: "Legendary Grinder Order: Heavy Obsidian & Ancient Debris Greatsword!",
    startBeat: 128,
    endBeat: 190,
    quenchBeat: 186,
    accent: "#b98cff",
  },
  {
    id: 3,
    name: "Kovalskia Masterwork",
    subtitle: "Crystal Deepslate Diamond & Mythril Commission",
    biomeName: "Crystal Deepslate",
    oreNames: ["Gold Ore", "Diamond", "Starlight Mythril"],
    requestText: "Master Smith Order: Forge the Starlight Kovalskia Masterwork!",
    startBeat: 198,
    endBeat: 234,
    quenchBeat: 230,
    accent: "#ffe074",
  },
];

export function beatToSec(beat) {
  return FIRST_BEAT_OFFSET + beat * BEAT_SEC;
}

export function secToBeat(sec) {
  return (sec - FIRST_BEAT_OFFSET) / BEAT_SEC;
}

function makeNoteFactory(raw) {
  return (type, beat, swordId, extra = {}) => {
    raw.push({
      id: raw.length,
      type,
      beat,
      endBeat: extra.endBeat ?? beat,
      swordId,
      cueBeats: extra.cueBeats ?? (type === "quench" ? 2 : type === "hammer" ? 1.5 : 1),
      stageAfter: extra.stageAfter ?? null,
      label: extra.label ?? "",
      state: "upcoming",
      judgment: null,
      deltaMs: 0,
      cuePlayed0: false,
      cuePlayed1: false,
      dingPlayed: false,
    });
  };
}

/**
 * Single-Sword Commission Beatmap (Bars 0-31 | Beats 0-126 | ~1:36)
 * Forges ONLY `swordId` (0..3) through 4 satisfying craft phases:
 *   Phase 1 (Bars 2-7):  Stoke Forge & Smelt Mined Ore into Molten Blank
 *   Phase 2 (Bars 8-15): Rough Hammer Shaping (Groove A!)
 *   Phase 3 (Bars 16-23): Reheat & Precision Flip Refining (Guitar Breakdown!)
 *   Phase 4 (Bars 24-31): Final Tempering Flurry & Water Quench Finale!
 */
export function buildCommissionBeatmap(swordId = 0) {
  const sid = Math.max(0, Math.min(3, swordId));
  const raw = [];
  const add = makeNoteFactory(raw);

  // Phase 1: Stoke & Smelt Mined Ores (Bars 2-6)
  add("bellows", 10, sid, { cueBeats: 1.5, label: "STOKE THE FORGE!" });
  add("bellows", 14, sid, { cueBeats: 1.5 });
  add("burn", 18, sid, { endBeat: 21, cueBeats: 1.5, stageAfter: 1, label: "HOLD TO HEAT, RELEASE ON DING!" });

  // Phase 2: Intro Clanks + Main Groove A Shaping (Bars 6-15)
  add("hammer", 26, sid, { cueBeats: 2, stageAfter: 2, label: "CLANK ON THE BEAT!" });
  add("hammer", 30, sid, { cueBeats: 2 });

  add("hammer", 34, sid, { cueBeats: 1.5 });
  add("hammer", 36, sid, { cueBeats: 1.5 });
  add("hammer", 38, sid, { cueBeats: 1.5 });
  add("hammer", 40, sid, { cueBeats: 1.5 });
  if (sid >= 2) {
    add("hammer", 41, sid, { cueBeats: 1.0 });
  }

  add("burn", 43, sid, { endBeat: 45, cueBeats: 1.5, stageAfter: 2 });
  add("hammer", 47, sid, { cueBeats: 1.5 });
  add("hammer", 48, sid, { cueBeats: 1.0 });
  if (sid >= 1) {
    add("flip", 50, sid, { cueBeats: 1.2 });
  }

  add("hammer", 52, sid, { cueBeats: 1.5 });
  add("hammer", 54, sid, { cueBeats: 1.5 });
  if (sid >= 2) {
    add("hammer", 55, sid, { cueBeats: 1.0 });
  }
  add("hammer", 56, sid, { cueBeats: 1.5 });

  // Bars 15-17: Deep Second Heat for Refining!
  add("bellows", 60, sid, { cueBeats: 1.5 });
  if (sid >= 1) add("bellows", 62, sid, { cueBeats: 1.2 });
  add("bellows", 66, sid, { cueBeats: 1.5 });
  if (sid >= 2) add("bellows", 68, sid, { cueBeats: 1.2 });
  add("burn", 70, sid, { endBeat: 73, cueBeats: 1.5, stageAfter: 2 });

  // Phase 3: Guitar Breakdown — Blade Flip & Edge Craft (Bars 18-23)
  add("hammer", 76, sid, { cueBeats: 1.5 });
  add("hammer", 78, sid, { cueBeats: 1.5 });
  add("flip", 80, sid, { cueBeats: 1.5, label: "TAP TO FLIP THE BLADE!" });
  add("hammer", 82, sid, { cueBeats: 1.5 });
  add("hammer", 84, sid, { cueBeats: 1.5 });
  add("flip", 86, sid, { cueBeats: 1.5 });

  add("burn", 89, sid, { endBeat: 92, cueBeats: 1.5, stageAfter: 3 });
  add("hammer", 94, sid, { cueBeats: 1.5 });

  // Phase 4: Groove B Final Tempering & Quench! (Bars 24-31)
  add("hammer", 98, sid, { cueBeats: 1.5 });
  add("hammer", 100, sid, { cueBeats: 1.5 });
  add("flip", 102, sid, { cueBeats: 1.2 });
  add("hammer", 103, sid, { cueBeats: 1.0, stageAfter: 3 });
  if (sid >= 3) {
    add("hammer", 104, sid, { cueBeats: 1.0 });
  }

  add("bellows", 106, sid, { cueBeats: 1.5 });
  add("burn", 108, sid, { endBeat: 110, cueBeats: 1.2 });
  add("hammer", 112, sid, { cueBeats: 1.5 });

  add("hammer", 114, sid, { cueBeats: 1.2 });
  if (sid >= 1) add("hammer", 115, sid, { cueBeats: 1.0 });
  add("flip", 116, sid, { cueBeats: 1.0 });
  add("hammer", 118, sid, { cueBeats: 1.2 });
  if (sid >= 2) add("hammer", 119, sid, { cueBeats: 1.0 });

  // Grand Quench right before Bar 32!
  add("quench", 122, sid, { cueBeats: 2.0, stageAfter: 4, label: "COOL IN THE WATER TROUGH!" });
  return raw;
}

/**
 * Master beatmap builder:
 *   - requestedSwordId = 0..3 -> Single-Sword Commission shift (~1:36, 128 beats)
 *   - requestedSwordId = null -> Original Full 4-Sword Gauntlet (3:00, 240 beats)
 */
export function buildBeatmap(requestedSwordId = null) {
  if (requestedSwordId !== null && requestedSwordId !== undefined) {
    return buildCommissionBeatmap(requestedSwordId);
  }

  const raw = [];
  const add = makeNoteFactory(raw);

  // SWORD 1: IRON SHORTSWORD (Bars 2-15)
  add("bellows", 10, 0, { cueBeats: 1.5, label: "STOKE THE FORGE!" });
  add("bellows", 14, 0, { cueBeats: 1.5 });
  add("burn", 18, 0, { endBeat: 21, cueBeats: 1.5, stageAfter: 1, label: "HOLD TO HEAT, RELEASE ON DING!" });
  add("hammer", 26, 0, { cueBeats: 2, stageAfter: 2, label: "CLANK ON THE BEAT!" });
  add("hammer", 30, 0, { cueBeats: 2 });
  add("hammer", 34, 0, { cueBeats: 1.5 });
  add("hammer", 36, 0, { cueBeats: 1.5 });
  add("hammer", 38, 0, { cueBeats: 1.5 });
  add("hammer", 40, 0, { cueBeats: 1.5 });
  add("burn", 43, 0, { endBeat: 45, cueBeats: 1.5, stageAfter: 2 });
  add("hammer", 47, 0, { cueBeats: 1.5 });
  add("hammer", 48, 0, { cueBeats: 1.0 });
  add("hammer", 51, 0, { cueBeats: 1.5 });
  add("hammer", 53, 0, { cueBeats: 1.5, stageAfter: 3 });
  add("hammer", 55, 0, { cueBeats: 1.5 });
  add("quench", 58, 0, { cueBeats: 2.0, stageAfter: 4, label: "COOL IN THE WATER TROUGH!" });

  // SWORD 2: CRIMSON KATANA (Bars 16-31)
  add("bellows", 66, 1, { cueBeats: 1.5 });
  add("bellows", 68, 1, { cueBeats: 1.2 });
  add("burn", 70, 1, { endBeat: 73, cueBeats: 1.5, stageAfter: 1 });
  add("hammer", 76, 1, { cueBeats: 1.5, stageAfter: 2 });
  add("hammer", 78, 1, { cueBeats: 1.5 });
  add("flip", 80, 1, { cueBeats: 1.5, label: "TAP TO FLIP THE BLADE!" });
  add("hammer", 82, 1, { cueBeats: 1.5 });
  add("hammer", 84, 1, { cueBeats: 1.5 });
  add("flip", 86, 1, { cueBeats: 1.5 });
  add("burn", 89, 1, { endBeat: 92, cueBeats: 1.5, stageAfter: 2 });
  add("hammer", 94, 1, { cueBeats: 1.5 });
  add("hammer", 98, 1, { cueBeats: 1.5 });
  add("hammer", 100, 1, { cueBeats: 1.5 });
  add("flip", 102, 1, { cueBeats: 1.2 });
  add("hammer", 103, 1, { cueBeats: 1.0, stageAfter: 3 });
  add("bellows", 106, 1, { cueBeats: 1.5 });
  add("burn", 108, 1, { endBeat: 110, cueBeats: 1.2 });
  add("hammer", 112, 1, { cueBeats: 1.5 });
  add("hammer", 114, 1, { cueBeats: 1.2 });
  add("hammer", 115, 1, { cueBeats: 1.0 });
  add("flip", 116, 1, { cueBeats: 1.0 });
  add("hammer", 118, 1, { cueBeats: 1.2 });
  add("hammer", 119, 1, { cueBeats: 1.0 });
  add("quench", 122, 1, { cueBeats: 2.0, stageAfter: 4 });

  // SWORD 3: OBSIDIAN GREATSWORD (Bars 32-47)
  add("bellows", 130, 2, { cueBeats: 1.5 });
  add("bellows", 131, 2, { cueBeats: 1.0 });
  add("bellows", 132, 2, { cueBeats: 1.0 });
  add("burn", 134, 2, { endBeat: 137, cueBeats: 1.5, stageAfter: 1 });
  add("hammer", 140, 2, { cueBeats: 1.5, stageAfter: 2 });
  add("hammer", 142, 2, { cueBeats: 1.2 });
  add("flip", 143, 2, { cueBeats: 1.0 });
  add("hammer", 145, 2, { cueBeats: 1.2 });
  add("hammer", 146, 2, { cueBeats: 1.0 });
  add("hammer", 147, 2, { cueBeats: 1.0 });
  add("flip", 149, 2, { cueBeats: 1.2 });
  add("hammer", 151, 2, { cueBeats: 1.2 });
  add("hammer", 153, 2, { cueBeats: 1.2 });
  add("hammer", 154, 2, { cueBeats: 1.0 });
  add("bellows", 157, 2, { cueBeats: 1.5 });
  add("burn", 160, 2, { endBeat: 163, cueBeats: 1.5, stageAfter: 3 });
  add("hammer", 165, 2, { cueBeats: 1.2 });
  add("hammer", 166, 2, { cueBeats: 1.0 });
  add("flip", 167, 2, { cueBeats: 1.0 });
  add("hammer", 169, 2, { cueBeats: 1.2 });
  add("hammer", 170, 2, { cueBeats: 1.0 });
  add("hammer", 172, 2, { cueBeats: 1.2 });
  add("flip", 173, 2, { cueBeats: 1.0 });
  add("hammer", 174, 2, { cueBeats: 1.0 });
  add("hammer", 175, 2, { cueBeats: 1.0 });
  add("burn", 177, 2, { endBeat: 179, cueBeats: 1.2 });
  add("hammer", 181, 2, { cueBeats: 1.2 });
  add("hammer", 182, 2, { cueBeats: 1.0 });
  add("hammer", 183, 2, { cueBeats: 1.0 });
  add("quench", 186, 2, { cueBeats: 2.0, stageAfter: 4 });

  // SWORD 4: KOVALSKIA MASTERWORK (Bars 50-57)
  add("bellows", 201, 3, { cueBeats: 1.5, label: "FINAL MASTERWORK!" });
  add("burn", 203, 3, { endBeat: 206, cueBeats: 1.5, stageAfter: 1 });
  add("hammer", 209, 3, { cueBeats: 1.5, stageAfter: 2 });
  add("hammer", 210, 3, { cueBeats: 1.0 });
  add("flip", 211, 3, { cueBeats: 1.0 });
  add("hammer", 213, 3, { cueBeats: 1.2 });
  add("hammer", 214, 3, { cueBeats: 1.0 });
  add("flip", 215, 3, { cueBeats: 1.0 });
  add("hammer", 217, 3, { cueBeats: 1.2, stageAfter: 3 });
  add("hammer", 218, 3, { cueBeats: 1.0 });
  add("burn", 220, 3, { endBeat: 222, cueBeats: 1.2 });
  add("hammer", 224, 3, { cueBeats: 1.2 });
  add("hammer", 225, 3, { cueBeats: 1.0 });
  add("hammer", 226, 3, { cueBeats: 1.0 });
  add("quench", 230, 3, { cueBeats: 2.0, stageAfter: 4, label: "FINAL QUENCH!" });

  return raw;
}

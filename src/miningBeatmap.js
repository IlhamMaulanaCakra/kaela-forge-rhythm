/**
 * Musical Beatmap for Daytime Cave Mining — "Time to Explore!" (Kaela Kovalskia BGM)
 * Exact analyzed timing:
 *   BPM = 126.000 | Beat Period = 0.47619s | 1 Bar = 1.90476s | Offset = 0.0214s
 *   Expedition arc = Bars 0-56 (Beats 0-224, ~1:46.7 ending cleanly on the Bar 56 marimba drop!)
 *
 * Strictly 1-Button (Space / Z / Click) Minecraft-Inspired Cave Mining:
 *   - "mine"  : Multi-hit pickaxe strikes at the SAME block spot (2-4 hits -> progressive crack stages -> SHATTER!)
 *   - "torch" : Tunnel gets dark -> Tap on beat to slap a glowing pixel Torch onto the cave wall!
 *   - "vein"  : Hold & Release on a dense sparkling Ore Vein (matches Forging's Burn Hold mechanic!)
 *
 * Each Sword Request sends Kaela into ONE matching Biome mining its 3 distinct biome ores!
 */

export const MINE_BPM = 126.0;
export const MINE_BEAT_SEC = 60.0 / MINE_BPM; // 0.47619048s
export const MINE_OFFSET = 0.0214;
export const MINE_TOTAL_BEATS = 224; // Bar 56 natural phrase resolution (~106.7s)

export const MINE_BIOMES = [
  {
    id: 0,
    swordName: "Iron Shortsword",
    name: "Iron Cavern",
    subtitle: "Mine Coal, Iron Ore & Rich Iron Veins!",
    accent: "#b8d0e8",
    bgColor: "#222533",
    stoneTile: 0,
    wallTile: 1,
    oreTiles: [2, 3, 4],          // Coal, Iron Ore, Dense Rich Iron Vein
    oreIcons: [0, 1, 2],          // indices into mine_ores.png
    oreNames: ["Coal", "Iron Ore", "Rich Iron"],
    floorAccentTile: 23,          // Mossy stone
  },
  {
    id: 1,
    swordName: "Crimson Katana",
    name: "Crimson Dripstone",
    subtitle: "Mine Quartz, Redstone & Ruby Crystal Veins!",
    accent: "#ff667a",
    bgColor: "#2b1c1f",
    stoneTile: 5,
    wallTile: 6,
    oreTiles: [7, 8, 9],          // Quartz, Redstone, Dense Ruby Vein
    oreIcons: [3, 4, 5],
    oreNames: ["Quartz", "Redstone", "Ruby Crystal"],
    floorAccentTile: 5,
  },
  {
    id: 2,
    swordName: "Obsidian Greatsword",
    name: "Deep Basalt & Obsidian",
    subtitle: "Grind Crying Obsidian, Obsidian & Ancient Debris!",
    accent: "#b98cff",
    bgColor: "#1a1626",
    stoneTile: 10,
    wallTile: 11,
    oreTiles: [12, 13, 14],       // Crying Obsidian, Obsidian, Ancient Debris!
    oreIcons: [6, 7, 8],
    oreNames: ["Crying Shard", "Obsidian", "Ancient Debris"],
    floorAccentTile: 22,          // Glowing lava accent!
  },
  {
    id: 3,
    swordName: "Kovalskia Masterwork",
    name: "Crystal Deepslate",
    subtitle: "Mine Gold, Diamond & Starlight Mythril Veins!",
    accent: "#ffe074",
    bgColor: "#141828",
    stoneTile: 15,
    wallTile: 16,
    oreTiles: [17, 18, 19],       // Gold, Diamond, Starlight Mythril Vein!
    oreIcons: [9, 10, 11],
    oreNames: ["Gold Ore", "Diamond", "Starlight Mythril"],
    floorAccentTile: 15,
  },
];

export function mineBeatToSec(beat) {
  return MINE_OFFSET + beat * MINE_BEAT_SEC;
}

export function mineSecToBeat(sec) {
  return (sec - MINE_OFFSET) / MINE_BEAT_SEC;
}

/**
 * Generates the choreographed 1-Button Mining Beatmap AND its matching 2D tunnel column sequence
 * for the requested biomeId (0..3)!
 * Every rock/ore column has exact multi-hit beats, every dark segment ends in a Torch beat,
 * and dense sparkling ore veins use Hold -> Release!
 */
export function buildMiningBeatmap(biomeId = 0) {
  const bId = Math.max(0, Math.min(3, biomeId));
  const biome = MINE_BIOMES[bId];
  const notes = [];
  const columns = []; // index 0..N-1 -> { colIndex, tileIdx, oreTier (-1 stone, 0 common, 1 main, 2 dense), hitsTotal, cracked, broken }

  let colCursor = 0;

  // Helper: add a multi-hit rock/ore column at `beatList` (all hits mine the SAME block spot!)
  const addBlock = (beatList, oreTier, label = "") => {
    const colIndex = colCursor++;
    const tileIdx = oreTier < 0 ? biome.stoneTile : biome.oreTiles[oreTier];
    columns.push({
      colIndex,
      tileIdx,
      oreTier, // -1 = plain stone, 0 = common ore, 1 = primary ore, 2 = dense rare vein
      hitsTotal: beatList.length,
      hitsDone: 0,
      broken: false,
      shakeTimer: 0,
    });
    beatList.forEach((b, idx) => {
      const prevB = idx > 0 ? beatList[idx - 1] : b - 3;
      const gap = b - prevB;
      notes.push({
        id: notes.length,
        type: "mine",
        beat: b,
        endBeat: b,
        cueBeats: idx === 0 ? 2.0 : Math.min(1.5, Math.max(0.85, gap * 0.9)),
        colIndex,
        hitIndex: idx,
        hitTotal: beatList.length,
        isBreak: idx === beatList.length - 1,
        oreTier,
        label: idx === 0 ? label : "",
        state: "upcoming",
        judgment: null,
        deltaMs: 0,
        cuePlayed0: false,
        cuePlayed1: false,
        dingPlayed: false,
      });
    });
  };

  // Helper: add a Hold -> Release Dense Ore Vein column!
  const addVein = (startBeat, endBeat, label = "") => {
    const colIndex = colCursor++;
    columns.push({
      colIndex,
      tileIdx: biome.oreTiles[2], // Dense sparkling rare vein block!
      oreTier: 2,
      hitsTotal: 1,
      hitsDone: 0,
      broken: false,
      shakeTimer: 0,
      isVein: true,
    });
    notes.push({
      id: notes.length,
      type: "vein",
      beat: startBeat,
      endBeat,
      cueBeats: 2.0,
      colIndex,
      hitIndex: 0,
      hitTotal: 1,
      isBreak: true,
      oreTier: 2,
      label,
      state: "upcoming",
      judgment: null,
      deltaMs: 0,
      cuePlayed0: false,
      cuePlayed1: false,
      dingPlayed: false,
    });
  };

  // Helper: add a Torch placement beat (cave gets dark over 6 beats leading up to `beat`!)
  const addTorch = (beat, label = "") => {
    notes.push({
      id: notes.length,
      type: "torch",
      beat,
      endBeat: beat,
      cueBeats: 2.0,
      darkStartBeat: beat - 6.0,
      colIndex: Math.max(0, colCursor - 1),
      oreTier: -1,
      label,
      state: "upcoming",
      judgment: null,
      deltaMs: 0,
      cuePlayed0: false,
      cuePlayed1: false,
      dingPlayed: false,
    });
  };

  // =========================================================================
  // SECTION 1: MARIMBA INTRO (Bars 2-7 | Beats 8-31 | 0:04 - 0:15)
  // Friendly warm-up: learn Multi-Hit Block -> Ore Break -> First Torch!
  // =========================================================================
  addBlock([10, 12], -1, "TAP ON BEAT TO MINE!");
  addBlock([16, 18, 20], 0, `MINE ${biome.oreNames[0].toUpperCase()}!`);
  addTorch(26, "GETTING DARK! TAP FOR TORCH!");
  addBlock([30, 32], 1);

  // =========================================================================
  // SECTION 2: MAIN GROOVE ENTERS (Bars 8-15 | Beats 32-63 | 0:15 - 0:30)
  // Bouncy 2-hit & 3-hit rhythmic mining + first Dense Ore Vein Hold!
  // =========================================================================
  addBlock([36, 38, 40], 1, `FOUND ${biome.oreNames[1].toUpperCase()}!`);
  addBlock([44, 46], -1);
  addVein(50, 54, `HOLD FOR ${biome.oreNames[2].toUpperCase()}!`);
  addBlock([58, 60, 62], 0);

  // =========================================================================
  // SECTION 3: ADVENTUROUS MELODY A (Bars 16-27 | Beats 64-111 | 0:30 - 0:53)
  // Steady fun tunnel exploration with torches & multi-ore blocks!
  // =========================================================================
  addTorch(68);
  addBlock([72, 74, 76], 1);
  addBlock(bId >= 2 ? [80, 81, 82, 84] : [80, 82, 84], 0);
  addBlock([88, 90, 92], 1);
  addVein(96, 100);
  addTorch(104);
  addBlock(bId >= 1 ? [108, 109, 110] : [108, 110], -1);

  // =========================================================================
  // SECTION 4: ADVENTUROUS MELODY B (Bars 28-39 | Beats 112-159 | 0:53 - 1:16)
  // Deeper into the cavern — crisp multi-hit syncopation & rich veins!
  // =========================================================================
  addBlock([114, 116, 118], 1);
  addBlock(bId >= 2 ? [122, 123, 124, 126] : [122, 124, 126], 1);
  addVein(130, 134);
  addTorch(138);
  addBlock([142, 144, 146], 0);
  addBlock(bId >= 1 ? [150, 151, 152, 154] : [150, 152, 154], 1);

  // =========================================================================
  // SECTION 5: ENERGETIC FLUTE CHORUS CLIMAX! (Bars 40-55 | Beats 160-223 | 1:16 - 1:47)
  // Upbeat Kaela Minecraft Grinder Flow State!
  // =========================================================================
  addTorch(160, "DEEP CAVERN! LIGHT IT UP!");
  addBlock([164, 165, 166], 1);
  addBlock([170, 171, 172], 0);
  addVein(176, 180);
  addBlock(bId >= 1 ? [184, 185, 186, 188] : [184, 186, 188], 1);
  addTorch(192);
  addBlock([196, 197, 198], 0);
  addBlock(bId >= 2 ? [202, 203, 204, 206] : [202, 204, 206], 1);
  addBlock([210, 211, 212], 1);
  // GRAND MOTHERLODE VEIN FINALE right before Bar 56 drop!
  addVein(216, 220, "MOTHERLODE VEIN FINALE!");

  return { biome, notes, columns };
}

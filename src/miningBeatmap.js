/**
 * Musical Beatmap for Daytime/Session Cave Mining — "Time to Explore!" (Kaela Kovalskia BGM)
 * Exact analyzed timing:
 *   BPM = 126.000 | Beat Period = 0.47619s | 1 Bar = 1.90476s | Offset = 0.0214s
 *   Expedition arc = Bars 0-56 (Beats 0-224, ~1:46.7 ending cleanly on the Bar 56 marimba drop!)
 *
 * Strict MC-Style Weighted RNG per Block Column + Fog-of-War:
 *   - Choose ONE mine per session: Overworld Mineshaft, Deepslate Caverns, or The Nether!
 *   - Every column rolls its rock/ore independently from the mine's Minecraft-inspired RNG table.
 *   - Columns ahead of Kaela stay hidden in dark Fog-of-War until she breaks into them!
 *   - 1-Button (Space / Click / Touch):
 *       * Tap on Beat        -> Multi-hit Pickaxe Mining (2-4 hits matching rock/ore hardness)
 *       * Tap on Dark Cue    -> Slap a flickering Wall Torch onto the tunnel wall
 *       * Hold -> Release    -> Heavy Two-Handed Overhead Pickaxe Power-Cleave on Dense Ore Veins!
 */
import { MINE_BY_ID, MINES, ORES } from "./gameData.js";

export const MINE_BPM = 126.0;
export const MINE_BEAT_SEC = 60.0 / MINE_BPM; // 0.47619048s
export const MINE_OFFSET = 0.0214;
export const MINE_TOTAL_BEATS = 224; // Bar 56 natural phrase resolution (~106.7s)

export { MINES };

export function mineBeatToSec(beat) {
  return MINE_OFFSET + beat * MINE_BEAT_SEC;
}

export function mineSecToBeat(sec) {
  return (sec - MINE_OFFSET) / MINE_BEAT_SEC;
}

// 25 musical column slots + 6 torch beats synced cleanly to "Time to Explore!" (126 BPM).
// Every block slot has >= 6 beats before the next event so ANY RNG roll (2-hit, 3-hit, 4-hit, or Hold Vein)
// fits with zero beat overlap!
const TIMELINE_EVENTS = [
  // Section 1: Marimba Intro (Bars 2-7)
  { kind: "block", beat: 10, span: 6,  introLabel: "TAP ON BEAT TO MINE!" },
  { kind: "block", beat: 16, span: 10 },
  { kind: "torch", beat: 26, label: "GETTING DARK! TAP FOR TORCH!" },
  { kind: "block", beat: 30, span: 6 },

  // Section 2: Main Groove (Bars 8-15)
  { kind: "block", beat: 36, span: 8 },
  { kind: "block", beat: 44, span: 6 },
  { kind: "block", beat: 50, span: 8 },
  { kind: "block", beat: 58, span: 10 },

  // Section 3: Adventurous Melody A (Bars 16-27)
  { kind: "torch", beat: 68 },
  { kind: "block", beat: 72, span: 8 },
  { kind: "block", beat: 80, span: 8 },
  { kind: "block", beat: 88, span: 8 },
  { kind: "block", beat: 96, span: 8 },
  { kind: "torch", beat: 104 },
  { kind: "block", beat: 108, span: 6 },

  // Section 4: Adventurous Melody B (Bars 28-39)
  { kind: "block", beat: 114, span: 8 },
  { kind: "block", beat: 122, span: 8 },
  { kind: "block", beat: 130, span: 8 },
  { kind: "torch", beat: 138 },
  { kind: "block", beat: 142, span: 8 },
  { kind: "block", beat: 150, span: 10 },

  // Section 5: Energetic Flute Chorus Climax (Bars 40-55)
  { kind: "torch", beat: 160, label: "DEEP TUNNEL! LIGHT A TORCH!" },
  { kind: "block", beat: 164, span: 6 },
  { kind: "block", beat: 170, span: 6 },
  { kind: "block", beat: 176, span: 8 },
  { kind: "block", beat: 184, span: 8 },
  { kind: "torch", beat: 192 },
  { kind: "block", beat: 196, span: 6 },
  { kind: "block", beat: 202, span: 8 },
  { kind: "block", beat: 210, span: 6 },
  { kind: "block", beat: 216, span: 8 },
];

function rollMineColumn(mine, rng = Math.random) {
  const total = mine.weights.reduce((s, w) => s + w.weight, 0);
  let r = rng() * total;
  let picked = mine.weights[mine.weights.length - 1];
  for (const w of mine.weights) {
    r -= w.weight;
    if (r <= 0) {
      picked = w;
      break;
    }
  }

  const oreId = picked.ore;
  let tileIdx = mine.stoneTile;
  if (oreId) {
    if (picked.vein && mine.oreTiles[`${oreId}_vein`] !== undefined) {
      tileIdx = mine.oreTiles[`${oreId}_vein`];
    } else if (mine.oreTiles[oreId] !== undefined) {
      tileIdx = mine.oreTiles[oreId];
    }
  }

  const yieldCount =
    oreId && picked.yieldMax > 0
      ? picked.yieldMin + Math.floor(rng() * (picked.yieldMax - picked.yieldMin + 1))
      : 0;

  return {
    oreId,
    tileIdx,
    hits: picked.hits,
    isVein: Boolean(picked.vein),
    yieldCount,
  };
}

function buildHitBeats(startBeat, span, hits) {
  if (hits <= 2) return [startBeat, startBeat + 2];
  if (hits === 3) {
    return span >= 8 ? [startBeat, startBeat + 2, startBeat + 4] : [startBeat, startBeat + 1.5, startBeat + 3];
  }
  // 4-hit tough block (Deepslate Diamond / Ancient Debris)
  return span >= 8
    ? [startBeat, startBeat + 1, startBeat + 2, startBeat + 4]
    : [startBeat, startBeat + 1, startBeat + 2, startBeat + 3];
}

/**
 * Generates a strict MC-style RNG Cave Mining beatmap + 25-column tunnel for `mineId`
 * ("mineshaft" | "deepslate" | "nether").
 */
export function buildMiningBeatmap(mineId = "mineshaft", rng = Math.random) {
  const mine = MINE_BY_ID[mineId] || MINES[0];
  const notes = [];
  const columns = [];
  let colCursor = 0;

  for (const ev of TIMELINE_EVENTS) {
    if (ev.kind === "torch") {
      notes.push({
        id: notes.length,
        type: "torch",
        beat: ev.beat,
        endBeat: ev.beat,
        cueBeats: 2.0,
        darkStartBeat: ev.beat - 6.0,
        colIndex: Math.max(0, colCursor - 1),
        oreId: null,
        label: ev.label || "",
        state: "upcoming",
        judgment: null,
        deltaMs: 0,
        cuePlayed0: false,
        cuePlayed1: false,
        dingPlayed: false,
      });
      continue;
    }

    const colIndex = colCursor++;
    const rolled = rollMineColumn(mine, rng);
    const oreName = rolled.oreId ? ORES[rolled.oreId].name.toUpperCase() : "";

    if (rolled.isVein) {
      const holdDur = ev.span >= 8 ? 4 : 3;
      columns.push({
        colIndex,
        tileIdx: rolled.tileIdx,
        oreId: rolled.oreId,
        isVein: true,
        yieldCount: rolled.yieldCount,
        hitsTotal: 1,
        hitsDone: 0,
        broken: false,
        shakeTimer: 0,
        revealFlash: 0,
      });
      notes.push({
        id: notes.length,
        type: "vein",
        beat: ev.beat,
        endBeat: ev.beat + holdDur,
        cueBeats: 2.0,
        colIndex,
        hitIndex: 0,
        hitTotal: 1,
        isBreak: true,
        oreId: rolled.oreId,
        label: ev.introLabel || (oreName ? `HOLD FOR ${oreName} VEIN!` : ""),
        state: "upcoming",
        judgment: null,
        deltaMs: 0,
        cuePlayed0: false,
        cuePlayed1: false,
        dingPlayed: false,
      });
    } else {
      const beatList = buildHitBeats(ev.beat, ev.span, rolled.hits);
      columns.push({
        colIndex,
        tileIdx: rolled.tileIdx,
        oreId: rolled.oreId,
        isVein: false,
        yieldCount: rolled.yieldCount,
        hitsTotal: beatList.length,
        hitsDone: 0,
        broken: false,
        shakeTimer: 0,
        revealFlash: 0,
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
          oreId: rolled.oreId,
          label: idx === 0 ? (ev.introLabel || "") : "",
          state: "upcoming",
          judgment: null,
          deltaMs: 0,
          cuePlayed0: false,
          cuePlayed1: false,
          dingPlayed: false,
        });
      });
    }
  }

  return { mine, notes, columns };
}

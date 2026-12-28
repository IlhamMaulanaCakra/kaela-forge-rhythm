/**
 * Musical Beatmap for Cave Mining — "Time to Explore!" (Kaela Kovalskia BGM)
 * Exact analyzed timing:
 *   BPM = 126.000 | Beat Period = 0.47619s | 1 Bar = 1.90476s | Offset = 0.0214s
 *   Expedition arc = Bars 0-56 (Beats 0-224, ~1:46.7 ending cleanly on the Bar 56 marimba drop!)
 *
 * Supports BOTH from Day 1:
 *   - Normal Mode      (25 blocks + 6 Torches across 224 beats)
 *   - Double-Time (2×) (48 blocks + 6 Torches across the SAME 224-beat song — faster harder beat density for more ores & +35% XP!)
 *
 * Strict MC-Style Weighted RNG per Block Column + Lapis Lazuli + Fog-of-War!
 */
import { MINE_BY_ID, MINES, ORES } from "./gameData.js";

export const MINE_BPM = 126.0;
export const MINE_BEAT_SEC = 60.0 / MINE_BPM; // 0.47619048s
export const MINE_OFFSET = 0.0214;
export const MINE_TOTAL_BEATS = 224;

export { MINES };

export function mineBeatToSec(beat) {
  return MINE_OFFSET + beat * MINE_BEAT_SEC;
}

export function mineSecToBeat(sec) {
  return (sec - MINE_OFFSET) / MINE_BEAT_SEC;
}

// Normal Timeline: 25 musical column slots + 6 torch cues
const NORMAL_EVENTS = [
  { kind: "block", beat: 10, span: 6,  introLabel: "TAP ON BEAT TO MINE!" },
  { kind: "block", beat: 16, span: 10 },
  { kind: "torch", beat: 26, label: "GETTING DARK! TAP FOR TORCH!" },
  { kind: "block", beat: 30, span: 6 },

  { kind: "block", beat: 36, span: 8 },
  { kind: "block", beat: 44, span: 6 },
  { kind: "block", beat: 50, span: 8 },
  { kind: "block", beat: 58, span: 10 },

  { kind: "torch", beat: 68 },
  { kind: "block", beat: 72, span: 8 },
  { kind: "block", beat: 80, span: 8 },
  { kind: "block", beat: 88, span: 8 },
  { kind: "block", beat: 96, span: 8 },
  { kind: "torch", beat: 104 },
  { kind: "block", beat: 108, span: 6 },

  { kind: "block", beat: 114, span: 8 },
  { kind: "block", beat: 122, span: 8 },
  { kind: "block", beat: 130, span: 8 },
  { kind: "torch", beat: 138 },
  { kind: "block", beat: 142, span: 8 },
  { kind: "block", beat: 150, span: 10 },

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

// Double-Time (2x) Timeline: 48 rapid blocks + 6 Torches inside the SAME 224-beat song!
// Every block gets a tight 4-beat bar (with 0.5-beat double-taps on hard ores & punchy 2-beat Vein holds!).
function buildDoubleTimeEvents() {
  const torchSet = new Set([28, 64, 100, 136, 172, 200]);
  const events = [];
  let b = 8;
  let firstBlock = true;
  while (b <= 218) {
    if (torchSet.has(b)) {
      events.push({
        kind: "torch",
        beat: b,
        label: b === 28 ? "2× DARK! TAP TORCH!" : "",
      });
      b += 2; // 2 full beats cooldown after single-tap Torch!
      continue;
    }
    // Check if next torch is 6 beats away (give clean 4-beat span + 2-beat gap before torch!)
    const nextT = [...torchSet].find((t) => t > b && t - b < 4);
    if (nextT !== undefined) {
      b = nextT;
      continue;
    }
    events.push({
      kind: "block",
      beat: b,
      span: 4,
      introLabel: firstBlock ? "2× DOUBLE-TIME MINING!" : "",
    });
    firstBlock = false;
    b += 4;
  }
  return events;
}

const DOUBLE_TIME_EVENTS = buildDoubleTimeEvents();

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

function buildHitBeats(startBeat, span, hits, doubleTime) {
  if (doubleTime) {
    if (hits <= 2) return [startBeat, startBeat + 1.0];
    if (hits === 3) return [startBeat, startBeat + 1.0, startBeat + 2.0];
    // 4-hit tough block in Double-Time: strictly ON-BEAT 1-2-3-4 quarter-note strikes (1.0 beat = 476ms)!
    return [startBeat, startBeat + 1.0, startBeat + 2.0, startBeat + 3.0];
  }
  if (hits <= 2) return [startBeat, startBeat + 2];
  if (hits === 3) {
    return span >= 8 ? [startBeat, startBeat + 2, startBeat + 4] : [startBeat, startBeat + 1.5, startBeat + 3];
  }
  return span >= 8
    ? [startBeat, startBeat + 1, startBeat + 2, startBeat + 4]
    : [startBeat, startBeat + 1, startBeat + 2, startBeat + 3];
}

/**
 * Generates a strict MC-style RNG Cave Mining beatmap + tunnel columns for `mineId`.
 * Options: `{ doubleTime = false, efficiencyLv = 0 }`.
 */
export function buildMiningBeatmap(mineId = "mineshaft", options = {}, rng = Math.random) {
  const mine = MINE_BY_ID[mineId] || MINES[0];
  const doubleTime = Boolean(options.doubleTime);
  const efficiencyLv = options.efficiencyLv || 0;
  const timeline = doubleTime ? DOUBLE_TIME_EVENTS : NORMAL_EVENTS;

  const notes = [];
  const columns = [];
  let colCursor = 0;

  for (const ev of timeline) {
    if (ev.kind === "torch") {
      notes.push({
        id: notes.length,
        type: "torch",
        beat: ev.beat,
        endBeat: ev.beat,
        cueBeats: doubleTime ? 1.5 : 2.0,
        darkStartBeat: ev.beat - (doubleTime ? 4.5 : 6.0),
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
      const holdDur = doubleTime ? 2.0 : (ev.span >= 8 ? 4 : 3);
      columns.push({
        colIndex,
        tileIdx: rolled.tileIdx,
        oreId: rolled.oreId,
        isVein: true,
        yieldCount: rolled.yieldCount,
        hitsTotal: 1,
        hitsDone: 0,
        missedHits: 0,
        broken: false,
        shakeTimer: 0,
        revealFlash: 0,
      });
      notes.push({
        id: notes.length,
        type: "vein",
        beat: ev.beat,
        endBeat: ev.beat + holdDur,
        cueBeats: doubleTime ? 1.5 : 2.0,
        colIndex,
        hitIndex: 0,
        hitTotal: 1,
        isBreak: true,
        oreId: rolled.oreId,
        label: ev.introLabel || (oreName ? `HOLD FOR ${oreName}!` : ""),
        state: "upcoming",
        judgment: null,
        deltaMs: 0,
        cuePlayed0: false,
        cuePlayed1: false,
        dingPlayed: false,
      });
    } else {
      // Efficiency II+ shaves 1 hit off hard (3-4 hit) blocks!
      const effHits = efficiencyLv >= 2 && rolled.hits >= 3 ? rolled.hits - 1 : rolled.hits;
      const beatList = buildHitBeats(ev.beat, ev.span, effHits, doubleTime);
      columns.push({
        colIndex,
        tileIdx: rolled.tileIdx,
        oreId: rolled.oreId,
        isVein: false,
        yieldCount: rolled.yieldCount,
        hitsTotal: beatList.length,
        hitsDone: 0,
        missedHits: 0,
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
          cueBeats: idx === 0 ? (doubleTime ? 1.5 : 2.0) : Math.min(1.4, Math.max(0.45, gap * 0.9)),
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

  return { mine, notes, columns, doubleTime };
}

/**
 * Dynamic Queue Musical Beatmap for "The Blacksmith's Apprentice" (Kaela Kovalskia BGM)
 * Exact analyzed timing:
 *   BPM = 80.000 | Beat Period = 0.75000s | 1 Bar = 3.00000s | Total = 60 Bars (240 Beats, 180.0s)
 *
 * Supports ANY player-selected Forge Queue of 1 to 8 Tools/Weapons:
 *   - 1 to 4 Gear Items (NORMAL PACE):
 *       Each item gets a full ~56-beat (~42s) musical forge arc aligned to the song's 16-bar phrases,
 *       scaling note complexity by Material Tier (Iron -> Gold -> Diamond -> Netherite) and fading
 *       cleanly right after the last queued item's Quench!
 *   - 5 to 8 Gear Items (DOUBLE-TIME 2x RUSH SHIFT):
 *       Doubles quota & beat density! Splits the song into crisp 28-beat (~21s) chapters with
 *       eighth-note (0.5 beat = 0.375s) clank flurries, snappy flips, and tight 2-beat burns!
 */

export const BPM = 80.0;
export const BEAT_SEC = 60.0 / BPM; // 0.75s exactly
export const FIRST_BEAT_OFFSET = 0.004;
export const TOTAL_BEATS = 240;

export function beatToSec(beat) {
  return FIRST_BEAT_OFFSET + beat * BEAT_SEC;
}

export function secToBeat(sec) {
  return (sec - FIRST_BEAT_OFFSET) / BEAT_SEC;
}

function makeNoteFactory(raw) {
  return (type, beat, queueIndex, extra = {}) => {
    raw.push({
      id: raw.length,
      type,
      beat,
      endBeat: extra.endBeat ?? beat,
      queueIndex,
      cueBeats: extra.cueBeats ?? (type === "quench" ? 1.8 : type === "hammer" ? 1.2 : 1.0),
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
 * Normal-Pace Chapter Layouts (Slots 0..3 across the 240-beat song!).
 * Each slot follows the natural phrasing of "The Blacksmith's Apprentice".
 */
function addNormalChapter(add, slotIdx, tier, isFirst, isLast) {
  if (slotIdx === 0) {
    // Chapter 0: Bars 2-15 (Beats 10..58, Quench @ 58, End @ 62)
    add("bellows", 10, 0, { cueBeats: 1.5, label: isFirst ? "STOKE THE FORGE!" : "" });
    add("bellows", 14, 0, { cueBeats: 1.5 });
    add("burn", 18, 0, { endBeat: 21, cueBeats: 1.5, stageAfter: 1, label: isFirst ? "HOLD TO HEAT, RELEASE ON DING!" : "" });
    add("hammer", 26, 0, { cueBeats: 2.0, stageAfter: 2, label: isFirst ? "CLANK ON THE BEAT!" : "" });
    add("hammer", 30, 0, { cueBeats: 2.0 });
    add("hammer", 34, 0, { cueBeats: 1.5 });
    add("hammer", 36, 0, { cueBeats: 1.5 });
    add("hammer", 38, 0, { cueBeats: 1.5 });
    add("hammer", 40, 0, { cueBeats: 1.5 });
    if (tier >= 2) add("hammer", 41, 0, { cueBeats: 1.0 });
    add("burn", 43, 0, { endBeat: 45, cueBeats: 1.5, stageAfter: 2 });
    add("hammer", 47, 0, { cueBeats: 1.5 });
    add("hammer", 48, 0, { cueBeats: 1.0 });
    if (tier >= 1) add("flip", 50, 0, { cueBeats: 1.2 });
    add("hammer", 52, 0, { cueBeats: 1.5 });
    add("hammer", 53, 0, { cueBeats: 1.0, stageAfter: 3 });
    if (tier >= 3) add("hammer", 54, 0, { cueBeats: 1.0 });
    add("hammer", 55, 0, { cueBeats: 1.0 });
    add("quench", 58, 0, { cueBeats: 2.0, stageAfter: 4, label: isFirst ? "COOL IN THE WATER BARREL!" : "" });
    return { startBeat: 6, quenchBeat: 58, endBeat: 62 };
  }

  if (slotIdx === 1) {
    // Chapter 1: Bars 16-31 (Beats 66..122, Quench @ 122, End @ 126)
    add("bellows", 66, 1, { cueBeats: 1.5 });
    if (tier >= 1) add("bellows", 68, 1, { cueBeats: 1.2 });
    add("burn", 70, 1, { endBeat: 73, cueBeats: 1.5, stageAfter: 1 });
    add("hammer", 76, 1, { cueBeats: 1.5, stageAfter: 2 });
    add("hammer", 78, 1, { cueBeats: 1.5 });
    add("flip", 80, 1, { cueBeats: 1.5, label: "TAP TO FLIP!" });
    add("hammer", 82, 1, { cueBeats: 1.5 });
    add("hammer", 84, 1, { cueBeats: 1.5 });
    add("flip", 86, 1, { cueBeats: 1.5 });
    add("burn", 89, 1, { endBeat: 92, cueBeats: 1.5, stageAfter: 2 });
    add("hammer", 94, 1, { cueBeats: 1.5 });
    add("hammer", 98, 1, { cueBeats: 1.5 });
    add("hammer", 100, 1, { cueBeats: 1.5 });
    add("flip", 102, 1, { cueBeats: 1.2 });
    add("hammer", 103, 1, { cueBeats: 1.0, stageAfter: 3 });
    if (tier >= 2) add("hammer", 104, 1, { cueBeats: 1.0 });
    add("bellows", 106, 1, { cueBeats: 1.5 });
    add("burn", 108, 1, { endBeat: 110, cueBeats: 1.2 });
    add("hammer", 112, 1, { cueBeats: 1.5 });
    add("hammer", 114, 1, { cueBeats: 1.2 });
    if (tier >= 1) add("hammer", 115, 1, { cueBeats: 1.0 });
    add("flip", 116, 1, { cueBeats: 1.0 });
    add("hammer", 118, 1, { cueBeats: 1.2 });
    if (tier >= 2) add("hammer", 119, 1, { cueBeats: 1.0 });
    add("quench", 122, 1, { cueBeats: 2.0, stageAfter: 4 });
    return { startBeat: 64, quenchBeat: 122, endBeat: 126 };
  }

  if (slotIdx === 2) {
    // Chapter 2: Bars 32-47 (Beats 130..186, Quench @ 186, End @ 190)
    add("bellows", 130, 2, { cueBeats: 1.5 });
    add("bellows", 131, 2, { cueBeats: 1.0 });
    if (tier >= 1) add("bellows", 132, 2, { cueBeats: 1.0 });
    add("burn", 134, 2, { endBeat: 137, cueBeats: 1.5, stageAfter: 1 });
    add("hammer", 140, 2, { cueBeats: 1.5, stageAfter: 2 });
    add("hammer", 142, 2, { cueBeats: 1.2 });
    add("flip", 143, 2, { cueBeats: 1.0 });
    add("hammer", 145, 2, { cueBeats: 1.2 });
    add("hammer", 146, 2, { cueBeats: 1.0 });
    if (tier >= 2) add("hammer", 147, 2, { cueBeats: 1.0 });
    add("flip", 149, 2, { cueBeats: 1.2 });
    add("hammer", 151, 2, { cueBeats: 1.2 });
    add("hammer", 153, 2, { cueBeats: 1.2 });
    if (tier >= 1) add("hammer", 154, 2, { cueBeats: 1.0 });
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
    if (tier >= 2) add("hammer", 175, 2, { cueBeats: 1.0 });
    add("burn", 177, 2, { endBeat: 179, cueBeats: 1.2 });
    add("hammer", 181, 2, { cueBeats: 1.2 });
    add("hammer", 182, 2, { cueBeats: 1.0 });
    if (tier >= 3) add("hammer", 183, 2, { cueBeats: 1.0 });
    add("quench", 186, 2, { cueBeats: 2.0, stageAfter: 4 });
    return { startBeat: 128, quenchBeat: 186, endBeat: 190 };
  }

  // Chapter 3: Bars 48-58 Finale (Beats 198..230, Quench @ 230, End @ 234)
  add("bellows", 198, 3, { cueBeats: 1.5, label: isLast ? "FINAL PIECE!" : "" });
  if (tier >= 2) add("bellows", 200, 3, { cueBeats: 1.2 });
  add("burn", 202, 3, { endBeat: 205, cueBeats: 1.5, stageAfter: 1 });
  add("hammer", 208, 3, { cueBeats: 1.5, stageAfter: 2 });
  add("hammer", 209, 3, { cueBeats: 1.0 });
  add("flip", 210, 3, { cueBeats: 1.0 });
  add("hammer", 212, 3, { cueBeats: 1.2 });
  add("hammer", 213, 3, { cueBeats: 1.0 });
  add("flip", 214, 3, { cueBeats: 1.0 });
  add("hammer", 216, 3, { cueBeats: 1.2, stageAfter: 3 });
  add("hammer", 217, 3, { cueBeats: 1.0 });
  add("burn", 219, 3, { endBeat: 221, cueBeats: 1.2 });
  add("hammer", 223, 3, { cueBeats: 1.2 });
  add("hammer", 224, 3, { cueBeats: 1.0 });
  add("hammer", 225, 3, { cueBeats: 1.0 });
  if (tier >= 2) add("flip", 226.5, 3, { cueBeats: 1.0 });
  add("quench", 230, 3, { cueBeats: 2.0, stageAfter: 4, label: "FINAL QUENCH!" });
  return { startBeat: 192, quenchBeat: 230, endBeat: 234 };
}

/**
 * DOUBLE-TIME 2x RUSH CHAPTER (Slots 0..7 -> up to 8 gear forged in ONE song!).
 * Each item takes 28 beats (21s) with eighth-note (0.5 beat = 0.375s) clank flurries!
 * Guaranteed non-overlapping: min tap gap = 0.5 beats (375ms > 2x 145ms Rush window),
 * burn exit margin = 2.0 beats (1.5s), quench cooldown = 3.0 beats (2.25s).
 */
function addRushChapter(add, slotIdx, tier, isFirst, isLast) {
  const s = 8 + slotIdx * 28;
  add("bellows", s + 0.0, slotIdx, { cueBeats: 1.2, label: isFirst ? "2× RUSH FORGE!" : "" });
  if (tier >= 1) add("bellows", s + 1.5, slotIdx, { cueBeats: 1.0 });
  add("burn", s + 3.0, slotIdx, { endBeat: s + 5.0, cueBeats: 1.2, stageAfter: 1 });

  // Double-time eighth-note hammer flurry!
  add("hammer", s + 7.0, slotIdx, { cueBeats: 1.2, stageAfter: 2 });
  add("hammer", s + 7.5, slotIdx, { cueBeats: 0.75 });
  add("hammer", s + 8.0, slotIdx, { cueBeats: 0.75 });
  add("hammer", s + 9.0, slotIdx, { cueBeats: 0.9 });
  if (tier >= 1) add("hammer", s + 9.5, slotIdx, { cueBeats: 0.75 });
  add("hammer", s + 10.0, slotIdx, { cueBeats: 0.75 });
  add("flip",   s + 11.0, slotIdx, { cueBeats: 0.9 });

  add("hammer", s + 12.5, slotIdx, { cueBeats: 1.0 });
  add("hammer", s + 13.0, slotIdx, { cueBeats: 0.75 });
  if (tier >= 2) add("hammer", s + 13.5, slotIdx, { cueBeats: 0.75 });

  // Second rapid heat + finishing double-time clank burst!
  add("burn", s + 15.0, slotIdx, { endBeat: s + 17.0, cueBeats: 1.2, stageAfter: 3 });
  add("hammer", s + 19.0, slotIdx, { cueBeats: 1.0 });
  add("hammer", s + 19.5, slotIdx, { cueBeats: 0.75 });
  add("hammer", s + 20.0, slotIdx, { cueBeats: 0.75 });
  add("flip",   s + 21.0, slotIdx, { cueBeats: 0.9 });
  add("hammer", s + 22.0, slotIdx, { cueBeats: 0.9 });
  if (tier >= 1) add("hammer", s + 22.5, slotIdx, { cueBeats: 0.75 });
  add("hammer", s + 23.0, slotIdx, { cueBeats: 0.75 });
  if (tier >= 3) add("hammer", s + 23.5, slotIdx, { cueBeats: 0.75 });

  add("quench", s + 25.0, slotIdx, { cueBeats: 1.5, stageAfter: 4, label: isLast ? "FINAL QUENCH!" : "" });
  return { startBeat: Math.max(4, s - 2), quenchBeat: s + 25.0, endBeat: s + 27.5 };
}

/**
 * Builds the exact beatmap for a player's ordered Forge Queue (1..8 gear items).
 * Setting `forceDoubleTime = true` enables Double-Time 2× Rush density even for 1..4 items from Day 1!
 * Returns `{ notes, chapters, isRush, endBeatLimit }`.
 */
export function buildForgeQueueBeatmap(queue = [], forceDoubleTime = false) {
  const safeQueue =
    queue && queue.length > 0
      ? queue.slice(0, 8)
      : [{ material: "iron", shape: "sword", materialIdx: 0, shapeIdx: 0, name: "Iron Sword", accent: "#c4d8ee", tier: 0 }];

  const count = safeQueue.length;
  const isRush = Boolean(forceDoubleTime) || count > 4;
  const notes = [];
  const chapters = [];
  const add = makeNoteFactory(notes);

  for (let i = 0; i < count; i++) {
    const item = safeQueue[i];
    const tier = item.tier ?? item.materialIdx ?? 0;
    const ch = isRush
      ? addRushChapter(add, i, tier, i === 0, i === count - 1)
      : addNormalChapter(add, i, tier, i === 0, i === count - 1);
    chapters.push({
      queueIndex: i,
      ...ch,
      item,
    });
  }

  const lastEnd = chapters[chapters.length - 1].endBeat;
  const endBeatLimit = Math.min(238, lastEnd + 2.5);
  return { notes, chapters, isRush, endBeatLimit };
}

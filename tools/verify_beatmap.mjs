import { buildBeatmap, SWORDS, beatToSec, BPM, TOTAL_BEATS, COMMISSION_END_BEAT } from "../src/beatmap.js";
import { buildMiningBeatmap, MINE_BIOMES, mineBeatToSec, MINE_BPM, MINE_TOTAL_BEATS } from "../src/miningBeatmap.js";

function verifyNotes(notes, maxBeats, label) {
  if (notes.length === 0) throw new Error(`${label}: Empty beatmap`);
  let prevEnd = -1;
  const byType = {};
  for (const n of notes) {
    if (n.beat < prevEnd) {
      throw new Error(`${label}: Overlapping notes! Note #${n.id} (${n.type} @ beat ${n.beat}) < prevEnd ${prevEnd}`);
    }
    if (n.endBeat < n.beat) throw new Error(`${label}: Invalid endBeat on note #${n.id}`);
    if (n.endBeat > maxBeats) throw new Error(`${label}: Note #${n.id} exceeds maxBeats ${maxBeats}`);
    prevEnd = n.endBeat;
    byType[n.type] = (byType[n.type] || 0) + 1;
  }
  return byType;
}

// 1. Verify Full 4-Sword Forge Gauntlet
const fullNotes = buildBeatmap(null);
const fullTypes = verifyNotes(fullNotes, TOTAL_BEATS, "Forge Gauntlet");
console.log(`PASS Forge Gauntlet (${fullNotes.length} notes @ ${BPM} BPM):`, fullTypes);

// 2. Verify all 4 Single-Sword Commission Forge beatmaps
for (const s of SWORDS) {
  const cNotes = buildBeatmap(s.id);
  const cTypes = verifyNotes(cNotes, COMMISSION_END_BEAT, `Forge Commission ${s.name}`);
  if (!cNotes.every((n) => n.swordId === s.id)) {
    throw new Error(`Commission ${s.name} contained mismatched swordId!`);
  }
  console.log(`PASS Forge Commission [${s.id}] ${s.name}: ${cNotes.length} notes, ends @ ${beatToSec(cNotes[cNotes.length - 1].endBeat).toFixed(2)}s`, cTypes);
}

// 3. Verify all 4 Biome Cave Mining beatmaps!
for (const b of MINE_BIOMES) {
  const { notes, columns } = buildMiningBeatmap(b.id);
  const mTypes = verifyNotes(notes, MINE_TOTAL_BEATS, `Mining Biome ${b.name}`);
  for (const n of notes) {
    if ((n.type === "mine" || n.type === "vein") && (n.colIndex < 0 || n.colIndex >= columns.length)) {
      throw new Error(`Mining ${b.name}: invalid colIndex ${n.colIndex}`);
    }
  }
  console.log(`PASS Mining Biome [${b.id}] ${b.name}: ${notes.length} notes across ${columns.length} blocks @ ${MINE_BPM} BPM (ends @ ${mineBeatToSec(notes[notes.length - 1].endBeat).toFixed(2)}s)`, mTypes);
}

console.log("\nALL FORGING & CAVE MINING BEATMAP CHECKS PASSED!");

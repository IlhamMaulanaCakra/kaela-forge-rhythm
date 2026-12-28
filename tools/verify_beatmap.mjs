import { buildForgeQueueBeatmap, beatToSec, BPM, TOTAL_BEATS } from "../src/beatmap.js";
import { buildMiningBeatmap, mineBeatToSec, MINE_BPM, MINE_TOTAL_BEATS } from "../src/miningBeatmap.js";
import {
  MINES,
  MATERIALS,
  GEAR_SHAPES,
  ORES,
  MAX_ORDERS,
  getGearMeta,
  checkCraftAffordability,
  applyCraftCost,
  refundCraftCost,
  createEmptyInventory,
  generateDailyOrders,
} from "../src/gameData.js";

function verifyNotes(notes, maxBeats, minGapBeats, label) {
  if (notes.length === 0) throw new Error(`${label}: Empty beatmap`);
  let prevEnd = -10;
  const byType = {};
  for (const n of notes) {
    if (n.beat < prevEnd + minGapBeats - 1e-6) {
      throw new Error(
        `${label}: Tight/overlapping notes! Note #${n.id} (${n.type} @ beat ${n.beat}) too close to prevEnd ${prevEnd} (minGap=${minGapBeats})`
      );
    }
    if (n.endBeat < n.beat) throw new Error(`${label}: Invalid endBeat on note #${n.id}`);
    if (n.endBeat > maxBeats) throw new Error(`${label}: Note #${n.id} exceeds maxBeats ${maxBeats}`);
    prevEnd = n.endBeat;
    byType[n.type] = (byType[n.type] || 0) + 1;
  }
  return byType;
}

// 1. Verify ALL Forge Queue sizes 1..8 (Normal 1..4 & Double-Time 2x Rush 5..8!)
for (let len = 1; len <= 8; len++) {
  const queue = [];
  for (let i = 0; i < len; i++) {
    const mat = MATERIALS[i % MATERIALS.length].id;
    const shp = GEAR_SHAPES[i % GEAR_SHAPES.length].id;
    queue.push(getGearMeta(mat, shp));
  }
  const built = buildForgeQueueBeatmap(queue);
  const expectedRush = len > 4;
  if (built.isRush !== expectedRush) {
    throw new Error(`Queue len ${len}: expected isRush=${expectedRush}, got ${built.isRush}`);
  }
  const minGap = built.isRush ? 0.5 : 0.99;
  const byType = verifyNotes(built.notes, TOTAL_BEATS, minGap, `Forge Queue (${len} items)`);
  if (byType.quench !== len) {
    throw new Error(`Queue len ${len}: expected ${len} quenches, got ${byType.quench}`);
  }
  const endSec = beatToSec(built.endBeatLimit);
  console.log(
    `PASS Forge Queue [${len} items${built.isRush ? " • 2× RUSH" : ""}]: ${built.notes.length} notes @ ${BPM} BPM (ends @ ${endSec.toFixed(1)}s)`,
    byType
  );
}

// 2. Verify ALL 3 Minecraft Mines across 50 strict MC RNG Monte Carlo runs each (150 runs total)!
for (const mine of MINES) {
  let totalOres = createEmptyInventory();
  let minNotes = Infinity;
  let maxNotes = 0;

  for (let run = 0; run < 50; run++) {
    const { notes, columns } = buildMiningBeatmap(mine.id);
    verifyNotes(notes, MINE_TOTAL_BEATS, 0.99, `Mine ${mine.id} run ${run}`);
    if (columns.length !== 25) throw new Error(`Mine ${mine.id}: expected 25 columns, got ${columns.length}`);
    minNotes = Math.min(minNotes, notes.length);
    maxNotes = Math.max(maxNotes, notes.length);

    for (const n of notes) {
      if ((n.type === "mine" || n.type === "vein") && (n.colIndex < 0 || n.colIndex >= columns.length)) {
        throw new Error(`Mine ${mine.id}: invalid colIndex ${n.colIndex}`);
      }
    }
    for (const c of columns) {
      if (c.oreId) {
        if (!ORES[c.oreId]) throw new Error(`Unknown ore ${c.oreId}`);
        totalOres[c.oreId] += c.yieldCount;
      }
    }
  }
  const avgStr = Object.entries(totalOres)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => `${ORES[k].short}:${(v / 50).toFixed(1)}/run`)
    .join(", ");
  console.log(`PASS Mine [${mine.id}] (50 RNG runs @ ${MINE_BPM} BPM, ${minNotes}-${maxNotes} notes, ends ${mineBeatToSec(MINE_TOTAL_BEATS).toFixed(1)}s): avg ${avgStr}`);
}

// 3. Verify MC-Accurate Recipes (including Netherite Diamond-base upgrade vs direct craft + refund!)
{
  const inv = createEmptyInventory();
  const stk = {};
  // Iron Pickaxe needs 3 Iron
  inv.iron = 2;
  if (checkCraftAffordability(inv, stk, "iron", "pickaxe").canCraft) throw new Error("Iron Pickaxe should need 3 Iron");
  inv.iron = 3;
  const paidIron = applyCraftCost(inv, stk, "iron", "pickaxe");
  if (!paidIron || inv.iron !== 0) throw new Error("Iron Pickaxe deduction failed");
  refundCraftCost(inv, stk, paidIron);
  if (inv.iron !== 3) throw new Error("Iron Pickaxe refund failed");

  // Netherite Sword: direct craft needs 2 Diamond + 4 Gold + 4 Debris
  inv.diamond = 2; inv.gold = 4; inv.debris = 4;
  const directNeth = checkCraftAffordability(inv, stk, "netherite", "sword");
  if (!directNeth.canCraft || directNeth.usesStockBase !== null) throw new Error("Direct Netherite Sword failed");

  // Netherite Sword with Diamond Sword in stock should prefer upgrading the stocked Diamond Sword!
  stk.diamond_sword = 1;
  const upgNeth = applyCraftCost(inv, stk, "netherite", "sword");
  if (!upgNeth || upgNeth.usesStockBase !== "diamond_sword" || inv.diamond !== 2 || inv.gold !== 0 || inv.debris !== 0 || stk.diamond_sword !== 0) {
    throw new Error("Netherite Diamond-base upgrade failed");
  }
  refundCraftCost(inv, stk, upgNeth);
  if (stk.diamond_sword !== 1 || inv.gold !== 4 || inv.debris !== 4) throw new Error("Netherite upgrade refund failed");

  // Daily Order Generator cap (2-4, never exceeding MAX_ORDERS=8)
  for (let d = 1; d <= 10; d++) {
    const batch = generateDailyOrders(d, 0);
    if (batch.length < 2 || batch.length > 4) throw new Error(`Day ${d}: invalid daily batch size ${batch.length}`);
    const capped = generateDailyOrders(d, 7);
    if (capped.length !== 1 || 7 + capped.length > MAX_ORDERS) throw new Error("Order cap 8 violated");
  }
  console.log("PASS MC Recipes, Netherite Upgrades, Refunds & Daily Order Board Rules!");
}

console.log("\nALL FORGING, RNG MINING & ECONOMY CHECKS PASSED!");

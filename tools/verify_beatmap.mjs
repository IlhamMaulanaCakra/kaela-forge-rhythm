import { buildForgeQueueBeatmap, beatToSec, BPM, TOTAL_BEATS } from "../src/beatmap.js";
import { buildMiningBeatmap, mineBeatToSec, MINE_BPM, MINE_TOTAL_BEATS } from "../src/miningBeatmap.js";
import {
  MINES,
  MATERIALS,
  GEAR_SHAPES,
  ORES,
  FOODS,
  CROPS,
  MAX_ORDERS,
  BOOKSHELF_MAX,
  getGearMeta,
  createGearItem,
  checkCraftAffordability,
  applyCraftCost,
  refundCraftCost,
  createEmptyInventory,
  createStarterInventory,
  canPickaxeHarvest,
  xpForNextLevel,
  grantXpToState,
  getEnchantTableOffers,
  applyEnchantToItem,
  generateMarketBooks,
  getGearSellPrice,
  getToolMarketBuyPrice,
  doesGearMatchOrder,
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

// 1. Verify ALL Forge Queue sizes 1..8 (Normal 1..4 & Day-1 Double-Time 2x Rush 1..8!)
for (const forceDoubleTime of [false, true]) {
  for (let len = 1; len <= 8; len++) {
    if (forceDoubleTime && len > 4) continue; // 5..8 are already 2x Rush
    const queue = [];
    for (let i = 0; i < len; i++) {
      const mat = MATERIALS[i % MATERIALS.length].id;
      const shp = GEAR_SHAPES[i % GEAR_SHAPES.length].id;
      queue.push(getGearMeta(mat, shp));
    }
    const built = buildForgeQueueBeatmap(queue, forceDoubleTime);
    const expectedRush = forceDoubleTime || len > 4;
    if (built.isRush !== expectedRush) {
      throw new Error(`Queue len ${len} (forceDT=${forceDoubleTime}): expected isRush=${expectedRush}, got ${built.isRush}`);
    }
    const minGap = built.isRush ? 0.5 : 0.99;
    const byType = verifyNotes(built.notes, TOTAL_BEATS, minGap, `Forge Queue (${len} items, DT=${built.isRush})`);
    if (byType.quench !== len) {
      throw new Error(`Queue len ${len}: expected ${len} quenches, got ${byType.quench}`);
    }
    const endSec = beatToSec(built.endBeatLimit);
    console.log(
      `PASS Forge Queue [${len} items${built.isRush ? " • 2× RUSH" : ""}]: ${built.notes.length} notes @ ${BPM} BPM (ends @ ${endSec.toFixed(1)}s)`,
      byType
    );
  }
}

// 2. Verify ALL 3 Minecraft Mines in BOTH Normal & Double-Time (2x) across 50 RNG runs each (300 runs total)!
for (const doubleTime of [false, true]) {
  for (const mine of MINES) {
    let totalOres = createEmptyInventory();
    let minNotes = Infinity;
    let maxNotes = 0;
    let expectedCols = null;

    for (let run = 0; run < 50; run++) {
      const { notes, columns } = buildMiningBeatmap(mine.id, { doubleTime });
      const minGap = doubleTime ? 0.5 : 0.99;
      verifyNotes(notes, MINE_TOTAL_BEATS, minGap, `Mine ${mine.id} (DT=${doubleTime}) run ${run}`);
      if (expectedCols === null) expectedCols = columns.length;
      if (columns.length !== expectedCols) {
        throw new Error(`Mine ${mine.id}: inconsistent columns ${columns.length} vs ${expectedCols}`);
      }
      if (!doubleTime && columns.length !== 25) {
        throw new Error(`Mine ${mine.id} Normal: expected 25 columns, got ${columns.length}`);
      }
      if (doubleTime && columns.length < 44) {
        throw new Error(`Mine ${mine.id} 2x: expected >=44 columns, got ${columns.length}`);
      }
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
    if ((mine.id === "mineshaft" || mine.id === "deepslate") && totalOres.lapis <= 0) {
      throw new Error(`Mine ${mine.id}: Lapis Lazuli failed to spawn across 50 runs!`);
    }
    const avgStr = Object.entries(totalOres)
      .filter(([, v]) => v > 0)
      .map(([k, v]) => `${ORES[k].short}:${(v / 50).toFixed(1)}/run`)
      .join(", ");
    console.log(
      `PASS Mine [${mine.id}${doubleTime ? " • 2×" : ""}] (${expectedCols} blocks, 50 RNG runs @ ${MINE_BPM} BPM, ${minNotes}-${maxNotes} notes, ends ${mineBeatToSec(MINE_TOTAL_BEATS).toFixed(1)}s): avg ${avgStr}`
    );
  }
}

// 3. Verify Coal Fuel, MC Recipes, Netherite Enchant-Preserving Upgrades & Refunds!
{
  const starter = createStarterInventory();
  if (starter.coal < 8) throw new Error(`Starter inventory should have >=8 Coal, got ${starter.coal}`);

  const inv = createEmptyInventory();
  const gearItems = [];

  // Iron Pickaxe needs 3 Iron + 1 Coal
  inv.iron = 3;
  inv.coal = 0;
  if (checkCraftAffordability(inv, gearItems, "iron", "pickaxe").canCraft) {
    throw new Error("Iron Pickaxe MUST require 1 Coal fuel!");
  }
  inv.coal = 1;
  const paidIron = applyCraftCost(inv, gearItems, "iron", "pickaxe");
  if (!paidIron || inv.iron !== 0 || inv.coal !== 0) throw new Error("Iron Pickaxe deduction (iron + coal) failed");
  refundCraftCost(inv, gearItems, paidIron);
  if (inv.iron !== 3 || inv.coal !== 1) throw new Error("Iron Pickaxe refund failed");

  // Netherite Sword: direct craft needs 2 Diamond + 4 Gold + 4 Debris + 2 Coal
  inv.diamond = 2; inv.gold = 4; inv.debris = 4; inv.coal = 1;
  if (checkCraftAffordability(inv, gearItems, "netherite", "sword").canCraft) {
    throw new Error("Netherite Sword MUST require 2 Coal fuel!");
  }
  inv.coal = 2;
  const directNeth = checkCraftAffordability(inv, gearItems, "netherite", "sword");
  if (!directNeth.canCraft || directNeth.usesGearUid !== null) throw new Error("Direct Netherite Sword failed");

  // Upgrading a stocked Enchanted Diamond Sword should prefer upgrading it & preserve enchantments!
  const diaSword = createGearItem("diamond", "sword", [{ id: "sharpness", level: 2 }]);
  gearItems.push(diaSword);
  const upgNeth = applyCraftCost(inv, gearItems, "netherite", "sword");
  if (
    !upgNeth ||
    upgNeth.usesGearUid !== diaSword.uid ||
    upgNeth.preservedEnchants.length !== 1 ||
    upgNeth.preservedEnchants[0].id !== "sharpness" ||
    inv.diamond !== 2 ||
    inv.gold !== 0 ||
    inv.debris !== 0 ||
    inv.coal !== 0 ||
    gearItems.length !== 0
  ) {
    throw new Error("Netherite Diamond-base upgrade or enchant preservation failed");
  }
  refundCraftCost(inv, gearItems, upgNeth);
  if (gearItems.length !== 1 || gearItems[0].uid !== diaSword.uid || inv.gold !== 4 || inv.debris !== 4 || inv.coal !== 2) {
    throw new Error("Netherite upgrade refund failed");
  }
  console.log("PASS Coal Fuel, MC Recipes, Enchant-Preserving Netherite Upgrades & Refunds!");
}

// 4. Verify MC Pickaxe Harvest Gating, Market Spread (No Arbitrage), MC XP + Mending, Enchanting Table & Orders!
{
  // Harvest Gating
  if (!canPickaxeHarvest("wood", "coal") || !canPickaxeHarvest("wood", "iron")) throw new Error("Wood should mine Coal & Iron");
  if (canPickaxeHarvest("wood", "gold") || canPickaxeHarvest("wood", "diamond")) throw new Error("Wood should NOT mine Gold/Diamond");
  if (!canPickaxeHarvest("gold", "lapis") || canPickaxeHarvest("gold", "diamond")) throw new Error("Gold should mine Lapis but NOT Diamond");
  if (!canPickaxeHarvest("iron", "diamond") || canPickaxeHarvest("iron", "debris")) throw new Error("Iron should mine Diamond but NOT Debris");
  if (!canPickaxeHarvest("diamond", "debris") || !canPickaxeHarvest("netherite", "debris")) throw new Error("Diamond/Netherite should mine Debris");

  // Market Anti-Arbitrage Spread (Buy > Sell for ALL Ores, Crops, Foods & Tools)
  for (const ore of Object.values(ORES)) {
    if (ore.buyCoins <= ore.sellCoins) throw new Error(`Ore ${ore.id}: buyCoins (${ore.buyCoins}) <= sellCoins (${ore.sellCoins})`);
  }
  for (const food of Object.values(FOODS)) {
    if (food.buyCoins <= food.sellCoins) throw new Error(`Food ${food.id}: buyCoins <= sellCoins`);
  }
  for (const crop of Object.values(CROPS)) {
    if (crop.cropBuy <= crop.cropSell) throw new Error(`Crop ${crop.id}: cropBuy <= cropSell`);
  }
  for (const mat of MATERIALS) {
    for (const shp of GEAR_SHAPES) {
      const fresh = createGearItem(mat.id, shp.id);
      const sell = getGearSellPrice(fresh);
      const buy = getToolMarketBuyPrice(mat.id, shp.id);
      if (buy <= sell) throw new Error(`Tool ${mat.id}_${shp.id}: buy (${buy}) <= sell (${sell})`);
    }
  }

  // Exact MC XP Curve + Mending Repair
  if (xpForNextLevel(0) !== 7 || xpForNextLevel(15) !== 37 || xpForNextLevel(16) !== 42 || xpForNextLevel(30) !== 112) {
    throw new Error("Vanilla MC XP curve mismatch!");
  }
  const mendingPick = createGearItem("diamond", "pickaxe", [{ id: "mending", level: 1 }]);
  mendingPick.durability = 100;
  const mockState = { xpLevel: 0, xpPoints: 0, equipped: { pickaxe: mendingPick, hoe: null, shovel: null } };
  const xpRes = grantXpToState(mockState, 20);
  if (xpRes.levelsUp < 2 || mockState.xpLevel < 2 || mendingPick.durability <= 100) {
    throw new Error("XP level-up or Mending auto-repair failed!");
  }

  // 3-Slot Enchanting Table determinism + Level 30 at 15 bookshelves + Book application
  const offers0 = getEnchantTableOffers(1, "pickaxe", 0);
  const offers15 = getEnchantTableOffers(1, "pickaxe", BOOKSHELF_MAX);
  const offers15Again = getEnchantTableOffers(1, "pickaxe", BOOKSHELF_MAX);
  if (offers0.length !== 3 || offers15.length !== 3) throw new Error("Enchant table must offer 3 slots");
  if (offers15[2].minLevel !== 30) throw new Error(`Expected Lv 30 top slot at 15 shelves, got ${offers15[2].minLevel}`);
  if (offers15[0].clue !== offers15Again[0].clue) throw new Error("Enchant table offers must be deterministic per seed");

  const testPick = createGearItem("iron", "pickaxe");
  if (!applyEnchantToItem(testPick, { id: "fortune", level: 1 })) throw new Error("Applying Fortune I failed");
  if (!applyEnchantToItem(testPick, { id: "fortune", level: 1 })) throw new Error("Upgrading Fortune I + I -> II failed");
  if (testPick.enchantments[0].level !== 2) throw new Error("Fortune should have upgraded to level 2");
  if (applyEnchantToItem(testPick, { id: "sharpness", level: 1 })) throw new Error("Sharpness must not apply to Pickaxe!");

  const books = generateMarketBooks(3);
  if (books.length !== 4) throw new Error("Expected 4 daily Market Enchanted Books");

  // Enchanted Order Matching
  const enchOrder = { material: "diamond", shape: "sword", requiredEnchant: { id: "sharpness", label: "Enchanted (Sharpness)" } };
  const plainDiaSword = createGearItem("diamond", "sword");
  const sharpDiaSword = createGearItem("diamond", "sword", [{ id: "sharpness", level: 1 }]);
  if (doesGearMatchOrder(plainDiaSword, enchOrder)) throw new Error("Unenchanted sword must NOT satisfy Enchanted Order!");
  if (!doesGearMatchOrder(sharpDiaSword, enchOrder)) throw new Error("Sharpness Diamond Sword MUST satisfy Sharpness Order!");

  // Daily Order Generator cap (2-4, never exceeding MAX_ORDERS=8)
  for (let d = 1; d <= 10; d++) {
    const batch = generateDailyOrders(d, 0);
    if (batch.length < 2 || batch.length > 4) throw new Error(`Day ${d}: invalid daily batch size ${batch.length}`);
    const capped = generateDailyOrders(d, 7);
    if (capped.length !== 1 || 7 + capped.length > MAX_ORDERS) throw new Error("Order cap 8 violated");
  }
  console.log("PASS Pickaxe Gating, Market Spread, MC XP + Mending, 3-Slot Enchanting, Books & Enchanted Orders!");
}

console.log("\nALL FORGING, DOUBLE-TIME RNG MINING, ENCHANTING, FARM & ECONOMY CHECKS PASSED!");

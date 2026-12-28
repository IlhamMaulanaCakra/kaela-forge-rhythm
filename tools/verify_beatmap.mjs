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
  evaluateForgeQuality,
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
  getOrderDeliveryPayout,
  getReputationInfo,
  getToolMarketBuyPrice,
  getGrindstoneDisenchantXp,
  getGrindstoneSalvage,
  getAnvilOreRepairInfo,
  canCombineToolsOnAnvil,
  getSpareToolAdvice,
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
    if (forceDoubleTime && len > 4) continue;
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

// 2. Verify ALL 4 Minecraft Mines (incl. Badlands Gold Mesa!) in Normal & STRICT ON-BEAT 2x across 50 RNG runs each (400 runs total)!
if (MINES.length !== 4) throw new Error(`Expected 4 MC mines, got ${MINES.length}`);
for (const doubleTime of [false, true]) {
  for (const mine of MINES) {
    let totalOres = createEmptyInventory();
    let minNotes = Infinity;
    let maxNotes = 0;
    let expectedCols = null;

    for (let run = 0; run < 50; run++) {
      const { notes, columns } = buildMiningBeatmap(mine.id, { doubleTime });
      // BOTH Normal AND 2x Mining now enforce strict 1.0-beat on-beat spacing (>= 0.99 beats)!
      verifyNotes(notes, MINE_TOTAL_BEATS, 0.99, `Mine ${mine.id} (DT=${doubleTime}) run ${run}`);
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
    if (mine.id === "badlands" && (totalOres.gold / 50 < 5 || totalOres.diamond > 0 || totalOres.debris > 0)) {
      throw new Error(`Badlands RNG invalid: gold avg=${totalOres.gold / 50}, diamond=${totalOres.diamond}, debris=${totalOres.debris}`);
    }
    const avgStr = Object.entries(totalOres)
      .filter(([, v]) => v > 0)
      .map(([k, v]) => `${ORES[k].short}:${(v / 50).toFixed(1)}/run`)
      .join(", ");
    console.log(
      `PASS Mine [${mine.id}${doubleTime ? " • 2× ON-BEAT" : ""}] (${expectedCols} blocks, 50 RNG runs @ ${MINE_BPM} BPM, ${minNotes}-${maxNotes} notes, ends ${mineBeatToSec(MINE_TOTAL_BEATS).toFixed(1)}s): avg ${avgStr}`
    );
  }
}

// 3. Verify Coal Fuel, MC Recipes, Netherite Enchant-Preserving Upgrades & Refunds!
{
  const starter = createStarterInventory();
  if (starter.coal < 8) throw new Error(`Starter inventory should have >=8 Coal, got ${starter.coal}`);

  const inv = createEmptyInventory();
  const gearItems = [];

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

  inv.diamond = 2; inv.gold = 4; inv.debris = 4; inv.coal = 1;
  if (checkCraftAffordability(inv, gearItems, "netherite", "sword").canCraft) {
    throw new Error("Netherite Sword MUST require 2 Coal fuel!");
  }
  inv.coal = 2;
  const directNeth = checkCraftAffordability(inv, gearItems, "netherite", "sword");
  if (!directNeth.canCraft || directNeth.usesGearUid !== null) throw new Error("Direct Netherite Sword failed");

  // Broken Diamond Sword must NOT be consumed as Netherite upgrade base!
  const brokenDia = createGearItem("diamond", "sword", [], "broken", 1.0);
  gearItems.push(brokenDia);
  if (checkCraftAffordability(inv, gearItems, "netherite", "sword").usesGearUid !== null) {
    throw new Error("Broken Diamond gear must NOT be usable as Netherite upgrade base!");
  }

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
    inv.coal !== 0
  ) {
    throw new Error("Netherite Diamond-base upgrade or enchant preservation failed");
  }
  refundCraftCost(inv, gearItems, upgNeth);
  console.log("PASS Coal Fuel, MC Recipes, Enchant-Preserving Netherite Upgrades & Refunds!");
}

// 4. Verify Miss Punishments (Defective/Broken), Manual Delivery Payouts, Reputation, Grindstone, Anvil Repair & Spare Advice!
{
  // Flawless -> Masterwork
  const mw = evaluateForgeQuality({ hits: 16, total: 16, misses: 0, quenchMissed: false }, () => 0.1);
  if (mw.quality !== "masterwork") throw new Error(`Expected masterwork, got ${mw.quality}`);
  // Low acc -> Broken
  const brk = evaluateForgeQuality({ hits: 5, total: 16, misses: 11, quenchMissed: true }, () => 0.99);
  if (brk.quality !== "broken") throw new Error(`Expected broken, got ${brk.quality}`);
  // 2 misses w/ low rng roll -> Defective (-20%..-50%)
  const def = evaluateForgeQuality({ hits: 14, total: 16, misses: 2, quenchMissed: false }, () => 0.05);
  if (def.quality !== "defective" || def.defectPenalty < 0.20 || def.defectPenalty > 0.50) {
    throw new Error(`Expected defective (0.20..0.50), got ${def.quality} (${def.defectPenalty})`);
  }

  const ord = { material: "iron", shape: "sword", reward: 100, requiredEnchant: null };
  const gMaster = createGearItem("iron", "sword", [], "masterwork", 0);
  const gStd = createGearItem("iron", "sword", [], "standard", 0);
  const gDef = createGearItem("iron", "sword", [], "defective", 0.35);
  const gBroken = createGearItem("iron", "sword", [], "broken", 1.0);

  if (doesGearMatchOrder(gBroken, ord)) throw new Error("Broken item must NOT match order!");
  if (getGearSellPrice(gBroken) !== 0) throw new Error("Broken item sell price MUST be 0!");
  if (getGearSellPrice(gDef) >= getGearSellPrice(gStd)) throw new Error("Defective item sell price must be below Standard!");

  const pMaster = getOrderDeliveryPayout(ord, gMaster, 0);
  const pDef = getOrderDeliveryPayout(ord, gDef, 0);
  if (pMaster.coins <= ord.reward || pMaster.repDelta !== 8) throw new Error("Masterwork delivery payout/rep wrong");
  if (pDef.coins >= ord.reward || pDef.repDelta !== -5) throw new Error("Defective delivery payout/rep penalty wrong");
  if (getReputationInfo(95).title !== "Kovalskia Master") throw new Error("Reputation rank check failed");

  // Grindstone salvage & disenchant
  const salv = getGrindstoneSalvage(gBroken);
  if (!salv || salv.oreId !== "iron" || salv.oreQty !== 1) throw new Error("Grindstone salvage broken iron failed");
  const enchPick = createGearItem("diamond", "pickaxe", [{ id: "fortune", level: 2 }]);
  if (getGrindstoneDisenchantXp(enchPick) <= 0) throw new Error("Grindstone disenchant XP failed");

  // Anvil repair & defect reforge + combine
  const repDef = getAnvilOreRepairInfo(gDef);
  if (!repDef || !repDef.fixesDefect || repDef.oreId !== "iron") throw new Error("Anvil defect reforge info failed");
  const pickA = createGearItem("iron", "pickaxe");
  const pickB = createGearItem("iron", "pickaxe");
  if (!canCombineToolsOnAnvil(pickA, pickB) || canCombineToolsOnAnvil(pickA, gBroken)) {
    throw new Error("Anvil combine validation failed");
  }

  // Spare Tool Advice
  const adv = getSpareToolAdvice({ equipped: { pickaxe: createGearItem("iron", "pickaxe") }, gearItems: [], orders: [] });
  if (!adv || adv.level !== "tip") throw new Error("Spare tool advisor should recommend forging a spare pickaxe");
  console.log("PASS Miss Punishments, Quality/Defect/Broken, Reputation, Grindstone, Anvil Repair & Spare Advice!");
}

// 5. Verify Pickaxe Gating, Market Spread, MC XP + Mending & Enchanting Table
{
  if (!canPickaxeHarvest("wood", "coal") || !canPickaxeHarvest("wood", "iron")) throw new Error("Wood should mine Coal & Iron");
  if (canPickaxeHarvest("wood", "gold") || canPickaxeHarvest("wood", "diamond")) throw new Error("Wood should NOT mine Gold/Diamond");
  if (!canPickaxeHarvest("gold", "lapis") || canPickaxeHarvest("gold", "diamond")) throw new Error("Gold should mine Lapis but NOT Diamond");
  if (!canPickaxeHarvest("iron", "diamond") || canPickaxeHarvest("iron", "debris")) throw new Error("Iron should mine Diamond but NOT Debris");
  if (!canPickaxeHarvest("diamond", "debris") || !canPickaxeHarvest("netherite", "debris")) throw new Error("Diamond/Netherite should mine Debris");

  for (const ore of Object.values(ORES)) {
    if (ore.buyCoins <= ore.sellCoins) throw new Error(`Ore ${ore.id}: buyCoins <= sellCoins`);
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
      if (getToolMarketBuyPrice(mat.id, shp.id) <= getGearSellPrice(fresh)) {
        throw new Error(`Tool ${mat.id}_${shp.id}: buy <= sell`);
      }
    }
  }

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

  const offers15 = getEnchantTableOffers(1, "pickaxe", BOOKSHELF_MAX);
  if (offers15.length !== 3 || offers15[2].minLevel !== 30) throw new Error("Enchant table Lv 30 check failed");
  const testPick = createGearItem("iron", "pickaxe");
  if (!applyEnchantToItem(testPick, { id: "fortune", level: 1 }) || !applyEnchantToItem(testPick, { id: "fortune", level: 1 }) || testPick.enchantments[0].level !== 2) {
    throw new Error("Fortune book upgrade check failed");
  }
  if (generateMarketBooks(3).length !== 4) throw new Error("Expected 4 daily Market Enchanted Books");

  for (let d = 1; d <= 10; d++) {
    const batch = generateDailyOrders(d, 0, 40);
    if (batch.length < 2 || batch.length > 4) throw new Error(`Day ${d}: invalid daily batch size ${batch.length}`);
    const capped = generateDailyOrders(d, 7, 40);
    if (capped.length !== 1 || 7 + capped.length > MAX_ORDERS) throw new Error("Order cap 8 violated");
  }
  console.log("PASS Pickaxe Gating, Market Spread, MC XP + Mending, 3-Slot Enchanting & Orders!");
}

console.log("\nALL 4-MINE RNG, ON-BEAT 2X, PUNISHMENT, DELIVERY, REPAIR, GRINDSTONE & ECONOMY CHECKS PASSED!");

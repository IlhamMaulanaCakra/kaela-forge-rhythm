/**
 * Core Game Data, Minecraft-Accurate Gear Recipes (with Coal Fuel!),
 * Forging Quality & Defect / Broken Punishments, Shop Reputation Ranks,
 * Grindstone Disenchant & Scrap Salvage + Anvil Repair & Combine,
 * 4 Rebalanced MC Mines (Overworld Mineshaft, Badlands Gold Mesa, Deepslate Caverns, The Nether),
 * Pickaxe Harvest Tiers & Durability, MC XP & 3-Slot Enchanting Table, Backyard Farm & Food Buffs!
 */

export const MAX_ORDERS = 8;
export const MAX_DECLINES_PER_DAY = 2;
export const ORDER_EXPIRY_DAYS = 3;
export const ACTIONS_PER_DAY = 3; // 3/4 active (Mining / Forging) + 1/4 mandatory Sleep!
export const BOOKSHELF_MAX = 15;
export const BOOKSHELF_COST = 35;

export const MATERIALS = [
  { id: "iron",      idx: 0, name: "Iron",      accent: "#c4d8ee", tier: 0, coinMult: 1.0,  coalCost: 1, forgeXp: 3, repairOre: "iron" },
  { id: "gold",      idx: 1, name: "Gold",      accent: "#ffe074", tier: 1, coinMult: 1.55, coalCost: 1, forgeXp: 4, repairOre: "gold" },
  { id: "diamond",   idx: 2, name: "Diamond",   accent: "#68eef8", tier: 2, coinMult: 3.1,  coalCost: 2, forgeXp: 6, repairOre: "diamond" },
  { id: "netherite", idx: 3, name: "Netherite", accent: "#d8a8ff", tier: 3, coinMult: 6.4,  coalCost: 2, forgeXp: 10, repairOre: "debris" },
];

export const GEAR_SHAPES = [
  { id: "sword",   idx: 0, name: "Sword",   oreCount: 2, baseCoins: 52 },
  { id: "pickaxe", idx: 1, name: "Pickaxe", oreCount: 3, baseCoins: 68 },
  { id: "axe",     idx: 2, name: "Axe",     oreCount: 3, baseCoins: 68 },
  { id: "shovel",  idx: 3, name: "Shovel",  oreCount: 1, baseCoins: 38 },
  { id: "hoe",     idx: 4, name: "Hoe",     oreCount: 2, baseCoins: 48 },
];

export const MATERIAL_BY_ID = Object.fromEntries(MATERIALS.map((m) => [m.id, m]));
export const SHAPE_BY_ID = Object.fromEntries(GEAR_SHAPES.map((s) => [s.id, s]));

/**
 * Forging Quality Tiers (from beat performance & miss punishments!):
 *   - masterwork: 0 misses & >= 90% accuracy (+20% delivery tip, +18% market value, +8 Rep!)
 *   - standard:   clean forge (100% value, +4 Rep!)
 *   - defective:  failed beats triggered defect (-20% to -50% value cut, -5 Rep on delivery, fixable at Anvil!)
 *   - broken:     heavy misses shattered the piece (0c unsellable & un-deliverable; salvage at Basement Grindstone for 1 ore + XP!)
 */
export const QUALITY_META = {
  masterwork: { id: "masterwork", label: "Masterwork", short: "★ MASTER", color: "#ffe074", stage: 4 },
  standard:   { id: "standard",   label: "Standard",   short: "STANDARD", color: "#cfe6ff", stage: 4 },
  defective:  { id: "defective",  label: "Defective",  short: "DEFECT",   color: "#ff9b54", stage: 5 },
  broken:     { id: "broken",     label: "Broken",     short: "BROKEN",   color: "#ff6874", stage: 6 },
};

export function getGearStageForQuality(quality = "standard") {
  return (QUALITY_META[quality] || QUALITY_META.standard).stage;
}

/**
 * Shop Reputation Ranks (raised by Masterwork/Standard deliveries, lowered by Defective deliveries & expired orders!).
 */
export const REPUTATION_RANKS = [
  { min: 0,  title: "Apprentice Smith",   tipBonus: 0.00, color: "#c4d8ee" },
  { min: 15, title: "Local Artisan",      tipBonus: 0.05, color: "#9ef28c" },
  { min: 35, title: "Guild Blacksmith",   tipBonus: 0.10, color: "#68eef8" },
  { min: 60, title: "Legendary Forger",   tipBonus: 0.15, color: "#ffe074" },
  { min: 90, title: "Kovalskia Master",   tipBonus: 0.20, color: "#d8a8ff" },
];

export function getReputationInfo(rep = 0) {
  const val = Math.max(0, Math.min(120, Math.round(rep || 0)));
  let cur = REPUTATION_RANKS[0];
  let next = REPUTATION_RANKS[1];
  for (let i = 0; i < REPUTATION_RANKS.length; i++) {
    if (val >= REPUTATION_RANKS[i].min) {
      cur = REPUTATION_RANKS[i];
      next = REPUTATION_RANKS[i + 1] || null;
    }
  }
  return { rep: val, ...cur, next };
}

/**
 * Tool Durability & MC Harvest Tier Table (includes free emergency Wooden fallback!).
 */
export const TOOL_STATS = {
  wood:      { name: "Wooden",    accent: "#cfa070", maxDurability: 24,  harvestLevel: 0, bonusLuck: 0.00 },
  iron:      { name: "Iron",      accent: "#c4d8ee", maxDurability: 60,  harvestLevel: 2, bonusLuck: 0.00 },
  gold:      { name: "Gold",      accent: "#ffe074", maxDurability: 32,  harvestLevel: 1, bonusLuck: 0.15 },
  diamond:   { name: "Diamond",   accent: "#68eef8", maxDurability: 140, harvestLevel: 3, bonusLuck: 0.05 },
  netherite: { name: "Netherite", accent: "#d8a8ff", maxDurability: 240, harvestLevel: 3, bonusLuck: 0.12 },
};

/**
 * All 7 Collectible Minecraft Ores (indices match assets/sprites_v3/mine_ores.png!).
 * Market Buy price is ~2.1x-2.4x Sell price to prevent market flip exploits.
 */
export const ORES = {
  coal:    { id: "coal",    name: "Coal",           short: "Coal",    iconIdx: 0,  color: "#a8aec6", sellCoins: 5,  buyCoins: 12,  xp: 1, reqHarvest: 0, priority: 1 },
  iron:    { id: "iron",    name: "Iron Ore",       short: "Iron",    iconIdx: 1,  color: "#e6b898", sellCoins: 10, buyCoins: 24,  xp: 1, reqHarvest: 0, priority: 2 },
  quartz:  { id: "quartz",  name: "Nether Quartz",  short: "Quartz",  iconIdx: 3,  color: "#f2ecf8", sellCoins: 12, buyCoins: 28,  xp: 4, reqHarvest: 1, priority: 3 },
  lapis:   { id: "lapis",   name: "Lapis Lazuli",   short: "Lapis",   iconIdx: 12, color: "#6aa6ff", sellCoins: 15, buyCoins: 34,  xp: 3, reqHarvest: 1, priority: 4 },
  gold:    { id: "gold",    name: "Gold Ore",       short: "Gold",    iconIdx: 9,  color: "#ffe074", sellCoins: 18, buyCoins: 40,  xp: 2, reqHarvest: 1, priority: 5 },
  diamond: { id: "diamond", name: "Diamond",        short: "Diamond", iconIdx: 10, color: "#68eef8", sellCoins: 44, buyCoins: 98,  xp: 5, reqHarvest: 2, priority: 6 },
  debris:  { id: "debris",  name: "Ancient Debris", short: "Debris",  iconIdx: 8,  color: "#d49a80", sellCoins: 72, buyCoins: 160, xp: 6, reqHarvest: 3, priority: 7 },
};

export const ORE_LIST = ["coal", "iron", "gold", "lapis", "diamond", "quartz", "debris"];

export function createEmptyInventory() {
  return { coal: 0, iron: 0, gold: 0, lapis: 0, diamond: 0, quartz: 0, debris: 0 };
}

export function createStarterInventory() {
  return { coal: 8, iron: 0, gold: 0, lapis: 0, diamond: 0, quartz: 0, debris: 0 };
}

export function canPickaxeHarvest(pickaxeMaterial, oreId) {
  if (!oreId) return true;
  const ore = ORES[oreId];
  const tool = TOOL_STATS[pickaxeMaterial] || TOOL_STATS.wood;
  if (!ore) return true;
  return tool.harvestLevel >= ore.reqHarvest;
}

export function requiredPickaxeName(oreId) {
  const ore = ORES[oreId];
  if (!ore || ore.reqHarvest <= 0) return "Any Pickaxe";
  if (ore.reqHarvest === 1) return "Iron/Gold Pickaxe";
  if (ore.reqHarvest === 2) return "Iron Pickaxe";
  return "Diamond Pickaxe";
}

export function gearKey(materialId, shapeId) {
  return `${materialId}_${shapeId}`;
}

export function getGearMeta(materialId, shapeId) {
  const mat = MATERIAL_BY_ID[materialId] || {
    id: "wood",
    idx: 0,
    name: "Wooden",
    accent: "#cfa070",
    tier: 0,
    coinMult: 0.4,
    coalCost: 0,
    forgeXp: 1,
    repairOre: "coal",
  };
  const shp = SHAPE_BY_ID[shapeId] || GEAR_SHAPES[0];
  return {
    key: gearKey(mat.id, shp.id),
    material: mat.id,
    materialIdx: mat.idx,
    materialName: mat.name,
    shape: shp.id,
    shapeIdx: shp.idx,
    shapeName: shp.name,
    name: `${mat.name} ${shp.name}`,
    accent: mat.accent,
    tier: mat.tier,
    coalCost: mat.coalCost,
    forgeXp: mat.forgeXp,
    repairOre: mat.repairOre,
    baseReward: Math.max(25, Math.round((shp.baseCoins * mat.coinMult) / 5) * 5),
  };
}

let _uidSeq = 1;
export function createGearItem(materialId, shapeId, enchantments = [], quality = "standard", defectPenalty = 0) {
  const stats = TOOL_STATS[materialId] || TOOL_STATS.iron;
  const q = QUALITY_META[quality] ? quality : "standard";
  const pen = q === "broken" ? 1.0 : q === "defective" ? Math.max(0.20, Math.min(0.50, defectPenalty || 0.25)) : 0;
  const maxDur = stats.maxDurability;
  const startDur =
    q === "broken"
      ? 0
      : q === "defective"
      ? Math.max(1, Math.round(maxDur * (1 - pen * 0.6)))
      : maxDur;
  return {
    uid: `g_${Date.now().toString(36)}_${_uidSeq++}`,
    material: materialId,
    shape: shapeId,
    durability: startDur,
    maxDurability: maxDur,
    quality: q,
    defectPenalty: pen,
    enchantments: (enchantments || []).map((e) => ({ id: e.id, level: e.level })),
  };
}

/**
 * Evaluates per-item Forging Quality & Punishment from missed beats & accuracy!
 * Every missed beat carries a real chance to defect the piece (cutting price -20%..-50%)
 * or shatter it into unsellable Broken Scrap when multiple beats are blown!
 */
export function evaluateForgeQuality(itemStat, rng = Math.random) {
  const total = Math.max(1, itemStat?.total || 1);
  const misses = Math.max(0, itemStat?.misses || 0);
  const acc = Math.round(((itemStat?.hits || 0) / total) * 100);
  const quenchMissed = Boolean(itemStat?.quenchMissed);

  // Guaranteed Masterwork on flawless high-accuracy forge!
  if (misses === 0 && acc >= 90) {
    return { quality: "masterwork", defectPenalty: 0, itemAcc: acc, misses };
  }
  if (misses === 0) {
    return { quality: "standard", defectPenalty: 0, itemAcc: acc, misses };
  }

  // Severe misses or blown accuracy -> high chance of BROKEN SCRAP (unsellable / un-deliverable)!
  if (acc < 45) {
    return { quality: "broken", defectPenalty: 1.0, itemAcc: acc, misses };
  }
  const missRatio = misses / total;
  const breakChance =
    misses >= 4 || missRatio >= 0.30
      ? Math.min(0.82, 0.25 + (missRatio - 0.18) * 1.8 + (quenchMissed ? 0.22 : 0))
      : quenchMissed && misses >= 2
      ? 0.28
      : 0;
  if (breakChance > 0 && rng() < breakChance) {
    return { quality: "broken", defectPenalty: 1.0, itemAcc: acc, misses };
  }

  // Any failed beat has a scaling chance to inflict a DEFECT (price cut -20% to -50%)!
  const defectChance = Math.min(0.95, 0.38 + (misses - 1) * 0.22 + (quenchMissed ? 0.25 : 0));
  if (rng() < defectChance) {
    const rawCut = 0.20 + Math.min(0.30, (misses - 1) * 0.08 + (quenchMissed ? 0.10 : 0) + (100 - acc) * 0.0025);
    const defectPenalty = Math.round(Math.min(0.50, Math.max(0.20, rawCut)) * 20) / 20; // crisp 5% steps: 0.20..0.50
    return { quality: "defective", defectPenalty, itemAcc: acc, misses };
  }

  return { quality: "standard", defectPenalty: 0, itemAcc: acc, misses };
}

// ==================== ENCHANTMENTS & MINECRAFT XP SYSTEM ====================

export const ENCHANTMENTS = {
  efficiency: {
    id: "efficiency",
    name: "Efficiency",
    maxLevel: 3,
    shapes: ["pickaxe", "shovel", "axe", "hoe"],
    valueBonusPerLv: 0.28,
    desc: "Pickaxe breaks hard blocks faster & widens hit window (+10ms/lv).",
  },
  fortune: {
    id: "fortune",
    name: "Fortune",
    maxLevel: 3,
    shapes: ["pickaxe", "hoe"],
    valueBonusPerLv: 0.36,
    desc: "+25% / +50% / +80% chance for bonus ore or crop drops!",
  },
  unbreaking: {
    id: "unbreaking",
    name: "Unbreaking",
    maxLevel: 3,
    shapes: ["pickaxe", "shovel", "axe", "hoe", "sword"],
    valueBonusPerLv: 0.25,
    desc: "25% / 40% / 55% chance to avoid losing durability on use.",
  },
  sharpness: {
    id: "sharpness",
    name: "Sharpness",
    maxLevel: 3,
    shapes: ["sword", "axe"],
    valueBonusPerLv: 0.35,
    desc: "Boosts Sword/Axe sell & order value (+35%/lv).",
  },
  looting: {
    id: "looting",
    name: "Looting",
    maxLevel: 3,
    shapes: ["sword"],
    valueBonusPerLv: 0.40,
    desc: "High-value Sword enchant (+40%/lv) sought by adventurers!",
  },
  mending: {
    id: "mending",
    name: "Mending",
    maxLevel: 1,
    shapes: ["pickaxe", "shovel", "axe", "hoe", "sword"],
    valueBonusPerLv: 0.65,
    desc: "Repairs +2 durability whenever Kaela earns XP!",
  },
};

export function romanNum(n) {
  return n === 1 ? "I" : n === 2 ? "II" : n === 3 ? "III" : String(n);
}

export function formatEnchantList(enchants = []) {
  if (!enchants || enchants.length === 0) return "";
  return enchants.map((e) => `${ENCHANTMENTS[e.id]?.name || e.id} ${romanNum(e.level)}`).join(", ");
}

export function getEnchantLevel(item, enchId) {
  if (!item || !item.enchantments) return 0;
  const f = item.enchantments.find((e) => e.id === enchId);
  return f ? f.level : 0;
}

export function getGearSellPrice(item) {
  if (!item || item.material === "wood" || item.quality === "broken") return 0;
  const meta = getGearMeta(item.material, item.shape);
  let mult = 0.72;
  for (const e of item.enchantments || []) {
    const def = ENCHANTMENTS[e.id];
    if (def) mult += def.valueBonusPerLv * e.level * 0.75;
  }
  const qMult =
    item.quality === "masterwork"
      ? 1.18
      : item.quality === "defective"
      ? Math.max(0.50, 1 - (item.defectPenalty || 0.25))
      : 1.0;
  const durRatio = item.maxDurability > 0 ? Math.max(0.35, item.durability / item.maxDurability) : 1;
  return Math.max(10, Math.round((meta.baseReward * mult * qMult * durRatio) / 5) * 5);
}

export function getOrderDeliveryPayout(order, gearItem, reputation = 0, activeFoodBuff = null) {
  if (!order || !gearItem || gearItem.quality === "broken") return { coins: 0, repDelta: 0, note: "Broken!" };
  const repInfo = getReputationInfo(reputation);
  const q = gearItem.quality || "standard";
  let mult = 1.0 + repInfo.tipBonus;
  let repDelta = 4;

  if (q === "masterwork") {
    mult *= 1.20;
    repDelta = 8;
  } else if (q === "defective") {
    mult *= Math.max(0.50, 1 - (gearItem.defectPenalty || 0.25));
    repDelta = -5;
  }

  if (activeFoodBuff === "coin_tip") mult *= 1.25;

  // Extra delight bonus if delivering an enchanted piece to an unenchanted order!
  const enchBonus = !order.requiredEnchant && (gearItem.enchantments?.length || 0) > 0 ? 1.22 : 1.0;
  const coins = Math.max(15, Math.round((order.reward * mult * enchBonus) / 5) * 5);
  return { coins, repDelta, quality: q };
}

export function getToolMarketBuyPrice(materialId, shapeId) {
  const meta = getGearMeta(materialId, shapeId);
  return Math.round((meta.baseReward * 1.95) / 5) * 5;
}

/** Exact Vanilla Minecraft XP points required to advance from `level` to `level + 1`. */
export function xpForNextLevel(level) {
  const lv = Math.max(0, Math.floor(level));
  if (lv <= 15) return 2 * lv + 7;
  if (lv <= 30) return 5 * lv - 38;
  return 9 * lv - 158;
}

export function grantXpToState(state, rawXp) {
  const pts = Math.max(0, Math.round(rawXp));
  if (pts <= 0) return { gainedXp: 0, levelsUp: 0 };
  state.xpPoints = (state.xpPoints || 0) + pts;
  let levelsUp = 0;
  while (state.xpPoints >= xpForNextLevel(state.xpLevel || 0)) {
    state.xpPoints -= xpForNextLevel(state.xpLevel || 0);
    state.xpLevel = (state.xpLevel || 0) + 1;
    levelsUp++;
  }
  const repair = Math.max(1, Math.floor(pts / 4));
  if (state.equipped) {
    for (const slot of ["pickaxe", "hoe", "shovel"]) {
      const tool = state.equipped[slot];
      if (tool && tool.quality !== "broken" && getEnchantLevel(tool, "mending") > 0 && tool.durability < tool.maxDurability) {
        tool.durability = Math.min(tool.maxDurability, tool.durability + repair * 2);
      }
    }
  }
  return { gainedXp: pts, levelsUp };
}

// ==================== GRINDSTONE & ANVIL REPAIR HELPERS ====================

export function getGrindstoneDisenchantXp(item) {
  if (!item || !item.enchantments || item.enchantments.length === 0) return 0;
  const lvSum = item.enchantments.reduce((s, e) => s + (e.level || 1), 0);
  return 6 + lvSum * 8;
}

export function getGrindstoneSalvage(item) {
  if (!item || item.quality !== "broken") return null;
  const mat = MATERIAL_BY_ID[item.material];
  if (!mat) return null;
  return {
    oreId: mat.repairOre,
    oreQty: 1,
    xp: 2 + mat.tier,
  };
}

export function getAnvilOreRepairInfo(item) {
  if (!item || item.material === "wood" || item.quality === "broken") return null;
  const mat = MATERIAL_BY_ID[item.material];
  if (!mat) return null;
  const needsDur = item.durability < item.maxDurability;
  const needsReforge = item.quality === "defective";
  if (!needsDur && !needsReforge) return null;

  const restoreAmt = item.material === "netherite" ? item.maxDurability : Math.ceil(item.maxDurability * 0.45);
  return {
    oreId: mat.repairOre,
    oreQty: 1,
    xpLevelCost: needsReforge ? 2 : 1,
    restoreAmt,
    fixesDefect: needsReforge,
  };
}

export function canCombineToolsOnAnvil(primary, sacrifice) {
  if (!primary || !sacrifice || primary.uid === sacrifice.uid) return false;
  if (primary.material === "wood" || primary.quality === "broken" || sacrifice.quality === "broken") return false;
  return primary.material === sacrifice.material && primary.shape === sacrifice.shape;
}

export function getSpareToolAdvice(state) {
  const pick = state.equipped?.pickaxe;
  const sparePicks = (state.gearItems || []).filter((g) => g.shape === "pickaxe" && g.material !== "wood" && g.quality !== "broken");
  const hasNetherOrder = (state.orders || []).some((o) => o.material === "netherite");
  const bestPickTier = Math.max(
    TOOL_STATS[pick?.material || "wood"]?.harvestLevel || 0,
    ...sparePicks.map((p) => TOOL_STATS[p.material]?.harvestLevel || 0)
  );

  if (!pick || pick.material === "wood") {
    return { level: "urgent", text: "Using Wooden Backup Pickaxe! Forge or buy an Iron/Diamond Pickaxe (plus a spare!) asap." };
  }
  const durPct = pick.maxDurability > 0 ? pick.durability / pick.maxDurability : 1;
  if (durPct <= 0.30 && sparePicks.length === 0) {
    return { level: "urgent", text: `Equipped ${getGearMeta(pick.material, "pickaxe").name} is low (${pick.durability}/${pick.maxDurability}) with NO spare! Repair at Anvil or forge a spare Pickaxe.` };
  }
  if (hasNetherOrder && bestPickTier < 3) {
    return { level: "warn", text: "Netherite order active! Forge or buy a Diamond Pickaxe so you can mine Ancient Debris in The Nether." };
  }
  if (sparePicks.length === 0) {
    return { level: "tip", text: "Pro Tip: Forge at least 1 spare Pickaxe in Free Craft (or keep extra Coal + Iron) so you never get stuck on Wood mid-mine!" };
  }
  return null;
}

function seededRand(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function getEnchantTableOffers(enchantSeed, shapeId, bookshelves = 0) {
  const shelves = Math.max(0, Math.min(BOOKSHELF_MAX, bookshelves));
  const pool = Object.values(ENCHANTMENTS).filter((e) => e.id !== "mending" && e.shapes.includes(shapeId));
  if (pool.length === 0) return [];

  const shapeHash = shapeId.split("").reduce((a, ch) => a + ch.charCodeAt(0) * 31, 0);
  const rand = seededRand((enchantSeed * 7919 + shapeHash + shelves * 131) >>> 0);

  const slotConfigs = [
    { slot: 0, lapisCost: 1, levelCost: 1, minLevel: Math.max(1, Math.round(1 + shelves * 0.45)), maxTier: shelves >= 10 ? 2 : 1, secondChance: 0.08 },
    { slot: 1, lapisCost: 2, levelCost: 2, minLevel: Math.max(4, Math.round(4 + shelves * 0.95)), maxTier: shelves >= 6 ? 2 : 1, secondChance: 0.22 + shelves * 0.015 },
    { slot: 2, lapisCost: 3, levelCost: 3, minLevel: Math.max(7, Math.round(7 + shelves * 1.53)), maxTier: shelves >= 11 ? 3 : shelves >= 4 ? 2 : 1, secondChance: 0.35 + shelves * 0.025 },
  ];

  return slotConfigs.map((cfg) => {
    const primaryDef = pool[Math.floor(rand() * pool.length)];
    const primaryLv = Math.min(
      primaryDef.maxLevel,
      Math.max(1, cfg.slot === 2 && shelves >= 12 ? Math.min(primaryDef.maxLevel, 2 + (rand() < 0.65 ? 1 : 0)) : Math.ceil(rand() * cfg.maxTier))
    );
    const result = [{ id: primaryDef.id, level: primaryLv }];
    if (pool.length > 1 && rand() < cfg.secondChance) {
      const others = pool.filter((p) => p.id !== primaryDef.id);
      const secDef = others[Math.floor(rand() * others.length)];
      const secLv = Math.min(secDef.maxLevel, Math.max(1, Math.ceil(rand() * Math.max(1, cfg.maxTier - 1))));
      result.push({ id: secDef.id, level: secLv });
    }
    return { ...cfg, clue: `${primaryDef.name} ${romanNum(primaryLv)} ...?`, result };
  });
}

export function applyEnchantToItem(item, ench) {
  if (!item || item.quality === "broken") return false;
  const def = ENCHANTMENTS[ench.id];
  if (!def || !def.shapes.includes(item.shape)) return false;
  const list = item.enchantments || (item.enchantments = []);
  const existing = list.find((e) => e.id === ench.id);
  if (existing) {
    if (existing.level === ench.level && existing.level < def.maxLevel) {
      existing.level++;
      return true;
    }
    if (ench.level > existing.level) {
      existing.level = Math.min(def.maxLevel, ench.level);
      return true;
    }
    return false;
  }
  list.push({ id: ench.id, level: Math.min(def.maxLevel, ench.level) });
  return true;
}

export function generateMarketBooks(dayNumber) {
  const rand = seededRand(dayNumber * 2654435761 + 97);
  const defs = Object.values(ENCHANTMENTS);
  const picks = [];
  for (let i = 0; i < 4; i++) {
    const def = defs[Math.floor(rand() * defs.length)];
    const lv = def.maxLevel === 1 ? 1 : Math.min(def.maxLevel, 1 + Math.floor(rand() * (dayNumber >= 3 ? 3 : 2)));
    const price = Math.round(((def.id === "mending" ? 210 : 75 * lv + (def.id === "fortune" ? 30 : 0))) / 5) * 5;
    picks.push({
      bookId: `bk_${dayNumber}_${i}`,
      id: def.id,
      level: lv,
      name: `Book: ${def.name} ${romanNum(lv)}`,
      price,
      applyXpCost: 2 + lv,
    });
  }
  return picks;
}

// ==================== MC-ACCURATE RECIPES (WITH COAL FUEL!) ====================

export function getGearRecipe(materialId, shapeId) {
  const mat = MATERIAL_BY_ID[materialId] || MATERIALS[0];
  const shp = SHAPE_BY_ID[shapeId] || GEAR_SHAPES[0];
  if (materialId === "netherite") {
    return {
      ores: { diamond: shp.oreCount, gold: 4, debris: 4, coal: mat.coalCost },
      upgradeBaseShape: shp.id,
      upgradeOres: { gold: 4, debris: 4, coal: mat.coalCost },
      upgradeBaseName: `Diamond ${shp.name}`,
    };
  }
  return {
    ores: { [materialId]: shp.oreCount, coal: mat.coalCost },
    upgradeBaseShape: null,
    upgradeOres: null,
    upgradeBaseName: null,
  };
}

export function formatOreCost(oreCost) {
  return Object.entries(oreCost)
    .filter(([, amt]) => amt > 0)
    .map(([ore, amt]) => `${amt} ${ORES[ore]?.short || ore}`)
    .join(" + ");
}

export function checkCraftAffordability(inventory, gearItems, materialId, shapeId) {
  const rec = getGearRecipe(materialId, shapeId);

  // Prefer upgrading a stocked intact Diamond gear item for Netherite (preserves enchantments!)
  if (rec.upgradeBaseShape && Array.isArray(gearItems)) {
    const baseItem = gearItems.find(
      (g) => g.material === "diamond" && g.shape === rec.upgradeBaseShape && g.quality !== "broken"
    );
    if (baseItem) {
      let ok = true;
      for (const [ore, amt] of Object.entries(rec.upgradeOres)) {
        if ((inventory[ore] || 0) < amt) ok = false;
      }
      if (ok) {
        return {
          canCraft: true,
          usesGearUid: baseItem.uid,
          preservedEnchants: baseItem.enchantments ? baseItem.enchantments.map((e) => ({ ...e })) : [],
          oreCost: { ...rec.upgradeOres },
          costText: `1 ${rec.upgradeBaseName} + ${formatOreCost(rec.upgradeOres)}`,
        };
      }
    }
  }

  let canDirect = true;
  for (const [ore, amt] of Object.entries(rec.ores)) {
    if ((inventory[ore] || 0) < amt) canDirect = false;
  }
  return {
    canCraft: canDirect,
    usesGearUid: null,
    preservedEnchants: [],
    oreCost: { ...rec.ores },
    costText: rec.upgradeBaseShape
      ? `${formatOreCost(rec.ores)} (or ${rec.upgradeBaseName} + ${formatOreCost(rec.upgradeOres)})`
      : formatOreCost(rec.ores),
  };
}

export function applyCraftCost(inventory, gearItems, materialId, shapeId) {
  const check = checkCraftAffordability(inventory, gearItems, materialId, shapeId);
  if (!check.canCraft) return null;

  let removedItem = null;
  if (check.usesGearUid) {
    const idx = gearItems.findIndex((g) => g.uid === check.usesGearUid);
    if (idx >= 0) removedItem = gearItems.splice(idx, 1)[0];
  }
  for (const [ore, amt] of Object.entries(check.oreCost)) {
    inventory[ore] = Math.max(0, (inventory[ore] || 0) - amt);
  }
  return { ...check, removedItem };
}

export function refundCraftCost(inventory, gearItems, paidCheck) {
  if (!paidCheck) return;
  if (paidCheck.removedItem && Array.isArray(gearItems)) {
    gearItems.push(paidCheck.removedItem);
  }
  for (const [ore, amt] of Object.entries(paidCheck.oreCost || {})) {
    inventory[ore] = (inventory[ore] || 0) + amt;
  }
}

// ==================== BACKYARD FARM CROPS & SHIFT FOOD BUFFS ====================

export const CROPS = {
  wheat:   { id: "wheat",   name: "Wheat",   seedName: "Wheat Seeds",   tileIdx: 5, growDays: 2, seedBuy: 8,  cropSell: 16, cropBuy: 34, harvestMin: 1, harvestMax: 2, seedDropMin: 1, seedDropMax: 2, xp: 2 },
  carrot:  { id: "carrot",  name: "Carrot",  seedName: "Carrot Seeds",  tileIdx: 6, growDays: 2, seedBuy: 12, cropSell: 14, cropBuy: 30, harvestMin: 2, harvestMax: 3, seedDropMin: 1, seedDropMax: 2, xp: 2 },
  potato:  { id: "potato",  name: "Potato",  seedName: "Seed Potato",   tileIdx: 7, growDays: 2, seedBuy: 12, cropSell: 14, cropBuy: 30, harvestMin: 2, harvestMax: 3, seedDropMin: 1, seedDropMax: 2, xp: 2 },
  pumpkin: { id: "pumpkin", name: "Pumpkin", seedName: "Pumpkin Seeds", tileIdx: 8, growDays: 3, seedBuy: 20, cropSell: 38, cropBuy: 80, harvestMin: 1, harvestMax: 2, seedDropMin: 1, seedDropMax: 2, xp: 4 },
};
export const CROP_LIST = ["wheat", "carrot", "potato", "pumpkin"];

export const FOODS = {
  bread: {
    id: "bread",
    name: "Artisan Bread",
    sellCoins: 42,
    buyCoins: 85,
    recipe: { crops: { wheat: 3 }, ores: {} },
    recipeText: "3 Wheat",
    buffId: "xp_boost",
    buffLabel: "+30% XP on Next Shift",
  },
  baked_potato: {
    id: "baked_potato",
    name: "Baked Potato",
    sellCoins: 40,
    buyCoins: 82,
    recipe: { crops: { potato: 2 }, ores: { coal: 1 } },
    recipeText: "2 Potato + 1 Coal",
    buffId: "steady_hands",
    buffLabel: "+18ms Timing Forgiveness on Next Shift",
  },
  golden_carrot: {
    id: "golden_carrot",
    name: "Golden Carrot",
    sellCoins: 62,
    buyCoins: 125,
    recipe: { crops: { carrot: 1 }, ores: { gold: 1 } },
    recipeText: "1 Carrot + 1 Gold",
    buffId: "ore_luck",
    buffLabel: "+30% Bonus Ore Drops in Next Mine",
  },
  pumpkin_pie: {
    id: "pumpkin_pie",
    name: "Pumpkin Pie",
    sellCoins: 70,
    buyCoins: 145,
    recipe: { crops: { pumpkin: 1, wheat: 1 }, ores: {} },
    recipeText: "1 Pumpkin + 1 Wheat",
    buffId: "coin_tip",
    buffLabel: "+25% Coin Payout on Next Order Delivery",
  },
};
export const FOOD_LIST = ["bread", "baked_potato", "golden_carrot", "pumpkin_pie"];

export function createStarterFarmPlots() {
  return [
    { id: 0, state: "dirt",  crop: null, stage: 0, watered: false },
    { id: 1, state: "dirt",  crop: null, stage: 0, watered: false },
    { id: 2, state: "dirt",  crop: null, stage: 0, watered: false },
    { id: 3, state: "weeds", crop: null, stage: 0, watered: false },
    { id: 4, state: "weeds", crop: null, stage: 0, watered: false },
    { id: 5, state: "weeds", crop: null, stage: 0, watered: false },
  ];
}

// ==================== 4 REBALANCED MINECRAFT MINES (LORE-ACCURATE!) ====================

export const MINES = [
  {
    id: "mineshaft",
    name: "Overworld Mineshaft",
    shortName: "Mineshaft",
    depthLabel: "Y = 16 .. 48",
    subtitle: "Best for Coal fuel & Iron! Light Gold, rare Lapis & ultra-rare Diamond.",
    accent: "#c4d8ee",
    bgColor: "#202330",
    stoneTile: 0,
    wallTile: 1,
    floorAccentTile: 23,
    hasBeams: true,
    darknessLevel: 0.78,
    oreTiles: { coal: 2, iron: 3, gold: 4, lapis: 28, diamond: 24 },
    usefulFor: ["iron", "gold"],
    dropsLabel: "High Coal & Iron • Light Gold • Rare Lapis • Ultra-Rare Diamond",
    weights: [
      { ore: null,      weight: 33,  hits: 2, vein: false, yieldMin: 0, yieldMax: 0 },
      { ore: "coal",    weight: 28,  hits: 2, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "iron",    weight: 28,  hits: 3, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "gold",    weight: 5.5, hits: 3, vein: false, yieldMin: 1, yieldMax: 1 },
      { ore: "lapis",   weight: 4,   hits: 3, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "diamond", weight: 1.5, hits: 1, vein: true,  yieldMin: 1, yieldMax: 1 },
    ],
  },
  {
    id: "badlands",
    name: "Badlands Gold Mesa",
    shortName: "Badlands",
    depthLabel: "Y = 32 .. 80",
    subtitle: "MC-lore Terracotta Mesa Mineshaft! Rich in Gold (for Netherite & Golden Carrots) + Coal & Iron.",
    accent: "#ffae62",
    bgColor: "#2d1a14",
    stoneTile: 30,
    wallTile: 31,
    floorAccentTile: 30,
    hasBeams: true,
    darknessLevel: 0.68,
    oreTiles: { gold: 32, gold_vein: 33, coal: 34, iron: 35 },
    usefulFor: ["gold", "netherite", "iron"],
    dropsLabel: "Abundant Gold & Veins • Coal Fuel • Iron • Zero Diamond",
    weights: [
      { ore: null,   weight: 38, hits: 2, vein: false, yieldMin: 0, yieldMax: 0 },
      { ore: "gold", weight: 24, hits: 3, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "gold", weight: 6,  hits: 1, vein: true,  yieldMin: 2, yieldMax: 2 },
      { ore: "coal", weight: 18, hits: 2, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "iron", weight: 14, hits: 3, vein: false, yieldMin: 1, yieldMax: 2 },
    ],
  },
  {
    id: "deepslate",
    name: "Deepslate Caverns",
    shortName: "Deepslate",
    depthLabel: "Y = -58",
    subtitle: "Harsh deep slate (0 Coal): prime Lapis Lazuli & tighter MC-rate Diamond veins (~2.5/run)!",
    accent: "#68eef8",
    bgColor: "#141828",
    stoneTile: 15,
    wallTile: 16,
    floorAccentTile: 15,
    hasBeams: false,
    darknessLevel: 0.90,
    oreTiles: { iron: 25, gold: 17, lapis: 29, diamond: 18, diamond_vein: 19 },
    usefulFor: ["diamond"],
    dropsLabel: "Common Lapis & Iron • Tight Diamond (~2.5/run) • Low Gold • 0 Coal",
    weights: [
      { ore: null,      weight: 50,  hits: 3, vein: false, yieldMin: 0, yieldMax: 0 },
      { ore: "iron",    weight: 18,  hits: 3, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "lapis",   weight: 14,  hits: 3, vein: false, yieldMin: 2, yieldMax: 3 },
      { ore: "gold",    weight: 8,   hits: 3, vein: false, yieldMin: 1, yieldMax: 1 },
      { ore: "diamond", weight: 7.5, hits: 4, vein: false, yieldMin: 1, yieldMax: 1 },
      { ore: "diamond", weight: 2.5, hits: 1, vein: true,  yieldMin: 1, yieldMax: 2 },
    ],
  },
  {
    id: "nether",
    name: "The Nether",
    shortName: "The Nether",
    depthLabel: "Y = 15 (Lava Sea)",
    subtitle: "High-XP Quartz, Nether Gold & rare Ancient Debris (~1.8/run — Diamond Pickaxe required!)",
    accent: "#ff7466",
    bgColor: "#261218",
    stoneTile: 5,
    wallTile: 6,
    floorAccentTile: 22,
    hasBeams: false,
    darknessLevel: 0.72,
    oreTiles: { quartz: 7, gold: 26, gold_vein: 9, debris: 14 },
    usefulFor: ["netherite"],
    dropsLabel: "High-XP Quartz • Nether Gold • Rare Ancient Debris (~1.8/run)",
    weights: [
      { ore: null,     weight: 50,  hits: 2, vein: false, yieldMin: 0, yieldMax: 0 },
      { ore: "quartz", weight: 24,  hits: 2, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "gold",   weight: 20,  hits: 3, vein: false, yieldMin: 1, yieldMax: 1 },
      { ore: "debris", weight: 4.5, hits: 4, vein: false, yieldMin: 1, yieldMax: 1 },
      { ore: "debris", weight: 1.5, hits: 1, vein: true,  yieldMin: 1, yieldMax: 2 },
    ],
  },
];

export const MINE_BY_ID = Object.fromEntries(MINES.map((m) => [m.id, m]));

// ==================== UPGRADE TRACKS ====================

export const BACKPACK_UPGRADES = [
  { level: 0, name: "Starter Satchel",      capacity: 12, cost: 0,   desc: "Holds up to 12 ores per mining trip." },
  { level: 1, name: "Leather Miner Pack",   capacity: 20, cost: 110, desc: "Holds up to 20 ores per mining trip." },
  { level: 2, name: "Iron-Bound Pack",      capacity: 30, cost: 260, desc: "Holds up to 30 ores per mining trip." },
  { level: 3, name: "Ender Shulker Pack",   capacity: 45, cost: 520, desc: "Holds up to 45 ores per mining trip!" },
];

export const WORKSHOP_UPGRADES = [
  { level: 0, name: "Apprentice Anvil",      maxForge: 2, cost: 0,   desc: "Forge up to 2 gear per shift." },
  { level: 1, name: "Master Smithy",         maxForge: 4, cost: 140, desc: "Forge up to 4 gear per shift (Full song flow)." },
  { level: 2, name: "Overclocked Hearth",    maxForge: 6, cost: 340, desc: "Forge up to 6 gear per shift (Double-Time 2×)." },
  { level: 3, name: "Kovalskia Grand Forge", maxForge: 8, cost: 640, desc: "Double Quota! Forge up to 8 gear per shift!" },
];

// ==================== CLIENT ORDERS (INCLUDING ENCHANTED & VIP REPUTATION ORDERS!) ====================

const CLIENTS = [
  "Pemaloe Guard",
  "Village Miner",
  "Galon-chan Fan",
  "HoloID Adventurer",
  "Nether Strider",
  "Deepslate Scout",
  "Midnight Grinder",
  "Guild Captain",
  "Blacksmith Fan",
];

function pickWeighted(items) {
  const total = items.reduce((acc, it) => acc + it.weight, 0);
  let r = Math.random() * total;
  for (const it of items) {
    r -= it.weight;
    if (r <= 0) return it;
  }
  return items[items.length - 1];
}

let _orderSeq = 1;

export function createOrder(dayNumber, forceMaterial = null, reputation = 0) {
  let matId = forceMaterial;
  const highRep = reputation >= 35;
  if (!matId) {
    const matWeights =
      dayNumber <= 1
        ? [
            { id: "iron", weight: 52 },
            { id: "gold", weight: 30 },
            { id: "diamond", weight: 18 },
          ]
        : dayNumber === 2
        ? [
            { id: "iron", weight: 38 },
            { id: "gold", weight: 26 },
            { id: "diamond", weight: 24 },
            { id: "netherite", weight: 12 },
          ]
        : [
            { id: "iron", weight: highRep ? 22 : 28 },
            { id: "gold", weight: 24 },
            { id: "diamond", weight: highRep ? 30 : 28 },
            { id: "netherite", weight: highRep ? 24 : 20 },
          ];
    matId = pickWeighted(matWeights).id;
  }

  const shapeWeights = [
    { id: "sword", weight: 28 },
    { id: "pickaxe", weight: 26 },
    { id: "axe", weight: 20 },
    { id: "shovel", weight: 13 },
    { id: "hoe", weight: 13 },
  ];
  const shapeId = pickWeighted(shapeWeights).id;
  const meta = getGearMeta(matId, shapeId);
  const client = CLIENTS[Math.floor(Math.random() * CLIENTS.length)];
  const bonusVariance = (Math.floor(Math.random() * 4) - 1) * 5;

  let requiredEnchant = null;
  let enchantBonusMult = 1.0;
  const enchProb = dayNumber >= 3 ? (highRep ? 0.36 : 0.26) : 0;
  if (enchProb > 0 && Math.random() < enchProb) {
    const compat = Object.values(ENCHANTMENTS).filter((e) => e.id !== "mending" && e.shapes.includes(shapeId));
    if (compat.length > 0 && Math.random() < 0.55) {
      const picked = compat[Math.floor(Math.random() * compat.length)];
      requiredEnchant = { id: picked.id, label: `Enchanted (${picked.name})` };
      enchantBonusMult = 1.9;
    } else {
      requiredEnchant = { id: "any", label: "Any Enchantment" };
      enchantBonusMult = 1.65;
    }
  }

  return {
    id: `ord_${dayNumber}_${Date.now().toString(36)}_${_orderSeq++}`,
    material: matId,
    shape: shapeId,
    requiredEnchant,
    client,
    reward: Math.max(30, Math.round(((meta.baseReward + bonusVariance) * enchantBonusMult) / 5) * 5),
    daysLeft: ORDER_EXPIRY_DAYS,
    createdDay: dayNumber,
  };
}

export function doesGearMatchOrder(gearItem, order) {
  if (!gearItem || !order) return false;
  if (gearItem.quality === "broken") return false;
  if (gearItem.material !== order.material || gearItem.shape !== order.shape) return false;
  if (!order.requiredEnchant) return true;
  const ench = gearItem.enchantments || [];
  if (order.requiredEnchant.id === "any") return ench.length > 0;
  return ench.some((e) => e.id === order.requiredEnchant.id);
}

export function generateDailyOrders(dayNumber, existingCount = 0, reputation = 0) {
  const freeSlots = Math.max(0, MAX_ORDERS - existingCount);
  if (freeSlots <= 0) return [];
  const count = Math.min(freeSlots, 2 + Math.floor(Math.random() * 3));
  const list = [];
  for (let i = 0; i < count; i++) {
    const forceMat = dayNumber === 1 && existingCount === 0 && i === 0 ? "iron" : null;
    list.push(createOrder(dayNumber, forceMat, reputation));
  }
  return list;
}

export function getDayPhaseMeta(slotsUsed) {
  if (slotsUsed <= 0) return { label: "MORNING", isDay: true, icon: "☀", tired: false, tint: "day" };
  if (slotsUsed === 1) return { label: "AFTERNOON", isDay: true, icon: "☀", tired: false, tint: "afternoon" };
  if (slotsUsed === 2) return { label: "NIGHT", isDay: false, icon: "☾", tired: false, tint: "night" };
  return { label: "BEDTIME (SLEEP!)", isDay: false, icon: "🛏", tired: true, tint: "sleep" };
}

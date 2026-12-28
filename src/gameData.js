/**
 * Core Game Data, Minecraft-Accurate Gear Recipes (with Coal Fuel!),
 * Market Buy/Sell Economy, Pickaxe Harvest Tiers & Durability,
 * 3 MC Mines (w/ Lapis Lazuli), Minecraft XP & 3-Slot Enchanting Table,
 * Backyard Farm Crops & Cookable Food Buffs, and Daily Orders!
 */

export const MAX_ORDERS = 8;
export const MAX_DECLINES_PER_DAY = 2;
export const ORDER_EXPIRY_DAYS = 3;
export const ACTIONS_PER_DAY = 3; // 3/4 active (Mining / Forging) + 1/4 mandatory Sleep!
export const BOOKSHELF_MAX = 15;
export const BOOKSHELF_COST = 35;

export const MATERIALS = [
  { id: "iron",      idx: 0, name: "Iron",      accent: "#c4d8ee", tier: 0, coinMult: 1.0,  coalCost: 1, forgeXp: 3 },
  { id: "gold",      idx: 1, name: "Gold",      accent: "#ffe074", tier: 1, coinMult: 1.55, coalCost: 1, forgeXp: 4 },
  { id: "diamond",   idx: 2, name: "Diamond",   accent: "#68eef8", tier: 2, coinMult: 3.1,  coalCost: 2, forgeXp: 6 },
  { id: "netherite", idx: 3, name: "Netherite", accent: "#d8a8ff", tier: 3, coinMult: 6.4,  coalCost: 2, forgeXp: 10 },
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
 * Tool Durability & MC Harvest Tier Table (includes free emergency Wooden fallback!).
 * Harvest Levels:
 *   0 = Stone, Coal, Iron (Wood fallback!)
 *   1 = Stone, Coal, Iron, Gold, Lapis, Quartz (Gold Pickaxe — fragile, +15% luck!)
 *   2 = Up to Diamond (Iron Pickaxe!)
 *   3 = ALL incl. Ancient Debris (Diamond & Netherite Pickaxes!)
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
    baseReward: Math.max(25, Math.round((shp.baseCoins * mat.coinMult) / 5) * 5),
  };
}

let _uidSeq = 1;
export function createGearItem(materialId, shapeId, enchantments = []) {
  const stats = TOOL_STATS[materialId] || TOOL_STATS.iron;
  return {
    uid: `g_${Date.now().toString(36)}_${_uidSeq++}`,
    material: materialId,
    shape: shapeId,
    durability: stats.maxDurability,
    maxDurability: stats.maxDurability,
    enchantments: enchantments.map((e) => ({ id: e.id, level: e.level })),
  };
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
  if (!item || item.material === "wood") return 0;
  const meta = getGearMeta(item.material, item.shape);
  let mult = 0.72; // Sell base is below order payout & well below market buy!
  for (const e of item.enchantments || []) {
    const def = ENCHANTMENTS[e.id];
    if (def) mult += def.valueBonusPerLv * e.level * 0.75;
  }
  const durRatio = item.maxDurability > 0 ? Math.max(0.35, item.durability / item.maxDurability) : 1;
  return Math.max(15, Math.round((meta.baseReward * mult * durRatio) / 5) * 5);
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
  // Mending auto-repair on equipped tools!
  const repair = Math.max(1, Math.floor(pts / 4));
  if (state.equipped) {
    for (const slot of ["pickaxe", "hoe", "shovel"]) {
      const tool = state.equipped[slot];
      if (tool && getEnchantLevel(tool, "mending") > 0 && tool.durability < tool.maxDurability) {
        tool.durability = Math.min(tool.maxDurability, tool.durability + repair * 2);
      }
    }
  }
  return { gainedXp: pts, levelsUp };
}

function seededRand(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Classic Minecraft 3-Slot Enchanting Table Offers!
 * Seeded deterministically by `(enchantSeed, shapeId, bookshelves)` so previews stay stable
 * until Kaela performs an enchantment (which increments `enchantSeed`, just like MC!).
 */
export function getEnchantTableOffers(enchantSeed, shapeId, bookshelves = 0) {
  const shelves = Math.max(0, Math.min(BOOKSHELF_MAX, bookshelves));
  const pool = Object.values(ENCHANTMENTS).filter((e) => e.id !== "mending" && e.shapes.includes(shapeId));
  if (pool.length === 0) return [];

  const shapeHash = shapeId.split("").reduce((a, ch) => a + ch.charCodeAt(0) * 31, 0);
  const rand = seededRand((enchantSeed * 7919 + shapeHash + shelves * 131) >>> 0);

  const slotConfigs = [
    {
      slot: 0,
      lapisCost: 1,
      levelCost: 1,
      minLevel: Math.max(1, Math.round(1 + shelves * 0.45)),
      maxTier: shelves >= 10 ? 2 : 1,
      secondChance: 0.08,
    },
    {
      slot: 1,
      lapisCost: 2,
      levelCost: 2,
      minLevel: Math.max(4, Math.round(4 + shelves * 0.95)),
      maxTier: shelves >= 6 ? 2 : 1,
      secondChance: 0.22 + shelves * 0.015,
    },
    {
      slot: 2,
      lapisCost: 3,
      levelCost: 3,
      minLevel: Math.max(7, Math.round(7 + shelves * 1.53)), // 15 shelves -> Level 30!
      maxTier: shelves >= 11 ? 3 : shelves >= 4 ? 2 : 1,
      secondChance: 0.35 + shelves * 0.025,
    },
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
    return {
      ...cfg,
      clue: `${primaryDef.name} ${romanNum(primaryLv)} ...?`,
      result,
    };
  });
}

export function applyEnchantToItem(item, ench) {
  if (!item) return false;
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

/**
 * Minecraft-Accurate Forging Recipes + Essential Coal Fuel:
 *   - Iron / Gold: exact MC ore count + 1 Coal
 *   - Diamond: exact MC ore count + 2 Coal
 *   - Netherite: (1 stocked Diamond Gear OR raw Diamonds) + 4 Gold + 4 Ancient Debris + 2 Coal!
 *     (Upgrading a stocked Diamond Gear preserves its Enchantments, just like MC!)
 */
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

  // Prefer upgrading a stocked Diamond gear item for Netherite (preserves its enchantments!)
  if (rec.upgradeBaseShape && Array.isArray(gearItems)) {
    const baseItem = gearItems.find((g) => g.material === "diamond" && g.shape === rec.upgradeBaseShape);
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
    buffLabel: "+25% Order Coin Payout on Next Forge",
  },
};
export const FOOD_LIST = ["bread", "baked_potato", "golden_carrot", "pumpkin_pie"];

export function createStarterFarmPlots() {
  return [
    { id: 0, state: "dirt",   crop: null, stage: 0, watered: false },
    { id: 1, state: "dirt",   crop: null, stage: 0, watered: false },
    { id: 2, state: "dirt",   crop: null, stage: 0, watered: false },
    { id: 3, state: "weeds",  crop: null, stage: 0, watered: false },
    { id: 4, state: "weeds",  crop: null, stage: 0, watered: false },
    { id: 5, state: "weeds",  crop: null, stage: 0, watered: false },
  ];
}

// ==================== 3 MINECRAFT MINES (WITH LAPIS LAZULI!) ====================

export const MINES = [
  {
    id: "mineshaft",
    name: "Overworld Mineshaft",
    shortName: "Mineshaft",
    depthLabel: "Y = 16 .. 48",
    subtitle: "Coal fuel, Iron, Gold, rare Lapis & slim Diamond chance!",
    accent: "#c4d8ee",
    bgColor: "#202330",
    stoneTile: 0,
    wallTile: 1,
    floorAccentTile: 23,
    hasBeams: true,
    darknessLevel: 0.78,
    oreTiles: { coal: 2, iron: 3, gold: 4, lapis: 28, diamond: 24 },
    usefulFor: ["iron", "gold", "diamond"],
    dropsLabel: "Coal • Iron • Gold • Rare Lapis & Diamond",
    weights: [
      { ore: null,      weight: 33, hits: 2, vein: false, yieldMin: 0, yieldMax: 0 },
      { ore: "coal",    weight: 24, hits: 2, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "iron",    weight: 26, hits: 3, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "gold",    weight: 9,  hits: 3, vein: false, yieldMin: 1, yieldMax: 1 },
      { ore: "lapis",   weight: 5,  hits: 3, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "diamond", weight: 3,  hits: 1, vein: true,  yieldMin: 1, yieldMax: 1 },
    ],
  },
  {
    id: "deepslate",
    name: "Deepslate Caverns",
    shortName: "Deepslate",
    depthLabel: "Y = -58",
    subtitle: "Tough deep slate rich in Iron, Gold, Lapis Lazuli & Diamond Veins!",
    accent: "#68eef8",
    bgColor: "#141828",
    stoneTile: 15,
    wallTile: 16,
    floorAccentTile: 15,
    hasBeams: false,
    darknessLevel: 0.90,
    oreTiles: { iron: 25, gold: 17, lapis: 29, diamond: 18, diamond_vein: 19 },
    usefulFor: ["diamond", "gold", "iron"],
    dropsLabel: "Iron • Gold • Lapis Lazuli • Diamond Veins",
    weights: [
      { ore: null,      weight: 40, hits: 3, vein: false, yieldMin: 0, yieldMax: 0 },
      { ore: "iron",    weight: 19, hits: 3, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "gold",    weight: 14, hits: 3, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "lapis",   weight: 11, hits: 3, vein: false, yieldMin: 2, yieldMax: 3 },
      { ore: "diamond", weight: 11, hits: 4, vein: false, yieldMin: 1, yieldMax: 1 },
      { ore: "diamond", weight: 5,  hits: 1, vein: true,  yieldMin: 2, yieldMax: 2 },
    ],
  },
  {
    id: "nether",
    name: "The Nether",
    shortName: "The Nether",
    depthLabel: "Y = 15 (Lava Sea)",
    subtitle: "High-XP Quartz, Nether Gold & Ancient Debris (Diamond Pickaxe required for Debris!)",
    accent: "#ff7466",
    bgColor: "#261218",
    stoneTile: 5,
    wallTile: 6,
    floorAccentTile: 22,
    hasBeams: false,
    darknessLevel: 0.72,
    oreTiles: { quartz: 7, gold: 26, gold_vein: 9, debris: 14 },
    usefulFor: ["netherite", "gold"],
    dropsLabel: "High-XP Quartz • Nether Gold • Ancient Debris",
    weights: [
      { ore: null,     weight: 44, hits: 2, vein: false, yieldMin: 0, yieldMax: 0 },
      { ore: "quartz", weight: 22, hits: 2, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "gold",   weight: 22, hits: 3, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "debris", weight: 8,  hits: 4, vein: false, yieldMin: 1, yieldMax: 1 },
      { ore: "debris", weight: 4,  hits: 1, vein: true,  yieldMin: 2, yieldMax: 2 },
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

// ==================== CLIENT ORDERS (INCLUDING ENCHANTED REQUESTS!) ====================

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

export function createOrder(dayNumber, forceMaterial = null) {
  let matId = forceMaterial;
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
            { id: "iron", weight: 28 },
            { id: "gold", weight: 24 },
            { id: "diamond", weight: 28 },
            { id: "netherite", weight: 20 },
          ];
    matId = pickWeighted(matWeights).id;
  }

  const shapeWeights = [
    { id: "sword", weight: 30 },
    { id: "pickaxe", weight: 26 },
    { id: "axe", weight: 20 },
    { id: "shovel", weight: 12 },
    { id: "hoe", weight: 12 },
  ];
  const shapeId = pickWeighted(shapeWeights).id;
  const meta = getGearMeta(matId, shapeId);
  const client = CLIENTS[Math.floor(Math.random() * CLIENTS.length)];
  const bonusVariance = (Math.floor(Math.random() * 4) - 1) * 5;

  // From Day 3+, ~28% chance client requests an ENCHANTED piece for huge bonus Coins!
  let requiredEnchant = null;
  let enchantBonusMult = 1.0;
  if (dayNumber >= 3 && Math.random() < 0.28) {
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
  if (gearItem.material !== order.material || gearItem.shape !== order.shape) return false;
  if (!order.requiredEnchant) return true;
  const ench = gearItem.enchantments || [];
  if (order.requiredEnchant.id === "any") return ench.length > 0;
  return ench.some((e) => e.id === order.requiredEnchant.id);
}

export function generateDailyOrders(dayNumber, existingCount = 0) {
  const freeSlots = Math.max(0, MAX_ORDERS - existingCount);
  if (freeSlots <= 0) return [];
  const count = Math.min(freeSlots, 2 + Math.floor(Math.random() * 3));
  const list = [];
  for (let i = 0; i < count; i++) {
    const forceMat = dayNumber === 1 && existingCount === 0 && i === 0 ? "iron" : null;
    list.push(createOrder(dayNumber, forceMat));
  }
  return list;
}

export function getDayPhaseMeta(slotsUsed) {
  if (slotsUsed <= 0) return { label: "MORNING", isDay: true, icon: "☀", tired: false, tint: "day" };
  if (slotsUsed === 1) return { label: "AFTERNOON", isDay: true, icon: "☀", tired: false, tint: "afternoon" };
  if (slotsUsed === 2) return { label: "NIGHT", isDay: false, icon: "☾", tired: false, tint: "night" };
  return { label: "BEDTIME (SLEEP!)", isDay: false, icon: "🛏", tired: true, tint: "sleep" };
}

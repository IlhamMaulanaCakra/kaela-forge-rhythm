/**
 * Core Game Data, Minecraft-Accurate Gear Recipes, 3 Mine RNG Tables,
 * Daily Order Board Rules & Upgrade Tracks for Kaela's Forge!
 */

export const MAX_ORDERS = 8;
export const MAX_DECLINES_PER_DAY = 2;
export const ORDER_EXPIRY_DAYS = 3;
export const ACTIONS_PER_DAY = 3; // 3/4 active (Mining / Forging) + 1/4 mandatory Sleep!

export const MATERIALS = [
  { id: "iron",      idx: 0, name: "Iron",      accent: "#c4d8ee", tier: 0, coinMult: 1.0 },
  { id: "gold",      idx: 1, name: "Gold",      accent: "#ffe074", tier: 1, coinMult: 1.55 },
  { id: "diamond",   idx: 2, name: "Diamond",   accent: "#68eef8", tier: 2, coinMult: 3.1 },
  { id: "netherite", idx: 3, name: "Netherite", accent: "#d8a8ff", tier: 3, coinMult: 6.4 },
];

export const GEAR_SHAPES = [
  { id: "sword",   idx: 0, name: "Sword",   oreCount: 2, baseCoins: 46 },
  { id: "pickaxe", idx: 1, name: "Pickaxe", oreCount: 3, baseCoins: 62 },
  { id: "axe",     idx: 2, name: "Axe",     oreCount: 3, baseCoins: 62 },
  { id: "shovel",  idx: 3, name: "Shovel",  oreCount: 1, baseCoins: 34 },
  { id: "hoe",     idx: 4, name: "Hoe",     oreCount: 2, baseCoins: 44 },
];

export const MATERIAL_BY_ID = Object.fromEntries(MATERIALS.map((m) => [m.id, m]));
export const SHAPE_BY_ID = Object.fromEntries(GEAR_SHAPES.map((s) => [s.id, s]));

/**
 * All 6 Collectible Minecraft Ores (indices match assets/sprites_v3/mine_ores.png!).
 * Higher `priority` means when Backpack is full, rarer ores automatically replace cheaper ones.
 */
export const ORES = {
  coal:    { id: "coal",    name: "Coal",           short: "Coal",    iconIdx: 0,  color: "#9aa0b8", sellCoins: 5,  priority: 1 },
  quartz:  { id: "quartz",  name: "Nether Quartz",  short: "Quartz",  iconIdx: 3,  color: "#f2ecf8", sellCoins: 10, priority: 2 },
  iron:    { id: "iron",    name: "Iron Ore",       short: "Iron",    iconIdx: 1,  color: "#e6b898", sellCoins: 10, priority: 3 },
  gold:    { id: "gold",    name: "Gold Ore",       short: "Gold",    iconIdx: 9,  color: "#ffe074", sellCoins: 18, priority: 4 },
  diamond: { id: "diamond", name: "Diamond",        short: "Diamond", iconIdx: 10, color: "#68eef8", sellCoins: 42, priority: 5 },
  debris:  { id: "debris",  name: "Ancient Debris", short: "Debris",  iconIdx: 8,  color: "#d49a80", sellCoins: 65, priority: 6 },
};

export const ORE_LIST = ["iron", "gold", "diamond", "debris", "coal", "quartz"];

export function createEmptyInventory() {
  return { coal: 0, iron: 0, gold: 0, diamond: 0, quartz: 0, debris: 0 };
}

export function gearKey(materialId, shapeId) {
  return `${materialId}_${shapeId}`;
}

export function getGearMeta(materialId, shapeId) {
  const mat = MATERIAL_BY_ID[materialId] || MATERIALS[0];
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
    baseReward: Math.round((shp.baseCoins * mat.coinMult) / 5) * 5,
  };
}

/**
 * Minecraft-Accurate Forging Recipes:
 *   - Iron / Gold / Diamond: exact MC ore count (Shovel=1, Sword/Hoe=2, Pickaxe/Axe=3)
 *   - Netherite: MC-accurate upgrade! Uses EITHER:
 *       (a) 1 matching Diamond Gear from Workshop Stock + 4 Gold + 4 Ancient Debris (Smithing Upgrade!)
 *       (b) OR direct raw Diamonds (1-3) + 4 Gold + 4 Ancient Debris!
 */
export function getGearRecipe(materialId, shapeId) {
  const shp = SHAPE_BY_ID[shapeId] || GEAR_SHAPES[0];
  if (materialId === "netherite") {
    return {
      ores: { diamond: shp.oreCount, gold: 4, debris: 4 },
      upgradeBaseKey: gearKey("diamond", shp.id),
      upgradeOres: { gold: 4, debris: 4 },
      upgradeBaseName: `Diamond ${shp.name}`,
    };
  }
  return {
    ores: { [materialId]: shp.oreCount },
    upgradeBaseKey: null,
    upgradeOres: null,
    upgradeBaseName: null,
  };
}

export function checkCraftAffordability(inventory, craftedStock, materialId, shapeId) {
  const rec = getGearRecipe(materialId, shapeId);

  // Prefer upgrading an existing Diamond piece from stock for Netherite!
  if (rec.upgradeBaseKey && (craftedStock[rec.upgradeBaseKey] || 0) > 0) {
    let ok = true;
    for (const [ore, amt] of Object.entries(rec.upgradeOres)) {
      if ((inventory[ore] || 0) < amt) ok = false;
    }
    if (ok) {
      return {
        canCraft: true,
        usesStockBase: rec.upgradeBaseKey,
        oreCost: { ...rec.upgradeOres },
        costText: `1 ${rec.upgradeBaseName} + ${formatOreCost(rec.upgradeOres)}`,
      };
    }
  }

  let canDirect = true;
  for (const [ore, amt] of Object.entries(rec.ores)) {
    if ((inventory[ore] || 0) < amt) canDirect = false;
  }
  return {
    canCraft: canDirect,
    usesStockBase: null,
    oreCost: { ...rec.ores },
    costText: rec.upgradeBaseKey
      ? `${formatOreCost(rec.ores)} (or ${rec.upgradeBaseName} + 4 Gold + 4 Debris)`
      : formatOreCost(rec.ores),
  };
}

export function formatOreCost(oreCost) {
  return Object.entries(oreCost)
    .filter(([, amt]) => amt > 0)
    .map(([ore, amt]) => `${amt} ${ORES[ore]?.short || ore}`)
    .join(" + ");
}

export function applyCraftCost(inventory, craftedStock, materialId, shapeId) {
  const check = checkCraftAffordability(inventory, craftedStock, materialId, shapeId);
  if (!check.canCraft) return null;
  if (check.usesStockBase) {
    craftedStock[check.usesStockBase] = Math.max(0, (craftedStock[check.usesStockBase] || 0) - 1);
  }
  for (const [ore, amt] of Object.entries(check.oreCost)) {
    inventory[ore] = Math.max(0, (inventory[ore] || 0) - amt);
  }
  return check;
}

export function refundCraftCost(inventory, craftedStock, paidCheck) {
  if (!paidCheck) return;
  if (paidCheck.usesStockBase) {
    craftedStock[paidCheck.usesStockBase] = (craftedStock[paidCheck.usesStockBase] || 0) + 1;
  }
  for (const [ore, amt] of Object.entries(paidCheck.oreCost)) {
    inventory[ore] = (inventory[ore] || 0) + amt;
  }
}

/**
 * 3 Distinct Minecraft Mines (Choose ONE per Mining Session!).
 * Strict MC-inspired weighted RNG tables — no fake pity guarantee!
 */
export const MINES = [
  {
    id: "mineshaft",
    name: "Overworld Mineshaft",
    shortName: "Mineshaft",
    depthLabel: "Y = 16 .. 48",
    subtitle: "Wooden shafts rich in Coal, Iron & Gold — slim chance of shallow Diamond!",
    accent: "#c4d8ee",
    bgColor: "#202330",
    stoneTile: 0,
    wallTile: 1,
    floorAccentTile: 23,
    hasBeams: true,
    darknessLevel: 0.78,
    oreTiles: { coal: 2, iron: 3, gold: 4, diamond: 24 },
    usefulFor: ["iron", "gold", "diamond"],
    dropsLabel: "Coal • Iron • Gold • Rare Diamond",
    weights: [
      { ore: null,      weight: 36, hits: 2, vein: false, yieldMin: 0, yieldMax: 0 },
      { ore: "coal",    weight: 24, hits: 2, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "iron",    weight: 28, hits: 3, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "gold",    weight: 9,  hits: 3, vein: false, yieldMin: 1, yieldMax: 1 },
      { ore: "diamond", weight: 3,  hits: 1, vein: true,  yieldMin: 1, yieldMax: 1 },
    ],
  },
  {
    id: "deepslate",
    name: "Deepslate Caverns",
    shortName: "Deepslate",
    depthLabel: "Y = -58",
    subtitle: "Deep tough slate rich in Iron, Gold & sparkling Diamond Veins!",
    accent: "#68eef8",
    bgColor: "#141828",
    stoneTile: 15,
    wallTile: 16,
    floorAccentTile: 15,
    hasBeams: false,
    darknessLevel: 0.90,
    oreTiles: { iron: 25, gold: 17, diamond: 18, diamond_vein: 19 },
    usefulFor: ["diamond", "gold", "iron"],
    dropsLabel: "Iron • Gold • Deep Diamond Veins",
    weights: [
      { ore: null,      weight: 46, hits: 3, vein: false, yieldMin: 0, yieldMax: 0 },
      { ore: "iron",    weight: 22, hits: 3, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "gold",    weight: 16, hits: 3, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "diamond", weight: 11, hits: 4, vein: false, yieldMin: 1, yieldMax: 1 },
      { ore: "diamond", weight: 5,  hits: 1, vein: true,  yieldMin: 2, yieldMax: 2 },
    ],
  },
  {
    id: "nether",
    name: "The Nether",
    shortName: "The Nether",
    depthLabel: "Y = 15 (Lava Sea)",
    subtitle: "Scorching Netherrack tunnel with Quartz, Nether Gold & Ancient Debris!",
    accent: "#ff7466",
    bgColor: "#261218",
    stoneTile: 5,
    wallTile: 6,
    floorAccentTile: 22,
    hasBeams: false,
    darknessLevel: 0.72,
    oreTiles: { quartz: 7, gold: 26, gold_vein: 9, debris: 14 },
    usefulFor: ["netherite", "gold"],
    dropsLabel: "Quartz • Nether Gold • Ancient Debris",
    weights: [
      { ore: null,     weight: 46, hits: 2, vein: false, yieldMin: 0, yieldMax: 0 },
      { ore: "quartz", weight: 20, hits: 2, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "gold",   weight: 22, hits: 3, vein: false, yieldMin: 1, yieldMax: 2 },
      { ore: "debris", weight: 8,  hits: 4, vein: false, yieldMin: 1, yieldMax: 1 },
      { ore: "debris", weight: 4,  hits: 1, vein: true,  yieldMin: 2, yieldMax: 2 },
    ],
  },
];

export const MINE_BY_ID = Object.fromEntries(MINES.map((m) => [m.id, m]));

/**
 * Coin Upgrade Tracks:
 *   1. Mining Backpack — max ores carried home per Mining expedition
 *   2. Workshop Forge  — max gear forged in a single Forging shift (5-8 unlocks 2x Rush Beat Density!)
 */
export const BACKPACK_UPGRADES = [
  { level: 0, name: "Starter Satchel",      capacity: 12, cost: 0,   desc: "Holds up to 12 ores per mining trip." },
  { level: 1, name: "Leather Miner Pack",   capacity: 20, cost: 110, desc: "Holds up to 20 ores per mining trip." },
  { level: 2, name: "Iron-Bound Pack",      capacity: 30, cost: 260, desc: "Holds up to 30 ores per mining trip." },
  { level: 3, name: "Ender Shulker Pack",   capacity: 45, cost: 520, desc: "Holds up to 45 ores per mining trip!" },
];

export const WORKSHOP_UPGRADES = [
  { level: 0, name: "Apprentice Anvil",     maxForge: 2, cost: 0,   rush: false, desc: "Forge up to 2 gear per shift (Normal flow)." },
  { level: 1, name: "Master Smithy",        maxForge: 4, cost: 140, rush: false, desc: "Forge up to 4 gear per shift (Full song flow!)." },
  { level: 2, name: "Overclocked Hearth",   maxForge: 6, cost: 340, rush: true,  desc: "Forge up to 6 gear per shift — unlocks 2× Beat Rush!" },
  { level: 3, name: "Kovalskia Grand Forge",maxForge: 8, cost: 640, rush: true,  desc: "Double Quota! Forge up to 8 gear in one 2× Beat Rush!" },
];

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
    // Progression-aware MC RNG: Day 1 emphasizes Iron/Gold + slight Diamond; Day 2+ unlocks Netherite too!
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
  const bonusVariance = (Math.floor(Math.random() * 4) - 1) * 5; // -5..+10c flavor variance

  return {
    id: `ord_${dayNumber}_${Date.now().toString(36)}_${_orderSeq++}`,
    material: matId,
    shape: shapeId,
    client,
    reward: Math.max(25, meta.baseReward + bonusVariance),
    daysLeft: ORDER_EXPIRY_DAYS,
    createdDay: dayNumber,
  };
}

/**
 * Generates 2-4 RNG daily orders up to MAX_ORDERS (8).
 * Day 1 always starts with at least 1 Iron order so the player can forge immediately on Day 1!
 */
export function generateDailyOrders(dayNumber, existingCount = 0) {
  const freeSlots = Math.max(0, MAX_ORDERS - existingCount);
  if (freeSlots <= 0) return [];
  const count = Math.min(freeSlots, 2 + Math.floor(Math.random() * 3)); // 2, 3, or 4 orders!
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

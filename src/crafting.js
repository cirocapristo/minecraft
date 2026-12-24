import { EXTRA_BLOCKS, EXTRA_RECIPES } from './extra-blocks.js';
import { COLOR_ITEMS, COLOR_RECIPES } from './color-blocks.js';
import { MATERIAL_ITEMS, MATERIAL_RECIPES } from './material-blocks.js';

export const ITEMS = {
  grass: { name: 'Césped', icon: '▧', color: '#6aaf4a', placeable: true },
  wood: { name: 'Tronco', icon: '🪵', color: '#9b7047', placeable: true },
  leaves: { name: 'Hojas', icon: '▧', color: '#4a8a48', placeable: true },
  stone: { name: 'Piedra', icon: '▨', color: '#929796', placeable: true },
  deepslate: { name: 'Pizarra profunda', icon: '▨', color: '#50565b', placeable: true },
  path: { name: 'Camino', icon: '▧', color: '#a59070', placeable: true },
  glass: { name: 'Vidrio', icon: '▣', color: '#b9e2ed', placeable: true },
  hay: { name: 'Heno', icon: '▤', color: '#d7ad49', placeable: true },
  coal_ore: { name: 'Mineral de carbón', icon: '▨', color: '#8b9290', placeable: true },
  iron_ore: { name: 'Mineral de hierro', icon: '▨', color: '#aa8d79', placeable: true },
  diamond_ore: { name: 'Mineral de diamante', icon: '▨', color: '#708f90', placeable: true },
  planks: { name: 'Tablones', icon: '▤', color: '#c5955e', placeable: true },
  sticks: { name: 'Palos', icon: '╱', color: '#b88954', placeable: true },
  dirt: { name: 'Tierra', icon: '▧', color: '#895c38', placeable: true },
  cobble: { name: 'Adoquín', icon: '▨', color: '#858a89', placeable: true },
  sand: { name: 'Arena', icon: '▧', color: '#ddca88', placeable: true },
  sandstone: { name: 'Arenisca', icon: '▨', color: '#d7c28a', placeable: true },
  red_sand: { name: 'Arena roja', icon: '▧', color: '#bd704a', placeable: true },
  red_sandstone: { name: 'Arenisca roja', icon: '▨', color: '#b96943', placeable: true },
  terracotta: { name: 'Terracota', icon: '▨', color: '#a3634e', placeable: true },
  cactus: { name: 'Cactus', icon: '▧', color: '#4b9a54', placeable: true },
  snow_block: { name: 'Nieve', icon: '▧', color: '#e9f2f0', placeable: true },
  ice: { name: 'Hielo', icon: '▧', color: '#a2d7e5', placeable: true },
  spruce_wood: { name: 'Tronco de abeto', icon: '▧', color: '#72543d', placeable: true },
  spruce_leaves: { name: 'Hojas de abeto', icon: '▧', color: '#3e765d', placeable: true },
  copper_ore: { name: 'Mineral de cobre', icon: '▨', color: '#a78c75', placeable: true },
  raw_copper: { name: 'Cobre bruto', icon: '◆', color: '#b87951' },
  copper: { name: 'Lingote de cobre', icon: '▰', color: '#d59a67' },
  chest: { name: 'Cofre', icon: '▣', color: '#a87843', placeable: true },
  coal: { name: 'Carbón', icon: '◆', color: '#343a3a' },
  raw_iron: { name: 'Hierro bruto', icon: '◆', color: '#c28a66' },
  iron: { name: 'Lingote de hierro', icon: '▰', color: '#d8cfc0' },
  bucket: { name: 'Cubo vacío', icon: '▣', color: '#b9c4c8' },
  water_bucket: { name: 'Cubo de agua', icon: '▣', color: '#4aabd5' },
  lava_bucket: { name: 'Cubo de lava', icon: '▣', color: '#ef873a' },
  diamond: { name: 'Diamante', icon: '◆', color: '#52e8e0' },
  crafting_table: { name: 'Mesa de trabajo', icon: '▦', color: '#a6784d', placeable: true },
  furnace: { name: 'Horno', icon: '▣', color: '#7e8482', placeable: true },
  torch: { name: 'Antorcha', icon: '✦', color: '#dfad56', placeable: true },
  rope: { name: 'Cuerda', icon: '╎', color: '#b99a68', placeable: true },
  ladder: { name: 'Escalera de mano', icon: '▥', color: '#a77945', placeable: true },
  wooden_door: { name: 'Puerta de madera', icon: '▣', color: '#a87545', placeable: true },
  oak_stairs: { name: 'Escaleras de madera', icon: '▟', color: '#c5955e', placeable: true },
  stone_stairs: { name: 'Escaleras de piedra', icon: '▟', color: '#929796', placeable: true },
  oak_slab: { name: 'Losa de madera', icon: '▂', color: '#c5955e', placeable: true },
  fence: { name: 'Cerca de madera', icon: '╫', color: '#a77945', placeable: true },
  bed: { name: 'Cama', icon: '▤', color: '#b54c55', placeable: true },
  seagrass: { name: 'Hierba marina', icon: '♧', color: '#4b9c73', placeable: true },
  kelp: { name: 'Alga', icon: '╎', color: '#568c55', placeable: true },
  coral: { name: 'Coral', icon: '✿', color: '#d17b90', placeable: true },
  poppy: { name: 'Amapola', icon: '✿', color: '#d8504b', placeable: true },
  dandelion: { name: 'Diente de león', icon: '✿', color: '#e6bf51', placeable: true },
  blue_orchid: { name: 'Orquídea azul', icon: '✿', color: '#639acb', placeable: true },
  red_mushroom: { name: 'Seta roja', icon: '♠', color: '#c84e4c', placeable: true },
  brown_mushroom: { name: 'Seta marrón', icon: '♠', color: '#9b7357', placeable: true },
  tall_grass: { name: 'Hierba alta', icon: '♧', color: '#6eaa55', placeable: true },
  cobweb: { name: 'Telaraña', icon: '✳', color: '#dce5e7', placeable: true },
  birch_leaves: { name: 'Hojas de abedul', icon: '▧', color: '#80aa59', placeable: true },
  willow_wood: { name: 'Tronco de sauce', icon: '🪵', color: '#76684e', placeable: true },
  willow_leaves: { name: 'Hojas de sauce', icon: '▧', color: '#58905b', placeable: true },
  bush: { name: 'Arbusto', icon: '♧', color: '#4e8c4d', placeable: true },
  berry_bush: { name: 'Arbusto de bayas', icon: '♧', color: '#6f984f', placeable: true },
  fern: { name: 'Helecho', icon: '♧', color: '#62a063', placeable: true },
  lavender: { name: 'Lavanda', icon: '✿', color: '#9679bd', placeable: true },
  dry_bush: { name: 'Arbusto seco', icon: '♧', color: '#a59162', placeable: true },
  lily_pad: { name: 'Nenúfar', icon: '♧', color: '#558b54', placeable: true },
  gravel: { name: 'Grava', icon: '▨', color: '#8d8b88', placeable: true },
  clay: { name: 'Arcilla', icon: '▨', color: '#9ba6ad', placeable: true },
  brick: { name: 'Ladrillo', icon: '▰', color: '#b76550' },
  stone_bricks: { name: 'Ladrillos de piedra', icon: '▨', color: '#929895', placeable: true },
  brick_block: { name: 'Bloque de ladrillos', icon: '▨', color: '#b76550', placeable: true },
  campfire: { name: 'Hoguera', icon: '♨', color: '#bd7643', placeable: true },
  lantern: { name: 'Farol', icon: '✦', color: '#e6b756', placeable: true },
  red_carpet: { name: 'Alfombra roja', icon: '▂', color: '#aa454b', placeable: true },
  mushroom_stew: { name: 'Sopa de setas', icon: '◕', color: '#aa8c62', food: 6 },
  apple: { name: 'Manzana', icon: '●', color: '#d84637', food: 4 },
  honey_bottle: { name: 'Frasco de miel', icon: '◕', color: '#e9a83c', food: 6 },
  raw_meat: { name: 'Carne cruda', icon: '◕', color: '#c76e66', food: 3 },
  cooked_meat: { name: 'Carne cocinada', icon: '◕', color: '#9d593a', food: 8 },
  bread: { name: 'Pan', icon: '▰', color: '#d7a65d', food: 6 },
  rotten_flesh: { name: 'Carne podrida', icon: '◕', color: '#6a8659', food: 2 },
  feather: { name: 'Pluma', icon: '❧', color: '#e7e5da' },
  egg: { name: 'Huevo', icon: '●', color: '#eee5c8' },
  wool: { name: 'Lana', icon: '▧', color: '#e8e6dc', placeable: true },
  leather: { name: 'Cuero', icon: '▰', color: '#a5724d' },
  bone: { name: 'Hueso', icon: '▰', color: '#e4dfca' },
  string: { name: 'Hilo', icon: '⌁', color: '#e6e5df' },
  mechanical_clamp: { name: 'Pinza mecánica', icon: '⊏', color: '#b8b9ae' },
  gunpowder: { name: 'Pólvora', icon: '◆', color: '#575a52' },
  ender_pearl: { name: 'Perla de ender', icon: '●', color: '#4bbd9c' },
  slime_ball: { name: 'Bola de slime', icon: '●', color: '#80c97b' },
  redstone: { name: 'Redstone', icon: '◆', color: '#bf3b3f' },
  nether_star: { name: 'Estrella del Nether', icon: '✦', color: '#d7e9e5' },
  wooden_pickaxe: { name: 'Pico de madera', icon: '⚒', color: '#b88954', tier: 1, speed: 2.4 },
  stone_pickaxe: { name: 'Pico de piedra', icon: '⚒', color: '#a2a7a5', tier: 2, speed: 3.8 },
  iron_pickaxe: { name: 'Pico de hierro', icon: '⚒', color: '#e0d7c8', tier: 3, speed: 5.4 },
  diamond_pickaxe: { name: 'Pico de diamante', icon: '⚒', color: '#6af3e7', tier: 4, speed: 7.2 },
  wooden_sword: { name: 'Espada de madera', icon: '⚔', color: '#b88954', weapon: true, damage: 5, cooldown: .38 },
  stone_sword: { name: 'Espada de piedra', icon: '⚔', color: '#a2a7a5', weapon: true, damage: 6, cooldown: .38 },
  iron_sword: { name: 'Espada de hierro', icon: '⚔', color: '#e0d7c8', weapon: true, damage: 8, cooldown: .38 },
  diamond_sword: { name: 'Espada de diamante', icon: '⚔', color: '#6af3e7', weapon: true, damage: 10, cooldown: .38 },
  wooden_axe: { name: 'Hacha de madera', icon: '🪓', color: '#b88954', weapon: true, damage: 6, cooldown: .65, woodSpeed: 2.2 },
  stone_axe: { name: 'Hacha de piedra', icon: '🪓', color: '#a2a7a5', weapon: true, damage: 7, cooldown: .65, woodSpeed: 3.2 },
  iron_axe: { name: 'Hacha de hierro', icon: '🪓', color: '#e0d7c8', weapon: true, damage: 9, cooldown: .65, woodSpeed: 4.5 },
  diamond_axe: { name: 'Hacha de diamante', icon: '🪓', color: '#6af3e7', weapon: true, damage: 11, cooldown: .65, woodSpeed: 6 },
  bow: { name: 'Arco', icon: '⌒', color: '#9a6944', weapon: true, ranged: true, damage: 6, cooldown: .6 },
  arrow: { name: 'Flecha', icon: '➶', color: '#d8d7cc', ammo: true },
  minecart: { name: 'Vagoneta', icon: '▣', color: '#aab1b0' },
};
Object.assign(ITEMS, Object.fromEntries(Object.entries(EXTRA_BLOCKS).map(([id, { name, icon, color }]) => [id, { name, icon, color, placeable: true }])));
for (const [id, item] of Object.entries(COLOR_ITEMS)) if (!ITEMS[id]) ITEMS[id] = item;
for (const [id, item] of Object.entries(MATERIAL_ITEMS)) if (!ITEMS[id]) ITEMS[id] = item;
ITEMS.melon_slice = { name: 'Rodaja de sandía', icon: '◕', color: '#d95f58', food: 3 };
ITEMS.pumpkin_pie = { name: 'Pastel de calabaza', icon: '◕', color: '#d59a51', food: 8 };

export const RECIPES = [
  { id: 'planks', output: 4, ingredients: { wood: 1 } },
  { id: 'planks', output: 4, ingredients: { spruce_wood: 1 } },
  { id: 'sandstone', output: 1, ingredients: { sand: 4 } },
  { id: 'red_sandstone', output: 1, ingredients: { red_sand: 4 } },
  { id: 'sticks', output: 4, ingredients: { planks: 2 } },
  { id: 'crafting_table', output: 1, ingredients: { planks: 4 } },
  { id: 'chest', output: 1, ingredients: { planks: 8 }, station: 'crafting_table' },
  { id: 'bucket', output: 1, ingredients: { iron: 3 }, station: 'crafting_table' },
  { id: 'wooden_pickaxe', output: 1, ingredients: { planks: 3, sticks: 2 }, station: 'crafting_table' },
  { id: 'stone_pickaxe', output: 1, ingredients: { cobble: 3, sticks: 2 }, station: 'crafting_table' },
  { id: 'furnace', output: 1, ingredients: { cobble: 8 }, station: 'crafting_table' },
  { id: 'mechanical_clamp', output: 1, ingredients: { iron: 2, sticks: 1 }, station: 'crafting_table' },
  { id: 'stone', output: 1, ingredients: { cobble: 1, coal: 1 }, station: 'furnace' },
  { id: 'glass', output: 1, ingredients: { sand: 1, coal: 1 }, station: 'furnace' },
  { id: 'iron', output: 1, ingredients: { raw_iron: 1, coal: 1 }, station: 'furnace' },
  { id: 'copper', output: 1, ingredients: { raw_copper: 1, coal: 1 }, station: 'furnace' },
  { id: 'iron_pickaxe', output: 1, ingredients: { iron: 3, sticks: 2 }, station: 'crafting_table' },
  { id: 'diamond_pickaxe', output: 1, ingredients: { diamond: 3, sticks: 2 }, station: 'crafting_table' },
  { id: 'wooden_sword', output: 1, ingredients: { planks: 2, sticks: 1 }, station: 'crafting_table' },
  { id: 'stone_sword', output: 1, ingredients: { cobble: 2, sticks: 1 }, station: 'crafting_table' },
  { id: 'iron_sword', output: 1, ingredients: { iron: 2, sticks: 1 }, station: 'crafting_table' },
  { id: 'diamond_sword', output: 1, ingredients: { diamond: 2, sticks: 1 }, station: 'crafting_table' },
  { id: 'wooden_axe', output: 1, ingredients: { planks: 3, sticks: 2 }, station: 'crafting_table' },
  { id: 'stone_axe', output: 1, ingredients: { cobble: 3, sticks: 2 }, station: 'crafting_table' },
  { id: 'iron_axe', output: 1, ingredients: { iron: 3, sticks: 2 }, station: 'crafting_table' },
  { id: 'diamond_axe', output: 1, ingredients: { diamond: 3, sticks: 2 }, station: 'crafting_table' },
  { id: 'bow', output: 1, ingredients: { sticks: 3, string: 3 }, station: 'crafting_table' },
  { id: 'arrow', output: 4, ingredients: { cobble: 1, sticks: 1, feather: 1 }, station: 'crafting_table' },
  { id: 'minecart', output: 1, ingredients: { iron: 5 }, station: 'crafting_table' },
  { id: 'torch', output: 4, ingredients: { coal: 1, sticks: 1 } },
  { id: 'rope', output: 3, ingredients: { string: 3 }, station: 'crafting_table' },
  { id: 'ladder', output: 3, ingredients: { sticks: 7 }, station: 'crafting_table' },
  { id: 'wooden_door', output: 3, ingredients: { planks: 6 }, station: 'crafting_table' },
  { id: 'oak_stairs', output: 4, ingredients: { planks: 6 }, station: 'crafting_table' },
  { id: 'stone_stairs', output: 4, ingredients: { cobble: 6 }, station: 'crafting_table' },
  { id: 'oak_slab', output: 6, ingredients: { planks: 3 }, station: 'crafting_table' },
  { id: 'fence', output: 3, ingredients: { planks: 4, sticks: 2 }, station: 'crafting_table' },
  { id: 'bed', output: 1, ingredients: { planks: 3, wool: 3 }, station: 'crafting_table' },
  { id: 'stone_bricks', output: 4, ingredients: { cobble: 4 }, station: 'crafting_table' },
  { id: 'brick', output: 1, ingredients: { clay: 1, coal: 1 }, station: 'furnace' },
  { id: 'brick_block', output: 1, ingredients: { brick: 4 }, station: 'crafting_table' },
  { id: 'campfire', output: 1, ingredients: { wood: 3, sticks: 3, coal: 1 }, station: 'crafting_table' },
  { id: 'lantern', output: 1, ingredients: { iron: 1, torch: 1 }, station: 'crafting_table' },
  { id: 'red_carpet', output: 3, ingredients: { wool: 2, poppy: 1 }, station: 'crafting_table' },
  { id: 'mushroom_stew', output: 1, ingredients: { red_mushroom: 1, brown_mushroom: 1, planks: 1 } },
  { id: 'bread', output: 3, ingredients: { hay: 1 }, station: 'crafting_table' },
  { id: 'cooked_meat', output: 1, ingredients: { raw_meat: 1, coal: 1 }, station: 'furnace' },
];
RECIPES.push(...EXTRA_RECIPES,
  { id: 'melon_slice', output: 6, ingredients: { melon: 1 } },
  { id: 'pumpkin_pie', output: 1, ingredients: { pumpkin: 1, egg: 1, hay: 1 }, station: 'crafting_table' },
);
RECIPES.push(...COLOR_RECIPES);
RECIPES.push(...MATERIAL_RECIPES);

export const HOTBAR = Array(9).fill(null);
export const PICKAXES = ['wooden_pickaxe', 'stone_pickaxe', 'iron_pickaxe', 'diamond_pickaxe'];

export function bestPickaxe(inventory) {
  return [...PICKAXES].reverse().find((id) => inventory[id] > 0) || null;
}

export function autoAssignHotbar(slots, inventory, id) {
  if (slots.includes(id)) return -1;
  const empty = slots.findIndex((slot) => !slot || (inventory[slot] || 0) <= 0);
  if (empty !== -1) slots[empty] = id;
  return empty;
}

export function canCraft(inventory, recipe, stations = new Set()) {
  return (!recipe.station || inventory[recipe.station] > 0 || stations.has(recipe.station)) &&
    Object.entries(recipe.ingredients).every(([id, amount]) => (inventory[id] || 0) >= amount);
}

export function craft(inventory, recipe, stations = new Set()) {
  if (!canCraft(inventory, recipe, stations)) return false;
  for (const [id, amount] of Object.entries(recipe.ingredients)) inventory[id] -= amount;
  inventory[recipe.id] = (inventory[recipe.id] || 0) + recipe.output;
  return true;
}

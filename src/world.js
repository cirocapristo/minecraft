import * as THREE from 'three';
import { createBackpack } from './backpack.js';
import { createVillagerModel } from './mobs.js';
import { EXTRA_BLOCKS, OPENABLE_BLOCKS } from './extra-blocks.js';
import { COLOR_BLOCKS, isGlassBlock } from './color-blocks.js';
import { MATERIAL_BLOCKS } from './material-blocks.js';
import { ITEMS } from './crafting.js';

const isStickyBlock = (type) => type === 'honey_block' || type === 'slime_block';
const isTranslucentBlock = (type) => isStickyBlock(type) || isGlassBlock(type);

export const CHUNK_SIZE = 16;
export const MIN_Y = -48;
export const MAX_Y = 64;
export const SEA_LEVEL = 15;
const MOUNTAINS = [
  { x: -96, z: 94, radius: 48, rise: 27 },
  { x: 95, z: -93, radius: 52, rise: 31 },
  { x: 94, z: 110, radius: 49, rise: 28 },
];
export const BIOME_NAMES = { plains: 'LLANURA', desert: 'DESIERTO', snow: 'TIERRAS NEVADAS', forest: 'BOSQUE', badlands: 'TIERRAS ROJIZAS', ocean: 'OCÉANO' };
export const BLOCKS = {
  grass: { name: 'Césped', color: '#69a84d', hardness: 0.55 },
  dirt: { name: 'Tierra', color: '#8b5b38', hardness: 0.45 },
  stone: { name: 'Piedra', color: '#96999a', hardness: 1.8, tier: 1, drop: 'cobble' },
  wood: { name: 'Tronco', color: '#956441', hardness: 1.05 },
  leaves: { name: 'Hojas', color: '#478b45', hardness: 0.25 },
  birch_leaves: { name: 'Hojas de abedul', color: '#80aa59', hardness: .25 },
  willow_wood: { name: 'Tronco de sauce', color: '#76684e', hardness: 1.05 },
  willow_leaves: { name: 'Hojas de sauce', color: '#58905b', hardness: .25 },
  sand: { name: 'Arena', color: '#dbca87', hardness: 0.4 },
  sandstone: { name: 'Arenisca', color: '#d7c28a', hardness: 1.2, tier: 1 },
  red_sand: { name: 'Arena roja', color: '#bd704a', hardness: 0.4 },
  red_sandstone: { name: 'Arenisca roja', color: '#b96943', hardness: 1.2, tier: 1 },
  terracotta: { name: 'Terracota', color: '#a3634e', hardness: 1.4, tier: 1 },
  cactus: { name: 'Cactus', color: '#4b9a54', hardness: 0.35 },
  snow_block: { name: 'Nieve', color: '#e9f2f0', hardness: 0.3 },
  ice: { name: 'Hielo', color: '#a2d7e5', hardness: 0.5 },
  spruce_wood: { name: 'Tronco de abeto', color: '#72543d', hardness: 1.1 },
  spruce_leaves: { name: 'Hojas de abeto', color: '#3e765d', hardness: 0.25 },
  copper_ore: { name: 'Mineral de cobre', color: '#a78c75', hardness: 2, tier: 1, drop: 'raw_copper' },
  chest: { name: 'Cofre', color: '#a87843', hardness: .9 },
  coal_ore: { name: 'Mineral de carbón', color: '#535657', hardness: 2, tier: 1, drop: 'coal' },
  iron_ore: { name: 'Mineral de hierro', color: '#c7906d', hardness: 2.3, tier: 2, drop: 'raw_iron' },
  diamond_ore: { name: 'Mineral de diamante', color: '#55d9d9', hardness: 2.8, tier: 3, drop: 'diamond' },
  planks: { name: 'Tablones', color: '#c69359', hardness: 0.7 },
  crafting_table: { name: 'Mesa de trabajo', color: '#a4744a', hardness: 0.9 },
  furnace: { name: 'Horno', color: '#777878', hardness: 1.7, tier: 1 },
  torch: { name: 'Antorcha', color: '#eabb52', hardness: 0.15 },
  cobble: { name: 'Adoquín', color: '#777d7d', hardness: 1.8, tier: 1 },
  deepslate: { name: 'Pizarra profunda', color: '#4e555b', hardness: 2.4, tier: 1 },
  bedrock: { name: 'Roca madre', color: '#282d31', hardness: Infinity, drop: null },
  path: { name: 'Camino', color: '#a28d6c', hardness: .5 },
  glass: { name: 'Vidrio', color: '#b5deef', hardness: .3 },
  wool: { name: 'Lana', color: '#e8e6dc', hardness: .3 },
  hay: { name: 'Heno', color: '#d5ab48', hardness: .6 },
  rope: { name: 'Cuerda', color: '#b99a68', hardness: .2 },
  ladder: { name: 'Escalera de mano', color: '#a77945', hardness: .3 },
  wooden_door: { name: 'Puerta de madera', color: '#a87545', hardness: .8 },
  wooden_door_top: { name: 'Puerta de madera', color: '#a87545', hardness: .8, drop: 'wooden_door' },
  wooden_door_open: { name: 'Puerta de madera', color: '#a87545', hardness: .8, drop: 'wooden_door' },
  wooden_door_top_open: { name: 'Puerta de madera', color: '#a87545', hardness: .8, drop: 'wooden_door' },
  oak_stairs: { name: 'Escaleras de madera', color: '#c5955e', hardness: .7 },
  stone_stairs: { name: 'Escaleras de piedra', color: '#929796', hardness: 1.8, tier: 1 },
  oak_slab: { name: 'Losa de madera', color: '#c5955e', hardness: .7 },
  fence: { name: 'Cerca de madera', color: '#a77945', hardness: .7 },
  bed: { name: 'Cama', color: '#b54c55', hardness: .5 },
  bed_head: { name: 'Cama', color: '#b54c55', hardness: .5, drop: 'bed' },
  water: { name: 'Agua', color: '#397fa8', hardness: Infinity, drop: null },
  lava: { name: 'Lava', color: '#ec7132', hardness: Infinity, drop: null },
  seagrass: { name: 'Hierba marina', color: '#4b9c73', hardness: .1 },
  kelp: { name: 'Alga', color: '#568c55', hardness: .15 },
  coral: { name: 'Coral', color: '#d17b90', hardness: .3 },
  poppy: { name: 'Amapola', color: '#d8504b', hardness: .1 },
  dandelion: { name: 'Diente de león', color: '#e6bf51', hardness: .1 },
  blue_orchid: { name: 'Orquídea azul', color: '#639acb', hardness: .1 },
  red_mushroom: { name: 'Seta roja', color: '#c84e4c', hardness: .1 },
  brown_mushroom: { name: 'Seta marrón', color: '#9b7357', hardness: .1 },
  tall_grass: { name: 'Hierba alta', color: '#6eaa55', hardness: .1 },
  bush: { name: 'Arbusto', color: '#4e8c4d', hardness: .15 },
  berry_bush: { name: 'Arbusto de bayas', color: '#6f984f', hardness: .15 },
  fern: { name: 'Helecho', color: '#62a063', hardness: .1 },
  lavender: { name: 'Lavanda', color: '#9679bd', hardness: .1 },
  dry_bush: { name: 'Arbusto seco', color: '#a59162', hardness: .1 },
  sticks: { name: 'Palos', color: '#b88954', hardness: .12 },
  cobweb: { name: 'Telaraña', color: '#dce5e7', hardness: .8, drop: 'string' },
  lily_pad: { name: 'Nenúfar', color: '#558b54', hardness: .1 },
  gravel: { name: 'Grava', color: '#8d8b88', hardness: .7 },
  clay: { name: 'Arcilla', color: '#9ba6ad', hardness: .7 },
  stone_bricks: { name: 'Ladrillos de piedra', color: '#929895', hardness: 1.8, tier: 1 },
  brick_block: { name: 'Ladrillos', color: '#b76550', hardness: 1.6, tier: 1 },
  campfire: { name: 'Hoguera', color: '#bd7643', hardness: .8 },
  lantern: { name: 'Farol', color: '#e6b756', hardness: .3 },
  red_carpet: { name: 'Alfombra roja', color: '#aa454b', hardness: .15 },
};
Object.assign(BLOCKS, Object.fromEntries(Object.entries(EXTRA_BLOCKS).map(([id, { name, color, hardness, tier }]) => [id, { name, color, hardness, ...(tier ? { tier } : {}) }])));
for (const [id, { name, color, hardness, tier }] of Object.entries(COLOR_BLOCKS)) if (!BLOCKS[id]) BLOCKS[id] = { name, color, hardness, ...(tier ? { tier } : {}) };
for (const [id, { name, color, hardness, tier, drop }] of Object.entries(MATERIAL_BLOCKS)) BLOCKS[id] = { name, color, hardness, ...(tier ? { tier } : {}), ...(drop ? { drop } : {}) };
for (const id of OPENABLE_BLOCKS) BLOCKS[`${id}_open`] = { ...BLOCKS[id], drop: id };
BLOCKS.sticky_piston_extended = { ...BLOCKS.sticky_piston, drop: 'sticky_piston' };
BLOCKS.piston_head = { name: 'Cabeza de pistón', color: '#9b8b70', hardness: 1.5, tier: 1, drop: null };
BLOCKS.redstone_lamp_on = { ...BLOCKS.redstone_lamp, color: '#f0c977', drop: 'redstone_lamp' };
BLOCKS.redstone_lever_on = { ...BLOCKS.redstone_lever, drop: 'redstone_lever' };
BLOCKS.redstone_repeater_on = { ...BLOCKS.redstone_repeater, color: '#d97468', drop: 'redstone_repeater' };
BLOCKS.redstone_comparator_on = { ...BLOCKS.redstone_comparator, color: '#d97468', drop: 'redstone_comparator' };
BLOCKS.redstone_button_on = { ...BLOCKS.redstone_button, color: '#d97468', drop: 'redstone_button' };
BLOCKS.stone_pressure_plate_on = { ...BLOCKS.stone_pressure_plate, color: '#c98277', drop: 'stone_pressure_plate' };
BLOCKS.rail_curve = { ...BLOCKS.rail, name: 'Raíl curvo', drop: 'rail' };

export const isClimbableBlock = (type) => type === 'rope' || type === 'ladder';
export const isPassableBlock = (type) => !type || isClimbableBlock(type) || type.endsWith('_carpet') || (type.endsWith('_open') && OPENABLE_BLOCKS.includes(type.slice(0, -5))) || ['water', 'lava', 'rail', 'rail_curve', 'seagrass', 'kelp', 'coral', 'poppy', 'dandelion', 'blue_orchid', 'red_mushroom', 'brown_mushroom', 'tall_grass', 'bush', 'berry_bush', 'fern', 'lavender', 'dry_bush', 'sticks', 'cobweb', 'lily_pad', 'seashell', 'sea_pebble', 'driftwood', 'shell_lantern', 'lantern', 'torch', 'redstone_wire', 'redstone_lever', 'redstone_lever_on', 'redstone_repeater', 'redstone_repeater_on', 'redstone_comparator', 'redstone_comparator_on', 'redstone_button', 'redstone_button_on', 'stone_pressure_plate', 'stone_pressure_plate_on', 'coat_rack', 'wooden_door_open', 'wooden_door_top_open'].includes(type);
const SHAPED_BLOCKS = new Set(['rope', 'ladder', 'wooden_door', 'wooden_door_top', 'wooden_door_open', 'wooden_door_top_open', 'oak_stairs', 'stone_stairs', 'oak_slab', 'fence', 'bed', 'bed_head', 'seagrass', 'kelp', 'coral', 'poppy', 'dandelion', 'blue_orchid', 'red_mushroom', 'brown_mushroom', 'tall_grass', 'bush', 'berry_bush', 'fern', 'lavender', 'dry_bush', 'sticks', 'cobweb', 'lily_pad', 'campfire', 'lantern', 'red_carpet', 'torch', 'piston_head', 'redstone_lever_on', 'redstone_repeater_on', 'redstone_comparator_on', 'redstone_button_on', 'stone_pressure_plate_on', 'rail_curve', ...Object.keys(EXTRA_BLOCKS).filter((id) => EXTRA_BLOCKS[id].shape), ...OPENABLE_BLOCKS.map((id) => `${id}_open`), ...Object.keys(COLOR_BLOCKS).filter((id) => COLOR_BLOCKS[id].shape), ...Object.keys(MATERIAL_BLOCKS).filter((id) => MATERIAL_BLOCKS[id].shape)]);
const isShapedBlock = (type) => SHAPED_BLOCKS.has(type);
const isDirectionalBlock = (type) => type?.startsWith('wooden_door') || type === 'oak_stairs' || type === 'stone_stairs' || type === 'rail_curve' || type?.startsWith('redstone_repeater') || type?.startsWith('redstone_comparator') || ['stairs', 'trapdoor', 'gate', 'driftwood', 'rack', 'wall', 'rail'].includes(EXTRA_BLOCKS[type?.replace(/_open$/, '')]?.shape) || ['sticky_piston', 'sticky_piston_extended', 'piston_head', 'dispenser'].includes(type) || type === 'bed' || type === 'bed_head';
export function facingFromDirection(x, z) {
  return Math.abs(x) > Math.abs(z) ? (x >= 0 ? 1 : 3) : (z >= 0 ? 0 : 2);
}
const FACING_STEPS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const REDSTONE_STEPS = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
const LIGHT_BLOCKS = new Set(['torch', 'lantern', 'campfire', 'sea_lantern', 'glowstone', 'shell_lantern', 'redstone_lamp_on', 'lava']);
const FALLING_BLOCKS = new Set(['sand', 'red_sand', 'gravel']);
const REPLACEABLE_PHYSICS = new Set(['tall_grass', 'poppy', 'dandelion', 'blue_orchid', 'red_mushroom', 'brown_mushroom', 'bush', 'berry_bush', 'fern', 'lavender', 'dry_bush', 'cobweb', 'seagrass', 'kelp']);
const MAX_FLOW_CELLS = 1024;

export function miningDrop(type, toolTier = 0) {
  const block = BLOCKS[type];
  if (!block || type === 'bedrock') return null;
  if (block.tier && toolTier < block.tier) return type;
  return block.drop === null ? null : block.drop || type;
}

const FACES = [
  { n: [1, 0, 0], corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], shade: 0.78 },
  { n: [-1, 0, 0], corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], shade: 0.72 },
  { n: [0, 1, 0], corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], shade: 1 },
  { n: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], shade: 0.55 },
  { n: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], shade: 0.88 },
  { n: [0, 0, -1], corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], shade: 0.83 },
];
const TRIANGLES = [0, 1, 2, 0, 2, 3];
const UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
function shapedBoxes(type) {
  if (type === 'rope') return [[.43, 0, .43, .57, 1, .57], [.38, .2, .38, .62, .3, .62], [.38, .7, .38, .62, .8, .62]];
  if (type === 'ladder') return [[.13, 0, .08, .23, 1, .18], [.77, 0, .08, .87, 1, .18], ...[.15, .37, .59, .81].map((y) => [.16, y, .06, .84, y + .09, .2])];
  if (type === 'wooden_door' || type === 'wooden_door_top') return [[0, 0, .43, 1, 1, .57], [.79, .38, .56, .9, .5, .63]];
  if (type === 'wooden_door_open' || type === 'wooden_door_top_open') return [[.03, 0, 0, .17, 1, 1], [.17, .38, .79, .24, .5, .9]];
  if (type === 'oak_slab') return [[0, 0, 0, 1, .5, 1]];
  if (type === 'oak_stairs' || type === 'stone_stairs') return [[0, 0, 0, 1, .5, 1], [0, .5, .5, 1, 1, 1]];
  if (type === 'fence') return [[.38, 0, .38, .62, 1, .62], [.02, .33, .44, .98, .45, .56], [.02, .7, .44, .98, .82, .56], [.44, .33, .02, .56, .45, .98], [.44, .7, .02, .56, .82, .98]];
  if (type === 'bed' || type === 'bed_head') return [[.06, 0, .06, .94, .18, .94], [.04, .18, .04, .96, .47, .96], ...(type === 'bed_head' ? [[.14, .47, .15, .86, .55, .47]] : [])];
  if (type === 'seagrass') return [[.41, 0, .19, .59, .72, .8], [.19, 0, .41, .8, .68, .59]];
  if (type === 'kelp') return [[.42, 0, .42, .58, 1, .58], [.17, .28, .42, .83, .43, .58], [.32, .67, .18, .68, .83, .82]];
  if (type === 'coral') return [[.37, 0, .37, .63, .64, .63], [.14, .22, .4, .86, .4, .6], [.4, .3, .14, .6, .48, .86]];
  if (['poppy', 'dandelion', 'blue_orchid', 'tall_grass'].includes(type)) return [[.45, 0, .45, .55, .72, .55], [.25, .35, .37, .75, .85, .63], [.37, .4, .25, .63, .78, .75]];
  if (type === 'bush' || type === 'berry_bush') return [[.42, 0, .42, .58, .44, .58], [.12, .2, .16, .88, .7, .84], [.24, .45, .12, .76, .87, .88]];
  if (type === 'fern' || type === 'dry_bush') return [[.45, 0, .45, .55, .58, .55], [.1, .12, .43, .9, .72, .57], [.43, .08, .1, .57, .67, .9]];
  if (type === 'lavender') return [[.46, 0, .46, .54, .74, .54], [.31, .48, .4, .69, .92, .6], [.4, .55, .31, .6, .98, .69]];
  if (type === 'sticks') return [[.45, 0, .45, .55, .78, .55]];
  if (type === 'cobweb') return [[.04, .03, .485, .96, .97, .515], [.485, .03, .04, .515, .97, .96]];
  if (type === 'red_mushroom' || type === 'brown_mushroom') return [[.44, 0, .44, .56, .34, .56], [.25, .3, .25, .75, .48, .75]];
  if (type === 'lily_pad') return [[.05, 0, .05, .95, .06, .95]];
  if (type.endsWith('_carpet')) return [[.02, 0, .02, .98, .07, .98]];
  if (type === 'torch') return [[.43, 0, .43, .57, .7, .57], [.36, .7, .36, .64, .95, .64]];
  if (type === 'lantern') return [[.33, 0, .33, .67, .55, .67], [.38, .55, .38, .62, .73, .62], [.43, .73, .43, .57, .85, .57]];
  if (type === 'campfire') return [[.1, 0, .3, .9, .25, .7], [.3, 0, .1, .7, .25, .9], [.35, .25, .35, .65, .73, .65]];
  const shape = EXTRA_BLOCKS[type.replace(/_open$/, '')]?.shape || MATERIAL_BLOCKS[type]?.shape;
  if (shape === 'stairs') return [[0, 0, 0, 1, .5, 1], [0, .5, .5, 1, 1, 1]];
  if (shape === 'slab') return [[0, 0, 0, 1, .5, 1]];
  if (shape === 'carpet') return [[.02, 0, .02, .98, .07, .98]];
  if (shape === 'fence') return shapedBoxes('fence');
  if (shape === 'wall') return [[.06, 0, .38, .94, 1, .62]];
  if (shape === 'rail') return [[.21, .04, 0, .32, .11, 1], [.68, .04, 0, .79, .11, 1], ...[.08, .42, .76].map((z) => [.12, .01, z, .88, .06, z + .14])];
  if (type === 'rail_curve') return [
    [.21, .04, .48, .32, .11, 1], [.68, .04, .48, .79, .11, 1],
    [.48, .04, .21, 1, .11, .32], [.48, .04, .68, 1, .11, .79],
    [.12, .01, .69, .88, .06, .82], [.69, .01, .12, .82, .06, .88],
  ];
  if (shape === 'bars') return [[.42, 0, .04, .58, 1, .96], [.04, 0, .42, .96, 1, .58]];
  if (shape === 'shell') return [[.24, 0, .26, .76, .1, .74], [.3, .1, .31, .7, .23, .69], [.39, .23, .4, .61, .3, .6]];
  if (shape === 'pebble') return [[.2, 0, .18, .8, .18, .82], [.29, .18, .26, .72, .25, .74]];
  if (shape === 'driftwood') return [[.08, 0, .35, .92, .25, .65], [.22, .17, .32, .38, .3, .68], [.65, .17, .32, .8, .28, .68]];
  if (shape === 'shell_lantern') return [[.35, 0, .35, .65, .15, .65], [.24, .15, .24, .76, .48, .76], [.33, .48, .33, .67, .56, .67]];
  if (shape === 'rack') return [[.37, .37, 0, .63, .63, .08], [.46, .46, .08, .54, .54, .42], [.36, .42, .39, .64, .58, .49]];
  if (shape === 'wire') return [[.04, .01, .42, .96, .035, .58], [.42, .01, .04, .58, .035, .96]];
  if (type.startsWith('redstone_button')) return [[.31, .01, .31, .69, type.endsWith('_on') ? .08 : .15, .69]];
  if (type.startsWith('stone_pressure_plate')) return [[.08, .01, .08, .92, type.endsWith('_on') ? .045 : .095, .92]];
  if (type.startsWith('redstone_repeater')) return [[.07, .02, .07, .93, .13, .93], [.39, .13, .22, .61, .34, .34], [.39, .13, .66, .61, .34, .78]];
  if (type.startsWith('redstone_comparator')) return [[.07, .02, .07, .93, .13, .93], [.39, .13, .23, .61, .34, .35], [.2, .13, .66, .38, .32, .78], [.62, .13, .66, .8, .32, .78]];
  if (type === 'redstone_lever_on') return [[.29, 0, .29, .71, .14, .71], [.43, .14, .53, .57, .58, .67]];
  if (shape === 'lever') return [[.29, 0, .29, .71, .14, .71], [.43, .14, .43, .57, .58, .57]];
  if (type === 'piston_head') return [[.36, .36, 0, .64, .64, .64], [.05, .05, .64, .95, .95, 1]];
  if (shape === 'trapdoor') return type.endsWith('_open')
    ? [[0, 0, .02, 1, 1, .18], [.14, .18, .18, .86, .82, .2]]
    : [[0, .82, 0, 1, 1, 1], [.12, .81, .12, .88, .83, .88]];
  if (shape === 'gate') return type.endsWith('_open')
    ? [[.06, 0, .38, .2, 1, .62], [.8, 0, .38, .94, 1, .62], [.1, .34, .08, .25, .47, .6], [.75, .34, .08, .9, .47, .6], [.1, .7, .08, .25, .83, .6], [.75, .7, .08, .9, .83, .6]]
    : [[.06, 0, .38, .2, 1, .62], [.8, 0, .38, .94, 1, .62], [.18, .34, .43, .82, .47, .57], [.18, .7, .43, .82, .83, .57]];
  return null;
}
function rotateBounds([x0, y0, z0, x1, y1, z1], facing) {
  if (facing === 1) return [z0, y0, 1 - x1, z1, y1, 1 - x0];
  if (facing === 2) return [1 - x1, y0, 1 - z1, 1 - x0, y1, 1 - z0];
  if (facing === 3) return [1 - z1, y0, x0, 1 - z0, y1, x1];
  return [x0, y0, z0, x1, y1, z1];
}
const TILE_NAMES = ['grass_top', 'grass_side', 'dirt', 'stone', 'wood_side', 'wood_top', 'leaves', 'sand', 'coal_ore', 'iron_ore', 'diamond_ore', 'planks', 'crafting_table', 'furnace', 'torch', 'cobble', 'deepslate', 'bedrock', 'path', 'glass', 'hay', 'sandstone', 'red_sand', 'red_sandstone', 'terracotta', 'cactus', 'cactus_top', 'snow_block', 'ice', 'spruce_wood', 'spruce_top', 'spruce_leaves', 'copper_ore', 'chest', 'rope', 'ladder', 'wooden_door', 'oak_stairs', 'stone_stairs', 'oak_slab', 'fence', 'bed', 'bed_head', 'water', 'seagrass', 'kelp', 'coral', 'poppy', 'dandelion', 'blue_orchid', 'red_mushroom', 'brown_mushroom', 'tall_grass', 'lily_pad', 'gravel', 'clay', 'stone_bricks', 'brick_block', 'campfire', 'lantern', 'red_carpet'];
const TILE_BASE = ['#6aaf4a', '#855936', '#895c38', '#929796', '#9b7047', '#b18450', '#4a8a48', '#ddca88', '#8b9290', '#aa8d79', '#708f90', '#c5955e', '#a6784d', '#7e8482', '#dfad56', '#858a89', '#50565b', '#2d3034', '#a59070', '#b9e2ed', '#d7ad49', '#d7c28a', '#bd704a', '#b96943', '#a3634e', '#4b9a54', '#44804d', '#e9f2f0', '#a2d7e5', '#72543d', '#8a6d4a', '#3e765d', '#a78c75', '#a87843', '#b99a68', '#a77945', '#a87545', '#c5955e', '#929796', '#c5955e', '#a77945', '#bd5960', '#e8dfd4', '#397fa8', '#4b9c73', '#568c55', '#d17b90', '#d8504b', '#e6bf51', '#639acb', '#c84e4c', '#9b7357', '#6eaa55', '#558b54', '#8d8b88', '#9ba6ad', '#929895', '#b76550', '#bd7643', '#e6b756', '#aa454b'];
for (const id of ['birch_leaves', 'willow_wood', 'willow_leaves', 'bush', 'berry_bush', 'fern', 'lavender', 'dry_bush', 'sticks', 'cobweb']) { TILE_NAMES.push(id); TILE_BASE.push(BLOCKS[id].color); }
for (const [id, block] of [...Object.entries(EXTRA_BLOCKS), ...Object.entries(COLOR_BLOCKS), ...Object.entries(MATERIAL_BLOCKS)]) if (!TILE_NAMES.includes(id)) { TILE_NAMES.push(id); TILE_BASE.push(block.color); }
TILE_NAMES.push('wool'); TILE_BASE.push('#e8e6dc');
TILE_NAMES.push('redstone_lamp_on'); TILE_BASE.push('#f0c977');
TILE_NAMES.push('lava'); TILE_BASE.push('#ed7130');
TILE_NAMES.push('dispenser_front'); TILE_BASE.push('#777d7a');
const TILE_LOOKUP = Object.fromEntries(TILE_NAMES.map((name, i) => [name, i]));

function hash(x, z, salt = 0) {
  let h = Math.imul(x + 7919, 374761393) ^ Math.imul(z - 3529, 668265263) ^ salt;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function tileFor(type, face, facing = 0) {
  if (type === 'dispenser' && face === [4, 0, 5, 1][facing]) return 'dispenser_front';
  if (type?.startsWith('wooden_door')) return 'wooden_door';
  if (type === 'sticky_piston_extended' || type === 'piston_head') return 'sticky_piston';
  if (type === 'redstone_lever_on') return 'redstone_lever';
  if (type === 'redstone_button_on') return 'redstone_button';
  if (type === 'stone_pressure_plate_on') return 'stone_pressure_plate';
  if (type?.endsWith('_open') && OPENABLE_BLOCKS.includes(type.slice(0, -5))) return type.slice(0, -5);
  if (type === 'bed_head') return face === 2 ? 'bed_head' : 'bed';
  if (type === 'grass') return face === 2 ? 'grass_top' : face === 3 ? 'dirt' : 'grass_side';
  if (type === 'wood') return face === 2 || face === 3 ? 'wood_top' : 'wood_side';
  if (type === 'spruce_wood') return face === 2 || face === 3 ? 'spruce_top' : 'spruce_wood';
  if (type === 'willow_wood') return face === 2 || face === 3 ? 'wood_top' : 'willow_wood';
  if (type === 'cactus') return face === 2 || face === 3 ? 'cactus_top' : 'cactus';
  return type;
}

function makeAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 16 * 4;
  canvas.height = 16 * Math.ceil(TILE_NAMES.length / 4);
  const ctx = canvas.getContext('2d');
  const tint = (hex, factor) => {
    const values = [1, 3, 5].map((at) => Math.min(255, Math.max(0, Math.round(parseInt(hex.slice(at, at + 2), 16) * factor))));
    return `rgb(${values.join(',')})`;
  };
  const palette = (hex) => [.68, .82, .93, 1, 1.1, 1.22].map((factor) => tint(hex, factor));
  TILE_NAMES.forEach((name, index) => {
    const ox = (index % 4) * 16;
    const oy = Math.floor(index / 4) * 16;
    const base = name.endsWith('_ore') ? '#858a8b' : name === 'grass_side' ? '#8b5b38' : TILE_BASE[index];
    const colors = palette(base);
    const grass = palette('#66aa43');
    const wood = palette('#7c5638');
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const fine = hash(x + index * 19, y + index * 7, 102);
      const patch = hash(Math.floor(x / 3) + index * 11, Math.floor(y / 3), 203);
      let shade = fine < .1 ? 1 : fine < .27 ? 2 : fine > .87 ? 5 : patch < .28 ? 2 : patch > .76 ? 4 : 3;
      let color = colors[shade];
      if (name === 'grass_top') color = grass[shade];
      if (name === 'grass_side') {
        const edge = 3 + Math.floor(hash(x, index, 41) * 3);
        color = y < edge ? grass[shade] : colors[shade];
        if (y === edge && hash(x, y, 14) > .55) color = grass[2];
      }
      if (['leaves', 'spruce_leaves', 'birch_leaves', 'willow_leaves', 'bush', 'berry_bush'].includes(name)) color = fine < .16 ? colors[0] : patch > .65 ? colors[5] : colors[shade];
      if (name === 'berry_bush' && fine > .91) color = '#bd4645';
      if (name === 'stone' || name.endsWith('_ore')) color = colors[patch < .22 ? 1 : patch > .83 ? 4 : shade];
      if (name === 'deepslate') color = y % 4 === 0 ? colors[1] : x % 7 === 0 ? colors[2] : colors[shade];
      if (name === 'cobble') {
        const offset = Math.floor(y / 5) % 2 ? 2 : 0;
        color = y % 5 === 0 || (x + offset) % 5 === 0 ? colors[0] : colors[patch > .55 ? 4 : 2];
      }
      if (name === 'bedrock') color = patch < .3 ? colors[0] : patch > .7 ? colors[4] : colors[2];
      if (name === 'wood_side' || name === 'spruce_wood' || name === 'willow_wood' || name === 'sticks') color = (x + Math.floor(hash(y, index, 13) * 2)) % 5 === 0 ? colors[0] : colors[shade];
      if (name === 'birch_wood') color = (y % 6 === 0 && x % 5 < 3) || (y % 9 === 4 && x % 7 < 2) ? '#55544e' : colors[shade];
      if (name.endsWith('_wood_block')) {
        color = x % 4 === 0 || (x + Math.floor(y / 4)) % 9 === 0 ? colors[1] : colors[shade];
        if (name === 'birch_wood_block') color = (y % 6 === 0 && x % 5 < 3) || (y % 9 === 4 && x % 7 < 2) ? '#55544e' : colors[shade];
      }
      if (name.endsWith('_beam')) color = Math.min(x, 15 - x) < 2 ? colors[1] : (x + Math.floor(y / 3)) % 6 === 0 ? colors[2] : colors[shade];
      if (name.endsWith('_wood_tiles')) {
        const seam = x % 8 === 0 || y % 8 === 0;
        color = seam ? colors[0] : (Math.floor(x / 8) + Math.floor(y / 8)) % 2 ? colors[4] : colors[shade];
      }
      if (name === 'wood_top' || name === 'spruce_top') {
        const ring = Math.min(x, y, 15 - x, 15 - y);
        color = name === 'wood_top' ? wood[ring === 2 || ring === 5 ? 0 : ring === 3 || ring === 6 ? 5 : shade] : colors[ring === 2 || ring === 5 ? 0 : ring === 3 || ring === 6 ? 5 : shade];
      }
      if (name === 'planks' || ['birch_planks', 'spruce_planks', 'dark_planks', 'stripped_wood'].includes(name)) {
        const row = Math.floor(y / 4);
        color = y % 4 === 0 || (x + (row % 2 ? 5 : 0)) % 9 === 0 ? colors[0] : colors[shade];
      }
      if (name === 'hay') color = y === 6 || y === 7 ? '#a26e38' : x % 3 === 0 ? colors[1] : colors[shade];
      if (name === 'sandstone' || name === 'red_sandstone' || name === 'terracotta') color = y % 5 === 0 ? colors[1] : patch > .8 ? colors[4] : colors[shade];
      if (name === 'cactus') color = x % 5 === 0 ? colors[0] : x % 5 === 1 ? colors[5] : colors[shade];
      if (name === 'cactus_top') color = Math.min(x, y, 15 - x, 15 - y) < 2 ? colors[0] : colors[shade];
      if (name === 'snow_block') color = fine < .13 ? colors[2] : colors[4];
      if (name === 'ice') color = x === y || x + y === 15 ? colors[5] : patch < .22 ? colors[2] : colors[3];
      if (name === 'path') color = fine < .2 ? colors[1] : colors[shade];
      if (name === 'glass') {
        const border = x < 2 || x > 13 || y < 2 || y > 13;
        color = border ? 'rgba(100,150,165,.34)' : x === y || x + y === 15 ? 'rgba(100,150,165,.16)' : 'rgba(100,150,165,.08)';
      }
      if (name === 'cobweb') {
        const diagonal = Math.abs(x - y) <= 1 || Math.abs(x + y - 15) <= 1;
        const ring = [3, 6].some((distance) => Math.abs(Math.abs(x - 7.5) + Math.abs(y - 7.5) - distance) < 1);
        color = diagonal || ring || x === 7 || y === 7 ? 'rgba(229,239,242,.96)' : 'rgba(0,0,0,0)';
      }
      if (name.endsWith('_stained_glass')) {
        const rgb = [1, 3, 5].map((at) => parseInt(base.slice(at, at + 2), 16)).join(',');
        const border = x < 2 || x > 13 || y < 2 || y > 13;
        color = `rgba(${rgb},${border ? .48 : x === y || x + y === 15 ? .25 : .13})`;
      }
      if (name === 'water') color = (x + Math.floor(y / 2)) % 9 === 0 && fine > .4 ? '#70b6cf' : patch > .7 ? '#3b92b7' : colors[shade];
      if (name === 'honey_block') {
        const rim = x < 2 || y < 2 || x > 13 || y > 13;
        color = rim ? 'rgba(169,93,19,.82)' : (x + y) % 13 === 0 ? 'rgba(255,232,132,.72)' : patch > .77 ? 'rgba(241,171,52,.55)' : 'rgba(241,178,65,.42)';
      }
      if (name === 'slime_block') {
        const rim = x < 2 || y < 2 || x > 13 || y > 13;
        color = rim ? 'rgba(47,124,62,.82)' : (x + y) % 11 === 0 ? 'rgba(200,255,190,.7)' : patch > .77 ? 'rgba(114,214,119,.55)' : 'rgba(118,216,122,.4)';
      }
      if (name === 'soul_sand') color = (x > 4 && x < 11 && y > 4 && y < 11 && (x + y) % 3 === 0) ? '#927260' : patch < .35 ? '#352a28' : fine > .78 ? '#70574a' : colors[shade];
      if (name === 'sulfur') color = fine > .77 ? '#fff5a2' : patch < .25 ? '#b39c2f' : colors[shade];
      if (name === 'lava') color = patch > .75 ? '#ffc653' : fine < .23 ? '#bb3d23' : fine > .79 ? '#ff9d34' : colors[shade];
      if (name === 'stone_bricks' || name === 'brick_block' || name === 'cracked_stone_bricks' || name === 'mossy_cobble') {
        const offset = Math.floor(y / 5) % 2 ? 5 : 0;
        color = y % 5 === 0 || (x + offset) % 8 === 0 ? colors[0] : colors[shade];
        if (name === 'cracked_stone_bricks' && (x + y * 2) % 11 === 0) color = colors[0];
        if (name === 'mossy_cobble' && patch > .73) color = '#617e55';
      }
      if (name === 'polished_andesite' || name === 'smooth_sandstone' || name === 'smooth_red_sandstone' || name.endsWith('_block') && ['iron_block', 'copper_block', 'diamond_block'].includes(name)) color = x < 2 || y < 2 || x > 13 || y > 13 ? colors[1] : colors[shade];
      if (name === 'chiseled_stone') color = Math.min(Math.abs(x - 7.5), Math.abs(y - 7.5)) < 1 || x < 2 || x > 13 || y < 2 || y > 13 ? colors[1] : colors[shade];
      if (name === 'bookshelf') color = y < 3 || y > 12 || x < 2 || x > 13 || y === 8 ? '#755036' : ['#a85842', '#5b826b', '#c6a968', '#6d709c'][Math.floor(x / 3) % 4];
      if (name === 'pumpkin') color = x % 5 === 0 ? colors[1] : colors[shade];
      if (name === 'melon') color = x % 4 === 0 ? colors[1] : colors[shade];
      if (name === 'wool' || name.endsWith('_wool') || name.endsWith('_carpet')) color = fine < .26 ? colors[1] : fine > .81 ? colors[4] : colors[shade];
      if (name.endsWith('_terracotta')) color = y % 5 === 0 ? colors[1] : colors[shade];
      if (name.endsWith('_concrete')) color = fine < .08 ? colors[2] : fine > .91 ? colors[4] : colors[3];
      if (['granite', 'diorite', 'andesite', 'tuff', 'calcite', 'dripstone_block', 'basalt', 'amethyst_block'].includes(name)) color = patch < .24 ? colors[1] : patch > .78 ? colors[5] : colors[shade];
      if (name.startsWith('polished_') || ['cut_copper', 'gold_block', 'emerald_block', 'lapis_block', 'redstone_block'].includes(name)) color = x < 2 || y < 2 || x > 13 || y > 13 ? colors[1] : colors[shade];
      if (['mud_bricks', 'copper_tiles', 'prismarine', 'dark_prismarine'].includes(name)) color = y % 5 === 0 || (x + (Math.floor(y / 5) % 2 ? 4 : 0)) % 8 === 0 ? colors[0] : colors[shade];
      if (name === 'obsidian') color = fine < .11 ? '#4c3c67' : patch > .86 ? '#332b4a' : colors[shade];
      if (name === 'moss_block' || name === 'moss_carpet') color = patch > .7 ? '#789b59' : fine < .18 ? colors[1] : colors[shade];
      if (name === 'seashell') color = (x + y) % 4 === 0 ? colors[1] : colors[shade];
      if (name === 'sea_pebble') color = patch < .32 ? colors[1] : colors[shade];
      if (name === 'driftwood') color = y % 4 === 0 ? colors[1] : colors[shade];
      if (name === 'shell_lantern') color = fine > .6 ? '#e6fff4' : colors[shade];
      if (name === 'sticky_piston') color = x < 2 || x > 13 || y < 2 || y > 13 ? '#565c56' : (x + y) % 7 === 0 ? '#5d9a53' : colors[shade];
      if (name === 'dispenser_front') {
        const radius = Math.hypot(x - 7.5, y - 7.5);
        color = radius < 3.2 ? '#22282a' : radius < 5 ? '#4d5555' : x < 2 || x > 13 || y < 2 || y > 13 ? '#4a5050' : colors[shade];
      }
      if (name === 'dispenser') color = x < 2 || x > 13 || y < 2 || y > 13 ? '#535a5a' : patch > .75 ? '#a1a6a0' : colors[shade];
      if (name === 'coat_rack') color = x % 5 === 0 ? '#704c32' : colors[shade];
      if (name === 'redstone_wire') color = x > 5 && x < 10 || y > 5 && y < 10 ? '#d9484c' : '#633239';
      if (name === 'redstone_lever') color = x > 6 && x < 10 ? '#b9ad98' : '#5f6060';
      if (name === 'redstone_lamp' || name === 'redstone_lamp_on') color = x < 2 || x > 13 || y < 2 || y > 13 || x === 7 || y === 7 ? '#604934' : name.endsWith('_on') ? '#f4d384' : '#9e805e';
      if (name === 'sea_lantern' || name === 'glowstone') color = x < 2 || x > 13 || y < 2 || y > 13 ? colors[1] : fine > .25 ? colors[5] : colors[3];
      if (name === 'iron_bars') color = x % 5 === 0 ? colors[1] : colors[shade];
      if (name.endsWith('_trapdoor')) color = x < 2 || x > 13 || y < 2 || y > 13 || x === 7 || x === 8 ? colors[1] : (x + y) % 6 === 0 ? colors[5] : colors[shade];
      if (name.endsWith('_gate') || name.endsWith('_fence') || name.endsWith('_wall')) color = y % 6 === 0 || x % 7 === 0 ? colors[1] : colors[shade];
      if (name === 'gravel') color = patch < .3 ? colors[1] : fine > .75 ? colors[5] : colors[3];
      if (name === 'red_carpet') color = y % 4 === 0 ? colors[1] : colors[shade];
      if (name === 'campfire' || name === 'lantern') color = fine > .8 ? '#f5d879' : colors[shade];
      if (name === 'furnace') color = y === 7 || x === 7 ? colors[0] : colors[shade];
      if (name === 'crafting_table') color = x === 0 || y === 0 || x === 15 || y === 15 || x === 7 || y === 7 ? wood[0] : colors[shade];
      if (name === 'chest') color = y === 3 || y === 4 || y === 12 || x === 1 || x === 14 ? colors[0] : colors[shade];
      if (name === 'wooden_door') color = x < 2 || x > 13 || y < 2 || y > 13 || y === 7 ? colors[0] : x === 7 || x === 8 ? colors[1] : colors[shade];
      if (name === 'rope') color = (x + Math.floor(y / 2)) % 4 < 2 ? colors[1] : colors[4];
      if (name === 'ladder' || name === 'fence' || name === 'oak_stairs' || name === 'oak_slab') color = x % 5 === 0 ? colors[1] : colors[shade];
      ctx.fillStyle = color;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
    if (name.endsWith('_ore')) {
      const oreColors = {
        diamond_ore: ['#277f87', '#5be2df', '#b9fffa'], iron_ore: ['#936245', '#d59668', '#f3c394'],
        copper_ore: ['#754f3c', '#b87951', '#e2a573'], gold_ore: ['#9b773b', '#e3bc54', '#fff0a2'],
        emerald_ore: ['#2e7d5f', '#57d09a', '#b6f7d7'], lapis_ore: ['#324c92', '#5578d4', '#b1c0f3'],
        redstone_ore: ['#8b3337', '#d34b51', '#f29a8e'], sulfur_ore: ['#a78924', '#ecd45d', '#fff4a0'],
      };
      const mineral = oreColors[name] || ['#24282a', '#343b3d', '#596064'];
      [[2, 3], [10, 2], [5, 9], [12, 11]].forEach(([x, y], vein) => {
        ctx.fillStyle = mineral[0]; ctx.fillRect(ox + x, oy + y, 4, 3);
        ctx.fillStyle = mineral[1]; ctx.fillRect(ox + x + 1, oy + y, 2, 3);
        ctx.fillStyle = mineral[2]; ctx.fillRect(ox + x + (vein % 2), oy + y, 1, 1);
      });
    }
    if (name === 'furnace') {
      ctx.fillStyle = '#303235'; ctx.fillRect(ox + 2, oy + 5, 12, 9);
      ctx.fillStyle = '#171b1c'; ctx.fillRect(ox + 4, oy + 8, 8, 5);
      ctx.fillStyle = '#e78235'; ctx.fillRect(ox + 6, oy + 10, 4, 3);
      ctx.fillStyle = '#f3b858'; ctx.fillRect(ox + 7, oy + 10, 2, 2);
    }
    if (name === 'torch') {
      ctx.fillStyle = '#6b492e'; ctx.fillRect(ox + 6, oy + 7, 4, 9);
      ctx.fillStyle = '#f2bd4d'; ctx.fillRect(ox + 5, oy + 2, 6, 7);
      ctx.fillStyle = '#fff1a2'; ctx.fillRect(ox + 7, oy + 3, 3, 4);
    }
    if (name === 'chest') {
      ctx.fillStyle = '#d6b974'; ctx.fillRect(ox + 6, oy + 4, 4, 4);
      ctx.fillStyle = '#7a6b49'; ctx.fillRect(ox + 7, oy + 5, 2, 2);
    }
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createWorld(scene, saved = {}, initialPosition = { x: 0, z: 0 }) {
  const changes = new Map(Object.entries(saved.changes || {}));
  let terrainMode = saved.terrainMode === 'flat' ? 'flat' : 'relief';
  let vegetationEnabled = saved.vegetationEnabled !== false;
  const constructionGround = new Map(Object.entries(saved.constructionGround || {}));
  const terrainClearance = new Map();
  for (const [key, y] of constructionGround) {
    if (!Number.isInteger(y)) continue;
    const [x, z] = key.split(',').map(Number);
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      const neighbor = `${x + dx},${z + dz}`;
      terrainClearance.set(neighbor, Math.min(terrainClearance.get(neighbor) ?? MAX_Y, y));
    }
  }
  const fluidFlows = new Map(Object.entries(saved.fluidFlows || {}).filter(([key, state]) =>
    state && ['water', 'lava'].includes(changes.get(key)) && typeof state.origin === 'string' && Number.isInteger(state.level)));
  const settledWater = new Map(Object.entries(saved.settledWater || {}).filter(([key, state]) =>
    changes.get(key) === 'water' && state && typeof state.origin === 'string' && Number.isInteger(state.level)));
  const fluidSources = new Set([...changes].filter(([key, type]) =>
    (type === 'water' || type === 'lava') && !fluidFlows.has(key) && !settledWater.has(key)).map(([key]) => key));
  const waterHeight = (x, y, z) => {
    const flow = fluidFlows.get(blockKey(x, y, z)) || settledWater.get(blockKey(x, y, z));
    if (!flow || getBlock(x, y + 1, z) === 'water' || getBlock(x, y - 1, z) === 'water' || !getBlock(x, y - 1, z)) return 1;
    return Math.max(.25, 1 - flow.level * .17);
  };
  const isFallingWater = (x, y, z) => {
    const key = blockKey(x, y, z);
    const flow = fluidFlows.get(key) || settledWater.get(key);
    const below = fluidFlows.get(blockKey(x, y - 1, z)) || settledWater.get(blockKey(x, y - 1, z));
    return getBlock(x, y, z) === 'water' && below &&
      (flow?.origin === below.origin || fluidSources.has(key) && below.origin === key);
  };
  const dryConstructionCells = new Set(saved.dryConstructionCells || []);
  const activeFluids = new Set([...fluidSources, ...fluidFlows.keys()]);
  const pendingFalling = new Set([...changes].filter(([, type]) => FALLING_BLOCKS.has(type)).map(([key]) => key));
  const removedFluidSources = new Set();
  let lastPhysicsTime = -1;
  const lightSources = new Map([...changes].filter(([, type]) => LIGHT_BLOCKS.has(type)).map(([key, type]) => [key, { position: key.split(',').map(Number), type }]));
  const protectedBiomeCells = new Set(saved.protectedBiomeCells || (saved.terrainVersion === 2 ? [] : [...changes.keys()].map((key) => {
    const [x, , z] = key.split(',').map(Number);
    return `${Math.floor((x - 24) / 160)},${Math.floor((z - 16) / 160)}`;
  })));
  const facings = new Map(Object.entries(saved.facings || {}));
  const redstoneControls = new Map(Object.entries(saved.redstoneControls || {}).filter(([key]) => ['redstone_repeater', 'redstone_repeater_on', 'redstone_comparator', 'redstone_comparator_on'].includes(changes.get(key))).map(([key, control]) => [key, {
    override: ['auto', 'on', 'off'].includes(control?.override) ? control.override : 'auto',
    delay: Math.max(1, Math.min(4, Number(control?.delay) || 1)),
    subtract: Boolean(control?.subtract),
  }]));
  const comparatorOutputs = new Map(Object.entries(saved.comparatorOutputs || {}).filter(([key, value]) => changes.get(key) === 'redstone_comparator_on' && Number.isInteger(value) && value > 0 && value <= 15));
  const pendingRedstone = new Map();
  const buttonUntil = new Map([...changes].filter(([, type]) => type === 'redstone_button_on').map(([key]) => [key, 0]));
  const chests = new Map(Object.entries(saved.chests || {}).map(([key, slots]) => [key, createBackpack(slots).slice(0, 27)]));
  const dispensers = new Map(Object.entries(saved.dispensers || {}).filter(([key]) => changes.get(key) === 'dispenser').map(([key, slots]) => [key, createBackpack(slots).slice(0, 9)]));
  const poweredDispensers = new Set();
  const dispenserEvents = [];
  const rackItems = new Map(Object.entries(saved.rackItems || {}).filter(([key, id]) => changes.get(key) === 'coat_rack' && ITEMS[id]));
  const rackDisplays = new Map();
  const hookLinks = new Set((saved.hookLinks || []).filter((pair) => Array.isArray(pair) && pair.length === 2 && pair.every((key) => changes.get(key) === 'coat_rack')).map((pair) => pair.slice().sort().join('|')));
  const linkDisplays = new Map();
  const activeHookLinks = new Map();
  const occupiedHookLinks = new Set();
  let previousActors = new Map();
  const pistonClamps = new Set((saved.pistonClamps || []).filter((key) => ['sticky_piston', 'sticky_piston_extended'].includes(changes.get(key))));
  const clampDisplays = new Map();
  const clampLinks = new Set((saved.clampLinks || []).filter((pair) => Array.isArray(pair) && pair.length === 2 && pair.every((key) => pistonClamps.has(key))).map((pair) => pair.slice().sort().join('|')));
  const clampLinkDisplays = new Map();
  let mechanicalPhase = -1;
  let redstoneInitialized = false;
  const chunks = new Map();
  const heightCache = new Map();
  const treeCache = new Map();
  const emptyVegetationColumn = new Map();
  const treePresenceCache = new Map();
  const biomeCache = new Map();
  const villageCache = new Map();
  const editedTop = new Map();
  const dirty = new Set();
  const chunkKey = (cx, cz) => `${cx},${cz}`;
  const blockKey = (x, y, z) => `${x},${y},${z}`;
  const chunkCoord = (value) => Math.floor(value / CHUNK_SIZE);
  const hiddenMotionBlocks = new Set();
  const pistonMotions = [];
  let animationTime = 0;
  const atlasRows = Math.ceil(TILE_NAMES.length / 4);
  for (const [position, type] of changes) {
    if (!type) continue;
    const [x, y, z] = position.split(',').map(Number);
    const column = `${x},${z}`;
    editedTop.set(column, Math.max(y, editedTop.get(column) ?? MIN_Y));
  }
  let centerChunk = null;
  let pending = [];
  let activeJob = null;

  function smoothNoise(x, z, scale, salt) {
    const fx = x / scale, fz = z / scale;
    const ix = Math.floor(fx), iz = Math.floor(fz);
    const tx = fx - ix, tz = fz - iz;
    const sx = tx * tx * (3 - 2 * tx), sz = tz * tz * (3 - 2 * tz);
    const a = hash(ix, iz, salt), b = hash(ix + 1, iz, salt);
    const c = hash(ix, iz + 1, salt), d = hash(ix + 1, iz + 1, salt);
    return (a + (b - a) * sx) * (1 - sz) + (c + (d - c) * sx) * sz;
  }

  function cellBiome(gx, gz) {
    if (gx === 0 && gz === 0) return 'plains';
    if (gx === 1 && gz === 0) return 'desert';
    if (gx === -1 && gz === 0) return 'snow';
    if (gx === 0 && gz === 1) return 'forest';
    if (gx === 0 && gz === -1) return 'badlands';
    if (protectedBiomeCells.has(`${gx},${gz}`)) {
      const old = hash(gx, gz, 811);
      return old < .22 ? 'desert' : old < .41 ? 'snow' : old < .62 ? 'forest' : old < .8 ? 'badlands' : 'plains';
    }
    if (gx === 1 && gz === 1) return 'ocean';
    const choice = hash(gx, gz, 811);
    return choice < .16 ? 'ocean' : choice < .33 ? 'desert' : choice < .49 ? 'snow' : choice < .66 ? 'forest' : choice < .82 ? 'badlands' : 'plains';
  }

  function biomeAt(x, z) {
    const bx = Math.floor(x), bz = Math.floor(z);
    const key = `${bx},${bz}`;
    if (biomeCache.has(key)) return biomeCache.get(key);
    const gx = Math.floor((bx - 24) / 160), gz = Math.floor((bz - 16) / 160);
    let biome = 'plains', closest = Infinity;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const cx = gx + dx, cz = gz + dz;
      const jitterX = cx === 0 && cz === 0 ? 0 : (hash(cx, cz, 812) - .5) * 42;
      const jitterZ = cx === 0 && cz === 0 ? 0 : (hash(cx, cz, 813) - .5) * 42;
      const distance = (bx - (cx * 160 + 24 + jitterX)) ** 2 + (bz - (cz * 160 + 16 + jitterZ)) ** 2;
      if (distance < closest) { closest = distance; biome = cellBiome(cx, cz); }
    }
    if (biomeCache.size > 22000) biomeCache.clear();
    biomeCache.set(key, biome);
    return biome;
  }

  function rawHeightAt(x, z) {
    return Math.max(4, Math.min(31, Math.floor(4 + smoothNoise(x, z, 46, 201) * 16 + smoothNoise(x, z, 18, 691) * 7 + smoothNoise(x, z, 7, 71) * 3)));
  }

  function villageCenter(gx, gz) {
    if (cellBiome(gx, gz) === 'ocean') return null;
    if ((gx !== 0 || gz !== 0) && hash(gx, gz, 117) > .34) return null;
    const origin = gx === 0 && gz === 0;
    const cx = gx * 160 + 24 + (origin ? 0 : Math.floor((hash(gx, gz, 118) - .5) * 28));
    const cz = gz * 160 + 16 + (origin ? 0 : Math.floor((hash(gx, gz, 119) - .5) * 28));
    return { cx, cz, base: terrainMode === 'flat' ? 18 : rawHeightAt(cx, cz) };
  }

  function villageAt(x, z) {
    const key = `${x},${z}`;
    if (villageCache.has(key)) return villageCache.get(key);
    const gridX = Math.floor((x - 24) / 160), gridZ = Math.floor((z - 16) / 160);
    let village = null;
    for (let gx = gridX - 1; gx <= gridX + 1 && !village; gx++)
      for (let gz = gridZ - 1; gz <= gridZ + 1; gz++) {
        const center = villageCenter(gx, gz);
        if (!center) continue;
        const { cx, cz } = center;
        const dx = x - cx, dz = z - cz;
        if (Math.abs(dx) <= 44 && Math.abs(dz) <= 44) { village = { ...center, dx, dz }; break; }
      }
    if (villageCache.size > 22000) villageCache.clear();
    villageCache.set(key, village);
    return village;
  }

  function heightAt(x, z) {
    const key = `${x},${z}`;
    if (heightCache.has(key)) return heightCache.get(key);
    const village = villageAt(x, z);
    const biome = biomeAt(x, z);
    if (terrainMode === 'flat') {
      const height = biome === 'ocean' ? 8 : 18;
      if (heightCache.size > 22000) heightCache.clear();
      heightCache.set(key, height);
      return height;
    }
    let naturalHeight = rawHeightAt(x, z);
    if (biome === 'ocean') {
      const coast = [[12, 0], [-12, 0], [0, 12], [0, -12]].some(([dx, dz]) => biomeAt(x + dx, z + dz) !== 'ocean');
      naturalHeight = Math.min(naturalHeight, coast ? SEA_LEVEL - 1 : 8 + Math.floor(smoothNoise(x, z, 23, 413) * 4));
    } else {
      for (const mountain of MOUNTAINS) {
        const distanceSquared = ((x - mountain.x) ** 2 + (z - mountain.z) ** 2) / mountain.radius ** 2;
        if (distanceSquared >= 1) continue;
        const slope = (1 - distanceSquared) ** 2;
        naturalHeight += Math.round(mountain.rise * slope * (.85 + smoothNoise(x, z, 14, 1837) * .3));
      }
    }
    const distance = village ? Math.max(Math.abs(village.dx), Math.abs(village.dz)) : Infinity;
    const blend = Math.min(1, Math.max(0, (distance - 27) / 17));
    const smooth = blend * blend * (3 - 2 * blend);
    const height = Math.min(village ? Math.round(village.base * (1 - smooth) + naturalHeight * smooth) : naturalHeight, terrainClearance.get(key) ?? MAX_Y);
    if (heightCache.size > 22000) heightCache.clear();
    heightCache.set(key, height);
    return height;
  }

  function caveAt(x, y, z) {
    const a = Math.sin(x * .17 + Math.cos(y * .13) * 1.5);
    const b = Math.cos(z * .15 + Math.sin(y * .12) * 1.8);
    const c = Math.sin((x - z) * .11 + y * .16);
    return a + b + c > 2.15;
  }

  function hasTree(x, z) {
    const key = `${x},${z}`;
    if (treePresenceCache.has(key)) return treePresenceCache.get(key);
    let present = false;
    if (!villageAt(x, z)) {
      const biome = biomeAt(x, z);
      const density = biome === 'forest' ? .061 : biome === 'snow' ? .03 : biome === 'plains' ? .023 : 0;
      present = density > 0 && hash(x, z, 487) < density && Math.hypot(x, z) > 5 && heightAt(x, z) > 5;
    }
    if (treePresenceCache.size > 22000) treePresenceCache.clear();
    treePresenceCache.set(key, present);
    return present;
  }

  function hasCactus(x, z) {
    const biome = biomeAt(x, z);
    return (biome === 'desert' || biome === 'badlands') && !villageAt(x, z) && hash(x, z, 517) < (biome === 'desert' ? .025 : .009) && heightAt(x, z) > 5;
  }

  function villageBlock(x, y, z, village) {
    const { dx, dz, base } = village;
    if (Math.abs(dx) > 27 || Math.abs(dz) > 27) return null;
    const level = y - base;
    if (level < 0 || level > 8) return null;
    if (Math.abs(dx) <= 2 && Math.abs(dz) <= 2) {
      if (level === 0) return 'cobble';
      if (level === 1) return Math.abs(dx) === 2 || Math.abs(dz) === 2 ? 'cobble' : 'glass';
      if ((level === 2 || level === 3) && Math.abs(dx) === 2 && Math.abs(dz) === 2) return 'wood';
      if (level === 4) return 'planks';
    }
    for (const hx of [-14, 14]) for (const hz of [-14, 14]) {
      const lx = dx - hx, lz = dz - hz;
      if (Math.abs(lx) > 5 || Math.abs(lz) > 5) continue;
      if (level === 0 && Math.abs(lx) <= 4 && Math.abs(lz) <= 4) return 'planks';
      if (level === 1 && lx === 2 && lz === 2) return 'chest';
      if (level >= 1 && level <= 4 && Math.abs(lx) <= 4 && Math.abs(lz) <= 4 && (Math.abs(lx) === 4 || Math.abs(lz) === 4)) {
        if (lx === -Math.sign(hx) * 4 && lz === 0 && level <= 2) return null;
        if (Math.abs(lz) === 4 && lx === 0 && level >= 2 && level <= 3) return 'glass';
        return Math.abs(lx) === 4 && Math.abs(lz) === 4 ? 'wood' : 'planks';
      }
      if (level >= 5 && level <= 7 && Math.abs(lx) <= 5 - (level - 5) && Math.abs(lz) <= 5 - (level - 5)) return 'wood';
    }
    if ((Math.abs(dx) === 24 && dz === 0) || (Math.abs(dz) === 24 && dx === 0)) {
      if (level <= 3) return 'wood';
      if (level === 4) return 'torch';
    }
    if (((dx >= 7 && dx <= 9 && dz >= 21 && dz <= 23) || (dx >= -9 && dx <= -7 && dz >= -23 && dz <= -21)) && level <= 2) return 'hay';
    return null;
  }

  function treeKind(x, z) {
    if (biomeAt(x, z) === 'snow') return 'spruce';
    if (biomeAt(x, z) !== 'forest') return 'oak';
    const variety = hash(x + 17, z - 11, 229);
    return variety < .21 ? 'willow' : variety < .55 ? 'birch' : 'oak';
  }

  function treeColumn(x, z) {
    if (!vegetationEnabled) return emptyVegetationColumn;
    const key = `${x},${z}`;
    if (treeCache.has(key)) return treeCache.get(key);
    const column = new Map();
    if (hasTree(x, z)) {
      const base = heightAt(x, z);
      const kind = treeKind(x, z);
      const tall = kind === 'spruce' ? hash(x, z, 222) > .5 ? 7 : 6 : kind === 'willow' ? 6 : hash(x, z, 222) > .5 ? 5 : 4;
      for (let y = base; y < base + tall; y++) column.set(y, kind === 'spruce' ? 'spruce_wood' : kind === 'birch' ? 'birch_wood' : kind === 'willow' ? 'willow_wood' : 'wood');
    }
    for (let tx = x - 3; tx <= x + 3; tx++) for (let tz = z - 3; tz <= z + 3; tz++) {
      if (!hasTree(tx, tz)) continue;
      const base = heightAt(tx, tz);
      const kind = treeKind(tx, tz);
      const pine = kind === 'spruce', willow = kind === 'willow';
      const tall = pine ? hash(tx, tz, 222) > .5 ? 7 : 6 : willow ? 6 : hash(tx, tz, 222) > .5 ? 5 : 4;
      const dx = Math.abs(x - tx), dz = Math.abs(z - tz);
      for (let dy = pine || willow ? -3 : -1; dy <= (pine ? 1 : willow ? 1 : 2); dy++) {
        const y = base + tall + dy;
        const pineCanopy = Math.max(dx, dz) <= (dy <= -2 ? 2 : dy <= 0 ? 1 : 0);
        const willowCanopy = dy === -3 ? Math.max(dx, dz) === 2 && (dx === 0 || dz === 0 || hash(x, z, 991) > .42)
          : dy === -2 ? Math.max(dx, dz) <= 3 && (Math.max(dx, dz) < 3 || hash(x, z, 992) > .55)
            : Math.max(dx, dz) <= (dy === 1 ? 1 : 2);
        if ((pine ? pineCanopy : willow ? willowCanopy : dx + dz + Math.max(0, dy) <= 4) && !column.has(y))
          column.set(y, pine ? 'spruce_leaves' : willow ? 'willow_leaves' : kind === 'birch' ? 'birch_leaves' : 'leaves');
      }
    }
    if (hasCactus(x, z)) {
      const base = heightAt(x, z);
      const tall = hash(x, z, 518) > .5 ? 3 : 2;
      for (let y = base; y < base + tall; y++) column.set(y, 'cactus');
    }
    if (!villageAt(x, z)) {
      const base = heightAt(x, z);
      const biome = biomeAt(x, z);
      const growth = hash(x, z, 611);
      if (biome === 'ocean' && base < SEA_LEVEL - 1 && growth < .025) column.set(SEA_LEVEL, 'lily_pad');
      else if (biome === 'ocean' && base >= SEA_LEVEL - 2 && growth < .11) column.set(SEA_LEVEL, 'driftwood');
      else if (!column.has(base) && biome === 'plains') {
        if (growth < .006) column.set(base, 'pumpkin');
        else if (growth < .045) column.set(base, 'dandelion');
        else if (growth < .09) column.set(base, 'poppy');
        else if (growth < .16) column.set(base, 'tall_grass');
        else if (growth < .23) column.set(base, 'bush');
        else if (growth < .29) column.set(base, 'lavender');
      } else if (!column.has(base) && biome === 'forest') {
        if (growth < .006) column.set(base, 'melon');
        else if (growth < .045) column.set(base, 'blue_orchid');
        else if (growth < .075) column.set(base, 'red_mushroom');
        else if (growth < .11) column.set(base, 'brown_mushroom');
        else if (growth < .19) column.set(base, 'tall_grass');
        else if (growth < .28) column.set(base, 'fern');
        else if (growth < .36) column.set(base, 'bush');
        else if (growth < .42) column.set(base, 'berry_bush');
      } else if (!column.has(base) && biome === 'snow') {
        if (growth < .018) column.set(base, 'blue_orchid');
        else if (growth < .055) column.set(base, 'berry_bush');
      } else if (!column.has(base) && (biome === 'desert' || biome === 'badlands') && growth < (biome === 'desert' ? .08 : .045)) column.set(base, 'dry_bush');
    }
    if (treeCache.size > 22000) treeCache.clear();
    treeCache.set(key, column);
    return column;
  }

  function getBlock(x, y, z) {
    if (y < MIN_Y || y > MAX_Y) return null;
    if (changes.size) {
      const key = blockKey(x, y, z);
      if (changes.has(key)) return changes.get(key);
    }
    if (y === MIN_Y) return 'bedrock';
    const height = heightAt(x, z);
    if (y >= height) {
      if (biomeAt(x, z) === 'ocean' && y < SEA_LEVEL) {
        if (y === height) {
          const shoreFind = hash(x, z, 1525);
          if (shoreFind < .02) return 'seashell';
          if (shoreFind < .035) return 'sea_pebble';
        }
        if (!vegetationEnabled) return 'water';
        const plant = hash(x, z, 725);
        if (plant < .028 && y === height) return 'coral';
        if (plant < .075 && y >= height && y <= height + 2 && y < SEA_LEVEL - 1) return 'kelp';
        if (plant < .15 && y === height && y < SEA_LEVEL - 1) return 'seagrass';
        return 'water';
      }
      if (terrainMode === 'relief' && terrainClearance.has(`${x},${z}`)) return null;
      if (y > height + 8) return null;
      const village = villageAt(x, z);
      return village ? villageBlock(x, y, z, village) : treeColumn(x, z).get(y) || null;
    }
    if (y === height - 1) {
      const village = villageAt(x, z);
      if (village && Math.max(Math.abs(village.dx), Math.abs(village.dz)) <= 27 && (Math.abs(village.dx) <= 1 || Math.abs(village.dz) <= 1)) return 'path';
      const biome = biomeAt(x, z);
      if (height >= 45) return 'snow_block';
      if (height >= 37) return 'stone';
      if (biome === 'desert') return 'sand';
      if (biome === 'badlands') return 'red_sand';
      if (biome === 'snow') return hash(Math.floor(x / 4), Math.floor(z / 4), 617) < .12 ? 'ice' : 'snow_block';
      if (biome === 'ocean') {
        const floor = hash(x, z, 903);
        return floor < .11 ? 'clay' : floor < .24 ? 'gravel' : 'sand';
      }
      return height < 7 ? 'sand' : 'grass';
    }
    if (y >= height - 4) {
      const biome = biomeAt(x, z);
      if (height >= 37) return 'stone';
      if (biome === 'desert') return y >= height - 2 ? 'sand' : 'sandstone';
      if (biome === 'badlands') return y >= height - 2 ? 'red_sand' : 'red_sandstone';
      if (biome === 'ocean') return y >= height - 3 ? 'sand' : 'sandstone';
      if (biome === 'forest' && y === height - 2 && hash(x, z, 1182) < .07) return 'moss_block';
      return 'dirt';
    }
    if (y > MIN_Y + 2 && caveAt(x, y, z))
      return !caveAt(x, y + 1, z) && hash(x * 13 + y, z * 17 - y, 2017) < .035 ? 'cobweb' : null;
    const ore = hash(x * 17 + y * 11, z * 13 - y * 7, 934);
    if (ore < .022 && y > -12 && y < height - 5 && biomeAt(x, z) === 'badlands') return 'copper_ore';
    if (ore > .022 && ore < .034 && y > -24 && y < height - 5 && ['badlands', 'desert'].includes(biomeAt(x, z))) return 'sulfur_ore';
    if (y <= -20 && ore < .008) return 'diamond_ore';
    if (y <= -10 && ore < .018) return 'gold_ore';
    if (y <= 0 && ore < .028 && ['forest', 'snow'].includes(biomeAt(x, z))) return 'emerald_ore';
    if (y <= 0 && ore < .043) return 'lapis_ore';
    if (y <= -14 && ore < .059) return 'redstone_ore';
    if (y <= 1 && ore < .044) return 'iron_ore';
    if (ore < .09) return 'coal_ore';
    if (y >= height - 8 && biomeAt(x, z) === 'badlands') return 'terracotta';
    const rx = Math.floor(x / 3), ry = Math.floor(y / 3), rz = Math.floor(z / 3);
    const rock = hash(rx * 7 + ry * 3, rz * 9 - ry * 5, 1183);
    if (y < -18 && rock < .012) return 'amethyst_block';
    if (y < -25 && rock < .02) return 'obsidian';
    if (y < -16 && rock < .09) return 'basalt';
    if (rock < .12) return 'granite';
    if (rock < .16) return 'diorite';
    if (rock < .20) return 'andesite';
    if (y < 0 && rock < .24) return 'tuff';
    if (rock < .26) return 'calcite';
    if (y < 0 && rock < .28) return 'dripstone_block';
    return y < -16 ? 'deepslate' : 'stone';
  }

  scene.background = new THREE.Color('#89c9e7');
  scene.fog = new THREE.Fog('#9fd2e5', 27, 56);
  const skyLight = new THREE.HemisphereLight('#d8f0ff', '#57614d', 2.15);
  scene.add(skyLight);
  const sun = new THREE.DirectionalLight('#fff0c5', 2.1);
  sun.position.set(-35, 50, -25);
  scene.add(sun);
  const localLights = Array.from({ length: 4 }, () => {
    const light = new THREE.PointLight('#ffc477', 0, 11, 2);
    scene.add(light);
    return light;
  });
  const sunDisc = new THREE.Mesh(new THREE.BoxGeometry(9, 9, .3), new THREE.MeshBasicMaterial({ color: '#fff0b0', fog: false }));
  sunDisc.position.set(-44, 42, -65);
  scene.add(sunDisc);
  const daySky = new THREE.Color('#89c9e7');
  const nightSky = new THREE.Color('#101a35');
  const dayFog = new THREE.Color('#9fd2e5');
  const nightFog = new THREE.Color('#202c43');
  const atlas = makeAtlas();
  const material = new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true, side: THREE.FrontSide });
  const glassMaterial = new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const waterMaterial = new THREE.MeshPhongMaterial({ map: atlas, vertexColors: true, transparent: true, opacity: .68, depthWrite: false, side: THREE.DoubleSide, specular: '#6bb6cf', shininess: 72 });
  const webMaterial = new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true, alphaTest: .25, side: THREE.DoubleSide });
  const lavaMaterial = new THREE.MeshBasicMaterial({ map: atlas, vertexColors: true, side: THREE.DoubleSide });
  const foamMaterial = new THREE.MeshBasicMaterial({ color: '#d9f3ef', transparent: true, opacity: .24, depthWrite: false, side: THREE.DoubleSide });
  const seaPlantMaterial = new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true, side: THREE.DoubleSide });
  let waterShader;
  let seaPlantShader;
  waterMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.waterTime = { value: 0 };
    shader.vertexShader = `uniform float waterTime;\n${shader.vertexShader}`;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      if (abs(position.y - ${SEA_LEVEL.toFixed(1)}) < 0.001) {
        transformed.y += (sin(position.x * 0.43 + waterTime * 0.9) + cos(position.z * 0.51 - waterTime * 0.7)) * 0.035;
      }
    `);
    waterShader = shader;
  };
  seaPlantMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.currentTime = { value: 0 };
    shader.vertexShader = `uniform float currentTime;\nattribute float swayWeight;\n${shader.vertexShader}`;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.x += sin(currentTime * 1.4 + position.x * 0.65 + position.z * 0.4) * 0.09 * swayWeight;
      transformed.z += cos(currentTime * 1.1 + position.z * 0.7) * 0.045 * swayWeight;
    `);
    seaPlantShader = shader;
  };
  const glassChunks = new Map();
  const waterChunks = new Map();
  const webChunks = new Map();
  const lavaChunks = new Map();
  const foamChunks = new Map();
  const seaPlantChunks = new Map();
  const villagerRobes = ['#865c47', '#5e7e74', '#756a91', '#a18355'];
  const villagers = new Map();
  let villagersEnabled = true;
  const cloudMaterial = new THREE.MeshBasicMaterial({ color: '#f6f8f5', transparent: true, opacity: .77, depthWrite: false, fog: false });
  const clouds = [];
  for (let i = 0; i < 10; i++) {
    const cloud = new THREE.Group();
    for (let part = 0; part < 3; part++) {
      const piece = new THREE.Mesh(new THREE.BoxGeometry(11 + part * 2, 2, 6), cloudMaterial);
      piece.position.x = (part - 1) * 8;
      cloud.add(piece);
    }
    scene.add(cloud);
    clouds.push({ group: cloud, x: (hash(i, 1, 71) - .5) * 130, z: (hash(i, 2, 72) - .5) * 130, y: 43 + hash(i, 3, 73) * 8 });
  }

  function updateRackDisplay(key) {
    const old = rackDisplays.get(key);
    if (old) { scene.remove(old); old.geometry.dispose(); old.material.dispose(); rackDisplays.delete(key); }
    const id = rackItems.get(key);
    if (!id) return;
    const [x, y, z] = key.split(',').map(Number);
    if (getBlock(x, y, z) !== 'coat_rack') return;
    const item = ITEMS[id];
    const geometry = new THREE.BoxGeometry(item?.weapon ? .07 : .18, item?.weapon ? .3 : .18, .09);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color: item?.color || '#e8dfcf' }));
    const facing = facings.get(key) ?? 0;
    const [dx, dz] = FACING_STEPS[facing];
    mesh.position.set(x + .5 + dx * .37, y + .48, z + .5 + dz * .37);
    mesh.rotation.y = facing * Math.PI / 2;
    mesh.userData.rackItem = id;
    scene.add(mesh);
    rackDisplays.set(key, mesh);
  }

  function hookTip(key) {
    const [x, y, z] = key.split(',').map(Number);
    const [dx, dz] = FACING_STEPS[facings.get(key) ?? 0];
    return new THREE.Vector3(x + .5 + dx * .44, y + .5, z + .5 + dz * .44);
  }

  function updateLinkDisplay(linkKey) {
    const old = linkDisplays.get(linkKey);
    if (old) { scene.remove(old); old.children.forEach((child) => { child.geometry.dispose(); child.material.dispose(); }); linkDisplays.delete(linkKey); }
    if (!hookLinks.has(linkKey)) return;
    const [from, to] = linkKey.split('|').map(hookTip);
    const delta = to.clone().sub(from);
    const active = activeHookLinks.has(linkKey);
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, delta.length(), 6), new THREE.MeshBasicMaterial({ color: active ? '#88ffc0' : '#fff4cb', fog: false }));
    mesh.position.copy(from).add(to).multiplyScalar(.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    const halo = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, delta.length(), 6), new THREE.MeshBasicMaterial({ color: active ? '#53f6a2' : '#ffd568', transparent: true, opacity: .28, depthWrite: false, fog: false }));
    halo.position.copy(mesh.position);
    halo.quaternion.copy(mesh.quaternion);
    group.add(halo);
    group.add(mesh);
    for (const point of [from, to]) {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 6), new THREE.MeshBasicMaterial({ color: active ? '#b0ffdb' : '#fff0b7', fog: false }));
      bead.position.copy(point);
      group.add(bead);
    }
    group.userData.hookLink = linkKey;
    group.userData.active = active;
    scene.add(group);
    linkDisplays.set(linkKey, group);
  }

  function crossedHookLink(linkKey, before, after) {
    if (Math.hypot(after.x - before.x, after.z - before.z) > 2.5) return false;
    const [a, b] = linkKey.split('|').map(hookTip);
    const dx = b.x - a.x, dz = b.z - a.z;
    const length = Math.hypot(dx, dz);
    if (length < .2) return false;
    const beforeSide = (dx * (before.z - a.z) - dz * (before.x - a.x)) / length;
    const afterSide = (dx * (after.z - a.z) - dz * (after.x - a.x)) / length;
    if (beforeSide * afterSide >= 0 || Math.abs(beforeSide - afterSide) < .01) return false;
    const progress = beforeSide / (beforeSide - afterSide);
    const x = before.x + (after.x - before.x) * progress;
    const z = before.z + (after.z - before.z) * progress;
    const along = ((x - a.x) * dx + (z - a.z) * dz) / (length * length);
    if (along < -.03 || along > 1.03) return false;
    const feetY = before.y + (after.y - before.y) * progress;
    const wireY = a.y + (b.y - a.y) * along;
    return wireY >= feetY - .15 && wireY <= feetY + 2.2;
  }

  function touchesHookLink(linkKey, player) {
    const [a, b] = linkKey.split('|').map(hookTip);
    const dx = b.x - a.x, dz = b.z - a.z;
    const lengthSquared = dx * dx + dz * dz;
    if (lengthSquared < .04) return false;
    const along = Math.max(0, Math.min(1, ((player.x - a.x) * dx + (player.z - a.z) * dz) / lengthSquared));
    const x = a.x + dx * along, z = a.z + dz * along;
    const wireY = a.y + (b.y - a.y) * along;
    return Math.hypot(player.x - x, player.z - z) <= .5 && wireY >= player.y - .15 && wireY <= player.y + 2.2;
  }

  function pistonUnderHook(key) {
    const [x, y, z] = key.split(',').map(Number);
    const [dx, dz] = FACING_STEPS[facings.get(key) ?? 0];
    const px = x - dx, pz = z - dz;
    if (getBlock(x, y, z) !== 'coat_rack' || !['redstone_lamp', 'redstone_lamp_on'].includes(getBlock(px, y, pz)) ||
      !['sticky_piston', 'sticky_piston_extended'].includes(getBlock(px, y - 1, pz))) return null;
    return { x: px, y: y - 1, z: pz, key: blockKey(px, y - 1, pz) };
  }

  const isStair = (type) => type === 'oak_stairs' || type === 'stone_stairs' || EXTRA_BLOCKS[type]?.shape === 'stairs';

  function startPistonMotion(type, facing, from, to, hideAtDestination = false) {
    const group = new THREE.Group();
    const material = new THREE.MeshLambertMaterial({ map: atlas });
    const tile = TILE_LOOKUP[tileFor(type, 0)] ?? 0;
    const tx = tile % 4, ty = Math.floor(tile / 4);
    for (const bounds of shapedBoxes(type) || [[0, 0, 0, 1, 1, 1]]) {
      const [x0, y0, z0, x1, y1, z1] = rotateBounds(bounds, facing);
      const geometry = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
      const uv = geometry.getAttribute('uv');
      for (let index = 0; index < uv.count; index++) uv.setXY(index, (tx + .02 + uv.getX(index) * .96) / 4, 1 - (ty + .02 + (1 - uv.getY(index)) * .96) / atlasRows);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set((x0 + x1 - 1) / 2, (y0 + y1 - 1) / 2, (z0 + z1 - 1) / 2);
      group.add(mesh);
    }
    group.position.set(from[0] + .5, from[1] + .5, from[2] + .5);
    group.userData.pistonMotion = type;
    scene.add(group);
    const hiddenKey = hideAtDestination ? blockKey(...to) : null;
    if (hiddenKey) hiddenMotionBlocks.add(hiddenKey);
    pistonMotions.push({ group, material, from, to, start: animationTime, duration: .34, hiddenKey });
  }

  function queueMotionRebuild(key) {
    const [x, , z] = key.split(',').map(Number);
    const cx = chunkCoord(x), cz = chunkCoord(z);
    const chunk = chunkKey(cx, cz);
    if (!chunks.has(chunk)) return;
    dirty.add(chunk);
    pending = pending.filter((entry) => entry.cx !== cx || entry.cz !== cz);
    pending.unshift({ cx, cz });
    if (activeJob?.cx === cx && activeJob?.cz === cz) activeJob = null;
  }

  function updatePistonMotions(time) {
    for (let index = pistonMotions.length - 1; index >= 0; index--) {
      const motion = pistonMotions[index];
      const progress = Math.max(0, Math.min(1, (time - motion.start) / motion.duration));
      const eased = progress * progress * (3 - 2 * progress);
      motion.group.position.set(
        motion.from[0] + .5 + (motion.to[0] - motion.from[0]) * eased,
        motion.from[1] + .5 + (motion.to[1] - motion.from[1]) * eased,
        motion.from[2] + .5 + (motion.to[2] - motion.from[2]) * eased,
      );
      if (progress < 1) continue;
      scene.remove(motion.group);
      motion.group.children.forEach((child) => child.geometry.dispose());
      motion.material.dispose();
      if (motion.hiddenKey) { hiddenMotionBlocks.delete(motion.hiddenKey); queueMotionRebuild(motion.hiddenKey); }
      pistonMotions.splice(index, 1);
    }
  }

  function stairsJoinedForLink(link) {
    const [a, b] = link.split('|').map(pistonUnderHook);
    if (!a || !b || a.y !== b.y) return false;
    const dx = Math.sign(b.x - a.x), dz = Math.sign(b.z - a.z);
    if (dx && dz || !dx && !dz) return false;
    const stairNear = (piston, sx, sz) => [1, 2].map((distance) => [piston.x + sx * distance, piston.y, piston.z + sz * distance])
      .find((position) => isStair(getBlock(...position)));
    const left = stairNear(a, dx, dz), right = stairNear(b, -dx, -dz);
    return Boolean(left && right && Math.abs(left[0] - right[0]) + Math.abs(left[2] - right[2]) === 1);
  }

  function updateClampDisplay(key) {
    const old = clampDisplays.get(key);
    if (old) { scene.remove(old); old.children.forEach((child) => { child.geometry.dispose(); child.material.dispose(); }); clampDisplays.delete(key); }
    if (!pistonClamps.has(key)) return;
    const [x, y, z] = key.split(',').map(Number);
    const [dx, dz] = FACING_STEPS[facings.get(key) ?? 0];
    const group = new THREE.Group();
    for (const side of [-1, 1]) {
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(.09, .2, .29), new THREE.MeshLambertMaterial({ color: '#b8b9ae' }));
      jaw.position.x = side * .16;
      group.add(jaw);
    }
    group.position.set(x + .5 + dx * .32, y + .53, z + .5 + dz * .32);
    group.rotation.y = (facings.get(key) ?? 0) * Math.PI / 2;
    scene.add(group);
    clampDisplays.set(key, group);
  }

  function updateClampLinkDisplay(linkKey) {
    const old = clampLinkDisplays.get(linkKey);
    if (old) { scene.remove(old); old.geometry.dispose(); old.material.dispose(); clampLinkDisplays.delete(linkKey); }
    if (!clampLinks.has(linkKey)) return;
    const [a, b] = linkKey.split('|').map((key) => key.split(',').map(Number));
    const [adx, adz] = FACING_STEPS[facings.get(blockKey(...a)) ?? 0];
    const [bdx, bdz] = FACING_STEPS[facings.get(blockKey(...b)) ?? 0];
    const from = new THREE.Vector3(a[0] + .5 + adx * .4, a[1] + .53, a[2] + .5 + adz * .4);
    const to = new THREE.Vector3(b[0] + .5 + bdx * .4, b[1] + .53, b[2] + .5 + bdz * .4);
    const delta = to.clone().sub(from);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, delta.length(), 6), new THREE.MeshLambertMaterial({ color: '#9d9f9a' }));
    mesh.position.copy(from).add(to).multiplyScalar(.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    scene.add(mesh);
    clampLinkDisplays.set(linkKey, mesh);
  }

  function makeVillager(clothes) {
    const group = createVillagerModel(villagerRobes[clothes]);
    group.userData.villager = true;
    return group;
  }

  function updateVillagers(x, z, time) {
    if (!villagersEnabled) return;
    const gx = Math.floor((x - 24) / 160), gz = Math.floor((z - 16) / 160);
    const wanted = new Set();
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const center = villageCenter(gx + dx, gz + dz);
      if (!center || Math.hypot(x - center.cx, z - center.cz) > 70) continue;
      const key = `${center.cx},${center.cz}`;
      wanted.add(key);
      if (!villagers.has(key)) {
        const group = new THREE.Group();
        const positions = [[-6, 1], [6, -1], [0, 8], [0, -8]];
        positions.forEach((position, index) => {
          const npc = makeVillager(index);
          npc.userData.home = position;
          npc.userData.index = index;
          group.add(npc);
        });
        group.userData.center = center;
        scene.add(group);
        villagers.set(key, group);
      }
    }
    for (const [key, group] of villagers) {
      if (!wanted.has(key)) { scene.remove(group); villagers.delete(key); continue; }
      const center = group.userData.center;
      group.children.forEach((npc) => {
        const { home, index } = npc.userData;
        const phase = time * .42 + index * 1.9;
        npc.position.set(center.cx + home[0] + Math.sin(phase) * 1.3, center.base + Math.abs(Math.sin(time * 3 + index)) * .045, center.cz + home[1] + Math.cos(phase) * 1.3);
        npc.rotation.y = phase + Math.PI / 2;
      });
    }
  }

  function* generateChunk(cx, cz) {
    const opaque = { positions: [], uvs: [], colors: [], normals: [] };
    const glass = { positions: [], uvs: [], colors: [], normals: [] };
    const water = { positions: [], uvs: [], colors: [], normals: [] };
    const web = { positions: [], uvs: [], colors: [], normals: [] };
    const lava = { positions: [], uvs: [], colors: [], normals: [] };
    const seaPlants = { positions: [], uvs: [], colors: [], normals: [], sway: [] };
    const foam = [];
    const addFoam = (x0, z0, x1, z1) => {
      const y = SEA_LEVEL + .08;
      const corners = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
      for (const index of TRIANGLES) foam.push(...corners[index]);
    };
    const emitFace = (x, y, z, type, faceIndex, bounds = [0, 0, 0, 1, 1, 1]) => {
      const swaying = type === 'seagrass' || type === 'kelp';
      const { positions, uvs, colors, normals, sway } = swaying ? seaPlants : type === 'cobweb' ? web : isTranslucentBlock(type) ? glass : type === 'water' ? water : type === 'lava' ? lava : opaque;
      const face = FACES[faceIndex];
      const tile = TILE_LOOKUP[tileFor(type, faceIndex, facings.get(blockKey(x, y, z)) ?? 0)] ?? 0;
      const tx = tile % 4, ty = Math.floor(tile / 4);
      const waterDepth = type === 'water' ? SEA_LEVEL - heightAt(x, z) : 0;
      const waterTint = waterDepth <= 3 ? [1.18, 1.19, 1.04] : waterDepth <= 6 ? [.96, 1.04, 1.06] : [.78, .92, 1.08];
      for (const cornerIndex of TRIANGLES) {
        const [vx, vy, vz] = face.corners[cornerIndex];
        positions.push(x + bounds[0] + vx * (bounds[3] - bounds[0]), y + bounds[1] + vy * (bounds[4] - bounds[1]), z + bounds[2] + vz * (bounds[5] - bounds[2]));
        const [u, v] = UV[cornerIndex];
        uvs.push((tx + .02 + u * .96) / 4, 1 - (ty + .02 + (1 - v) * .96) / atlasRows);
        if (type === 'water') colors.push(face.shade * waterTint[0], face.shade * waterTint[1], face.shade * waterTint[2]);
        else if (type === 'lava') colors.push(1, 1, 1);
        else colors.push(face.shade, face.shade, face.shade);
        normals.push(...face.n);
        if (sway) sway.push(bounds[1] + vy * (bounds[4] - bounds[1]));
      }
    };
    const minX = cx * CHUNK_SIZE, minZ = cz * CHUNK_SIZE;
    for (let x = minX; x < minX + CHUNK_SIZE; x++) {
      for (let z = minZ; z < minZ + CHUNK_SIZE; z++) {
        const maxY = Math.max(heightAt(x, z) + 8, biomeAt(x, z) === 'ocean' ? SEA_LEVEL : MIN_Y, editedTop.get(`${x},${z}`) ?? MIN_Y);
        for (let y = MIN_Y; y <= Math.min(MAX_Y, maxY); y++) {
          const type = getBlock(x, y, z);
          if (!type || hiddenMotionBlocks.has(blockKey(x, y, z))) continue;
          if (type === 'water' && isFallingWater(x, y, z)) {
            // One tall curtain per vertical run avoids the visible seams of stacked cubes.
            if (!isFallingWater(x, y + 1, z)) {
              let bottomY = y;
              while (isFallingWater(x, bottomY - 1, z)) bottomY--;
              const flow = fluidFlows.get(blockKey(x, y, z)) || settledWater.get(blockKey(x, y, z)) || { origin: blockKey(x, y, z), level: 0 };
              const entry = FACING_STEPS.find(([dx, dz]) => {
                const neighbor = fluidFlows.get(blockKey(x + dx, y, z + dz)) || settledWater.get(blockKey(x + dx, y, z + dz));
                return getBlock(x + dx, y, z + dz) === 'water' &&
                  (!neighbor || neighbor.origin === flow.origin && neighbor.level < flow.level);
              });
              const bounds = entry?.[0] ? [.36, 0, .08, .64, y - bottomY + Math.max(.25, 1 - flow.level * .17), .92]
                : entry?.[1] ? [.08, 0, .36, .92, y - bottomY + Math.max(.25, 1 - flow.level * .17), .64]
                  : [.23, 0, .23, .77, y - bottomY + 1, .77];
              for (const faceIndex of [0, 1, 4, 5]) emitFace(x, bottomY, z, type, faceIndex, bounds);
              emitFace(x, bottomY, z, type, 2, bounds);
            }
            continue;
          }
          if (type === 'water' && y === SEA_LEVEL - 1 && getBlock(x, SEA_LEVEL, z) !== 'lily_pad') {
            const width = .08 + hash(x, z, 1258) * .08;
            if (!['water', 'seagrass', 'kelp', 'coral'].includes(getBlock(x - 1, y, z))) addFoam(x, z, x + width, z + 1);
            if (!['water', 'seagrass', 'kelp', 'coral'].includes(getBlock(x + 1, y, z))) addFoam(x + 1 - width, z, x + 1, z + 1);
            if (!['water', 'seagrass', 'kelp', 'coral'].includes(getBlock(x, y, z - 1))) addFoam(x, z, x + 1, z + width);
            if (!['water', 'seagrass', 'kelp', 'coral'].includes(getBlock(x, y, z + 1))) addFoam(x, z + 1 - width, x + 1, z + 1);
          }
          if (isShapedBlock(type)) {
            const facing = facings.get(blockKey(x, y, z)) ?? 0;
            shapedBoxes(type).forEach((bounds, partIndex) => {
              const texture = type === 'rail' || type === 'rail_curve' ? partIndex < (type === 'rail' ? 2 : 4) ? 'iron_block' : 'planks'
                : (type.startsWith('redstone_repeater') || type.startsWith('redstone_comparator')) ? partIndex === 0 ? 'stone' : type.endsWith('_on') ? 'redstone_wire' : 'redstone_lever'
                : ['poppy', 'dandelion', 'blue_orchid', 'tall_grass'].includes(type) && partIndex === 0 ? 'seagrass'
                : ['lavender', 'fern'].includes(type) && partIndex === 0 ? 'seagrass'
                : ['bush', 'berry_bush'].includes(type) ? partIndex === 0 ? 'sticks' : type
                : type === 'dry_bush' && partIndex === 0 ? 'sticks'
                : ['red_mushroom', 'brown_mushroom'].includes(type) && partIndex === 0 ? 'sand'
                  : type === 'campfire' && partIndex < 2 || type === 'torch' && partIndex === 0 ? 'wood'
                    : type === 'lantern' && partIndex === 0 ? 'iron_ore' : type === 'campfire' || type === 'lantern' ? 'torch' : type;
              for (let faceIndex = 0; faceIndex < FACES.length; faceIndex++) emitFace(x, y, z, texture, faceIndex, rotateBounds(bounds, facing));
            });
            continue;
          }
          for (let faceIndex = 0; faceIndex < FACES.length; faceIndex++) {
            const face = FACES[faceIndex];
            const neighbor = getBlock(x + face.n[0], y + face.n[1], z + face.n[2]);
            if (type === 'water' || type === 'lava') {
              if (neighbor === type && (type !== 'water' || faceIndex === 2 || faceIndex === 3 || waterHeight(x + face.n[0], y, z + face.n[2]) >= waterHeight(x, y, z))) continue;
              if (neighbor && neighbor !== type && !isTranslucentBlock(neighbor) && !isShapedBlock(neighbor)) continue;
            } else {
              if (neighbor && !isTranslucentBlock(neighbor) && neighbor !== 'water' && neighbor !== 'lava' && !isShapedBlock(neighbor)) continue;
              if (isTranslucentBlock(type) && neighbor && neighbor !== 'water' && neighbor !== 'lava' && !isShapedBlock(neighbor)) continue;
            }
            const height = type === 'water' ? waterHeight(x, y, z) : 1;
            const bottom = type === 'water' && neighbor === 'water' && faceIndex !== 2 && faceIndex !== 3
              ? waterHeight(x + face.n[0], y, z + face.n[2]) : 0;
            emitFace(x, y, z, type, faceIndex, [0, bottom, 0, 1, height, 1]);
          }
        }
      }
      yield;
    }
    return { opaque, glass, water, web, lava, seaPlants, foam };
  }

  function finishChunk(cx, cz, data) {
    const key = chunkKey(cx, cz);
    const old = chunks.get(key);
    if (old) { scene.remove(old); old.geometry.dispose(); }
    const oldGlass = glassChunks.get(key);
    if (oldGlass) { scene.remove(oldGlass); oldGlass.geometry.dispose(); glassChunks.delete(key); }
    const oldWater = waterChunks.get(key);
    if (oldWater) { scene.remove(oldWater); oldWater.geometry.dispose(); waterChunks.delete(key); }
    const oldWeb = webChunks.get(key);
    if (oldWeb) { scene.remove(oldWeb); oldWeb.geometry.dispose(); webChunks.delete(key); }
    const oldLava = lavaChunks.get(key);
    if (oldLava) { scene.remove(oldLava); oldLava.geometry.dispose(); lavaChunks.delete(key); }
    const oldFoam = foamChunks.get(key);
    if (oldFoam) { scene.remove(oldFoam); oldFoam.geometry.dispose(); foamChunks.delete(key); }
    const oldSeaPlants = seaPlantChunks.get(key);
    if (oldSeaPlants) { scene.remove(oldSeaPlants); oldSeaPlants.geometry.dispose(); seaPlantChunks.delete(key); }
    const makeGeometry = (faces) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(faces.positions, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(faces.uvs, 2));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(faces.colors, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(faces.normals, 3));
      if (faces.sway) geometry.setAttribute('swayWeight', new THREE.Float32BufferAttribute(faces.sway, 1));
      geometry.computeBoundingSphere();
      return geometry;
    };
    const mesh = new THREE.Mesh(makeGeometry(data.opaque), material);
    mesh.userData.chunk = { cx, cz };
    chunks.set(key, mesh);
    if (data.glass.positions.length) {
      const glassMesh = new THREE.Mesh(makeGeometry(data.glass), glassMaterial);
      glassMesh.userData.glassChunk = { cx, cz };
      glassMesh.renderOrder = 1;
      glassChunks.set(key, glassMesh);
      scene.add(glassMesh);
    }
    if (data.water.positions.length) {
      const waterMesh = new THREE.Mesh(makeGeometry(data.water), waterMaterial);
      waterMesh.userData.waterChunk = { cx, cz };
      waterMesh.renderOrder = 1;
      waterChunks.set(key, waterMesh);
      scene.add(waterMesh);
    }
    if (data.web.positions.length) {
      const webMesh = new THREE.Mesh(makeGeometry(data.web), webMaterial);
      webMesh.userData.webChunk = { cx, cz };
      webChunks.set(key, webMesh);
      scene.add(webMesh);
    }
    if (data.lava.positions.length) {
      const lavaMesh = new THREE.Mesh(makeGeometry(data.lava), lavaMaterial);
      lavaMesh.userData.lavaChunk = { cx, cz };
      lavaChunks.set(key, lavaMesh);
      scene.add(lavaMesh);
    }
    if (data.foam.length) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.foam, 3));
      geometry.computeVertexNormals();
      const foamMesh = new THREE.Mesh(geometry, foamMaterial);
      foamMesh.userData.foamChunk = { cx, cz };
      foamMesh.renderOrder = 2;
      foamChunks.set(key, foamMesh);
      scene.add(foamMesh);
    }
    if (data.seaPlants.positions.length) {
      const plantMesh = new THREE.Mesh(makeGeometry(data.seaPlants), seaPlantMaterial);
      plantMesh.userData.seaPlantChunk = { cx, cz };
      seaPlantChunks.set(key, plantMesh);
      scene.add(plantMesh);
    }
    dirty.delete(key);
    scene.add(mesh);
  }

  function buildChunk(cx, cz) {
    const job = generateChunk(cx, cz);
    let step = job.next();
    while (!step.done) step = job.next();
    finishChunk(cx, cz, step.value);
  }

  function processPending(budgetMs = 3) {
    const start = performance.now();
    while (performance.now() - start < budgetMs) {
      if (!activeJob) {
        const next = pending.shift();
        if (!next) return;
        if (chunks.has(chunkKey(next.cx, next.cz)) && !dirty.has(chunkKey(next.cx, next.cz))) continue;
        activeJob = { cx: next.cx, cz: next.cz, generator: generateChunk(next.cx, next.cz) };
      }
      const step = activeJob.generator.next();
      if (step.done) {
        finishChunk(activeJob.cx, activeJob.cz, step.value);
        activeJob = null;
      }
    }
  }

  function setCenter(x, z, immediate = false) {
    const cx = chunkCoord(x), cz = chunkCoord(z);
    if (centerChunk === chunkKey(cx, cz) && !immediate) return;
    centerChunk = chunkKey(cx, cz);
    activeJob = null;
    const wanted = [];
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++)
      wanted.push({ cx: cx + dx, cz: cz + dz, distance: dx * dx + dz * dz });
    wanted.sort((a, b) => a.distance - b.distance);
    pending = wanted.filter(({ cx: nx, cz: nz }) => !chunks.has(chunkKey(nx, nz)) || dirty.has(chunkKey(nx, nz)));
    for (const [key, mesh] of chunks) {
      const { cx: nx, cz: nz } = mesh.userData.chunk;
      if (Math.max(Math.abs(nx - cx), Math.abs(nz - cz)) > 4) {
        scene.remove(mesh); mesh.geometry.dispose(); chunks.delete(key); dirty.delete(key);
        const glassMesh = glassChunks.get(key);
        if (glassMesh) { scene.remove(glassMesh); glassMesh.geometry.dispose(); glassChunks.delete(key); }
        const waterMesh = waterChunks.get(key);
        if (waterMesh) { scene.remove(waterMesh); waterMesh.geometry.dispose(); waterChunks.delete(key); }
        const webMesh = webChunks.get(key);
        if (webMesh) { scene.remove(webMesh); webMesh.geometry.dispose(); webChunks.delete(key); }
        const lavaMesh = lavaChunks.get(key);
        if (lavaMesh) { scene.remove(lavaMesh); lavaMesh.geometry.dispose(); lavaChunks.delete(key); }
        const foamMesh = foamChunks.get(key);
        if (foamMesh) { scene.remove(foamMesh); foamMesh.geometry.dispose(); foamChunks.delete(key); }
        const plantMesh = seaPlantChunks.get(key);
        if (plantMesh) { scene.remove(plantMesh); plantMesh.geometry.dispose(); seaPlantChunks.delete(key); }
      }
    }
    if (immediate) for (let i = 0; i < 9; i++) {
      const next = pending.shift();
      if (next) buildChunk(next.cx, next.cz);
    }
  }

  // Move hooks from the earlier top-mounted layout onto a free lamp side.
  for (const [oldKey, type] of [...changes]) {
    if (type !== 'coat_rack') continue;
    const [x, y, z] = oldKey.split(',').map(Number);
    if (!['redstone_lamp', 'redstone_lamp_on'].includes(getBlock(x, y - 1, z)) ||
      !['sticky_piston', 'sticky_piston_extended'].includes(getBlock(x, y - 2, z))) continue;
    const pistonFacing = facings.get(blockKey(x, y - 2, z)) ?? 0;
    const directions = [pistonFacing, 0, 1, 2, 3].filter((direction, index, list) => list.indexOf(direction) === index);
    const direction = directions.find((candidate) => {
      const [dx, dz] = FACING_STEPS[candidate];
      return !getBlock(x + dx, y - 1, z + dz);
    });
    if (direction === undefined) continue;
    const [dx, dz] = FACING_STEPS[direction];
    const newKey = blockKey(x + dx, y - 1, z + dz);
    changes.set(oldKey, null);
    changes.set(newKey, 'coat_rack');
    facings.delete(oldKey);
    facings.set(newKey, direction);
    if (rackItems.has(oldKey)) { rackItems.set(newKey, rackItems.get(oldKey)); rackItems.delete(oldKey); }
    for (const link of [...hookLinks]) {
      if (!link.split('|').includes(oldKey)) continue;
      hookLinks.delete(link);
      hookLinks.add(link.split('|').map((key) => key === oldKey ? newKey : key).sort().join('|'));
    }
    const column = `${x + dx},${z + dz}`;
    editedTop.set(column, Math.max(y - 1, editedTop.get(column) ?? MIN_Y));
  }

  function rebuildLandscape(x, z) {
    heightCache.clear(); treeCache.clear(); treePresenceCache.clear(); villageCache.clear();
    for (const map of [chunks, glassChunks, waterChunks, webChunks, lavaChunks, foamChunks, seaPlantChunks]) {
      for (const mesh of map.values()) { scene.remove(mesh); mesh.geometry.dispose(); }
      map.clear();
    }
    for (const group of villagers.values()) scene.remove(group);
    villagers.clear();
    dirty.clear(); pending = []; activeJob = null; centerChunk = null;
    setCenter(x, z, true);
  }

  setCenter(initialPosition.x, initialPosition.z, true);
  for (const key of rackItems.keys()) updateRackDisplay(key);
  for (const key of hookLinks) updateLinkDisplay(key);
  for (const key of pistonClamps) updateClampDisplay(key);
  for (const key of clampLinks) updateClampLinkDisplay(key);

  return {
    getBlock,
    seaLevel: SEA_LEVEL,
    get terrainMode() { return terrainMode; },
    get vegetationEnabled() { return vegetationEnabled; },
    setTerrainMode(nextMode, x = initialPosition.x, z = initialPosition.z) {
      const selected = nextMode === 'flat' ? 'flat' : 'relief';
      if (selected === terrainMode) return false;
      terrainMode = selected;
      rebuildLandscape(x, z);
      return true;
    },
    setVegetationEnabled(enabled, x = initialPosition.x, z = initialPosition.z) {
      if (Boolean(enabled) === vegetationEnabled) return false;
      vegetationEnabled = Boolean(enabled);
      rebuildLandscape(x, z);
      return true;
    },
    rememberConstruction(x, y, z) {
      if (y < heightAt(x, z)) return;
      const origin = `${x},${z}`;
      constructionGround.set(origin, Math.min(constructionGround.get(origin) ?? MAX_Y, y));
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
        const rx = x + dx, rz = z + dz, key = `${rx},${rz}`;
        terrainClearance.set(key, Math.min(terrainClearance.get(key) ?? MAX_Y, y));
        heightCache.delete(key); treeCache.delete(key);
        const cx = chunkCoord(rx), cz = chunkCoord(rz), chunk = chunkKey(cx, cz);
        if (chunks.has(chunk) && !dirty.has(chunk)) { dirty.add(chunk); pending.unshift({ cx, cz }); }
      }
    },
    findOcean() {
      for (let radius = 0; radius <= 5; radius++)
        for (let gx = 1 - radius; gx <= 1 + radius; gx++) for (let gz = 1 - radius; gz <= 1 + radius; gz++) {
          if (Math.max(Math.abs(gx - 1), Math.abs(gz - 1)) !== radius) continue;
          const x = gx * 160 + 24, z = gz * 160 + 16;
          if (biomeAt(x, z) === 'ocean' && getBlock(x, SEA_LEVEL - 1, z) === 'water') return { x: x + .5, y: SEA_LEVEL + 2, z: z + .5 };
        }
      return null;
    },
    prepareArea(x, z) { setCenter(x, z, true); },
    getFacing(x, y, z) { return facings.get(blockKey(x, y, z)) ?? 0; },
    refreshRailsNear(x, y, z) {
      const railAt = (rx, rz) => ['rail', 'rail_curve'].includes(getBlock(rx, y, rz));
      const positions = [[x, z], ...FACING_STEPS.map(([dx, dz]) => [x + dx, z + dz])];
      let changed = 0;
      for (let pass = 0; pass < 2; pass++) for (const [rx, rz] of positions) {
        const current = getBlock(rx, y, rz);
        if (current !== 'rail' && current !== 'rail_curve') continue;
        const neighbors = FACING_STEPS.map(([dx, dz], direction) => railAt(rx + dx, rz + dz) ? direction : -1).filter((direction) => direction >= 0);
        let type = current, facing = this.getFacing(rx, y, rz);
        if (neighbors.length === 1 || neighbors.length === 2 && (neighbors[0] + 2) % 4 === neighbors[1]) {
          type = 'rail';
          facing = neighbors[0] % 2;
        } else if (neighbors.length === 2) {
          type = 'rail_curve';
          facing = [[0, 1], [1, 2], [2, 3], [0, 3]].findIndex((pair) => pair[0] === neighbors[0] && pair[1] === neighbors[1]);
        }
        if ((type !== current || facing !== this.getFacing(rx, y, rz)) && this.setBlock(rx, y, rz, type, facing)) changed++;
      }
      return changed;
    },
    isBubbleColumn(x, y, z) {
      x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
      if (!['water', 'seagrass', 'kelp', 'coral'].includes(getBlock(x, y, z))) return false;
      for (let depth = y - 1; depth > MIN_Y; depth--) {
        const below = getBlock(x, depth, z);
        if (below === 'soul_sand') return true;
        if (!['water', 'seagrass', 'kelp', 'coral'].includes(below)) return false;
      }
      return false;
    },
    getRackItem(x, y, z) { return getBlock(x, y, z) === 'coat_rack' ? rackItems.get(blockKey(x, y, z)) || null : null; },
    hasClamp(x, y, z) { return pistonClamps.has(blockKey(x, y, z)); },
    attachClamp(x, y, z) {
      const key = blockKey(x, y, z);
      if (!['sticky_piston', 'sticky_piston_extended'].includes(getBlock(x, y, z)) || pistonClamps.has(key)) return false;
      pistonClamps.add(key);
      updateClampDisplay(key);
      this.refreshRedstone();
      return true;
    },
    detachClamp(x, y, z) {
      const key = blockKey(x, y, z);
      if (!pistonClamps.delete(key)) return false;
      for (const link of [...clampLinks]) if (link.split('|').includes(key)) { clampLinks.delete(link); updateClampLinkDisplay(link); }
      updateClampDisplay(key);
      this.refreshRedstone();
      return true;
    },
    connectNearestClamp(x, y, z) {
      const source = blockKey(x, y, z);
      if (!pistonClamps.has(source)) return null;
      const [dx, dz] = FACING_STEPS[facings.get(source) ?? 0];
      const candidates = [...pistonClamps].filter((key) => key !== source).map((key) => {
        const [tx, ty, tz] = key.split(',').map(Number);
        const ax = tx - x, ay = ty - y, az = tz - z;
        const distance = Math.hypot(ax, ay, az);
        const aligned = Math.min(Math.abs(ax), Math.abs(az)) <= 1;
        const ahead = ax * dx + az * dz > 0;
        return { key, distance, aligned, ahead, height: Math.abs(ay) };
      }).filter((entry) => entry.aligned && entry.height <= 4 && entry.distance <= 12)
        .sort((a, b) => Number(b.ahead) - Number(a.ahead) || a.distance - b.distance);
      const target = candidates.find(({ key }) => !clampLinks.has([source, key].sort().join('|')));
      if (!target) return null;
      const link = [source, target.key].sort().join('|');
      clampLinks.add(link);
      updateClampLinkDisplay(link);
      if (mechanicalPhase < 0) mechanicalPhase = 0;
      this.refreshRedstone();
      return target.key.split(',').map(Number);
    },
    get clampLinkCount() { return clampLinks.size; },
    linkHooks(a, b) {
      if (!Array.isArray(a) || !Array.isArray(b) || a.length !== 3 || b.length !== 3 || a.some((value) => !Number.isInteger(value)) || b.some((value) => !Number.isInteger(value))) return false;
      if (a.every((value, index) => value === b[index]) || Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 12) return false;
      if (getBlock(...a) !== 'coat_rack' || getBlock(...b) !== 'coat_rack') return false;
      const key = [blockKey(...a), blockKey(...b)].sort().join('|');
      if (hookLinks.has(key)) return false;
      hookLinks.add(key);
      updateLinkDisplay(key);
      this.refreshRedstone();
      this.alignLinkedStairs(key);
      this.refreshRedstone();
      return true;
    },
    get hookLinkCount() { return hookLinks.size; },
    lastTripwireJoined: false,
    alignLinkedStairs(onlyLink = null) {
      let aligned = 0;
      for (const link of onlyLink ? [onlyLink] : hookLinks) {
        const pistons = link.split('|').map(pistonUnderHook);
        if (pistons.some((piston) => !piston) || pistons[0].y !== pistons[1].y) continue;
        const [a, b] = pistons;
        let facingA, facingB;
        if (a.z === b.z && Math.abs(a.x - b.x) >= 4) {
          facingA = a.x < b.x ? 1 : 3;
          facingB = a.x < b.x ? 3 : 1;
        } else if (a.x === b.x && Math.abs(a.z - b.z) >= 4) {
          facingA = a.z < b.z ? 0 : 2;
          facingB = a.z < b.z ? 2 : 0;
        } else continue;
        const plans = pistons.map((piston, index) => {
          if (getBlock(piston.x, piston.y, piston.z) !== 'sticky_piston') return null;
          const desiredFacing = index === 0 ? facingA : facingB;
          const [dx, dz] = FACING_STEPS[desiredFacing];
          const target = [piston.x + dx, piston.y, piston.z + dz];
          const [oldDx, oldDz] = FACING_STEPS[this.getFacing(piston.x, piston.y, piston.z)];
          const current = [piston.x + oldDx, piston.y, piston.z + oldDz];
          const targetType = getBlock(...target);
          const currentType = getBlock(...current);
          const stair = isStair(targetType) ? targetType : isStair(currentType) ? currentType : null;
          if (!stair || targetType && !isStair(targetType)) return null;
          const stairFacing = this.getFacing(...(isStair(targetType) ? target : current));
          return { piston, desiredFacing, target, current, stair, stairFacing, move: !isStair(targetType) };
        });
        if (plans.some((plan) => !plan)) continue;
        for (const plan of plans) {
          if (plan.move) this.setBlock(...plan.current, null);
          this.setBlock(...plan.target, plan.stair, plan.stairFacing);
          this.setBlock(plan.piston.x, plan.piston.y, plan.piston.z, 'sticky_piston', plan.desiredFacing);
        }
        aligned++;
      }
      return aligned;
    },
    putRackItem(x, y, z, id) {
      if (getBlock(x, y, z) !== 'coat_rack' || rackItems.has(blockKey(x, y, z)) || !ITEMS[id]) return false;
      const key = blockKey(x, y, z);
      rackItems.set(key, id);
      updateRackDisplay(key);
      return true;
    },
    takeRackItem(x, y, z) {
      const key = blockKey(x, y, z);
      if (getBlock(x, y, z) !== 'coat_rack' || !rackItems.has(key)) return null;
      const id = rackItems.get(key);
      rackItems.delete(key);
      updateRackDisplay(key);
      return id;
    },
    getSurfaceHeight: heightAt,
    getBiome: biomeAt,
    getBiomeName(x, z) { return BIOME_NAMES[biomeAt(x, z)]; },
    getChestInventory(x, y, z) {
      if (getBlock(x, y, z) !== 'chest') return null;
      const key = blockKey(x, y, z);
      if (!chests.has(key)) {
        const slots = Array(27).fill(null);
        if (!changes.has(key)) {
          const loot = ['bread', 'apple', 'coal', 'iron', 'raw_copper', 'planks', 'sandstone'];
          slots[0] = { id: 'bread', count: 2 + Math.floor(hash(x, z, 920) * 3) };
          slots[1] = { id: 'coal', count: 2 + Math.floor(hash(x, z, 921) * 4) };
          for (let i = 2; i < 7; i++) {
            const id = loot[Math.floor(hash(x + i, z, 922) * loot.length)];
            slots[i] = { id, count: id === 'iron' ? 1 : 1 + Math.floor(hash(x, z + i, 923) * 4) };
          }
          if (hash(x, z, 924) < .22) slots[7] = { id: 'diamond', count: 1 };
        }
        chests.set(key, slots);
      }
      return chests.get(key);
    },
    getDispenserInventory(x, y, z) {
      if (getBlock(x, y, z) !== 'dispenser') return null;
      const key = blockKey(x, y, z);
      if (!dispensers.has(key)) dispensers.set(key, Array(9).fill(null));
      return dispensers.get(key);
    },
    drainConstructionFlooding() {
      const bubbleWater = new Set();
      let restored = 0;
      for (const [key, type] of changes) {
        if (type !== 'soul_sand') continue;
        const [x, baseY, z] = key.split(',').map(Number);
        for (let y = baseY + 1; y <= MAX_Y; y++) {
          const waterKey = blockKey(x, y, z);
          const current = getBlock(x, y, z);
          if (dryConstructionCells.has(waterKey) && current === null) {
            dryConstructionCells.delete(waterKey);
            if (this.setBlock(x, y, z, 'water')) restored++;
          } else if (!['water', 'seagrass', 'kelp', 'coral'].includes(current)) break;
          bubbleWater.add(waterKey);
        }
      }
      const wallsByLevel = new Map();
      for (const [key, type] of changes) {
        if (!type || ['water', 'lava'].includes(type) || isPassableBlock(type) && !type.startsWith('wooden_door')) continue;
        const [x, y, z] = key.split(',').map(Number);
        if (!wallsByLevel.has(y)) wallsByLevel.set(y, new Set());
        wallsByLevel.get(y).add(`${x},${z}`);
      }
      const isFlood = (x, y, z) => ['water', 'seagrass', 'kelp', 'coral'].includes(getBlock(x, y, z));
      let drained = 0;
      for (const [y, walls] of wallsByLevel) {
        const remaining = new Set(walls);
        while (remaining.size) {
          const start = remaining.values().next().value;
          remaining.delete(start);
          const group = [start.split(',').map(Number)];
          for (let i = 0; i < group.length; i++) {
            const [gx, gz] = group[i];
            for (let dx = -8; dx <= 8; dx++) for (let dz = -8; dz <= 8; dz++) {
              const other = `${gx + dx},${gz + dz}`;
              if (remaining.delete(other)) group.push([gx + dx, gz + dz]);
            }
          }
          if (group.length < 6) continue;
          const xs = group.map(([x]) => x), zs = group.map(([, z]) => z);
          const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
          if (maxX - minX < 2 || maxZ - minZ < 2 || maxX - minX > 96 || maxZ - minZ > 96) continue;
          const groupWalls = new Set(group.map(([x, z]) => `${x},${z}`));
          const insideWalls = (x, z) => FACING_STEPS.every(([dx, dz]) => {
            for (let distance = 1; distance <= 32; distance++) {
              const nx = x + dx * distance, nz = z + dz * distance;
              if (nx < minX || nx > maxX || nz < minZ || nz > maxZ) return false;
              if (groupWalls.has(`${nx},${nz}`)) return true;
              if ((nx === minX || nx === maxX || nz === minZ || nz === maxZ) &&
                groupWalls.has(`${nx + dz},${nz - dx}`) && groupWalls.has(`${nx - dz},${nz + dx}`)) return true;
            }
            return false;
          });
          const visited = new Set();
          for (let x = minX + 1; x < maxX; x++) for (let z = minZ + 1; z < maxZ; z++) {
            if (!isFlood(x, y, z) || visited.has(`${x},${z}`)) continue;
            const water = [[x, z]];
            visited.add(`${x},${z}`);
            let open = false;
            for (let i = 0; i < water.length; i++) {
              const [wx, wz] = water[i];
              for (const [dx, dz] of FACING_STEPS) {
                const nx = wx + dx, nz = wz + dz;
                if (nx <= minX || nx >= maxX || nz <= minZ || nz >= maxZ) { if (isFlood(nx, y, nz)) open = true; continue; }
                const next = `${nx},${nz}`;
                if (isFlood(nx, y, nz) && !visited.has(next)) { visited.add(next); water.push([nx, nz]); }
              }
            }
            for (const [wx, wz] of water) {
              if (bubbleWater.has(blockKey(wx, y, wz))) continue;
              if (open && !insideWalls(wx, wz)) continue;
              if (this.setBlock(wx, y, wz, null)) { dryConstructionCells.add(blockKey(wx, y, wz)); drained++; }
            }
          }
        }
      }
      return drained + restored;
    },
    drainGlassFlooding() { return this.drainConstructionFlooding(); },
    drainDispenserEvents() { return dispenserEvents.splice(0); },
    activateDispenser(x, y, z) {
      const slots = this.getDispenserInventory(x, y, z);
      const index = slots?.findIndex((stack) => stack?.count > 0) ?? -1;
      if (index < 0) return false;
      const id = slots[index].id;
      const facing = this.getFacing(x, y, z);
      const [dx, dz] = FACING_STEPS[facing];
      const front = [x + dx, y, z + dz];
      const event = { x, y, z, facing, id };
      let output = id === 'arrow' ? 'arrow' : ITEMS[id]?.spawn ? 'spawn' : 'drop';
      if (id === 'water_bucket' || id === 'lava_bucket') {
        if (getBlock(...front) || !this.setBlock(...front, id === 'water_bucket' ? 'water' : 'lava')) return false;
        output = 'bucket';
      } else if (ITEMS[id]?.placeable && BLOCKS[id] && !['bed', 'wooden_door', 'coat_rack', 'dispenser'].includes(id)) {
        if (getBlock(...front) || !this.setBlock(...front, id, facing)) return false;
        output = 'block';
      }
      if (--slots[index].count === 0) slots[index] = null;
      if (output === 'bucket') {
        const bucketSlot = slots.find((stack) => stack?.id === 'bucket' && stack.count < 64);
        if (bucketSlot) bucketSlot.count++;
        else {
          const empty = slots.findIndex((stack) => !stack);
          if (empty >= 0) slots[empty] = { id: 'bucket', count: 1 };
          else dispenserEvents.push({ ...event, id: 'bucket', output: 'drop' });
        }
      }
      dispenserEvents.push({ ...event, output });
      return true;
    },
    stepPhysics() {
      let changed = 0;
      for (const origin of removedFluidSources) {
        removedFluidSources.delete(origin);
        for (const [key, state] of [...fluidFlows]) {
          if (state.origin !== origin) continue;
          const [x, y, z] = key.split(',').map(Number);
          if (this.setBlock(x, y, z, null)) changed++;
        }
      }
      const falling = [...pendingFalling].slice(0, 64);
      for (const key of falling) {
        pendingFalling.delete(key);
        const [x, y, z] = key.split(',').map(Number);
        const type = getBlock(x, y, z);
        if (!FALLING_BLOCKS.has(type) || y <= MIN_Y + 1) continue;
        const below = getBlock(x, y - 1, z);
        if (below && !REPLACEABLE_PHYSICS.has(below)) continue;
        this.setBlock(x, y, z, null);
        this.setBlock(x, y - 1, z, type);
        changed++;
      }
      const fluids = [...activeFluids].slice(0, 48);
      for (const key of fluids) {
        activeFluids.delete(key);
        const [x, y, z] = key.split(',').map(Number);
        const type = getBlock(x, y, z);
        if (type !== 'water' && type !== 'lava') continue;
        const state = fluidFlows.get(key) || { origin: key, level: 0 };
        if (!fluidSources.has(state.origin)) continue;
        const flowInto = (nx, ny, nz, level) => {
          if (ny <= MIN_Y || ny > MAX_Y) return false;
          if (type === 'water' && dryConstructionCells.has(blockKey(nx, ny, nz))) return false;
          const other = getBlock(nx, ny, nz);
          if (other === (type === 'water' ? 'lava' : 'water')) {
            if (this.setBlock(nx, ny, nz, type === 'lava' && state.level === 0 ? 'obsidian' : 'cobble')) changed++;
            return false;
          }
          if (other && !REPLACEABLE_PHYSICS.has(other)) return false;
          if (fluidFlows.size >= MAX_FLOW_CELLS) return false;
          if (this.setBlock(nx, ny, nz, type, 0, { origin: state.origin, level })) { changed++; return true; }
          return false;
        };
        if (flowInto(x, y - 1, z, 0)) { activeFluids.add(key); continue; }
        if (state.level >= (type === 'water' ? 4 : 2)) continue;
        let directions = FACING_STEPS;
        if (type === 'water' && !getBlock(x, y + 1, z)) {
          const remaining = 4 - state.level;
          const routes = FACING_STEPS.map(([dx, dz]) => {
            const firstX = x + dx, firstZ = z + dz;
            const first = getBlock(firstX, y, firstZ);
            if (first && first !== 'water' && !REPLACEABLE_PHYSICS.has(first) || dryConstructionCells.has(blockKey(firstX, y, firstZ))) return Infinity;
            const seen = new Set([key]);
            const queue = [[firstX, firstZ, 1]];
            for (let i = 0; i < queue.length; i++) {
              const [px, pz, distance] = queue[i];
              const at = blockKey(px, y, pz);
              if (seen.has(at)) continue;
              seen.add(at);
              const below = getBlock(px, y - 1, pz);
              if (!below || REPLACEABLE_PHYSICS.has(below)) return distance;
              if (distance >= remaining) continue;
              for (const [sx, sz] of FACING_STEPS) {
                const nx = px + sx, nz = pz + sz;
                const next = getBlock(nx, y, nz);
                if ((!next || next === 'water' || REPLACEABLE_PHYSICS.has(next)) && !dryConstructionCells.has(blockKey(nx, y, nz))) queue.push([nx, nz, distance + 1]);
              }
            }
            return Infinity;
          });
          const nearest = Math.min(...routes);
          if (Number.isFinite(nearest)) directions = FACING_STEPS.filter((_, index) => routes[index] === nearest);
        }
        for (const [dx, dz] of directions) flowInto(x + dx, y, z + dz, state.level + 1);
      }
      return changed;
    },
    get loadedChunkCount() { return chunks.size; },
    get chunkCoordinates() { return centerChunk; },
    hasBlockNear(type, position, radius = 4) {
      for (let x = Math.floor(position.x - radius); x <= Math.floor(position.x + radius); x++)
        for (let y = Math.floor(position.y - 2); y <= Math.floor(position.y + 3); y++)
          for (let z = Math.floor(position.z - radius); z <= Math.floor(position.z + radius); z++)
            if (getBlock(x, y, z) === type && Math.hypot(x + .5 - position.x, z + .5 - position.z) <= radius) return true;
      return false;
    },
    setBlock(x, y, z, type, facing = 0, flowState = null) {
      if (![x, y, z].every(Number.isInteger) || y <= MIN_Y || y > MAX_Y || (type && !BLOCKS[type]) || type === 'bedrock') return false;
      const key = blockKey(x, y, z);
      const direction = isDirectionalBlock(type) ? facing & 3 : 0;
      const oldType = getBlock(x, y, z);
      if (oldType === type && (facings.get(key) ?? 0) === direction) return false;
      if (type === 'water' && !flowState) dryConstructionCells.delete(key);
      if (fluidSources.delete(key)) {
        if (oldType === 'water') {
          for (const [flowKey, state] of fluidFlows) {
            if (state.origin !== key) continue;
            settledWater.set(flowKey, state);
            fluidFlows.delete(flowKey);
            activeFluids.delete(flowKey);
          }
        } else removedFluidSources.add(key);
      }
      fluidFlows.delete(key);
      settledWater.delete(key);
      activeFluids.delete(key);
      if (oldType === 'chest' && type !== 'chest') chests.delete(key);
      if (oldType === 'dispenser' && type !== 'dispenser') { dispensers.delete(key); poweredDispensers.delete(key); }
      if (oldType === 'redstone_button_on' && type !== 'redstone_button_on') buttonUntil.delete(key);
      if ((oldType?.startsWith('redstone_repeater') || oldType?.startsWith('redstone_comparator')) &&
        !(type?.startsWith('redstone_repeater') || type?.startsWith('redstone_comparator'))) {
        redstoneControls.delete(key); comparatorOutputs.delete(key); pendingRedstone.delete(key);
      }
      if (oldType === 'coat_rack' && type !== 'coat_rack') {
        rackItems.delete(key);
        for (const linkKey of [...hookLinks]) if (linkKey.split('|').includes(key)) { hookLinks.delete(linkKey); activeHookLinks.delete(linkKey); occupiedHookLinks.delete(linkKey); updateLinkDisplay(linkKey); }
      }
      if (['sticky_piston', 'sticky_piston_extended'].includes(oldType) && !['sticky_piston', 'sticky_piston_extended'].includes(type)) {
        pistonClamps.delete(key);
        for (const link of [...clampLinks]) if (link.split('|').includes(key)) { clampLinks.delete(link); updateClampLinkDisplay(link); }
      }
      changes.set(key, type);
      if (type === 'water' || type === 'lava') {
        if (flowState) fluidFlows.set(key, flowState);
        else fluidSources.add(key);
        activeFluids.add(key);
      }
      if (FALLING_BLOCKS.has(type)) pendingFalling.add(key);
      const aboveKey = blockKey(x, y + 1, z);
      if (FALLING_BLOCKS.has(getBlock(x, y + 1, z))) pendingFalling.add(aboveKey);
      for (const [dx, dy, dz] of REDSTONE_STEPS) {
        const neighborKey = blockKey(x + dx, y + dy, z + dz);
        if (fluidSources.has(neighborKey) || fluidFlows.has(neighborKey)) activeFluids.add(neighborKey);
      }
      if (LIGHT_BLOCKS.has(type)) lightSources.set(key, { position: [x, y, z], type });
      else lightSources.delete(key);
      if (isDirectionalBlock(type)) facings.set(key, direction);
      else facings.delete(key);
      if (oldType === 'coat_rack' || type === 'coat_rack') updateRackDisplay(key);
      if (['sticky_piston', 'sticky_piston_extended'].includes(oldType) || ['sticky_piston', 'sticky_piston_extended'].includes(type)) updateClampDisplay(key);
      if (['sticky_piston', 'sticky_piston_extended'].includes(type)) for (const link of clampLinks) if (link.split('|').includes(key)) updateClampLinkDisplay(link);
      if (type) {
        const column = `${x},${z}`;
        editedTop.set(column, Math.max(y, editedTop.get(column) ?? MIN_Y));
      }
      const cx = chunkCoord(x), cz = chunkCoord(z);
      const localX = x - cx * CHUNK_SIZE, localZ = z - cz * CHUNK_SIZE;
      if (activeJob) { pending.unshift({ cx: activeJob.cx, cz: activeJob.cz }); activeJob = null; }
      const queueRebuild = (rx, rz) => {
        const key = chunkKey(rx, rz);
        if (!chunks.has(key)) return;
        dirty.add(key);
        pending = pending.filter((entry) => entry.cx !== rx || entry.cz !== rz);
        pending.unshift({ cx: rx, cz: rz });
      };
      queueRebuild(cx, cz);
      if (localX === 0) queueRebuild(cx - 1, cz);
      if (localX === CHUNK_SIZE - 1) queueRebuild(cx + 1, cz);
      if (localZ === 0) queueRebuild(cx, cz - 1);
      if (localZ === CHUNK_SIZE - 1) queueRebuild(cx, cz + 1);
      return true;
    },
    placeDoor(x, y, z, facing = 0) {
      if (y >= MAX_Y || getBlock(x, y, z) || getBlock(x, y + 1, z)) return false;
      this.setBlock(x, y, z, 'wooden_door', facing);
      this.setBlock(x, y + 1, z, 'wooden_door_top', facing);
      return true;
    },
    placeBed(x, y, z, facing = 0) {
      const [dx, dz] = FACING_STEPS[facing & 3];
      if (getBlock(x, y, z) || getBlock(x + dx, y, z + dz) || isPassableBlock(getBlock(x, y - 1, z)) || isPassableBlock(getBlock(x + dx, y - 1, z + dz))) return false;
      this.setBlock(x, y, z, 'bed', facing);
      this.setBlock(x + dx, y, z + dz, 'bed_head', facing);
      return true;
    },
    removeBed(x, y, z) {
      const type = getBlock(x, y, z);
      if (type !== 'bed' && type !== 'bed_head') return false;
      const [dx, dz] = FACING_STEPS[this.getFacing(x, y, z)];
      const fx = type === 'bed_head' ? x - dx : x;
      const fz = type === 'bed_head' ? z - dz : z;
      if (getBlock(fx, y, fz) === 'bed') this.setBlock(fx, y, fz, null);
      if (getBlock(fx + dx, y, fz + dz) === 'bed_head') this.setBlock(fx + dx, y, fz + dz, null);
      return true;
    },
    toggleDoor(x, y, z) {
      const type = getBlock(x, y, z);
      if (!type?.startsWith('wooden_door')) return false;
      const bottomY = type.includes('_top') ? y - 1 : y;
      const open = getBlock(x, bottomY, z) === 'wooden_door';
      const facing = this.getFacing(x, bottomY, z);
      this.setBlock(x, bottomY, z, open ? 'wooden_door_open' : 'wooden_door', facing);
      this.setBlock(x, bottomY + 1, z, open ? 'wooden_door_top_open' : 'wooden_door_top', facing);
      return true;
    },
    toggleOpenable(x, y, z) {
      const type = getBlock(x, y, z);
      const base = type?.endsWith('_open') ? type.slice(0, -5) : type;
      if (!OPENABLE_BLOCKS.includes(base)) return false;
      return this.setBlock(x, y, z, type === base ? `${base}_open` : base, this.getFacing(x, y, z));
    },
    toggleLever(x, y, z) {
      const type = getBlock(x, y, z);
      if (type !== 'redstone_lever' && type !== 'redstone_lever_on') return false;
      this.setBlock(x, y, z, type === 'redstone_lever' ? 'redstone_lever_on' : 'redstone_lever');
      this.refreshRedstone();
      return true;
    },
    pressButton(x, y, z) {
      const type = getBlock(x, y, z);
      if (type !== 'redstone_button' && type !== 'redstone_button_on') return false;
      const key = blockKey(x, y, z);
      this.setBlock(x, y, z, 'redstone_button_on');
      buttonUntil.set(key, animationTime + 1);
      this.refreshRedstone();
      return true;
    },
    getRedstoneControl(x, y, z) {
      const type = getBlock(x, y, z);
      if (!type?.startsWith('redstone_repeater') && !type?.startsWith('redstone_comparator')) return null;
      return { override: 'auto', delay: 1, subtract: false, ...(redstoneControls.get(blockKey(x, y, z)) || {}) };
    },
    interactRedstoneComponent(x, y, z, adjust = false) {
      const type = getBlock(x, y, z);
      if (!type?.startsWith('redstone_repeater') && !type?.startsWith('redstone_comparator')) return null;
      const key = blockKey(x, y, z);
      const control = this.getRedstoneControl(x, y, z);
      if (adjust) {
        if (type.startsWith('redstone_repeater')) control.delay = control.delay % 4 + 1;
        else control.subtract = !control.subtract;
      } else control.override = { auto: 'on', on: 'off', off: 'auto' }[control.override];
      redstoneControls.set(key, control);
      if (control.override !== 'auto') {
        pendingRedstone.delete(key);
        if (type.startsWith('redstone_comparator')) {
          if (control.override === 'on') comparatorOutputs.set(key, 15);
          else comparatorOutputs.delete(key);
        }
        this.setBlock(x, y, z, `${type.replace(/_on$/, '')}${control.override === 'on' ? '_on' : ''}`, this.getFacing(x, y, z));
      }
      this.refreshRedstone();
      return control;
    },
    removePiston(x, y, z) {
      const type = getBlock(x, y, z);
      if (!['sticky_piston', 'sticky_piston_extended', 'piston_head'].includes(type)) return false;
      const facing = this.getFacing(x, y, z);
      const [dx, dz] = FACING_STEPS[facing];
      const bx = type === 'piston_head' ? x - dx : x;
      const bz = type === 'piston_head' ? z - dz : z;
      if (!['sticky_piston', 'sticky_piston_extended'].includes(getBlock(bx, y, bz))) return false;
      if (getBlock(bx + dx, y, bz + dz) === 'piston_head') this.setBlock(bx + dx, y, bz + dz, null);
      this.setBlock(bx, y, bz, null);
      return true;
    },
    refreshRedstone() {
      const powered = new Set();
      const wirePower = new Map();
      const conductorPower = new Map();
      const queue = [];
      const isConductor = (type) => type && !isPassableBlock(type) && !isGlassBlock(type) &&
        !['redstone_lamp', 'redstone_lamp_on', 'sticky_piston', 'sticky_piston_extended', 'piston_head', 'dispenser', 'redstone_block', 'chest', 'bedrock'].includes(type) &&
        !type.startsWith('wooden_door');
      const sourcePower = (x, y, z, tx, ty, tz) => {
        const type = getBlock(x, y, z);
        if (['redstone_block', 'redstone_lever_on', 'redstone_button_on', 'stone_pressure_plate_on'].includes(type)) return 15;
        if (type === 'redstone_repeater_on' || type === 'redstone_comparator_on') {
          const [dx, dz] = FACING_STEPS[facings.get(blockKey(x, y, z)) ?? 0];
          if (x + dx !== tx || y !== ty || z + dz !== tz) return 0;
          return type === 'redstone_repeater_on' ? 15 : comparatorOutputs.get(blockKey(x, y, z)) || 15;
        }
        return 0;
      };
      const sendWire = (x, y, z, strength) => {
        if (getBlock(x, y, z) !== 'redstone_wire' || strength <= (wirePower.get(blockKey(x, y, z)) || 0)) return;
        wirePower.set(blockKey(x, y, z), strength);
        queue.push([x, y, z, strength]);
      };
      const sendConductor = (x, y, z, strength) => {
        const key = blockKey(x, y, z);
        if (!isConductor(getBlock(x, y, z)) || strength <= (conductorPower.get(key) || 0)) return;
        conductorPower.set(key, strength);
        for (const [dx, dy, dz] of REDSTONE_STEPS) sendWire(x + dx, y + dy, z + dz, strength - 1);
      };
      for (const [key, type] of changes) {
        if (!['redstone_block', 'redstone_lever_on', 'redstone_button_on', 'stone_pressure_plate_on', 'redstone_repeater_on', 'redstone_comparator_on'].includes(type)) continue;
        const [x, y, z] = key.split(',').map(Number);
        for (const [dx, dy, dz] of REDSTONE_STEPS) {
          const nx = x + dx, ny = y + dy, nz = z + dz;
          const strength = sourcePower(x, y, z, nx, ny, nz);
          sendWire(nx, ny, nz, strength);
          sendConductor(nx, ny, nz, strength);
        }
      }
      for (let index = 0; index < queue.length; index++) {
        const [x, y, z, strength] = queue[index];
        if (strength !== wirePower.get(blockKey(x, y, z)) || strength <= 1) continue;
        for (const [dx, dy, dz] of REDSTONE_STEPS) {
          sendWire(x + dx, y + dy, z + dz, strength - 1);
          sendConductor(x + dx, y + dy, z + dz, strength - 1);
        }
      }
      const signalAt = (x, y, z, tx, ty, tz) => getBlock(x, y, z) === 'redstone_wire'
        ? wirePower.get(blockKey(x, y, z)) || 0 : Math.max(conductorPower.get(blockKey(x, y, z)) || 0, sourcePower(x, y, z, tx, ty, tz));
      const adjacentSignal = (x, y, z) => Math.max(0, ...REDSTONE_STEPS.map(([dx, dy, dz]) => signalAt(x + dx, y + dy, z + dz, x, y, z)));
      for (const [key, type] of changes) {
        if (!['redstone_lamp', 'redstone_lamp_on', 'sticky_piston', 'sticky_piston_extended', 'dispenser'].includes(type)) continue;
        const [x, y, z] = key.split(',').map(Number);
        if (adjacentSignal(x, y, z)) powered.add(key);
      }
      for (const [key, type] of changes) {
        if (!type?.startsWith('redstone_repeater') && !type?.startsWith('redstone_comparator')) continue;
        const [x, y, z] = key.split(',').map(Number);
        const [dx, dz] = FACING_STEPS[facings.get(key) ?? 0];
        const rearX = x - dx, rearZ = z - dz;
        const control = this.getRedstoneControl(x, y, z);
        let rear = signalAt(rearX, y, rearZ, x, y, z);
        if (type.startsWith('redstone_comparator') && ['chest', 'dispenser'].includes(getBlock(rearX, y, rearZ))) {
          const slots = getBlock(rearX, y, rearZ) === 'chest' ? chests.get(blockKey(rearX, y, rearZ)) : dispensers.get(blockKey(rearX, y, rearZ));
          const fullness = (slots || []).reduce((sum, stack) => sum + Math.min(64, stack?.count || 0), 0) / ((getBlock(rearX, y, rearZ) === 'chest' ? 27 : 9) * 64);
          rear = fullness > 0 ? Math.max(1, Math.floor(1 + 14 * fullness)) : 0;
        }
        const sides = type.startsWith('redstone_comparator') ? Math.max(
          signalAt(x + dz, y, z - dx, x, y, z), signalAt(x - dz, y, z + dx, x, y, z)) : 0;
        const wanted = control.override === 'on' ? 15 : control.override === 'off' ? 0
          : type.startsWith('redstone_repeater') ? (rear ? 15 : 0)
            : control.subtract ? Math.max(0, rear - sides) : rear >= sides ? rear : 0;
        const current = type.endsWith('_on') ? type.startsWith('redstone_repeater') ? 15 : comparatorOutputs.get(key) || 15 : 0;
        if (wanted === current) { pendingRedstone.delete(key); continue; }
        const pending = pendingRedstone.get(key);
        if (!pending || pending.strength !== wanted) pendingRedstone.set(key, { strength: wanted, at: animationTime + (type.startsWith('redstone_repeater') ? control.delay : 1) * .1 });
      }
      const hookPistons = new Set([...hookLinks].flatMap((link) => link.split('|').map(pistonUnderHook).filter(Boolean).map((piston) => piston.key)));
      for (const key of hookPistons) powered.delete(key);
      const linkedPistons = new Set([...clampLinks].flatMap((link) => link.split('|')));
      [...linkedPistons].sort().forEach((key, index) => {
        if ((mechanicalPhase + index) % 2 !== 0 || !pistonClamps.has(key) || hookPistons.has(key)) return;
        const [x, y, z] = key.split(',').map(Number);
        if (['redstone_lamp', 'redstone_lamp_on'].includes(getBlock(x, y + 1, z))) powered.add(blockKey(x, y + 1, z));
        powered.add(key);
      });
      for (const link of hookLinks) {
        for (const key of link.split('|')) {
          const [x, y, z] = key.split(',').map(Number);
          const [dx, dz] = FACING_STEPS[facings.get(key) ?? 0];
          const lx = x - dx, lz = z - dz;
          const pistonKey = blockKey(lx, y - 1, lz);
          if (getBlock(x, y, z) !== 'coat_rack' || !['redstone_lamp', 'redstone_lamp_on'].includes(getBlock(lx, y, lz)) ||
            !['sticky_piston', 'sticky_piston_extended'].includes(getBlock(lx, y - 1, lz))) continue;
          powered.add(blockKey(lx, y, lz));
          if (activeHookLinks.has(link)) powered.add(pistonKey);
        }
      }
      const devices = [...changes].filter(([, type]) => ['redstone_lamp', 'redstone_lamp_on', 'sticky_piston', 'sticky_piston_extended'].includes(type));
      const movable = (type) => type && type !== 'bedrock' && !isPassableBlock(type) &&
        !['chest', 'dispenser', 'bed', 'bed_head', 'piston_head', 'redstone_block', 'redstone_lamp', 'redstone_lamp_on', 'sticky_piston', 'sticky_piston_extended'].includes(type) &&
        !type.startsWith('wooden_door');
      const stickyMove = (origin, dx, dz) => {
        if (!isStickyBlock(getBlock(...origin))) return null;
        const group = new Map();
        const queue = [origin];
        const add = (point) => {
          const key = blockKey(...point);
          if (group.has(key)) return true;
          const type = getBlock(...point);
          if (!movable(type)) return false;
          if (group.size >= 12) return false;
          group.set(key, { point, type, facing: this.getFacing(...point) });
          queue.push(point);
          return true;
        };
        queue.length = 0;
        if (!add(origin)) return null;
        for (let index = 0; index < queue.length; index++) {
          const [bx, by, bz] = queue[index];
          if (isStickyBlock(getBlock(bx, by, bz))) {
            for (const [ox, oy, oz] of REDSTONE_STEPS) {
              const neighbor = [bx + ox, by + oy, bz + oz];
              if (movable(getBlock(...neighbor)) && !add(neighbor)) return null;
            }
          }
          const destination = [bx + dx, by, bz + dz];
          if (destination[1] <= MIN_Y || destination[1] > MAX_Y) return null;
          if (getBlock(...destination) && !group.has(blockKey(...destination)) && !add(destination)) return null;
        }
        return [...group.values()];
      };
      const applyStickyMove = (group, dx, dz) => {
        for (const { point, type, facing } of group) if (isStair(type)) startPistonMotion(type, facing, point, [point[0] + dx, point[1], point[2] + dz], true);
        for (const { point } of group) this.setBlock(...point, null);
        for (const { point, type, facing } of group) this.setBlock(point[0] + dx, point[1], point[2] + dz, type, facing);
      };
      for (const [key, type] of devices) {
        if (!type.startsWith('redstone_lamp')) continue;
        const [x, y, z] = key.split(',').map(Number);
        const wanted = powered.has(key) ? 'redstone_lamp_on' : 'redstone_lamp';
        if (type !== wanted) this.setBlock(x, y, z, wanted);
      }
      for (const [key, type] of devices) {
        if (!type.startsWith('sticky_piston')) continue;
        const [x, y, z] = key.split(',').map(Number);
        const facing = this.getFacing(x, y, z);
        const [dx, dz] = FACING_STEPS[facing];
        const front = [x + dx, y, z + dz];
        const beyond = [x + dx * 2, y, z + dz * 2];
        if (powered.has(key) && type === 'sticky_piston') {
          const pushed = getBlock(...front);
          const stickyGroup = isStickyBlock(pushed) ? stickyMove(front, dx, dz) : null;
          if (pushed && (!movable(pushed) || (isStickyBlock(pushed) ? !stickyGroup : getBlock(...beyond)))) continue;
          if (isStair(pushed)) startPistonMotion(pushed, this.getFacing(...front), front, beyond, true);
          startPistonMotion('piston_head', facing, [x, y, z], front, true);
          if (stickyGroup) applyStickyMove(stickyGroup, dx, dz);
          else if (pushed) { this.setBlock(...beyond, pushed, this.getFacing(...front)); this.setBlock(...front, null); }
          this.setBlock(x, y, z, 'sticky_piston_extended', facing);
          this.setBlock(...front, 'piston_head', facing);
        } else if (!powered.has(key) && type === 'sticky_piston_extended') {
          if (getBlock(...front) === 'piston_head') {
            startPistonMotion('piston_head', facing, front, [x, y, z]);
            this.setBlock(...front, null);
          }
          const pulled = getBlock(...beyond);
          const stickyGroup = isStickyBlock(pulled) ? stickyMove(beyond, -dx, -dz) : null;
          if (movable(pulled) && !getBlock(...front) && (!isStickyBlock(pulled) || stickyGroup)) {
            if (isStair(pulled)) startPistonMotion(pulled, this.getFacing(...beyond), beyond, front, true);
            if (stickyGroup) applyStickyMove(stickyGroup, -dx, -dz);
            else { this.setBlock(...front, pulled, this.getFacing(...beyond)); this.setBlock(...beyond, null); }
          }
          this.setBlock(x, y, z, 'sticky_piston', facing);
        }
      }
      for (const [key, type] of changes) {
        if (type !== 'dispenser') continue;
        if (powered.has(key)) {
          if (!poweredDispensers.has(key)) { poweredDispensers.add(key); this.activateDispenser(...key.split(',').map(Number)); }
        } else poweredDispensers.delete(key);
      }
    },
    removeDoor(x, y, z) {
      const type = getBlock(x, y, z);
      if (!type?.startsWith('wooden_door')) return false;
      const bottomY = type.includes('_top') ? y - 1 : y;
      this.setBlock(x, bottomY, z, null);
      this.setBlock(x, bottomY + 1, z, null);
      return true;
    },
    update(x, z, time = 0, dayFraction = .22, playerY = heightAt(Math.floor(x), Math.floor(z)), entities = []) {
      animationTime = time;
      let componentChanged = false;
      for (const [key, pending] of [...pendingRedstone]) {
        if (time < pending.at) continue;
        pendingRedstone.delete(key);
        const [bx, by, bz] = key.split(',').map(Number);
        const type = getBlock(bx, by, bz);
        if (!type?.startsWith('redstone_repeater') && !type?.startsWith('redstone_comparator')) continue;
        if (type.startsWith('redstone_comparator')) {
          if (pending.strength) comparatorOutputs.set(key, pending.strength);
          else comparatorOutputs.delete(key);
        }
        this.setBlock(bx, by, bz, `${type.replace(/_on$/, '')}${pending.strength ? '_on' : ''}`, this.getFacing(bx, by, bz));
        componentChanged = true;
      }
      if (componentChanged) this.refreshRedstone();
      if (time - lastPhysicsTime >= .12) { this.stepPhysics(); lastPhysicsTime = time; }
      updatePistonMotions(time);
      setCenter(x, z);
      processPending();
      if (!redstoneInitialized && hookLinks.size) { this.refreshRedstone(); this.alignLinkedStairs(); }
      let redstoneChanged = !redstoneInitialized;
      redstoneInitialized = true;
      let tripwireTriggered = false;
      const triggeredLinks = [];
      const actors = [{ id: 'player', x, y: playerY, z },
        ...entities.filter((entity) => entity && typeof entity.id === 'string' &&
          [entity.x, entity.y, entity.z].every(Number.isFinite))];
      for (const [key, until] of [...buttonUntil]) {
        if (time < until) continue;
        buttonUntil.delete(key);
        const [bx, by, bz] = key.split(',').map(Number);
        if (getBlock(bx, by, bz) === 'redstone_button_on') {
          this.setBlock(bx, by, bz, 'redstone_button');
          redstoneChanged = true;
        }
      }
      for (const [key, type] of changes) {
        if (type !== 'stone_pressure_plate' && type !== 'stone_pressure_plate_on') continue;
        const [bx, by, bz] = key.split(',').map(Number);
        const pressed = actors.some((actor) => Math.abs(actor.x - bx - .5) < .48 && Math.abs(actor.z - bz - .5) < .48 && Math.abs(actor.y - by) < .3);
        const wanted = pressed ? 'stone_pressure_plate_on' : 'stone_pressure_plate';
        if (type !== wanted) { this.setBlock(bx, by, bz, wanted); redstoneChanged = true; }
      }
      for (const [link, until] of activeHookLinks) {
        if (time < until) continue;
        activeHookLinks.delete(link);
        updateLinkDisplay(link);
        redstoneChanged = true;
      }
      for (const link of hookLinks) {
        const touching = actors.some((actor) => touchesHookLink(link, actor));
        const wasTouching = occupiedHookLinks.has(link);
        if (touching) occupiedHookLinks.add(link);
        else occupiedHookLinks.delete(link);
        const crossed = actors.some((actor) => previousActors.has(actor.id) && crossedHookLink(link, previousActors.get(actor.id), actor));
        if (activeHookLinks.has(link) || !(touching && !wasTouching || crossed)) continue;
        activeHookLinks.set(link, time + 2.5);
        updateLinkDisplay(link);
        redstoneChanged = tripwireTriggered = true;
        triggeredLinks.push(link);
      }
      previousActors = new Map(actors.map((actor) => [actor.id, actor]));
      if (clampLinks.size) {
        const phase = Math.floor(time / 1.25) % 2;
        if (phase !== mechanicalPhase) { mechanicalPhase = phase; redstoneChanged = true; }
      }
      if (redstoneChanged) this.refreshRedstone();
      if (tripwireTriggered) this.lastTripwireJoined = triggeredLinks.some(stairsJoinedForLink);
      if (waterShader) waterShader.uniforms.waterTime.value = time;
      if (seaPlantShader) seaPlantShader.uniforms.currentTime.value = time;
      foamMaterial.opacity = .19 + Math.sin(time * 1.7) * .045;
      const angle = dayFraction * Math.PI * 2;
      const elevation = Math.sin(angle);
      const daylight = Math.max(0, Math.min(1, (elevation + .14) * 1.15));
      scene.background.copy(nightSky).lerp(daySky, daylight);
      scene.fog.color.copy(nightFog).lerp(dayFog, daylight);
      const eyeY = playerY + 1.62;
      const submerged = ['water', 'seagrass', 'kelp', 'coral'].includes(getBlock(Math.floor(x), Math.floor(eyeY), Math.floor(z)));
      const depth = submerged ? Math.max(0, SEA_LEVEL - eyeY) : 0;
      scene.fog.near = submerged ? 2.5 : 27;
      scene.fog.far = submerged ? Math.max(17, 38 - depth * 2) : 56;
      if (submerged) {
        scene.background.set(daylight > .35 ? '#246b82' : '#102e49');
        scene.fog.color.set(daylight > .35 ? '#2c8091' : '#173a55');
      }
      skyLight.intensity = .55 + daylight * 1.6;
      sun.intensity = .12 + daylight * 1.98;
      if (submerged) { skyLight.intensity *= .78; sun.intensity *= Math.max(.28, 1 - depth * .08); }
      sun.position.set(Math.cos(angle) * 40, Math.max(6, elevation * 55), -28);
      sunDisc.visible = elevation > .02 && !submerged;
      sunDisc.position.set(x + Math.cos(angle) * 60, 20 + elevation * 68, z - 65);
      sunDisc.lookAt(x, 20, z);
      const nearbyLights = [...lightSources.values()].map((source) => {
        const [lx, ly, lz] = source.position;
        return { ...source, distance: (lx + .5 - x) ** 2 + (ly + .5 - playerY) ** 2 + (lz + .5 - z) ** 2 };
      }).filter((source) => source.distance < 20 * 20).sort((a, b) => a.distance - b.distance);
      localLights.forEach((light, index) => {
        const source = nearbyLights[index];
        if (!source) { light.intensity = 0; return; }
        const [lx, ly, lz] = source.position;
        light.position.set(lx + .5, ly + .6, lz + .5);
        light.color.set(source.type === 'sea_lantern' || source.type === 'shell_lantern' ? '#b9f4ec' : source.type === 'glowstone' ? '#ffe2a0' : source.type === 'redstone_lamp_on' ? '#ffe2a7' : source.type === 'lantern' ? '#ffdc91' : '#ffad61');
        light.intensity = (source.type === 'campfire' ? 2.6 : source.type === 'redstone_lamp_on' ? 2.35 : ['lantern', 'sea_lantern', 'glowstone', 'shell_lantern'].includes(source.type) ? 2.1 : 1.6) * (1 + Math.sin(time * 9 + lx * .7 + lz) * .065);
      });
      clouds.forEach((cloud) => cloud.group.position.set(x + cloud.x, cloud.y, z + cloud.z));
      updateVillagers(x, z, time);
      return tripwireTriggered;
    },
    raycast(camera, raycaster, distance = 6, includeWater = false) {
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      raycaster.far = distance;
      return raycaster.intersectObjects([...chunks.values(), ...glassChunks.values(), ...webChunks.values(), ...seaPlantChunks.values(), ...lavaChunks.values(), ...(includeWater ? waterChunks.values() : [])], false)[0] || null;
    },
    raycastVillager(camera, raycaster) {
      if (!villagersEnabled) return null;
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      raycaster.far = 4;
      const hit = raycaster.intersectObjects([...villagers.values()], true)[0];
      return hit || null;
    },
    setVillagersEnabled(enabled) {
      villagersEnabled = Boolean(enabled);
      if (!villagersEnabled) {
        for (const group of villagers.values()) scene.remove(group);
        villagers.clear();
      }
    },
    isInVillage(x, z) { return Boolean(villageAt(Math.floor(x), Math.floor(z))); },
    serialize() { return { terrainVersion: 2, terrainMode, vegetationEnabled, constructionGround: Object.fromEntries(constructionGround), protectedBiomeCells: [...protectedBiomeCells], changes: Object.fromEntries(changes), fluidFlows: Object.fromEntries(fluidFlows), settledWater: Object.fromEntries(settledWater), dryConstructionCells: [...dryConstructionCells], facings: Object.fromEntries(facings), redstoneControls: Object.fromEntries(redstoneControls), comparatorOutputs: Object.fromEntries(comparatorOutputs), chests: Object.fromEntries(chests), dispensers: Object.fromEntries(dispensers), rackItems: Object.fromEntries(rackItems), hookLinks: [...hookLinks].map((key) => key.split('|')), pistonClamps: [...pistonClamps], clampLinks: [...clampLinks].map((key) => key.split('|')) }; },
  };
}

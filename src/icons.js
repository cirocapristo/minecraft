import { ITEMS } from './crafting.js';
import { EXTRA_BLOCKS } from './extra-blocks.js';

const cache = new Map();

function colorParts(hex) {
  return [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
}
function shade(hex, factor) {
  const values = colorParts(hex).map((value) => Math.max(0, Math.min(255, Math.round(value * factor))));
  return `rgb(${values.join(',')})`;
}
function seedOf(id) {
  let seed = 2166136261;
  for (const character of id) seed = Math.imul(seed ^ character.charCodeAt(0), 16777619);
  return seed >>> 0;
}

export function itemIcon(id) {
  if (cache.has(id)) return cache.get(id);
  const item = ITEMS[id];
  if (!item) return '';
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const color = item.color;
  const polygon = (points, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    points.slice(1).forEach((point) => ctx.lineTo(...point));
    ctx.closePath();
    ctx.fill();
  };
  if (id === 'redstone_repeater' || id === 'redstone_comparator') {
    polygon([[3, 12], [16, 6], [29, 12], [16, 19]], '#d8d8d0');
    polygon([[3, 12], [16, 19], [16, 26], [3, 19]], '#858780');
    polygon([[16, 19], [29, 12], [29, 19], [16, 26]], '#a6a7a0');
    ctx.fillStyle = '#bb3034';
    if (id === 'redstone_repeater') { ctx.fillRect(12, 12, 3, 4); ctx.fillRect(19, 10, 3, 4); }
    else { ctx.fillRect(11, 12, 3, 3); ctx.fillRect(19, 12, 3, 3); ctx.fillRect(16, 9, 3, 4); }
  } else if (id === 'cobweb') {
    ctx.strokeStyle = '#e9f1f2';
    ctx.lineWidth = 2;
    for (const points of [
      [[4, 4], [28, 28]], [[28, 4], [4, 28]], [[16, 3], [16, 29]], [[3, 16], [29, 16]],
      [[16, 6], [26, 16], [16, 26], [6, 16], [16, 6]],
    ]) {
      ctx.beginPath(); ctx.moveTo(...points[0]);
      for (const point of points.slice(1)) ctx.lineTo(...point);
      ctx.stroke();
    }
  } else if (id === 'sulfur') {
    polygon([[3, 10], [16, 3], [29, 10], [16, 17]], '#fff2a0');
    polygon([[3, 10], [16, 17], [16, 29], [3, 22]], '#ae8d29');
    polygon([[16, 17], [29, 10], [29, 22], [16, 29]], '#e7c83c');
    ctx.fillStyle = '#fff8bd'; ctx.fillRect(12, 7, 5, 3); ctx.fillRect(20, 17, 3, 5);
  } else if (id === 'soul_sand') {
    polygon([[4, 10], [16, 4], [28, 10], [16, 16]], '#705447');
    polygon([[4, 10], [16, 16], [16, 29], [4, 23]], '#3a2d2b');
    polygon([[16, 16], [28, 10], [28, 23], [16, 29]], '#514039');
    ctx.fillStyle = '#a08471'; ctx.fillRect(10, 8, 3, 3); ctx.fillRect(20, 10, 3, 2); ctx.fillRect(20, 19, 2, 3);
  } else if (id === 'honey_block') {
    polygon([[4, 10], [16, 4], [28, 10], [16, 16]], '#ffd579');
    polygon([[4, 10], [16, 16], [16, 29], [4, 23]], '#c97c29');
    polygon([[16, 16], [28, 10], [28, 23], [16, 29]], '#e9a33e');
    ctx.fillStyle = 'rgba(255,246,190,.65)'; ctx.fillRect(10, 8, 11, 2); ctx.fillRect(7, 12, 2, 8); ctx.fillRect(19, 18, 6, 2);
  } else if (id === 'slime_block') {
    polygon([[4, 10], [16, 4], [28, 10], [16, 16]], '#b6f0a8');
    polygon([[4, 10], [16, 16], [16, 29], [4, 23]], '#55a95d');
    polygon([[16, 16], [28, 10], [28, 23], [16, 29]], '#76c979');
    ctx.fillStyle = 'rgba(217,255,207,.7)'; ctx.fillRect(10, 8, 11, 2); ctx.fillRect(7, 12, 2, 8);
  } else if (id === 'honey_bottle') {
    ctx.fillStyle = '#8e6840'; ctx.fillRect(11, 4, 10, 4);
    ctx.fillStyle = '#d9d0b4'; ctx.fillRect(9, 8, 14, 3); ctx.fillRect(7, 11, 18, 18);
    ctx.fillStyle = '#d98b27'; ctx.fillRect(9, 15, 14, 12);
    ctx.fillStyle = '#ffd477'; ctx.fillRect(10, 16, 11, 3); ctx.fillRect(12, 20, 3, 5);
  } else if (id === 'bucket' || id === 'water_bucket' || id === 'lava_bucket') {
    ctx.fillStyle = '#53616a'; ctx.fillRect(5, 6, 22, 3); ctx.fillRect(7, 9, 3, 16); ctx.fillRect(22, 9, 3, 16); ctx.fillRect(10, 25, 12, 3);
    ctx.fillStyle = '#cbd5d5'; ctx.fillRect(7, 8, 18, 3); ctx.fillRect(9, 11, 3, 13); ctx.fillRect(20, 11, 3, 13); ctx.fillRect(11, 24, 10, 2);
    ctx.fillStyle = '#7d9298'; ctx.fillRect(12, 12, 8, 12);
    if (id !== 'bucket') {
      ctx.fillStyle = id === 'water_bucket' ? '#318fbf' : '#d95025'; ctx.fillRect(12, 13, 8, 11);
      ctx.fillStyle = id === 'water_bucket' ? '#8bcee2' : '#ffd35a'; ctx.fillRect(12, 13, 8, 3); ctx.fillRect(14, 17, 3, 2);
    }
  } else if (id === 'seashell') {
    ctx.fillStyle = '#a78d76'; ctx.fillRect(7, 21, 19, 5);
    ctx.fillStyle = color; ctx.fillRect(8, 16, 17, 7); ctx.fillRect(11, 11, 12, 6); ctx.fillRect(14, 7, 6, 6);
    ctx.fillStyle = shade(color, .75);
    for (const x of [11, 15, 19, 23]) ctx.fillRect(x, 15, 2, 8);
  } else if (id === 'sea_pebble') {
    ctx.fillStyle = shade(color, .65); ctx.fillRect(5, 17, 24, 10);
    ctx.fillStyle = color; ctx.fillRect(8, 11, 18, 14); ctx.fillRect(12, 8, 10, 7);
    ctx.fillStyle = shade(color, 1.2); ctx.fillRect(12, 10, 7, 3);
  } else if (id === 'driftwood') {
    ctx.fillStyle = shade(color, .65); ctx.fillRect(4, 19, 25, 8);
    ctx.fillStyle = color; ctx.fillRect(5, 16, 22, 8); ctx.fillRect(12, 11, 5, 7);
    ctx.fillStyle = shade(color, .75); ctx.fillRect(8, 19, 14, 2); ctx.fillRect(13, 14, 2, 6);
  } else if (id === 'shell_lantern') {
    ctx.fillStyle = '#7d7465'; ctx.fillRect(10, 25, 13, 4); ctx.fillRect(14, 19, 5, 7);
    ctx.fillStyle = color; ctx.fillRect(7, 11, 19, 12); ctx.fillRect(11, 7, 11, 7);
    ctx.fillStyle = '#f0fff2'; ctx.fillRect(13, 12, 7, 8);
  } else if (id === 'sticky_piston') {
    ctx.fillStyle = '#555b53'; ctx.fillRect(4, 9, 24, 19);
    ctx.fillStyle = '#a58f6b'; ctx.fillRect(6, 11, 20, 14);
    ctx.fillStyle = '#6ead65'; ctx.fillRect(9, 13, 14, 10);
    ctx.fillStyle = '#d5c697'; ctx.fillRect(12, 15, 8, 5);
  } else if (id === 'dispenser') {
    ctx.fillStyle = '#525b5b'; ctx.fillRect(4, 5, 24, 23);
    ctx.fillStyle = '#a1a7a1'; ctx.fillRect(7, 7, 18, 18);
    ctx.fillStyle = '#4a5252'; ctx.fillRect(9, 10, 14, 13);
    ctx.fillStyle = '#202729'; ctx.fillRect(12, 13, 8, 7);
    ctx.fillStyle = '#c0c6bb'; ctx.fillRect(7, 7, 18, 2); ctx.fillRect(7, 23, 18, 2);
  } else if (id === 'rail') {
    ctx.fillStyle = '#775738'; for (const y of [7, 16, 25]) ctx.fillRect(5, y, 22, 4);
    ctx.fillStyle = '#aeb7b5'; ctx.fillRect(8, 3, 4, 26); ctx.fillRect(21, 3, 4, 26);
    ctx.fillStyle = '#edf1e9'; ctx.fillRect(8, 3, 2, 26); ctx.fillRect(21, 3, 2, 26);
  } else if (id === 'minecart') {
    ctx.fillStyle = '#4c5556'; ctx.fillRect(4, 9, 24, 14); ctx.fillRect(7, 23, 18, 4);
    ctx.fillStyle = '#bcc6c4'; ctx.fillRect(6, 8, 20, 4); ctx.fillRect(7, 12, 3, 9); ctx.fillRect(22, 12, 3, 9);
    ctx.fillStyle = '#727d7b'; ctx.fillRect(11, 12, 10, 10);
  } else if (id === 'coat_rack') {
    ctx.fillStyle = '#755237'; ctx.fillRect(9, 23, 14, 4);
    ctx.fillStyle = '#bd9c65'; ctx.fillRect(14, 11, 4, 15); ctx.fillRect(9, 10, 14, 3);
  } else if (id === 'mechanical_clamp') {
    ctx.fillStyle = '#666d6b'; ctx.fillRect(7, 11, 5, 16); ctx.fillRect(20, 11, 5, 16); ctx.fillRect(7, 23, 18, 4);
    ctx.fillStyle = '#d5d8d0'; ctx.fillRect(8, 10, 4, 13); ctx.fillRect(20, 10, 4, 13);
  } else if (id === 'redstone_lamp') {
    ctx.fillStyle = '#604934'; ctx.fillRect(4, 4, 24, 24);
    ctx.fillStyle = '#b68c5a'; ctx.fillRect(7, 7, 18, 18);
    ctx.fillStyle = '#f6d580'; ctx.fillRect(11, 11, 10, 10);
  } else if (id === 'redstone_wire') {
    ctx.fillStyle = '#a63b41'; ctx.fillRect(3, 14, 26, 5); ctx.fillRect(14, 5, 5, 22);
    ctx.fillStyle = '#e35e62'; ctx.fillRect(14, 14, 5, 5);
  } else if (id === 'redstone_lever') {
    ctx.fillStyle = '#6d6e6c'; ctx.fillRect(7, 22, 18, 6);
    ctx.fillStyle = '#bbb4a3'; ctx.fillRect(14, 9, 5, 16);
    ctx.fillStyle = '#d6d0bf'; ctx.fillRect(12, 6, 9, 6);
  } else if (id.startsWith('dye_')) {
    ctx.fillStyle = shade(color, .65); ctx.fillRect(8, 21, 18, 6); ctx.fillRect(11, 14, 13, 8);
    ctx.fillStyle = color; ctx.fillRect(10, 18, 15, 7); ctx.fillRect(13, 12, 8, 8);
    ctx.fillStyle = shade(color, 1.3); ctx.fillRect(16, 10, 4, 5);
  } else if (id.endsWith('_stained_glass')) {
    ctx.fillStyle = shade(color, .8); ctx.fillRect(4, 4, 24, 24);
    ctx.clearRect(7, 7, 18, 18);
    ctx.fillStyle = `${color}55`; ctx.fillRect(7, 7, 18, 18);
    ctx.fillStyle = `${color}aa`; ctx.fillRect(10, 8, 2, 16);
  } else if (id === 'egg') {
    ctx.fillStyle = shade(color, .68);
    ctx.fillRect(12, 5, 9, 4);
    ctx.fillRect(8, 9, 17, 15);
    ctx.fillRect(11, 24, 11, 4);
    ctx.fillStyle = color;
    ctx.fillRect(13, 6, 7, 3);
    ctx.fillRect(10, 10, 13, 14);
    ctx.fillRect(12, 24, 9, 2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(12, 11, 4, 5);
  } else if (item.spawn) {
    ctx.fillStyle = shade(color, .6);
    ctx.fillRect(10, 5, 12, 3);
    ctx.fillRect(6, 10, 20, 14);
    ctx.fillRect(10, 24, 12, 4);
    ctx.fillStyle = color;
    ctx.fillRect(11, 6, 10, 3);
    ctx.fillRect(7, 11, 18, 12);
    ctx.fillRect(11, 23, 10, 4);
    ctx.fillStyle = shade(color, 1.25);
    ctx.fillRect(10, 10, 6, 5);
    ctx.fillRect(8, 16, 4, 4);
  } else if (id === 'arrow') {
    ctx.fillStyle = '#765839';
    for (let i = 0; i < 8; i++) ctx.fillRect(7 + i * 2, 23 - i * 2, 3, 3);
    ctx.fillStyle = '#a7aeb0'; ctx.fillRect(22, 5, 5, 5); ctx.fillRect(25, 4, 4, 4);
    ctx.fillStyle = '#e7e6dd'; ctx.fillRect(4, 18, 6, 3); ctx.fillRect(8, 23, 3, 5);
  } else if (id === 'bow') {
    ctx.fillStyle = '#8a5b36';
    ctx.fillRect(19, 3, 5, 4); ctx.fillRect(24, 7, 4, 5); ctx.fillRect(26, 12, 3, 8);
    ctx.fillRect(24, 20, 4, 5); ctx.fillRect(19, 25, 5, 4);
    ctx.fillStyle = '#e6e2d7'; ctx.fillRect(17, 6, 2, 20);
    ctx.fillStyle = shade(color, 1.2); ctx.fillRect(24, 13, 4, 6);
  } else if (item.weapon && id.endsWith('_sword')) {
    ctx.fillStyle = '#66472e';
    for (let i = 0; i < 5; i++) ctx.fillRect(4 + i * 2, 24 - i * 2, 4, 4);
    ctx.fillStyle = '#ad8a57'; ctx.fillRect(8, 18, 11, 3); ctx.fillRect(13, 21, 3, 6);
    ctx.fillStyle = shade(color, .72);
    for (let i = 0; i < 8; i++) ctx.fillRect(13 + i * 2, 17 - i * 2, 5, 5);
    ctx.fillStyle = shade(color, 1.22);
    for (let i = 0; i < 7; i++) ctx.fillRect(16 + i * 2, 17 - i * 2, 2, 3);
  } else if (item.weapon && id.endsWith('_axe')) {
    ctx.fillStyle = '#67482f';
    for (let i = 0; i < 8; i++) ctx.fillRect(6 + i * 2, 25 - i * 2, 4, 4);
    ctx.fillStyle = shade(color, .7); ctx.fillRect(15, 5, 12, 10); ctx.fillRect(11, 8, 8, 5);
    ctx.fillStyle = shade(color, 1.2); ctx.fillRect(14, 5, 10, 3); ctx.fillRect(10, 8, 4, 5);
  } else if (item.tier) {
    ctx.fillStyle = '#5d3d27';
    for (let n = 0; n < 6; n++) ctx.fillRect(8 + n * 3, 24 - n * 3, 4, 4);
    ctx.fillStyle = shade(color, .72);
    ctx.fillRect(13, 6, 15, 4);
    ctx.fillRect(8, 9, 6, 4);
    ctx.fillRect(25, 9, 4, 6);
    ctx.fillStyle = shade(color, 1.22);
    ctx.fillRect(10, 5, 13, 3);
  } else if (id === 'sticks' || id === 'torch') {
    ctx.fillStyle = '#6d482d';
    for (let n = 0; n < 7; n++) ctx.fillRect(8 + n * 2, 25 - n * 2, 4, 4);
    if (id === 'torch') {
      ctx.fillStyle = '#eeb43f'; ctx.fillRect(18, 3, 7, 8);
      ctx.fillStyle = '#fff09a'; ctx.fillRect(20, 4, 4, 5);
    }
  } else if (id === 'rope') {
    ctx.fillStyle = shade(color, .7);
    ctx.fillRect(13, 2, 7, 28);
    ctx.fillStyle = shade(color, 1.2);
    for (let y = 3; y < 29; y += 6) { ctx.fillRect(12, y, 8, 3); ctx.fillRect(16, y + 3, 5, 2); }
  } else if (id === 'ladder') {
    ctx.fillStyle = shade(color, .7);
    ctx.fillRect(5, 2, 5, 28); ctx.fillRect(22, 2, 5, 28);
    ctx.fillStyle = shade(color, 1.15);
    for (let y = 6; y < 29; y += 7) ctx.fillRect(8, y, 16, 4);
  } else if (id === 'wooden_door') {
    ctx.fillStyle = shade(color, .65); ctx.fillRect(8, 2, 18, 28);
    ctx.fillStyle = color; ctx.fillRect(10, 4, 14, 24);
    ctx.fillStyle = shade(color, .75); ctx.fillRect(12, 6, 10, 9); ctx.fillRect(12, 18, 10, 8);
    ctx.fillStyle = '#e4cc83'; ctx.fillRect(21, 16, 3, 3);
  } else if (id === 'oak_stairs' || id === 'stone_stairs' || EXTRA_BLOCKS[id]?.shape === 'stairs') {
    ctx.fillStyle = shade(color, .65); ctx.fillRect(4, 20, 24, 8); ctx.fillRect(13, 11, 15, 9);
    ctx.fillStyle = shade(color, 1.18); ctx.fillRect(4, 17, 24, 3); ctx.fillRect(13, 8, 15, 3);
  } else if (id === 'bed') {
    ctx.fillStyle = '#684a36'; ctx.fillRect(3, 17, 26, 11); ctx.fillRect(5, 27, 4, 3); ctx.fillRect(23, 27, 4, 3);
    ctx.fillStyle = '#b54c55'; ctx.fillRect(4, 12, 24, 11);
    ctx.fillStyle = '#e9dfd5'; ctx.fillRect(4, 12, 8, 7);
    ctx.fillStyle = '#d17878'; ctx.fillRect(13, 13, 12, 3);
  } else if (EXTRA_BLOCKS[id]?.shape === 'trapdoor') {
    ctx.fillStyle = shade(color, .6); ctx.fillRect(3, 9, 26, 18);
    ctx.fillStyle = color; ctx.fillRect(5, 11, 22, 14);
    ctx.fillStyle = shade(color, .65); ctx.fillRect(7, 13, 18, 2); ctx.fillRect(7, 22, 18, 2);
    ctx.fillRect(7, 13, 2, 11); ctx.fillRect(23, 13, 2, 11);
    ctx.fillStyle = shade(color, 1.3); ctx.fillRect(15, 17, 3, 3);
  } else if (id === 'oak_slab' || EXTRA_BLOCKS[id]?.shape === 'slab') {
    ctx.fillStyle = shade(color, .65); ctx.fillRect(3, 15, 26, 12);
    ctx.fillStyle = shade(color, 1.18); ctx.fillRect(3, 11, 26, 5);
  } else if (EXTRA_BLOCKS[id]?.shape === 'wall') {
    polygon([[3, 10], [23, 6], [28, 10], [8, 14]], shade(color, 1.2));
    polygon([[3, 10], [8, 14], [8, 28], [3, 24]], shade(color, .63));
    polygon([[8, 14], [28, 10], [28, 24], [8, 28]], color);
    ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(12, 18, 10, 2);
  } else if (id === 'fence' || ['fence', 'bars', 'gate'].includes(EXTRA_BLOCKS[id]?.shape)) {
    ctx.fillStyle = shade(color, .7); ctx.fillRect(5, 4, 6, 25); ctx.fillRect(22, 4, 6, 25);
    ctx.fillStyle = shade(color, 1.1); ctx.fillRect(5, 10, 23, 5); ctx.fillRect(5, 20, 23, 5);
  } else if (['poppy', 'dandelion', 'blue_orchid', 'tall_grass', 'seagrass', 'kelp'].includes(id)) {
    ctx.fillStyle = '#4d8d4e'; ctx.fillRect(15, 11, 3, 18); ctx.fillRect(10, 19, 7, 3); ctx.fillRect(17, 23, 6, 3);
    ctx.fillStyle = color; ctx.fillRect(10, 7, 13, 9); ctx.fillRect(13, 4, 7, 14);
    ctx.fillStyle = shade(color, 1.2); ctx.fillRect(13, 5, 5, 5);
  } else if (id === 'red_mushroom' || id === 'brown_mushroom') {
    ctx.fillStyle = '#e0d4b9'; ctx.fillRect(13, 15, 7, 13);
    ctx.fillStyle = shade(color, .7); ctx.fillRect(5, 10, 23, 8);
    ctx.fillStyle = color; ctx.fillRect(8, 6, 17, 10);
    if (id === 'red_mushroom') { ctx.fillStyle = '#f0e8d9'; ctx.fillRect(11, 8, 4, 4); ctx.fillRect(20, 11, 3, 3); }
  } else if (id === 'campfire') {
    ctx.fillStyle = '#6c482f'; ctx.fillRect(3, 22, 26, 6); ctx.fillRect(7, 18, 19, 5);
    ctx.fillStyle = '#e6803c'; ctx.fillRect(12, 10, 12, 13); ctx.fillRect(16, 5, 5, 13);
    ctx.fillStyle = '#f4d47b'; ctx.fillRect(16, 13, 5, 9);
  } else if (id === 'lantern') {
    ctx.fillStyle = '#565955'; ctx.fillRect(8, 5, 16, 4); ctx.fillRect(7, 24, 18, 5); ctx.fillRect(7, 8, 4, 17); ctx.fillRect(21, 8, 4, 17);
    ctx.fillStyle = '#f0c264'; ctx.fillRect(11, 9, 10, 15);
    ctx.fillStyle = '#fff1b2'; ctx.fillRect(14, 11, 4, 10);
  } else if (id === 'red_carpet' || id === 'lily_pad' || EXTRA_BLOCKS[id]?.shape === 'carpet') {
    ctx.fillStyle = shade(color, .6); ctx.fillRect(3, 18, 26, 8);
    ctx.fillStyle = color; ctx.fillRect(4, 12, 24, 10);
    ctx.fillStyle = shade(color, 1.2); ctx.fillRect(8, 13, 13, 3);
  } else if (id === 'mushroom_stew') {
    ctx.fillStyle = '#74543a'; ctx.fillRect(5, 14, 22, 12); ctx.fillRect(9, 25, 15, 4);
    ctx.fillStyle = '#b99066'; ctx.fillRect(7, 12, 18, 10);
    ctx.fillStyle = '#e5cf9d'; ctx.fillRect(9, 13, 7, 3);
    ctx.fillStyle = '#c84e4c'; ctx.fillRect(20, 14, 3, 3);
  } else if (item.food) {
    ctx.fillStyle = shade(color, .65);
    ctx.fillRect(9, 10, 16, 17);
    ctx.fillRect(6, 13, 22, 10);
    ctx.fillStyle = color;
    ctx.fillRect(8, 10, 18, 14);
    ctx.fillRect(10, 8, 14, 18);
    ctx.fillStyle = shade(color, 1.25);
    ctx.fillRect(10, 10, 9, 4);
    ctx.fillRect(8, 14, 4, 7);
    if (id === 'apple') {
      ctx.fillStyle = '#70502b'; ctx.fillRect(16, 4, 3, 6);
      ctx.fillStyle = '#5fa047'; ctx.fillRect(19, 5, 7, 3);
    }
  } else if (['coal', 'diamond', 'raw_iron', 'iron'].includes(id)) {
    polygon([[5, 13], [11, 6], [23, 5], [28, 13], [23, 24], [10, 26], [4, 19]], shade(color, .55));
    polygon([[7, 12], [13, 7], [22, 7], [26, 13], [18, 16], [10, 16]], shade(color, 1.2));
    polygon([[10, 17], [18, 17], [26, 14], [21, 23], [11, 24]], color);
    ctx.fillStyle = 'rgba(255,255,255,.43)'; ctx.fillRect(12, 9, 4, 3);
  } else {
    polygon([[3, 10], [16, 3], [29, 10], [16, 17]], shade(color, 1.2));
    polygon([[3, 10], [16, 17], [16, 29], [3, 22]], shade(color, .62));
    polygon([[16, 17], [29, 10], [29, 22], [16, 29]], shade(color, .85));
    const seed = seedOf(id);
    for (let i = 0; i < 15; i++) {
      const x = 6 + ((seed + i * 13) % 19);
      const y = 6 + (((seed >>> (i % 16)) + i * 7) % 15);
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.17)';
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const result = canvas.toDataURL('image/png');
  cache.set(id, result);
  return result;
}

export const DYE_COLORS = {
  white: { name: 'blanco', color: '#e8e6dc', ingredients: { bone: 1 } },
  orange: { name: 'naranja', color: '#df8a3d', ingredients: { dye_red: 1, dye_yellow: 1 } },
  magenta: { name: 'magenta', color: '#b35aa8', ingredients: { dye_purple: 1, dye_pink: 1 } },
  light_blue: { name: 'azul claro', color: '#75b8d9', ingredients: { dye_blue: 1, dye_white: 1 } },
  yellow: { name: 'amarillo', color: '#e6c84d', ingredients: { dandelion: 1 } },
  lime: { name: 'verde lima', color: '#9acb5c', ingredients: { dye_green: 1, dye_white: 1 } },
  pink: { name: 'rosa', color: '#e7a3ad', ingredients: { dye_red: 1, dye_white: 1 } },
  gray: { name: 'gris', color: '#777a7b', ingredients: { dye_black: 1, dye_white: 1 } },
  light_gray: { name: 'gris claro', color: '#b6b9b4', ingredients: { dye_gray: 1, dye_white: 1 } },
  cyan: { name: 'cian', color: '#4f9d9f', ingredients: { dye_blue: 1, dye_green: 1 } },
  purple: { name: 'morado', color: '#7756a0', ingredients: { dye_red: 1, dye_blue: 1 } },
  blue: { name: 'azul', color: '#466ba8', ingredients: { blue_orchid: 1 } },
  brown: { name: 'marrón', color: '#88614a', ingredients: { brown_mushroom: 1 } },
  green: { name: 'verde', color: '#60854c', ingredients: { cactus: 1 } },
  red: { name: 'rojo', color: '#b74746', ingredients: { poppy: 1 } },
  black: { name: 'negro', color: '#414349', ingredients: { coal: 1 } },
};

export const COLOR_BLOCKS = {};
export const COLOR_ITEMS = {};
export const COLOR_RECIPES = [];
const FAMILIES = [
  ['wool', 'Lana', '▧', .3],
  ['carpet', 'Alfombra', '▂', .15, 'carpet'],
  ['terracotta', 'Terracota', '▨', 1.4],
  ['concrete', 'Hormigón', '▨', 1.8],
  ['stained_glass', 'Vidrio teñido', '▣', .3],
];

for (const [dye, { name, color, ingredients }] of Object.entries(DYE_COLORS)) {
  COLOR_ITEMS[`dye_${dye}`] = { name: `Tinte ${name}`, icon: '◆', color };
  COLOR_RECIPES.push({ id: `dye_${dye}`, output: 2, ingredients });
  for (const [suffix, title, icon, hardness, shape] of FAMILIES) {
    const id = `${dye}_${suffix}`;
    COLOR_BLOCKS[id] = { name: `${title} ${name}`, color, hardness, ...(shape ? { shape } : {}), ...(suffix === 'terracotta' || suffix === 'concrete' ? { tier: 1 } : {}) };
    COLOR_ITEMS[id] = { name: `${title} ${name}`, icon, color, placeable: true };
    const ingredientsForBlock = suffix === 'wool' ? { wool: 1, [`dye_${dye}`]: 1 }
      : suffix === 'carpet' ? { [`${dye}_wool`]: 2 }
        : suffix === 'terracotta' ? { terracotta: 1, [`dye_${dye}`]: 1 }
          : suffix === 'concrete' ? { sand: 2, gravel: 2, [`dye_${dye}`]: 1 }
            : { glass: 2, [`dye_${dye}`]: 1 };
    COLOR_RECIPES.push({ id, output: suffix === 'carpet' ? 3 : suffix === 'concrete' ? 4 : suffix === 'stained_glass' ? 2 : 1, ingredients: ingredientsForBlock, station: 'crafting_table' });
  }
}

export const isGlassBlock = (type) => type === 'glass' || Boolean(type?.endsWith('_stained_glass'));

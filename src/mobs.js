import * as THREE from 'three';

const cube = new THREE.BoxGeometry(1, 1, 1);
const faceColors = [];
for (const shade of [.78, .72, 1, .56, .88, .82]) for (let vertex = 0; vertex < 4; vertex++) faceColors.push(shade, shade, shade);
cube.setAttribute('color', new THREE.Float32BufferAttribute(faceColors, 3));
const palette = new Map();
const center = new THREE.Vector2();
const shadowGeometry = new THREE.CircleGeometry(1, 16);
const shadowMaterial = new THREE.MeshBasicMaterial({ color: '#161d17', transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide });
const material = (color) => {
  if (!palette.has(color)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 16;
    const ctx = canvas.getContext('2d');
    const base = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const noise = ((Math.imul(x + 17, 37) ^ Math.imul(y + 29, 61) ^ Math.imul(x * y + 7, 13)) & 7) / 7;
      const shade = .87 + noise * .2;
      ctx.fillStyle = `rgb(${base.map((channel) => Math.min(255, Math.round(channel * shade))).join(',')})`;
      ctx.fillRect(x, y, 1, 1);
    }
    const map = new THREE.CanvasTexture(canvas);
    map.magFilter = THREE.NearestFilter;
    map.minFilter = THREE.NearestFilter;
    map.colorSpace = THREE.SRGBColorSpace;
    palette.set(color, new THREE.MeshLambertMaterial({ map, vertexColors: true }));
  }
  return palette.get(color);
};

export const MOB_TYPES = {
  sheep: { name: 'Oveja', group: 'passive', health: 8, speed: .55, body: '#ebe8de', head: '#baa99a', drop: 'raw_meat', shape: 'animal' },
  cow: { name: 'Vaca', group: 'passive', health: 10, speed: .5, body: '#775747', head: '#675044', drop: 'raw_meat', shape: 'animal' },
  pig: { name: 'Cerdo', group: 'passive', health: 8, speed: .6, body: '#e6a1a4', head: '#edabb0', drop: 'raw_meat', shape: 'animal' },
  chicken: { name: 'Gallina', group: 'passive', health: 4, speed: .7, body: '#f5f1e4', head: '#eee9db', drop: 'feather', shape: 'bird' },
  rabbit: { name: 'Conejo', group: 'passive', health: 4, speed: 1.2, body: '#b6a38d', head: '#b6a38d', drop: 'raw_meat', shape: 'rabbit' },
  horse: { name: 'Caballo', group: 'passive', health: 15, speed: .85, body: '#9d7253', head: '#805a43', drop: 'leather', shape: 'animal' },
  cat: { name: 'Gato', group: 'passive', health: 5, speed: .8, body: '#d6a36b', head: '#d6a36b', drop: null, shape: 'small' },
  bee: { name: 'Abeja', group: 'neutral', health: 6, speed: 1.2, body: '#e5bb4c', head: '#e5bb4c', drop: 'honey_bottle', shape: 'bee' },
  wolf: { name: 'Lobo', group: 'neutral', health: 8, speed: 1.1, body: '#b7b9b3', head: '#cacbc4', drop: null, shape: 'animal' },
  iron_golem: { name: 'Gólem de hierro', group: 'neutral', health: 30, speed: .7, body: '#c7c5b5', head: '#d7d5c7', drop: 'iron', shape: 'golem' },
  zombie: { name: 'Zombi', group: 'hostile', health: 12, speed: 1.7, body: '#557e8a', head: '#6d9a69', drop: 'rotten_flesh', shape: 'humanoid', damage: 2 },
  skeleton: { name: 'Esqueleto', group: 'hostile', health: 10, speed: 1.4, body: '#d9d7ca', head: '#e8e6db', drop: 'bone', shape: 'humanoid', damage: 2, range: 7 },
  spider: { name: 'Araña', group: 'neutral', health: 10, speed: 2.1, body: '#453c3d', head: '#372f32', drop: 'string', shape: 'spider', damage: 2 },
  creeper: { name: 'Creeper', group: 'hostile', health: 12, speed: 1.35, body: '#7dbb60', head: '#78b957', drop: 'gunpowder', shape: 'creeper', damage: 6 },
  enderman: { name: 'Enderman', group: 'neutral', health: 22, speed: 1.9, body: '#252329', head: '#232127', drop: 'ender_pearl', shape: 'enderman', damage: 3 },
  slime: { name: 'Slime', group: 'hostile', health: 8, speed: 1.1, body: '#78c27a', head: '#86d488', drop: 'slime_ball', shape: 'slime', damage: 1 },
  witch: { name: 'Bruja', group: 'hostile', health: 14, speed: 1.2, body: '#704e80', head: '#9eaa83', drop: 'redstone', shape: 'humanoid', damage: 2, range: 6 },
  bat: { name: 'Murciélago', group: 'passive', health: 4, speed: 1.1, body: '#58473f', head: '#68534a', drop: null, shape: 'bat' },
  sparrow: { name: 'Gorrión', group: 'passive', health: 3, speed: 1.8, body: '#9f8064', head: '#b39978', drop: 'feather', shape: 'bird', flyingBird: true },
  seagull: { name: 'Gaviota', group: 'passive', health: 5, speed: 2, body: '#e8e9e2', head: '#f3f1e9', drop: 'feather', shape: 'bird', flyingBird: true },
  eagle: { name: 'Águila', group: 'passive', health: 7, speed: 2.2, body: '#70533f', head: '#8c6b4b', drop: 'feather', shape: 'bird', flyingBird: true },
  crab: { name: 'Cangrejo costero', group: 'passive', health: 4, speed: .65, body: '#b86f55', head: '#d18d69', drop: null, shape: 'crab', aquatic: true },
};

// Species without suitable land biomes remain available through creative summons.
const extraSpecies = [
  ['allay', 'Allay', 'passive', 'bee', '#a0d8e9', null, 20],
  ['armadillo', 'Armadillo', 'passive', 'small', '#b08a66', null, 12],
  ['axolotl', 'Ajolote', 'passive', 'fish', '#ebaec2', null, 14],
  ['camel', 'Camello', 'passive', 'animal', '#c29a64', null, 32],
  ['camel_husk', 'Camello zombi', 'passive', 'animal', '#807c5b', 'rotten_flesh', 32],
  ['cod', 'Bacalao', 'passive', 'fish', '#a59d8b', 'raw_meat', 3],
  ['copper_golem', 'Gólem de cobre', 'passive', 'golem', '#bd814f', 'iron', 12],
  ['donkey', 'Burro', 'passive', 'animal', '#938777', 'leather', 15],
  ['fox', 'Zorro', 'passive', 'small', '#dc874a', null, 10],
  ['frog', 'Rana', 'passive', 'small', '#80ad5b', null, 10],
  ['glow_squid', 'Calamar luminoso', 'passive', 'squid', '#4eb7b9', null, 10],
  ['happy_ghast', 'Ghast feliz', 'passive', 'ghast', '#f7f4e8', null, 20],
  ['mooshroom', 'Champiñaca', 'passive', 'animal', '#b94746', 'raw_meat', 10],
  ['mule', 'Mula', 'passive', 'animal', '#8a7968', 'leather', 15],
  ['ocelot', 'Ocelote', 'passive', 'small', '#c4a875', null, 10],
  ['parrot', 'Loro', 'passive', 'bird', '#5aa881', 'feather', 6],
  ['pufferfish', 'Pez globo', 'passive', 'fish', '#e0c269', null, 3],
  ['salmon', 'Salmón', 'passive', 'fish', '#c68174', 'raw_meat', 3],
  ['skeleton_horse', 'Caballo esqueleto', 'passive', 'animal', '#c9c8bb', 'bone', 15],
  ['sniffer', 'Sniffer', 'passive', 'animal', '#a66559', null, 14],
  ['snow_golem', 'Gólem de nieve', 'passive', 'golem', '#e9eee9', null, 4],
  ['squid', 'Calamar', 'passive', 'squid', '#424f6b', null, 10],
  ['strider', 'Strider', 'passive', 'animal', '#b95450', 'string', 20],
  ['sulfur_cube', 'Cubo de azufre', 'passive', 'slime', '#d7c24b', null, 8],
  ['tadpole', 'Renacuajo', 'passive', 'fish', '#706c5b', null, 6],
  ['tropical_fish', 'Pez tropical', 'passive', 'fish', '#e8a65c', 'raw_meat', 3],
  ['turtle', 'Tortuga', 'passive', 'small', '#598966', null, 30],
  ['villager', 'Aldeano', 'passive', 'humanoid', '#967358', null, 20],
  ['wandering_trader', 'Vendedor ambulante', 'passive', 'humanoid', '#386a8d', null, 20],
  ['zombie_horse', 'Caballo zombi', 'passive', 'animal', '#7d9874', 'rotten_flesh', 25],
  ['cave_spider', 'Araña de cueva', 'neutral', 'spider', '#456b78', 'string', 12],
  ['dolphin', 'Delfín', 'neutral', 'fish', '#8b9daa', 'raw_meat', 10],
  ['goat', 'Cabra', 'neutral', 'animal', '#ddd9cc', null, 10],
  ['llama', 'Llama', 'neutral', 'animal', '#c1a883', 'leather', 20],
  ['nautilus', 'Nautilo', 'neutral', 'fish', '#8a9c95', null, 15],
  ['panda', 'Panda', 'neutral', 'animal', '#d8d9d2', null, 20],
  ['polar_bear', 'Oso polar', 'neutral', 'animal', '#e5e7dc', 'raw_meat', 30],
  ['trader_llama', 'Llama del vendedor', 'neutral', 'animal', '#a9987e', 'leather', 20],
  ['zombie_nautilus', 'Nautilo zombi', 'neutral', 'fish', '#729680', 'rotten_flesh', 15],
  ['zombified_piglin', 'Piglin zombificado', 'neutral', 'humanoid', '#9a9a72', 'rotten_flesh', 20],
  ['blaze', 'Blaze', 'hostile', 'blaze', '#edb748', 'coal', 20],
  ['bogged', 'Cenagoso', 'hostile', 'humanoid', '#7f9c6e', 'bone', 16],
  ['breeze', 'Brisa', 'hostile', 'blaze', '#a6d9df', null, 30],
  ['creaking', 'Crujiente', 'hostile', 'golem', '#7f755c', null, 16],
  ['drowned', 'Ahogado', 'hostile', 'humanoid', '#618c89', 'rotten_flesh', 20],
  ['elder_guardian', 'Guardián anciano', 'hostile', 'fish', '#b5b19a', null, 80],
  ['endermite', 'Endermita', 'hostile', 'small', '#7d6b8c', null, 8],
  ['evoker', 'Invocador', 'hostile', 'humanoid', '#5e626a', 'redstone', 24],
  ['ghast', 'Ghast', 'hostile', 'ghast', '#e8e7df', 'gunpowder', 10],
  ['guardian', 'Guardián', 'hostile', 'fish', '#b9a97c', null, 30],
  ['hoglin', 'Hoglin', 'hostile', 'animal', '#a47767', 'raw_meat', 40],
  ['husk', 'Husk', 'hostile', 'humanoid', '#a4a078', 'rotten_flesh', 20],
  ['magma_cube', 'Cubo de magma', 'hostile', 'slime', '#b86137', 'slime_ball', 16],
  ['parched', 'Reseco', 'hostile', 'humanoid', '#c8ba82', 'bone', 16],
  ['phantom', 'Fantasma', 'hostile', 'bat', '#596679', null, 20],
  ['piglin', 'Piglin', 'hostile', 'humanoid', '#a98b74', null, 16],
  ['piglin_brute', 'Piglin bruto', 'hostile', 'humanoid', '#8d6a59', null, 50],
  ['pillager', 'Saqueador', 'hostile', 'humanoid', '#66727a', 'bone', 24],
  ['ravager', 'Devastador', 'hostile', 'animal', '#6c6970', 'leather', 100],
  ['shulker', 'Shulker', 'hostile', 'slime', '#9d82a5', null, 30],
  ['silverfish', 'Lepisma', 'hostile', 'small', '#93969b', null, 8],
  ['stray', 'Errante', 'hostile', 'humanoid', '#adbcc4', 'bone', 20],
  ['vex', 'Vex', 'hostile', 'bee', '#a8bccc', null, 14],
  ['vindicator', 'Vindicador', 'hostile', 'humanoid', '#707378', null, 24],
  ['warden', 'Warden', 'hostile', 'golem', '#264f58', null, 100],
  ['wither_skeleton', 'Esqueleto del Wither', 'hostile', 'humanoid', '#37383c', 'coal', 20],
  ['zoglin', 'Zoglin', 'hostile', 'animal', '#a6988a', 'rotten_flesh', 40],
  ['zombie_villager', 'Aldeano zombi', 'hostile', 'humanoid', '#689070', 'rotten_flesh', 20],
  ['ender_dragon', 'Dragón del End', 'boss', 'dragon', '#28252e', null, 200],
  ['wither', 'Wither', 'boss', 'wither', '#34343a', 'nether_star', 200],
];
for (const [id, name, group, shape, body, drop, health] of extraSpecies) {
  MOB_TYPES[id] = { name, group, shape, body, head: body, drop, health, speed: group === 'boss' ? 1.7 : group === 'hostile' ? 1.5 : .8, damage: group === 'boss' ? 6 : group === 'hostile' ? 2 : 1, aquatic: shape === 'fish' || shape === 'squid', natural: false };
}

export const NATURAL_ANIMALS_BY_BIOME = {
  plains: { passive: ['sparrow', 'sheep', 'cow', 'pig', 'chicken', 'rabbit', 'horse', 'donkey', 'frog', 'mule'], neutral: ['bee', 'llama'] },
  forest: { passive: ['sparrow', 'sheep', 'cow', 'pig', 'chicken', 'rabbit', 'fox', 'frog', 'parrot', 'ocelot', 'sniffer'], neutral: ['bee', 'wolf', 'panda'] },
  snow: { passive: ['eagle', 'sheep', 'rabbit', 'fox'], neutral: ['wolf', 'goat', 'polar_bear'] },
  desert: { passive: ['rabbit', 'camel', 'armadillo', 'turtle'], neutral: [] },
  badlands: { passive: ['eagle', 'rabbit', 'donkey', 'armadillo'], neutral: ['goat', 'llama'] },
  ocean: { passive: ['seagull', 'crab', 'cod', 'salmon', 'tropical_fish', 'pufferfish', 'squid', 'axolotl', 'turtle'], neutral: ['dolphin'] },
};
for (const [biome, groups] of Object.entries(NATURAL_ANIMALS_BY_BIOME))
  for (const types of Object.values(groups)) for (const type of types) {
    const spec = MOB_TYPES[type];
    spec.natural = true;
    (spec.biomes ||= []).push(biome);
  }
const hostileTypes = Object.keys(MOB_TYPES).filter((type) => MOB_TYPES[type].group === 'hostile' && MOB_TYPES[type].natural !== false);

const animalLoot = {
  sheep: ['raw_meat', 'wool'],
  cow: ['raw_meat', 'leather'],
  pig: ['raw_meat'],
  chicken: ['raw_meat', 'egg', 'feather'],
  rabbit: ['raw_meat'],
  horse: ['leather'],
  mooshroom: ['raw_meat', 'leather'],
  goat: ['raw_meat'],
  llama: ['leather'],
  trader_llama: ['leather'],
};

export function lootFor(type) {
  const ids = animalLoot[type] || (MOB_TYPES[type]?.drop ? [MOB_TYPES[type].drop] : []);
  return ids.map((id) => ({ id, count: 1 }));
}

function part(group, color, sx, sy, sz, x, y, z) {
  const mesh = new THREE.Mesh(cube, material(color));
  mesh.scale.set(sx, sy, sz);
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

export function createVillagerModel(robe = '#865c47', zombie = false) {
  const group = new THREE.Group();
  const skin = zombie ? '#75966f' : '#c99b76';
  const dark = zombie ? '#3f5845' : '#563a2b';
  part(group, robe, .75, .9, .48, 0, 1.1, 0);
  part(group, robe, .81, .28, .54, 0, .68, 0); // long robe hem
  for (const x of [-.2, .2]) part(group, dark, .3, .23, .34, x, .12, .02);
  part(group, skin, .66, .68, .62, 0, 1.94, 0);
  part(group, dark, .7, .11, .66, 0, 2.3, -.01); // hair or headband
  part(group, skin, .18, .26, .2, 0, 1.85, .41); // long nose
  for (const x of [-.17, .17]) {
    part(group, '#f1ede1', .115, .1, .035, x, 2.02, .33);
    part(group, '#2b664a', .053, .072, .04, x, 2.02, .355);
    part(group, dark, .16, .055, .045, x, 2.12, .34);
  }
  part(group, dark, .22, .065, .035, 0, 1.68, .32);
  for (const x of [-.48, .48]) part(group, robe, .24, .56, .32, x, 1.22, .1);
  part(group, robe, .69, .23, .31, 0, 1.02, .32); // folded arms
  part(group, skin, .17, .12, .31, 0, 1.02, .49);
  return group;
}

function model(type) {
  const spec = MOB_TYPES[type];
  if (['villager', 'wandering_trader', 'zombie_villager'].includes(type)) return createVillagerModel(type === 'wandering_trader' ? '#356c96' : '#8b684c', type === 'zombie_villager');
  const group = new THREE.Group();
  group.userData.walkParts = [];
  group.userData.wings = [];
  group.userData.blinkParts = [];
  const body = spec.body, head = spec.head;
  if (spec.shape === 'crab') {
    part(group, body, .62, .2, .48, 0, .22, 0);
    part(group, '#ce8969', .46, .07, .36, 0, .35, 0);
    for (const side of [-1, 1]) {
      for (let leg = 0; leg < 3; leg++) {
        const limb = part(group, '#935640', .27, .07, .09, side * (.42 + leg * .035), .13, (leg - 1) * .17);
        limb.rotation.y = side * (leg - 1) * .32;
        group.userData.walkParts.push({ mesh: limb, phase: leg * Math.PI + (side > 0 ? Math.PI : 0), axis: 'z' });
      }
      part(group, body, .28, .11, .11, side * .43, .22, .37);
      part(group, '#d49470', .21, .18, .2, side * .59, .24, .48);
      part(group, '#342c2b', .065, .07, .06, side * .17, .49, .29);
      part(group, body, .045, .16, .045, side * .17, .43, .29);
    }
  } else if (['animal', 'small', 'rabbit'].includes(spec.shape)) {
    const small = spec.shape !== 'animal';
    const scale = small ? .65 : ['horse', 'donkey', 'mule', 'camel', 'llama'].includes(type) ? 1.2 : 1;
    const wool = type === 'sheep';
    part(group, body, 1.22 * scale, .84 * scale, .76 * scale, 0, .96 * scale, 0);
    if (wool) {
      part(group, '#f6f3e8', 1.29, .91, .82, 0, 1.02, -.02);
      part(group, '#f6f3e8', .74, .27, .79, 0, 1.56, -.02);
    }
    part(group, head, .58 * scale, .56 * scale, .55 * scale, 0, 1.27 * scale, .62 * scale);
    for (const x of [-.38, .38]) for (const z of [-.22, .22]) {
      const leg = part(group, wool ? '#d7d4c8' : head, .21 * scale, .65 * scale, .22 * scale, x * scale, .34 * scale, z * scale);
      group.userData.walkParts.push({ mesh: leg, phase: (x < 0) === (z < 0) ? 0 : Math.PI, axis: 'x' });
      if (['cow', 'horse', 'donkey', 'mule', 'pig'].includes(type)) part(group, type === 'pig' ? '#c77f83' : '#42362f', .23 * scale, .11 * scale, .24 * scale, x * scale, .07 * scale, z * scale);
    }
    if (type === 'cow') {
      for (const x of [-.36, .19]) {
        part(group, '#e7dfce', .035, .28, .33, x, 1.1, -.39);
        part(group, '#e7dfce', .035, .2, .2, x + .13, .83, .39);
      }
      part(group, '#dfb9b4', .45, .15, .36, 0, .48, 0);
      for (const x of [-.12, .12]) part(group, '#cc9a96', .08, .08, .07, x, .37, .06);
    }
    if (type === 'cow' || type === 'mooshroom') {
      const spots = type === 'cow' ? '#e3d9c7' : '#f1d6cd';
      for (const x of [-.58, .58]) {
        part(group, spots, .025, .25, .2, x * scale, .97 * scale, -.12 * scale);
        part(group, spots, .025, .18, .15, x * scale, .74 * scale, .22 * scale);
      }
    }
    if (type === 'pig') {
      part(group, '#d8848b', .36, .28, .17, 0, 1.18, .98);
      for (const x of [-.1, .1]) part(group, '#ad636d', .06, .07, .025, x, 1.17, 1.075);
      for (const x of [-.22, .22]) part(group, head, .16, .23, .16, x, 1.61, .6);
      part(group, head, .13, .13, .25, 0, 1.04, -.57);
    }
    if (type === 'horse' || type === 'donkey' || type === 'mule') {
      part(group, head, .48, .76, .43, 0, 1.66, .48);
      part(group, head, .43, .26, .46, 0, 1.37, .93);
      part(group, '#5d4336', .17, .57, .2, 0, 1.21, -.57);
      for (const x of [-.2, .2]) part(group, head, .17, .3, .15, x, 2.13, .48);
      part(group, '#5d4336', .42, .1, .2, 0, 2.04, .18);
    }
    if (['rabbit', 'cat', 'wolf', 'fox', 'ocelot'].includes(type)) {
      for (const x of [-.18, .18]) part(group, head, .16 * scale, (type === 'rabbit' ? .55 : .34) * scale, .16 * scale, x * scale, 1.65 * scale, .58 * scale);
      part(group, head, .12 * scale, .12 * scale, .45 * scale, 0, .95 * scale, -.56 * scale);
    }
    if (type === 'sheep') {
      part(group, '#f6f3e8', .67, .29, .3, 0, 1.56, .43);
      for (const x of [-.31, .31]) part(group, '#f6f3e8', .18, .25, .22, x, 1.38, .61);
    }
    if (type === 'cow' || type === 'mooshroom' || type === 'goat') for (const x of [-.26, .26]) part(group, '#ded8c9', .17, .26, .17, x * scale, 1.66 * scale, .48 * scale);
    if (type === 'cow' || type === 'sheep' || type === 'wolf' || type === 'cat') part(group, type === 'cow' ? '#bfa6a0' : head, .32 * scale, .19 * scale, .24 * scale, 0, 1.13 * scale, .94 * scale);
    if (type === 'mooshroom') for (const z of [-.32, .32]) {
      part(group, '#dfd3bb', .18, .16, .18, 0, 1.64, z);
      part(group, '#b53d3d', .46, .1, .43, 0, 1.76, z);
    }
    if (type === 'goat') part(group, '#d7d4c8', .18, .36, .17, 0, 1.08, .95);
    if (type === 'camel') {
      part(group, '#a77948', .48, .42, .55, 0, 1.58, -.22);
      part(group, head, .38, .9, .38, 0, 1.8, .48);
      part(group, head, .55, .28, .43, 0, 2.18, .74);
      for (const x of [-.17, .17]) part(group, head, .12, .27, .14, x, 2.4, .56);
      part(group, '#755637', .16, .35, .17, 0, 1.2, -.61);
    }
    if (type === 'llama') {
      part(group, '#e4d4b8', .9, .18, .64, 0, 1.5, 0);
      part(group, head, .33, .88, .34, 0, 1.78, .5);
      part(group, head, .47, .37, .41, 0, 2.22, .62);
      part(group, '#e5d5bd', .32, .18, .3, 0, 2.13, .97);
      for (const x of [-.17, .17]) part(group, head, .13, .3, .13, x, 2.57, .57);
    }
    if (type === 'sniffer') {
      part(group, '#557c51', 1.05, .2, .75, 0, 1.47, -.06);
      part(group, '#aa6856', .57, .3, .7, 0, 1.15, .9);
      for (const x of [-.15, .15]) part(group, '#5b4c43', .09, .08, .035, x, 1.1, 1.27);
    }
    if (type === 'armadillo') {
      part(group, '#85694f', .69 * scale, .44 * scale, .75 * scale, 0, 1.25 * scale, -.08);
      for (const z of [-.29, -.05, .19]) part(group, '#b89a73', .67 * scale, .08 * scale, .1 * scale, 0, 1.47 * scale, z * scale);
      part(group, '#6e5a49', .16 * scale, .13 * scale, .37 * scale, 0, 1.06 * scale, -.59 * scale);
    }
    if (type === 'frog') {
      for (const x of [-.21, .21]) {
        part(group, '#80ad5b', .21 * scale, .23 * scale, .2 * scale, x * scale, 1.64 * scale, .56 * scale);
        part(group, '#252a24', .09 * scale, .09 * scale, .04, x * scale, 1.67 * scale, .7 * scale);
      }
      part(group, '#5c7847', .33 * scale, .045, .04, 0, 1.13 * scale, .96 * scale);
    }
    if (type === 'panda') {
      for (const x of [-.4, .4]) part(group, '#292d2b', .26, .43, .04, x, 1.02, -.4);
      for (const x of [-.17, .17]) part(group, '#292d2b', .17, .18, .04, x, 1.36, .92);
    }
    if (type === 'fox') {
      part(group, '#f1e4c9', .42 * scale, .17 * scale, .3 * scale, 0, 1.08 * scale, .91 * scale);
      part(group, '#dc874a', .22 * scale, .24 * scale, .56 * scale, 0, .86 * scale, -.63 * scale);
    }
    if (type === 'ocelot') for (const x of [-.4, .4]) for (const z of [-.2, .15]) part(group, '#705c3b', .035, .1 * scale, .08 * scale, x * scale, .98 * scale, z * scale);
    if (type === 'polar_bear') for (const x of [-.21, .21]) part(group, head, .18, .18, .16, x, 1.63, .53);
    if (type === 'turtle') {
      part(group, '#426746', .83 * scale, .23 * scale, .91 * scale, 0, 1.32 * scale, -.04);
      part(group, '#668458', .67 * scale, .08 * scale, .73 * scale, 0, 1.47 * scale, -.04);
    }
    for (const x of [-.16, .16]) group.userData.blinkParts.push(part(group, '#24242a', .078 * scale, .09 * scale, .035, x * scale, 1.37 * scale, .91 * scale));
  } else if (spec.shape === 'bird' || spec.shape === 'bee' || spec.shape === 'bat') {
    const flying = spec.shape !== 'bird' || spec.flyingBird;
    part(group, body, .58, .5, .53, 0, flying ? 1.35 : .66, 0);
    part(group, head, .38, .38, .4, 0, flying ? 1.4 : .92, .38);
    const wingColor = type === 'parrot' ? '#3b83b4' : type === 'seagull' ? '#d9deda' : type === 'eagle' ? '#4f3c33' : type === 'sparrow' ? '#80634c' : flying ? '#d4d9d0' : '#e3ddd0';
    for (const x of [-.4, .4]) group.userData.wings.push({ mesh: part(group, wingColor, spec.flyingBird ? .55 : .38, .12, .55, x, flying ? 1.57 : .72, 0), side: Math.sign(x) });
    if (spec.flyingBird) {
      part(group, type === 'eagle' ? '#d3ad63' : '#d8a35b', .16, .12, .28, 0, 1.32, .68);
      part(group, wingColor, .3, .12, .44, 0, 1.24, -.46);
    }
    if (!flying) {
      for (const x of [-.15, .15]) group.userData.walkParts.push({ mesh: part(group, '#a8723f', .08, .34, .08, x, .2, 0), phase: x < 0 ? 0 : Math.PI, axis: 'x' });
      part(group, '#e8aa46', .2, .13, .22, 0, .87, .62);
      if (type === 'chicken') {
        part(group, '#c94037', .14, .25, .15, 0, 1.2, .37);
        part(group, '#c94037', .12, .18, .08, 0, .7, .61);
        for (const x of [-.18, 0, .18]) part(group, '#f5f1e4', .16, .3, .16, x, .78, -.37);
      }
      if (type === 'parrot') {
        part(group, '#e4bd4e', .18, .17, .24, 0, .95, .64);
        part(group, '#db514b', .18, .22, .17, 0, 1.2, .39);
        for (const x of [-.15, .15]) part(group, '#3b83b4', .14, .42, .17, x, .61, -.39);
      }
    }
    if (type === 'bee') for (const z of [-.2, .05]) part(group, '#40372d', .6, .09, .065, 0, 1.35, z);
    for (const x of [-.12, .12]) group.userData.blinkParts.push(part(group, '#25232a', .07, .07, .04, x, flying ? 1.44 : .97, .6));
  } else if (spec.shape === 'fish') {
    part(group, body, .9, .55, .48, 0, .75, 0);
    part(group, head, .34, .4, .39, 0, .76, .55);
    part(group, body, .17, .45, .55, 0, .78, -.57);
    for (const x of [-.16, .16]) part(group, '#272934', .07, .07, .04, x, .83, .78);
  } else if (spec.shape === 'squid') {
    part(group, body, .75, .72, .75, 0, 1.2, 0);
    for (const x of [-.3, -.1, .1, .3]) part(group, body, .12, .6, .12, x, .52, 0);
    for (const x of [-.17, .17]) part(group, '#232a32', .09, .09, .04, x, 1.29, .39);
  } else if (spec.shape === 'ghast') {
    part(group, body, 2.3, 2.3, 2.3, 0, 2.4, 0);
    for (const x of [-.65, -.2, .2, .65]) part(group, body, .17, 1.2, .2, x, .7, .25);
    for (const x of [-.42, .42]) part(group, '#343038', .31, .28, .05, x, 2.55, 1.18);
  } else if (spec.shape === 'blaze') {
    part(group, body, .55, .85, .55, 0, 1.3, 0);
    for (const x of [-.7, .7]) for (const z of [-.4, .4]) part(group, body, .18, .8, .18, x, 1.3, z);
    for (const x of [-.12, .12]) part(group, '#312a28', .07, .08, .04, x, 1.47, .29);
  } else if (spec.shape === 'dragon') {
    part(group, body, 2.5, 1.25, 3, 0, 2.7, 0);
    part(group, head, 1.15, .82, 1.25, 0, 3, 2);
    for (const x of [-2.2, 2.2]) part(group, body, 3, .16, 1.5, x, 3.15, -.35);
    part(group, body, .55, .55, 2.2, 0, 2.7, -2.5);
    for (const x of [-.28, .28]) part(group, '#b269d7', .16, .12, .06, x, 3.14, 2.66);
  } else if (spec.shape === 'wither') {
    part(group, body, 1.5, .6, .5, 0, 2.2, 0);
    for (const x of [-.8, 0, .8]) part(group, head, .53, .53, .53, x, 2.75, .15);
    for (const x of [-.8, 0, .8]) part(group, '#15151a', .22, .22, .04, x, 2.8, .44);
  } else if (spec.shape === 'spider') {
    part(group, body, .9, .48, 1.15, 0, .6, -.15);
    part(group, head, .56, .42, .52, 0, .62, .63);
    for (const x of [-.59, .59]) for (const z of [-.48, -.12, .22, .56]) {
      const leg = part(group, body, .55, .13, .13, x, .51, z);
      group.userData.walkParts.push({ mesh: leg, phase: (x < 0) === (z < 0) ? 0 : Math.PI, axis: 'z' });
      part(group, body, .15, .35, .13, x + Math.sign(x) * .27, .31, z);
    }
    for (const x of [-.16, .16]) part(group, '#e0413d', .1, .08, .05, x, .7, .91);
  } else if (spec.shape === 'slime') {
    part(group, body, 1, 1, 1, 0, .55, 0);
    for (const x of [-.2, .2]) part(group, '#2f6540', .13, .15, .04, x, .72, .52);
    part(group, '#2f6540', .35, .07, .04, 0, .35, .52);
  } else if (spec.shape === 'creeper') {
    part(group, body, .67, 1.12, .53, 0, 1.04, 0);
    part(group, head, .66, .65, .66, 0, 1.91, .08);
    for (const x of [-.21, .21]) for (const z of [-.19, .19]) group.userData.walkParts.push({ mesh: part(group, body, .2, .45, .2, x, .28, z), phase: (x < 0) === (z < 0) ? 0 : Math.PI, axis: 'x' });
    for (const x of [-.16, .16]) part(group, '#253e2b', .13, .15, .04, x, 2.03, .43);
    part(group, '#253e2b', .19, .2, .04, 0, 1.8, .43);
  } else {
    const tall = spec.shape === 'enderman' ? 1.35 : spec.shape === 'golem' ? 1.25 : 1;
    const isZombie = ['zombie', 'drowned', 'husk'].includes(type);
    const isSkeleton = ['skeleton', 'stray', 'bogged', 'parched', 'wither_skeleton'].includes(type);
    const trousers = isZombie ? '#3d5377' : body;
    part(group, body, (isSkeleton ? .52 : .7) * tall, .85 * tall, .39 * tall, 0, 1.17 * tall, 0);
    part(group, head, .56 * tall, .55 * tall, .55 * tall, 0, 1.88 * tall, 0);
    for (const x of [-.18, .18]) group.userData.walkParts.push({ mesh: part(group, trousers, .25 * tall, .7 * tall, .3 * tall, x * tall, .39 * tall, 0), phase: x < 0 ? 0 : Math.PI, axis: 'x' });
    for (const x of [-.5, .5]) part(group, isZombie ? head : body, .21 * tall, .8 * tall, .27 * tall, x * tall, 1.12 * tall, .04);
    if (isSkeleton) {
      for (const y of [.96, 1.09, 1.22]) part(group, '#b0aa9e', .48, .045, .42, 0, y, .015);
      for (const x of [-.14, .14]) part(group, '#393630', .12, .13, .04, x, 1.97, .3);
      part(group, '#48443d', .11, .1, .04, 0, 1.81, .3);
      part(group, '#605e58', .34, .04, .04, 0, 1.69, .3);
    } else {
      for (const x of [-.14, .14]) group.userData.blinkParts.push(part(group, type === 'enderman' ? '#b269d7' : '#28262c', .08, .08, .04, x * tall, 1.95 * tall, .3 * tall));
    }
    if (isZombie) {
      part(group, '#406879', .72, .11, .41, 0, 1.44, 0);
      for (const x of [-.18, .18]) part(group, '#26334a', .24, .14, .32, x, .09, .02);
    }
    if (type === 'witch') {
      part(group, '#43344d', .9, .12, .9, 0, 2.27, 0);
      part(group, '#43344d', .52, .43, .52, 0, 2.51, 0);
      part(group, '#725b39', .56, .07, .56, 0, 2.34, 0);
      part(group, '#879668', .17, .23, .2, 0, 1.81, .4);
    }
    if (type === 'iron_golem') {
      part(group, '#81a96d', .2, .12, .42, .31, 1.45, .02);
      part(group, '#817b70', .23, .07, .04, 0, 2.02 * tall, .3 * tall);
      part(group, '#c7c5b5', .2, .32, .2, 0, 1.77 * tall, .38 * tall);
    }
  }
  return group;
}

export function createMobs(scene, world) {
  const mobs = new Map();
  let nextId = 0;
  let spawnTimer = 0;
  let passiveIndex = 0, neutralIndex = 0, hostileIndex = 0;
  const counts = { passive: 0, neutral: 0, hostile: 0, boss: 0 };

  function remove(mob) {
    scene.remove(mob.group);
    scene.remove(mob.shadow);
    mobs.delete(mob.id);
    counts[MOB_TYPES[mob.type].group]--;
  }

  function clear() {
    for (const mob of mobs.values()) remove(mob);
    spawnTimer = 0;
  }

  function spawn(type, player, angle = 0, requestedPosition = null) {
    const spec = MOB_TYPES[type];
    if (!spec || mobs.size >= 24) return null;
    for (let attempt = 0; attempt < (requestedPosition ? 1 : 10); attempt++) {
      const direction = angle + attempt * .71;
      const distance = spec.group === 'hostile' ? 18 : 13;
      const x = requestedPosition && attempt === 0 ? requestedPosition.x : player.x + Math.cos(direction) * distance;
      const z = requestedPosition && attempt === 0 ? requestedPosition.z : player.z + Math.sin(direction) * distance;
      const bx = Math.floor(x), bz = Math.floor(z);
      const oceanTurtle = type === 'turtle' && world.getBiome?.(bx, bz) === 'ocean';
      const waterBorn = spec.aquatic || oceanTurtle;
      const surface = world.getSurfaceHeight(bx, bz);
      if (type === 'crab' && !requestedPosition && surface < (world.seaLevel ?? 15) - 4) continue;
      const y = requestedPosition && attempt === 0 && Number.isInteger(requestedPosition.y) ? requestedPosition.y : spec.flyingBird ? Math.max(surface, world.getBiome?.(bx, bz) === 'ocean' ? world.seaLevel ?? 15 : surface) + 4 + nextId % 3 : type === 'crab' ? surface : waterBorn ? Math.min((world.seaLevel ?? 15) - 2, surface + 1) : surface;
      if (!requestedPosition && spec.biomes && !spec.biomes.includes(world.getBiome?.(bx, bz) || 'plains')) continue;
      const inWater = ['water', 'seagrass', 'kelp', 'coral'].includes(world.getBlock(bx, y, bz));
      if (waterBorn && !requestedPosition && !inWater) continue;
      if (!inWater && (world.getBlock(bx, y, bz) || world.getBlock(bx, y + 1, bz))) continue;
      if (!requestedPosition && (type === 'cat' || type === 'iron_golem')) {
        if (typeof world.isInVillage === 'function' && !world.isInVillage(bx, bz)) continue;
      }
      const id = nextId++;
      const group = model(type);
      group.userData.mobId = id;
      group.userData.mobType = type;
      group.position.set(x, y, z);
      scene.add(group);
      const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
      shadow.rotation.x = -Math.PI / 2;
      shadow.scale.setScalar(['dragon', 'ghast', 'wither'].includes(spec.shape) ? 1.7 : spec.shape === 'animal' ? .75 : .48);
      shadow.position.set(x, y + .025, z);
      shadow.visible = !(inWater && waterBorn) && !spec.flyingBird;
      scene.add(shadow);
      const mob = { id, type, group, shadow, x, y, z, homeX: x, homeY: y, homeZ: z, aquatic: inWater && waterBorn, health: spec.health, cooldown: 0, hurtTimer: 0, fearTimer: 0, blinkTimer: 0, nextBlink: 2.5 + id % 4, wanderTime: 1.5 + id % 3, idleTime: 0, wanderAngle: id * 2.4, phase: id * 2.7, startPhase: id * 2.7, walkCycle: 0, age: 0, angry: false, fuse: 0, manual: Boolean(requestedPosition) };
      mobs.set(id, mob);
      counts[spec.group]++;
      return mob;
    }
    return null;
  }

  function moveOnGround(mob, vx, vz, step) {
    const trapped = world.getBlock(Math.floor(mob.x), Math.floor(mob.y), Math.floor(mob.z)) === 'cobweb';
    const nx = mob.x + vx * step * (trapped ? .2 : 1), nz = mob.z + vz * step * (trapped ? .2 : 1);
    const nextY = world.getSurfaceHeight(Math.floor(nx), Math.floor(nz));
    const feetBlock = world.getBlock(Math.floor(nx), nextY, Math.floor(nz));
    const headBlock = world.getBlock(Math.floor(nx), nextY + 1, Math.floor(nz));
    if (Math.abs(nextY - mob.y) > 1 || feetBlock && feetBlock !== 'cobweb' || headBlock && headBlock !== 'cobweb') return false;
    mob.x = nx; mob.z = nz; mob.y = nextY;
    return true;
  }

  function face(mob, angle, dt) {
    const current = mob.group.rotation.y;
    mob.group.rotation.y += Math.atan2(Math.sin(angle - current), Math.cos(angle - current)) * Math.min(1, dt * 8);
  }

  function canSeePlayer(mob, player) {
    const dx = player.x - mob.x, dz = player.z - mob.z;
    const distance = Math.hypot(dx, dz);
    const steps = Math.floor(distance / .35);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = Math.floor(mob.x + dx * t);
      const y = Math.floor(mob.y + 1.45 + (player.y - mob.y) * t);
      const z = Math.floor(mob.z + dz * t);
      const block = world.getBlock(x, y, z);
      if (block && !['glass', 'water', 'seagrass', 'kelp', 'coral', 'leaves', 'birch_leaves', 'willow_leaves', 'spruce_leaves', 'cobweb', 'rope', 'ladder', 'wooden_door_open', 'wooden_door_top_open'].includes(block)) return false;
    }
    return true;
  }

  function update(delta, player, isNight, active, onAttack = () => {}, ignorePlayer = false) {
    if (!active) return;
    const dt = Math.min(Math.max(delta, 0), .1);
    spawnTimer += dt;
    if (spawnTimer >= 2.5) {
      spawnTimer = 0;
      const biome = world.getBiome?.(Math.floor(player.x), Math.floor(player.z)) || 'plains';
      const animals = NATURAL_ANIMALS_BY_BIOME[biome] || NATURAL_ANIMALS_BY_BIOME.plains;
      const inVillage = world.isInVillage?.(Math.floor(player.x), Math.floor(player.z));
      const passivePool = inVillage ? [...animals.passive, 'cat'] : animals.passive;
      const neutralPool = inVillage ? [...animals.neutral, 'iron_golem'] : animals.neutral;
      for (let i = 0; i < 2 && counts.passive < 12; i++) spawn(passivePool[passiveIndex++ % passivePool.length], player, nextId * 2.4 + i);
      if (neutralPool.length && counts.neutral < 4) spawn(neutralPool[neutralIndex++ % neutralPool.length], player, nextId * 1.8);
      if (isNight && counts.neutral < 6) spawn(['spider', 'enderman'][neutralIndex++ % 2], player, nextId * 1.4);
      if (isNight && counts.hostile < 6) spawn(hostileTypes[hostileIndex++ % hostileTypes.length], player, nextId * 1.7 + 1);
    }
    for (const mob of mobs.values()) {
      const spec = MOB_TYPES[mob.type];
      const dx = player.x - mob.x, dz = player.z - mob.z;
      const distance = Math.hypot(dx, dz);
      mob.age += dt;
      if (distance > 46 || (!mob.manual && (mob.age > 105 || (spec.group === 'hostile' && !isNight)))) { remove(mob); continue; }
      mob.cooldown = Math.max(0, mob.cooldown - dt);
      mob.hurtTimer = Math.max(0, mob.hurtTimer - dt);
      mob.fearTimer = Math.max(0, mob.fearTimer - dt);
      mob.blinkTimer = Math.max(0, mob.blinkTimer - dt);
      if (mob.age >= mob.nextBlink) { mob.blinkTimer = .12; mob.nextBlink += 2.8 + (mob.id * 1.37 % 2.6); }
      for (const eye of mob.group.userData.blinkParts || []) eye.visible = mob.blinkTimer === 0;
      const breath = Math.sin(mob.age * 2.1 + mob.startPhase) * .008;
      const pulse = mob.hurtTimer * .35 + (mob.type === 'creeper' ? mob.fuse * Math.sin(mob.age * 24) * .06 : 0);
      const size = mob.type === 'sparrow' ? .7 : mob.type === 'eagle' ? 1.3 : 1;
      mob.group.scale.set(size * (1 + pulse + breath), size * (1 + pulse - breath), size * (1 + pulse + breath));
      mob.phase += dt * (spec.shape === 'slime' ? 3 : .7);
      const oldX = mob.x, oldZ = mob.z;
      const nearHeight = Math.abs(player.y - mob.y) < 3;
      const chasing = !ignorePlayer && (spec.group === 'hostile' || spec.group === 'boss' || mob.angry || (mob.type === 'spider' && isNight)) && nearHeight && distance < 15 && distance > (spec.range ? 5 : 1.35);
      const fleeing = !ignorePlayer && spec.group === 'passive' && mob.fearTimer > 0 && distance < 18 && distance > .1;
      if (spec.flyingBird) {
        mob.wanderTime -= dt;
        if (mob.wanderTime <= 0) { mob.wanderTime = 1.6 + (mob.id + mob.age) % 2.4; mob.wanderAngle += .5 + (mob.id * .9 + mob.age) % 1.8; }
        const angle = fleeing ? Math.atan2(mob.x - player.x, mob.z - player.z) : mob.wanderAngle;
        const nx = mob.x + Math.sin(angle) * spec.speed * dt, nz = mob.z + Math.cos(angle) * spec.speed * dt;
        if (!world.getBlock(Math.floor(nx), Math.floor(mob.y), Math.floor(nz))) { mob.x = nx; mob.z = nz; face(mob, angle, dt); }
        else mob.wanderAngle += 1.5;
        mob.y = mob.homeY + Math.sin(mob.phase * 2.2) * .43;
      } else if (mob.aquatic) {
        mob.wanderTime -= dt;
        if (mob.wanderTime <= 0) { mob.wanderTime = 1.5 + (mob.id + mob.age) % 2.5; mob.wanderAngle += 1 + (mob.id * .7 + mob.age) % 3; }
        const angle = fleeing ? Math.atan2(mob.x - player.x, mob.z - player.z) : mob.wanderAngle;
        const speed = spec.speed * (fleeing ? 2 : 1.2) * dt;
        const nx = mob.x + Math.sin(angle) * speed, nz = mob.z + Math.cos(angle) * speed;
        if (['water', 'seagrass', 'kelp', 'coral'].includes(world.getBlock(Math.floor(nx), Math.floor(mob.homeY), Math.floor(nz)))) { mob.x = nx; mob.z = nz; face(mob, angle + (mob.type === 'crab' ? Math.PI / 2 : 0), dt); }
        else mob.wanderAngle += 1.7;
        mob.y = mob.type === 'crab' ? world.getSurfaceHeight(Math.floor(mob.x), Math.floor(mob.z)) + .05
          : Math.max(world.getSurfaceHeight(Math.floor(mob.x), Math.floor(mob.z)) + .5, Math.min((world.seaLevel ?? 15) - 1.6, mob.homeY + Math.sin(mob.phase * 2) * .22));
      } else if (chasing) {
        moveOnGround(mob, dx / distance, dz / distance, spec.speed * dt);
        face(mob, Math.atan2(dx, dz), dt);
      } else if (fleeing) {
        const awayX = mob.x - player.x, awayZ = mob.z - player.z;
        const away = Math.hypot(awayX, awayZ);
        if (!moveOnGround(mob, awayX / away, awayZ / away, spec.speed * 2.5 * dt)) {
          mob.wanderAngle += 2.2 * dt;
          moveOnGround(mob, Math.sin(mob.wanderAngle), Math.cos(mob.wanderAngle), spec.speed * 2 * dt);
        }
        face(mob, Math.atan2(mob.x - oldX, mob.z - oldZ), dt);
      } else if (ignorePlayer || (spec.group !== 'hostile' && !mob.angry)) {
        if (mob.idleTime > 0) mob.idleTime -= dt;
        else {
          mob.wanderTime -= dt;
          if (mob.wanderTime <= 0) {
            mob.idleTime = .7 + (mob.id * .7 + mob.age * .3) % 1.4;
            mob.wanderTime = 1.6 + (mob.id * .9 + mob.age * .4) % 2.1;
            mob.wanderAngle += 1.1 + (mob.id * .37 + mob.age * .2) % 2.8;
          } else {
            const fromHome = Math.hypot(mob.x - mob.homeX, mob.z - mob.homeZ);
            const angle = fromHome > 5 ? Math.atan2(mob.homeX - mob.x, mob.homeZ - mob.z) : mob.wanderAngle;
            if (moveOnGround(mob, Math.sin(angle), Math.cos(angle), spec.speed * dt)) face(mob, angle, dt);
            else { mob.wanderAngle += 1.5; mob.idleTime = .4; }
          }
        }
        if (!ignorePlayer && mob.idleTime > 0 && distance < 4 && nearHeight) face(mob, Math.atan2(dx, dz), dt * .3);
      }
      const distanceMoved = Math.hypot(mob.x - oldX, mob.z - oldZ);
      const gait = dt > 0 ? Math.min(1, distanceMoved / dt / 1.6) : 0;
      mob.walkCycle += distanceMoved * 10;
      for (const { mesh, phase, axis } of mob.group.userData.walkParts || []) mesh.rotation[axis] = Math.sin(mob.walkCycle + phase) * .55 * gait;
      for (const { mesh, side } of mob.group.userData.wings || []) mesh.rotation.z = Math.sin(mob.phase * 12) * .3 * side;
      const bob = (['bee', 'bat', 'slime', 'rabbit'].includes(mob.type) ? Math.abs(Math.sin(mob.phase * 4)) * .12 : 0) + Math.abs(Math.sin(mob.walkCycle * 2)) * .035 * gait;
      mob.group.position.set(mob.x, mob.y + bob, mob.z);
      mob.shadow.position.set(mob.x, mob.y + .025, mob.z);
      const attackRange = spec.range || (mob.type === 'creeper' ? 2.4 : 1.65);
      if (!ignorePlayer && (spec.group === 'hostile' || spec.group === 'boss' || mob.angry || (mob.type === 'spider' && isNight)) && distance < attackRange && Math.abs(player.y - mob.y) < 3.5 && mob.cooldown === 0 && canSeePlayer(mob, player)) {
        if (mob.type === 'creeper') {
          mob.fuse += dt;
          if (mob.fuse >= .9) { onAttack(spec.damage, mob.type); remove(mob); continue; }
        } else {
          onAttack(spec.damage || 2, mob.type);
          mob.cooldown = spec.range ? 2.2 : 1.5;
          if (mob.type === 'enderman') { mob.x = player.x + Math.sin(mob.phase) * 7; mob.z = player.z + Math.cos(mob.phase) * 7; }
        }
      } else if (mob.type === 'creeper') mob.fuse = 0;
    }
  }

  function raycast(camera, raycaster, distance = 4) {
    raycaster.setFromCamera(center, camera);
    raycaster.far = distance;
    const hit = raycaster.intersectObjects([...mobs.values()].map((mob) => mob.group), true)[0];
    if (!hit) return null;
    let object = hit.object;
    while (object && object.userData.mobId === undefined) object = object.parent;
    const mob = object ? mobs.get(object.userData.mobId) : null;
    return mob ? { mob, distance: hit.distance, point: hit.point.clone() } : null;
  }

  function hit(mob, damage, source = null) {
    if (!mobs.has(mob.id)) return null;
    mob.health -= damage;
    mob.hurtTimer = .22;
    mob.angry = MOB_TYPES[mob.type].group === 'neutral';
    if (MOB_TYPES[mob.type].group === 'passive') mob.fearTimer = 5;
    if (mob.health > 0) {
      if (source && MOB_TYPES[mob.type].group !== 'boss') {
        const dx = mob.x - source.x, dz = mob.z - source.z;
        const length = Math.hypot(dx, dz) || 1;
        const nx = mob.x + dx / length * .38, nz = mob.z + dz / length * .38;
        const ny = world.getSurfaceHeight(Math.floor(nx), Math.floor(nz));
        if (Math.abs(ny - mob.y) <= 1 && !world.getBlock(Math.floor(nx), ny, Math.floor(nz))) {
          mob.homeX += nx - mob.x;
          mob.homeZ += nz - mob.z;
          mob.x = nx; mob.z = nz; mob.y = ny;
        }
      }
      return null;
    }
    const drops = lootFor(mob.type);
    remove(mob);
    return drops;
  }

  return {
    update, raycast, hit, spawn, clear,
    has(mob) { return mobs.has(mob.id); },
    get count() { return mobs.size; },
    get counts() { return { ...counts }; },
    get boss() {
      const mob = [...mobs.values()].find((entry) => MOB_TYPES[entry.type].group === 'boss');
      return mob ? { name: MOB_TYPES[mob.type].name, health: mob.health, maxHealth: MOB_TYPES[mob.type].health } : null;
    },
  };
}

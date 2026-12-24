import * as THREE from 'three';
import { createWorld, BLOCKS, miningDrop, facingFromDirection, isPassableBlock } from './world.js';
import { OPENABLE_BLOCKS } from './extra-blocks.js';
import { createPlayer } from './player.js';
import { ITEMS, RECIPES, HOTBAR, bestPickaxe, autoAssignHotbar, canCraft, craft } from './crafting.js';
import { itemIcon } from './icons.js';
import { createSurvival } from './survival.js';
import { createMobs, MOB_TYPES } from './mobs.js';
import { createArrows, consumeArrow, bowPower } from './combat.js';
import { createBackpack, backpackStats, storeInBackpack, storeHotbarSlot, takeFromBackpack, moveBackpackStack } from './backpack.js';
import { createWeather } from './weather.js';
import { createBlockEffects } from './block-effects.js';
import { createWaterBubbles } from './water-bubbles.js';
import { createMinecart } from './minecart.js';
import './style.css';

const $ = (selector) => document.querySelector(selector);
const dragHas = (event, type) => Array.from(event.dataTransfer?.types || []).includes(type);
for (const [type, spec] of Object.entries(MOB_TYPES)) ITEMS[`spawn_${type}`] = { name: `Invocar ${spec.name}`, icon: '●', color: spec.body, spawn: type };
const SAVE_KEY = 'blocklands-save-v1';
let saved = null;
try { saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch { /* Ignore damaged saves. */ }
const inventory = { ...(saved?.inventory || {}) };
const backpack = createBackpack(saved?.backpack);
let mode = saved?.mode === 'creative' ? 'creative' : 'survival';
const survival = createSurvival(saved?.survival);
const hotbarSlots = Array.isArray(saved?.hotbar) && saved.hotbar.length === 9
  ? saved.hotbar.map((id) => id === 'pickaxe' || (ITEMS[id] && (mode === 'creative' || inventory[id] > 0)) ? id : null)
  : [...HOTBAR];
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, .05, 110);
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
const pixelRatio = () => Math.min(devicePixelRatio, 1.5);
renderer.setPixelRatio(pixelRatio());
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
$('#game').appendChild(renderer.domElement);
const savedPosition = saved?.position && ['x', 'y', 'z'].every((axis) => Number.isFinite(saved.position[axis])) ? saved.position : undefined;
const world = createWorld(scene, saved?.world, savedPosition);
const drainedConstructionWater = world.drainConstructionFlooding();
const minecart = createMinecart(scene, world, saved?.minecart);
const player = createPlayer(camera, document.body, world, savedPosition, saved?.respawnPoint);
player.setMode(mode);
world.setVillagersEnabled(mode === 'survival');
const crouchButton = $('#crouch-button');
const mobs = createMobs(scene, world);
const arrows = createArrows(scene, world, mobs);
const weather = createWeather(scene, world);
const blockEffects = createBlockEffects(scene, world);
const waterBubbles = createWaterBubbles(scene, world);
if (!savedPosition) camera.rotation.y = -Math.PI / 2;
const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();
const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006)), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8 }));
outline.visible = false;
scene.add(outline);
let target = null;
let firstHook = null;
let selected = 0;
let assignSlot = 0;
let inventoryCategory = 'all';
let inventoryQuery = '';
let craftableOnly = false;
let mining = false;
let miningKey = '';
let miningTime = 0;
let inventoryOpen = false;
let chestOpen = false;
let activeChest = null;
let started = false;
let fpsFrames = 0;
let fpsTime = 0;
let saveTimer;
let toastTimer;
let resetting = false;
let diamondsFound = saved?.diamondsFound || inventory.diamond || 0;
let lastSurvivalHud = '';
let attackCooldown = 0;
let bowDrawing = false;
let bowChargeTime = 0;
let lavaDamageTime = 0;
const cartKeys = new Set();
const droppedItems = [];

function spawnDrop(id, x, y, z) {
  if (!ITEMS[id]) return;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(.24, .24, .24), new THREE.MeshLambertMaterial({ color: ITEMS[id].color || '#b7b7a9' }));
  mesh.position.set(x, y, z);
  scene.add(mesh);
  droppedItems.push({ id, x, y, z, mesh });
}
for (const drop of saved?.drops || []) if (drop && ITEMS[drop.id] && [drop.x, drop.y, drop.z].every(Number.isFinite)) spawnDrop(drop.id, drop.x, drop.y, drop.z);

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2300);
}

function save() {
  if (resetting) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ inventory, backpack, hotbar: hotbarSlots, diamondsFound, mode, survival: survival.serialize(), world: world.serialize(), position: player.feet, respawnPoint: player.respawnPoint, minecart: minecart.serialize(), drops: droppedItems.map(({ id, x, y, z }) => ({ id, x, y, z })) })); }
  catch { showToast('No se pudo guardar la partida'); }
}
function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 450); }
if (drainedConstructionWater) scheduleSave();
window.addEventListener('beforeunload', save);
setInterval(() => { if (player.controls.isLocked) save(); }, 10000);

function slotItem(index) {
  const id = hotbarSlots[index] === 'pickaxe' ? bestPickaxe(inventory) : hotbarSlots[index];
  return id && !(mode === 'creative' && ITEMS[id]?.spawn) && (mode === 'creative' || inventory[id] > 0) ? id : null;
}
function selectedItem() { return slotItem(selected); }
function tool() { const item = ITEMS[selectedItem()]; return item?.tier || item?.woodSpeed ? item : null; }
function itemArt(id, className) { return id ? `<img class="${className}" src="${itemIcon(id)}" alt="">` : `<span class="${className}"></span>`; }
function addItem(id, amount = 1) {
  const firstPickup = !inventory[id];
  inventory[id] = (inventory[id] || 0) + amount;
  if (firstPickup) autoAssignHotbar(hotbarSlots, inventory, id);
  renderInventory(); renderHotbar(); scheduleSave();
}
function renderSurvival() {
  const { health, hunger } = survival.state;
  const hudKey = `${health}:${hunger}:${survival.isNight}`;
  if (hudKey === lastSurvivalHud) return;
  lastSurvivalHud = hudKey;
  $('#hearts').innerHTML = Array.from({ length: 10 }, (_, i) => `<span class="${health >= (i + 1) * 2 ? '' : health > i * 2 ? 'half' : 'empty'}">♥</span>`).join('');
  $('#hunger').innerHTML = Array.from({ length: 10 }, (_, i) => `<span class="${hunger >= (i + 1) * 2 ? '' : hunger > i * 2 ? 'half' : 'empty'}">◆</span>`).join('');
  $('#hearts').setAttribute('aria-label', `Vida: ${health} de 20`);
  $('#hunger').setAttribute('aria-label', `Hambre: ${hunger} de 20`);
  $('#day-clock').textContent = survival.isNight ? 'NOCHE' : 'DÍA';
}
function renderMode() {
  if (mode === 'creative' && inventoryCategory === 'mobs') inventoryCategory = 'all';
  document.body.classList.toggle('creative', mode === 'creative');
  $('#inventory-filters [data-category="mobs"]').style.display = mode === 'creative' ? 'none' : '';
  $('#mode-survival').classList.toggle('active', mode === 'survival');
  $('#mode-creative').classList.toggle('active', mode === 'creative');
  $('#terrain-choice').style.display = mode === 'survival' ? '' : 'none';
  for (const terrain of ['relief', 'flat']) {
    const button = $(`#terrain-${terrain}`);
    const active = world.terrainMode === terrain;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  for (const vegetation of ['on', 'off']) {
    const button = $(`#vegetation-${vegetation}`);
    const active = world.vegetationEnabled === (vegetation === 'on');
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  $('#quest-title').textContent = mode === 'creative' ? 'Construye sin límites' : 'Explora y sobrevive';
  $('#quest-text').textContent = mode === 'creative' ? 'Doble Espacio para volar. Explora el océano cerca de X 184, Z 176.' : 'Visita la aldea (X 24, Z 16), el océano (X 184, Z 176) y busca diamantes bajo Y −20.';
  renderSurvival(); renderHotbar(); renderInventory();
}
function renderCrouch() {
  const active = player.crouching;
  if (crouchButton.classList.contains('active') === active) return;
  crouchButton.classList.toggle('active', active);
  crouchButton.setAttribute('aria-pressed', String(active));
  crouchButton.setAttribute('aria-label', active ? 'Levantarse' : 'Agacharse');
  crouchButton.querySelector('.crouch-label').textContent = active ? 'LEVANTARSE' : 'AGACHARSE';
}
function setMode(nextMode) {
  mode = nextMode;
  player.setMode(mode);
  world.setVillagersEnabled(mode === 'survival');
  if (mode === 'creative') mobs.clear();
  renderMode();
  scheduleSave();
}
function setTerrain(nextTerrain) {
  const { x, y, z } = player.feet;
  if (!world.setTerrainMode(nextTerrain, x, z)) return;
  mobs.clear();
  relocateAfterLandscapeChange(x, y, z);
  renderMode();
  save();
}
function setVegetation(enabled) {
  const { x, y, z } = player.feet;
  if (!world.setVegetationEnabled(enabled, x, z)) return;
  mobs.clear();
  if (!player.travelTo({ x, y, z })) relocateAfterLandscapeChange(x, y, z);
  renderMode();
  save();
}
function relocateAfterLandscapeChange(x, y, z) {
  const ground = world.getSurfaceHeight(Math.floor(x), Math.floor(z));
  const preferred = { x, y: Math.max(ground, Math.min(y, ground + 2)), z };
  if (!player.travelTo(preferred)) {
    outer: for (let radius = 0; radius <= 3; radius++)
      for (let dx = -radius; dx <= radius; dx++) for (let dz = -radius; dz <= radius; dz++) {
        const px = Math.floor(x) + dx + .5, pz = Math.floor(z) + dz + .5;
        const surface = world.getSurfaceHeight(Math.floor(px), Math.floor(pz));
        for (let dy = 0; dy <= 5; dy++) if (player.travelTo({ x: px, y: surface + dy, z: pz })) break outer;
      }
  }
}
function categoryOf(id) { return ITEMS[id]?.spawn ? 'mobs' : ITEMS[id]?.food ? 'food' : ITEMS[id]?.weapon || ITEMS[id]?.ammo ? 'weapons' : ITEMS[id]?.tier ? 'tools' : ITEMS[id]?.placeable ? 'blocks' : 'materials'; }
const searchable = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
function availableStations() {
  return new Set(['crafting_table', 'furnace'].filter((id) => world.hasBlockNear(id, player.feet)));
}

function renderHotbar() {
  $('#hotbar').innerHTML = hotbarSlots.map((slot, index) => {
    const id = slotItem(index);
    const item = id ? ITEMS[id] : null;
    const count = id ? inventory[id] || 0 : 0;
    const stackLabel = item?.ranged ? `➶${mode === 'creative' ? '∞' : inventory.arrow || 0}` : item && !item.tier && !item.weapon ? mode === 'creative' ? '∞' : count : '';
    return `<div class="hotbar-slot ${index === selected ? 'selected' : ''}" data-slot="${index}" title="${item?.name || 'Vacío'}"><span class="slot-key">${index + 1}</span>${itemArt(id, 'slot-icon')}${stackLabel !== '' ? `<span class="slot-count">${stackLabel}</span>` : ''}</div>`;
  }).join('');
  renderWeaponView();
}

function renderWeaponView() {
  const id = selectedItem();
  const weapon = ITEMS[id];
  const view = $('#weapon-view');
  if (bowDrawing && !weapon?.ranged) cancelBowDraw();
  view.classList.toggle('has-weapon', Boolean(weapon?.weapon));
  $('#weapon-view-icon').classList.toggle('hidden', !weapon);
  if (weapon) $('#weapon-view-icon').src = itemIcon(id);
  $('#weapon-view-name').textContent = weapon?.ranged ? `${weapon.name} · ${mode === 'creative' ? '∞' : inventory.arrow || 0} flechas` : weapon?.damage ? `${weapon.name} · ${weapon.damage} daño` : weapon?.name || 'Mano vacía';
  $('#weapon-view-hint').textContent = weapon?.ranged ? 'MANTÉN CLIC DER. PARA CARGAR' : weapon?.weapon ? 'CLIC IZQ. PARA ATACAR / PICAR' : 'CLIC IZQ. PICAR · DER. USAR';
}

function pulse(element) {
  element.classList.remove('active');
  void element.offsetWidth;
  element.classList.add('active');
}

function swingWeapon() {
  const view = $('#weapon-view');
  view.classList.remove('swing');
  void view.offsetWidth;
  view.classList.add('swing');
}

function cancelBowDraw() {
  bowDrawing = false;
  bowChargeTime = 0;
  $('#bow-charge').classList.add('hidden');
  $('#bow-charge').classList.remove('ready');
  $('#weapon-view').classList.remove('charging');
}

function renderInventory() {
  if (!inventoryOpen) return;
  const query = searchable(inventoryQuery.trim());
  const owned = (mode === 'creative' ? Object.keys(ITEMS).map((id) => [id, '∞']) : Object.entries(inventory))
    .filter(([id, count]) => (mode === 'creative' || count > 0) && ITEMS[id] && !(mode === 'creative' && ITEMS[id].spawn) && (inventoryCategory === 'all' || categoryOf(id) === inventoryCategory) && searchable(ITEMS[id].name).includes(query))
    .sort(([a], [b]) => ITEMS[a].name.localeCompare(ITEMS[b].name, 'es'));
  const allOwned = Object.entries(inventory).filter(([id, count]) => count > 0 && ITEMS[id]);
  const bag = backpackStats(backpack);
  $('#inventory-summary').textContent = mode === 'creative' ? `Todos los objetos · Mochila ${bag.used}/54` : `${allOwned.length} tipos · ${allOwned.reduce((sum, [, count]) => sum + count, 0)} objetos · Mochila ${bag.used}/54`;
  $('#inventory-result-count').textContent = `${owned.length} encontrados`;
  $('#inventory-items').innerHTML = owned.length ? owned.map(([id, count]) => `<div class="inventory-item ${hotbarSlots[assignSlot] === id ? 'equipped' : ''}" data-item="${id}" draggable="true" role="button" tabindex="0" title="Equipar ${ITEMS[id].name}${ITEMS[id].damage ? ` · ${ITEMS[id].damage} daño` : ''} en la ranura ${assignSlot + 1}">${itemArt(id, 'item-icon')}<span class="item-name">${ITEMS[id].name}</span>${ITEMS[id].weapon ? `<small class="weapon-info">${ITEMS[id].damage} daño · ${ITEMS[id].ranged ? 'arco' : 'cuerpo a cuerpo'}</small>` : ''}<strong>${count === '∞' ? '∞' : `×${count}`}</strong><button type="button" class="store-button" data-store-id="${id}" title="Guardar ${ITEMS[id].name} en la mochila">Guardar →</button></div>`).join('') : '<p class="empty-inventory">No hay objetos que coincidan. Prueba otro filtro o recoge recursos.</p>';
  $('#assign-hint').textContent = `Ranura ${assignSlot + 1} · Pulsa Guardar ranura o arrástrala a la mochila`;
  $('#inventory-hotbar').innerHTML = hotbarSlots.map((slot, index) => {
    const id = slotItem(index), item = id ? ITEMS[id] : null;
    return `<button type="button" class="assign-slot ${index === assignSlot ? 'active' : ''}" data-assign-slot="${index}" ${item ? 'draggable="true"' : ''} title="Ranura ${index + 1}: ${item?.name || 'Vacía'} · Arrastra a la mochila para guardarla"><small>${index + 1}</small>${itemArt(id, 'assign-icon')}</button>`;
  }).join('');
  [...$('#inventory-filters').querySelectorAll('[data-category]')].forEach((button) => button.classList.toggle('active', button.dataset.category === inventoryCategory));
  const stations = availableStations();
  const recipes = RECIPES.filter((recipe) => searchable(ITEMS[recipe.id].name).includes(query))
    .filter((recipe) => !craftableOnly || canCraft(inventory, recipe, stations))
    .sort((a, b) => Number(canCraft(inventory, b, stations)) - Number(canCraft(inventory, a, stations)));
  $('#recipes').innerHTML = mode === 'creative' ? '<p class="empty-inventory">Modo creativo: equipa cualquier objeto desde la mochila.</p>' : recipes.length ? recipes.map((recipe) => {
    const item = ITEMS[recipe.id];
    const available = canCraft(inventory, recipe, stations);
    const ingredients = Object.entries(recipe.ingredients).map(([id, amount]) => `<span class="ingredient ${(inventory[id] || 0) >= amount ? 'ready' : 'missing'}">${ITEMS[id].icon} ${inventory[id] || 0}/${amount} ${ITEMS[id].name}</span>`).join('');
    const station = recipe.station ? `<span class="ingredient ${(inventory[recipe.station] > 0 || stations.has(recipe.station)) ? 'ready' : 'missing'}">▦ ${ITEMS[recipe.station].name}</span>` : '';
    return `<button class="recipe ${available ? 'available' : ''}" data-recipe="${RECIPES.indexOf(recipe)}" ${available ? '' : 'disabled'}>${itemArt(recipe.id, 'recipe-icon')}<span class="recipe-info"><strong>${item.name} <small>×${recipe.output}</small></strong><span class="ingredients">${ingredients}${station}</span></span><span class="recipe-arrow">${available ? 'FABRICAR ＋' : 'FALTAN RECURSOS'}</span></button>`;
  }).join('') : '<p class="empty-inventory">No hay recetas que coincidan.</p>';
  renderBackpack();
}

function renderBackpack() {
  const { used, items } = backpackStats(backpack);
  $('#backpack-count').textContent = `${used}/54 casillas · ${items} objetos`;
  $('#backpack-grid').innerHTML = backpack.map((stack, index) => `<button type="button" class="backpack-slot ${stack ? 'filled' : ''}" data-backpack-slot="${index}" ${stack ? 'draggable="true"' : ''} title="${stack ? `${ITEMS[stack.id]?.name || stack.id} ×${stack.count} · Clic para sacar` : `Casilla ${index + 1} vacía · Arrastra aquí`}" aria-label="${stack ? `${ITEMS[stack.id]?.name || stack.id}, ${stack.count} objetos` : `Casilla ${index + 1} vacía`}">${stack ? itemArt(stack.id, 'backpack-icon') : ''}${stack ? `<span class="backpack-stack-count">${stack.count}</span>` : ''}</button>`).join('');
}

function storeItem(id, preferredSlot = null, all = false) {
  const moved = storeInBackpack(backpack, inventory, id, all ? Infinity : 64, preferredSlot, mode === 'creative');
  if (!moved) { showToast('No cabe en esa casilla de la mochila'); return; }
  renderInventory(); renderHotbar(); scheduleSave();
  showToast(`${moved} ${ITEMS[id].name} guardados`);
}

function storeEquippedSlot(index, preferredSlot = null) {
  const moved = storeHotbarSlot(backpack, hotbarSlots, inventory, index, mode === 'creative', preferredSlot);
  if (!moved) { showToast('Esa ranura está vacía o no cabe en la mochila'); return; }
  renderInventory(); renderHotbar(); scheduleSave();
  showToast(`${moved.count} ${ITEMS[moved.id].name} guardados en la mochila`);
}

function takeItem(index, one = false) {
  const id = backpack[index]?.id;
  if (!id) return null;
  const firstPickup = !inventory[id];
  const moved = takeFromBackpack(backpack, inventory, index, one ? 1 : Infinity);
  if (firstPickup) autoAssignHotbar(hotbarSlots, inventory, id);
  renderInventory(); renderHotbar(); scheduleSave();
  showToast(`${moved.count} ${ITEMS[id].name} retirados`);
  return moved;
}

function assignItem(id, slot = assignSlot) {
  if (!ITEMS[id] || (mode !== 'creative' && (inventory[id] || 0) <= 0)) return;
  hotbarSlots[slot] = id;
  assignSlot = slot;
  renderHotbar(); renderInventory(); scheduleSave();
  showToast(`${ITEMS[id].name} equipado en ranura ${slot + 1}`);
}

function openInventory() {
  inventoryOpen = true;
  assignSlot = selected;
  mining = false;
  player.controls.unlock();
  $('#menu').classList.add('hidden');
  $('#inventory-panel').classList.remove('hidden');
  renderRespawnPoint();
  renderInventory();
  document.body.classList.remove('playing');
}
function renderRespawnPoint() {
  const { x, y, z } = player.respawnPoint;
  $('#respawn-location').textContent = `Reaparición: X ${Math.floor(x)} · Y ${Math.floor(y)} · Z ${Math.floor(z)}`;
}
function closeInventory() {
  inventoryOpen = false;
  $('#inventory-panel').classList.add('hidden');
  player.controls.lock();
}
function renderChest() {
  if (!chestOpen || !activeChest) return;
  const slots = containerSlots();
  if (!slots) return;
  const { used, items } = backpackStats(slots);
  $('#chest-count').textContent = `${used}/${slots.length} casillas · ${items} objetos`;
  $('#chest-grid').innerHTML = slots.map((stack, index) => `<button type="button" class="backpack-slot ${stack ? 'filled' : ''}" data-chest-slot="${index}" ${stack ? 'draggable="true"' : ''} title="${stack ? `${ITEMS[stack.id]?.name || stack.id} ×${stack.count}` : `Casilla ${index + 1} vacía`}" aria-label="${stack ? `${ITEMS[stack.id]?.name || stack.id}, ${stack.count} objetos` : `Casilla ${index + 1} vacía`}">${stack ? itemArt(stack.id, 'backpack-icon') : ''}${stack ? `<span class="backpack-stack-count">${stack.count}</span>` : ''}</button>`).join('');
  const query = searchable($('#container-search').value.trim());
  const owned = (mode === 'creative' ? Object.keys(ITEMS).map((id) => [id, '∞']) : Object.entries(inventory))
    .filter(([id, count]) => (mode === 'creative' || count > 0) && ITEMS[id] && !(mode === 'creative' && ITEMS[id].spawn) && searchable(ITEMS[id].name).includes(query))
    .sort(([a], [b]) => ITEMS[a].name.localeCompare(ITEMS[b].name, 'es'));
  $('#chest-player-count').textContent = `${owned.length} tipos`;
  $('#chest-player-items').innerHTML = owned.length ? owned.map(([id, count]) => `<button type="button" class="inventory-item" data-chest-store="${id}" draggable="true" title="Guardar ${ITEMS[id].name} en el ${activeChest.type === 'dispenser' ? 'dispensador' : 'cofre'}">${itemArt(id, 'item-icon')}<span class="item-name">${ITEMS[id].name}</span><strong>${count === '∞' ? '∞' : `×${count}`}</strong><span class="store-button">Guardar →</span></button>`).join('') : '<p class="empty-inventory">No hay objetos que coincidan.</p>';
}
function containerSlots() {
  if (!activeChest) return null;
  const { x, y, z, type } = activeChest;
  return type === 'dispenser' ? world.getDispenserInventory(x, y, z) : world.getChestInventory(x, y, z);
}
function openChest(x, y, z) {
  const type = world.getBlock(x, y, z);
  if (type !== 'chest' && type !== 'dispenser') return;
  chestOpen = true;
  activeChest = { x, y, z, type };
  $('#container-search').value = '';
  $('#dispenser-lava-button').classList.toggle('hidden', type !== 'dispenser');
  $('#container-title').textContent = type === 'dispenser' ? 'Dispensador' : 'Cofre';
  $('#container-section-title').textContent = type === 'dispenser' ? 'Dispensador' : 'Cofre';
  $('#container-subtitle').textContent = type === 'dispenser' ? 'MECANISMO DE REDSTONE' : 'BOTÍN DE LA ALDEA';
  $('#container-help').textContent = type === 'dispenser' ? 'Guarda flechas, cubos o bloques. Una señal de redstone activa la salida frontal.' : 'Clic para sacar · Clic derecho para sacar uno · Clic en tus objetos para guardarlos · E cerrar';
  mining = false;
  player.controls.unlock();
  $('#menu').classList.add('hidden');
  $('#chest-panel').classList.remove('hidden');
  renderChest();
  document.body.classList.remove('playing');
}
function closeChest() {
  chestOpen = false;
  activeChest = null;
  $('#chest-panel').classList.add('hidden');
  player.controls.lock();
}
function takeChestItem(index, one = false) {
  const slots = containerSlots();
  if (!slots?.[index]) return;
  const id = slots[index].id;
  const firstPickup = !inventory[id];
  const moved = takeFromBackpack(slots, inventory, index, one ? 1 : Infinity);
  if (firstPickup) autoAssignHotbar(hotbarSlots, inventory, id);
  world.refreshRedstone();
  renderChest(); renderHotbar(); scheduleSave();
  showToast(`+${moved.count} ${ITEMS[id].name}`);
}
function storeChestItem(id, preferredSlot = null, all = false) {
  const slots = containerSlots();
  if (!slots) return;
  const moved = storeInBackpack(slots, inventory, id, all ? Infinity : 1, preferredSlot, mode === 'creative');
  if (!moved) { showToast('No cabe en el cofre'); return; }
  world.refreshRedstone();
  renderChest(); renderHotbar(); scheduleSave();
  showToast(`${moved} ${ITEMS[id].name} guardados`);
}
$('#container-search').addEventListener('input', renderChest);
$('#dispenser-lava-button').addEventListener('click', () => {
  if (activeChest?.type !== 'dispenser') return;
  if (mode === 'survival' && !(inventory.lava_bucket > 0)) { showToast('Necesitas un cubo de lava lleno'); return; }
  storeChestItem('lava_bucket');
});
$('#close-chest').addEventListener('click', closeChest);
$('#chest-grid').addEventListener('click', (event) => {
  const index = event.target.closest('[data-chest-slot]')?.dataset.chestSlot;
  if (index !== undefined) takeChestItem(Number(index));
});
$('#chest-grid').addEventListener('contextmenu', (event) => {
  const index = event.target.closest('[data-chest-slot]')?.dataset.chestSlot;
  if (index !== undefined) { event.preventDefault(); takeChestItem(Number(index), true); }
});
$('#chest-grid').addEventListener('dragstart', (event) => {
  const index = Number(event.target.closest('[data-chest-slot]')?.dataset.chestSlot);
  if (containerSlots()?.[index]) event.dataTransfer.setData('application/x-blocklands-chest-slot', String(index));
});
$('#chest-grid').addEventListener('dragover', (event) => { if (event.target.closest('[data-chest-slot]')) event.preventDefault(); });
$('#chest-grid').addEventListener('drop', (event) => {
  const slot = event.target.closest('[data-chest-slot]')?.dataset.chestSlot;
  if (slot === undefined || !activeChest) return;
  event.preventDefault();
  const slots = containerSlots();
  if (dragHas(event, 'application/x-blocklands-chest-slot')) {
    if (moveBackpackStack(slots, Number(event.dataTransfer.getData('application/x-blocklands-chest-slot')), Number(slot))) { world.refreshRedstone(); renderChest(); scheduleSave(); }
  } else {
    const id = event.dataTransfer.getData('application/x-blocklands-item');
    if (id) storeChestItem(id, Number(slot));
  }
});
$('#chest-player-items').addEventListener('click', (event) => {
  const id = event.target.closest('[data-chest-store]')?.dataset.chestStore;
  if (id) storeChestItem(id, null, event.shiftKey);
});
$('#chest-player-items').addEventListener('dragstart', (event) => {
  const id = event.target.closest('[data-chest-store]')?.dataset.chestStore;
  if (id) event.dataTransfer.setData('application/x-blocklands-item', id);
});
$('#chest-player-items').addEventListener('dragover', (event) => { if (dragHas(event, 'application/x-blocklands-chest-slot')) event.preventDefault(); });
$('#chest-player-items').addEventListener('drop', (event) => {
  if (dragHas(event, 'application/x-blocklands-chest-slot')) { event.preventDefault(); takeChestItem(Number(event.dataTransfer.getData('application/x-blocklands-chest-slot'))); }
});
$('#close-inventory').addEventListener('click', closeInventory);
$('#inventory-search').addEventListener('input', (event) => { inventoryQuery = event.target.value; renderInventory(); });
$('#craftable-only').addEventListener('change', (event) => { craftableOnly = event.target.checked; renderInventory(); });
$('#inventory-filters').addEventListener('click', (event) => {
  const category = event.target.closest('[data-category]')?.dataset.category;
  if (category) { inventoryCategory = category; renderInventory(); }
});
$('#inventory-items').addEventListener('click', (event) => {
  const storeId = event.target.closest('[data-store-id]')?.dataset.storeId;
  if (storeId) { storeItem(storeId, null, event.shiftKey); return; }
  const id = event.target.closest('[data-item]')?.dataset.item;
  if (id) event.shiftKey ? storeItem(id, null, true) : assignItem(id);
});
$('#inventory-items').addEventListener('keydown', (event) => {
  if (event.target.matches('[data-item]') && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); assignItem(event.target.dataset.item); }
});
$('#inventory-items').addEventListener('dragstart', (event) => {
  const id = event.target.closest('[data-item]')?.dataset.item;
  if (id) { event.dataTransfer.setData('text/plain', id); event.dataTransfer.setData('application/x-blocklands-item', id); }
});
$('#inventory-items').addEventListener('dragover', (event) => { if (dragHas(event, 'application/x-blocklands-slot')) event.preventDefault(); });
$('#inventory-items').addEventListener('drop', (event) => {
  const index = Number(event.dataTransfer.getData('application/x-blocklands-slot'));
  if (dragHas(event, 'application/x-blocklands-slot')) { event.preventDefault(); takeItem(index); }
});
$('#backpack-grid').addEventListener('click', (event) => {
  const slot = event.target.closest('[data-backpack-slot]')?.dataset.backpackSlot;
  if (slot !== undefined) takeItem(Number(slot));
});
$('#backpack-grid').addEventListener('contextmenu', (event) => {
  const slot = event.target.closest('[data-backpack-slot]')?.dataset.backpackSlot;
  if (slot !== undefined) { event.preventDefault(); takeItem(Number(slot), true); }
});
$('#backpack-grid').addEventListener('dragstart', (event) => {
  const index = Number(event.target.closest('[data-backpack-slot]')?.dataset.backpackSlot);
  if (backpack[index]) {
    event.dataTransfer.setData('application/x-blocklands-slot', String(index));
    event.dataTransfer.setData('text/plain', backpack[index].id);
  }
});
$('#backpack-grid').addEventListener('dragover', (event) => { if (event.target.closest('[data-backpack-slot]')) event.preventDefault(); });
$('#backpack-grid').addEventListener('drop', (event) => {
  const slot = event.target.closest('[data-backpack-slot]')?.dataset.backpackSlot;
  if (slot === undefined) return;
  event.preventDefault();
  const index = Number(slot);
  if (dragHas(event, 'application/x-blocklands-hotbar-slot')) {
    storeEquippedSlot(Number(event.dataTransfer.getData('application/x-blocklands-hotbar-slot')), index);
  } else if (dragHas(event, 'application/x-blocklands-slot')) {
    const from = Number(event.dataTransfer.getData('application/x-blocklands-slot'));
    if (moveBackpackStack(backpack, from, index)) { renderInventory(); scheduleSave(); }
  } else {
    const id = event.dataTransfer.getData('application/x-blocklands-item');
    if (id) storeItem(id, index);
  }
});
$('#inventory-hotbar').addEventListener('click', (event) => {
  const slot = event.target.closest('[data-assign-slot]')?.dataset.assignSlot;
  if (slot !== undefined) { assignSlot = Number(slot); if (event.shiftKey) storeEquippedSlot(assignSlot); else renderInventory(); }
});
$('#inventory-hotbar').addEventListener('dragstart', (event) => {
  const slot = event.target.closest('[data-assign-slot]')?.dataset.assignSlot;
  if (slot !== undefined && slotItem(Number(slot))) {
    event.dataTransfer.setData('application/x-blocklands-hotbar-slot', slot);
    event.dataTransfer.setData('text/plain', slotItem(Number(slot)));
  }
});
$('#inventory-hotbar').addEventListener('dragover', (event) => { if (event.target.closest('[data-assign-slot]')) event.preventDefault(); });
$('#inventory-hotbar').addEventListener('drop', (event) => {
  const slot = event.target.closest('[data-assign-slot]')?.dataset.assignSlot;
  if (slot !== undefined) {
    event.preventDefault();
    if (dragHas(event, 'application/x-blocklands-slot')) takeItem(Number(event.dataTransfer.getData('application/x-blocklands-slot')));
    assignItem(event.dataTransfer.getData('text/plain'), Number(slot));
  }
});
$('#clear-slot').addEventListener('click', () => { hotbarSlots[assignSlot] = null; renderInventory(); renderHotbar(); scheduleSave(); });
$('#store-slot').addEventListener('click', () => storeEquippedSlot(assignSlot));
$('#recipes').addEventListener('click', (event) => {
  const id = event.target.closest('[data-recipe]')?.dataset.recipe;
  const recipe = id === undefined ? null : RECIPES[Number(id)];
  if (recipe && craft(inventory, recipe, availableStations())) {
    autoAssignHotbar(hotbarSlots, inventory, id);
    renderInventory(); renderHotbar(); scheduleSave(); showToast(`${ITEMS[id].name} fabricado`);
  }
});
$('#hotbar').addEventListener('click', (event) => { const slot = event.target.closest('[data-slot]'); if (slot) { selected = Number(slot.dataset.slot); renderHotbar(); } });
$('#mode-survival').addEventListener('click', () => setMode('survival'));
$('#mode-creative').addEventListener('click', () => setMode('creative'));
$('#terrain-relief').addEventListener('click', () => setTerrain('relief'));
$('#terrain-flat').addEventListener('click', () => setTerrain('flat'));
$('#vegetation-on').addEventListener('click', () => setVegetation(true));
$('#vegetation-off').addEventListener('click', () => setVegetation(false));
$('#set-respawn').addEventListener('click', () => {
  if (!player.setRespawnHere()) { showToast('Ponte sobre suelo firme para fijar la reaparición'); return; }
  renderRespawnPoint();
  save();
  showToast('Reaparecerás aquí');
});
$('#start-button').addEventListener('click', () => {
  if (survival.dead) { survival.respawn(); player.respawn(); renderSurvival(); save(); }
  started = true; player.controls.lock();
});
$('#ocean-button').addEventListener('click', () => {
  const destination = world.findOcean();
  if (!destination) { showToast('No se encontró un océano en este mundo'); return; }
  if (survival.dead) { survival.respawn(); player.respawn(); renderSurvival(); }
  if (!player.travelTo(destination)) { showToast('No hay espacio libre para llegar al mar'); return; }
  started = true;
  player.controls.lock();
  world.prepareArea(destination.x, destination.z);
  scheduleSave();
  showToast('¡Has llegado al mar! Espacio para nadar hacia arriba');
});
$('#new-world-button').addEventListener('click', () => { resetting = true; clearTimeout(saveTimer); localStorage.removeItem(SAVE_KEY); location.reload(); });
player.controls.addEventListener('lock', () => { $('#menu').classList.add('hidden'); $('#inventory-panel').classList.add('hidden'); $('#chest-panel').classList.add('hidden'); inventoryOpen = false; chestOpen = false; document.body.classList.add('playing'); clock.getDelta(); });
player.controls.addEventListener('unlock', () => {
  cancelBowDraw();
  mining = false;
  document.body.classList.remove('playing');
  if (!inventoryOpen && !chestOpen) { $('#menu').classList.remove('hidden'); $('#menu-description').textContent = survival.dead ? 'Has muerto. Vuelve a aparecer con toda tu vida y conserva tus objetos.' : started ? 'Tu mundo sigue esperando. Continúa excavando, fabricando y construyendo.' : 'Construye tu aventura. Corta árboles, fabrica picos, encuentra minerales y levanta lo que imagines.'; $('#start-button').firstChild.textContent = survival.dead ? 'REAPARECER ' : started ? 'CONTINUAR PARTIDA ' : 'ENTRAR AL MUNDO '; save(); }
});
crouchButton.addEventListener('pointerdown', (event) => event.stopPropagation());
crouchButton.addEventListener('click', (event) => {
  event.stopPropagation();
  if (!player.toggleCrouch()) showToast('No puedes levantarte aquí');
  renderCrouch();
});

function voxelFromHit(hit, sign) {
  const point = hit.point.clone().addScaledVector(hit.face.normal, sign * .01);
  return [Math.floor(point.x), Math.floor(point.y), Math.floor(point.z)];
}
function adjacentVoxel(block) {
  const { x, y, z, hit } = block;
  return [x + Math.round(hit.face.normal.x), y + Math.round(hit.face.normal.y), z + Math.round(hit.face.normal.z)];
}
function updateTarget() {
  const hit = world.raycast(camera, raycaster, 6, ['bucket', 'water_bucket', 'lava_bucket'].includes(selectedItem()));
  target = null;
  outline.visible = false;
  $('#target-label').textContent = '';
  if (!hit || !player.controls.isLocked) return;
  const [x, y, z] = voxelFromHit(hit, -1);
  const type = world.getBlock(x, y, z);
  if (!type) return;
  target = { x, y, z, type, hit };
  outline.position.set(x + .5, y + .5, z + .5);
  outline.visible = true;
  $('#target-label').textContent = BLOCKS[type].name;
}
function breakBlock() {
  if (!target) return;
  const { x, y, z, type } = target;
  if (type === 'bedrock') return;
  if ((type === 'rail' || type === 'rail_curve') && minecart.exists) {
    const cartId = minecart.cartAt(x, y, z);
    if (cartId !== null) {
      if (player.riding && minecart.mountedId === cartId) dismountMinecart();
      minecart.remove(cartId);
      if (mode === 'survival') addItem('minecart');
    }
  }
  const chestItems = type === 'chest' ? world.getChestInventory(x, y, z)?.filter(Boolean).map((stack) => ({ ...stack })) || []
    : type === 'dispenser' ? world.getDispenserInventory(x, y, z)?.filter(Boolean).map((stack) => ({ ...stack })) || [] : [];
  const rackItem = type === 'coat_rack' ? world.getRackItem(x, y, z) : null;
  let clampAttached = false;
  if (['sticky_piston', 'sticky_piston_extended', 'piston_head'].includes(type)) {
    const facing = world.getFacing(x, y, z);
    const [dx, dz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][facing];
    clampAttached = world.hasClamp(type === 'piston_head' ? x - dx : x, y, type === 'piston_head' ? z - dz : z);
  }
  if (type.startsWith('wooden_door') ? !world.removeDoor(x, y, z) : type === 'bed' || type === 'bed_head' ? !world.removeBed(x, y, z) : ['sticky_piston', 'sticky_piston_extended', 'piston_head'].includes(type) ? !world.removePiston(x, y, z) : !world.setBlock(x, y, z, null)) return;
  if (type === 'rail' || type === 'rail_curve') world.refreshRailsNear(x, y, z);
  world.refreshRedstone();
  const block = BLOCKS[type];
  blockEffects.burst(x, y, z, block.color);
  if (mode === 'creative') { scheduleSave(); return; }
  const activeTool = tool();
  const drop = type === 'piston_head' ? 'sticky_piston' : miningDrop(type, activeTool?.tier || 0);
  if (drop) addItem(drop);
  if (rackItem) addItem(rackItem);
  if (clampAttached) addItem('mechanical_clamp');
  for (const stack of chestItems) addItem(stack.id, stack.count);
  if (type === 'leaves' && Math.random() < .16) addItem('apple');
  if (drop === 'diamond') { diamondsFound++; $('#diamond-count').textContent = diamondsFound; showToast('¡Diamante encontrado!'); }
  else if (drop) showToast(`+1 ${ITEMS[drop]?.name || block.name}`);
  scheduleSave();
}
function placeBlock(event) {
  const id = selectedItem();
  const cartHit = minecart.raycast(camera, raycaster);
  if (cartHit && (!target || cartHit.distance < target.hit.distance)) {
    if (!player.riding) { minecart.mount(cartHit.cartId); player.setRiding(true); player.setRidingPosition(minecart.position); showToast('Vagoneta: W/S para avanzar o frenar · Espacio para bajar'); }
    else dismountMinecart();
    return;
  }
  if (target?.type === 'chest' || target?.type === 'dispenser') { openChest(target.x, target.y, target.z); return; }
  if (target?.type.startsWith('redstone_repeater') || target?.type.startsWith('redstone_comparator')) {
    const control = world.interactRedstoneComponent(target.x, target.y, target.z, event?.shiftKey || player.crouching);
    const name = target.type.startsWith('redstone_repeater') ? 'Repetidor' : 'Comparador';
    showToast(event?.shiftKey || player.crouching ? target.type.startsWith('redstone_repeater')
      ? `${name}: retardo de ${control.delay} tick${control.delay === 1 ? '' : 's'}`
      : `${name}: modo ${control.subtract ? 'resta' : 'comparación'}`
      : `${name}: ${ { auto: 'automático', on: 'encendido', off: 'apagado' }[control.override] }`);
    scheduleSave();
    return;
  }
  if (id === 'minecart') {
    if (!target || !['rail', 'rail_curve'].includes(target.type)) { showToast('Coloca la vagoneta sobre un raíl'); return; }
    if (!minecart.place(target.x, target.y, target.z)) { showToast('Ese raíl ya tiene una vagoneta'); return; }
    if (mode === 'survival') inventory.minecart--;
    renderHotbar(); renderInventory(); scheduleSave();
    showToast('Vagoneta colocada. Clic derecho para montar');
    return;
  }
  if (id === 'bucket') {
    if (!target || !['water', 'lava'].includes(target.type)) { showToast('Apunta al agua o a la lava para llenar el cubo'); return; }
    const filled = `${target.type}_bucket`;
    if (!world.setBlock(target.x, target.y, target.z, null)) return;
    if (mode === 'survival') { inventory.bucket--; inventory[filled] = (inventory[filled] || 0) + 1; }
    hotbarSlots[selected] = filled;
    swingWeapon(); renderInventory(); renderHotbar(); scheduleSave();
    showToast(`Cubo de ${target.type === 'water' ? 'agua' : 'lava'} lleno`);
    return;
  }
  if (id === 'water_bucket' || id === 'lava_bucket') {
    if (!target) return;
    const [x, y, z] = adjacentVoxel(target);
    const previous = world.getBlock(x, y, z);
    if (previous && !['seagrass', 'kelp', 'coral', 'tall_grass', 'poppy', 'dandelion'].includes(previous)) { showToast('No hay espacio para verter el cubo'); return; }
    if (!world.setBlock(x, y, z, id === 'water_bucket' ? 'water' : 'lava')) return;
    if (mode === 'survival') {
      inventory[id]--;
      inventory.bucket = (inventory.bucket || 0) + 1;
      hotbarSlots[selected] = 'bucket';
    }
    swingWeapon(); renderInventory(); renderHotbar(); scheduleSave();
    showToast(id === 'water_bucket' ? 'Agua vertida' : 'Lava vertida');
    return;
  }
  let hookTarget = target?.type === 'coat_rack' ? target : null;
  if (!hookTarget && id === 'string' && ['redstone_lamp', 'redstone_lamp_on'].includes(target?.type)) {
    const sides = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    const preferred = facingFromDirection(target.hit.face.normal.x, target.hit.face.normal.z);
    const attached = sides.map(([dx, dz], facing) => ({ x: target.x + dx, y: target.y, z: target.z + dz, facing }))
      .filter(({ x, y, z, facing }) => world.getBlock(x, y, z) === 'coat_rack' && world.getFacing(x, y, z) === facing);
    hookTarget = attached.find(({ facing }) => facing === preferred) || attached[0] || null;
    if (!hookTarget) { showToast('Esta lámpara no tiene un gancho conectado'); return; }
  }
  if (hookTarget) {
    const { x, y, z } = hookTarget;
    if (id === 'string') {
      if (!firstHook) { firstHook = [x, y, z]; showToast('Gancho elegido. Apunta a otro gancho con el hilo'); return; }
      if (firstHook[0] === x && firstHook[1] === y && firstHook[2] === z) { firstHook = null; showToast('Unión cancelada'); return; }
      const linked = world.linkHooks(firstHook, [x, y, z]);
      if (linked) {
        if (mode === 'survival') inventory.string--;
        renderInventory(); renderHotbar(); scheduleSave();
        showToast('Hilo conectado: atravíesalo para activar las escaleras');
      } else showToast('Acerca los ganchos y comprueba que no estén unidos');
      firstHook = null;
      return;
    }
    const hanging = world.getRackItem(x, y, z);
    if (hanging) {
      world.takeRackItem(x, y, z);
      if (mode === 'survival') addItem(hanging);
      showToast(`${ITEMS[hanging].name} retirado de la percha`);
    } else if (id && (mode === 'creative' || inventory[id] > 0) && world.putRackItem(x, y, z, id)) {
      if (mode === 'survival') inventory[id]--;
      renderInventory(); renderHotbar();
      showToast(`${ITEMS[id].name} colgado en la percha`);
    } else { showToast('Equipa un objeto para colgarlo'); return; }
    scheduleSave(); return;
  }
  if (target && ['sticky_piston', 'sticky_piston_extended', 'piston_head'].includes(target.type)) {
    const { x, y, z, type } = target;
    const facing = world.getFacing(x, y, z);
    const [dx, dz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][facing];
    const bx = type === 'piston_head' ? x - dx : x;
    const bz = type === 'piston_head' ? z - dz : z;
    if (id === 'mechanical_clamp') {
      if (!world.attachClamp(bx, y, bz)) { showToast('Este pistón ya tiene pinza'); return; }
      if (mode === 'survival') inventory.mechanical_clamp--;
      renderInventory(); renderHotbar(); scheduleSave();
      showToast('Pinza fijada al pistón');
      return;
    }
    if (!id && world.hasClamp(bx, y, bz)) {
      world.detachClamp(bx, y, bz);
      if (mode === 'survival') addItem('mechanical_clamp');
      showToast('Pinza retirada'); scheduleSave(); return;
    }
  }
  if (target?.type === 'redstone_lever' || target?.type === 'redstone_lever_on') { world.toggleLever(target.x, target.y, target.z); scheduleSave(); return; }
  if (target?.type === 'redstone_button' || target?.type === 'redstone_button_on') { world.pressButton(target.x, target.y, target.z); scheduleSave(); return; }
  if (target?.type.startsWith('wooden_door')) { world.toggleDoor(target.x, target.y, target.z); scheduleSave(); return; }
  if (target && OPENABLE_BLOCKS.includes(target.type.replace(/_open$/, ''))) { world.toggleOpenable(target.x, target.y, target.z); scheduleSave(); return; }
  if (target?.type === 'bed' || target?.type === 'bed_head') {
    const set = player.setRespawnNear(target.x, target.y, target.z);
    if (!set) { showToast('No hay espacio libre junto a la cama'); return; }
    if (survival.isNight) { survival.sleep(); renderSurvival(); showToast('Has dormido. ¡Buenos días! Reaparecerás junto a la cama'); }
    else showToast('Reaparición fijada junto a la cama');
    renderRespawnPoint(); save(); return;
  }
  if (target?.type === 'campfire') {
    if (id !== 'raw_meat' || (mode === 'survival' && !inventory.raw_meat)) { showToast('Equipa carne cruda para cocinarla en la hoguera'); return; }
    if (mode === 'survival') { inventory.raw_meat--; addItem('cooked_meat'); }
    showToast('Carne cocinada en la hoguera');
    return;
  }
  if (ITEMS[id]?.spawn) {
    showToast('Las criaturas solo aparecen en supervivencia');
    return;
  }
  if (mode === 'survival' && ITEMS[id]?.food) {
    if (survival.eat(ITEMS[id].food)) {
      inventory[id]--;
      renderSurvival(); renderInventory(); renderHotbar(); scheduleSave();
      showToast(`${ITEMS[id].name}: hambre recuperada`);
    } else showToast('Ya tienes la barra de hambre llena');
    return;
  }
  const villager = world.raycastVillager(camera, raycaster);
  if (villager && (!target || villager.distance < target.hit.distance)) {
    showToast('Aldeano: ¡Hola, viajero! Explora las casas y el pozo.');
    return;
  }
  if (!target) return;
  if (!id || !ITEMS[id]?.placeable || (mode === 'survival' && !inventory[id])) { showToast('Selecciona un bloque de la barra rápida'); return; }
  if (id === 'sticks' && (target.hit.face.normal.y < .5 || isPassableBlock(target.type) && target.type !== 'sticks')) {
    showToast('Coloca el palo encima de un bloque sólido o de otro palo');
    return;
  }
  if (id === 'coat_rack' && (!['redstone_lamp', 'redstone_lamp_on'].includes(target.type) || Math.abs(target.hit.face.normal.y) > .5)) {
    showToast('Pon el gancho en un lateral de la lámpara de redstone');
    return;
  }
  const railDirection = id === 'rail' && ['rail', 'rail_curve'].includes(target.type) && target.hit.face.normal.y > .5
    ? facingFromDirection(camera.getWorldDirection(new THREE.Vector3()).x, camera.getWorldDirection(new THREE.Vector3()).z) : null;
  const [x, y, z] = railDirection === null ? adjacentVoxel(target)
    : [target.x + [[0, 1], [1, 0], [0, -1], [-1, 0]][railDirection][0], target.y,
      target.z + [[0, 1], [1, 0], [0, -1], [-1, 0]][railDirection][1]];
  if (world.getBlock(x, y, z) && !['water', 'seagrass', 'kelp', 'coral'].includes(world.getBlock(x, y, z))) return;
  if (id === 'rail' && isPassableBlock(world.getBlock(x, y - 1, z))) { showToast('El raíl necesita un bloque debajo'); return; }
  const look = camera.getWorldDirection(new THREE.Vector3());
  const facing = id === 'coat_rack' ? facingFromDirection(target.hit.face.normal.x, target.hit.face.normal.z) : facingFromDirection(look.x, look.z);
  if (id !== 'rope' && id !== 'ladder' && id !== 'coat_rack' && id !== 'rail' && player.intersectsBlock(x, y, z, id, facing)) return;
  if (id === 'wooden_door' && player.intersectsBlock(x, y + 1, z)) return;
  const [dx, dz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][facing];
  if (id === 'bed' && player.intersectsBlock(x + dx, y, z + dz)) return;
  const placed = id === 'wooden_door' ? world.placeDoor(x, y, z, facing) : id === 'bed' ? world.placeBed(x, y, z, facing) : world.setBlock(x, y, z, id, facing);
  if (placed) { world.rememberConstruction(x, y, z); if (id === 'rail') world.refreshRailsNear(x, y, z); world.refreshRedstone(); swingWeapon(); blockEffects.burst(x, y, z, BLOCKS[id].color, true); if (mode === 'survival') inventory[id]--; renderHotbar(); renderInventory(); scheduleSave(); }
}
function dismountMinecart() {
  if (!player.riding) return;
  player.setRiding(false);
  cartKeys.clear();
  const cart = minecart.position;
  const y = minecart.railY;
  minecart.unmount();
  if (cart) {
    for (const [dx, dz] of [[.9, 0], [-.9, 0], [0, .9], [0, -.9], [0, 0]]) {
      if (player.travelTo({ x: cart.x + dx, y, z: cart.z + dz })) break;
    }
  }
  scheduleSave();
  showToast('Has bajado de la vagoneta');
}
function processDispenserEvents() {
  for (const event of world.drainDispenserEvents()) {
    const [dx, dz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][event.facing];
    const x = event.x + .5 + dx * .85, z = event.z + .5 + dz * .85;
    if (event.output === 'arrow') arrows.shootFrom(new THREE.Vector3(x, event.y + .55, z), new THREE.Vector3(dx, 0, dz), 6, damageMob);
    else if (event.output === 'spawn' && mode === 'survival') mobs.spawn(ITEMS[event.id].spawn, player.feet, 0, { x: x + dx * .6, y: event.y, z: z + dz * .6 });
    else if (event.output === 'drop') spawnDrop(event.id, x + dx * .5, event.y + .45, z + dz * .5);
    blockEffects.burst(event.x, event.y, event.z, '#d1c5a0', true);
    scheduleSave();
  }
}
function damageMob(mob, damage) {
  const hitPosition = mob.group.position.clone().add(new THREE.Vector3(0, 1.3, 0));
  const drops = mobs.hit(mob, damage, camera.position);
  arrows.impact(hitPosition, drops ? '#e8bf6c' : '#c9705e');
  pulse($('#hit-marker'));
  const projected = hitPosition.clone().project(camera);
  if (projected.z > -1 && projected.z < 1) {
    const number = document.createElement('span');
    number.className = `damage-number${drops ? ' fatal' : ''}`;
    number.textContent = `−${damage}`;
    number.style.left = `${(projected.x * .5 + .5) * innerWidth}px`;
    number.style.top = `${(-projected.y * .5 + .5) * innerHeight}px`;
    document.body.appendChild(number);
    setTimeout(() => number.remove(), 750);
  }
  if (drops && mode === 'survival') {
    for (const { id, count } of drops) addItem(id, count);
    showToast(drops.length ? drops.map(({ id, count }) => `+${count} ${ITEMS[id].name}`).join(' · ') : `${MOB_TYPES[mob.type].name} derrotado`);
  } else if (drops) showToast(`${MOB_TYPES[mob.type].name} derrotado`);
  else showToast(`${MOB_TYPES[mob.type].name}: −${damage} de vida`);
}
function shootBow(weapon, power = 1) {
  if (attackCooldown > 0) return;
  if (!consumeArrow(inventory, mode === 'creative')) { showToast('Necesitas flechas para disparar'); return; }
  if (mode === 'survival') { renderHotbar(); renderInventory(); scheduleSave(); }
  const damage = mode === 'creative' ? 1000 : Math.max(1, Math.round(weapon.damage * (.4 + .6 * power)));
  arrows.shoot(camera, raycaster, damage, damageMob, power);
  attackCooldown = weapon.cooldown;
  swingWeapon();
}
document.addEventListener('pointerdown', (event) => {
  if (!player.controls.isLocked) return;
  if (event.button === 0) {
    const cartHit = minecart.raycast(camera, raycaster);
    if (cartHit && (!target || cartHit.distance < target.hit.distance)) {
      if (player.riding && minecart.mountedId === cartHit.cartId) dismountMinecart();
      minecart.remove(cartHit.cartId);
      if (mode === 'survival') addItem('minecart');
      showToast('Vagoneta recogida'); scheduleSave(); return;
    }
    const held = selectedItem();
    if ((!held || held === 'mechanical_clamp') && target && ['sticky_piston', 'sticky_piston_extended', 'piston_head'].includes(target.type)) {
      const facing = world.getFacing(target.x, target.y, target.z);
      const [dx, dz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][facing];
      const bx = target.type === 'piston_head' ? target.x - dx : target.x;
      const bz = target.type === 'piston_head' ? target.z - dz : target.z;
      if (world.hasClamp(bx, target.y, bz)) {
        const connected = world.connectNearestClamp(bx, target.y, bz);
        showToast(connected ? 'Pinzas enganchadas automáticamente' : 'No hay otra pinza libre enfrente');
        if (connected) { swingWeapon(); scheduleSave(); updateTarget(); }
        return;
      }
    }
    const weapon = ITEMS[held];
    if (weapon?.ranged) { if (!bowDrawing) shootBow(weapon, bowPower(0)); return; }
    swingWeapon();
    const mobHit = mobs.raycast(camera, raycaster);
    if (mobHit && (!target || mobHit.distance < target.hit.distance)) {
      if (attackCooldown > 0) return;
      damageMob(mobHit.mob, mode === 'creative' ? 1000 : weapon?.damage || 4);
      attackCooldown = weapon?.cooldown || .35;
      return;
    }
    if (weapon?.weapon && !weapon.woodSpeed && !target) {
      if (attackCooldown === 0) attackCooldown = weapon.cooldown;
      return;
    }
    if (weapon?.woodSpeed && !target) {
      if (attackCooldown === 0) attackCooldown = weapon.cooldown;
      return;
    }
    if (mode === 'creative') { breakBlock(); updateTarget(); }
    else { mining = true; miningTime = 0; miningKey = ''; }
  }
  if (event.button === 2) {
    const weapon = ITEMS[selectedItem()];
    if (weapon?.ranged) {
      if (attackCooldown === 0 && !bowDrawing) {
        bowDrawing = true;
        bowChargeTime = 0;
        $('#bow-charge span').style.width = '0%';
        $('#bow-charge').classList.remove('hidden');
        $('#weapon-view').classList.add('charging');
      }
    }
    else placeBlock(event);
  }
});
document.addEventListener('pointerup', (event) => {
  if (event.button === 0) { mining = false; miningTime = 0; }
  if (event.button === 2 && bowDrawing) {
    const power = bowPower(bowChargeTime);
    cancelBowDraw();
    if (player.controls.isLocked && ITEMS[selectedItem()]?.ranged) shootBow(ITEMS[selectedItem()], power);
  }
});
document.addEventListener('contextmenu', (event) => event.preventDefault());
document.addEventListener('wheel', (event) => { if (player.controls.isLocked) { selected = (selected + Math.sign(event.deltaY) + hotbarSlots.length) % hotbarSlots.length; renderHotbar(); } }, { passive: true });
document.addEventListener('keydown', (event) => {
  if (event.code === 'Escape' && (inventoryOpen || chestOpen)) { event.preventDefault(); chestOpen ? closeChest() : closeInventory(); return; }
  if (event.target instanceof HTMLElement && (event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName))) return;
  if (player.riding && player.controls.isLocked && event.code === 'Space') { event.preventDefault(); dismountMinecart(); return; }
  if (player.riding && player.controls.isLocked && ['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'].includes(event.code)) { event.preventDefault(); cartKeys.add(event.code); return; }
  if (event.code === 'KeyE' && (player.controls.isLocked || inventoryOpen || chestOpen)) { event.preventDefault(); chestOpen ? closeChest() : inventoryOpen ? closeInventory() : openInventory(); }
  if (inventoryOpen && /^Digit[1-9]$/.test(event.code) && document.activeElement !== $('#inventory-search')) { assignSlot = Number(event.code.slice(-1)) - 1; renderInventory(); }
  if (player.controls.isLocked && /^Digit[1-9]$/.test(event.code)) { selected = Number(event.code.slice(-1)) - 1; renderHotbar(); }
});
document.addEventListener('keyup', (event) => cartKeys.delete(event.code));

function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(pixelRatio()); }
window.addEventListener('resize', resize);
window.addEventListener('blur', cancelBowDraw);
renderHotbar();
renderInventory();
renderMode();
$('#diamond-count').textContent = diamondsFound;
renderer.setAnimationLoop(() => {
  const delta = Math.min(clock.getDelta(), .05);
  const throttle = player.riding ? Number(cartKeys.has('KeyW') || cartKeys.has('ArrowUp')) - Number(cartKeys.has('KeyS') || cartKeys.has('ArrowDown')) : 0;
  if (player.controls.isLocked) {
    const cartMoved = minecart.update(delta, throttle);
    if (player.riding && minecart.mountedId === null) { player.setRiding(false); cartKeys.clear(); }
    else if (cartMoved && player.riding) player.setRidingPosition(minecart.position);
  }
  attackCooldown = Math.max(0, attackCooldown - delta);
  if (bowDrawing && player.controls.isLocked) {
    bowChargeTime = Math.min(1.2, bowChargeTime + delta);
    $('#bow-charge span').style.width = `${Math.round((bowPower(bowChargeTime) - .3) / .7 * 100)}%`;
    $('#bow-charge').classList.toggle('ready', bowPower(bowChargeTime) >= 1);
  }
  const held = ITEMS[selectedItem()];
  $('#weapon-recovery-fill').style.width = `${held?.weapon ? Math.max(0, Math.min(100, Math.round((1 - attackCooldown / (held.cooldown || .5)) * 100))) : 100}%`;
  player.update(delta);
  const landingDamage = player.consumeLandingDamage();
  if (landingDamage && mode === 'survival') { survival.damage(landingDamage); pulse($('#hurt-flash')); showToast(`¡Caída! −${landingDamage} de vida`); scheduleSave(); }
  for (let i = droppedItems.length - 1; i >= 0; i--) {
    const drop = droppedItems[i];
    drop.mesh.rotation.y += delta * 1.5;
    drop.mesh.position.y = drop.y + Math.sin(clock.elapsedTime * 3 + i) * .06;
    if (!player.controls.isLocked || Math.hypot(player.feet.x - drop.x, player.feet.y + .8 - drop.y, player.feet.z - drop.z) > 1.25) continue;
    scene.remove(drop.mesh); drop.mesh.geometry.dispose(); drop.mesh.material.dispose();
    droppedItems.splice(i, 1);
    if (mode === 'survival') addItem(drop.id);
    else showToast(`${ITEMS[drop.id].name} recogido`);
    scheduleSave();
  }
  renderCrouch();
  const underwater = ['water', 'seagrass', 'kelp', 'coral'].includes(world.getBlock(Math.floor(camera.position.x), Math.floor(camera.position.y), Math.floor(camera.position.z)));
  document.body.classList.toggle('underwater', underwater);
  waterBubbles.update(delta, camera, underwater && player.controls.isLocked, player.controls.isLocked);
  if (player.controls.isLocked) survival.update(delta, player.moving, player.sprinting, mode === 'survival');
  const inLava = world.getBlock(Math.floor(player.feet.x), Math.floor(player.feet.y + .2), Math.floor(player.feet.z)) === 'lava'
    || world.getBlock(Math.floor(camera.position.x), Math.floor(camera.position.y), Math.floor(camera.position.z)) === 'lava';
  if (mode === 'survival' && player.controls.isLocked && inLava) {
    lavaDamageTime += delta;
    if (lavaDamageTime >= 1) { lavaDamageTime = 0; survival.damage(4); pulse($('#hurt-flash')); showToast('¡La lava quema! −4 de vida'); }
  } else lavaDamageTime = 0;
  if (world.update(player.feet.x, player.feet.z, clock.elapsedTime, survival.dayFraction, player.feet.y, minecart.positions)) {
    showToast(world.lastTripwireJoined ? '¡Hilo activado! Las escaleras se han juntado' : 'Hilo activado: despeja el hueco entre las escaleras');
    scheduleSave();
  }
  processDispenserEvents();
  const currentWeather = weather.update(delta, clock.elapsedTime, player.feet);
  blockEffects.update(delta);
  renderer.toneMappingExposure = 1.25 + currentWeather.flash;
  if ($('#weather-status').textContent !== currentWeather.label) $('#weather-status').textContent = currentWeather.label;
  mobs.update(delta, player.feet, survival.isNight, player.controls.isLocked && mode === 'survival', (damage, type) => {
    if (mode === 'survival') {
      survival.damage(damage);
      showToast(`${type === 'creeper' ? '¡Explosión! ' : ''}−${damage} de vida`);
      pulse($('#hurt-flash'));
    }
  }, mode === 'survival');
  if (player.controls.isLocked) arrows.update(delta);
  const boss = mobs.boss;
  $('#boss-bar').classList.toggle('hidden', !boss);
  if (boss) {
    if ($('#boss-name').textContent !== boss.name) $('#boss-name').textContent = boss.name;
    $('#boss-health').style.width = `${Math.max(0, boss.health / boss.maxHealth * 100)}%`;
  }
  if (mode === 'survival' && survival.dead && player.controls.isLocked) player.controls.unlock();
  renderSurvival();
  camera.updateMatrixWorld();
  updateTarget();
  if (player.controls.isLocked && mining && target && target.type !== 'bedrock') {
    const key = `${target.x},${target.y},${target.z}`;
    if (key !== miningKey) { miningKey = key; miningTime = 0; }
    const block = BLOCKS[target.type];
    const activeTool = tool();
    const wooden = ['wood', 'planks', 'leaves', 'spruce_leaves', 'chest', 'crafting_table', 'fence'].includes(target.type) ||
      target.type.startsWith('wooden_door') || /_(?:wood|wood_block|wood_tiles|beam|planks)$/.test(target.type) ||
      /^(?:oak|spruce|birch|dark)_(?:stairs|slab|fence|trapdoor|gate)(?:_open)?$/.test(target.type);
    const speed = target.type === 'cobweb' && ITEMS[selectedItem()]?.weapon ? 8 : activeTool?.woodSpeed && wooden
      ? activeTool.woodSpeed : activeTool && block.tier ? activeTool.speed : 1;
    miningTime += delta * speed;
    const progress = Math.min(1, miningTime / block.hardness);
    $('#mining-fill').style.width = `${progress * 100}%`;
    $('#mining').classList.add('active');
    if (progress >= 1) { breakBlock(); miningTime = 0; miningKey = ''; updateTarget(); }
  } else { miningTime = 0; miningKey = ''; $('#mining').classList.remove('active'); }
  $('#weapon-view').classList.toggle('mining', player.controls.isLocked && mining && Boolean(target) && target.type !== 'bedrock');
  const feet = player.feet;
  $('#coords').textContent = `X ${Math.floor(feet.x)} · Y ${Math.floor(feet.y)} · Z ${Math.floor(feet.z)}`;
  $('#world-location').textContent = world.isInVillage(feet.x, feet.z) ? 'ALDEA' : world.getBiomeName(feet.x, feet.z);
  $('#chunk-count').textContent = `${world.loadedChunkCount} CHUNKS`;
  fpsFrames++; fpsTime += delta;
  if (fpsTime >= 1) { $('#fps').textContent = `${Math.round(fpsFrames / fpsTime)} FPS`; fpsFrames = 0; fpsTime = 0; }
  renderer.render(scene, camera);
});

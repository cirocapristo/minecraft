import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorld, BLOCKS, MIN_Y, SEA_LEVEL, miningDrop, isClimbableBlock, isPassableBlock, facingFromDirection } from '../src/world.js';
import { createPlayer } from '../src/player.js';
import { ITEMS, bestPickaxe, autoAssignHotbar, canCraft, craft, RECIPES } from '../src/crafting.js';
import { EXTRA_BLOCKS } from '../src/extra-blocks.js';
import { DYE_COLORS, COLOR_BLOCKS } from '../src/color-blocks.js';
import { MATERIAL_BLOCKS } from '../src/material-blocks.js';
import { createSurvival, DAY_SECONDS } from '../src/survival.js';
import { createMobs, MOB_TYPES, lootFor } from '../src/mobs.js';
import { createArrows, consumeArrow, bowPower } from '../src/combat.js';
import { BACKPACK_SLOTS, STACK_SIZE, createBackpack, backpackStats, storeInBackpack, storeHotbarSlot, takeFromBackpack, moveBackpackStack } from '../src/backpack.js';
import { createWeather, weatherIntensity } from '../src/weather.js';
import { createBlockEffects } from '../src/block-effects.js';
import { createMinecart } from '../src/minecart.js';
import { createWaterBubbles } from '../src/water-bubbles.js';

// The atlas only needs a canvas drawing surface; WebGL is not used in these tests.
globalThis.document = {
  createElement() {
    return {
      width: 0, height: 0,
      getContext() {
        return { fillRect() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {} };
      },
    };
  },
};

test('mining and placing a block persist across world creation', () => {
  const world = createWorld(new THREE.Scene());
  const height = world.getSurfaceHeight(0, 0);
  assert.equal(world.getBlock(0, height - 1, 0), 'grass');
  assert.equal(world.setBlock(0, height - 1, 0, null), true);
  assert.equal(world.setBlock(0, height, 0, 'planks'), true);
  assert.equal(world.setBlock(0, MIN_Y, 0, null), false);
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.getBlock(0, height - 1, 0), null);
  assert.equal(restored.getBlock(0, height, 0), 'planks');
});

test('water and lava bucket contents can be placed, collected and saved', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const y = world.getSurfaceHeight(3, 3) + 4;
  const bucketRecipe = RECIPES.find((recipe) => recipe.id === 'bucket');
  const inventory = { iron: 3 };
  assert.equal(craft(inventory, bucketRecipe, new Set(['crafting_table'])), true);
  assert.equal(inventory.bucket, 1);
  assert.equal(ITEMS.water_bucket.name, 'Cubo de agua');
  assert.equal(ITEMS.lava_bucket.name, 'Cubo de lava');
  assert.equal(world.setBlock(3, y, 3, 'water'), true);
  assert.equal(world.setBlock(4, y, 3, 'lava'), true);
  assert.equal(isPassableBlock('lava'), true);
  for (let i = 0; i < 100; i++) world.update(3, 3);
  assert.ok(scene.children.some((object) => object.userData.lavaChunk));
  const camera = new THREE.PerspectiveCamera(70, 1, .1, 30);
  camera.position.set(3.5, y + 3, 3.5);
  camera.lookAt(3.5, y, 3.5);
  camera.updateMatrixWorld();
  assert.equal(world.raycast(camera, new THREE.Raycaster(), 6, true)?.object.userData.waterChunk?.cx, 0);
  assert.equal(world.raycast(camera, new THREE.Raycaster(), 6)?.object.userData.waterChunk, undefined);
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.getBlock(3, y, 3), 'water');
  assert.equal(restored.getBlock(4, y, 3), 'lava');
  assert.equal(restored.setBlock(4, y, 3, null), true);
  assert.equal(restored.getBlock(4, y, 3), null);
});

test('honey blocks are craftable, translucent and survive saving', () => {
  const inventory = { honey_bottle: 4 };
  const recipe = RECIPES.find((entry) => entry.id === 'honey_block');
  assert.equal(craft(inventory, recipe, new Set(['crafting_table'])), true);
  assert.equal(inventory.honey_block, 1);
  assert.equal(ITEMS.honey_block.placeable, true);
  assert.equal(lootFor('bee')[0].id, 'honey_bottle');
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const y = world.getSurfaceHeight(3, 3) + 3;
  assert.equal(world.setBlock(3, y, 3, 'honey_block'), true);
  for (let i = 0; i < 100; i++) world.update(3, 3);
  const translucent = scene.children.find((object) => object.userData.glassChunk?.cx === 0 && object.userData.glassChunk?.cz === 0);
  assert.ok(translucent?.material.transparent);
  assert.equal(createWorld(new THREE.Scene(), world.serialize()).getBlock(3, y, 3), 'honey_block');
});

test('slime blocks are craftable, stack beside blocks and survive saving', () => {
  const inventory = { slime_ball: 9 };
  const recipe = RECIPES.find((entry) => entry.id === 'slime_block');
  assert.equal(craft(inventory, recipe, new Set(['crafting_table'])), true);
  assert.equal(inventory.slime_block, 1);
  assert.equal(ITEMS.slime_block.placeable, true);
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const y = world.getSurfaceHeight(3, 3) + 3;
  assert.equal(world.setBlock(3, y, 3, 'stone'), true);
  assert.equal(world.setBlock(4, y, 3, 'slime_block'), true);
  for (let i = 0; i < 100; i++) world.update(3, 3);
  assert.ok(scene.children.some((object) => object.userData.glassChunk?.cx === 0));
  assert.equal(createWorld(new THREE.Scene(), world.serialize()).getBlock(4, y, 3), 'slime_block');
});

test('soul sand slows walking and lifts a continuous column of water', () => {
  const inventory = { sand: 2, rotten_flesh: 1, bone: 1 };
  assert.equal(craft(inventory, RECIPES.find((entry) => entry.id === 'soul_sand'), new Set(['crafting_table'])), true);
  assert.equal(inventory.soul_sand, 2);
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(5, 5) + 4;
  world.setBlock(5, y, 5, 'soul_sand');
  world.setBlock(5, y + 1, 5, 'water');
  world.setBlock(5, y + 2, 5, 'water');
  assert.equal(world.isBubbleColumn(5, y + 2, 5), true);
  world.setBlock(5, y + 1, 5, null);
  assert.equal(world.isBubbleColumn(5, y + 2, 5), false);
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.getBlock(5, y, 5), 'soul_sand');
});

test('flood cleanup preserves and repairs water above soul sand in a building', () => {
  const world = createWorld(new THREE.Scene());
  const x = 6, z = 6, y = world.getSurfaceHeight(x, z) + 5;
  world.setBlock(x, y, z, 'soul_sand');
  for (let level = y + 1; level <= y + 3; level++) {
    world.setBlock(x, level, z, 'water');
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) world.setBlock(x + dx, level, z + dz, 'glass');
  }
  world.drainConstructionFlooding();
  assert.equal(world.isBubbleColumn(x, y + 3, z), true);
  const saved = world.serialize();
  saved.changes[`${x},${y + 2},${z}`] = null;
  saved.dryConstructionCells.push(`${x},${y + 2},${z}`);
  const restored = createWorld(new THREE.Scene(), saved);
  assert.equal(restored.isBubbleColumn(x, y + 3, z), false);
  assert.ok(restored.drainConstructionFlooding() > 0);
  assert.equal(restored.isBubbleColumn(x, y + 3, z), true);
});

test('a bubble column lifts a falling minecart and its bubbles show from outside', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const x = 7, z = 7, y = world.getSurfaceHeight(x, z) + 7;
  world.setBlock(x, y - 4, z, 'soul_sand');
  for (let level = y - 3; level <= y; level++) world.setBlock(x, level, z, 'water');
  const cart = createMinecart(new THREE.Scene(), world, {
    x, y: y - 2, z, facing: 1, mode: 'falling', fallY: y - 2,
    fallX: x + .5, fallZ: z + .5, verticalSpeed: -5,
  });
  const startY = cart.position.y;
  for (let i = 0; i < 30; i++) cart.update(1 / 60);
  assert.ok(cart.position.y > startY);
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(x + 1.5, y + 2, z + .5);
  const bubbles = createWaterBubbles(scene, world);
  bubbles.update(.1, camera, false, true);
  assert.ok(scene.children.some((object) => object.isMesh && object.visible && object.position.x >= x && object.position.x < x + 1));
});

test('a sticky piston carries blocks stuck to the side of honey', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(10, 10) + 8;
  world.setBlock(10, y, 10, 'sticky_piston', 1);
  world.setBlock(11, y, 10, 'honey_block');
  world.setBlock(11, y + 1, 10, 'stone');
  world.setBlock(10, y, 9, 'redstone_lever');
  world.toggleLever(10, y, 9);
  assert.equal(world.getBlock(12, y, 10), 'honey_block');
  assert.equal(world.getBlock(12, y + 1, 10), 'stone');
  world.toggleLever(10, y, 9);
  assert.equal(world.getBlock(11, y, 10), 'honey_block');
  assert.equal(world.getBlock(11, y + 1, 10), 'stone');
});

test('a sticky piston carries blocks attached to slime', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(10, 10) + 8;
  world.setBlock(10, y, 10, 'sticky_piston', 1);
  world.setBlock(11, y, 10, 'slime_block');
  world.setBlock(11, y + 1, 10, 'stone');
  world.setBlock(10, y, 9, 'redstone_lever');
  world.toggleLever(10, y, 9);
  assert.equal(world.getBlock(12, y, 10), 'slime_block');
  assert.equal(world.getBlock(12, y + 1, 10), 'stone');
  world.toggleLever(10, y, 9);
  assert.equal(world.getBlock(11, y, 10), 'slime_block');
  assert.equal(world.getBlock(11, y + 1, 10), 'stone');
});

test('a dispenser empties a lava bucket on a redstone pulse and keeps the bucket', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(6, 6) + 8;
  assert.equal(world.setBlock(6, y, 6, 'dispenser', 1), true);
  const slots = world.getDispenserInventory(6, y, 6);
  const inventory = {};
  assert.equal(storeInBackpack(slots, inventory, 'lava_bucket', 1, null, true), 1);
  assert.deepEqual(slots[0], { id: 'lava_bucket', count: 1 });
  world.setBlock(6, y, 5, 'redstone_lever');
  world.toggleLever(6, y, 5);
  assert.equal(world.getBlock(7, y, 6), 'lava');
  assert.deepEqual(slots[0], { id: 'bucket', count: 1 });
  assert.equal(world.drainDispenserEvents()[0].output, 'bucket');
  world.refreshRedstone();
  assert.equal(slots[0].count, 1);
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.getFacing(6, y, 6), 1);
  assert.deepEqual(restored.getDispenserInventory(6, y, 6)[0], { id: 'bucket', count: 1 });
  assert.equal(restored.getBlock(7, y, 6), 'lava');
});

test('a dispenser fires one arrow per redstone pulse', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(8, 8) + 8;
  world.setBlock(8, y, 8, 'dispenser', 0);
  world.getDispenserInventory(8, y, 8)[0] = { id: 'arrow', count: 2 };
  world.setBlock(7, y, 8, 'redstone_lever');
  world.toggleLever(7, y, 8);
  assert.equal(world.getDispenserInventory(8, y, 8)[0].count, 1);
  assert.equal(world.drainDispenserEvents()[0].output, 'arrow');
  world.refreshRedstone();
  assert.equal(world.getDispenserInventory(8, y, 8)[0].count, 1);
  world.toggleLever(7, y, 8);
  world.toggleLever(7, y, 8);
  assert.equal(world.getDispenserInventory(8, y, 8)[0], null);
  assert.equal(world.drainDispenserEvents().length, 1);
});

test('rails guide a minecart along a straight track and its position can be restored', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(10, 10) + 8;
  for (let x = 10; x <= 20; x++) world.setBlock(x, y, 10, 'rail', 1);
  const cart = createMinecart(new THREE.Scene(), world);
  assert.equal(cart.place(10, y, 10), true);
  for (let i = 0; i < 120; i++) cart.update(1 / 60, 1);
  assert.ok(cart.position.x > 12);
  assert.ok(cart.position.x < 20.6);
  const restored = createMinecart(new THREE.Scene(), world, cart.serialize());
  assert.equal(restored.serialize().x, cart.serialize().x);
  assert.equal(restored.remove(), true);
  assert.equal(restored.exists, false);
});

test('rails form a corner automatically and the minecart follows it', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(10, 10) + 8;
  for (const [x, z, facing] of [[10, 10, 1], [11, 10, 1], [11, 11, 0], [11, 12, 0]]) {
    world.setBlock(x, y, z, 'rail', facing);
    world.refreshRailsNear(x, y, z);
  }
  assert.equal(world.getBlock(11, y, 10), 'rail_curve');
  assert.equal(world.getFacing(11, y, 10), 3);
  assert.equal(miningDrop('rail_curve'), 'rail');
  assert.equal(isPassableBlock('rail_curve'), true);
  const cart = createMinecart(new THREE.Scene(), world);
  assert.equal(cart.place(10, y, 10), true);
  for (let i = 0; i < 120; i++) cart.update(1 / 60, 1);
  assert.equal(cart.serialize().x, 11);
  assert.ok(cart.position.z > 10.5);
  const restored = createMinecart(new THREE.Scene(), world, cart.serialize());
  assert.equal(restored.serialize().z, cart.serialize().z);
  assert.equal(createWorld(new THREE.Scene(), world.serialize()).getBlock(11, y, 10), 'rail_curve');
});

test('a minecart descends into a hole with rails below and keeps moving', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(10, 10) + 8;
  world.setBlock(10, y, 10, 'rail', 1);
  for (let x = 11; x <= 17; x++) world.setBlock(x, y - 1, 10, 'rail', 1);
  const cart = createMinecart(new THREE.Scene(), world);
  assert.equal(cart.place(10, y, 10), true);
  for (let i = 0; i < 75; i++) cart.update(1 / 60, 1);
  assert.equal(cart.serialize().mode, 'rail');
  assert.equal(cart.serialize().y, y - 1);
  assert.ok(cart.position.x > 11.5);
  assert.ok(cart.position.y < y + .3);
});

test('a minecart falls into an empty hole, settles on the floor and survives saving', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(10, 10) + 8;
  world.setBlock(10, y, 10, 'rail', 1);
  world.setBlock(11, y - 3, 10, 'stone');
  const cart = createMinecart(new THREE.Scene(), world);
  assert.equal(cart.place(10, y, 10), true);
  for (let i = 0; i < 150; i++) cart.update(1 / 60, 1);
  assert.equal(cart.serialize().mode, 'ground');
  assert.equal(cart.serialize().x, 11);
  assert.ok(Math.abs(cart.position.y - (y - 2 + .3)) < .01);
  const restored = createMinecart(new THREE.Scene(), world, cart.serialize());
  assert.equal(restored.serialize().mode, 'ground');
  assert.ok(Math.abs(restored.position.y - cart.position.y) < .01);
});

test('several minecarts can be placed, ridden, saved and collected separately', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(10, 10) + 8;
  for (let x = 10; x <= 16; x++) world.setBlock(x, y, 10, 'rail', 1);
  const carts = createMinecart(new THREE.Scene(), world);
  assert.equal(carts.place(10, y, 10), true);
  assert.equal(carts.place(12, y, 10), true);
  assert.equal(carts.place(12, y, 10), false);
  assert.equal(carts.count, 2);
  const first = carts.cartAt(10, y, 10), second = carts.cartAt(12, y, 10);
  assert.notEqual(first, second);
  assert.equal(carts.mount(first), true);
  for (let i = 0; i < 90; i++) carts.update(1 / 60, 1);
  assert.ok(carts.getCart(first).x >= 10);
  assert.equal(carts.getCart(second).x, 12);
  assert.notEqual(carts.getCart(first).x, carts.getCart(second).x);
  const saved = carts.serialize();
  assert.equal(saved.carts.length, 2);
  const restored = createMinecart(new THREE.Scene(), world, saved);
  assert.equal(restored.count, 2);
  assert.equal(restored.getCart(second).x, 12);
  assert.equal(restored.remove(first), true);
  assert.equal(restored.count, 1);
  assert.ok(restored.getCart(second));
});

test('sulfur ore gives sulfur and the new machines have recipes', () => {
  assert.equal(miningDrop('sulfur_ore', 1), 'sulfur');
  assert.equal(ITEMS.sulfur.name, 'Bloque de azufre');
  assert.equal(ITEMS.sulfur.placeable, true);
  assert.equal(isPassableBlock('sulfur'), false);
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(7, 7) + 7;
  assert.equal(world.setBlock(7, y, 7, 'sulfur'), true);
  assert.equal(createWorld(new THREE.Scene(), world.serialize()).getBlock(7, y, 7), 'sulfur');
  assert.equal(miningDrop('sulfur'), 'sulfur');
  world.setBlock(9, y, 7, 'dispenser', 1);
  world.setBlock(10, y - 1, 7, 'stone');
  world.getDispenserInventory(9, y, 7)[0] = { id: 'sulfur', count: 1 };
  assert.equal(world.activateDispenser(9, y, 7), true);
  assert.equal(world.getBlock(10, y, 7), 'sulfur');
  for (const id of ['dispenser', 'rail', 'minecart']) assert.ok(RECIPES.some((recipe) => recipe.id === id));
});

test('sand and gravel fall through air after their support is removed', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(9, 9) + 8;
  world.setBlock(9, y, 9, 'stone');
  world.setBlock(9, y + 1, 9, 'sand');
  world.setBlock(9, y + 2, 9, 'gravel');
  world.setBlock(9, y, 9, null);
  for (let i = 0; i < 4; i++) world.stepPhysics();
  assert.equal(world.getBlock(9, y - 3, 9), 'sand');
  assert.equal(world.getBlock(9, y - 2, 9), 'gravel');
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.getBlock(9, y - 3, 9), 'sand');
});

test('placed water remains after its source is removed and survives saving', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(8, 8) + 8;
  for (let x = 7; x <= 9; x++) for (let z = 7; z <= 9; z++) world.setBlock(x, y - 1, z, 'stone');
  world.setBlock(8, y, 8, 'water');
  world.stepPhysics();
  assert.equal(world.getBlock(9, y, 8), 'water');
  assert.equal(world.getBlock(8, y, 8), 'water');
  world.setBlock(8, y, 8, null);
  for (let i = 0; i < 20; i++) world.stepPhysics();
  assert.equal(world.getBlock(9, y, 8), 'water');
  const saved = world.serialize();
  assert.ok(saved.settledWater[`9,${y},8`]);
  const restored = createWorld(new THREE.Scene(), saved);
  for (let i = 0; i < 20; i++) restored.stepPhysics();
  assert.equal(restored.getBlock(9, y, 8), 'water');
  assert.equal(restored.setBlock(9, y, 8, null), true);
  assert.equal(restored.getBlock(9, y, 8), null);
});

test('surface water takes the shortest open route to a drop', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(8, 8) + 8;
  for (let x = 5; x <= 11; x++) for (let z = 5; z <= 11; z++) world.setBlock(x, y - 1, z, 'stone');
  world.setBlock(10, y - 1, 8, null);
  world.setBlock(8, y, 8, 'water');
  world.stepPhysics();
  assert.equal(world.getBlock(9, y, 8), 'water');
  assert.equal(world.getBlock(7, y, 8), null);
  for (let i = 0; i < 5; i++) world.stepPhysics();
  assert.equal(world.getBlock(10, y - 1, 8), 'water');
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.getBlock(10, y - 1, 8), 'water');
});

test('falling water renders as a continuous narrow curtain', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const y = world.getSurfaceHeight(8, 8) + 8;
  world.setBlock(8, y - 3, 8, 'stone');
  world.setBlock(8, y + 2, 8, 'water');
  for (let i = 0; i < 10; i++) world.stepPhysics();
  for (let i = 0; i < 100; i++) world.update(8, 8);
  const mesh = scene.children.find((object) => object.userData.waterChunk?.cx === 0 && object.userData.waterChunk?.cz === 0);
  assert.ok(mesh);
  const positions = mesh.geometry.getAttribute('position');
  const curtainHeights = [];
  for (let i = 0; i < positions.count; i++) {
    if (Math.abs(positions.getX(i) - 8.23) < .001 && Math.abs(positions.getZ(i) - 8.23) < .001) curtainHeights.push(positions.getY(i));
  }
  assert.ok(Math.max(...curtainHeights) - Math.min(...curtainHeights) > 2);
});

test('a repeater sends power forward after its selected delay and can be switched off', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(4, 4) + 8;
  world.setBlock(4, y, 4, 'redstone_repeater', 1);
  world.setBlock(3, y, 4, 'redstone_lever');
  world.setBlock(5, y, 4, 'redstone_lamp');
  world.setBlock(4, y, 5, 'redstone_lamp');
  assert.equal(world.getFacing(4, y, 4), 1);
  assert.ok(RECIPES.some((recipe) => recipe.id === 'redstone_repeater'));
  world.interactRedstoneComponent(4, y, 4, true);
  assert.equal(world.getRedstoneControl(4, y, 4).delay, 2);
  world.toggleLever(3, y, 4);
  world.update(4, 4, .1);
  assert.equal(world.getBlock(5, y, 4), 'redstone_lamp');
  world.update(4, 4, .21);
  assert.equal(world.getBlock(4, y, 4), 'redstone_repeater_on');
  assert.equal(world.getBlock(5, y, 4), 'redstone_lamp_on');
  assert.equal(world.getBlock(4, y, 5), 'redstone_lamp');
  world.interactRedstoneComponent(4, y, 4);
  world.interactRedstoneComponent(4, y, 4);
  assert.equal(world.getBlock(5, y, 4), 'redstone_lamp');
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.deepEqual(restored.getRedstoneControl(4, y, 4), { override: 'off', delay: 2, subtract: false });
});

test('undyed wool is a placeable, textured block that keeps its material uses', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(6, 6) + 5;
  assert.equal(ITEMS.wool.placeable, true);
  assert.equal(world.setBlock(6, y, 6, 'wool'), true);
  assert.equal(world.getBlock(6, y, 6), 'wool');
  assert.equal(miningDrop('wool', 0), 'wool');
  assert.equal(createWorld(new THREE.Scene(), world.serialize()).getBlock(6, y, 6), 'wool');
  assert.ok(RECIPES.some((recipe) => recipe.id === 'bed' && recipe.ingredients.wool === 3));
});

test('a solid building block carries redstone power to a machine, while glass insulates', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(6, 6) + 8;
  world.setBlock(4, y, 6, 'redstone_lever');
  world.setBlock(5, y, 6, 'wool');
  world.setBlock(6, y, 6, 'redstone_lamp');
  world.setBlock(5, y, 7, 'redstone_wire');
  world.setBlock(5, y, 8, 'redstone_lamp');
  world.setBlock(4, y, 10, 'redstone_lever');
  world.setBlock(5, y, 10, 'glass');
  world.setBlock(6, y, 10, 'redstone_lamp');
  world.toggleLever(4, y, 6);
  world.toggleLever(4, y, 10);
  assert.equal(world.getBlock(6, y, 6), 'redstone_lamp_on');
  assert.equal(world.getBlock(5, y, 8), 'redstone_lamp_on');
  assert.equal(world.getBlock(6, y, 10), 'redstone_lamp');
  world.toggleLever(4, y, 6);
  assert.equal(world.getBlock(6, y, 6), 'redstone_lamp');
  assert.equal(world.getBlock(5, y, 8), 'redstone_lamp');
});

test('a comparator reads a chest and changes between compare, subtract and manual modes', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(8, 8) + 8;
  world.setBlock(8, y, 8, 'redstone_comparator', 1);
  world.setBlock(7, y, 8, 'chest');
  world.setBlock(9, y, 8, 'redstone_wire');
  world.setBlock(10, y, 8, 'redstone_lamp');
  world.getChestInventory(7, y, 8)[0] = { id: 'stone', count: 64 };
  assert.ok(RECIPES.some((recipe) => recipe.id === 'redstone_comparator'));
  world.refreshRedstone();
  world.update(8, 8, .11);
  assert.equal(world.getBlock(8, y, 8), 'redstone_comparator_on');
  assert.equal(world.getBlock(10, y, 8), 'redstone_lamp_on');
  world.interactRedstoneComponent(8, y, 8, true);
  assert.equal(world.getRedstoneControl(8, y, 8).subtract, true);
  world.interactRedstoneComponent(8, y, 8);
  world.interactRedstoneComponent(8, y, 8);
  assert.equal(world.getBlock(8, y, 8), 'redstone_comparator');
  assert.equal(world.getBlock(10, y, 8), 'redstone_lamp');
  assert.equal(createWorld(new THREE.Scene(), world.serialize()).getRedstoneControl(8, y, 8).subtract, true);
});

test('water enclosed by a glass wall is drained while surrounding water remains', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(14, 14) + 8;
  for (let x = 12; x <= 16; x++) for (let z = 12; z <= 16; z++) {
    if (x === 12 || x === 16 || z === 12 || z === 16) world.setBlock(x, y, z, 'glass');
  }
  world.setBlock(14, y, 14, 'water');
  world.setBlock(17, y, 14, 'water');
  assert.equal(world.drainGlassFlooding(), 1);
  assert.equal(world.getBlock(14, y, 14), null);
  assert.equal(world.getBlock(17, y, 14), 'water');
  assert.equal(createWorld(new THREE.Scene(), world.serialize()).getBlock(14, y, 14), null);
});

test('flooding is removed from wood and stone buildings and stays out through a doorway', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(14, 14) + 8;
  for (let x = 12; x <= 16; x++) for (let z = 12; z <= 16; z++) {
    world.setBlock(x, y - 1, z, 'stone');
    if (x === 12 || x === 16 || z === 12 || z === 16) {
      if (x !== 12 || z !== 14) world.setBlock(x, y, z, x % 2 ? 'planks' : 'stone');
    }
  }
  world.setBlock(13, y, 14, 'water');
  world.setBlock(11, y - 1, 14, 'stone');
  world.setBlock(11, y, 14, 'water');
  assert.equal(world.drainConstructionFlooding(), 1);
  assert.equal(world.getBlock(13, y, 14), null);
  assert.equal(world.getBlock(11, y, 14), 'water');
  for (let i = 0; i < 5; i++) world.stepPhysics();
  assert.equal(world.getBlock(13, y, 14), null);
  const restored = createWorld(new THREE.Scene(), world.serialize());
  restored.stepPhysics();
  assert.equal(restored.getBlock(13, y, 14), null);
  assert.equal(restored.getBlock(11, y, 14), 'water');
});

test('an ocean building loses generated seawater inside without removing the sea outside', () => {
  const world = createWorld(new THREE.Scene());
  const ocean = world.findOcean();
  const cx = Math.floor(ocean.x), cz = Math.floor(ocean.z), y = SEA_LEVEL - 1;
  assert.equal(world.getBlock(cx, y, cz), 'water');
  for (let x = cx - 2; x <= cx + 2; x++) for (let z = cz - 2; z <= cz + 2; z++) {
    if (x === cx - 2 || x === cx + 2 || z === cz - 2 || z === cz + 2) world.setBlock(x, y, z, 'planks');
  }
  assert.ok(world.drainConstructionFlooding() > 0);
  assert.equal(world.getBlock(cx, y, cz), null);
  assert.equal(world.getBlock(cx + 3, y, cz), 'water');
  assert.equal(createWorld(new THREE.Scene(), world.serialize(), ocean).getBlock(cx, y, cz), null);
});

test('doors use two blocks, open for passage and persist after saving', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(2, 2);
  assert.equal(world.placeDoor(2, y, 2, 1), true);
  assert.equal(world.getBlock(2, y + 1, 2), 'wooden_door_top');
  assert.equal(world.getFacing(2, y + 1, 2), 1);
  assert.equal(world.placeDoor(2, y, 2), false);
  assert.equal(world.toggleDoor(2, y + 1, 2), true);
  assert.equal(isPassableBlock(world.getBlock(2, y, 2)), true);
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.getBlock(2, y + 1, 2), 'wooden_door_top_open');
  assert.equal(restored.getFacing(2, y, 2), 1);
  assert.equal(restored.getFacing(2, y + 1, 2), 1);
  assert.equal(restored.removeDoor(2, y + 1, 2), true);
  assert.equal(restored.getBlock(2, y, 2), null);
  assert.equal(restored.getBlock(2, y + 1, 2), null);
});

test('trapdoors and fence gates open, keep their facing and drop the closed item', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(4, 4) + 5;
  for (const [index, type] of ['oak_trapdoor', 'spruce_trapdoor', 'birch_trapdoor', 'iron_trapdoor', 'oak_gate', 'spruce_gate', 'birch_gate'].entries()) {
    const x = 4 + index;
    assert.equal(world.setBlock(x, y, 4, type, index % 4), true);
    assert.equal(isPassableBlock(world.getBlock(x, y, 4)), false);
    assert.equal(world.toggleOpenable(x, y, 4), true);
    assert.equal(world.getBlock(x, y, 4), `${type}_open`);
    assert.equal(isPassableBlock(world.getBlock(x, y, 4)), true);
    assert.equal(miningDrop(`${type}_open`, 4), type);
    assert.equal(world.getFacing(x, y, 4), index % 4);
  }
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.getBlock(4, y, 4), 'oak_trapdoor_open');
  assert.equal(restored.getFacing(5, y, 4), 1);
  assert.equal(restored.toggleOpenable(4, y, 4), true);
  assert.equal(restored.getBlock(4, y, 4), 'oak_trapdoor');
  assert.equal(isPassableBlock(restored.getBlock(4, y, 4)), false);
  const inventory = { planks: 6 };
  assert.equal(craft(inventory, RECIPES.find((entry) => entry.id === 'oak_trapdoor'), new Set(['crafting_table'])), true);
  assert.equal(inventory.oak_trapdoor, 2);
});

test('walls are narrow rectangular prisms that rotate and keep their facing', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const y = world.getSurfaceHeight(4, 4) + 15;
  for (const [index, type] of ['stone_wall', 'brick_wall', 'sandstone_wall', 'oak_wall', 'deepslate_wall', 'red_sandstone_wall'].entries()) {
    assert.equal(world.setBlock(4 + index, y, 4, type, index % 2), true);
    assert.equal(world.getFacing(4 + index, y, 4), index % 2);
    assert.equal(ITEMS[type].placeable, true);
  }
  for (let i = 0; i < 100; i++) world.update(4, 4);
  const mesh = scene.children.find((object) => object.userData.chunk?.cx === 0 && object.userData.chunk?.cz === 0);
  const positions = mesh.geometry.attributes.position.array;
  const wall = [];
  for (let i = 0; i < positions.length; i += 3)
    if (positions[i + 1] >= y && positions[i + 1] <= y + 1 && positions[i] >= 4 && positions[i] <= 5 && positions[i + 2] >= 4 && positions[i + 2] <= 5)
      wall.push([positions[i], positions[i + 2]]);
  assert.ok(wall.length > 0);
  assert.ok(Math.min(...wall.map(([x]) => x)) > 4 && Math.max(...wall.map(([x]) => x)) < 5);
  assert.ok(Math.min(...wall.map(([, z]) => z)) > 4.3 && Math.max(...wall.map(([, z]) => z)) < 4.7);
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.getFacing(5, y, 4), 1);
});

test('new building blocks can be crafted, placed and saved', () => {
  for (const id of ['prismarine_bricks', 'quartz_block', 'quartz_pillar', 'chiseled_quartz', 'quartz_stairs', 'quartz_slab']) {
    assert.ok(RECIPES.some((recipe) => recipe.id === id));
    assert.equal(ITEMS[id].placeable, true);
  }
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(2, 2) + 3;
  world.setBlock(2, y, 2, 'quartz_pillar');
  world.setBlock(3, y, 2, 'prismarine_bricks');
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.getBlock(2, y, 2), 'quartz_pillar');
  assert.equal(restored.getBlock(3, y, 2), 'prismarine_bricks');
});

test('button pulses and pressure plate powers nearby redstone devices', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(5, 5) + 3;
  world.setBlock(4, y, 5, 'redstone_button');
  world.setBlock(5, y, 5, 'redstone_wire');
  world.setBlock(6, y, 5, 'redstone_lamp');
  world.update(0, 0, .1, .22, y + 10);
  assert.equal(world.pressButton(4, y, 5), true);
  assert.equal(world.getBlock(6, y, 5), 'redstone_lamp_on');
  world.update(0, 0, 1.2, .22, y + 10);
  assert.equal(world.getBlock(4, y, 5), 'redstone_button');
  assert.equal(world.getBlock(6, y, 5), 'redstone_lamp');
  world.setBlock(4, y, 5, 'stone_pressure_plate');
  world.update(4.5, 5.5, 1.3, .22, y);
  assert.equal(world.getBlock(4, y, 5), 'stone_pressure_plate_on');
  assert.equal(world.getBlock(6, y, 5), 'redstone_lamp_on');
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.getBlock(4, y, 5), 'stone_pressure_plate_on');
  restored.update(0, 0, 1.4, .22, y + 10);
  assert.equal(restored.getBlock(4, y, 5), 'stone_pressure_plate');
  assert.equal(restored.getBlock(6, y, 5), 'redstone_lamp');
});

test('redstone wire carries lever power to a lamp and its light follows the switch', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const y = world.getSurfaceHeight(5, 5) + 8;
  assert.equal(world.setBlock(4, y, 5, 'redstone_lever'), true);
  assert.equal(world.setBlock(5, y, 5, 'redstone_wire'), true);
  assert.equal(world.setBlock(6, y, 5, 'redstone_lamp'), true);
  assert.equal(world.toggleLever(4, y, 5), true);
  assert.equal(world.getBlock(6, y, 5), 'redstone_lamp_on');
  world.update(5, 5, 1, .22, y);
  assert.ok(scene.children.some((object) => object.isPointLight && object.intensity > 1));
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.getBlock(4, y, 5), 'redstone_lever_on');
  assert.equal(restored.getBlock(6, y, 5), 'redstone_lamp_on');
  assert.equal(world.toggleLever(4, y, 5), true);
  assert.equal(world.getBlock(6, y, 5), 'redstone_lamp');
  world.update(5, 5, 2, .22, y);
  assert.ok(scene.children.filter((object) => object.isPointLight).every((object) => object.intensity === 0));
});

test('a sticky piston pushes a block and pulls it back when power is removed', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(10, 10) + 8;
  assert.equal(world.setBlock(10, y, 10, 'sticky_piston', 1), true);
  assert.equal(world.setBlock(11, y, 10, 'cobble'), true);
  assert.equal(world.setBlock(10, y, 9, 'redstone_lever'), true);
  world.toggleLever(10, y, 9);
  assert.equal(world.getBlock(10, y, 10), 'sticky_piston_extended');
  assert.equal(world.getBlock(11, y, 10), 'piston_head');
  assert.equal(world.getBlock(12, y, 10), 'cobble');
  assert.equal(world.getFacing(10, y, 10), 1);
  world.toggleLever(10, y, 9);
  assert.equal(world.getBlock(10, y, 10), 'sticky_piston');
  assert.equal(world.getBlock(11, y, 10), 'cobble');
  assert.equal(world.getBlock(12, y, 10), null);
});

test('a coat rack displays one item, saves it and returns it when taken down', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const y = world.getSurfaceHeight(3, 3) + 7;
  assert.equal(world.setBlock(3, y, 3, 'coat_rack', 2), true);
  assert.equal(world.putRackItem(3, y, 3, 'diamond_sword'), true);
  assert.equal(world.getRackItem(3, y, 3), 'diamond_sword');
  assert.ok(scene.children.some((object) => object.userData.rackItem === 'diamond_sword'));
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.getRackItem(3, y, 3), 'diamond_sword');
  assert.equal(restored.takeRackItem(3, y, 3), 'diamond_sword');
  assert.equal(restored.getRackItem(3, y, 3), null);
});

test('linked hooks stay visible and activate their pistons only when crossed', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const y = Math.max(world.getSurfaceHeight(4, 4), world.getSurfaceHeight(8, 4)) + 8;
  for (const x of [4, 8]) {
    assert.equal(world.setBlock(x, y, 4, 'sticky_piston', 1), true);
    assert.equal(world.setBlock(x + 1, y, 4, 'oak_stairs', 1), true);
    assert.equal(world.setBlock(x, y + 1, 4, 'redstone_lamp'), true);
    assert.equal(world.setBlock(x, y + 1, 5, 'coat_rack', 0), true);
    assert.equal(world.attachClamp(x, y, 4), true);
  }
  assert.deepEqual(world.connectNearestClamp(4, y, 4), [8, y, 4]);
  assert.equal(world.getBlock(4, y, 4), 'sticky_piston_extended');
  assert.equal(world.linkHooks([4, y + 1, 5], [8, y + 1, 5]), true);
  assert.equal(world.linkHooks([4, y + 1, 5], [8, y + 1, 5]), false);
  assert.equal(world.hookLinkCount, 1);
  assert.ok(scene.children.some((object) => object.userData.hookLink && !object.userData.active));
  assert.equal(world.getFacing(8, y, 4), 3);
  assert.equal(world.getBlock(7, y, 4), 'oak_stairs');
  assert.equal(world.getBlock(4, y, 4), 'sticky_piston');
  assert.equal(world.getBlock(8, y, 4), 'sticky_piston');
  assert.equal(world.getBlock(4, y + 1, 4), 'redstone_lamp_on');
  assert.equal(world.update(6, 7, 0, .22, y + 1), false);
  assert.equal(world.update(6, 6.3, .1, .22, y + 1), true);
  assert.equal(world.lastTripwireJoined, true);
  assert.ok(scene.children.some((object) => object.userData.hookLink && object.userData.active));
  assert.equal(world.getBlock(4, y, 4), 'sticky_piston_extended');
  assert.equal(world.getBlock(8, y, 4), 'sticky_piston');
  assert.equal(world.getBlock(6, y, 4), 'oak_stairs');
  assert.equal(world.getBlock(7, y, 4), 'oak_stairs');
  const restoredDuringPulse = createWorld(new THREE.Scene(), world.serialize());
  restoredDuringPulse.update(6, 5, .2, .22, y + 1);
  assert.equal(restoredDuringPulse.getBlock(4, y, 4), 'sticky_piston');
  assert.equal(restoredDuringPulse.getBlock(4, y + 1, 4), 'redstone_lamp_on');
  world.update(6, 6.3, 2.7, .22, y + 1);
  assert.ok(scene.children.some((object) => object.userData.hookLink && !object.userData.active));
  assert.equal(world.getBlock(4, y, 4), 'sticky_piston');
  assert.equal(world.getBlock(5, y, 4), 'oak_stairs');
  assert.equal(world.getBlock(8, y, 4), 'sticky_piston');
  assert.equal(world.getBlock(7, y, 4), 'oak_stairs');
  assert.equal(world.getBlock(4, y + 1, 4), 'redstone_lamp_on');
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.hookLinkCount, 1);
  assert.equal(restored.hasClamp(4, y, 4), true);
  assert.equal(restored.hasClamp(8, y, 4), true);
  restored.update(4, 4, 2.6, .22, y);
  assert.equal(restored.getBlock(4, y, 4), 'sticky_piston');
  assert.equal(restored.getBlock(8, y, 4), 'sticky_piston');
  assert.equal(restored.setBlock(4, y + 1, 5, null), true);
  assert.equal(restored.hookLinkCount, 0);
});

test('a minecart crossing the redstone tripwire activates the snowy piston build', () => {
  const world = createWorld(new THREE.Scene());
  const left = -138, right = -133, z = 16;
  assert.equal(world.getBiome(-136, z), 'snow');
  const y = Math.max(world.getSurfaceHeight(left, z), world.getSurfaceHeight(right, z)) + 8;
  for (const [x, stairX, facing] of [[left, left + 1, 1], [right, right - 1, 3]]) {
    world.setBlock(x, y, z, 'sticky_piston', facing);
    world.setBlock(stairX, y, z, 'oak_stairs', 1);
    world.setBlock(x, y + 1, z, 'redstone_lamp');
    world.setBlock(x, y + 1, z + 1, 'coat_rack', 0);
  }
  assert.equal(world.linkHooks([left, y + 1, z + 1], [right, y + 1, z + 1]), true);
  for (let railZ = z - 1; railZ <= z + 4; railZ++) world.setBlock(-136, y + 1, railZ, 'rail', 2);
  const carts = createMinecart(new THREE.Scene(), world);
  assert.equal(carts.place(-136, y + 1, z + 4), true);
  world.update(-120, 30, 0, .22, y, carts.positions);
  let activated = false;
  for (let frame = 1; frame <= 120 && !activated; frame++) {
    carts.update(1 / 60, 1);
    activated = world.update(-120, 30, frame / 60, .22, y, carts.positions);
  }
  assert.equal(activated, true);
  assert.equal(world.lastTripwireJoined, true);
  assert.equal(world.getBlock(left, y, z), 'sticky_piston_extended');
  assert.equal(world.getBlock(right, y, z), 'sticky_piston_extended');
});

test('saved hooks above lamps move onto the lamp sides with their links', () => {
  const world = createWorld(new THREE.Scene());
  const y = Math.max(world.getSurfaceHeight(4, 4), world.getSurfaceHeight(8, 4)) + 8;
  for (const x of [4, 8]) {
    world.setBlock(x, y, 4, 'sticky_piston', 1);
    world.setBlock(x, y + 1, 4, 'redstone_lamp');
    world.setBlock(x, y + 2, 4, 'coat_rack');
    world.attachClamp(x, y, 4);
  }
  world.linkHooks([4, y + 2, 4], [8, y + 2, 4]);
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.getBlock(4, y + 2, 4), null);
  assert.equal(restored.getBlock(5, y + 1, 4), 'coat_rack');
  assert.equal(restored.getFacing(5, y + 1, 4), 1);
  assert.equal(restored.hookLinkCount, 1);
  restored.update(4, 4, 0, .22, y);
  assert.equal(restored.getBlock(4, y, 4), 'sticky_piston');
});

test('linked pistons facing the same way turn inward and their stairs meet on the tripwire', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const y = Math.max(world.getSurfaceHeight(4, 4), world.getSurfaceHeight(9, 4)) + 8;
  for (const [x, facing, stairX] of [[4, 1, 5], [9, 1, 10]]) {
    world.setBlock(x, y, 4, 'sticky_piston', facing);
    world.setBlock(stairX, y, 4, 'oak_stairs', facing);
    world.setBlock(x, y + 1, 4, 'redstone_lamp');
    world.setBlock(x, y + 1, 5, 'coat_rack', 0);
  }
  world.linkHooks([4, y + 1, 5], [9, y + 1, 5]);
  assert.equal(world.getFacing(9, y, 4), 3);
  assert.equal(world.getBlock(8, y, 4), 'oak_stairs');
  assert.equal(world.getFacing(8, y, 4), 1);
  world.update(6.5, 7, 0, .22, y + 1);
  assert.equal(world.update(6.5, 5, .1, .22, y + 1), true);
  assert.equal(world.lastTripwireJoined, true);
  assert.equal(world.getBlock(4, y, 4), 'sticky_piston_extended');
  assert.equal(world.getBlock(9, y, 4), 'sticky_piston_extended');
  assert.equal(world.getBlock(6, y, 4), 'oak_stairs');
  assert.equal(world.getBlock(7, y, 4), 'oak_stairs');
  assert.equal(world.getFacing(7, y, 4), 1);
  const movingStairs = scene.children.filter((object) => object.userData.pistonMotion === 'oak_stairs');
  assert.equal(movingStairs.length, 2);
  const startX = movingStairs[0].position.x;
  world.update(6.5, 5, .27, .22, y + 1);
  assert.notEqual(movingStairs[0].position.x, startX);
  world.update(6.5, 5, .5, .22, y + 1);
  assert.equal(scene.children.some((object) => object.userData.pistonMotion === 'oak_stairs'), false);
  assert.equal(world.getBlock(4, y + 1, 4), 'redstone_lamp_on');
  assert.equal(world.getBlock(9, y + 1, 4), 'redstone_lamp_on');
  world.update(6.5, 5, 2.7, .22, y + 1);
  assert.equal(world.getBlock(5, y, 4), 'oak_stairs');
  assert.equal(world.getBlock(8, y, 4), 'oak_stairs');
  assert.equal(world.getFacing(8, y, 4), 1);
  assert.equal(world.getBlock(4, y + 1, 4), 'redstone_lamp_on');
});

test('a clamp connects directly to the nearest aligned clamp and drives the pistons', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const y = Math.max(world.getSurfaceHeight(4, 4), world.getSurfaceHeight(8, 4)) + 8;
  for (const x of [4, 8]) {
    world.setBlock(x, y, 4, 'sticky_piston', 1);
    world.setBlock(x + 1, y, 4, 'stone_stairs', 1);
    world.setBlock(x, y + 1, 4, 'redstone_lamp');
    world.attachClamp(x, y, 4);
  }
  assert.deepEqual(world.connectNearestClamp(4, y, 4), [8, y, 4]);
  assert.equal(world.clampLinkCount, 1);
  assert.equal(world.getBlock(4, y, 4), 'sticky_piston_extended');
  assert.equal(world.getBlock(6, y, 4), 'stone_stairs');
  assert.equal(world.getBlock(8, y, 4), 'sticky_piston');
  assert.equal(world.connectNearestClamp(4, y, 4), null);
  world.update(4, 4, 1.3, .22, y);
  assert.equal(world.getBlock(4, y, 4), 'sticky_piston');
  assert.equal(world.getBlock(8, y, 4), 'sticky_piston_extended');
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.clampLinkCount, 1);
  restored.update(4, 4, 2.6, .22, y);
  assert.equal(restored.getBlock(4, y, 4), 'sticky_piston_extended');
  assert.equal(restored.detachClamp(8, y, 4), true);
  assert.equal(restored.clampLinkCount, 0);
});

test('a bed uses two supported blocks, persists, and can be removed from either end', () => {
  const world = createWorld(new THREE.Scene());
  const x = 0, z = 12, y = world.getSurfaceHeight(x, z);
  assert.equal(world.placeBed(x, y, z, 1), true);
  assert.equal(world.getBlock(x, y, z), 'bed');
  assert.equal(world.getBlock(x + 1, y, z), 'bed_head');
  assert.equal(world.getFacing(x + 1, y, z), 1);
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.getBlock(x + 1, y, z), 'bed_head');
  assert.equal(restored.removeBed(x + 1, y, z), true);
  assert.equal(restored.getBlock(x, y, z), null);
  assert.equal(restored.getBlock(x + 1, y, z), null);
  const recipe = RECIPES.find((entry) => entry.id === 'bed');
  const inventory = { planks: 3, wool: 3 };
  assert.equal(craft(inventory, recipe, new Set(['crafting_table'])), true);
  assert.equal(inventory.bed, 1);
});

test('ropes and ladders are climbable and building pieces survive saving', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(3, 3);
  for (const [index, type] of ['rope', 'ladder', 'oak_stairs', 'stone_stairs', 'oak_slab', 'fence'].entries())
    assert.equal(world.setBlock(3 + index, y + 3, 3, type), true);
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(isClimbableBlock(restored.getBlock(3, y + 3, 3)), true);
  assert.equal(isPassableBlock(restored.getBlock(4, y + 3, 3)), true);
  assert.equal(isPassableBlock(restored.getBlock(5, y + 3, 3)), false);
  assert.equal(restored.getBlock(8, y + 3, 3), 'fence');
});

test('stairs face the camera direction and keep their rotation after saving', () => {
  assert.deepEqual([[0, 1], [1, 0], [0, -1], [-1, 0]].map(([x, z]) => facingFromDirection(x, z)), [0, 1, 2, 3]);
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const y = world.getSurfaceHeight(2, 2) + 12;
  assert.equal(world.setBlock(2, y, 2, 'oak_stairs', 1), true);
  let topVertices = [];
  for (let i = 0; i < 100 && !topVertices.length; i++) {
    world.update(2, 2);
    const chunk = scene.children.find((child) => child.userData.chunk?.cx === 0 && child.userData.chunk?.cz === 0);
    const positions = chunk?.geometry.attributes.position.array || [];
    for (let at = 0; at < positions.length; at += 3)
      if (positions[at + 1] === y + 1 && positions[at] >= 2 && positions[at] <= 3 && positions[at + 2] >= 2 && positions[at + 2] <= 3) topVertices.push(positions[at]);
  }
  assert.ok(topVertices.length > 0);
  assert.ok(topVertices.every((x) => x >= 2.5));
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.getFacing(2, y, 2), 1);
});

test('raycasting selects the visible top face of terrain', () => {
  const world = createWorld(new THREE.Scene());
  const camera = new THREE.PerspectiveCamera(70, 1, .1, 100);
  camera.position.set(.5, world.getSurfaceHeight(0, 0) + 4, .5);
  camera.lookAt(.5, 0, .5);
  camera.updateMatrixWorld();
  const hit = world.raycast(camera, new THREE.Raycaster());
  assert.ok(hit);
  assert.deepEqual(hit.face.normal.toArray(), [0, 1, 0]);
});

test('glass is rendered separately with transparency and remains selectable', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const y = world.getSurfaceHeight(2, 2) + 12;
  assert.equal(world.setBlock(2, y, 2, 'glass'), true);
  let glassMesh;
  for (let i = 0; i < 100; i++) {
    world.update(2, 2);
    const chunk = scene.children.find((child) => child.userData.glassChunk?.cx === 0 && child.userData.glassChunk?.cz === 0);
    if (chunk && chunk.geometry.attributes.position.array.some((value, index) => index % 3 === 1 && value === y + 1)) { glassMesh = chunk; break; }
  }
  assert.ok(glassMesh);
  assert.equal(glassMesh.material.transparent, true);
  assert.equal(glassMesh.material.depthWrite, false);
  const camera = new THREE.PerspectiveCamera(70, 1, .1, 10);
  camera.position.set(2.5, y + .5, 4.5);
  camera.lookAt(2.5, y + .5, 2.5);
  camera.updateMatrixWorld();
  assert.ok(world.raycast(camera, new THREE.Raycaster())?.object === glassMesh);
});

test('all dye palettes can be crafted and stained glass remains transparent after saving', () => {
  assert.equal(Object.keys(DYE_COLORS).length, 16);
  for (const dye of Object.keys(DYE_COLORS))
    for (const family of ['wool', 'carpet', 'terracotta', 'concrete', 'stained_glass']) {
      const id = `${dye}_${family}`;
      assert.ok(BLOCKS[id] && ITEMS[id]?.placeable && RECIPES.some((entry) => entry.id === id), id);
    }
  const inventory = { blue_orchid: 1, sand: 2, coal: 2 };
  assert.equal(craft(inventory, RECIPES.find((entry) => entry.id === 'dye_blue')), true);
  const glass = RECIPES.find((entry) => entry.id === 'glass');
  assert.equal(craft(inventory, glass, new Set(['furnace'])), true);
  assert.equal(craft(inventory, glass, new Set(['furnace'])), true);
  assert.equal(craft(inventory, RECIPES.find((entry) => entry.id === 'blue_stained_glass'), new Set(['crafting_table'])), true);
  assert.equal(inventory.blue_stained_glass, 2);
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const y = world.getSurfaceHeight(5, 5) + 7;
  assert.equal(world.setBlock(5, y, 5, 'blue_stained_glass'), true);
  for (let index = 0; index < 100 && !scene.children.some((object) => object.userData.glassChunk); index++) world.update(5, 5);
  assert.ok(scene.children.some((object) => object.userData.glassChunk && object.material.transparent));
  assert.equal(createWorld(new THREE.Scene(), world.serialize()).getBlock(5, y, 5), 'blue_stained_glass');
});

test('new ores give resources and sea lanterns illuminate placed builds', () => {
  for (const [ore, resource, tier] of [['gold_ore', 'raw_gold', 3], ['emerald_ore', 'emerald', 3], ['lapis_ore', 'lapis', 2], ['redstone_ore', 'redstone', 2]]) {
    assert.ok(MATERIAL_BLOCKS[ore] && ITEMS[resource]);
    assert.equal(miningDrop(ore, tier), resource);
    assert.equal(miningDrop(ore, tier - 1), ore);
  }
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const y = world.getSurfaceHeight(6, 6) + 5;
  assert.equal(world.setBlock(6, y, 6, 'sea_lantern'), true);
  world.update(6, 6, 1, .25, y);
  assert.ok(scene.children.some((object) => object.isPointLight && object.intensity > 1 && object.color.b > object.color.r));
});

test('crafting consumes ingredients and respects the pickaxe progression', () => {
  const inventory = { wood: 3 };
  const planks = RECIPES.find((recipe) => recipe.id === 'planks');
  const sticks = RECIPES.find((recipe) => recipe.id === 'sticks');
  const table = RECIPES.find((recipe) => recipe.id === 'crafting_table');
  const woodenPick = RECIPES.find((recipe) => recipe.id === 'wooden_pickaxe');
  assert.equal(craft(inventory, planks), true);
  assert.equal(craft(inventory, planks), true);
  assert.equal(craft(inventory, planks), true);
  assert.equal(craft(inventory, sticks), true);
  assert.equal(canCraft(inventory, woodenPick), false);
  assert.equal(craft(inventory, table), true);
  assert.equal(craft(inventory, woodenPick), true);
  assert.equal(bestPickaxe(inventory), 'wooden_pickaxe');
  assert.equal(craft(inventory, woodenPick), true);
  assert.equal(canCraft(inventory, woodenPick), false);
  inventory.diamond_pickaxe = 1;
  assert.equal(bestPickaxe(inventory), 'diamond_pickaxe');
});

test('smelting iron needs a furnace, carried or placed nearby', () => {
  const iron = RECIPES.find((recipe) => recipe.id === 'iron');
  const inventory = { raw_iron: 1, coal: 1 };
  assert.equal(craft(inventory, iron), false);
  assert.equal(craft(inventory, iron, new Set(['furnace'])), true);
  assert.equal(inventory.iron, 1);
  assert.equal(inventory.raw_iron, 0);
});

test('swords, axes, bows and arrows can be crafted and ammunition is consumed', () => {
  const table = new Set(['crafting_table']);
  const sword = RECIPES.find((recipe) => recipe.id === 'wooden_sword');
  const axe = RECIPES.find((recipe) => recipe.id === 'stone_axe');
  const bow = RECIPES.find((recipe) => recipe.id === 'bow');
  const arrows = RECIPES.find((recipe) => recipe.id === 'arrow');
  const materials = { planks: 2, cobble: 4, sticks: 7, string: 3, feather: 1 };
  for (const recipe of [sword, axe, bow, arrows]) assert.equal(craft(materials, recipe, table), true);
  assert.equal(materials.wooden_sword, 1);
  assert.equal(materials.stone_axe, 1);
  assert.equal(materials.bow, 1);
  assert.equal(materials.arrow, 4);
  assert.ok(ITEMS.diamond_sword.damage > ITEMS.wooden_sword.damage);
  assert.ok(ITEMS.iron_axe.damage > ITEMS.iron_sword.damage);
  for (let i = 0; i < 4; i++) assert.equal(consumeArrow(materials), true);
  assert.equal(consumeArrow(materials), false);
  assert.equal(consumeArrow(materials, true), true);
  assert.equal(bowPower(0), .3);
  assert.ok(bowPower(.4) > bowPower(0));
  assert.equal(bowPower(1.2), 1);
  const bag = createBackpack();
  const spare = { wooden_sword: 2 };
  assert.equal(storeInBackpack(bag, spare, 'wooden_sword', 2), 2);
  assert.deepEqual(bag.slice(0, 2), [{ id: 'wooden_sword', count: 1 }, { id: 'wooden_sword', count: 1 }]);
});

test('fired arrows travel to a mob and stop when a block is closer', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0, 2, 0);
  camera.lookAt(0, 2, 10);
  const mob = { id: 1 };
  let blocked = false;
  let hits = 0;
  const ranges = [];
  const mobs = { raycast: (_camera, _raycaster, range) => { ranges.push(range); return { mob, distance: 10, point: new THREE.Vector3(0, 2, 10) }; }, has: () => true };
  const world = { raycast: () => blocked ? { distance: 4, point: new THREE.Vector3(0, 2, 4) } : null };
  const arrows = createArrows(scene, world, mobs);
  arrows.shoot(camera, new THREE.Raycaster(), 6, () => { hits++; });
  assert.equal(arrows.count, 1);
  arrows.update(.4);
  assert.equal(hits, 1);
  assert.equal(arrows.count, 0);
  assert.equal(ranges[0], 32);
  blocked = true;
  arrows.shoot(camera, new THREE.Raycaster(), 6, () => { hits++; });
  arrows.update(.4);
  assert.equal(hits, 1);
  assert.equal(arrows.count, 0);
  blocked = false;
  arrows.shoot(camera, new THREE.Raycaster(), 3, () => { hits++; }, bowPower(0));
  arrows.update(1);
  assert.equal(ranges.at(-1), 18);
  assert.equal(hits, 2);
});

test('terrain streams beyond the original map and keeps distant edits', () => {
  const world = createWorld(new THREE.Scene());
  const x = 512, z = -384;
  const surface = world.getSurfaceHeight(x, z);
  assert.ok(surface > 0);
  assert.ok(['grass', 'sand', 'red_sand', 'snow_block', 'ice'].includes(world.getBlock(x, surface - 1, z)));
  assert.equal(world.setBlock(x, surface + 12, z, 'planks'), true);
  for (let i = 0; i < 30; i++) world.update(x, z);
  assert.ok(world.loadedChunkCount <= 49);
  for (let i = 0; i < 30; i++) world.update(0, 0);
  assert.ok(world.loadedChunkCount <= 49);
  assert.equal(world.getBlock(x, surface + 12, z), 'planks');
  const restored = createWorld(new THREE.Scene(), world.serialize(), { x, z });
  assert.equal(restored.getBlock(x, surface + 12, z), 'planks');
});

test('the deep world has an unbreakable floor and diamond ore below Y -20', () => {
  const world = createWorld(new THREE.Scene());
  assert.equal(world.getBlock(1000, MIN_Y, -1000), 'bedrock');
  assert.equal(world.setBlock(1000, MIN_Y, -1000, null), false);
  let diamonds = 0;
  for (let x = -32; x < 32; x++) for (let z = -32; z < 32; z++)
    if (world.getBlock(x, -30, z) === 'diamond_ore') diamonds++;
  assert.ok(diamonds > 0);
});

test('editing a block at a negative chunk edge refreshes its neighbor', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const y = Math.max(world.getSurfaceHeight(-1, 0), world.getSurfaceHeight(0, 0)) + 12;
  world.setBlock(-1, y, 0, 'planks');
  world.setBlock(0, y, 0, 'planks');
  const neighbor = () => scene.children.find((object) => object.userData.chunk?.cx === 0 && object.userData.chunk?.cz === 0);
  const waitForRebuild = () => {
    const oldGeometry = neighbor().geometry;
    for (let i = 0; i < 100 && neighbor().geometry === oldGeometry; i++) world.update(0, 0, i);
    assert.notEqual(neighbor().geometry, oldGeometry);
  };
  waitForRebuild();
  const before = neighbor().geometry.attributes.position.count;
  world.setBlock(-1, y, 0, null);
  waitForRebuild();
  assert.equal(neighbor().geometry.attributes.position.count, before + 6);
});

test('the generated village has houses, a well and villagers', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const base = world.getSurfaceHeight(24, 16);
  assert.equal(world.isInVillage(24, 16), true);
  assert.equal(world.getBlock(24, base, 16), 'cobble');
  assert.equal(world.getBlock(10, base, 2), 'planks');
  let anotherVillage = false;
  for (let gx = -3; gx <= 3; gx++) for (let gz = -3; gz <= 3; gz++) {
    if (gx === 0 && gz === 0) continue;
    anotherVillage ||= world.isInVillage(gx * 160 + 24, gz * 160 + 16);
  }
  assert.equal(anotherVillage, true);
  world.update(24, 16, 1);
  assert.ok(scene.children.some((child) => child.children.some((npc) => npc.userData.villager)));
  world.setVillagersEnabled(false);
  assert.ok(!scene.children.some((child) => child.children.some((npc) => npc.userData.villager)));
  world.update(24, 16, 2);
  assert.ok(!scene.children.some((child) => child.children.some((npc) => npc.userData.villager)));
  world.setVillagersEnabled(true);
  world.update(24, 16, 3);
  assert.ok(scene.children.some((child) => child.children.some((npc) => npc.userData.villager)));
});

test('infinite terrain has desert, snow, forest and badlands materials', () => {
  const world = createWorld(new THREE.Scene());
  for (const [x, z, biome] of [[24, 16, 'plains'], [184, 16, 'desert'], [-136, 16, 'snow'], [24, 176, 'forest'], [24, -144, 'badlands']])
    assert.equal(world.getBiome(x, z), biome);
  assert.equal(world.getBlock(184, world.getSurfaceHeight(184, 16) - 1, 16), 'sand');
  assert.ok(['snow_block', 'ice'].includes(world.getBlock(-136, world.getSurfaceHeight(-136, 16) - 1, 16)));
  assert.equal(world.getBlock(24, world.getSurfaceHeight(24, -144) - 1, -144), 'red_sand');
  assert.equal(world.getBlock(140, world.getSurfaceHeight(140, 17), 17), 'cactus');
  assert.equal(world.getBlock(-176, world.getSurfaceHeight(-176, 21), 21), 'spruce_wood');
  assert.equal(world.getBlock(10, 12, -150), 'copper_ore');
  assert.equal(miningDrop('copper_ore', 1), 'raw_copper');
  for (let x = 24; x < 184; x++) assert.ok(Math.abs(world.getSurfaceHeight(x + 1, 16) - world.getSurfaceHeight(x, 16)) <= 1);
  const spruceRecipe = RECIPES.find((recipe) => recipe.id === 'planks' && recipe.ingredients.spruce_wood);
  const inventory = { spruce_wood: 1 };
  assert.equal(craft(inventory, spruceRecipe), true);
  assert.equal(inventory.planks, 4);
});

test('ocean chunks contain transparent water, sea plants and swimming animals', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene, {}, { x: 184, z: 176 });
  assert.equal(world.getBiome(184, 176), 'ocean');
  const floor = world.getSurfaceHeight(184, 176);
  assert.ok(floor < SEA_LEVEL - 2);
  assert.ok(['sand', 'clay', 'gravel'].includes(world.getBlock(184, floor - 1, 176)));
  assert.equal(world.getBlock(184, SEA_LEVEL - 1, 176), 'water');
  assert.equal(isPassableBlock('water'), true);
  assert.ok(scene.children.some((object) => object.userData.waterChunk && object.material.transparent));
  const plants = new Set();
  for (let x = 170; x < 198; x++) for (let z = 162; z < 190; z++) plants.add(world.getBlock(x, world.getSurfaceHeight(x, z), z));
  assert.ok(plants.has('seagrass') && plants.has('kelp') && plants.has('coral'));
  assert.ok(scene.children.some((object) => object.userData.seaPlantChunk && object.geometry.getAttribute('swayWeight')?.count > 0));
  const mobs = createMobs(scene, world);
  for (let index = 0; index < 75; index++) mobs.update(.1, { x: 184, y: 14, z: 176 }, false, true);
  assert.ok(scene.children.some((object) => ['cod', 'salmon', 'squid', 'dolphin'].includes(object.userData.mobType)));
});

test('underwater visibility changes with depth and restores above the surface', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  world.update(184, 176, 1, .22, SEA_LEVEL - 3);
  const shallowDistance = scene.fog.far;
  assert.ok(shallowDistance < 56);
  world.update(184, 176, 2, .22, SEA_LEVEL - 5);
  assert.ok(scene.fog.far < shallowDistance);
  world.update(184, 176, 3, .22, SEA_LEVEL + 2);
  assert.equal(scene.fog.far, 56);
  world.prepareArea(120, 176);
  assert.ok(scene.children.some((object) => object.userData.foamChunk && object.material.transparent));
});

test('forests, plains and oceans grow collectible plants', () => {
  const world = createWorld(new THREE.Scene());
  const forest = new Set(), plains = new Set(), ocean = new Set();
  for (let x = 0; x < 50; x++) for (let z = 120; z < 190; z++) forest.add(world.getBlock(x, world.getSurfaceHeight(x, z), z));
  for (let x = -50; x < 80; x++) for (let z = -20; z < 70; z++) plains.add(world.getBlock(x, world.getSurfaceHeight(x, z), z));
  for (let x = 170; x < 200; x++) for (let z = 160; z < 200; z++) ocean.add(world.getBlock(x, SEA_LEVEL, z));
  assert.ok(forest.has('blue_orchid') && forest.has('red_mushroom') && forest.has('brown_mushroom'));
  assert.ok(forest.has('birch_wood'));
  assert.ok(forest.has('willow_wood'));
  assert.ok(forest.has('fern') && forest.has('bush') && forest.has('berry_bush'));
  assert.ok(plains.has('poppy') && plains.has('dandelion') && plains.has('tall_grass'));
  assert.ok(plains.has('lavender') && plains.has('bush'));
  assert.ok(ocean.has('lily_pad'));
  for (const plant of ['poppy', 'dandelion', 'blue_orchid', 'red_mushroom', 'brown_mushroom', 'tall_grass', 'lily_pad', 'fern', 'bush', 'berry_bush', 'lavender', 'dry_bush', 'birch_leaves', 'willow_wood', 'willow_leaves']) assert.ok(ITEMS[plant]?.placeable);
});

test('sticks stand upright on a block or another stick and survive saving', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const y = world.getSurfaceHeight(6, 6) + 4;
  world.setBlock(6, y - 1, 6, 'stone');
  assert.equal(ITEMS.sticks.placeable, true);
  assert.equal(isPassableBlock('sticks'), true);
  assert.equal(world.setBlock(6, y, 6, 'sticks'), true);
  assert.equal(world.setBlock(6, y + 1, 6, 'sticks'), true);
  assert.equal(miningDrop('sticks'), 'sticks');
  assert.equal(createWorld(new THREE.Scene(), world.serialize()).getBlock(6, y, 6), 'sticks');
  assert.equal(createWorld(new THREE.Scene(), world.serialize()).getBlock(6, y + 1, 6), 'sticks');
  world.prepareArea(6, 6);
  const mesh = scene.children.find((object) => object.userData.chunk?.cx === 0 && object.userData.chunk?.cz === 0);
  const vertices = mesh.geometry.getAttribute('position');
  assert.ok(Array.from({ length: vertices.count }, (_, i) => i).some((i) =>
    Math.abs(vertices.getX(i) - 6.45) < .001 && Math.abs(vertices.getY(i) - (y + .78)) < .001 && Math.abs(vertices.getZ(i) - 6.45) < .001));
  assert.ok(Array.from({ length: vertices.count }, (_, i) => i).some((i) =>
    Math.abs(vertices.getX(i) - 6.45) < .001 && Math.abs(vertices.getY(i) - (y + 1.78)) < .001 && Math.abs(vertices.getZ(i) - 6.45) < .001));
});

test('cobwebs are visible, passable, collectible as string and persistent', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const y = world.getSurfaceHeight(8, 8) + 4;
  assert.equal(ITEMS.cobweb.placeable, true);
  assert.equal(isPassableBlock('cobweb'), true);
  assert.equal(miningDrop('cobweb'), 'string');
  assert.equal(world.setBlock(8, y, 8, 'cobweb'), true);
  world.prepareArea(8, 8);
  const mesh = scene.children.find((object) => object.userData.webChunk?.cx === 0 && object.userData.webChunk?.cz === 0);
  assert.ok(mesh?.material.alphaTest > 0 && mesh.geometry.getAttribute('position').count > 0);
  assert.equal(createWorld(new THREE.Scene(), world.serialize()).getBlock(8, y, 8), 'cobweb');
  assert.equal(world.getBlock(1, -1, 90), 'cobweb');
});

test('a cobweb slows walking and falling through it', () => {
  const travel = (web) => {
    const listeners = new Map();
    globalThis.window = { addEventListener(type, callback) { listeners.set(type, callback); }, removeEventListener(type) { listeners.delete(type); } };
    const world = { getSurfaceHeight: () => 18, getBlock: (x, y) => y <= 17 ? 'stone' : web && y <= 19 ? 'cobweb' : null };
    const player = createPlayer(new THREE.PerspectiveCamera(), { ownerDocument: { addEventListener() {}, removeEventListener() {} } }, world);
    player.controls.isLocked = true;
    listeners.get('keydown')({ code: 'KeyW', preventDefault() {} });
    const start = player.feet.z;
    for (let i = 0; i < 60; i++) player.update(1 / 60);
    const distance = start - player.feet.z;
    player.dispose();
    return distance;
  };
  assert.ok(travel(true) < travel(false) * .3);
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  const world = { getSurfaceHeight: () => 25, getBlock: (x, y) => y <= 17 ? 'stone' : y >= 20 && y <= 25 ? 'cobweb' : null };
  const player = createPlayer(new THREE.PerspectiveCamera(), { ownerDocument: { addEventListener() {}, removeEventListener() {} } }, world);
  player.controls.isLocked = true;
  for (let i = 0; i < 60; i++) player.update(1 / 60);
  assert.ok(player.feet.y > 23);
  player.dispose();
  delete globalThis.window;
});

test('coastal finds can be collected and made into a glowing shell lantern', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  assert.equal(world.getBlock(102, 14, 118), 'seashell');
  assert.equal(world.getBlock(101, 14, 172), 'sea_pebble');
  assert.equal(world.getBlock(100, SEA_LEVEL, 201), 'driftwood');
  for (const type of ['seashell', 'sea_pebble', 'driftwood']) {
    assert.equal(isPassableBlock(type), true);
    assert.equal(miningDrop(type), type);
  }
  const inventory = { seashell: 2, driftwood: 1, torch: 1 };
  assert.equal(craft(inventory, RECIPES.find((entry) => entry.id === 'shell_lantern'), new Set(['crafting_table'])), true);
  assert.equal(inventory.shell_lantern, 1);
  assert.equal(world.setBlock(5, world.getSurfaceHeight(5, 5) + 5, 5, 'shell_lantern'), true);
  world.update(5, 5, 1, .22, world.getSurfaceHeight(5, 5) + 5);
  assert.ok(scene.children.some((object) => object.isPointLight && object.intensity > 1));
});

test('coastal crabs have their own model and crawl near the seabed', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const mobs = createMobs(scene, world);
  assert.ok(MOB_TYPES.crab.biomes.includes('ocean'));
  const crab = mobs.spawn('crab', { x: 101.5, y: 14, z: 160.5 }, 0, { x: 101.5, y: 14, z: 160.5 });
  assert.ok(crab?.aquatic);
  assert.ok(crab.group.children.length > 12);
  mobs.update(.2, { x: 101.5, y: 14, z: 160.5 }, false, true);
  assert.ok(Math.abs(crab.y - world.getSurfaceHeight(Math.floor(crab.x), Math.floor(crab.z))) < .2);
});

test('clay becomes bricks, while campfires and lanterns have craftable recipes', () => {
  const brick = RECIPES.find((entry) => entry.id === 'brick');
  const brickBlock = RECIPES.find((entry) => entry.id === 'brick_block');
  const inventory = { clay: 4, coal: 5 };
  for (let index = 0; index < 4; index++) assert.equal(craft(inventory, brick, new Set(['furnace'])), true);
  assert.equal(craft(inventory, brickBlock, new Set(['crafting_table'])), true);
  assert.equal(inventory.brick_block, 1);
  assert.ok(RECIPES.some((entry) => entry.id === 'campfire' && entry.ingredients.coal === 1));
  assert.ok(RECIPES.some((entry) => entry.id === 'lantern' && entry.ingredients.torch === 1));
  assert.ok(RECIPES.some((entry) => entry.id === 'mushroom_stew' && entry.ingredients.red_mushroom && entry.ingredients.brown_mushroom));
});

test('new building blocks are available, craftable and survive saving with their shape', () => {
  for (const [id, block] of Object.entries(EXTRA_BLOCKS)) {
    assert.ok(BLOCKS[id], `${id} has a world block`);
    assert.equal(ITEMS[id]?.placeable, true, `${id} is in the inventory`);
    if (!block.natural) assert.ok(RECIPES.some((entry) => entry.id === id), `${id} has a recipe`);
  }
  const inventory = { wool: 1, blue_orchid: 1 };
  assert.equal(craft(inventory, RECIPES.find((entry) => entry.id === 'blue_wool'), new Set(['crafting_table'])), true);
  assert.equal(inventory.blue_wool, 1);
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(3, 3) + 10;
  assert.equal(world.setBlock(3, y, 3, 'brick_stairs', 3), true);
  assert.equal(world.setBlock(4, y, 3, 'stone_brick_slab'), true);
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.getBlock(3, y, 3), 'brick_stairs');
  assert.equal(restored.getFacing(3, y, 3), 3);
  assert.equal(restored.getBlock(4, y, 3), 'stone_brick_slab');
});

test('wood blocks, beams, tiles and spruce planks can be crafted and saved', () => {
  const ids = ['spruce_planks', 'oak_wood_block', 'spruce_wood_block', 'birch_wood_block',
    'oak_beam', 'spruce_beam', 'birch_beam', 'oak_wood_tiles', 'spruce_wood_tiles', 'birch_wood_tiles', 'birch_slab'];
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(2, 2) + 8;
  ids.forEach((id, index) => {
    assert.equal(ITEMS[id]?.placeable, true);
    assert.ok(BLOCKS[id]);
    assert.ok(RECIPES.some((recipe) => recipe.id === id));
    assert.equal(world.setBlock(2 + index, y, 2, id), true);
  });
  const restored = createWorld(new THREE.Scene(), world.serialize());
  ids.forEach((id, index) => assert.equal(restored.getBlock(2 + index, y, 2), id));
  const inventory = { spruce_wood: 1 };
  assert.equal(craft(inventory, RECIPES.find((recipe) => recipe.id === 'spruce_planks'), new Set(['crafting_table'])), true);
  assert.equal(inventory.spruce_planks, 4);
  assert.equal(craft(inventory, RECIPES.find((recipe) => recipe.id === 'spruce_wood_tiles'), new Set(['crafting_table'])), true);
  assert.equal(inventory.spruce_wood_tiles, 4);
});

test('placed lanterns light the nearby world and stop lighting it when removed', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const y = world.getSurfaceHeight(5, 5) + 3;
  assert.equal(world.setBlock(5, y, 5, 'lantern'), true);
  world.update(5, 5, 1, .22, y);
  assert.ok(scene.children.some((object) => object.isPointLight && object.intensity > 1));
  assert.equal(world.setBlock(5, y, 5, null), true);
  world.update(5, 5, 2, .22, y);
  assert.ok(scene.children.filter((object) => object.isPointLight).every((object) => object.intensity === 0));
});

test('the ocean destination loads visible water and travel keeps the respawn point', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const destination = world.findOcean();
  assert.ok(destination);
  assert.equal(world.getBiome(destination.x, destination.z), 'ocean');
  world.prepareArea(destination.x, destination.z);
  assert.ok(scene.children.some((object) => object.userData.waterChunk));
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  const player = createPlayer(new THREE.PerspectiveCamera(), { ownerDocument: { addEventListener() {}, removeEventListener() {} } }, world);
  const respawn = player.respawnPoint;
  assert.equal(player.travelTo(destination), true);
  assert.deepEqual(player.feet, destination);
  assert.deepEqual(player.respawnPoint, respawn);
  player.dispose();
  delete globalThis.window;
});

test('older saved construction areas keep their original biome', () => {
  const saved = { changes: { '184,30,176': 'planks' } };
  const world = createWorld(new THREE.Scene(), saved, { x: 184, z: 176 });
  assert.notEqual(world.getBiome(184, 176), 'ocean');
  assert.equal(world.getBlock(184, 30, 176), 'planks');
  const restored = createWorld(new THREE.Scene(), world.serialize(), { x: 184, z: 176 });
  assert.equal(restored.getBiome(184, 176), world.getBiome(184, 176));
  assert.equal(restored.getBlock(184, 30, 176), 'planks');
  const ocean = restored.findOcean();
  assert.ok(ocean);
  assert.equal(restored.getBiome(ocean.x, ocean.z), 'ocean');
});

test('village chests have persistent loot that can be taken or stored', () => {
  const world = createWorld(new THREE.Scene());
  const y = world.getSurfaceHeight(24, 16) + 1;
  assert.equal(world.getBlock(40, y, 32), 'chest');
  const loot = world.getChestInventory(40, y, 32);
  assert.equal(loot.length, 27);
  assert.ok(loot.filter(Boolean).length >= 7);
  const inventory = {};
  assert.deepEqual(takeFromBackpack(loot, inventory, 0), { id: 'bread', count: inventory.bread });
  assert.equal(loot[0], null);
  assert.equal(storeInBackpack(loot, inventory, 'bread', 1, 0), 1);
  assert.equal(loot[0].count, 1);
  takeFromBackpack(loot, inventory, 1);
  assert.equal(loot[1], null);
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.getChestInventory(40, y, 32)[0].count, 1);
  assert.equal(restored.getChestInventory(40, y, 32)[1], null);
  assert.equal(restored.setBlock(40, y, 32, null), true);
  assert.equal(restored.getChestInventory(40, y, 32), null);
  const placedY = restored.getSurfaceHeight(0, 0) + 8;
  assert.equal(restored.setBlock(0, placedY, 0, 'chest'), true);
  assert.equal(restored.getChestInventory(0, placedY, 0).filter(Boolean).length, 0);
});

test('breaking a block always gives its material, with ore resources requiring a pickaxe', () => {
  assert.equal(miningDrop('grass'), 'grass');
  assert.equal(miningDrop('leaves'), 'leaves');
  assert.equal(miningDrop('stone'), 'stone');
  assert.equal(miningDrop('stone', 1), 'cobble');
  assert.equal(miningDrop('diamond_ore'), 'diamond_ore');
  assert.equal(miningDrop('diamond_ore', 3), 'diamond');
  assert.equal(miningDrop('bedrock', 4), null);
});

test('new materials fill the hotbar from the first empty slot', () => {
  const slots = Array(9).fill(null);
  const inventory = { wood: 1, grass: 1 };
  assert.equal(autoAssignHotbar(slots, inventory, 'wood'), 0);
  assert.equal(autoAssignHotbar(slots, inventory, 'grass'), 1);
  assert.equal(autoAssignHotbar(slots, inventory, 'wood'), -1);
  assert.deepEqual(slots.slice(0, 3), ['wood', 'grass', null]);
});

test('the village approach changes height by at most one block per step', () => {
  const world = createWorld(new THREE.Scene());
  for (let x = -19; x <= 0; x++)
    assert.ok(Math.abs(world.getSurfaceHeight(x, 0) - world.getSurfaceHeight(x - 1, 0)) <= 1);
});

test('distant mountains rise above the hills and have rocky or snowy summits', () => {
  const world = createWorld(new THREE.Scene());
  for (const [x, z, radius] of [[-96, 94, 48], [95, -93, 52], [94, 110, 49]]) {
    const summit = world.getSurfaceHeight(x, z);
    assert.ok(summit >= 37);
    assert.ok(summit >= world.getSurfaceHeight(x, z + radius + 8) + 12);
    assert.ok(['stone', 'snow_block'].includes(world.getBlock(x, summit - 1, z)));
  }
  assert.equal(world.getSurfaceHeight(0, 0), 18);
});

test('flat and relief terrain share placed constructions', () => {
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const x = -96, z = 94;
  assert.ok(world.getSurfaceHeight(x, z) > 40);
  assert.equal(world.setTerrainMode('flat', x, z), true);
  assert.equal(world.getSurfaceHeight(x, z), 18);
  assert.equal(world.setBlock(x, 18, z, 'planks'), true);
  world.rememberConstruction(x, 18, z);
  assert.equal(world.setTerrainMode('relief', x, z), true);
  assert.equal(world.getSurfaceHeight(x, z), 18);
  assert.equal(world.getBlock(x, 18, z), 'planks');
  const otherX = x + 20;
  const reliefHeight = world.getSurfaceHeight(otherX, z);
  assert.equal(world.setBlock(otherX, reliefHeight, z, 'stone_bricks'), true);
  world.rememberConstruction(otherX, reliefHeight, z);
  assert.equal(world.setTerrainMode('flat', x, z), true);
  assert.equal(world.getBlock(x, 18, z), 'planks');
  assert.equal(world.getBlock(otherX, reliefHeight, z), 'stone_bricks');
  const restored = createWorld(new THREE.Scene(), world.serialize(), { x, z });
  assert.equal(restored.terrainMode, 'flat');
  assert.equal(restored.getBlock(x, 18, z), 'planks');
  restored.setTerrainMode('relief', x, z);
  assert.equal(restored.getSurfaceHeight(x, z), 18);
  assert.equal(restored.getBlock(otherX, reliefHeight, z), 'stone_bricks');
});

test('vegetation can be removed without deleting placed plants or changing terrain choice', () => {
  const world = createWorld(new THREE.Scene());
  const treeY = world.getSurfaceHeight(-176, 21);
  const cactusY = world.getSurfaceHeight(140, 17);
  let flower = null, seaPlant = null;
  for (let x = 0; x < 50 && !flower; x++) for (let z = 120; z < 190; z++) {
    const y = world.getSurfaceHeight(x, z);
    if (['blue_orchid', 'fern', 'bush', 'berry_bush'].includes(world.getBlock(x, y, z))) { flower = { x, y, z }; break; }
  }
  for (let x = 170; x < 200 && !seaPlant; x++) for (let z = 160; z < 200; z++) {
    const y = world.getSurfaceHeight(x, z);
    if (['coral', 'kelp', 'seagrass'].includes(world.getBlock(x, y, z))) { seaPlant = { x, y, z }; break; }
  }
  assert.ok(flower && seaPlant);
  assert.equal(world.getBlock(-176, treeY, 21), 'spruce_wood');
  assert.equal(world.getBlock(140, cactusY, 17), 'cactus');
  const plantedY = world.getSurfaceHeight(3, 3) + 3;
  world.setBlock(3, plantedY, 3, 'cactus');
  assert.equal(world.setVegetationEnabled(false, 3, 3), true);
  assert.equal(world.getBlock(-176, treeY, 21), null);
  assert.equal(world.getBlock(140, cactusY, 17), null);
  assert.equal(world.getBlock(flower.x, flower.y, flower.z), null);
  assert.equal(world.getBlock(seaPlant.x, seaPlant.y, seaPlant.z), 'water');
  assert.equal(world.getBlock(3, plantedY, 3), 'cactus');
  world.setTerrainMode('flat', 3, 3);
  assert.equal(world.vegetationEnabled, false);
  assert.equal(world.getBlock(140, world.getSurfaceHeight(140, 17), 17), null);
  const restored = createWorld(new THREE.Scene(), world.serialize());
  assert.equal(restored.terrainMode, 'flat');
  assert.equal(restored.vegetationEnabled, false);
  assert.equal(restored.getBlock(3, plantedY, 3), 'cactus');
  restored.setVegetationEnabled(true, 3, 3);
  assert.equal(restored.getBlock(140, restored.getSurfaceHeight(140, 17), 17), 'cactus');
});

test('the player can keep walking after landing on level ground', () => {
  const listeners = new Map();
  globalThis.window = {
    addEventListener(type, callback) { listeners.set(type, callback); },
    removeEventListener(type) { listeners.delete(type); },
  };
  const ownerDocument = { addEventListener() {}, removeEventListener() {} };
  const world = { getSurfaceHeight: () => 18, getBlock: (x, y, z) => y <= 17 ? 'stone' : null };
  const camera = new THREE.PerspectiveCamera();
  const player = createPlayer(camera, { ownerDocument }, world);
  player.controls.isLocked = true;
  for (let i = 0; i < 60; i++) player.update(1 / 60);
  const startZ = player.feet.z;
  listeners.get('keydown')({ code: 'KeyW', preventDefault() {} });
  for (let i = 0; i < 60; i++) player.update(1 / 60);
  assert.ok(player.feet.z < startZ - 3);
  assert.equal(player.feet.y, 18);
  player.dispose();
  delete globalThis.window;
});

test('crouching lowers the camera, slows movement and can be toggled with C or the button API', () => {
  const listeners = new Map();
  globalThis.window = {
    addEventListener(type, callback) { listeners.set(type, callback); },
    removeEventListener(type) { listeners.delete(type); },
  };
  const world = { getSurfaceHeight: () => 18, getBlock: (x, y, z) => y <= 17 ? 'stone' : null };
  const camera = new THREE.PerspectiveCamera();
  const player = createPlayer(camera, { ownerDocument: { addEventListener() {}, removeEventListener() {} } }, world);
  player.controls.isLocked = true;
  for (let i = 0; i < 30; i++) player.update(1 / 60);
  const standingEye = camera.position.y;
  listeners.get('keydown')({ code: 'KeyC', preventDefault() {} });
  assert.equal(player.crouching, true);
  listeners.get('keydown')({ code: 'ShiftLeft', preventDefault() {} });
  assert.equal(player.sprinting, false);
  listeners.get('keydown')({ code: 'KeyW', preventDefault() {} });
  const startZ = player.feet.z;
  for (let i = 0; i < 60; i++) player.update(1 / 60);
  assert.ok(camera.position.y < standingEye - .4);
  assert.ok(startZ - player.feet.z > 2 && startZ - player.feet.z < 2.4);
  listeners.get('keyup')({ code: 'KeyC' });
  assert.equal(player.toggleCrouch(), true);
  assert.equal(player.crouching, false);
  for (let i = 0; i < 30; i++) player.update(1 / 60);
  assert.ok(camera.position.y > standingEye - .02);
  player.dispose();
  delete globalThis.window;
});

test('the starting road allows walking toward the village', () => {
  const listeners = new Map();
  globalThis.window = {
    addEventListener(type, callback) { listeners.set(type, callback); },
    removeEventListener(type) { listeners.delete(type); },
  };
  const ownerDocument = { addEventListener() {}, removeEventListener() {} };
  const world = createWorld(new THREE.Scene());
  const camera = new THREE.PerspectiveCamera();
  const player = createPlayer(camera, { ownerDocument }, world);
  camera.rotation.y = -Math.PI / 2;
  player.controls.isLocked = true;
  listeners.get('keydown')({ code: 'KeyW', preventDefault() {} });
  for (let i = 0; i < 180; i++) player.update(1 / 60);
  assert.ok(player.feet.x > 17);
  assert.ok(Math.abs(player.feet.z - 16.5) < .1);
  player.dispose();
  delete globalThis.window;
});

test('the camera stays still on solid ground and falls when support disappears', () => {
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  const ownerDocument = { addEventListener() {}, removeEventListener() {} };
  let hasGround = true;
  const world = { getSurfaceHeight: () => 18, getBlock: (x, y, z) => hasGround && y <= 17 ? 'stone' : null };
  const camera = new THREE.PerspectiveCamera();
  const player = createPlayer(camera, { ownerDocument }, world);
  player.controls.isLocked = true;
  for (let i = 0; i < 60; i++) player.update(1 / 60);
  const heights = [];
  for (let i = 0; i < 120; i++) { player.update(1 / 60); heights.push(camera.position.y); }
  assert.ok(Math.max(...heights) - Math.min(...heights) < .001);
  hasGround = false;
  for (let i = 0; i < 30; i++) player.update(1 / 60);
  assert.ok(player.feet.y < 16);
  player.dispose();
  delete globalThis.window;
});

test('the player fits beside a thin wall but cannot stand inside its prism', () => {
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  const world = {
    getSurfaceHeight: () => 18,
    getBlock: (x, y, z) => y <= 17 ? 'stone' : x === 4 && y === 18 && z === 16 ? 'stone_wall' : null,
    getFacing: () => 0,
  };
  const ownerDocument = { addEventListener() {}, removeEventListener() {} };
  const beside = createPlayer(new THREE.PerspectiveCamera(), { ownerDocument }, world, { x: 4.5, y: 18, z: 16.95 });
  assert.ok(Math.abs(beside.feet.z - 16.95) < .001);
  const inside = createPlayer(new THREE.PerspectiveCamera(), { ownerDocument }, world, { x: 4.5, y: 18, z: 16.5 });
  assert.ok(inside.feet.y > 18 || Math.abs(inside.feet.x - 4.5) > .1 || Math.abs(inside.feet.z - 16.5) > .1);
  beside.dispose(); inside.dispose();
  delete globalThis.window;
});

test('honey, slime and soul sand slow the player, while soul sand bubbles lift them', () => {
  const travel = (surface) => {
    const listeners = new Map();
    globalThis.window = { addEventListener(type, callback) { listeners.set(type, callback); }, removeEventListener(type) { listeners.delete(type); } };
    const world = { getSurfaceHeight: () => 18, getBlock: (x, y) => y <= 17 ? y === 17 ? surface : 'stone' : null };
    const player = createPlayer(new THREE.PerspectiveCamera(), { ownerDocument: { addEventListener() {}, removeEventListener() {} } }, world);
    player.controls.isLocked = true;
    for (let i = 0; i < 30; i++) player.update(1 / 60);
    listeners.get('keydown')({ code: 'KeyW', preventDefault() {} });
    const start = player.feet.z;
    for (let i = 0; i < 60; i++) player.update(1 / 60);
    const moved = start - player.feet.z;
    player.dispose();
    return moved;
  };
  const normal = travel('stone');
  assert.ok(travel('honey_block') < normal * .6);
  assert.ok(travel('slime_block') < normal * .6);
  assert.ok(travel('soul_sand') < normal * .6);
  const listeners = new Map();
  globalThis.window = { addEventListener(type, callback) { listeners.set(type, callback); }, removeEventListener(type) { listeners.delete(type); } };
  const waterWorld = {
    getSurfaceHeight: () => 18,
    getBlock: (x, y) => y <= 17 ? 'soul_sand' : y <= 25 ? 'water' : null,
    isBubbleColumn: () => true,
  };
  const swimmer = createPlayer(new THREE.PerspectiveCamera(), { ownerDocument: { addEventListener() {}, removeEventListener() {} } }, waterWorld);
  swimmer.controls.isLocked = true;
  for (let i = 0; i < 60; i++) swimmer.update(1 / 60);
  assert.ok(swimmer.feet.y > 20);
  swimmer.dispose();
  delete globalThis.window;
});

test('brushing a honey wall gradually brakes a fast fall', () => {
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  const world = {
    getSurfaceHeight: () => 32,
    getBlock: (x, y) => x === 4 && y >= 0 && y <= 26 ? 'honey_block' : y <= -10 ? 'stone' : null,
  };
  const player = createPlayer(new THREE.PerspectiveCamera(), { ownerDocument: { addEventListener() {}, removeEventListener() {} } }, world, { x: 3.65, y: 32, z: 16.5 });
  player.controls.isLocked = true;
  while (player.feet.y > 26.2) player.update(1 / 60);
  const speeds = [];
  for (let i = 0; i < 60; i++) {
    const before = player.feet.y;
    player.update(1 / 60);
    speeds.push((before - player.feet.y) * 60);
  }
  assert.ok(speeds[0] > 5);
  assert.ok(speeds[10] < speeds[0] && speeds[10] > 2);
  assert.ok(speeds[59] <= 2.1);
  player.dispose();
  delete globalThis.window;
});

test('a long fall hurts the player, while landing on honey cushions it', () => {
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  const ownerDocument = { addEventListener() {}, removeEventListener() {} };
  const land = (surface) => {
    const world = { getSurfaceHeight: () => 18, getBlock: (x, y) => y <= 17 ? y === 17 ? surface : 'stone' : null };
    const player = createPlayer(new THREE.PerspectiveCamera(), { ownerDocument }, world, { x: 3.5, y: 30, z: 16.5 });
    player.controls.isLocked = true;
    for (let i = 0; i < 180; i++) player.update(1 / 60);
    const damage = player.consumeLandingDamage();
    player.dispose();
    return damage;
  };
  assert.ok(land('stone') >= 8);
  assert.equal(land('honey_block'), 0);
  assert.equal(land('slime_block'), 0);
  delete globalThis.window;
});

test('landing on slime launches the player back into the air', () => {
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  const world = { getSurfaceHeight: () => 18, getBlock: (x, y) => y <= 17 ? y === 17 ? 'slime_block' : 'stone' : null };
  const player = createPlayer(new THREE.PerspectiveCamera(), { ownerDocument: { addEventListener() {}, removeEventListener() {} } }, world, { x: 3.5, y: 30, z: 16.5 });
  player.controls.isLocked = true;
  let landed = false;
  let bounceHeight = 18;
  for (let i = 0; i < 180; i++) {
    const before = player.feet.y;
    player.update(1 / 60);
    if (before > 18 && player.feet.y === 18) landed = true;
    if (landed) bounceHeight = Math.max(bounceHeight, player.feet.y);
  }
  assert.equal(landed, true);
  assert.ok(bounceHeight > 27);
  assert.equal(player.consumeLandingDamage(), 0);
  player.dispose();
  delete globalThis.window;
});

test('respawning returns to the saved building site and finds nearby space if blocked', () => {
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  const ownerDocument = { addEventListener() {}, removeEventListener() {} };
  let blocked = false;
  const world = {
    getSurfaceHeight: () => 18,
    getBlock: (x, y, z) => y <= 17 || (blocked && x === 30 && y === 18 && z === 40) ? 'stone' : null,
  };
  const site = { x: 30.5, y: 18, z: 40.5 };
  const player = createPlayer(new THREE.PerspectiveCamera(), { ownerDocument }, world, site);
  assert.deepEqual(player.respawnPoint, site);
  assert.equal(player.setRespawnHere(), true);
  const restored = createPlayer(new THREE.PerspectiveCamera(), { ownerDocument }, world, { x: 2.5, y: 18, z: 2.5 }, player.respawnPoint);
  restored.respawn();
  assert.deepEqual(restored.feet, site);
  blocked = true;
  restored.respawn();
  assert.equal(restored.feet.x, site.x);
  assert.equal(restored.feet.z, site.z);
  assert.equal(restored.feet.y, 19);
  player.dispose();
  restored.dispose();
  delete globalThis.window;
});

test('using a bed sets a nearby respawn point and sleeping advances to morning', () => {
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  const ownerDocument = { addEventListener() {}, removeEventListener() {} };
  const world = { getSurfaceHeight: () => 18, getBlock: (x, y, z) => y <= 17 ? 'stone' : x === 10 && y === 18 && (z === 10 || z === 11) ? 'bed' : null };
  const player = createPlayer(new THREE.PerspectiveCamera(), { ownerDocument }, world);
  assert.equal(player.setRespawnNear(10, 18, 10), true);
  const point = player.respawnPoint;
  assert.ok(Math.hypot(point.x - 10.5, point.z - 10.5) <= 3);
  player.respawn();
  assert.deepEqual(player.feet, point);
  const survival = createSurvival({ dayTime: DAY_SECONDS * .7 });
  assert.equal(survival.isNight, true);
  survival.sleep();
  assert.equal(survival.isNight, false);
  player.dispose();
  delete globalThis.window;
});

test('the player climbs a rope with Space', () => {
  const listeners = new Map();
  globalThis.window = {
    addEventListener(type, callback) { listeners.set(type, callback); },
    removeEventListener(type) { listeners.delete(type); },
  };
  const world = { getSurfaceHeight: () => 18, getBlock: (x, y, z) => y <= 17 ? 'stone' : x === 3 && z === 16 && y <= 23 ? 'rope' : null };
  const player = createPlayer(new THREE.PerspectiveCamera(), { ownerDocument: { addEventListener() {}, removeEventListener() {} } }, world);
  player.controls.isLocked = true;
  listeners.get('keydown')({ code: 'Space', preventDefault() {} });
  for (let i = 0; i < 60; i++) player.update(1 / 60);
  assert.ok(player.feet.y > 20.5);
  player.dispose();
  delete globalThis.window;
});

test('survival saves health and hunger, cycles day and night, and allows respawn', () => {
  const state = createSurvival({ health: 8, hunger: 12, dayTime: DAY_SECONDS * .64 });
  for (let i = 0; i < 100; i++) state.update(.1, true, true);
  assert.ok(state.dayFraction > .64);
  for (let i = 0; i < 100; i++) state.update(.1, false, false);
  assert.equal(state.isNight, true);
  const hungerBeforeEating = state.state.hunger;
  assert.equal(state.eat(6), true);
  assert.equal(state.state.hunger, Math.min(20, hungerBeforeEating + 6));
  state.damage(20);
  assert.equal(state.dead, true);
  const restored = createSurvival(state.serialize());
  assert.equal(restored.dead, true);
  restored.respawn();
  assert.equal(restored.state.health, 20);
  assert.equal(restored.state.hunger, 20);
});

test('creative mode walks and jumps with gravity, then toggles flight with double Space', () => {
  const listeners = new Map();
  globalThis.window = {
    addEventListener(type, callback) { listeners.set(type, callback); },
    removeEventListener(type) { listeners.delete(type); },
  };
  const world = { getSurfaceHeight: () => 18, getBlock: (x, y, z) => y <= 17 ? 'stone' : null };
  const camera = new THREE.PerspectiveCamera();
  const player = createPlayer(camera, { ownerDocument: { addEventListener() {}, removeEventListener() {} } }, world);
  player.setMode('creative');
  player.controls.isLocked = true;
  for (let i = 0; i < 60; i++) player.update(1 / 60);
  assert.equal(player.feet.y, 18);
  assert.equal(player.flying, false);
  listeners.get('keydown')({ code: 'Space', timeStamp: 1000, preventDefault() {} });
  for (let i = 0; i < 10; i++) player.update(1 / 60);
  assert.ok(player.feet.y > 18.5);
  listeners.get('keyup')({ code: 'Space' });
  listeners.get('keydown')({ code: 'Space', timeStamp: 1150, preventDefault() {} });
  assert.equal(player.flying, true);
  for (let i = 0; i < 60; i++) player.update(1 / 60);
  assert.ok(player.feet.y > 26);
  listeners.get('keyup')({ code: 'Space' });
  const top = player.feet.y;
  for (let i = 0; i < 60; i++) player.update(1 / 60);
  assert.equal(player.feet.y, top);
  listeners.get('keydown')({ code: 'Space', timeStamp: 2000, preventDefault() {} });
  listeners.get('keyup')({ code: 'Space' });
  listeners.get('keydown')({ code: 'Space', timeStamp: 2150, preventDefault() {} });
  assert.equal(player.flying, false);
  for (let i = 0; i < 120; i++) player.update(1 / 60);
  assert.equal(player.feet.y, 18);
  listeners.get('keyup')({ code: 'Space' });
  listeners.get('keydown')({ code: 'Space', timeStamp: 3000, preventDefault() {} });
  player.update(1 / 60);
  assert.ok(player.feet.y > 18);
  assert.equal(player.flying, false);
  player.dispose();
  delete globalThis.window;
});

test('creative flight ends when descending onto the ground', () => {
  const listeners = new Map();
  globalThis.window = {
    addEventListener(type, callback) { listeners.set(type, callback); },
    removeEventListener(type) { listeners.delete(type); },
  };
  const world = { getSurfaceHeight: () => 18, getBlock: (x, y, z) => y <= 17 ? 'stone' : null };
  const player = createPlayer(new THREE.PerspectiveCamera(), { ownerDocument: { addEventListener() {}, removeEventListener() {} } }, world);
  player.setMode('creative');
  player.controls.isLocked = true;
  for (let i = 0; i < 30; i++) player.update(1 / 60);
  listeners.get('keydown')({ code: 'Space', timeStamp: 1000, preventDefault() {} });
  listeners.get('keyup')({ code: 'Space' });
  listeners.get('keydown')({ code: 'Space', timeStamp: 1150, preventDefault() {} });
  for (let i = 0; i < 40; i++) player.update(1 / 60);
  listeners.get('keyup')({ code: 'Space' });
  listeners.get('keydown')({ code: 'ShiftLeft', preventDefault() {} });
  for (let i = 0; i < 90; i++) player.update(1 / 60);
  assert.equal(player.feet.y, 18);
  assert.equal(player.flying, false);
  player.dispose();
  delete globalThis.window;
});

test('the player swims upward with Space while submerged', () => {
  const listeners = new Map();
  globalThis.window = { addEventListener(type, callback) { listeners.set(type, callback); }, removeEventListener(type) { listeners.delete(type); } };
  const world = { getSurfaceHeight: () => 18, getBlock: (x, y, z) => y <= 17 ? 'sand' : y <= 23 ? 'water' : null };
  const player = createPlayer(new THREE.PerspectiveCamera(), { ownerDocument: { addEventListener() {}, removeEventListener() {} } }, world);
  player.controls.isLocked = true;
  assert.equal(player.swimming, true);
  const start = player.feet.y;
  listeners.get('keydown')({ code: 'Space', preventDefault() {} });
  for (let index = 0; index < 30; index++) player.update(1 / 60);
  assert.ok(player.feet.y > start + 1);
  player.dispose();
  delete globalThis.window;
});

test('rain fades in and out and changes the sky during a storm', () => {
  assert.equal(weatherIntensity(0), 0);
  assert.equal(weatherIntensity(29), 1);
  assert.equal(weatherIntensity(85), 0);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#89c9e7');
  scene.fog = new THREE.Fog('#9fd2e5', 27, 56);
  const clearSky = scene.background.clone();
  const world = { getSurfaceHeight: () => 18, getBlock: (x, y) => y <= 17 ? 'stone' : null };
  const weather = createWeather(scene, world);
  const player = { x: 0, y: 18, z: 0 };
  assert.equal(weather.update(.05, 0, player).label, 'DESPEJADO');
  assert.equal(weather.rain.visible, false);
  assert.equal(weather.update(.05, 30, player).label, 'LLUVIA');
  assert.equal(weather.rain.visible, true);
  assert.ok(!scene.background.equals(clearSky));
  weather.dispose();
  assert.ok(!scene.children.includes(weather.rain));
});

test('block fragments have different burst sizes and expire after falling', () => {
  const scene = new THREE.Scene();
  const world = { getSurfaceHeight: () => 18 };
  const effects = createBlockEffects(scene, world);
  effects.burst(0, 18, 0, '#8b5b38');
  assert.equal(effects.count, 16);
  effects.burst(1, 18, 0, '#96999a', true);
  assert.equal(effects.count, 23);
  for (let index = 0; index < 25; index++) effects.update(.05);
  assert.equal(effects.count, 0);
  effects.dispose();
  assert.equal(scene.children.length, 0);
});

test('creatures spawn near the player and drop food after combat', () => {
  const scene = new THREE.Scene();
  const world = { getSurfaceHeight: () => 18, getBlock: () => null };
  const mobs = createMobs(scene, world);
  const position = { x: 0, y: 18, z: 0 };
  for (let i = 0; i < 25; i++) mobs.update(.1, position, false, true, () => {});
  assert.equal(mobs.count, 3);
  const sheepGroup = scene.children.find((child) => child.userData.mobType === 'sheep');
  assert.ok(sheepGroup);
  assert.equal(sheepGroup.userData.walkParts.length, 4);
  assert.ok(sheepGroup.userData.walkParts.some(({ mesh }) => Math.abs(mesh.rotation.x) > .01));
  const camera = new THREE.PerspectiveCamera(70, 1, .1, 100);
  camera.position.set(sheepGroup.position.x, sheepGroup.position.y + 1, sheepGroup.position.z + 3);
  camera.lookAt(sheepGroup.position.x, sheepGroup.position.y + 1, sheepGroup.position.z);
  camera.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  const target = mobs.raycast(camera, new THREE.Raycaster());
  assert.ok(target);
  assert.deepEqual(mobs.hit(target.mob, 8), [{ id: 'raw_meat', count: 1 }, { id: 'wool', count: 1 }]);
  assert.equal(mobs.count, 2);
});

test('birds spawn above the ground, fly around and flap their wings', () => {
  const scene = new THREE.Scene();
  const world = { getSurfaceHeight: () => 18, getBlock: () => null, getBiome: () => 'plains' };
  const mobs = createMobs(scene, world);
  const player = { x: 0, y: 18, z: 0 };
  for (let index = 0; index < 25; index++) mobs.update(.1, player, false, true);
  const bird = scene.children.find((object) => object.userData.mobType === 'sparrow');
  assert.ok(bird);
  assert.ok(bird.position.y > 21);
  assert.equal(bird.userData.wings.length, 2);
  const start = bird.position.clone();
  for (let index = 0; index < 20; index++) mobs.update(.1, player, false, true);
  assert.ok(bird.position.distanceTo(start) > .3);
  assert.ok(bird.userData.wings.some(({ mesh }) => Math.abs(mesh.rotation.z) > .01));
});

test('a hurt animal flees and its shadow disappears when defeated', () => {
  const scene = new THREE.Scene();
  const world = { getSurfaceHeight: () => 18, getBlock: () => null };
  const mobs = createMobs(scene, world);
  const player = { x: 0, y: 18, z: 0 };
  const sheep = mobs.spawn('sheep', player, 0, { x: 2, y: 18, z: 0 });
  assert.ok(sheep);
  assert.ok(scene.children.includes(sheep.shadow));
  mobs.hit(sheep, 1, player);
  const afterHit = sheep.x;
  mobs.update(.1, player, false, true);
  assert.ok(sheep.x > afterHit);
  assert.equal(sheep.shadow.position.x, sheep.x);
  mobs.hit(sheep, 100, player);
  assert.ok(!scene.children.includes(sheep.group));
  assert.ok(!scene.children.includes(sheep.shadow));
});

test('hostile mobs cannot attack through a solid wall', () => {
  let wall = true;
  let attacks = 0;
  const world = {
    getSurfaceHeight: () => 18,
    getBlock: (x, y, z) => wall && x === 1 && y === 19 && z === 0 ? 'stone' : null,
  };
  const mobs = createMobs(new THREE.Scene(), world);
  const player = { x: 0, y: 18, z: 0 };
  mobs.spawn('skeleton', player, 0, { x: 2, y: 18, z: 0 });
  mobs.update(.1, player, true, true, () => attacks++);
  assert.equal(attacks, 0);
  wall = false;
  mobs.update(.1, player, true, true, () => attacks++);
  assert.equal(attacks, 1);
});

test('mobs ignore the player in survival, including after being hit', () => {
  const world = { getSurfaceHeight: () => 18, getBlock: () => null };
  const mobs = createMobs(new THREE.Scene(), world);
  const player = { x: 0, y: 18, z: 0 };
  const skeleton = mobs.spawn('skeleton', player, 0, { x: 1, y: 18, z: 0 });
  const creeper = mobs.spawn('creeper', player, 0, { x: 1, y: 18, z: 1 });
  const neutral = mobs.spawn('wolf', player, 0, { x: 1, y: 18, z: -1 });
  mobs.hit(neutral, 1);
  let attacks = 0;
  for (let index = 0; index < 5; index++) {
    mobs.update(.1, player, true, true, () => attacks++, true);
  }
  assert.equal(attacks, 0);
  assert.equal(skeleton.x, 1);
  assert.equal(creeper.fuse, 0);
  assert.ok(neutral.x < 1);
});

test('switching to creative removes all active mobs and stops natural spawning', () => {
  const scene = new THREE.Scene();
  const world = { getSurfaceHeight: () => 18, getBlock: () => null };
  const mobs = createMobs(scene, world);
  const player = { x: 0, y: 18, z: 0 };
  mobs.spawn('sheep', player, 0, { x: 2, y: 18, z: 0 });
  mobs.spawn('skeleton', player, 0, { x: 3, y: 18, z: 0 });
  assert.equal(mobs.count, 2);
  mobs.clear();
  assert.equal(mobs.count, 0);
  assert.ok(!scene.children.some((object) => object.userData.mobType));
  for (let index = 0; index < 30; index++) mobs.update(.1, player, true, false);
  assert.equal(mobs.count, 0);
});

test('forests and deserts naturally spawn different land animals', () => {
  const player = { x: 0, y: 18, z: 0 };
  const spawnInBiome = (biome) => {
    const scene = new THREE.Scene();
    const world = { getSurfaceHeight: () => 18, getBlock: () => null, getBiome: () => biome };
    const mobs = createMobs(scene, world);
    for (let i = 0; i < 125; i++) mobs.update(.1, player, false, true);
    return scene.children.map((child) => child.userData.mobType).filter(Boolean);
  };
  const forest = spawnInBiome('forest');
  assert.ok(forest.includes('fox'));
  assert.ok(forest.includes('parrot'));
  assert.ok(forest.includes('panda'));
  const desert = spawnInBiome('desert');
  assert.ok(desert.includes('camel'));
  assert.ok(desert.includes('armadillo'));
  assert.ok(desert.includes('turtle'));
  assert.ok(!desert.includes('cod'));
});

test('animal loot includes meat, wool, eggs and feathers', () => {
  assert.deepEqual(lootFor('cow'), [{ id: 'raw_meat', count: 1 }, { id: 'leather', count: 1 }]);
  assert.deepEqual(lootFor('chicken'), [{ id: 'raw_meat', count: 1 }, { id: 'egg', count: 1 }, { id: 'feather', count: 1 }]);
  assert.deepEqual(lootFor('pig'), [{ id: 'raw_meat', count: 1 }]);
  assert.ok(lootFor('chicken').every(({ id }) => ITEMS[id]));
});

test('the mob roster supports creative summoning and distinct hostile drops', () => {
  assert.equal(Object.keys(MOB_TYPES).length, 92);
  assert.deepEqual(Object.values(MOB_TYPES).reduce((counts, mob) => {
    counts[mob.group] = (counts[mob.group] || 0) + 1;
    assert.ok(!mob.drop || ITEMS[mob.drop], `${mob.name} has an unknown drop`);
    return counts;
  }, {}), { passive: 42, neutral: 15, hostile: 33, boss: 2 });
  const scene = new THREE.Scene();
  const world = { getSurfaceHeight: () => 18, getBlock: () => null, isInVillage: () => false };
  const mobs = createMobs(scene, world);
  const player = { x: 0, y: 18, z: 0 };
  const creeper = mobs.spawn('creeper', player, 0, { x: 3.5, y: 18, z: 0 });
  const skeleton = mobs.spawn('skeleton', player, 0, { x: -3.5, y: 18, z: 0 });
  const golem = mobs.spawn('iron_golem', player, 0, { x: 0, y: 18, z: 3.5 });
  assert.ok(creeper && skeleton && golem);
  assert.equal(mobs.count, 3);
  assert.deepEqual(mobs.hit(creeper, 20), [{ id: 'gunpowder', count: 1 }]);
  assert.deepEqual(mobs.hit(skeleton, 20), [{ id: 'bone', count: 1 }]);
  assert.deepEqual(mobs.hit(golem, 40), [{ id: 'iron', count: 1 }]);
  assert.equal(mobs.count, 0);
  const wither = mobs.spawn('wither', player, 0, { x: 4.5, y: 18, z: 0 });
  assert.ok(wither);
  assert.equal(mobs.boss.name, 'Wither');
  mobs.update(.1, player, false, true, () => {});
  assert.equal(mobs.count, 1);
  assert.deepEqual(mobs.hit(wither, 200), [{ id: 'nether_star', count: 1 }]);
  assert.equal(mobs.boss, null);
});

test('the large backpack moves real items into 64-item stacks and returns them', () => {
  const backpack = createBackpack();
  const inventory = { wood: 130 };
  assert.equal(backpack.length, BACKPACK_SLOTS);
  assert.equal(storeInBackpack(backpack, inventory, 'wood', Infinity), 130);
  assert.equal(inventory.wood, 0);
  assert.deepEqual(backpack.slice(0, 3).map((stack) => stack.count), [64, 64, 2]);
  assert.deepEqual(backpackStats(backpack), { used: 3, items: 130 });
  assert.equal(canCraft(inventory, RECIPES.find((recipe) => recipe.id === 'planks')), false);
  assert.deepEqual(takeFromBackpack(backpack, inventory, 0, 1), { id: 'wood', count: 1 });
  assert.equal(backpack[0].count, 63);
  assert.equal(inventory.wood, 1);
  assert.equal(storeInBackpack(backpack, inventory, 'wood', 1, 0), 1);
  assert.equal(backpack[0].count, STACK_SIZE);
  assert.equal(takeFromBackpack(backpack, inventory, 2).count, 2);
  assert.equal(backpack[2], null);
  assert.equal(inventory.wood, 2);
  assert.equal(canCraft(inventory, RECIPES.find((recipe) => recipe.id === 'planks')), true);
});

test('backpack drag operations merge and swap stacks without losing items', () => {
  const backpack = createBackpack([{ id: 'wood', count: 40 }, { id: 'wood', count: 40 }, { id: 'stone', count: 9 }]);
  assert.equal(moveBackpackStack(backpack, 0, 1), true);
  assert.deepEqual(backpack.slice(0, 2).map((stack) => stack.count), [16, 64]);
  assert.equal(moveBackpackStack(backpack, 0, 2), true);
  assert.deepEqual(backpack.slice(0, 3).map((stack) => stack.id), ['stone', 'wood', 'wood']);
  assert.equal(moveBackpackStack(backpack, 2, 1), false);
  assert.equal(backpackStats(backpack).items, 89);
  const restored = createBackpack(JSON.parse(JSON.stringify(backpack)));
  assert.deepEqual(restored, backpack);
  assert.equal(createBackpack([{ id: 'unknown', count: 2 }, { id: 'wood', count: 65 }]).filter(Boolean).length, 0);
});

test('creative storage generates a stack without consuming carried inventory', () => {
  const backpack = createBackpack();
  const inventory = {};
  assert.equal(storeInBackpack(backpack, inventory, 'diamond', Infinity, 10, true), 64);
  assert.deepEqual(backpack[10], { id: 'diamond', count: 64 });
  assert.equal(inventory.diamond, undefined);
  assert.equal(storeInBackpack(backpack, inventory, 'stone', 64, 10, true), 0);
  assert.equal(storeInBackpack(backpack, inventory, 'diamond_pickaxe', 64, 11, true), 1);
  assert.deepEqual(backpack[11], { id: 'diamond_pickaxe', count: 1 });
});

test('equipped creative items move into the backpack and leave the hotbar empty', () => {
  const backpack = createBackpack();
  const inventory = {};
  const hotbar = ['diamond', 'diamond_pickaxe', null];
  assert.deepEqual(storeHotbarSlot(backpack, hotbar, inventory, 0, true, 5), { id: 'diamond', count: 64 });
  assert.equal(hotbar[0], null);
  assert.deepEqual(backpack[5], { id: 'diamond', count: 64 });
  assert.deepEqual(storeHotbarSlot(backpack, hotbar, inventory, 1, true, 6), { id: 'diamond_pickaxe', count: 1 });
  assert.equal(hotbar[1], null);
  assert.equal(inventory.diamond, undefined);
  assert.deepEqual(createBackpack(JSON.parse(JSON.stringify(backpack)))[5], { id: 'diamond', count: 64 });
});

test('a failed hotbar transfer keeps the equipped item in place', () => {
  const backpack = createBackpack(Array(54).fill({ id: 'stone', count: 64 }));
  const inventory = { wood: 70 };
  const hotbar = ['wood'];
  assert.equal(storeHotbarSlot(backpack, hotbar, inventory, 0, false), null);
  assert.equal(hotbar[0], 'wood');
  assert.equal(inventory.wood, 70);
  backpack[0] = null;
  assert.deepEqual(storeHotbarSlot(backpack, hotbar, inventory, 0, false), { id: 'wood', count: 64 });
  assert.equal(hotbar[0], null);
  assert.equal(inventory.wood, 6);
});

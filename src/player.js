import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { MIN_Y, MAX_Y, isClimbableBlock, isPassableBlock } from './world.js';
import { EXTRA_BLOCKS } from './extra-blocks.js';

const RADIUS = .31;
const HEIGHT = 1.8;
const CROUCH_HEIGHT = 1.35;
const EYE = 1.62;
const CROUCH_EYE = 1.12;
const GRAVITY = 22;
const JUMP = 8;
const WALK = 5.2;
const SPRINT = 7.5;
const CROUCH_SPEED = 2.2;
const DOUBLE_TAP_MS = 300;
const isSwimmable = (type) => ['water', 'lava', 'seagrass', 'kelp', 'coral'].includes(type);

export function createPlayer(camera, domElement, world, savedPosition, savedRespawnPoint) {
  const controls = new PointerLockControls(camera, domElement);
  const keys = new Set();
  const direction = new THREE.Vector3();
  const spawn = () => ({ x: 3.5, y: world.getSurfaceHeight(3, 16), z: 16.5 });
  const validPoint = (point) => point && ['x', 'y', 'z'].every((axis) => Number.isFinite(point[axis]));
  let feet = validPoint(savedPosition) ? { ...savedPosition } : spawn();
  let respawnPoint = validPoint(savedRespawnPoint) ? { ...savedRespawnPoint } : { ...feet };
  let velocityY = 0;
  let fallStartY = null;
  let landingDamage = 0;
  let grounded = false;
  let mode = 'survival';
  let flying = false;
  let crouching = false;
  let riding = false;
  let eyeHeight = EYE;
  let lastSpaceTap = -Infinity;
  camera.position.set(feet.x, feet.y + EYE, feet.z);

  function collides(x, y, z, height = crouching ? CROUCH_HEIGHT : HEIGHT) {
    if (y < MIN_Y) return true;
    const onLowerStairHalf = (facing, bx, bz) => {
      if (facing === 1) return x + RADIUS <= bx + .5;
      if (facing === 2) return z - RADIUS >= bz + .5;
      if (facing === 3) return x - RADIUS >= bx + .5;
      return z + RADIUS <= bz + .5;
    };
    for (let bx = Math.floor(x - RADIUS); bx <= Math.floor(x + RADIUS); bx++)
      for (let by = Math.floor(y + .02); by <= Math.floor(y + height - .02); by++)
        for (let bz = Math.floor(z - RADIUS); bz <= Math.floor(z + RADIUS); bz++) {
          const type = world.getBlock(bx, by, bz);
          if (isPassableBlock(type)) continue;
          if (EXTRA_BLOCKS[type]?.shape === 'wall') {
            const sideways = (world.getFacing?.(bx, by, bz) ?? 0) % 2 === 1;
            const minX = bx + (sideways ? .38 : .06), maxX = bx + (sideways ? .62 : .94);
            const minZ = bz + (sideways ? .06 : .38), maxZ = bz + (sideways ? .94 : .62);
            if (x + RADIUS <= minX || x - RADIUS >= maxX || z + RADIUS <= minZ || z - RADIUS >= maxZ) continue;
          }
          if (type.endsWith('_trapdoor') && y + height - .02 <= by + .82) continue;
          if (type === 'oak_slab' && y + .02 >= by + .5) continue;
          if ((type === 'oak_stairs' || type === 'stone_stairs') && y + .02 >= by + .5 && onLowerStairHalf(world.getFacing?.(bx, by, bz) ?? 0, bx, bz)) continue;
          return true;
        }
    return false;
  }

  function onHoney() {
    return world.getBlock(Math.floor(feet.x), Math.floor(feet.y - .06), Math.floor(feet.z)) === 'honey_block';
  }

  function onStickySurface() {
    return ['honey_block', 'slime_block'].includes(world.getBlock(Math.floor(feet.x), Math.floor(feet.y - .06), Math.floor(feet.z)));
  }

  function onSoulSand() {
    return world.getBlock(Math.floor(feet.x), Math.floor(feet.y - .06), Math.floor(feet.z)) === 'soul_sand';
  }

  function inCobweb() {
    for (const x of [feet.x - RADIUS, feet.x + RADIUS])
      for (const z of [feet.z - RADIUS, feet.z + RADIUS])
        for (const y of [feet.y + .15, feet.y + 1.15])
          if (world.getBlock(Math.floor(x), Math.floor(y), Math.floor(z)) === 'cobweb') return true;
    return false;
  }

  function touchingHoneyWall() {
    const y = Math.floor(feet.y + .6);
    return [[RADIUS + .04, 0], [-RADIUS - .04, 0], [0, RADIUS + .04], [0, -RADIUS - .04]]
      .some(([dx, dz]) => ['honey_block', 'slime_block'].includes(world.getBlock(Math.floor(feet.x + dx), y, Math.floor(feet.z + dz))));
  }

  function setCrouching(next) {
    if (next === crouching) return true;
    if (!next && collides(feet.x, feet.y, feet.z, HEIGHT)) return false;
    crouching = next;
    return true;
  }

  function safeRespawn() {
    for (let radius = 0; radius <= 3; radius++) {
      for (let dx = -radius; dx <= radius; dx++) for (let dz = -radius; dz <= radius; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== radius) continue;
        for (const dy of [0, 1, 2, 3, -1, -2]) {
          const candidate = { x: respawnPoint.x + dx, y: respawnPoint.y + dy, z: respawnPoint.z + dz };
          if (!collides(candidate.x, candidate.y, candidate.z, HEIGHT) && collides(candidate.x, candidate.y - .1, candidate.z, HEIGHT)) return candidate;
        }
      }
    }
    return spawn();
  }

  if (collides(feet.x, feet.y, feet.z)) feet = safeRespawn();
  camera.position.set(feet.x, feet.y + EYE, feet.z);

  const onKeyDown = (event) => {
    if (riding) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    if (keys.has(event.code)) return;
    keys.add(event.code);
    if (event.code === 'KeyC' && controls.isLocked) { event.preventDefault(); setCrouching(!crouching); }
    if (event.code === 'Space' && controls.isLocked) {
      if (mode === 'creative') {
        const now = event.timeStamp ?? performance.now();
        if (now - lastSpaceTap <= DOUBLE_TAP_MS) {
          flying = !flying;
          velocityY = 0;
          grounded = false;
          lastSpaceTap = -Infinity;
          return;
        }
        lastSpaceTap = now;
      }
      if (!flying && grounded) {
        velocityY = onHoney() ? JUMP * .55 : JUMP;
        grounded = false;
      }
    }
  };
  const onKeyUp = (event) => keys.delete(event.code);
  const onBlur = () => { keys.clear(); lastSpaceTap = -Infinity; setCrouching(false); };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  controls.addEventListener('unlock', onBlur);

  return {
    controls,
    get feet() { return { ...feet }; },
    get respawnPoint() { return { ...respawnPoint }; },
    get flying() { return flying; },
    get crouching() { return crouching; },
    get riding() { return riding; },
    consumeLandingDamage() { const damage = landingDamage; landingDamage = 0; return damage; },
    setRiding(next) { riding = Boolean(next); keys.clear(); velocityY = 0; fallStartY = null; grounded = false; flying = false; },
    setRidingPosition(point) {
      if (!riding) return;
      feet = { ...point };
      camera.position.set(feet.x, feet.y + EYE, feet.z);
    },
    setCrouching,
    toggleCrouch() { return setCrouching(!crouching); },
    get swimming() { return isSwimmable(world.getBlock(Math.floor(feet.x), Math.floor(feet.y + .8), Math.floor(feet.z))); },
    get moving() { return ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some((key) => keys.has(key)); },
    get sprinting() { return !crouching && (flying ? keys.has('ControlLeft') : keys.has('ShiftLeft') || keys.has('ShiftRight')); },
    setMode(nextMode) { mode = nextMode; riding = false; flying = false; crouching = false; eyeHeight = EYE; velocityY = 0; fallStartY = null; landingDamage = 0; grounded = false; lastSpaceTap = -Infinity; },
    setRespawnHere() {
      if (collides(feet.x, feet.y, feet.z, HEIGHT) || !collides(feet.x, feet.y - .1, feet.z, HEIGHT)) return false;
      respawnPoint = { ...feet };
      return true;
    },
    setRespawnNear(x, y, z) {
      for (let radius = 1; radius <= 3; radius++)
        for (let dx = -radius; dx <= radius; dx++) for (let dz = -radius; dz <= radius; dz++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== radius) continue;
          const point = { x: x + dx + .5, y, z: z + dz + .5 };
          if (!collides(point.x, point.y, point.z, HEIGHT) && collides(point.x, point.y - .1, point.z, HEIGHT)) {
            respawnPoint = point;
            return true;
          }
        }
      return false;
    },
    respawn() { feet = safeRespawn(); riding = false; flying = false; crouching = false; eyeHeight = EYE; velocityY = 0; fallStartY = null; landingDamage = 0; grounded = false; lastSpaceTap = -Infinity; keys.clear(); camera.position.set(feet.x, feet.y + EYE, feet.z); },
    travelTo(point) {
      if (!validPoint(point) || collides(point.x, point.y, point.z, HEIGHT)) return false;
      feet = { ...point }; riding = false; flying = false; crouching = false; eyeHeight = EYE; velocityY = 0; fallStartY = null; landingDamage = 0; grounded = false; lastSpaceTap = -Infinity; keys.clear();
      camera.position.set(feet.x, feet.y + EYE, feet.z);
      return true;
    },
    intersectsBlock(x, y, z, type, facing = 0) {
      if (EXTRA_BLOCKS[type]?.shape === 'wall') {
        const sideways = facing % 2 === 1;
        const minX = x + (sideways ? .38 : .06), maxX = x + (sideways ? .62 : .94);
        const minZ = z + (sideways ? .06 : .38), maxZ = z + (sideways ? .94 : .62);
        return minX < feet.x + RADIUS && maxX > feet.x - RADIUS &&
          minZ < feet.z + RADIUS && maxZ > feet.z - RADIUS &&
          y < feet.y + (crouching ? CROUCH_HEIGHT : HEIGHT) && y + 1 > feet.y;
      }
      return x < feet.x + RADIUS && x + 1 > feet.x - RADIUS &&
        z < feet.z + RADIUS && z + 1 > feet.z - RADIUS &&
        y < feet.y + (crouching ? CROUCH_HEIGHT : HEIGHT) && y + 1 > feet.y;
    },
    update(delta) {
      if (!controls.isLocked) return;
      if (riding) return;
      camera.updateMatrix();
      direction.set(Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')), 0,
        Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown')));
      if (direction.lengthSq()) {
        direction.normalize();
        const liquid = world.getBlock(Math.floor(feet.x), Math.floor(feet.y + .8), Math.floor(feet.z));
        const inWater = isSwimmable(liquid);
        const sticky = !flying && (onStickySurface() || touchingHoneyWall());
        const slow = !flying && inCobweb() ? .18 : sticky ? .42 : !flying && onSoulSand() ? .4 : 1;
        const speed = (flying ? (keys.has('ControlLeft') ? 13 : 9) : crouching ? CROUCH_SPEED : liquid === 'lava' ? 1.8 : inWater ? 3.2 : (keys.has('ShiftLeft') || keys.has('ShiftRight') ? SPRINT : WALK)) * slow * delta;
        const before = camera.position.clone();
        controls.moveRight(direction.x * speed);
        controls.moveForward(direction.z * speed);
        const dx = camera.position.x - before.x;
        const dz = camera.position.z - before.z;
        camera.position.copy(before);
        for (const [axis, distance] of [['x', dx], ['z', dz]]) {
          const next = { ...feet, [axis]: feet[axis] + distance };
          if (!collides(next.x, next.y, next.z) && !(crouching && grounded && !collides(next.x, next.y - .1, next.z))) feet[axis] = next[axis];
          else if (!flying && grounded) {
            for (const step of [.51, 1.01]) {
              if (collides(next.x, next.y + step, next.z) || collides(feet.x, feet.y + step, feet.z)) continue;
              feet[axis] = next[axis]; feet.y += step; grounded = false;
              break;
            }
          }
        }
      }
      if (flying) {
        fallStartY = null;
        const vertical = Number(keys.has('Space')) - Number(keys.has('ShiftLeft') || keys.has('ShiftRight'));
        const nextY = Math.max(MIN_Y + 1, Math.min(MAX_Y + 16, feet.y + vertical * 9 * delta));
        if (!collides(feet.x, nextY, feet.z)) feet.y = nextY;
        else if (vertical < 0 && collides(feet.x, feet.y - .05, feet.z)) {
          flying = false;
          grounded = true;
          velocityY = 0;
        }
      } else if (isSwimmable(world.getBlock(Math.floor(feet.x), Math.floor(feet.y + .8), Math.floor(feet.z)))) {
        fallStartY = null;
        const swim = Number(keys.has('Space')) - Number(keys.has('ShiftLeft') || keys.has('ShiftRight'));
        const inLava = world.getBlock(Math.floor(feet.x), Math.floor(feet.y + .8), Math.floor(feet.z)) === 'lava';
        const bubbleColumn = world.isBubbleColumn?.(feet.x, feet.y + .8, feet.z);
        velocityY = bubbleColumn ? Math.min(4.5, Math.max(velocityY, 1.5) + 9 * delta) : swim ? swim * (inLava ? 2 : 3.3) : Math.max(inLava ? -.45 : -.65, velocityY - 5 * delta);
        const nextY = feet.y + velocityY * delta;
        if (!collides(feet.x, nextY, feet.z)) feet.y = nextY;
        else velocityY = 0;
        grounded = false;
      } else if (isClimbableBlock(world.getBlock(Math.floor(feet.x), Math.floor(feet.y + .75), Math.floor(feet.z)))) {
        fallStartY = null;
        const climb = Number(keys.has('KeyW') || keys.has('ArrowUp') || keys.has('Space')) - Number(keys.has('KeyS') || keys.has('ArrowDown') || keys.has('ShiftLeft') || keys.has('ShiftRight'));
        const nextY = feet.y + (climb ? climb * 3 : -.8) * delta;
        if (!collides(feet.x, nextY, feet.z)) feet.y = nextY;
        velocityY = 0;
        grounded = false;
      } else if (inCobweb()) {
        fallStartY = null;
        grounded = false;
        velocityY = Math.max(-1.2, Math.min(1.2, velocityY - GRAVITY * delta * .2));
        const nextY = feet.y + velocityY * delta;
        if (!collides(feet.x, nextY, feet.z)) feet.y = nextY;
        else { velocityY = 0; grounded = true; }
      } else if (grounded && collides(feet.x, feet.y - .05, feet.z)) {
        velocityY = 0;
        fallStartY = null;
      } else {
        grounded = false;
        if (velocityY >= 0 || fallStartY === null || touchingHoneyWall()) fallStartY = feet.y;
        if (touchingHoneyWall() && velocityY < 0) {
          velocityY = velocityY < -2 ? Math.min(-2, velocityY + 16 * delta) : Math.max(-2, velocityY - 6 * delta);
        } else velocityY -= GRAVITY * delta;
        const dy = velocityY * delta;
        const steps = Math.max(1, Math.ceil(Math.abs(dy) / .12));
        for (let i = 0; i < steps; i++) {
          const nextY = feet.y + dy / steps;
          if (!collides(feet.x, nextY, feet.z)) feet.y = nextY;
          else {
            if (velocityY < 0) {
              feet.y = Math.ceil(nextY);
              grounded = true;
              const below = world.getBlock(Math.floor(feet.x), Math.floor(feet.y - .05), Math.floor(feet.z));
              if (!['honey_block', 'slime_block'].includes(below) && !isSwimmable(below)) landingDamage = Math.max(0, Math.ceil((fallStartY ?? feet.y) - feet.y - 3));
              if (below === 'slime_block' && -velocityY > 2) {
                velocityY = Math.min(24, -velocityY * .95);
                grounded = false;
              } else velocityY = 0;
              fallStartY = null;
            } else velocityY = 0;
            break;
          }
        }
      }
      if (feet.y < MIN_Y - 5) { feet = safeRespawn(); crouching = false; velocityY = 0; }
      eyeHeight += ((crouching ? CROUCH_EYE : EYE) - eyeHeight) * Math.min(1, delta * 12);
      camera.position.set(feet.x, feet.y + eyeHeight, feet.z);
    },
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      controls.removeEventListener('unlock', onBlur);
      controls.dispose();
    },
  };
}

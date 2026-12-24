import * as THREE from 'three';
import { isPassableBlock, MIN_Y } from './world.js';

const metal = new THREE.MeshLambertMaterial({ color: '#a5aeac' });
const darkMetal = new THREE.MeshLambertMaterial({ color: '#4a5556' });
const wheelMaterial = new THREE.MeshLambertMaterial({ color: '#323b3d' });
const steps = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const railPorts = (type, facing) => type === 'rail_curve' ? [facing & 3, (facing + 1) & 3]
  : type === 'rail' ? [(facing + 2) & 3, facing & 3] : null;

function createSingleMinecart(scene, world, saved = null, isOccupied = () => false) {
  const group = new THREE.Group();
  const box = (w, h, d, x, y, z, material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
  };
  box(.86, .12, .86, 0, .27, 0, darkMetal);
  box(.86, .34, .1, 0, .49, -.38, metal);
  box(.86, .34, .1, 0, .49, .38, metal);
  box(.1, .34, .68, -.38, .49, 0, metal);
  box(.1, .34, .68, .38, .49, 0, metal);
  for (const x of [-.32, .32]) for (const z of [-.3, .3]) box(.13, .16, .16, x, .12, z, wheelMaterial);
  scene.add(group);

  const savedCoordinatesValid = saved && Number.isInteger(saved.x) && Number.isInteger(saved.y) && Number.isInteger(saved.z);
  const savedPorts = savedCoordinatesValid && railPorts(world.getBlock(saved.x, saved.y, saved.z), world.getFacing(saved.x, saved.y, saved.z));
  const savedFallen = savedCoordinatesValid && ['falling', 'ground'].includes(saved.mode) && Number.isFinite(saved.fallY);
  let cart = savedCoordinatesValid && savedPorts
    ? { x: saved.x, y: saved.y, z: saved.z, facing: world.getFacing(saved.x, saved.y, saved.z),
      from: savedPorts.includes(saved.from) && savedPorts.includes(saved.to) && saved.from !== saved.to ? saved.from : savedPorts[0],
      to: savedPorts.includes(saved.from) && savedPorts.includes(saved.to) && saved.from !== saved.to ? saved.to : savedPorts[1],
      progress: Math.max(-.45, Math.min(.45, Number(saved.progress) || 0)), speed: Math.max(-6, Math.min(6, Number(saved.speed) || 0)),
      mode: 'rail', heightFrom: Number(saved.heightFrom) || 0 }
    : savedFallen ? { x: saved.x, y: saved.y, z: saved.z, facing: saved.facing & 3,
      from: 0, to: saved.facing & 3, progress: 0, speed: 0, mode: saved.mode,
      fallY: Math.max(MIN_Y + 1, Math.min(65, saved.fallY)), verticalSpeed: Number(saved.verticalSpeed) || 0,
      fallX: Number.isFinite(saved.fallX) ? saved.fallX : saved.x + .5,
      fallZ: Number.isFinite(saved.fallZ) ? saved.fallZ : saved.z + .5, heightFrom: 0 } : null;

  function refresh() {
    group.visible = Boolean(cart);
    if (!cart) return;
    if (cart.mode !== 'rail') {
      group.position.set(cart.fallX, cart.fallY + .1, cart.fallZ);
      group.rotation.y = cart.facing % 2 ? Math.PI / 2 : 0;
      return;
    }
    const type = world.getBlock(cart.x, cart.y, cart.z);
    const t = cart.progress + .5;
    const from = steps[cart.from], to = steps[cart.to];
    const fromWeight = type === 'rail_curve' ? Math.max(0, .5 - t) : (1 - t) * .5;
    const toWeight = type === 'rail_curve' ? Math.max(0, t - .5) : t * .5;
    group.position.set(cart.x + .5 + from[0] * fromWeight + to[0] * toWeight, cart.y + .1 + (cart.heightFrom || 0) * (1 - t),
      cart.z + .5 + from[1] * fromWeight + to[1] * toWeight);
    const alongX = (type === 'rail_curve' && cart.progress < 0 ? cart.from : cart.to) % 2 === 1;
    group.rotation.y = alongX ? Math.PI / 2 : 0;
  }
  refresh();

  return {
    get exists() { return Boolean(cart); },
    get position() { return cart ? { x: group.position.x, y: group.position.y + .2, z: group.position.z } : null; },
    get railY() { return cart ? Math.floor(group.position.y) : null; },
    serialize() { return cart ? { ...cart } : null; },
    place(x, y, z) {
      const facing = world.getFacing(x, y, z);
      const ports = railPorts(world.getBlock(x, y, z), facing);
      if (cart || !ports) return false;
      cart = { x, y, z, facing, from: ports[0], to: ports[1], progress: 0, speed: 0, mode: 'rail', heightFrom: 0 };
      refresh();
      return true;
    },
    remove() { if (!cart) return false; cart = null; refresh(); return true; },
    dispose() {
      scene.remove(group);
      group.traverse((object) => object.geometry?.dispose());
    },
    raycast(camera, raycaster, distance = 4) {
      if (!cart) return null;
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      raycaster.far = distance;
      return raycaster.intersectObject(group, true)[0] || null;
    },
    update(delta, throttle = 0) {
      if (!cart) return false;
      const oldX = group.position.x, oldY = group.position.y, oldZ = group.position.z;
      if (cart.mode === 'ground') {
        if (world.isBubbleColumn?.(cart.x, Math.floor(cart.fallY), cart.z)) {
          cart.mode = 'falling';
          cart.verticalSpeed = 2;
          refresh();
          return true;
        }
        const [dx, dz] = steps[cart.facing];
        const drift = Math.min(.5, 2 * delta);
        cart.fallX += dx * Math.min(drift, Math.abs(cart.x + .5 - cart.fallX));
        cart.fallZ += dz * Math.min(drift, Math.abs(cart.z + .5 - cart.fallZ));
        const ports = railPorts(world.getBlock(cart.x, Math.round(cart.fallY), cart.z), world.getFacing(cart.x, Math.round(cart.fallY), cart.z));
        if (ports) {
          cart.y = Math.round(cart.fallY);
          cart.facing = world.getFacing(cart.x, cart.y, cart.z);
          [cart.from, cart.to] = ports;
          cart.mode = 'rail';
        }
        refresh();
        return oldX !== group.position.x || oldY !== group.position.y || oldZ !== group.position.z;
      }
      if (cart.mode === 'falling') {
        const [dx, dz] = steps[cart.facing];
        const drift = Math.min(.5, 2 * delta);
        cart.fallX += dx * Math.min(drift, Math.abs(cart.x + .5 - cart.fallX));
        cart.fallZ += dz * Math.min(drift, Math.abs(cart.z + .5 - cart.fallZ));
        const waterType = world.getBlock(cart.x, Math.floor(cart.fallY + .15), cart.z);
        const inWater = ['water', 'seagrass', 'kelp', 'coral'].includes(waterType);
        const bubble = inWater && ['water', 'seagrass', 'kelp', 'coral'].includes(world.getBlock(cart.x, Math.floor(cart.fallY + .15) + 1, cart.z))
          && world.isBubbleColumn?.(cart.x, Math.floor(cart.fallY + .15), cart.z);
        cart.verticalSpeed = bubble ? Math.min(4.5, cart.verticalSpeed + 65 * delta)
          : inWater ? cart.verticalSpeed < -2 ? Math.min(-2, cart.verticalSpeed + 25 * delta)
            : Math.max(-2, cart.verticalSpeed - 5 * delta)
            : Math.max(-18, cart.verticalSpeed - 20 * delta);
        const nextY = Math.max(MIN_Y + 1, cart.fallY + cart.verticalSpeed * delta);
        let landed = false;
        for (let by = Math.floor(cart.fallY); by >= Math.floor(nextY) - 1 && by >= MIN_Y; by--) {
          const type = world.getBlock(cart.x, by, cart.z);
          const ports = railPorts(type, world.getFacing(cart.x, by, cart.z));
          if (ports && nextY <= by) {
            cart.y = by; cart.fallY = by; cart.facing = world.getFacing(cart.x, by, cart.z);
            [cart.from, cart.to] = ports;
            cart.mode = 'rail'; cart.progress = 0; cart.verticalSpeed = 0; cart.heightFrom = 0;
            landed = true;
            break;
          }
          if (type && !isPassableBlock(type) && nextY <= by + 1) {
            cart.fallY = by + 1; cart.verticalSpeed = 0; cart.mode = 'ground';
            landed = true;
            break;
          }
        }
        if (!landed) cart.fallY = nextY;
        if (cart.fallY <= MIN_Y + 1) { cart.fallY = MIN_Y + 1; cart.verticalSpeed = 0; cart.mode = 'ground'; }
        refresh();
        return oldY !== group.position.y || oldX !== group.position.x || oldZ !== group.position.z;
      }
      const currentPorts = railPorts(world.getBlock(cart.x, cart.y, cart.z), world.getFacing(cart.x, cart.y, cart.z));
      if (!currentPorts) { cart = null; refresh(); return false; }
      if (!currentPorts.includes(cart.from) || !currentPorts.includes(cart.to)) {
        [cart.from, cart.to] = currentPorts;
        cart.progress = 0;
        cart.speed = 0;
      }
      cart.speed = Math.max(-6, Math.min(6, cart.speed + throttle * 7 * delta));
      cart.speed *= Math.exp(-1.15 * delta);
      if (Math.abs(cart.speed) < .015) cart.speed = 0;
      cart.progress += cart.speed * delta;
      while (Math.abs(cart.progress) >= .5) {
        const step = Math.sign(cart.progress);
        const exitPort = step > 0 ? cart.to : cart.from;
        const [dx, dz] = steps[exitPort];
        const nx = cart.x + dx, nz = cart.z + dz;
        const entryPort = (exitPort + 2) & 3;
        let nextY = cart.y;
        let nextFacing = world.getFacing(nx, nextY, nz);
        let ports = railPorts(world.getBlock(nx, nextY, nz), nextFacing);
        if (ports && !ports.includes(entryPort)) { cart.progress = step * .45; cart.speed = 0; break; }
        if (!ports) for (const offset of [-1, -2, 1]) {
          const candidateY = cart.y + offset;
          if (candidateY <= MIN_Y) continue;
          const candidate = railPorts(world.getBlock(nx, candidateY, nz), world.getFacing(nx, candidateY, nz));
          if (!candidate?.includes(entryPort)) continue;
          if (offset < 0 && Array.from({ length: -offset }, (_, index) => cart.y - index)
            .some((checkY) => !isPassableBlock(world.getBlock(nx, checkY, nz)))) continue;
          nextY = candidateY;
          nextFacing = world.getFacing(nx, nextY, nz);
          ports = candidate;
          break;
        }
        if (isOccupied(nx, nextY, nz)) { cart.progress = step * .05; cart.speed = 0; break; }
        if (!ports) {
          if (world.getBlock(nx, cart.y, nz) && !isPassableBlock(world.getBlock(nx, cart.y, nz))) {
            cart.progress = step * .45; cart.speed = 0; break;
          }
          cart.x = nx; cart.z = nz; cart.facing = exitPort;
          cart.fallY = cart.y; cart.verticalSpeed = 0; cart.progress = 0; cart.speed = 0;
          cart.fallX = nx + .5 - dx * .5; cart.fallZ = nz + .5 - dz * .5;
          cart.mode = 'falling'; cart.heightFrom = 0;
          break;
        }
        const otherPort = ports.find((port) => port !== entryPort);
        cart.heightFrom = cart.y - nextY;
        cart.y = nextY;
        cart.x = nx; cart.z = nz; cart.facing = nextFacing;
        cart.from = step > 0 ? entryPort : otherPort;
        cart.to = step > 0 ? otherPort : entryPort;
        cart.progress -= step;
      }
      refresh();
      return oldX !== group.position.x || oldY !== group.position.y || oldZ !== group.position.z;
    },
  };
}

export function createMinecart(scene, world, saved = null) {
  const carts = new Map();
  let nextId = 1;
  let selectedId = null;
  let mountedId = null;
  const occupied = (x, y, z, exceptId = null) => [...carts].some(([id, single]) => {
    if (id === exceptId) return false;
    const state = single.serialize();
    return state && state.x === x && state.y === y && state.z === z && state.mode === 'rail';
  });
  const savedCarts = Array.isArray(saved?.carts) ? saved.carts : Array.isArray(saved) ? saved : saved ? [saved] : [];
  for (const entry of savedCarts) {
    if (!entry || !Number.isInteger(entry.x) || !Number.isInteger(entry.y) || !Number.isInteger(entry.z)) continue;
    const id = Number.isInteger(entry.id) && entry.id > 0 && !carts.has(entry.id) ? entry.id : nextId;
    nextId = Math.max(nextId, id + 1);
    if (occupied(entry.x, entry.y, entry.z)) continue;
    const single = createSingleMinecart(scene, world, entry, (x, y, z) => occupied(x, y, z, id));
    if (single.exists) carts.set(id, single);
    else single.dispose();
  }
  selectedId = carts.has(saved?.selectedId) ? saved.selectedId : carts.keys().next().value ?? null;
  const selected = () => carts.get(mountedId ?? selectedId) || carts.values().next().value || null;
  return {
    get exists() { return carts.size > 0; },
    get count() { return carts.size; },
    get mountedId() { return mountedId; },
    get position() { return selected()?.position || null; },
    get positions() { return [...carts].map(([id, single]) => ({ id: `minecart-${id}`, ...single.position })); },
    get railY() { return selected()?.railY ?? null; },
    serialize() {
      if (!carts.size) return null;
      const entries = [...carts].map(([id, single]) => ({ id, ...single.serialize() }));
      return entries.length === 1 ? entries[0] : { carts: entries, selectedId };
    },
    getCart(id) { return carts.get(id)?.serialize() || null; },
    cartAt(x, y, z) {
      for (const [id, single] of carts) {
        const state = single.serialize();
        if (state?.mode === 'rail' && state.x === x && state.y === y && state.z === z) return id;
      }
      return null;
    },
    select(id) { if (!carts.has(id)) return false; selectedId = id; return true; },
    mount(id) { if (!carts.has(id)) return false; selectedId = mountedId = id; return true; },
    unmount() { mountedId = null; },
    place(x, y, z) {
      if (occupied(x, y, z) || !railPorts(world.getBlock(x, y, z), world.getFacing(x, y, z))) return false;
      const id = nextId++;
      const single = createSingleMinecart(scene, world, null, (tx, ty, tz) => occupied(tx, ty, tz, id));
      if (!single.place(x, y, z)) { single.dispose(); return false; }
      carts.set(id, single);
      if (mountedId === null) selectedId = id;
      return true;
    },
    remove(id = mountedId ?? selectedId) {
      const single = carts.get(id);
      if (!single) return false;
      single.remove();
      single.dispose();
      carts.delete(id);
      if (mountedId === id) mountedId = null;
      if (selectedId === id) selectedId = carts.keys().next().value ?? null;
      return true;
    },
    raycast(camera, raycaster, distance = 4) {
      let closest = null;
      for (const [id, single] of carts) {
        const hit = single.raycast(camera, raycaster, distance);
        if (hit && (!closest || hit.distance < closest.distance)) closest = { ...hit, cartId: id };
      }
      return closest;
    },
    update(delta, throttle = 0) {
      let selectedMoved = false;
      for (const [id, single] of carts) {
        const moved = single.update(delta, id === (mountedId ?? selectedId) ? throttle : 0);
        if (!single.exists) {
          single.dispose();
          carts.delete(id);
          if (mountedId === id) mountedId = null;
          if (selectedId === id) selectedId = carts.keys().next().value ?? null;
          continue;
        }
        if (id === (mountedId ?? selectedId)) selectedMoved = moved;
      }
      return selectedMoved;
    },
  };
}

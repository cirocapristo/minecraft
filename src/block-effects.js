import * as THREE from 'three';

const MAX_FRAGMENTS = 120;
const geometry = new THREE.BoxGeometry(1, 1, 1);
const material = new THREE.MeshLambertMaterial({ color: '#ffffff' });
const transform = new THREE.Object3D();

export function createBlockEffects(scene, world) {
  const fragments = new THREE.InstancedMesh(geometry, material, MAX_FRAGMENTS);
  fragments.frustumCulled = false;
  fragments.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(fragments);
  const active = Array(MAX_FRAGMENTS).fill(null);
  let cursor = 0;

  function hide(index) {
    transform.position.set(0, -100, 0);
    transform.scale.setScalar(0);
    transform.updateMatrix();
    fragments.setMatrixAt(index, transform.matrix);
  }
  for (let index = 0; index < MAX_FRAGMENTS; index++) hide(index);
  fragments.instanceMatrix.needsUpdate = true;

  function burst(x, y, z, color, placing = false) {
    const base = new THREE.Color(color);
    const amount = placing ? 7 : 16;
    for (let index = 0; index < amount; index++) {
      const slot = cursor++ % MAX_FRAGMENTS;
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * .42;
      const size = (placing ? .055 : .07) + Math.random() * .08;
      const speed = placing ? .7 : 1.5;
      active[slot] = {
        x: x + .5 + Math.cos(angle) * radius,
        y: y + .18 + Math.random() * .7,
        z: z + .5 + Math.sin(angle) * radius,
        vx: Math.cos(angle) * (speed + Math.random() * 1.1),
        vy: 1.1 + Math.random() * (placing ? .7 : 2.4),
        vz: Math.sin(angle) * (speed + Math.random() * 1.1),
        angle: Math.random() * Math.PI,
        spin: (Math.random() - .5) * 12,
        size,
        age: 0,
        life: .5 + Math.random() * .45,
        bounced: false,
      };
      fragments.setColorAt(slot, base.clone().multiplyScalar(.72 + Math.random() * .45));
    }
    if (fragments.instanceColor) fragments.instanceColor.needsUpdate = true;
  }

  function update(delta) {
    const dt = Math.min(Math.max(delta, 0), .05);
    for (let index = 0; index < MAX_FRAGMENTS; index++) {
      const chip = active[index];
      if (!chip) continue;
      chip.age += dt;
      if (chip.age >= chip.life) { active[index] = null; hide(index); continue; }
      chip.vy -= 12 * dt;
      chip.x += chip.vx * dt;
      chip.y += chip.vy * dt;
      chip.z += chip.vz * dt;
      chip.angle += chip.spin * dt;
      const ground = world.getSurfaceHeight(Math.floor(chip.x), Math.floor(chip.z));
      const blockY = Math.floor(chip.y);
      const block = chip.vy < 0 && world.getBlock?.(Math.floor(chip.x), blockY, Math.floor(chip.z));
      const landing = block ? blockY + 1.06 : ground + .06;
      if ((block || chip.y < ground + .06) && !chip.bounced) {
        chip.y = landing;
        chip.vy = Math.abs(chip.vy) * .25;
        chip.vx *= .45;
        chip.vz *= .45;
        chip.bounced = true;
      }
      transform.position.set(chip.x, chip.y, chip.z);
      transform.rotation.set(chip.angle, chip.angle * .7, chip.angle * .3);
      transform.scale.setScalar(chip.size * Math.min(1, (chip.life - chip.age) / .18));
      transform.updateMatrix();
      fragments.setMatrixAt(index, transform.matrix);
    }
    fragments.instanceMatrix.needsUpdate = true;
  }

  function dispose() { scene.remove(fragments); fragments.dispose(); }
  return { burst, update, dispose, get count() { return active.filter(Boolean).length; } };
}

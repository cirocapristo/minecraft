import * as THREE from 'three';

const WATER_BLOCKS = new Set(['water', 'seagrass', 'kelp', 'coral']);

export function createWaterBubbles(scene, world) {
  const geometry = new THREE.SphereGeometry(.035, 6, 4);
  const bubbles = Array.from({ length: 24 }, () => {
    const material = new THREE.MeshBasicMaterial({ color: '#c5f3fa', transparent: true, opacity: 0, depthWrite: false });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, age: 0, speed: 0, drift: 0, phase: 0 };
  });
  const direction = new THREE.Vector3();
  let spawnTimer = 0;
  let scanTimer = 0;
  let nearbyColumn = null;

  function update(delta, camera, underwater, active = true) {
    spawnTimer -= delta;
    scanTimer -= delta;
    if (scanTimer <= 0) {
      scanTimer = .15;
      nearbyColumn = null;
      if (active && world.isBubbleColumn) {
        const cx = Math.floor(camera.position.x), cz = Math.floor(camera.position.z), cy = Math.floor(camera.position.y);
        let bestDistance = Infinity;
        for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = -1; dy >= -4; dy--) {
          const x = cx + dx, y = cy + dy, z = cz + dz;
          if (!WATER_BLOCKS.has(world.getBlock(x, y, z)) || !world.isBubbleColumn(x, y, z)) continue;
          const distance = dx * dx + dz * dz + dy * dy * .2;
          if (distance < bestDistance) { nearbyColumn = { x, y, z }; bestDistance = distance; }
        }
      }
    }
    if ((underwater || nearbyColumn && active) && spawnTimer <= 0) {
      spawnTimer = nearbyColumn ? .045 : .12 + Math.random() * .08;
      const bubble = bubbles.find(({ mesh }) => !mesh.visible);
      if (bubble) {
        camera.getWorldDirection(direction);
        bubble.mesh.position.set(
          nearbyColumn ? nearbyColumn.x + .2 + Math.random() * .6 : camera.position.x + direction.x * (1 + Math.random() * .5) + (Math.random() - .5) * .9,
          nearbyColumn ? nearbyColumn.y + .05 + Math.random() * .5 : camera.position.y - .35 - Math.random() * .55,
          nearbyColumn ? nearbyColumn.z + .2 + Math.random() * .6 : camera.position.z + direction.z * (1 + Math.random() * .5) + (Math.random() - .5) * .9,
        );
        bubble.mesh.scale.setScalar(.7 + Math.random() * .9);
        bubble.age = 0;
        bubble.speed = nearbyColumn ? 2.5 + Math.random() : .45 + Math.random() * .45;
        bubble.drift = (Math.random() - .5) * .16;
        bubble.phase = Math.random() * Math.PI * 2;
        bubble.mesh.visible = true;
      }
    }
    for (const bubble of bubbles) {
      if (!bubble.mesh.visible) continue;
      bubble.age += delta;
      bubble.mesh.position.y += bubble.speed * delta;
      bubble.mesh.position.x += (Math.sin(bubble.age * 5 + bubble.phase) * .07 + bubble.drift) * delta;
      if (bubble.age > 2.2 || !WATER_BLOCKS.has(world.getBlock(
        Math.floor(bubble.mesh.position.x), Math.floor(bubble.mesh.position.y), Math.floor(bubble.mesh.position.z),
      ))) {
        bubble.mesh.visible = false;
        continue;
      }
      bubble.mesh.material.opacity = (bubble.speed > 2 ? .55 : .28) * Math.min(1, bubble.age * 5, (2.2 - bubble.age) * 3);
    }
  }

  return { update };
}

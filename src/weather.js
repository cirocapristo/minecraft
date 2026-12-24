import * as THREE from 'three';

const RAIN_COUNT = 280;
const RADIUS = 16;
const RAIN_COLOR = new THREE.Color('#a7bfd0');
const STORM_SKY = new THREE.Color('#52657a');
const STORM_FOG = new THREE.Color('#677985');

function random(seed) {
  const value = Math.sin(seed * 127.1 + 78.233) * 43758.5453;
  return value - Math.floor(value);
}

export function weatherIntensity(time) {
  const phase = ((time % 160) + 160) % 160;
  if (phase < 20 || phase > 85) return 0;
  return Math.min(1, (phase - 20) / 9, (85 - phase) / 9);
}

export function createWeather(scene, world) {
  const positions = new Float32Array(RAIN_COUNT * 6);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  const rain = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: RAIN_COLOR, transparent: true, opacity: .63, depthWrite: false, fog: false }));
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);

  const drops = Array.from({ length: RAIN_COUNT }, (_, index) => ({ x: 0, y: -100, z: 0, seed: index * 17 + 1, speed: 12 + random(index + 4) * 7 }));
  const splashPositions = new Float32Array(24 * 3);
  const splashAges = new Float32Array(24).fill(1);
  for (let index = 0; index < 24; index++) splashPositions[index * 3 + 1] = -100;
  const splashGeometry = new THREE.BufferGeometry();
  splashGeometry.setAttribute('position', new THREE.BufferAttribute(splashPositions, 3).setUsage(THREE.DynamicDrawUsage));
  const splashes = new THREE.Points(splashGeometry, new THREE.PointsMaterial({ color: '#b8d2dc', size: .13, transparent: true, opacity: .65, depthWrite: false, sizeAttenuation: true }));
  splashes.frustumCulled = false;
  splashes.visible = false;
  scene.add(splashes);
  let splashIndex = 0;

  function reset(drop, player) {
    drop.seed += 1;
    drop.x = player.x + (random(drop.seed) * 2 - 1) * RADIUS;
    drop.z = player.z + (random(drop.seed + 39) * 2 - 1) * RADIUS;
    drop.y = player.y + 5 + random(drop.seed + 71) * 8;
  }

  function update(delta, time, player) {
    const intensity = weatherIntensity(time);
    rain.visible = intensity > .01;
    splashes.visible = rain.visible;
    if (rain.visible) {
      for (let index = 0; index < 24; index++) {
        splashAges[index] += delta;
        if (splashAges[index] > .24) splashPositions[index * 3 + 1] = -100;
      }
      const count = Math.floor(RAIN_COUNT * intensity);
      geometry.setDrawRange(0, count * 2);
      for (let index = 0; index < count; index++) {
        const drop = drops[index];
        if (drop.y < player.y - 7 || Math.abs(drop.x - player.x) > RADIUS + 2 || Math.abs(drop.z - player.z) > RADIUS + 2) reset(drop, player);
        drop.y -= drop.speed * delta;
        drop.x -= 2.1 * delta;
        const bx = Math.floor(drop.x), by = Math.floor(drop.y), bz = Math.floor(drop.z);
        const block = world.getBlock(bx, by, bz);
        const ground = world.getSurfaceHeight(bx, bz);
        if (block || drop.y < ground) {
          if (Math.abs(drop.x - player.x) < 8 && Math.abs(drop.z - player.z) < 8) {
            const slot = splashIndex++ % 24;
            const at = slot * 3;
            splashAges[slot] = 0;
            splashPositions[at] = drop.x;
            splashPositions[at + 1] = block ? by + 1.03 : ground + .03;
            splashPositions[at + 2] = drop.z;
          }
          reset(drop, player);
        }
        const at = index * 6;
        positions[at] = drop.x;
        positions[at + 1] = drop.y;
        positions[at + 2] = drop.z;
        positions[at + 3] = drop.x + .09;
        positions[at + 4] = drop.y + .56;
        positions[at + 5] = drop.z + .04;
      }
      geometry.attributes.position.needsUpdate = true;
      splashGeometry.attributes.position.needsUpdate = true;
      scene.background.lerp(STORM_SKY, intensity * .35);
      scene.fog.color.lerp(STORM_FOG, intensity * .42);
    }
    const phase = ((time % 160) + 160) % 160;
    const flash = intensity * Math.max(0, 1 - Math.abs(phase - 54) / .13) * .32;
    return { intensity, flash, label: intensity > .15 ? 'LLUVIA' : 'DESPEJADO' };
  }

  function dispose() {
    scene.remove(rain, splashes);
    geometry.dispose(); rain.material.dispose();
    splashGeometry.dispose(); splashes.material.dispose();
  }

  return { update, dispose, get rain() { return rain; }, get splashes() { return splashes; } };
}

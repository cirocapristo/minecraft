import * as THREE from 'three';

const shaftGeometry = new THREE.BoxGeometry(.045, .045, .58);
const pointGeometry = new THREE.BoxGeometry(.11, .11, .13);
const featherGeometry = new THREE.BoxGeometry(.18, .04, .13);
const sparkGeometry = new THREE.BoxGeometry(.07, .07, .07);
const shaftMaterial = new THREE.MeshLambertMaterial({ color: '#8a6040' });
const pointMaterial = new THREE.MeshLambertMaterial({ color: '#aeb5b5' });
const featherMaterial = new THREE.MeshLambertMaterial({ color: '#eee9d9' });
const forward = new THREE.Vector3(0, 0, 1);
const sparkMaterials = new Map();

export function bowPower(seconds) {
  return Math.min(1, .3 + Math.max(0, seconds) * .7 / .9);
}

export function consumeArrow(inventory, creative = false) {
  if (creative) return true;
  if (!(inventory.arrow > 0)) return false;
  inventory.arrow--;
  return true;
}

function arrowModel(direction) {
  const arrow = new THREE.Group();
  const shaft = new THREE.Mesh(shaftGeometry, shaftMaterial);
  const point = new THREE.Mesh(pointGeometry, pointMaterial);
  const feathers = new THREE.Mesh(featherGeometry, featherMaterial);
  point.position.z = .34;
  feathers.position.z = -.3;
  arrow.add(shaft, point, feathers);
  arrow.quaternion.setFromUnitVectors(forward, direction);
  return arrow;
}

export function createArrows(scene, world, mobs) {
  const flying = [];
  const sparks = [];

  function impact(point, color = '#d9b66e') {
    if (!sparkMaterials.has(color)) sparkMaterials.set(color, new THREE.MeshBasicMaterial({ color }));
    for (let i = 0; i < 7; i++) {
      const spark = new THREE.Mesh(sparkGeometry, sparkMaterials.get(color));
      spark.position.copy(point);
      scene.add(spark);
      const angle = i * Math.PI * 2 / 7;
      sparks.push({ mesh: spark, velocity: new THREE.Vector3(Math.cos(angle) * 1.3, 1.3 + i % 3 * .4, Math.sin(angle) * 1.3), age: 0 });
    }
  }

  function shoot(camera, raycaster, damage, onHit = () => {}, power = 1) {
    camera.updateMatrixWorld();
    const direction = camera.getWorldDirection(new THREE.Vector3()).normalize();
    const range = 12 + 20 * power;
    const mobHit = mobs.raycast(camera, raycaster, range);
    const blockHit = world.raycast(camera, raycaster, range);
    const target = mobHit && (!blockHit || mobHit.distance < blockHit.distance) ? mobHit : null;
    const start = camera.position.clone().addScaledVector(direction, .5);
    start.y -= .12;
    const end = target?.point || blockHit?.point || camera.position.clone().addScaledVector(direction, range);
    const arrow = arrowModel(direction);
    arrow.scale.setScalar(.8 + power * .2);
    arrow.position.copy(start);
    scene.add(arrow);
    flying.push({ arrow, start, end, distance: Math.max(.01, start.distanceTo(end)), traveled: 0, speed: 20 + 15 * power, mob: target?.mob, damage, onHit });
  }

  function shootFrom(position, direction, damage, onHit = () => {}) {
    const camera = new THREE.PerspectiveCamera(70, 1, .05, 40);
    camera.position.copy(position);
    camera.lookAt(position.clone().add(direction));
    shoot(camera, new THREE.Raycaster(), damage, onHit, 1);
  }

  function update(delta) {
    for (let i = sparks.length - 1; i >= 0; i--) {
      const spark = sparks[i];
      spark.age += delta;
      spark.mesh.position.addScaledVector(spark.velocity, delta);
      spark.velocity.y -= 7 * delta;
      spark.mesh.scale.setScalar(Math.max(.05, 1 - spark.age / .35));
      if (spark.age < .35) continue;
      scene.remove(spark.mesh);
      sparks.splice(i, 1);
    }
    for (let i = flying.length - 1; i >= 0; i--) {
      const shot = flying[i];
      shot.traveled += Math.max(0, delta) * shot.speed;
      const progress = Math.min(1, shot.traveled / shot.distance);
      const before = shot.arrow.position.clone();
      shot.arrow.position.copy(shot.start).lerp(shot.end, progress);
      shot.arrow.position.y -= Math.sin(progress * Math.PI) * Math.min(.4, shot.distance * .015);
      const movement = shot.arrow.position.clone().sub(before);
      if (movement.lengthSq() > .0001) shot.arrow.quaternion.setFromUnitVectors(forward, movement.normalize());
      if (progress < 1) continue;
      scene.remove(shot.arrow);
      if (shot.mob && mobs.has(shot.mob)) shot.onHit(shot.mob, shot.damage);
      else impact(shot.end);
      flying.splice(i, 1);
    }
  }

  return { shoot, shootFrom, impact, update, get count() { return flying.length; }, get impactCount() { return sparks.length; } };
}

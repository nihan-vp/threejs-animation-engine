/**
 * outdoor_trees_demo.js — 5-Second Outdoor Park Shorts Showcase
 *
 * Showcases real-leaves procedural 3D trees (`TreeBuilder.js`) with deterministic
 * wind flutter, drifting sakura petals, tumbling autumn maple leaves, and fallen
 * petal/leaf ground scatter along a sunlit cobblestone park path.
 */

import * as THREE from 'three';
import { createToonMaterial } from '../core/ToonStyle.js';
import { createTexture } from '../core/TextureFactory.js';
import { createRealTree, createFallingLeaves } from '../world/TreeBuilder.js';

export const episodeMeta = {
  id: 'outdoor_trees_demo',
  title: 'Real-Leaves Park Breeze',
  duration: 5.0,
  fps: 24,
  width: 720,
  height: 1280,
};

export function createEpisode(engine) {
  const { scene, camera } = engine;

  // Bright golden-afternoon comic sky
  scene.background = new THREE.Color('#8FD3FF');
  scene.fog = new THREE.Fog('#BFE6FF', 14, 34);

  // Warm key sunlight + cool sky fill
  const sun = new THREE.DirectionalLight('#FFF5D6', 2.1);
  sun.position.set(7, 13, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 35;
  const s = 10;
  sun.shadow.camera.left = -s;
  sun.shadow.camera.right = s;
  sun.shadow.camera.top = s;
  sun.shadow.camera.bottom = -s;
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  const hemi = new THREE.HemisphereLight('#D9F2FF', '#5A8C47', 1.15);
  scene.add(hemi);

  // 1. Lush Meadow Ground (`grass` comic texture)
  const grassTex = createTexture('grass', { repeatX: 12, repeatY: 12, flowers: true });
  const groundMat = createToonMaterial('#ffffff', { map: grassTex });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), groundMat);
  ground.rotation.x = -Math.PI * 0.5;
  ground.receiveShadow = true;
  scene.add(ground);

  // 2. Cobblestone Park Walkway
  const cobbleTex = createTexture('cobblestone', { repeatX: 2, repeatY: 12 });
  const pathMat = createToonMaterial('#ffffff', { map: cobbleTex });
  const walkway = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.04, 24), pathMat);
  walkway.position.set(0, 0.01, -4);
  walkway.receiveShadow = true;
  scene.add(walkway);

  // Stone curb edgers along both sides of the path
  const curbMat = createToonMaterial('#D2CFC8');
  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 24), curbMat);
    curb.position.set(side * 1.1, 0.045, -4);
    curb.castShadow = true;
    curb.receiveShadow = true;
    scene.add(curb);
  }

  // 3. Classic Wooden Park Bench beside the Sakura tree
  const bench = new THREE.Group();
  const woodTex = createTexture('woodGrain', { repeatX: 2, repeatY: 1 });
  const benchWoodMat = createToonMaterial('#B67643', { map: woodTex });
  const ironMat = createToonMaterial('#2D343E');

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.48), benchWoodMat);
  seat.position.set(0, 0.46, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  bench.add(seat);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.36, 0.07), benchWoodMat);
  backrest.position.set(0, 0.78, -0.22);
  backrest.rotation.x = -0.14;
  backrest.castShadow = true;
  bench.add(backrest);

  for (const lx of [-0.58, 0.58]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.46), ironMat);
    leg.position.set(lx, 0.23, 0);
    leg.castShadow = true;
    bench.add(leg);
  }
  bench.position.set(-1.75, 0, 0.35);
  bench.rotation.y = Math.PI * 0.48;
  scene.add(bench);

  // 4. Hero Real-Leaves Trees with Falling Petals & Autumn Leaves
  const updatables = [];

  const sakura = createRealTree({
    preset: 'sakura',
    position: [-3.15, 0, -2.1],
    scale: 1.08,
    seed: 108,
    fallingLeaves: {
      count: 115,
      groundCount: 75,
      windX: 0.82,
      windZ: 0.38,
      fallSpeed: 0.55,
      spawnRadius: 2.3,
    },
  });
  scene.add(sakura);
  updatables.push(sakura);

  const autumn = createRealTree({
    preset: 'autumn',
    position: [3.20, 0, -4.2],
    scale: 1.12,
    seed: 204,
    fallingLeaves: {
      count: 105,
      groundCount: 68,
      windX: -0.68,
      windZ: 0.42,
      fallSpeed: 0.62,
      spawnRadius: 2.2,
    },
  });
  scene.add(autumn);
  updatables.push(autumn);

  const oakLeft = createRealTree({
    preset: 'oak',
    position: [-3.8, 0, -8.2],
    scale: 1.25,
    seed: 311,
  });
  scene.add(oakLeft);
  updatables.push(oakLeft);

  const pineRight = createRealTree({
    preset: 'pine',
    position: [3.8, 0, -9.4],
    scale: 1.28,
    seed: 419,
  });
  scene.add(pineRight);
  updatables.push(pineRight);

  const oakBack = createRealTree({
    preset: 'oak',
    position: [0.0, 0, -13.2],
    scale: 1.35,
    seed: 523,
  });
  scene.add(oakBack);
  updatables.push(oakBack);

  // Extra foreground breeze petals drifting right across the camera lens!
  const heroPetals = createFallingLeaves({
    preset: 'sakura',
    position: [-1.1, 0, 1.4],
    count: 45,
    groundCount: 25,
    leafSize: 0.14,
    spawnRadius: 1.6,
    spawnYMin: 2.2,
    spawnYMax: 4.1,
    windX: 0.95,
    windZ: 0.45,
    fallSpeed: 0.58,
    seed: 999,
  });
  scene.add(heroPetals);
  updatables.push(heroPetals);

  // Soft stylized comic clouds high in the sky
  const cloudMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const cloudSpots = [
    [-4.5, 9.2, -17],
    [3.8, 10.4, -19],
    [-0.5, 11.2, -21],
  ];
  for (const [cx, cy, cz] of cloudSpots) {
    const cg = new THREE.Group();
    const puffs = [
      [0, 0, 0, 1.35],
      [-1.1, -0.2, 0.1, 0.95],
      [1.15, -0.15, 0.1, 1.0],
      [0.4, 0.45, -0.1, 0.85],
    ];
    for (const [px, py, pz, pr] of puffs) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(pr, 12, 10), cloudMat);
      m.position.set(px, py, pz);
      m.userData.noInk = true;
      cg.add(m);
    }
    cg.position.set(cx, cy, cz);
    scene.add(cg);
  }

  // Smooth Steadicam walk down the sunlit park path
  function update(t) {
    for (const u of updatables) u.update(t);

    const p = THREE.MathUtils.clamp(t / episodeMeta.duration, 0, 1);
    const camZ = THREE.MathUtils.lerp(5.8, 0.4, p);
    const camX = Math.sin(p * Math.PI * 1.1) * 0.32;
    const camY = 1.72 + Math.sin(p * Math.PI * 2) * 0.06;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(camX * 0.2, 2.15 + p * 0.1, camZ - 6.0);
  }

  update(0);

  return {
    update,
    getOverlay(t) {
      if (t < 2.5) return { caption: 'SAKURA PETALS', sub: '' };
      return { caption: 'AUTUMN BREEZE', sub: '' };
    },
    readyPromise: Promise.resolve(),
  };
}

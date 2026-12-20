/**
 * neighborhood_street_demo.js — Full Comic Neighborhood Street Flythrough
 *
 * Combines `HouseBuilder.js` (suburban, cottage, modern, townhouse),
 * `TreeBuilder.js` (real-leaves sakura, autumn, oak, pine + falling petals/leaves),
 * `VehicleBuilder.js` (cruising sedan + parked pickup, van & scooter),
 * `VolumetricFX.js` (rising chimney smoke), and `TextureFactory.js` (asphalt, grass, concrete).
 */

import * as THREE from 'three';
import { createToonMaterial } from '../core/ToonStyle.js';
import { createTexture } from '../core/TextureFactory.js';
import { createComicHouse } from '../world/HouseBuilder.js';
import { createRealTree } from '../world/TreeBuilder.js';
import { createComicVehicle } from '../world/VehicleBuilder.js';
import { createRealSmoke } from '../core/VolumetricFX.js';

export const episodeMeta = {
  id: 'neighborhood_street_demo',
  title: 'Comic Neighborhood Street',
  duration: 5.0,
  fps: 24,
  width: 720,
  height: 1280,
};

export function createEpisode(engine) {
  const { scene, camera } = engine;
  camera.fov = 60;
  camera.updateProjectionMatrix();
  scene.background = new THREE.Color('#92D4FF');
  scene.fog = new THREE.Fog('#C4E8FF', 22, 54);

  const sun = new THREE.DirectionalLight('#FFF5D6', 2.05);
  sun.position.set(10, 16, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = 18;
  sun.shadow.camera.left = -s; sun.shadow.camera.right = s;
  sun.shadow.camera.top = s; sun.shadow.camera.bottom = -s;
  sun.shadow.camera.far = 48;
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  scene.add(new THREE.HemisphereLight('#DCF3FF', '#588B46', 1.15));

  // 1. Grass Neighborhood Ground
  const grassTex = createTexture('grass', { repeatX: 16, repeatY: 20, flowers: true });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(56, 70), createToonMaterial('#ffffff', { map: grassTex }));
  ground.rotation.x = -Math.PI * 0.5;
  ground.position.z = -12;
  ground.receiveShadow = true;
  scene.add(ground);

  // 2. Asphalt Street + Concrete Sidewalks
  const roadTex = createTexture('asphalt', { repeatX: 1, repeatY: 16, markings: 'dashed' });
  const road = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.04, 64), createToonMaterial('#ffffff', { map: roadTex }));
  road.position.set(0, 0.01, -12);
  road.receiveShadow = true;
  scene.add(road);

  const sidewalkTex = createTexture('concrete', { repeatX: 1, repeatY: 20 });
  const sidewalkMat = createToonMaterial('#E2E4E8', { map: sidewalkTex });
  for (const side of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.10, 64), sidewalkMat);
    sw.position.set(side * 3.55, 0.05, -12);
    sw.receiveShadow = true;
    sw.castShadow = true;
    scene.add(sw);
  }

  const updatables = [];

  // 3. Houses lining Left (-X, facing +X) and Right (+X, facing -X)
  const hLeft1 = createComicHouse({ preset: 'suburban', position: [-6.1, 0, -2.5], rotationY: Math.PI * 0.5 });
  const hRight1 = createComicHouse({ preset: 'cottage', position: [6.0, 0, -4.5], rotationY: -Math.PI * 0.5 });
  const hLeft2 = createComicHouse({ preset: 'modern', position: [-6.1, 0, -11.5], rotationY: Math.PI * 0.5 });
  const hRight2 = createComicHouse({ preset: 'townhouse', position: [5.9, 0, -13.0], rotationY: -Math.PI * 0.5 });
  const hLeft3 = createComicHouse({
    preset: 'suburban',
    position: [-6.1, 0, -20.0],
    rotationY: Math.PI * 0.5,
    wallColor: '#B8DCF0',
    roofColor: '#485668',
  });
  const hRight3 = createComicHouse({ preset: 'cottage', position: [6.0, 0, -21.5], rotationY: -Math.PI * 0.5 });
  scene.add(hLeft1, hRight1, hLeft2, hRight2, hLeft3, hRight3);

  // Cozy chimney smoke rising from Suburban & Cottage chimneys!
  hLeft1.updateMatrixWorld(true);
  const subChimWorld = hLeft1.chimneyTop.clone().applyMatrix4(hLeft1.matrixWorld);
  const smoke1 = createRealSmoke({ preset: 'steam', position: subChimWorld, scale: 0.72, count: 16 });
  scene.add(smoke1);
  updatables.push((t) => smoke1.update(t));

  hRight1.updateMatrixWorld(true);
  const cotChimWorld = hRight1.chimneyTop.clone().applyMatrix4(hRight1.matrixWorld);
  const smoke2 = createRealSmoke({ preset: 'steam', position: cotChimWorld, scale: 0.78, count: 18 });
  scene.add(smoke2);
  updatables.push((t) => smoke2.update(t));

  // 4. Real-Leaves Trees with Falling Petals & Autumn Leaves
  const tSakura = createRealTree({
    preset: 'sakura',
    position: [-4.9, 0, 1.8],
    scale: 0.96,
    seed: 101,
    fallingLeaves: { count: 75, groundCount: 45, windX: 0.75, windZ: 0.25 },
  });
  const tAutumn = createRealTree({
    preset: 'autumn',
    position: [5.1, 0, -0.5],
    scale: 1.0,
    seed: 202,
    fallingLeaves: { count: 75, groundCount: 45, windX: -0.65, windZ: 0.25 },
  });
  const tOak = createRealTree({ preset: 'oak', position: [-5.1, 0, -7.6], scale: 1.05, seed: 303 });
  const tPine = createRealTree({ preset: 'pine', position: [5.2, 0, -9.2], scale: 1.08, seed: 404 });
  scene.add(tSakura, tAutumn, tOak, tPine);
  updatables.push((t) => { tSakura.update(t); tAutumn.update(t); tOak.update(t); tPine.update(t); });

  // 5. Vehicles: Cruising Red Sedan + Parked Pickup, Camper Van & Scooter
  const cruisingSedan = createComicVehicle({ preset: 'sedan', position: [1.35, 0.03, 5.5], rotationY: Math.PI, headlights: true });
  const parkedVan = createComicVehicle({ preset: 'van', position: [-1.65, 0.03, -6.5], rotationY: 0, headlights: false });
  const parkedPickup = createComicVehicle({ preset: 'pickup', position: [4.8, 0.03, -15.5], rotationY: -Math.PI * 0.15 });
  const parkedScooter = createComicVehicle({ preset: 'scooter', position: [-3.4, 0.10, -1.0], rotationY: Math.PI * 0.35 });
  scene.add(cruisingSedan, parkedVan, parkedPickup, parkedScooter);

  updatables.push((t) => {
    const speed = 3.4;
    cruisingSedan.position.z = 5.5 - t * speed;
    cruisingSedan.update(t, speed);
    parkedVan.update(t, 0);
  });

  // Soft stylized clouds
  const cloudMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  for (const [cx, cy, cz] of [[-7, 13, -28], [5.5, 14.5, -32], [-1, 15.5, -35]]) {
    const cg = new THREE.Group();
    for (const [px, py, pz, pr] of [[0,0,0,1.6], [-1.3,-0.2,0.1,1.15], [1.35,-0.15,0.1,1.2]]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(pr, 12, 10), cloudMat);
      m.position.set(px, py, pz);
      m.userData.noInk = true;
      cg.add(m);
    }
    cg.position.set(cx, cy, cz);
    scene.add(cg);
  }

  // Smooth neighborhood Steadicam flight
  function update(t) {
    for (const fn of updatables) fn(t);
    const p = THREE.MathUtils.clamp(t / episodeMeta.duration, 0, 1);
    const camZ = THREE.MathUtils.lerp(13.5, -0.5, p);
    const camY = THREE.MathUtils.lerp(5.2, 3.0, p);
    const camX = Math.sin(p * Math.PI * 1.5) * 1.15;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(-camX * 0.45, 2.25, camZ - 11.5);
  }

  update(0);
  return { update, readyPromise: Promise.resolve() };
}

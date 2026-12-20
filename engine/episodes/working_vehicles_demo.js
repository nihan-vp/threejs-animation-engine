/**
 * working_vehicles_demo.js — 5-Second Working Vehicles Action Showcase
 *
 * Demonstrates all working VehicleBuilder.js mechanics in one twilight neighborhood shot:
 * - Red Sedan: spline S-curve driving, auto-steering, cornering roll, exhaust smoke,
 *   flashing amber turn signal, smooth ease-out braking + brake lights, and hinged door opening.
 * - Yellow Camper Van: oncoming lane cruising with volumetric headlight beam cones.
 * - Mint Retro Scooter: leaning S-curve zip with unified steering fork + headlight beam.
 * - Teal Pickup: driveway pull-out with turning wheels & headlights.
 */

import * as THREE from 'three';
import { createToonMaterial } from '../core/ToonStyle.js';
import { createTexture } from '../core/TextureFactory.js';
import { createComicHouse } from '../world/HouseBuilder.js';
import { createRealTree } from '../world/TreeBuilder.js';
import { createComicVehicle } from '../world/VehicleBuilder.js';

export const episodeMeta = {
  id: 'working_vehicles_demo',
  title: 'Working Comic Vehicles',
  duration: 5.0,
  fps: 24,
  width: 720,
  height: 1280,
};

export function createEpisode(engine) {
  const { scene, camera } = engine;
  camera.fov = 56;
  camera.updateProjectionMatrix();

  // Golden-hour twilight sky so volumetric headlight beams & blinkers pop vividly!
  scene.background = new THREE.Color('#3B4D7A');
  scene.fog = new THREE.Fog('#4E6191', 18, 46);

  const sun = new THREE.DirectionalLight('#FFBE85', 1.55);
  sun.position.set(10, 11, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = 16;
  sun.shadow.camera.left = -s; sun.shadow.camera.right = s;
  sun.shadow.camera.top = s; sun.shadow.camera.bottom = -s;
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  scene.add(new THREE.HemisphereLight('#7895C9', '#2E3A2B', 0.95));

  // Ground & Asphalt Street
  const grassTex = createTexture('grass', { repeatX: 16, repeatY: 16 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(54, 60), createToonMaterial('#8AB878', { map: grassTex }));
  ground.rotation.x = -Math.PI * 0.5;
  ground.position.z = -8;
  ground.receiveShadow = true;
  scene.add(ground);

  const roadTex = createTexture('asphalt', { repeatX: 1, repeatY: 16, markings: 'dashed' });
  const road = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.04, 58), createToonMaterial('#ffffff', { map: roadTex }));
  road.position.set(0, 0.01, -8);
  road.receiveShadow = true;
  scene.add(road);

  const sidewalkMat = createToonMaterial('#C5C9D1', { map: createTexture('concrete', { repeatX: 1, repeatY: 18 }) });
  for (const side of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.10, 58), sidewalkMat);
    sw.position.set(side * 3.9, 0.05, -8);
    sw.receiveShadow = true;
    scene.add(sw);
  }

  // Cozy twilight neighborhood houses with warm amber window glow
  const h1 = createComicHouse({ preset: 'suburban', position: [-6.8, 0, -2.5], rotationY: Math.PI * 0.5, windowGlow: 1.0 });
  const h2 = createComicHouse({ preset: 'cottage', position: [6.8, 0, -4.0], rotationY: -Math.PI * 0.5, windowGlow: 1.0 });
  const h3 = createComicHouse({ preset: 'modern', position: [-6.8, 0, -12.5], rotationY: Math.PI * 0.5, windowGlow: 1.0 });
  const h4 = createComicHouse({ preset: 'townhouse', position: [6.6, 0, -13.0], rotationY: -Math.PI * 0.5, windowGlow: 1.0 });
  scene.add(h1, h2, h3, h4);

  const t1 = createRealTree({ preset: 'sakura', position: [-5.3, 0, 2.2], scale: 0.92, seed: 11 });
  const t2 = createRealTree({ preset: 'autumn', position: [5.4, 0, 0.5], scale: 0.96, seed: 22 });
  scene.add(t1, t2);

  // 1. Hero Red Sedan — drives from back, curves smoothly into the right curb, brakes & opens driver door!
  const sedan = createComicVehicle({ preset: 'sedan', headlights: true, exhaustSmoke: true });
  scene.add(sedan);
  const sedanCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.35, 0, -14.0),
    new THREE.Vector3(-1.25, 0, -7.5),
    new THREE.Vector3(-0.35, 0, -2.5),
    new THREE.Vector3( 1.45, 0,  1.2),
    new THREE.Vector3( 1.85, 0,  3.8),
  ]);

  // 2. Yellow Camper Van — cruises steadily down the left oncoming lane with headlight beams!
  const van = createComicVehicle({ preset: 'van', headlights: true, exhaustSmoke: true });
  scene.add(van);
  const vanCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.65, 0, 10.5),
    new THREE.Vector3(-1.65, 0,  0.0),
    new THREE.Vector3(-1.65, 0, -16.0),
  ]);

  // 3. Mint Retro Scooter — weaves smoothly down the lane with leaning turns!
  const scooter = createComicVehicle({ preset: 'scooter', headlights: true });
  scene.add(scooter);
  const scooterCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3( 2.35, 0, -15.0),
    new THREE.Vector3( 1.25, 0, -8.5),
    new THREE.Vector3( 2.45, 0, -2.0),
    new THREE.Vector3( 0.85, 0,  4.5),
    new THREE.Vector3( 1.50, 0, 11.0),
  ]);

  // 4. Teal Pickup — pulls smoothly out from right side yard onto the road!
  const pickup = createComicVehicle({ preset: 'pickup', headlights: true });
  scene.add(pickup);
  const pickupCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3( 6.2, 0, -8.8),
    new THREE.Vector3( 3.6, 0, -8.5),
    new THREE.Vector3( 1.5, 0, -7.2),
    new THREE.Vector3( 1.4, 0, -4.5),
  ]);

  function update(t) {
    t1.update(t);
    t2.update(t);

    // Sedan drives for 3.3s with ease-out braking, blinks right while merging, then opens driver door!
    sedan.driveAlong(sedanCurve, t, { duration: 3.3, easeStop: true });
    sedan.setBlinker(t > 1.2 && t < 3.4 ? 'right' : null, t);
    const doorProg = THREE.MathUtils.clamp((t - 3.55) / 0.85, 0, 1);
    const smoothDoor = doorProg * doorProg * (3 - 2 * doorProg);
    sedan.setDoorOpen('left', smoothDoor);

    // Van, Scooter & Pickup all actively driving along their curves
    van.driveAlong(vanCurve, t, { duration: 5.0 });
    scooter.driveAlong(scooterCurve, t, { duration: 4.8 });
    pickup.driveAlong(pickupCurve, Math.max(0, t - 0.8), { duration: 4.0, easeStop: true });

    // Dynamic camera tracking the Red Sedan curving in & opening its door!
    const p = THREE.MathUtils.clamp(t / episodeMeta.duration, 0, 1);
    const camX = THREE.MathUtils.lerp(4.4, 4.9, p);
    const camY = THREE.MathUtils.lerp(3.6, 2.05, p);
    const camZ = THREE.MathUtils.lerp(9.8, 7.6, p);
    camera.position.set(camX, camY, camZ);
    camera.lookAt(
      THREE.MathUtils.lerp(0.2, 1.5, p),
      THREE.MathUtils.lerp(1.4, 1.05, p),
      THREE.MathUtils.lerp(-2.5, 2.8, p)
    );
  }

  update(0);
  return { update, readyPromise: Promise.resolve() };
}

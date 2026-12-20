import * as THREE from 'three';
import { createToonMaterial } from '../core/ToonStyle.js';
import { createComicTileTexture, createWatercolorWallTexture } from '../core/TextureFactory.js';
import {
  createComicStove,
  createComicSinkCabinet,
  createComicFridge,
  createComicTreadmill,
  createComicBed,
  createComicBalancedPlate,
  createComicPizzaSlice,
  createComicStandingFan
} from '../world/PropFactory.js';

export const episodeMeta = {
  title: 'PropFactory 6-Panel Studio QA',
  fps: 24,
  durationSec: 6
};

export function createEpisode(engine) {
  const { scene } = engine;
  scene.background = new THREE.Color('#B59FE2');

  const floorTex = createComicTileTexture({ base: '#E49468', grout: '#B3623D' });
  floorTex.repeat.set(16, 4);
  const wallTex = createWatercolorWallTexture({ base: '#B59FE2', blotch: '#9F88D1' });
  wallTex.repeat.set(8, 2);

  // Studio cyclorama backdrop spanning all 6 bays (x = 0, 5, 10, 15, 20, 25)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 12),
    createToonMaterial('#FFFFFF', { map: floorTex, shadow: false })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(12.5, 0, 0);
  floor.receiveShadow = true;
  scene.add(floor);

  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 9),
    createToonMaterial('#FFFFFF', { map: wallTex, shadow: false })
  );
  backWall.position.set(12.5, 4.5, -2.2);
  scene.add(backWall);

  const baseboard = new THREE.Mesh(
    new THREE.BoxGeometry(40, 0.14, 0.06),
    createToonMaterial('#F2E9DC')
  );
  baseboard.position.set(12.5, 0.07, -2.17);
  scene.add(baseboard);

  // BAY 1 (x = 0): Stove + Sink Cabinet side-by-side
  const stove = createComicStove('#D95338');
  stove.position.set(-0.56, 0, -0.35);
  scene.add(stove);

  const sink = createComicSinkCabinet('#3C6E9C');
  sink.position.set(0.56, 0, -0.35);
  scene.add(sink);

  // BAY 2 (x = 5): Retro Rounded Fridge
  const fridge = createComicFridge('#8BD3EB');
  fridge.position.set(5.0, 0, -0.2);
  fridge.rotation.y = 0.30;
  scene.add(fridge);

  // BAY 3 (x = 10): Treadmill (3/4 front-right showing 25:00 LED console + curved rails)
  const treadmill = createComicTreadmill();
  treadmill.position.set(10.0, 0, -0.1);
  treadmill.rotation.y = -0.82;
  scene.add(treadmill);

  // BAY 4 (x = 15): Food Hero Close-Up on Wooden Table
  const tableTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.06, 0.72),
    createToonMaterial('#B37444')
  );
  tableTop.position.set(15.0, 0.72, 0);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  scene.add(tableTop);

  for (const [lx, lz] of [[-0.48, -0.28], [0.48, -0.28], [-0.48, 0.28], [0.48, 0.28]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.70, 10), createToonMaterial('#8A5530'));
    leg.position.set(15.0 + lx, 0.35, lz);
    scene.add(leg);
  }

  const plate = createComicBalancedPlate();
  plate.position.set(14.79, 0.75, 0.02);
  scene.add(plate);

  const pizza = createComicPizzaSlice();
  pizza.position.set(15.22, 0.75, 0.04);
  pizza.rotation.y = -0.35;
  pizza.scale.setScalar(1.30);
  scene.add(pizza);

  // BAY 5 (x = 20): Comic Bed
  const bed = createComicBed('#D95338');
  bed.position.set(20.0, 0, -0.1);
  bed.rotation.y = -0.52;
  scene.add(bed);

  // BAY 6 (x = 25): Standing Oscillating Fan
  const fan = createComicStandingFan('#4E82BA');
  fan.position.set(25.0, 0, -0.1);
  fan.rotation.y = -0.22;
  scene.add(fan);

  const qaCameras = [
    { name: 'Stove & Sink', frame: 10, pos: [0.22, 1.58, 3.65], target: [0.0, 0.62, -0.35] },
    { name: 'Retro Fridge', frame: 30, pos: [4.55, 1.50, 3.45], target: [5.0, 0.96, -0.2] },
    { name: 'Treadmill', frame: 50, pos: [10.45, 1.65, 3.55], target: [10.0, 0.72, -0.1] },
    { name: 'Plate & Pizza', frame: 70, pos: [15.0, 1.62, 1.62], target: [15.0, 0.74, 0.02] },
    { name: 'Comic Bed', frame: 90, pos: [21.55, 1.85, 3.75], target: [20.0, 0.50, -0.1] },
    { name: 'Standing Fan', frame: 110, pos: [25.45, 1.28, 2.55], target: [25.0, 0.78, -0.1] }
  ];

  const bayLabels = [
    { word: 'KITCHEN', label: 'STOVE + SINK' },
    { word: 'FRIDGE', label: 'RETRO FRIDGE' },
    { word: 'CARDIO', label: '25:00 TREADMILL' },
    { word: 'FOOD', label: 'PLATE + PIZZA' },
    { word: 'BEDROOM', label: 'COMIC BED' },
    { word: 'COOLING', label: 'STANDING FAN' }
  ];

  function update(t) {
    if (fan.userData.blades) {
      fan.userData.blades.rotation.z = t * 14;
    }
  }

  function getOverlay(t) {
    const f = Math.round(t * episodeMeta.fps);
    let idx = 0;
    if (f >= 100) idx = 5;
    else if (f >= 80) idx = 4;
    else if (f >= 60) idx = 3;
    else if (f >= 40) idx = 2;
    else if (f >= 20) idx = 1;
    const item = bayLabels[idx];
    return {
      word: item.word,
      labels: [{ text: item.label, xPct: 50, yPct: 12, color: '#FFD43B', rotateDeg: -2.5, sizePx: 64 }]
    };
  }

  return { qaCameras, update, getOverlay, readyPromise: Promise.resolve() };
}

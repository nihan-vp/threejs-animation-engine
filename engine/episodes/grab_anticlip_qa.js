import * as THREE from 'three';
import { createToonMaterial } from '../core/ToonStyle.js';
import { createComicTileTexture, createWatercolorWallTexture } from '../core/TextureFactory.js';
import { placeOn, groundActor, resolveCollisions, addContactShadow } from '../core/ContactGuard.js';
import { MixamoComicActor } from '../rigs/MixamoComicActor.js';
import {
  createComicStove,
  createComicSinkCabinet,
  createComicFridge,
  createComicBalancedPlate,
  createComicPizzaSlice
} from '../world/PropFactory.js';

export const episodeMeta = {
  title: 'Grab, 2-Bone IK, LookAt & Anti-Clip QA',
  fps: 24,
  durationSec: 6
};

export function createEpisode(engine) {
  const { scene } = engine;
  scene.background = new THREE.Color('#B59FE2');

  const floorTex = createComicTileTexture({ base: '#E49468', grout: '#B3623D' });
  floorTex.repeat.set(6, 6);
  const wallTex = createWatercolorWallTexture({ base: '#B59FE2', blotch: '#9F88D1' });
  wallTex.repeat.set(3, 2);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    createToonMaterial('#FFFFFF', { map: floorTex, shadow: false })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 6),
    createToonMaterial('#FFFFFF', { map: wallTex, shadow: false })
  );
  backWall.position.set(0, 3, -2.0);
  scene.add(backWall);

  const baseboard = new THREE.Mesh(new THREE.BoxGeometry(12, 0.14, 0.06), createToonMaterial('#F2E9DC'));
  baseboard.position.set(0, 0.07, -1.97);
  scene.add(baseboard);

  // Kitchen props (all high-detail beveled PropFactory assets)
  const stove = createComicStove('#D95338');
  stove.position.set(-1.35, 0, -1.55);
  scene.add(stove);

  const sink = createComicSinkCabinet('#3C6E9C');
  sink.position.set(-0.22, 0, -1.55);
  scene.add(sink);

  const fridge = createComicFridge('#8BD3EB');
  fridge.position.set(1.18, 0, -1.35);
  fridge.rotation.y = -0.25;
  scene.add(fridge);

  // Dining table positioned cleanly to the left leaving center stage open
  const table = new THREE.Group();
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.06, 0.68), createToonMaterial('#B37444'));
  tableTop.position.set(0, 0.72, 0);
  tableTop.castShadow = true; tableTop.receiveShadow = true;
  table.add(tableTop);
  for (const [lx, lz] of [[-0.43, -0.26], [0.43, -0.26], [-0.43, 0.26], [0.43, 0.26]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.70, 10), createToonMaterial('#8A5530'));
    leg.position.set(lx, 0.35, lz);
    table.add(leg);
  }
  table.position.set(-1.35, 0, 0.55);
  scene.add(table);
  addContactShadow(table, 0.60, 0.25);

  const plate = createComicBalancedPlate();
  plate.position.set(-1.55, 0, 0.55);
  scene.add(plate);
  placeOn(plate, table);

  const pizza = createComicPizzaSlice();
  pizza.scale.setScalar(1.15);
  pizza.position.set(-1.12, 0, 0.58);
  scene.add(pizza);
  placeOn(pizza, table);

  const obstacles = [stove, sink, fridge, table];

  let human = null;
  let alien = null;

  const readyPromise = Promise.all([
    MixamoComicActor.load('./models/Ch31_nonPBR.fbx', { height: 1.72, flatFace: true }),
    MixamoComicActor.load('./models/alien-grey-rigged.glb', { height: 1.56, style: 'alienGreen' })
  ]).then(([h, a]) => {
    human = h;
    alien = a;
    scene.add(human.group);
    scene.add(alien.group);
    addContactShadow(human, 0.34, 0.38);
    addContactShadow(alien, 0.30, 0.38);
  });

  const qaCameras = [
    { name: 'Zero-Float Grounding', frame: 10, pos: [-0.35, 1.52, 3.25], target: [-0.45, 0.82, -0.10] },
    { name: '2-Bone IK Fridge Reach', frame: 30, pos: [-0.15, 1.55, 0.45], target: [0.82, 1.32, -0.82] },
    { name: 'Alien Pizza Offer + LookAt', frame: 50, pos: [0.05, 1.48, 2.55], target: [0.05, 1.08, 0.25] },
    { name: 'Close-Up Hand-Off IK', frame: 70, pos: [0.08, 1.28, 1.52], target: [0.05, 1.12, 0.32] },
    { name: 'Human Holds Pizza', frame: 90, pos: [0.05, 1.48, 2.35], target: [0.0, 1.12, 0.28] },
    { name: 'Anti-Clip Guard', frame: 110, pos: [-0.10, 2.25, 3.45], target: [-0.15, 0.72, -0.25] }
  ];

  const beatLabels = [
    { word: 'GROUNDED', label: 'PLACEON + SHADOWS' },
    { word: 'IK REACH', label: '2-BONE ARM IK' },
    { word: 'GRAB', label: 'GRIPPOINT + LOOKAT' },
    { word: 'HAND-OFF', label: 'ACCURATE PASS' },
    { word: 'TRANSFER', label: 'PINCH GRIP' },
    { word: 'ANTI-CLIP', label: 'OBSTACLE GUARD' }
  ];

  function ensurePizzaOnTable() {
    if (human) human.release(pizza, scene);
    if (alien) alien.release(pizza, scene);
    pizza.scale.setScalar(1.15);
    pizza.position.set(-1.12, 0, 0.58);
    pizza.rotation.set(0, -0.3, 0);
    placeOn(pizza, table);
  }

  function update(t) {
    if (!human || !alien) return;
    const f = Math.round(t * episodeMeta.fps);

    if (f < 20) {
      // Panel 1: Grounded in kitchen, food flush on table
      ensurePizzaOnTable();
      human.group.position.set(0.32, 0, 0.20);
      human.group.rotation.y = -0.45;
      human.pose('idle');
      human.setExpression('happy');
      groundActor(human, 0);

      alien.group.position.set(-0.35, 0, -0.25);
      alien.group.rotation.y = 0.45;
      alien.pose('idle');
      groundActor(alien, 0);
      human.lookAt(alien.getHeadPosition(), 0.75);
      alien.lookAt(human.getHeadPosition(), 0.75);
    } else if (f < 40) {
      // Panel 2: Human 2-bone IK reaches right onto the curved chrome fridge handle (3/4 side view!)
      ensurePizzaOnTable();
      human.group.position.set(0.52, 0, -0.42);
      human.group.rotation.y = 2.15; // 3/4 facing fridge so right arm & handle are in full view
      human.pose('idle', { leftArm: { raise: 14, forward: 4, elbow: 18 } });
      human.setExpression('neutral');
      groundActor(human, 0);
      const handlePos = fridge.userData.getHandleWorldPos();
      human.reachTo('right', handlePos, 1.0);
      human.setHandGrip('right', 'cup');
      human.lookAt(handlePos, 0.85);

      alien.group.position.set(-1.65, 0, -0.5);
      alien.pose('idle');
      groundActor(alien, 0);
    } else if (f < 60) {
      // Panel 3: Alien reaches forward holding pizza by crust edge, human reacts shocked
      human.release(pizza, scene);
      pizza.scale.setScalar(1.15);
      alien.group.position.set(-0.48, 0, 0.25);
      alien.group.rotation.y = 1.35;
      alien.pose('idle');
      groundActor(alien, 0);
      alien.reachTo('right', new THREE.Vector3(0.02, 1.12, 0.34), 1.0);
      alien.grab(pizza, 'right', 'pinch');

      human.group.position.set(0.56, 0, 0.25);
      human.group.rotation.y = -1.35;
      human.pose('shocked');
      human.setExpression('shocked');
      groundActor(human, 0);

      const pizzaWorld = new THREE.Vector3();
      pizza.getWorldPosition(pizzaWorld);
      alien.lookAt(human.getHeadPosition(), 0.9);
      human.lookAt(pizzaWorld, 0.9);
    } else if (f < 80) {
      // Panel 4: Close-up hand-off — alien offers pizza, human right hand reaches straight to pizza via 2-bone IK!
      human.release(pizza, scene);
      pizza.scale.setScalar(1.15);
      alien.group.position.set(-0.44, 0, 0.30);
      alien.group.rotation.y = 1.45;
      alien.pose('idle');
      groundActor(alien, 0);
      alien.reachTo('right', new THREE.Vector3(0.02, 1.12, 0.36), 1.0);
      alien.grab(pizza, 'right', 'pinch');

      human.group.position.set(0.50, 0, 0.30);
      human.group.rotation.y = -1.45;
      human.pose('idle', { torso: { lean: 6 } });
      human.setExpression('happy');
      groundActor(human, 0);

      const pizzaWorld = new THREE.Vector3();
      pizza.getWorldPosition(pizzaWorld);
      human.reachTo('right', pizzaWorld, 1.0);
      human.setHandGrip('right', 'pinch');
      human.lookAt(pizzaWorld, 0.9);
      alien.lookAt(human.getHeadPosition(), 0.9);
    } else if (f < 100) {
      // Panel 5: Post-transfer — human now holds true-scale pizza cleanly by the crust!
      pizza.scale.setScalar(1.15);
      alien.group.position.set(-0.54, 0, 0.28);
      alien.group.rotation.y = 1.25;
      alien.pose('pointRight');
      groundActor(alien, 0);

      human.group.position.set(0.36, 0, 0.28);
      human.group.rotation.y = -0.85;
      human.pose('idle', { rightArm: { raise: 32, forward: 58, elbow: 68 } });
      human.setExpression('happy');
      groundActor(human, 0);
      MixamoComicActor.transferProp(pizza, alien, human, 'right', 'pinch');

      const pizzaWorld = new THREE.Vector3();
      pizza.getWorldPosition(pizzaWorld);
      human.lookAt(pizzaWorld, 0.85);
      alien.lookAt(human.getHeadPosition(), 0.85);
    } else {
      // Panel 6: Anti-Clip Obstacle Guard — intentionally attempt to place actors into table/fridge, resolveCollisions pushes them clean!
      ensurePizzaOnTable();
      human.group.position.set(1.02, 0, -1.08); // intentionally overlapping fridge!
      human.group.rotation.y = -0.55;
      human.pose('idle');
      human.setExpression('smug');
      resolveCollisions(human, obstacles, 0.32);
      groundActor(human, 0);

      alien.group.position.set(-1.10, 0, 0.55); // intentionally overlapping dining table!
      alien.group.rotation.y = 0.65;
      alien.pose('idle');
      resolveCollisions(alien, [...obstacles, human], 0.30);
      groundActor(alien, 0);

      human.lookAt(alien.getHeadPosition(), 0.8);
      alien.lookAt(human.getHeadPosition(), 0.8);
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
    const item = beatLabels[idx];
    return {
      word: item.word,
      labels: [{ text: item.label, xPct: 50, yPct: 11, color: '#FFD43B', rotateDeg: -2.5, sizePx: 62 }]
    };
  }

  return { qaCameras, update, getOverlay, readyPromise };
}

import * as THREE from 'three';
import { HumanRig } from '../rigs/HumanRig.js';
import { createToonMaterial } from '../core/ToonStyle.js';
import {
  createWatercolorWallTexture,
  createStippleSubstrateTexture,
  createComicTileTexture,
  applyWorldUVs
} from '../core/TextureFactory.js';
import { CameraDirector } from '../core/CameraDirector.js';

export const episodeMeta = {
  title: 'CodeBruh Comic Ink Goldmine Showcase',
  fps: 24,
  durationSec: 6.0
};

function buildAlienHand() {
  const hand = new THREE.Group();
  const greenMat = createToonMaterial('#70C63D');
  const nailMat = createToonMaterial('#B7E38C');

  // Long forearm descending from top
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 3.2, 16), greenMat);
  arm.position.y = 1.95;
  arm.castShadow = true;
  hand.add(arm);

  // Sculpted palm
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 16), greenMat);
  palm.scale.set(1.15, 0.95, 0.62);
  palm.position.y = 0.26;
  palm.castShadow = true;
  hand.add(palm);

  // 4 curled fingers + thumb with fingernails
  const fingerSpecs = [
    { x: -0.24, y: -0.14, z: 0.08, rz: -0.18, len: 0.42 },
    { x: -0.08, y: -0.18, z: 0.12, rz: -0.05, len: 0.48 },
    { x: 0.10, y: -0.18, z: 0.10, rz: 0.06, len: 0.46 },
    { x: 0.26, y: -0.12, z: 0.04, rz: 0.22, len: 0.38 }
  ];
  for (const f of fingerSpecs) {
    const fg = new THREE.Group();
    fg.position.set(f.x, f.y + 0.22, f.z);
    fg.rotation.z = f.rz;
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, f.len, 6, 12), greenMat);
    mesh.position.y = -f.len * 0.5;
    fg.add(mesh);
    const nail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 0.04), nailMat);
    nail.position.set(0, -f.len - 0.01, 0.045);
    fg.add(nail);
    hand.add(fg);
  }
  // Opposable thumb
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.28, 6, 12), greenMat);
  thumb.position.set(0.36, 0.08, 0.12);
  thumb.rotation.z = 0.78;
  hand.add(thumb);

  return hand;
}

export function createEpisode(engine) {
  engine.scene.background = new THREE.Color('#C2B3D8');
  const director = new CameraDirector(engine.camera, engine.controls);

  // 1. LAVENDER WATERCOLOR-BOKEH BACK WALL
  const wallTex = createWatercolorWallTexture({
    baseColor: '#C2B3D8',
    blobColor: '#9885B8',
    highlightColor: '#E1D8F0',
    blobs: 38,
    seed: 101
  });
  wallTex.repeat.set(2.2, 1.8);
  const wallGeo = new THREE.BoxGeometry(10.0, 6.2, 0.2);
  applyWorldUVs(wallGeo, 0.25);
  const backWall = new THREE.Mesh(wallGeo, createToonMaterial('#FFFFFF', { map: wallTex }));
  backWall.position.set(0, 3.1, -1.6);
  backWall.receiveShadow = true;
  engine.scene.add(backWall);

  // 2. BRIGHT TEAL LOWER WALL TRIM & FLOOR
  const tealFloorMat = createToonMaterial('#1F8B91');
  const tealTrimMat = createToonMaterial('#47B0A8');
  const floor = new THREE.Mesh(new THREE.BoxGeometry(12, 0.2, 10), tealFloorMat);
  floor.position.set(0, -0.45, 1.5);
  floor.receiveShadow = true;
  engine.scene.add(floor);

  const wallTrim = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.42, 0.26), tealTrimMat);
  wallTrim.position.set(0, 0.52, -1.52);
  engine.scene.add(wallTrim);

  // 3. TERRARIUM SANDY STIPPLE SUBSTRATE + WARM TERRACOTTA TILE PLATFORM
  const sandTex = createStippleSubstrateTexture({ baseColor: '#E4CC8E', seed: 202 });
  sandTex.repeat.set(3.2, 1.6);
  const sandGeo = new THREE.BoxGeometry(6.8, 0.46, 3.1);
  applyWorldUVs(sandGeo, 0.55);
  const substrate = new THREE.Mesh(sandGeo, createToonMaterial('#FFFFFF', { map: sandTex }));
  substrate.position.set(0, -0.14, 0.15);
  substrate.receiveShadow = true;
  engine.scene.add(substrate);

  const tileTex = createComicTileTexture({ baseColor: '#CE7A48', groutColor: '#5B2E18', cols: 8, rows: 6, seed: 303 });
  const tileGeo = new THREE.BoxGeometry(3.4, 0.12, 2.3);
  const tilePad = new THREE.Mesh(tileGeo, createToonMaterial('#FFFFFF', { map: tileTex }));
  tilePad.position.set(-0.35, 0.15, 0.1);
  tilePad.receiveShadow = true;
  engine.scene.add(tilePad);

  // 4. BLACK GLASS-TERRARIUM FRAME RAILS
  const frameMat = createToonMaterial('#252B34');
  for (const [x, y, z, w, h, d] of [
    [-2.8, 2.4, 1.55, 0.08, 5.2, 0.08],
    [2.8, 2.4, 1.55, 0.08, 5.2, 0.08],
    [0, 0.12, 1.66, 6.8, 0.09, 0.09],
    [0, 3.9, 1.55, 6.8, 0.09, 0.09]
  ]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frameMat);
    rail.position.set(x, y, z);
    engine.scene.add(rail);
  }

  // 5. RED KIBBLE BOWL (World anchor for tilted yellow "kibble" label!)
  const bowlGroup = new THREE.Group();
  bowlGroup.position.set(-1.35, 0.21, 0.35);
  const bowlMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.18, 0.14, 18),
    createToonMaterial('#D95338')
  );
  bowlMesh.position.y = 0.07;
  bowlGroup.add(bowlMesh);
  const kibbleMound = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
    createToonMaterial('#6B4423')
  );
  kibbleMound.scale.set(1, 0.45, 1);
  kibbleMound.position.y = 0.12;
  bowlGroup.add(kibbleMound);
  engine.scene.add(bowlGroup);

  // 6. CLEAN COMIC HUMAN RIG (Coral-orange shirt + denim jeans + dot-eye comic face)
  const human = engine.registerRig(new HumanRig({
    name: 'PetHuman',
    skinTone: '#F6C8A4',
    shirtColor: '#DA5734',
    pantsColor: '#3B6BA5',
    hairColor: '#5B3A29',
    browMood: 'neutral',
    mouthMood: 'flat',
    seed: 12
  }));
  human.root.position.set(-0.15, 0.21, 0.15);

  // 7. GIANT GREEN ALIEN HAND DESCENDING FROM ABOVE
  const alienHand = buildAlienHand();
  alienHand.position.set(-0.15, 2.55, 0.15);
  engine.scene.add(alienHand);

  const qaCameras = [
    { label: '1. Drop-In Beat ("give")', frame: 30, pos: [0.15, 2.55, 6.8], target: [-0.35, 1.2, 0.1] },
    { label: '2. Terrarium Stand ("and" + "kibble")', frame: 96, pos: [0.05, 2.35, 6.4], target: [-0.45, 1.0, 0.15] }
  ];

  function update(t) {
    if (t < 3.0) {
      // Alien hand lowering the human into the terrarium
      const p = Math.min(1, t / 2.2);
      const liftY = (1 - p) * 1.15;
      human.root.position.set(-0.15, 0.21 + liftY, 0.15);
      human.updateGait(t, 0, 'idle', 0.21 + liftY);
      alienHand.position.set(-0.15, 1.75 + liftY, 0.15);
      director.glide([0.45, 2.45, 5.1], [0.25, 2.05, 4.55], [-0.15, 1.55, 0.1], [-0.25, 1.1, 0.15], p);
    } else {
      // Hand retreats up, human stands cleanly on terracotta tiles next to kibble bowl
      const p = Math.min(1, (t - 3.0) / 1.4);
      human.root.position.set(-0.15, 0.21, 0.15);
      human.updateGait(t, 0, 'idle', 0.21);
      alienHand.position.set(-1.35, 2.65 + p * 0.8, 0.15);
      director.glide([0.25, 2.05, 4.55], [0.2, 1.95, 4.4], [-0.25, 1.1, 0.15], [-0.25, 1.05, 0.15], p);
    }
  }

  function getOverlay(t, eng) {
    if (t < 3.0) {
      return { word: 'give', labels: [] };
    }
    const bowlScreen = eng.projectToScreen(new THREE.Vector3(-1.35, 0.65, 0.35));
    return {
      word: 'and',
      labels: [
        { text: 'kibble', xPct: Math.max(22, bowlScreen.xPct), yPct: bowlScreen.yPct - 7, rotateDeg: -4, color: '#FFD43B' }
      ]
    };
  }

  return { update, qaCameras, getOverlay };
}

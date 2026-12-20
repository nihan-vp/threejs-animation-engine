import * as THREE from 'three';
import { createToonMaterial } from '../core/ToonStyle.js';
import {
  createWatercolorWallTexture,
  createStippleSubstrateTexture,
  createComicTileTexture,
  applyWorldUVs
} from '../core/TextureFactory.js';
import { MixamoComicActor } from '../rigs/MixamoComicActor.js';

export const episodeMeta = {
  title: 'MixamoComicActor 6-Pose Semantic Rig Showcase',
  fps: 24,
  durationSec: 6.0
};

export function createEpisode(engine) {
  engine.scene.background = new THREE.Color('#C4B5DC');

  // === @CODEBRUHH TERRARIUM SET ===
  const wallTex = createWatercolorWallTexture({
    baseColor: '#C4B5DC',
    blobColor: '#9A86BC',
    highlightColor: '#E3DAF2',
    blobs: 40,
    seed: 111
  });
  wallTex.repeat.set(2.5, 2.0);
  const wallGeo = new THREE.BoxGeometry(12, 7, 0.2);
  applyWorldUVs(wallGeo, 0.22);
  const wall = new THREE.Mesh(wallGeo, createToonMaterial('#FFFFFF', { map: wallTex }));
  wall.position.set(0, 3.2, -1.5);
  wall.receiveShadow = true;
  engine.scene.add(wall);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(12, 0.45, 0.24), createToonMaterial('#47B0A8'));
  trim.position.set(0, 0.55, -1.46);
  engine.scene.add(trim);

  const floorTeal = new THREE.Mesh(new THREE.BoxGeometry(14, 0.2, 10), createToonMaterial('#1F8B91'));
  floorTeal.position.set(0, -0.45, 1.5);
  engine.scene.add(floorTeal);

  const sandTex = createStippleSubstrateTexture({ baseColor: '#E5CE8E', seed: 202 });
  sandTex.repeat.set(3.2, 1.5);
  const sandGeo = new THREE.BoxGeometry(6.4, 0.5, 2.9);
  applyWorldUVs(sandGeo, 0.55);
  const sand = new THREE.Mesh(sandGeo, createToonMaterial('#FFFFFF', { map: sandTex }));
  sand.position.set(0, -0.1, 0.1);
  sand.receiveShadow = true;
  engine.scene.add(sand);

  const tileTex = createComicTileTexture({ baseColor: '#CE7A48', groutColor: '#5B2E18', cols: 8, rows: 6, seed: 303 });
  const tilePad = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 2.2), createToonMaterial('#FFFFFF', { map: tileTex }));
  tilePad.position.set(0, 0.21, 0.1);
  tilePad.receiveShadow = true;
  engine.scene.add(tilePad);

  // === 3-LINE AI-FRIENDLY RIG LOAD ===
  let hero = null;
  let pizzaProp = null;

  const readyPromise = MixamoComicActor.load('./models/Ch31_nonPBR.fbx', {
    height: 1.72,
    groundY: 0.27
  }).then((actor) => {
    hero = actor;
    hero.group.position.z = 0.1;
    engine.scene.add(hero.group);

    // Attach a comic pizza slice prop to right hand (shown only on pose 6: holdItem!)
    pizzaProp = new THREE.Group();
    const slice = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 3), createToonMaterial('#F4C244'));
    slice.scale.set(1, 1, 0.18);
    slice.rotation.x = Math.PI * 0.5;
    pizzaProp.add(slice);
    const pep = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.035, 10), createToonMaterial('#C83E2B'));
    pep.position.set(0, 0.015, 0.02);
    pizzaProp.add(pep);
    pizzaProp.visible = false;
    hero.attachToHand('right', pizzaProp, [0.02, 0.08, 0.04], [0, 0, 20]);
  });

  const qaCameras = [
    { label: '1. idle',      frame: 12,  pos: [0.40, 1.32, 3.2],  target: [0.0, 1.06, 0.1] },
    { label: '2. wave',      frame: 36,  pos: [-0.35, 1.32, 3.2], target: [0.0, 1.12, 0.1] },
    { label: '3. shrug',     frame: 60,  pos: [0.25, 1.48, 2.25], target: [0.0, 1.35, 0.1] },
    { label: '4. think',     frame: 84,  pos: [-0.30, 1.50, 2.20],target: [0.0, 1.38, 0.1] },
    { label: '5. celebrate', frame: 108, pos: [0.15, 1.38, 3.35], target: [0.0, 1.16, 0.1] },
    { label: '6. walk+prop', frame: 132, pos: [0.65, 1.32, 3.25], target: [0.0, 1.08, 0.1] }
  ];

  function update(t) {
    if (!hero) return;
    const step = Math.min(6, Math.floor(t) + 1);
    if (pizzaProp) pizzaProp.visible = step === 6;

    if (step === 1) hero.animate('idle', t);
    else if (step === 2) hero.pose('wave');
    else if (step === 3) hero.pose('shrug');
    else if (step === 4) hero.pose('think');
    else if (step === 5) hero.pose('celebrate');
    else hero.animate('walk', 0.25);
  }

  function getOverlay(t, eng) {
    const step = Math.min(6, Math.floor(t) + 1);
    const words = ['idle', 'wave', 'shrug', 'think', 'yay!', 'walk'];
    const labels = [];
    if (hero && step === 6) {
      const sp = eng.projectToScreen(hero.getHeadTopWorld(0.38));
      labels.push({ text: 'human', xPct: sp.xPct, yPct: Math.max(12, sp.yPct), rotateDeg: -4, color: '#FFD43B' });
    }
    return { word: words[step - 1], labels };
  }

  return { update, qaCameras, getOverlay, readyPromise };
}

import * as THREE from 'three';
import { createToonMaterial } from '../core/ToonStyle.js';
import {
  createWatercolorWallTexture,
  createStippleSubstrateTexture,
  createComicTileTexture,
  applyWorldUVs
} from '../core/TextureFactory.js';
import { CameraDirector } from '../core/CameraDirector.js';
import { squashStretch, popIn, throwArc, scaleMorph } from '../core/TransformFX.js';
import { createComicPopup, createSmokePoof, ComicScreenFX, setSceneMood } from '../core/ComicFX.js';
import { MixamoComicActor } from '../rigs/MixamoComicActor.js';

export const episodeMeta = {
  title: 'Engine v2 Full Features QA Showcase',
  fps: 24,
  durationSec: 6.0
};

export function createEpisode(engine) {
  const cam = new CameraDirector(engine.camera, engine.controls);
  const screenFX = new ComicScreenFX(engine.container);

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

  // === COMIC VFX & PROPS ===
  const angerPop = createComicPopup('anger', 0.36);
  const shockPop = createComicPopup('!', 0.44);
  const sweatPop = createComicPopup('sweat', 0.32);
  const heartPop = createComicPopup('heart', 0.38);
  const poof = createSmokePoof('#FFFDF7');
  engine.scene.add(angerPop, shockPop, sweatPop, heartPop, poof);

  // Flying pizza slice prop for throwArc + popIn bowl
  const pizza = new THREE.Group();
  const slice = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.36, 3), createToonMaterial('#F4C244'));
  slice.scale.set(1, 1, 0.18);
  slice.rotation.x = Math.PI * 0.5;
  pizza.add(slice);
  const pep = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 10), createToonMaterial('#C83E2B'));
  pep.position.set(0, 0.02, 0.02);
  pizza.add(pep);
  engine.scene.add(pizza);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.14, 18), createToonMaterial('#D95338'));
  bowl.position.set(-0.95, 0.34, 0.35);
  engine.scene.add(bowl);

  let hero = null;
  const readyPromise = MixamoComicActor.load('./models/Ch31_nonPBR.fbx', {
    height: 1.72,
    groundY: 0.27
  }).then((actor) => {
    hero = actor;
    hero.group.position.z = 0.1;
    engine.scene.add(hero.group);
  });

  // Note: qa.js uses qaCameras for framing; here we also test dynamic camera + mood + VFX per panel!
  const qaCameras = [
    { label: '1. Angry + Dramatic',    frame: 12,  pos: [0.22, 1.68, 1.55], target: [0.0, 1.56, 0.1] },
    { label: '2. Shock + SpeedLines',  frame: 36,  pos: [-0.15, 1.58, 1.85],target: [0.0, 1.44, 0.1] },
    { label: '3. Sad + Sweat Drop',    frame: 60,  pos: [0.40, 1.56, 2.05], target: [0.0, 1.44, 0.1] },
    { label: '4. SmokePoof + ThrowArc',frame: 84,  pos: [0.15, 1.52, 3.60], target: [-0.20, 1.05, 0.1] },
    { label: '5. Squash + OutfitSwap', frame: 108, pos: [0.35, 1.38, 3.30], target: [0.0, 1.12, 0.1] },
    { label: '6. Happy + Heart Popup', frame: 132, pos: [-0.30, 1.52, 2.15],target: [0.0, 1.42, 0.1] }
  ];

  function update(t) {
    if (!hero) return;
    const step = Math.min(6, Math.floor(t) + 1);
    const headTop = hero.getHeadTopWorld(0.18);

    // Reset dynamic state each frame deterministically
    hero.group.scale.setScalar(1);
    hero.setOutfitColor('sweater', '#E0563E');
    angerPop.visible = shockPop.visible = sweatPop.visible = heartPop.visible = false;
    poof.visible = false;
    pizza.visible = false;
    bowl.visible = false;
    screenFX.update({ speedLines: 0, impactFlash: false, t });
    setSceneMood(engine, 'daylight');

    if (step === 1) {
      setSceneMood(engine, 'dramatic');
      hero.pose('point');
      hero.setExpression('angry', { blink: 0 });
      angerPop.play(new THREE.Vector3(headTop.x + 0.24, headTop.y + 0.04, headTop.z), 0.35, 0, 1.0);
    } else if (step === 2) {
      setSceneMood(engine, 'alarm');
      hero.pose('shocked');
      hero.setExpression('shocked', { blink: 0 });
      shockPop.play(new THREE.Vector3(headTop.x - 0.28, headTop.y + 0.10, headTop.z), 0.35, 0, 1.0);
      screenFX.update({ speedLines: 0.9, impactFlash: false, t });
    } else if (step === 3) {
      hero.pose('shrug');
      hero.setExpression('sad', { blink: 0 });
      sweatPop.play(new THREE.Vector3(headTop.x + 0.22, headTop.y - 0.06, headTop.z), 0.35, 0, 1.0);
    } else if (step === 4) {
      hero.pose('holdItem');
      hero.setExpression('shocked', { blink: 0 });
      popIn(bowl, 0.22, 0, 0.35, 1.0);
      poof.play([-0.95, 0.50, 0.35], 0.22, 0, 0.55);
      pizza.visible = true;
      throwArc(pizza, [0.35, 1.25, 0.35], [-0.95, 0.45, 0.35], 0.85, 0.45, 0, 0.9, 1.5);
    } else if (step === 5) {
      hero.setOutfitColor('sweater', '#2ECC71');
      hero.pose('celebrate');
      hero.setExpression('happy', { blink: 0 });
      squashStretch(hero.group, 0.14, 1.0);
    } else {
      hero.pose('wave');
      hero.setExpression('happy', { blink: 0.95 }); // Cute happy closed-eye blink!
      heartPop.play(new THREE.Vector3(headTop.x + 0.24, headTop.y + 0.08, headTop.z), 0.35, 0, 1.0);
    }
  }

  function getOverlay(t) {
    const step = Math.min(6, Math.floor(t) + 1);
    const words = ['angry', 'SHOCK!', 'uh-oh', 'POOF!', 'stretch', 'blink'];
    return { word: words[step - 1], labels: [] };
  }

  return { update, qaCameras, getOverlay, readyPromise };
}

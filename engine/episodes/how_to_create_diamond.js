/**
 * how_to_create_diamond.js — Full 65.5s Viral 3D Explainer Short
 * "How to create a diamond"
 *
 * 9 high-energy physical 3D beats synced to `diamond_short_vo.wav`:
 *   1. (0.00–6.20s)  Fake glass gem drops & shatters (`createShatterBurst`)
 *   2. (6.20–11.40s) Giant yellow pencil reveals black carbon `GRAPHITE`
 *   3. (11.40–20.20s) Graphite snaps -> steel capsule + sparkling `SEED CRYSTAL`
 *   4. (20.20–29.80s) Massive hydraulic `DIAMOND PRESS` + crush dust burst
 *   5. (29.80–37.80s) Roaring 1,500°C `HPHT CHAMBER` (`createRealFire`) + molten metal
 *   6. (37.80–44.90s) Cloudy yellow rock sliced by `LASER SAW` + sparks (`createElectricSparks`)
 *   7. (44.90–52.35s) Spinning iron `POLISHING WHEEL` -> 58 gleaming facets
 *   8. (52.35–59.70s) Jeweler's `THERMAL TESTER` probe -> green LED confirmation
 *   9. (59.70–65.50s) Rotating `$20,000` brilliant-cut diamond payoff on velvet stand
 */

import * as THREE from 'three';
import { createToonMaterial } from '../core/ToonStyle.js';
import { createTexture } from '../core/TextureFactory.js';
import { createShatterBurst, createRealGlass } from '../core/GlassFX.js';
import { createRealFire } from '../core/FireFX.js';
import { createElectricSparks } from '../core/ElectricFX.js';
import { createRealPowder } from '../core/VolumetricFX.js';
import { POST_INK_LAYER } from '../core/ComicInkPass.js';

export const episodeMeta = {
  id: 'how_to_create_diamond',
  title: 'How to create a diamond',
  duration: 65.5,
  fps: 24,
  width: 1080,
  height: 1920,
};

// Exact voiceover-aligned word-by-word caption chunks & tilted callout labels
const CAPTION_CHUNKS = [
  { s: 0.00, e: 3.18, text: 'If you cut a chunk of clear glass into a pointy gem you have a diamond' },
  { s: 3.62, e: 6.08, text: 'But one drop on the floor and it shatters into dust' },
  { s: 6.35, e: 9.89, text: 'So you start with the exact same stuff inside your pencil plain black carbon' },
  { s: 10.31, e: 11.20, text: 'This is graphite' },
  { s: 11.88, e: 14.50, text: 'But graphite is so soft you can snap it with your fingernails' },
  { s: 14.50, e: 18.40, text: 'So you pack it into a metal capsule with a microscopic speck of real diamond to guide the crystals' },
  { s: 18.40, e: 20.05, text: 'This is a seed crystal' },
  { s: 20.41, e: 23.10, text: 'But sitting on a table it will stay pencil lead forever' },
  { s: 23.10, e: 28.07, text: 'So you crush it inside a massive hydraulic press with the weight of the Eiffel Tower on a single fingernail' },
  { s: 28.50, e: 29.65, text: 'This is a diamond press' },
  { s: 30.04, e: 32.10, text: 'But pressure alone wont bond the atoms' },
  { s: 32.10, e: 35.82, text: 'So you blast it past 1500 degrees until the carbon melts into glowing liquid metal' },
  { s: 36.12, e: 37.60, text: 'This is an HPHT chamber' },
  { s: 38.06, e: 40.70, text: 'But when you crack it open days later it looks like a cloudy yellow rock' },
  { s: 40.70, e: 43.42, text: 'So you slice the rough edges off using a beam of pure light' },
  { s: 43.68, e: 44.70, text: 'This is a laser saw' },
  { s: 45.15, e: 47.00, text: 'But the sides are still dull and foggy' },
  { s: 47.00, e: 50.93, text: 'So you spin it against a diamond dusted iron wheel until 58 tiny mirrors catch the light' },
  { s: 51.19, e: 52.25, text: 'This is a polishing wheel' },
  { s: 52.54, e: 54.40, text: 'But the jeweler still thinks its fake glass' },
  { s: 54.40, e: 58.16, text: 'So they press a heated metal tip to the stone and only real diamond pulls the heat away instantly' },
  { s: 58.49, e: 59.55, text: 'This is a thermal tester' },
  { s: 59.91, e: 63.15, text: 'Now you hold it under the light and a pinch of pencil lead is worth $20,000' },
  { s: 63.39, e: 65.30, text: 'Congratulations you have built a diamond' },
];

const CALLOUT_LABELS = [
  { s: 10.20, e: 11.40, label: 'GRAPHITE' },
  { s: 18.40, e: 20.15, label: 'SEED CRYSTAL' },
  { s: 28.40, e: 29.75, label: 'DIAMOND PRESS' },
  { s: 36.05, e: 37.75, label: 'HPHT CHAMBER' },
  { s: 43.60, e: 44.85, label: 'LASER SAW' },
  { s: 51.10, e: 52.35, label: 'POLISHING WHEEL' },
  { s: 58.40, e: 59.65, label: 'THERMAL TESTER' },
  { s: 61.60, e: 65.40, label: '$20,000 DIAMOND' },
];

/**
 * Helper: sculpted brilliant-cut diamond geometry (crown + girdle + pavilion).
 */
function createDiamondMesh(radius = 0.65, mat) {
  const g = new THREE.Group();
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius, radius * 0.42, 8), mat);
  crown.position.y = radius * 0.21;
  const pav = new THREE.Mesh(new THREE.ConeGeometry(radius, radius * 0.92, 8), mat);
  pav.rotation.x = Math.PI;
  pav.position.y = -radius * 0.46;
  g.add(crown, pav);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

export function createEpisode(engine) {
  const { scene, camera } = engine;

  // Clean bright comic workshop studio backdrop (shifts color per beat!)
  const bgCol = new THREE.Color('#BFE8FF');
  scene.background = bgCol;

  const sun = new THREE.DirectionalLight('#FFF7E4', 2.15);
  sun.position.set(5, 10, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = 6;
  sun.shadow.camera.left = -s; sun.shadow.camera.right = s;
  sun.shadow.camera.top = s; sun.shadow.camera.bottom = -s;
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  const hemi = new THREE.HemisphereLight('#E3F4FF', '#6D7685', 1.15);
  scene.add(hemi);

  // Clean studio tabletop floor
  const tileTex = createTexture('comicTile', { repeatX: 6, repeatY: 6 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), createToonMaterial('#F2F5F8', { map: tileTex }));
  floor.rotation.x = -Math.PI * 0.5;
  floor.receiveShadow = true;
  scene.add(floor);



  // Shared materials
  const metalMat = createToonMaterial('#B5C0CC', { map: createTexture('brushedMetal', { repeatX: 2, repeatY: 2 }) });
  const darkMetalMat = createToonMaterial('#3B434F');
  const redMachineMat = createToonMaterial('#D94336');
  const goldMat = createToonMaterial('#F5BE41');
  const graphiteMat = createToonMaterial('#2D3138');
  const yellowCloudyMat = createToonMaterial('#E5C76B');
  const foggyMat = createToonMaterial('#C8D6DF');
  const diamondMat = createToonMaterial('#C4F2FF');
  const brightWhiteMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });

  // ================= BEAT 1: FAKE GLASS GEM SHATTERS (0.00 - 6.20s) =================
  const b1 = new THREE.Group();
  const fakeGlassGem = createDiamondMesh(0.75, createToonMaterial('#A9E2F8'));
  fakeGlassGem.position.set(0, 2.2, 0);
  b1.add(fakeGlassGem);
  const shatterBurst = createShatterBurst({
    preset: 'crystal',
    position: [0, 0.52, 0],
    worldFloorY: 0.02,
    count: 34,
    speed: 3.4,
    scale: 1.15,
  });
  b1.add(shatterBurst);
  scene.add(b1);

  // ================= BEAT 2: PENCIL -> GRAPHITE (6.20 - 11.40s) =================
  const b2 = new THREE.Group();
  // Giant comic yellow hexagonal pencil split open to reveal pure black graphite core!
  const pencilGroup = new THREE.Group();
  const woodBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.6, 6), createToonMaterial('#F5B82E'));
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.38, 12), metalMat);
  ferrule.position.y = 1.48;
  const eraser = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.42, 12), createToonMaterial('#F28482'));
  eraser.position.y = 1.86;
  const coneWood = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 6), createToonMaterial('#E6C29F'));
  coneWood.rotation.x = Math.PI;
  coneWood.position.y = -1.66;
  const tipLead = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.25, 6), graphiteMat);
  tipLead.rotation.x = Math.PI;
  tipLead.position.y = -1.96;
  pencilGroup.add(woodBody, ferrule, eraser, coneWood, tipLead);
  pencilGroup.position.set(-0.9, 1.8, 0);
  pencilGroup.rotation.z = -0.35;

  // Hero pure black graphite cylinder + crystalline carbon chunks on pedestal
  const graphitePedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.22, 16), darkMetalMat);
  graphitePedestal.position.set(0.65, 0.11, 0);
  const graphiteBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.25, 6), graphiteMat);
  graphiteBlock.position.set(0.65, 0.85, 0);
  const chunk1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), graphiteMat);
  chunk1.position.set(1.22, 0.42, 0.35);
  const chunk2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), graphiteMat);
  chunk2.position.set(0.12, 0.36, 0.55);
  b2.add(pencilGroup, graphitePedestal, graphiteBlock, chunk1, chunk2);
  scene.add(b2);

  // ================= BEAT 3: SNAP GRAPHITE + CAPSULE & SEED CRYSTAL (11.40 - 20.20s) =================
  const b3 = new THREE.Group();
  // Snapping graphite rod (2 halves)
  const rodL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.1, 6), graphiteMat);
  const rodR = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.1, 6), graphiteMat);
  rodL.rotation.z = Math.PI * 0.5;
  rodR.rotation.z = Math.PI * 0.5;
  b3.add(rodL, rodR);

  // Metal growth capsule (open hollow steel cup + lid)
  const capsuleGroup = new THREE.Group();
  const capBase = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.86, 1.15, 20), metalMat);
  capBase.position.y = 0.58;
  const capCavity = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.22, 20), graphiteMat);
  capCavity.position.y = 1.08;
  const capLid = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.24, 20), darkMetalMat);
  capLid.position.y = 2.6;
  const seedCrystal = createDiamondMesh(0.24, diamondMat);
  seedCrystal.position.set(0, 2.3, 0);
  capsuleGroup.add(capBase, capCavity, capLid, seedCrystal);
  b3.add(capsuleGroup);
  scene.add(b3);

  // ================= BEAT 4: HYDRAULIC DIAMOND PRESS (20.20 - 29.80s) =================
  const b4 = new THREE.Group();
  const pressBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.45, 2.2), darkMetalMat);
  pressBase.position.y = 0.225;
  const pressTop = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.55, 2.2), redMachineMat);
  pressTop.position.y = 3.85;
  b4.add(pressBase, pressTop);

  // 4 thick chrome hydraulic pillars
  for (const sx of [-1.1, 1.1]) {
    for (const sz of [-0.78, 0.78]) {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.6, 12), metalMat);
      pil.position.set(sx, 2.0, sz);
      b4.add(pil);
    }
  }
  // Moving hydraulic ram piston + platen
  const ramGroup = new THREE.Group();
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.8, 16), metalMat);
  piston.position.y = 1.0;
  const platen = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.34, 1.6), redMachineMat);
  ramGroup.add(piston, platen);
  ramGroup.position.y = 2.95;
  b4.add(ramGroup);

  // Pressure dial gauge on top header
  const dialRing = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.12, 18), goldMat);
  dialRing.rotation.x = Math.PI * 0.5;
  dialRing.position.set(0, 3.85, 1.12);
  const dialFace = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.14, 18), brightWhiteMat);
  dialFace.rotation.x = Math.PI * 0.5;
  dialFace.position.set(0, 3.85, 1.13);
  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, 3.85, 1.22);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.04), redMachineMat);
  needle.position.y = 0.10;
  needlePivot.add(needle);
  b4.add(dialRing, dialFace, needlePivot);

  // Capsule sitting on press anvil
  const anvilCap = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.78, 18), metalMat);
  anvilCap.position.y = 0.84;
  b4.add(anvilCap);

  const crushDust = createRealPowder({ preset: 'dust', position: [0, 0.48, 0], count: 48, scale: 1.3 });
  b4.add(crushDust);
  scene.add(b4);

  // ================= BEAT 5: 1,500°C HPHT FURNACE CHAMBER (29.80 - 37.80s) =================
  const b5 = new THREE.Group();
  const chamberMat = darkMetalMat.clone();
  chamberMat.side = THREE.DoubleSide;
  const chamberOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.65, 2.5, 20, 1, true, Math.PI * 0.28, Math.PI * 1.44), chamberMat);
  chamberOuter.position.y = 1.35;
  const chamberBase = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.75, 0.3, 18), darkMetalMat);
  chamberBase.position.y = 0.15;
  b5.add(chamberOuter, chamberBase);

  // Glowing heating coils + molten incandescent metal core
  const coilMat = new THREE.MeshBasicMaterial({ color: '#FF6B1A' });
  for (let i = 0; i < 4; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.075, 10, 24, Math.PI * 1.35), coilMat);
    coil.rotation.x = Math.PI * 0.5;
    coil.rotation.z = -Math.PI * 0.18;
    coil.position.y = 0.65 + i * 0.45;
    b5.add(coil);
  }
  const moltenCoreMat = new THREE.MeshBasicMaterial({ color: '#FF9E22' });
  const moltenCore = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.65, 1.05, 18), moltenCoreMat);
  moltenCore.position.y = 0.88;
  b5.add(moltenCore);

  const hphtFire = createRealFire({ preset: 'campfire', position: [0, 0.38, 0.1], scale: 1.25 });
  b5.add(hphtFire);
  scene.add(b5);

  // ================= BEAT 6: CLOUDY ROCK -> LASER SAW (37.80 - 44.90s) =================
  const b6 = new THREE.Group();
  const sawTable = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 0.35, 20), darkMetalMat);
  sawTable.position.y = 0.18;
  b6.add(sawTable);

  // Rough cloudy yellow octahedron + two outer rough slabs that slice off!
  const roughGroup = new THREE.Group();
  roughGroup.position.set(0, 1.15, 0);
  const innerCutGem = createDiamondMesh(0.72, foggyMat);
  const roughLeft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), yellowCloudyMat);
  roughLeft.position.set(-0.36, 0.05, 0);
  const roughRight = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), yellowCloudyMat);
  roughRight.position.set(0.36, 0.05, 0);
  roughGroup.add(innerCutGem, roughLeft, roughRight);
  b6.add(roughGroup);

  // Overhead laser emitter head + glowing pure-light beam
  const laserHead = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.72, 12), redMachineMat);
  laserHead.position.set(0, 3.65, 0);
  const laserBeamMat = new THREE.MeshBasicMaterial({ color: '#38F9FF', transparent: true, opacity: 0.88 });
  const laserBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.6, 10), laserBeamMat);
  laserBeam.position.set(0, 2.25, 0);
  laserBeam.userData.noInk = true;
  laserBeam.userData.postInk = true;
  laserBeam.layers.set(POST_INK_LAYER);
  b6.add(laserHead, laserBeam);

  const laserSparks = createElectricSparks({ position: [0, 1.32, 0], count: 28, color: '#7DF9FF' });
  b6.add(laserSparks);
  scene.add(b6);

  // ================= BEAT 7: POLISHING WHEEL (44.90 - 52.35s) =================
  const b7 = new THREE.Group();
  const wheelStand = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 0.75, 16), darkMetalMat);
  wheelStand.position.y = 0.375;
  const ironWheel = new THREE.Group();
  ironWheel.position.y = 0.85;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.20, 28), metalMat);
  ironWheel.add(disc);
  // Radial groove bars so fast spin is clearly readable
  for (let i = 0; i < 6; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.22, 0.05), darkMetalMat);
    bar.rotation.y = (i / 6) * Math.PI;
    ironWheel.add(bar);
  }
  b7.add(wheelStand, ironWheel);

  // Mechanical dop arm holding the diamond onto the spinning wheel
  const dopArm = new THREE.Group();
  dopArm.position.set(1.5, 1.65, 0);
  const armBar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.14), redMachineMat);
  armBar.position.set(-0.55, 0.1, 0);
  armBar.rotation.z = 0.22;
  const polishDiamond = createDiamondMesh(0.54, diamondMat);
  polishDiamond.position.set(-1.15, -0.34, 0);
  polishDiamond.rotation.z = Math.PI;
  dopArm.add(armBar, polishDiamond);
  b7.add(dopArm);

  const polishSparks = createElectricSparks({ position: [0.35, 1.02, 0], count: 24, color: '#FFFFFF' });
  b7.add(polishSparks);
  scene.add(b7);

  // ================= BEAT 8: THERMAL TESTER (52.35 - 59.70s) =================
  const b8 = new THREE.Group();
  const velvetPad = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.28, 22), createToonMaterial('#253252'));
  velvetPad.position.y = 0.14;
  const testDiamond = createDiamondMesh(0.74, diamondMat);
  testDiamond.position.set(0, 0.92, 0);
  b8.add(velvetPad, testDiamond);

  // Jeweler's Thermal Tester Pen + animated LED bar
  const testerPen = new THREE.Group();
  const penBody = new THREE.Mesh(new THREE.BoxGeometry(0.54, 2.05, 0.34), darkMetalMat);
  penBody.position.y = 1.25;
  const metalTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.45, 10), createToonMaterial('#FF5A26'));
  metalTip.rotation.x = Math.PI;
  metalTip.position.y = 0.02;
  const ledMats = [];
  for (let i = 0; i < 6; i++) {
    const lm = new THREE.MeshBasicMaterial({ color: '#333A45' });
    ledMats.push(lm);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.06), lm);
    led.position.set(0, 0.72 + i * 0.20, 0.18);
    testerPen.add(led);
  }
  testerPen.add(penBody, metalTip);
  testerPen.position.set(0.85, 2.2, 0.15);
  testerPen.rotation.z = 0.38;
  b8.add(testerPen);
  scene.add(b8);

  // ================= BEAT 9: $20,000 DIAMOND PAYOFF (59.70 - 65.50s) =================
  const b9 = new THREE.Group();
  const heroStand = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 0.55, 24), createToonMaterial('#1F2B4D'));
  heroStand.position.y = 0.275;
  const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.05, 10, 28), goldMat);
  goldTrim.rotation.x = Math.PI * 0.5;
  goldTrim.position.y = 0.54;
  const heroDiamond = createDiamondMesh(1.05, diamondMat);
  heroDiamond.position.set(0, 1.85, 0);
  b9.add(heroStand, goldTrim, heroDiamond);

  // Sparkle glint stars orbiting the hero diamond
  const glints = [];
  for (let i = 0; i < 6; i++) {
    const gl = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), brightWhiteMat);
    gl.userData.noInk = true;
    b9.add(gl);
    glints.push(gl);
  }
  scene.add(b9);

  const beatGroups = [b1, b2, b3, b4, b5, b6, b7, b8, b9];
  const beatStarts = [0.0, 6.2, 11.4, 20.2, 29.8, 37.8, 44.9, 52.35, 59.7];
  const beatBgs = ['#BFE8FF', '#FFF1C9', '#DCE8F5', '#F7DFD6', '#3B1E18', '#D8F1FF', '#E6ECF5', '#D6E8F5', '#1B2848'];

  function update(t) {
    // Determine active beat index (0..8)
    let bIdx = 0;
    for (let i = beatStarts.length - 1; i >= 0; i--) {
      if (t >= beatStarts[i]) { bIdx = i; break; }
    }
    for (let i = 0; i < beatGroups.length; i++) {
      beatGroups[i].visible = (i === bIdx);
    }
    bgCol.set(beatBgs[bIdx]);
    sun.intensity = (bIdx === 4 || bIdx === 8) ? 1.75 : 2.15;

    const bt = t - beatStarts[bIdx];
    let shakeX = 0, shakeY = 0;

    if (bIdx === 0) {
      // Beat 1: Glass gem rotates, then drops & shatters at t=4.35s!
      const tDrop = 3.85;
      const tHit = 4.35;
      if (t < tDrop) {
        fakeGlassGem.visible = true;
        fakeGlassGem.position.y = 2.15 + Math.sin(t * 3.0) * 0.12;
        fakeGlassGem.rotation.y = t * 1.4;
      } else if (t < tHit) {
        fakeGlassGem.visible = true;
        const f = (t - tDrop) / (tHit - tDrop);
        fakeGlassGem.position.y = THREE.MathUtils.lerp(2.15, 0.55, f * f);
        fakeGlassGem.rotation.y = t * 2.2;
      } else {
        fakeGlassGem.visible = false;
        const st = t - tHit;
        if (st < 0.25) {
          shakeX = Math.sin(st * 85) * 0.16 * (1 - st / 0.25);
          shakeY = Math.cos(st * 70) * 0.12 * (1 - st / 0.25);
        }
      }
      shatterBurst.play(t, tHit);
    } else if (bIdx === 1) {
      // Beat 2: Pencil floats & reveals graphite block
      pencilGroup.position.y = 1.85 + Math.sin(bt * 2.6) * 0.10;
      pencilGroup.rotation.y = Math.sin(bt * 1.2) * 0.25;
      graphiteBlock.rotation.y = bt * 0.9;
    } else if (bIdx === 2) {
      // Beat 3: Graphite snaps in first 3.5s, then capsule + seed crystal drop in!
      const showSnap = bt < 3.4;
      rodL.visible = showSnap;
      rodR.visible = showSnap;
      capsuleGroup.visible = !showSnap;
      if (showSnap) {
        const snapF = THREE.MathUtils.clamp((bt - 1.8) / 0.55, 0, 1);
        rodL.position.set(-0.55 - snapF * 0.45, 1.55 - snapF * 0.2, 0);
        rodR.position.set( 0.55 + snapF * 0.45, 1.55 - snapF * 0.2, 0);
        rodL.rotation.z = Math.PI * 0.5 + snapF * 0.42;
        rodR.rotation.z = Math.PI * 0.5 - snapF * 0.42;
      } else {
        const ct = bt - 3.4;
        const dropSeed = THREE.MathUtils.clamp((ct - 1.2) / 1.4, 0, 1);
        seedCrystal.position.y = THREE.MathUtils.lerp(2.65, 1.38, dropSeed * dropSeed);
        seedCrystal.rotation.y = ct * 3.0;
        const closeLid = THREE.MathUtils.clamp((ct - 3.2) / 1.0, 0, 1);
        capLid.position.y = THREE.MathUtils.lerp(2.95, 1.28, closeLid * closeLid);
      }
    } else if (bIdx === 3) {
      // Beat 4: Massive hydraulic press rams down onto capsule!
      const ramF = THREE.MathUtils.clamp((bt - 2.8) / 2.2, 0, 1);
      const easeRam = ramF * ramF;
      ramGroup.position.y = THREE.MathUtils.lerp(2.95, 1.40, easeRam);
      anvilCap.scale.y = THREE.MathUtils.lerp(1.0, 0.72, Math.max(0, (ramF - 0.6) / 0.4));
      needlePivot.rotation.z = THREE.MathUtils.lerp(1.4, -1.8, easeRam);
      if (ramF > 0.75 && bt < 6.4) {
        shakeX = Math.sin(bt * 65) * 0.10;
        shakeY = Math.cos(bt * 58) * 0.08;
      }
      crushDust.update(Math.max(0, bt - 4.3));
    } else if (bIdx === 4) {
      // Beat 5: 1,500°C HPHT Furnace roaring!
      const glow = 0.5 + 0.5 * Math.sin(bt * 7.0);
      moltenCoreMat.color.setRGB(1.0, 0.55 + glow * 0.35, 0.12 + glow * 0.25);
      moltenCore.scale.set(1 + glow * 0.04, 1, 1 + glow * 0.04);
      hphtFire.update(t);
    } else if (bIdx === 5) {
      // Beat 6: Laser saw slices off rough yellow edges!
      const cutF = THREE.MathUtils.clamp((bt - 2.3) / 2.2, 0, 1);
      laserBeam.visible = bt > 2.0 && bt < 5.8;
      laserBeam.position.x = Math.sin(bt * 5.0) * 0.35 * (1 - cutF);
      roughLeft.position.set(-0.36 - cutF * 1.4, 0.05 - cutF * 0.85, cutF * 0.3);
      roughLeft.rotation.z = cutF * 1.2;
      roughRight.position.set( 0.36 + cutF * 1.4, 0.05 - cutF * 0.85, -cutF * 0.3);
      roughRight.rotation.z = -cutF * 1.2;
      innerCutGem.rotation.y = bt * 1.1;
      laserSparks.update(bt > 2.0 ? t : 0);
      laserSparks.visible = bt > 2.0 && bt < 5.6;
    } else if (bIdx === 6) {
      // Beat 7: Spinning polishing wheel!
      ironWheel.rotation.y = bt * 12.0;
      dopArm.position.y = 1.65 + Math.sin(bt * 16.0) * 0.02;
      polishSparks.update(t);
    } else if (bIdx === 7) {
      // Beat 8: Thermal tester probe presses to diamond -> LEDs shoot to GREEN!
      const pressF = THREE.MathUtils.clamp((bt - 1.8) / 1.4, 0, 1);
      testerPen.position.set(
        THREE.MathUtils.lerp(1.15, 0.42, pressF),
        THREE.MathUtils.lerp(2.45, 1.38, pressF),
        0.15
      );
      const ledLevel = pressF > 0.85 ? Math.min(6, Math.floor((bt - 3.0) * 6)) : 1;
      for (let i = 0; i < 6; i++) {
        if (i < ledLevel) {
          ledMats[i].color.set(i < 2 ? '#FF595E' : i < 4 ? '#FFCA3A' : '#2EC4B6');
        } else {
          ledMats[i].color.set('#333A45');
        }
      }
      testDiamond.rotation.y = bt * 0.7;
    } else {
      // Beat 9: Hero $20,000 gleaming diamond payoff!
      heroDiamond.rotation.y = bt * 1.65;
      heroDiamond.position.y = 1.85 + Math.sin(bt * 3.0) * 0.12;
      for (let i = 0; i < glints.length; i++) {
        const ang = bt * 1.8 + (i / glints.length) * Math.PI * 2;
        const r = 1.35 + Math.sin(bt * 4 + i) * 0.25;
        glints[i].position.set(Math.cos(ang) * r, 1.85 + Math.sin(bt * 3 + i * 2) * 0.75, Math.sin(ang) * r * 0.5);
        const sc = 0.5 + 0.5 * Math.sin(bt * 9 + i * 1.7);
        glints[i].scale.setScalar(0.35 + sc * 0.95);
      }
    }

    // Subtle lively camera framing per beat
    const camZoom = Math.sin(bt * 0.6) * 0.22;
    camera.position.set(Math.sin(bt * 0.45) * 0.42 + shakeX, 2.55 + shakeY, 6.45 - camZoom);
    camera.lookAt(0, 1.65, 0);
  }

  function getOverlay(t) {
    let word = '';
    for (const ch of CAPTION_CHUNKS) {
      if (t >= ch.s && t <= ch.e) {
        const words = ch.text.split(' ');
        const idx = Math.min(words.length - 1, Math.floor(((t - ch.s) / Math.max(0.05, ch.e - ch.s)) * words.length));
        word = words[idx].toUpperCase();
        break;
      }
    }
    let callout = '';
    for (const lb of CALLOUT_LABELS) {
      if (t >= lb.s && t <= lb.e) {
        callout = lb.label;
        break;
      }
    }
    return { word, callout };
  }

  update(0);
  return { update, getOverlay, readyPromise: Promise.resolve() };
}

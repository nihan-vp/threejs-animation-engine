import * as THREE from 'three';
import {
  createMetallicToonMaterial,
  createCADHatchMaterial
} from '../core/ToonStyle.js';
import { createBallisticsMaterials, createHatchedProfileMesh } from './BallisticsProps.js';

/**
 * Procedural Helical Rifling Texture (study_sheet_3 #221–#257):
 * Alternating machined steel lands & bright amber-gold spiral grooves.
 */
function createRiflingTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#9FB0BE';
  ctx.fillRect(0, 0, size, size);

  const bands = 4;
  const step = size / bands;
  for (let i = -bands; i <= bands * 2; i++) {
    const x0 = i * step;
    // Bold amber-gold spiral groove
    ctx.strokeStyle = '#E8A52E';
    ctx.lineWidth = step * 0.40;
    ctx.beginPath();
    ctx.moveTo(x0, size);
    ctx.lineTo(x0 + size, 0);
    ctx.stroke();

    // Crisp thin dark ink border along groove edges
    ctx.strokeStyle = '#1A1E24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x0 - step * 0.20, size);
    ctx.lineTo(x0 + size - step * 0.20, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x0 + step * 0.20, size);
    ctx.lineTo(x0 + size + step * 0.20, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(1.85, 0.55);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Cutaway Steel Breech, Chamber, Barrel (Smooth or Rifled), Firing Pin & Orange Extractor Claw
 * (study_sheet_2 #125–#185, study_sheet_3 #217–#297).
 * Center of chamber bore is along y = 0, x = 0 (cartridge base sits at x = 0, bullet points +X).
 */
function createExtrudedCADPart(shape, depth, bodyMat, hatchMat, uvScale = 1.45) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 }),
    bodyMat
  );
  body.position.z = -depth;
  g.add(body);

  const frontGeo = new THREE.ShapeGeometry(shape, 16);
  const pos = frontGeo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = pos.getX(i) * uvScale;
    uvs[i * 2 + 1] = pos.getY(i) * uvScale;
  }
  frontGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  const front = new THREE.Mesh(frontGeo, hatchMat);
  front.position.z = 0.004;
  g.add(front);
  return g;
}

export function createCutawayChamberAssembly(options = {}) {
  const mats = options.mats || createBallisticsMaterials();
  const barrelLen = options.barrelLen || 3.45;
  const root = new THREE.Group();
  root.name = 'CutawayChamberAssembly';

  const steelHatch = createCADHatchMaterial('steel');
  const darkHatch = createCADHatchMaterial('darkSteel');
  const steelBody = createMetallicToonMaterial('#9AA8B5', {
    shadowColor: '#768492',
    specColor: '#DCE6F0',
    specThreshold: 0.965,
    specStrength: 0.45
  });
  const darkBody = createMetallicToonMaterial('#63707D', {
    shadowColor: '#485460',
    specColor: '#9AA8B5',
    specThreshold: 0.968,
    specStrength: 0.40
  });
  const orangeMat = createMetallicToonMaterial('#F27824', {
    shadowColor: '#C95610',
    specColor: '#FFD6B0',
    specThreshold: 0.96,
    specStrength: 0.55
  });

  // 1. Sleek Extruded CAD Breech Block / Slide Face (behind x = 0)
  const bTopShape = new THREE.Shape();
  bTopShape.moveTo(-1.05, 0.075);
  bTopShape.lineTo(-0.02, 0.075);
  bTopShape.lineTo(-0.02, 0.48);
  bTopShape.lineTo(-0.92, 0.48);
  bTopShape.quadraticCurveTo(-1.05, 0.48, -1.05, 0.36);
  bTopShape.closePath();
  root.add(createExtrudedCADPart(bTopShape, 0.34, darkBody, darkHatch, 1.45));

  const bBotShape = new THREE.Shape();
  bBotShape.moveTo(-1.05, -0.44);
  bBotShape.lineTo(-0.02, -0.44);
  bBotShape.lineTo(-0.02, -0.075);
  bBotShape.lineTo(-1.05, -0.075);
  bBotShape.closePath();
  root.add(createExtrudedCADPart(bBotShape, 0.34, darkBody, darkHatch, 1.45));

  // Back wall behind firing-pin channel
  const channelBack = new THREE.Mesh(new THREE.BoxGeometry(1.03, 0.22, 0.14), darkBody);
  channelBack.position.set(-0.535, 0, -0.27);
  root.add(channelBack);

  // Firing pin sliding inside center channel (y = 0)
  const firingPin = new THREE.Group();
  const pinShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.78, 18), steelBody);
  pinShaft.rotation.z = Math.PI / 2;
  pinShaft.position.set(-0.48, 0, -0.09);
  firingPin.add(pinShaft);
  const pinTip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.048, 0.13, 18), steelBody);
  pinTip.rotation.z = -Math.PI / 2;
  pinTip.position.set(-0.04, 0, -0.09);
  firingPin.add(pinTip);
  root.add(firingPin);

  // Sleek Orange Extractor Claw hooking over top cartridge rim
  const extShape = new THREE.Shape();
  extShape.moveTo(-0.78, 0.27);
  extShape.lineTo(0.14, 0.27);
  extShape.lineTo(0.14, 0.17);
  extShape.lineTo(0.06, 0.17);
  extShape.lineTo(0.06, 0.21);
  extShape.lineTo(-0.78, 0.21);
  extShape.closePath();
  const extractor = new THREE.Mesh(
    new THREE.ExtrudeGeometry(extShape, { depth: 0.08, bevelEnabled: false }),
    orangeMat
  );
  extractor.position.set(0, 0.04, -0.07);
  root.add(extractor);

  // 2. Precision Extruded CAD Chamber & Barrel Walls (matching PistolCutaway.js)
  const topWallShape = new THREE.Shape();
  topWallShape.moveTo(0.0, 0.27);
  topWallShape.lineTo(1.02, 0.27);
  topWallShape.lineTo(1.10, 0.225);
  topWallShape.lineTo(barrelLen, 0.225);
  topWallShape.lineTo(barrelLen, 0.35);
  topWallShape.lineTo(1.22, 0.35);
  topWallShape.lineTo(1.22, 0.48);
  topWallShape.lineTo(0.0, 0.48);
  topWallShape.closePath();
  root.add(createExtrudedCADPart(topWallShape, 0.34, steelBody, steelHatch, 1.45));

  // Bottom barrel wall + smooth rounded Browning locking cam lug
  const botWallShape = new THREE.Shape();
  botWallShape.moveTo(0.0, -0.27);
  botWallShape.lineTo(1.02, -0.27);
  botWallShape.lineTo(1.10, -0.225);
  botWallShape.lineTo(barrelLen, -0.225);
  botWallShape.lineTo(barrelLen, -0.35);
  botWallShape.lineTo(1.22, -0.35);
  botWallShape.lineTo(1.14, -0.60);
  botWallShape.quadraticCurveTo(1.08, -0.74, 0.90, -0.74);
  botWallShape.lineTo(0.58, -0.74);
  botWallShape.quadraticCurveTo(0.46, -0.74, 0.40, -0.60);
  botWallShape.lineTo(0.32, -0.44);
  botWallShape.lineTo(0.0, -0.44);
  botWallShape.closePath();
  root.add(createExtrudedCADPart(botWallShape, 0.34, steelBody, steelHatch, 1.45));

  // Clean recessed Browning cam slot on lug face
  const slotShape = new THREE.Shape();
  slotShape.moveTo(0.58, -0.63);
  slotShape.lineTo(0.84, -0.63);
  slotShape.lineTo(1.02, -0.48);
  slotShape.lineTo(0.94, -0.41);
  slotShape.lineTo(0.79, -0.53);
  slotShape.lineTo(0.58, -0.53);
  slotShape.closePath();
  const camSlot = new THREE.Mesh(
    new THREE.ShapeGeometry(slotShape),
    new THREE.MeshBasicMaterial({ color: '#6E7C8A' })
  );
  camSlot.position.z = 0.010;
  root.add(camSlot);

  // 3. Concave Inner Bore Half-Shells (Switchable Smooth vs. Helically Rifled)
  const boreLen = barrelLen - 1.02;
  const smoothBoreMat = createMetallicToonMaterial('#B6C4D0', {
    shadowColor: '#8B9AA8',
    specColor: '#EBF3FA',
    specThreshold: 0.965,
    specStrength: 0.32,
    side: THREE.BackSide
  });
  const rifledBoreMat = new THREE.MeshBasicMaterial({
    map: createRiflingTexture(),
    side: THREE.BackSide
  });

  const chamberShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27, 0.27, 1.02, 28, 1, true, Math.PI / 2, Math.PI),
    smoothBoreMat
  );
  chamberShell.rotation.set(0, 0, -Math.PI / 2);
  chamberShell.position.set(0.51, 0, 0);
  root.add(chamberShell);

  const barrelBore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.225, 0.225, boreLen, 28, 1, true, Math.PI / 2, Math.PI),
    smoothBoreMat
  );
  barrelBore.rotation.set(0, 0, -Math.PI / 2);
  barrelBore.position.set(1.02 + boreLen / 2, 0, 0);
  root.add(barrelBore);

  const housingBack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, barrelLen, 24, 1, true, Math.PI / 2, Math.PI),
    steelBody
  );
  housingBack.rotation.set(0, 0, -Math.PI / 2);
  housingBack.position.set(barrelLen / 2, 0, 0);
  root.add(housingBack);

  function setRifled(enabled) {
    barrelBore.material = enabled ? rifledBoreMat : smoothBoreMat;
  }

  function setFiringPinStrike(amount01) {
    firingPin.position.x = amount01 * 0.14;
  }

  return { root, firingPin, extractor, barrelBore, setRifled, setFiringPinStrike };
}

/**
 * Live Analog Pressure Gauge with @nihanvp branding & Green/Yellow/Red Arc (study_sheet_2 #149–#169).
 */
export function createPressureGauge(options = {}) {
  const brand = options.brand || '@nihanvp';
  const mats = options.mats || createBallisticsMaterials();
  const group = new THREE.Group();
  group.name = 'PressureGauge';

  // Connecting vertical steel stem & hex collar
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.34, 18), mats.steel);
  stem.position.y = 0.17;
  group.add(stem);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.09, 6), mats.darkSteel);
  collar.position.y = 0.06;
  group.add(collar);

  // Round outer brushed-steel bezel
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 36), mats.steel);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(0, 0.72, 0);
  group.add(bezel);

  // Crisp dial face canvas texture
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Cream-white dial background
  ctx.fillStyle = '#F7F4EC';
  ctx.beginPath();
  ctx.arc(256, 256, 246, 0, Math.PI * 2);
  ctx.fill();

  // Colored pressure arc (140 deg to 400 deg => 260 deg sweep)
  const startA = (145 * Math.PI) / 180;
  const greenEnd = (250 * Math.PI) / 180;
  const yellowEnd = (325 * Math.PI) / 180;
  const redEnd = (395 * Math.PI) / 180;

  ctx.lineWidth = 42;
  ctx.strokeStyle = '#57B847';
  ctx.beginPath();
  ctx.arc(256, 256, 188, startA, greenEnd);
  ctx.stroke();

  ctx.strokeStyle = '#F4C63D';
  ctx.beginPath();
  ctx.arc(256, 256, 188, greenEnd, yellowEnd);
  ctx.stroke();

  ctx.strokeStyle = '#E63935';
  ctx.beginPath();
  ctx.arc(256, 256, 188, yellowEnd, redEnd);
  ctx.stroke();

  // Crisp black tick marks around dial
  ctx.strokeStyle = '#181B20';
  for (let i = 0; i <= 20; i++) {
    const a = startA + (i / 20) * (redEnd - startA);
    const r0 = i % 5 === 0 ? 150 : 168;
    const r1 = 212;
    ctx.lineWidth = i % 5 === 0 ? 7 : 4;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0);
    ctx.lineTo(256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1);
    ctx.stroke();
  }

  // @nihanvp brand text centered in lower dial
  ctx.fillStyle = '#181B20';
  ctx.font = '800 44px "DM Sans", "Baloo", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(brand, 256, 355);

  const dialTex = new THREE.CanvasTexture(canvas);
  dialTex.colorSpace = THREE.SRGBColorSpace;
  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.40, 36),
    new THREE.MeshBasicMaterial({ map: dialTex })
  );
  dialFace.position.set(0, 0.72, 0.074);
  dialFace.userData.noInk = true;
  group.add(dialFace);

  // Pivoting live red/black needle
  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, 0.72, 0.088);

  const nShape = new THREE.Shape();
  nShape.moveTo(-0.025, -0.05);
  nShape.lineTo(0.025, -0.05);
  nShape.lineTo(0.008, 0.31);
  nShape.lineTo(-0.008, 0.31);
  nShape.closePath();
  const needleMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(nShape),
    new THREE.MeshBasicMaterial({ color: '#181B20' })
  );
  needlePivot.add(needleMesh);

  const cap = new THREE.Mesh(
    new THREE.CircleGeometry(0.048, 20),
    new THREE.MeshBasicMaterial({ color: '#E63935' })
  );
  cap.position.z = 0.004;
  needlePivot.add(cap);
  group.add(needlePivot);

  function setPressure(norm01) {
    const p = Math.max(0, Math.min(1, norm01));
    // Sweep from lower-left (+125 deg) clockwise to lower-right (-125 deg)
    const deg = 125 - p * 250;
    needlePivot.rotation.z = (deg * Math.PI) / 180;
  }
  setPressure(0.15);

  return { group, setPressure };
}

/**
 * Chunky Ink-Outlined 3D Diagrammatic Force Arrow (Yellow, Red, Orange).
 */
export function createForceArrow3D(options = {}) {
  const color = options.color || '#FFD43B';
  const length = options.length || 0.65;
  const shaftW = options.shaftW || 0.12;
  const headW = options.headW || 0.28;
  const headL = options.headL || 0.24;
  const shaftL = Math.max(0.1, length - headL);

  const s = new THREE.Shape();
  s.moveTo(0, -shaftW / 2);
  s.lineTo(shaftL, -shaftW / 2);
  s.lineTo(shaftL, -headW / 2);
  s.lineTo(length, 0);
  s.lineTo(shaftL, headW / 2);
  s.lineTo(shaftL, shaftW / 2);
  s.lineTo(0, shaftW / 2);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: false });
  geo.translate(-length / 2, 0, -0.0225);

  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color) });
  return new THREE.Mesh(geo, mat);
}

/**
 * Tumbling American Football with White Stripes & Laces (study_sheet_3 #205–#213).
 */
export function createFootball() {
  const g = new THREE.Group();
  g.name = 'AmericanFootball';

  // Build elongated football along Y (poles at top/bottom), then rotate Z by -PI/2 so it lies horizontally!
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#9E542B';
  ctx.fillRect(0, 0, 512, 256);

  // Two crisp white rings near the two ends (poles)
  ctx.fillStyle = '#F7F4EC';
  ctx.fillRect(0, 44, 512, 18);
  ctx.fillRect(0, 194, 512, 18);

  // Crisp stitched white laces running along the equator facing camera (+Z => u=0.25 => x=128)
  ctx.fillStyle = '#F7F4EC';
  ctx.fillRect(122, 82, 12, 92);
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(102, 90 + i * 19, 52, 7);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const geo = new THREE.SphereGeometry(0.22, 28, 20);
  geo.scale(1.0, 1.68, 1.0);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex }));
  mesh.rotation.z = -Math.PI / 2;
  g.add(mesh);
  return g;
}

/**
 * Golden Double-Helix Spin Trail or Red Wobble Trail behind a flying bullet (study_sheet_3 #205–#245).
 */
export function createDottedHelixTrail(options = {}) {
  const count = options.count || 32;
  const color = options.color || '#FFD43B';
  const length = options.length || 1.35;
  const radius = options.radius || 0.18;
  const turns = options.turns || 1.6;
  const doubleHelix = options.doubleHelix !== false;

  const group = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.024, 10, 8);
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color) });

  const strands = doubleHelix ? [0, Math.PI] : [0];
  for (const phase of strands) {
    for (let i = 0; i < count; i++) {
      const u = i / count;
      const x = -u * length;
      const a = u * Math.PI * 2 * turns + phase;
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, Math.sin(a) * radius, Math.cos(a) * radius * 0.4);
      const fade = 1 - u * 0.65;
      m.scale.setScalar(fade);
      group.add(m);
    }
  }
  return group;
}

/**
 * Expressive Cartoon Blinking Eyes (study_sheet_3 #253–#277).
 */
export function createBlinkingEyes() {
  const group = new THREE.Group();
  group.name = 'BlinkingEyes';

  const scleraMat = new THREE.MeshBasicMaterial({ color: '#FAF8F2' });
  const irisMat = new THREE.MeshBasicMaterial({ color: '#4B82C4' });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#14161B' });
  const lidMat = createMetallicToonMaterial('#E8B594', {
    shadowColor: '#C99272',
    specStrength: 0.15
  });
  const browMat = new THREE.MeshBasicMaterial({ color: '#6E462C' });

  const lids = [];
  const pupils = [];

  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(side * 0.34, 0, 0);

    // Eyeball sphere
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 20), scleraMat);
    eye.add(ball);

    // Iris + Pupil + Catchlight
    const pGroup = new THREE.Group();
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.125, 24), irisMat);
    iris.position.set(0, -0.02, 0.282);
    pGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.068, 20), pupilMat);
    pupil.position.set(0, -0.02, 0.286);
    pupil.userData.noInk = true;
    pGroup.add(pupil);

    const glint = new THREE.Mesh(new THREE.CircleGeometry(0.028, 14), scleraMat);
    glint.position.set(-0.04, 0.03, 0.290);
    glint.userData.noInk = true;
    pGroup.add(glint);
    eye.add(pGroup);
    pupils.push(pGroup);

    // Animated eyelid hemisphere rotating down over eyeball
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.295, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
      lidMat
    );
    lid.rotation.x = -Math.PI * 0.55; // open by default
    eye.add(lid);
    lids.push(lid);

    // Curved cartoon eyebrow
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.28, 6, 12), browMat);
    brow.rotation.z = Math.PI / 2 - side * 0.12;
    brow.position.set(0, 0.36, 0.08);
    eye.add(brow);

    group.add(eye);
  }

  function setBlink(amount01) {
    const b = Math.max(0, Math.min(1, amount01));
    for (const lid of lids) {
      // Open (-0.55 PI) -> Closed (+0.48 PI covering full front)
      lid.rotation.x = -Math.PI * 0.55 + b * Math.PI * 1.02;
    }
  }

  return { group, setBlink, pupils };
}

/**
 * Classic Cartoon Stopwatch (study_sheet_3 #261–#269, paired with "<1 ms").
 */
export function createStopwatch() {
  const g = new THREE.Group();
  g.name = 'Stopwatch';

  const goldMat = createMetallicToonMaterial('#F2C249', {
    shadowColor: '#CC9428',
    specColor: '#FFF7D4',
    specThreshold: 0.96,
    specStrength: 0.52
  });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.09, 32), goldMat);
  body.rotation.x = Math.PI / 2;
  g.add(body);

  // Top crown stem & button
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.09, 14), goldMat);
  stem.position.y = 0.31;
  g.add(stem);
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.045, 16), goldMat);
  btn.position.y = 0.37;
  g.add(btn);

  // White face with 12 crisp ticks
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FAF8F2';
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#181B20';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.lineWidth = i % 3 === 0 ? 7 : 4;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86);
    ctx.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108);
    ctx.stroke();
  }
  const fTex = new THREE.CanvasTexture(c);
  fTex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.23, 28), new THREE.MeshBasicMaterial({ map: fTex }));
  face.position.z = 0.048;
  face.userData.noInk = true;
  g.add(face);

  // Red ticking hand
  const handPivot = new THREE.Group();
  handPivot.position.z = 0.056;
  const hand = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.18, 0.01),
    new THREE.MeshBasicMaterial({ color: '#E63935' })
  );
  hand.position.y = 0.075;
  hand.userData.noInk = true;
  handPivot.add(hand);
  g.add(handPivot);

  function setTime(angleRad) {
    handPivot.rotation.z = -angleRad;
  }
  setTime(0.35);

  return { group: g, setTime };
}

/**
 * Green Fizzy Bottle + Popping Cork (study_sheet_4 #333–#337 — OBTURATION analogy).
 */
export function createPoppingBottle() {
  const g = new THREE.Group();
  g.name = 'PoppingBottle';

  const greenGlass = createMetallicToonMaterial('#49A65C', {
    shadowColor: '#2F7D40',
    specColor: '#C9F5D2',
    specThreshold: 0.96,
    specStrength: 0.55
  });
  const corkMat = createMetallicToonMaterial('#C9975B', {
    shadowColor: '#9E703B',
    specStrength: 0.15
  });

  const pts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.25, 0.03),
    new THREE.Vector2(0.25, 0.44),
    new THREE.Vector2(0.14, 0.62),
    new THREE.Vector2(0.10, 0.72),
    new THREE.Vector2(0.10, 0.92),
    new THREE.Vector2(0.125, 0.94),
    new THREE.Vector2(0.125, 0.98),
    new THREE.Vector2(0.085, 0.98)
  ];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 28), greenGlass));

  // Tapered cork stopper
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.22, 20), corkMat);
  cork.position.y = 1.02;
  g.add(cork);

  // Fizzy orange/yellow bubbles inside & popping out
  const bubbles = [];
  const bGeo = new THREE.SphereGeometry(0.028, 10, 8);
  const bCols = ['#FFE047', '#FF8C24'];
  const bubPos = [
    [-0.10, 0.16], [0.09, 0.22], [-0.04, 0.30], [0.11, 0.36],
    [-0.11, 0.42], [0.02, 0.48], [-0.03, 0.64], [0.02, 0.78]
  ];
  bubPos.forEach(([bx, by], i) => {
    const b = new THREE.Mesh(bGeo, new THREE.MeshBasicMaterial({ color: bCols[i % 2] }));
    b.position.set(bx, by, 0.255);
    g.add(b);
    bubbles.push(b);
  });

  function setCorkPop(pop01) {
    const p = Math.max(0, Math.min(1, pop01));
    cork.position.y = 1.02 + p * 0.45;
    cork.rotation.z = -p * 0.28;
  }

  return { group: g, cork, setCorkPop };
}

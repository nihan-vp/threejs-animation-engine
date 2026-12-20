import * as THREE from 'three';
import {
  createMetallicToonMaterial,
  createCADHatchMaterial,
  createSilhouetteAura
} from '../core/ToonStyle.js';
import { createBallisticsMaterials } from './BallisticsProps.js';

/**
 * Helper: Build a thick 3D extruded CAD part with:
 * - Solid cel-shaded metallic depth/sides
 * - Crisp flat-lit +45-deg CAD hatched front cutaway face
 */
export function createExtrudedCADPart(shape, depth, bodyMat, hatchMat, uvScale = 1.65) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      curveSegments: 16
    }),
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

  return { group: g, body, front };
}

/**
 * Shared @nihanvp Suppressor & Acoustic Explainer Material Set
 */
export function createSuppressorMaterials() {
  const base = createBallisticsMaterials();
  return {
    ...base,
    tubeSteel: createMetallicToonMaterial('#BCC9D8', {
      shadowColor: '#8B9CAE',
      specColor: '#F5FAFF',
      shadowThreshold: 0.14,
      specThreshold: 0.966,
      specStrength: 0.58
    }),
    tubeInner: createMetallicToonMaterial('#738494', {
      shadowColor: '#526272',
      specColor: '#A8B8C8',
      shadowThreshold: 0.10,
      specThreshold: 0.965,
      specStrength: 0.30,
      side: THREE.BackSide
    }),
    oliveMount: createMetallicToonMaterial('#8DA758', {
      shadowColor: '#69803B',
      specColor: '#DCEBB8',
      shadowThreshold: 0.14,
      specThreshold: 0.965,
      specStrength: 0.45
    }),
    oliveHatch: createCADHatchMaterial('olive'),
    baffleSteel: createMetallicToonMaterial('#9FB0C2', {
      shadowColor: '#748698',
      specColor: '#EBF4FC',
      shadowThreshold: 0.14,
      specThreshold: 0.965,
      specStrength: 0.52
    }),
    baffleHatch: createCADHatchMaterial('steel', {
      baseColor: '#CFDCE8',
      stripeColor: '#B2C3D4'
    }),
    copperHatch: createCADHatchMaterial('copper'),
    darkHatch: createCADHatchMaterial('darkSteel'),
    redAccent: createMetallicToonMaterial('#FF4B2B', {
      shadowColor: '#CC2F16',
      specColor: '#FFD0C4',
      shadowThreshold: 0.14,
      specThreshold: 0.965,
      specStrength: 0.45
    }),
    blueAccent: createMetallicToonMaterial('#4DA6FF', {
      shadowColor: '#2B7CD4',
      specColor: '#D6ECFF',
      shadowThreshold: 0.14,
      specThreshold: 0.965,
      specStrength: 0.48
    })
  };
}

/**
 * Hero 9mm Tactical Suppressor (Solid + Precision +45-deg Hatched CAD Cutaway with 5 K-Baffles).
 * Oriented horizontally along +X:
 * - Rear mounting collar at x = -1.15
 * - Muzzle exit cap at x = +1.15
 * - Outer radius = 0.295 (total length = 2.30, diameter = 0.59)
 */
export function createSuppressorHero(mats = createSuppressorMaterials()) {
  const root = new THREE.Group();
  root.name = 'SuppressorHero';

  const R_OUT = 0.295;
  const R_IN = 0.242;
  const R_BORE = 0.088;
  const X_REAR = -1.12;
  const X_FRONT = 1.12;

  // =========================================================================
  // 1. SOLID EXTERIOR SUPPRESSOR GROUP (Beats 1, 2, 3)
  // =========================================================================
  const solidGroup = new THREE.Group();

  // Main brushed CAD steel cylindrical body (Lathe along Y, rotated -PI/2 around Z => along +X)
  const bodyPts = [
    new THREE.Vector2(0.085, -1.12),
    new THREE.Vector2(0.245, -1.12),
    new THREE.Vector2(0.265, -1.08),
    new THREE.Vector2(0.265, -0.82),
    new THREE.Vector2(0.295, -0.78),
    new THREE.Vector2(0.295, 0.98),
    new THREE.Vector2(0.275, 1.04),
    new THREE.Vector2(0.275, 1.12),
    new THREE.Vector2(0.085, 1.12),
    new THREE.Vector2(0.085, 1.02)
  ];
  const solidTube = new THREE.Mesh(new THREE.LatheGeometry(bodyPts, 40), mats.tubeSteel);
  solidTube.rotation.z = -Math.PI / 2;
  solidGroup.add(solidTube);

  // Olive tactical locking collar at rear mount
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.22, 32), mats.oliveMount);
  collar.rotation.z = -Math.PI / 2;
  collar.position.x = -0.94;
  solidGroup.add(collar);

  // Warm brass/gold thread adapter ring + decorative expansion ribs
  const brassRing = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.14, 32), mats.brassOuter);
  brassRing.rotation.z = -Math.PI / 2;
  brassRing.position.x = -1.14;
  solidGroup.add(brassRing);

  // Brass heat-dissipation rings along body for crisp visual rhythm
  for (const rx of [-0.62, 0.86]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.304, 0.304, 0.055, 36), mats.brassOuter);
    band.rotation.z = -Math.PI / 2;
    band.position.x = rx;
    solidGroup.add(band);
  }

  // Front muzzle cap ring (dark steel accent)
  const capRing = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.04, 24), mats.darkSteel);
  capRing.rotation.z = -Math.PI / 2;
  capRing.position.x = 1.12;
  solidGroup.add(capRing);

  // Recessed dark bore hole on muzzle face
  const boreHole = new THREE.Mesh(
    new THREE.CircleGeometry(0.082, 24),
    new THREE.MeshBasicMaterial({ color: '#181B22' })
  );
  boreHole.rotation.y = Math.PI / 2;
  boreHole.position.x = 1.142;
  solidGroup.add(boreHole);

  // 4 machined pin-wrench spanner holes around muzzle cap
  const holeMat = new THREE.MeshBasicMaterial({ color: '#202630' });
  for (let h = 0; h < 4; h++) {
    const ang = (h * Math.PI) / 2 + Math.PI / 4;
    const spHole = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), holeMat);
    spHole.rotation.y = Math.PI / 2;
    spHole.position.set(1.142, Math.sin(ang) * 0.19, Math.cos(ang) * 0.19);
    solidGroup.add(spHole);
  }

  // Longitudinal machined cooling flutes along main steel tube
  for (let f = 0; f < 10; f++) {
    const ang = (f / 10) * Math.PI * 2;
    const flute = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.022, 0.018), mats.baffleSteel);
    flute.position.set(0.12, Math.sin(ang) * 0.292, Math.cos(ang) * 0.292);
    flute.rotation.x = -ang;
    solidGroup.add(flute);
  }

  // Tactile machined knurling rings on olive rear locking collar
  for (const kx of [-1.01, -0.94, -0.87]) {
    const kRing = new THREE.Mesh(new THREE.CylinderGeometry(0.293, 0.293, 0.018, 28), mats.darkSteel);
    kRing.rotation.z = -Math.PI / 2;
    kRing.position.x = kx;
    solidGroup.add(kRing);
  }

  // Hexagonal wrench flats on rear brass mounting nut + thread grooves
  const hexNut = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.075, 6), mats.brassOuter);
  hexNut.rotation.z = -Math.PI / 2;
  hexNut.position.x = -1.10;
  solidGroup.add(hexNut);
  for (const tx of [-1.17, -1.20]) {
    const thRing = new THREE.Mesh(new THREE.CylinderGeometry(0.232, 0.232, 0.014, 24), mats.copper);
    thRing.rotation.z = -Math.PI / 2;
    thRing.position.x = tx;
    solidGroup.add(thRing);
  }

  // Laser-etched technical nameplate badge on front-facing side of tube
  const plateCanvas = document.createElement('canvas');
  plateCanvas.width = 256;
  plateCanvas.height = 64;
  const pCtx = plateCanvas.getContext('2d');
  pCtx.fillStyle = '#2B333E';
  pCtx.fillRect(0, 0, 256, 64);
  pCtx.strokeStyle = '#F4C444';
  pCtx.lineWidth = 4;
  pCtx.strokeRect(4, 4, 248, 56);
  pCtx.fillStyle = '#F7F9FC';
  pCtx.font = '800 28px "DM Sans", sans-serif';
  pCtx.textAlign = 'center';
  pCtx.textBaseline = 'middle';
  pCtx.fillText('9MM  @nihanvp', 128, 33);
  const plateTex = new THREE.CanvasTexture(plateCanvas);
  plateTex.colorSpace = THREE.SRGBColorSpace;
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.115),
    new THREE.MeshBasicMaterial({ map: plateTex })
  );
  plate.position.set(0.12, 0.0, 0.302);
  plate.userData.noInk = true;
  solidGroup.add(plate);

  root.add(solidGroup);

  // =========================================================================
  // 2. TRUE EXTRUDEGEOMETRY +45-DEG HATCHED CAD CUTAWAY GROUP (Beats 4 & 5)
  // =========================================================================
  const cutGroup = new THREE.Group();
  cutGroup.visible = false;

  // Concave back half-shell of main tube (interior shaded cylinder)
  const innerShell = new THREE.Mesh(
    new THREE.CylinderGeometry(R_IN, R_IN, X_FRONT - X_REAR - 0.12, 32, 1, true, Math.PI / 2, Math.PI),
    mats.tubeInner
  );
  innerShell.rotation.z = -Math.PI / 2;
  innerShell.position.x = 0.0;
  cutGroup.add(innerShell);

  // Outer back half-shell of main tube
  const outerShell = new THREE.Mesh(
    new THREE.CylinderGeometry(R_OUT, R_OUT, 1.82, 32, 1, true, Math.PI / 2, Math.PI),
    mats.tubeSteel
  );
  outerShell.rotation.z = -Math.PI / 2;
  outerShell.position.x = 0.10;
  cutGroup.add(outerShell);

  // Top & Bottom Extruded CAD Outer Tube Walls (+45-deg steel hatching!)
  const makeWallShape = (sign) => {
    const s = new THREE.Shape();
    s.moveTo(-0.82, sign * R_IN);
    s.lineTo(1.04, sign * R_IN);
    s.lineTo(1.04, sign * R_BORE);
    s.lineTo(1.13, sign * R_BORE);
    s.lineTo(1.13, sign * (R_OUT - 0.02));
    s.lineTo(1.04, sign * R_OUT);
    s.lineTo(-0.82, sign * R_OUT);
    s.closePath();
    return s;
  };
  cutGroup.add(createExtrudedCADPart(makeWallShape(1), 0.18, mats.tubeSteel, mats.steelHatch, 1.8).group);
  cutGroup.add(createExtrudedCADPart(makeWallShape(-1), 0.18, mats.tubeSteel, mats.steelHatch, 1.8).group);

  // Rear Olive Mounting Collar Cutaway Walls (+45-deg olive hatching!)
  const makeMountShape = (sign) => {
    const s = new THREE.Shape();
    s.moveTo(-1.14, sign * 0.14);
    s.lineTo(-0.82, sign * 0.14);
    s.lineTo(-0.82, sign * (R_OUT - 0.01));
    s.lineTo(-1.08, sign * (R_OUT - 0.01));
    s.lineTo(-1.14, sign * 0.24);
    s.closePath();
    return s;
  };
  cutGroup.add(createExtrudedCADPart(makeMountShape(1), 0.18, mats.oliveMount, mats.oliveHatch, 1.8).group);
  cutGroup.add(createExtrudedCADPart(makeMountShape(-1), 0.18, mats.oliveMount, mats.oliveHatch, 1.8).group);

  // Rear Brass Thread Adapter Stub (+45-deg brass hatching!)
  const makeBrassStub = (sign) => {
    const s = new THREE.Shape();
    s.moveTo(-1.42, sign * R_BORE);
    s.lineTo(-1.02, sign * R_BORE);
    s.lineTo(-1.02, sign * 0.14);
    s.lineTo(-1.42, sign * 0.14);
    s.closePath();
    return s;
  };
  cutGroup.add(createExtrudedCADPart(makeBrassStub(1), 0.16, mats.brassOuter, mats.brassHatch, 2.2).group);
  cutGroup.add(createExtrudedCADPart(makeBrassStub(-1), 0.16, mats.brassOuter, mats.brassHatch, 2.2).group);

  // 5 PRECISION K-BAFFLE CONES + BRASS SPACER RINGS (Signature visual hero!)
  const bafflePositions = [-0.48, -0.14, 0.20, 0.54, 0.84];
  const baffleCones = [];
  for (let i = 0; i < bafflePositions.length; i++) {
    const bx = bafflePositions[i];
    const bGroup = new THREE.Group();
    bGroup.position.x = bx;

    // Concave back half of K-baffle cone (Lathe half-shell)
    const conePts = [
      new THREE.Vector2(R_BORE, -0.14),
      new THREE.Vector2(R_IN - 0.004, 0.08),
      new THREE.Vector2(R_IN - 0.004, 0.12),
      new THREE.Vector2(R_BORE + 0.032, -0.095)
    ];
    const coneShell = new THREE.Mesh(
      new THREE.LatheGeometry(conePts, 28, Math.PI / 2, Math.PI),
      mats.baffleSteel
    );
    coneShell.rotation.z = -Math.PI / 2;
    bGroup.add(coneShell);

    // Top & Bottom Extruded CAD K-Baffle Cross-Section Cones (+45-deg hatching!)
    for (const sign of [1, -1]) {
      const kShape = new THREE.Shape();
      // Angled V-cone wall catching expanding gas!
      kShape.moveTo(-0.14, sign * R_BORE);
      kShape.lineTo(-0.085, sign * R_BORE);
      kShape.lineTo(0.115, sign * (R_IN - 0.004));
      kShape.lineTo(0.065, sign * (R_IN - 0.004));
      kShape.closePath();
      const kPart = createExtrudedCADPart(kShape, 0.12, mats.baffleSteel, mats.baffleHatch, 2.1);
      bGroup.add(kPart.group);

      // Warm brass spacer ring backing the baffle against the outer wall
      const spShape = new THREE.Shape();
      spShape.moveTo(0.08, sign * (R_IN - 0.042));
      spShape.lineTo(0.145, sign * (R_IN - 0.042));
      spShape.lineTo(0.145, sign * (R_IN - 0.003));
      spShape.lineTo(0.08, sign * (R_IN - 0.003));
      spShape.closePath();
      const spPart = createExtrudedCADPart(spShape, 0.12, mats.brassOuter, mats.brassHatch, 2.5);
      bGroup.add(spPart.group);
    }

    // Machined gas bleed port dimple inside each K-baffle cone
    for (const sign of [1, -1]) {
      const vent = new THREE.Mesh(
        new THREE.CircleGeometry(0.020, 12),
        new THREE.MeshBasicMaterial({ color: '#1E242C' })
      );
      vent.position.set(0.0, sign * 0.145, -0.055);
      bGroup.add(vent);
    }

    cutGroup.add(bGroup);
    baffleCones.push(bGroup);
  }

  // Dark Viton O-ring seals seated between olive collar and outer steel tube
  for (const sign of [1, -1]) {
    const oRing = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 12), mats.darkSteel);
    oRing.rotation.x = Math.PI / 2;
    oRing.position.set(-0.82, sign * 0.245, -0.08);
    cutGroup.add(oRing);
  }

  // Fine machined thread teeth along rear brass adapter bore
  for (let tIdx = 0; tIdx < 5; tIdx++) {
    const tx = -1.36 + tIdx * 0.062;
    for (const sign of [1, -1]) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.14), mats.copper);
      tooth.position.set(tx, sign * (R_BORE + 0.008), -0.07);
      cutGroup.add(tooth);
    }
  }

  root.add(cutGroup);

  // =========================================================================
  // 3. 2-LAYER EXTERNAL GOLDEN SILHOUETTE AURA (Beat 3 Reveal)
  // =========================================================================
  const auraSource = new THREE.Group();
  const auraMesh = new THREE.Mesh(new THREE.LatheGeometry(bodyPts, 36), mats.tubeSteel);
  auraMesh.rotation.z = -Math.PI / 2;
  auraSource.add(auraMesh);
  const aura = createSilhouetteAura(auraSource, {
    innerColor: '#FFE86E',
    outerColor: '#FFC938',
    innerOffset: 0.036,
    outerOffset: 0.105,
    minY: -0.36,
    maxY: 0.36
  });
  aura.setReveal(0);
  root.add(aura.group);

  function setCutaway(enabled) {
    solidGroup.visible = !enabled;
    cutGroup.visible = enabled;
  }

  return { root, solidGroup, cutGroup, baffleCones, bafflePositions, aura, setCutaway, mats };
}

/**
 * Live @nihanvp Decibel Gauge (60 dB to 170 dB) with Green / Yellow / Red Acoustic Zones!
 * Styled 1:1 after Gate3Props.createPressureGauge.
 */
export function createDecibelGauge(options = {}) {
  const brand = options.brand || '@nihanvp';
  const mats = options.mats || createSuppressorMaterials();
  const group = new THREE.Group();
  group.name = 'DecibelGauge';

  // Stem & hex collar
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.28, 18), mats.steel);
  stem.position.y = 0.14;
  group.add(stem);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 6), mats.darkSteel);
  collar.position.y = 0.05;
  group.add(collar);

  // Brushed steel circular bezel
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 36), mats.steel);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(0, 0.68, 0);
  group.add(bezel);

  // High-contrast acoustic dial face
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#F7F4EC';
  ctx.beginPath();
  ctx.arc(256, 256, 246, 0, Math.PI * 2);
  ctx.fill();

  const startA = (145 * Math.PI) / 180;
  const greenEnd = (230 * Math.PI) / 180;   // 60 - 95 dB
  const yellowEnd = (295 * Math.PI) / 180;  // 95 - 122 dB
  const redEnd = (395 * Math.PI) / 180;     // 122 - 170 dB (Jackhammer = 130 dB, Unsuppressed = 160 dB)

  ctx.lineWidth = 44;
  ctx.strokeStyle = '#57B847';
  ctx.beginPath();
  ctx.arc(256, 256, 186, startA, greenEnd);
  ctx.stroke();

  ctx.strokeStyle = '#F4C63D';
  ctx.beginPath();
  ctx.arc(256, 256, 186, greenEnd, yellowEnd);
  ctx.stroke();

  ctx.strokeStyle = '#E63935';
  ctx.beginPath();
  ctx.arc(256, 256, 186, yellowEnd, redEnd);
  ctx.stroke();

  // Crisp tick marks
  ctx.strokeStyle = '#181B20';
  for (let i = 0; i <= 22; i++) {
    const a = startA + (i / 22) * (redEnd - startA);
    const r0 = i % 5 === 0 ? 148 : 166;
    const r1 = 212;
    ctx.lineWidth = i % 5 === 0 ? 7 : 4;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0);
    ctx.lineTo(256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Crisp numeric dB scale labels around dial
  ctx.fillStyle = '#2A313C';
  ctx.font = '800 28px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [val, frac] of [['60', 0.04], ['100', 0.36], ['130', 0.64], ['160', 0.91]]) {
    const a = startA + frac * (redEnd - startA);
    ctx.fillText(val, 256 + Math.cos(a) * 124, 256 + Math.sin(a) * 124);
  }

  // Subtle diagonal glass highlight crescent
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.beginPath();
  ctx.arc(215, 198, 128, Math.PI * 1.05, Math.PI * 1.72);
  ctx.fill();

  // Bold dB badge & @nihanvp branding
  ctx.fillStyle = '#E63935';
  ctx.font = '900 50px "Baloo", "DM Sans", sans-serif';
  ctx.fillText('dB', 256, 194);

  ctx.fillStyle = '#181B20';
  ctx.font = '800 40px "DM Sans", "Baloo", sans-serif';
  ctx.fillText(brand, 256, 366);

  const dialTex = new THREE.CanvasTexture(canvas);
  dialTex.colorSpace = THREE.SRGBColorSpace;
  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.40, 36),
    new THREE.MeshBasicMaterial({ map: dialTex })
  );
  dialFace.position.set(0, 0.68, 0.074);
  dialFace.userData.noInk = true;
  group.add(dialFace);

  // Pivoting needle
  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, 0.68, 0.088);

  const nShape = new THREE.Shape();
  nShape.moveTo(-0.025, -0.05);
  nShape.lineTo(0.025, -0.05);
  nShape.lineTo(0.008, 0.31);
  nShape.lineTo(-0.008, 0.31);
  nShape.closePath();
  needlePivot.add(new THREE.Mesh(
    new THREE.ShapeGeometry(nShape),
    new THREE.MeshBasicMaterial({ color: '#181B20' })
  ));

  const cap = new THREE.Mesh(
    new THREE.CircleGeometry(0.05, 20),
    new THREE.MeshBasicMaterial({ color: '#E63935' })
  );
  cap.position.z = 0.004;
  needlePivot.add(cap);
  group.add(needlePivot);

  // 4 precision metallic rivets on bezel rim + brass stem fitting
  for (let r = 0; r < 4; r++) {
    const ra = (r * Math.PI) / 2 + Math.PI / 4;
    const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 12), mats.darkSteel);
    rivet.rotation.x = Math.PI / 2;
    rivet.position.set(Math.cos(ra) * 0.425, 0.68 + Math.sin(ra) * 0.425, 0.072);
    group.add(rivet);
  }
  const brassNut = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 6), mats.brassOuter);
  brassNut.position.y = 0.18;
  group.add(brassNut);

  function setDb(dbValue) {
    const norm = Math.max(0, Math.min(1, (dbValue - 60) / 110));
    const deg = 125 - norm * 250;
    needlePivot.rotation.z = (deg * Math.PI) / 180;
  }
  setDb(160);

  return { group, setDb };
}

/**
 * Illustrated CAD Cutaway Car Muffler Analogy Prop (Beat 4b — "slowing it down like a car muffler")
 */
export function createCarMufflerCAD(mats = createSuppressorMaterials()) {
  const g = new THREE.Group();
  g.name = 'CarMufflerCAD';

  // Inlet & outlet pipes
  const inlet = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.55, 20), mats.tubeSteel);
  inlet.rotation.z = Math.PI / 2;
  inlet.position.set(-0.78, 0.09, -0.08);
  g.add(inlet);

  const outlet = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.55, 20), mats.tubeSteel);
  outlet.rotation.z = Math.PI / 2;
  outlet.position.set(0.78, -0.09, -0.08);
  g.add(outlet);

  // Back concave chamber body
  const backBox = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.54, 0.06), mats.tubeInner);
  backBox.position.set(0, 0, -0.16);
  g.add(backBox);

  // Extruded CAD +45-deg hatched muffler outer shell frame (with interior cutout!)
  const shellShape = new THREE.Shape();
  shellShape.moveTo(-0.60, -0.30);
  shellShape.lineTo(0.60, -0.30);
  shellShape.lineTo(0.60, 0.30);
  shellShape.lineTo(-0.60, 0.30);
  shellShape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-0.52, -0.22);
  hole.lineTo(0.52, -0.22);
  hole.lineTo(0.52, 0.22);
  hole.lineTo(-0.52, 0.22);
  hole.closePath();
  shellShape.holes.push(hole);

  g.add(createExtrudedCADPart(shellShape, 0.18, mats.tubeSteel, mats.steelHatch, 1.9).group);

  // 2 Internal hatched baffle dividers inside muffler
  for (const [bx, y0, y1] of [[-0.18, -0.22, 0.10], [0.18, -0.10, 0.22]]) {
    const dShape = new THREE.Shape();
    dShape.moveTo(bx - 0.032, y0);
    dShape.lineTo(bx + 0.032, y0);
    dShape.lineTo(bx + 0.032, y1);
    dShape.lineTo(bx - 0.032, y1);
    dShape.closePath();
    g.add(createExtrudedCADPart(dShape, 0.14, mats.brassOuter, mats.brassHatch, 2.2).group);
  }

  // Stylized warm orange S-curve exhaust flow path inside muffler
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 0.09, -0.04),
    new THREE.Vector3(-0.32, 0.12, -0.04),
    new THREE.Vector3(-0.18, 0.16, -0.04),
    new THREE.Vector3(0.0, 0.0, -0.04),
    new THREE.Vector3(0.18, -0.16, -0.04),
    new THREE.Vector3(0.56, -0.09, -0.04)
  ]);
  const flowTube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 24, 0.030, 10, false),
    mats.copper
  );
  g.add(flowTube);

  // Perforated resonator hole dots along interior exhaust path
  const perfMat = new THREE.MeshBasicMaterial({ color: '#1F252D' });
  for (let p = 0; p < 7; p++) {
    const pt = curve.getPoint(0.14 + p * 0.12);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.013, 10), perfMat);
    dot.position.set(pt.x, pt.y, 0.0);
    g.add(dot);
  }

  // Rolled-seam weld flanges along top & bottom of muffler housing
  for (const sy of [-0.315, 0.315]) {
    const flange = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.028, 0.06), mats.baffleSteel);
    flange.position.set(0, sy, -0.09);
    g.add(flange);
  }

  // Twin U-bolt exhaust clamps on inlet & outlet pipes
  for (const [cx, cy] of [[-0.68, 0.09], [0.68, -0.09]]) {
    const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.05, 16), mats.brassOuter);
    clamp.rotation.z = Math.PI / 2;
    clamp.position.set(cx, cy, -0.08);
    g.add(clamp);
    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.04), mats.darkSteel);
    bolt.position.set(cx, cy + 0.11, -0.08);
    g.add(bolt);
  }

  // Welded steel exhaust hanger brackets on top
  for (const hx of [-0.36, 0.36]) {
    const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 10), mats.darkSteel);
    hanger.position.set(hx, 0.38, -0.10);
    g.add(hanger);
  }

  return g;
}

/**
 * Illustrated CAD Pneumatic Jackhammer (Beat 5 — "still as loud as a jackhammer").
 * Origin (0,0,0) is at chisel tip resting flush on workbench floor y = 0; total height ~1.58.
 */
export function createJackhammerCAD(mats = createSuppressorMaterials()) {
  const root = new THREE.Group();
  root.name = 'JackhammerCAD';

  const bodyGroup = new THREE.Group();

  // Tapered forged steel chisel bit touching floor y = 0
  const chiselTip = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.012, 0.14, 16), mats.darkSteel);
  chiselTip.position.y = 0.07;
  bodyGroup.add(chiselTip);

  const chiselShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.042, 0.42, 16), mats.tubeSteel);
  chiselShaft.position.y = 0.35;
  bodyGroup.add(chiselShaft);

  // Olive retainer chuck collar
  const chuck = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.088, 0.18, 24), mats.oliveMount);
  chuck.position.y = 0.62;
  bodyGroup.add(chuck);

  // Main bright safety-yellow pneumatic cylinder housing
  const mainCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.135, 0.56, 28), mats.yellowTool);
  mainCyl.position.y = 0.99;
  bodyGroup.add(mainCyl);

  // 3 machined steel cooling ribs around cylinder
  for (const ry of [0.84, 0.99, 1.14]) {
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.162, 0.045, 28), mats.tubeSteel);
    rib.position.y = ry;
    bodyGroup.add(rib);
  }

  // Red exhaust port muffler side-box
  const sidePort = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.14), mats.redAccent);
  sidePort.position.set(0.16, 1.02, 0);
  bodyGroup.add(sidePort);

  // Top head cap + T-handle crossbar + rubber grips
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.145, 0.14, 24), mats.darkSteel);
  cap.position.y = 1.34;
  bodyGroup.add(cap);

  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.86, 18), mats.tubeSteel);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.y = 1.44;
  bodyGroup.add(crossbar);

  for (const sx of [-0.34, 0.34]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.24, 18), mats.darkSteel);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(sx, 1.44, 0);
    bodyGroup.add(grip);
    // Ergonomic rubber grip ribs
    for (const ro of [-0.07, 0.0, 0.07]) {
      const gRib = new THREE.Mesh(new THREE.CylinderGeometry(0.059, 0.059, 0.022, 16), mats.tubeSteel);
      gRib.rotation.z = Math.PI / 2;
      gRib.position.set(sx + ro, 1.44, 0);
      bodyGroup.add(gRib);
    }
  }

  // Vertical forged tie-rod bolts flanking the yellow cylinder
  for (const tx of [-0.145, 0.145]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 10), mats.darkSteel);
    rod.position.set(tx, 0.99, 0.08);
    bodyGroup.add(rod);
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.032, 6), mats.brassOuter);
    nut.position.set(tx, 1.29, 0.08);
    bodyGroup.add(nut);
  }

  // Spring-loaded steel chisel retainer latch at the chuck nose
  const latch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.09), mats.redAccent);
  latch.position.set(-0.09, 0.56, 0.05);
  latch.rotation.z = -0.35;
  bodyGroup.add(latch);

  // Exhaust louver slots on red side muffler box
  for (const ly of [0.95, 1.02, 1.09]) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.022, 0.10), mats.darkSteel);
    slot.position.set(0.222, ly, 0);
    bodyGroup.add(slot);
  }

  // Coiled black-and-yellow compressed air hose snaking down from left air inlet onto sidewalk
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.15, 1.18, 0.0),
    new THREE.Vector3(-0.34, 1.06, -0.08),
    new THREE.Vector3(-0.44, 0.72, -0.14),
    new THREE.Vector3(-0.36, 0.36, -0.22),
    new THREE.Vector3(-0.56, 0.05, -0.28),
    new THREE.Vector3(-0.92, 0.04, -0.22)
  ]);
  const airHose = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 28, 0.024, 10, false), mats.darkSteel);
  bodyGroup.add(airHose);
  const hoseFitting = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.06, 12), mats.brassOuter);
  hoseFitting.rotation.z = Math.PI / 2;
  hoseFitting.position.set(-0.16, 1.18, 0);
  bodyGroup.add(hoseFitting);

  root.add(bodyGroup);

  function setVibrate(t, intensity = 1.0) {
    // High-frequency vertical hammering + subtle horizontal jitter
    const bounce = Math.abs(Math.sin(t * 48.0)) * 0.055 * intensity;
    bodyGroup.position.y = bounce;
    bodyGroup.rotation.z = Math.sin(t * 37.0) * 0.035 * intensity;
  }

  return { root, bodyGroup, setVibrate };
}

/**
 * 3D Extruded Curved Soundwave Arcs (for Movie "Whisper" gag & Loud 130 dB Jackhammer waves!)
 */
export function createSoundWaveArcs(options = {}) {
  const color = options.color || '#FF4B2B';
  const count = options.count || 3;
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color) });

  const arcs = [];
  for (let i = 0; i < count; i++) {
    const rIn = 0.22 + i * 0.16;
    const rOut = rIn + 0.048;
    const span = 0.68;
    const shape = new THREE.Shape();
    shape.absarc(0, 0, rOut, -span, span, false);
    shape.absarc(0, 0, rIn, span, -span, true);
    shape.closePath();

    const mesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false, curveSegments: 16 }),
      mat
    );
    mesh.position.z = -0.015;
    group.add(mesh);
    arcs.push(mesh);
  }

  function update(t, speed = 2.6) {
    for (let i = 0; i < arcs.length; i++) {
      const phase = ((t * speed) + i / arcs.length) % 1.0;
      const sc = 0.65 + phase * 0.75;
      arcs[i].scale.setScalar(sc);
      arcs[i].visible = phase < 0.92;
    }
  }

  return { group, arcs, update };
}

/**
 * Swirling Gas-Trap Baffle Flow Arrows (curved 3D arrows showing gas spiraling into baffles)
 */
export function createGasSwirlArc(color = '#FF6B2B') {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color) });

  // Curved semi-loop arc
  const rIn = 0.045;
  const rOut = 0.072;
  const s = new THREE.Shape();
  s.absarc(0, 0, rOut, -0.3, Math.PI * 1.15, false);
  s.absarc(0, 0, rIn, Math.PI * 1.15, -0.3, true);
  s.closePath();
  const arcMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false, curveSegments: 14 }),
    mat
  );
  arcMesh.position.z = -0.01;
  g.add(arcMesh);

  // Arrowhead at end of swirl
  const tri = new THREE.Shape();
  tri.moveTo(0, 0.042);
  tri.lineTo(0.068, 0);
  tri.lineTo(0, -0.042);
  tri.closePath();
  const head = new THREE.Mesh(
    new THREE.ExtrudeGeometry(tri, { depth: 0.022, bevelEnabled: false }),
    mat
  );
  head.position.set(-0.056, -0.025, -0.011);
  head.rotation.z = -Math.PI * 0.72;
  g.add(head);

  return g;
}

import * as THREE from 'three';
import {
  createMetallicToonMaterial,
  createCADHatchMaterial,
  createSilhouetteAura
} from '../core/ToonStyle.js';

/**
 * Helper: build a world-UV planar polygon in XY plane so +45-deg CAD hatch lines
 * stay uniform scale & angle across complex cutaway profiles.
 */
export function createHatchedProfileMesh(points2D, hatchMat, uvScale = 2.3) {
  const shape = new THREE.Shape();
  points2D.forEach(([x, y], i) => {
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * uvScale, pos.getY(i) * uvScale);
  }
  uv.needsUpdate = true;
  return new THREE.Mesh(geo, hatchMat);
}

/**
 * Shared @nihanvp Vector-Cel Ballistics Material Set (calibrated in Gate 1 v5).
 */
export function createBallisticsMaterials() {
  return {
    brassOuter: createMetallicToonMaterial('#F2C249', {
      shadowColor: '#CF962B',
      specColor: '#FFF7D4',
      shadowThreshold: 0.14,
      specThreshold: 0.965,
      specStrength: 0.55
    }),
    brassInner: createMetallicToonMaterial('#D99B2E', {
      shadowColor: '#B57B1C',
      specColor: '#F6CA64',
      shadowThreshold: 0.08,
      specThreshold: 0.96,
      specStrength: 0.35,
      side: THREE.BackSide
    }),
    brassHatch: createCADHatchMaterial('brass'),
    copper: createMetallicToonMaterial('#DF6A3E', {
      shadowColor: '#BA4D2A',
      specColor: '#FFD9C7',
      shadowThreshold: 0.12,
      specThreshold: 0.968,
      specStrength: 0.62
    }),
    steel: createMetallicToonMaterial('#B2C2CF', {
      shadowColor: '#8699A8',
      specColor: '#F2F8FC',
      shadowThreshold: 0.14,
      specThreshold: 0.96,
      specStrength: 0.52
    }),
    steelHatch: createCADHatchMaterial('steel'),
    darkSteel: createMetallicToonMaterial('#697B8C', {
      shadowColor: '#4B5B6B',
      specColor: '#C5D4E0',
      shadowThreshold: 0.14,
      specThreshold: 0.96,
      specStrength: 0.45
    }),
    yellowTool: createMetallicToonMaterial('#F4C63D', {
      shadowColor: '#D4A122',
      specColor: '#FFF6CC',
      shadowThreshold: 0.14,
      specThreshold: 0.965,
      specStrength: 0.48
    }),
    primerCup: createMetallicToonMaterial('#E06D53', {
      shadowColor: '#B84C35',
      specColor: '#FFBFA8',
      specThreshold: 0.96,
      specStrength: 0.4,
      side: THREE.DoubleSide
    }),
    primerCupFlat: new THREE.MeshBasicMaterial({ color: '#E06D53', side: THREE.DoubleSide }),
    primerYellow: new THREE.MeshBasicMaterial({ color: '#F7CE46' }),
    primerAnvil: createMetallicToonMaterial('#B6C1CC', {
      shadowColor: '#8B97A4',
      specColor: '#EEF5FA',
      specThreshold: 0.96,
      specStrength: 0.45,
      side: THREE.DoubleSide
    }),
    blackTrim: new THREE.MeshBasicMaterial({ color: '#22262E' })
  };
}

/**
 * Precision 9mm Luger Cartridge (switchable Solid / Cutaway, detachable Bullet & Primer, 2-layer Golden Aura).
 * Origin (0,0,0) is at the flat base of the rim; upright height spans y = 0.0 to 1.505.
 */
export function createCartridge9mm(mats = createBallisticsMaterials()) {
  const root = new THREE.Group();
  root.name = 'Cartridge9mm';

  // --- SOLID CASING GROUP ---
  const solidCasing = new THREE.Group();
  const solidPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.245, 0.0),
    new THREE.Vector2(0.258, 0.025),
    new THREE.Vector2(0.258, 0.060),
    new THREE.Vector2(0.210, 0.085),
    new THREE.Vector2(0.210, 0.130),
    new THREE.Vector2(0.255, 0.165),
    new THREE.Vector2(0.255, 0.96),
    new THREE.Vector2(0.245, 0.98),
    new THREE.Vector2(0.215, 0.98)
  ];
  solidCasing.add(new THREE.Mesh(new THREE.LatheGeometry(solidPts, 36), mats.brassOuter));
  const solidPrimerDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.012, 24), mats.primerAnvil);
  solidPrimerDisc.position.y = 0.002;
  solidCasing.add(solidPrimerDisc);
  root.add(solidCasing);

  // --- CUTAWAY CASING GROUP ---
  const cutCasing = new THREE.Group();
  const outerPts = [
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.245, 0.0),
    new THREE.Vector2(0.258, 0.025),
    new THREE.Vector2(0.258, 0.060),
    new THREE.Vector2(0.210, 0.085),
    new THREE.Vector2(0.210, 0.130),
    new THREE.Vector2(0.255, 0.165),
    new THREE.Vector2(0.255, 0.96),
    new THREE.Vector2(0.245, 0.98)
  ];
  cutCasing.add(new THREE.Mesh(new THREE.LatheGeometry(outerPts, 36, Math.PI / 2, Math.PI), mats.brassOuter));

  const innerPts = [
    new THREE.Vector2(0.036, 0.155),
    new THREE.Vector2(0.036, 0.275),
    new THREE.Vector2(0.145, 0.285),
    new THREE.Vector2(0.215, 0.345),
    new THREE.Vector2(0.215, 0.98)
  ];
  cutCasing.add(new THREE.Mesh(new THREE.LatheGeometry(innerPts, 32, Math.PI / 2, Math.PI), mats.brassInner));

  const leftProfile = [
    [-0.115, 0.0], [-0.245, 0.0], [-0.258, 0.025], [-0.258, 0.060],
    [-0.210, 0.085], [-0.210, 0.130], [-0.255, 0.165], [-0.255, 0.96],
    [-0.245, 0.98], [-0.215, 0.98], [-0.215, 0.345], [-0.145, 0.285],
    [-0.036, 0.275], [-0.036, 0.155], [-0.115, 0.155]
  ];
  const leftWall = createHatchedProfileMesh(leftProfile, mats.brassHatch, 2.3);
  leftWall.position.z = 0.001;
  cutCasing.add(leftWall);

  const rightProfile = leftProfile.map(([x, y]) => [-x, y]).reverse();
  const rightWall = createHatchedProfileMesh(rightProfile, mats.brassHatch, 2.3);
  rightWall.position.z = 0.001;
  cutCasing.add(rightWall);
  cutCasing.visible = false;
  root.add(cutCasing);

  // --- DETACHABLE CUTAWAY PRIMER ASSEMBLY ---
  const primerGroup = new THREE.Group();
  const cupOuter = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0.004), new THREE.Vector2(0.110, 0.004),
      new THREE.Vector2(0.110, 0.148), new THREE.Vector2(0.090, 0.148),
      new THREE.Vector2(0.090, 0.024), new THREE.Vector2(0.001, 0.024)
    ],
    24, Math.PI / 2, Math.PI
  );
  primerGroup.add(new THREE.Mesh(cupOuter, mats.primerCup));

  const cupCut = createHatchedProfileMesh([
    [-0.110, 0.004], [0.110, 0.004], [0.110, 0.148], [0.090, 0.148],
    [0.090, 0.024], [-0.090, 0.024], [-0.090, 0.148], [-0.110, 0.148]
  ], mats.primerCupFlat, 1.0);
  cupCut.position.z = 0.003;
  primerGroup.add(cupCut);

  const compShape = new THREE.Shape();
  compShape.moveTo(-0.088, 0.026);
  compShape.lineTo(0.088, 0.026);
  compShape.lineTo(0.088, 0.072);
  compShape.lineTo(0.0, 0.092);
  compShape.lineTo(-0.088, 0.072);
  compShape.closePath();
  const compMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(compShape, { depth: 0.04, bevelEnabled: false }),
    mats.primerYellow
  );
  compMesh.position.z = -0.036;
  primerGroup.add(compMesh);

  const anvilGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0.092), new THREE.Vector2(0.086, 0.076),
      new THREE.Vector2(0.088, 0.142), new THREE.Vector2(0.045, 0.148),
      new THREE.Vector2(0.001, 0.148)
    ],
    20, Math.PI / 2, Math.PI
  );
  primerGroup.add(new THREE.Mesh(anvilGeo, mats.primerAnvil));
  primerGroup.visible = false;
  root.add(primerGroup);

  // --- DETACHABLE COPPER FMJ BULLET ---
  const bulletGroup = new THREE.Group();
  const bulletPts = [
    new THREE.Vector2(0.001, 0.72),
    new THREE.Vector2(0.205, 0.72),
    new THREE.Vector2(0.214, 0.745),
    new THREE.Vector2(0.214, 1.12),
    new THREE.Vector2(0.198, 1.24),
    new THREE.Vector2(0.156, 1.36),
    new THREE.Vector2(0.095, 1.45),
    new THREE.Vector2(0.032, 1.495),
    new THREE.Vector2(0.001, 1.505)
  ];
  bulletGroup.add(new THREE.Mesh(new THREE.LatheGeometry(bulletPts, 36), mats.copper));
  root.add(bulletGroup);

  // 2-Layer External Golden Silhouette Aura (bound to solid casing + bullet)
  const auraSource = new THREE.Group();
  auraSource.add(solidCasing.clone());
  auraSource.add(bulletGroup.clone());
  const aura = createSilhouetteAura(auraSource, {
    innerColor: '#FFE86E',
    outerColor: '#FFC938',
    innerOffset: 0.042,
    outerOffset: 0.12,
    minY: 0.0,
    maxY: 1.54
  });
  aura.setReveal(0);
  root.add(aura.group);

  function setCutaway(enabled) {
    solidCasing.visible = !enabled;
    cutCasing.visible = enabled;
    primerGroup.visible = enabled;
  }

  return { root, solidCasing, cutCasing, bulletGroup, primerGroup, aura, setCutaway, mats };
}

/**
 * Digital Vernier Caliper (@nihanvp style — study_sheet_1 #013–#017):
 * Brushed steel vertical beam + fixed lower jaw + sliding upper jaw + yellow digital readout head.
 */
export function createDigitalCaliper(options = {}) {
  const mats = options.mats || createBallisticsMaterials();
  const brand = options.brand || '@nihanvp';
  const group = new THREE.Group();
  group.name = 'DigitalCaliper';

  // Vertical steel beam with crisp millimeter tick marks along right edge (matching image_a5b4c3.png)
  const beamCanvas = document.createElement('canvas');
  beamCanvas.width = 128;
  beamCanvas.height = 512;
  const bctx = beamCanvas.getContext('2d');
  bctx.fillStyle = '#B8C6D2';
  bctx.fillRect(0, 0, 128, 512);
  bctx.fillStyle = '#181B20';
  for (let i = 0; i < 16; i++) {
    const y = 26 + i * 30;
    const w = (i % 5 === 0) ? 58 : 34;
    bctx.fillRect(128 - w - 6, y, w, 6);
  }
  const beamTex = new THREE.CanvasTexture(beamCanvas);
  beamTex.colorSpace = THREE.SRGBColorSpace;
  const beamFrontMat = new THREE.MeshBasicMaterial({ map: beamTex });

  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(0.19, 1.38, 0.06),
    [mats.steel, mats.steel, mats.steel, mats.steel, beamFrontMat, mats.steel]
  );
  beam.position.set(0.46, 0.44, 0);
  group.add(beam);

  // Fixed lower steel jaw pointing left (-X) with crisp angled taper
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(0.56, 0.0);
  lowerShape.lineTo(-0.56, 0.0);
  lowerShape.lineTo(-0.42, -0.10);
  lowerShape.lineTo(-0.04, -0.22);
  lowerShape.lineTo(0.56, -0.22);
  lowerShape.closePath();
  const lowerJaw = new THREE.Mesh(
    new THREE.ExtrudeGeometry(lowerShape, { depth: 0.075, bevelEnabled: false }),
    mats.steel
  );
  lowerJaw.position.set(0.0, 0.0, -0.0375);
  group.add(lowerJaw);

  // Sliding unified yellow upper jaw + digital readout head (1:1 silhouette from image_a5b4c3.png!)
  const slider = new THREE.Group();

  const headShape = new THREE.Shape();
  headShape.moveTo(-0.56, 0.0);      // sharp jaw tip touching top of bullet
  headShape.lineTo(0.86, 0.0);       // bottom flat edge of yellow housing
  headShape.lineTo(0.86, 0.42);      // right vertical edge
  headShape.lineTo(0.16, 0.42);      // top flat edge of LCD block
  headShape.lineTo(0.16, 0.24);      // step down toward beak
  headShape.lineTo(-0.08, 0.24);     // shoulder
  headShape.lineTo(-0.56, 0.035);    // angled beak slope down to tip
  headShape.closePath();

  const headGeo = new THREE.ExtrudeGeometry(headShape, { depth: 0.11, bevelEnabled: false });
  const headMesh = new THREE.Mesh(headGeo, mats.yellowTool);
  headMesh.position.set(0.0, 0.0, -0.055);
  slider.add(headMesh);

  // Clean front faceplate with solid dark LCD screen + bold @nihanvp label
  const lcdCanvas = document.createElement('canvas');
  lcdCanvas.width = 512;
  lcdCanvas.height = 256;
  const ctx = lcdCanvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);
  // Crisp dark LCD bezel
  ctx.fillStyle = '#1B1E24';
  ctx.fillRect(68, 18, 396, 104);
  // Crisp bold @nihanvp brand text directly below LCD
  ctx.fillStyle = '#14161B';
  ctx.font = '800 66px "Baloo", "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(brand, 266, 192);

  const lcdTex = new THREE.CanvasTexture(lcdCanvas);
  lcdTex.colorSpace = THREE.SRGBColorSpace;
  const lcdPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 0.34),
    new THREE.MeshBasicMaterial({ map: lcdTex, transparent: true })
  );
  lcdPlane.position.set(0.51, 0.21, 0.058);
  lcdPlane.userData.noInk = true;
  slider.add(lcdPlane);

  group.add(slider);

  function setJawGap(gapWorldUnits) {
    slider.position.y = Math.max(0.05, gapWorldUnits);
  }
  setJawGap(0.43);

  return { group, slider, setJawGap };
}

/**
 * Yellow Metric Scale with Black End-Stop Brackets (study_sheet_1 #025 — "19 mm" casing measurement).
 */
export function createEndStopScale(options = {}) {
  const mats = options.mats || createBallisticsMaterials();
  const span = options.span || 0.98;
  const group = new THREE.Group();
  group.name = 'EndStopScale';

  // Yellow ruler bar with crisp bottom millimeter ticks (matching image_a60663.png)
  const rCanvas = document.createElement('canvas');
  rCanvas.width = 512;
  rCanvas.height = 128;
  const ctx = rCanvas.getContext('2d');
  ctx.fillStyle = '#F7C93B';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#181B20';
  const ticks = 20;
  for (let i = 0; i <= ticks; i++) {
    const x = 16 + (i / ticks) * (512 - 32);
    const h = i % 5 === 0 ? 54 : 28;
    const w = i % 5 === 0 ? 5 : 3.2;
    ctx.fillRect(x - w / 2, 128 - h, w, h);
  }
  const rTex = new THREE.CanvasTexture(rCanvas);
  rTex.colorSpace = THREE.SRGBColorSpace;

  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(span, 0.24, 0.042),
    [
      mats.yellowTool, mats.yellowTool, mats.yellowTool, mats.yellowTool,
      new THREE.MeshBasicMaterial({ map: rTex }),
      mats.yellowTool
    ]
  );
  bar.position.y = 0.20;
  group.add(bar);

  // Two short sleek black end-stop clips gripping only the lower half of the ruler down onto the casing ends!
  const stopGeo = new THREE.BoxGeometry(0.046, 0.22, 0.062);
  const leftStop = new THREE.Mesh(stopGeo, mats.blackTrim);
  leftStop.position.set(-span / 2 - 0.012, 0.055, 0);
  group.add(leftStop);

  const rightStop = new THREE.Mesh(stopGeo, mats.blackTrim);
  rightStop.position.set(span / 2 + 0.012, 0.055, 0);
  group.add(rightStop);

  return { group, leftStop, rightStop };
}

/**
 * Lit Wooden Matchstick (study_sheet_1 #069) with 2-layer comic flame.
 */
export function createLitMatchstick() {
  const g = new THREE.Group();
  g.name = 'LitMatchstick';

  const woodMat = createMetallicToonMaterial('#DFB57C', {
    shadowColor: '#B88D56',
    specStrength: 0.15
  });
  const headMat = createMetallicToonMaterial('#D94B38', {
    shadowColor: '#A83223',
    specStrength: 0.35
  });

  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.62, 0.055), woodMat);
  stick.position.y = -0.31;
  g.add(stick);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 12), headMat);
  head.scale.set(1.0, 1.35, 1.0);
  head.position.y = 0.03;
  g.add(head);

  // 2-layer ink-outlined teardrop comic flame
  const outerFlameShape = new THREE.Shape();
  outerFlameShape.moveTo(0, -0.02);
  outerFlameShape.bezierCurveTo(0.11, 0.04, 0.10, 0.18, 0, 0.34);
  outerFlameShape.bezierCurveTo(-0.10, 0.18, -0.11, 0.04, 0, -0.02);
  const outerFlame = new THREE.Mesh(
    new THREE.ExtrudeGeometry(outerFlameShape, { depth: 0.025, bevelEnabled: false }),
    new THREE.MeshBasicMaterial({ color: '#FF7B1C' })
  );
  outerFlame.position.set(0, 0.05, -0.012);
  g.add(outerFlame);

  const innerFlameShape = new THREE.Shape();
  innerFlameShape.moveTo(0, 0.0);
  innerFlameShape.bezierCurveTo(0.06, 0.04, 0.055, 0.12, 0, 0.21);
  innerFlameShape.bezierCurveTo(-0.055, 0.12, -0.06, 0.04, 0, 0.0);
  const innerFlame = new THREE.Mesh(
    new THREE.ExtrudeGeometry(innerFlameShape, { depth: 0.032, bevelEnabled: false }),
    new THREE.MeshBasicMaterial({ color: '#FFE454' })
  );
  innerFlame.position.set(0, 0.06, -0.016);
  innerFlame.userData.noInk = true;
  g.add(innerFlame);

  function update(t) {
    const flick = 1 + Math.sin(t * 28) * 0.08;
    outerFlame.scale.set(1 / Math.sqrt(flick), flick, 1);
    innerFlame.scale.set(1 / Math.sqrt(flick), flick * 1.04, 1);
  }

  return { group: g, update };
}

/**
 * Cartoon White Braided Fuse with Sparkling Tip (study_sheet_1 #085–#089).
 */
export function createCartoonFuse() {
  const g = new THREE.Group();
  g.name = 'CartoonFuse';

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.22, -0.06, 0),
    new THREE.Vector3(-0.46, 0.09, 0),
    new THREE.Vector3(-0.68, 0.18, 0)
  ]);
  const cordMat = createMetallicToonMaterial('#F5F2EB', {
    shadowColor: '#D6D0C4',
    specStrength: 0.1
  });
  const cord = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.036, 12, false), cordMat);
  g.add(cord);

  // Sparkling star tip
  const sparkShape = new THREE.Shape();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.11 : 0.038;
    if (i === 0) sparkShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else sparkShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  sparkShape.closePath();
  const spark = new THREE.Mesh(
    new THREE.ExtrudeGeometry(sparkShape, { depth: 0.018, bevelEnabled: false }),
    new THREE.MeshBasicMaterial({ color: '#FFE047' })
  );
  spark.position.set(-0.69, 0.19, 0);
  g.add(spark);

  function update(t) {
    spark.rotation.z = t * 8;
    const s = 0.85 + Math.sin(t * 32) * 0.2;
    spark.scale.setScalar(s);
  }

  return { group: g, update };
}

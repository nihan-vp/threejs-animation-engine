import * as THREE from 'three';
import {
  createMetallicToonMaterial,
  createCADHatchMaterial,
  setPartHighlight
} from '../core/ToonStyle.js';
import {
  createBallisticsMaterials,
  createCartridge9mm,
  createHatchedProfileMesh
} from './BallisticsProps.js';

/**
 * Crisp Helical Rifling Bore Texture (switchable between Steel-Slate default & Amber-Gold highlight).
 */
export function createRiflingBoreTexture(highlightGold = false) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = highlightGold ? '#B6C4D0' : '#C8D3DC';
  ctx.fillRect(0, 0, size, size);

  const bands = 4;
  const step = size / bands;
  for (let i = -bands; i <= bands * 2; i++) {
    const x0 = i * step;
    ctx.strokeStyle = highlightGold ? '#ECA62C' : '#586674';
    ctx.lineWidth = step * 0.42;
    ctx.beginPath();
    ctx.moveTo(x0, size);
    ctx.lineTo(x0 + size, 0);
    ctx.stroke();

    ctx.strokeStyle = '#181C22';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x0 - step * 0.21, size);
    ctx.lineTo(x0 + size - step * 0.21, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x0 + step * 0.21, size);
    ctx.lineTo(x0 + size + step * 0.21, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(2.2, 0.55);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Helper: Build a thick 3D extruded mechanical part with:
 * - Solid cel-shaded metallic outer rim/depth
 * - Crisp flat-lit +45-deg CAD hatched front cutaway face
 */
function createHatchedExtrudedPart(shape, depth, bodyMat, hatchMat, uvScale = 1.15) {
  const group = new THREE.Group();
  const extGeo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 20
  });
  const body = new THREE.Mesh(extGeo, bodyMat);
  body.position.z = -depth;
  group.add(body);

  const frontGeo = new THREE.ShapeGeometry(shape, 20);
  const pos = frontGeo.attributes.position;
  const uv = frontGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * uvScale, pos.getY(i) * uvScale);
  }
  uv.needsUpdate = true;
  const front = new THREE.Mesh(frontGeo, hatchMat);
  front.position.z = 0.004;
  group.add(front);

  return { group, body, front };
}

/**
 * Full Articulated Cutaway 9mm Semi-Auto Pistol (Glock/Browning-style matching study_sheet_4 & 5):
 * Coordinates:
 * - Chamber center sits at (0.0, 1.55, 0) with barrel extending right (+X) to x = 2.05
 * - Grip extends down-left to y = 0.0 (resting cleanly on workbench floor!)
 * - Supports full articulated cycling:
 *   `setState({ slideBack, barrelDrop, triggerPull, magRounds, slideHighlight, pinHighlight, recoilHighlight })`
 */
export function createCutawayPistol(options = {}) {
  const mats = options.mats || createBallisticsMaterials();
  const root = new THREE.Group();
  root.name = 'CutawayPistol9mm';

  // Dedicated pistol materials
  const oliveBody = createMetallicToonMaterial('#8FA363', {
    shadowColor: '#6D8047',
    specColor: '#DCE8BE',
    specThreshold: 0.965,
    specStrength: 0.25
  });
  const oliveHatch = createCADHatchMaterial('olive');

  const slideBody = createMetallicToonMaterial('#9FB0BE', {
    shadowColor: '#778998',
    specColor: '#EEF5FA',
    specThreshold: 0.96,
    specStrength: 0.45
  });
  const slideHatch = createCADHatchMaterial('steel');
  const slideYellowHatch = createCADHatchMaterial('#F7CE46', {
    baseColor: '#F7CE46',
    stripeColor: '#DFB028'
  });

  const darkFrameMat = createMetallicToonMaterial('#3B424C', {
    shadowColor: '#272C33',
    specStrength: 0.20
  });
  const magWellMat = new THREE.MeshBasicMaterial({ color: '#333942' });
  const barrelSteel = createMetallicToonMaterial('#B6C4D0', {
    shadowColor: '#8B9AA8',
    specColor: '#F2F8FC',
    specThreshold: 0.96,
    specStrength: 0.45
  });
  const barrelHatch = createCADHatchMaterial('steel');

  const orangeExtractorMat = createMetallicToonMaterial('#F27C24', {
    shadowColor: '#C45810',
    specColor: '#FFD6B0',
    specThreshold: 0.96,
    specStrength: 0.48
  });
  const blueEjectorMat = createMetallicToonMaterial('#3B8EEA', {
    shadowColor: '#2567B8',
    specColor: '#B8DBFF',
    specThreshold: 0.96,
    specStrength: 0.45
  });
  const redHighlightMat = new THREE.MeshBasicMaterial({ color: '#E63935' });
  const pinNormalMat = new THREE.MeshBasicMaterial({ color: '#586470' });
  const followerMat = new THREE.MeshBasicMaterial({ color: '#E64B35' });
  const springSteelMat = createMetallicToonMaterial('#D2DCE4', {
    shadowColor: '#98A8B6',
    specThreshold: 0.96,
    specStrength: 0.45
  });
  const springOrangeMat = new THREE.MeshBasicMaterial({ color: '#F27C24' });

  // =========================================================================
  // 1. OLIVE-GREEN HATCHED POLYMER FRAME + ERGONOMIC GRIP + TRIGGER GUARD
  // =========================================================================
  const frameGroup = new THREE.Group();
  frameGroup.name = 'PistolFrame';
  frameGroup.position.z = -0.028;

  // Main frame silhouette (outer contour with hole for trigger guard & magazine well)
  const frameShape = new THREE.Shape();
  // Start at rear tang (beavertail)
  frameShape.moveTo(-1.12, 1.38);
  frameShape.lineTo(1.98, 1.38);       // top rail line under slide
  frameShape.lineTo(1.98, 1.14);       // front dust-cover muzzle end
  frameShape.lineTo(1.78, 1.14);
  frameShape.lineTo(1.78, 1.18);       // subtle Picatinny accessory notch
  frameShape.lineTo(1.66, 1.18);
  frameShape.lineTo(1.66, 1.14);
  frameShape.lineTo(0.88, 1.14);       // bottom of dust cover
  frameShape.quadraticCurveTo(0.82, 1.14, 0.80, 1.06);
  frameShape.lineTo(0.74, 0.72);       // front of trigger guard
  frameShape.quadraticCurveTo(0.71, 0.62, 0.58, 0.62);
  frameShape.lineTo(0.06, 0.62);       // bottom of trigger guard
  frameShape.quadraticCurveTo(-0.04, 0.62, -0.07, 0.52);
  frameShape.lineTo(-0.26, 0.04);      // front strap of angled grip
  frameShape.lineTo(-1.14, 0.04);      // base of grip
  frameShape.lineTo(-0.88, 1.14);      // angled backstrap of grip
  frameShape.quadraticCurveTo(-0.86, 1.24, -1.04, 1.30);
  frameShape.quadraticCurveTo(-1.14, 1.33, -1.12, 1.38);
  frameShape.closePath();

  // Trigger guard cutout hole
  const tgHole = new THREE.Path();
  tgHole.moveTo(0.06, 0.74);
  tgHole.lineTo(0.56, 0.74);
  tgHole.quadraticCurveTo(0.64, 0.74, 0.66, 0.84);
  tgHole.lineTo(0.68, 1.02);
  tgHole.quadraticCurveTo(0.68, 1.08, 0.60, 1.08);
  tgHole.lineTo(0.06, 1.08);
  tgHole.quadraticCurveTo(-0.02, 1.08, -0.02, 1.00);
  tgHole.lineTo(-0.02, 0.82);
  tgHole.quadraticCurveTo(-0.02, 0.74, 0.06, 0.74);
  frameShape.holes.push(tgHole);

  const framePart = createHatchedExtrudedPart(frameShape, 0.34, oliveBody, oliveHatch, 1.05);
  frameGroup.add(framePart.group);

  // Recessed dark trigger-well back wall (so trigger guard isn't floating)
  // Curved black trigger inside trigger guard
  const triggerShape = new THREE.Shape();
  triggerShape.moveTo(0.24, 1.08);
  triggerShape.lineTo(0.35, 1.08);
  triggerShape.quadraticCurveTo(0.28, 0.90, 0.38, 0.77);
  triggerShape.lineTo(0.29, 0.75);
  triggerShape.quadraticCurveTo(0.18, 0.90, 0.24, 1.08);
  triggerShape.closePath();
  const triggerMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(triggerShape, { depth: 0.08, bevelEnabled: false }),
    darkFrameMat
  );
  triggerMesh.position.z = -0.18;
  frameGroup.add(triggerMesh);

  // Locking block cam pin (highlights bright RED when barrel drops & unlocks!)
  const camPin = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.14, 20), pinNormalMat);
  camPin.rotation.x = Math.PI / 2;
  camPin.position.set(0.32, 1.24, 0.02);
  frameGroup.add(camPin);

  // Blue Ejector Tooth mounted fixed on rear-left of frame
  const ejShape = new THREE.Shape();
  ejShape.moveTo(-0.88, 1.38);
  ejShape.lineTo(-0.62, 1.38);
  ejShape.lineTo(-0.62, 1.54);
  ejShape.lineTo(-0.74, 1.54);
  ejShape.lineTo(-0.80, 1.48);
  ejShape.lineTo(-0.88, 1.48);
  ejShape.closePath();
  const ejector = new THREE.Mesh(
    new THREE.ExtrudeGeometry(ejShape, { depth: 0.08, bevelEnabled: false }),
    blueEjectorMat
  );
  ejector.position.z = 0.0;
  frameGroup.add(ejector);

  // =========================================================================
  // 2. CUTAWAY MAGAZINE WELL + 6 STACKED 9MM ROUNDS + RED FOLLOWER + ZIGZAG SPRING
  // =========================================================================
  const magGroup = new THREE.Group();
  magGroup.name = 'MagazineAssembly';

  // Angled magazine housing recessed into the olive grip
  const magShape = new THREE.Shape();
  magShape.moveTo(-0.98, 0.02);
  magShape.lineTo(-0.34, 0.02);
  magShape.lineTo(-0.10, 1.38);
  magShape.lineTo(-0.74, 1.38);
  magShape.closePath();
  const magBack = new THREE.Mesh(new THREE.ShapeGeometry(magShape), magWellMat);
  magBack.position.z = 0.008;
  magGroup.add(magBack);

  // Magazine baseplate lip
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.075, 0.28), darkFrameMat);
  basePlate.position.set(-0.66, 0.0, -0.12);
  magGroup.add(basePlate);

  // 6 Stacked 9mm Cartridges inside the magazine (scaled neatly to fit grip width)
  const magRounds = [];
  for (let i = 0; i < 6; i++) {
    const r = createCartridge9mm(mats);
    r.root.scale.setScalar(0.29);
    r.root.rotation.z = -Math.PI / 2 + 0.12; // slight upward feed angle!
    magGroup.add(r.root);
    magRounds.push(r);
  }

  // Red magazine follower directly beneath the bottom cartridge
  const follower = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.055, 0.12), followerMat);
  follower.rotation.z = 0.10;
  magGroup.add(follower);

  // Zigzag silver magazine compression spring (dynamic line/tubes from baseplate to follower)
  const magSpringGroup = new THREE.Group();
  const magSpringBars = [];
  for (let i = 0; i < 7; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.024, 0.04), springSteelMat);
    magSpringGroup.add(bar);
    magSpringBars.push(bar);
  }
  magGroup.add(magSpringGroup);
  frameGroup.add(magGroup);

  root.add(frameGroup);

  // =========================================================================
  // 3. COILED RECOIL SPRING + GUIDE ROD (nested cleanly under barrel inside dust cover)
  // =========================================================================
  const recoilGroup = new THREE.Group();
  recoilGroup.name = 'RecoilSpringAssembly';
  const guideRod = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.32, 14), darkFrameMat);
  guideRod.rotation.z = Math.PI / 2;
  guideRod.position.set(1.22, 1.27, 0.015);
  recoilGroup.add(guideRod);

  // Helical coiled recoil spring rings (compress smoothly as slide moves back!)
  const coilCount = 14;
  const coils = [];
  const coilGeo = new THREE.TorusGeometry(0.056, 0.014, 8, 16);
  for (let i = 0; i < coilCount; i++) {
    const c = new THREE.Mesh(coilGeo, springSteelMat);
    c.rotation.y = Math.PI / 2;
    c.position.set(0.66 + i * 0.088, 1.27, 0.015);
    recoilGroup.add(c);
    coils.push(c);
  }
  root.add(recoilGroup);

  // =========================================================================
  // 4. PRECISION TILTING RIFLED BARREL + ROUNDED BROWNING CAM LUG
  // =========================================================================
  const barrelGroup = new THREE.Group();
  barrelGroup.name = 'TiltingBarrel';
  // Pivot near muzzle end (x = 1.92, y = 1.56) so rear breech tilts cleanly downward!
  barrelGroup.position.set(1.92, 1.56, 0);

  const bInner = new THREE.Group();
  bInner.position.set(-1.92, -1.56, 0);

  // Top barrel wall (sleek low-profile chamber hood stepping down to barrel tube)
  const bTop = new THREE.Shape();
  bTop.moveTo(-0.32, 1.66);
  bTop.lineTo(0.42, 1.66);
  bTop.lineTo(0.48, 1.64);
  bTop.lineTo(1.98, 1.64);
  bTop.lineTo(1.98, 1.72);
  bTop.lineTo(0.48, 1.72);
  bTop.lineTo(0.48, 1.78);
  bTop.lineTo(-0.32, 1.78);
  bTop.closePath();
  const bTopPart = createHatchedExtrudedPart(bTop, 0.22, barrelSteel, barrelHatch, 1.45);
  bInner.add(bTopPart.group);

  // Bottom barrel wall + sleek rounded Browning locking cam lug
  const bBot = new THREE.Shape();
  bBot.moveTo(-0.32, 1.46);
  bBot.lineTo(0.42, 1.46);
  bBot.lineTo(0.48, 1.48);
  bBot.lineTo(1.98, 1.48);
  bBot.lineTo(1.98, 1.40);
  bBot.lineTo(0.56, 1.40);
  bBot.lineTo(0.48, 1.22);
  bBot.quadraticCurveTo(0.44, 1.15, 0.34, 1.15);
  bBot.lineTo(0.14, 1.15);
  bBot.quadraticCurveTo(0.06, 1.15, 0.02, 1.24);
  bBot.lineTo(-0.04, 1.38);
  bBot.lineTo(-0.32, 1.38);
  bBot.closePath();
  const bBotPart = createHatchedExtrudedPart(bBot, 0.22, barrelSteel, barrelHatch, 1.45);
  bInner.add(bBotPart.group);

  // Smooth rounded peanut cam slot on lug
  const camSlot = new THREE.Shape();
  camSlot.moveTo(0.14, 1.22);
  camSlot.lineTo(0.32, 1.22);
  camSlot.lineTo(0.42, 1.32);
  camSlot.lineTo(0.36, 1.36);
  camSlot.lineTo(0.28, 1.28);
  camSlot.lineTo(0.14, 1.28);
  camSlot.closePath();
  const camSlotMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(camSlot),
    new THREE.MeshBasicMaterial({ color: '#697785' })
  );
  camSlotMesh.position.z = 0.008;
  bInner.add(camSlotMesh);

  // Concave rifled bore lining inside barrel
  const riflingSteelMat = new THREE.MeshBasicMaterial({
    map: createRiflingBoreTexture(false),
    side: THREE.BackSide
  });
  const riflingGoldMat = new THREE.MeshBasicMaterial({
    map: createRiflingBoreTexture(true),
    side: THREE.BackSide
  });
  const boreMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.092, 0.092, 1.56, 20, 1, true, Math.PI / 2, Math.PI),
    riflingSteelMat
  );
  boreMesh.rotation.set(0, 0, -Math.PI / 2);
  boreMesh.position.set(1.20, 1.56, -0.02);
  bInner.add(boreMesh);

  // Smooth chamber concave back-shell
  const chamberMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.105, 0.74, 20, 1, true, Math.PI / 2, Math.PI),
    new THREE.MeshBasicMaterial({ color: '#8F9EAA', side: THREE.BackSide })
  );
  chamberMesh.rotation.set(0, 0, -Math.PI / 2);
  chamberMesh.position.set(0.05, 1.56, -0.02);
  bInner.add(chamberMesh);

  barrelGroup.add(bInner);
  root.add(barrelGroup);

  // =========================================================================
  // 5. PRECISION CYCLING STEEL SLIDE + FIRING PIN + ORANGE EXTRACTOR CLAW
  // =========================================================================
  const slideGroup = new THREE.Group();
  slideGroup.name = 'PistolSlide';

  // Rear breech block of slide (x = -1.16 to -0.34)
  const slideRear = new THREE.Shape();
  slideRear.moveTo(-1.16, 1.40);
  slideRear.lineTo(-0.34, 1.40);
  slideRear.lineTo(-0.34, 1.88);
  slideRear.lineTo(-1.12, 1.88);
  slideRear.lineTo(-1.16, 1.82);
  slideRear.closePath();
  const slideRearPart = createHatchedExtrudedPart(slideRear, 0.30, slideBody, slideHatch, 1.25);
  slideGroup.add(slideRearPart.group);

  // Top front bridge of slide over barrel (x = 0.48 to 2.02 — leaving clean ejection port from -0.34 to 0.48!)
  const slideFront = new THREE.Shape();
  slideFront.moveTo(0.48, 1.74);
  slideFront.lineTo(2.02, 1.74);
  slideFront.lineTo(2.02, 1.86);
  slideFront.lineTo(1.96, 1.88);
  slideFront.lineTo(0.48, 1.88);
  slideFront.closePath();
  const slideFrontPart = createHatchedExtrudedPart(slideFront, 0.30, slideBody, slideHatch, 1.25);
  slideGroup.add(slideFrontPart.group);
  // Dark steel inner slide back-wall bridging rear block to front bridge across ejection port
  const slideBridge = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.44, 0.06), darkFrameMat);
  slideBridge.position.set(0.08, 1.64, -0.26);
  slideGroup.add(slideBridge);

  // Front muzzle cap linking top slide down to recoil spring plug
  const muzzleCap = new THREE.Shape();
  muzzleCap.moveTo(1.94, 1.20);
  muzzleCap.lineTo(2.02, 1.20);
  muzzleCap.lineTo(2.02, 1.42);
  muzzleCap.lineTo(1.94, 1.42);
  muzzleCap.closePath();
  const muzzlePart = createHatchedExtrudedPart(muzzleCap, 0.30, slideBody, slideHatch, 1.25);
  slideGroup.add(muzzlePart.group);

  // Dark firing-pin channel + steel firing pin inside rear slide
  const fpChannel = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.04), darkFrameMat);
  fpChannel.position.set(-0.74, 1.56, 0.008);
  slideGroup.add(fpChannel);

  const fpRod = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.042, 0.05), mats.steel);
  fpRod.position.set(-0.72, 1.56, 0.015);
  slideGroup.add(fpRod);

  // Rear sight notch + front sight post
  const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.16), darkFrameMat);
  rearSight.position.set(-1.02, 1.92, -0.14);
  slideGroup.add(rearSight);

  const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.07, 0.10), darkFrameMat);
  frontSight.position.set(1.92, 1.915, -0.14);
  slideGroup.add(frontSight);

  // Bright Orange Extractor Claw attached to slide hooking over chambered cartridge rim
  const extShape = new THREE.Shape();
  extShape.moveTo(-0.84, 1.72);
  extShape.lineTo(-0.22, 1.72);
  extShape.lineTo(-0.22, 1.63);
  extShape.lineTo(-0.29, 1.63);
  extShape.lineTo(-0.29, 1.67);
  extShape.lineTo(-0.84, 1.67);
  extShape.closePath();
  const extractor = new THREE.Mesh(
    new THREE.ExtrudeGeometry(extShape, { depth: 0.06, bevelEnabled: false }),
    orangeExtractorMat
  );
  extractor.position.z = -0.01;
  slideGroup.add(extractor);

  root.add(slideGroup);

  // =========================================================================
  // 6. CHAMBERED / EJECTING SPENT BRASS CASING (separate for ejection arc!)
  // =========================================================================
  const spentCasing = createCartridge9mm(mats);
  spentCasing.bulletGroup.visible = false; // empty spent brass casing!
  spentCasing.root.scale.setScalar(0.38);
  spentCasing.root.rotation.z = -Math.PI / 2;
  spentCasing.root.position.set(-0.30, 1.56, 0.01);
  root.add(spentCasing.root);

  // =========================================================================
  // 7. ARTICULATED STATE CONTROLLER
  // =========================================================================
  function setState(opts = {}) {
    const slideBack = Math.max(0, Math.min(1, opts.slideBack || 0));
    const barrelDrop = Math.max(0, Math.min(1, opts.barrelDrop || 0));
    const numMagRounds = opts.magRounds !== undefined ? opts.magRounds : 5;

    // Slide travels backward (-X) up to 0.92 units
    const sx = -slideBack * 0.92;
    slideGroup.position.x = sx;

    // Barrel recoils slightly back & rear tilts smoothly downward around muzzle pivot
    barrelGroup.position.x = 1.92 - Math.min(0.28, slideBack * 0.45);
    barrelGroup.rotation.z = barrelDrop * 0.095; // positive Z rotation drops the left (breech) end down!

    // Compress helical recoil spring smoothly toward front muzzle end
    const springStart = 0.66;
    const springEnd = 1.88 + sx;
    const span = Math.max(0.32, springEnd - springStart);
    for (let i = 0; i < coilCount; i++) {
      coils[i].position.x = springStart + (i / (coilCount - 1)) * span;
      coils[i].material = opts.recoilHighlight ? springOrangeMat : springSteelMat;
    }

    // Dynamic Part-Highlight Pulses (matching study_sheet_4 #397 & study_sheet_5 #413–473!)
    const useSlideYellow = Boolean(opts.slideHighlight);
    slideRearPart.front.material = useSlideYellow ? slideYellowHatch : slideHatch;
    slideFrontPart.front.material = useSlideYellow ? slideYellowHatch : slideHatch;
    muzzlePart.front.material = useSlideYellow ? slideYellowHatch : slideHatch;
    setPartHighlight(slideBody, useSlideYellow ? 0.65 : 0.0, '#FFD43B');

    camPin.material = opts.pinHighlight ? redHighlightMat : pinNormalMat;
    boreMesh.material = opts.riflingGold ? riflingGoldMat : riflingSteelMat;

    // Stack visible magazine cartridges + follower + zigzag compression spring
    const pitchY = 0.145;
    const topY = 1.26;
    for (let i = 0; i < 6; i++) {
      const visible = i < numMagRounds;
      magRounds[i].root.visible = visible;
      if (visible) {
        const y = topY - i * pitchY;
        // Follow grip angle (~12 deg slope)
        const x = -0.68 - (topY - y) * 0.19;
        magRounds[i].root.position.set(x, y, 0.02);
      }
    }
    const folY = topY - numMagRounds * pitchY + 0.03;
    const folX = -0.52 - (topY - folY) * 0.19;
    follower.position.set(folX, folY, 0.02);

    // Update zigzag spring bars between baseplate (y=0.06) and follower (folY - 0.04)
    const botY = 0.07;
    const spanY = Math.max(0.14, (folY - 0.04) - botY);
    for (let i = 0; i < magSpringBars.length; i++) {
      const y = botY + ((i + 0.5) / magSpringBars.length) * spanY;
      const x = -0.66 + (y - botY) * 0.19;
      magSpringBars[i].position.set(x, y, 0.02);
      magSpringBars[i].rotation.z = (i % 2 === 0 ? 1 : -1) * (spanY / 2.2);
    }

    // Optional spent casing override (attached to extractor vs flying/bouncing!)
    if (opts.spentCasingPos) {
      spentCasing.root.visible = true;
      spentCasing.root.position.set(...opts.spentCasingPos);
      spentCasing.root.rotation.z = opts.spentCasingRotZ !== undefined ? opts.spentCasingRotZ : -Math.PI / 2;
    } else if (opts.hideSpentCasing) {
      spentCasing.root.visible = false;
    } else {
      spentCasing.root.visible = true;
      spentCasing.root.position.set(-0.30 + sx, 1.56 - barrelDrop * 0.05, 0.01);
      spentCasing.root.rotation.z = -Math.PI / 2;
    }
  }

  setState({});
  return { root, frameGroup, slideGroup, barrelGroup, spentCasing, magRounds, setState };
}

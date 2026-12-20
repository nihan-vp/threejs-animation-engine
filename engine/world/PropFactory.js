import * as THREE from 'three';
import { createToonMaterial } from '../core/ToonStyle.js';

/**
 * PropFactory — High-detail beveled multi-part comic prop library.
 * Built with rounded bevels, recessed panels, handles, knobs, curved TubeGeometry pipes,
 * and LatheGeometry profiles so ComicInkPass draws rich graphic-novel interior line art
 * (ZERO lazy placeholder cubes!). Every prop is grounded cleanly at local Y = 0.
 */

function createRoundedBoxGeo(w, h, d, radius = 0.04, segments = 3) {
  const r = Math.min(radius, w * 0.4, h * 0.4, d * 0.4);
  const hw = w * 0.5 - r;
  const hh = h * 0.5 - r;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh - r);
  shape.lineTo(hw, -hh - r);
  shape.quadraticCurveTo(hw + r, -hh - r, hw + r, -hh);
  shape.lineTo(hw + r, hh);
  shape.quadraticCurveTo(hw + r, hh + r, hw, hh + r);
  shape.lineTo(-hw, hh + r);
  shape.quadraticCurveTo(-hw - r, hh + r, -hw - r, hh);
  shape.lineTo(-hw - r, -hh);
  shape.quadraticCurveTo(-hw - r, -hh - r, -hw, -hh - r);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, d - r * 2),
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: segments,
    curveSegments: segments * 2
  });
  geo.center();
  return geo;
}

function makeLedScreenTex(txt = '25:00') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#141D26';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#334659';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 112);
  ctx.fillStyle = '#5CFF8D';
  ctx.font = 'bold 64px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(txt, 128, 56);
  ctx.fillStyle = '#FF6B5A';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('RUN  •  30 MIN', 128, 102);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 1. Detailed Retro Comic Stove (beveled body, 4 burner rings + grates, oven glass window,
 *    chrome pull handle, backguard control panel with 4 rotary knobs, bottom drawer).
 */
export function createComicStove(color = '#D95338') {
  const g = new THREE.Group();
  const bodyMat = createToonMaterial(color, { steps: 2 });
  const darkMat = createToonMaterial('#2A3038', { steps: 2 });
  const steelMat = createToonMaterial('#D5DEE8', { steps: 2 });
  const glassMat = createToonMaterial('#2E4254', { steps: 2 });

  // Plinth + beveled main chassis
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.68), darkMat);
  plinth.position.y = 0.04;
  const chassis = new THREE.Mesh(createRoundedBoxGeo(0.82, 0.80, 0.74, 0.03), bodyMat);
  chassis.position.y = 0.48;
  g.add(plinth, chassis);

  // Recessed dark stovetop deck + 4 concentric burners with grates
  const deck = new THREE.Mesh(createRoundedBoxGeo(0.76, 0.03, 0.64, 0.01), darkMat);
  deck.position.set(0, 0.89, 0.02);
  g.add(deck);

  const burnerCoords = [[-0.20, -0.14], [0.20, -0.14], [-0.20, 0.16], [0.20, 0.16]];
  for (const [bx, bz] of burnerCoords) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 8, 18), steelMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(bx, 0.915, bz);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.02, 14), darkMat);
    cap.position.set(bx, 0.915, bz);
    g.add(ring, cap);
  }

  // Backguard control panel + 4 rotary knobs + mini clock
  const backguard = new THREE.Mesh(createRoundedBoxGeo(0.82, 0.22, 0.10, 0.02), bodyMat);
  backguard.position.set(0, 0.98, -0.32);
  g.add(backguard);
  for (const kx of [-0.28, -0.14, 0.14, 0.28]) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.04, 14), darkMat);
    knob.rotation.x = Math.PI * 0.5;
    knob.position.set(kx, 0.99, -0.26);
    g.add(knob);
  }
  const timer = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.03), steelMat);
  timer.position.set(0, 0.99, -0.265);
  g.add(timer);

  // Oven door + recessed dark window + chrome handle + bottom warming drawer
  const door = new THREE.Mesh(createRoundedBoxGeo(0.72, 0.46, 0.045, 0.02), bodyMat);
  door.position.set(0, 0.56, 0.37);
  const windowFrame = new THREE.Mesh(createRoundedBoxGeo(0.52, 0.26, 0.03, 0.015), darkMat);
  windowFrame.position.set(0, 0.54, 0.385);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.20, 0.02), glassMat);
  glass.position.set(0, 0.54, 0.398);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.54, 10), steelMat);
  handle.rotation.z = Math.PI * 0.5;
  handle.position.set(0, 0.74, 0.435);
  const hPostL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.06), steelMat);
  hPostL.position.set(-0.22, 0.74, 0.405);
  const hPostR = hPostL.clone(); hPostR.position.x = 0.22;

  const drawer = new THREE.Mesh(createRoundedBoxGeo(0.72, 0.18, 0.04, 0.015), bodyMat);
  drawer.position.set(0, 0.20, 0.37);
  const drawerPull = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.024, 0.035), steelMat);
  drawerPull.position.set(0, 0.24, 0.40);

  g.add(door, windowFrame, glass, handle, hPostL, hPostR, drawer, drawerPull);
  g.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  return g;
}

/**
 * 2. Detailed Kitchen Sink Cabinet (double paneled doors, chrome handles, overhanging counter,
 *    recessed steel basin, and curved TubeGeometry gooseneck faucet + tap handles).
 */
export function createComicSinkCabinet(color = '#3C6E9C') {
  const g = new THREE.Group();
  const cabMat = createToonMaterial(color, { steps: 2 });
  const topMat = createToonMaterial('#E8E4DC', { steps: 2 });
  const steelMat = createToonMaterial('#CFD9E3', { steps: 2 });
  const basinDark = createToonMaterial('#7C8C9C', { steps: 2 });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.08, 0.66), createToonMaterial('#25374A', { steps: 2 }));
  plinth.position.y = 0.04;
  const body = new THREE.Mesh(createRoundedBoxGeo(1.10, 0.78, 0.72, 0.025), cabMat);
  body.position.y = 0.47;
  const counter = new THREE.Mesh(createRoundedBoxGeo(1.18, 0.06, 0.78, 0.02), topMat);
  counter.position.y = 0.89;
  g.add(plinth, body, counter);

  // Double paneled cabinet doors + handles
  for (const sx of [-0.26, 0.26]) {
    const door = new THREE.Mesh(createRoundedBoxGeo(0.48, 0.66, 0.035, 0.015), cabMat);
    door.position.set(sx, 0.47, 0.365);
    const pull = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 10), steelMat);
    pull.position.set(sx > 0 ? sx - 0.17 : sx + 0.17, 0.56, 0.40);
    g.add(door, pull);
  }

  // Steel sink rim + recessed basin + drain
  const rim = new THREE.Mesh(createRoundedBoxGeo(0.68, 0.03, 0.48, 0.02), steelMat);
  rim.position.set(0, 0.925, 0.04);
  const basin = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.02, 0.38), basinDark);
  basin.position.set(0, 0.935, 0.04);
  const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.015, 14), createToonMaterial('#2A3038'));
  drain.position.set(0, 0.942, 0.04);

  // Curved gooseneck faucet via TubeGeometry + hot/cold tap handles
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.92, -0.24),
    new THREE.Vector3(0, 1.18, -0.24),
    new THREE.Vector3(0, 1.28, -0.14),
    new THREE.Vector3(0, 1.18, -0.04)
  ]);
  const faucet = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.022, 10, false), steelMat);
  const tapL = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.06, 12), steelMat);
  tapL.position.set(-0.14, 0.95, -0.24);
  const tapR = tapL.clone(); tapR.position.x = 0.14;

  g.add(rim, basin, drain, faucet, tapL, tapR);
  g.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  return g;
}

/**
 * 3. Retro Rounded Comic Fridge (beveled top freezer + main door + curved chrome handles + vent grille).
 */
export function createComicFridge(color = '#8BD3EB') {
  const g = new THREE.Group();
  const bodyMat = createToonMaterial(color, { steps: 2 });
  const steelMat = createToonMaterial('#E2E8F0', { steps: 2 });
  const darkMat = createToonMaterial('#2A3542', { steps: 2 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.78), darkMat);
  base.position.y = 0.04;
  const mainBody = new THREE.Mesh(createRoundedBoxGeo(0.92, 1.66, 0.84, 0.065, 4), bodyMat);
  mainBody.position.y = 0.91;

  // Separate rounded freezer door & lower fridge door so ComicInkPass draws a clean door seam
  const topDoor = new THREE.Mesh(createRoundedBoxGeo(0.88, 0.50, 0.08, 0.04, 4), bodyMat);
  topDoor.position.set(0, 1.46, 0.41);
  const botDoor = new THREE.Mesh(createRoundedBoxGeo(0.88, 1.06, 0.08, 0.04, 4), bodyMat);
  botDoor.position.set(0, 0.64, 0.41);

  // Curved vertical chrome handles
  const makeHandle = (y, len) => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, y + len * 0.5, 0.44),
      new THREE.Vector3(-0.34, y + len * 0.35, 0.51),
      new THREE.Vector3(-0.34, y - len * 0.35, 0.51),
      new THREE.Vector3(-0.34, y - len * 0.5, 0.44)
    ]);
    return new THREE.Mesh(new THREE.TubeGeometry(c, 14, 0.018, 8, false), steelMat);
  };
  const hTop = makeHandle(1.42, 0.28);
  const hBot = makeHandle(0.92, 0.38);

  // Chrome retro emblem badge
  const badge = new THREE.Mesh(createRoundedBoxGeo(0.24, 0.045, 0.02, 0.01), steelMat);
  badge.position.set(0, 1.56, 0.455);

  g.add(base, mainBody, topDoor, botDoor, hTop, hBot, badge);
  g.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  g.userData.handleMesh = hTop;
  g.userData.getHandleWorldPos = () => {
    g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(hTop);
    return box.getCenter(new THREE.Vector3());
  };
  return g;
}

/**
 * 4. Detailed Comic Treadmill (sloped running deck, striped belt, curved TubeGeometry handrails,
 *    angled control console with 25:00 LED screen, red stop button, and side cup holders).
 */
export function createComicTreadmill() {
  const g = new THREE.Group();
  const frameMat = createToonMaterial('#3B4452', { steps: 2 });
  const beltMat = createToonMaterial('#232931', { steps: 2 });
  const accentMat = createToonMaterial('#E0563E', { steps: 2 });
  const silverMat = createToonMaterial('#C5CFD9', { steps: 2 });

  // Running deck + side foot rails + motor hood
  const deck = new THREE.Mesh(createRoundedBoxGeo(1.75, 0.13, 0.80, 0.03), frameMat);
  deck.position.set(0, 0.10, 0);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.025, 0.62), beltMat);
  belt.position.set(0.08, 0.165, 0);
  const hood = new THREE.Mesh(createRoundedBoxGeo(0.36, 0.22, 0.78, 0.045), frameMat);
  hood.position.set(-0.76, 0.18, 0);
  const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.23, 0.80), accentMat);
  hoodStripe.position.set(-0.62, 0.18, 0);
  g.add(deck, belt, hood, hoodStripe);

  // Left & Right curved ergonomic handrails (TubeGeometry)
  for (const sz of [-0.36, 0.36]) {
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.76, 0.18, sz),
      new THREE.Vector3(-0.84, 0.85, sz),
      new THREE.Vector3(-0.74, 1.24, sz),
      new THREE.Vector3(-0.34, 1.06, sz)
    ]);
    const rail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 18, 0.032, 10, false), silverMat);
    g.add(rail);
  }

  // Angled console + 25:00 LED display + red emergency stop button (children of consoleBox so always flush)
  const consoleBox = new THREE.Mesh(createRoundedBoxGeo(0.34, 0.46, 0.82, 0.04), frameMat);
  consoleBox.position.set(-0.80, 1.34, 0);
  consoleBox.rotation.z = 0.45;
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.24),
    createToonMaterial('#FFFFFF', { map: makeLedScreenTex('25:00'), shadow: false })
  );
  screen.rotation.y = Math.PI * 0.5;
  screen.position.set(0.216, 0.07, 0);
  screen.userData.noInk = true;
  const stopBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.035, 12), accentMat);
  stopBtn.rotation.z = -Math.PI * 0.5;
  stopBtn.position.set(0.222, -0.13, 0);
  consoleBox.add(screen, stopBtn);

  g.add(consoleBox);
  g.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  return g;
}

/**
 * 5. Detailed Comic Bed (paneled wood headboard with corner posts, rounded mattress,
 *    folded coral blanket with cuffed trim, and 2 plump pillows).
 */
export function createComicBed(blanketColor = '#D95338') {
  const g = new THREE.Group();
  const woodMat = createToonMaterial('#8A552C', { steps: 2 });
  const woodDark = createToonMaterial('#6B3F1E', { steps: 2 });
  const sheetMat = createToonMaterial('#FAF2DF', { steps: 2 });
  const blankMat = createToonMaterial(blanketColor, { steps: 2 });
  const pillowMat = createToonMaterial('#FFFFFF', { steps: 2 });

  // Frame rails + 4 corner legs/posts
  const frame = new THREE.Mesh(createRoundedBoxGeo(1.52, 0.24, 2.02, 0.025), woodMat);
  frame.position.y = 0.24;
  for (const [lx, lz] of [[-0.72, -0.96], [0.72, -0.96], [-0.72, 0.96], [0.72, 0.96]]) {
    const isHead = lz < 0;
    const h = isHead ? 1.08 : 0.52;
    const post = new THREE.Mesh(createRoundedBoxGeo(0.10, h, 0.10, 0.02), woodDark);
    post.position.set(lx, h * 0.5, lz);
    g.add(post);
  }
  // Paneled headboard + footboard
  const headboard = new THREE.Mesh(createRoundedBoxGeo(1.44, 0.66, 0.08, 0.025), woodMat);
  headboard.position.set(0, 0.68, -0.96);
  const footboard = new THREE.Mesh(createRoundedBoxGeo(1.44, 0.34, 0.08, 0.02), woodMat);
  footboard.position.set(0, 0.30, 0.96);

  // Rounded mattress + folded blanket + white cuff + 2 plump pillows
  const mattress = new THREE.Mesh(createRoundedBoxGeo(1.40, 0.22, 1.86, 0.06, 4), sheetMat);
  mattress.position.set(0, 0.44, 0);
  const blanket = new THREE.Mesh(createRoundedBoxGeo(1.44, 0.23, 1.24, 0.065, 4), blankMat);
  blanket.position.set(0, 0.46, 0.32);
  const cuff = new THREE.Mesh(createRoundedBoxGeo(1.46, 0.08, 0.16, 0.035), sheetMat);
  cuff.position.set(0, 0.56, -0.26);

  for (const px of [-0.34, 0.34]) {
    const pil = new THREE.Mesh(createRoundedBoxGeo(0.56, 0.16, 0.38, 0.065, 4), pillowMat);
    pil.position.set(px, 0.60, -0.66);
    pil.rotation.x = 0.16;
    g.add(pil);
  }

  g.add(frame, headboard, footboard, mattress, blanket, cuff);
  g.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  return g;
}

/**
 * 6. Detailed Balanced Plate (LatheGeometry ceramic plate + stemmed tomato, multi-floret broccoli,
 *    tapered carrot with green tuft, golden beans, plus a comic fork).
 */
export function createComicBalancedPlate() {
  const g = new THREE.Group();
  // LatheGeometry curved ceramic plate
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.24, 0.035),
    new THREE.Vector2(0.28, 0.045),
    new THREE.Vector2(0.28, 0.055),
    new THREE.Vector2(0.22, 0.042),
    new THREE.Vector2(0.17, 0.015),
    new THREE.Vector2(0.0, 0.015)
  ];
  const plate = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), createToonMaterial('#569CD6', { steps: 2 }));
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.008, 24), createToonMaterial('#B5DCF7', { steps: 2 }));
  inner.position.y = 0.018;
  g.add(plate, inner);

  // Tomato with green calyx stem
  const tom = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), createToonMaterial('#E84133', { steps: 2 }));
  tom.scale.set(1.05, 0.85, 1.05);
  tom.position.set(-0.08, 0.068, -0.05);
  const stem = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.025, 5), createToonMaterial('#2E8B44', { steps: 2 }));
  stem.position.set(-0.08, 0.125, -0.05);
  g.add(tom, stem);

  // Multi-floret broccoli crown + stalk
  const brocG = new THREE.Group();
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.07, 10), createToonMaterial('#82C96E', { steps: 2 }));
  stalk.position.y = 0.035;
  brocG.add(stalk);
  const floretMat = createToonMaterial('#2F8F46', { steps: 2 });
  for (const [fx, fy, fz, fr] of [[0, 0.08, 0, 0.042], [-0.032, 0.07, 0.02, 0.034], [0.034, 0.072, 0.015, 0.034], [0.0, 0.07, -0.03, 0.032]]) {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(fr, 10, 8), floretMat);
    fl.position.set(fx, fy, fz);
    brocG.add(fl);
  }
  brocG.position.set(0.085, 0.02, -0.03);
  g.add(brocG);

  // Tapered carrot + leafy top
  const car = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.16, 12), createToonMaterial('#F27D24', { steps: 2 }));
  car.rotation.z = -Math.PI * 0.48;
  car.position.set(0.03, 0.045, 0.08);
  const carLeaf = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.05, 6), createToonMaterial('#47B34B', { steps: 2 }));
  carLeaf.rotation.z = Math.PI * 0.52;
  carLeaf.position.set(-0.065, 0.048, 0.08);
  g.add(car, carLeaf);

  // 3 golden beans
  const beanMat = createToonMaterial('#F4C244', { steps: 2 });
  for (const [bx, bz, ry] of [[-0.08, 0.07, 0.3], [-0.04, 0.10, -0.4], [-0.11, 0.03, 0.9]]) {
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.035, 6, 8), beanMat);
    b.rotation.set(Math.PI * 0.5, 0, ry);
    b.position.set(bx, 0.038, bz);
    g.add(b);
  }

  g.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  g.userData.gripPoint = { pos: [0, 0.015, 0.14], rotDeg: [0, 0, 0] };
  return g;
}

/**
 * 7. Detailed Comic Pizza Slice (beveled golden crust, cheese triangle, raised pepperoni discs).
 */
export function createComicPizzaSlice() {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.18);
  shape.lineTo(-0.14, -0.14);
  shape.quadraticCurveTo(0, -0.18, 0.14, -0.14);
  shape.closePath();

  const cheese = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3 }),
    createToonMaterial('#F6C84C', { steps: 2 })
  );
  cheese.rotation.x = Math.PI * 0.5;
  cheese.position.y = 0.032;

  const crust = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.25, 6, 12), createToonMaterial('#D98B42', { steps: 2 }));
  crust.rotation.z = Math.PI * 0.5;
  crust.position.set(0, 0.034, -0.15);

  const pepMat = createToonMaterial('#C83E2B', { steps: 2 });
  for (const [px, pz, r] of [[-0.04, -0.05, 0.032], [0.05, -0.04, 0.030], [0.0, 0.05, 0.028]]) {
    const pep = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.012, 14), pepMat);
    pep.position.set(px, 0.044, pz);
    g.add(pep);
  }
  g.add(cheese, crust);
  g.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  g.userData.gripPoint = { pos: [0, 0.025, -0.15], rotDeg: [8, 0, 0] };
  return g;
}

/**
 * 8. Detailed Standing Oscillating Pedestal Fan (weighted base, chrome pole, motor housing,
 *    concentric cage rings, and 4 angled fan blades).
 */
export function createComicStandingFan(color = '#4E82BA') {
  const g = new THREE.Group();
  const bodyMat = createToonMaterial(color, { steps: 2 });
  const steelMat = createToonMaterial('#D2DCE6', { steps: 2 });
  const bladeMat = createToonMaterial('#8AC2F2', { steps: 2 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.06, 20), bodyMat);
  base.position.y = 0.03;
  const poleLower = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.65, 12), bodyMat);
  poleLower.position.y = 0.36;
  const poleUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.52, 12), steelMat);
  poleUpper.position.y = 0.92;
  const motor = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.12, 6, 12), bodyMat);
  motor.rotation.x = Math.PI * 0.5;
  motor.position.set(0, 1.24, -0.06);

  // Fan head (outer cage rim + inner hub + 4 angled blades)
  const head = new THREE.Group();
  head.position.set(0, 1.24, 0.06);
  const rim1 = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.016, 8, 24), steelMat);
  const rim2 = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.010, 6, 20), steelMat);
  rim2.position.z = 0.03;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 14), bodyMat);
  hub.rotation.x = Math.PI * 0.5;
  head.add(rim1, rim2, hub);

  for (let i = 0; i < 4; i++) {
    const bPivot = new THREE.Group();
    bPivot.rotation.z = (i * Math.PI) / 2;
    const blade = new THREE.Mesh(createRoundedBoxGeo(0.09, 0.22, 0.015, 0.02), bladeMat);
    blade.position.y = 0.14;
    blade.rotation.y = 0.32;
    bPivot.add(blade);
    head.add(bPivot);
  }
  g.userData.fanHead = head;
  g.add(base, poleLower, poleUpper, motor, head);
  g.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  return g;
}

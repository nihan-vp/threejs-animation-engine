// HOW A PADLOCK ACTUALLY WORKS — pin-tumbler cutaway explainer (@nihanvp).
// Follows the production pipeline: contextual bench env, true ExtrudeGeometry +45° hatch
// cutaway, BuildupKit stages, shear-line alignment derived from the key profile itself
// (pins ride the key geometry — no hand-keyed positions, fully deterministic).
// Logic chain (each beat's last action causes the next):
//   hook: key arrives -> cutaway: pins assemble against springs -> key: wrong key JAMS,
//   correct key seats -> align: drivers snap level at the shear line ->
//   turn: bow+cam rotate, catch drops off the shackle flange -> open: shackle releases
//   on its captive leg, aura + confetti.
import * as THREE from 'three';
import { createCalloutPlate } from '../world/AncProps.js';
import { createExtrudedCADPart } from '../world/SuppressorProps.js';
import { createBallisticsMaterials } from '../world/BallisticsProps.js';
import { createWorkshopStudio, createDynamicShadow } from '../world/WorkshopStudio.js';
import {
  createToonMaterial, createMetallicToonMaterial,
  createCADHatchMaterial, createSilhouetteAura
} from '../core/ToonStyle.js';
import {
  pop, smoothstep, easeOut, easeOutBack,
  swapToCutaway, showPlate, createStageRunner
} from '../core/BuildupKit.js';
import { createPayoff } from '../core/PayoffFX.js';

export const episodeMeta = {
  id: 'padlock_nihanvp',
  title: 'How a Padlock Actually Works (@nihanvp)',
  fps: 30,
  durationSec: 20.0,
  width: 1080,
  height: 1920
};

// ---------------------------------------------------------------- geometry plan (section view, XY plane)
const BODY = { hw: 0.8, y0: 0.05, y1: 1.05, r: 0.12, depth: 0.42 };
const SHEAR_Y = 0.49;              // top of the plug — the line everything must meet
const PLUG = { hw: 0.7, y0: 0.21, y1: 0.49, back: 0.02, front: 0.18 };
const KEY_BOT = 0.24;              // plug floor / key strip bottom
const CH_X = [-0.52, -0.26, 0, 0.26, 0.52]; // 5 pin channels
const CH_W = 0.15;
const CH_TOP = 0.95;
const PIN_R = 0.058;
const PIN_LEN = [0.15, 0.12, 0.17, 0.13, 0.16]; // key-pin lengths → unique tooth heights
const DRIVER_LEN = 0.20;
const SPRING = { len: 0.30, r: 0.045, coils: 4, tube: 0.011 };
const KEY_START_X = -2.2;
const PIN_Z = 0.22;
const KEY_Z = 0.215;
const RISE = 0.24;                 // assembly rise height (pins push springs up)

// Key top profile (local x → top y). Seated (tx=0) each tooth top equals SHEAR_Y - PIN_LEN[i],
// so driver bottoms land exactly on the shear line — alignment is emergent, not animated.
const TOP_PTS = [
  [-0.66, 0.32], [-0.52, 0.34], [-0.39, 0.28], [-0.26, 0.37], [-0.13, 0.28],
  [0.0, 0.32], [0.13, 0.28], [0.26, 0.36], [0.39, 0.28], [0.52, 0.33],
  [0.64, 0.26], [0.72, 0.24]
];
// Wrong key: tooth 1 too low (driver 1 crosses the shear → jam) + tooth 2 too tall
// (driver 2 shoved above the line, spring crushed) — looks *almost* right, fails mechanically.
const TOP_PTS_WRONG = TOP_PTS.map(([x, y]) => {
  if (x === -0.26) return [x, y - 0.06];
  if (x === 0.0) return [x, y + 0.07];
  return [x, y];
});

function profileHeight(lx, pts = TOP_PTS) {
  if (lx <= pts[0][0] || lx >= pts[pts.length - 1][0]) return KEY_BOT;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    if (lx <= x1) return y0 + (y1 - y0) * ((lx - x0) / (x1 - x0));
  }
  return KEY_BOT;
}
const pinBottomsFor = (tx, pts = TOP_PTS) => CH_X.map((x) => profileHeight(x - tx, pts));

function roundedRectShape(x0, y0, x1, y1, r) {
  const s = new THREE.Shape();
  s.moveTo(x0 + r, y0);
  s.lineTo(x1 - r, y0);
  s.quadraticCurveTo(x1, y0, x1, y0 + r);
  s.lineTo(x1, y1 - r);
  s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0 + r, y1);
  s.quadraticCurveTo(x0, y1, x0, y1 - r);
  s.lineTo(x0, y0 + r);
  s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s;
}
const rectShape = (x0, y0, x1, y1) => {
  const s = new THREE.Shape();
  s.moveTo(x0, y0);
  s.lineTo(x1, y0);
  s.lineTo(x1, y1);
  s.lineTo(x0, y1);
  s.closePath();
  return s;
};

// Cam disc: circle with a raised lobe pointing UP at rest (rest angle 90°).
function camShape(rBase = 0.09, rLobe = 0.155, a0 = Math.PI * 0.28, a1 = Math.PI * 0.72) {
  const s = new THREE.Shape();
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const a = -Math.PI + (i / N) * Math.PI * 2;
    // lobe smoothly blended around the top (π/2)
    const d = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2));
    const inLobe = a > a0 && a < a1;
    const blend = inLobe ? Math.max(0, 1 - Math.abs(d) / ((a1 - a0) / 2 + 0.35)) : 0;
    const r = rBase + (rLobe - rBase) * smoothstep(0, 1, blend);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

export function createEpisode(engine) {
  const scene = engine.scene;
  // Gold-standard stage: neutral WorkshopStudio (warm tiles + pegboard + @nihanvp watermark)
  createWorkshopStudio(engine, { watermark: '@nihanvp', wallZ: -3.2 });

  const balls = createBallisticsMaterials();
  const steelBody = createMetallicToonMaterial('#BCC9D8', { specThreshold: 0.966, specStrength: 0.58 });
  const hatchSteel = createCADHatchMaterial('steel');
  const blueShell = createToonMaterial('#4DA6FF');
  const slotMat = new THREE.MeshBasicMaterial({ color: '#27303E' });
  const keywayMat = new THREE.MeshBasicMaterial({ color: '#222B36' });
  const lineMat = new THREE.MeshBasicMaterial({ color: '#8FF7FF', transparent: true, opacity: 0 });

  const lock = new THREE.Group();
  scene.add(lock);

  // ---------------------------------------------------------------- exterior (closed lock, hook beat)
  const exterior = new THREE.Group();
  const shell = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(-BODY.hw, BODY.y0, BODY.hw, BODY.y1, BODY.r), {
      depth: BODY.depth, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 12
    }),
    blueShell
  );
  shell.position.z = -BODY.depth / 2;
  exterior.add(shell);
  const keyhole = new THREE.Mesh(new THREE.CircleGeometry(0.08, 24), keywayMat);
  keyhole.position.set(0, 0.62, 0.234);
  exterior.add(keyhole);
  // brass escutcheon: slot bottom flush with the plug floor (KEY_BOT = 0.24)
  const escMat = createToonMaterial('#F4C444');
  const slotBack = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.46), escMat);
  slotBack.position.set(0, 0.43, 0.232);
  exterior.add(slotBack);
  const escRing = new THREE.Mesh(new THREE.RingGeometry(0.084, 0.126, 32), escMat);
  escRing.position.set(0, 0.62, 0.233);
  exterior.add(escRing);
  const keySlot = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.38), keywayMat);
  keySlot.position.set(0, 0.43, 0.235);
  exterior.add(keySlot);
  // @nihanvp face badge (branding rule: every screen carries the handle)
  const badgeCv = document.createElement('canvas');
  badgeCv.width = 256; badgeCv.height = 72;
  const bctx = badgeCv.getContext('2d');
  bctx.fillStyle = '#1E242C'; bctx.fillRect(0, 0, 256, 72);
  bctx.strokeStyle = '#F4C444'; bctx.lineWidth = 5; bctx.strokeRect(4, 4, 248, 64);
  bctx.fillStyle = '#F4C444'; bctx.font = '700 44px "DM Sans", Arial, sans-serif';
  bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
  bctx.fillText('@nihanvp', 128, 40);
  const badgeTex = new THREE.CanvasTexture(badgeCv);
  badgeTex.colorSpace = THREE.SRGBColorSpace;
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.1125), new THREE.MeshBasicMaterial({ map: badgeTex }));
  badge.position.set(0.42, 0.16, 0.2345);
  exterior.add(badge);
  // crisp cel highlight streaks (gold rule: vector-cel, never airbrushed)
  const sheenMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.5, depthWrite: false });
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.12), sheenMat);
  sheen.position.set(-0.24, 0.94, 0.236);
  sheen.rotation.z = -0.09;
  sheen.userData.noInk = true;
  exterior.add(sheen);
  const sheen2 = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.06),
    new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.42, depthWrite: false }));
  sheen2.position.set(-0.52, 0.79, 0.236);
  sheen2.rotation.z = -0.09;
  sheen2.userData.noInk = true;
  exterior.add(sheen2);
  lock.add(exterior);

  // ---------------------------------------------------------------- shackle (always present) + section stubs
  // Wide arch: legs at ±0.67 so they sit outside the pin channels (gold-standard spacing).
  const shackleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.67, 1.05, 0), new THREE.Vector3(-0.67, 1.33, 0),
    new THREE.Vector3(-0.5, 1.57, 0), new THREE.Vector3(0, 1.67, 0),
    new THREE.Vector3(0.5, 1.57, 0), new THREE.Vector3(0.67, 1.33, 0),
    new THREE.Vector3(0.67, 1.05, 0)
  ]);
  const shackleGeo = new THREE.TubeGeometry(shackleCurve, 64, 0.07, 12, false);
  const shackle = new THREE.Group();
  shackle.add(new THREE.Mesh(shackleGeo, steelBody));
  // Section-view leg stubs (children of the shackle so they move with it).
  // Right leg has the downward flange the catch holds; left leg is captive (plain).
  const stubMat = steelBody;
  const addStub = (x0, y0, x1, y1) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), stubMat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.02);
    shackle.add(m);
  };
  addStub(-0.74, 0.605, -0.6, 1.06);           // left (captive) leg
  addStub(0.6, 0.685, 0.74, 1.06);             // right leg upper
  addStub(0.52, 0.605, 0.66, 0.685);           // right leg flange (rests on the catch)
  lock.add(shackle);

  // ---------------------------------------------------------------- section (CAD cutaway)
  const section = new THREE.Group();
  const bodyPart = createExtrudedCADPart(
    roundedRectShape(-BODY.hw, BODY.y0, BODY.hw, BODY.y1, BODY.r),
    BODY.depth, steelBody, hatchSteel, 1.9
  );
  section.add(bodyPart.group);
  // keyway port through the left wall (matches the hook keyhole — consistent axis)
  const port = new THREE.Mesh(new THREE.PlaneGeometry(0.095, 0.24), keywayMat);
  port.position.set(-0.75, 0.35, 0.012);
  section.add(port);
  // pin-channel voids cut into the hatched face
  CH_X.forEach((x) => {
    const slot = new THREE.Mesh(new THREE.PlaneGeometry(CH_W, CH_TOP - SHEAR_Y), slotMat);
    slot.position.set(x, (SHEAR_Y + CH_TOP) / 2, 0.012);
    section.add(slot);
  });
  // plug (rotating core) + keyway
  const plug = new THREE.Mesh(
    new THREE.ExtrudeGeometry(rectShape(-PLUG.hw, PLUG.y0, PLUG.hw, PLUG.y1), {
      depth: PLUG.front - PLUG.back, bevelEnabled: false, curveSegments: 8
    }),
    // dark steel so the brass key + brass key pins pop against the plug (gold rule: high contrast)
    balls.darkSteel
  );
  plug.position.z = PLUG.back;
  section.add(plug);
  const keyway = new THREE.Mesh(new THREE.PlaneGeometry(0.11, PLUG.y1 - PLUG.y0), keywayMat);
  keyway.position.set(0, (PLUG.y0 + PLUG.y1) / 2, PLUG.front + 0.005);
  section.add(keyway);
  // shear-line glow strip
  const shearLine = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.018, 0.02), lineMat);
  shearLine.position.set(0, SHEAR_Y, 0.24);
  section.add(shearLine);

  // ---- plug-tail cam + catch (the actual release mechanism) ----
  // Cam sits on the plug tail; its lobe supports the catch, which carries the shackle flange.
  // Turn the bow -> cam rotates -> lobe support leaves -> catch drops -> flange free -> shackle pops.
  const camGroup = new THREE.Group();
  camGroup.position.set(0.62, 0.35, 0.195);
  const camMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(camShape(), { depth: 0.03, bevelEnabled: false, curveSegments: 16 }),
    balls.brassOuter
  );
  camGroup.add(camMesh);
  const camPin = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), keywayMat);
  camPin.position.z = 0.032;
  camGroup.add(camPin);
  section.add(camGroup);
  const catchBlock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.03), steelBody);
  catchBlock.position.set(0.59, 0.555, 0.245); // top face at 0.605 = flange underside at rest
  section.add(catchBlock);

  // Red force arrows (gold rule: bold red arrows carry the mechanism beats)
  const redMat = createToonMaterial('#FF4B2B');
  const arcArrow = new THREE.Group();
  const arcSpan = Math.PI * 1.2;
  const arcMesh = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.02, 8, 48, arcSpan), redMat);
  const arcHead = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.13, 12), redMat);
  arcHead.position.set(Math.cos(arcSpan) * 0.235, Math.sin(arcSpan) * 0.235, 0);
  arcHead.rotation.z = arcSpan + Math.PI / 2;
  arcArrow.add(arcMesh, arcHead);
  arcArrow.position.z = 0.105; // rides in front of everything, spins with the cam
  arcArrow.visible = false;
  camGroup.add(arcArrow);
  const dropArrow = new THREE.Group();
  const dropShaft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.03), redMat);
  dropShaft.position.y = 0.07;
  const dropHead = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 12), redMat);
  dropHead.position.y = -0.06;
  dropArrow.add(dropShaft, dropHead);
  dropArrow.position.set(0.59, 0.365, 0.31);
  dropArrow.visible = false;
  section.add(dropArrow);
  lock.add(section);

  // ---------------------------------------------------------------- pins + springs
  const springCurvePts = [];
  const SPRING_STEPS = 40;
  for (let j = 0; j <= SPRING_STEPS; j++) {
    const k = j / SPRING_STEPS;
    const a = k * SPRING.coils * Math.PI * 2;
    springCurvePts.push(new THREE.Vector3(Math.cos(a) * SPRING.r, -k * SPRING.len, Math.sin(a) * SPRING.r));
  }
  const springGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springCurvePts), 64, SPRING.tube, 8, false);
  const springMat = createMetallicToonMaterial('#E9EFF6', { specThreshold: 0.968, specStrength: 0.55 });
  const pins = CH_X.map((x, i) => {
    const g = new THREE.Group();
    g.position.set(x, 0, PIN_Z);
    const keyPin = new THREE.Mesh(new THREE.CylinderGeometry(PIN_R, PIN_R, PIN_LEN[i], 18), balls.brassOuter);
    const driver = new THREE.Mesh(new THREE.CylinderGeometry(PIN_R, PIN_R, DRIVER_LEN, 18), balls.copper);
    g.add(keyPin, driver);
    const spring = new THREE.Mesh(springGeo, springMat);
    spring.position.set(0, CH_TOP, 0);
    g.add(spring);
    lock.add(g);
    return { group: g, keyPin, driver, spring, len: PIN_LEN[i], x };
  });

  // ---------------------------------------------------------------- keys (hero + wrong)
  function makeKey(topPts, mat) {
    const key = new THREE.Group();
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(topPts[0][0], KEY_BOT);
    bladeShape.lineTo(topPts[topPts.length - 1][0], KEY_BOT);
    for (let i = topPts.length - 1; i >= 0; i--) bladeShape.lineTo(topPts[i][0], topPts[i][1]);
    bladeShape.closePath();
    const blade = new THREE.Mesh(
      new THREE.ExtrudeGeometry(bladeShape, { depth: 0.05, bevelEnabled: false, curveSegments: 4 }),
      mat
    );
    blade.position.z = KEY_Z;
    key.add(blade);
    const bow = new THREE.Group();
    bow.position.set(-0.94, 0.44, KEY_Z + 0.025);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.042, 10, 28), mat);
    bow.add(ring);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.05), mat);
    neck.position.set(0.19, -0.09, 0);
    neck.rotation.z = -0.42;
    bow.add(neck);
    key.add(bow);
    lock.add(key);
    return { group: key, bow };
  }
  const keyA = makeKey(TOP_PTS, balls.brassOuter);          // hero key (correct)
  const keyWrong = makeKey(TOP_PTS_WRONG, balls.copper);   // wrong key — copper so it reads as "the other one"

  // ---------------------------------------------------------------- finale aura (silhouette of section body + shackle)
  const auraSrc = new THREE.Group();
  const auraBody = new THREE.Mesh(bodyPart.body.geometry, steelBody);
  auraBody.position.z = -BODY.depth;
  auraSrc.add(auraBody);
  const auraShackle = new THREE.Mesh(shackleGeo, steelBody);
  auraSrc.add(auraShackle);
  const aura = createSilhouetteAura(auraSrc, { minY: -0.05, maxY: 1.85, innerOffset: 0.02, outerOffset: 0.075 });
  lock.add(aura.group);

  // ---------------------------------------------------------------- floor shadow + plates + payoffs
  const shadow = createDynamicShadow({ radiusX: 0.86, radiusZ: 0.46 });
  scene.add(shadow.mesh);
  const plBlocked = createCalloutPlate('BLOCKED', { bg: '#FF4B3A', color: '#FFFFFF', width: 0.8, height: 0.22 });
  const plJam = createCalloutPlate('JAMMED!', { bg: '#FF4B3A', color: '#FFFFFF', width: 0.86, height: 0.22 });
  const plNotches = createCalloutPlate('5 NOTCHES', { bg: '#FFD43B', color: '#1E242C', width: 0.86, height: 0.22 });
  const plShear = createCalloutPlate('SHEAR LINE', { bg: '#29C7F2', color: '#FFFFFF', width: 0.95, height: 0.22 });
  const plates = [plBlocked, plJam, plNotches, plShear];
  plates.forEach((p) => {
    p.material.depthWrite = false; // transparent quad must not stamp depth -> no rectangular ink halo
    scene.add(p);
  });

  const fxSparks = createPayoff(scene, 'sparks', { position: [-0.95, 0.45, 0.4], count: 16, seed: 5 });
  const fxRing = createPayoff(scene, 'glowRing', { position: [0.59, 0.58, 0.3], radius: 0.24, color: '#FFE44D' });
  const fxDust = createPayoff(scene, 'dust', { position: [0, 0.1, 0.3], scale: 0.8 });
  const fxConfetti = createPayoff(scene, 'confetti', { position: [0, 1.7, 0.3], seed: 7 });
  const fxConfetti2 = createPayoff(scene, 'confetti', { position: [-0.35, 1.65, 0.3], seed: 13 });

  // ---------------------------------------------------------------- per-frame state application
  function applyPinState(pbs, springPop = 1, wobbleT = 0) {
    pins.forEach((p, i) => {
      const pb = pbs[i];
      p.keyPin.position.y = pb + p.len / 2;
      p.driver.position.y = pb + p.len + DRIVER_LEN / 2;
      const springLen = Math.max(0.11, CH_TOP - (pb + p.len + DRIVER_LEN) + 0.012 * Math.sin(wobbleT * 7 + i * 1.3));
      p.spring.scale.set(1, (springLen / SPRING.len) * springPop, 1);
      p.group.visible = springPop > 0.001;
    });
  }

  function hideAll() {
    exterior.visible = false;
    exterior.scale.setScalar(1);
    section.visible = false;
    section.scale.setScalar(1);
    shackle.visible = true;
    shackle.position.set(0, 0, 0);
    shackle.rotation.set(0, 0, 0);
    [keyA, keyWrong].forEach((k) => {
      k.group.visible = false;
      k.group.position.set(KEY_START_X, 0, 0);
      k.group.rotation.set(0, 0, 0);
      k.bow.rotation.z = 0;
    });
    camGroup.rotation.z = 0;
    arcArrow.visible = false;
    dropArrow.visible = false;
    catchBlock.position.set(0.59, 0.555, 0.245);
    pins.forEach((p) => { p.group.visible = false; p.spring.scale.set(1, 1, 1); });
    shearLine.visible = false;
    lineMat.opacity = 0;
    shearLine.scale.x = 1;
    plates.forEach((p) => {
      // reset plate transforms too — hidden-but-positioned state would make seeks order-dependent
      p.visible = false;
      p.position.set(0, 0, 0);
      p.scale.setScalar(1);
    });
    aura.setReveal(0);
    lock.position.y = 0;
    shadow.mesh.visible = true;
    shadow.syncTo(0, 0, 0);
  }

  const showSection = () => { exterior.visible = false; section.visible = true; section.scale.setScalar(1); };

  // ---------------------------------------------------------------- stages
  const stages = [
    { id: 'hook', start: 0, end: 3.2, env: 'bench',
      titles: [{ from: 0.2, text: 'HOW A LOCK WORKS', color: '#FFD43B', sizePx: 78 }],
      captions: [{ from: 0, text: 'a lock is just a tiny secret code' }],
      look: { lighting: { from: 'neutral', to: 'warmKey' }, dof: { focus: [0, 0.7, 0], range: 1.6, blurPx: 10 } },
      camera: { from: [0.45, 1.0, 7.2, 0, 0.74, 0], to: [0.08, 0.9, 6.95, 0, 0.68, 0], fov: 33 },
      update: (lc, t) => {
        exterior.visible = true;
        lock.position.y = 0; // grounded on the studio floor — no float
        // key enters on a diagonal, presents itself AT the keyhole, settles to slot height
        const inK = easeOut(smoothstep(0.5, 1.6, lc));
        const settle = smoothstep(1.6, 2.6, lc);
        if (lc > 0.45) {
          keyA.group.visible = true;
          const kx = (-2.9 + 2.9 * inK) + 0.1 * settle;
          const ky = (0.18 + 0.12 * inK) * (1 - settle);
          const kr = (-0.4 + 0.3 * inK) * (1 - settle);
          keyA.group.position.set(kx, ky + 0.02 * Math.sin(t * 2.4) * inK * (1 - settle), 0.04);
          keyA.group.rotation.z = kr;
        }
      } },

    { id: 'cutaway', start: 3.2, end: 7.0,
      titles: [{ from: 0.1, text: 'THE CUTAWAY', color: '#29C7F2', sizePx: 92 }],
      captions: [{ from: 0, text: 'spring-loaded pins block the plug' }],
      look: { lighting: 'warmKey', dof: { focus: [0, 0.6, 0], range: 1.6, blurPx: 8 } },
      camera: { from: [0.08, 0.9, 6.95, 0, 0.68, 0], to: [-0.05, 0.84, 6.7, 0, 0.62, 0], fov: 33 },
      update: (lc, t) => {
        const s = swapToCutaway(0.25, 1.15, lc);
        exterior.visible = s.solidScale > 0.02;
        exterior.scale.setScalar(s.solidScale);
        section.visible = s.visible;
        section.scale.setScalar(s.cutScale); // full scale: channels/stubs/cam/pins share world coords
        // assembly: pins rise INTO their channels compressing the springs, then the
        // springs snap them back down across the shear line (spring drive made visible)
        const pbs = CH_X.map((x, i) => {
          const rest = profileHeight(x - KEY_START_X);
          const rise = smoothstep(0.9 + i * 0.13, 1.6 + i * 0.13, lc);
          const snap = easeOutBack(smoothstep(1.9 + i * 0.13, 2.35 + i * 0.13, lc));
          return rest + RISE * rise * Math.max(0, 1 - snap);
        });
        const springPop = lc > 0.7 ? pop(0.7, 1.1, lc) : 0.0001;
        applyPinState(pbs, springPop, lc);
        showPlate(plBlocked, 2.9, 3.3, lc, -0.25, 1.18, 0.3);
      } },

    { id: 'key', start: 7.0, end: 10.8,
      titles: [{ from: 0.1, text: 'STEP 1: THE KEY', color: '#DF6A38', sizePx: 86 }],
      captions: [{ from: 0, text: 'each notch lifts a pin to the line' }],
      look: { lighting: 'warmKey', dof: { focus: [0, 0.45, 0], range: 1.2, blurPx: 8 } },
      camera: { from: [-0.05, 0.84, 6.7, 0, 0.62, 0], to: [0.0, 0.76, 6.55, -0.08, 0.55, 0], fov: 33 },
      shake: { at: 1.35, amp: 0.02, dur: 0.3 },
      update: (lc) => {
        showSection();
        const wrongIn = smoothstep(0.2, 1.2, lc);
        const wrongOut = smoothstep(1.9, 2.35, lc);
        const rightIn = smoothstep(2.35, 3.35, lc);
        // wrong key: rides its own (bad) profile — one driver crosses, one is crushed high
        const txW = KEY_START_X * (1 - wrongIn) + KEY_START_X * wrongOut;
        const rightX = KEY_START_X * (1 - rightIn);
        if (lc > 0.15 && rightIn < 0.999) {
          keyWrong.group.visible = wrongIn > 0.01 && rightIn < 0.01;
          keyWrong.group.position.x = txW;
          // jam jiggle while it tries to turn
          const jamEnv = smoothstep(1.2, 1.3, lc) * (1 - smoothstep(1.75, 1.9, lc));
          keyWrong.bow.rotation.z = -0.16 * Math.sin((lc - 1.2) * 26) * jamEnv;
        }
        if (rightIn > 0.01) {
          keyA.group.visible = true;
          keyA.group.position.x = rightX;
        }
        const txForPins = rightIn > 0.01 ? rightX : txW;
        const pts = rightIn > 0.01 ? TOP_PTS : TOP_PTS_WRONG;
        applyPinState(pinBottomsFor(txForPins, pts), 1, lc);
        if (rightIn > 0.01) keyWrong.group.visible = false;
        showPlate(plJam, 1.3, 1.75, lc, 0.25, 1.18, 0.3);
        if (lc > 1.85) plJam.visible = false; // showPlate never auto-hides — clear when the jam beat ends
        showPlate(plNotches, 2.9, 3.35, lc, 0.25, 1.18, 0.3);
      } },

    { id: 'align', start: 10.8, end: 13.8,
      titles: [{ from: 0.1, text: 'STEP 2: ALIGN', color: '#4DA6FF', sizePx: 86 }],
      captions: [{ from: 0, text: 'the gaps all meet at one line' }],
      look: { lighting: 'coolLab', dof: { focus: [0, 0.49, 0], range: 0.9, blurPx: 7 } },
      camera: { from: [0.0, 0.76, 6.55, -0.08, 0.55, 0], to: [0.0, 0.72, 6.45, -0.08, 0.5, 0], fov: 33 },
      update: (lc, t) => {
        showSection();
        keyA.group.visible = true;
        keyA.group.position.x = 0;
        // click-recoil: the stacks settle onto the line with a damped bounce
        const pbs = pinBottomsFor(0).map((pb) => pb + 0.022 * Math.exp(-4 * lc) * Math.sin(22 * lc));
        applyPinState(pbs, 1, t);
        shearLine.visible = true;
        lineMat.opacity = 0.4 + 0.45 * (0.5 + 0.5 * Math.sin(lc * 6));
        shearLine.scale.x = Math.max(0.001, smoothstep(0.3, 1.0, lc));
        showPlate(plShear, 1.1, 1.5, lc, -0.25, 1.18, 0.3);
      } },

    { id: 'turn', start: 13.8, end: 16.8,
      titles: [{ from: 0.1, text: 'STEP 3: TURN', color: '#49A668', sizePx: 86 }],
      captions: [{ from: 0, text: 'the cam turns and the catch drops' }],
      look: { lighting: { from: 'coolLab', to: 'warmKey' }, dof: { focus: [0.3, 0.5, 0], range: 1.2, blurPx: 9 } },
      triggers: [{ fx: fxSparks, at: 0.9 }, { fx: fxRing, at: 1.95 }], // ring after the catch has dropped
      shake: { at: 1.6, amp: 0.03, dur: 0.45 },
      camera: { from: [0.0, 0.72, 6.45, -0.08, 0.5, 0], to: [0.05, 0.74, 6.3, -0.04, 0.53, 0], fov: 33 },
      update: (lc) => {
        showSection();
        keyA.group.visible = true;
        keyA.group.position.x = 0;
        applyPinState(pinBottomsFor(0), 1, lc);
        // 1) bow turns -> 2) plug-tail cam rotates (lobe leaves the catch) ->
        // 3) catch drops off the shackle flange — cause, effect, release
        keyA.bow.rotation.z = -2.2 * smoothstep(0.4, 1.3, lc);
        camGroup.rotation.z = -2.4 * smoothstep(0.5, 1.5, lc);
        const dropK = smoothstep(1.2, 1.8, lc);
        catchBlock.position.y = 0.555 - 0.1 * dropK;
        // red force arrows: rotation arc rides the cam, drop arrow rides the catch
        arcArrow.visible = lc > 0.45 && lc < 2.5;
        dropArrow.visible = lc > 1.15 && lc < 2.5;
        dropArrow.position.y = 0.555 - 0.1 * dropK - 0.19;
        shearLine.visible = true;
        lineMat.opacity = 0.55 + 0.3 * (0.5 + 0.5 * Math.sin(lc * 6));
      } },

    { id: 'open', start: 16.8, end: 20.0,
      titles: [{ from: 0.1, text: 'UNLOCKED!', color: '#FFD43B', sizePx: 112 }],
      captions: [{ from: 0, text: 'the shackle lifts off its catch' }],
      look: { lighting: { from: 'warmKey', to: 'goldenHour' }, dof: { focus: [0, 0.9, 0], range: 1.8, blurPx: 11 } },
      triggers: [{ fx: fxDust, at: 0.7 }, { fx: fxConfetti, at: 0.9 }, { fx: fxConfetti2, at: 2.15 }],
      camera: { from: [0.05, 0.74, 6.3, -0.04, 0.53, 0], to: [0.0, 0.98, 7.4, 0, 0.78, 0], fov: 33 },
      update: (lc) => {
        showSection();
        keyA.group.visible = true;
        keyA.group.position.x = 0;
        keyA.bow.rotation.z = -2.2;
        applyPinState(pinBottomsFor(0), 1, lc);
        camGroup.rotation.z = -2.4;
        catchBlock.position.y = 0.455; // stays dropped
        // shackle releases on its captive (left) leg: tilt about the seated leg + small lift
        const k = easeOutBack(smoothstep(0.3, 1.0, lc));
        const a = 0.16 * k;
        const cx = -0.67, cy = 0.61;
        const ca = Math.cos(a), sa = Math.sin(a);
        shackle.rotation.z = a;
        shackle.position.set(cx - (ca * cx - sa * cy), cy - (sa * cx + ca * cy) + 0.04 * k, 0);
        aura.setReveal(smoothstep(0.4, 1.6, lc));
      } }
  ];

  const runner = createStageRunner(engine, {
    stages,
    hideAll,
    setEnv: () => {},
    payoffs: [fxSparks, fxRing, fxDust, fxConfetti, fxConfetti2]
  });
  const qaShots = runner.qaTimes().map((s, i) => ({ name: `QA${String(i + 1).padStart(2, '0')}`, frame: Math.round(s * 30) }));
  return { update: runner.update, getOverlay: runner.getOverlay, qaShots, qaCameras: [], readyPromise: Promise.resolve() };
}

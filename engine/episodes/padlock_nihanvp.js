// HOW A PADLOCK ACTUALLY WORKS — pin-tumbler cutaway explainer (@nihanvp).
// Follows the production pipeline: contextual bench env, true ExtrudeGeometry +45° hatch
// cutaway, BuildupKit stages, shear-line alignment derived from the key profile itself
// (pins ride the key geometry — no hand-keyed positions, fully deterministic).
import * as THREE from 'three';
import { createWorkbenchEnv } from '../world/StoryEnvironments.js';
import { createCalloutPlate } from '../world/AncProps.js';
import { createExtrudedCADPart } from '../world/SuppressorProps.js';
import { createBallisticsMaterials } from '../world/BallisticsProps.js';
import { createDynamicShadow } from '../world/WorkshopStudio.js';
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
const SPRING = { len: 0.30, r: 0.045, coils: 5, tube: 0.013 };
const KEY_START_X = -2.2;
const PIN_Z = 0.22;
const KEY_Z = 0.215;

// Key top profile (local x → top y). Seated (tx=0) each tooth top equals SHEAR_Y - PIN_LEN[i],
// so driver bottoms land exactly on the shear line — alignment is emergent, not animated.
const TOP_PTS = [
  [-0.66, 0.32], [-0.52, 0.34], [-0.39, 0.28], [-0.26, 0.37], [-0.13, 0.28],
  [0.0, 0.32], [0.13, 0.28], [0.26, 0.36], [0.39, 0.28], [0.52, 0.33],
  [0.64, 0.26], [0.72, 0.24]
];

function profileHeight(lx) {
  if (lx <= TOP_PTS[0][0] || lx >= TOP_PTS[TOP_PTS.length - 1][0]) return KEY_BOT;
  for (let i = 1; i < TOP_PTS.length; i++) {
    const [x0, y0] = TOP_PTS[i - 1];
    const [x1, y1] = TOP_PTS[i];
    if (lx <= x1) return y0 + (y1 - y0) * ((lx - x0) / (x1 - x0));
  }
  return KEY_BOT;
}
const pinBottomsFor = (tx) => CH_X.map((x) => profileHeight(x - tx));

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

export function createEpisode(engine) {
  const scene = engine.scene;
  const env = createWorkbenchEnv();
  scene.add(env.root);
  scene.background = new THREE.Color('#D6E4D5');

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
  keyhole.position.set(0, 0.62, 0.216);
  exterior.add(keyhole);
  const keySlot = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.36), keywayMat);
  keySlot.position.set(0, 0.44, 0.216);
  exterior.add(keySlot);
  lock.add(exterior);

  // ---------------------------------------------------------------- shackle (always present)
  const shackleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 1.05, 0), new THREE.Vector3(-0.34, 1.30, 0),
    new THREE.Vector3(-0.27, 1.55, 0), new THREE.Vector3(0, 1.66, 0),
    new THREE.Vector3(0.27, 1.55, 0), new THREE.Vector3(0.34, 1.30, 0),
    new THREE.Vector3(0.34, 1.05, 0)
  ]);
  const shackleGeo = new THREE.TubeGeometry(shackleCurve, 64, 0.07, 12, false);
  const shackle = new THREE.Mesh(shackleGeo, steelBody);
  lock.add(shackle);

  // ---------------------------------------------------------------- section (CAD cutaway)
  const section = new THREE.Group();
  const bodyPart = createExtrudedCADPart(
    roundedRectShape(-BODY.hw, BODY.y0, BODY.hw, BODY.y1, BODY.r),
    BODY.depth, steelBody, hatchSteel, 1.9
  );
  section.add(bodyPart.group);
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
  lock.add(section);

  // ---------------------------------------------------------------- bolt (latch)
  const boltAnchor = new THREE.Group();
  boltAnchor.position.set(0.6, 0.32, 0);
  const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.24), steelBody);
  bolt.position.x = 0.18;
  boltAnchor.add(bolt);
  lock.add(boltAnchor);

  // ---------------------------------------------------------------- pins + springs
  const springCurvePts = [];
  const SPRING_STEPS = 40;
  for (let j = 0; j <= SPRING_STEPS; j++) {
    const k = j / SPRING_STEPS;
    const a = k * SPRING.coils * Math.PI * 2;
    springCurvePts.push(new THREE.Vector3(Math.cos(a) * SPRING.r, -k * SPRING.len, Math.sin(a) * SPRING.r));
  }
  const springGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springCurvePts), 64, SPRING.tube, 8, false);
  const springMat = createMetallicToonMaterial('#D7DEE6', { specThreshold: 0.97, specStrength: 0.5 });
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

  // ---------------------------------------------------------------- key (blade + turning bow)
  const key = new THREE.Group();
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(TOP_PTS[0][0], KEY_BOT);
  bladeShape.lineTo(TOP_PTS[TOP_PTS.length - 1][0], KEY_BOT);
  for (let i = TOP_PTS.length - 1; i >= 0; i--) bladeShape.lineTo(TOP_PTS[i][0], TOP_PTS[i][1]);
  bladeShape.closePath();
  const blade = new THREE.Mesh(
    new THREE.ExtrudeGeometry(bladeShape, { depth: 0.05, bevelEnabled: false, curveSegments: 4 }),
    balls.brassOuter
  );
  blade.position.z = KEY_Z;
  key.add(blade);
  const bow = new THREE.Group();
  bow.position.set(-0.94, 0.44, KEY_Z + 0.025);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.042, 10, 28), balls.brassOuter);
  bow.add(ring);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.05), balls.brassOuter);
  neck.position.set(0.19, -0.09, 0);
  neck.rotation.z = -0.42;
  bow.add(neck);
  key.add(bow);
  lock.add(key);

  // ---------------------------------------------------------------- finale aura (silhouette of section body + shackle)
  const auraSrc = new THREE.Group();
  const auraBody = new THREE.Mesh(bodyPart.body.geometry, steelBody);
  auraBody.position.z = -BODY.depth;
  auraSrc.add(auraBody);
  const auraShackle = new THREE.Mesh(shackleGeo, steelBody);
  auraSrc.add(auraShackle);
  const aura = createSilhouetteAura(auraSrc, { minY: -0.05, maxY: 1.85 });
  lock.add(aura.group);

  // ---------------------------------------------------------------- floor shadow + plates + payoffs
  const shadow = createDynamicShadow({ radiusX: 0.78, radiusZ: 0.42 });
  scene.add(shadow.mesh);
  const plBlocked = createCalloutPlate('BLOCKED', { bg: '#FF4B3A', color: '#FFFFFF', width: 0.8, height: 0.22 });
  const plNotches = createCalloutPlate('5 NOTCHES', { bg: '#FFD43B', color: '#1E242C', width: 0.86, height: 0.22 });
  const plShear = createCalloutPlate('SHEAR LINE', { bg: '#29C7F2', color: '#FFFFFF', width: 0.95, height: 0.22 });
  [plBlocked, plNotches, plShear].forEach((p) => scene.add(p));

  const fxSparks = createPayoff(scene, 'sparks', { position: [-0.95, 0.45, 0.4], count: 16, seed: 5 });
  const fxRing = createPayoff(scene, 'glowRing', { position: [0.9, 0.32, 0.2], radius: 0.4, color: '#FFE44D' });
  const fxDust = createPayoff(scene, 'dust', { position: [0, 0.1, 0.3], scale: 0.8 });
  const fxConfetti = createPayoff(scene, 'confetti', { position: [0, 1.7, 0.3], seed: 7 });

  // ---------------------------------------------------------------- per-frame state application
  function applyPinState(pbs, springPop = 1, wobbleT = 0) {
    pins.forEach((p, i) => {
      const pb = pbs[i];
      p.keyPin.position.y = pb + p.len / 2;
      p.driver.position.y = pb + p.len + DRIVER_LEN / 2;
      const springLen = Math.max(0.12, CH_TOP - (pb + p.len + DRIVER_LEN) + 0.012 * Math.sin(wobbleT * 7 + i * 1.3));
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
    shackle.position.y = 0;
    shackle.rotation.z = 0;
    key.visible = false;
    key.position.x = KEY_START_X;
    bow.rotation.z = 0;
    boltAnchor.visible = true;
    boltAnchor.scale.set(1, 1, 1);
    pins.forEach((p) => { p.group.visible = false; p.spring.scale.set(1, 1, 1); });
    shearLine.visible = false;
    lineMat.opacity = 0;
    // reset plate transforms too — hidden-but-positioned state would make seeks order-dependent
    [plBlocked, plNotches, plShear].forEach((p) => {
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
      camera: { from: [0.55, 0.95, 4.8, 0, 0.7, 0], to: [0.15, 0.8, 5.3, 0, 0.6, 0] },
      update: (lc, t) => {
        exterior.visible = true;
        lock.position.y = Math.sin(t * 1.6) * 0.02;
      } },

    { id: 'cutaway', start: 3.2, end: 7.0,
      titles: [{ from: 0.1, text: 'THE CUTAWAY', color: '#29C7F2', sizePx: 92 }],
      captions: [{ from: 0, text: 'five spring-loaded pins block the plug' }],
      look: { lighting: 'warmKey', dof: { focus: [0, 0.6, 0], range: 1.6, blurPx: 8 } },
      camera: { from: [0.15, 0.8, 5.3, 0, 0.6, 0], to: [-0.08, 0.75, 5.2, 0, 0.58, 0] },
      update: (lc) => {
        const s = swapToCutaway(0.25, 1.15, lc);
        exterior.visible = s.solidScale > 0.02;
        exterior.scale.setScalar(s.solidScale);
        section.visible = s.visible;
        section.scale.setScalar(0.8 * s.cutScale);
        // pins drop into their channels, decelerating landing (no overshoot)
        const pbs = CH_X.map((x, i) => {
          const rest = profileHeight(x - KEY_START_X);
          const k = easeOut(smoothstep(1.0 + i * 0.18, 1.9 + i * 0.18, lc));
          return rest + 1.1 * (1 - k);
        });
        const springPop = lc > 1.6 ? pop(1.6, 2.1, lc) : 0.0001;
        applyPinState(pbs, springPop, lc);
        showPlate(plBlocked, 2.2, 2.6, lc, -0.42, 1.18, 0.3);
      } },

    { id: 'key', start: 7.0, end: 10.6,
      titles: [{ from: 0.1, text: 'STEP 1: THE KEY', color: '#DF6A38', sizePx: 86 }],
      captions: [{ from: 0, text: 'every notch lifts its pin to the line' }],
      look: { lighting: 'warmKey', dof: { focus: [0, 0.45, 0], range: 1.2, blurPx: 8 } },
      camera: { from: [-0.08, 0.75, 5.2, 0, 0.58, 0], to: [0.0, 0.66, 5.0, 0, 0.5, 0] },
      update: (lc) => {
        showSection();
        const tx = KEY_START_X * (1 - smoothstep(0.3, 2.9, lc));
        key.visible = lc > 0.1;
        key.position.x = tx;
        applyPinState(pinBottomsFor(tx), 1, lc);
        showPlate(plNotches, 2.0, 2.4, lc, 0.42, 1.18, 0.3);
      } },

    { id: 'align', start: 10.6, end: 13.8,
      titles: [{ from: 0.1, text: 'STEP 2: ALIGN', color: '#4DA6FF', sizePx: 86 }],
      captions: [{ from: 0, text: 'the gaps all meet at one line' }],
      look: { lighting: 'coolLab', dof: { focus: [0, 0.49, 0], range: 0.9, blurPx: 7 } },
      camera: { from: [0.0, 0.66, 5.0, 0, 0.5, 0], to: [0.0, 0.6, 4.9, 0, 0.47, 0] },
      update: (lc, t) => {
        showSection();
        key.visible = true;
        key.position.x = 0;
        applyPinState(pinBottomsFor(0), 1, t); // living micro-wobble in the springs
        shearLine.visible = true;
        lineMat.opacity = 0.4 + 0.45 * (0.5 + 0.5 * Math.sin(lc * 6));
        shearLine.scale.x = Math.max(0.001, smoothstep(0.3, 1.0, lc));
        showPlate(plShear, 1.2, 1.6, lc, -0.25, -0.02, 0.3);
      } },

    { id: 'turn', start: 13.8, end: 16.9,
      titles: [{ from: 0.1, text: 'IT TURNS!', color: '#49A668', sizePx: 112 }],
      captions: [{ from: 0, text: 'the pins align and the plug spins free' }],
      look: { lighting: { from: 'coolLab', to: 'warmKey' }, dof: { focus: [0.1, 0.45, 0], range: 1.2, blurPx: 9 } },
      triggers: [{ fx: fxSparks, at: 1.5 }, { fx: fxRing, at: 1.55 }],
      shake: { at: 1.55, amp: 0.03, dur: 0.45 },
      camera: { from: [0.0, 0.6, 4.9, 0, 0.47, 0], to: [0.12, 0.66, 5.15, 0.05, 0.5, 0] },
      update: (lc) => {
        showSection();
        key.visible = true;
        key.position.x = 0;
        applyPinState(pinBottomsFor(0), 1, lc);
        bow.rotation.z = -2.2 * smoothstep(0.5, 1.4, lc);
        boltAnchor.scale.x = Math.max(0.03, 1 - 0.97 * smoothstep(0.8, 1.6, lc));
        shearLine.visible = true;
        lineMat.opacity = 0.55 + 0.3 * (0.5 + 0.5 * Math.sin(lc * 6));
      } },

    { id: 'open', start: 16.9, end: 20.0,
      titles: [{ from: 0.1, text: 'UNLOCKED!', color: '#FFD43B', sizePx: 112 }],
      captions: [{ from: 0, text: 'one wrong pin and it never opens' }],
      look: { lighting: { from: 'warmKey', to: 'goldenHour' }, dof: { focus: [0, 0.9, 0], range: 1.8, blurPx: 11 } },
      triggers: [{ fx: fxDust, at: 0.7 }, { fx: fxConfetti, at: 0.9 }],
      camera: { from: [0.12, 0.66, 5.15, 0.05, 0.5, 0], to: [0.0, 0.9, 5.7, 0, 0.68, 0] },
      update: (lc) => {
        showSection();
        key.visible = true;
        key.position.x = 0;
        bow.rotation.z = -2.2;
        applyPinState(pinBottomsFor(0), 1, lc);
        boltAnchor.scale.x = 0.03;
        // shackle pops open with a settling bounce + living wobble
        const k = easeOutBack(smoothstep(0.3, 1.0, lc));
        shackle.position.y = 0.22 * k;
        shackle.rotation.z = 0.04 * Math.sin(lc * 8) * Math.max(0, 1 - lc * 0.6);
        aura.setReveal(smoothstep(0.4, 1.6, lc));
      } }
  ];

  const runner = createStageRunner(engine, {
    stages,
    hideAll,
    setEnv: () => {},
    payoffs: [fxSparks, fxRing, fxDust, fxConfetti]
  });
  const qaShots = runner.qaTimes().map((s, i) => ({ name: `QA${String(i + 1).padStart(2, '0')}`, frame: Math.round(s * 30) }));
  return { update: runner.update, getOverlay: runner.getOverlay, qaShots, qaCameras: [], readyPromise: Promise.resolve() };
}

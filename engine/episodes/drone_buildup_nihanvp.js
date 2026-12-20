import * as THREE from 'three';
import { createWorkshopStudio, createDynamicShadow } from '../world/WorkshopStudio.js';
import { createWorkbenchEnv } from '../world/StoryEnvironments.js';
import { createAcousticLabEnv } from '../world/AncEnvironments.js';
import { createCalloutPlate } from '../world/AncProps.js';
import { createExtrudedCADPart } from '../world/SuppressorProps.js';
import { createTexture } from '../core/TextureFactory.js';
import {
  createToonMaterial,
  createMetallicToonMaterial,
  createCADHatchMaterial,
  createSilhouetteAura
} from '../core/ToonStyle.js';

export const episodeMeta = {
  id: 'drone_buildup_nihanvp',
  title: 'Build a Drone From Cardboard to Flight (@nihanvp)',
  fps: 30,
  durationSec: 31.0,
  width: 1080,
  height: 1920
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * clamp01(t);
function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / Math.max(1e-6, e1 - e0));
  return t * t * (3 - 2 * t);
}
function easeOutBack(x) {
  const t = clamp01(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}
function easeInOut(x) {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
}
const pop = (t0, t1, t) => Math.max(0.0001, easeOutBack(smoothstep(t0, t1, t)));

function rectShape(x0, y0, x1, y1) {
  const s = new THREE.Shape();
  s.moveTo(x0, y0);
  s.lineTo(x1, y0);
  s.lineTo(x1, y1);
  s.lineTo(x0, y1);
  s.closePath();
  return s;
}
// inverted-U (motor bell): outer half-width xo, inner xi, bottom yb, top yt, roof thickness th
function bellShape(xo, xi, yb, yt, th) {
  const s = new THREE.Shape();
  s.moveTo(-xo, yb);
  s.lineTo(-xo, yt);
  s.lineTo(xo, yt);
  s.lineTo(xo, yb);
  s.lineTo(xi, yb);
  s.lineTo(xi, yt - th);
  s.lineTo(-xi, yt - th);
  s.lineTo(-xi, yb);
  s.closePath();
  return s;
}
function labelTexture(text, bg, fg, w = 512, h = 256, font = 900) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = fg;
  ctx.font = `${font} ${Math.round(h * 0.34)}px "Baloo", "DM Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createEpisode(engine) {
  const scene = engine.scene;

  const studio = createWorkshopStudio(engine, { watermark: '', wallZ: -3.2 });
  studio.group.visible = false;

  const benchEnv = createWorkbenchEnv();
  scene.add(benchEnv.root);
  const labEnv = createAcousticLabEnv();
  scene.add(labEnv.root);
  const bgBench = new THREE.Color('#D6E4D5');
  const bgLab = new THREE.Color('#DCEAE5');
  function setEnv(name) {
    benchEnv.root.visible = name === 'bench';
    labEnv.root.visible = name === 'lab';
    scene.background = name === 'lab' ? bgLab : bgBench;
  }

  // ---------------------------------------------------------------------------
  // Materials
  // ---------------------------------------------------------------------------
  const steel = createMetallicToonMaterial('#BCC9D8', { specThreshold: 0.966, specStrength: 0.58 });
  const brass = createMetallicToonMaterial('#F4C444', { specThreshold: 0.966, specStrength: 0.58 });
  const hatchSteel = createCADHatchMaterial('steel');
  const hatchDark = createCADHatchMaterial('darkSteel');
  const hatchCopper = createCADHatchMaterial('copper');
  const CW = '#29C7F2';
  const CCW = '#FF4B3A';
  const armMat = createToonMaterial('#DF6A38', { shadowColor: '#B5502A' });
  const plateMat = createToonMaterial('#8DA758');
  const escMat = createToonMaterial('#4DA6FF');
  const darkMat = createToonMaterial('#5B6B7C');

  const drone = new THREE.Group();
  scene.add(drone);

  // Cardboard square (corrugated, taped)
  const cardMat = createToonMaterial('#FFFFFF', { map: createTexture('cardboard', { tape: true }) });
  const cardboard = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.1, 1.62), cardMat);
  cardboard.position.y = 0.05;
  scene.add(cardboard);

  // ---------------------------------------------------------------------------
  // Motors
  // ---------------------------------------------------------------------------
  const SIGNS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  const SPIN = [1, -1, 1, -1]; // diagonals share a direction
  const BASE_Y = 0.1;
  const motors = [];
  SIGNS.forEach(([sx, sz], i) => {
    const g = new THREE.Group();
    g.position.set(sx * 0.5, BASE_Y, sz * 0.5);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.03, 32), darkMat);
    base.position.y = 0.015;
    g.add(base);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.112, 0.014, 10, 36),
      createToonMaterial(SPIN[i] > 0 ? CW : CCW)
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.035;
    g.add(ring);
    const rotor = new THREE.Group();
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.085, 32), steel);
    can.position.y = 0.075;
    rotor.add(can);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.014, 32), brass);
    cap.position.y = 0.124;
    rotor.add(cap);
    const nub = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.016, 0.02), createToonMaterial('#FF4B3A'));
    nub.position.set(0.04, 0.137, 0);
    rotor.add(nub);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 12), steel);
    shaft.position.y = 0.16;
    rotor.add(shaft);
    g.add(rotor);

    // Propeller (two extruded blades + hub) and motion-blur disc
    const prop = new THREE.Group();
    prop.position.y = 0.158;
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0.03);
    bladeShape.lineTo(0.12, 0.044);
    bladeShape.lineTo(0.31, 0.022);
    bladeShape.lineTo(0.31, -0.02);
    bladeShape.lineTo(0.12, -0.028);
    bladeShape.lineTo(0, -0.03);
    bladeShape.closePath();
    const propMat = createToonMaterial(SPIN[i] > 0 ? CW : CCW);
    const blades = new THREE.Group();
    for (let b = 0; b < 2; b++) {
      const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(bladeShape, { depth: 0.012, bevelEnabled: false }), propMat);
      blade.rotation.x = -Math.PI / 2;
      blade.rotation.z = b * Math.PI;
      blades.add(blade);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 20), steel);
    hub.position.y = 0.006;
    blades.add(hub);
    prop.add(blades);
    const blur = new THREE.Mesh(
      new THREE.CircleGeometry(0.31, 40),
      new THREE.MeshBasicMaterial({
        color: SPIN[i] > 0 ? CW : CCW,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    blur.rotation.x = -Math.PI / 2;
    blur.position.y = 0.008;
    blur.userData.noInk = true;
    prop.add(blur);
    g.add(prop);
    drone.add(g);
    motors.push({ g, rotor, prop, blades, blur, dir: SPIN[i], sx, sz });
  });

  // ---------------------------------------------------------------------------
  // Frame: arms, feet, center plate, ESCs
  // ---------------------------------------------------------------------------
  const L = Math.SQRT2 * 0.5;
  const arms = [];
  const escs = [];
  const feet = [];
  SIGNS.forEach(([sx, sz], i) => {
    const th = -Math.atan2(sz, sx);
    const ag = new THREE.Group();
    ag.rotation.y = th;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(L, 0.05, 0.075), armMat);
    arm.position.set(L / 2, 0.075, 0);
    ag.add(arm);
    drone.add(ag);
    arms.push(ag);

    const esc = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.026, 0.1), escMat);
    board.position.y = 0.013;
    esc.add(board);
    const chip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.016, 0.05), createToonMaterial('#1E242C'));
    chip.position.set(0.02, 0.034, 0);
    esc.add(chip);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 14), createToonMaterial('#F4C444'));
    cap.rotation.z = Math.PI / 2;
    cap.position.set(-0.05, 0.04, 0.0);
    esc.add(cap);
    esc.position.set(Math.cos(th) * 0.36, 0.1, -Math.sin(th) * 0.36);
    esc.rotation.y = th;
    esc.visible = false;
    drone.add(esc);
    escs.push(esc);

    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.05, 14), darkMat);
    foot.position.set(sx * 0.5, 0.025, sz * 0.5);
    drone.add(foot);
    feet.push(foot);
  });

  const centerPlate = new THREE.Mesh(
    new THREE.ExtrudeGeometry(rectShape(-0.27, -0.27, 0.27, 0.27), {
      depth: 0.04,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.008,
      bevelSegments: 2
    }),
    plateMat
  );
  centerPlate.rotation.x = -Math.PI / 2;
  centerPlate.position.y = 0.1;
  drone.add(centerPlate);

  // Flight-controller stack
  const stack = new THREE.Group();
  stack.position.y = 0.14;
  const pdb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.36), createToonMaterial('#F4C444'));
  pdb.position.y = 0.04;
  stack.add(pdb);
  const fc = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.34), createToonMaterial('#49A668'));
  fc.position.y = 0.11;
  stack.add(fc);
  const fcLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.26, 0.13),
    new THREE.MeshBasicMaterial({ map: labelTexture('@nihanvp FC', '#2F7D4E', '#FFFFFF', 512, 256, 800) })
  );
  fcLabel.rotation.x = -Math.PI / 2;
  fcLabel.position.set(0, 0.122, 0.06);
  fcLabel.userData.noInk = true;
  stack.add(fcLabel);
  const gyro = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.025, 0.07), createToonMaterial('#1E242C'));
  gyro.position.set(0, 0.133, -0.08);
  stack.add(gyro);
  [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]].forEach(([x, z]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8), brass);
    post.position.set(x, 0.07, z);
    stack.add(post);
  });
  stack.visible = false;
  drone.add(stack);

  // Battery + straps
  const battery = new THREE.Group();
  const batBody = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.15, 0.28), createToonMaterial('#F4C444'));
  batBody.position.y = 0.075;
  battery.add(batBody);
  const batLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.2),
    new THREE.MeshBasicMaterial({ map: labelTexture('4S 14.8V', '#1E242C', '#FFD43B', 512, 300, 800) })
  );
  batLabel.rotation.x = -Math.PI / 2;
  batLabel.position.set(-0.04, 0.152, 0);
  batLabel.userData.noInk = true;
  battery.add(batLabel);
  [-0.17, 0.17].forEach((x) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.17, 0.31), createToonMaterial('#DF6A38'));
    strap.position.set(x, 0.075, 0);
    battery.add(strap);
  });
  battery.position.y = 0.3;
  battery.visible = false;
  drone.add(battery);

  // Signal beads (FC -> ESC -> motor)
  const beadMat = new THREE.MeshBasicMaterial({ color: '#FFE44D' });
  const beads = [];
  for (let a = 0; a < 4; a++) {
    for (let j = 0; j < 4; j++) {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), beadMat);
      bead.userData.noInk = true;
      bead.visible = false;
      drone.add(bead);
      beads.push({ bead, arm: a, j });
    }
  }

  // ---------------------------------------------------------------------------
  // Motor cutaway (true extruded CAD section with +45deg hatching)
  // ---------------------------------------------------------------------------
  const cut = new THREE.Group();
  function addCut(shape, bodyM, faceM, z) {
    const p = createExtrudedCADPart(shape, 0.07, bodyM, faceM, 1.65);
    p.group.position.z = z;
    cut.add(p.group);
  }
  addCut(rectShape(-0.5, 0.0, 0.5, 0.08), steel, hatchDark, 0.0);          // base
  addCut(rectShape(-0.16, 0.08, 0.16, 0.44), steel, hatchSteel, 0.01);     // stator core
  addCut(rectShape(-0.29, 0.14, -0.16, 0.40), createToonMaterial('#DF6A38'), hatchCopper, 0.02); // coil L
  addCut(rectShape(0.16, 0.14, 0.29, 0.40), createToonMaterial('#DF6A38'), hatchCopper, 0.02);   // coil R
  addCut(bellShape(0.45, 0.38, 0.10, 0.52, 0.06), steel, hatchSteel, 0.02); // bell
  const magRed = new THREE.MeshBasicMaterial({ color: '#FF4B3A', side: THREE.DoubleSide });
  const magBlue = new THREE.MeshBasicMaterial({ color: '#4DA6FF', side: THREE.DoubleSide });
  addCut(rectShape(-0.38, 0.14, -0.31, 0.42), createToonMaterial('#FF4B3A'), magRed, 0.03);
  addCut(rectShape(0.31, 0.14, 0.38, 0.42), createToonMaterial('#4DA6FF'), magBlue, 0.03);
  addCut(rectShape(-0.028, 0.08, 0.028, 0.74), steel, hatchSteel, 0.03);   // shaft
  cut.rotation.x = -0.58;
  cut.visible = false;
  scene.add(cut);

  // Aura for finale
  const auraSrc = new THREE.Group();
  const aBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 1.1), steel);
  aBody.position.y = 0.2;
  auraSrc.add(aBody);
  const aura = createSilhouetteAura(auraSrc, { minY: -0.1, maxY: 0.8, innerOffset: 0.05, outerOffset: 0.14 });
  aura.setReveal(0);
  drone.add(aura.group);

  // Shadow + callouts
  const shadow = createDynamicShadow({ radiusX: 0.95, radiusZ: 0.6 });
  scene.add(shadow.mesh);

  const plCW = createCalloutPlate('CLOCKWISE', { bg: CW, color: '#FFFFFF', width: 0.8, height: 0.2 });
  const plCCW = createCalloutPlate('COUNTER-CW', { bg: CCW, color: '#FFFFFF', width: 0.86, height: 0.2 });
  const plMag = createCalloutPlate('MAGNETS', { bg: '#FF4B3A', color: '#FFFFFF', width: 0.78, height: 0.22 });
  const plCoil = createCalloutPlate('COPPER COILS', { bg: '#DF6A38', color: '#FFFFFF', width: 1.0, height: 0.22 });
  const plEsc = createCalloutPlate('4 ESCs', { bg: '#4DA6FF', color: '#FFFFFF', width: 0.74, height: 0.22 });
  const plGyro = createCalloutPlate('GYRO CHIP', { bg: '#49A668', color: '#FFFFFF', width: 0.92, height: 0.22 });
  const plBrain = createCalloutPlate('FLIGHT BRAIN', { bg: '#FFD43B', color: '#1E242C', width: 1.0, height: 0.22 });
  const plPower = createCalloutPlate('14.8 V', { bg: '#F4C444', color: '#1E242C', width: 0.7, height: 0.23 });
  const plUp = createCalloutPlate('LIFTOFF!', { bg: '#49A668', color: '#FFFFFF', width: 0.8, height: 0.23 });
  const plates = [plCW, plCCW, plMag, plCoil, plEsc, plGyro, plBrain, plPower, plUp];
  plates.forEach((p) => scene.add(p));

  function hideAll() {
    cardboard.visible = false;
    cut.visible = false;
    stack.visible = false;
    battery.visible = false;
    aura.setReveal(0);
    shadow.mesh.visible = false;
    plates.forEach((p) => (p.visible = false));
    escs.forEach((e) => (e.visible = false));
    beads.forEach((b) => (b.bead.visible = false));
    arms.forEach((a) => {
      a.visible = false;
      a.scale.set(1, 1, 1);
    });
    feet.forEach((f) => (f.visible = false));
    centerPlate.visible = false;
    drone.position.set(0, 0, 0);
    drone.rotation.set(0, 0, 0);
    // reset everything any stage animates (frames must not depend on seek order)
    cardboard.scale.setScalar(1);
    cardboard.rotation.y = 0;
    stack.position.y = 0.14;
    battery.position.y = 0.3;
    cut.position.set(0, 1.0, 0.6);
    cut.scale.setScalar(1);
    centerPlate.scale.setScalar(1);
    motors.forEach((m) => {
      m.prop.scale.setScalar(1);
      m.prop.position.y = 0.158;
      m.prop.rotation.y = 0;
      m.rotor.rotation.y = 0;
    });
    motors.forEach((m) => {
      m.g.visible = true;
      m.g.scale.setScalar(1);
      m.prop.visible = false;
      m.blur.material.opacity = 0;
      m.blades.visible = true;
    });
  }

  function setCam(px, py, pz, tx, ty, tz, fov = 34) {
    engine.camera.fov = fov;
    engine.camera.updateProjectionMatrix();
    engine.camera.position.set(px, py, pz);
    engine.camera.lookAt(tx, ty, tz);
  }
  const showPlate = (p, t0, t1, t, x, y, z = 0.3) => {
    const k = smoothstep(t0, t1, t);
    p.visible = k > 0.01;
    p.scale.setScalar(Math.max(0.001, 0.78 * easeOutBack(k)));
    p.position.set(x, y, z);
  };
  const spinRotors = (t, speed) => motors.forEach((m) => (m.rotor.rotation.y = m.dir * t * speed));

  // Frame arms reveal helper (local time within stage 2)
  function revealFrame(lc) {
    centerPlate.visible = lc > 1.3;
    centerPlate.scale.setScalar(pop(1.3, 1.9, lc));
    arms.forEach((a, i) => {
      const k = easeInOut((lc - 0.5 - i * 0.12) / 0.9);
      a.visible = k > 0.001;
      a.scale.x = Math.max(0.001, k);
    });
    feet.forEach((f, i) => {
      const k = smoothstep(1.7 + i * 0.1, 2.2 + i * 0.1, lc);
      f.visible = k > 0.01;
      f.scale.setScalar(Math.max(0.001, easeOutBack(k)));
    });
  }
  function staticFrame() {
    revealFrame(99);
  }

  const S = [0, 3.4, 7.6, 11.6, 15.4, 19.8, 23.2, 26.6, 31.0];

  // ===========================================================================
  function update(t) {
    hideAll();

    // ---- HOOK (0 - 3.4): motor close-up pulls back to cardboard + 4 motors ----
    if (t < S[1]) {
      setEnv('bench');
      cardboard.visible = true;
      spinRotors(t, 9.0);
      const k = easeInOut(t / 3.0);
      setCam(lerp(0.95, 0.0, k), lerp(0.62, 3.9, k), lerp(1.55, 5.4, k), lerp(0.5, 0.0, k), lerp(0.2, 0.14, k), lerp(0.5, 0.0, k), 34);
      shadow.mesh.visible = true;
      shadow.syncTo(0, 0, 0);
      motors.forEach((m, i) => {
        const p = pop(0.0 + i * 0.05, 0.4 + i * 0.05, t);
        m.g.scale.setScalar(p);
      });
      return;
    }

    // ---- STEP 1 (3.4 - 7.6): motors, CW/CCW, cutaway ----
    if (t < S[2]) {
      setEnv('bench');
      const lc = t - S[1];
      cardboard.visible = true;
      spinRotors(t, 5.0);
      const k = smoothstep(0, 4.2, lc);
      shadow.mesh.visible = true;
      shadow.syncTo(0, 0, 0);

      if (lc < 2.0) {
        setCam(lerp(0.0, 0.25, k), 3.9, 5.4, 0, 0.14, 0, 34);
        showPlate(plCW, 0.3, 0.7, t - S[1], 0.5, 0.95);   // front-right motor (CW)
        showPlate(plCCW, 0.7, 1.1, t - S[1], -0.5, 0.95); // front-left motor (CCW)
      } else {
        // Cutaway: motors shrink away, true hatched section pops in
        const swap = smoothstep(2.0, 2.5, lc);
        motors.forEach((m) => m.g.scale.setScalar(Math.max(0.001, 1 - swap)));
        cardboard.visible = true;
        cut.visible = swap > 0.02;
        cut.position.set(0, 1.0, 0.6);
        cut.scale.setScalar(Math.max(0.001, 1.25 * easeOutBack(smoothstep(2.1, 2.7, lc))));
        setCam(0.0, 2.3, 5.3, 0, 0.9, 0.2, 34);
        showPlate(plMag, 2.7, 3.1, lc, -0.35, 1.62);
        showPlate(plCoil, 3.1, 3.5, lc, 0.35, 0.42);
      }
      return;
    }

    // ---- STEP 2 (7.6 - 11.6): frame ----
    if (t < S[3]) {
      setEnv('bench');
      const lc = t - S[2];
      spinRotors(t, 3.0);
      cardboard.visible = lc < 0.7;
      cardboard.scale.setScalar(Math.max(0.001, 1 - smoothstep(0.0, 0.7, lc)));
      cardboard.rotation.y = smoothstep(0.0, 0.7, lc) * 0.8;
      revealFrame(lc);
      shadow.mesh.visible = true;
      shadow.syncTo(0, 0, 0);
      const k = smoothstep(0, 4.0, lc);
      setCam(lerp(0.25, -0.2, k), lerp(3.9, 3.6, k), lerp(5.4, 5.2, k), 0, 0.12, 0, 34);
      return;
    }

    // ---- STEP 3 (11.6 - 15.4): ESCs ----
    if (t < S[4]) {
      setEnv('bench');
      const lc = t - S[3];
      staticFrame();
      spinRotors(t, 3.0);
      shadow.mesh.visible = true;
      shadow.syncTo(0, 0, 0);
      escs.forEach((e, i) => {
        const k = smoothstep(0.35 + i * 0.28, 0.95 + i * 0.28, lc);
        e.visible = k > 0.01;
        const drop = (1 - easeOutBack(k)) * 0.5;
        const th = e.rotation.y;
        e.position.set(Math.cos(th) * 0.36, 0.1 + drop, -Math.sin(th) * 0.36);
        e.scale.setScalar(Math.max(0.001, k));
      });
      const k = smoothstep(0, 3.8, lc);
      setCam(lerp(-0.2, 0.2, k), lerp(3.6, 3.2, k), lerp(5.2, 4.7, k), 0, 0.1, 0, 32);
      showPlate(plEsc, 1.9, 2.3, lc, 0.0, 1.1);
      return;
    }

    // ---- STEP 4 (15.4 - 19.8): flight controller brain (lab) ----
    if (t < S[5]) {
      setEnv('lab');
      const lc = t - S[4];
      staticFrame();
      escs.forEach((e) => {
        e.visible = true;
        e.scale.setScalar(1);
        const th = e.rotation.y;
        e.position.set(Math.cos(th) * 0.36, 0.1, -Math.sin(th) * 0.36);
      });
      spinRotors(t, 3.0);
      drone.position.y = 0.55;
      stack.visible = true;
      const drop = 1 - easeOutBack(smoothstep(0.2, 1.0, lc));
      stack.position.y = 0.14 + drop * 0.6;
      const k = smoothstep(0, 4.4, lc);
      setCam(lerp(0.2, -0.15, k), lerp(3.3, 3.0, k), lerp(4.7, 4.4, k), 0, 0.62, 0, 32);

      showPlate(plBrain, 1.2, 1.6, lc, 0.0, 1.45);
      if (lc > 2.0) showPlate(plGyro, 2.0, 2.4, lc, 0.0, 1.18);

      // signal pulses from the FC out to every motor
      if (lc > 2.2) {
        const gate = smoothstep(2.2, 2.6, lc);
        beads.forEach((b) => {
          const th = arms[b.arm].rotation.y;
          const u = ((t * 0.7 + b.j * 0.25) % 1);
          const r = 0.12 + u * (L - 0.12);
          b.bead.visible = gate > 0.5;
          b.bead.position.set(Math.cos(th) * r, 0.19, -Math.sin(th) * r);
        });
      }
      return;
    }

    // ---- STEP 5 (19.8 - 23.2): battery ----
    if (t < S[6]) {
      setEnv('bench');
      const lc = t - S[5];
      staticFrame();
      escs.forEach((e) => {
        e.visible = true;
        e.scale.setScalar(1);
        const th = e.rotation.y;
        e.position.set(Math.cos(th) * 0.36, 0.1, -Math.sin(th) * 0.36);
      });
      spinRotors(t, 3.0);
      stack.visible = true;
      battery.visible = true;
      const drop = 1 - easeOutBack(smoothstep(0.3, 1.1, lc));
      battery.position.y = 0.3 + drop * 0.7;
      shadow.mesh.visible = true;
      shadow.syncTo(0, 0, 0);
      const k = smoothstep(0, 3.4, lc);
      setCam(lerp(0.2, -0.1, k), lerp(3.2, 3.0, k), lerp(4.7, 4.6, k), 0, 0.2, 0, 32);
      showPlate(plPower, 1.5, 1.9, lc, 0.0, 1.2);
      return;
    }

    // ---- STEP 6 (23.2 - 26.6): props ----
    if (t < S[7]) {
      setEnv('bench');
      const lc = t - S[6];
      staticFrame();
      escs.forEach((e) => {
        e.visible = true;
        e.scale.setScalar(1);
        const th = e.rotation.y;
        e.position.set(Math.cos(th) * 0.36, 0.1, -Math.sin(th) * 0.36);
      });
      stack.visible = true;
      battery.visible = true;
      battery.position.y = 0.3;
      shadow.mesh.visible = true;
      shadow.syncTo(0, 0, 0);
      motors.forEach((m, i) => {
        const k = smoothstep(0.2 + i * 0.25, 0.7 + i * 0.25, lc);
        m.prop.visible = k > 0.01;
        m.prop.scale.setScalar(Math.max(0.001, easeOutBack(k)));
        m.prop.position.y = 0.158 + (1 - easeOutBack(k)) * 0.35;
        const w = Math.max(0, lc - 1.5);
        m.prop.rotation.y = m.dir * (2.0 * lc + 22 * w * w);
        const blurK = smoothstep(2.0, 2.6, lc);
        m.blades.visible = blurK < 0.5;
        m.blur.material.opacity = blurK * 0.32;
        m.rotor.rotation.y = m.dir * t * 3.0;
      });
      const k = smoothstep(0, 3.4, lc);
      setCam(lerp(-0.1, 0.0, k), lerp(3.0, 3.4, k), lerp(4.6, 5.2, k), 0, 0.2, 0, 34);
      showPlate(plCW, 1.4, 1.8, lc, 0.45, 1.0);
      showPlate(plCCW, 1.8, 2.2, lc, -0.45, 1.0);
      return;
    }

    // ---- STEP 7 (26.6 - 31.0): takeoff & hover ----
    setEnv('bench');
    const lc = t - S[7];
    staticFrame();
    escs.forEach((e) => {
      e.visible = true;
      e.scale.setScalar(1);
      const th = e.rotation.y;
      e.position.set(Math.cos(th) * 0.36, 0.1, -Math.sin(th) * 0.36);
    });
    stack.visible = true;
    battery.visible = true;
    battery.position.y = 0.3;
    motors.forEach((m) => {
      m.prop.visible = true;
      m.prop.position.y = 0.158;
      m.blades.visible = false;
      m.blur.material.opacity = 0.32;
      m.rotor.rotation.y = m.dir * t * 3.0;
    });
    const lift = easeInOut((lc - 0.6) / 2.2);
    const bob = Math.sin(lc * 2.2) * 0.04 * smoothstep(2.6, 3.4, lc);
    const hy = lift * 1.5 + bob;
    drone.position.set(Math.sin(lc * 0.9) * 0.05 * lift, hy, 0);
    drone.rotation.set(0.08 * Math.sin(lc * 1.7) * lift, lc * 0.5 * lift, 0.06 * Math.cos(lc * 1.3) * lift);
    shadow.mesh.visible = true;
    shadow.syncTo(0, hy, 0);
    
    const orb = lc * 0.12;
    setCam(Math.sin(orb) * 1.2, lerp(3.4, 3.9, smoothstep(0, 4, lc)), lerp(5.2, 6.4, smoothstep(0, 4, lc)) * Math.cos(orb * 0.6), 0, 0.2 + hy * 0.6, 0, 34);
    showPlate(plUp, 1.2, 1.6, lc, 0.0, 0.75);
  }

  // ===========================================================================
  function getOverlay(t) {
    if (t < S[1]) {
      return {
        rich: true,
        kineticTitle: t < 1.9
          ? (t >= 0.25 ? { text: 'CAN THIS FLY?', color: '#FFD43B', t, startTime: 0.25, yPct: 14, sizePx: 100 } : null)
          : { text: "LET'S BUILD IT", color: '#29C7F2', t, startTime: 2.0, yPct: 14, sizePx: 100 },
        subtitle: t < 1.9 ? '4 motors and a cardboard square' : 'six steps from scrap to flight',
        subtitleYPct: 77
      };
    }
    if (t < S[2]) {
      return {
        rich: true,
        kineticTitle: { text: 'STEP 1: MOTORS', color: '#FFD43B', t, startTime: S[1] + 0.1, yPct: 14, sizePx: 90 },
        subtitle: t < S[1] + 2.0 ? 'two spin each way to stay balanced' : 'magnets and coils spin the prop',
        subtitleYPct: 77
      };
    }
    if (t < S[3]) {
      return {
        rich: true,
        kineticTitle: { text: 'STEP 2: FRAME', color: '#DF6A38', t, startTime: S[2] + 0.1, yPct: 14, sizePx: 90 },
        subtitle: 'arms lock the motors into an X',
        subtitleYPct: 77
      };
    }
    if (t < S[4]) {
      return {
        rich: true,
        kineticTitle: { text: 'STEP 3: ESCs', color: '#4DA6FF', t, startTime: S[3] + 0.1, yPct: 14, sizePx: 94 },
        subtitle: 'each motor gets a speed controller',
        subtitleYPct: 77
      };
    }
    if (t < S[5]) {
      return {
        rich: true,
        kineticTitle: { text: 'STEP 4: BRAIN', color: '#49A668', t, startTime: S[4] + 0.1, yPct: 14, sizePx: 90 },
        subtitle: t < S[4] + 2.2 ? 'a flight controller joins the stack' : 'it feels every tilt and corrects',
        subtitleYPct: 77
      };
    }
    if (t < S[6]) {
      return {
        rich: true,
        kineticTitle: { text: 'STEP 5: POWER', color: '#F4C444', t, startTime: S[5] + 0.1, yPct: 14, sizePx: 90 },
        subtitle: 'a 4S battery gives 14.8 volts',
        subtitleYPct: 77
      };
    }
    if (t < S[7]) {
      return {
        rich: true,
        kineticTitle: { text: 'STEP 6: PROPS', color: '#29C7F2', t, startTime: S[6] + 0.1, yPct: 14, sizePx: 90 },
        subtitle: t < S[6] + 2.0 ? 'props alternate cyan and red' : 'opposite spins cancel the twist',
        subtitleYPct: 77
      };
    }
    return {
      rich: true,
      kineticTitle: { text: 'IT FLIES!', color: '#49A668', t, startTime: S[7] + 0.1, yPct: 14, sizePx: 116 },
      subtitle: t < S[7] + 2.4 ? 'enough thrust and it lifts off' : 'from cardboard to flight in six steps',
      subtitleYPct: 77
    };
  }

  const qaShots = [1.0, 2.8, 5.0, 6.8, 9.0, 10.8, 13.5, 14.8, 17.0, 19.0, 21.5, 24.5, 26.0, 28.5, 30.6].map((s, i) => ({
    name: `QA${String(i + 1).padStart(2, '0')}`,
    frame: Math.round(s * 30)
  }));

  return { update, getOverlay, qaShots, qaCameras: [], readyPromise: Promise.resolve() };
}

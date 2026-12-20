import * as THREE from 'three';
import { createToonMaterial } from '../core/ToonStyle.js';
import { createPlankedWoodTexture, createSagePlasterTexture } from './StoryEnvironments.js';

/**
 * ENVIRONMENT A: Cozy Cel-Shaded Airplane Window Seat (Starlight Casebook aesthetic!)
 * - Soft cream-sage aircraft cabin bulkhead wall
 * - Iconic rounded oval airplane window with pastel sky, fluffy clouds, and silver jet wing + roaring turbofan engine!
 * - Honey-oak fold-down tray table (top surface y = 0.0) with recessed cup holder + ceramic coffee cup
 */
export function createAirplaneCabinEnv() {
  const root = new THREE.Group();

  const wallTex = createSagePlasterTexture('#D6E4D5', 801);
  const woodTex = createPlankedWoodTexture(802);

  const wallMat = createToonMaterial('#FFFFFF', { map: wallTex, shadowColor: '#BACBB9', specStrength: 0.0, threshold: 0.08 });
  const trimMat = createToonMaterial('#F4F2EC', { shadowColor: '#D6D2C7', specStrength: 0.12 });
  const woodMat = createToonMaterial('#FFFFFF', { map: woodTex, shadowColor: '#C58E5B', specStrength: 0.08, threshold: 0.16 });
  const skyMat = createToonMaterial('#A3D8F7', { shadowColor: '#88C3EA', specStrength: 0.0 });
  const wingMat = createToonMaterial('#DCE4EC', { shadowColor: '#AEB9C6', specStrength: 0.35 });
  const engineBlueMat = createToonMaterial('#3B78B8', { shadowColor: '#265385', specStrength: 0.32 });
  const darkMat = createToonMaterial('#2A313B', { shadowColor: '#191E25', specStrength: 0.15 });
  const cloudMat = createToonMaterial('#FFFFFF', { shadowColor: '#E3EDF5', specStrength: 0.0 });
  const cupMat = createToonMaterial('#F4A261', { shadowColor: '#D47F3F', specStrength: 0.25 });

  // 1. Fold-down honey-oak tray table (top surface EXACTLY at y = 0.0)
  const tray = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 3.0), woodMat);
  tray.position.set(0, -0.07, 0.15);
  tray.receiveShadow = true;
  root.add(tray);

  const trayRim = new THREE.Mesh(new THREE.BoxGeometry(5.72, 0.10, 0.12), trimMat);
  trayRim.position.set(0, -0.04, 1.65);
  root.add(trayRim);

  // 2. Cabin bulkhead wall behind tray table
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), wallMat);
  backWall.position.set(0, 3.0, -1.65);
  root.add(backWall);

  // Subtle horizontal cabin trim rail
  const cabinRail = new THREE.Mesh(new THREE.BoxGeometry(10, 0.12, 0.06), trimMat);
  cabinRail.position.set(0, 0.08, -1.62);
  root.add(cabinRail);

  // 3. Iconic Oval Airplane Window (left-of-center, showing sky + silver jet wing + turbofan engine!)
  const winGroup = new THREE.Group();
  winGroup.position.set(-0.78, 1.72, -1.58);

  // Rounded-capsule window cutout shape
  const frameOuter = new THREE.Shape();
  frameOuter.absarc(0, 0.34, 0.56, 0, Math.PI, false);
  frameOuter.absarc(0, -0.34, 0.56, Math.PI, Math.PI * 2, false);
  frameOuter.closePath();

  const frameHole = new THREE.Path();
  frameHole.absarc(0, 0.34, 0.44, 0, Math.PI, false);
  frameHole.absarc(0, -0.34, 0.44, Math.PI, Math.PI * 2, false);
  frameHole.closePath();
  frameOuter.holes.push(frameHole);

  const bezel = new THREE.Mesh(
    new THREE.ExtrudeGeometry(frameOuter, { depth: 0.10, bevelEnabled: false, curveSegments: 20 }),
    trimMat
  );
  bezel.position.z = -0.04;
  winGroup.add(bezel);

  // Sky backdrop inside window
  const skyShape = new THREE.Shape();
  skyShape.absarc(0, 0.34, 0.45, 0, Math.PI, false);
  skyShape.absarc(0, -0.34, 0.45, Math.PI, Math.PI * 2, false);
  skyShape.closePath();
  const skyPlane = new THREE.Mesh(new THREE.ShapeGeometry(skyShape, 20), skyMat);
  skyPlane.position.z = -0.03;
  skyPlane.userData.noInk = true;
  winGroup.add(skyPlane);

  // Living drifting clouds inside window
  const cloudGroup = new THREE.Group();
  for (const [cx, cy, cr] of [[-0.18, 0.36, 0.14], [0.02, 0.42, 0.17], [0.20, 0.35, 0.13]]) {
    const cl = new THREE.Mesh(new THREE.SphereGeometry(cr, 12, 10), cloudMat);
    cl.scale.set(1.2, 0.78, 0.25);
    cl.position.set(cx, cy, -0.01);
    cl.userData.noInk = true;
    cloudGroup.add(cl);
  }
  winGroup.add(cloudGroup);

  // Stylized Silver Jet Wing + Blue Turbofan Engine Pod (vibrates subtly in flight!)
  const wingGroup = new THREE.Group();
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.06), wingMat);
  wing.position.set(0.06, -0.22, -0.005);
  wing.rotation.z = -0.14;
  wingGroup.add(wing);

  const engPod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.28, 18), engineBlueMat);
  engPod.rotation.x = Math.PI / 2;
  engPod.position.set(-0.08, -0.30, 0.01);
  wingGroup.add(engPod);

  const engCore = new THREE.Mesh(new THREE.CircleGeometry(0.105, 18), darkMat);
  engCore.position.set(-0.08, -0.30, 0.155);
  engCore.userData.noInk = true;
  wingGroup.add(engCore);
  winGroup.add(wingGroup);

  root.add(winGroup);

  // 4. Cute Ceramic Coffee Cup tucked on far back-right of tray table
  const cupGroup = new THREE.Group();
  cupGroup.position.set(1.08, 0.0, -0.96);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.24, 18), cupMat);
  cup.position.y = 0.12;
  cupGroup.add(cup);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.035, 18), trimMat);
  lid.position.y = 0.25;
  cupGroup.add(lid);
  // Gentle rising coffee steam puffs above cup lid
  const steamMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.55 });
  const steamPuffs = [];
  for (let s = 0; s < 4; s++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), steamMat);
    sp.userData.noInk = true;
    cupGroup.add(sp);
    steamPuffs.push(sp);
  }
  root.add(cupGroup);

  function update(t) {
    // Smooth drifting cloud parallax across window
    const drift = ((t * 0.06) % 0.50) - 0.25;
    cloudGroup.position.x = -drift * 0.65;
    cloudGroup.position.y = Math.sin(t * 0.9) * 0.02;
    // Subtle aircraft wing & turbofan engine vibration
    wingGroup.position.y = Math.sin(t * 28.0) * 0.006 + Math.sin(t * 1.7) * 0.014;
    wingGroup.rotation.z = Math.sin(t * 2.1) * 0.018;
    // Gentle curling steam rising from coffee cup
    for (let i = 0; i < steamPuffs.length; i++) {
      const p = ((t * 0.45) + i * 0.25) % 1.0;
      steamPuffs[i].position.set(Math.sin(p * 6.0 + i) * 0.04, 0.29 + p * 0.34, 0);
      steamPuffs[i].scale.setScalar(0.5 + Math.sin(p * Math.PI) * 0.85);
    }
  }

  return { root, winGroup, update };
}

/**
 * ENVIRONMENT B: Clean Luminous Technical Blueprint Backdrop (Beats 3 & 4 — Macro Cutaway & Wave Collision!)
 * - Soft airy mint-blue Starlight Casebook technical canvas with subtle un-inked precision grid
 * - Zero clutter so the +45-deg hatched earbud cutaway, DSP chip, and colliding red/cyan waves POP!
 */
export function createAcousticLabEnv() {
  const root = new THREE.Group();

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // Bright soft mint-sky gradient
  const grad = ctx.createRadialGradient(512, 460, 80, 512, 512, 680);
  grad.addColorStop(0, '#EDF6F3');
  grad.addColorStop(1, '#CFE2DC');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Crisp subtle technical acoustic grid
  ctx.strokeStyle = 'rgba(92, 134, 126, 0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 1024; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 12),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  wall.position.set(0, 1.0, -2.2);
  wall.userData.noInk = true;
  root.add(wall);

  return { root };
}

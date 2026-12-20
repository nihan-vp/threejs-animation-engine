/**
 * VehicleBuilder.js — Working Procedural Comic 3D Vehicles for @codebruhh Scenes
 *
 * Builds sculpted ExtrudeGeometry comic vehicles with working mechanics:
 * - Deterministic spline path-following (`driveAlong(curve, t, opts)`) with automatic
 *   arc-length wheel spin, curvature-based front-wheel steering, chassis cornering roll,
 *   braking pitch, and automatic brake-light activation.
 * - Working hinged side doors (`setDoorOpen('left'|'right', 0..1)`), glowing volumetric
 *   headlight cones (`setHeadlights(on)`), brake lights (`setBraking(on)`), flashing amber
 *   turn signals (`setBlinker('left'|'right'|'hazard'|null, t)`), and optional built-in
 *   tailpipe exhaust smoke (`exhaustSmoke: true`).
 * - Scooter front fork, handlebars, headlight, and wheel turn together as one steering assembly.
 *
 * Exports:
 * - `VEHICLE_PRESETS` — `'sedan'`, `'pickup'`, `'van'`, `'scooter'`
 * - `createComicVehicle(options)` → `THREE.Group`
 */

import * as THREE from 'three';
import { createToonMaterial } from '../core/ToonStyle.js';
import { POST_INK_LAYER } from '../core/ComicInkPass.js';
import { createRealSmoke } from '../core/VolumetricFX.js';

export const VEHICLE_PRESETS = {
  sedan: {
    bodyColor: '#E0433E',
    accentColor: '#2B303A',
    rimColor: '#DCE2E8',
    wheelRadius: 0.34,
    length: 4.1,
    width: 1.72,
  },
  pickup: {
    bodyColor: '#2E7D9B',
    accentColor: '#30363F',
    rimColor: '#D6DDE4',
    wheelRadius: 0.40,
    length: 4.5,
    width: 1.84,
  },
  van: {
    bodyColor: '#F5B841',
    accentColor: '#FFF7E8',
    rimColor: '#DCE2E8',
    wheelRadius: 0.36,
    length: 4.35,
    width: 1.82,
  },
  scooter: {
    bodyColor: '#45B8AC',
    accentColor: '#F4F1EA',
    rimColor: '#DCE2E8',
    wheelRadius: 0.25,
    length: 1.85,
    width: 0.68,
  },
};

let glassTex = null;
function getVehicleGlassTexture() {
  if (glassTex) return glassTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#5FA8D3');
  g.addColorStop(0.55, '#8ECAE6');
  g.addColorStop(1, '#3D6E8F');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = 'rgba(255,255,255,0.52)';
  ctx.beginPath();
  ctx.moveTo(10, 128); ctx.lineTo(74, 0); ctx.lineTo(96, 0); ctx.lineTo(32, 128);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.beginPath();
  ctx.moveTo(48, 128); ctx.lineTo(108, 0); ctx.lineTo(120, 0); ctx.lineTo(60, 128);
  ctx.closePath();
  ctx.fill();

  glassTex = new THREE.CanvasTexture(c);
  glassTex.colorSpace = THREE.SRGBColorSpace;
  return glassTex;
}

function buildWheel(radius, width, rimColor = '#DCE2E8') {
  const pivot = new THREE.Group();
  const spinGroup = new THREE.Group();
  pivot.add(spinGroup);

  const tireMat = createToonMaterial('#25282F');
  const rimMat = createToonMaterial(rimColor);
  const hubMat = createToonMaterial('#3B424D');

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), tireMat);
  tire.rotation.z = Math.PI * 0.5;
  tire.castShadow = true;
  tire.receiveShadow = true;
  spinGroup.add(tire);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.02, 14), rimMat);
  rim.rotation.z = Math.PI * 0.5;
  spinGroup.add(rim);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.05, 10), hubMat);
  hub.rotation.z = Math.PI * 0.5;
  spinGroup.add(hub);

  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, radius * 1.12, 0.045), hubMat);
    spoke.rotation.x = (i / 4) * Math.PI;
    spinGroup.add(spoke);
  }

  pivot.spinGroup = spinGroup;
  return pivot;
}

function extrudeSideProfile(points, width, bevel = 0.07) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const innerW = Math.max(0.1, width - bevel * 2);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geom.translate(0, 0, -innerW * 0.5);
  geom.rotateY(-Math.PI * 0.5);
  return geom;
}

let groundBeamTex = null;
function getGroundBeamTexture() {
  if (groundBeamTex) return groundBeamTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  // Smooth elongated feathered headlight pool on the road (zero hard edges!)
  const g = ctx.createRadialGradient(128, 224, 6, 128, 128, 124);
  g.addColorStop(0.0, 'rgba(255, 245, 196, 0.72)');
  g.addColorStop(0.28, 'rgba(255, 236, 168, 0.36)');
  g.addColorStop(0.65, 'rgba(255, 224, 140, 0.10)');
  g.addColorStop(1.0, 'rgba(255, 220, 130, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  groundBeamTex = new THREE.CanvasTexture(c);
  groundBeamTex.colorSpace = THREE.SRGBColorSpace;
  return groundBeamTex;
}

/**
 * Create realistic, seamlessly blended headlight lighting:
 * 1) Custom GLSL volumetric haze beam with smooth longitudinal + Fresnel edge fade (ZERO hard end!)
 * 2) Real THREE.SpotLight illuminating the 3D road, houses, and oncoming cars
 * 3) Soft feathered additive road-pool projection directly on the asphalt
 */
function buildHeadlightCone(length = 6.2, radius = 1.05, includeSpot = true) {
  const beamGroup = new THREE.Group();

  // 1. Custom GLSL soft volumetric beam (fades smoothly to 0 along length AND at side edges)
  const geom = new THREE.ConeGeometry(radius, length, 24, 1, true);
  // Tip (uv.y = 1) at origin, wide open end (uv.y = 0) forward along +Z
  geom.translate(0, -length * 0.5, 0);
  geom.rotateX(-Math.PI * 0.5);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color('#FFF1B5') },
      uIntensity: { value: 0.34 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vViewNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vViewNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vViewNormal;
      varying vec3 vViewPos;
      void main() {
        // vUv.y = 1.0 at lens tip, 0.0 at far end -> smooth exponential dissolve to 0
        float along = smoothstep(0.0, 0.88, vUv.y);
        along = pow(along, 2.35);
        // Soft start right at the headlight bulb so there's no harsh pinch
        float nearFade = smoothstep(1.0, 0.92, vUv.y);
        // Fresnel edge softness so side silhouettes dissolve naturally in air
        vec3 N = normalize(vViewNormal);
        vec3 V = normalize(vViewPos);
        float edge = pow(abs(dot(N, V)), 1.65);
        float alpha = along * nearFade * edge * uIntensity;
        if (alpha < 0.002) discard;
        gl_FragColor = vec4(uColor * alpha, alpha);
      }
    `,
  });

  const cone = new THREE.Mesh(geom, mat);
  cone.rotation.x = 0.08; // Aimed slightly down toward the road
  cone.userData.noInk = true;
  cone.userData.postInk = true;
  cone.layers.set(POST_INK_LAYER);
  beamGroup.add(cone);

  // 2. Soft feathered ground light pool projected on the asphalt
  const poolW = radius * 2.2;
  const poolL = length * 1.15;
  const poolMat = new THREE.MeshBasicMaterial({
    map: getGroundBeamTexture(),
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(poolW, poolL), poolMat);
  pool.rotation.x = -Math.PI * 0.5;
  pool.position.set(0, -0.60, poolL * 0.48);
  pool.userData.noInk = true;
  pool.userData.postInk = true;
  pool.layers.set(POST_INK_LAYER);
  beamGroup.add(pool);

  // 3. Real Three.js SpotLight casting dynamic illumination onto 3D geometry ahead
  if (includeSpot) {
    const spot = new THREE.SpotLight('#FFE8A6', 4.5, 14.0, 0.52, 0.88, 1.5);
    spot.position.set(0, 0.04, 0.1);
    const target = new THREE.Object3D();
    target.position.set(0, -0.65, 6.5);
    beamGroup.add(target);
    spot.target = target;
    beamGroup.add(spot);
  }

  return beamGroup;
}

/**
 * Create a hinged comic side door panel with window & door handle.
 * Pivot is at the front vertical edge so rotating Y swings the door outward naturally.
 */
function buildHingedDoor(side, doorLen, doorH, bodyMat, glassMat, chromeMat) {
  const hinge = new THREE.Group();
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.06, doorH * 0.56, doorLen), bodyMat);
  panel.position.set(0, doorH * 0.28, -doorLen * 0.5);
  panel.castShadow = true;
  hinge.add(panel);

  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.04, doorH * 0.44, doorLen * 0.88), bodyMat);
  winFrame.position.set(0, doorH * 0.76, -doorLen * 0.52);
  hinge.add(winFrame);

  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(doorLen * 0.78, doorH * 0.36), glassMat);
  winGlass.position.set(side * 0.028, doorH * 0.76, -doorLen * 0.52);
  winGlass.rotation.y = side * Math.PI * 0.5;
  hinge.add(winGlass);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.14), chromeMat);
  handle.position.set(side * 0.04, doorH * 0.48, -doorLen * 0.78);
  hinge.add(handle);

  hinge.userData.side = side;
  return hinge;
}

/**
 * Build a fully working procedural comic 3D vehicle facing +Z.
 */
export function createComicVehicle(options = {}) {
  const presetName = options.preset || 'sedan';
  const base = VEHICLE_PRESETS[presetName] || VEHICLE_PRESETS.sedan;
  const cfg = { ...base, ...options };

  const group = new THREE.Group();
  group.name = `ComicVehicle_${presetName}`;
  if (cfg.position) {
    if (Array.isArray(cfg.position)) group.position.set(...cfg.position);
    else group.position.copy(cfg.position);
  }
  if (cfg.rotationY !== undefined) group.rotation.y = cfg.rotationY;
  if (cfg.scale !== undefined) group.scale.setScalar(cfg.scale);

  // Suspension subgroup for realistic engine rumble, cornering roll, and braking pitch
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const bodyMat = createToonMaterial(cfg.bodyColor);
  const accentMat = createToonMaterial(cfg.accentColor);
  const chromeMat = createToonMaterial('#E4EAF0');
  const darkMat = createToonMaterial('#252930');
  const glassMat = new THREE.MeshBasicMaterial({ map: getVehicleGlassTexture() });
  const headMat = new THREE.MeshBasicMaterial({ color: cfg.headlights ? '#FFF6B8' : '#EBF2F7' });
  const tailMat = new THREE.MeshBasicMaterial({ color: '#CC2B24' });
  const leftBlinkMat = new THREE.MeshBasicMaterial({ color: '#8A5A1A' });
  const rightBlinkMat = new THREE.MeshBasicMaterial({ color: '#8A5A1A' });

  const wheels = [];
  const frontWheels = [];
  const headlightCones = [];
  const doors = { left: null, right: null };
  let scooterSteerAssembly = null;

  const wr = cfg.wheelRadius;
  let exhaustPos = new THREE.Vector3(-0.45, 0.30, -cfg.length * 0.52);
  let driverSeatPos = new THREE.Vector3(0.36, 0.75, 0.0);

  if (presetName === 'sedan') {
    const W = cfg.width;
    const lowerGeom = extrudeSideProfile([
      [-1.95, 0.34],
      [ 1.98, 0.34],
      [ 2.02, 0.68],
      [ 1.85, 0.90],
      [ 0.92, 0.96],
      [-1.12, 0.96],
      [-1.92, 0.88],
      [-2.02, 0.62],
    ], W, 0.08);
    bodyGroup.add(new THREE.Mesh(lowerGeom, bodyMat));

    const cabGeom = extrudeSideProfile([
      [-1.24, 0.92],
      [ 0.95, 0.92],
      [ 0.48, 1.48],
      [-0.78, 1.48],
    ], W - 0.24, 0.06);
    bodyGroup.add(new THREE.Mesh(cabGeom, bodyMat));

    const fWind = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.38, 0.62), glassMat);
    fWind.position.set(0, 1.22, 0.78);
    fWind.rotation.x = -0.68;
    const rWind = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.38, 0.56), glassMat);
    rWind.position.set(0, 1.22, -1.07);
    rWind.rotation.x = 0.66;
    rWind.rotation.y = Math.PI;
    bodyGroup.add(fWind, rWind);

    for (const side of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(1.30, 0.40), glassMat);
      sw.position.set(side * (W * 0.5 - 0.11), 1.21, -0.16);
      sw.rotation.y = side * Math.PI * 0.5;
      bodyGroup.add(sw);

      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.14), bodyMat);
      mir.position.set(side * (W * 0.5 + 0.08), 1.02, 0.64);
      bodyGroup.add(mir);

      // Working hinged front door panel
      const door = buildHingedDoor(side, 0.95, 0.96, bodyMat, glassMat, chromeMat);
      door.position.set(side * (W * 0.5 + 0.01), 0.42, 0.56);
      bodyGroup.add(door);
      doors[side > 0 ? 'left' : 'right'] = door;
    }

    const fBump = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.20, 0.18), chromeMat);
    fBump.position.set(0, 0.40, 2.08);
    const rBump = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.20, 0.18), chromeMat);
    rBump.position.set(0, 0.40, -2.02);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.08), darkMat);
    grille.position.set(0, 0.66, 2.08);
    bodyGroup.add(fBump, rBump, grille);

    for (const sx of [-0.58, 0.58]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.20, 0.08), headMat);
      hl.position.set(sx, 0.68, 2.08);
      const cone = buildHeadlightCone(6.4, 1.05, sx > 0);
      cone.position.set(sx, 0.66, 2.12);
      cone.visible = !!cfg.headlights;
      bodyGroup.add(hl, cone);
      headlightCones.push(cone);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.08), tailMat);
      tl.position.set(sx, 0.72, -2.04);
      bodyGroup.add(tl);

      const bMat = sx > 0 ? leftBlinkMat : rightBlinkMat;
      const fBlink = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.09), bMat);
      fBlink.position.set(sx * 1.32, 0.66, 2.07);
      const rBlink = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.09), bMat);
      rBlink.position.set(sx * 1.32, 0.72, -2.04);
      bodyGroup.add(fBlink, rBlink);
    }

    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.26, 8), chromeMat);
    pipe.rotation.x = Math.PI * 0.5;
    pipe.position.set(-0.52, 0.30, -2.08);
    bodyGroup.add(pipe);
    exhaustPos.set(-0.52, 0.30, -2.22);
    driverSeatPos.set(0.38, 0.68, 0.05);

    const wheelCoords = [
      [-W * 0.5 + 0.06, wr,  1.24, true],
      [ W * 0.5 - 0.06, wr,  1.24, true],
      [-W * 0.5 + 0.06, wr, -1.24, false],
      [ W * 0.5 - 0.06, wr, -1.24, false],
    ];
    for (const [wx, wy, wz, isFront] of wheelCoords) {
      const wh = buildWheel(wr, 0.26, cfg.rimColor);
      wh.position.set(wx, wy, wz);
      group.add(wh);
      wheels.push(wh);
      if (isFront) frontWheels.push(wh);
    }
  } else if (presetName === 'pickup') {
    const W = cfg.width;
    const lowerGeom = extrudeSideProfile([
      [-2.18, 0.42],
      [ 2.15, 0.42],
      [ 2.20, 0.88],
      [ 2.05, 1.08],
      [ 0.95, 1.12],
      [-2.18, 1.10],
    ], W, 0.08);
    bodyGroup.add(new THREE.Mesh(lowerGeom, bodyMat));

    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(W - 0.26, 0.08, 1.82), darkMat);
    bedFloor.position.set(0, 1.11, -1.16);
    bodyGroup.add(bedFloor);

    const cabGeom = extrudeSideProfile([
      [-0.15, 1.08],
      [ 1.02, 1.08],
      [ 0.66, 1.76],
      [-0.12, 1.76],
    ], W - 0.18, 0.06);
    bodyGroup.add(new THREE.Mesh(cabGeom, bodyMat));

    const fWind = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.34, 0.66), glassMat);
    fWind.position.set(0, 1.44, 0.89);
    fWind.rotation.x = -0.50;
    const rWind = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.38, 0.48), glassMat);
    rWind.position.set(0, 1.45, -0.22);
    rWind.rotation.y = Math.PI;
    bodyGroup.add(fWind, rWind);

    for (const side of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.48), glassMat);
      sw.position.set(side * (W * 0.5 - 0.02), 1.44, 0.34);
      sw.rotation.y = side * Math.PI * 0.5;
      bodyGroup.add(sw);

      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.16, 0.12), darkMat);
      mir.position.set(side * (W * 0.5 + 0.10), 1.24, 0.80);
      bodyGroup.add(mir);

      const door = buildHingedDoor(side, 0.90, 1.12, bodyMat, glassMat, chromeMat);
      door.position.set(side * (W * 0.5 + 0.01), 0.52, 0.80);
      bodyGroup.add(door);
      doors[side > 0 ? 'left' : 'right'] = door;
    }

    const fBump = new THREE.Mesh(new THREE.BoxGeometry(W + 0.10, 0.24, 0.22), chromeMat);
    fBump.position.set(0, 0.48, 2.28);
    const rBump = new THREE.Mesh(new THREE.BoxGeometry(W + 0.10, 0.24, 0.22), chromeMat);
    rBump.position.set(0, 0.48, -2.22);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.08), darkMat);
    grille.position.set(0, 0.82, 2.28);
    bodyGroup.add(fBump, rBump, grille);

    for (const sx of [-0.66, 0.66]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.08), headMat);
      hl.position.set(sx, 0.84, 2.27);
      const cone = buildHeadlightCone(6.8, 1.12, sx > 0);
      cone.position.set(sx, 0.82, 2.31);
      cone.visible = !!cfg.headlights;
      bodyGroup.add(hl, cone);
      headlightCones.push(cone);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.08), tailMat);
      tl.position.set(sx * 1.12, 0.82, -2.22);
      bodyGroup.add(tl);

      const bMat = sx > 0 ? leftBlinkMat : rightBlinkMat;
      const fBlink = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.09), bMat);
      fBlink.position.set(sx * 1.25, 0.82, 2.26);
      bodyGroup.add(fBlink);
    }

    exhaustPos.set(-0.60, 0.38, -2.30);
    driverSeatPos.set(0.42, 0.86, 0.35);

    const wheelCoords = [
      [-W * 0.5 + 0.06, wr,  1.42, true],
      [ W * 0.5 - 0.06, wr,  1.42, true],
      [-W * 0.5 + 0.06, wr, -1.36, false],
      [ W * 0.5 - 0.06, wr, -1.36, false],
    ];
    for (const [wx, wy, wz, isFront] of wheelCoords) {
      const wh = buildWheel(wr, 0.30, cfg.rimColor);
      wh.position.set(wx, wy, wz);
      group.add(wh);
      wheels.push(wh);
      if (isFront) frontWheels.push(wh);
    }
  } else if (presetName === 'van') {
    const W = cfg.width;
    const lowerGeom = extrudeSideProfile([
      [-2.12, 0.36],
      [ 2.10, 0.36],
      [ 2.16, 1.05],
      [-2.12, 1.05],
    ], W, 0.08);
    const upperGeom = extrudeSideProfile([
      [-2.10, 1.02],
      [ 2.12, 1.02],
      [ 1.88, 1.92],
      [-1.98, 1.92],
    ], W - 0.04, 0.08);
    bodyGroup.add(new THREE.Mesh(lowerGeom, bodyMat), new THREE.Mesh(upperGeom, accentMat));

    const rack = new THREE.Mesh(new THREE.BoxGeometry(W - 0.45, 0.08, 2.4), chromeMat);
    rack.position.set(0, 2.04, -0.35);
    bodyGroup.add(rack);

    const fWind = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.28, 0.68), glassMat);
    fWind.position.set(0, 1.50, 2.09);
    fWind.rotation.x = -0.25;
    bodyGroup.add(fWind);

    for (const side of [-1, 1]) {
      for (const wz of [1.05, -0.15, -1.35]) {
        const sw = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.58), glassMat);
        sw.position.set(side * (W * 0.5 + 0.01), 1.48, wz);
        sw.rotation.y = side * Math.PI * 0.5;
        bodyGroup.add(sw);
      }
      const door = buildHingedDoor(side, 0.96, 1.32, bodyMat, glassMat, chromeMat);
      door.position.set(side * (W * 0.5 + 0.02), 0.44, 1.56);
      bodyGroup.add(door);
      doors[side > 0 ? 'left' : 'right'] = door;
    }

    const fBump = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 0.20, 0.18), chromeMat);
    fBump.position.set(0, 0.42, 2.24);
    const rBump = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 0.20, 0.18), chromeMat);
    rBump.position.set(0, 0.42, -2.18);
    bodyGroup.add(fBump, rBump);

    for (const sx of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 14), headMat);
      hl.rotation.x = Math.PI * 0.5;
      hl.position.set(sx, 0.78, 2.24);
      const cone = buildHeadlightCone(6.8, 1.12, sx > 0);
      cone.position.set(sx, 0.76, 2.28);
      cone.visible = !!cfg.headlights;
      bodyGroup.add(hl, cone);
      headlightCones.push(cone);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.30, 0.08), tailMat);
      tl.position.set(sx * 1.12, 0.82, -2.18);
      bodyGroup.add(tl);
    }

    exhaustPos.set(-0.55, 0.32, -2.28);
    driverSeatPos.set(0.45, 0.92, 1.25);

    const wheelCoords = [
      [-W * 0.5 + 0.06, wr,  1.32, true],
      [ W * 0.5 - 0.06, wr,  1.32, true],
      [-W * 0.5 + 0.06, wr, -1.28, false],
      [ W * 0.5 - 0.06, wr, -1.28, false],
    ];
    for (const [wx, wy, wz, isFront] of wheelCoords) {
      const wh = buildWheel(wr, 0.26, cfg.rimColor);
      wh.position.set(wx, wy, wz);
      group.add(wh);
      wheels.push(wh);
      if (isFront) frontWheels.push(wh);
    }
  } else {
    // 'scooter' — Retro scooter with unified rotating steering fork + handlebars + front wheel!
    const rearGeom = extrudeSideProfile([
      [-0.78, 0.28],
      [ 0.10, 0.28],
      [ 0.14, 0.46],
      [-0.12, 0.82],
      [-0.74, 0.78],
      [-0.86, 0.52],
    ], 0.52, 0.06);
    bodyGroup.add(new THREE.Mesh(rearGeom, bodyMat));

    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.72, 0.14), bodyMat);
    shield.position.set(0, 0.68, 0.48);
    shield.rotation.x = -0.22;
    const floorboard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.10, 0.62), darkMat);
    floorboard.position.set(0, 0.30, 0.18);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.68), createToonMaterial('#5C3A21'));
    seat.position.set(0, 0.86, -0.34);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.08), tailMat);
    tl.position.set(0, 0.68, -0.84);
    bodyGroup.add(shield, floorboard, seat, tl);

    // Unified steering column + handlebars + headlight + front wheel
    scooterSteerAssembly = new THREE.Group();
    scooterSteerAssembly.position.set(0, 0, 0.56);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.64, 8), chromeMat);
    stem.position.set(0, 0.84, -0.06);
    stem.rotation.x = -0.20;
    const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.68, 8), chromeMat);
    hbar.rotation.z = Math.PI * 0.5;
    hbar.position.set(0, 1.12, -0.12);
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 12), headMat);
    hl.rotation.x = Math.PI * 0.5;
    hl.position.set(0, 1.12, -0.04);
    const cone = buildHeadlightCone(4.8, 0.78, true);
    cone.position.set(0, 1.10, 0.02);
    cone.visible = !!cfg.headlights;
    headlightCones.push(cone);

    const wF = buildWheel(wr, 0.14, cfg.rimColor);
    wF.position.set(0, wr, 0.06);
    scooterSteerAssembly.add(stem, hbar, hl, cone, wF);
    group.add(scooterSteerAssembly);

    const wR = buildWheel(wr, 0.14, cfg.rimColor);
    wR.position.set(0, wr, -0.56);
    group.add(wR);
    wheels.push(wF, wR);

    exhaustPos.set(0.26, 0.24, -0.82);
    driverSeatPos.set(0, 0.96, -0.28);
  }

  group.traverse((o) => {
    if (o.isMesh && !o.userData.noInk && o.material !== glassMat && o.material !== headMat && o.material !== tailMat && o.material !== leftBlinkMat && o.material !== rightBlinkMat) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  // Optional built-in tailpipe exhaust smoke
  let exhaustSmoke = null;
  if (cfg.exhaustSmoke) {
    exhaustSmoke = createRealSmoke({
      preset: 'exhaust',
      position: exhaustPos.clone(),
      scale: presetName === 'scooter' ? 0.35 : 0.52,
      count: 14,
    });
    group.add(exhaustSmoke);
  }

  function setSteer(rad = 0) {
    const clamped = THREE.MathUtils.clamp(rad, -0.58, 0.58);
    if (scooterSteerAssembly) {
      scooterSteerAssembly.rotation.y = clamped;
    } else {
      for (const fw of frontWheels) fw.rotation.y = clamped;
    }
  }

  function setHeadlights(on = true) {
    headMat.color.set(on ? '#FFF6B8' : '#EBF2F7');
    for (const c of headlightCones) c.visible = !!on;
  }

  function setBraking(on = false) {
    tailMat.color.set(on ? '#FF2A1F' : '#B82822');
  }

  function setBlinker(side = null, t = 0) {
    const blinkOn = Math.floor(t * 2.6) % 2 === 0;
    const onCol = '#FFB703';
    const offCol = '#7A4E14';
    leftBlinkMat.color.set((side === 'left' || side === 'hazard') && blinkOn ? onCol : offCol);
    rightBlinkMat.color.set((side === 'right' || side === 'hazard') && blinkOn ? onCol : offCol);
  }

  function setDoorOpen(side = 'left', amount = 0) {
    const d = doors[side];
    if (!d) return;
    const a = THREE.MathUtils.clamp(amount, 0, 1);
    // Left (+X) swings counter-clockwise (-Y), Right (-X) swings clockwise (+Y)
    d.rotation.y = (side === 'left' ? 1 : -1) * a * 1.08;
  }

  function update(t = 0, speed = 0, roll = 0, pitch = 0) {
    const rollAngle = (t * speed) / Math.max(0.1, wr);
    for (const w of wheels) w.spinGroup.rotation.x = rollAngle;
    const bounceAmp = Math.abs(speed) > 0.05 ? 0.015 : 0.005;
    bodyGroup.position.y = Math.sin(t * 24.0) * bounceAmp;
    bodyGroup.rotation.z = roll;
    bodyGroup.rotation.x = pitch;
    if (exhaustSmoke) exhaustSmoke.update(t);
  }

  /**
   * 100% deterministic spline-driving controller!
   * Automatically positions, orients, steers front wheels into turns, rolls chassis,
   * spins wheels by exact arc-length traveled, and activates brake lights on slowdown.
   */
  const _pNow = new THREE.Vector3();
  const _tNow = new THREE.Vector3();
  const _tNext = new THREE.Vector3();
  function driveAlong(curve, t = 0, opts = {}) {
    const duration = opts.duration ?? 5.0;
    const loop = opts.loop ?? false;
    const easeStop = opts.easeStop ?? false;
    const roadY = opts.roadY ?? 0.03;

    let rawU = t / Math.max(0.01, duration);
    rawU = loop ? ((rawU % 1) + 1) % 1 : THREE.MathUtils.clamp(rawU, 0, 1);

    // Optional smooth cubic ease-out braking into a stop
    const u = easeStop ? 1 - Math.pow(1 - rawU, 2.2) : rawU;
    const duDt = (easeStop ? 2.2 * Math.pow(1 - rawU, 1.2) : 1.0) / Math.max(0.01, duration);
    const totalLen = curve.getLength();
    const speed = (!loop && rawU >= 1.0) ? 0 : totalLen * duDt;

    curve.getPointAt(u, _pNow);
    curve.getTangentAt(u, _tNow);
    const uAhead = Math.min(1.0, u + 0.025);
    curve.getTangentAt(uAhead, _tNext);

    group.position.set(_pNow.x, roadY, _pNow.z);
    const heading = Math.atan2(_tNow.x, _tNow.z);
    const nextHeading = Math.atan2(_tNext.x, _tNext.z);
    group.rotation.y = heading;

    // Shortest angular delta for automatic front-wheel steering & cornering body roll
    let dYaw = nextHeading - heading;
    while (dYaw > Math.PI) dYaw -= Math.PI * 2;
    while (dYaw < -Math.PI) dYaw += Math.PI * 2;

    const steerAngle = THREE.MathUtils.clamp(dYaw * 2.8, -0.52, 0.52);
    setSteer(steerAngle);

    // Lean scooter inward like a real motorcycle, roll 4-wheel cars slightly outward!
    const bodyRoll = presetName === 'scooter'
      ? -steerAngle * 0.45 * Math.min(1, speed / 3.0)
      : steerAngle * 0.14 * Math.min(1, speed / 4.0);

    const braking = easeStop && rawU > 0.65 && rawU < 0.99;
    setBraking(braking || (!loop && rawU >= 0.99));
    const brakePitch = braking ? 0.035 : 0.0;

    // Exact arc-length wheel rotation
    const dist = u * totalLen;
    const rollAngle = dist / Math.max(0.1, wr);
    for (const w of wheels) w.spinGroup.rotation.x = rollAngle;
    bodyGroup.position.y = Math.sin(t * 24.0) * (speed > 0.1 ? 0.015 : 0.005);
    bodyGroup.rotation.z = bodyRoll;
    bodyGroup.rotation.x = brakePitch;
    if (exhaustSmoke) exhaustSmoke.update(t);

    return { u, speed, braking, steerAngle };
  }

  group.update = update;
  group.driveAlong = driveAlong;
  group.setSteer = setSteer;
  group.setHeadlights = setHeadlights;
  group.setBraking = setBraking;
  group.setBlinker = setBlinker;
  group.setDoorOpen = setDoorOpen;
  group.exhaustPos = exhaustPos;
  group.driverSeatPos = driverSeatPos;
  group.doors = doors;
  group.dispose = () => {
    if (exhaustSmoke) exhaustSmoke.dispose?.();
    group.traverse((o) => {
      if (o.isMesh) o.geometry?.dispose();
    });
  };
  return group;
}

/**
 * TreeBuilder.js — Real-Leaves Procedural 3D Trees for @codebruhh Comic Ink Scenes
 *
 * Builds multi-level tapered branching trunks & limbs (1 merged BufferGeometry draw call
 * textured with `createTreeBarkTexture`) topped with hundreds of individual alpha-cutout
 * botanical leaf-sprig cards (`InstancedMesh`, 1 draw call) with per-instance sunlit/shadow
 * canopy color gradients and 100% deterministic `uTime` wind-flutter vertex sway.
 *
 * Exports:
 * - `TREE_PRESETS`  — `'oak'`, `'sakura'`, `'autumn'`, `'pine'`
 * - `createRealTree(options)` → `THREE.Group` with `.update(t)` and `.dispose()` (supports `fallingLeaves: true`)
 * - `createFallingLeaves(options)` → `THREE.Group` with `.update(t)` and `.dispose()`
 */

import * as THREE from 'three';
import { createToonMaterial } from '../core/ToonStyle.js';
import { createTreeBarkTexture } from '../core/TextureFactory.js';

function createRng(seed = 1) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const TREE_PRESETS = {
  oak: {
    trunkHeight: 2.35,
    trunkRadius: 0.24,
    barkColor: '#6B4932',
    moss: true,
    boughCount: 5,
    boughSpread: 1.05,
    leafCount: 460,
    leafCardSize: 0.56,
    leafColors: ['#2C7A3B', '#3E9A47', '#58B84E', '#83D154'],
    leafShape: 'broadleaf',
    crownShape: 'dome',
    windStrength: 0.08,
  },
  sakura: {
    trunkHeight: 2.25,
    trunkRadius: 0.21,
    barkColor: '#4E3B3B',
    moss: false,
    boughCount: 6,
    boughSpread: 1.25,
    leafCount: 520,
    leafCardSize: 0.54,
    leafColors: ['#E67A9E', '#F59BB8', '#FFC1D6', '#FFE6F0'],
    leafShape: 'blossom',
    crownShape: 'wide',
    windStrength: 0.10,
  },
  autumn: {
    trunkHeight: 2.40,
    trunkRadius: 0.23,
    barkColor: '#5F412F',
    moss: false,
    boughCount: 5,
    boughSpread: 1.10,
    leafCount: 480,
    leafCardSize: 0.56,
    leafColors: ['#C9381E', '#E85D1A', '#F5941E', '#FFD046'],
    leafShape: 'maple',
    crownShape: 'dome',
    windStrength: 0.09,
  },
  pine: {
    trunkHeight: 3.35,
    trunkRadius: 0.19,
    barkColor: '#5B3E2B',
    moss: false,
    boughCount: 6,
    boughSpread: 0.95,
    leafCount: 520,
    leafCardSize: 0.52,
    leafColors: ['#1B5439', '#246B46', '#2F8254', '#439C62'],
    leafShape: 'needle',
    crownShape: 'cone',
    windStrength: 0.06,
  },
};

const sprigTexCache = new Map();

/**
 * Generates a crisp alpha-cutout botanical leaf-sprig texture (7–11 individual leaves on a twig).
 */
function getLeafSprigTexture(leafShape = 'broadleaf') {
  if (sprigTexCache.has(leafShape)) return sprigTexCache.get(leafShape);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  if (leafShape === 'needle') {
    // Pine needle frond spray
    ctx.strokeStyle = '#5c412c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(128, 240);
    ctx.lineTo(128, 42);
    ctx.stroke();

    for (let i = 0; i < 42; i++) {
      const t = i / 41;
      const y = 220 - t * 175;
      const spread = (1.0 - t * 0.62) * 86;
      for (const side of [-1, 1]) {
        const ang = side * (0.55 + (i % 3) * 0.14);
        const len = spread * (0.75 + (i % 4) * 0.1);
        const ex = 128 + Math.sin(ang) * len;
        const ey = y - Math.cos(ang) * len * 0.65;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#18241e';
        ctx.lineWidth = 10.5;
        ctx.beginPath(); ctx.moveTo(128, y); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : '#d8e6dc';
        ctx.lineWidth = 6.2;
        ctx.beginPath(); ctx.moveTo(128, y); ctx.lineTo(ex, ey); ctx.stroke();
      }
    }
  } else {
    // Botanical twig stem
    ctx.strokeStyle = '#6e523a';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(128, 238);
    ctx.quadraticCurveTo(124, 145, 128, 46);
    ctx.stroke();

    // Cluster of 9 crisp white/tinted leaves (colored per-instance via InstancedMesh.setColorAt)
    const leaves = [
      { x: 128, y: 46,  ang:  0.00, s: 1.05 },
      { x: 94,  y: 78,  ang: -0.78, s: 0.96 },
      { x: 162, y: 78,  ang:  0.78, s: 0.96 },
      { x: 76,  y: 122, ang: -1.12, s: 1.02 },
      { x: 180, y: 122, ang:  1.12, s: 1.02 },
      { x: 88,  y: 168, ang: -1.28, s: 0.94 },
      { x: 168, y: 168, ang:  1.28, s: 0.94 },
      { x: 108, y: 204, ang: -1.45, s: 0.80 },
      { x: 148, y: 204, ang:  1.45, s: 0.80 },
    ];

    for (let i = 0; i < leaves.length; i++) {
      const l = leaves[i];
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(l.ang);
      ctx.scale(l.s, l.s);

      // Slight lightness variation across leaves in the same sprig
      const shade = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ececec' : '#d6d6d6';
      ctx.fillStyle = shade;
      ctx.strokeStyle = '#1c242e';
      ctx.lineWidth = 4.4;

      if (leafShape === 'blossom') {
        // 5-petal sakura blossom cluster
        for (let p = 0; p < 5; p++) {
          ctx.save();
          ctx.rotate((p / 5) * Math.PI * 2);
          ctx.beginPath();
          ctx.ellipse(0, -18, 12, 18, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = '#ffe082';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
      } else if (leafShape === 'maple') {
        // 3-lobed autumn maple leaf
        ctx.beginPath();
        ctx.moveTo(0, 24);
        ctx.lineTo(-28, 8);
        ctx.lineTo(-36, -14);
        ctx.lineTo(-14, -8);
        ctx.lineTo(0, -40);
        ctx.lineTo(14, -8);
        ctx.lineTo(36, -14);
        ctx.lineTo(28, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Classic broadleaf almond leaf with crisp center vein
        ctx.beginPath();
        ctx.moveTo(0, 28);
        ctx.quadraticCurveTo(-30, -2, 0, -42);
        ctx.quadraticCurveTo(30, -2, 0, 28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#b4b4b4';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, 22);
        ctx.lineTo(0, -30);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  sprigTexCache.set(leafShape, tex);
  return tex;
}

/**
 * Append a tapered curved tube segment into raw position/normal/uv/index arrays
 * so the entire branching trunk + limbs + twigs render in 1 single draw call.
 */
function appendTaperedBranch(buf, curve, rStart, rEnd, tubularSegs = 10, radialSegs = 8) {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const baseVert = buf.pos.length / 3;
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const u = i / tubularSegs;
    curve.getPointAt(u, p);
    const radius = THREE.MathUtils.lerp(rStart, rEnd, u);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegs; j++) {
      const v = j / radialSegs;
      const theta = v * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);

      n.set(
        cos * N.x + sin * B.x,
        cos * N.y + sin * B.y,
        cos * N.z + sin * B.z
      ).normalize();

      buf.pos.push(p.x + radius * n.x, p.y + radius * n.y, p.z + radius * n.z);
      buf.norm.push(n.x, n.y, n.z);
      buf.uv.push(v * 1.5, u * 2.5);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = baseVert + i * stride + j;
      const b = baseVert + (i + 1) * stride + j;
      const c = baseVert + (i + 1) * stride + (j + 1);
      const d = baseVert + i * stride + (j + 1);
      buf.idx.push(a, b, d, b, c, d);
    }
  }
}


const singleLeafTexCache = new Map();

/**
 * Generates a crisp hand-inked single leaf or petal alpha-cutout texture for falling/drifting particles.
 */
function getSingleLeafTexture(leafShape = 'broadleaf') {
  if (singleLeafTexCache.has(leafShape)) return singleLeafTexCache.get(leafShape);

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);

  ctx.save();
  ctx.translate(64, 64);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1c242e';
  ctx.lineWidth = 6.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (leafShape === 'blossom') {
    // Classic notched sakura petal
    ctx.beginPath();
    ctx.moveTo(0, 42);
    ctx.bezierCurveTo(-36, 18, -34, -28, -12, -40);
    ctx.lineTo(0, -28);
    ctx.lineTo(12, -40);
    ctx.bezierCurveTo(34, -28, 36, 18, 0, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (leafShape === 'maple') {
    // Crisp 3-lobed autumn maple leaf + petiole
    ctx.beginPath();
    ctx.moveTo(0, 50);
    ctx.lineTo(0, 26);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 28);
    ctx.lineTo(-34, 12);
    ctx.lineTo(-46, -14);
    ctx.lineTo(-18, -8);
    ctx.lineTo(0, -48);
    ctx.lineTo(18, -8);
    ctx.lineTo(46, -14);
    ctx.lineTo(34, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#b0b0b0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 22); ctx.lineTo(0, -34);
    ctx.moveTo(0, 8);  ctx.lineTo(-28, -8);
    ctx.moveTo(0, 8);  ctx.lineTo(28, -8);
    ctx.stroke();
  } else if (leafShape === 'needle') {
    // Pine needle spriglet
    for (const ang of [-0.42, -0.14, 0.14, 0.42]) {
      ctx.save();
      ctx.rotate(ang);
      ctx.strokeStyle = '#18241e';
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(0, 38); ctx.lineTo(0, -40); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 36); ctx.lineTo(0, -38); ctx.stroke();
      ctx.restore();
    }
  } else {
    // Broadleaf almond leaf + vein
    ctx.beginPath();
    ctx.moveTo(0, 48);
    ctx.lineTo(0, 30);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 32);
    ctx.quadraticCurveTo(-36, -2, 0, -48);
    ctx.quadraticCurveTo(36, -2, 0, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#b4b4b4';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 24); ctx.lineTo(0, -34);
    ctx.stroke();
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  singleLeafTexCache.set(leafShape, tex);
  return tex;
}

/**
 * Build deterministic falling/drifting petals or autumn leaves + optional scattered ground carpet
 * in a single InstancedMesh draw call. 100% frame-parallel deterministic via `update(t)`.
 */
export function createFallingLeaves(options = {}) {
  const presetName = options.preset || 'sakura';
  const base = TREE_PRESETS[presetName] || TREE_PRESETS.sakura;
  const leafShape = options.leafShape || base.leafShape || 'blossom';
  const colors = (options.colors || base.leafColors).map((c) => new THREE.Color(c));
  const count = options.count ?? 85;
  const groundCount = options.groundCount ?? 50;
  const totalCount = count + groundCount;
  const defaultSize = leafShape === 'blossom' ? 0.13 : leafShape === 'maple' ? 0.19 : 0.16;
  const leafSize = options.leafSize ?? defaultSize;
  const spawnRadius = options.spawnRadius ?? 1.9;
  const spawnYMin = options.spawnYMin ?? 2.1;
  const spawnYMax = options.spawnYMax ?? 3.9;
  const groundY = options.groundY ?? 0.0;
  const windX = options.windX ?? 0.72;
  const windZ = options.windZ ?? 0.22;
  const fallSpeed = options.fallSpeed ?? 0.62;
  const rng = createRng(options.seed ?? 777);

  const group = new THREE.Group();
  group.name = `FallingLeaves_${presetName}`;
  if (options.position) {
    if (Array.isArray(options.position)) group.position.set(...options.position);
    else group.position.copy(options.position);
  }

  const tex = getSingleLeafTexture(leafShape);
  const geom = new THREE.PlaneGeometry(leafSize, leafSize);
  const mat = createToonMaterial('#ffffff', { map: tex });
  mat.alphaTest = 0.40;
  mat.side = THREE.DoubleSide;

  const mesh = new THREE.InstancedMesh(geom, mat, totalCount);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.noInk = true;
  mesh.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const particles = [];

  for (let i = 0; i < count; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng()) * spawnRadius;
    const yStart = spawnYMin + rng() * (spawnYMax - spawnYMin);
    const fallDist = Math.max(0.6, yStart - (groundY + 0.02));
    const spd = fallSpeed * (0.72 + rng() * 0.56);
    const fallDur = fallDist / spd;
    const restDur = 0.8 + rng() * 0.6;
    const cycleDur = fallDur + restDur;

    particles.push({
      x0: Math.cos(ang) * rad,
      z0: Math.sin(ang) * rad,
      yStart,
      fallDur,
      cycleDur,
      phase: rng() * cycleDur,
      flutterFreq: 2.0 + rng() * 2.4,
      flutterAmp: 0.16 + rng() * 0.22,
      spinX: (rng() - 0.5) * 3.8,
      spinY: (rng() - 0.5) * 3.2,
      spinZ: (rng() - 0.5) * 2.8,
      baseScale: 0.78 + rng() * 0.55,
      landYaw: rng() * Math.PI * 2,
    });

    const c = colors[Math.floor(rng() * colors.length)];
    mesh.setColorAt(i, c);
  }

  // Static scattered fallen petals/leaves resting flat on the ground carpet
  for (let g = 0; g < groundCount; g++) {
    const idx = count + g;
    const ang = rng() * Math.PI * 2;
    const rad = 0.35 + Math.sqrt(rng()) * (spawnRadius * 1.45);
    const gx = Math.cos(ang) * rad + windX * 0.55;
    const gz = Math.sin(ang) * rad + windZ * 0.55;
    dummy.position.set(gx, groundY + 0.014 + (g % 5) * 0.002, gz);
    dummy.rotation.set(-Math.PI * 0.5 + (rng() - 0.5) * 0.14, rng() * Math.PI * 2, (rng() - 0.5) * 0.14);
    dummy.scale.setScalar(0.82 + rng() * 0.48);
    dummy.updateMatrix();
    mesh.setMatrixAt(idx, dummy.matrix);

    const c = colors[Math.floor(rng() * colors.length)];
    mesh.setColorAt(idx, c);
  }

  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  group.add(mesh);

  function update(t = 0) {
    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const localT = ((t + p.phase) % p.cycleDur + p.cycleDur) % p.cycleDur;
      const inAir = localT < p.fallDur;
      const airT = Math.min(localT, p.fallDur);
      const frac = airT / p.fallDur;

      // Smooth fade-in at spawn and fade-out at end of ground rest
      let envScale = 1.0;
      if (localT < 0.28) envScale = localT / 0.28;
      else if (localT > p.cycleDur - 0.35) envScale = Math.max(0.001, (p.cycleDur - localT) / 0.35);

      const flutterX = Math.sin(airT * p.flutterFreq + p.phase) * p.flutterAmp;
      const flutterZ = Math.cos(airT * p.flutterFreq * 0.85 + p.phase * 1.3) * p.flutterAmp * 0.75;
      const x = p.x0 + windX * airT + flutterX;
      const z = p.z0 + windZ * airT + flutterZ;

      if (inAir) {
        const y = THREE.MathUtils.lerp(p.yStart, groundY + 0.02, frac)
          + Math.sin(airT * p.flutterFreq * 1.8 + p.phase) * 0.045 * (1 - frac);
        dummy.position.set(x, y, z);
        dummy.rotation.set(
          Math.sin(airT * p.flutterFreq + p.phase) * 0.95 + airT * p.spinX * 0.35,
          airT * p.spinY + p.landYaw,
          Math.cos(airT * p.flutterFreq * 0.9 + p.phase) * 0.85 + airT * p.spinZ * 0.25
        );
      } else {
        // Settle smoothly flat on the ground
        const settleT = Math.min(1.0, (localT - p.fallDur) / 0.18);
        dummy.position.set(x, groundY + 0.018, z);
        dummy.rotation.set(
          THREE.MathUtils.lerp(-Math.PI * 0.35, -Math.PI * 0.5, settleT),
          p.landYaw,
          0
        );
      }

      dummy.scale.setScalar(p.baseScale * envScale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  update(0);
  group.update = update;
  group.dispose = () => {
    geom.dispose();
    mat.dispose();
  };
  group.leavesMesh = mesh;
  return group;
}

/**
 * Build a complete procedural 3D tree with tapered branching wood & real instanced leaf cards.
 */
export function createRealTree(options = {}) {
  const presetName = options.preset || 'oak';
  const base = TREE_PRESETS[presetName] || TREE_PRESETS.oak;
  const cfg = { ...base, ...options };
  const rng = createRng(cfg.seed ?? 901);

  const group = new THREE.Group();
  group.name = `RealTree_${presetName}`;
  if (cfg.position) {
    if (Array.isArray(cfg.position)) group.position.set(...cfg.position);
    else group.position.copy(cfg.position);
  }
  const scale = cfg.scale ?? 1.0;
  group.scale.setScalar(scale);

  // 1. Build tapered branching trunk + limbs + twigs in 1 merged BufferGeometry
  const buf = { pos: [], norm: [], uv: [], idx: [] };
  const tipAnchors = [];

  const h = cfg.trunkHeight;
  const r0 = cfg.trunkRadius;
  const leanX = (rng() - 0.5) * 0.25;
  const leanZ = (rng() - 0.5) * 0.25;

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.04, 0),
    new THREE.Vector3(leanX * 0.3, h * 0.35, leanZ * 0.3),
    new THREE.Vector3(leanX * 0.75, h * 0.72, leanZ * 0.75),
    new THREE.Vector3(leanX, h, leanZ),
  ]);
  appendTaperedBranch(buf, trunkCurve, r0 * 1.28, r0 * 0.42, 12, 9);

  // Flared roots at base
  for (let rt = 0; rt < 4; rt++) {
    const a = (rt / 4) * Math.PI * 2 + rng() * 0.45;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * r0 * 0.5, 0.26, Math.sin(a) * r0 * 0.5),
      new THREE.Vector3(Math.cos(a) * r0 * 1.45, 0.08, Math.sin(a) * r0 * 1.45),
      new THREE.Vector3(Math.cos(a) * r0 * 2.15, -0.04, Math.sin(a) * r0 * 2.15),
    ]);
    appendTaperedBranch(buf, rootCurve, r0 * 0.42, r0 * 0.12, 5, 6);
  }

  if (cfg.crownShape === 'cone') {
    // Tiered alpine pine boughs radiating along upper 75% of trunk
    const tiers = 7;
    for (let t = 0; t < tiers; t++) {
      const frac = t / (tiers - 1);
      const yBase = THREE.MathUtils.lerp(h * 0.26, h * 0.96, frac);
      const tierLen = THREE.MathUtils.lerp(cfg.boughSpread * 1.15, 0.22, Math.pow(frac, 0.85));
      const arms = Math.max(3, Math.round(6 - frac * 3));
      for (let aIdx = 0; aIdx < arms; aIdx++) {
        const ang = (aIdx / arms) * Math.PI * 2 + t * 0.7 + (rng() - 0.5) * 0.25;
        const start = trunkCurve.getPointAt(THREE.MathUtils.clamp(yBase / h, 0.1, 0.99));
        const mid = start.clone().add(new THREE.Vector3(Math.cos(ang) * tierLen * 0.55, -0.08, Math.sin(ang) * tierLen * 0.55));
        const tip = start.clone().add(new THREE.Vector3(Math.cos(ang) * tierLen, -0.18 + frac * 0.12, Math.sin(ang) * tierLen));
        appendTaperedBranch(buf, new THREE.CatmullRomCurve3([start, mid, tip]), r0 * 0.26 * (1 - frac * 0.5), r0 * 0.06, 6, 5);
        tipAnchors.push({ pos: mid, rad: tierLen * 0.48 });
        tipAnchors.push({ pos: tip, rad: tierLen * 0.44 });
      }
    }
    tipAnchors.push({ pos: trunkCurve.getPointAt(1.0).add(new THREE.Vector3(0, 0.18, 0)), rad: 0.34 });
  } else {
    // Broadleaf / Sakura / Autumn multi-level primary boughs + secondary twigs
    const boughs = cfg.boughCount;
    for (let b = 0; b < boughs; b++) {
      const ang = (b / boughs) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      const startU = 0.62 + (b % 3) * 0.14;
      const start = trunkCurve.getPointAt(Math.min(0.98, startU));
      const len = cfg.boughSpread * (0.85 + rng() * 0.42);
      const lift = (cfg.crownShape === 'wide' ? 0.55 : 0.85) + rng() * 0.45;

      const mid = start.clone().add(new THREE.Vector3(
        Math.cos(ang) * len * 0.55,
        lift * 0.55,
        Math.sin(ang) * len * 0.55
      ));
      const end = start.clone().add(new THREE.Vector3(
        Math.cos(ang) * len,
        lift,
        Math.sin(ang) * len
      ));

      appendTaperedBranch(buf, new THREE.CatmullRomCurve3([start, mid, end]), r0 * 0.46, r0 * 0.16, 8, 6);
      tipAnchors.push({ pos: end, rad: 0.72 });

      // 3 secondary twigs per primary bough
      for (let tw = 0; tw < 3; tw++) {
        const twAng = ang + (tw - 1) * 0.65 + (rng() - 0.5) * 0.25;
        const twStart = tw === 0 ? mid : end;
        const twLen = 0.52 + rng() * 0.40;
        const twEnd = twStart.clone().add(new THREE.Vector3(
          Math.cos(twAng) * twLen,
          0.25 + rng() * 0.42,
          Math.sin(twAng) * twLen
        ));
        appendTaperedBranch(buf, new THREE.CatmullRomCurve3([twStart, twEnd]), r0 * 0.16, r0 * 0.055, 5, 5);
        tipAnchors.push({ pos: twEnd, rad: 0.64 });
      }
    }
    // Crown apex cluster
    tipAnchors.push({ pos: trunkCurve.getPointAt(1.0).add(new THREE.Vector3(0, 0.95, 0)), rad: 0.82 });
  }

  const woodGeom = new THREE.BufferGeometry();
  woodGeom.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  woodGeom.setAttribute('normal', new THREE.Float32BufferAttribute(buf.norm, 3));
  woodGeom.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  woodGeom.setIndex(buf.idx);

  const barkTex = createTreeBarkTexture({ baseColor: cfg.barkColor, moss: cfg.moss, seed: cfg.seed ?? 901 });
  const woodMat = createToonMaterial('#ffffff', { map: barkTex });
  const trunkMesh = new THREE.Mesh(woodGeom, woodMat);
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  group.add(trunkMesh);

  // 2. Real Individual Leaf-Sprig Cards (`InstancedMesh` + deterministic wind sway!)
  const leafTex = getLeafSprigTexture(cfg.leafShape);
  const leafMat = createToonMaterial('#ffffff', { map: leafTex });
  leafMat.alphaTest = 0.42;
  leafMat.side = THREE.DoubleSide;

  const windUniforms = {
    uWindTime: { value: 0 },
    uWindStrength: { value: cfg.windStrength ?? 0.08 },
  };
  leafMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniforms.uWindTime;
    shader.uniforms.uWindStrength = windUniforms.uWindStrength;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
       uniform float uWindTime;
       uniform float uWindStrength;`
    );
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       #ifdef USE_INSTANCING
         vec3 instPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
         float flutter = sin(uWindTime * 2.8 + instPos.x * 2.4 + instPos.z * 2.1 + instPos.y * 1.3);
         float gust = cos(uWindTime * 1.4 + instPos.z * 0.9);
         float tipMask = clamp(uv.y, 0.0, 1.0);
         transformed.x += (flutter * 0.65 + gust * 0.35) * uWindStrength * tipMask;
         transformed.z += sin(uWindTime * 2.2 + instPos.y * 2.7) * uWindStrength * 0.5 * tipMask;
       #endif`
    );
  };

  // Crossed 2-plane botanical sprig geometry so every cluster looks lush from all 360° angles
  const sz = cfg.leafCardSize;
  const p1 = new THREE.PlaneGeometry(sz, sz);
  const p2 = new THREE.PlaneGeometry(sz, sz);
  p2.rotateY(Math.PI * 0.5);

  const leafGeom = new THREE.BufferGeometry();
  const posArr = new Float32Array(p1.attributes.position.array.length * 2);
  posArr.set(p1.attributes.position.array, 0);
  posArr.set(p2.attributes.position.array, p1.attributes.position.array.length);
  const normArr = new Float32Array(p1.attributes.normal.array.length * 2);
  normArr.set(p1.attributes.normal.array, 0);
  normArr.set(p2.attributes.normal.array, p1.attributes.normal.array.length);
  const uvArr = new Float32Array(p1.attributes.uv.array.length * 2);
  uvArr.set(p1.attributes.uv.array, 0);
  uvArr.set(p2.attributes.uv.array, p1.attributes.uv.array.length);
  const idx1 = p1.index.array;
  const idxArr = new Uint16Array(idx1.length * 2);
  idxArr.set(idx1, 0);
  for (let k = 0; k < idx1.length; k++) idxArr[idx1.length + k] = idx1[k] + 4;

  leafGeom.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  leafGeom.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  leafGeom.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  leafGeom.setIndex(new THREE.BufferAttribute(idxArr, 1));
  p1.dispose();
  p2.dispose();

  const leafCount = cfg.leafCount;
  const leavesMesh = new THREE.InstancedMesh(leafGeom, leafMat, leafCount);
  leavesMesh.castShadow = true;
  leavesMesh.receiveShadow = true;
  leavesMesh.userData.noInk = true;

  // Compute crown bounding height for vertical sunlit-to-shaded color gradient
  let minY = Infinity;
  let maxY = -Infinity;
  for (const a of tipAnchors) {
    if (a.pos.y < minY) minY = a.pos.y;
    if (a.pos.y > maxY) maxY = a.pos.y;
  }
  const spanY = Math.max(0.5, maxY - minY);

  const dummy = new THREE.Object3D();
  const palette = cfg.leafColors.map((c) => new THREE.Color(c));
  const tmpCol = new THREE.Color();

  for (let i = 0; i < leafCount; i++) {
    const anchor = tipAnchors[i % tipAnchors.length];
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const r = Math.pow(rng(), 0.55) * anchor.rad;

    const lx = anchor.pos.x + Math.sin(phi) * Math.cos(theta) * r;
    const ly = anchor.pos.y + Math.cos(phi) * r * 0.72;
    const lz = anchor.pos.z + Math.sin(phi) * Math.sin(theta) * r;

    dummy.position.set(lx, ly, lz);
    dummy.rotation.set(
      (rng() - 0.5) * 1.15,
      rng() * Math.PI * 2,
      (rng() - 0.5) * 1.15
    );
    const sc = 0.72 + rng() * 0.62;
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    leavesMesh.setMatrixAt(i, dummy.matrix);

    // Height + sun-direction color grading (darker inner/lower canopy, sunlit golden-bright tips!)
    const hNorm = THREE.MathUtils.clamp((ly - minY + 0.35) / (spanY + 0.7), 0, 1);
    const palPos = THREE.MathUtils.clamp(hNorm * (palette.length - 1) + (rng() - 0.5) * 0.65, 0, palette.length - 1);
    const i0 = Math.floor(palPos);
    const i1 = Math.min(palette.length - 1, i0 + 1);
    tmpCol.copy(palette[i0]).lerp(palette[i1], palPos - i0);
    leavesMesh.setColorAt(i, tmpCol);
  }
  leavesMesh.instanceMatrix.needsUpdate = true;
  if (leavesMesh.instanceColor) leavesMesh.instanceColor.needsUpdate = true;
  group.add(leavesMesh);

  let falling = null;
  if (cfg.fallingLeaves) {
    const fOpts = typeof cfg.fallingLeaves === 'object' ? cfg.fallingLeaves : {};
    falling = createFallingLeaves({
      preset: presetName,
      leafShape: cfg.leafShape,
      colors: cfg.leafColors,
      spawnRadius: Math.max(1.4, cfg.boughSpread * 1.45),
      spawnYMin: Math.max(1.4, minY - 0.15),
      spawnYMax: maxY + 0.25,
      groundY: 0,
      seed: (cfg.seed ?? 901) + 503,
      ...fOpts,
    });
    group.add(falling);
  }

  group.update = (t) => {
    windUniforms.uWindTime.value = t;
    if (falling) falling.update(t);
  };
  group.dispose = () => {
    woodGeom.dispose();
    woodMat.dispose();
    leafGeom.dispose();
    leafMat.dispose();
    if (falling) falling.dispose();
  };
  group.trunkMesh = trunkMesh;
  group.leavesMesh = leavesMesh;
  group.fallingLeaves = falling;
  return group;
}

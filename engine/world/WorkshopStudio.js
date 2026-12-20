import * as THREE from 'three';
import { createToonMaterial } from '../core/ToonStyle.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Procedural @codebruh-style Warm Tiled Workbench Floor Texture:
 * - Warm beige/tan square tiles with subtle per-tile tonal variation
 * - Crisp thin taupe grout grid lines
 * - Organic subtle workshop scuffs/smudges so the floor feels tactile & lived-in
 */
export function createWorkbenchTileTexture(options = {}) {
  const size = options.size || 1024;
  const tiles = options.tiles || 6;
  const seed = options.seed || 42;
  const rand = mulberry32(seed);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Base warm beige (matched to @codebruh studio)
  ctx.fillStyle = '#DDD0BA';
  ctx.fillRect(0, 0, size, size);

  const step = size / tiles;
  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const delta = Math.round((rand() - 0.5) * 9);
      const r = Math.min(255, Math.max(0, 222 + delta));
      const g = Math.min(255, Math.max(0, 209 + delta));
      const b = Math.min(255, Math.max(0, 187 + delta));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(tx * step + 2, ty * step + 2, step - 4, step - 4);
    }
  }

  // Subtle organic grime/scuff smudges across workbench tiles
  for (let i = 0; i < 20; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rx = 20 + rand() * 64;
    const ry = 12 + rand() * 40;
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    grad.addColorStop(0, `rgba(116, 102, 86, ${0.06 + rand() * 0.07})`);
    grad.addColorStop(1, 'rgba(116, 102, 86, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rand() * Math.PI);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Crisp thin grout lines
  ctx.strokeStyle = 'rgba(154, 142, 124, 0.42)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i <= tiles; i++) {
    const p = Math.round(i * step) + 0.5;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Fine warm paper grain
  for (let i = 0; i < 1400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const alpha = 0.018 + rand() * 0.03;
    ctx.fillStyle = rand() > 0.5 ? `rgba(90,78,64,${alpha})` : `rgba(255,250,240,${alpha})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.repeat.set(options.repeatX || 4.0, options.repeatY || 2.8);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural @codebruh-style Warm Cream Pegboard Back Wall Texture:
 * - Bright warm cream background with subtle studio radial vignette
 * - Crisp uniform grid of refined small recessed pegboard holes
 * - Optional faint embossed studio watermark
 */
export function createPegboardWallTexture(options = {}) {
  const size = options.size || 1024;
  const cols = options.cols || 14;
  const rows = options.rows || 14;
  const watermark = options.watermark || '';

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Bright warm cream base
  ctx.fillStyle = '#E6DBC7';
  ctx.fillRect(0, 0, size, size);

  // Soft studio warmth gradient
  const vg = ctx.createRadialGradient(size * 0.5, size * 0.48, size * 0.14, size * 0.5, size * 0.5, size * 0.72);
  vg.addColorStop(0, 'rgba(255, 252, 244, 0.24)');
  vg.addColorStop(1, 'rgba(136, 124, 104, 0.16)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, size, size);

  // Refined uniform pegboard holes
  const stepX = size / cols;
  const stepY = size / rows;
  const holeR = Math.min(stepX, stepY) * 0.088;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = (c + 0.5) * stepX;
      const cy = (r + 0.5) * stepY;

      const hg = ctx.createRadialGradient(cx - holeR * 0.25, cy - holeR * 0.25, holeR * 0.12, cx, cy, holeR);
      hg.addColorStop(0, '#A89D8B');
      hg.addColorStop(0.78, '#BEB3A0');
      hg.addColorStop(1, 'rgba(190, 179, 160, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(cx, cy, holeR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 252, 244, 0.36)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, holeR * 0.94, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }

  if (watermark) {
    ctx.save();
    ctx.font = '800 50px "Arial Rounded MT Bold", "Nunito", sans-serif';
    ctx.fillStyle = 'rgba(135, 122, 104, 0.28)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(watermark, size * 0.5, size * 0.22);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.repeat.set(options.repeatX || 2.8, options.repeatY || 1.6);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the continuous @codebruh Engineering Workshop Studio:
 * - Tiled workbench floor with soft scuffs & shadow receiving
 * - Pegboard back wall with subtle baseboard molding strip
 * - Tuned warm daylight studio lighting
 */
export function createWorkshopStudio(engine, options = {}) {
  const width = options.width || 18;
  const depth = options.depth || 12;
  const height = options.height || 10;
  const wallZ = options.wallZ !== undefined ? options.wallZ : -2.6;

  engine.scene.background = new THREE.Color('#E4D9C5');

  if (options.retuneLights !== false) {
    const toRemove = [];
    engine.scene.traverse((obj) => {
      if (obj.isLight) toRemove.push(obj);
    });
    for (const l of toRemove) l.parent?.remove(l);

    const hemi = new THREE.HemisphereLight('#FFFDF9', '#C8B9A2', 1.12);
    hemi.position.set(0, 10, 0);
    engine.scene.add(hemi);

    const key = new THREE.DirectionalLight('#FFFBF2', 1.22);
    key.position.set(3.8, 7.8, 5.2);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 26;
    const d = 6.5;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0004;
    key.shadow.radius = 3.5;
    engine.scene.add(key);

    const fill = new THREE.DirectionalLight('#F4EBDC', 0.45);
    fill.position.set(-4.5, 3.5, 3.0);
    engine.scene.add(fill);
  }

  const group = new THREE.Group();
  group.name = 'WorkshopStudio';

  const floorTex = createWorkbenchTileTexture({
    repeatX: options.floorRepeatX || 4.2,
    repeatY: options.floorRepeatY || 2.8,
    seed: options.seed || 42
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.92,
    metalness: 0.0
  });
  const floorGeo = new THREE.PlaneGeometry(width, depth);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, wallZ + depth / 2);
  floor.receiveShadow = false;
  floor.userData.noInk = true;
  group.add(floor);

  const wallTex = createPegboardWallTexture({
    repeatX: options.wallRepeatX || 2.8,
    repeatY: options.wallRepeatY || 1.6,
    watermark: options.watermark || ''
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.96,
    metalness: 0.0
  });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(width, height), wallMat);
  wall.position.set(0, height / 2, wallZ);
  wall.receiveShadow = false;
  wall.userData.noInk = true;
  group.add(wall);

  const baseMat = createToonMaterial('#C2B7A4', { steps: 2 });
  const baseboard = new THREE.Mesh(new THREE.BoxGeometry(width, 0.22, 0.07), baseMat);
  baseboard.position.set(0, 0.11, wallZ + 0.035);
  baseboard.receiveShadow = true;
  group.add(baseboard);

  const lipMat = createToonMaterial('#B2A692', { steps: 2 });
  const baseLip = new THREE.Mesh(new THREE.BoxGeometry(width, 0.038, 0.09), lipMat);
  baseLip.position.set(0, 0.225, wallZ + 0.042);
  group.add(baseLip);

  engine.scene.add(group);
  return { group, floor, wall, wallZ };
}

/**
 * Height-Linked Dynamic Floor Contact Shadow:
 */
export function createDynamicShadow(options = {}) {
  const rx = options.radiusX || 0.42;
  const rz = options.radiusZ || 0.22;
  const maxOpacity = options.maxOpacity !== undefined ? options.maxOpacity : 0.34;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
  grad.addColorStop(0, 'rgba(54, 46, 36, 0.90)');
  grad.addColorStop(0.65, 'rgba(54, 46, 36, 0.42)');
  grad.addColorStop(1, 'rgba(54, 46, 36, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: maxOpacity,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.004;
  mesh.scale.set(rx * 2, rz * 2, 1);
  mesh.userData.noInk = true;
  mesh.renderOrder = 1;

  function syncTo(worldX, heightAboveFloor, worldZ, rotY = 0) {
    const h = Math.max(0, heightAboveFloor);
    const scaleBoost = 1 + Math.min(1.1, h * 0.45);
    const fade = Math.max(0.06, 1 - h * 0.48);
    mesh.position.set(worldX, 0.004, worldZ);
    mesh.rotation.z = -rotY;
    mesh.scale.set(rx * 2 * scaleBoost, rz * 2 * scaleBoost, 1);
    mat.opacity = maxOpacity * fade;
  }

  return { mesh, syncTo };
}

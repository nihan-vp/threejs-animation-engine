/**
 * HouseBuilder.js — Ultra-Detailed Procedural Comic 3D Houses for @codebruhh Scenes
 *
 * Builds multi-part architectural 3D houses with real beveled trims, pitched/flat roofs,
 * procedural roof-tile textures, mullioned windows with shutters & flower boxes, front
 * porches with columns & steps, paneled doors, chimneys, and day/night window-glow toggles.
 *
 * Exports:
 * - `HOUSE_PRESETS` — `'suburban'`, `'cottage'`, `'modern'`, `'townhouse'`
 * - `createComicHouse(options)` → `THREE.Group` with `.setWindowGlow(v)`, `.chimneyTop`, `.doorPos`, `.dispose()`
 */

import * as THREE from 'three';
import { createToonMaterial } from '../core/ToonStyle.js';
import { createTexture } from '../core/TextureFactory.js';

export const HOUSE_PRESETS = {
  suburban: {
    wallColor: '#F5E6C8',
    accentColor: '#DFC9A4',
    roofColor: '#B84A39',
    trimColor: '#FFFFFF',
    shutterColor: '#2E6B5E',
    doorColor: '#C83E37',
    foundationColor: '#8B8D92',
    wallStyle: 'siding',
    roofStyle: 'shingle',
  },
  cottage: {
    wallColor: '#EBDCC8',
    accentColor: '#C4684B',
    roofColor: '#6D4C41',
    trimColor: '#4E3629',
    shutterColor: '#4B7F52',
    doorColor: '#7A472A',
    foundationColor: '#7C7A75',
    wallStyle: 'brickPlaster',
    roofStyle: 'scallop',
  },
  modern: {
    wallColor: '#F4F6F8',
    accentColor: '#B57B4C',
    roofColor: '#2E343D',
    trimColor: '#222831',
    shutterColor: '#3A424E',
    doorColor: '#2A303A',
    foundationColor: '#686E78',
    wallStyle: 'modern',
    roofStyle: 'flat',
  },
  townhouse: {
    wallColor: '#E38B6D',
    accentColor: '#D6CFC4',
    roofColor: '#3F4B5B',
    trimColor: '#F7F3EB',
    shutterColor: '#2C4969',
    doorColor: '#264653',
    foundationColor: '#7B7D82',
    wallStyle: 'stucco',
    roofStyle: 'slate',
  },
};

const roofTexCache = new Map();
const sidingTexCache = new Map();
const windowTexCache = new Map();

function getRoofTileTexture(style = 'shingle', baseHex = '#B84A39') {
  const key = `${style}_${baseHex}`;
  if (roofTexCache.has(key)) return roofTexCache.get(key);

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const cols = 6;
  const rh = 256 / rows;
  const cw = 256 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + offset;
      const y = r * rh;
      const shade = ((r * 7 + col * 13) & 3);
      ctx.fillStyle = shade === 0 ? 'rgba(255,255,255,0.10)' : shade === 1 ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.04)';

      if (style === 'scallop') {
        ctx.beginPath();
        ctx.arc(x + cw * 0.5, y + rh * 0.55, cw * 0.52, 0, Math.PI, false);
        ctx.lineTo(x, y);
        ctx.lineTo(x + cw, y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(20,24,30,0.55)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else {
        ctx.fillRect(x + 1, y + 1, cw - 2, rh - 2);
        ctx.strokeStyle = 'rgba(20,24,30,0.48)';
        ctx.lineWidth = 2.2;
        ctx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
        // Bottom shadow lip
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.fillRect(x + 1, y + rh - 4, cw - 2, 3);
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  roofTexCache.set(key, tex);
  return tex;
}

function getSidingTexture(baseHex = '#F5E6C8') {
  if (sidingTexCache.has(baseHex)) return sidingTexCache.get(baseHex);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const planks = 10;
  const ph = 256 / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(0, y, 256, ph);
    ctx.fillStyle = 'rgba(25,30,38,0.22)';
    ctx.fillRect(0, y + ph - 2.5, 256, 2.5);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(0, y, 256, 1.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  sidingTexCache.set(baseHex, tex);
  return tex;
}

function getWindowPaneTexture(mode = 'day') {
  if (windowTexCache.has(mode)) return windowTexCache.get(mode);
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  if (mode === 'night') {
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#FFE38A');
    g.addColorStop(0.65, '#FFB84D');
    g.addColorStop(1, '#E07A2F');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    // Warm soft inner highlight
    ctx.fillStyle = 'rgba(255,255,235,0.32)';
    ctx.beginPath();
    ctx.arc(64, 52, 34, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#72B8E8');
    g.addColorStop(0.55, '#9BD5F7');
    g.addColorStop(1, '#5A9BC9');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    // Crisp diagonal comic sheen stripes
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.beginPath();
    ctx.moveTo(14, 128); ctx.lineTo(78, 0); ctx.lineTo(100, 0); ctx.lineTo(36, 128);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.beginPath();
    ctx.moveTo(52, 128); ctx.lineTo(114, 0); ctx.lineTo(124, 0); ctx.lineTo(62, 128);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  windowTexCache.set(mode, tex);
  return tex;
}

/**
 * Helper to create a detailed 3D comic window with recessed frame, sill, mullions,
 * optional shutters, and optional flower box.
 */
function buildWindow(w, h, mats, opts = {}) {
  const g = new THREE.Group();
  const depth = 0.12;
  const frameT = 0.065;

  // Glass pane
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - frameT, h - frameT), mats.glass);
  pane.position.z = 0.015;
  g.add(pane);

  // Outer frame bars
  const topB = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, frameT, depth), mats.trim);
  topB.position.set(0, h * 0.5, depth * 0.35);
  const botB = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, frameT * 1.25, depth * 1.45), mats.trim);
  botB.position.set(0, -h * 0.5, depth * 0.5);
  const leftB = new THREE.Mesh(new THREE.BoxGeometry(frameT, h, depth), mats.trim);
  leftB.position.set(-w * 0.5, 0, depth * 0.35);
  const rightB = new THREE.Mesh(new THREE.BoxGeometry(frameT, h, depth), mats.trim);
  rightB.position.set(w * 0.5, 0, depth * 0.35);
  g.add(topB, botB, leftB, rightB);

  // Interior muntin crossbars
  if (opts.mullions !== false) {
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, h - frameT, 0.04), mats.trim);
    vBar.position.set(0, 0, 0.03);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(w - frameT, 0.032, 0.04), mats.trim);
    hBar.position.set(0, 0.03, 0.03);
    g.add(vBar, hBar);
  }

  // Optional side shutters
  if (opts.shutters && mats.shutter) {
    const sw = Math.min(0.32, w * 0.36);
    for (const side of [-1, 1]) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(sw, h + 0.02, 0.05), mats.shutter);
      sh.position.set(side * (w * 0.5 + sw * 0.5 + 0.03), 0, 0.035);
      sh.castShadow = true;
      g.add(sh);
    }
  }

  // Optional flower planter box under window sill
  if (opts.flowerBox) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.16, 0.22), mats.woodAccent || mats.shutter);
    box.position.set(0, -h * 0.5 - 0.10, 0.12);
    box.castShadow = true;
    g.add(box);

    const leafMat = createToonMaterial('#3F9E4A');
    const flowerCols = ['#FF6B8B', '#FFD166', '#FF8E53', '#FFFFFF'];
    for (let i = 0; i < 5; i++) {
      const fx = THREE.MathUtils.lerp(-w * 0.38, w * 0.38, i / 4);
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.095, 1), leafMat);
      bush.position.set(fx, -h * 0.5 + 0.01, 0.14);
      g.add(bush);
      const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 0), createToonMaterial(flowerCols[i % flowerCols.length]));
      fl.position.set(fx + (i % 2 ? 0.03 : -0.03), -h * 0.5 + 0.08, 0.17);
      g.add(fl);
    }
  }

  g.traverse((o) => { if (o.isMesh && o !== pane) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

/**
 * Helper to build a detailed front door with inset panels, trim, brass knob, and porch lantern.
 */
function buildFrontDoor(w, h, mats, opts = {}) {
  const g = new THREE.Group();

  // Frame
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.10, 0.12), mats.trim);
  frame.position.set(0, h * 0.5, 0.02);
  g.add(frame);

  // Door leaf
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), mats.door);
  leaf.position.set(0, h * 0.5, 0.05);
  g.add(leaf);

  // Upper glass window or recessed panel
  if (opts.topWindow !== false) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.56, h * 0.28), mats.glass);
    win.position.set(0, h * 0.72, 0.095);
    g.add(win);
  }
  const panel = new THREE.Mesh(new THREE.BoxGeometry(w * 0.64, h * 0.34, 0.03), mats.door);
  panel.position.set(0, h * 0.28, 0.09);
  g.add(panel);

  // Brass doorknob
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), createToonMaterial('#F2C14E'));
  knob.position.set(w * 0.36, h * 0.48, 0.12);
  g.add(knob);

  // Warm porch lantern beside door
  if (opts.lantern !== false) {
    const lanX = w * 0.5 + 0.22;
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.14), createToonMaterial('#2A2F38'));
    bracket.position.set(lanX, h * 0.78, 0.07);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, 0.11), mats.lantern);
    bulb.position.set(lanX, h * 0.76, 0.13);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.08, 4), createToonMaterial('#2A2F38'));
    cap.rotation.y = Math.PI * 0.25;
    cap.position.set(lanX, h * 0.86, 0.13);
    g.add(bracket, bulb, cap);
  }

  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

/**
 * Helper to create an extruded triangular gable roof with overhanging eaves & fascia trim.
 */
function buildGableRoof(width, depth, peakH, roofMat, gableWallMat, trimMat) {
  const g = new THREE.Group();
  const overhangX = 0.34;
  const overhangZ = 0.34;
  const halfW = width * 0.5;
  const halfOW = halfW + overhangX;
  const slopeLen = Math.hypot(halfOW, peakH);
  const slopeAng = Math.atan2(peakH, halfOW);
  const totalD = depth + overhangZ * 2;

  // Left & right pitched roof slabs
  for (const side of [-1, 1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.14, totalD), roofMat);
    slab.position.set(side * halfOW * 0.5, peakH * 0.5, 0);
    slab.rotation.z = -side * slopeAng;
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);
  }

  // Ridge beam cap
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, totalD + 0.06), trimMat);
  ridge.position.set(0, peakH + 0.04, 0);
  ridge.castShadow = true;
  g.add(ridge);

  // Front & back triangular gable infill walls
  const triShape = new THREE.Shape();
  triShape.moveTo(-halfW, 0);
  triShape.lineTo(halfW, 0);
  triShape.lineTo(0, peakH - 0.04);
  triShape.closePath();
  const triGeom = new THREE.ExtrudeGeometry(triShape, { depth: depth, bevelEnabled: false });
  triGeom.translate(0, 0, -depth * 0.5);
  const gableMesh = new THREE.Mesh(triGeom, gableWallMat);
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  g.add(gableMesh);

  return g;
}

/**
 * Build a complete procedural comic 3D house.
 */
export function createComicHouse(options = {}) {
  const presetName = options.preset || 'suburban';
  const base = HOUSE_PRESETS[presetName] || HOUSE_PRESETS.suburban;
  const cfg = { ...base, ...options };

  const group = new THREE.Group();
  group.name = `ComicHouse_${presetName}`;
  if (cfg.position) {
    if (Array.isArray(cfg.position)) group.position.set(...cfg.position);
    else group.position.copy(cfg.position);
  }
  if (cfg.rotationY !== undefined) group.rotation.y = cfg.rotationY;
  if (cfg.scale !== undefined) group.scale.setScalar(cfg.scale);

  // Shared materials for this house
  const dayGlassTex = getWindowPaneTexture('day');
  const nightGlassTex = getWindowPaneTexture('night');
  const glassMat = new THREE.MeshBasicMaterial({ map: (cfg.windowGlow ?? 0) > 0.5 ? nightGlassTex : dayGlassTex });
  const lanternMat = new THREE.MeshBasicMaterial({ color: (cfg.windowGlow ?? 0) > 0.5 ? '#FFE066' : '#FFF4CC' });

  const wallMat = cfg.wallStyle === 'siding'
    ? createToonMaterial('#ffffff', { map: getSidingTexture(cfg.wallColor) })
    : createToonMaterial(cfg.wallColor);

  const brickMat = createToonMaterial('#ffffff', { map: createTexture('brick', { repeatX: 3, repeatY: 2 }) });
  const woodAccentMat = createToonMaterial(cfg.accentColor, { map: createTexture('woodGrain', { repeatX: 2, repeatY: 2 }) });
  const concreteMat = createToonMaterial(cfg.foundationColor, { map: createTexture('concrete', { repeatX: 2, repeatY: 1 }) });
  const trimMat = createToonMaterial(cfg.trimColor);
  const shutterMat = createToonMaterial(cfg.shutterColor);
  const doorMat = createToonMaterial(cfg.doorColor);
  const roofMat = cfg.roofStyle === 'flat'
    ? createToonMaterial(cfg.roofColor)
    : createToonMaterial('#ffffff', { map: getRoofTileTexture(cfg.roofStyle, cfg.roofColor) });

  const mats = { glass: glassMat, trim: trimMat, shutter: shutterMat, door: doorMat, lantern: lanternMat, woodAccent: woodAccentMat };
  let chimneyTop = new THREE.Vector3(0, 5.2, 0);
  let doorPos = new THREE.Vector3(0, 0.35, 2.2);

  if (presetName === 'suburban') {
    const W = 4.6, H = 3.6, D = 3.8;
    // Concrete foundation plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.16, 0.36, D + 0.16), concreteMat);
    plinth.position.set(0, 0.18, 0);
    group.add(plinth);

    // Main 2-story body
    const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), wallMat);
    body.position.set(0, 0.36 + H * 0.5, 0);
    group.add(body);

    // Corner trim boards & horizontal belt course
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const corner = new THREE.Mesh(new THREE.BoxGeometry(0.14, H + 0.04, 0.14), trimMat);
        corner.position.set(sx * (W * 0.5), 0.36 + H * 0.5, sz * (D * 0.5));
        group.add(corner);
      }
    }
    const belt = new THREE.Mesh(new THREE.BoxGeometry(W + 0.12, 0.12, D + 0.12), trimMat);
    belt.position.set(0, 2.22, 0);
    group.add(belt);

    // Gable roof
    const roof = buildGableRoof(W, D, 1.55, roofMat, wallMat, trimMat);
    roof.position.set(0, 0.36 + H, 0);
    group.add(roof);

    // Brick chimney on right roof slope
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.6, 0.62), brickMat);
    chim.position.set(1.45, 0.36 + H + 0.95, -0.55);
    const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.76), concreteMat);
    chimCap.position.set(1.45, 0.36 + H + 1.78, -0.55);
    group.add(chim, chimCap);
    chimneyTop.set(1.45, 0.36 + H + 1.88, -0.55);

    // Front covered porch + steps + columns + railing
    const porchD = 1.25;
    const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(W - 0.4, 0.36, porchD), concreteMat);
    porchDeck.position.set(0, 0.18, D * 0.5 + porchD * 0.5);
    group.add(porchDeck);

    // Entry steps
    for (let s = 0; s < 2; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 0.34), concreteMat);
      step.position.set(-0.75, 0.08 + (1 - s) * 0.14, D * 0.5 + porchD + 0.17 + s * 0.30);
      group.add(step);
    }

    // Porch awning roof
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(W - 0.15, 0.12, porchD + 0.35), roofMat);
    porchRoof.position.set(0, 2.28, D * 0.5 + porchD * 0.5 + 0.08);
    porchRoof.rotation.x = 0.22;
    group.add(porchRoof);

    // 4 Porch columns
    for (const cx of [-1.95, -0.05, 1.95]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.88, 0.14), trimMat);
      col.position.set(cx, 0.36 + 0.94, D * 0.5 + porchD - 0.12);
      group.add(col);
    }
    // Porch railing on right section
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.08), trimMat);
    rail.position.set(0.95, 1.02, D * 0.5 + porchD - 0.12);
    group.add(rail);
    for (let p = 0; p < 7; p++) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.05), trimMat);
      post.position.set(0.1 + p * 0.28, 0.68, D * 0.5 + porchD - 0.12);
      group.add(post);
    }

    // Front door & windows
    const door = buildFrontDoor(0.88, 1.62, mats);
    door.position.set(-0.75, 0.36, D * 0.5);
    group.add(door);
    doorPos.set(-0.75, 0.36, D * 0.5 + porchD + 0.5);

    const w1 = buildWindow(1.15, 1.05, mats, { shutters: true, flowerBox: true });
    w1.position.set(1.05, 1.32, D * 0.5);
    const w2L = buildWindow(0.92, 0.96, mats, { shutters: true });
    w2L.position.set(-1.18, 3.06, D * 0.5);
    const w2R = buildWindow(0.92, 0.96, mats, { shutters: true });
    w2R.position.set(1.18, 3.06, D * 0.5);
    group.add(w1, w2L, w2R);

    // Side windows for 3/4 camera angles
    for (const side of [-1, 1]) {
      const sw = buildWindow(0.92, 0.95, mats, { shutters: true });
      sw.position.set(side * W * 0.5, 3.05, 0);
      sw.rotation.y = side * Math.PI * 0.5;
      group.add(sw);
    }
  } else if (presetName === 'cottage') {
    const W = 4.2, H = 2.75, D = 3.6;
    // Stone base
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, 0.42, D + 0.2), concreteMat);
    basePlinth.position.set(0, 0.21, 0);
    group.add(basePlinth);

    // Brick lower story + warm plaster upper band
    const lower = new THREE.Mesh(new THREE.BoxGeometry(W, 1.45, D), brickMat);
    lower.position.set(0, 0.42 + 0.725, 0);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 1.32, D + 0.08), wallMat);
    upper.position.set(0, 0.42 + 1.45 + 0.66, 0);
    group.add(lower, upper);

    // Tudor dark timber beams across upper facade
    const beamH = new THREE.Mesh(new THREE.BoxGeometry(W + 0.16, 0.14, D + 0.16), trimMat);
    beamH.position.set(0, 0.42 + 1.45, 0);
    group.add(beamH);
    for (const bx of [-W * 0.5, -0.7, 0.7, W * 0.5]) {
      const beamV = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.32, 0.12), trimMat);
      beamV.position.set(bx, 0.42 + 1.45 + 0.66, D * 0.5 + 0.04);
      group.add(beamV);
    }

    // Steep storybook roof
    const roof = buildGableRoof(W + 0.12, D + 0.12, 1.95, roofMat, wallMat, trimMat);
    roof.position.set(0, 0.42 + H, 0);
    group.add(roof);

    // 2nd-story Tudor windows + proud gable attic window
    const cUpL = buildWindow(0.84, 0.78, mats, { shutters: true });
    cUpL.position.set(-0.98, 0.42 + 1.45 + 0.68, D * 0.5 + 0.05);
    const cUpR = buildWindow(0.84, 0.78, mats, { shutters: true });
    cUpR.position.set(0.98, 0.42 + 1.45 + 0.68, D * 0.5 + 0.05);
    const atticWin = buildWindow(0.74, 0.72, mats, { flowerBox: true });
    atticWin.position.set(0, 0.42 + H + 0.78, D * 0.5 + 0.07);
    group.add(cUpL, cUpR, atticWin);

    // Stone chimney on left side
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.1, 0.68), brickMat);
    chim.position.set(-1.55, 0.42 + H + 1.15, -0.3);
    const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.84), concreteMat);
    chimCap.position.set(-1.55, 0.42 + H + 2.22, -0.3);
    group.add(chim, chimCap);
    chimneyTop.set(-1.55, 0.42 + H + 2.32, -0.3);

    // Front door with mini peaked canopy & stepping stones
    const door = buildFrontDoor(0.86, 1.56, mats);
    door.position.set(-0.78, 0.42, D * 0.5);
    group.add(door);
    doorPos.set(-0.78, 0.42, D * 0.5 + 0.7);

    const canopy = buildGableRoof(1.3, 0.75, 0.42, roofMat, wallMat, trimMat);
    canopy.position.set(-0.78, 2.12, D * 0.5 + 0.38);
    group.add(canopy);

    const step = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.24, 0.58), concreteMat);
    step.position.set(-0.78, 0.12, D * 0.5 + 0.32);
    group.add(step);

    const wR = buildWindow(1.12, 0.96, mats, { shutters: true, flowerBox: true });
    wR.position.set(0.95, 1.38, D * 0.5);
    const wSide = buildWindow(0.95, 0.92, mats, { shutters: true, flowerBox: true });
    wSide.position.set(W * 0.5, 1.42, 0);
    wSide.rotation.y = Math.PI * 0.5;
    group.add(wR, wSide);
  } else if (presetName === 'modern') {
    // Sleek 2-story cantilevered contemporary villa
    const lowerBox = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.1, 3.6), wallMat);
    lowerBox.position.set(0, 1.05, 0);
    group.add(lowerBox);

    // Cantilevered upper floor box shifted slightly right + warm wood accent cladding
    const upperBox = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.95, 3.8), wallMat);
    upperBox.position.set(0.85, 3.07, 0.15);
    const woodClad = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.85, 3.86), woodAccentMat);
    woodClad.position.set(-1.55, 3.05, 0.12);
    group.add(upperBox, woodClad);

    // Crisp dark architectural flat roof slabs
    const slabMid = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.18, 4.35), roofMat);
    slabMid.position.set(0, 2.12, 0.2);
    const slabTop = new THREE.Mesh(new THREE.BoxGeometry(5.25, 0.22, 4.45), roofMat);
    slabTop.position.set(0.15, 4.12, 0.18);
    group.add(slabMid, slabTop);

    // Floor-to-ceiling modern glass windows (dark mullions)
    const bigWin1 = buildWindow(2.2, 1.55, mats, { mullions: true });
    bigWin1.position.set(0.95, 1.12, 1.80);
    const bigWin2 = buildWindow(2.4, 1.45, mats, { mullions: true });
    bigWin2.position.set(0.95, 3.08, 2.05);
    const sideWin = buildWindow(1.8, 1.45, mats, { mullions: true });
    sideWin.position.set(2.55, 3.08, 0.15);
    sideWin.rotation.y = Math.PI * 0.5;
    group.add(bigWin1, bigWin2, sideWin);

    // Upper glass-railed balcony on left
    const balcGlass = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.58, 0.04), glassMat);
    balcGlass.position.set(-1.55, 2.52, 2.28);
    const balcTop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.06, 0.08), trimMat);
    balcTop.position.set(-1.55, 2.82, 2.28);
    group.add(balcGlass, balcTop);

    // Modern recessed wooden entry door + floating concrete steps
    const door = buildFrontDoor(0.92, 1.78, mats, { topWindow: true });
    door.position.set(-1.25, 0.18, 1.80);
    group.add(door);
    doorPos.set(-1.25, 0.18, 2.45);

    const step1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.72), concreteMat);
    step1.position.set(-1.25, 0.07, 2.18);
    group.add(step1);
    chimneyTop.set(0.15, 4.3, 0.18);
  } else {
    // 'townhouse' — Tall 3-story European / Urban Rowhouse
    const W = 3.5, H = 5.1, D = 3.4;
    const baseStone = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 1.65, D + 0.08), concreteMat);
    baseStone.position.set(0, 0.825, 0);
    const upperBody = new THREE.Mesh(new THREE.BoxGeometry(W, H - 1.65, D), wallMat);
    upperBody.position.set(0, 1.65 + (H - 1.65) * 0.5, 0);
    group.add(baseStone, upperBody);

    // Ornate cornice bands
    for (const cy of [1.68, 3.45, H]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(W + 0.22, 0.15, D + 0.22), trimMat);
      band.position.set(0, cy, 0);
      group.add(band);
    }

    // Sloped Mansard roof
    const mansard = new THREE.Mesh(new THREE.CylinderGeometry(W * 0.52, W * 0.72, 1.05, 4), roofMat);
    mansard.rotation.y = Math.PI * 0.25;
    mansard.position.set(0, H + 0.55, 0);
    group.add(mansard);

    // Chimney
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.1, 0.48), brickMat);
    chim.position.set(1.1, H + 0.95, -0.4);
    group.add(chim);
    chimneyTop.set(1.1, H + 1.55, -0.4);

    // Stoop steps + front door
    for (let s = 0; s < 3; s++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.28), concreteMat);
      st.position.set(-0.78, 0.07 + (2 - s) * 0.12, D * 0.5 + 0.18 + s * 0.26);
      group.add(st);
    }
    const door = buildFrontDoor(0.84, 1.52, mats);
    door.position.set(-0.78, 0.32, D * 0.5 + 0.02);
    group.add(door);
    doorPos.set(-0.78, 0.32, D * 0.5 + 0.95);

    // Ground window + 2nd & 3rd floor tall shuttered windows
    const gWin = buildWindow(0.95, 1.05, mats, { flowerBox: true });
    gWin.position.set(0.72, 1.02, D * 0.5 + 0.04);
    group.add(gWin);

    for (const wy of [2.56, 4.24]) {
      for (const wx of [-0.78, 0.78]) {
        const tw = buildWindow(0.82, 1.08, mats, { shutters: true, flowerBox: wy < 3.0 });
        tw.position.set(wx, wy, D * 0.5);
        group.add(tw);
      }
    }
  }

  group.traverse((o) => {
    if (o.isMesh && o.material !== glassMat && o.material !== lanternMat) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  group.setWindowGlow = (amount = 1.0) => {
    const night = amount > 0.5;
    glassMat.map = night ? nightGlassTex : dayGlassTex;
    glassMat.needsUpdate = true;
    lanternMat.color.set(night ? '#FFE066' : '#FFF4CC');
  };
  group.chimneyTop = chimneyTop;
  group.doorPos = doorPos;
  group.dispose = () => {
    group.traverse((o) => {
      if (o.isMesh) o.geometry?.dispose();
    });
  };
  return group;
}

import * as THREE from 'three';

const texCache = new Map();

function createRng(seed = 1) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function adjustHex(hex, delta) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  const clampedDelta = Math.max(-0.22, Math.min(0.22, delta));
  hsl.l = Math.max(0.05, Math.min(0.95, hsl.l + clampedDelta));
  c.setHSL(hsl.h, hsl.s, hsl.l);
  return '#' + c.getHexString();
}

function finalizeCanvasTexture(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createHumanFaceTexture(opts = {}) {
  const key = 'face:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const skin = opts.skinTone || '#F4C29F';
  const style = opts.style || 'comic'; // 'comic' (@codebruhh minimalist dots) | 'classic'
  const browMood = opts.browMood || 'neutral';
  const mouthMood = opts.mouthMood || 'flat';

  ctx.fillStyle = skin;
  ctx.fillRect(0, 0, 512, 512);

  if (style === 'comic') {
    // Clean minimalist @codebruhh dot eyes + subtle nose & mouth
    ctx.fillStyle = '#14181F';
    ctx.beginPath();
    ctx.arc(224, 248, 8.5, 0, Math.PI * 2);
    ctx.arc(288, 248, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Subtle nose stroke
    ctx.strokeStyle = adjustHex(skin, -0.2);
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(256, 255);
    ctx.lineTo(252, 282);
    ctx.lineTo(260, 285);
    ctx.stroke();

    // Minimal expressive mouth
    ctx.strokeStyle = '#14181F';
    ctx.lineWidth = 5;
    ctx.beginPath();
    if (mouthMood === 'open') {
      ctx.fillStyle = '#7A2323';
      ctx.ellipse(256, 314, 12, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mouthMood === 'smile') {
      ctx.arc(256, 302, 18, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    } else {
      ctx.moveTo(240, 312);
      ctx.lineTo(272, 312);
      ctx.stroke();
    }
  } else {
    // Classic expressive eyes + brows
    ctx.fillStyle = adjustHex(skin, -0.08);
    ctx.beginPath();
    ctx.ellipse(196, 286, 22, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(316, 286, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    const drawEye = (cx, cy) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 18, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#14181F';
      ctx.stroke();
      ctx.fillStyle = '#14181F';
      ctx.beginPath();
      ctx.arc(cx + 2, cy + 1, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx + 5, cy - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    };
    drawEye(218, 245);
    drawEye(294, 245);

    ctx.strokeStyle = '#1E222B';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    const browOffset = browMood === 'shocked' ? -14 : 0;
    const browTilt = browMood === 'determined' ? 10 : browMood === 'happy' ? -5 : 0;
    ctx.beginPath();
    ctx.moveTo(194, 212 + browOffset - browTilt);
    ctx.lineTo(238, 212 + browOffset + browTilt);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(274, 212 + browOffset + browTilt);
    ctx.lineTo(318, 212 + browOffset - browTilt);
    ctx.stroke();

    ctx.strokeStyle = '#14181F';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(256, 310, 24, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  const tex = finalizeCanvasTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

/**
 * @codebruhh-style painterly watercolor bokeh wall texture (soft overlapping radial circles)
 */
export function createWatercolorWallTexture(opts = {}) {
  const key = 'watercolor:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 77);

  const base = opts.baseColor || '#C2B3D8';
  const darkBlob = opts.blobColor || '#9B89BA';
  const lightBlob = opts.highlightColor || '#DED5ED';
  const blobs = opts.blobs || 34;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < blobs; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 34 + rng() * 68;
    const col = rng() > 0.35 ? darkBlob : lightBlob;
    const grad = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    grad.addColorStop(0, col + '55');
    grad.addColorStop(0.7, col + '33');
    grad.addColorStop(1, col + '00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = finalizeCanvasTexture(canvas, 1, 1);
  texCache.set(key, tex);
  return tex;
}

/**
 * @codebruhh-style organic hand-drawn stipple / sandy substrate texture
 */
export function createStippleSubstrateTexture(opts = {}) {
  const key = 'stipple:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 88);

  const base = opts.baseColor || '#E2C98A';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Hand-drawn curved organic flecks
  ctx.strokeStyle = adjustHex(base, -0.18);
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 420; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const len = 5 + rng() * 9;
    const ang = rng() * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x, y, len * 0.5, ang, ang + 1.6);
    ctx.stroke();
  }

  ctx.fillStyle = adjustHex(base, 0.12);
  for (let i = 0; i < 180; i++) {
    ctx.beginPath();
    ctx.arc(rng() * 512, rng() * 512, 2 + rng() * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = finalizeCanvasTexture(canvas, 1, 1);
  texCache.set(key, tex);
  return tex;
}

/**
 * @codebruhh-style warm comic grid tile texture with subtle per-tile tint & crisp grout lines
 */
export function createComicTileTexture(opts = {}) {
  const key = 'comictile:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 99);

  const base = opts.baseColor || '#CE7B49';
  const grout = opts.groutColor || '#5C301A';
  const cols = opts.cols || 8;
  const rows = opts.rows || 8;
  const cw = 512 / cols;
  const rh = 512 / rows;

  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, 512, 512);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const delta = (rng() - 0.5) * 0.1;
      ctx.fillStyle = adjustHex(base, delta);
      ctx.fillRect(c * cw + 2, r * rh + 2, cw - 4, rh - 4);
    }
  }

  const tex = finalizeCanvasTexture(canvas, 1, 1);
  texCache.set(key, tex);
  return tex;
}

export function createFabricTexture(opts = {}) {
  const key = 'fabric:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 42);

  const base = opts.baseColor || '#D95B38';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  if (opts.pattern === 'stripes') {
    ctx.fillStyle = opts.stripeColor || '#1D242B';
    for (let y = 0; y < 256; y += 42) {
      ctx.fillRect(0, y, 256, 18);
    }
  } else {
    ctx.fillStyle = adjustHex(base, -0.1);
    for (let i = 0; i < 220; i++) {
      const x = Math.floor(rng() * 256);
      const y = Math.floor(rng() * 256);
      ctx.fillRect(x, y, 5, 2);
    }
  }

  const tex = finalizeCanvasTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

export function createFurTexture(opts = {}) {
  const key = 'fur:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 101);

  const base = opts.baseColor || '#D99B52';
  const pattern = opts.pattern || 'solid';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  if (pattern === 'tabby') {
    ctx.fillStyle = adjustHex(base, -0.2);
    for (let y = 16; y < 256; y += 36) {
      ctx.beginPath();
      ctx.ellipse(128, y, 110, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'spotted') {
    ctx.fillStyle = adjustHex(base, -0.22);
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.arc(rng() * 256, rng() * 256, 10 + rng() * 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = adjustHex(base, 0.14);
  ctx.lineWidth = 2;
  for (let i = 0; i < 240; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 2, y + 10);
    ctx.stroke();
  }

  const tex = finalizeCanvasTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

export function createPlumageTexture(opts = {}) {
  const key = 'plumage:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const base = opts.baseColor || '#3B82F6';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = adjustHex(base, -0.18);
  ctx.lineWidth = 3;
  const r = 22;
  for (let row = 0; row < 12; row++) {
    const y = row * 22;
    const offset = (row % 2) * r;
    for (let col = -1; col < 8; col++) {
      ctx.beginPath();
      ctx.arc(col * r * 2 + offset, y, r, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    }
  }

  const tex = finalizeCanvasTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

export function createWoodPlankTexture(opts = {}) {
  const key = 'wood:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 7);

  const base = opts.baseColor || '#C69C6D';
  const rows = opts.plankRows || 6;
  const rowH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const delta = (rng() - 0.5) * 0.16;
    ctx.fillStyle = adjustHex(base, delta);
    ctx.fillRect(0, y, 512, rowH);

    ctx.fillStyle = adjustHex(base, -0.22);
    ctx.fillRect(0, y, 512, 3);
    const splitX = ((r * 173 + Math.floor(rng() * 120)) % 460) + 25;
    ctx.fillRect(splitX, y, 3, rowH);
  }

  const tex = finalizeCanvasTexture(canvas, 1, 1);
  texCache.set(key, tex);
  return tex;
}

export function createWallTexture(opts = {}) {
  const key = 'wall:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 19);

  const base = opts.baseColor || '#EDF2F7';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = adjustHex(base, -0.12);
  for (let i = 0; i < 400; i++) {
    ctx.fillRect(rng() * 256, rng() * 256, 3, 3);
  }

  const tex = finalizeCanvasTexture(canvas, 1, 1);
  texCache.set(key, tex);
  return tex;
}

export function applyWorldUVs(geometry, scale = 0.5) {
  const pos = geometry.attributes.position;
  const norm = geometry.attributes.normal;
  const uv = geometry.attributes.uv;
  if (!pos || !norm || !uv) return;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));

    if (ny >= nx && ny >= nz) {
      uv.setXY(i, x * scale, z * scale);
    } else if (nx >= ny && nx >= nz) {
      uv.setXY(i, z * scale, y * scale);
    } else {
      uv.setXY(i, x * scale, y * scale);
    }
  }
  uv.needsUpdate = true;
}

// ============================================================================
// EXPANDED @CODEBRUHH PROCEDURAL COMIC TEXTURE LIBRARY (12 NEW GENERATORS)
// ============================================================================

/**
 * Staggered running-bond comic brick wall with per-brick tint variation & mortar joints.
 */
export function createBrickWallTexture(opts = {}) {
  const key = 'brick:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 201);

  const base = opts.baseColor || '#C85A3F';
  const mortar = opts.mortarColor || '#DDD3C2';
  const rows = opts.rows || 8;
  const cols = opts.cols || 4;
  const rh = 512 / rows;
  const cw = 512 / cols;
  const gap = opts.mortarWidth || 5;

  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, 512, 512);

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset;
      const y = r * rh;
      const shade = (rng() - 0.5) * 0.16;
      const brickCol = adjustHex(base, shade);
      ctx.fillStyle = brickCol;
      ctx.fillRect(x + gap * 0.5, y + gap * 0.5, cw - gap, rh - gap);

      // Subtle top highlight & bottom bevel
      ctx.fillStyle = adjustHex(brickCol, 0.08);
      ctx.fillRect(x + gap * 0.5, y + gap * 0.5, cw - gap, 4);
      ctx.fillStyle = adjustHex(brickCol, -0.10);
      ctx.fillRect(x + gap * 0.5, y + rh - gap * 0.5 - 4, cw - gap, 4);

      // Hand-drawn comic speckle inside brick
      ctx.fillStyle = adjustHex(brickCol, -0.14);
      for (let s = 0; s < 5; s++) {
        ctx.fillRect(x + gap + rng() * (cw - gap * 2), y + gap + rng() * (rh - gap * 2), 4, 2);
      }
    }
  }

  const tex = finalizeCanvasTexture(canvas, opts.repeatX || 1, opts.repeatY || 1);
  texCache.set(key, tex);
  return tex;
}

/**
 * Painterly urban concrete / sidewalk texture with blotches, seams & hairline cracks.
 */
export function createConcreteTexture(opts = {}) {
  const key = 'concrete:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 202);

  const base = opts.baseColor || '#AEB6C0';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Soft painterly stains
  for (let i = 0; i < 28; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 30 + rng() * 75;
    const c = adjustHex(base, (rng() - 0.5) * 0.14);
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, c + '66');
    g.addColorStop(1, c + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine mineral grit
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rng() > 0.5 ? adjustHex(base, -0.14) : adjustHex(base, 0.12);
    ctx.fillRect(rng() * 512, rng() * 512, 2 + rng() * 2, 2 + rng() * 2);
  }

  // Slab expansion joints
  if (opts.slabs !== false) {
    ctx.strokeStyle = adjustHex(base, -0.22);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 256); ctx.lineTo(512, 256);
    ctx.moveTo(256, 0); ctx.lineTo(256, 512);
    ctx.stroke();
  }

  // 2 subtle hand-drawn hairline cracks
  ctx.strokeStyle = adjustHex(base, -0.24);
  ctx.lineWidth = 2;
  for (let k = 0; k < 2; k++) {
    let cx = 60 + rng() * 380;
    let cy = 60 + rng() * 380;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (rng() - 0.5) * 34;
      cy += (rng() - 0.5) * 34;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  const tex = finalizeCanvasTexture(canvas, opts.repeatX || 1, opts.repeatY || 1);
  texCache.set(key, tex);
  return tex;
}

/**
 * Stylized urban asphalt road with mineral speckles and optional dashed/doubleYellow lane markings.
 */
export function createAsphaltRoadTexture(opts = {}) {
  const key = 'asphalt:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 203);

  const base = opts.baseColor || '#2E333D';
  const markings = opts.markings || 'dashed'; // 'dashed' | 'doubleYellow' | 'none'

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle vertical tire-wear streaks
  ctx.fillStyle = adjustHex(base, -0.05);
  ctx.fillRect(96, 0, 74, 512);
  ctx.fillRect(342, 0, 74, 512);

  // Aggregate speckles
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = rng() > 0.45 ? adjustHex(base, 0.12) : adjustHex(base, -0.10);
    ctx.fillRect(rng() * 512, rng() * 512, 2 + rng() * 2, 2 + rng() * 2);
  }

  if (markings === 'dashed') {
    ctx.fillStyle = opts.lineColor || '#F7C948';
    for (let y = 24; y < 512; y += 128) {
      ctx.fillRect(246, y, 20, 76);
    }
    ctx.fillStyle = '#E8EDF5';
    ctx.fillRect(18, 0, 10, 512);
    ctx.fillRect(484, 0, 10, 512);
  } else if (markings === 'doubleYellow') {
    ctx.fillStyle = '#F7C948';
    ctx.fillRect(240, 0, 11, 512);
    ctx.fillRect(261, 0, 11, 512);
  }

  const tex = finalizeCanvasTexture(canvas, opts.repeatX || 1, opts.repeatY || 1);
  texCache.set(key, tex);
  return tex;
}

/**
 * Rich hardwood plank texture with flowing sinusoidal wood-grain fibers, knots & beveled seams.
 */
export function createWoodGrainTexture(opts = {}) {
  const key = 'woodgrain:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 204);

  const base = opts.baseColor || '#B87B4B';
  const rows = opts.plankRows || 6;
  const rowH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    const y0 = r * rowH;
    const pCol = adjustHex(base, (rng() - 0.5) * 0.14);
    ctx.fillStyle = pCol;
    ctx.fillRect(0, y0, 512, rowH);

    // Flowing organic wood-grain lines
    ctx.strokeStyle = adjustHex(pCol, -0.14);
    ctx.lineWidth = 1.8;
    const phase = rng() * 10;
    const freq = 0.014 + rng() * 0.01;
    for (let g = 0; g < 9; g++) {
      const gy = y0 + (g + 0.5) * (rowH / 9);
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 16) {
        const wy = gy + Math.sin(x * freq + phase + g * 0.5) * 3.8;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    // Occasional wood knot
    if (rng() > 0.45) {
      const kx = 60 + rng() * 390;
      const ky = y0 + rowH * (0.3 + rng() * 0.4);
      ctx.strokeStyle = adjustHex(pCol, -0.2);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 14, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(kx, ky, 7, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Plank seam + subtle top catchlight
    ctx.fillStyle = adjustHex(base, -0.24);
    ctx.fillRect(0, y0, 512, 3);
    ctx.fillStyle = adjustHex(pCol, 0.09);
    ctx.fillRect(0, y0 + 3, 512, 2);

    const splitX = Math.floor(((r * 181 + rng() * 140) % 440) + 36);
    ctx.fillStyle = adjustHex(base, -0.24);
    ctx.fillRect(splitX, y0, 3, rowH);
  }

  const tex = finalizeCanvasTexture(canvas, opts.repeatX || 1, opts.repeatY || 1);
  texCache.set(key, tex);
  return tex;
}

/**
 * Polished comic marble countertop/lobby texture with organic branching mineral veins.
 */
export function createMarbleTexture(opts = {}) {
  const key = 'marble:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 205);

  const base = opts.baseColor || '#F4F3EE';
  const vein = opts.veinColor || '#8E99A8';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Soft cloudy mineral washes
  for (let i = 0; i < 18; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 60 + rng() * 110;
    const g = ctx.createRadialGradient(x, y, 5, x, y, r);
    g.addColorStop(0, vein + '28');
    g.addColorStop(1, vein + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flowing diagonal mineral veins
  for (let v = 0; v < 7; v++) {
    let x = rng() * 512 - 120;
    let y = 0;
    ctx.strokeStyle = vein + (v < 3 ? 'AA' : '55');
    ctx.lineWidth = v < 3 ? 3.2 : 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 22; s++) {
      x += 12 + (rng() - 0.35) * 34;
      y += 24 + (rng() - 0.5) * 14;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = finalizeCanvasTexture(canvas, opts.repeatX || 1, opts.repeatY || 1);
  texCache.set(key, tex);
  return tex;
}

/**
 * Brushed stainless steel / aluminum panel texture with directional micro-streaks & optional rivets.
 */
export function createBrushedMetalTexture(opts = {}) {
  const key = 'metal:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 206);

  const base = opts.baseColor || '#9AA6B5';
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, adjustHex(base, 0.14));
  grad.addColorStop(0.5, base);
  grad.addColorStop(1, adjustHex(base, -0.10));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Horizontal brushed micro-streaks
  for (let i = 0; i < 420; i++) {
    const y = rng() * 512;
    const x = rng() * 440;
    const len = 35 + rng() * 140;
    ctx.fillStyle = rng() > 0.5 ? adjustHex(base, 0.16) + '55' : adjustHex(base, -0.16) + '55';
    ctx.fillRect(x, y, len, 1.5);
  }

  // Crisp comic panel border + rivets
  if (opts.rivets !== false) {
    ctx.strokeStyle = adjustHex(base, -0.25);
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 504, 504);

    const pts = [[24, 24], [488, 24], [24, 488], [488, 488], [256, 24], [256, 488]];
    for (const [rx, ry] of pts) {
      ctx.fillStyle = adjustHex(base, -0.24);
      ctx.beginPath(); ctx.arc(rx + 2, ry + 2, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = adjustHex(base, 0.18);
      ctx.beginPath(); ctx.arc(rx, ry, 6.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  const tex = finalizeCanvasTexture(canvas, opts.repeatX || 1, opts.repeatY || 1);
  texCache.set(key, tex);
  return tex;
}

/**
 * Lush @codebruhh stylized meadow grass with painterly turf patches, curved blades & optional flowers.
 */
export function createGrassTexture(opts = {}) {
  const key = 'grass:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 207);

  const base = opts.baseColor || '#5FB85B';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Soft sunlit & shaded turf patches
  for (let i = 0; i < 26; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 36 + rng() * 72;
    const col = rng() > 0.45 ? adjustHex(base, 0.11) : adjustHex(base, -0.11);
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, col + '88');
    g.addColorStop(1, col + '00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  // Hand-drawn curved grass tuft strokes
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 240; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const h = 10 + rng() * 14;
    ctx.strokeStyle = rng() > 0.4 ? adjustHex(base, -0.18) : adjustHex(base, 0.18);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 4, y - h * 0.6, x - 7 + rng() * 14, y - h);
    ctx.stroke();
  }

  // Tiny comic wildflowers
  if (opts.flowers !== false) {
    const fCols = ['#FFF59D', '#FF8A80', '#FFFFFF', '#FFD54F'];
    for (let i = 0; i < 22; i++) {
      const fx = rng() * 512;
      const fy = rng() * 512;
      ctx.fillStyle = fCols[i % fCols.length];
      ctx.beginPath(); ctx.arc(fx, fy, 3.8, 0, Math.PI * 2); ctx.fill();
    }
  }

  const tex = finalizeCanvasTexture(canvas, opts.repeatX || 1, opts.repeatY || 1);
  texCache.set(key, tex);
  return tex;
}

/**
 * Stylized rounded cobblestone street texture with varied stone tints and mortar gaps.
 */
export function createCobblestoneTexture(opts = {}) {
  const key = 'cobble:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 208);

  const base = opts.baseColor || '#8A8F99';
  const mortar = opts.mortarColor || '#434852';
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, 512, 512);

  const rows = 7;
  const cols = 6;
  const rh = 512 / rows;
  const cw = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off + (rng() - 0.5) * 6;
      const y = r * rh + (rng() - 0.5) * 4;
      const w = cw - 10 + (rng() - 0.5) * 6;
      const h = rh - 10 + (rng() - 0.5) * 5;
      const rad = 14;

      const sCol = adjustHex(base, (rng() - 0.5) * 0.20);
      ctx.fillStyle = sCol;
      ctx.beginPath();
      ctx.roundRect(x + 5, y + 5, Math.max(16, w), Math.max(16, h), rad);
      ctx.fill();

      // Top rim highlight
      ctx.strokeStyle = adjustHex(sCol, 0.14);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(x + 8, y + 8, Math.max(10, w - 6), Math.max(10, h - 6), rad * 0.7);
      ctx.stroke();
    }
  }

  const tex = finalizeCanvasTexture(canvas, opts.repeatX || 1, opts.repeatY || 1);
  texCache.set(key, tex);
  return tex;
}

/**
 * Diagonal twill denim fabric texture with subtle indigo fade & optional gold top-stitching.
 */
export function createDenimTexture(opts = {}) {
  const key = 'denim:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 209);

  const base = opts.baseColor || '#3B5B8C';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  // Diagonal twill weave ribs
  ctx.strokeStyle = adjustHex(base, 0.12);
  ctx.lineWidth = 1.4;
  for (let i = -256; i < 512; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
  }

  // Subtle vertical slub threads
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = rng() > 0.5 ? adjustHex(base, -0.10) : adjustHex(base, 0.10);
    ctx.fillRect(rng() * 256, rng() * 256, 2, 8 + rng() * 14);
  }

  if (opts.stitching) {
    ctx.strokeStyle = '#E8B04B';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(16, 0); ctx.lineTo(16, 256);
    ctx.moveTo(24, 0); ctx.lineTo(24, 256);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const tex = finalizeCanvasTexture(canvas, opts.repeatX || 1, opts.repeatY || 1);
  texCache.set(key, tex);
  return tex;
}

/**
 * Warm kraft cardboard shipping-box texture with pulp fibers, flute ribbing & optional packing tape.
 */
export function createCardboardTexture(opts = {}) {
  const key = 'cardboard:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 210);

  const base = opts.baseColor || '#C79B63';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle corrugated vertical ribs
  for (let x = 0; x < 512; x += 10) {
    ctx.fillStyle = adjustHex(base, -0.04);
    ctx.fillRect(x, 0, 4, 512);
  }

  // Recycled paper pulp fibers
  for (let i = 0; i < 450; i++) {
    ctx.fillStyle = rng() > 0.5 ? adjustHex(base, -0.14) : adjustHex(base, 0.11);
    ctx.fillRect(rng() * 512, rng() * 512, 6 + rng() * 10, 1.5);
  }

  // Center seam + semi-translucent packing tape
  if (opts.tape !== false) {
    ctx.fillStyle = adjustHex(base, -0.22);
    ctx.fillRect(0, 254, 512, 4);
    ctx.fillStyle = 'rgba(232, 206, 152, 0.62)';
    ctx.fillRect(0, 224, 512, 64);
    ctx.strokeStyle = 'rgba(255, 245, 220, 0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 224, 512, 64);
  }

  const tex = finalizeCanvasTexture(canvas, opts.repeatX || 1, opts.repeatY || 1);
  texCache.set(key, tex);
  return tex;
}

/**
 * Classic 2-tone comic diner / kitchen checkerboard tiles with subtle wear & grout lines.
 */
export function createCheckerboardTexture(opts = {}) {
  const key = 'checker:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 211);

  const colorA = opts.colorA || '#F4F1E8';
  const colorB = opts.colorB || '#262C36';
  const grout = opts.groutColor || '#6B7280';
  const cells = opts.cells || 8;
  const sz = 512 / cells;

  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, 512, 512);

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const col = (r + c) % 2 === 0 ? colorA : colorB;
      ctx.fillStyle = adjustHex(col, (rng() - 0.5) * 0.05);
      ctx.fillRect(c * sz + 2, r * sz + 2, sz - 4, sz - 4);
    }
  }

  const tex = finalizeCanvasTexture(canvas, opts.repeatX || 1, opts.repeatY || 1);
  texCache.set(key, tex);
  return tex;
}

/**
 * Clean futuristic sci-fi / lab hull plating with geometric panel lines & glowing accent strip.
 */
export function createSciFiPanelTexture(opts = {}) {
  const key = 'scifi:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const base = opts.baseColor || '#2F394D';
  const accent = opts.accentColor || '#38E8FF';
  const seam = adjustHex(base, -0.22);

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Secondary inset armor plates
  ctx.fillStyle = adjustHex(base, 0.07);
  ctx.fillRect(28, 28, 210, 210);
  ctx.fillRect(274, 28, 210, 210);
  ctx.fillRect(28, 274, 456, 210);

  // Crisp bevel seams
  ctx.strokeStyle = seam;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 500);
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, 210, 210);
  ctx.strokeRect(274, 28, 210, 210);
  ctx.strokeRect(28, 274, 456, 210);

  // Glowing cyan energy strip + vent slots
  ctx.fillStyle = accent;
  ctx.fillRect(54, 250, 404, 10);

  ctx.fillStyle = seam;
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(360, 315 + i * 24, 96, 10);
  }

  const tex = finalizeCanvasTexture(canvas, opts.repeatX || 1, opts.repeatY || 1);
  texCache.set(key, tex);
  return tex;
}

/**
 * Unified texture preset map & 1-line helper: `createTexture('brick', { repeatX: 2 })`
 */

/**
 * Organic tree trunk bark with vertical ridges, meandering dark fissures, knots & optional moss.
 */
export function createTreeBarkTexture(opts = {}) {
  const key = 'bark:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 212);

  const base = opts.baseColor || '#6B4932';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Layered vertical bark ridge strips
  const strips = 24;
  const sw = 512 / strips;
  for (let i = 0; i < strips; i++) {
    const x0 = i * sw;
    ctx.fillStyle = adjustHex(base, (rng() - 0.5) * 0.16);
    ctx.fillRect(x0, 0, sw + 1, 512);
  }

  // Deep meandering vertical bark fissures + sunlit highlight rims
  ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    let x = rng() * 512;
    let y = 0;
    const w = 2.5 + rng() * 4.5;
    const pts = [[x, y]];
    for (let s = 0; s < 14; s++) {
      x += (rng() - 0.5) * 20;
      y += 512 / 14;
      pts.push([x, y]);
    }

    // Highlight edge next to groove
    ctx.strokeStyle = adjustHex(base, 0.14);
    ctx.lineWidth = w * 0.65;
    ctx.beginPath();
    pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px + 3, py) : ctx.lineTo(px + 3, py)));
    ctx.stroke();

    // Dark fissure groove
    ctx.strokeStyle = adjustHex(base, -0.22);
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();
  }

  // Subtle bark knot whorl
  const kx = 140 + rng() * 230;
  const ky = 160 + rng() * 190;
  ctx.strokeStyle = adjustHex(base, -0.24);
  ctx.lineWidth = 3;
  for (let r = 8; r <= 24; r += 8) {
    ctx.beginPath();
    ctx.ellipse(kx, ky, r * 0.7, r * 1.3, 0.1, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Optional painterly moss patches
  if (opts.moss !== false) {
    for (let m = 0; m < 8; m++) {
      const mx = rng() * 512;
      const my = rng() * 512;
      const mr = 18 + rng() * 34;
      const g = ctx.createRadialGradient(mx, my, 2, mx, my, mr);
      g.addColorStop(0, '#5A8F44CC');
      g.addColorStop(0.65, '#4A7A3888');
      g.addColorStop(1, '#4A7A3800');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = finalizeCanvasTexture(canvas, opts.repeatX || 1, opts.repeatY || 1);
  texCache.set(key, tex);
  return tex;
}

/**
 * Lush overlapping @codebruhh leaf canopy texture for tree crowns, bushes & hedges.
 */
export function createFoliageTexture(opts = {}) {
  const key = 'foliage:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 213);

  const base = opts.baseColor || '#3D9948';
  ctx.fillStyle = adjustHex(base, -0.22);
  ctx.fillRect(0, 0, 512, 512);

  // 3 depth layers of overlapping stylized leaves (shadow -> midtone -> sunlit tips)
  const layers = [
    { count: 160, delta: -0.14, size: [26, 40] },
    { count: 180, delta:  0.00, size: [22, 34] },
    { count: 150, delta:  0.14, size: [18, 28] },
  ];

  for (const layer of layers) {
    for (let i = 0; i < layer.count; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const len = layer.size[0] + rng() * (layer.size[1] - layer.size[0]);
      const wid = len * 0.52;
      const ang = rng() * Math.PI * 2;
      const lCol = adjustHex(base, layer.delta + (rng() - 0.5) * 0.08);

      // Wrap-aware draw for seamless tiling
      for (const ox of [-512, 0, 512]) {
        for (const oy of [-512, 0, 512]) {
          const px = x + ox;
          const py = y + oy;
          if (px < -50 || px > 562 || py < -50 || py > 562) continue;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(ang);
          ctx.fillStyle = lCol;
          ctx.strokeStyle = adjustHex(lCol, -0.20);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-len * 0.5, 0);
          ctx.quadraticCurveTo(0, -wid, len * 0.5, 0);
          ctx.quadraticCurveTo(0, wid, -len * 0.5, 0);
          ctx.fill();
          ctx.stroke();

          // Crisp center leaf vein
          ctx.strokeStyle = adjustHex(lCol, 0.14);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-len * 0.35, 0);
          ctx.lineTo(len * 0.32, 0);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }

  // Optional tiny comic blossoms or berries
  if (opts.blossoms) {
    const bCol = opts.blossomColor || '#FFE57F';
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = bCol;
      ctx.beginPath();
      ctx.arc(rng() * 512, rng() * 512, 4 + rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = finalizeCanvasTexture(canvas, opts.repeatX || 1, opts.repeatY || 1);
  texCache.set(key, tex);
  return tex;
}

/**
 * Cozy plush wall-to-wall interior carpet with soft nap streaks & tactile woven micro-tufts.
 */
export function createCarpetTexture(opts = {}) {
  const key = 'carpet:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 214);

  const base = opts.baseColor || '#C8B8A2';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle diagonal plush vacuum/nap shading bands
  for (let i = -512; i < 1024; i += 96) {
    ctx.fillStyle = adjustHex(base, 0.045) + '66';
    ctx.beginPath();
    ctx.moveTo(i, 0); ctx.lineTo(i + 48, 0);
    ctx.lineTo(i - 120, 512); ctx.lineTo(i - 168, 512);
    ctx.closePath();
    ctx.fill();
  }

  // Fine woven grid undertone
  ctx.strokeStyle = adjustHex(base, -0.07) + '55';
  ctx.lineWidth = 1;
  for (let p = 0; p < 512; p += 8) {
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(512, p); ctx.stroke();
  }

  // Dense plush micro-tuft speckles
  for (let i = 0; i < 2200; i++) {
    ctx.fillStyle = rng() > 0.48 ? adjustHex(base, -0.12) : adjustHex(base, 0.11);
    ctx.fillRect(rng() * 512, rng() * 512, 2.5, 2.5);
  }

  const tex = finalizeCanvasTexture(canvas, opts.repeatX || 1, opts.repeatY || 1);
  texCache.set(key, tex);
  return tex;
}

/**
 * Hand-woven comic living-room/bedroom accent rug with framed geometric borders,
 * central diamond medallion, woven yarn lines & crisp edge fringes.
 */
export function createRugTexture(opts = {}) {
  const key = 'rug:' + JSON.stringify(opts);
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rng = createRng(opts.seed || 215);

  const base = opts.baseColor || '#C84B3B';
  const borderCol = opts.borderColor || '#263859';
  const accent = opts.accentColor || '#F4C95D';
  const cream = opts.creamColor || '#F5EBDC';
  const style = opts.style || 'geometric'; // 'geometric' | 'striped' | 'minimal'

  // Cream fringe bands at top & bottom
  ctx.fillStyle = cream;
  ctx.fillRect(0, 0, 512, 512);

  // Fringe yarn lines at top (0..22) and bottom (490..512)
  ctx.strokeStyle = adjustHex(cream, -0.18);
  ctx.lineWidth = 2;
  for (let x = 4; x < 512; x += 8) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, 490); ctx.lineTo(x, 512); ctx.stroke();
  }

  // Main woven rug field
  ctx.fillStyle = base;
  ctx.fillRect(0, 22, 512, 468);

  if (style === 'striped') {
    const bands = [borderCol, accent, cream, base, accent, borderCol];
    const bh = 468 / 12;
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = bands[i % bands.length];
      ctx.fillRect(0, 22 + i * bh, 512, bh);
    }
  } else {
    // Bold outer & inner geometric borders
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 28;
    ctx.strokeRect(22, 44, 468, 424);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(46, 68, 420, 376);

    ctx.strokeStyle = cream;
    ctx.lineWidth = 4;
    ctx.strokeRect(60, 82, 392, 348);

    if (style === 'geometric') {
      // Corner diamonds
      const corners = [[92, 114], [420, 114], [92, 398], [420, 398]];
      for (const [cx, cy] of corners) {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 22); ctx.lineTo(cx + 22, cy);
        ctx.lineTo(cx, cy + 22); ctx.lineTo(cx - 22, cy);
        ctx.closePath(); ctx.fill();
      }

      // Central layered diamond medallion
      const drawDiamond = (rx, ry, col) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(256, 256 - ry); ctx.lineTo(256 + rx, 256);
        ctx.lineTo(256, 256 + ry); ctx.lineTo(256 - rx, 256);
        ctx.closePath(); ctx.fill();
      };
      drawDiamond(128, 108, borderCol);
      drawDiamond(96, 80, cream);
      drawDiamond(64, 52, accent);
      drawDiamond(28, 22, base);
    }
  }

  // Subtle horizontal woven yarn texture over entire rug
  for (let y = 22; y < 490; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(0, y, 512, 2);
  }
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(rng() * 512, 22 + rng() * 468, 4, 2);
  }

  const tex = finalizeCanvasTexture(canvas, opts.repeatX || 1, opts.repeatY || 1);
  texCache.set(key, tex);
  return tex;
}

export const TEXTURE_PRESETS = {
  watercolor: createWatercolorWallTexture,
  stipple: createStippleSubstrateTexture,
  comicTile: createComicTileTexture,
  fabric: createFabricTexture,
  fur: createFurTexture,
  plumage: createPlumageTexture,
  woodPlank: createWoodPlankTexture,
  wall: createWallTexture,
  brick: createBrickWallTexture,
  concrete: createConcreteTexture,
  asphalt: createAsphaltRoadTexture,
  woodGrain: createWoodGrainTexture,
  marble: createMarbleTexture,
  brushedMetal: createBrushedMetalTexture,
  grass: createGrassTexture,
  cobblestone: createCobblestoneTexture,
  denim: createDenimTexture,
  cardboard: createCardboardTexture,
  checkerboard: createCheckerboardTexture,
  sciFiPanel: createSciFiPanelTexture,
  bark: createTreeBarkTexture,
  foliage: createFoliageTexture,
  carpet: createCarpetTexture,
  rug: createRugTexture,
};

export function createTexture(preset = 'brick', opts = {}) {
  const fn = TEXTURE_PRESETS[preset] || createBrickWallTexture;
  return fn(opts);
}

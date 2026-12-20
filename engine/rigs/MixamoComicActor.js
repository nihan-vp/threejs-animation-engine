import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createToonMaterial } from '../core/ToonStyle.js';

const DEG = Math.PI / 180;
const WORLD_X = new THREE.Vector3(1, 0, 0);
const WORLD_Y = new THREE.Vector3(0, 1, 0);
const WORLD_Z = new THREE.Vector3(0, 0, 1);

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Default vibrant @codebruhh flat comic palette (zero photorealistic skin shading).
 */
export const DEFAULT_COMIC_PALETTE = {
  skin: '#F2BF96',      // Flat warm comic peach skin
  eyeWhite: '#FAFCFF',  // Crisp comic sclera
  eyeDark: '#241C1A',   // Comic pupils / iris / eyebrows
  hair: '#252024',      // Flat dark charcoal hair
  sweater: '#E0563E',   // Iconic @codebruhh coral-red top
  collar: '#EEF3F8',    // Crisp off-white collar
  pants: '#3C608F',     // Clean comic denim blue
  shoeUpper: '#363D4A', // Flat dark slate sneaker upper
  shoeSole: '#F2F4F8'   // Crisp comic white sole & laces
};

function hexToRgbArray(hex) {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

/**
 * Strips all photorealistic human shading, pores, and gradients from a Mixamo diffuse
 * image and remaps it to pure flat comic colors. Also auto-detects eye clusters in UV space
 * so `setExpression()` can draw flush comic eyebrows & eyelids with zero clipping!
 */
export function buildComicFaceRig(img, palette = DEFAULT_COMIC_PALETTE) {
  const w = img.naturalWidth || img.width || 1024;
  const h = img.naturalHeight || img.height || 1024;
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = w;
  baseCanvas.height = h;
  const bCtx = baseCanvas.getContext('2d');
  bCtx.drawImage(img, 0, 0, w, h);

  const imgData = bCtx.getImageData(0, 0, w, h);
  const d = imgData.data;

  const SKIN  = hexToRgbArray(palette.skin || DEFAULT_COMIC_PALETTE.skin);
  const WHITE = hexToRgbArray(palette.eyeWhite || DEFAULT_COMIC_PALETTE.eyeWhite);
  const DARK  = hexToRgbArray(palette.eyeDark || DEFAULT_COMIC_PALETTE.eyeDark);

  const scleraPts = [];

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255;
    const g = d[i + 1] / 255;
    const b = d[i + 2] / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    const v = max;
    const s = max === 0 ? 0 : delta / max;

    let out = SKIN;
    if (v < 0.25 || (v < 0.35 && s < 0.24)) {
      out = DARK;
    } else if (v < 0.33 && s < 0.30) {
      const t = (v - 0.25) / 0.08;
      out = [
        Math.round(DARK[0] * (1 - t) + SKIN[0] * t),
        Math.round(DARK[1] * (1 - t) + SKIN[1] * t),
        Math.round(DARK[2] * (1 - t) + SKIN[2] * t)
      ];
    } else if (s < 0.15 && v > 0.54) {
      out = WHITE;
      const px = (i / 4) % w;
      const py = Math.floor((i / 4) / w);
      // Sample sclera points for automatic eye bounding-box detection
      if (px % 2 === 0 && py % 2 === 0) scleraPts.push([px, py]);
    }

    d[i] = out[0];
    d[i + 1] = out[1];
    d[i + 2] = out[2];
    d[i + 3] = 255;
  }

  bCtx.putImageData(imgData, 0, 0);

  // Split detected sclera pixels into left & right eye clusters around median X
  let eyeBoxes = null;
  if (scleraPts.length > 20) {
    const xs = scleraPts.map((p) => p[0]).sort((a, b) => a - b);
    const midX = (xs[0] + xs[xs.length - 1]) * 0.5;
    const makeBox = (pts) => {
      if (pts.length < 5) return null;
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const [x, y] of pts) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
      return { cx: (minX + maxX) * 0.5, cy: (minY + maxY) * 0.5, w: Math.max(12, maxX - minX), h: Math.max(8, maxY - minY) };
    };
    const left = makeBox(scleraPts.filter((p) => p[0] < midX));
    const right = makeBox(scleraPts.filter((p) => p[0] >= midX));
    if (left && right && Math.abs(left.cy - right.cy) < h * 0.15) {
      eyeBoxes = { left, right };
    }
  }

  // Live canvas used by the CanvasTexture so expressions redraw cleanly on demand
  const liveCanvas = document.createElement('canvas');
  liveCanvas.width = w;
  liveCanvas.height = h;
  const ctx = liveCanvas.getContext('2d');
  ctx.drawImage(baseCanvas, 0, 0);

  const texture = new THREE.CanvasTexture(liveCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = true;
  texture.needsUpdate = true;

  let lastKey = 'neutral:0';

  function renderExpression(mood = 'neutral', { blink = 0 } = {}) {
    const bQuant = Math.round(clamp(blink, 0, 1) * 10) / 10;
    const key = `${mood}:${bQuant}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.drawImage(baseCanvas, 0, 0);
    if (!eyeBoxes) {
      texture.needsUpdate = true;
      return;
    }

    const skinCss = palette.skin || DEFAULT_COMIC_PALETTE.skin;
    const darkCss = palette.eyeDark || DEFAULT_COMIC_PALETTE.eyeDark;
    const drawEyeOverlay = (box, isLeft) => {
      const sign = isLeft ? 1 : -1;
      // 1. Comic Blink (flat skin eyelid + crisp dark lash line)
      if (bQuant > 0.05) {
        const lidH = box.h * 1.45 * bQuant;
        ctx.fillStyle = skinCss;
        ctx.fillRect(box.cx - box.w * 0.72, box.cy - box.h * 0.75, box.w * 1.44, lidH);
        ctx.strokeStyle = darkCss;
        ctx.lineWidth = Math.max(3, box.h * 0.16);
        ctx.lineCap = 'round';
        ctx.beginPath();
        const yLine = box.cy - box.h * 0.75 + lidH;
        ctx.moveTo(box.cx - box.w * 0.58, yLine);
        ctx.lineTo(box.cx + box.w * 0.58, yLine);
        ctx.stroke();
      }

      // 2. Expressive Comic Eyebrows directly above each eye
      if (mood !== 'neutral') {
        const browY = box.cy - box.h * (mood === 'shocked' ? 1.55 : 1.15);
        const halfW = box.w * 0.65;
        let tilt = 0;
        let arch = 0;
        if (mood === 'angry') tilt = 0.38 * sign;
        else if (mood === 'sad') tilt = -0.34 * sign;
        else if (mood === 'shocked') arch = -box.h * 0.38;
        else if (mood === 'happy') arch = -box.h * 0.22;
        else if (mood === 'smug') tilt = isLeft ? -0.22 : 0.26;

        ctx.strokeStyle = darkCss;
        ctx.lineWidth = Math.max(4, box.h * 0.24);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(box.cx - halfW, browY - halfW * tilt);
        ctx.quadraticCurveTo(box.cx, browY + arch, box.cx + halfW, browY + halfW * tilt);
        ctx.stroke();
      }
    };

    drawEyeOverlay(eyeBoxes.left, true);
    drawEyeOverlay(eyeBoxes.right, false);
    texture.needsUpdate = true;
  }

  return { texture, renderExpression };
}

/**
 * Posterizes sneaker textures into crisp 2-color flat comic shoes (upper + sole).
 */
export function flattenShoesToComicTexture(img, palette = DEFAULT_COMIC_PALETTE) {
  const w = img.naturalWidth || img.width || 512;
  const h = img.naturalHeight || img.height || 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);

  const UPPER = hexToRgbArray(palette.shoeUpper || DEFAULT_COMIC_PALETTE.shoeUpper);
  const SOLE  = hexToRgbArray(palette.shoeSole || DEFAULT_COMIC_PALETTE.shoeSole);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
    const c = lum > 0.48 ? SOLE : UPPER;
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = true;
  tex.needsUpdate = true;
  return tex;
}


/**
 * Surgically repaints grey alien GLB skin to flat comic green while keeping dark eyes & mouth untouched.
 */
export function flattenAlienSkinToComicTexture(img, skinHex = '#7ED957', darkHex = '#121418', flipY = false) {
  const w = Math.min(1024, img.naturalWidth || img.width || 1024);
  const h = Math.min(1024, img.naturalHeight || img.height || 1024);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);

  const GRN = hexToRgbArray(skinHex);
  const DRK = hexToRgbArray(darkHex);
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
    if (lum < 0.27) {
      d[i] = DRK[0]; d[i + 1] = DRK[1]; d[i + 2] = DRK[2];
    } else if (lum < 0.35) {
      const t = (lum - 0.27) / 0.08;
      d[i]     = Math.round(DRK[0] * (1 - t) + GRN[0] * t);
      d[i + 1] = Math.round(DRK[1] * (1 - t) + GRN[1] * t);
      d[i + 2] = Math.round(DRK[2] * (1 - t) + GRN[2] * t);
    } else {
      d[i] = GRN[0]; d[i + 1] = GRN[1]; d[i + 2] = GRN[2];
    }
    d[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = flipY;
  tex.needsUpdate = true;
  return tex;
}

function rotateBoneWorld(bone, worldAxis, angleRad) {
  if (!bone || !bone.parent || Math.abs(angleRad) < 1e-5) return;
  bone.parent.updateMatrixWorld(true);
  const parentWorldQuat = new THREE.Quaternion();
  bone.parent.getWorldQuaternion(parentWorldQuat);
  const localAxis = worldAxis.clone().normalize().applyQuaternion(parentWorldQuat.clone().invert());
  const dq = new THREE.Quaternion().setFromAxisAngle(localAxis, angleRad);
  bone.quaternion.premultiply(dq);
  bone.updateMatrixWorld(true);
}

/**
 * AI-Readable Semantic Pose Library (ALL values in intuitive degrees!).
 */
export const SEMANTIC_POSES = {
  idle: {
    head:     { turn: 6, nod: 0, tilt: 2 },
    torso:    { twist: -3, lean: 1, bend: 0 },
    leftArm:  { raise: 16, forward: 4, elbow: 14 },
    rightArm: { raise: 16, forward: 4, elbow: 14 },
    leftLeg:  { forward: 2, out: 3, knee: 3 },
    rightLeg: { forward: -2, out: 3, knee: 3 }
  },
  wave: {
    head:     { turn: -10, nod: -4, tilt: -8 },
    torso:    { twist: 6, lean: -2, bend: -4 },
    leftArm:  { raise: 15, forward: 5, elbow: 16 },
    rightArm: { raise: 112, forward: 18, elbow: 78 },
    leftLeg:  { forward: 3, out: 4, knee: 4 },
    rightLeg: { forward: -3, out: 4, knee: 4 }
  },
  point: {
    head:     { turn: -12, nod: 0, tilt: -3 },
    torso:    { twist: -10, lean: 6, bend: 0 },
    leftArm:  { raise: 16, forward: -6, elbow: 22 },
    rightArm: { raise: 22, forward: 82, elbow: 8 },
    leftLeg:  { forward: 10, out: 4, knee: 8 },
    rightLeg: { forward: -10, out: 4, knee: 10 }
  },
  shrug: {
    head:     { turn: 4, nod: -4, tilt: 12 },
    torso:    { twist: 0, lean: -4, bend: 2 },
    leftArm:  { raise: 44, forward: 22, elbow: 88 },
    rightArm: { raise: 44, forward: 22, elbow: 88 },
    leftLeg:  { forward: 0, out: 5, knee: 5 },
    rightLeg: { forward: 0, out: 5, knee: 5 }
  },
  think: {
    head:     { turn: 10, nod: 10, tilt: -8 },
    torso:    { twist: -6, lean: 4, bend: 0 },
    leftArm:  { raise: 14, forward: 18, elbow: 65 },
    rightArm: { raise: 32, forward: 58, elbow: 115 },
    leftLeg:  { forward: 4, out: 3, knee: 4 },
    rightLeg: { forward: -4, out: 3, knee: 6 }
  },
  shocked: {
    head:     { turn: 0, nod: -10, tilt: 4 },
    torso:    { twist: 0, lean: -10, bend: 0 },
    leftArm:  { raise: 78, forward: 38, elbow: 95 },
    rightArm: { raise: 78, forward: 38, elbow: 95 },
    leftLeg:  { forward: -6, out: 8, knee: 14 },
    rightLeg: { forward: 8, out: 8, knee: 12 }
  },
  celebrate: {
    head:     { turn: 0, nod: -12, tilt: 5 },
    torso:    { twist: 0, lean: -6, bend: 0 },
    leftArm:  { raise: 145, forward: 15, elbow: 28 },
    rightArm: { raise: 145, forward: 15, elbow: 28 },
    leftLeg:  { forward: 8, out: 7, knee: 10 },
    rightLeg: { forward: -8, out: 7, knee: 14 }
  },
  holdItem: {
    head:     { turn: -8, nod: 6, tilt: 0 },
    torso:    { twist: -5, lean: 4, bend: 0 },
    leftArm:  { raise: 16, forward: 4, elbow: 16 },
    rightArm: { raise: 22, forward: 52, elbow: 68 },
    leftLeg:  { forward: 4, out: 3, knee: 4 },
    rightLeg: { forward: -4, out: 3, knee: 4 }
  }
};

function mergePose(base, overrides = {}) {
  const out = {};
  for (const part of ['head', 'torso', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg']) {
    out[part] = { ...(base[part] || {}), ...(overrides[part] || {}) };
  }
  return out;
}

export function blendPoses(poseA, poseB, alpha) {
  const t = clamp(alpha, 0, 1);
  const out = {};
  for (const part of ['head', 'torso', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg']) {
    out[part] = {};
    const a = poseA[part] || {};
    const b = poseB[part] || {};
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of keys) {
      out[part][k] = lerp(a[k] ?? 0, b[k] ?? 0, t);
    }
  }
  return out;
}

const CANONICAL_SUFFIXES = {
  hips: 'Hips',
  spine: 'Spine',
  chest: 'Spine1',
  upperChest: 'Spine2',
  neck: 'Neck',
  head: 'Head',
  leftArm: 'LeftArm',
  rightArm: 'RightArm',
  leftForeArm: 'LeftForeArm',
  rightForeArm: 'RightForeArm',
  leftHand: 'LeftHand',
  rightHand: 'RightHand',
  leftThigh: 'LeftUpLeg',
  rightThigh: 'RightUpLeg',
  leftShin: 'LeftLeg',
  rightShin: 'RightLeg',
  leftFoot: 'LeftFoot',
  rightFoot: 'RightFoot'
};

export class MixamoComicActor {
  constructor(fbx, options = {}, internals = {}) {
    this.group = new THREE.Group();
    this.model = fbx;
    this.group.add(fbx);

    this.height = options.height ?? 1.72;
    this.groundY = options.groundY ?? 0;
    this.bones = {};
    this.restQuats = new WeakMap();
    this.baseY = 0;
    this._faceRigs = internals.faceRigs || [];
    this._partMats = internals.partMats || {};

    fbx.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(fbx);
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = this.height / Math.max(0.01, size.y);
    fbx.scale.setScalar(scale);

    fbx.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(fbx);
    this.baseY = -scaledBox.min.y;
    fbx.position.set(0, this.baseY, 0);
    this.group.position.y = this.groundY;

    const rawBones = {};
    fbx.traverse((child) => {
      if (child.isBone && !rawBones[child.name]) {
        rawBones[child.name] = child;
        this.restQuats.set(child, child.quaternion.clone());
      }
    });

    for (const [canon, suffix] of Object.entries(CANONICAL_SUFFIXES)) {
      const alts = suffix === 'Spine1' ? ['Spine1', 'Spine01'] : suffix === 'Spine2' ? ['Spine2', 'Spine02'] : [suffix];
      for (const [rawName, bone] of Object.entries(rawBones)) {
        if (alts.some((suf) => rawName.toLowerCase().endsWith(suf.toLowerCase()))) {
          this.bones[canon] = bone;
          break;
        }
      }
    }
    this._allTopBones = Object.values(rawBones);
    this.rawBones = rawBones;
    this.fingerBones = { left: {}, right: {} };
    for (const [rawName, bone] of Object.entries(rawBones)) {
      const m = rawName.match(/(Left|Right)Hand(Thumb|Index|Middle|Ring|Pinky)([123])$/i);
      if (m) {
        const sideKey = m[1].toLowerCase();
        const fingerKey = m[2].toLowerCase();
        const idx = parseInt(m[3], 10) - 1;
        if (!this.fingerBones[sideKey][fingerKey]) this.fingerBones[sideKey][fingerKey] = [];
        this.fingerBones[sideKey][fingerKey][idx] = bone;
      }
    }
    this._heldProps = new Map();
    // Auto-detect bind arm angle from straight down (T-pose ~90 deg, A-pose ~42 deg)
    this.bindArmDeg = options.bindArmDeg ?? 90;
    if (options.bindArmDeg === undefined && this.bones.leftArm && this.bones.leftForeArm) {
      fbx.updateMatrixWorld(true);
      const pA = new THREE.Vector3(), pF = new THREE.Vector3();
      this.bones.leftArm.getWorldPosition(pA);
      this.bones.leftForeArm.getWorldPosition(pF);
      const dir = pF.sub(pA).normalize();
      if (dir.lengthSq() > 0.5) {
        this.bindArmDeg = clamp(Math.acos(clamp(-dir.y, -1, 1)) * (180 / Math.PI), 20, 110);
      }
    }
    this.pose('idle');
  }

  static load(url, options = {}) {
    const palette = { ...DEFAULT_COMIC_PALETTE, ...(options.palette || {}) };
    const flatFace = options.flatFace !== false;
    const isGlb = /\.(glb|gltf)(\?.*)?$/i.test(url);

    if (isGlb) {
      return new Promise((resolve, reject) => {
        const loader = new GLTFLoader();
        loader.load(url, async (gltf) => {
          const root = gltf.scene;
          const skinHex = options.skinColor || (options.style === 'alienGreen' ? '#7ED957' : palette.skin);
          root.traverse((child) => {
            if (!child.isMesh) return;
            child.castShadow = true;
            child.receiveShadow = true;
            const origMat = child.material;
            const origMap = origMat && origMat.map ? origMat.map : null;
            if (origMap && origMap.image) {
              const map = options.style === 'alienGreen'
                ? flattenAlienSkinToComicTexture(origMap.image, skinHex, '#121418', false)
                : origMap;
              child.material = createToonMaterial('#FFFFFF', { map, steps: 2 });
            } else {
              child.material = createToonMaterial(skinHex, { steps: 2 });
            }
          });
          const actor = new MixamoComicActor(root, options);
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          resolve(actor);
        }, undefined, reject);
      });
    }

    return new Promise((resolve, reject) => {
      const pendingRemaps = [];
      const faceRigs = [];
      const partMats = {};
      let loadedFbx = null;
      const manager = new THREE.LoadingManager();

      manager.onLoad = async () => {
        for (const item of pendingRemaps) {
          const img = item.origMap.image;
          if (img) {
            if (typeof img.decode === 'function') await img.decode().catch(() => {});
            if (item.isShoes) {
              item.toonMat.map = flattenShoesToComicTexture(img, palette);
            } else {
              const rig = buildComicFaceRig(img, palette);
              item.toonMat.map = rig.texture;
              faceRigs.push(rig);
            }
            item.toonMat.needsUpdate = true;
          }
        }
        const actor = new MixamoComicActor(loadedFbx, options, { faceRigs, partMats });
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        resolve(actor);
      };

      const loader = new FBXLoader(manager);
      loader.load(url, (fbx) => {
        fbx.traverse((child) => {
          if (!child.isMesh) return;
          const name = (child.name || '').toLowerCase();
          if (name.includes('eyelash')) {
            child.visible = false;
            return;
          }

          child.castShadow = true;
          child.receiveShadow = true;

          if (name.includes('sweater') || name.includes('shirt') || name.includes('top') || name.includes('jacket')) {
            const mat = createToonMaterial(palette.sweater, { steps: 2 });
            child.material = mat;
            partMats.sweater = mat;
            return;
          }
          if (name.includes('collar')) {
            const mat = createToonMaterial(palette.collar, { steps: 2 });
            child.material = mat;
            partMats.collar = mat;
            return;
          }
          if (name.includes('pants') || name.includes('bottom') || name.includes('jeans')) {
            const mat = createToonMaterial(palette.pants, { steps: 2 });
            child.material = mat;
            partMats.pants = mat;
            return;
          }
          if (name.includes('hair')) {
            const mat = createToonMaterial(palette.hair, { steps: 2 });
            child.material = mat;
            partMats.hair = mat;
            return;
          }

          const oldMats = Array.isArray(child.material) ? child.material : [child.material];
          const isShoes = name.includes('shoe') || name.includes('boot') || name.includes('sneaker');

          const newMats = oldMats.map((m) => {
            if (!m || !m.map || !flatFace) {
              return createToonMaterial(isShoes ? palette.shoeUpper : palette.skin, { steps: 2 });
            }
            const toonMat = createToonMaterial('#FFFFFF', { map: m.map, steps: 2 });
            pendingRemaps.push({ origMap: m.map, toonMat, isShoes });
            return toonMat;
          });
          child.material = Array.isArray(child.material) ? newMats : newMats[0];
        });

        loadedFbx = fbx;
      }, undefined, reject);
    });
  }

  /** Set dynamic comic facial expression ('neutral'|'angry'|'shocked'|'sad'|'happy'|'smug') & blink (0..1). */
  setExpression(mood = 'neutral', opts = {}) {
    for (const rig of this._faceRigs) {
      rig.renderExpression(mood, opts);
    }
    return this;
  }

  /** Swap outfit color dynamically mid-episode (part: 'sweater'|'pants'|'collar'|'hair'). */
  setOutfitColor(part, hex) {
    if (this._partMats[part]) this._partMats[part].color.set(hex);
    return this;
  }

  resetBindPose() {
    for (const b of this._allTopBones) {
      b.quaternion.copy(this.restQuats.get(b));
    }
    this.model.position.y = this.baseY;
    this.model.updateMatrixWorld(true);
  }

  setPose(poseInput = {}) {
    this.resetBindPose();
    const p = mergePose(SEMANTIC_POSES.idle, poseInput);

    const twist = clamp(p.torso.twist ?? 0, -45, 45) * DEG;
    const lean  = clamp(p.torso.lean ?? 0, -30, 45) * DEG;
    const bend  = clamp(p.torso.bend ?? 0, -30, 30) * DEG;
    rotateBoneWorld(this.bones.spine, WORLD_Y, twist * 0.45);
    rotateBoneWorld(this.bones.spine, WORLD_X, lean * 0.45);
    rotateBoneWorld(this.bones.spine, WORLD_Z, bend * 0.45);
    rotateBoneWorld(this.bones.chest, WORLD_Y, twist * 0.55);
    rotateBoneWorld(this.bones.chest, WORLD_X, lean * 0.55);
    rotateBoneWorld(this.bones.chest, WORLD_Z, bend * 0.55);

    const hTurn = clamp(p.head.turn ?? 0, -65, 65) * DEG;
    const hNod  = clamp(p.head.nod ?? 0, -35, 40) * DEG;
    const hTilt = clamp(p.head.tilt ?? 0, -30, 30) * DEG;
    rotateBoneWorld(this.bones.head, WORLD_Y, hTurn);
    rotateBoneWorld(this.bones.head, WORLD_X, hNod);
    rotateBoneWorld(this.bones.head, WORLD_Z, hTilt);

    const lRaise = clamp(p.leftArm.raise ?? 16, 0, 165);
    const lFwd   = clamp(p.leftArm.forward ?? 0, -65, 130) * DEG;
    const lElbow = clamp(p.leftArm.elbow ?? 12, 0, 140) * DEG;
    rotateBoneWorld(this.bones.leftArm, WORLD_Z, -(this.bindArmDeg - lRaise) * DEG);
    rotateBoneWorld(this.bones.leftArm, WORLD_X, -lFwd);
    rotateBoneWorld(this.bones.leftForeArm, WORLD_X, -lElbow * 0.72);
    rotateBoneWorld(this.bones.leftForeArm, WORLD_Z, lElbow * 0.48);

    const rRaise = clamp(p.rightArm.raise ?? 16, 0, 165);
    const rFwd   = clamp(p.rightArm.forward ?? 0, -65, 130) * DEG;
    const rElbow = clamp(p.rightArm.elbow ?? 12, 0, 140) * DEG;
    rotateBoneWorld(this.bones.rightArm, WORLD_Z, (this.bindArmDeg - rRaise) * DEG);
    rotateBoneWorld(this.bones.rightArm, WORLD_X, -rFwd);
    rotateBoneWorld(this.bones.rightForeArm, WORLD_X, -rElbow * 0.72);
    rotateBoneWorld(this.bones.rightForeArm, WORLD_Z, -rElbow * 0.48);

    const lLegFwd = clamp(p.leftLeg.forward ?? 0, -65, 95) * DEG;
    const lLegOut = clamp(p.leftLeg.out ?? 2, -15, 45) * DEG;
    const lKnee   = clamp(p.leftLeg.knee ?? 0, 0, 130) * DEG;
    rotateBoneWorld(this.bones.leftThigh, WORLD_X, -lLegFwd);
    rotateBoneWorld(this.bones.leftThigh, WORLD_Z, lLegOut);
    rotateBoneWorld(this.bones.leftShin, WORLD_X, lKnee);

    const rLegFwd = clamp(p.rightLeg.forward ?? 0, -65, 95) * DEG;
    const rLegOut = clamp(p.rightLeg.out ?? 2, -15, 45) * DEG;
    const rKnee   = clamp(p.rightLeg.knee ?? 0, 0, 130) * DEG;
    rotateBoneWorld(this.bones.rightThigh, WORLD_X, -rLegFwd);
    rotateBoneWorld(this.bones.rightThigh, WORLD_Z, -rLegOut);
    rotateBoneWorld(this.bones.rightShin, WORLD_X, rKnee);

    return this;
  }

  pose(name = 'idle', overrides = {}) {
    const base = SEMANTIC_POSES[name] || SEMANTIC_POSES.idle;
    return this.setPose(mergePose(base, overrides));
  }

  animate(action, t = 0, speed = 1.0) {
    const ph = t * speed;
    if (action === 'walk') {
      const s = Math.sin(ph * 6.0);
      const c = Math.cos(ph * 6.0);
      this.setPose({
        head:     { turn: -s * 4, nod: Math.abs(c) * 3, tilt: s * 2 },
        torso:    { twist: -s * 10, lean: 6, bend: s * 2 },
        leftArm:  { raise: 16, forward: -s * 28, elbow: 18 + Math.max(0, -s) * 18 },
        rightArm: { raise: 16, forward: s * 28, elbow: 18 + Math.max(0, s) * 18 },
        leftLeg:  { forward: s * 28, out: 3, knee: Math.max(0, -c) * 42 + 6 },
        rightLeg: { forward: -s * 28, out: 3, knee: Math.max(0, c) * 42 + 6 }
      });
      this.model.position.y = this.baseY + Math.abs(s) * 0.032;
      return this;
    }

    if (action === 'run') {
      const s = Math.sin(ph * 9.5);
      const c = Math.cos(ph * 9.5);
      this.setPose({
        head:     { turn: -s * 5, nod: -4, tilt: s * 3 },
        torso:    { twist: -s * 14, lean: 16, bend: s * 3 },
        leftArm:  { raise: 22, forward: -s * 48, elbow: 82 },
        rightArm: { raise: 22, forward: s * 48, elbow: 82 },
        leftLeg:  { forward: s * 46, out: 4, knee: Math.max(0, -c) * 68 + 12 },
        rightLeg: { forward: -s * 46, out: 4, knee: Math.max(0, c) * 68 + 12 }
      });
      this.model.position.y = this.baseY + Math.abs(s) * 0.065;
      return this;
    }

    if (action === 'wave') {
      const w = Math.sin(ph * 7.5);
      return this.pose('wave', {
        head:     { turn: -10 + w * 4, tilt: -8 + w * 3 },
        rightArm: { raise: 112 + w * 10, forward: 18, elbow: 76 + w * 18 }
      });
    }

    if (action === 'talk') {
      const g1 = Math.sin(ph * 4.2);
      const g2 = Math.cos(ph * 2.9);
      return this.setPose({
        head:     { turn: g2 * 10, nod: g1 * 6, tilt: g2 * 5 },
        torso:    { twist: g2 * 5, lean: 3 + g1 * 2, bend: 0 },
        leftArm:  { raise: 24 + Math.max(0, -g1) * 12, forward: 26 + g2 * 12, elbow: 62 + g1 * 18 },
        rightArm: { raise: 26 + Math.max(0, g1) * 14, forward: 32 - g2 * 14, elbow: 68 - g1 * 18 },
        leftLeg:  { forward: 3, out: 3, knee: 4 },
        rightLeg: { forward: -3, out: 3, knee: 4 }
      });
    }

    if (action === 'panic') {
      const p1 = Math.sin(ph * 11.0);
      return this.setPose({
        head:     { turn: p1 * 18, nod: -10, tilt: -p1 * 8 },
        torso:    { twist: p1 * 10, lean: -8, bend: p1 * 4 },
        leftArm:  { raise: 120 + p1 * 20, forward: 25, elbow: 45 - p1 * 20 },
        rightArm: { raise: 120 - p1 * 20, forward: 25, elbow: 45 + p1 * 20 },
        leftLeg:  { forward: p1 * 16, out: 7, knee: 18 },
        rightLeg: { forward: -p1 * 16, out: 7, knee: 18 }
      });
    }

    const br = Math.sin(ph * 2.2);
    return this.pose('idle', {
      head:     { turn: 6 + Math.sin(ph * 0.9) * 6, nod: br * 2, tilt: 2 + Math.cos(ph * 0.7) * 2 },
      torso:    { lean: 1 + br * 1.2 },
      leftArm:  { raise: 16 + br * 1.5, forward: 4, elbow: 14 + br * 2 },
      rightArm: { raise: 16 + br * 1.5, forward: 4, elbow: 14 + br * 2 }
    });
  }

  attachToHand(side, mesh, offset = [0, 0.06, 0.04], rotDeg = [0, 0, 0]) {
    const hand = side === 'left' ? this.bones.leftHand : this.bones.rightHand;
    if (!hand) return this;
    const invScale = 1 / Math.max(1e-4, this.model.scale.x);
    const holder = new THREE.Group();
    holder.scale.setScalar(invScale);
    holder.position.set(offset[0] * invScale, offset[1] * invScale, offset[2] * invScale);
    holder.rotation.set(rotDeg[0] * DEG, rotDeg[1] * DEG, rotDeg[2] * DEG);
    holder.add(mesh);
    hand.add(holder);
    return holder;
  }

  getHeadPosition() {
    this.group.updateMatrixWorld(true);
    const p = new THREE.Vector3();
    if (this.bones.head) this.bones.head.getWorldPosition(p);
    else { this.group.getWorldPosition(p); p.y += this.height * 0.88; }
    return p;
  }

  getHandPosition(side = 'right') {
    this.group.updateMatrixWorld(true);
    const hand = side === 'left' ? this.bones.leftHand : this.bones.rightHand;
    const p = new THREE.Vector3();
    if (hand) hand.getWorldPosition(p);
    return p;
  }

  /**
   * Curl Mixamo finger chains cleanly for realistic item holding.
   * Presets: 'open' | 'fist' | 'pinch' | 'cup' | 'point' | 'tray'
   */
  setHandGrip(side = 'right', preset = 'open') {
    const fMap = this.fingerBones?.[side];
    if (!fMap || Object.keys(fMap).length === 0) return this;
    const CURLS = {
      open:  { thumb: 4,  index: 6,  middle: 8,  ring: 10, pinky: 12 },
      fist:  { thumb: 42, index: 72, middle: 76, ring: 78, pinky: 80 },
      pinch: { thumb: 32, index: 44, middle: 56, ring: 64, pinky: 70 },
      cup:   { thumb: 22, index: 34, middle: 38, ring: 40, pinky: 42 },
      point: { thumb: 40, index: 4,  middle: 74, ring: 78, pinky: 80 },
      tray:  { thumb: 10, index: 12, middle: 12, ring: 14, pinky: 16 }
    };
    const cfg = CURLS[preset] || CURLS.open;
    const sign = side === 'left' ? 1 : -1;
    for (const [finger, chain] of Object.entries(fMap)) {
      const deg = cfg[finger] ?? 10;
      chain.forEach((bone, idx) => {
        if (!bone) return;
        const rest = this.restQuats.get(bone);
        if (rest) bone.quaternion.copy(rest);
        const factor = idx === 0 ? 0.85 : (idx === 1 ? 1.0 : 0.75);
        const axis = finger === 'thumb' ? new THREE.Vector3(0, 0, sign) : new THREE.Vector3(1, 0, 0);
        const dq = new THREE.Quaternion().setFromAxisAngle(axis, deg * factor * DEG);
        bone.quaternion.multiply(dq);
      });
    }
    return this;
  }

  /**
   * Accurately snap a prop into the palm socket using its `userData.gripPoint` (if present),
   * preventing palm clipping and applying the requested finger grip preset.
   */
  grab(prop, side = 'right', gripPreset = 'pinch', opts = {}) {
    const customOffset = Array.isArray(opts) ? opts : (opts.offset || null);
    const customRotDeg = opts.rotDeg || null;
    const keepLevel = opts.keepLevel ?? false;
    if (!prop) return null;
    if (this._heldProps.has(prop)) {
      const prev = this._heldProps.get(prop);
      if (prev.holder.parent) prev.holder.parent.remove(prev.holder);
      this._heldProps.delete(prop);
    }
    const hand = side === 'left' ? this.bones.leftHand : this.bones.rightHand;
    if (!hand) return null;

    this.group.updateMatrixWorld(true);
    const ws = new THREE.Vector3(1, 1, 1);
    hand.getWorldScale(ws);
    const invX = 1 / Math.max(1e-4, ws.x);
    const invY = 1 / Math.max(1e-4, ws.y);
    const invZ = 1 / Math.max(1e-4, ws.z);

    const holder = new THREE.Group();
    holder.scale.set(invX, invY, invZ);

    const palmOff = customOffset || (side === 'left' ? [-0.015, 0.075, 0.03] : [0.015, 0.075, 0.03]);
    const rotDeg = customRotDeg || prop.userData?.gripPoint?.rotDeg || [0, 0, 0];
    holder.position.set(palmOff[0] * invX, palmOff[1] * invY, palmOff[2] * invZ);
    holder.rotation.set(rotDeg[0] * DEG, rotDeg[1] * DEG, rotDeg[2] * DEG);

    const gp = prop.userData?.gripPoint?.pos || [0, 0, 0];
    prop.position.set(-gp[0], -gp[1], -gp[2]);
    prop.rotation.set(0, 0, 0);
    holder.add(prop);
    hand.add(holder);
    if (keepLevel) {
      this.group.updateMatrixWorld(true);
      const handWorldQ = new THREE.Quaternion();
      hand.getWorldQuaternion(handWorldQ);
      const actorWorldQ = new THREE.Quaternion();
      this.group.getWorldQuaternion(actorWorldQ);
      // Level holder to actor's horizontal yaw so plates/pizza/mugs stay flat!
      holder.quaternion.copy(handWorldQ.clone().invert().multiply(actorWorldQ));
    }

    this._heldProps.set(prop, { holder, side });
    this.setHandGrip(side, gripPreset);
    return holder;
  }

  /**
   * Release a held prop back into `newParent` (e.g. scene) preserving its exact world transform.
   */
  release(prop, newParent) {
    const rec = this._heldProps.get(prop);
    if (!rec) return this;
    this.group.updateMatrixWorld(true);
    if (newParent && newParent.attach) newParent.attach(prop);
    if (rec.holder.parent) rec.holder.parent.remove(rec.holder);
    this._heldProps.delete(prop);
    this.setHandGrip(rec.side, 'open');
    return this;
  }

  /**
   * Seamlessly hand off a prop from one actor to another.
   */
  static transferProp(prop, fromActor, toActor, toSide = 'right', gripPreset = 'pinch') {
    if (fromActor && fromActor._heldProps?.has(prop)) {
      const rec = fromActor._heldProps.get(prop);
      if (rec.holder.parent) rec.holder.parent.remove(rec.holder);
      fromActor._heldProps.delete(prop);
      fromActor.setHandGrip(rec.side, 'open');
    }
    return toActor.grab(prop, toSide, gripPreset);
  }

  /**
   * Analytical 2-bone arm IK (Shoulder -> ForeArm -> Hand) in world space.
   * Solves exact shoulder & elbow rotations so the hand reaches `worldTarget` accurately
   * without backward elbow bends or torso clipping.
   */
  reachTo(side = 'right', worldTarget, weight = 1.0) {
    const arm = side === 'left' ? this.bones.leftArm : this.bones.rightArm;
    const fore = side === 'left' ? this.bones.leftForeArm : this.bones.rightForeArm;
    const hand = side === 'left' ? this.bones.leftHand : this.bones.rightHand;
    if (!arm || !fore || !hand || weight <= 0.001) return this;

    const target = worldTarget.isVector3 ? worldTarget.clone() : new THREE.Vector3(...worldTarget);
    this.group.updateMatrixWorld(true);

    const pS = new THREE.Vector3();
    const pE = new THREE.Vector3();
    const pH = new THREE.Vector3();
    arm.getWorldPosition(pS);
    fore.getWorldPosition(pE);
    hand.getWorldPosition(pH);

    const L1 = Math.max(0.05, pS.distanceTo(pE));
    const L2 = Math.max(0.05, pE.distanceTo(pH));
    const toT = target.clone().sub(pS);
    const maxReach = (L1 + L2) * 0.992;
    const minReach = Math.abs(L1 - L2) + 0.04;
    const dist = clamp(toT.length(), minReach, maxReach);
    const dirT = toT.normalize();

    const actorQuat = new THREE.Quaternion();
    this.group.getWorldQuaternion(actorQuat);
    const sideSign = side === 'left' ? 1 : -1;
    const poleDir = new THREE.Vector3(sideSign * 0.55, -0.75, -0.35).applyQuaternion(actorQuat).normalize();
    const bendNormal = poleDir.clone().addScaledVector(dirT, -poleDir.dot(dirT));
    if (bendNormal.lengthSq() < 1e-5) bendNormal.set(0, -1, 0);
    bendNormal.normalize();

    const cosA = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
    const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    const desiredElbow = pS.clone()
      .addScaledVector(dirT, L1 * cosA)
      .addScaledVector(bendNormal, L1 * sinA);

    const aimBone = (bone, childBone, desiredWorldDir, w) => {
      this.group.updateMatrixWorld(true);
      const bPos = new THREE.Vector3(), cPos = new THREE.Vector3();
      bone.getWorldPosition(bPos);
      childBone.getWorldPosition(cPos);
      const curDir = cPos.sub(bPos).normalize();
      if (curDir.lengthSq() < 0.5) return;
      const worldDelta = new THREE.Quaternion().setFromUnitVectors(curDir, desiredWorldDir);
      const parentWorldQ = new THREE.Quaternion();
      if (bone.parent) bone.parent.getWorldQuaternion(parentWorldQ);
      const curWorldQ = new THREE.Quaternion();
      bone.getWorldQuaternion(curWorldQ);
      const targetWorldQ = worldDelta.multiply(curWorldQ);
      const blendedWorldQ = curWorldQ.clone().slerp(targetWorldQ, clamp(w, 0, 1));
      bone.quaternion.copy(parentWorldQ.invert().multiply(blendedWorldQ));
    };

    const upperDir = desiredElbow.clone().sub(pS).normalize();
    aimBone(arm, fore, upperDir, weight);

    this.group.updateMatrixWorld(true);
    fore.getWorldPosition(pE);
    const lowerDir = target.clone().sub(pE).normalize();
    aimBone(fore, hand, lowerDir, weight);

    return this;
  }

  /**
   * Smoothly rotate chest (20%), neck (35%), and head (45%) to look at any 3D world point
   * (another character's face, a held prop, or the camera), clamped to natural limits.
   */
  lookAt(worldTarget, weight = 0.85) {
    if (!this.bones.head || weight <= 0.001) return this;
    const target = worldTarget.isVector3 ? worldTarget.clone() : new THREE.Vector3(...worldTarget);
    this.group.updateMatrixWorld(true);

    const headPos = this.getHeadPosition();
    const toTarget = target.sub(headPos);
    if (toTarget.lengthSq() < 1e-4) return this;

    const invActorQ = new THREE.Quaternion();
    this.group.getWorldQuaternion(invActorQ).invert();
    const localDir = toTarget.normalize().applyQuaternion(invActorQ);

    const yawDeg = clamp(Math.atan2(localDir.x, localDir.z) * (180 / Math.PI), -58, 58) * weight;
    const pitchDeg = clamp(-Math.asin(clamp(localDir.y, -1, 1)) * (180 / Math.PI), -32, 34) * weight;

    if (this.bones.chest) {
      rotateBoneWorld(this.bones.chest, WORLD_Y, yawDeg * 0.20 * DEG);
      rotateBoneWorld(this.bones.chest, WORLD_X, pitchDeg * 0.15 * DEG);
    }
    if (this.bones.neck) {
      rotateBoneWorld(this.bones.neck, WORLD_Y, yawDeg * 0.35 * DEG);
      rotateBoneWorld(this.bones.neck, WORLD_X, pitchDeg * 0.35 * DEG);
    }
    rotateBoneWorld(this.bones.head, WORLD_Y, yawDeg * 0.45 * DEG);
    rotateBoneWorld(this.bones.head, WORLD_X, pitchDeg * 0.50 * DEG);
    return this;
  }

  getHeadTopWorld(yOffset = 0.38) {
    const p = this.getHeadPosition();
    p.y += yOffset;
    return p;
  }
}

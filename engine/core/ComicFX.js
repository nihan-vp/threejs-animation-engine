import * as THREE from 'three';
import { createToonMaterial } from './ToonStyle.js';

const clamp01 = (x) => Math.max(0, Math.min(1, x));

/**
 * ComicFX — 2D-in-3D comic popups, toon smoke poofs, manga speed lines,
 * B&W impact flash frames, and 1-line scene mood swaps.
 */

function makePopupTexture(type) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (type === '!' || type === '?') {
    ctx.font = '900 190px "Arial Black", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 22;
    ctx.strokeStyle = '#111318';
    ctx.strokeText(type, 128, 134);
    ctx.fillStyle = type === '!' ? '#FF4757' : '#FFD43B';
    ctx.fillText(type, 128, 134);
  } else if (type === 'sweat') {
    ctx.beginPath();
    ctx.moveTo(128, 28);
    ctx.bezierCurveTo(195, 115, 200, 220, 128, 224);
    ctx.bezierCurveTo(56, 220, 61, 115, 128, 28);
    ctx.closePath();
    ctx.fillStyle = '#5CC8FF';
    ctx.fill();
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#111318';
    ctx.stroke();
    // Comic specular shine
    ctx.beginPath();
    ctx.ellipse(104, 132, 12, 26, -0.25, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  } else if (type === 'anger') {
    ctx.strokeStyle = '#111318';
    ctx.lineWidth = 24;
    const drawCorner = (sx, sy) => {
      ctx.beginPath();
      ctx.moveTo(128 + sx * 18, 128 + sy * 78);
      ctx.quadraticCurveTo(128 + sx * 18, 128 + sy * 18, 128 + sx * 78, 128 + sy * 18);
      ctx.stroke();
    };
    drawCorner(-1, -1); drawCorner(1, -1); drawCorner(-1, 1); drawCorner(1, 1);
    ctx.strokeStyle = '#FF4757';
    ctx.lineWidth = 11;
    drawCorner(-1, -1); drawCorner(1, -1); drawCorner(-1, 1); drawCorner(1, 1);
  } else if (type === 'heart') {
    ctx.beginPath();
    ctx.moveTo(128, 215);
    ctx.bezierCurveTo(28, 145, 32, 55, 88, 52);
    ctx.bezierCurveTo(112, 50, 124, 72, 128, 86);
    ctx.bezierCurveTo(132, 72, 144, 50, 168, 52);
    ctx.bezierCurveTo(224, 55, 228, 145, 128, 215);
    ctx.closePath();
    ctx.fillStyle = '#FF5C8A';
    ctx.fill();
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#111318';
    ctx.stroke();
  } else {
    // 'star'
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const r = i % 2 === 0 ? 96 : 42;
      const x = 128 + Math.cos(a) * r;
      const y = 128 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = '#FFD43B';
    ctx.fill();
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#111318';
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 2D-in-3D Comic Reaction Sprite ('!' | '?' | 'sweat' | 'anger' | 'heart' | 'star').
 * Automatically flagged `userData.noInk = true` so ComicInkPass leaves its crisp edges untouched.
 */
export function createComicPopup(type = '!', scale = 0.42) {
  const mat = new THREE.SpriteMaterial({
    map: makePopupTexture(type),
    transparent: true,
    depthTest: true,
    depthWrite: false
  });
  const sprite = new THREE.Sprite(mat);
  sprite.userData.noInk = true;
  sprite.scale.set(scale, scale, 1);
  sprite.visible = false;

  sprite.play = (worldPos, t, tStart, duration = 1.0) => {
    const dt = t - tStart;
    if (dt < 0 || dt > duration) {
      sprite.visible = false;
      return;
    }
    sprite.visible = true;
    const p = dt / duration;
    const pop = p < 0.18 ? (p / 0.18) * 1.18 : (p < 0.3 ? 1.18 - ((p - 0.18) / 0.12) * 0.18 : 1.0);
    const fade = p > 0.8 ? 1 - (p - 0.8) / 0.2 : 1;
    sprite.position.set(worldPos.x, worldPos.y + Math.sin(p * Math.PI) * 0.14, worldPos.z);
    sprite.scale.set(scale * pop * fade, scale * pop * fade, 1);
  };
  return sprite;
}

/**
 * Multi-puff 3D comic smoke cloud for instant prop swaps, magic teleports, or cartoon impacts.
 */
export function createSmokePoof(color = '#FAF8F5') {
  const group = new THREE.Group();
  const mat = createToonMaterial(color, { steps: 2 });
  const puffs = [];
  const dirs = [
    [0, 0.05, 0], [0.28, 0.12, 0.12], [-0.28, 0.10, 0.10],
    [0.14, 0.28, -0.14], [-0.16, 0.25, -0.12], [0, -0.08, 0.24]
  ];
  for (let i = 0; i < dirs.length; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.22 + (i === 0 ? 0.08 : 0), 12, 10), mat);
    m.userData.dir = new THREE.Vector3(...dirs[i]);
    group.add(m);
    puffs.push(m);
  }
  group.visible = false;

  group.play = (pos, t, tStart, duration = 0.55) => {
    const dt = t - tStart;
    if (dt < 0 || dt > duration) {
      group.visible = false;
      return;
    }
    group.visible = true;
    group.position.set(...pos);
    const p = clamp01(dt / duration);
    const expand = Math.sin(p * Math.PI * 0.85);
    const shrink = p > 0.55 ? 1 - (p - 0.55) / 0.45 : 1;
    for (let i = 0; i < puffs.length; i++) {
      const m = puffs[i];
      m.position.copy(m.userData.dir).multiplyScalar(0.35 + p * 1.15);
      m.scale.setScalar(Math.max(0.001, (0.35 + expand * 0.9) * shrink));
    }
  };
  return group;
}

/**
 * Full-screen Manga Speed Lines & 2-Frame B&W Comic Impact Flash overlay.
 */
export class ComicScreenFX {
  constructor(container) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1080;
    this.canvas.height = 1920;
    Object.assign(this.canvas.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: '15'
    });
    container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');
  }

  /**
   * Draw radial manga speed lines (`intensity` 0..1) + optional comic impact flash.
   */
  update({ speedLines = 0, impactFlash = false, t = 0, color = '#111318' } = {}) {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (impactFlash) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    if (speedLines > 0.01) {
      const cx = canvas.width * 0.5;
      const cy = canvas.height * 0.48;
      const count = 44;
      const phase = Math.floor(t * 24) * 0.37;
      ctx.save();
      ctx.globalAlpha = clamp01(speedLines) * 0.85;
      ctx.fillStyle = color;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + phase;
        const innerR = 460 + Math.sin(i * 13.7 + phase * 3) * 90;
        const outerR = 1300;
        const spread = 0.012 + (i % 3) * 0.006;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
        ctx.lineTo(cx + Math.cos(a - spread) * outerR, cy + Math.sin(a - spread) * outerR);
        ctx.lineTo(cx + Math.cos(a + spread) * outerR, cy + Math.sin(a + spread) * outerR);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

/**
 * 1-line scene lighting & background mood swapper.
 * Moods: 'daylight' | 'dramatic' | 'alarm' | 'night'
 */
export function setSceneMood(engine, mood = 'daylight') {
  const moods = {
    daylight: { bg: '#C4B5DC', key: 2.3, hemi: 1.05, keyColor: '#FFFDF7' },
    dramatic: { bg: '#5B4B78', key: 2.9, hemi: 0.42, keyColor: '#FFE5B8' },
    alarm:    { bg: '#C9423A', key: 2.6, hemi: 0.65, keyColor: '#FF8A7A' },
    night:    { bg: '#2A3454', key: 1.6, hemi: 0.45, keyColor: '#9CC4FF' }
  };
  const cfg = moods[mood] || moods.daylight;
  engine.scene.background = new THREE.Color(cfg.bg);
  engine.scene.traverse((obj) => {
    if (obj.isDirectionalLight) {
      obj.intensity = cfg.key;
      obj.color.set(cfg.keyColor);
    } else if (obj.isHemisphereLight) {
      obj.intensity = cfg.hemi;
    }
  });
}

// Re-export real volumetric smoke & powder VFX from VolumetricFX.js
export {
  createRealSmoke,
  createRealPowder,
  SMOKE_PRESETS,
  POWDER_PRESETS
} from './VolumetricFX.js';

export {
  createRealWater,
  createWaterSplash,
  createWaterStream,
  WATER_PRESETS
} from './WaterFX.js';

export {
  createElectricArc,
  createElectricAura,
  createElectricSparks,
  ELECTRIC_PRESETS
} from './ElectricFX.js';

export {
  createRealFire,
  FIRE_PRESETS
} from './FireFX.js';

export {
  createRealGlass,
  createGlassMaterial,
  createGlassShatter,
  createShatterBurst,
  GLASS_PRESETS
} from './GlassFX.js';

// LookKit.js - per-stage lighting presets + depth of field for any episode. All functions are idempotent
// (call them every frame; they only set values), so they are safe with seekFrame() and resumable renders.
import * as THREE from 'three';
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));

// 'neutral' == the engine's built-in lights, so episodes that never call this keep their exact look.
export const LIGHT_PRESETS = {
  neutral:    { hemi: 0.95, hemiSky: '#FFFFFF', hemiGround: '#B7A9D4', key: 1.35, keyColor: '#FFFDF7', keyPos: [4.5, 8.5, 5.5], rim: 0.55, rimColor: '#B8E8E6', rimPos: [-4.5, 4.0, -5.0] },
  warmKey:    { hemi: 0.80, hemiSky: '#FFF4E4', hemiGround: '#B7A9D4', key: 1.70, keyColor: '#FFD9A8', keyPos: [4.5, 7.5, 5.5], rim: 0.95, rimColor: '#8FD3FF', rimPos: [-4.5, 4.0, -5.0] },
  goldenHour: { hemi: 0.70, hemiSky: '#FFE9CC', hemiGround: '#A58C7A', key: 1.90, keyColor: '#FFB36B', keyPos: [6.0, 4.0, 4.0], rim: 0.65, rimColor: '#9AB8FF', rimPos: [-5.0, 3.0, -4.0] },
  coolLab:    { hemi: 1.00, hemiSky: '#F2FAFF', hemiGround: '#B7C4D4', key: 1.30, keyColor: '#E6F4FF', keyPos: [3.5, 8.5, 5.5], rim: 0.50, rimColor: '#B8E8E6', rimPos: [-4.5, 4.0, -5.0] },
  dramatic:   { hemi: 0.45, hemiSky: '#E8E4F4', hemiGround: '#6B5B88', key: 2.20, keyColor: '#FFE5B8', keyPos: [3.0, 7.0, 6.0], rim: 1.10, rimColor: '#7FB4FF', rimPos: [-5.0, 4.5, -4.5] }
};

function findLights(scene) {
  const out = { hemi: null, key: null, rim: null };
  scene.traverse((o) => {
    if (o.isHemisphereLight && !out.hemi) out.hemi = o;
    else if (o.isDirectionalLight) {
      if (o.castShadow && !out.key) out.key = o;
      else if (!o.castShadow && !out.rim) out.rim = o;
    }
  });
  return out;
}
const tmpA = new THREE.Color();
const tmpB = new THREE.Color();
function mixColor(target, a, b, k) {
  tmpA.set(a);
  tmpB.set(b);
  target.copy(tmpA).lerp(tmpB, k);
}

/**
 * applyLighting(engine, 'warmKey')  or  applyLighting(engine, { from:'neutral', to:'warmKey', k: 0..1 })
 * Presets: neutral | warmKey | goldenHour | coolLab | dramatic.  Moves intensity, color AND key/rim direction.
 */
export function applyLighting(engine, spec = 'neutral') {
  const from = typeof spec === 'string' ? spec : spec.from;
  const to = typeof spec === 'string' ? spec : spec.to || spec.from;
  const k = typeof spec === 'string' ? 0 : Math.max(0, Math.min(1, spec.k ?? 0));
  const A = LIGHT_PRESETS[from] || LIGHT_PRESETS.neutral;
  const B = LIGHT_PRESETS[to] || LIGHT_PRESETS.neutral;
  const L = findLights(engine.scene);
  if (L.hemi) {
    L.hemi.intensity = lerp(A.hemi, B.hemi, k);
    mixColor(L.hemi.color, A.hemiSky, B.hemiSky, k);
    mixColor(L.hemi.groundColor, A.hemiGround, B.hemiGround, k);
  }
  if (L.key) {
    L.key.intensity = lerp(A.key, B.key, k);
    mixColor(L.key.color, A.keyColor, B.keyColor, k);
    L.key.position.set(lerp(A.keyPos[0], B.keyPos[0], k), lerp(A.keyPos[1], B.keyPos[1], k), lerp(A.keyPos[2], B.keyPos[2], k));
  }
  if (L.rim) {
    L.rim.intensity = lerp(A.rim, B.rim, k);
    mixColor(L.rim.color, A.rimColor, B.rimColor, k);
    L.rim.position.set(lerp(A.rimPos[0], B.rimPos[0], k), lerp(A.rimPos[1], B.rimPos[1], k), lerp(A.rimPos[2], B.rimPos[2], k));
  }
}

/**
 * setDepthOfField(engine, { focus: [x,y,z] | distance, range: 1.2, blurPx: 10 })  |  null to switch off.
 * Call AFTER the camera is positioned (focus point is converted to camera distance). Out-of-focus pixels are
 * blurred and their ink lines fade, so backgrounds go soft while the hero stays crisp. blurPx 8-14 reads well.
 */
export function setDepthOfField(engine, cfg) {
  const u = engine.inkPass && engine.inkPass.uniforms;
  if (!u) return;
  if (!cfg) {
    u.uBlurPx.value = 0;
    return;
  }
  let dist = cfg.focus;
  if (Array.isArray(cfg.focus)) {
    const v = new THREE.Vector3(...cfg.focus);
    dist = engine.camera.position.distanceTo(v);
  }
  u.uFocus.value = dist;
  u.uFocusRange.value = cfg.range ?? 1.2;
  u.uBlurPx.value = cfg.blurPx ?? 10;
}

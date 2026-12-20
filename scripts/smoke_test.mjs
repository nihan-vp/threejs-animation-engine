// Headless episode smoke test — no browser required.
// Verifies the #1 production rule: every frame is a pure function of t (seek-order independent).
//  1. Instance A: seek forward 0 -> N, snapshot scene state after every frame.
//  2. Instance B (fresh): seek backward N -> 0, snapshot after every frame.
//  3. A[f] must equal B[f] byte-for-byte (rounded), no non-finite numbers anywhere.
// Usage: node scripts/smoke_test.mjs [episodeId] [step]
import * as THREE from 'three';

// ---------------------------------------------------------------- minimal DOM stubs (canvas textures only)
function makeCtx() {
  const state = {};
  const gradient = { addColorStop() {} };
  return new Proxy(state, {
    get(t, prop) {
      if (prop in t) return t[prop];
      if (prop === 'measureText') return (s) => ({ width: String(s ?? '').length * 30 });
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient' || prop === 'createConicGradient') {
        return () => gradient;
      }
      if (prop === 'getImageData' || prop === 'createImageData') {
        return (x, y, w, h) => ({
          width: w || 1, height: h || 1,
          data: new Uint8ClampedArray(Math.max(4, (w || 1) * (h || 1) * 4))
        });
      }
      if (prop === 'canvas') return t.canvas;
      return () => undefined;
    },
    set(t, prop, v) { t[prop] = v; return true; }
  });
}
function makeCanvas() {
  const canvas = { width: 300, height: 150, style: {} };
  canvas.getContext = () => {
    if (!canvas._ctx) { canvas._ctx = makeCtx(); canvas._ctx.canvas = canvas; }
    return canvas._ctx;
  };
  canvas.toDataURL = () => 'data:,';
  return canvas;
}
if (typeof globalThis.document === 'undefined') {
  globalThis.document = {
    createElement: (tag) => (tag === 'canvas' ? makeCanvas() : { style: {}, appendChild() {}, setAttribute() {} }),
    createElementNS: () => ({ style: {}, appendChild() {} }),
    body: { appendChild() {} },
    addEventListener() {}, removeEventListener() {}
  };
}
if (typeof globalThis.window === 'undefined') {
  globalThis.window = globalThis;
  globalThis.window.addEventListener = () => {};
  globalThis.window.removeEventListener = () => {};
}
if (typeof globalThis.Image === 'undefined') globalThis.Image = class { set src(v) { this._src = v; } };
if (typeof globalThis.self === 'undefined') globalThis.self = globalThis;

// Model loaders (Mixamo FBX/GLB) use fetch() with browser-relative URLs — they cannot
// resolve in Node. Their async rejection lands after the sync test; treat it as an
// expected headless limitation, and fail loudly on anything else.
process.on('unhandledRejection', (reason) => {
  const msg = reason && reason.message ? reason.message : String(reason);
  if (/Failed to parse URL|Invalid URL|fetch|ENOTFOUND|ECONNREFUSED/i.test(msg)) {
    console.warn(`[headless] model loader skipped (expected in Node): ${msg.split('\n')[0]}`);
    return;
  }
  console.error('FAIL: unhandled rejection:', reason);
  process.exit(1);
});

// ---------------------------------------------------------------- stub engine (lights for LookKit, camera for runners)
function makeEngine() {
  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight('#FFFFFF', '#B7A9D4', 0.95);
  const key = new THREE.DirectionalLight('#FFFDF7', 1.35);
  key.castShadow = true;
  key.position.set(4.5, 8.5, 5.5);
  const rim = new THREE.DirectionalLight('#B8E8E6', 0.55);
  rim.position.set(-4.5, 4.0, -5.0);
  scene.add(hemi, key, rim);
  const camera = new THREE.PerspectiveCamera(34, 1080 / 1920, 0.1, 100);
  const engine = {
    scene,
    camera,
    container: { appendChild() {}, removeChild() {} },
    controls: { enabled: true, target: new THREE.Vector3(), update() {} },
    rigs: [],
    registerRig(rig) {
      this.rigs.push(rig);
      this.scene.add(rig.root);
      return rig;
    },
    projectToScreen(worldVec3) {
      const v = worldVec3.clone().project(camera);
      return { xPct: (v.x * 0.5 + 0.5) * 100, yPct: (-v.y * 0.5 + 0.5) * 100 };
    }
  };
  return engine;
}

// ---------------------------------------------------------------- snapshot
const r6 = (v) => (Object.is(v, -0) ? 0 : Math.round(v * 1e6) / 1e6);
function snapshot(scene, camera) {
  const out = [];
  // Render-equivalence walk: an object is compared only when every ancestor is visible
  // (three.js skips invisible subtrees, so stale transforms inside a hidden payoff root
  // cannot affect the rendered frame — but anything that WOULD render must match exactly).
  const walk = (o, ancestorsVisible) => {
    const eff = ancestorsVisible && o.visible;
    if (eff || o.isLight) {
    const rec = [
      o.name || '', o.visible ? 1 : 0, o.type,
      r6(o.position.x), r6(o.position.y), r6(o.position.z),
      r6(o.rotation.x), r6(o.rotation.y), r6(o.rotation.z),
      r6(o.scale.x), r6(o.scale.y), r6(o.scale.z),
      r6(o.quaternion.x), r6(o.quaternion.y), r6(o.quaternion.z), r6(o.quaternion.w)
    ];
    if (o.material) {
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m.opacity !== undefined) rec.push(r6(m.opacity));
      if (m.color) rec.push(m.color.getHexString());
    }
    if (o.isLight) rec.push(r6(o.intensity));
      out.push(rec.join(','));
    }
    o.children.forEach((c) => walk(c, eff));
  };
  scene.children.forEach((c) => walk(c, true));
  out.push(`CAM,${r6(camera.fov)},${r6(camera.position.x)},${r6(camera.position.y)},${r6(camera.position.z)},` +
    `${r6(camera.quaternion.x)},${r6(camera.quaternion.y)},${r6(camera.quaternion.z)},${r6(camera.quaternion.w)}`);
  return out.join('|');
}

// Path of the object occupying snapshot row `index` (same walk rules as snapshot).
function rowPath(scene, index) {
  let cnt = -1;
  let found = null;
  const walk = (o, av, path) => {
    const eff = av && o.visible;
    if (!o.isScene && (eff || o.isLight)) {
      cnt++;
      if (cnt === index && !found) found = path;
    }
    o.children.forEach((c) => walk(c, eff, `${path}/${c.name || c.type}`));
  };
  scene.children.forEach((c) => walk(c, true, `/${c.name || c.type}`));
  return found || '?';
}

function assertFinite(str, where) {
  if (/(^|,)[^,]*NaN|Infinity/.test(str)) {
    const bad = str.split('|').find((r) => /NaN|Infinity/.test(r));
    throw new Error(`non-finite value at ${where}: ${bad}`);
  }
}

// Overlay numbers are compared at 3 decimal places (0.001% of the frame ≈ 0.2 px):
// projection math amplifies sub-r6 camera float noise into the 4th decimal of a percent —
// far below anything that can appear on screen. Scene state stays strict (r6).
const stringifyOverlay = (ov) => JSON.stringify(ov, (k, v) =>
  (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 1000) / 1000 : v));

// ---------------------------------------------------------------- main
const epId = process.argv[2] || 'padlock_nihanvp';
const mod = await import(`../engine/episodes/${epId}.js`);
const { createEpisode, episodeMeta } = mod;
const dur = episodeMeta.durationSec;
const fps = episodeMeta.fps || 30;
const step = process.argv[3] ? parseFloat(process.argv[3]) : 1 / fps;
const frames = [];
for (let t = 0; t < dur - 1e-9; t += step) frames.push(+t.toFixed(4));
console.log(`episode=${epId} duration=${dur}s frames=${frames.length} step=${step.toFixed(4)}s`);

// forward pass
const engA = makeEngine();
const epA = createEpisode(engA);
const fwd = [];
for (const t of frames) {
  epA.update(t);
  engA.camera.updateMatrixWorld(true); // mimic the renderer: overlay projection reads fresh matrices
  const s = snapshot(engA.scene, engA.camera);
  assertFinite(s, `forward t=${t}`);
  fwd.push(s);
  // getOverlay(t) or getOverlay(t, engine) depending on the episode's contract
  const ov = epA.getOverlay ? epA.getOverlay(t, engA) : null;
  const ovStr = stringifyOverlay(ov);
  assertFinite(ovStr, `overlay t=${t}`);
  fwd.push(`OV:${ovStr}`);
}

// backward pass on a FRESH instance (seek-order independence)
const engB = makeEngine();
const epB = createEpisode(engB);
let mismatches = 0;
for (let i = frames.length - 1; i >= 0; i--) {
  const t = frames[i];
  epB.update(t);
  engB.camera.updateMatrixWorld(true);
  const s = snapshot(engB.scene, engB.camera);
  assertFinite(s, `backward t=${t}`);
  const ovStr = stringifyOverlay(epB.getOverlay ? epB.getOverlay(t, engB) : null);
  if (s !== fwd[i * 2]) {
    mismatches++;
    if (mismatches <= 3) {
      const a = fwd[i * 2].split('|');
      const b = s.split('|');
      const diff = a.findIndex((row, j) => row !== b[j]);
      console.error(`MISMATCH frame t=${t} index=${diff} path=${rowPath(engB.scene, diff)}\n  fwd: ${a[diff]}\n  bwd: ${b[diff]}`);
    }
  }
  if (`OV:${ovStr}` !== fwd[i * 2 + 1]) {
    mismatches++;
    if (mismatches <= 3) console.error(`MISMATCH overlay t=${t}\n  fwd: ${fwd[i * 2 + 1]}\n  bwd: OV:${ovStr}`);
  }
}

// qaShots sanity: every shot inside duration, positive frame
const qa = epA.qaShots || [];
for (const q of qa) {
  if (!(q.frame >= 0 && q.frame < dur * fps)) throw new Error(`qaShot ${q.name} frame ${q.frame} out of range`);
}

if (mismatches) {
  console.error(`FAIL: ${mismatches} seek-order mismatch(es) — state leak in hideAll()/stage update`);
  process.exit(1);
}
console.log(`PASS: ${frames.length} frames × forward/backward identical, all values finite, ${qa.length} qaShots in range`);

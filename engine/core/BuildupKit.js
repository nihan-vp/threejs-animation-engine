// BuildupKit.js - universal helpers for build-up / formation / cutaway Shorts (any subject).
// Pure functions of time: nothing here keeps state between frames, so seekFrame() and resumable renders stay exact.
import * as THREE from 'three';
import { createToonMaterial, createMetallicToonMaterial } from './ToonStyle.js';
import { applyLighting, setDepthOfField } from './LookKit.js';
import { cameraShake } from './PayoffFX.js';

// ---------------------------------------------------------------- easing
export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const lerp = (a, b, t) => a + (b - a) * clamp01(t);
export function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / Math.max(1e-6, e1 - e0));
  return t * t * (3 - 2 * t);
}
export function easeOutBack(x) {
  const t = clamp01(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}
export const easeInOut = smoothstep.bind(null, 0, 1);
export const easeOut = (x) => 1 - (1 - clamp01(x)) * (1 - clamp01(x));

// ---------------------------------------------------------------- formation moves
/** Pop-in scale 0.0001 -> 1 (overshoot) between t0..t1. Assign to obj.scale.setScalar(). */
export const pop = (t0, t1, t) => Math.max(0.0001, easeOutBack(smoothstep(t0, t1, t)));

/** Drop-in: set obj.position.y = restY + dropIn(...). Returns extra height (0 when landed). */
export function dropIn(t0, t1, t, height = 0.6) {
  return (1 - easeOutBack(smoothstep(t0, t1, t))) * height;
}

/** Stagger helper: window for item i of n starting at t0, each lasting dur, offset by gap. */
export const stagger = (i, t0, dur, gap, t) => smoothstep(t0 + i * gap, t0 + i * gap + dur, t);

/** Show/hide + pop an object by local time. Returns the 0..1 progress. */
export function reveal(obj, t0, t1, t, { popScale = true, base = 1 } = {}) {
  const k = smoothstep(t0, t1, t);
  obj.visible = k > 0.001;
  if (popScale) obj.scale.setScalar(Math.max(0.0001, base * easeOutBack(k)));
  return k;
}

/** Grow a child "arm" outward from its parent origin: put the mesh at x = L/2 inside a Group, call this on the Group. */
export function growFromOrigin(group, t0, t1, t, axis = 'x') {
  const k = easeInOut((t - t0) / Math.max(1e-6, t1 - t0));
  group.visible = k > 0.001;
  group.scale[axis] = Math.max(0.001, k);
  return k;
}

/** Remove a scaffold (cardboard, tray): shrinks and spins away over t0..t1. */
export function removeScaffold(obj, t0, t1, t, spin = 0.8) {
  const k = smoothstep(t0, t1, t);
  obj.visible = k < 0.999;
  obj.scale.setScalar(Math.max(0.001, 1 - k));
  obj.rotation.y = k * spin;
  return k;
}

/** Shrink-swap between a solid and its cutaway: returns {solidScale, cutScale}. */
export function swapToCutaway(t0, t1, t, cutMax = 1.25) {
  const k = smoothstep(t0, t1, t);
  return { solidScale: Math.max(0.001, 1 - k), cutScale: Math.max(0.001, cutMax * easeOutBack(smoothstep(t0 + 0.1, t1 + 0.2, t))), visible: k > 0.02 };
}

/** Looping 0..1 phase with offset, for conveyor-like motion (pulses, arrows, beads). */
export const phase = (t, speed, offset = 0) => (((t * speed + offset) % 1) + 1) % 1;

// ---------------------------------------------------------------- generic spinner (fan, prop, wheel, turbine)
/**
 * createSpinner({ radius, blades, color, length })
 * Returns { group, set(angle, blurK) }.  blurK 0..1: >0.5 hides blades and shows a tinted disc,
 * which avoids 30 fps wagon-wheel aliasing on anything that rotates fast.
 */
export function createSpinner({ radius = 0.3, blades = 2, color = '#29C7F2', hubRadius = 0.04, blurOpacity = 0.32 } = {}) {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.03);
  shape.lineTo(radius * 0.4, 0.044);
  shape.lineTo(radius, 0.022);
  shape.lineTo(radius, -0.02);
  shape.lineTo(radius * 0.4, -0.028);
  shape.lineTo(0, -0.03);
  shape.closePath();
  const mat = createToonMaterial(color);
  const bladeGroup = new THREE.Group();
  for (let i = 0; i < blades; i++) {
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false }), mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = (i * Math.PI * 2) / blades;
    bladeGroup.add(m);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(hubRadius, hubRadius, 0.03, 20), createMetallicToonMaterial('#BCC9D8'));
  hub.position.y = 0.006;
  bladeGroup.add(hub);
  group.add(bladeGroup);
  const blur = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 40),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  blur.rotation.x = -Math.PI / 2;
  blur.position.y = 0.008;
  blur.userData.noInk = true;
  group.add(blur);
  return {
    group,
    set(angle, blurK = 0) {
      bladeGroup.rotation.y = angle;
      bladeGroup.visible = blurK < 0.5;
      blur.material.opacity = blurK * blurOpacity;
    }
  };
}
/** Spin-up angle ramp: slow turn, then quadratic acceleration after t0. */
export const spinUpAngle = (lc, dir = 1, base = 2.0, accel = 22, t0 = 1.5) => dir * (base * lc + accel * Math.pow(Math.max(0, lc - t0), 2));

// ---------------------------------------------------------------- engineered-detail part builders
export function createScrew(r = 0.018, mat = createMetallicToonMaterial('#BCC9D8')) {
  const g = new THREE.Group();
  const head = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 0.6, 12), mat);
  head.position.y = r * 0.3;
  g.add(head);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(r * 1.6, r * 0.2, r * 0.3), createToonMaterial('#3A4654'));
  slot.position.y = r * 0.62;
  g.add(slot);
  return g;
}
export function createStandoff(h = 0.1, r = 0.012, mat = createMetallicToonMaterial('#F4C444')) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 8), mat);
  m.position.y = h / 2;
  const g = new THREE.Group();
  g.add(m);
  return g;
}
/** Wire/tube along points [[x,y,z],...]. Returns Mesh. Use for cables, pipes, hoses. */
export function createWire(points, { radius = 0.012, color = '#FF4B3A', segments = 48 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, 8, false), createToonMaterial(color));
  mesh.userData.curve = curve;
  return mesh;
}
/** Pulse bead that travels along a wire's curve: call place(bead, wire, u). */
export function createPulse(color = '#FFE44D', r = 0.03) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color }));
  m.userData.noInk = true;
  return m;
}
export function placeOnWire(bead, wire, u) {
  bead.position.copy(wire.userData.curve.getPointAt(clamp01(u)));
}
export function createStrap(w = 0.05, h = 0.17, d = 0.31, color = '#DF6A38') {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), createToonMaterial(color));
}
/** Flat text label (canvas) as a plane; keep text short (<= 12 chars at default size). */
export function createLabelPlane(text, w = 0.3, h = 0.15, bg = '#1E242C', fg = '#FFFFFF') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = bg;
  x.fillRect(0, 0, 512, 256);
  x.fillStyle = fg;
  x.font = '800 86px "Baloo", "DM Sans", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, 256, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  m.userData.noInk = true;
  return m;
}

// ---------------------------------------------------------------- camera + plate helpers
export function applyCamera(engine, cam, lc, dur) {
  // cam: { from:[px,py,pz,tx,ty,tz], to:[...], fov }
  const k = smoothstep(0, dur, lc);
  const a = cam.from;
  const b = cam.to || cam.from;
  engine.camera.fov = cam.fov || 34;
  engine.camera.updateProjectionMatrix();
  engine.camera.position.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
  engine.camera.lookAt(lerp(a[3], b[3], k), lerp(a[4], b[4], k), lerp(a[5], b[5], k));
}
const TRACKED_PLATES = [];
/** Pop a callout plate (z 0.3, 0.78 scale = the safe defaults found in QA). Registers it for the layout checker. */
export function showPlate(plate, t0, t1, lc, x, y, z = 0.3) {
  if (!TRACKED_PLATES.includes(plate)) TRACKED_PLATES.push(plate);
  const k = smoothstep(t0, t1, lc);
  plate.visible = k > 0.01;
  plate.scale.setScalar(Math.max(0.001, 0.78 * easeOutBack(k)));
  plate.position.set(x, y, z);
}

// ---------------------------------------------------------------- stage runner
/**
 * createStageRunner(engine, { stages, hideAll, setEnv })
 * stage = { id, start, end, env:'bench'|'lab', title:{text,color,sizePx}, captions:[{from,text}],
 *           camera:{from,to,fov}, update(lc, t) }
 * Returns { update(t), getOverlay(t), qaTimes() }  -> spread into the object createEpisode returns.
 * Optional per-stage fields (all deterministic):
 *   look:     { lighting: 'warmKey' | {from,to}, dof: { focus:[x,y,z]|dist, range, blurPx } }   (see LookKit.js)
 *   triggers: [{ fx, at }]   payoff effects from PayoffFX.createPayoff; pass the same fx objects in `payoffs`
 *   shake:    { at, amp, dur }  camera shake (PayoffFX.cameraShake)
 * The runner calls hideAll(), hides payoffs, setEnv(), camera drift, lighting + depth of field, your
 * stage.update(lc, t), then triggers and shake.
 */
export function createStageRunner(engine, { stages, hideAll, setEnv, payoffs = [] }) {
  const find = (t) => stages.find((s) => t >= s.start && t < s.end) || stages[stages.length - 1];
  const api = {
    update(t) {
      hideAll();
      const s = find(t);
      const lc = t - s.start;
      payoffs.forEach((p) => p.hide());
      if (s.env) setEnv(s.env);
      if (s.camera) applyCamera(engine, s.camera, lc, s.end - s.start);
      const look = s.look || {};
      let lt = look.lighting || 'neutral';
      if (typeof lt === 'object') lt = { from: lt.from, to: lt.to, k: smoothstep(0, s.end - s.start, lc) };
      applyLighting(engine, lt);
      setDepthOfField(engine, look.dof || null);
      if (s.update) s.update(lc, t);
      (s.triggers || []).forEach((tr) => tr.fx.play(lc - tr.at));
      if (s.shake) cameraShake(engine, lc - s.shake.at, s.shake);
    },
    getOverlay(t) {
      const s = find(t);
      const lc = t - s.start;
      let caption = '';
      (s.captions || []).forEach((c) => {
        if (lc >= c.from) caption = c.text;
      });
      let title = null;
      const titles = s.titles || (s.title ? [{ from: 0.1, ...s.title }] : []);
      titles.forEach((ti) => {
        if (lc >= ti.from) title = { text: ti.text, color: ti.color || '#FFD43B', t, startTime: s.start + ti.from, yPct: ti.yPct || 14, sizePx: ti.sizePx || 92 };
      });
      return { rich: true, kineticTitle: title, subtitle: caption, subtitleYPct: 77 };
    },
    qaTimes() {
      const out = [];
      stages.forEach((s) => {
        out.push(+(s.start + 0.8).toFixed(2));
        out.push(+((s.start + s.end) / 2).toFixed(2));
        out.push(+(s.end - 0.3).toFixed(2));
      });
      return out;
    }
  };
  if (typeof window !== 'undefined') {
    window.__LAYOUT__ = { plates: TRACKED_PLATES, getOverlay: api.getOverlay, camera: engine.camera };
  }
  return api;
}

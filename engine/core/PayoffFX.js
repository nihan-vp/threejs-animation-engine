// PayoffFX.js - the "payoff effects menu": one-line, deterministic finale/emphasis effects for any episode.
//   const fx = createPayoff(scene, 'dust', { position: [0, 0.04, 0] });
//   fx.play(lc - 3.0)   // call every frame; dt < 0 or dt > fx.dur hides it.  fx.hide() in hideAll().
// Types: dust | sparkle | steam | sparks | confetti | glowRing        + cameraShake(engine, dt, opts)
// Everything is a closed-form function of dt (no random state), so seekFrame() and chunked renders stay exact.
import * as THREE from 'three';
import { createRealPowder, createRealSmoke } from './VolumetricFX.js';

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const easeOutCubic = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
const DEFAULT_DUR = { dust: 2.1, sparkle: 2.2, steam: 2.4, sparks: 1.1, confetti: 2.6, glowRing: 1.0 };

function starGeometry(outerR, innerR, points = 5) {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.01, bevelEnabled: false });
  g.center();
  return g;
}

export function createPayoff(scene, type, opts = {}) {
  const pos = opts.position || [0, 0, 0];
  const dur = opts.duration || DEFAULT_DUR[type] || 1.5;
  const seed = opts.seed || 11;
  const R = rng(seed);
  let root;
  let step = () => {};

  if (type === 'dust' || type === 'sparkle') {
    root = createRealPowder({ preset: type === 'dust' ? 'dust' : 'sparkleDust', position: pos, floorY: pos[1], scale: opts.scale ?? 1, seed, ...(opts.vfx || {}) });
    step = (dt) => root.play(dt, 0);
  } else if (type === 'steam') {
    root = createRealSmoke({ preset: 'steam', position: pos, ...(opts.vfx || {}) });
    if (opts.scale) root.scale.setScalar(opts.scale);
    step = (dt) => root.play(dt, 0);
  } else if (type === 'sparks' || type === 'confetti') {
    root = new THREE.Group();
    root.position.set(...pos);
    const isConf = type === 'confetti';
    const n = opts.count || (isConf ? 64 : 22);
    const palette = opts.colors || (isConf ? ['#FF4B3A', '#FFD43B', '#29C7F2', '#49A668', '#FF8AD8'] : ['#FFE047', '#FF8A3D', '#FFFFFF']);
    const geo = isConf ? new THREE.BoxGeometry(0.06, 0.035, 0.004) : starGeometry(0.07, 0.03);
    const parts = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: palette[i % palette.length], side: THREE.DoubleSide }));
      m.userData.noInk = true;
      m.visible = false;
      root.add(m);
      const th = R() * Math.PI * 2;
      const el = isConf ? 0.9 + R() * 0.8 : (R() - 0.2) * 1.6;
      const sp = isConf ? 1.2 + R() * 1.6 : 1.3 + R() * 1.6;
      parts.push({ m, vx: Math.cos(th) * sp * (isConf ? 0.55 : 1), vy: isConf ? el * 1.6 : Math.sin(el) * sp, vz: Math.sin(th) * sp * (isConf ? 0.55 : 0.35), spin: (R() - 0.5) * 14, s: 0.7 + R() * 0.7, delay: R() * 0.08 });
    }
    const g = isConf ? 2.6 : 3.2;
    step = (dt) => {
      parts.forEach((p) => {
        const d = dt - p.delay;
        if (d < 0 || d > dur) {
          p.m.visible = false;
          return;
        }
        const drag = 1 - Math.exp(-2.2 * d);
        p.m.visible = true;
        p.m.position.set((p.vx * drag) / 2.2, (p.vy * drag) / 2.2 - 0.5 * g * d * d, (p.vz * drag) / 2.2);
        p.m.rotation.set(isConf ? d * p.spin : 0, isConf ? d * p.spin * 0.6 : 0, d * p.spin);
        const life = d / dur;
        p.m.scale.setScalar(Math.max(0.001, p.s * (isConf ? 1 : easeOutCubic(d * 8)) * (1 - smoothLate(life))));
      });
    };
  } else if (type === 'glowRing') {
    root = new THREE.Group();
    root.position.set(...pos);
    const radius = opts.radius || 0.5;
    const color = opts.color || '#FFE44D';
    if (opts.orient === 'floor') root.rotation.x = -Math.PI / 2;
    const rings = [0, 1, 2].map((i) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.0, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
      m.userData.noInk = true;
      root.add(m);
      return m;
    });
    const flash = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0, depthWrite: false }));
    flash.userData.noInk = true;
    root.add(flash);
    step = (dt) => {
      rings.forEach((m, i) => {
        const d = (dt - i * 0.14) / dur;
        m.visible = d > 0 && d < 1;
        m.scale.setScalar(Math.max(0.001, radius * (0.15 + 0.85 * easeOutCubic(d))));
        m.material.opacity = d > 0 ? 0.85 * (1 - d) : 0;
      });
      const f = dt / (dur * 0.35);
      flash.visible = f > 0 && f < 1;
      flash.scale.setScalar(Math.max(0.001, radius * 0.5 * (0.4 + f)));
      flash.material.opacity = f > 0 ? 0.75 * (1 - f) : 0;
    };
  } else {
    throw new Error(`createPayoff: unknown type "${type}"`);
  }
  if (!root.parent) scene.add(root);
  root.visible = false;
  function smoothLate(x) {
    const t = Math.max(0, Math.min(1, (x - 0.6) / 0.4));
    return t * t * (3 - 2 * t);
  }
  return {
    type,
    dur,
    group: root,
    play(dt) {
      if (dt < 0 || dt > dur) {
        root.visible = false;
        return;
      }
      root.visible = true;
      step(dt);
    },
    hide() {
      root.visible = false;
    }
  };
}

/** Deterministic camera shake. Call after the camera is placed. opts: { amp: 0.05, dur: 0.6, freq: 26 }. */
export function cameraShake(engine, dt, { amp = 0.05, dur = 0.6, freq = 26 } = {}) {
  if (dt < 0 || dt > dur) return;
  const env = Math.pow(1 - dt / dur, 2);
  const c = engine.camera;
  c.position.x += amp * env * Math.sin(dt * freq + 1.3);
  c.position.y += amp * env * Math.sin(dt * freq * 1.37 + 0.4);
  c.rotation.z += 0.012 * env * Math.sin(dt * freq * 0.8);
}

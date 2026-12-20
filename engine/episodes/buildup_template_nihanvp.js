// TEMPLATE: universal build-up episode written ONLY with core/BuildupKit.js.
// Copy this file, rename episodeMeta.id, replace the parts + the `stages` array. (Subject here: a desk fan.)
import * as THREE from 'three';
import { createWorkshopStudio, createDynamicShadow } from '../world/WorkshopStudio.js';
import { createWorkbenchEnv } from '../world/StoryEnvironments.js';
import { createCalloutPlate } from '../world/AncProps.js';
import { createToonMaterial, createMetallicToonMaterial } from '../core/ToonStyle.js';
import {
  pop, dropIn, reveal, stagger, phase, smoothstep,
  createSpinner, spinUpAngle, createScrew, createWire, createPulse, placeOnWire,
  showPlate, createStageRunner
} from '../core/BuildupKit.js';
import { createPayoff } from '../core/PayoffFX.js';

export const episodeMeta = {
  id: 'buildup_template_nihanvp',
  title: 'Build a Desk Fan (template, @nihanvp)',
  fps: 30,
  durationSec: 17.5,
  width: 1080,
  height: 1920
};

export function createEpisode(engine) {
  const scene = engine.scene;
  const studio = createWorkshopStudio(engine, { watermark: '', wallZ: -3.2 });
  studio.group.visible = false;
  const env = createWorkbenchEnv();
  scene.add(env.root);
  scene.background = new THREE.Color('#D6E4D5');

  // ---- parts (build once) ----
  const steel = createMetallicToonMaterial('#BCC9D8', { specThreshold: 0.966, specStrength: 0.58 });
  const fan = new THREE.Group();
  scene.add(fan);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 40), createToonMaterial('#4DA6FF'));
  base.position.y = 0.04;
  fan.add(base);
  const screws = [0, 1, 2].map((i) => {
    const s = createScrew(0.03);
    const a = (i / 3) * Math.PI * 2 + 0.5;
    s.position.set(Math.cos(a) * 0.3, 0.08, Math.sin(a) * 0.3);
    fan.add(s);
    return s;
  });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 20), steel);
  pole.position.y = 0.58;
  fan.add(pole);
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.32, 28), createToonMaterial('#F4C444'));
  motor.rotation.x = Math.PI / 2;
  motor.position.set(0, 1.12, 0);
  fan.add(motor);
  const spinner = createSpinner({ radius: 0.46, blades: 3, color: '#29C7F2' });
  spinner.group.rotation.x = Math.PI / 2;
  spinner.group.position.set(0, 1.12, 0.2);
  fan.add(spinner.group);
  const wire = createWire([[0.36, 0.06, 0.12], [0.55, 0.04, 0.35], [0.72, 0.04, 0.2], [0.85, 0.05, 0.0]], { radius: 0.014, color: '#FF4B3A' });
  fan.add(wire);
  const plug = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.16), createToonMaterial('#1E242C'));
  plug.position.set(0.9, 0.05, 0.0);
  fan.add(plug);
  const pulses = [0, 1, 2, 3].map(() => {
    const p = createPulse();
    fan.add(p);
    return p;
  });
  // payoff effects (deterministic; played from stage `triggers`)
  const fxSparks = createPayoff(scene, 'sparks', { position: [0, 1.12, 0.5], count: 18, seed: 5 });
  const fxRing = createPayoff(scene, 'glowRing', { position: [0.9, 0.3, 0.15], radius: 0.45, color: '#FFE44D' });
  const fxDust = createPayoff(scene, 'dust', { position: [0, 0.05, 0.1], scale: 0.85 });
  const fxConfetti = createPayoff(scene, 'confetti', { position: [0, 1.75, 0.2], seed: 9 });
  const shadow = createDynamicShadow({ radiusX: 0.7, radiusZ: 0.45 });
  scene.add(shadow.mesh);
  const plBlades = createCalloutPlate('3 BLADES', { bg: '#29C7F2', color: '#FFFFFF', width: 0.9, height: 0.22 });
  const plWired = createCalloutPlate('WIRED IN', { bg: '#FF4B3A', color: '#FFFFFF', width: 0.9, height: 0.22 });
  [plBlades, plWired].forEach((p) => scene.add(p));

  function hideAll() {
    pole.visible = motor.visible = spinner.group.visible = false;
    wire.visible = plug.visible = false;
    screws.forEach((s) => (s.visible = true));
    pulses.forEach((p) => (p.visible = false));
    plBlades.visible = plWired.visible = false;
    pole.scale.setScalar(1);
    pole.position.y = 0.58;
    motor.scale.setScalar(1);
    motor.position.y = 1.12;
    spinner.set(0, 0);
    spinner.group.position.set(0, 1.12, 0.2); // reset anything a stage animates, or frames depend on seek order
    spinner.group.scale.setScalar(1);
    plug.scale.setScalar(1);
    shadow.mesh.visible = true;
    shadow.syncTo(0, 0, 0);
  }
  const showBuilt = (upTo) => {
    if (upTo >= 1) { pole.visible = motor.visible = true; }
    if (upTo >= 2) { spinner.group.visible = true; spinner.group.scale.setScalar(1); }
    if (upTo >= 3) { wire.visible = plug.visible = true; }
  };

  // ---- the whole video is this list ----
  const stages = [
    { id: 'hook', start: 0, end: 2.8, env: 'bench',
      titles: [{ from: 0.2, text: 'BUILD A FAN', color: '#FFD43B', sizePx: 104 }],
      captions: [{ from: 0, text: 'a fan is just four simple parts' }],
      look: { lighting: { from: 'neutral', to: 'warmKey' }, dof: { focus: [0.3, 0.1, 0.2], range: 0.5, blurPx: 12 } },
      camera: { from: [0.55, 0.55, 1.6, 0.3, 0.1, 0.2], to: [0.2, 1.5, 5.6, 0, 0.65, 0] },
      update: () => {} },
    { id: 'pole', start: 2.8, end: 6.4,
      titles: [{ from: 0.1, text: 'STEP 1: STAND', color: '#4DA6FF', sizePx: 92 }],
      captions: [{ from: 0, text: 'a pole lifts the motor into place' }],
      look: { lighting: 'warmKey', dof: { focus: [0, 0.65, 0], range: 1.6, blurPx: 8 } },
      camera: { from: [0.2, 1.5, 5.6, 0, 0.65, 0], to: [-0.1, 1.4, 5.2, 0, 0.7, 0] },
      update: (lc) => {
        reveal(pole, 0.2, 0.8, lc, { popScale: false });
        pole.scale.y = Math.max(0.001, smoothstep(0.2, 1.0, lc));
        pole.position.y = 0.08 + 0.5 * pole.scale.y;
        motor.visible = lc > 1.2;
        motor.position.y = 1.12 + dropIn(1.2, 2.0, lc, 0.6);
        motor.scale.setScalar(pop(1.2, 1.8, lc));
      } },
    { id: 'blades', start: 6.4, end: 10.0,
      titles: [{ from: 0.1, text: 'STEP 2: BLADES', color: '#29C7F2', sizePx: 90 }],
      captions: [{ from: 0, text: 'blades slide onto the motor shaft' }],
      look: { lighting: 'warmKey', dof: { focus: [0, 0.85, 0], range: 1.4, blurPx: 9 } },
      triggers: [{ fx: fxSparks, at: 0.95 }],
      camera: { from: [-0.1, 1.4, 5.2, 0, 0.7, 0], to: [0.15, 1.35, 4.8, 0, 0.85, 0] },
      update: (lc) => {
        showBuilt(1);
        spinner.group.visible = lc > 0.3;
        spinner.group.scale.setScalar(pop(0.3, 0.9, lc));
        spinner.group.position.z = 0.2 + (1 - Math.min(1, smoothstep(0.3, 1.0, lc))) * 0.5;
        spinner.set(spinUpAngle(Math.max(0, lc - 1.0), 1, 0.8, 0, 9), 0);
        showPlate(plBlades, 1.4, 1.8, lc, 0.0, 0.7);
      } },
    { id: 'power', start: 10.0, end: 13.6,
      titles: [{ from: 0.1, text: 'STEP 3: POWER', color: '#FF4B3A', sizePx: 90 }],
      captions: [{ from: 0, text: 'a cable carries current to the motor' }],
      look: { lighting: 'warmKey', dof: { focus: [0.2, 0.7, 0], range: 1.4, blurPx: 9 } },
      triggers: [{ fx: fxRing, at: 0.9 }],
      camera: { from: [0.15, 1.35, 4.8, 0, 0.85, 0], to: [0.3, 1.1, 4.4, 0.2, 0.7, 0] },
      update: (lc) => {
        showBuilt(2);
        wire.visible = plug.visible = lc > 0.2;
        plug.scale.setScalar(pop(0.2, 0.7, lc));
        pulses.forEach((p, i) => {
          p.visible = lc > 0.9;
          placeOnWire(p, wire, 1 - phase(lc, 0.7, i * 0.25));
        });
        showPlate(plWired, 1.2, 1.6, lc, 0.45, 0.5);
      } },
    { id: 'spin', start: 13.6, end: 17.5,
      titles: [{ from: 0.1, text: 'IT SPINS!', color: '#49A668', sizePx: 112 }],
      captions: [{ from: 0, text: 'spinning blades push air into a breeze' }],
      look: { lighting: { from: 'warmKey', to: 'goldenHour' }, dof: { focus: [0, 0.8, 0], range: 1.1, blurPx: 11 } },
      triggers: [{ fx: fxDust, at: 1.0 }, { fx: fxConfetti, at: 1.2 }],
      shake: { at: 1.0, amp: 0.03, dur: 0.5 },
      camera: { from: [0.3, 1.1, 4.4, 0.2, 0.7, 0], to: [0.0, 1.3, 5.4, 0, 0.8, 0] },
      update: (lc) => {
        showBuilt(3);
        pulses.forEach((p, i) => {
          p.visible = true;
          placeOnWire(p, wire, 1 - phase(lc, 0.9, i * 0.25));
        });
        spinner.set(spinUpAngle(lc, 1, 2.0, 18, 0.6), smoothstep(0.9, 1.5, lc));
        fan.rotation.y = Math.sin(lc * 0.9) * 0.18;
      } }
  ];

  const runner = createStageRunner(engine, {
    stages,
    hideAll: () => { fan.rotation.y = 0; hideAll(); },
    setEnv: () => {},
    payoffs: [fxSparks, fxRing, fxDust, fxConfetti]
  });
  const qaShots = runner.qaTimes().map((s, i) => ({ name: `QA${String(i + 1).padStart(2, '0')}`, frame: Math.round(s * 30) }));
  return { update: runner.update, getOverlay: runner.getOverlay, qaShots, qaCameras: [], readyPromise: Promise.resolve() };
}

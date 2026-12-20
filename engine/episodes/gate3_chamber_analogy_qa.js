import * as THREE from 'three';
import { createWorkshopStudio } from '../world/WorkshopStudio.js';
import { createBallisticsMaterials, createCartridge9mm } from '../world/BallisticsProps.js';
import { createGunpowderSim } from '../core/GranularFX.js';
import {
  createCutawayChamberAssembly,
  createPressureGauge,
  createForceArrow3D,
  createFootball,
  createDottedHelixTrail,
  createBlinkingEyes,
  createStopwatch,
  createPoppingBottle
} from '../world/Gate3Props.js';

export const episodeMeta = {
  id: 'gate3_chamber_analogy_qa',
  title: 'Gate 3 — Cutaway Chamber, @nihanvp Gauge, Rifling, Force Arrows & Analogy Props',
  fps: 30,
  durationSec: 6.0,
  inkOptions: {
    lineWidth: 1.75,
    depthThreshold: 0.18,
    normalThreshold: 0.36,
    inkColor: '#121317'
  }
};

export function createEpisode(engine) {
  createWorkshopStudio(engine, {
    width: 18,
    depth: 12,
    height: 10,
    wallZ: -2.2,
    watermark: '@nihanvp'
  });

  const mats = createBallisticsMaterials();

  // Panel 1: Cutaway Steel Chamber + @nihanvp Pressure Gauge (34,000 PSI) + Pressurized Gas + Force Arrows
  const p1 = new THREE.Group();
  const chamber1 = createCutawayChamberAssembly({ mats, barrelLen: 2.6 });
  chamber1.root.position.set(-0.55, 0.95, 0);
  chamber1.setFiringPinStrike(1.0);
  p1.add(chamber1.root);

  const gauge1 = createPressureGauge({ mats, brand: '@nihanvp' });
  gauge1.group.position.set(0.05, 1.50, 0);
  gauge1.setPressure(0.92);
  p1.add(gauge1.group);

  const cart1 = createCartridge9mm(mats);
  cart1.setCutaway(true);
  cart1.root.rotation.z = -Math.PI / 2;
  cart1.root.position.set(-0.55, 0.95, 0.01);
  p1.add(cart1.root);

  const gas1 = createGunpowderSim({ count: 145, pelletRadius: 0.032, seed: 88 });
  gas1.mesh.rotation.z = -Math.PI / 2;
  gas1.mesh.position.set(-0.55, 0.95, 0.01);
  gas1.updateGasIgnition(0.95, 1.0);
  p1.add(gas1.mesh);

  // 4-way red force arrows + forward yellow push arrow
  const arrowFwd = createForceArrow3D({ color: '#FFD43B', length: 0.62, shaftW: 0.11, headW: 0.26, headL: 0.22 });
  arrowFwd.position.set(0.02, 0.95, 0.16);
  p1.add(arrowFwd);
  engine.scene.add(p1);

  // Panel 2: Smooth Bore Wobbling Bullet + Tumbling American Football + Red Dotted Trail
  const p2 = new THREE.Group();
  const cart2 = createCartridge9mm(mats);
  cart2.solidCasing.visible = false;
  cart2.cutCasing.visible = false;
  cart2.primerGroup.visible = false;
  cart2.bulletGroup.position.set(0, -1.05, 0);
  cart2.root.rotation.z = -Math.PI / 2 - 0.42; // wobbling nose-down!
  cart2.root.position.set(0.32, 0.85, 0);
  p2.add(cart2.root);

  const wobbleTrail = createDottedHelixTrail({ color: '#E63935', length: 1.1, radius: 0.08, turns: 0.6, doubleHelix: false });
  wobbleTrail.position.set(-0.08, 0.85, 0);
  p2.add(wobbleTrail);

  const football = createFootball();
  football.position.set(0.05, 1.65, 0);
  football.rotation.set(0.0, 0.0, -0.28);
  p2.add(football);
  engine.scene.add(p2);

  // Panel 3: Helically Rifled Barrel + Spinning Bullet + Golden Double-Helix Trail ("90,000 RPM")
  const p3 = new THREE.Group();
  const chamber3 = createCutawayChamberAssembly({ mats, barrelLen: 2.5 });
  chamber3.setRifled(true);
  chamber3.root.position.set(-2.25, 0.95, 0);
  p3.add(chamber3.root);

  const bullet3 = createCartridge9mm(mats);
  bullet3.solidCasing.visible = false;
  bullet3.cutCasing.visible = false;
  bullet3.primerGroup.visible = false;
  bullet3.bulletGroup.position.set(0, -1.05, 0);
  bullet3.root.rotation.z = -Math.PI / 2;
  bullet3.root.position.set(0.65, 0.95, 0);
  p3.add(bullet3.root);

  const helixTrail = createDottedHelixTrail({ color: '#FFD43B', length: 1.0, radius: 0.16, turns: 1.4, doubleHelix: true });
  helixTrail.position.set(0.28, 0.95, 0);
  p3.add(helixTrail);
  engine.scene.add(p3);

  // Panel 4: Cartoon Blinking Eyes + Stopwatch ("<1 ms") above Full Rifled Barrel
  const p4 = new THREE.Group();
  const chamber4 = createCutawayChamberAssembly({ mats, barrelLen: 3.1 });
  chamber4.setRifled(true);
  chamber4.root.scale.setScalar(0.62);
  chamber4.root.position.set(-0.85, 0.72, 0);
  p4.add(chamber4.root);

  const gauge4 = createPressureGauge({ mats, brand: '@nihanvp' });
  gauge4.group.scale.setScalar(0.55);
  gauge4.group.position.set(-0.48, 1.06, 0);
  gauge4.setPressure(0.75);
  p4.add(gauge4.group);

  const eyes = createBlinkingEyes();
  eyes.group.position.set(0.15, 1.92, 0.1);
  eyes.setBlink(0.18);
  p4.add(eyes.group);

  const watch = createStopwatch();
  watch.group.position.set(-0.52, 2.54, 0.15);
  watch.setTime(0.45);
  p4.add(watch.group);
  engine.scene.add(p4);

  // Panel 5: Obturation Brass Swell + 3 Red Up-Arrows + Popping-Cork Green Bottle
  const p5 = new THREE.Group();
  const chamber5 = createCutawayChamberAssembly({ mats, barrelLen: 2.2 });
  chamber5.setRifled(true);
  chamber5.root.scale.setScalar(0.75);
  chamber5.root.position.set(-0.78, 0.78, 0);
  p5.add(chamber5.root);

  const gauge5 = createPressureGauge({ mats, brand: '@nihanvp' });
  gauge5.group.scale.setScalar(0.72);
  gauge5.group.position.set(-0.32, 1.20, 0);
  gauge5.setPressure(0.88);
  p5.add(gauge5.group);

  const bottle = createPoppingBottle();
  bottle.group.scale.setScalar(0.85);
  bottle.group.position.set(0.66, 0.98, 0.1);
  bottle.setCorkPop(0.85);
  p5.add(bottle.group);
  engine.scene.add(p5);

  // Panel 6: Macro Brass Wall Swell / Shrink with 3 Red Up-Arrows
  const p6 = new THREE.Group();
  const chamber6 = createCutawayChamberAssembly({ mats, barrelLen: 2.0 });
  chamber6.root.position.set(-0.52, 0.85, 0);
  p6.add(chamber6.root);

  const cart6 = createCartridge9mm(mats);
  cart6.setCutaway(true);
  cart6.root.rotation.z = -Math.PI / 2;
  cart6.root.position.set(-0.52, 0.85, 0.01);
  p6.add(cart6.root);

  for (let i = 0; i < 3; i++) {
    const aUp = createForceArrow3D({ color: '#E63935', length: 0.34, shaftW: 0.09, headW: 0.22, headL: 0.16 });
    aUp.rotation.z = Math.PI / 2;
    aUp.position.set(-0.22 + i * 0.28, 1.04, 0.15);
    p6.add(aUp);
  }
  engine.scene.add(p6);

  const panels = [p1, p2, p3, p4, p5, p6];

  const qaShots = [
    { name: '1_chamber_gauge_34k',   frame: 18,  pos: [0.05, 1.55, 4.75], target: [0.05, 1.48, 0] },
    { name: '2_smooth_football',     frame: 48,  pos: [0.05, 1.25, 3.65], target: [0.05, 1.18, 0] },
    { name: '3_rifling_90k_rpm',     frame: 78,  pos: [0.22, 1.08, 4.15], target: [0.22, 0.98, 0] },
    { name: '4_eyes_stopwatch_1ms',  frame: 108, pos: [0.0, 1.65, 4.55],  target: [0.0, 1.58, 0] },
    { name: '5_obturation_bottle',   frame: 138, pos: [0.05, 1.28, 3.75], target: [0.05, 1.20, 0] },
    { name: '6_brass_swell_arrows',  frame: 168, pos: [0.05, 0.98, 2.35], target: [0.05, 0.92, 0] }
  ];

  function update(t) {
    const idx = Math.min(5, Math.floor(t));
    panels.forEach((g, i) => { g.visible = (i === idx); });
  }

  function getOverlay(t) {
    const idx = Math.min(5, Math.floor(t));
    if (idx === 0) {
      return {
        rich: true,
        counter: { value: 34000, suffix: 'PSI', color: '#E63935', yPct: 16, sizePx: 112 },
        subtitle: 'builds to around',
        subtitleYPct: 77
      };
    }
    if (idx === 1) {
      return {
        rich: true,
        rewind: { active: true, yPct: 16 },
        subtitle: 'like a thrown football',
        subtitleYPct: 77
      };
    }
    if (idx === 2) {
      return {
        rich: true,
        counter: { value: 90000, suffix: 'RPM', color: '#53B8F2', yPct: 19, sizePx: 108 },
        subtitle: 'spinning at around',
        subtitleYPct: 77
      };
    }
    if (idx === 3) {
      return {
        rich: true,
        kineticTitle: { text: '<1 ms', color: '#E63935', t, startTime: 3, xPct: 62, yPct: 24, sizePx: 106 },
        subtitle: 'faster than a blink',
        subtitleYPct: 77
      };
    }
    if (idx === 4) {
      return {
        rich: true,
        kineticTitle: { text: 'OBTURATION', color: '#53B8F2', t, startTime: 4, yPct: 16, sizePx: 96 },
        subtitle: 'like a cork',
        subtitleYPct: 77
      };
    }
    return {
      rich: true,
      subtitle: 'the brass swells tight',
      subtitleYPct: 77
    };
  }

  return {
    update,
    getOverlay,
    qaShots,
    qaCameras: qaShots.map((s) => ({ pos: s.pos, target: s.target })),
    readyPromise: Promise.resolve()
  };
}

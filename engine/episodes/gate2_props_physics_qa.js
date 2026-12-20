import * as THREE from 'three';
import { createWorkshopStudio, createDynamicShadow } from '../world/WorkshopStudio.js';
import {
  createBallisticsMaterials,
  createCartridge9mm,
  createDigitalCaliper,
  createEndStopScale,
  createLitMatchstick,
  createCartoonFuse
} from '../world/BallisticsProps.js';
import {
  createGunpowderSim,
  createDeflagrationFlame,
  createPrimerSparkCone
} from '../core/GranularFX.js';

export const episodeMeta = {
  id: 'gate2_props_physics_qa',
  title: 'Gate 2 — Measurement Tools, Matchstick/Fuse, Gunpowder Pour, Deflagration & Gas Spheres',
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

  // Panel 1: Detached Copper Bullet clamped in Digital Vernier Caliper ("9 mm")
  const p1Group = new THREE.Group();
  const cart1 = createCartridge9mm(mats);
  cart1.root.rotation.z = -Math.PI / 2;
  cart1.root.position.set(-0.98, 0.258, 0);
  // Detach & float copper bullet cleanly into caliper jaws (zero clip with beam or casing!)
  cart1.bulletGroup.position.y = 0.88;
  p1Group.add(cart1.root);

  const caliper = createDigitalCaliper({ mats, brand: '@nihanvp' });
  caliper.group.position.set(1.16, 0.044, 0.0);
  caliper.setJawGap(0.428);
  p1Group.add(caliper.group);
  engine.scene.add(p1Group);

  // Panel 2: Brass Casing clamped by Yellow End-Stop Scale ("19 mm") + detached bullet beside it
  const p2Group = new THREE.Group();
  const cart2 = createCartridge9mm(mats);
  cart2.root.rotation.z = -Math.PI / 2;
  cart2.root.position.set(-0.62, 0.258, 0);
  cart2.bulletGroup.position.y = 0.52;
  p2Group.add(cart2.root);

  const scale19 = createEndStopScale({ mats, span: 0.98 });
  scale19.group.position.set(-0.13, 0.535, 0.0);
  p2Group.add(scale19.group);
  engine.scene.add(p2Group);

  // Panel 3: Half-Cutaway Cartridge with Bullet Lifted + Granular Gunpowder Pouring & Filling!
  const p3Group = new THREE.Group();
  const cart3 = createCartridge9mm(mats);
  cart3.setCutaway(true);
  cart3.bulletGroup.position.set(0.46, 0.36, 0);
  cart3.bulletGroup.rotation.z = -0.35;
  p3Group.add(cart3.root);

  const pourSim = createGunpowderSim({ count: 165, pelletRadius: 0.032, seed: 41 });
  p3Group.add(pourSim.mesh);
  engine.scene.add(p3Group);

  // Panel 4: Floor Gunpowder Trail + Lit Wooden Matchstick + Deflagration Comic Flame & Smoke!
  const p4Group = new THREE.Group();
  const trailSim = createGunpowderSim({ count: 150, pelletRadius: 0.028, seed: 52 });
  p4Group.add(trailSim.mesh);

  const flame = createDeflagrationFlame();
  flame.group.position.set(-0.12, 0.01, 0.05);
  p4Group.add(flame.group);

  const match = createLitMatchstick();
  match.group.position.set(-0.56, 0.78, 0.05);
  match.group.rotation.z = -0.68;
  p4Group.add(match.group);
  engine.scene.add(p4Group);

  // Panel 5: Horizontal Cutaway Cartridge + Cartoon White Fuse + Primer Spark Cone
  const p5Group = new THREE.Group();
  const cart5 = createCartridge9mm(mats);
  cart5.setCutaway(true);
  cart5.root.rotation.z = -Math.PI / 2;
  cart5.root.position.set(-0.42, 0.56, 0);
  p5Group.add(cart5.root);

  const fuse = createCartoonFuse();
  fuse.group.position.set(-0.43, 0.56, 0.04);
  p5Group.add(fuse.group);

  const sparkCone = createPrimerSparkCone();
  sparkCone.position.set(-0.18, 0.56, 0.05);
  p5Group.add(sparkCone);
  engine.scene.add(p5Group);

  // Panel 6: Ignition Inside Cutaway Cartridge -> Expanding Glowing Yellow/Orange/Red Gas Spheres!
  const p6Group = new THREE.Group();
  const cart6 = createCartridge9mm(mats);
  cart6.setCutaway(true);
  cart6.root.rotation.z = -Math.PI / 2;
  cart6.root.position.set(-0.52, 0.56, 0);
  p6Group.add(cart6.root);

  const gasSim = createGunpowderSim({ count: 155, pelletRadius: 0.032, seed: 88 });
  gasSim.mesh.rotation.z = -Math.PI / 2;
  gasSim.mesh.position.set(-0.52, 0.56, 0);
  p6Group.add(gasSim.mesh);
  engine.scene.add(p6Group);

  const groups = [p1Group, p2Group, p3Group, p4Group, p5Group, p6Group];

  const qaShots = [
    { name: '1_digital_caliper_9mm',  frame: 18,  pos: [0.35, 1.02, 3.55], target: [1.10, 0.38, 0] },
    { name: '2_endstop_scale_19mm',   frame: 48,  pos: [-0.95, 1.05, 3.55], target: [0.10, 0.34, 0] },
    { name: '3_gunpowder_pour_fill',  frame: 78,  pos: [0.14, 1.05, 4.25], target: [0.14, 0.78, 0] },
    { name: '4_match_deflagration',   frame: 108, pos: [-0.06, 0.95, 4.05], target: [-0.06, 0.42, 0] },
    { name: '5_fuse_and_spark_cone',  frame: 138, pos: [-0.22, 0.88, 3.85], target: [-0.22, 0.56, 0] },
    { name: '6_pressurized_gas_sim',  frame: 168, pos: [0.08, 0.78, 2.95], target: [0.08, 0.56, 0] }
  ];

  function update(t) {
    const idx = Math.min(5, Math.floor(t));
    groups.forEach((g, i) => { g.visible = (i === idx); });

    if (idx === 2) {
      pourSim.updatePour(0.76);
    } else if (idx === 3) {
      trailSim.updateFloorTrail(-0.95, 0.95, -0.14, 0.0);
      flame.update(t);
      match.update(t);
    } else if (idx === 4) {
      fuse.update(t);
    } else if (idx === 5) {
      gasSim.updateGasIgnition(0.82, t);
    }
  }

  function getOverlay(t) {
    const idx = Math.min(5, Math.floor(t));
    if (idx === 0) {
      return {
        rich: true,
        kineticTitle: { text: '9 mm', color: '#FFD43B', t, startTime: 0, yPct: 24, sizePx: 112 },
        subtitle: 'is just the tip',
        subtitleYPct: 77
      };
    }
    if (idx === 1) {
      return {
        rich: true,
        kineticTitle: { text: 'CASING', color: '#FFD43B', t, startTime: 1, yPct: 17, sizePx: 122 },
        labels: [{ text: '19 mm', xPct: 48, yPct: 28, rotateDeg: 0, color: '#FFFDF7', sizePx: 74 }],
        subtitle: 'brass casing',
        subtitleYPct: 77
      };
    }
    if (idx === 2) {
      return {
        rich: true,
        kineticTitle: { text: 'GUNPOWDER', color: '#74D654', t, startTime: 2, yPct: 17, sizePx: 98 },
        subtitle: "so it's filled with",
        subtitleYPct: 77
      };
    }
    if (idx === 3) {
      return {
        rich: true,
        kineticTitle: { text: 'DEFLAGRATION', color: '#FF8C24', t, startTime: 3, yPct: 17, sizePx: 88 },
        subtitle: 'burns insanely fast',
        subtitleYPct: 77
      };
    }
    if (idx === 4) {
      return {
        rich: true,
        kineticTitle: { text: 'PRIMER', color: '#FF5538', t, startTime: 4, yPct: 19, sizePx: 112 },
        subtitle: 'it sparks',
        subtitleYPct: 77
      };
    }
    return {
      rich: true,
      counter: { value: 25400, suffix: 'PSI', color: '#FF7B24', yPct: 20, sizePx: 112 },
      subtitle: 'turns into hot gas',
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

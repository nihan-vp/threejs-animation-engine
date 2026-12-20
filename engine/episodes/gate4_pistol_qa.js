import * as THREE from 'three';
import { createWorkshopStudio, createDynamicShadow } from '../world/WorkshopStudio.js';
import { createCutawayPistol } from '../world/PistolCutaway.js';
import { createForceArrow3D } from '../world/Gate3Props.js';
import { createImpactDust, createComicSpark3D } from '../core/ImpactDustFX.js';

export const episodeMeta = {
  id: 'gate4_pistol_qa',
  title: 'Gate 4 — Full Articulated Cutaway 9mm Pistol Cycle QA',
  fps: 30,
  durationSec: 6.0,
  inkOptions: {
    lineWidth: 1.65,
    depthThreshold: 0.18,
    normalThreshold: 0.38,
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

  const pistol = createCutawayPistol();
  pistol.root.position.set(-0.25, 0.04, 0);
  engine.scene.add(pistol.root);

  const gripShadow = createDynamicShadow({ radiusX: 0.65, radiusZ: 0.25, maxOpacity: 0.34 });
  gripShadow.syncTo(-0.92, 0, -0.08);
  engine.scene.add(gripShadow.mesh);

  const casingShadow = createDynamicShadow({ radiusX: 0.24, radiusZ: 0.12, maxOpacity: 0.34 });
  casingShadow.mesh.visible = false;
  engine.scene.add(casingShadow.mesh);

  const bounceDust = createImpactDust({
    count: 10,
    color: '#D8D1C4',
    duration: 0.40,
    spread: 0.20,
    maxRadius: 0.032,
    seed: 73
  });
  engine.scene.add(bounceDust.group);

  const lockSpark = createComicSpark3D({ outerR: 0.18, innerR: 0.06, color: '#FFE047' });
  lockSpark.mesh.position.set(0.25, 1.92, 0.12);
  engine.scene.add(lockSpark.mesh);

  // Diagrammatic arrows for slide recoil, barrel drop, and recoil spring push
  const arrowLeftRed = createForceArrow3D({ color: '#E63935', length: 0.85, shaftW: 0.12, headW: 0.28, headL: 0.24 });
  arrowLeftRed.rotation.z = Math.PI;
  arrowLeftRed.position.set(0.35, 2.22, 0.10);
  engine.scene.add(arrowLeftRed);

  const arrowDownRed = createForceArrow3D({ color: '#E63935', length: 0.44, shaftW: 0.10, headW: 0.24, headL: 0.18 });
  arrowDownRed.rotation.z = -Math.PI / 2;
  arrowDownRed.position.set(-0.25, 2.25, 0.10);
  engine.scene.add(arrowDownRed);

  const arrowRightOrange = createForceArrow3D({ color: '#F27C24', length: 0.85, shaftW: 0.12, headW: 0.28, headL: 0.24 });
  arrowRightOrange.position.set(0.45, 2.22, 0.10);
  engine.scene.add(arrowRightOrange);

  const qaShots = [
    { name: '1_pistol_full_hero',    frame: 18,  pos: [0.22, 1.18, 6.75], target: [0.22, 0.98, 0] },
    { name: '2_slide_highlight',     frame: 48,  pos: [0.22, 1.18, 6.75], target: [0.22, 0.98, 0] },
    { name: '3_barrel_unlock_drop',  frame: 78,  pos: [0.05, 1.48, 3.15], target: [0.05, 1.42, 0] },
    { name: '4_extractor_ejector',   frame: 108, pos: [-0.45, 1.55, 3.25], target: [-0.45, 1.45, 0] },
    { name: '5_casing_floor_bounce', frame: 138, pos: [0.05, 1.18, 6.75], target: [0.05, 0.98, 0] },
    { name: '6_recoil_spring_lock',  frame: 168, pos: [0.25, 1.32, 5.45], target: [0.25, 1.22, 0] }
  ];

  function update(t) {
    const idx = Math.min(5, Math.floor(t));
    arrowLeftRed.visible = false;
    arrowDownRed.visible = false;
    arrowRightOrange.visible = false;
    casingShadow.mesh.visible = false;
    bounceDust.update(-1);
    lockSpark.update(-1);

    if (idx === 0) {
      // Full resting cutaway 9mm pistol hero
      pistol.setState({ slideBack: 0, barrelDrop: 0, magRounds: 5 });
    } else if (idx === 1) {
      // Slide glows bright yellow + red recoil arrow
      pistol.setState({ slideBack: 0.12, barrelDrop: 0.0, magRounds: 5, slideHighlight: true });
      arrowLeftRed.visible = true;
    } else if (idx === 2) {
      // Macro: Barrel drops & unlocks on glowing RED cam pin!
      pistol.setState({ slideBack: 0.36, barrelDrop: 1.0, magRounds: 5, pinHighlight: true });
      arrowDownRed.visible = true;
    } else if (idx === 3) {
      // Extractor pulls spent casing back & blue ejector kicks it upward!
      pistol.setState({
        slideBack: 0.88,
        barrelDrop: 1.0,
        magRounds: 5,
        spentCasingPos: [-0.82, 2.02, 0.04],
        spentCasingRotZ: -0.75
      });
    } else if (idx === 4) {
      // Slide fully back; spent brass casing bounces onto tiled workbench floor with ink dust puff!
      pistol.setState({
        slideBack: 1.0,
        barrelDrop: 1.0,
        magRounds: 5,
        spentCasingPos: [1.05, 0.09, 0.05],
        spentCasingRotZ: -Math.PI / 2 + 0.14
      });
      arrowLeftRed.visible = true;
      casingShadow.mesh.visible = true;
      casingShadow.syncTo(0.88, 0.0, 0.05);
      bounceDust.update(0.14, [[0.82, 0.0, 0.06], [1.05, 0.0, 0.06]]);
    } else {
      // Recoil spring glows bright orange driving slide forward + lock-up spark!
      pistol.setState({
        slideBack: 0.04,
        barrelDrop: 0.0,
        magRounds: 4,
        recoilHighlight: true,
        hideSpentCasing: true
      });
      arrowRightOrange.visible = true;
      lockSpark.update(0.07, 0.24);
    }
  }

  function getOverlay(t) {
    const idx = Math.min(5, Math.floor(t));
    if (idx === 0) {
      return { rich: true, subtitle: 'inside the pistol', subtitleYPct: 77 };
    }
    if (idx === 1) {
      return {
        rich: true,
        kineticTitle: { text: 'SLIDE', color: '#FFD43B', t, startTime: 1, yPct: 16, sizePx: 118 },
        subtitle: 'the slide moves back',
        subtitleYPct: 77
      };
    }
    if (idx === 2) {
      return {
        rich: true,
        subtitle: 'the barrel drops and unlocks',
        subtitleYPct: 77
      };
    }
    if (idx === 3) {
      return {
        rich: true,
        kineticTitle: { text: 'EXTRACTOR', color: '#F27C24', t, startTime: 3, yPct: 16, sizePx: 98 },
        subtitle: 'pulls and ejects it',
        subtitleYPct: 77
      };
    }
    if (idx === 4) {
      return {
        rich: true,
        subtitle: 'all the way back',
        subtitleYPct: 77
      };
    }
    return {
      rich: true,
      kineticTitle: { text: 'RECOIL SPRING', color: '#F27C24', t, startTime: 5, yPct: 16, sizePx: 88 },
      subtitle: 'pushes it forward',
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

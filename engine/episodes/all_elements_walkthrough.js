/**
 * all_elements_walkthrough.js — Continuous One-Shot Camera Walkthrough of All 7 GLSL VFX Elements
 *
 * Glides seamlessly forward along a single continuous Steadicam flight path with synced
 * atmospheric fog + sky + lighting morphing so each elemental realm emerges fluidly out of
 * the mist:
 *   1. Volumetric Smoke (dryIce + campfire plume)
 *   2. Chalk Powder Burst (POWDER_PRESETS.chalk)
 *   3. Wind-Swept Sand Dune (POWDER_PRESETS.sandDune + sculpted toon dunes)
 *   4. Gerstner Water Oasis (createRealWater + createWaterStream + createWaterSplash)
 *   5. Fractal Tesla Electricity (createElectricArc + createElectricAura + createElectricSparks)
 *   6. 3D Fire & Flames (campfire braziers + overhead flamethrower arch)
 *   7. Voronoi Glass Shatter Finale (intact -> spiderweb crack -> camera flies through shattering shards!)
 */

import * as THREE from 'three';
import { createToonMaterial } from '../core/ToonStyle.js';
import { createComicTileTexture, createWatercolorWallTexture } from '../core/TextureFactory.js';
import { createRealSmoke, createRealPowder } from '../core/VolumetricFX.js';
import { createRealWater, createWaterStream, createWaterSplash } from '../core/WaterFX.js';
import { createElectricArc, createElectricAura, createElectricSparks } from '../core/ElectricFX.js';
import { createRealFire } from '../core/FireFX.js';
import { createGlassShatter } from '../core/GlassFX.js';

export const episodeMeta = {
  id: 'all_elements_walkthrough',
  title: 'All Elements Continuous Walkthrough',
  durationSec: 15.0,
  fps: 24,
  width: 720,
  height: 1280,
};

const ZONES = [
  { z:   0.0, bg: new THREE.Color('#232a3a'), hemi: 0.85, sun: 0.95, label: '01 · VOLUMETRIC SMOKE',  accent: '#d6e8ff' },
  { z:  -8.0, bg: new THREE.Color('#394356'), hemi: 1.05, sun: 1.25, label: '02 · CHALK POWDER',      accent: '#ffffff' },
  { z: -16.0, bg: new THREE.Color('#f2c87d'), hemi: 1.22, sun: 1.52, label: '03 · SAND DUNE',         accent: '#ffe399' },
  { z: -24.0, bg: new THREE.Color('#7ed5f8'), hemi: 1.22, sun: 1.48, label: '04 · GERSTNER WATER',    accent: '#9cf6ff' },
  { z: -32.0, bg: new THREE.Color('#0f152b'), hemi: 0.42, sun: 0.35, label: '05 · TESLA ELECTRICITY', accent: '#7ce8ff' },
  { z: -40.0, bg: new THREE.Color('#1c0d11'), hemi: 0.38, sun: 0.30, label: '06 · 3D FIRE & FLAMES',  accent: '#ffae42' },
  { z: -48.0, bg: new THREE.Color('#8fd3ff'), hemi: 1.25, sun: 1.55, label: '07 · VORONOI SHATTER',   accent: '#d9f6ff' },
];

function smoothstep(edge0, edge1, x) {
  const u = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return u * u * (3 - 2 * u);
}

export function createEpisode(engine) {
  const { scene, camera } = engine;
  const world = new THREE.Group();
  scene.add(world);

  // Atmospheric distance fog so each elemental realm emerges fluidly out of the mist
  scene.fog = new THREE.Fog('#232a3a', 6.8, 16.5);

  const hemiLights = [];
  const dirLights = [];
  scene.traverse((o) => {
    if (o.isHemisphereLight || o.isAmbientLight) hemiLights.push(o);
    if (o.isDirectionalLight) dirLights.push(o);
  });

  const addFloorSegment = (zCenter, length, mat, y = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(10, 0.24, length), mat);
    m.position.set(0, y - 0.12, zCenter);
    world.add(m);
    return m;
  };

  // Continuous modular floor ribbon across all 7 zones
  addFloorSegment(-4.0, 16.2, new THREE.MeshToonMaterial({ map: createComicTileTexture('#3a4254', '#2c3342') }), 0);
  addFloorSegment(-16.0, 8.2, createToonMaterial('#e4b86a'), 0);
  addFloorSegment(-24.0, 8.0, createToonMaterial('#d9c292'), -0.65);
  {
    const curbMat = createToonMaterial('#d8ceb8');
    for (const sx of [-2.4, 2.4]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.85, 8.0), curbMat);
      curb.position.set(sx, -0.25, -24.0);
      world.add(curb);
    }
  }
  addFloorSegment(-32.0, 8.2, new THREE.MeshToonMaterial({ map: createComicTileTexture('#272d3d', '#1c212e') }), 0);
  addFloorSegment(-40.0, 8.2, createToonMaterial('#262226'), 0);
  addFloorSegment(-49.5, 11.5, new THREE.MeshToonMaterial({ map: createComicTileTexture('#f5e7d0', '#e3cca8') }), 0);

  // =========================================================================
  // ZONE 1 (z = 0.0): VOLUMETRIC SMOKE & DRY ICE
  // =========================================================================
  {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.65, 14), createToonMaterial('#556075'));
    ped.position.set(0, 0.325, 0.0);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.26, 0.20, 14), createToonMaterial('#262d3c'));
    bowl.position.set(0, 0.74, 0.0);
    world.add(ped, bowl);
  }
  const z1Smoke = createRealSmoke({ preset: 'campfire', position: [0, 0.82, 0.0], scale: 0.90, seed: 111 });
  const z1DryIce = createRealSmoke({ preset: 'dryIce', position: [0, 0.42, 0.45], floorY: 0.05, scale: 0.95, seed: 112 });
  world.add(z1Smoke, z1DryIce);

  // =========================================================================
  // ZONE 2 (z = -8.0): CHALK POWDER BURST
  // =========================================================================
  {
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.72, 0.82), createToonMaterial('#3f4c63'));
    block.position.set(0, 0.36, -8.0);
    const chalkCube = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), createToonMaterial('#f5f7fa'));
    chalkCube.position.set(0, 0.84, -8.0);
    chalkCube.rotation.set(0.2, 0.5, 0.15);
    world.add(block, chalkCube);
  }
  const z2Chalk = createRealPowder({
    preset: 'chalk',
    position: [0, 0.90, -8.0],
    floorY: 0.02,
    scale: 1.20,
    seed: 222,
  });
  world.add(z2Chalk);

  // =========================================================================
  // ZONE 3 (z = -16.0): WIND-SWEPT SAND DUNE
  // =========================================================================
  {
    const duneMat = createToonMaterial('#eab962');
    const duneDark = createToonMaterial('#d9a148');
    const makeDune = (x, z, rx, ry, rz, mat) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), mat);
      m.scale.set(rx, ry, rz);
      m.position.set(x, -0.15, z);
      world.add(m);
    };
    makeDune(-2.35, -15.4, 2.2, 1.35, 2.8, duneMat);
    makeDune( 2.35, -16.4, 2.3, 1.48, 3.0, duneDark);
    makeDune(-1.95, -18.0, 1.9, 1.05, 2.2, duneDark);
  }
  const z3Sand = createRealPowder({
    preset: 'sandDune',
    position: [0, 0.85, -16.0],
    floorY: 0.05,
    spawnBox: [2.8, 0.72, 3.8],
    wind: [3.6, 0.18, 0.15],
    alignToWind: true,
    scale: 1.30,
    seed: 333,
  });
  world.add(z3Sand);

  // =========================================================================
  // ZONE 4 (z = -24.0): GERSTNER WATER OASIS & WATERFALL
  // =========================================================================
  {
    const rockMat = createToonMaterial('#7c8794');
    const ledge = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 1), rockMat);
    ledge.scale.set(1.1, 1.65, 1.1);
    ledge.position.set(-1.5, 0.72, -24.2);
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.46, 0.35, 12), rockMat);
    stone.position.set(0.65, -0.05, -23.5);
    world.add(ledge, stone);
  }
  const z4Water = createRealWater({
    preset: 'pool',
    width: 3.6,
    depth: 7.4,
    position: [0, 0.06, -24.0],
  });
  const z4Stream = createWaterStream({
    origin: [-1.05, 1.32, -24.2],
    velocity: [1.35, -0.2, 0.0],
    floorY: 0.06,
    radius: 0.062,
  });
  const z4Splash = createWaterSplash({
    position: [-0.32, 0.08, -24.2],
    surfaceY: 0.06,
    scale: 1.12,
    seed: 444,
  });
  world.add(z4Water, z4Stream, z4Splash);

  // =========================================================================
  // ZONE 5 (z = -32.0): FRACTAL TESLA ELECTRICITY
  // =========================================================================
  {
    const steelMat = createToonMaterial('#5c667a');
    const copperMat = createToonMaterial('#c97a40');
    const torusMat = createToonMaterial('#9aa8be');

    for (const sx of [-1.22, 1.22]) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.35, 14), steelMat);
      base.position.set(sx, 0.175, -32.0);
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.35, 14), copperMat);
      coil.position.set(sx, 1.02, -32.0);
      const toroid = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.085, 10, 20), torusMat);
      toroid.rotation.x = Math.PI / 2;
      toroid.position.set(sx, 1.72, -32.0);
      world.add(base, coil, toroid);
    }
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 16, 16),
      new THREE.MeshBasicMaterial({ color: '#d8f6ff' })
    );
    orb.position.set(0, 1.38, -32.0);
    orb.userData.noInk = true;
    world.add(orb);
  }
  const z5ArcL = createElectricArc({ preset: 'tesla', from: [-1.08, 1.72, -32.0], to: [0, 1.38, -32.0], seed: 501 });
  const z5ArcR = createElectricArc({ preset: 'tesla', from: [1.08, 1.72, -32.0], to: [0, 1.38, -32.0], seed: 502 });
  const z5ArcTop = createElectricArc({ preset: 'lightning', from: [-1.08, 1.78, -32.0], to: [1.08, 1.78, -32.0], seed: 503 });
  const z5Aura = createElectricAura({ preset: 'tesla', position: [0, 1.38, -32.0], radius: 0.34, seed: 504 });
  const z5Sparks = createElectricSparks({ position: [0, 1.25, -32.0], floorY: 0.02, count: 110, seed: 505 });
  world.add(z5ArcL, z5ArcR, z5ArcTop, z5Aura, z5Sparks);

  // =========================================================================
  // ZONE 6 (z = -40.0): ROARING 3D FIRE & FLAMETHROWER ARCH
  // =========================================================================
  {
    const stoneMat = createToonMaterial('#4b474f');
    const nozzleMat = createToonMaterial('#5c6370');
    for (const sx of [-1.06, 1.06]) {
      const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.55, 12), stoneMat);
      brazier.position.set(sx, 0.275, -40.0);
      world.add(brazier);
    }
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.5, 14), nozzleMat);
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.set(-1.48, 2.02, -40.35);
    world.add(nozzle);
  }
  const z6FireL = createRealFire({ preset: 'campfire', position: [-1.06, 0.54, -40.0], scale: 0.96, seed: 601 });
  const z6FireR = createRealFire({ preset: 'campfire', position: [1.06, 0.54, -40.0], scale: 0.96, seed: 602 });
  const z6Jet = createRealFire({
    preset: 'flamethrower',
    position: [-1.20, 2.02, -40.35],
    direction: [1, -0.04, 0],
    scale: 1.0,
    seed: 603,
  });
  world.add(z6FireL, z6FireR, z6Jet);

  // =========================================================================
  // ZONE 7 (z = -48.0): VORONOI GLASS SHATTER FINALE
  // =========================================================================
  {
    const wallMat = new THREE.MeshToonMaterial({ map: createWatercolorWallTexture('#ffd9a8', '#f5bf80') });
    const frameMat = createToonMaterial('#5b3b24');
    const wL = new THREE.Mesh(new THREE.BoxGeometry(4.0, 4.4, 0.22), wallMat);
    wL.position.set(-2.95, 2.2, -48.0);
    const wR = new THREE.Mesh(new THREE.BoxGeometry(4.0, 4.4, 0.22), wallMat);
    wR.position.set(2.95, 2.2, -48.0);
    const wTop = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.6, 0.22), wallMat);
    wTop.position.set(0, 3.5, -48.0);
    world.add(wL, wR, wTop);

    const fTop = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.12, 0.28), frameMat);
    fTop.position.set(0, 2.66, -48.0);
    const fL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.7, 0.28), frameMat);
    fL.position.set(-0.98, 1.35, -48.0);
    const fR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.7, 0.28), frameMat);
    fR.position.set(0.98, 1.35, -48.0);
    world.add(fTop, fL, fR);

    const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.0, 1.0), createToonMaterial('#e86c5d'));
    b1.position.set(-1.35, 2.0, -54.8);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 5.0, 1.0), createToonMaterial('#5299d3'));
    b2.position.set(1.25, 2.5, -56.0);
    const sun = new THREE.Mesh(new THREE.SphereGeometry(0.75, 18, 18), new THREE.MeshBasicMaterial({ color: '#fff2a6' }));
    sun.position.set(0.1, 3.5, -58.5);
    sun.userData.noInk = true;
    world.add(b1, b2, sun);
  }
  const z7Glass = createGlassShatter({
    preset: 'window',
    width: 1.88,
    height: 2.62,
    thickness: 0.032,
    shardCount: 56,
    impactPoint: [0.0, 0.12],
    impactVelocity: 4.4,
    blastDirection: [0, 0.14, -1],
    worldFloorY: 0.0,
    crackLeadSec: 0.18,
    position: [0, 1.31, -48.0],
    seed: 777,
  });
  world.add(z7Glass);

  const impactOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 16, 16),
    createToonMaterial('#ff3b3b')
  );
  impactOrb.visible = false;
  world.add(impactOrb);

  // =========================================================================
  // EXACT LINEAR-Z CONTINUOUS STEADICAM FLIGHT (z = +3.6 -> -52.6 over 15.0s)
  // =========================================================================
  const Z_START = 3.6;
  const Z_END = -52.6;
  const tmpBg = new THREE.Color();
  let latestLabel = { text: ZONES[0].label, accent: ZONES[0].accent };

  function getZoneBlendFromZ(camZ) {
    const probeZ = camZ - 3.0;
    if (probeZ >= ZONES[0].z) return { iA: 0, iB: 0, blend: 0 };
    for (let i = 0; i < ZONES.length - 1; i++) {
      if (probeZ <= ZONES[i].z && probeZ >= ZONES[i + 1].z) {
        const span = ZONES[i].z - ZONES[i + 1].z;
        const frac = (ZONES[i].z - probeZ) / span;
        return { iA: i, iB: i + 1, blend: smoothstep(0.18, 0.82, frac) };
      }
    }
    return { iA: ZONES.length - 1, iB: ZONES.length - 1, blend: 0 };
  }

  function update(t) {
    const u = Math.max(0, Math.min(1, t / episodeMeta.durationSec));
    const camZ = THREE.MathUtils.lerp(Z_START, Z_END, u);
    // Gentle organic Steadicam weave + slight dip over water/under fire
    const camX = Math.sin(u * Math.PI * 5.0) * 0.28 * (1.0 - smoothstep(0.82, 0.94, u));
    const camY = 1.34 + Math.cos(u * Math.PI * 6.0) * 0.09;

    camera.position.set(camX, camY, camZ);
    // Look smoothly ahead along the corridor, dipping slightly at the water oasis
    const waterDip = Math.exp(-Math.pow((camZ + 20.5) / 3.2, 2)) * 0.42;
    camera.lookAt(camX * 0.25, 1.18 - waterDip, camZ - 4.2);
    camera.updateMatrixWorld(true);

    // Camera-Z-locked atmospheric fog, sky & lighting transformation
    const { iA, iB, blend } = getZoneBlendFromZ(camZ);
    const pA = ZONES[iA];
    const pB = ZONES[iB];
    tmpBg.copy(pA.bg).lerp(pB.bg, blend);
    scene.background = tmpBg.clone();
    scene.fog.color.copy(tmpBg);
    const hemiVal = THREE.MathUtils.lerp(pA.hemi, pB.hemi, blend);
    const sunVal = THREE.MathUtils.lerp(pA.sun, pB.sun, blend);
    hemiLights.forEach((l) => (l.intensity = hemiVal));
    dirLights.forEach((l) => (l.intensity = sunVal));

    const activeZ = blend > 0.5 ? pB : pA;
    latestLabel = { text: activeZ.label, accent: activeZ.accent };

    // Tight proximity isolation so Layer-2 post-ink VFX only appear in the active & approaching zone
    const near = (zoneZ) => (camZ - zoneZ) > -2.5 && (camZ - zoneZ) < 8.5;

    z1Smoke.visible = z1DryIce.visible = near(0.0);
    if (z1Smoke.visible) { z1Smoke.update(t); z1DryIce.update(t); }

    z2Chalk.visible = near(-8.0);
    if (z2Chalk.visible) z2Chalk.play(t, 1.65);

    z3Sand.visible = near(-16.0);
    if (z3Sand.visible) z3Sand.update(t);

    const v4 = near(-24.0);
    z4Water.visible = z4Stream.visible = z4Splash.visible = v4;
    if (v4) {
      z4Water.update(t);
      z4Stream.update(t);
      z4Splash.play(t, Math.floor(t / 1.15) * 1.15);
    }

    const v5 = near(-32.0);
    z5ArcL.visible = z5ArcR.visible = z5ArcTop.visible = z5Aura.visible = z5Sparks.visible = v5;
    if (v5) {
      z5ArcL.update(t);
      z5ArcR.update(t);
      z5ArcTop.update(t);
      z5Aura.update(t);
      z5Sparks.play(t, Math.floor(t / 1.15) * 1.15);
    } else {
      // Hidden zone: extinguish the electric lights so no stale glow leaks into other beats
      // (arc update() has no energy argument — zero the exposed light directly).
      [z5ArcL, z5ArcR, z5ArcTop].forEach((a) => {
        if (a.light) { a.light.intensity = 0; a.light.position.set(0, 0, 0); }
      });
      z5Aura.update(t, 0);
    }

    const v6 = near(-40.0);
    z6FireL.visible = z6FireR.visible = z6Jet.visible = v6;
    // Drive intensity + light every frame: hidden flames go fully dark (stateless from t,
    // so a fresh seek and a sequential render always agree), visible flames keep their preset look.
    const i6 = (f) => (v6 ? (f.userData.config.intensity ?? 1.0) : 0);
    z6FireL.setIntensity(i6(z6FireL));
    z6FireR.setIntensity(i6(z6FireR));
    z6Jet.setIntensity(i6(z6Jet));
    z6FireL.update(t);
    z6FireR.update(t);
    z6Jet.update(t);

    const v7 = (camZ - (-48.0)) > -6.0 && (camZ - (-48.0)) < 10.5;
    z7Glass.visible = v7;
    const tShatter = 13.05; // Camera is at z = -45.3 (2.7m before glass) -> cracks -> shatters -> flies through!
    if (v7) {
      if (t >= 12.45 && t <= 14.8) {
        impactOrb.visible = true;
        const dtOrb = t - 12.45;
        impactOrb.position.set(0.0, 1.43, -43.5 - dtOrb * 7.6);
      } else {
        impactOrb.visible = false;
      }
      z7Glass.play(t, tShatter);
    } else {
      impactOrb.visible = false;
    }
  }

  return {
    update,
    getOverlay: () => latestLabel,
    readyPromise: Promise.resolve(),
  };
}

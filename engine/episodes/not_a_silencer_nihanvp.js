import * as THREE from 'three';
import { createWorkshopStudio, createDynamicShadow } from '../world/WorkshopStudio.js';
import {
  createWorkbenchEnv,
  createGarageBayEnv,
  createStreetConstructionEnv
} from '../world/StoryEnvironments.js';
import {
  createSuppressorMaterials,
  createSuppressorHero,
  createDecibelGauge,
  createCarMufflerCAD,
  createJackhammerCAD,
  createSoundWaveArcs,
  createGasSwirlArc
} from '../world/SuppressorProps.js';
import { createCartridge9mm } from '../world/BallisticsProps.js';
import { createImpactDust } from '../core/ImpactDustFX.js';
import { createRealSmoke } from '../core/VolumetricFX.js';
import { createRealFire } from '../core/FireFX.js';

export const episodeMeta = {
  id: 'not_a_silencer_nihanvp',
  title: 'This Is NOT a Silencer (@nihanvp)',
  fps: 30,
  durationSec: 15.2,
  width: 1080,
  height: 1920
};

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / Math.max(1e-6, e1 - e0));
  return t * t * (3 - 2 * t);
}

function easeOutBack(x) {
  const t = clamp01(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function lerp(a, b, t) {
  return a + (b - a) * clamp01(t);
}

function hash01(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Deterministic expanding pressurized gas spheres trapped inside the 5 K-baffle chambers!
 */
function createBaffleGasSim(baffleXs, seed = 404) {
  const perChamber = 16;
  const count = baffleXs.length * perChamber;
  const geo = new THREE.SphereGeometry(1, 12, 10);
  const mat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const dummy = new THREE.Object3D();
  const cHot = new THREE.Color('#FFE44D');
  const cMid = new THREE.Color('#FF8A24');
  const cCool = new THREE.Color('#ED462B');
  const tmpCol = new THREE.Color();

  const items = [];
  for (let c = 0; c < baffleXs.length; c++) {
    const cx = baffleXs[c] - 0.12;
    for (let j = 0; j < perChamber; j++) {
      const idx = c * perChamber + j;
      const side = j % 2 === 0 ? 1 : -1;
      items.push({
        chamberIdx: c,
        cx,
        side,
        ang0: hash01(seed + idx * 3.1) * Math.PI * 2,
        rad: 0.045 + hash01(seed + idx * 5.7) * 0.068,
        zOff: -0.04 - hash01(seed + idx * 7.9) * 0.08,
        baseR: 0.022 + hash01(seed + idx * 11.3) * 0.022,
        colorIdx: j % 3
      });
    }
  }

  function update(bulletLocalX, t) {
    for (let i = 0; i < count; i++) {
      const it = items[i];
      // Chamber activates as soon as the bullet passes it
      const distPast = bulletLocalX - (it.cx - 0.08);
      if (distPast <= 0) {
        dummy.scale.setScalar(0.0001);
        dummy.position.set(0, -10, 0);
      } else {
        const fill = smoothstep(0.0, 0.45, distPast);
        const swirlAng = it.ang0 + t * (4.2 - it.chamberIdx * 0.45) * it.side;
        const px = it.cx + Math.cos(swirlAng) * it.rad * 0.85 * fill;
        const py = it.side * (0.145 + Math.sin(swirlAng) * it.rad * 0.65 * fill);
        dummy.position.set(px, py, it.zOff);
        dummy.scale.setScalar(it.baseR * (0.55 + 0.75 * fill));

        const coolFrac = clamp01(it.chamberIdx / 4.2);
        const baseC = it.colorIdx === 0 ? cHot : (it.colorIdx === 1 ? cMid : cCool);
        tmpCol.copy(baseC).lerp(cCool, coolFrac * 0.45);
        mesh.setColorAt(i, tmpCol);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  return { mesh, update };
}

export function createEpisode(engine) {
  const scene = engine.scene;

  // 1. Inherit studio lighting & ink calibration, then swap in 3 contextual Starlight-style environments
  const studio = createWorkshopStudio(engine, { watermark: '', wallZ: -3.2 });
  studio.group.visible = false;

  const workbenchEnv = createWorkbenchEnv();
  scene.add(workbenchEnv.root);

  const garageEnv = createGarageBayEnv();
  scene.add(garageEnv.root);

  const streetEnv = createStreetConstructionEnv();
  scene.add(streetEnv.root);

  const bgWorkbench = new THREE.Color('#CBE0C9');
  const bgGarage = new THREE.Color('#D6E2D3');
  const bgStreet = new THREE.Color('#BFE2F7');

  function setEnv(name) {
    workbenchEnv.root.visible = name === 'workbench';
    workbenchEnv.draftingMat.visible = false;
    garageEnv.root.visible = name === 'garage';
    streetEnv.root.visible = name === 'street';
    scene.background = name === 'garage' ? bgGarage : (name === 'street' ? bgStreet : bgWorkbench);
  }
  const mats = createSuppressorMaterials();

  // 2. Hero Suppressor (Solid + True +45-deg Hatched CAD Cutaway with 5 K-Baffles)
  const sup = createSuppressorHero(mats);
  scene.add(sup.root);

  const supShadow = createDynamicShadow({ radiusX: 0.92, radiusZ: 0.30 });
  scene.add(supShadow.mesh);

  // Drop & jackhammer impact dust
  const dropDust = createImpactDust({ count: 14, maxRadius: 0.048, spread: 0.48, seed: 31 });
  scene.add(dropDust.group);

  // 3. Beat 2 VFX: Whisper Waves + Real GLSL Volumetric Muzzle Blast + Shockwave Ring
  const whisperWaves = createSoundWaveArcs({ color: '#4DA6FF', count: 3 });
  scene.add(whisperWaves.group);

  const muzzleSmoke = createRealSmoke({
    preset: 'explosion',
    count: 72,
    lifetime: 1.6,
    spawnRadius: 0.08,
    burstSpeed: 2.1,
    drag: 2.6,
    riseSpeed: 0.48,
    spread: 0.24,
    turbulence: 0.28,
    sizeStart: 0.26,
    sizeEnd: 0.92,
    opacity: 0.92,
    density: 1.08,
    hotCore: 1.0,
    floorY: 0.04,
    scale: 0.52,
    seed: 701
  });
  scene.add(muzzleSmoke);

  const muzzleFire = createRealFire({
    preset: 'campfire',
    flameCount: 28,
    emberCount: 64,
    radius: 0.18,
    height: 0.62,
    baseScale: [0.34, 0.58],
    riseSpeed: 2.2,
    scrollSpeed: 4.0,
    turbulence: 0.46,
    celMix: 0.22,
    emberHeight: 1.8,
    emberSpread: 1.15,
    emberSize: 9.5,
    lightIntensity: 2.8,
    scale: 0.56,
    seed: 702
  });
  scene.add(muzzleFire);

  const shockRingMat = new THREE.MeshBasicMaterial({
    color: '#FFAE33',
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.76, 1.0, 48), shockRingMat);
  shockRing.rotation.y = Math.PI / 2;
  shockRing.userData.noInk = true;
  scene.add(shockRing);

  // 4. Beat 4: Copper 9mm Bullet + Expanding Baffle Gas + Swirl Flow Arrows + Slow Exit Smoke
  const bullet = createCartridge9mm(mats);
  bullet.solidCasing.visible = false;
  bullet.cutCasing.visible = false;
  bullet.primerGroup.visible = false;
  bullet.aura.group.visible = false;
  bullet.root.rotation.set(0, 0, -Math.PI / 2);
  bullet.root.scale.setScalar(0.28);
  sup.root.add(bullet.root);

  const baffleGas = createBaffleGasSim(sup.bafflePositions, 404);
  sup.root.add(baffleGas.mesh);

  const swirlArrows = [];
  for (let i = 0; i < sup.bafflePositions.length; i++) {
    const bx = sup.bafflePositions[i] - 0.11;
    for (const sign of [1, -1]) {
      const sw = createGasSwirlArc(i < 2 ? '#FF6B2B' : '#F4C444');
      sw.position.set(bx, sign * 0.155, 0.04);
      if (sign < 0) sw.scale.y = -1;
      sup.root.add(sw);
      swirlArrows.push({ mesh: sw, chamberIdx: i, sign });
    }
  }

  const exitMist = createRealSmoke({
    preset: 'steam',
    count: 42,
    lifetime: 1.5,
    spawnRadius: 0.06,
    riseSpeed: 0.25,
    spread: 0.18,
    turbulence: 0.18,
    wind: [0.85, 0.12, 0],
    sizeStart: 0.14,
    sizeEnd: 0.56,
    opacity: 0.62,
    density: 0.85,
    scale: 0.48,
    seed: 703
  });
  scene.add(exitMist);

  // 5. Beat 5: Car Muffler CAD Cutaway Analogy
  const muffler = createCarMufflerCAD(mats);
  scene.add(muffler);

  const mufflerShadow = createDynamicShadow({ radiusX: 0.72, radiusZ: 0.26 });
  scene.add(mufflerShadow.mesh);

  // 6. Beat 6: @nihanvp Decibel Gauge + Pneumatic Jackhammer + Loud Red Soundwaves
  const dbGauge = createDecibelGauge({ brand: '@nihanvp', mats });
  scene.add(dbGauge.group);

  const jackhammer = createJackhammerCAD(mats);
  scene.add(jackhammer.root);

  const jackShadow = createDynamicShadow({ radiusX: 0.42, radiusZ: 0.22 });
  scene.add(jackShadow.mesh);

  const loudWavesL = createSoundWaveArcs({ color: '#FF4B2B', count: 3 });
  loudWavesL.group.rotation.y = Math.PI;
  scene.add(loudWavesL.group);

  const loudWavesR = createSoundWaveArcs({ color: '#FF4B2B', count: 3 });
  scene.add(loudWavesR.group);

  function hideAll() {
    sup.root.visible = false;
    sup.root.scale.setScalar(0.78);
    sup.aura.setReveal(0);
    supShadow.mesh.visible = false;
    dropDust.group.visible = false;
    whisperWaves.group.visible = false;
    muzzleSmoke.visible = false;
    muzzleFire.visible = false;
    muzzleFire.setIntensity(0);
    muzzleFire.scale.setScalar(0.56); // creation scale — blast beats animate it, rewind beat doesn't
    shockRing.visible = false;
    bullet.root.visible = false;
    baffleGas.mesh.visible = false;
    swirlArrows.forEach((s) => (s.mesh.visible = false));
    exitMist.visible = false;
    muffler.visible = false;
    mufflerShadow.mesh.visible = false;
    dbGauge.group.visible = false;
    jackhammer.root.visible = false;
    jackShadow.mesh.visible = false;
    loudWavesL.group.visible = false;
    loudWavesR.group.visible = false;
  }

  function setCam(px, py, pz, tx, ty, tz, fov = 34) {
    engine.camera.fov = fov;
    engine.camera.updateProjectionMatrix();
    engine.camera.position.set(px, py, pz);
    engine.camera.lookAt(tx, ty, tz);
  }

  // =========================================================================
  // MAIN DETERMINISTIC UPDATE (Synced to 15.20s 48kHz VO)
  // =========================================================================
  function update(t) {
    hideAll();

    // -----------------------------------------------------------------------
    // BEAT 1 (0.00 - 2.05s): Hook & Drop — "This is not a silencer."
    // -----------------------------------------------------------------------
    if (t < 2.05) {
      setEnv('workbench');
      sup.root.visible = true;
      sup.setCutaway(false);
      sup.root.scale.setScalar(0.76);
      const restY = 0.295 * 0.76;

      let y = restY;
      let rotZ = 0;
      if (t < 0.28) {
        const u = t / 0.28;
        y = lerp(2.25, restY, u * u);
        rotZ = (1 - u) * 0.16;
      } else if (t < 0.54) {
        const u = (t - 0.28) / 0.26;
        y = restY + Math.sin(u * Math.PI) * 0.36;
        rotZ = Math.sin(u * Math.PI) * -0.06;
      } else if (t < 0.72) {
        const u = (t - 0.54) / 0.18;
        y = restY + Math.sin(u * Math.PI) * 0.10;
      }

      sup.root.position.set(0.0, y, 0.0);
      sup.root.rotation.set(0.0, 0.14, rotZ);

      supShadow.mesh.visible = true;
      supShadow.syncTo(0.0, y - restY, 0.0);

      if (t >= 0.28 && t < 0.85) {
        dropDust.group.visible = true;
        dropDust.update(t - 0.28, [[-0.65, 0.0, 0.04], [0.65, 0.0, 0.04]]);
      }

      const zoom = smoothstep(0.30, 1.55, t);
      setCam(lerp(0.62, 0.38, zoom), lerp(2.45, 2.08, zoom), lerp(6.95, 6.35, zoom), 0.0, 0.42, -0.12, 34);
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 2 (2.05 - 4.78s): Movie Whisper Myth -> Real Muzzle Blast -> << Rewind
    // -----------------------------------------------------------------------
    if (t < 4.78) {
      setEnv('workbench');
      const local = t - 2.05;
      sup.root.visible = true;
      sup.setCutaway(false);
      sup.root.scale.setScalar(0.60);
      sup.root.position.set(-0.24, 0.68, 0.0);
      sup.root.rotation.set(0, 0.06, 0);

      supShadow.mesh.visible = true;
      supShadow.syncTo(-0.24, 0.45, 0.0);

      const muzzleX = -0.24 + 1.15 * 0.60; // ~ +0.45
      const muzzleY = 0.68;

      if (local < 1.15) {
        // 2.05 - 3.20s: Tiny cartoon blue "whisper" wave puffs gently out
        whisperWaves.group.visible = true;
        whisperWaves.group.position.set(muzzleX + 0.08, muzzleY, 0.0);
        whisperWaves.group.scale.setScalar(0.62);
        whisperWaves.update(local, 2.2);
        setCam(0.28, 1.92, 6.85, 0.0, 0.62, -0.10, 34);
      } else if (local < 2.05) {
        // 3.20 - 4.10s: REAL volumetric muzzle blast + fireball + shockwave ring!
        const blastAge = local - 1.15; // 0 -> 0.90s
        muzzleSmoke.visible = true;
        muzzleSmoke.position.set(muzzleX + 0.14, muzzleY, 0.0);
        muzzleSmoke.play(blastAge, 0.0);

        const fireEnv = smoothstep(0.0, 0.05, blastAge) * (1 - smoothstep(0.18, 0.58, blastAge));
        if (fireEnv > 0.01) {
          muzzleFire.visible = true;
          muzzleFire.position.set(muzzleX + 0.12, muzzleY - 0.16, 0.02);
          muzzleFire.setIntensity(fireEnv * 1.3);
          muzzleFire.scale.setScalar(lerp(0.38, 0.68, smoothstep(0.0, 0.18, blastAge)));
          muzzleFire.update(t);
        }

        const ringP = smoothstep(0.0, 0.48, blastAge);
        if (ringP < 0.99) {
          shockRing.visible = true;
          shockRing.position.set(muzzleX + 0.12 + ringP * 0.45, muzzleY, 0.0);
          shockRing.scale.setScalar(lerp(0.15, 0.85, Math.pow(ringP, 0.65)));
          shockRingMat.opacity = (1 - ringP) * 0.85;
        }

        const shakeEnv = Math.exp(-blastAge * 6.0);
        const shX = Math.sin(blastAge * 62.0) * 0.11 * shakeEnv;
        const shY = Math.cos(blastAge * 49.0) * 0.09 * shakeEnv;
        setCam(0.28 + shX, 1.92 + shY, 6.85, 0.0, 0.62, -0.10, 34);
      } else {
        // 4.10 - 4.78s: << Analytical reverse-time rewind sucks blast back into muzzle!
        const rw = smoothstep(2.05, 2.68, local);
        if (rw < 0.98) {
          const revAge = Math.max(0.0, (1 - rw) * 0.88);
          muzzleSmoke.visible = true;
          muzzleSmoke.position.set(muzzleX + 0.14, muzzleY, 0.0);
          muzzleSmoke.play(revAge, 0.0);

          const fireEnv = smoothstep(0.0, 0.05, revAge) * (1 - smoothstep(0.18, 0.58, revAge));
          if (fireEnv > 0.01) {
            muzzleFire.visible = true;
            muzzleFire.position.set(muzzleX + 0.12, muzzleY - 0.16, 0.02);
            muzzleFire.setIntensity(fireEnv * 1.15);
            muzzleFire.scale.setScalar(lerp(0.38, 0.68, smoothstep(0.0, 0.18, revAge))); // same envelope as the blast beat
            muzzleFire.update(t);
          }
        }
        setCam(0.28, 1.92, 6.85, 0.0, 0.62, -0.10, 34);
      }
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 3 (4.78 - 6.50s): Reveal — "It's actually a suppressor." + Golden Aura
    // -----------------------------------------------------------------------
    if (t < 6.50) {
      setEnv('workbench');
      const local = t - 4.78;
      sup.root.visible = true;
      sup.setCutaway(false);
      sup.root.scale.setScalar(0.72);

      const centerIn = smoothstep(0.0, 0.45, local);
      sup.root.position.set(lerp(-0.24, 0.0, centerIn), 0.78, 0.0);
      sup.root.rotation.set(0.0, lerp(0.06, -0.14, smoothstep(0.0, 1.65, local)), 0.0);

      // 2-layer external golden silhouette aura sweeps smoothly across suppressor!
      sup.aura.setReveal(smoothstep(0.22, 0.95, local));

      supShadow.mesh.visible = true;
      supShadow.syncTo(0.0, 0.55, 0.0);

      setCam(lerp(0.25, -0.42, smoothstep(0.0, 1.65, local)), 1.98, 6.65, 0.0, 0.68, -0.10, 34);
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 4 (6.50 - 10.02s): +45-deg Hatched CAD Cutaway + 5 K-Baffles Trapping Gas!
    // -----------------------------------------------------------------------
    if (t < 10.02) {
      setEnv('workbench');
      const local = t - 6.50;
      sup.root.visible = true;
      sup.setCutaway(true);
      sup.root.scale.setScalar(0.68);
      sup.root.position.set(0.0, 0.78, 0.0);
      sup.root.rotation.set(0, 0, 0);

      supShadow.mesh.visible = true;
      supShadow.syncTo(0.0, 0.52, 0.0);

      // Copper 9mm bullet zips smoothly through central bore (x = -1.25 -> +1.55)
      const travel = smoothstep(0.42, 2.75, local);
      const bLocalX = lerp(-1.25, 1.55, travel);
      bullet.root.visible = local >= 0.35 && bLocalX < 1.52;
      bullet.root.position.set(bLocalX, 0.0, 0.02);

      // Expanding hot gas spheres swirl and get trapped in each of the 5 K-baffle chambers!
      baffleGas.mesh.visible = local >= 0.45;
      baffleGas.update(bLocalX, t);

      // Swirling 3D flow arrows pop into each chamber as gas enters!
      for (const sw of swirlArrows) {
        const chX = sup.bafflePositions[sw.chamberIdx] - 0.14;
        const active = bLocalX > chX;
        sw.mesh.visible = active;
        if (active) {
          const p = smoothstep(0.0, 0.32, bLocalX - chX);
          sw.mesh.scale.set(p * 0.92, sw.sign * p * 0.92, 1);
          sw.mesh.rotation.z = sw.sign * local * 2.4;
        }
      }

      // Gentle cooled mist drifts out of muzzle once bullet exits
      if (local >= 2.25) {
        exitMist.visible = true;
        exitMist.position.set(1.14 * 0.68, 0.78, 0.0);
        exitMist.update(local - 2.25);
      }

      // Subtle cinematic push-in on the K-baffles
      const push = smoothstep(0.0, 2.8, local);
      setCam(0.0, 1.68, lerp(7.05, 6.68, push), 0.0, 0.72, -0.05, 34);
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 5 (10.02 - 11.72s): Analogy — "slowing it down like a car muffler."
    // -----------------------------------------------------------------------
    if (t < 11.72) {
      setEnv('garage');
      const local = t - 10.02;
      const split = smoothstep(0.0, 0.42, local);

      // Cutaway suppressor rises smoothly to upper-center
      sup.root.visible = true;
      sup.setCutaway(true);
      sup.root.scale.setScalar(lerp(0.68, 0.62, split));
      sup.root.position.set(0.0, lerp(0.78, 1.24, split), 0.0);
      sup.root.rotation.set(0, 0, 0);

      baffleGas.mesh.visible = true;
      baffleGas.update(1.4, t);

      // Car Muffler CAD Cutaway pops cleanly below suppressor!
      const mPop = easeOutBack(smoothstep(0.12, 0.55, local));
      muffler.visible = true;
      muffler.position.set(0.0, 0.44, 0.02);
      muffler.scale.setScalar(Math.max(0.01, mPop * 0.88));

      mufflerShadow.mesh.visible = true;
      mufflerShadow.syncTo(0.0, 0.16, 0.02);

      setCam(0.22, 1.68, 6.65, 0.0, 0.78, -0.05, 34);
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 6 (11.72 - 15.20s): -30 dB Drop -> 130 dB Jackhammer Finale!
    // -----------------------------------------------------------------------
    {
      const local = t - 11.72;
      if (local < 1.48) {
        setEnv('workbench');
        // 11.72 - 13.20s: "It cuts noise by thirty decibels,"
        // Cutaway suppressor below + @nihanvp Decibel Gauge above swinging 160 dB -> 130 dB!
        sup.root.visible = true;
        sup.setCutaway(true);
        sup.root.scale.setScalar(0.62);
        sup.root.position.set(0.0, 0.36, 0.0);
        sup.root.rotation.set(0, 0, 0);

        supShadow.mesh.visible = true;
        supShadow.syncTo(0.0, 0.18, 0.0);

        const dropP = smoothstep(0.18, 1.15, local);
        const curDb = lerp(160, 130, dropP);
        dbGauge.group.visible = true;
        dbGauge.group.position.set(0.0, 0.88, 0.05);
        dbGauge.group.scale.setScalar(0.76 * easeOutBack(smoothstep(0.0, 0.35, local)));
        dbGauge.setDb(curDb);

        setCam(0.18, 1.72, 6.80, 0.0, 0.78, -0.08, 34);
      } else {
        setEnv('street');
        // 13.20 - 15.20s: "still as loud as a jackhammer."
        const jLocal = local - 1.48;
        const jIn = easeOutBack(smoothstep(0.0, 0.32, jLocal));

        jackhammer.root.visible = true;
        jackhammer.root.position.set(-0.36, 0.0, 0.0);
        jackhammer.root.scale.setScalar(Math.max(0.01, jIn * 0.96));
        jackhammer.setVibrate(t, 1.0);

        jackShadow.mesh.visible = true;
        jackShadow.syncTo(-0.36, 0.0, 0.0);

        // Continuous rhythmic impact dust puffs at chisel point!
        dropDust.group.visible = true;
        dropDust.update((jLocal * 2.2) % 0.42, [[-0.36, 0.0, 0.04]]);

        // Loud red acoustic shockwaves pulsing off the jackhammer!
        loudWavesL.group.visible = true;
        loudWavesL.group.position.set(-0.44, 0.32, 0.06);
        loudWavesL.group.scale.setScalar(0.76);
        loudWavesL.update(jLocal, 3.4);

        loudWavesR.group.visible = true;
        loudWavesR.group.position.set(-0.26, 0.32, 0.06);
        loudWavesR.group.scale.setScalar(0.76);
        loudWavesR.update(jLocal, 3.4);

        // @nihanvp Decibel Gauge stays pinned in the RED zone at 130 dB!
        dbGauge.group.visible = true;
        dbGauge.group.position.set(0.46, 0.86, 0.05);
        dbGauge.group.scale.setScalar(0.76);
        dbGauge.setDb(130 + Math.sin(t * 36) * 2.2);

        // Subtle pneumatic camera vibration
        const vibY = Math.sin(t * 52.0) * 0.018;
        setCam(0.24, 1.62 + vibY, 6.68, 0.02, 0.74, -0.08, 34);
      }
    }
  }

  // =========================================================================
  // KINETIC OVERLAYS & WORD-SYNCED SUBTITLES (9:16 Safe Margins)
  // =========================================================================
  function getOverlay(t) {
    // Beat 1 (0.00 - 2.05s)
    if (t < 2.05) {
      return {
        rich: true,
        kineticTitle: t >= 0.32 ? { text: 'SILENCER', color: '#FFD43B', t, startTime: 0.32, yPct: 16, sizePx: 118 } : null,
        badges: t >= 0.75 ? [{ type: 'x', xPct: 50, yPct: 16, sizePx: 250, scale: easeOutBack(smoothstep(0.75, 1.0, t)) }] : [],
        subtitle: 'This is NOT a silencer',
        subtitleYPct: 77
      };
    }

    // Beat 2a (2.05 - 4.10s)
    if (t < 4.10) {
      const local = t - 2.05;
      return {
        rich: true,
        kineticTitle: local < 1.15
          ? { text: 'WHISPER?', color: '#4DA6FF', t, startTime: 2.20, yPct: 16, sizePx: 112 }
          : null,
        badges: local >= 1.25
          ? [{ type: 'x', xPct: 58, yPct: 47, sizePx: 260, scale: easeOutBack(smoothstep(1.25, 1.50, local)) }]
          : [],
        subtitle: local < 1.20 ? 'movies make it sound like a whisper' : 'not even close!',
        subtitleYPct: 77
      };
    }

    // Beat 2b (4.10 - 4.78s): Rewind
    if (t < 4.78) {
      return {
        rich: true,
        rewind: { active: true, yPct: 18 },
        subtitle: 'rewind that!',
        subtitleYPct: 77
      };
    }

    // Beat 3 (4.78 - 6.50s)
    if (t < 6.50) {
      return {
        rich: true,
        kineticTitle: { text: 'SUPPRESSOR', color: '#FFD43B', t, startTime: 4.95, yPct: 16, sizePx: 102 },
        subtitle: "it's actually a suppressor",
        subtitleYPct: 77
      };
    }

    // Beat 4 (6.50 - 10.02s)
    if (t < 10.02) {
      return {
        rich: true,
        kineticTitle: { text: 'BAFFLES', color: '#FFD43B', t, startTime: 6.75, yPct: 16, sizePx: 122 },
        subtitle: t < 8.30 ? 'steel cones called baffles' : 'trap and slow expanding gas',
        subtitleYPct: 77
      };
    }

    // Beat 5 (10.02 - 11.72s)
    if (t < 11.72) {
      return {
        rich: true,
        kineticTitle: { text: 'CAR MUFFLER', color: '#4DA6FF', t, startTime: 10.18, yPct: 15, sizePx: 96 },
        subtitle: 'slowing it down like a car muffler',
        subtitleYPct: 77
      };
    }

    // Beat 6a (11.72 - 13.20s)
    if (t < 13.20) {
      const dropP = smoothstep(0.18, 1.15, t - 11.72);
      const dbVal = Math.round(lerp(160, 130, dropP));
      return {
        rich: true,
        kineticTitle: { text: '-30 dB', color: '#FFD43B', t, startTime: 11.85, yPct: 13, sizePx: 118 },
        counter: { value: `${dbVal} dB`, color: '#FF4B2B', yPct: 22, sizePx: 78 },
        subtitle: 'cuts noise by 30 decibels',
        subtitleYPct: 77
      };
    }

    // Beat 6b (13.20 - 15.20s)
    return {
      rich: true,
      kineticTitle: { text: 'JACKHAMMER', color: '#FF4B2B', t, startTime: 13.30, yPct: 14, sizePx: 96 },
      counter: { value: '130 dB', color: '#FFD43B', yPct: 24, sizePx: 88 },
      subtitle: 'still as loud as a jackhammer',
      subtitleYPct: 77
    };
  }

  // 12-Panel Deep Audit QA Keyframes covering EVERY beat & mid-beat transition at native 1080x1920
  const qaShots = [
    { name: 'B01_DropImpact', frame: Math.round(0.35 * 30) },
    { name: 'B01_SilencerX', frame: Math.round(1.35 * 30) },
    { name: 'B02_WhisperMyth', frame: Math.round(2.75 * 30) },
    { name: 'B02_MuzzleBlast', frame: Math.round(3.55 * 30) },
    { name: 'B02_Rewind', frame: Math.round(4.35 * 30) },
    { name: 'B03_SuppressorAura', frame: Math.round(5.85 * 30) },
    { name: 'B04_BafflesCutaway', frame: Math.round(7.45 * 30) },
    { name: 'B04_GasTrapped', frame: Math.round(8.95 * 30) },
    { name: 'B05_CarMuffler', frame: Math.round(11.10 * 30) },
    { name: 'B06_Minus30dB', frame: Math.round(12.65 * 30) },
    { name: 'B06_Jackhammer', frame: Math.round(14.05 * 30) },
    { name: 'B06_FinaleHold', frame: Math.round(14.95 * 30) }
  ];

  return {
    update,
    getOverlay,
    qaShots,
    qaCameras: [],
    readyPromise: Promise.resolve()
  };
}

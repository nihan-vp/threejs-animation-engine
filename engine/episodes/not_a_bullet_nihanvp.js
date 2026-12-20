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
  createCutawayChamberAssembly,
  createPressureGauge,
  createForceArrow3D,
  createFootball,
  createDottedHelixTrail,
  createBlinkingEyes,
  createStopwatch,
  createPoppingBottle
} from '../world/Gate3Props.js';
import { createCutawayPistol } from '../world/PistolCutaway.js';
import { createImpactDust, createComicSpark3D } from '../core/ImpactDustFX.js';
import {
  createGunpowderSim,
  createPrimerSparkCone
} from '../core/GranularFX.js';
import { createRealSmoke } from '../core/VolumetricFX.js';
import { createRealFire } from '../core/FireFX.js';

export const episodeMeta = {
  id: 'not_a_bullet_nihanvp',
  title: 'This Is NOT Called a Bullet (@nihanvp)',
  fps: 30,
  durationSec: 77.6,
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

export function createEpisode(engine) {
  const scene = engine.scene;

  // 1. Reusable @nihanvp Workshop Studio (warm honey-cream tiles + pegboard wall)
  const studio = createWorkshopStudio(engine, {
    watermarkText: '@nihanvp',
    floorY: 0,
    wallZ: -3.2
  });

  const mats = createBallisticsMaterials();

  // 2. Hero 9mm Cartridge (used across Beats 1–6 & 12)
  const heroCart = createCartridge9mm(mats);
  scene.add(heroCart.root);
  const heroShadow = createDynamicShadow({ radiusX: 0.72, radiusZ: 0.36 });
  scene.add(heroShadow.mesh);

  // Drop/bounce impact dust for Beats 1, 3, and 11
  const dropDust = createImpactDust({ puffCount: 14, radius: 0.19, spread: 0.62 });
  scene.add(dropDust.group);

  // 3. Measurement Tools (Beats 2 & 3)
  const caliper = createDigitalCaliper({ brand: '@nihanvp', mats });
  scene.add(caliper.group);

  const endScale = createEndStopScale({ mats });
  scene.add(endScale.group);

  // 4. Gunpowder, Deflagration Flame, Matchstick, Cartoon Fuse, Primer Spark (Beats 4–7)
  const powderPour = createGunpowderSim({ count: 95, seed: 101 });
  scene.add(powderPour.mesh);

  const floorTrail = createGunpowderSim({ count: 140, seed: 202 });
  scene.add(floorTrail.mesh);

  // Real Volumetric Explosion + Fireball Core + Shockwave Ring (Beat 5a)
  const explosionSmoke = createRealSmoke({
    preset: 'explosion',
    count: 92,
    lifetime: 2.2,
    spawnRadius: 0.10,
    burstSpeed: 2.35,
    drag: 2.55,
    riseSpeed: 0.66,
    spread: 0.26,
    turbulence: 0.30,
    sizeStart: 0.34,
    sizeEnd: 1.16,
    opacity: 0.94,
    density: 1.15,
    hotCore: 1.0,
    floorY: 0.04,
    scale: 0.66,
    seed: 505
  });
  explosionSmoke.position.set(0, 0.08, 0);
  scene.add(explosionSmoke);

  const explosionFire = createRealFire({
    preset: 'campfire',
    flameCount: 30,
    emberCount: 84,
    radius: 0.24,
    height: 0.72,
    baseScale: [0.38, 0.66],
    riseSpeed: 2.1,
    scrollSpeed: 3.8,
    turbulence: 0.48,
    celMix: 0.20,
    emberHeight: 2.2,
    emberSpread: 1.45,
    emberSize: 10.5,
    lightIntensity: 3.2,
    scale: 0.68,
    seed: 506
  });
  explosionFire.position.set(0, 0.04, 0.02);
  scene.add(explosionFire);

  const shockRingMat = new THREE.MeshBasicMaterial({
    color: '#FFAE33',
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const explosionRing = new THREE.Mesh(new THREE.RingGeometry(0.78, 1.0, 48), shockRingMat);
  explosionRing.rotation.x = -Math.PI / 2;
  explosionRing.position.set(0, 0.025, 0);
  explosionRing.userData.noInk = true;
  scene.add(explosionRing);

  // Real Volumetric Racing Deflagration Flame + Smoke Plume (Beat 5b)
  const deflagFire = createRealFire({
    preset: 'panFire',
    flameCount: 30,
    emberCount: 44,
    radius: 0.10,
    height: 0.52,
    baseScale: [0.24, 0.46],
    riseSpeed: 1.8,
    scrollSpeed: 3.4,
    turbulence: 0.44,
    celMix: 0.22,
    emberHeight: 1.35,
    emberSpread: 0.52,
    emberSize: 8.0,
    lightIntensity: 2.0,
    scale: 0.62,
    seed: 507
  });
  scene.add(deflagFire);

  const deflagSmoke = createRealSmoke({
    preset: 'campfire',
    count: 46,
    lifetime: 1.6,
    spawnRadius: 0.09,
    riseSpeed: 1.18,
    spread: 0.30,
    turbulence: 0.24,
    wind: [-0.42, 0, 0],
    sizeStart: 0.16,
    sizeEnd: 0.62,
    opacity: 0.56,
    density: 0.84,
    hotCore: 0.30,
    scale: 0.44,
    seed: 508
  });
  scene.add(deflagSmoke);

  const matchstick = createLitMatchstick();
  scene.add(matchstick.group);

  const cartoonFuse = createCartoonFuse();
  scene.add(cartoonFuse.group);

  const primerSpark = createPrimerSparkCone();
  scene.add(primerSpark);

  // 5. Cutaway Steel Chamber + @nihanvp Pressure Gauge + Force Arrows (Beats 6–10)
  const chamberGroup = new THREE.Group();
  const chamber = createCutawayChamberAssembly({ mats, barrelLen: 3.45 });
  chamberGroup.add(chamber.root);

  const chamberCart = createCartridge9mm(mats);
  chamberCart.setCutaway(true);
  chamberCart.root.rotation.set(0, 0, -Math.PI / 2);
  chamberCart.root.position.set(0.02, 0, 0);
  chamberGroup.add(chamberCart.root);

  const chamberGas = createGunpowderSim({ count: 78, seed: 303 });
  chamberGas.mesh.rotation.set(0, 0, -Math.PI / 2);
  chamberGas.mesh.position.set(0.02, 0, 0);
  chamberGroup.add(chamberGas.mesh);

  chamberGroup.position.set(-0.95, 1.38, 0);
  scene.add(chamberGroup);

  const gauge = createPressureGauge({ brand: '@nihanvp', mats });
  gauge.group.position.set(0.75, 2.75, 0.05);
  gauge.group.scale.setScalar(0.86);
  scene.add(gauge.group);

  // Force / Obturation 3D arrows
  const arrowPushRight = createForceArrow3D({ color: '#FFD43B', length: 0.78 });
  scene.add(arrowPushRight);

  const obtUpArrows = [];
  const obtDownArrows = [];
  for (let i = 0; i < 3; i++) {
    const au = createForceArrow3D({ color: '#E63935', length: 0.40 });
    au.rotation.z = Math.PI / 2;
    scene.add(au);
    obtUpArrows.push(au);

    const ad = createForceArrow3D({ color: '#FFD43B', length: 0.40 });
    ad.rotation.z = -Math.PI / 2;
    scene.add(ad);
    obtDownArrows.push(ad);
  }

  // 6. Smooth Bore Wobble + Football + Helical Rifling + Eyes + Stopwatch + Bottle (Beats 8–10)
  const flyingBullet = createCartridge9mm(mats);
  flyingBullet.solidCasing.visible = false;
  flyingBullet.cutCasing.visible = false;
  flyingBullet.primerGroup.visible = false;
  flyingBullet.aura.group.visible = false;
  flyingBullet.root.rotation.set(0, 0, -Math.PI / 2);
  scene.add(flyingBullet.root);

  const wobbleTrail = createDottedHelixTrail({ color: '#E63935', amp: 0.16, turns: 2.2, length: 2.4 });
  scene.add(wobbleTrail);

  const helixTrail = createDottedHelixTrail({ color: '#FFD43B', amp: 0.24, turns: 3.5, length: 2.7 });
  scene.add(helixTrail);

  const football = createFootball();
  scene.add(football);

  const eyes = createBlinkingEyes();
  scene.add(eyes.group);

  const stopwatch = createStopwatch();
  scene.add(stopwatch.group);

  const bottle = createPoppingBottle();
  scene.add(bottle.group);

  // 7. Full Cutaway 9mm Pistol (Beats 11–12)
  const pistol = createCutawayPistol({ mats });
  pistol.root.position.set(-0.35, 0.0, 0.0);
  scene.add(pistol.root);

  const pistolShadow = createDynamicShadow({ radiusX: 1.55, radiusZ: 0.42 });
  scene.add(pistolShadow.mesh);

  const casingShadow = createDynamicShadow({ radiusX: 0.34, radiusZ: 0.18 });
  scene.add(casingShadow.mesh);

  const pistolDust = createImpactDust({ puffCount: 12, radius: 0.16, spread: 0.50 });
  scene.add(pistolDust.group);

  const lockSpark = createComicSpark3D({ color: '#FFE047', outerR: 0.32, innerR: 0.12 });
  scene.add(lockSpark.mesh);

  const arrowSlideBack = createForceArrow3D({ color: '#E63935', length: 0.72 });
  arrowSlideBack.rotation.z = Math.PI;
  scene.add(arrowSlideBack);

  const arrowBarrelDown = createForceArrow3D({ color: '#E63935', length: 0.50 });
  arrowBarrelDown.rotation.z = -Math.PI / 2;
  scene.add(arrowBarrelDown);

  const arrowRecoilFwd = createForceArrow3D({ color: '#FF8C1A', length: 0.76 });
  scene.add(arrowRecoilFwd);

  function hideAll() {
    heroCart.root.visible = false;
    heroCart.root.scale.setScalar(1); // finale beat shrinks it — earlier beats assume full size
    heroCart.aura.setReveal(0);
    heroShadow.mesh.visible = false;
    dropDust.group.visible = false;
    caliper.group.visible = false;
    endScale.group.visible = false;
    powderPour.mesh.visible = false;
    powderPour.mesh.rotation.set(0, 0, 0); // primer beat tilts it — B04 pour assumes flat
    powderPour.mesh.position.set(0, 0, 0);
    floorTrail.mesh.visible = false;
    explosionSmoke.visible = false;
    explosionFire.visible = false;
    explosionFire.setIntensity(0);
    explosionRing.visible = false;
    deflagFire.visible = false;
    deflagFire.setIntensity(0);
    deflagSmoke.visible = false;
    matchstick.group.visible = false;
    cartoonFuse.group.visible = false;
    primerSpark.visible = false;
    chamberGroup.visible = false;
    chamberGroup.position.set(-0.95, 1.38, 0); // base placement — later beats move it, earlier beats assume base
    chamber.setFiringPinStrike(0); // reset the pin — strikes must not persist across seeks
    chamberGas.mesh.visible = false;
    gauge.group.visible = false;
    arrowPushRight.visible = false;
    obtUpArrows.forEach((a) => (a.visible = false));
    obtDownArrows.forEach((a) => (a.visible = false));
    flyingBullet.root.visible = false;
    wobbleTrail.visible = false;
    helixTrail.visible = false;
    football.visible = false;
    eyes.group.visible = false;
    stopwatch.group.visible = false;
    bottle.group.visible = false;
    pistol.root.visible = false;
    pistolShadow.mesh.visible = false;
    casingShadow.mesh.visible = false;
    pistolDust.group.visible = false;
    lockSpark.mesh.visible = false;
    arrowSlideBack.visible = false;
    arrowBarrelDown.visible = false;
    arrowRecoilFwd.visible = false;
  }

  function setCam(px, py, pz, tx, ty, tz) {
    engine.camera.position.set(px, py, pz);
    engine.camera.lookAt(tx, ty, tz);
  }

  // =========================================================================
  // MAIN FRAME UPDATE (Continuous 12-Beat Animation synced to 77.13s VO)
  // =========================================================================
  function update(t) {
    hideAll();

    // -----------------------------------------------------------------------
    // BEAT 1 (0.00 - 1.85s): Hook & Drop — "This is not a bullet."
    // -----------------------------------------------------------------------
    if (t < 1.85) {
      heroCart.root.visible = true;
      heroCart.setCutaway(false);
      heroCart.bulletGroup.position.set(0, 0, 0);
      heroCart.root.rotation.set(0, 0, -Math.PI / 2);

      // Gravity drop + crisp 2-bounce settle on floor y = 0.27
      let y = 0.27;
      let rotX = 0;
      if (t < 0.30) {
        const u = t / 0.30;
        y = lerp(2.55, 0.27, u * u);
        rotX = (1 - u) * 0.45;
      } else if (t < 0.56) {
        const u = (t - 0.30) / 0.26;
        y = 0.27 + Math.sin(u * Math.PI) * 0.44;
        rotX = Math.sin(u * Math.PI) * -0.14;
      } else if (t < 0.74) {
        const u = (t - 0.56) / 0.18;
        y = 0.27 + Math.sin(u * Math.PI) * 0.14;
      }
      heroCart.root.position.set(-0.76, y, 0);
      heroCart.root.rotation.x = rotX;

      heroShadow.mesh.visible = true;
      heroShadow.syncTo(0.0, y - 0.27, 0);

      if (t >= 0.30 && t < 0.95) {
        dropDust.group.visible = true;
        dropDust.update(t - 0.30, [[-0.55, 0.0, 0.05], [0.55, 0.0, 0.05]]);
      }

      const zoom = smoothstep(0.30, 1.40, t);
      setCam(lerp(0.15, 0.0, zoom), lerp(1.65, 1.32, zoom), lerp(4.65, 4.10, zoom), 0.0, 0.48, 0.0);
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 2 (1.85 - 5.55s): Bullet 9 mm + @nihanvp Digital Caliper
    // -----------------------------------------------------------------------
    if (t < 5.55) {
      const local = t - 1.85;
      heroCart.root.visible = true;
      heroCart.setCutaway(false);
      heroCart.root.rotation.set(0, 0, -Math.PI / 2);

      // Separate copper FMJ bullet cleanly to the right
      const sep = smoothstep(0.15, 0.95, local);
      heroCart.root.position.set(lerp(-0.76, -1.52, sep), 0.27, 0);
      heroCart.bulletGroup.position.set(0, lerp(0, 0.86, sep), 0);

      heroShadow.mesh.visible = true;
      heroShadow.syncTo(lerp(0.0, -0.35, sep), 0.0, 0);

      // Digital caliper (@nihanvp) glides in & clamps bullet cleanly (beam right of tip!)
      const calIn = smoothstep(0.65, 1.45, local);
      const clamp = smoothstep(1.25, 1.85, local);
      if (calIn > 0.01) {
        caliper.group.visible = true;
        // Copper bullet center sits at x = -1.52 + 1.02 + 0.86 = +0.36, tip ends near x = +0.98
        // Place caliper so steel beam is cleanly right of tip at x = 1.24 (zero clip!)
        caliper.group.position.set(lerp(2.4, 0.62, calIn), 0.044, 0.0);
        caliper.setJawGap(lerp(0.86, 0.428, clamp));
      }

      setCam(lerp(0.0, 0.72, calIn), 1.28, lerp(4.10, 4.80, calIn), lerp(0.0, 0.72, calIn), 0.48, 0.0);
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 3 (5.55 - 10.80s): Casing 19 mm (5.55-8.35s) -> Upright Cartridge Aura (8.35-10.80s)
    // -----------------------------------------------------------------------
    if (t < 8.35) {
      const local = t - 5.55;
      heroCart.root.visible = true;
      heroCart.setCutaway(false);
      heroCart.root.rotation.set(0, 0, -Math.PI / 2);
      heroCart.root.position.set(-1.18, 0.27, 0);
      heroCart.bulletGroup.position.set(0, 0.72, 0);

      heroShadow.mesh.visible = true;
      heroShadow.syncTo(-0.55, 0.0, 0);

      // Yellow metric scale with black end-stop clips drops flush onto top of brass casing
      const scIn = easeOutBack(smoothstep(0.15, 0.78, local));
      endScale.group.visible = true;
      // Casing spans x = -1.18 to -0.16 (length 1.02); center at x = -0.67, top at y = 0.54
      endScale.group.position.set(-0.67, lerp(1.65, 0.54, scIn), 0.0);

      setCam(-0.46, 1.24, 4.55, -0.46, 0.48, 0.0);
      return;
    }

    if (t < 10.80) {
      const local = t - 8.35;
      heroCart.root.visible = true;
      heroCart.setCutaway(false);

      // Re-seat bullet & flip upright onto base at y = 0
      const seat = smoothstep(0.0, 0.42, local);
      heroCart.bulletGroup.position.set(0, lerp(0.72, 0.0, seat), 0);

      const flip = smoothstep(0.28, 0.85, local);
      const hop = Math.sin(flip * Math.PI) * 0.48;
      heroCart.root.rotation.set(0, 0, lerp(-Math.PI / 2, 0, flip));
      heroCart.root.position.set(lerp(-1.18, 0.0, flip), lerp(0.27, 0.0, flip) + hop, 0);

      heroShadow.mesh.visible = true;
      heroShadow.syncTo(lerp(-0.55, 0.0, flip), hop, 0);

      if (local >= 0.84 && local < 1.45) {
        dropDust.group.visible = true;
        dropDust.update(local - 0.84, [[-0.22, 0.0, 0.04], [0.22, 0.0, 0.04]]);
      }

      // 2-layer golden silhouette glow aura rises smoothly bottom-to-top
      const auraRev = smoothstep(0.92, 1.75, local);
      heroCart.aura.setReveal(auraRev);

      setCam(0.0, lerp(1.16, 1.05, flip), lerp(3.55, 3.70, flip), 0.0, lerp(0.46, 0.82, flip), 0.0);
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 4 (10.80 - 14.80s): Cutaway & Gunpowder Pour
    // -----------------------------------------------------------------------
    if (t < 14.80) {
      const local = t - 10.80;
      heroCart.root.visible = true;
      heroCart.setCutaway(true);
      heroCart.root.rotation.set(0, 0, 0);
      heroCart.root.position.set(0, 0, 0);

      // Copper bullet lifts smoothly out of brass casing
      const lift = smoothstep(0.25, 1.15, local);
      heroCart.bulletGroup.position.set(0, lerp(0, 2.35, lift), 0);

      heroShadow.mesh.visible = true;
      heroShadow.syncTo(0, 0, 0);

      // Dark gunpowder pellets pour into hollow brass cavity
      const pourProg = smoothstep(0.95, 3.35, local);
      if (pourProg > 0.005) {
        powderPour.mesh.visible = true;
        powderPour.mesh.position.set(0, 0, 0);
        powderPour.updatePour(pourProg);
      }

      setCam(0.0, 0.92, lerp(3.70, 3.25, smoothstep(0, 0.8, local)), 0.0, 0.72, 0.0);
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 5 (14.80 - 22.15s): Gunpowder Trail -> Fake Explosion -> Rewind -> Matchstick Deflagration
    // -----------------------------------------------------------------------
    if (t < 22.15) {
      const local = t - 14.80;
      floorTrail.mesh.visible = true;

      if (local < 2.25) {
        // 14.80 - 17.05s: Powder trail + REAL volumetric FBM explosion at 15.85s (local = 1.05s)
        floorTrail.updateFloorTrail(-1.55, 1.55, -2.0, 0.0);
        let shX = 0;
        let shY = 0;
        if (local >= 1.05) {
          const expAge = local - 1.05; // 0.0 -> 1.20s
          explosionSmoke.visible = true;
          explosionSmoke.play(expAge, 0.0);

          // Incandescent fireball core blasts out then subsides into billowing smoke
          const fireEnv = smoothstep(0.0, 0.06, expAge) * (1 - smoothstep(0.20, 0.62, expAge));
          if (fireEnv > 0.01) {
            explosionFire.visible = true;
            explosionFire.setIntensity(fireEnv * 1.25);
            explosionFire.scale.setScalar(lerp(0.45, 0.85, smoothstep(0.0, 0.22, expAge)));
            explosionFire.update(t);
          }

          // Ground shockwave ring
          const ringP = smoothstep(0.0, 0.52, expAge);
          if (ringP < 0.99) {
            explosionRing.visible = true;
            explosionRing.scale.setScalar(lerp(0.18, 2.35, Math.pow(ringP, 0.65)));
            shockRingMat.opacity = (1 - ringP) * 0.85;
          }

          // Punchy deterministic camera impact shake
          const shakeEnv = Math.exp(-expAge * 5.2);
          shX = Math.sin(expAge * 58.0) * 0.14 * shakeEnv;
          shY = Math.cos(expAge * 47.0) * 0.11 * shakeEnv;
        }
        setCam(shX, 1.58 + shY, 4.95, 0.0, 0.58, 0.0);
      } else if (local < 3.15) {
        // 17.05 - 17.95s: << True reverse-time rewind sucks volumetric explosion back into powder!
        const rw = smoothstep(2.25, 2.95, local);
        floorTrail.updateFloorTrail(-1.55, 1.55, -2.0, 0.0);
        if (rw < 0.98) {
          const revAge = Math.max(0.0, (1.0 - rw) * 1.20);
          explosionSmoke.visible = true;
          explosionSmoke.play(revAge, 0.0);

          const fireEnv = smoothstep(0.0, 0.06, revAge) * (1 - smoothstep(0.20, 0.62, revAge));
          if (fireEnv > 0.01) {
            explosionFire.visible = true;
            explosionFire.setIntensity(fireEnv * 1.15);
            explosionFire.scale.setScalar(lerp(0.45, 0.85, smoothstep(0.0, 0.22, revAge)));
            explosionFire.update(t);
          }

          const ringP = smoothstep(0.0, 0.52, revAge);
          if (ringP < 0.99) {
            explosionRing.visible = true;
            explosionRing.scale.setScalar(lerp(0.18, 2.35, Math.pow(ringP, 0.65)));
            shockRingMat.opacity = (1 - ringP) * 0.85;
          }
        }
        setCam(0.0, 1.58, 4.95, 0.0, 0.58, 0.0);
      } else {
        // 17.95 - 22.15s: Lit matchstick sweeps in and ignites racing REAL volumetric deflagration flame!
        const defT = local - 3.15;
        const matchIn = smoothstep(0.0, 0.65, defT);
        const matchOut = smoothstep(1.15, 1.65, defT);
        const burnProg = smoothstep(0.60, 3.50, defT);
        const burnX = lerp(-1.55, 1.68, burnProg);

        floorTrail.updateFloorTrail(-1.55, 1.55, defT >= 0.60 ? burnX : -2.0, 0.0);

        if (matchOut < 0.99) {
          matchstick.group.visible = true;
          matchstick.group.position.set(
            lerp(-2.45, -1.55, matchIn) - matchOut * 1.4,
            lerp(1.45, 0.22, matchIn) + matchOut * 1.1,
            0.12
          );
          matchstick.group.rotation.z = lerp(-0.55, -0.35, matchIn);
          matchstick.update(t);
        }

        if (defT >= 0.58) {
          const fEnv = smoothstep(0.58, 0.78, defT) * (1 - smoothstep(3.40, 3.85, defT));
          const fxPos = Math.min(1.58, burnX);
          if (fEnv > 0.01) {
            deflagFire.visible = true;
            deflagFire.position.set(fxPos, 0.04, 0.04);
            deflagFire.scale.setScalar(Math.max(0.05, fEnv * 0.68));
            deflagFire.setIntensity(fEnv * 1.15);
            deflagFire.update(t);
          }
          deflagSmoke.visible = true;
          deflagSmoke.position.set(fxPos - 0.14, 0.34, 0.0);
          deflagSmoke.update(t);
        }

        setCam(lerp(-0.35, 0.45, burnProg), 1.42, 4.40, lerp(-0.35, 0.45, burnProg), 0.42, 0.0);
      }
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 6 (22.15 - 32.60s): Cartoon Fuse Gag (22.15-26.05s) -> Primer & Firing Pin Strike (26.05-32.60s)
    // -----------------------------------------------------------------------
    if (t < 26.05) {
      const local = t - 22.15;
      heroCart.root.visible = true;
      heroCart.setCutaway(true);
      heroCart.bulletGroup.position.set(0, 0, 0);
      heroCart.root.rotation.set(0, 0, -Math.PI / 2);
      heroCart.root.position.set(-0.52, 0.68, 0);

      powderPour.mesh.visible = true;
      powderPour.mesh.rotation.set(0, 0, -Math.PI / 2);
      powderPour.mesh.position.set(-0.52, 0.68, 0);
      powderPour.updatePour(1.0);

      // Cartoon white braided fuse pops into base & gets tossed!
      const fuseIn = smoothstep(1.35, 1.90, local);
      const fuseToss = smoothstep(2.85, 3.55, local);
      if (fuseIn > 0.01 && fuseToss < 0.99) {
        cartoonFuse.group.visible = true;
        cartoonFuse.group.position.set(
          lerp(-1.45, -0.54, easeOutBack(fuseIn)) - fuseToss * 2.2,
          0.68 + fuseToss * 1.6,
          0.02
        );
        cartoonFuse.group.rotation.z = fuseToss * 2.4;
        cartoonFuse.update(t);
      }

      setCam(-0.22, 1.08, 4.55, -0.22, 0.68, 0.0);
      return;
    }

    if (t < 32.60) {
      const local = t - 26.05;
      // Macro on cutaway steel breech + firing pin + 3-part primer + directional spark cone!
      chamberGroup.visible = true;
      chamber.setRifled(false);
      chamberCart.setCutaway(true);
      chamberCart.bulletGroup.position.set(0, 0, 0);
      chamberCart.root.scale.set(1, 1, 1);

      chamberGas.mesh.visible = true;
      chamberGas.updatePour(1.0);

      // Firing pin snaps forward at local = 2.65s (t = 28.70s)
      const strike = smoothstep(2.55, 2.75, local) * (1 - smoothstep(4.8, 5.4, local) * 0.35);
      chamber.setFiringPinStrike(strike);

      // Primer spark cone blasts straight through flash hole into powder cavity!
      if (local >= 2.72) {
        const spAge = (local - 2.72) % 0.85;
        const spScale = Math.sin(clamp01(spAge / 0.55) * Math.PI) * 1.15;
        primerSpark.visible = spScale > 0.05;
        primerSpark.position.set(chamberGroup.position.x + 0.24, chamberGroup.position.y, 0.06);
        primerSpark.scale.setScalar(Math.max(0.01, spScale));
      }

      const zoomIn = smoothstep(0.0, 0.85, local);
      setCam(
        lerp(-0.95, -0.68, zoomIn),
        1.42,
        lerp(3.15, 2.55, zoomIn),
        -0.68,
        1.38,
        0.0
      );
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 7 (32.60 - 40.05s): Chamber Ignition, Gas Expansion & 34,000 PSI Gauge
    // -----------------------------------------------------------------------
    if (t < 40.05) {
      const local = t - 32.60;
      chamberGroup.visible = true;
      chamber.setRifled(false);
      chamberCart.setCutaway(true);
      chamberCart.root.scale.set(1, 1, 1);
      chamber.setFiringPinStrike(1.0);

      // Pressure ramps smoothly 0 -> 1 over first 4.2s, bullet accelerates down bore
      const ignite = smoothstep(0.25, 4.20, local);
      const bulletTravel = smoothstep(2.60, 6.80, local);
      chamberCart.bulletGroup.position.set(0, bulletTravel * 2.45, 0);

      chamberGas.mesh.visible = true;
      chamberGas.updateGasIgnition(ignite, t);

      // Live @nihanvp Pressure Gauge top-right
      gauge.group.visible = true;
      gauge.group.position.set(0.68, 2.38, 0.05);
      gauge.group.scale.setScalar(0.76);
      gauge.setPressure(ignite);

      // 3D Force arrow pushing bullet forward
      if (local > 2.20) {
        arrowPushRight.visible = true;
        arrowPushRight.position.set(
          chamberGroup.position.x + 0.55 + bulletTravel * 1.45,
          chamberGroup.position.y,
          0.16
        );
      }

      setCam(
        lerp(-0.10, 0.35, bulletTravel),
        1.68,
        5.05,
        lerp(-0.05, 0.35, bulletTravel),
        1.58,
        0.0
      );
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 8 (40.05 - 45.00s): Smooth Bore Wobble + Tumbling Football + Rewind
    // -----------------------------------------------------------------------
    if (t < 45.00) {
      const local = t - 40.05;
      const isRewind = local >= 4.05;
      const flyT = isRewind
        ? lerp(1.0, 0.0, smoothstep(4.05, 4.85, local))
        : smoothstep(0.0, 3.60, local);

      chamberGroup.visible = true;
      chamber.setRifled(false);
      chamberCart.bulletGroup.position.set(0, 9.0, 0); // hide chamber bullet; use flyingBullet
      chamberGroup.position.set(-4.05, 2.05, 0);

      // Tumbling copper bullet exiting smooth barrel (high & clear above football!)
      flyingBullet.root.visible = true;
      const bx = lerp(-1.15, -0.22, flyT);
      const by = 2.05 + Math.sin(flyT * Math.PI * 2.5) * 0.12 - flyT * 0.14;
      flyingBullet.root.position.set(bx, by, 0);
      flyingBullet.root.rotation.set(0, 0, -Math.PI / 2 - flyT * 0.82);

      // Red dotted wobble trail strictly outside muzzle exit (x = -0.60 -> +0.75)
      wobbleTrail.visible = true;
      wobbleTrail.position.set(0.05, 2.02, -0.02);
      wobbleTrail.scale.set(0.45, 0.78, 0.78);

      // Horizontal tumbling stitched leather football cleanly separated below
      football.visible = true;
      football.position.set(lerp(-0.55, 0.32, flyT), 0.68 + Math.sin(flyT * Math.PI * 2.0) * 0.08, 0.05);
      football.rotation.set(0.12, 0.25, Math.PI / 2 - 0.25 - Math.sin(flyT * 4.2) * 0.32);

      setCam(0.10, 1.48, 5.15, 0.10, 1.38, 0.0);
      // Restore chamberGroup base position for next beats after return
      return;
    }

    // Ensure chamberGroup restored for Beats 9-10
    chamberGroup.position.set(-0.95, 1.38, 0);

    // -----------------------------------------------------------------------
    // BEAT 9 (45.00 - 53.50s): Helical Rifling 90,000 RPM (45.00-49.85s) + Blinking Eyes & Stopwatch <1 ms (49.85-53.50s)
    // -----------------------------------------------------------------------
    if (t < 49.85) {
      const local = t - 45.00;
      const flyT = smoothstep(0.25, 4.30, local);

      chamberGroup.visible = true;
      chamber.setRifled(true);
      chamberCart.bulletGroup.position.set(0, 9.0, 0);
      chamberGroup.position.set(-3.85, 1.48, 0);

      // Spinning rifled copper bullet flies dead-straight with golden double-helix trail!
      flyingBullet.root.visible = true;
      flyingBullet.root.position.set(lerp(-1.02, -0.22, flyT), 1.48, 0.0);
      flyingBullet.root.rotation.set(flyT * 24.0, 0, -Math.PI / 2);

      // Helix trail sits cleanly outside the muzzle (starts at x = -0.40, extends to +0.85)
      helixTrail.visible = true;
      helixTrail.position.set(0.25, 1.48, -0.02);
      helixTrail.scale.set(0.46, 0.85, 0.85);
      helixTrail.rotation.x = local * 6.5;

      setCam(0.12, 1.52, 4.85, 0.12, 1.48, 0.0);
      return;
    }

    if (t < 53.50) {
      const local = t - 49.85;
      // Cartoon blinking eyes (top) + ticking gold stopwatch (bottom)
      eyes.group.visible = true;
      eyes.group.position.set(0.0, 1.84, 0.0);
      eyes.group.scale.setScalar(0.92);
      // Crisp full blink centered at local = 2.05s
      const blinkBell = Math.exp(-Math.pow((local - 2.05) / 0.18, 2));
      eyes.setBlink(blinkBell);

      stopwatch.group.visible = true;
      stopwatch.group.position.set(0.0, 0.94, 0.05);
      stopwatch.group.scale.setScalar(0.84);
      stopwatch.setTime(local * 4.8);

      setCam(0.0, 1.48, 4.15, 0.0, 1.42, 0.0);
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 10 (53.50 - 62.90s): Obturation 0.05 mm Swell + Popping Cork Bottle + Shrink
    // -----------------------------------------------------------------------
    if (t < 62.90) {
      const local = t - 53.50;
      chamberGroup.visible = true;
      chamber.setRifled(true);
      chamberGroup.position.set(-0.95, 1.32, 0);
      chamberCart.setCutaway(true);
      chamberCart.bulletGroup.position.set(0, 9.0, 0);

      // Swell phase (0.6 - 6.2s) -> Shrink phase (6.2 - 9.4s)
      const swell = smoothstep(0.60, 1.80, local) * (1 - smoothstep(6.20, 7.60, local));
      // Exaggerate radial expansion cleanly by +11% so 0.05mm obturation seal reads clearly
      chamberCart.root.scale.set(1 + swell * 0.11, 1.0, 1 + swell * 0.11);

      chamberGas.mesh.visible = true;
      chamberGas.updateGasIgnition(0.35 + swell * 0.65, t);

      const showUp = local >= 0.70 && local < 6.20;
      const showDown = local >= 6.20;
      for (let i = 0; i < 3; i++) {
        const ax = chamberGroup.position.x + 0.28 + i * 0.26;
        if (showUp) {
          obtUpArrows[i].visible = true;
          obtUpArrows[i].position.set(ax, chamberGroup.position.y + 0.44 + swell * 0.06, 0.14);
        }
        if (showDown) {
          obtDownArrows[i].visible = true;
          obtDownArrows[i].position.set(ax, chamberGroup.position.y + 0.62 - (1 - swell) * 0.08, 0.14);
        }
      }

      // Popping-cork bottle analogy pops cleanly on the right during mid-beat!
      const botIn = smoothstep(2.40, 3.10, local) * (1 - smoothstep(6.00, 6.60, local));
      if (botIn > 0.02) {
        bottle.group.visible = true;
        bottle.group.position.set(0.58, 2.08, 0.12);
        bottle.group.scale.setScalar(botIn * 0.58);
        const pop = smoothstep(3.25, 4.10, local);
        bottle.setCorkPop(pop);
      }

      setCam(-0.05, 1.62, 4.45, -0.05, 1.52, 0.0);
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 11 (62.90 - 74.00s): Full Cutaway 9mm Pistol Cycle (Approved Gate 4 CAD!)
    // -----------------------------------------------------------------------
    if (t < 74.00) {
      const local = t - 62.90;
      pistol.root.visible = true;
      pistolShadow.mesh.visible = true;
      pistolShadow.syncTo(0.05, 0.0, 0.0);

      // Timeline inside Beat 11:
      // 0.0 - 2.1s: Slide glows yellow & recoils back
      // 2.1 - 3.8s: Barrel tilts down & unlocks on glowing red cam pin
      // 3.8 - 6.8s: Extractor pulls spent brass back -> blue ejector kicks it up -> bounces on floor with dust!
      // 6.8 - 11.1s: Recoil spring glows orange pushing slide forward -> loads next round -> locks with yellow spark!
      let slideBack = 0;
      let barrelDrop = 0;
      let magRounds = 5;
      let slideHighlight = false;
      let pinHighlight = false;
      let recoilHighlight = false;
      let hideSpentCasing = false;
      let spentCasingPos = null;
      let spentCasingRotZ = 0;

      if (local < 2.1) {
        const u = smoothstep(0.25, 1.85, local);
        slideBack = u * 0.35;
        barrelDrop = smoothstep(0.75, 1.85, local) * 0.45;
        slideHighlight = true;
        arrowSlideBack.visible = true;
        arrowSlideBack.position.set(0.20, 2.38, 0.18);
        setCam(0.26, 1.38, 6.75, 0.26, 1.15, 0.0);
      } else if (local < 3.8) {
        const u = smoothstep(2.1, 3.4, local);
        slideBack = lerp(0.35, 0.55, u);
        barrelDrop = lerp(0.45, 1.0, u);
        pinHighlight = true;
        arrowBarrelDown.visible = true;
        arrowBarrelDown.position.set(0.05, 1.76, 0.22);
        // Macro push-in on unlocking barrel & glowing red cam pin
        setCam(0.18, 1.48, lerp(5.20, 3.15, smoothstep(2.1, 2.75, local)), 0.10, 1.42, 0.0);
      } else if (local < 6.8) {
        const u = smoothstep(3.8, 5.0, local);
        slideBack = lerp(0.55, 1.0, u);
        barrelDrop = 1.0;

        if (local < 5.35) {
          // Pulled back by orange extractor & kicked upward by blue ejector
          const ej = smoothstep(3.8, 5.35, local);
          spentCasingPos = [lerp(-0.15, -0.78, ej), lerp(1.56, 2.22, Math.sin(ej * Math.PI * 0.72)), 0.05];
          spentCasingRotZ = -ej * 1.15;
        } else {
          // Arcs down onto workbench tiles & bounces with ink dust puff!
          const fall = smoothstep(5.35, 6.15, local);
          const bounce = local >= 6.15 ? Math.sin(clamp01((local - 6.15) / 0.45) * Math.PI) * 0.22 : 0;
          spentCasingPos = [lerp(-0.78, 1.12, fall), lerp(2.05, 0.09, fall * fall) + bounce, 0.06];
          spentCasingRotZ = lerp(-1.15, -Math.PI / 2 + 0.12, fall);
          if (local >= 6.12) {
            casingShadow.mesh.visible = true;
            casingShadow.syncTo(0.88, bounce, 0.06);
            pistolDust.group.visible = true;
            pistolDust.update(local - 6.12, [[0.84, 0.0, 0.06], [1.08, 0.0, 0.06]]);
          }
        }
        setCam(0.26, 1.38, lerp(3.45, 6.75, smoothstep(3.8, 4.5, local)), 0.26, 1.15, 0.0);
      } else {
        // Recoil spring drives slide forward, strips next round, locks with 8-point yellow spark!
        const u = smoothstep(6.8, 9.1, local);
        slideBack = lerp(1.0, 0.0, u);
        barrelDrop = lerp(1.0, 0.0, smoothstep(7.8, 9.1, local));
        magRounds = u > 0.45 ? 4 : 5;
        recoilHighlight = local < 9.5;
        hideSpentCasing = true;

        if (local < 9.2) {
          arrowRecoilFwd.visible = true;
          arrowRecoilFwd.position.set(0.85, 0.88, 0.22);
        }
        if (local >= 9.05 && local < 9.85) {
          lockSpark.mesh.visible = true;
          lockSpark.mesh.position.set(0.45, 1.72, 0.25);
          lockSpark.update(local - 9.05, 0.34);
        }
        setCam(0.26, 1.38, 6.75, 0.26, 1.15, 0.0);
      }

      pistol.setState({
        slideBack,
        barrelDrop,
        magRounds,
        slideHighlight,
        pinHighlight,
        recoilHighlight,
        hideSpentCasing,
        spentCasingPos,
        spentCasingRotZ
      });
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 12 (74.00 - 77.60s): Closing Hero — Locked Pistol + Golden-Aura Cartridge
    // -----------------------------------------------------------------------
    {
      const local = t - 74.00;
      pistol.root.visible = true;
      pistol.setState({ slideBack: 0, barrelDrop: 0, magRounds: 4, hideSpentCasing: true });
      pistolShadow.mesh.visible = true;
      pistolShadow.syncTo(0.05, 0.0, 0.0);

      // Upright golden-aura 9mm cartridge stands proudly in foreground right
      heroCart.root.visible = true;
      heroCart.setCutaway(false);
      heroCart.bulletGroup.position.set(0, 0, 0);
      heroCart.root.rotation.set(0, local * 0.55, 0);
      heroCart.root.position.set(1.25, 0.0, 0.55);
      heroCart.root.scale.setScalar(0.62);
      heroCart.aura.setReveal(smoothstep(0.10, 0.85, local));

      setCam(0.32, 1.38, lerp(6.75, 6.35, smoothstep(0, 2.5, local)), 0.32, 1.15, 0.0);
    }
  }

  // =========================================================================
  // KINETIC OVERLAYS & WORD-SYNCED SUBTITLES (100% matched to 23 VO segments)
  // =========================================================================
  function getOverlay(t) {
    // Beat 1 (0.00 - 1.85s)
    if (t < 1.85) {
      return {
        rich: true,
        kineticTitle: t >= 0.40 ? { text: 'BULLET', color: '#FFD43B', t, startTime: 0.40, yPct: 16, sizePx: 124 } : null,
        badges: t >= 0.72 ? [{ type: 'x', xPct: 50, yPct: 16, sizePx: 250, scale: easeOutBack(smoothstep(0.72, 0.96, t)) }] : [],
        subtitle: 'This is NOT a bullet',
        subtitleYPct: 77
      };
    }

    // Beat 2 (1.85 - 5.55s)
    if (t < 5.55) {
      return {
        rich: true,
        kineticTitle: t >= 2.35 ? { text: '9 mm', color: '#FFD43B', t, startTime: 2.35, yPct: 16, sizePx: 132 } : null,
        subtitle: t < 3.6 ? 'the bullet is just the 9 mm tip' : 'the copper tip at the front',
        subtitleYPct: 77
      };
    }

    // Beat 3 (5.55 - 10.80s)
    if (t < 8.35) {
      return {
        rich: true,
        kineticTitle: { text: 'CASING', color: '#FFD43B', t, startTime: 5.75, yPct: 14, sizePx: 118 },
        counter: { value: '19 mm', color: '#FFFDF7', yPct: 24, sizePx: 88 },
        subtitle: 'the 19 mm brass casing',
        subtitleYPct: 77
      };
    }
    if (t < 10.80) {
      return {
        rich: true,
        kineticTitle: t >= 9.05 ? { text: 'CARTRIDGE', color: '#FFD43B', t, startTime: 9.05, yPct: 16, sizePx: 112 } : null,
        subtitle: 'together it is called a cartridge',
        subtitleYPct: 77
      };
    }

    // Beat 4 (10.80 - 14.80s)
    if (t < 14.80) {
      return {
        rich: true,
        kineticTitle: t >= 12.10 ? { text: 'GUNPOWDER', color: '#FFD43B', t, startTime: 12.10, yPct: 15, sizePx: 102 } : null,
        subtitle: t < 12.6 ? 'cut it open' : 'packed with dark gunpowder',
        subtitleYPct: 77
      };
    }

    // Beat 5 (14.80 - 22.15s)
    if (t < 17.05) {
      return {
        rich: true,
        badges: t >= 15.95 ? [{ type: 'x', xPct: 50, yPct: 45, sizePx: 300, scale: easeOutBack(smoothstep(15.95, 16.25, t)) }] : [],
        subtitle: "gunpowder doesn't actually explode",
        subtitleYPct: 77
      };
    }
    if (t < 17.95) {
      return {
        rich: true,
        rewind: { active: true, yPct: 18 },
        subtitle: 'rewind that!',
        subtitleYPct: 77
      };
    }
    if (t < 22.15) {
      return {
        rich: true,
        kineticTitle: t >= 18.90 ? { text: 'DEFLAGRATION', color: '#FF6B35', t, startTime: 18.90, yPct: 15, sizePx: 92 } : null,
        subtitle: t < 20.55 ? 'it undergoes deflagration' : 'burning insanely fast',
        subtitleYPct: 77
      };
    }

    // Beat 6 (22.15 - 32.60s)
    if (t < 24.05) {
      return {
        rich: true,
        badges: [{ type: 'question', xPct: 50, yPct: 22, sizePx: 200, scale: easeOutBack(smoothstep(22.25, 22.65, t)) }],
        subtitle: 'how do you light it inside a gun?',
        subtitleYPct: 77
      };
    }
    if (t < 26.05) {
      return {
        rich: true,
        badges: t >= 24.55 ? [{ type: 'x', xPct: 35, yPct: 46, sizePx: 250, scale: easeOutBack(smoothstep(24.55, 24.85, t)) }] : [],
        subtitle: 'definitely not a cartoon fuse!',
        subtitleYPct: 77
      };
    }
    if (t < 32.60) {
      return {
        rich: true,
        kineticTitle: { text: 'PRIMER', color: '#FFD43B', t, startTime: 26.35, yPct: 15, sizePx: 122 },
        subtitle: t < 28.25 ? 'at the base sits a tiny primer' : 'sparks blast through the flash hole',
        subtitleYPct: 77
      };
    }

    // Beat 7 (32.60 - 40.05s)
    if (t < 40.05) {
      const local = t - 32.60;
      const psi = Math.round(lerp(700, 34000, smoothstep(0.25, 4.20, local)) / 100) * 100;
      return {
        rich: true,
        counter: {
          value: psi,
          suffix: 'PSI',
          color: psi > 28000 ? '#FF4B2B' : '#FFD43B',
          xPct: 32,
          yPct: 19,
          sizePx: 108
        },
        subtitle: t < 36.2 ? 'powder turns into superheated gas' : 'rocketing past 34,000 PSI',
        subtitleYPct: 77
      };
    }

    // Beat 8 (40.05 - 45.00s)
    if (t < 44.10) {
      return {
        rich: true,
        kineticTitle: { text: 'SMOOTH BORE', color: '#FF5A36', t, startTime: 40.25, yPct: 15, sizePx: 92 },
        subtitle: t < 42.2 ? 'in a smooth barrel it tumbles' : 'like a badly thrown football',
        subtitleYPct: 77
      };
    }
    if (t < 45.00) {
      return {
        rich: true,
        rewind: { active: true, yPct: 18 },
        subtitle: "let's rewind",
        subtitleYPct: 77
      };
    }

    // Beat 9 (45.00 - 53.50s)
    if (t < 49.85) {
      const local = t - 45.00;
      const rpm = Math.round(lerp(18000, 90000, smoothstep(0.4, 3.6, local)) / 1000) * 1000;
      return {
        rich: true,
        kineticTitle: { text: 'RIFLING', color: '#FFD43B', t, startTime: 45.25, yPct: 14, sizePx: 116 },
        counter: { value: rpm, suffix: 'RPM', color: '#FFD43B', yPct: 26, sizePx: 108 },
        subtitle: 'spiral grooves spin it at 90,000 RPM',
        subtitleYPct: 77
      };
    }
    if (t < 53.50) {
      return {
        rich: true,
        counter: { value: '< 1 ms', color: '#FF5A36', yPct: 12, sizePx: 118 },
        subtitle: t < 52.1 ? 'stabilized in under 1 millisecond' : 'faster than you can blink',
        subtitleYPct: 77
      };
    }

    // Beat 10 (53.50 - 62.90s)
    if (t < 62.90) {
      return {
        rich: true,
        kineticTitle: { text: 'OBTURATION', color: '#FFD43B', t, startTime: 53.85, yPct: 14, sizePx: 102 },
        counter: { value: '0.05 mm', color: '#FF5A36', xPct: 34, yPct: 25, sizePx: 86 },
        subtitle: t < 57.5 ? 'brass swells 0.05 mm to seal tight' : t < 60.5 ? 'like a popping cork — obturation' : 'then shrinks right back',
        subtitleYPct: 77
      };
    }

    // Beat 11 (62.90 - 74.00s)
    if (t < 65.00) {
      return {
        rich: true,
        kineticTitle: { text: 'SLIDE', color: '#FFD43B', t, startTime: 63.15, yPct: 15, sizePx: 118 },
        subtitle: 'recoil drives the slide back',
        subtitleYPct: 77
      };
    }
    if (t < 66.70) {
      return {
        rich: true,
        kineticTitle: { text: 'UNLOCK', color: '#FF5A36', t, startTime: 65.10, yPct: 12, sizePx: 112 },
        subtitle: 'tilting the barrel down to unlock',
        subtitleYPct: 77
      };
    }
    if (t < 69.80) {
      return {
        rich: true,
        kineticTitle: t < 68.2
          ? { text: 'EXTRACTOR', color: '#F27824', t, startTime: 66.85, yPct: 15, sizePx: 100 }
          : { text: 'EJECTOR', color: '#3FA7F5', t, startTime: 68.25, yPct: 15, sizePx: 110 },
        subtitle: t < 68.2 ? 'orange extractor pulls casing back' : 'blue ejector kicks it clear',
        subtitleYPct: 77
      };
    }
    if (t < 74.00) {
      return {
        rich: true,
        kineticTitle: { text: 'RECOIL SPRING', color: '#FF8C1A', t, startTime: 70.00, yPct: 15, sizePx: 88 },
        subtitle: 'recoil spring slams slide forward to reload',
        subtitleYPct: 77
      };
    }

    // Beat 12 (74.00 - 77.60s)
    return {
      rich: true,
      kineticTitle: { text: 'READY', color: '#FFD43B', t, startTime: 74.35, yPct: 15, sizePx: 122 },
      subtitle: 'ready for the next shot',
      subtitleYPct: 77
    };
  }

  // 12-Panel Storyboard QA Keyframes (1 peak frame per beat at 30fps)
  const qaShots = [
    { name: 'B01_HookDrop', frame: Math.round(0.82 * 30) },
    { name: 'B02_Caliper9mm', frame: Math.round(4.10 * 30) },
    { name: 'B03_Scale19mm', frame: Math.round(6.85 * 30) },
    { name: 'B03b_CartridgeAura', frame: Math.round(10.25 * 30) },
    { name: 'B04_GunpowderPour', frame: Math.round(13.10 * 30) },
    { name: 'B05_Deflagration', frame: Math.round(20.15 * 30) },
    { name: 'B06_PrimerSpark', frame: Math.round(29.10 * 30) },
    { name: 'B07_Chamber34kPSI', frame: Math.round(37.40 * 30) },
    { name: 'B08_SmoothFootball', frame: Math.round(41.90 * 30) },
    { name: 'B09_Rifling90kRPM', frame: Math.round(47.40 * 30) },
    { name: 'B10_ObturationCork', frame: Math.round(57.80 * 30) },
    { name: 'B11_PistolCycle', frame: Math.round(69.15 * 30) }
  ];

  return {
    update,
    getOverlay,
    qaShots,
    qaCameras: [],
    readyPromise: Promise.resolve()
  };
}

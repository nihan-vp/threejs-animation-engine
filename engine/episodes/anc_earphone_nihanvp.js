import * as THREE from 'three';
import { createWorkshopStudio, createDynamicShadow } from '../world/WorkshopStudio.js';
import {
  createAncMaterials,
  createAncEarbudHero,
  createChargingCase,
  createAnimatedWaveTrack,
  createCalloutPlate
} from '../world/AncProps.js';
import {
  createAirplaneCabinEnv,
  createAcousticLabEnv
} from '../world/AncEnvironments.js';
import { createSoundWaveArcs } from '../world/SuppressorProps.js';
import { createElectricSparks } from '../core/ElectricFX.js';

export const episodeMeta = {
  id: 'anc_earphone_nihanvp',
  title: 'How Noise-Canceling Earphones Actually Work (@nihanvp)',
  fps: 30,
  durationSec: 37.0,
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

  // Inherit crisp cel-shaded studio lighting & ComicInkPass calibration
  const studio = createWorkshopStudio(engine, { watermark: '', wallZ: -3.2 });
  studio.group.visible = false;

  const mats = createAncMaterials();

  // 1. Two Distinct Starlight-Casebook Environments
  const cabinEnv = createAirplaneCabinEnv();
  scene.add(cabinEnv.root);

  const labEnv = createAcousticLabEnv();
  scene.add(labEnv.root);

  const bgCabin = new THREE.Color('#D6E4D5');
  const bgLab = new THREE.Color('#DCEAE5');

  function setEnv(name) {
    cabinEnv.root.visible = name === 'cabin';
    labEnv.root.visible = name === 'lab';
    scene.background = name === 'lab' ? bgLab : bgCabin;
  }

  // 2. Hero ANC Earbud (Solid + True +45-deg Hatched CAD Cutaway) + Charging Case + Contact Shadows
  const earbud = createAncEarbudHero(mats);
  scene.add(earbud.root);

  const budShadow = createDynamicShadow({ radiusX: 0.44, radiusZ: 0.24 });
  scene.add(budShadow.mesh);

  const chargingCase = createChargingCase(mats);
  chargingCase.position.set(-0.96, 0.0, -0.45);
  chargingCase.rotation.y = 0.36;
  scene.add(chargingCase);

  const caseShadow = createDynamicShadow({ radiusX: 0.36, radiusZ: 0.22 });
  caseShadow.syncTo(-0.96, 0.0, -0.45);
  scene.add(caseShadow.mesh);

  // 3. Acoustic Sound Wave Arcs (for Cabin Engine Noise & Earbud Anti-Noise Output)
  const engineArcs = createSoundWaveArcs({ color: '#FF4B3A', count: 3 });
  scene.add(engineArcs.group);

  const antiArcs = createSoundWaveArcs({ color: '#29C7F2', count: 3 });
  scene.add(antiArcs.group);

  // 4. Precision 3D Animated Sine-Wave Tracks (Noise, Anti-Noise Mirror, Resultant Flatline, Erratic Speech!)
  const waveRed = createAnimatedWaveTrack({ count: 72, length: 2.35, color: '#FF4B3A', radius: 0.036 });
  scene.add(waveRed.group);

  const waveCyan = createAnimatedWaveTrack({ count: 72, length: 2.35, color: '#29C7F2', radius: 0.036 });
  scene.add(waveCyan.group);

  const waveFlat = createAnimatedWaveTrack({ count: 72, length: 2.35, color: '#FFFFFF', radius: 0.030 });
  scene.add(waveFlat.group);

  const waveVoice = createAnimatedWaveTrack({ count: 148, length: 2.35, color: '#FFD43B', radius: 0.036 });
  scene.add(waveVoice.group);

  // Glowing gold electrical signal beads zipping from Mic -> DSP -> Voice Coil in Beat 3!
  const sigBeadMat = new THREE.MeshBasicMaterial({ color: '#FFE44D' });
  const sigBeads = [];
  for (let b = 0; b < 5; b++) {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), sigBeadMat);
    bead.userData.noInk = true;
    earbud.cutGroup.add(bead);
    sigBeads.push(bead);
  }

  // Lagging cyan anti-noise chase wave for Beat 5b (visually shows why ANC misses sudden voices!)
  const waveLagCyan = createAnimatedWaveTrack({ count: 148, length: 2.35, color: '#29C7F2', radius: 0.024 });
  scene.add(waveLagCyan.group);

  // Clean dark baseline axis bar for Beat 4 & Beat 5 oscilloscope clarity
  const axisBar = new THREE.Mesh(
    new THREE.BoxGeometry(2.45, 0.018, 0.018),
    new THREE.MeshBasicMaterial({ color: '#4B5B66' })
  );
  axisBar.userData.noInk = true;
  scene.add(axisBar);

  // Real GLSL ElectricFX spark burst right when +1 and -1 collide into 0 dB silence!
  const cancelSpark = createElectricSparks({
    count: 140,
    lifetime: 0.95,
    burstSpeed: 2.2,
    gravity: 2.4,
    floorY: -2.0,
    size: 0.065,
    colors: ['#FFFFFF', '#6EEBFF', '#29C7F2', '#FFD43B'],
    seed: 912
  });
  scene.add(cancelSpark);

  // 5. Starlight-Style Crisp 3D Floating On-Object Callout Plates
  const badgeNoise85 = createCalloutPlate('85 dB NOISE', { bg: '#FF4B3A', color: '#FFFFFF', width: 0.82, height: 0.23 });
  const badgeOuterMic = createCalloutPlate('OUTER MIC', { bg: '#FFD43B', color: '#1E242C', width: 0.72, height: 0.22 });
  const badge180Flip = createCalloutPlate('180° FLIP', { bg: '#29C7F2', color: '#FFFFFF', width: 0.72, height: 0.22 });
  const badgePlusOne = createCalloutPlate('+1 PEAK', { bg: '#FF4B3A', color: '#FFFFFF', width: 0.64, height: 0.21 });
  const badgeMinusOne = createCalloutPlate('-1 VALLEY', { bg: '#29C7F2', color: '#FFFFFF', width: 0.70, height: 0.21 });
  const badgeZeroDb = createCalloutPlate('0 dB SILENCE', { bg: '#FFFFFF', color: '#1E242C', border: '#29C7F2', width: 0.88, height: 0.24 });
  const badgeEngineOk = createCalloutPlate('STEADY HUM  ✓', { bg: '#49A668', color: '#FFFFFF', width: 0.92, height: 0.24 });
  const badgeVoiceNo = createCalloutPlate('TOO FAST  ✗', { bg: '#FF4B3A', color: '#FFFFFF', width: 0.84, height: 0.24 });

  const allBadges = [
    badgeNoise85, badgeOuterMic, badge180Flip,
    badgePlusOne, badgeMinusOne, badgeZeroDb,
    badgeEngineOk, badgeVoiceNo
  ];
  allBadges.forEach((b) => scene.add(b));

  function hideAll() {
    earbud.root.visible = false;
    earbud.root.scale.setScalar(1.0);
    earbud.aura.setReveal(0);
    budShadow.mesh.visible = false;
    chargingCase.visible = false;
    caseShadow.mesh.visible = false;
    engineArcs.group.visible = false;
    antiArcs.group.visible = false;
    waveRed.group.visible = false;
    waveCyan.group.visible = false;
    waveFlat.group.visible = false;
    waveVoice.group.visible = false;
    waveLagCyan.group.visible = false;
    sigBeads.forEach((b) => (b.visible = false));
    axisBar.visible = false;
    cancelSpark.visible = false;
    allBadges.forEach((b) => (b.visible = false));
  }

  function setCam(px, py, pz, tx, ty, tz, fov = 34) {
    engine.camera.fov = fov;
    engine.camera.updateProjectionMatrix();
    engine.camera.position.set(px, py, pz);
    engine.camera.lookAt(tx, ty, tz);
  }

  // =========================================================================
  // DETERMINISTIC UPDATE (RMS-Locked to 37.0s 48kHz Studio Voiceover)
  // =========================================================================
  function update(t) {
    hideAll();

    // -----------------------------------------------------------------------
    // BEAT 1 (0.00 - 6.65s): Cozy Airplane Window Seat Hook!
    // Seg 01 (0.02-2.48s): "Noise-canceling earphones don't actually block sound."
    // Seg 02 (2.86-6.34s): "They secretly blast more sound straight into your ears to erase it."
    // -----------------------------------------------------------------------
    if (t < 6.65) {
      setEnv('cabin');
      cabinEnv.update(t);

      chargingCase.visible = true;
      caseShadow.mesh.visible = true;

      // Earbud floats up subtly from tray table & rotates smoothly into 3/4 hero profile
      earbud.root.visible = true;
      earbud.setCutaway(false);
      const lift = smoothstep(0.0, 0.75, t);
      const bob = Math.sin(t * 2.4) * 0.035;
      earbud.root.scale.setScalar(0.86);
      earbud.root.position.set(0.14, lerp(0.88, 1.02, lift) + bob, 0.15);
      earbud.root.rotation.set(0.04, lerp(-0.35, 0.12, smoothstep(0.0, 5.8, t)), 0.04);

      budShadow.mesh.visible = true;
      budShadow.syncTo(0.14, 0.25 + bob, 0.15);

      // Red engine noise waves rolling in from the airplane window on the left!
      engineArcs.group.visible = true;
      engineArcs.group.position.set(-0.76, 1.38, -0.75);
      engineArcs.group.rotation.set(0, 0.35, -0.25);
      engineArcs.group.scale.setScalar(0.82);
      engineArcs.update(t, 2.2);

      // At 2.75s ("blast MORE sound"): Cyan ANC aura & anti-noise arcs shoot out of ear tip!
      if (t >= 2.70) {
        const ancP = smoothstep(2.70, 3.45, t);
        earbud.aura.setReveal(ancP);
        antiArcs.group.visible = true;
        antiArcs.group.position.set(0.76, 1.02 + bob, 0.16);
        antiArcs.group.rotation.set(0, 0, 0);
        antiArcs.group.scale.setScalar(0.68 * ancP);
        antiArcs.update(t, 3.2);
      }

      const push = smoothstep(0.0, 6.2, t);
      setCam(lerp(0.62, 0.28, push), lerp(2.15, 1.72, push), lerp(6.65, 5.75, push), 0.0, 0.96, -0.18, 34);
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 2 (6.65 - 12.65s): Macro Dive-In to the Gold Outer Mic Grille!
    // Seg 03-05 (7.06-12.40s): "First, a tiny microphone on the outside listens to roaring engine noise before it even reaches your ear."
    // -----------------------------------------------------------------------
    if (t < 12.65) {
      setEnv('cabin');
      cabinEnv.update(t);
      const local = t - 6.65;

      earbud.root.visible = true;
      earbud.setCutaway(false);
      earbud.root.scale.setScalar(1.08);
      earbud.root.position.set(0.32, 0.96, 0.25);
      earbud.root.rotation.set(0.06, 0.38, 0.02);

      budShadow.mesh.visible = true;
      budShadow.syncTo(0.32, 0.16, 0.25);

      // Giant roaring red sine wave feeding straight from left into the gold outer mic!
      waveRed.group.visible = true;
      waveRed.group.position.set(-0.98, 1.00, 0.34);
      waveRed.group.scale.set(0.66, 0.85, 1.0);
      waveRed.update(t, { amp: 0.24, freq: 5.8, speed: 7.5, reveal: smoothstep(0.0, 0.65, local) });

      // Crisp Starlight-style floating on-object callout plates!
      badgeNoise85.visible = true;
      badgeNoise85.position.set(-0.28, 1.38 + Math.sin(t * 3.2) * 0.025, 0.45);
      badgeNoise85.scale.setScalar(easeOutBack(smoothstep(0.25, 0.65, local)));

      badgeOuterMic.visible = local >= 0.75;
      badgeOuterMic.position.set(0.28, 1.66 + Math.cos(t * 3.0) * 0.025, 0.45);
      badgeOuterMic.scale.setScalar(easeOutBack(smoothstep(0.75, 1.15, local)));

      const dive = smoothstep(0.0, 5.5, local);
      setCam(lerp(-0.12, -0.22, dive), lerp(1.48, 1.36, dive), lerp(5.65, 5.15, dive), 0.0, 1.04, 0.15, 34);
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 3 (12.65 - 20.85s): +45-deg Hatched CAD Cutaway + @nihanvp DSP 180-deg Flip!
    // Seg 06 (12.98-16.26s): "Inside, a lightning-fast chip reads that wave in microseconds"
    // Seg 07-08 (16.50-20.48s): "and flips it completely upside down, building an exact anti-noise mirror."
    // -----------------------------------------------------------------------
    if (t < 20.85) {
      setEnv('lab');
      const local = t - 12.65;

      earbud.root.visible = true;
      earbud.setCutaway(true);
      earbud.root.scale.setScalar(1.02);
      earbud.root.position.set(0.0, 1.14 + Math.sin(t * 2.2) * 0.025, 0.0);
      earbud.root.rotation.set(Math.sin(t * 1.4) * 0.035, Math.sin(t * 1.1) * 0.08, Math.cos(t * 1.3) * 0.02);

      // Zipping golden electrical signal pulses from Gold Mic (-0.34) -> DSP (-0.05) -> Voice Coil (+0.32)!
      const flipStart = 3.55; // ~16.20s right when "flips it completely upside down" hits!
      for (let bi = 0; bi < sigBeads.length; bi++) {
        const bp = ((local * 1.35) + bi / sigBeads.length) % 1.0;
        const maxX = local >= flipStart ? 0.34 : -0.02;
        const sx = lerp(-0.34, maxX, bp);
        sigBeads[bi].visible = true;
        sigBeads[bi].position.set(sx, 0.04 + Math.sin(bp * Math.PI * 2) * 0.035, 0.03);
        sigBeads[bi].scale.setScalar(0.85 + Math.sin(bp * Math.PI) * 0.55);
      }

      // Active speaker diaphragm & copper voice coil pump in sync with outgoing anti-noise!
      if (local >= flipStart) {
        const pump = Math.sin(t * 36) * 0.026;
        earbud.diaphragm.position.x = 0.40 + pump;
        earbud.voiceCoil.position.x = 0.32 + pump * 0.7;
      } else {
        earbud.diaphragm.position.x = 0.40;
        earbud.voiceCoil.position.x = 0.32;
      }

      // Incoming red noise wave entering LEFT outer mic -> DSP chip
      waveRed.group.visible = true;
      waveRed.group.position.set(-1.02, 1.18, 0.18);
      waveRed.group.scale.set(0.50, 0.72, 1.0);
      waveRed.update(t, { amp: 0.24, freq: 6.0, speed: 6.5, reveal: smoothstep(0.0, 0.55, local) });

      // Outgoing 180-deg INVERTED cyan anti-noise wave firing out RIGHT speaker!
      if (local >= flipStart) {
        const flipP = smoothstep(flipStart, flipStart + 0.75, local);
        waveCyan.group.visible = true;
        waveCyan.group.position.set(1.04, 1.18, 0.18);
        waveCyan.group.scale.set(0.50, 0.72, 1.0);
        // Exact Math.PI (180-deg) phase inversion!
        waveCyan.update(t, { amp: 0.24, freq: 6.0, phaseOffset: Math.PI, speed: 6.5, reveal: flipP });

        badge180Flip.visible = true;
        badge180Flip.position.set(0.46, 1.72, 0.30);
        badge180Flip.scale.setScalar(easeOutBack(smoothstep(flipStart + 0.1, flipStart + 0.5, local)));
      }

      const zoomIn = smoothstep(0.0, 7.5, local);
      setCam(0.0, 1.04, lerp(6.35, 5.95, zoomIn), 0.0, 0.94, 0.0, 34);
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 4 (20.85 - 27.45s): Destructive Interference — +1 + (-1) = 0 Pure Flat Silence!
    // Seg 09 (21.24-24.20s): "When the original wave's peak collides with the mirror wave's valley,"
    // Seg 10 (24.48-27.24s): "they cancel each other out into pure flat silence."
    // -----------------------------------------------------------------------
    if (t < 27.45) {
      setEnv('lab');
      const local = t - 20.85;

      // Center axis reference line
      axisBar.visible = true;
      axisBar.position.set(0.0, 0.86, -0.05);

      // Phase 4a (0 -> 3.4s): Red (+1) on top, Cyan (-1) on bottom, gliding smoothly together!
      // Phase 4b (3.4s -> 6.6s): COLLISION -> ElectricFX spark -> pure flat 0 dB white line!
      const mergeP = smoothstep(1.35, 3.45, local);
      const sepY = lerp(0.42, 0.0, mergeP);
      const cancelFade = smoothstep(3.40, 4.15, local);

      if (cancelFade < 0.98) {
        waveRed.group.visible = true;
        waveRed.group.position.set(0.0, 0.86 + sepY, 0.06);
        waveRed.group.scale.set(0.88, 1.0 - cancelFade * 0.96, 1.0);
        waveRed.update(t, { amp: 0.28, freq: 5.2, speed: 5.5 });

        waveCyan.group.visible = true;
        waveCyan.group.position.set(0.0, 0.86 - sepY, 0.08);
        waveCyan.group.scale.set(0.88, 1.0 - cancelFade * 0.96, 1.0);
        waveCyan.update(t, { amp: 0.28, freq: 5.2, phaseOffset: Math.PI, speed: 5.5 });
      }

      if (local < 3.25) {
        badgePlusOne.visible = true;
        badgePlusOne.position.set(-0.52, 1.54 - mergeP * 0.22, 0.16);
        badgePlusOne.scale.setScalar(easeOutBack(smoothstep(0.1, 0.45, local)));

        badgeMinusOne.visible = true;
        badgeMinusOne.position.set(0.48, 0.36 + mergeP * 0.16, 0.16);
        badgeMinusOne.scale.setScalar(easeOutBack(smoothstep(0.25, 0.6, local)));
      }

      // Real GLSL ElectricFX spark right at collision!
      if (local >= 3.25 && local < 4.55) {
        cancelSpark.visible = true;
        cancelSpark.position.set(0.0, 0.86, 0.16);
        cancelSpark.play(local - 3.25, 0.0);
      }

      // Luminous flat white 0 dB silence line emerges!
      if (local >= 3.45) {
        const flatP = smoothstep(3.45, 4.05, local);
        waveFlat.group.visible = true;
        waveFlat.group.position.set(0.0, 0.86, 0.12);
        waveFlat.group.scale.set(0.90, 1.0, 1.0);
        waveFlat.update(t, { amp: 0.0, freq: 1.0, speed: 1.0, reveal: flatP });

        badgeZeroDb.visible = true;
        badgeZeroDb.position.set(0.0, 1.24, 0.20);
        badgeZeroDb.scale.setScalar(easeOutBack(smoothstep(3.65, 4.05, local)));
      }

      const hitAge = Math.max(0, local - 3.30);
      const punch = local >= 3.30 ? Math.exp(-hitAge * 7.5) * Math.sin(hitAge * 46.0) * 0.05 : 0;
      setCam(punch * 0.6, 0.96 + punch, lerp(5.55, 5.15, smoothstep(0.0, 6.2, local)), 0.0, 0.86, 0.0, 34);
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 5 (27.45 - 32.75s): Steady Engine Hum (ERASED ✓) vs Sudden Voices (TOO FAST ✗)!
    // Seg 11 (27.68-30.02s): "It works best on steady hums like plane engines,"
    // Seg 12 (30.26-32.40s): "because sudden voices change too fast to predict."
    // -----------------------------------------------------------------------
    if (t < 32.75) {
      setEnv('lab');
      const local = t - 27.45;

      // Top lane: Steady predictable plane engine hum -> cleanly canceled!
      waveRed.group.visible = true;
      waveRed.group.position.set(0.0, 1.26, 0.04);
      waveRed.group.scale.set(0.86, 0.78, 1.0);
      waveRed.update(t, { amp: 0.22, freq: 5.6, speed: 6.0, flatAfterX: 0.10 });

      waveCyan.group.visible = true;
      waveCyan.group.position.set(0.0, 1.26, 0.06);
      waveCyan.group.scale.set(0.86, 0.78, 1.0);
      waveCyan.update(t, { amp: 0.22, freq: 5.6, phaseOffset: Math.PI, speed: 6.0, flatAfterX: 0.10 });

      badgeEngineOk.visible = true;
      badgeEngineOk.position.set(0.0, 1.64, 0.15);
      badgeEngineOk.scale.setScalar(easeOutBack(smoothstep(0.05, 0.40, local)));

      // Bottom lane (appears at 30.15s = local 2.70s): Erratic spiky yellow voice wave!
      if (local >= 2.55) {
        const vLocal = local - 2.55;
        waveVoice.group.visible = true;
        waveVoice.group.position.set(0.0, 0.50, 0.06);
        waveVoice.group.scale.set(0.86, 1.05, 1.0);
        waveVoice.update(t, { amp: 0.34, freq: 5.4, speed: 9.0, erratic: true, reveal: smoothstep(0.0, 0.45, vLocal) });
        waveLagCyan.group.visible = true;
        waveLagCyan.group.position.set(0.0, 0.50, 0.04);
        waveLagCyan.group.scale.set(0.86, 0.85, 1.0);
        // Delayed by 0.28s so it visibly lags behind sudden speech spikes!
        waveLagCyan.update(t - 0.28, { amp: 0.26, freq: 5.4, phaseOffset: Math.PI, speed: 9.0, erratic: true, reveal: smoothstep(0.05, 0.55, vLocal) });

        badgeVoiceNo.visible = true;
        badgeVoiceNo.position.set(0.0, 0.94, 0.15);
        badgeVoiceNo.scale.setScalar(easeOutBack(smoothstep(0.15, 0.50, vLocal)));
      }

      setCam(0.0, 0.96, 5.45, 0.0, 0.88, 0.0, 34);
      return;
    }

    // -----------------------------------------------------------------------
    // BEAT 6 (32.75 - 37.00s): Cozy Airplane Finale — "Silence isn't empty. It's two loud waves fighting to a draw."
    // -----------------------------------------------------------------------
    {
      setEnv('cabin');
      cabinEnv.update(t);
      const local = t - 32.75;

      chargingCase.visible = true;
      caseShadow.mesh.visible = true;

      earbud.root.visible = true;
      earbud.setCutaway(false);
      const bob = Math.sin(t * 2.2) * 0.03;
      earbud.root.scale.setScalar(0.90);
      earbud.root.position.set(0.16, 1.02 + bob, 0.15);
      earbud.root.rotation.set(0.04, lerp(-0.18, 0.22, smoothstep(0.0, 4.0, local)), 0.03);
      earbud.aura.setReveal(smoothstep(0.15, 0.95, local));

      budShadow.mesh.visible = true;
      budShadow.syncTo(0.16, 0.28 + bob, 0.15);

      // Both red engine wave & cyan anti-noise wave meet in mid-air -> calm 0 dB equilibrium!
      waveRed.group.visible = true;
      waveRed.group.position.set(-0.62, 1.08, 0.22);
      waveRed.group.scale.set(0.42, 0.58, 1.0);
      waveRed.update(t, { amp: 0.20, freq: 6.2, speed: 6.0, flatAfterX: 0.65 });

      waveCyan.group.visible = true;
      waveCyan.group.position.set(-0.62, 1.08, 0.24);
      waveCyan.group.scale.set(0.42, 0.58, 1.0);
      waveCyan.update(t, { amp: 0.20, freq: 6.2, phaseOffset: Math.PI, speed: 6.0, flatAfterX: 0.65 });

      const pull = smoothstep(0.0, 3.8, local);
      setCam(lerp(0.28, 0.52, pull), lerp(1.75, 2.02, pull), lerp(5.95, 6.45, pull), 0.0, 0.98, -0.15, 34);
    }
  }

  // =========================================================================
  // KINETIC OVERLAYS & WORD-SYNCED SUBTITLES (9:16 Safe Margins)
  // =========================================================================
  function getOverlay(t) {
    // Beat 1a (0.00 - 2.70s)
    if (t < 2.70) {
      return {
        rich: true,
        kineticTitle: t >= 0.35 ? { text: 'BLOCK SOUND?', color: '#FFD43B', t, startTime: 0.35, yPct: 14, sizePx: 94 } : null,
        badges: t >= 1.15 ? [{ type: 'x', xPct: 50, yPct: 14, sizePx: 230, scale: easeOutBack(smoothstep(1.15, 1.45, t)) }] : [],
        subtitle: "earphones don't actually block sound",
        subtitleYPct: 77
      };
    }

    // Beat 1b (2.70 - 6.65s)
    if (t < 6.65) {
      return {
        rich: true,
        kineticTitle: { text: 'MORE SOUND!', color: '#29C7F2', t, startTime: 2.85, yPct: 14, sizePx: 102 },
        subtitle: 'they blast MORE sound to erase it',
        subtitleYPct: 77
      };
    }

    // Beat 2 (6.65 - 12.65s)
    if (t < 12.65) {
      return {
        rich: true,
        kineticTitle: { text: 'OUTER MIC', color: '#FFD43B', t, startTime: 7.10, yPct: 14, sizePx: 104 },
        subtitle: t < 10.65 ? 'a tiny mic listens to engine noise' : 'before it even reaches your ear',
        subtitleYPct: 77
      };
    }

    // Beat 3 (12.65 - 20.85s)
    if (t < 20.85) {
      const flipped = t >= 16.35;
      return {
        rich: true,
        kineticTitle: flipped
          ? { text: 'ANTI-NOISE', color: '#29C7F2', t, startTime: 16.40, yPct: 14, sizePx: 102 }
          : { text: 'DSP CHIP', color: '#49A668', t, startTime: 13.00, yPct: 14, sizePx: 108 },
        subtitle: flipped ? 'and flips it into an anti-noise mirror' : 'a fast chip reads it in microseconds',
        subtitleYPct: 77
      };
    }

    // Beat 4 (20.85 - 27.45s)
    if (t < 27.45) {
      const flat = t >= 24.30;
      return {
        rich: true,
        kineticTitle: flat
          ? { text: '+1 - 1 = 0', color: '#29C7F2', t, startTime: 24.35, yPct: 14, sizePx: 112 }
          : { text: 'COLLISION', color: '#FF4B3A', t, startTime: 21.25, yPct: 14, sizePx: 102 },
        subtitle: flat ? 'canceling out into pure flat silence' : 'when a peak collides with a valley',
        subtitleYPct: 77
      };
    }

    // Beat 5 (27.45 - 32.75s)
    if (t < 32.75) {
      const voice = t >= 30.15;
      return {
        rich: true,
        kineticTitle: voice
          ? { text: 'SUDDEN VOICE', color: '#FFD43B', t, startTime: 30.20, yPct: 14, sizePx: 92 }
          : { text: 'STEADY HUM', color: '#49A668', t, startTime: 27.65, yPct: 14, sizePx: 98 },
        subtitle: voice ? 'sudden voices change too fast' : 'best on steady hums like plane engines',
        subtitleYPct: 77
      };
    }

    // Beat 6 (32.75 - 37.00s)
    return {
      rich: true,
      kineticTitle: { text: 'TWO WAVES', color: '#29C7F2', t, startTime: 33.10, yPct: 14, sizePx: 102 },
      subtitle: t < 34.25 ? "silence isn't empty" : 'two loud waves fighting to a draw',
      subtitleYPct: 77
    };
  }

  // 12-Panel Deep Audit QA Keyframes covering EVERY beat & mid-beat transition at native 1080x1920
  const qaShots = [
    { name: 'B01_BlockMyth', frame: Math.round(1.65 * 30) },
    { name: 'B01_MoreSound', frame: Math.round(4.65 * 30) },
    { name: 'B02_OuterMic', frame: Math.round(9.40 * 30) },
    { name: 'B03_CutawayDSP', frame: Math.round(14.50 * 30) },
    { name: 'B03_AntiNoiseFlip', frame: Math.round(18.60 * 30) },
    { name: 'B04_PeakValley', frame: Math.round(22.10 * 30) },
    { name: 'B04_CollideSpark', frame: Math.round(24.30 * 30) },
    { name: 'B04_ZeroSilence', frame: Math.round(26.20 * 30) },
    { name: 'B05_EngineHum', frame: Math.round(28.80 * 30) },
    { name: 'B05_SuddenVoice', frame: Math.round(31.40 * 30) },
    { name: 'B06_TwoWaves', frame: Math.round(34.60 * 30) },
    { name: 'B06_FinaleHold', frame: Math.round(36.30 * 30) }
  ];

  return {
    update,
    getOverlay,
    qaShots,
    qaCameras: [],
    readyPromise: Promise.resolve()
  };
}

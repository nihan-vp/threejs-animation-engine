import * as THREE from 'three';
import {
  createToonMaterial,
  createMetallicToonMaterial,
  createCADHatchMaterial,
  createSilhouetteAura
} from '../core/ToonStyle.js';
import { createExtrudedCADPart } from './SuppressorProps.js';

/**
 * Shared @nihanvp × Starlight Casebook ANC Earphone Material Palette
 */
export function createAncMaterials() {
  return {
    shellWhite: createToonMaterial('#F5F7FA', {
      shadowColor: '#CFD8E3',
      specStrength: 0.32,
      threshold: 0.14
    }),
    shellHatch: createCADHatchMaterial('steel', {
      baseColor: '#EEF3F8',
      stripeColor: '#CBD6E2'
    }),
    siliconeTip: createToonMaterial('#E4ECF2', {
      shadowColor: '#B8C6D4',
      specStrength: 0.22,
      threshold: 0.16
    }),
    darkMesh: createMetallicToonMaterial('#2B323C', {
      shadowColor: '#181D24',
      specColor: '#7B8A9C',
      shadowThreshold: 0.14,
      specThreshold: 0.96,
      specStrength: 0.42
    }),
    steel: createMetallicToonMaterial('#BCC9D8', {
      shadowColor: '#8B9CAE',
      specColor: '#F5FAFF',
      shadowThreshold: 0.14,
      specThreshold: 0.965,
      specStrength: 0.56
    }),
    pcbGreen: createToonMaterial('#49A668', {
      shadowColor: '#317A4A',
      specStrength: 0.18,
      threshold: 0.14
    }),
    gold: createMetallicToonMaterial('#F4C444', {
      shadowColor: '#C49322',
      specColor: '#FFF5C4',
      shadowThreshold: 0.14,
      specThreshold: 0.96,
      specStrength: 0.58
    }),
    copper: createMetallicToonMaterial('#DF6A38', {
      shadowColor: '#A9461E',
      specColor: '#FFD6C2',
      shadowThreshold: 0.14,
      specThreshold: 0.96,
      specStrength: 0.55
    }),
    batteryBlue: createToonMaterial('#5AAEF8', {
      shadowColor: '#3882C9',
      specStrength: 0.30,
      threshold: 0.14
    }),
    noiseRed: createToonMaterial('#FF4B3A', {
      shadowColor: '#CC2B1D',
      specStrength: 0.35,
      threshold: 0.14
    }),
    antiCyan: createToonMaterial('#29C7F2', {
      shadowColor: '#168FB8',
      specStrength: 0.40,
      threshold: 0.14
    }),
    voiceYellow: createToonMaterial('#FFD43B', {
      shadowColor: '#D6A41C',
      specStrength: 0.32,
      threshold: 0.14
    }),
    cavityInner: createToonMaterial('#5D6B7A', {
      shadowColor: '#3E4A57',
      specStrength: 0.08,
      side: THREE.DoubleSide
    })
  };
}

/**
 * Crisp 3D Floating Technical Callout Badge (Starlight Casebook style: "85 dB", "180° FLIP", "@nihanvp DSP")
 */
export function createCalloutPlate(text, options = {}) {
  const bg = options.bg || '#FFFFFF';
  const border = options.border || '#1E242C';
  const color = options.color || '#1E242C';
  const w = options.width || 0.78;
  const h = options.height || 0.24;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  // Rounded pill background
  const r = 34;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(10, 10, 492, 140, r);
  ctx.fill();

  ctx.strokeStyle = border;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.roundRect(10, 10, 492, 140, r);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.font = '900 66px "Baloo", "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 84);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
  );
  mesh.userData.noInk = true;
  return mesh;
}

/**
 * Hero Wireless ANC Earphone (Solid Exterior + True +45-deg Hatched CAD Cutaway!)
 * Oriented with:
 * - Outer microphone grille facing LEFT (-X)
 * - Silicone ear tip facing RIGHT (+X)
 * - Stem pointing DOWN (-Y)
 * Origin (0,0,0) = center of acoustic head; stem bottom sits at y = -0.92
 */
export function createAncEarbudHero(mats = createAncMaterials()) {
  const root = new THREE.Group();
  root.name = 'AncEarbudHero';

  // =========================================================================
  // 1. SOLID EXTERIOR GROUP (Beats 1, 2, 6)
  // =========================================================================
  const solidGroup = new THREE.Group();

  // Main sculpted acoustic head housing
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), mats.shellWhite);
  head.scale.set(1.16, 1.0, 0.94);
  solidGroup.add(head);

  // Tapered nozzle neck + soft flared silicone ear tip pointing RIGHT (+X)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.24, 24), mats.darkMesh);
  neck.rotation.z = -Math.PI / 2;
  neck.position.set(0.46, 0.0, 0.0);
  solidGroup.add(neck);

  const tipPts = [
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.24, 0.02),
    new THREE.Vector2(0.27, 0.14),
    new THREE.Vector2(0.20, 0.28),
    new THREE.Vector2(0.11, 0.30),
    new THREE.Vector2(0.09, 0.05)
  ];
  const earTip = new THREE.Mesh(new THREE.LatheGeometry(tipPts, 28), mats.siliconeTip);
  earTip.rotation.z = -Math.PI / 2;
  earTip.position.set(0.50, 0.0, 0.0);
  solidGroup.add(earTip);

  // Sleek tapered stem pointing DOWN (-Y)
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.105, 0.78, 24), mats.shellWhite);
  stem.position.set(-0.08, -0.52, 0.0);
  stem.rotation.z = -0.06;
  solidGroup.add(stem);

  // Metallic charging contact ring + rounded cap at bottom of stem
  const stemRing = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.105, 0.06, 24), mats.steel);
  stemRing.position.set(-0.10, -0.89, 0.0);
  stemRing.rotation.z = -0.06;
  solidGroup.add(stemRing);

  const stemTip = new THREE.Mesh(new THREE.SphereGeometry(0.104, 20, 14), mats.shellWhite);
  stemTip.position.set(-0.105, -0.92, 0.0);
  solidGroup.add(stemTip);

  // Force-sensor touch indent strip on front of stem
  const sensor = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, 0.024), mats.steel);
  sensor.position.set(-0.08, -0.54, 0.112);
  solidGroup.add(sensor);

  // Recessed Black Outer Feedforward Microphone Grille (Hero focus of Beat 2!)
  const micRim = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.045, 24), mats.gold);
  micRim.rotation.z = Math.PI / 2;
  micRim.position.set(-0.46, 0.04, 0.0);
  solidGroup.add(micRim);

  const micGrille = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.122, 0.052, 24), mats.darkMesh);
  micGrille.rotation.z = Math.PI / 2;
  micGrille.position.set(-0.465, 0.04, 0.0);
  solidGroup.add(micGrille);

  // Top secondary acoustic vent grille
  const topVent = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.09), mats.darkMesh);
  topVent.position.set(0.02, 0.415, 0.0);
  solidGroup.add(topVent);

  // Glowing Cyan ANC Status LED indicator on front-left of head
  const ledMat = new THREE.MeshBasicMaterial({ color: '#29F0FF' });
  const ancLed = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), ledMat);
  ancLed.position.set(-0.22, 0.16, 0.34);
  ancLed.userData.noInk = true;
  solidGroup.add(ancLed);

  root.add(solidGroup);

  // =========================================================================
  // 2. TRUE +45-DEG HATCHED CAD CUTAWAY GROUP (Beat 3 — Inside the Earbud!)
  // =========================================================================
  const cutGroup = new THREE.Group();
  cutGroup.visible = false;

  // Back concave interior housing bowl
  const backHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.41, 28, 20, Math.PI, Math.PI),
    mats.cavityInner
  );
  backHead.scale.set(1.16, 1.0, 0.92);
  backHead.position.z = -0.04;
  cutGroup.add(backHead);

  const backStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.105, 0.78, 20, 1, true, Math.PI, Math.PI),
    mats.cavityInner
  );
  backStem.position.set(-0.08, -0.52, -0.07);
  backStem.rotation.z = -0.06;
  cutGroup.add(backStem);

  // Extruded +45-deg hatched CAD outer cutaway wall around head & stem!
  const shellOuter = new THREE.Shape();
  shellOuter.absellipse(0, 0, 0.48, 0.42, -Math.PI * 0.32, Math.PI * 1.40, false, 0);
  shellOuter.lineTo(-0.21, -0.92);
  shellOuter.lineTo(0.04, -0.92);
  shellOuter.lineTo(0.08, -0.36);
  shellOuter.closePath();

  const shellInner = new THREE.Path();
  shellInner.absellipse(0, 0, 0.40, 0.34, -Math.PI * 0.30, Math.PI * 1.38, false, 0);
  shellInner.lineTo(-0.15, -0.84);
  shellInner.lineTo(-0.02, -0.84);
  shellInner.lineTo(0.02, -0.32);
  shellInner.closePath();
  shellOuter.holes.push(shellInner);

  cutGroup.add(createExtrudedCADPart(shellOuter, 0.12, mats.shellWhite, mats.shellHatch, 2.2).group);

  // Silicone ear tip half-cutaway on right (+X)
  const cutTip = new THREE.Mesh(
    new THREE.LatheGeometry(tipPts, 24, Math.PI, Math.PI),
    mats.siliconeTip
  );
  cutTip.rotation.z = -Math.PI / 2;
  cutTip.position.set(0.50, 0.0, 0.0);
  cutGroup.add(cutTip);

  // INTERNAL 1: Gold Feedforward Outer Microphone Capsule (left side, x = -0.34)
  const micCapsule = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.08, 20), mats.gold);
  micCapsule.rotation.z = Math.PI / 2;
  micCapsule.position.set(-0.34, 0.04, -0.04);
  cutGroup.add(micCapsule);

  const micCore = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.09, 16), mats.darkMesh);
  micCore.rotation.z = Math.PI / 2;
  micCore.position.set(-0.35, 0.04, -0.04);
  cutGroup.add(micCore);

  // INTERNAL 2: Green PCB Board + Glowing @nihanvp DSP Microchip (center!)
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.30, 0.04), mats.pcbGreen);
  pcb.position.set(-0.05, 0.04, -0.05);
  cutGroup.add(pcb);

  const chipCanvas = document.createElement('canvas');
  chipCanvas.width = 256;
  chipCanvas.height = 256;
  const cCtx = chipCanvas.getContext('2d');
  cCtx.fillStyle = '#1D242E';
  cCtx.fillRect(0, 0, 256, 256);
  cCtx.strokeStyle = '#29C7F2';
  cCtx.lineWidth = 10;
  cCtx.strokeRect(14, 14, 228, 228);
  cCtx.fillStyle = '#FFD43B';
  cCtx.font = '900 62px "Baloo", sans-serif';
  cCtx.textAlign = 'center';
  cCtx.textBaseline = 'middle';
  cCtx.fillText('DSP', 128, 102);
  cCtx.fillStyle = '#29F0FF';
  cCtx.font = '800 32px "DM Sans", sans-serif';
  cCtx.fillText('@nihanvp', 128, 174);
  const chipTex = new THREE.CanvasTexture(chipCanvas);
  chipTex.colorSpace = THREE.SRGBColorSpace;

  const dspChip = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.20, 0.055),
    [
      mats.darkMesh, mats.darkMesh, mats.darkMesh, mats.darkMesh,
      new THREE.MeshBasicMaterial({ map: chipTex }),
      mats.darkMesh
    ]
  );
  dspChip.position.set(-0.05, 0.04, -0.02);
  cutGroup.add(dspChip);

  // Gold solder pins around DSP chip
  for (let p = -1; p <= 1; p++) {
    for (const side of [-1, 1]) {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.02), mats.gold);
      pin.position.set(-0.05 + side * 0.125, 0.04 + p * 0.058, -0.025);
      cutGroup.add(pin);
    }
  }

  // INTERNAL 3: Copper Voice-Coil + Speaker Diaphragm Driver (right side, x = +0.26)
  const magnet = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.075, 22), mats.steel);
  magnet.rotation.z = Math.PI / 2;
  magnet.position.set(0.24, 0.0, -0.04);
  cutGroup.add(magnet);

  const voiceCoil = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 22), mats.copper);
  voiceCoil.rotation.z = Math.PI / 2;
  voiceCoil.position.set(0.32, 0.0, -0.04);
  cutGroup.add(voiceCoil);

  const diaphragm = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.09, 22), mats.antiCyan);
  diaphragm.rotation.z = -Math.PI / 2;
  diaphragm.position.set(0.40, 0.0, -0.04);
  cutGroup.add(diaphragm);

  // INTERNAL 4: Silver-Blue Li-Ion Stem Battery (inside stem!)
  const battery = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.46, 18), mats.batteryBlue);
  battery.position.set(-0.08, -0.56, -0.04);
  battery.rotation.z = -0.06;
  cutGroup.add(battery);

  const battCap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 14), mats.gold);
  battCap.position.set(-0.065, -0.32, -0.04);
  cutGroup.add(battCap);

  root.add(cutGroup);

  // =========================================================================
  // 3. 2-LAYER EXTERNAL SILHOUETTE AURA (Cyan/Gold Hero Glow)
  // =========================================================================
  const auraSrc = new THREE.Group();
  const aHead = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), mats.shellWhite);
  aHead.scale.set(1.16, 1.0, 0.94);
  auraSrc.add(aHead);
  const aStem = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.105, 0.78, 18), mats.shellWhite);
  aStem.position.set(-0.08, -0.52, 0.0);
  aStem.rotation.z = -0.06;
  auraSrc.add(aStem);

  const aura = createSilhouetteAura(auraSrc, {
    innerColor: '#6EEBFF',
    outerColor: '#29C7F2',
    innerOffset: 0.04,
    outerOffset: 0.11,
    minY: -1.0,
    maxY: 0.55
  });
  aura.setReveal(0);
  root.add(aura.group);

  function setCutaway(enabled) {
    solidGroup.visible = !enabled;
    cutGroup.visible = enabled;
  }

  return { root, solidGroup, cutGroup, dspChip, voiceCoil, diaphragm, ancLed, aura, setCutaway };
}

/**
 * Cute Cel-Shaded Open Wireless Charging Case (sits on tray table / desk)
 */
export function createChargingCase(mats = createAncMaterials()) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.24), mats.shellWhite);
  body.position.y = 0.22;
  g.add(body);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.24), mats.shellWhite);
  lid.position.set(0, 0.52, -0.10);
  lid.rotation.x = -0.68;
  g.add(lid);

  const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.04), mats.steel);
  hinge.position.set(0, 0.44, -0.12);
  g.add(hinge);

  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 10, 8),
    new THREE.MeshBasicMaterial({ color: '#45E06C' })
  );
  led.position.set(0, 0.28, 0.125);
  led.userData.noInk = true;
  g.add(led);

  return g;
}

/**
 * Animated 3D Sound Wave Ribbon (Instanced glowing segments + peaks/valleys!)
 * Supports smooth sine waves, 180-deg inverted anti-noise mirrors, flatline 0 dB collapse,
 * AND erratic jagged speech waves!
 */
export function createAnimatedWaveTrack(options = {}) {
  const count = options.count || 64;
  const length = options.length || 2.4;
  const color = options.color || '#FF4B3A';
  const radius = options.radius || 0.034;

  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color) });
  const geo = new THREE.SphereGeometry(radius, 12, 10);
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.userData.noInk = true;
  group.add(mesh);

  const dummy = new THREE.Object3D();

  /**
   * @param {number} t - current time
   * @param {object} cfg - { amp, freq, phaseOffset, speed, cancelX, erratic, flatAfterX, reveal }
   */
  function update(t, cfg = {}) {
    const amp = cfg.amp !== undefined ? cfg.amp : 0.26;
    const freq = cfg.freq !== undefined ? cfg.freq : 5.2;
    const phaseOffset = cfg.phaseOffset || 0;
    const speed = cfg.speed !== undefined ? cfg.speed : 6.0;
    const flatAfterX = cfg.flatAfterX !== undefined ? cfg.flatAfterX : 99;
    const erratic = !!cfg.erratic;
    const reveal = cfg.reveal !== undefined ? cfg.reveal : 1.0;

    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      if (u > reveal) {
        dummy.scale.setScalar(0.0001);
        dummy.position.set(0, -10, 0);
      } else {
        const x = (u - 0.5) * length;
        let localAmp = amp;
        if (x > flatAfterX) {
          const fade = Math.max(0, 1 - (x - flatAfterX) / 0.22);
          localAmp *= fade;
        }
        let y = 0;
        if (erratic) {
          y = (
            Math.sin(x * freq * 1.4 - t * speed + phaseOffset) * 0.55 +
            Math.sin(x * freq * 3.1 - t * speed * 1.7) * 0.35 +
            Math.cos(x * freq * 5.3 + t * speed * 0.9) * 0.22
          ) * localAmp;
        } else {
          y = Math.sin(x * freq - t * speed + phaseOffset) * localAmp;
        }
        dummy.position.set(x, y, 0);
        // Subtle Starlight-style energy bead pulse every 8th node
        const pulse = (i % 8 === 0) ? 1.38 : 1.0;
        dummy.scale.setScalar(pulse);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  return { group, mesh, update };
}

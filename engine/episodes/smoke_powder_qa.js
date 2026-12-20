import * as THREE from 'three';
import { createToonMaterial } from '../core/ToonStyle.js';
import { createComicTileTexture, createWatercolorWallTexture } from '../core/TextureFactory.js';
import { createRealSmoke, createRealPowder } from '../core/VolumetricFX.js';
import { createComicStove, createComicSinkCabinet } from '../world/PropFactory.js';

export const episodeMeta = {
  title: 'Real Smoke & Powder VolumetricFX 6-Panel QA',
  fps: 24,
  durationSec: 6
};

export function createEpisode(engine) {
  const { scene } = engine;
  scene.background = new THREE.Color('#B59FE2');

  const floorTex = createComicTileTexture({ baseColor: '#CE7B49', groutColor: '#5C301A', cols: 8, rows: 8 });
  floorTex.repeat.set(14, 4);
  const wallTex = createWatercolorWallTexture({ baseColor: '#C2B3D8', blobColor: '#9885B8', highlightColor: '#E1D8F0' });
  wallTex.repeat.set(8, 2);

  // 6 studio bays at x = 0, 5, 10, 15, 20, 25
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 12),
    createToonMaterial('#FFFFFF', { map: floorTex })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(12.5, 0, 0);
  floor.receiveShadow = true;
  scene.add(floor);

  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 9),
    createToonMaterial('#FFFFFF', { map: wallTex })
  );
  backWall.position.set(12.5, 4.5, -2.2);
  scene.add(backWall);

  const baseboard = new THREE.Mesh(
    new THREE.BoxGeometry(42, 0.14, 0.06),
    createToonMaterial('#F2E9DC')
  );
  baseboard.position.set(12.5, 0.07, -2.17);
  scene.add(baseboard);

  // BAY 1 (x = 0): Kitchen Burn Smoke curling off Stove
  const stove1 = createComicStove('#D95338');
  stove1.position.set(0, 0, -0.35);
  scene.add(stove1);
  const pan1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.07, 18), createToonMaterial('#2A3038'));
  pan1.position.set(-0.20, 0.96, -0.20);
  scene.add(pan1);
  const burnSmoke = createRealSmoke({ preset: 'kitchenBurn', position: [-0.20, 0.99, -0.20] });
  scene.add(burnSmoke);

  // BAY 2 (x = 5): Delicate Hot Steam rising from pot on stove + sink
  const stove2 = createComicStove('#D95338');
  stove2.position.set(4.55, 0, -0.35);
  scene.add(stove2);
  const sink2 = createComicSinkCabinet('#3C6E9C');
  sink2.position.set(5.65, 0, -0.35);
  scene.add(sink2);
  const pot2 = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.22, 18), createToonMaterial('#CFD9E3'));
  pot2.position.set(4.75, 1.02, -0.20);
  scene.add(pot2);
  const steam = createRealSmoke({ preset: 'steam', position: [4.75, 1.13, -0.20], opacity: 0.56 });
  scene.add(steam);

  // BAY 3 (x = 10): Explosion Smoke Plume with hot core
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), createToonMaterial('#B37444'));
  crate.position.set(10, 0.275, -0.2);
  scene.add(crate);
  const blast = createRealSmoke({ preset: 'explosion', position: [10, 0.55, -0.2], floorY: 0.05 });
  scene.add(blast);

  // BAY 4 (x = 15): Flour Powder Explosion on Wooden Table (Aerosol + 820 Grains + Settling Decal!)
  const table = new THREE.Group();
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.85), createToonMaterial('#8A552C'));
  tableTop.position.set(0, 0.72, 0);
  table.add(tableTop);
  for (const [lx, lz] of [[-0.56, -0.32], [0.56, -0.32], [-0.56, 0.32], [0.56, 0.32]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.70, 10), createToonMaterial('#6B3F1E'));
    leg.position.set(lx, 0.35, lz);
    table.add(leg);
  }
  table.position.set(15.0, 0, -0.1);
  scene.add(table);
  const flour = createRealPowder({ preset: 'flour', position: [15.0, 0.92, -0.1], floorY: 0.755 });
  scene.add(flour);

  // BAY 5 (x = 20): Vibrant Holi Multi-Color Powder Blast
  const holi = createRealPowder({ preset: 'holi', position: [20.0, 0.85, -0.1], floorY: 0.01 });
  scene.add(holi);

  // BAY 6 (x = 25): Heavy Dry-Ice Floor Fog + Ground Dust Kick-up
  const cauldron = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.42, 18), createToonMaterial('#2A3038'));
  cauldron.position.set(25.0, 0.21, -0.25);
  scene.add(cauldron);
  const dryIce = createRealSmoke({ preset: 'dryIce', position: [25.0, 0.44, -0.25], floorY: 0.08 });
  const dust = createRealPowder({ preset: 'dust', position: [25.0, 0.12, 0.35], floorY: 0.01 });
  scene.add(dryIce, dust);

  const qaCameras = [
    { label: '1. Kitchen Burn Smoke',  frame: 24,  pos: [0.35, 1.55, 3.25],  target: [-0.1, 1.25, -0.25] },
    { label: '2. Hot Cooking Steam',   frame: 36,  pos: [5.10, 1.60, 3.10],  target: [4.95, 1.25, -0.25] },
    { label: '3. Explosion Plume',     frame: 52,  pos: [10.35, 1.55, 3.85], target: [10.0, 1.15, -0.20] },
    { label: '4. Flour Powder Burst',  frame: 76,  pos: [15.35, 1.55, 2.85], target: [15.0, 1.05, -0.10] },
    { label: '5. Holi Color Powder',   frame: 98,  pos: [20.30, 1.55, 3.55], target: [20.0, 1.05, -0.10] },
    { label: '6. Dry-Ice Fog + Dust',  frame: 124, pos: [25.35, 1.45, 3.30], target: [25.0, 0.55, -0.05] }
  ];

  const bayLabels = [
    { word: 'BURN',  label: 'KITCHEN SMOKE' },
    { word: 'STEAM', label: 'HOT STEAM' },
    { word: 'BOOM!', label: 'EXPLOSION SMOKE' },
    { word: 'FLOUR', label: 'FLOUR POWDER' },
    { word: 'HOLI!', label: 'COLOR POWDER' },
    { word: 'FOG',   label: 'DRY ICE + DUST' }
  ];

  function update(t) {
    burnSmoke.update(t);
    steam.update(t);
    blast.play(t, 1.85);   // Mid-burst right at frame 52 (t = 2.17s -> dt = 0.32s)
    flour.play(t, 2.70);   // Mid-burst + settling right at frame 76 (t = 3.17s -> dt = 0.47s)
    holi.play(t, 3.65);    // Mid-burst right at frame 98 (t = 4.08s -> dt = 0.43s)
    dryIce.update(t);
    dust.play(t, 4.75);    // Mid-burst right at frame 124 (t = 5.17s -> dt = 0.42s)
  }

  function getOverlay(t) {
    const f = Math.round(t * episodeMeta.fps);
    let idx = 0;
    if (f >= 112) idx = 5;
    else if (f >= 88) idx = 4;
    else if (f >= 64) idx = 3;
    else if (f >= 44) idx = 2;
    else if (f >= 30) idx = 1;
    const item = bayLabels[idx];
    return {
      word: item.word,
      labels: [{ text: item.label, xPct: 50, yPct: 11, color: '#FFD43B', rotateDeg: -2.5, sizePx: 62 }]
    };
  }

  return { update, qaCameras, getOverlay, readyPromise: Promise.resolve() };
}

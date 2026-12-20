import * as THREE from 'three';
import { createToonMaterial } from './ToonStyle.js';

function hash01(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * @codebruh-style Smooth Ink-Outlined 3D Drop-Impact Dust Puffs.
 * Uses smooth high-segment spheres (zero low-poly faceting) clustered cleanly
 * along the floor contact points with varied puff + tiny droplet sizes.
 */
export function createImpactDust(options = {}) {
  const count = options.count || 16;
  const color = options.color || '#D8D1C4';
  const duration = options.duration || 0.42;
  const spread = options.spread || 0.34;
  const maxRadius = options.maxRadius || 0.044;
  const seed = options.seed || 17;

  const group = new THREE.Group();
  group.name = 'ImpactDustBurst';

  const geo = new THREE.SphereGeometry(1, 16, 12);
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: 0.88,
    metalness: 0.0
  });

  const puffs = [];
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.visible = false;
    group.add(mesh);

    const side = i % 2 === 0 ? -1 : 1;
    const isHeroPuff = (i % 4) < 2;
    const angle = (side === -1 ? Math.PI : 0) + (hash01(seed + i * 3.1) - 0.5) * 1.15;
    const dist = spread * (isHeroPuff ? (0.35 + hash01(seed + i * 7.3) * 0.45) : (0.65 + hash01(seed + i * 7.3) * 0.55));
    const hop = isHeroPuff
      ? (0.02 + hash01(seed + i * 11.7) * 0.05)
      : (0.04 + hash01(seed + i * 11.7) * 0.08);
    const baseR = maxRadius * (isHeroPuff
      ? (0.72 + hash01(seed + i * 5.9) * 0.42)
      : (0.28 + hash01(seed + i * 5.9) * 0.32));
    const delay = hash01(seed + i * 13.3) * 0.035;

    puffs.push({
      mesh,
      dirX: Math.cos(angle),
      dirZ: Math.sin(angle) * 0.48,
      dist,
      hop,
      baseR,
      delay
    });
  }

  function update(ageSec, contactOffsets = [[0, 0, 0]]) {
    if (ageSec < 0 || ageSec > duration) {
      group.visible = false;
      return;
    }
    group.visible = true;

    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      const u = (ageSec - p.delay) / Math.max(0.05, duration - p.delay);
      if (u <= 0 || u >= 1) {
        p.mesh.visible = false;
        continue;
      }
      p.mesh.visible = true;

      const anchor = contactOffsets[i % contactOffsets.length];
      const travel = 1 - Math.pow(1 - u, 2.5);
      const yLift = Math.sin(u * Math.PI) * p.hop;
      const sc = u < 0.14
        ? (u / 0.14)
        : Math.pow(1 - (u - 0.14) / 0.86, 1.45);
      const r = Math.max(0.002, p.baseR * sc);

      p.mesh.position.set(
        anchor[0] + p.dirX * p.dist * travel,
        anchor[1] + r * 0.82 + yLift,
        anchor[2] + p.dirZ * p.dist * travel
      );
      p.mesh.scale.setScalar(r);
    }
  }

  return { group, update, duration };
}

/**
 * 3D Ink-Outlined 8-Point Comic Lock-Up Spark Star.
 */
export function createComicSpark3D(options = {}) {
  const outerR = options.outerR || 0.13;
  const innerR = options.innerR || 0.046;
  const points = options.points || 8;
  const color = options.color || '#FFE047';

  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false });
  geo.center();

  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color) });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ComicSpark3D';
  mesh.visible = false;

  function update(ageSec, duration = 0.22) {
    if (ageSec < 0 || ageSec > duration) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    const u = ageSec / duration;
    const sc = u < 0.3 ? (u / 0.3) * 1.12 : 1.12 * (1 - (u - 0.3) / 0.7);
    mesh.scale.setScalar(Math.max(0.01, sc));
    mesh.rotation.z = u * 0.4;
  }

  return { mesh, update };
}

import * as THREE from 'three';

function hash01(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * @codebruh-style Granular Gunpowder & Expanding Glowing Gas-Sphere Simulation.
 * - Uses crisp ink-outlined InstancedMesh spheres so every single pellet & gas sphere
 *   gets a clean black vector outline (matching study_sheet_1 #053-077 & study_sheet_2 #137-149).
 * - Supports 3 deterministic modes:
 *   1. `updatePour(progress01)`: dark charcoal pellets pour from above & stack inside the brass cavity.
 *   2. `updateFloorTrail(burnX)`: dark pellets laid in a trail on the workbench, vanishing as flame passes.
 *   3. `updateGasIgnition(ignite01)`: packed pellets inside cavity morph into expanding glowing
 *      yellow/orange/red pressurized gas spheres!
 */
export function createGunpowderSim(options = {}) {
  const count = options.count || 160;
  const pelletRadius = options.pelletRadius || 0.032;
  const seed = options.seed || 77;

  const geo = new THREE.SphereGeometry(1, 12, 10);
  // Crisp flat-lit instanced color material (per-instance color via setColorAt)
  const mat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.name = 'GunpowderSim';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const dummy = new THREE.Object3D();
  const cDark1 = new THREE.Color('#40464E');
  const cDark2 = new THREE.Color('#535A64');
  const cGasYellow = new THREE.Color('#FFE44D');
  const cGasOrange = new THREE.Color('#FF8B24');
  const cGasRed = new THREE.Color('#ED462B');
  const tmpCol = new THREE.Color();

  // Precompute deterministic packed positions inside the 9mm cutaway cavity (y: 0.30..0.72, x: -0.18..0.18)
  const slots = [];
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / 14);
    const fracY = Math.min(1, row / 11);
    const y = 0.315 + fracY * 0.34 + (hash01(seed + i * 2.1) - 0.5) * 0.03;
    const maxR = y < 0.35 ? 0.14 : 0.185;
    const x = (hash01(seed + i * 5.7) * 2 - 1) * maxR;
    const z = -0.02 - hash01(seed + i * 9.3) * 0.11;
    const r = pelletRadius * (0.78 + hash01(seed + i * 11.1) * 0.42);
    const dropOrder = i / count;
    const gasColorIdx = i % 3;
    slots.push({ x, y, z, r, dropOrder, gasColorIdx });
  }

  function updatePour(progress01) {
    const p = Math.max(0, Math.min(1.25, progress01));
    for (let i = 0; i < count; i++) {
      const s = slots[i];
      const localT = (p - s.dropOrder * 0.72) / 0.28;
      if (localT <= 0) {
        dummy.scale.setScalar(0.0001);
        dummy.position.set(0, -10, 0);
      } else if (localT < 1) {
        const fall = localT * localT;
        const startX = (hash01(seed + i * 17.3) - 0.5) * 0.12;
        const startY = 1.65 + hash01(seed + i * 19.1) * 0.25;
        dummy.position.set(
          startX + (s.x - startX) * localT,
          startY + (s.y - startY) * fall,
          s.z * localT
        );
        dummy.scale.setScalar(s.r);
      } else {
        dummy.position.set(s.x, s.y, s.z);
        dummy.scale.setScalar(s.r);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      tmpCol.copy(i % 2 === 0 ? cDark1 : cDark2);
      mesh.setColorAt(i, tmpCol);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  function updateGasIgnition(ignite01, timeSec = 0) {
    const u = Math.max(0, Math.min(1, ignite01));
    for (let i = 0; i < count; i++) {
      const s = slots[i];
      // Ignition wave sweeps bottom-to-top (from flash hole upward!)
      const localIgnite = Math.max(0, Math.min(1, (u * 1.45 - (s.y - 0.30) / 0.55)));
      const jx = Math.sin(timeSec * 18 + i * 1.7) * 0.015 * localIgnite;
      const jy = Math.cos(timeSec * 21 + i * 2.3) * 0.015 * localIgnite;

      // Expand into chunky overlapping pressurized gas spheres!
      const gasScale = s.r * (1.0 + localIgnite * (0.95 + hash01(seed + i * 3.7) * 0.75));
      dummy.position.set(s.x + jx, s.y + jy, s.z + localIgnite * 0.045);
      dummy.scale.setScalar(gasScale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      if (localIgnite > 0.15) {
        const targetCol = s.gasColorIdx === 0 ? cGasYellow : (s.gasColorIdx === 1 ? cGasOrange : cGasRed);
        tmpCol.copy(cDark1).lerp(targetCol, Math.min(1, localIgnite * 1.3));
      } else {
        tmpCol.copy(i % 2 === 0 ? cDark1 : cDark2);
      }
      mesh.setColorAt(i, tmpCol);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  function updateFloorTrail(startX, endX, burnFrontX, floorY = 0.0) {
    for (let i = 0; i < count; i++) {
      const frac = i / count;
      const x = startX + (endX - startX) * frac;
      if (x < burnFrontX) {
        dummy.scale.setScalar(0.0001);
        dummy.position.set(0, -10, 0);
      } else {
        const z = (hash01(seed + i * 4.3) - 0.5) * 0.14;
        const r = pelletRadius * (0.65 + hash01(seed + i * 6.1) * 0.45);
        const y = floorY + r * 0.8 + hash01(seed + i * 8.9) * 0.025;
        dummy.position.set(x, y, z);
        dummy.scale.setScalar(r);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      tmpCol.copy(i % 2 === 0 ? cDark1 : cDark2);
      mesh.setColorAt(i, tmpCol);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  return { mesh, updatePour, updateGasIgnition, updateFloorTrail };
}

/**
 * @codebruh-style Ink-Outlined 2-Layer Comic Deflagration Flame + Rising Grey Smoke Puffs
 * (study_sheet_1 #073–#077).
 */
export function createDeflagrationFlame() {
  const group = new THREE.Group();
  group.name = 'DeflagrationFlame';

  // Stylized jagged 3-tongue outer orange flame
  const outer = new THREE.Shape();
  outer.moveTo(-0.22, 0.0);
  outer.quadraticCurveTo(-0.26, 0.18, -0.14, 0.42);
  outer.lineTo(-0.08, 0.28);
  outer.quadraticCurveTo(-0.02, 0.54, 0.03, 0.62);
  outer.quadraticCurveTo(0.10, 0.44, 0.13, 0.30);
  outer.lineTo(0.20, 0.44);
  outer.quadraticCurveTo(0.28, 0.22, 0.22, 0.0);
  outer.closePath();

  const outerMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(outer, { depth: 0.035, bevelEnabled: false }),
    new THREE.MeshBasicMaterial({ color: '#FF7C1F' })
  );
  outerMesh.position.z = -0.0175;
  group.add(outerMesh);

  // Inner bright yellow core flame
  const inner = new THREE.Shape();
  inner.moveTo(-0.12, 0.02);
  inner.quadraticCurveTo(-0.13, 0.16, -0.05, 0.30);
  inner.lineTo(0.0, 0.22);
  inner.quadraticCurveTo(0.05, 0.34, 0.08, 0.38);
  inner.quadraticCurveTo(0.14, 0.18, 0.12, 0.02);
  inner.closePath();

  const innerMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(inner, { depth: 0.044, bevelEnabled: false }),
    new THREE.MeshBasicMaterial({ color: '#FFE44D' })
  );
  innerMesh.position.z = -0.022;
  innerMesh.userData.noInk = true;
  group.add(innerMesh);

  // Ink-outlined cel grey smoke cloud puffs drifting up & trailing behind flame
  const smokeGroup = new THREE.Group();
  const smokeGeo = new THREE.SphereGeometry(1, 14, 10);
  const smokeMat = new THREE.MeshStandardMaterial({ color: '#B8BBC0', roughness: 0.9 });
  const puffs = [];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(smokeGeo, smokeMat);
    smokeGroup.add(m);
    puffs.push({
      mesh: m,
      phase: i / 8,
      xOff: -0.05 + (hash01(51 + i * 3.1) - 0.5) * 0.26,
      zOff: (hash01(51 + i * 7.7) - 0.5) * 0.12,
      baseR: 0.075 + hash01(51 + i * 5.3) * 0.055
    });
  }
  group.add(smokeGroup);

  function update(t) {
    const sy = 1.0 + Math.sin(t * 24) * 0.11;
    const sx = 1.0 - Math.sin(t * 24) * 0.06;
    outerMesh.scale.set(sx, sy, 1);
    innerMesh.scale.set(sx, sy * 1.05, 1);

    for (const p of puffs) {
      const u = (t * 0.85 + p.phase) % 1;
      const sc = u < 0.2 ? (u / 0.2) : (1 - (u - 0.2) / 0.8);
      p.mesh.position.set(
        p.xOff - u * 0.14,
        0.34 + u * 0.62,
        p.zOff
      );
      p.mesh.scale.setScalar(Math.max(0.005, p.baseR * sc));
    }
  }

  return { group, update };
}

/**
 * Directional Primer Spark Cone (study_sheet_2 #117) blasting from flash hole into powder.
 */
export function createPrimerSparkCone() {
  const g = new THREE.Group();
  g.name = 'PrimerSparkCone';
  const matOrange = new THREE.MeshBasicMaterial({ color: '#FF8C1A' });
  const matYellow = new THREE.MeshBasicMaterial({ color: '#FFE64D' });

  const rays = [
    { angle: -0.35, len: 0.36, w: 0.055, mat: matOrange },
    { angle: -0.14, len: 0.46, w: 0.065, mat: matYellow },
    { angle: 0.05,  len: 0.50, w: 0.070, mat: matYellow },
    { angle: 0.24,  len: 0.40, w: 0.060, mat: matOrange },
    { angle: 0.42,  len: 0.30, w: 0.048, mat: matOrange }
  ];

  for (const r of rays) {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(r.len * 0.45, r.w * 0.5);
    s.lineTo(r.len, 0);
    s.lineTo(r.len * 0.45, -r.w * 0.5);
    s.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false }), r.mat);
    m.rotation.z = r.angle;
    m.position.z = 0.02;
    g.add(m);
  }
  return g;
}

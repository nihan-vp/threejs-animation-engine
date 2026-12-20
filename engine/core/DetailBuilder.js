import * as THREE from 'three';
import { createToonMaterial } from './ToonStyle.js';

export function addWhiskers(headGroup, length = 0.16, yOffset = -0.02, zOffset = 0.14) {
  const mat = new THREE.MeshBasicMaterial({ color: '#1E222B' });
  const sides = [-1, 1];
  const angles = [-0.14, 0.0, 0.14];

  for (const s of sides) {
    for (const a of angles) {
      const geo = new THREE.CylinderGeometry(0.0025, 0.0012, length, 5);
      geo.rotateZ(Math.PI / 2);
      const whisker = new THREE.Mesh(geo, mat);
      whisker.userData.noInk = true;
      whisker.position.set(s * (0.06 + length * 0.45), yOffset + a * 0.08, zOffset);
      whisker.rotation.y = -s * 0.22;
      whisker.rotation.z = s * a;
      headGroup.add(whisker);
    }
  }
}

export function addWingFeatherBlades(wingOuterGroup, color, count = 5) {
  const mat = createToonMaterial(color);
  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1);
    const len = 0.24 - t * 0.06;
    const geo = new THREE.BoxGeometry(len, 0.012, 0.048);
    const blade = new THREE.Mesh(geo, mat);
    blade.castShadow = true;
    blade.position.set(0.11 + len * 0.35, -i * 0.003, -0.045 + t * 0.09);
    blade.rotation.y = (t - 0.5) * 0.32;
    wingOuterGroup.add(blade);
  }
}

export function addCollarTag(neckGroup, radius = 0.11, collarColor = '#E63946', tagColor = '#FFD166') {
  const collarMat = createToonMaterial(collarColor);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.018, 8, 20), collarMat);
  collar.rotation.x = Math.PI / 2;
  neckGroup.add(collar);

  const tagMat = createToonMaterial(tagColor);
  const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 12), tagMat);
  tag.rotation.x = Math.PI / 2;
  tag.position.set(0, -0.022, radius + 0.015);
  neckGroup.add(tag);
}

export function createGlassPanel({ width = 1.6, height = 1.2, thickness = 0.04, tint = '#A8DADC' }) {
  const group = new THREE.Group();
  const glassMat = createToonMaterial(tint, { transparent: true, opacity: 0.34 });
  const pane = new THREE.Mesh(new THREE.BoxGeometry(width, height, thickness), glassMat);
  pane.userData.noInk = true;
  group.add(pane);

  // Diagonal reflection streak (NoInk)
  const streakMat = new THREE.MeshBasicMaterial({
    color: '#FFFFFF',
    transparent: true,
    opacity: 0.55
  });
  const streak = new THREE.Mesh(new THREE.BoxGeometry(0.06, height * 0.65, thickness + 0.004), streakMat);
  streak.rotation.z = 0.38;
  streak.position.set(-width * 0.18, 0, 0);
  streak.userData.noInk = true;
  group.add(streak);

  return group;
}

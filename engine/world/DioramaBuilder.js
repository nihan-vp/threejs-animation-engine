import * as THREE from 'three';
import { createToonMaterial, attachInkOutline } from '../core/ToonStyle.js';
import { createWoodPlankTexture, createWallTexture, applyWorldUVs } from '../core/TextureFactory.js';

export function createCutawayRoom(opts = {}) {
  const width = opts.width || 4.8;
  const depth = opts.depth || 4.8;
  const height = opts.height || 2.8;
  const cutawayWalls = new Set(opts.cutawayWalls || ['front', 'right']);

  const group = new THREE.Group();
  group.name = 'CutawayRoom';

  const floorTex = createWoodPlankTexture({ baseColor: opts.floorColor || '#C89D6C', seed: opts.seed || 7 });
  const floorMat = createToonMaterial('#FFFFFF', { map: floorTex });
  const floorGeo = new THREE.BoxGeometry(width, 0.16, depth);
  applyWorldUVs(floorGeo, 0.55);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.y = -0.08;
  floor.receiveShadow = true;
  group.add(floor);

  const wallTex = createWallTexture({ baseColor: opts.wallColor || '#EDF2F7', seed: (opts.seed || 7) + 11 });
  const wallMat = createToonMaterial('#FFFFFF', { map: wallTex });
  const trimMat = createToonMaterial(opts.trimColor || '#334155');
  const wallThick = 0.14;

  const addWall = (w, h, d, pos, trimPosY) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    applyWorldUVs(geo, 0.45);
    const mesh = new THREE.Mesh(geo, wallMat);
    mesh.position.set(...pos);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    group.add(mesh);

    // Baseboard trim
    const baseGeo = new THREE.BoxGeometry(w + 0.02, 0.11, d + 0.02);
    const base = new THREE.Mesh(baseGeo, trimMat);
    base.position.set(pos[0], 0.055, pos[2]);
    group.add(base);

    // Crown molding
    const crownGeo = new THREE.BoxGeometry(w + 0.02, 0.08, d + 0.02);
    const crown = new THREE.Mesh(crownGeo, trimMat);
    crown.position.set(pos[0], trimPosY, pos[2]);
    group.add(crown);
  };

  if (!cutawayWalls.has('back')) {
    addWall(width, height, wallThick, [0, height / 2, -depth / 2], height - 0.04);
  }
  if (!cutawayWalls.has('left')) {
    addWall(wallThick, height, depth, [-width / 2, height / 2, 0], height - 0.04);
  }
  if (!cutawayWalls.has('right')) {
    addWall(wallThick, height, depth, [width / 2, height / 2, 0], height - 0.04);
  }
  if (!cutawayWalls.has('front')) {
    addWall(width, height, wallThick, [0, height / 2, depth / 2], height - 0.04);
  }

  // Wooden perch stand for perched bird
  const perchMat = createToonMaterial('#8D5B4C');
  const standPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.15, 10), perchMat);
  standPost.position.set(1.25, 0.575, -0.75);
  standPost.castShadow = true;
  group.add(standPost);

  const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.05, 16), trimMat);
  standBase.position.set(1.25, 0.025, -0.75);
  group.add(standBase);

  const branchBar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.55, 10), perchMat);
  branchBar.rotation.z = Math.PI / 2;
  branchBar.position.set(1.25, 1.15, -0.75);
  branchBar.castShadow = true;
  group.add(branchBar);

  attachInkOutline(group, 0.01);

  return {
    group,
    perchPos: [1.25, 1.174, -0.75]
  };
}

export function setXRayMode(meshes, active, opacity = 0.22) {
  for (const m of meshes) {
    if (!m.material) continue;
    m.material.transparent = active;
    m.material.opacity = active ? opacity : 1.0;
    m.material.needsUpdate = true;
  }
}

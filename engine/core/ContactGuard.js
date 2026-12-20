import * as THREE from 'three';

/**
 * ContactGuard — Zero-float grounding, surface stacking, obstacle anti-clip,
 * and soft comic contact shadows for pure Three.js 3D Shorts.
 */

const _boxA = new THREE.Box3();
const _boxB = new THREE.Box3();
const _size = new THREE.Vector3();
const _center = new THREE.Vector3();
const _footL = new THREE.Vector3();
const _footR = new THREE.Vector3();

/**
 * Stack `prop` flush on top of `surfaceOrY` (either a THREE.Object3D or numeric Y).
 * Zero floating, zero sinking into tables/counters/floors.
 */
export function placeOn(prop, surfaceOrY = 0, offset = 0) {
  let targetY = typeof surfaceOrY === 'number' ? surfaceOrY : 0;
  if (surfaceOrY && surfaceOrY.isObject3D) {
    surfaceOrY.updateMatrixWorld(true);
    _boxB.setFromObject(surfaceOrY);
    if (!_boxB.isEmpty()) targetY = _boxB.max.y;
  }
  prop.updateMatrixWorld(true);
  _boxA.setFromObject(prop);
  if (_boxA.isEmpty()) {
    prop.position.y = targetY + offset;
    return targetY + offset;
  }
  const dy = (targetY + offset) - _boxA.min.y;
  prop.position.y += dy;
  prop.updateMatrixWorld(true);
  return targetY + offset;
}

/**
 * Ground a MixamoComicActor (or any THREE.Group) flush onto `floorY`.
 * Accounts for current crouch/walk/run pose so feet never hover or sink.
 */
export function groundActor(actorOrGroup, floorY = 0) {
  const root = actorOrGroup.group || actorOrGroup;
  root.updateMatrixWorld(true);
  // Prefer foot bones if available for fast, reliable grounding during animation
  const bones = actorOrGroup.bones;
  if (bones && bones.leftFoot && bones.rightFoot) {
    bones.leftFoot.getWorldPosition(_footL);
    bones.rightFoot.getWorldPosition(_footR);
    // Estimate sole offset below ankle (~0.065m scaled with actor height)
    const solePad = (actorOrGroup.height || 1.72) * 0.042;
    const minY = Math.min(_footL.y, _footR.y) - solePad;
    root.position.y += (floorY - minY);
    root.updateMatrixWorld(true);
    return root.position.y;
  }
  return placeOn(root, floorY, 0);
}

/**
 * Push `actorOrGroup` cleanly outside obstacle bounding boxes in XZ (anti-clip guard).
 * @param {object} actorOrGroup - MixamoComicActor or THREE.Object3D
 * @param {Array<THREE.Object3D|{minX,maxX,minZ,maxZ}>} obstacles
 * @param {number} actorRadius - horizontal clearance radius (default 0.28m)
 */
export function resolveCollisions(actorOrGroup, obstacles = [], actorRadius = 0.28) {
  const root = actorOrGroup.group || actorOrGroup;
  let px = root.position.x;
  let pz = root.position.z;

  for (const obs of obstacles) {
    if (!obs || obs === root || (obs.group && obs.group === root)) continue;
    let minX, maxX, minZ, maxZ;
    if (obs.isObject3D || obs.group) {
      const target = obs.group || obs;
      target.updateMatrixWorld(true);
      _boxB.setFromObject(target);
      if (_boxB.isEmpty()) continue;
      minX = _boxB.min.x - actorRadius;
      maxX = _boxB.max.x + actorRadius;
      minZ = _boxB.min.z - actorRadius;
      maxZ = _boxB.max.z + actorRadius;
    } else {
      minX = obs.minX - actorRadius;
      maxX = obs.maxX + actorRadius;
      minZ = obs.minZ - actorRadius;
      maxZ = obs.maxZ + actorRadius;
    }

    if (px > minX && px < maxX && pz > minZ && pz < maxZ) {
      const penLeft = px - minX;
      const penRight = maxX - px;
      const penBack = pz - minZ;
      const penFront = maxZ - pz;
      const m = Math.min(penLeft, penRight, penBack, penFront);
      if (m === penLeft) px = minX;
      else if (m === penRight) px = maxX;
      else if (m === penBack) pz = minZ;
      else pz = maxZ;
    }
  }

  root.position.x = px;
  root.position.z = pz;
  return root.position;
}

/**
 * Create a soft comic ground contact shadow disc (marked noInk so ComicInkPass ignores it).
 */
let _shadowTex = null;
function getContactShadowTexture() {
  if (_shadowTex) return _shadowTex;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  g.addColorStop(0.0, 'rgba(15, 12, 22, 0.85)');
  g.addColorStop(0.55, 'rgba(15, 12, 22, 0.45)');
  g.addColorStop(1.0, 'rgba(15, 12, 22, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  _shadowTex = new THREE.CanvasTexture(c);
  return _shadowTex;
}

export function addContactShadow(actorOrObj, radius = null, opacity = 0.36) {
  const root = actorOrObj.group || actorOrObj;
  let rx = radius, rz = radius;
  if (radius === null) {
    root.updateMatrixWorld(true);
    _boxA.setFromObject(root);
    _boxA.getSize(_size);
    rx = Math.max(0.28, _size.x * 0.58);
    rz = Math.max(0.28, _size.z * 0.58);
  }
  const geo = new THREE.PlaneGeometry(rx * 2, rz * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    opacity,
    depthWrite: false
  });
  const disc = new THREE.Mesh(geo, mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.004;
  disc.userData.noInk = true;
  root.add(disc);
  return disc;
}

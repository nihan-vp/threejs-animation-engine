import * as THREE from 'three';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export class BaseCreatureRig {
  constructor(name) {
    this.name = name;
    this.root = new THREE.Group();
    this.root.name = name;
    this.joints = new Map();
    this.limits = new Map();
    this.groundContacts = [];
    this.debugMarkers = [];
  }

  addJoint(name, parent, position = [0, 0, 0], limits = null) {
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.position.set(...position);
    (parent || this.root).add(pivot);
    this.joints.set(name, pivot);
    if (limits) {
      this.limits.set(name, limits);
    }

    // Joint debug sphere
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.026, 8, 8),
      new THREE.MeshBasicMaterial({ color: '#FF006E', depthTest: false })
    );
    marker.userData.noInk = true;
    marker.visible = false;
    pivot.add(marker);
    this.debugMarkers.push(marker);

    return pivot;
  }

  setJoint(name, rx = 0, ry = 0, rz = 0) {
    const joint = this.joints.get(name);
    if (!joint) return;
    const lim = this.limits.get(name);
    if (lim) {
      rx = lim.x ? clamp(rx, lim.x[0], lim.x[1]) : rx;
      ry = lim.y ? clamp(ry, lim.y[0], lim.y[1]) : ry;
      rz = lim.z ? clamp(rz, lim.z[0], lim.z[1]) : rz;
    }
    joint.rotation.set(rx, ry, rz);
  }

  registerGroundContact(parentPivot, localOffset = [0, 0, 0]) {
    const anchor = new THREE.Object3D();
    anchor.position.set(...localOffset);
    parentPivot.add(anchor);
    this.groundContacts.push(anchor);
    return anchor;
  }

  finalizePose(groundY = 0) {
    if (this.groundContacts.length === 0) return;
    this.root.updateMatrixWorld(true);
    let minY = Infinity;
    const wp = new THREE.Vector3();
    for (const contact of this.groundContacts) {
      contact.getWorldPosition(wp);
      if (wp.y < minY) minY = wp.y;
    }
    if (Number.isFinite(minY)) {
      this.root.position.y += groundY - minY;
      this.root.updateMatrixWorld(true);
    }
  }

  setDebug(visible) {
    for (const m of this.debugMarkers) {
      m.visible = visible;
    }
  }
}

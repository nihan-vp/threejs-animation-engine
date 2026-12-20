import * as THREE from 'three';
import { BaseCreatureRig } from './BaseRig.js';
import { createToonMaterial, attachInkOutline } from '../core/ToonStyle.js';
import { createPlumageTexture } from '../core/TextureFactory.js';
import { addWingFeatherBlades } from '../core/DetailBuilder.js';

export class BirdRig extends BaseCreatureRig {
  constructor(opts = {}) {
    super(opts.name || 'Bird');
    const primaryColor = opts.primaryColor || '#3B82F6';
    const bellyColor = opts.bellyColor || '#F8FAFC';
    const beakColor = opts.beakColor || '#F59E0B';

    const plumageTex = createPlumageTexture({ baseColor: primaryColor, seed: opts.seed || 505 });
    const bodyMat = createToonMaterial('#FFFFFF', { map: plumageTex });
    const bellyMat = createToonMaterial(bellyColor);
    const beakMat = createToonMaterial(beakColor);
    const eyeMat = createToonMaterial('#14181F');
    const talonMat = createToonMaterial('#D97706');

    const body = this.addJoint('body', this.root, [0, 0.16, 0]);
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 16), bodyMat);
    torso.scale.set(0.92, 0.95, 1.32);
    torso.castShadow = true;
    body.add(torso);

    const breast = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 14), bellyMat);
    breast.position.set(0, -0.02, 0.045);
    breast.scale.set(0.88, 0.88, 1.05);
    body.add(breast);

    const head = this.addJoint('head', body, [0, 0.11, 0.11], {
      x: [-0.5, 0.5],
      y: [-0.9, 0.9],
      z: [-0.45, 0.45]
    });
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 14), bodyMat);
    headMesh.castShadow = true;
    head.add(headMesh);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.075, 8), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, -0.005, 0.095);
    head.add(beak);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), eyeMat);
      eye.position.set(s * 0.056, 0.018, 0.038);
      head.add(eye);
    }

    // 2-stage articulated wings (inner covert + outer primary wingtip with feather blades)
    for (const side of ['L', 'R']) {
      const s = side === 'L' ? 1 : -1;
      const wingInner = this.addJoint(`wingInner${side}`, body, [s * 0.09, 0.03, 0.02], {
        x: [-0.35, 0.35],
        y: [-0.4, 0.4],
        z: [-1.25, 1.25]
      });
      const innerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.022, 0.11), bodyMat);
      innerMesh.position.set(s * 0.08, 0, -0.01);
      innerMesh.castShadow = true;
      wingInner.add(innerMesh);

      const wingOuter = this.addJoint(`wingOuter${side}`, wingInner, [s * 0.16, 0, 0], {
        x: [-0.25, 0.25],
        y: [-0.3, 0.3],
        z: [-1.45, 1.45]
      });
      if (side === 'R') {
        wingOuter.scale.x = -1;
      }
      addWingFeatherBlades(wingOuter, primaryColor, 5);
    }

    // Tail fan
    const tailFan = this.addJoint('tailFan', body, [0, 0.01, -0.14]);
    const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.014, 0.14), bodyMat);
    tailMesh.position.z = -0.06;
    tailFan.add(tailMesh);

    // Legs & talons
    for (const side of ['L', 'R']) {
      const s = side === 'L' ? 1 : -1;
      const leg = this.addJoint(`leg${side}`, body, [s * 0.04, -0.08, 0.01]);
      const tarsus = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 6), talonMat);
      tarsus.position.y = -0.04;
      leg.add(tarsus);

      const talon = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, 0.045), talonMat);
      talon.position.set(0, -0.08, 0.01);
      leg.add(talon);
      this.registerGroundContact(leg, [0, -0.086, 0.01]);
    }

    attachInkOutline(this.root, 0.015);
  }

  updatePerched(t, branchPos = [0, 0, 0]) {
    this.root.position.set(...branchPos);
    this.setJoint('body', 0.12, 0, 0);
    // Fold wings flush along torso
    this.setJoint('wingInnerL', 0, -0.15, -1.18);
    this.setJoint('wingInnerR', 0, 0.15, 1.18);
    this.setJoint('wingOuterL', 0, 0, -0.15);
    this.setJoint('wingOuterR', 0, 0, 0.15);

    this.setJoint('legL', 0, 0, 0);
    this.setJoint('legR', 0, 0, 0);

    // Curious bird head-tilts & tail balance
    const lookYaw = Math.sin(t * 1.9) * 0.45 + Math.sin(t * 5.3) * 0.12;
    const tiltRoll = Math.cos(t * 2.4) * 0.22;
    this.setJoint('head', -0.08, lookYaw, tiltRoll);
    this.setJoint('tailFan', -0.18 + Math.sin(t * 3.1) * 0.06, 0, 0);

    this.finalizePose(branchPos[1]);
  }

  updateFlying(t, center = [0, 2.2, 0], radiusX = 1.4, radiusZ = 1.1, flapSpeed = 14.0) {
    const orbitAngle = t * 1.35;
    const x = center[0] + Math.cos(orbitAngle) * radiusX;
    const z = center[2] + Math.sin(orbitAngle) * radiusZ;
    const y = center[1] + Math.sin(t * flapSpeed) * 0.055;

    this.root.position.set(x, y, z);
    // Tangent heading + inward banking roll
    const dx = -Math.sin(orbitAngle) * radiusX;
    const dz = Math.cos(orbitAngle) * radiusZ;
    this.root.rotation.y = Math.atan2(dx, dz);

    const flap = t * flapSpeed;
    const innerAngle = Math.sin(flap) * 0.72;
    // Outer wingtip lags inner wing by ~45 deg (PI / 4) for aerodynamic lift
    const outerAngle = Math.sin(flap - Math.PI / 4) * 0.68;

    this.setJoint('body', 0.18, 0, 0.34);
    this.setJoint('wingInnerL', 0, 0, innerAngle);
    this.setJoint('wingInnerR', 0, 0, -innerAngle);
    this.setJoint('wingOuterL', 0, 0, outerAngle);
    this.setJoint('wingOuterR', 0, 0, -outerAngle);

    // Tuck legs in flight
    this.setJoint('legL', -1.25, 0, 0);
    this.setJoint('legR', -1.25, 0, 0);
    this.setJoint('head', -0.16, 0, -0.2);
    this.setJoint('tailFan', 0.08, 0, 0);
  }
}

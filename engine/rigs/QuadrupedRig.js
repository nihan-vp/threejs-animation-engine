import * as THREE from 'three';
import { BaseCreatureRig } from './BaseRig.js';
import { createToonMaterial, attachInkOutline } from '../core/ToonStyle.js';
import { createFurTexture } from '../core/TextureFactory.js';
import { addWhiskers, addCollarTag } from '../core/DetailBuilder.js';

export class QuadrupedRig extends BaseCreatureRig {
  constructor(opts = {}) {
    const species = opts.species || 'dog'; // 'dog' | 'cat'
    super(opts.name || (species === 'cat' ? 'Cat' : 'Dog'));
    this.species = species;

    const isCat = species === 'cat';
    const coatColor = opts.coatColor || (isCat ? '#F4A261' : '#C88A4B');
    const furTex = createFurTexture({
      baseColor: coatColor,
      pattern: opts.pattern || (isCat ? 'tabby' : 'spotted'),
      seed: opts.seed || (isCat ? 202 : 303)
    });

    const furMat = createToonMaterial('#FFFFFF', { map: furTex });
    const muzzleMat = createToonMaterial(isCat ? '#FDE8D7' : '#EFE0C9');
    const noseMat = createToonMaterial(isCat ? '#F28482' : '#1A1D24');
    const eyeMat = createToonMaterial(isCat ? '#52B788' : '#14181F');
    const innerEarMat = createToonMaterial('#F4978E');

    const bodyLen = isCat ? 0.52 : 0.64;
    const legUpper = isCat ? 0.17 : 0.22;
    const legLower = isCat ? 0.16 : 0.21;

    const pelvis = this.addJoint('pelvis', this.root, [0, legUpper + legLower, -bodyLen * 0.35]);
    const hipMesh = new THREE.Mesh(new THREE.CapsuleGeometry(isCat ? 0.11 : 0.14, 0.18, 6, 12), furMat);
    hipMesh.rotation.x = Math.PI / 2;
    hipMesh.castShadow = true;
    pelvis.add(hipMesh);

    const spineMid = this.addJoint('spineMid', pelvis, [0, 0.01, bodyLen * 0.35], {
      x: [-0.45, 0.55],
      y: [-0.35, 0.35],
      z: [-0.25, 0.25]
    });
    const chestMesh = new THREE.Mesh(new THREE.CapsuleGeometry(isCat ? 0.115 : 0.155, 0.22, 6, 12), furMat);
    chestMesh.rotation.x = Math.PI / 2;
    chestMesh.position.z = bodyLen * 0.22;
    chestMesh.castShadow = true;
    spineMid.add(chestMesh);

    const neck = this.addJoint('neck', spineMid, [0, 0.08, bodyLen * 0.42], {
      x: [-0.5, 0.6],
      y: [-0.6, 0.6],
      z: [-0.3, 0.3]
    });
    addCollarTag(neck, isCat ? 0.095 : 0.125, isCat ? '#E63946' : '#2A9D8F');

    const head = this.addJoint('head', neck, [0, 0.12, 0.08]);
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(isCat ? 0.115 : 0.135, 18, 16), furMat);
    cranium.scale.set(1.05, 0.96, 1.0);
    cranium.castShadow = true;
    head.add(cranium);

    // Muzzle & wet nose
    const muzzle = new THREE.Mesh(
      new THREE.BoxGeometry(isCat ? 0.08 : 0.105, isCat ? 0.065 : 0.085, isCat ? 0.07 : 0.13),
      muzzleMat
    );
    muzzle.position.set(0, -0.025, isCat ? 0.105 : 0.145);
    head.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(isCat ? 0.018 : 0.026, 10, 10), noseMat);
    nose.position.set(0, -0.005, isCat ? 0.142 : 0.21);
    head.add(nose);

    // Eyes
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(isCat ? 0.022 : 0.02, 10, 10), eyeMat);
      eye.position.set(s * 0.052, 0.025, isCat ? 0.098 : 0.112);
      head.add(eye);
    }

    // Species-specific ears & whiskers
    for (const s of [-1, 1]) {
      const ear = this.addJoint(`ear${s > 0 ? 'L' : 'R'}`, head, [s * 0.068, 0.095, -0.01]);
      if (isCat) {
        const outer = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.09, 4), furMat);
        outer.position.y = 0.04;
        ear.add(outer);
        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.06, 4), innerEarMat);
        inner.position.set(0, 0.035, 0.012);
        ear.add(inner);
      } else {
        const floppy = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.11, 0.065), furMat);
        floppy.position.set(s * 0.018, -0.045, 0);
        floppy.rotation.z = s * 0.22;
        ear.add(floppy);
      }
    }

    if (isCat) {
      addWhiskers(head, 0.13, -0.025, 0.11);
    }

    // 3-segment tail
    const tailBase = this.addJoint('tailBase', pelvis, [0, 0.06, -0.14]);
    const tailMesh1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.14, 5, 8), furMat);
    tailMesh1.position.set(0, 0.07, -0.04);
    tailMesh1.rotation.x = -0.45;
    tailBase.add(tailMesh1);

    const tailTip = this.addJoint('tailTip', tailBase, [0, 0.14, -0.08]);
    const tailMesh2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.14, 5, 8), furMat);
    tailMesh2.position.set(0, 0.07, -0.02);
    tailMesh2.rotation.x = isCat ? 0.25 : -0.35;
    tailTip.add(tailMesh2);

    // 4 articulated legs
    const legSpecs = [
      { id: 'FL', parent: spineMid, pos: [0.095, -0.04, bodyLen * 0.34], kneeLim: [0.0, 1.9] },
      { id: 'FR', parent: spineMid, pos: [-0.095, -0.04, bodyLen * 0.34], kneeLim: [0.0, 1.9] },
      { id: 'BL', parent: pelvis, pos: [0.095, -0.04, -0.02], kneeLim: [-1.7, 0.1] },
      { id: 'BR', parent: pelvis, pos: [-0.095, -0.04, -0.02], kneeLim: [-1.7, 0.1] }
    ];

    for (const spec of legSpecs) {
      const hip = this.addJoint(`hip_${spec.id}`, spec.parent, spec.pos, {
        x: [-1.3, 1.3],
        y: [-0.2, 0.2],
        z: [-0.2, 0.2]
      });
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, legUpper * 0.75, 5, 10), furMat);
      upper.position.y = -legUpper * 0.5;
      upper.castShadow = true;
      hip.add(upper);

      const knee = this.addJoint(`knee_${spec.id}`, hip, [0, -legUpper, 0], {
        x: spec.kneeLim,
        y: [-0.15, 0.15],
        z: [-0.15, 0.15]
      });
      const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, legLower * 0.75, 5, 10), furMat);
      lower.position.y = -legLower * 0.5;
      lower.castShadow = true;
      knee.add(lower);

      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), muzzleMat);
      paw.scale.set(1.0, 0.7, 1.25);
      paw.position.set(0, -legLower, 0.012);
      knee.add(paw);

      this.registerGroundContact(knee, [0, -legLower - 0.025, 0.012]);
    }

    attachInkOutline(this.root, 0.014);
  }

  updateGait(t, speed = 6.0, gait = 'trot', groundY = 0) {
    const phase = t * speed;
    const offsets = gait === 'walk'
      ? { FL: 0, BR: Math.PI * 0.5, FR: Math.PI, BL: Math.PI * 1.5 }
      : { FL: 0, BR: 0, FR: Math.PI, BL: Math.PI };

    const amp = gait === 'idle' ? 0 : 0.52;
    for (const id of ['FL', 'FR', 'BL', 'BR']) {
      const p = phase + offsets[id];
      const swing = Math.sin(p) * amp;
      const lift = Math.max(0, Math.cos(p)) * (gait === 'idle' ? 0 : 0.65);
      this.setJoint(`hip_${id}`, swing, 0, 0);
      const isBack = id.startsWith('B');
      this.setJoint(`knee_${id}`, isBack ? -lift : lift, 0, 0);
    }

    // Spine arch & tail personality
    const arch = this.species === 'cat' ? 0.14 + Math.sin(phase * 2) * 0.04 : Math.sin(phase * 2) * 0.04;
    this.setJoint('spineMid', arch, 0, 0);
    const wagSpeed = this.species === 'cat' ? 3.2 : 11.0;
    const wagAmp = this.species === 'cat' ? 0.28 : 0.62;
    this.setJoint('tailBase', this.species === 'cat' ? 0.25 : -0.1, 0, Math.sin(t * wagSpeed) * wagAmp);
    this.setJoint('tailTip', 0.15, 0, Math.sin(t * wagSpeed - 0.7) * wagAmp * 0.8);

    this.finalizePose(groundY);
  }
}

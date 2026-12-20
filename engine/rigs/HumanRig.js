import * as THREE from 'three';
import { BaseCreatureRig } from './BaseRig.js';
import { createToonMaterial, attachInkOutline } from '../core/ToonStyle.js';
import { createHumanFaceTexture, createFabricTexture } from '../core/TextureFactory.js';

export class HumanRig extends BaseCreatureRig {
  constructor(opts = {}) {
    super(opts.name || 'Human');
    const skinTone = opts.skinTone || '#F4C29F';
    const shirtColor = opts.shirtColor || '#28A382';
    const pantsColor = opts.pantsColor || '#2B3A4A';
    const hairColor = opts.hairColor || '#1D222B';

    const skinMat = createToonMaterial(skinTone);
    const faceTex = createHumanFaceTexture({
      skinTone,
      browMood: opts.browMood || 'neutral',
      mouthMood: opts.mouthMood || 'smile'
    });
    const headMat = createToonMaterial('#FFFFFF', { map: faceTex });

    const shirtTex = createFabricTexture({
      baseColor: shirtColor,
      pattern: opts.shirtPattern || 'weave',
      stripeColor: opts.stripeColor || '#1D242B',
      seed: opts.seed || 12
    });
    const shirtMat = createToonMaterial('#FFFFFF', { map: shirtTex });
    const pantsMat = createToonMaterial(pantsColor);
    const hairMat = createToonMaterial(hairColor);
    const shoeMat = createToonMaterial('#1A1D24');

    // Hierarchy
    const pelvis = this.addJoint('pelvis', this.root, [0, 0.92, 0]);
    const pelvisMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.14, 0.16, 14), pantsMat);
    pelvisMesh.castShadow = true;
    pelvis.add(pelvisMesh);

    const spine = this.addJoint('spine', pelvis, [0, 0.08, 0], { x: [-0.4, 0.6], y: [-0.5, 0.5], z: [-0.3, 0.3] });
    const torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.44, 16), shirtMat);
    torsoMesh.position.y = 0.22;
    torsoMesh.castShadow = true;
    spine.add(torsoMesh);

    // Belt detail
    const beltMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.156, 0.04, 16), shoeMat);
    beltMesh.position.y = 0.02;
    spine.add(beltMesh);

    const neck = this.addJoint('neck', spine, [0, 0.45, 0], { x: [-0.45, 0.45], y: [-0.7, 0.7], z: [-0.35, 0.35] });
    const collarMesh = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 8, 16), shirtMat);
    collarMesh.rotation.x = Math.PI / 2;
    neck.add(collarMesh);

    const head = this.addJoint('head', neck, [0, 0.17, 0]);
    const headGeo = new THREE.SphereGeometry(0.165, 24, 20);
    headGeo.scale(0.92, 1.12, 0.96);
    // Rotate sphere Y so UV u=0.5 faces +Z forward
    headGeo.rotateY(-Math.PI / 2);
    const headMesh = new THREE.Mesh(headGeo, headMat);
    headMesh.castShadow = true;
    head.add(headMesh);

    // Dark sculpted hair cap
    const hairGeo = new THREE.SphereGeometry(0.172, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52);
    hairGeo.scale(0.94, 1.12, 0.98);
    const hairMesh = new THREE.Mesh(hairGeo, hairMat);
    hairMesh.rotation.x = -0.18;
    hairMesh.position.y = 0.01;
    head.add(hairMesh);

    // Arms with strict single-axis elbow limits
    for (const side of ['L', 'R']) {
      const s = side === 'L' ? 1 : -1;
      const shoulder = this.addJoint(`shoulder${side}`, spine, [s * 0.22, 0.39, 0], {
        x: [-2.4, 1.4],
        y: [-0.6, 0.6],
        z: side === 'L' ? [-0.1, 2.2] : [-2.2, 0.1]
      });
      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.19, 6, 12), shirtMat);
      upperArm.position.y = -0.12;
      upperArm.castShadow = true;
      shoulder.add(upperArm);

      const elbow = this.addJoint(`elbow${side}`, shoulder, [0, -0.25, 0], {
        x: [-2.35, -0.05],
        y: [-0.2, 0.2],
        z: [-0.15, 0.15]
      });
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.03, 12), shirtMat);
      elbow.add(cuff);

      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.18, 6, 12), skinMat);
      forearm.position.y = -0.11;
      forearm.castShadow = true;
      elbow.add(forearm);

      const hand = this.addJoint(`hand${side}`, elbow, [0, -0.23, 0]);
      const handMesh = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), skinMat);
      hand.add(handMesh);
    }

    // Legs with strict single-axis knee limits
    for (const side of ['L', 'R']) {
      const s = side === 'L' ? 1 : -1;
      const hip = this.addJoint(`hip${side}`, pelvis, [s * 0.09, -0.06, 0], {
        x: [-1.6, 1.2],
        y: [-0.3, 0.3],
        z: [-0.25, 0.25]
      });
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.28, 6, 12), pantsMat);
      thigh.position.y = -0.17;
      thigh.castShadow = true;
      hip.add(thigh);

      const knee = this.addJoint(`knee${side}`, hip, [0, -0.36, 0], {
        x: [0.02, 2.35],
        y: [-0.15, 0.15],
        z: [-0.1, 0.1]
      });
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.28, 6, 12), pantsMat);
      shin.position.y = -0.17;
      shin.castShadow = true;
      knee.add(shin);

      const foot = this.addJoint(`foot${side}`, knee, [0, -0.36, 0], {
        x: [-0.6, 0.6],
        y: [-0.2, 0.2],
        z: [-0.15, 0.15]
      });
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.065, 0.2), shoeMat);
      shoe.position.set(0, -0.025, 0.04);
      shoe.castShadow = true;
      foot.add(shoe);

      this.registerGroundContact(foot, [0, -0.058, 0.04]);
    }

    attachInkOutline(this.root, 0.015);
  }

  holdProp(side, propMesh) {
    const hand = this.joints.get(`hand${side}`);
    if (!hand) return;
    propMesh.position.set(0, -0.03, 0.06);
    hand.add(propMesh);
    attachInkOutline(propMesh, 0.015);
  }

  updateGait(t, speed = 4.5, mode = 'walk', groundY = 0) {
    if (mode === 'idle') {
      const breath = Math.sin(t * 2.4) * 0.03;
      this.setJoint('spine', breath, 0, 0);
      this.setJoint('shoulderL', 0.05, 0, 0.12);
      this.setJoint('shoulderR', 0.05, 0, -0.12);
      this.setJoint('elbowL', -0.25, 0, 0);
      this.setJoint('elbowR', -0.25, 0, 0);
      this.setJoint('hipL', 0, 0, 0);
      this.setJoint('hipR', 0, 0, 0);
      this.setJoint('kneeL', 0.05, 0, 0);
      this.setJoint('kneeR', 0.05, 0, 0);
      this.finalizePose(groundY);
      return;
    }

    const phase = t * speed;
    const swing = mode === 'sneak' ? 0.45 : 0.62;
    const legL = Math.sin(phase) * swing;
    const legR = Math.sin(phase + Math.PI) * swing;

    this.setJoint('hipL', legL, 0, 0);
    this.setJoint('hipR', legR, 0, 0);
    this.setJoint('kneeL', Math.max(0.05, -legL * 1.15 + 0.15), 0, 0);
    this.setJoint('kneeR', Math.max(0.05, -legR * 1.15 + 0.15), 0, 0);
    this.setJoint('footL', -legL * 0.25, 0, 0);
    this.setJoint('footR', -legR * 0.25, 0, 0);

    // Opposite arm swing
    this.setJoint('shoulderL', -legR * 0.85, 0, 0.1);
    this.setJoint('shoulderR', -legL * 0.85, 0, -0.1);
    this.setJoint('elbowL', -0.35 - Math.max(0, legR) * 0.45, 0, 0);
    this.setJoint('elbowR', -0.35 - Math.max(0, legL) * 0.45, 0, 0);

    const lean = mode === 'sneak' ? 0.28 : 0.08;
    this.setJoint('spine', lean, Math.sin(phase) * 0.08, 0);
    this.setJoint('head', -lean * 0.7, -Math.sin(phase) * 0.06, 0);

    this.finalizePose(groundY);
  }
}

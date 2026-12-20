import * as THREE from 'three';
import { HumanRig } from '../rigs/HumanRig.js';
import { QuadrupedRig } from '../rigs/QuadrupedRig.js';
import { BirdRig } from '../rigs/BirdRig.js';
import { createCutawayRoom } from '../world/DioramaBuilder.js';
import { createToonMaterial } from '../core/ToonStyle.js';
import { CameraDirector } from '../core/CameraDirector.js';

export const episodeMeta = {
  title: 'Biomechanical Rig & Detail Studio Demo',
  fps: 24,
  durationSec: 12
};

export function createEpisode(engine) {
  const director = new CameraDirector(engine.camera, engine.controls);
  const diorama = createCutawayRoom({
    width: 4.8,
    depth: 4.8,
    height: 2.7,
    cutawayWalls: ['front', 'right'],
    floorColor: '#C89D6C',
    wallColor: '#EDF2F7',
    trimColor: '#2B3A4A',
    seed: 108
  });
  engine.scene.add(diorama.group);

  const human = engine.registerRig(new HumanRig({
    name: 'Agent',
    shirtColor: '#28A382',
    shirtPattern: 'weave',
    browMood: 'determined',
    mouthMood: 'smile',
    seed: 14
  }));
  const torchProp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.026, 0.24, 12),
    createToonMaterial('#F4A261')
  );
  torchProp.rotation.x = Math.PI / 2;
  human.holdProp('R', torchProp);

  const dog = engine.registerRig(new QuadrupedRig({
    name: 'BuddyDog',
    species: 'dog',
    coatColor: '#D49A5A',
    pattern: 'spotted',
    seed: 303
  }));

  const cat = engine.registerRig(new QuadrupedRig({
    name: 'MiloCat',
    species: 'cat',
    coatColor: '#F4A261',
    pattern: 'tabby',
    seed: 202
  }));

  const perchedBird = engine.registerRig(new BirdRig({
    name: 'PerchedFinch',
    primaryColor: '#E76F51',
    bellyColor: '#FFF3B0',
    seed: 404
  }));

  const flyingBird = engine.registerRig(new BirdRig({
    name: 'SkyJay',
    primaryColor: '#3B82F6',
    bellyColor: '#F8FAFC',
    seed: 505
  }));

  const qaCameras = [
    { label: '1. Hero Full Diorama', pos: [3.6, 2.5, 4.4], target: [0.1, 1.0, 0.0] },
    { label: '2. Gate 1: Human & Face Detail', pos: [0.4, 1.55, 2.2], target: [-0.5, 1.35, 0.3] },
    { label: '3. Gate 1: Dog & Cat Ground Snap', pos: [1.8, 0.85, 2.4], target: [0.4, 0.45, 0.6] },
    { label: '4. Gate 1: Perched & Flying Birds', pos: [2.4, 2.15, 1.6], target: [0.8, 1.55, -0.4] }
  ];

  function update(t) {
    // Human walks along left lane
    const hAngle = t * 0.55;
    human.root.position.set(-0.75 + Math.sin(hAngle) * 0.45, 0, 0.25 + Math.cos(hAngle) * 0.55);
    human.root.rotation.y = Math.atan2(Math.cos(hAngle) * 0.45, -Math.sin(hAngle) * 0.55);
    human.updateGait(t, 5.2, 'walk', 0);

    // Dog trots in foreground circle
    const dAngle = t * 0.85;
    dog.root.position.set(0.35 + Math.cos(dAngle) * 0.75, 0, 0.85 + Math.sin(dAngle) * 0.55);
    dog.root.rotation.y = Math.atan2(-Math.sin(dAngle) * 0.75, Math.cos(dAngle) * 0.55);
    dog.updateGait(t, 7.5, 'trot', 0);

    // Cat prowls with arched spine
    const cAngle = -t * 0.65 + 1.2;
    cat.root.position.set(0.45 + Math.cos(cAngle) * 0.65, 0, -0.35 + Math.sin(cAngle) * 0.55);
    cat.root.rotation.y = Math.atan2(Math.sin(cAngle) * 0.65, Math.cos(cAngle) * 0.55);
    cat.updateGait(t, 5.0, 'walk', 0);

    // Perched & flying birds
    perchedBird.updatePerched(t, diorama.perchPos);
    flyingBird.updateFlying(t, [0.1, 2.05, -0.1], 1.25, 0.95, 15.0);

    // Smooth camera choreography across 12s
    if (t < 4.0) {
      director.glide([3.8, 2.6, 4.6], [3.1, 2.1, 3.8], [0.0, 1.0, 0.0], [0.1, 0.95, 0.1], t / 4.0);
    } else if (t < 8.0) {
      director.glide([3.1, 2.1, 3.8], [2.2, 1.45, 3.1], [0.1, 0.95, 0.1], [0.15, 0.75, 0.35], (t - 4.0) / 4.0);
    } else {
      director.glide([2.2, 1.45, 3.1], [3.8, 2.6, 4.6], [0.15, 0.75, 0.35], [0.0, 1.0, 0.0], (t - 8.0) / 4.0);
    }
  }

  return { update, qaCameras };
}

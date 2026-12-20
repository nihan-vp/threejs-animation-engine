# MixamoComicActor — AI-Readable Semantic Rig API

`engine/rigs/MixamoComicActor.js` turns any clothed Mixamo `.fbx` character (`Ch31_nonPBR.fbx`, etc.) into a **zero-photorealism, flat-comic-colored, degree-based 3D actor** that works out of the box with `ComicInkPass` and `ComicOverlay`.

## Why It Exists (Zero-Gotcha Design)
- **No duplicate-bone bugs:** Automatically collects only the top-most bone of each nested FBX bone name.
- **No local-axis or radian guessing:** Every joint uses intuitive **degrees** in world-space anatomical terms (`raise`, `forward`, `elbow`, `turn`, `nod`, `tilt`, `knee`), clamped to real human limits.
- **No photorealistic face clash:** Automatically waits for embedded textures via `THREE.LoadingManager`, hides alpha eyelash cards, and strips all real skin shading/pores into flat comic colors (`skin`, `eyeWhite`, `eyeDark`).

## 3-Line Quick Start
```js
import { MixamoComicActor } from '../rigs/MixamoComicActor.js';

const hero = await MixamoComicActor.load('./models/Ch31_nonPBR.fbx', {
  height: 1.72,
  groundY: 0.27,
  palette: { sweater: '#E0563E', pants: '#3C608F', skin: '#F2BF96' } // optional
});
engine.scene.add(hero.group);
```

## Directing Poses & Animations in `update(t)`
1. **Named One-Line Poses:**
   `hero.pose('idle' | 'wave' | 'point' | 'shrug' | 'think' | 'shocked' | 'celebrate' | 'holdItem', overrides)`
2. **Deterministic Procedural Actions:**
   `hero.animate('idle' | 'walk' | 'run' | 'wave' | 'talk' | 'panic', t, speed)`
3. **Custom Degree-Based Pose (`setPose`):**
   ```js
   hero.setPose({
     head:     { turn: 15, nod: -5, tilt: 6 },       // +turn=left, +nod=down, +tilt=left
     torso:    { twist: -8, lean: 5, bend: 0 },      // +lean=forward, +twist=left
     leftArm:  { raise: 16, forward: 10, elbow: 20 },// 0=at side, 90=T-pose, 150=overhead
     rightArm: { raise: 120, forward: 20, elbow: 75 },
     leftLeg:  { forward: 25, out: 4, knee: 15 },    // +forward=step forward, +knee=bend back
     rightLeg: { forward: -20, out: 4, knee: 30 }
   });
   ```
4. **Smooth Transitions:** `hero.setPose(blendPoses(SEMANTIC_POSES.idle, SEMANTIC_POSES.shocked, alpha))`
5. **Attach Handheld Props:** `hero.attachToHand('right', propMesh, [0.02, 0.08, 0.04], [0, 0, 20])`
6. **Head Label Anchor:** `engine.projectToScreen(hero.getHeadTopWorld(0.38))`

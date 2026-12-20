# Engine v2 — Camera, VFX, Transformations & StoryDirector API

## 1. `CameraDirector` (`engine/core/CameraDirector.js`)
- `cam.cut('wide' | 'medium' | 'closeup' | 'lowAngle' | 'highAngle' | 'overShoulder', hero)`
- `cam.follow(hero, [0.5, 1.35, 3.2], [0, 1.05, 0])`
- `cam.glide(fromPos, toPos, fromTarget, toTarget, progress)`
- `cam.whipPan(t, t0, t1, fromPos, fromTarget, toPos, toTarget)`
- `cam.dollyZoom(target, baseDist, t, t0, t1, 36, 58)`
- `cam.applyShake(t, tStart, 0.08, 0.45)` / `cam.applyBreathe(t, 0.015)`

## 2. `TransformFX` (`engine/core/TransformFX.js`)
- `squashStretch(mesh, amount)` — volume-preserving Disney squash/stretch
- `popIn(mesh, t, tStart, 0.35)` / `popOut(mesh, t, tStart, 0.25)` — elastic overshoot spawn/despawn
- `scaleMorph(mesh, 1.0, 1.8, t, t0, t1)` — elastic giant/tiny morph
- `throwArc(mesh, fromPos, toPos, arcHeight, t, t0, t1, spinTurns)` — parabolic toss + landing bounce
- `springImpulse(t, tStart, amp, freq, damping)` — analytical recoil/wobble
- `walkPath(hero, [{ t: 0, x: -1, z: 0 }, { t: 2.5, x: 1, z: 0.4, action: 'walk' }], t)`

## 3. `ComicFX` (`engine/core/ComicFX.js`)
- `createComicPopup('!' | '?' | 'sweat' | 'anger' | 'heart' | 'star', scale)` → `popup.play(worldPos, t, tStart, duration)`
- `createSmokePoof('#FFFDF7')` → `poof.play([x, y, z], t, tStart, 0.55)`
- `new ComicScreenFX(engine.container)` → `screenFX.update({ speedLines: 0.9, impactFlash: false, t })`
- `setSceneMood(engine, 'daylight' | 'dramatic' | 'alarm' | 'night')`

## 4. `MixamoComicActor` Expressions & Wardrobe
- `hero.setExpression('neutral' | 'angry' | 'shocked' | 'sad' | 'happy' | 'smug', { blink: 0..1 })`
- `hero.setOutfitColor('sweater' | 'pants' | 'collar' | 'hair', '#2ECC71')`

## 5. `StoryDirector` (`engine/core/StoryDirector.js`)
```js
const director = new StoryDirector([
  { start: 0, end: 2, pose: 'idle', expression: 'neutral', camera: 'medium', caption: ['never', 'give'], sfx: 'pop' },
  { start: 2, end: 4, pose: 'shocked', expression: 'shocked', camera: 'closeup', mood: 'alarm', speedLines: 0.9, shake: 0.08, caption: 'PIZZA!', sfx: 'boom' }
]);
// Inside update(t):
const ov = director.update(t, { engine, cam, hero, screenFX, setMoodFn: setSceneMood });
```
- Automatically crossfades poses (`0.22s`), blinks every `3.4s`, and writes `out/sfx_events.json` during `scripts/render.js`.

## 6. `PropFactory` & `ComicPropLoader` (`engine/world/`)
- **Built-in High-Detail Beveled Props (`PropFactory.js`, grounded at `y = 0`):**
  - `createComicStove(color)` — rounded oven door/window, curved handle, 4 burner grates, dial knobs, clock, bottom drawer
  - `createComicSinkCabinet(color)` — paneled double doors, beveled counter, recessed basin, drain, curved `TubeGeometry` goose-neck faucet
  - `createComicFridge(color)` — retro rounded double-door body, curved chrome handles, recessed gasket seam, badge
  - `createComicTreadmill()` — beveled deck, striped running belt, curved tube handlebars, tilted `25:00` LED console, red stop button
  - `createComicBed(blanketColor)` — corner posts, paneled headboard/footboard, rounded mattress, folded blanket cuff, 2 beveled pillows
  - `createComicBalancedPlate()` — `LatheGeometry` ceramic plate with beveled tomato, clustered broccoli florets, tapered carrot, and beans
  - `createComicPizzaSlice()` — extruded wedge with curved rounded crust and raised pepperoni discs
  - `createComicStandingFan(color)` — weighted `LatheGeometry` base, chrome pole, concentric wire rings, and rotatable `fan.userData.blades`
- **External Sculpted Prop Loader (`ComicPropLoader.js`):**
  ```js
  const prop = await ComicPropLoader.load('./models/chair.glb', {
    targetHeight: 0.95, groundY: 0, posterize: true, tint: null, shadow: true
  });
  ```

## 7. Anti-Clip, 2-Bone Arm IK, Accurate Grabbing & Look-At
- **`ContactGuard.js` (`engine/core/ContactGuard.js`):**
  - `placeOn(prop, surfaceOrY, offset)` — stacks any prop flush onto a table/counter/floor via `Box3`
  - `groundActor(actor, floorY)` — locks lowest foot sole flush to `floorY` across any pose
  - `resolveCollisions(actor, obstacles, radius)` — pushes walking/placed actors outside furniture & wall bounds
  - `addContactShadow(actorOrObj, radius, opacity)` — adds soft `noInk` ground shadow disc
- **`MixamoComicActor` Realism Methods:**
  - `actor.reachTo('left' | 'right', worldTarget, weight)` — analytical 2-bone arm IK (shoulder → elbow → wrist) with outward/downward anatomical pole
  - `actor.setHandGrip('left' | 'right', 'open' | 'fist' | 'pinch' | 'cup' | 'point' | 'tray')` — curls Mixamo finger chains cleanly
  - `actor.grab(prop, side, gripPreset, { keepLevel: true })` — snaps `prop.userData.gripPoint` into the palm at true 1:1 world scale (`hand.getWorldScale()`)
  - `MixamoComicActor.transferProp(prop, fromActor, toActor, toSide, gripPreset)` — seamless hand-off between actors
  - `actor.lookAt(worldTarget, weight)` — rotates chest (20%), neck (35%), and head (45%) with natural yaw/pitch limits

## 8. Real Volumetric Smoke & Powder (`engine/core/VolumetricFX.js`, also re-exported by `ComicFX.js`)
- Powered by `ComicInkPass` **Layer 2 (`POST_INK_LAYER`)**: renders AFTER the Sobel ink composite with `uSceneDepth` bound automatically for exact 3D occlusion behind foreground props/actors, soft-particle floor/surface intersection fading, and natural ink veiling. 100% deterministic (pure function of `t`).
- **Real Smoke (`createRealSmoke(options)`):** Single-draw-call instanced GLSL domain-warped 4-octave FBM billowing smoke with pseudo-3D directional lighting, curl turbulence, and world-core explosion firelight.
  - Presets (`SMOKE_PRESETS`): `'steam'`, `'kitchenBurn'`, `'campfire'`, `'explosion'`, `'dryIce'`, `'exhaust'`
  - Usage:
    ```js
    const smoke = createRealSmoke({ preset: 'kitchenBurn', position: [-0.2, 0.99, -0.2] });
    engine.scene.add(smoke);
    // Continuous plume: smoke.update(t);   // One-shot burst: smoke.play(t, tStart);
    ```
- **Real Powder (`createRealPowder(options)`):** Dual-layer ballistic air-drag micro-grains (`THREE.Points` with `floorY` collision settling) + airy domain-warped matte aerosol haze + optional settling ground dust decal (`settleDecal: true`).
  - Presets (`POWDER_PRESETS`): `'flour'`, `'chalk'`, `'holi'`, `'dust'`, `'cocoa'`, `'sparkleDust'`
  - Usage:
    ```js
    const flour = createRealPowder({ preset: 'flour', position: [0, 0.92, 0], floorY: 0.755 });
    engine.scene.add(flour);
    // One-shot burst: flour.play(t, 1.2);  // Continuous pour/float: flour.update(t);
    ```

## 9. Real 3D Water, Splashes & Pouring Streams (`engine/core/WaterFX.js`, also re-exported by `VolumetricFX.js` & `ComicFX.js`)
- Powered by `ComicInkPass` **Layer 2 (`POST_INK_LAYER`)** using `uSceneDepth` for real Beer-Lambert depth absorption, shallow-water caustics, and automatic shore/obstacle contact foam.
- **Water Surface (`createRealWater(options)`):**
  - Presets (`WATER_PRESETS`): `'pool'`, `'ocean'`, `'river'`, `'puddle'`
  - Usage: `const water = createRealWater({ preset: 'pool', width: 4, depth: 4, position: [0, 0.78, 0] }); scene.add(water);` → `water.update(t);`
- **Water Splash (`createWaterSplash(options)`):** Glossy specular ballistic droplets + expanding concentric surface ripple rings (`splash.play(t, tStart)` or `splash.update(t)`).
- **Pouring Stream (`createWaterStream(options)`):** Gravity-arcing faucet/hose/waterfall jet with animated liquid streaks + impact splash (`stream.update(t)`).

## 10. Real 3D Electricity, Lightning & Sparks (`engine/core/ElectricFX.js`, also re-exported by `VolumetricFX.js` & `ComicFX.js`)
- Rendered on `ComicInkPass` **Layer 2 (`POST_INK_LAYER`)** with `AdditiveBlending` + `uSceneDepth` occlusion (3-layer white-hot core + plasma corona + soft bloom in 1 draw call, zero ink borders).
- **Fractal Electric Arc (`createElectricArc(options)`):**
  - Presets (`ELECTRIC_PRESETS`): `'tesla'`, `'lightning'`, `'overload'`, `'plasma'`
  - Usage: `const arc = createElectricArc({ preset: 'tesla', from: [-0.6, 1.3, 0], to: [0.6, 1.3, 0] }); scene.add(arc);` → `arc.update(t)` or `arc.play(t, tStart, duration)`
- **Electric Aura (`createElectricAura(options)`):** Crackling 3D arcs crawling around an orb, prop, or character (`aura.update(t)`).
- **Electric Sparks (`createElectricSparks(options)`):** Glowing incandescent spark shower with gravity & floor bounce at `floorY` (`sparks.play(t, tStart)` or `sparks.update(t)`).

## 11. Real 3D Fire, Flames, Gas Burners & Rising Embers (`engine/core/FireFX.js`, also re-exported by `VolumetricFX.js` & `ComicFX.js`)
- Rendered on `ComicInkPass` **Layer 2 (`POST_INK_LAYER`)** with `uSceneDepth` soft-particle occlusion (`NormalBlending` blackbody flame tongues so fire reads vividly in both daylight and night scenes + `AdditiveBlending` spiraling incandescent embers + deterministic flickering `PointLight`).
- **Real Fire (`createRealFire(options)`):**
  - Presets (`FIRE_PRESETS`): `'campfire'`, `'panFire'`, `'stoveBurner'`, `'candle'`, `'torch'`, `'flamethrower'`
  - Usage:
    ```js
    const fire = createRealFire({ preset: 'panFire', position: [0.22, 1.0, -0.22], scale: 1.0 });
    engine.scene.add(fire);
    // In update(t): fire.update(t);   // Dynamic flare/extinguish: fire.setIntensity(0.0..1.5);
    ```

## 12. Real 3D Glass, Spiderweb Cracks & Voronoi Shatter (`engine/core/GlassFX.js`, also re-exported by `VolumetricFX.js` & `ComicFX.js`)
- Rendered on `ComicInkPass` **Layer 2 (`POST_INK_LAYER`)** with `uSceneDepth` occlusion so inked characters and scenery behind glass remain razor-sharp while shards catch bright beveled rim highlights.
- **Translucent Fresnel Glass (`createRealGlass(options)` / `createGlassMaterial(options)`):**
  - Presets (`GLASS_PRESETS`): `'window'`, `'bottle'`, `'crystal'`, `'mirror'`, `'frosted'`, `'ice'`
  - Supports diagonal comic sheen stripes, chromatic Fresnel rim, and procedural jagged impact cracks (`glass.setCrack(1.0, [0.5, 0.5])`).
- **Voronoi Shattering Glass Pane (`createGlassShatter(options)`):**
  - Seamless 3-stage deterministic progression (`glass.play(t, tImpact)`): intact Fresnel pane → pre-shatter spiderweb crack freeze (`crackLeadSec`) → true 2D-clipped 3D extruded Voronoi shards with radial blast impulse, 3D tumble, multi-bounce floor settling at `worldFloorY`, and 4-point diamond glitter spray.
  - Usage:
    ```js
    const win = createGlassShatter({ preset: 'window', width: 1.34, height: 1.5, worldFloorY: 0, position: [0, 1.4, -0.35] });
    engine.scene.add(win);
    // In update(t): win.play(t, 2.0); // intact -> crack -> shatter at t=2.0s
    ```
- **Omnidirectional Bottle/Crystal Burst (`createShatterBurst(options)`):** 3D jagged glass chunks + diamond glitter exploding from a 3D origin with floor bounce (`burst.play(t, tStart)`).

## 13. Expanded Procedural Comic Texture Library (`engine/core/TextureFactory.js`)
- 24 cached, deterministic, zero-dependency Canvas2D comic textures via unified `createTexture(preset, opts)` or dedicated generators:
  - **Built-in Originals:** `'watercolor'`, `'stipple'`, `'comicTile'`, `'fabric'`, `'fur'`, `'plumage'`, `'woodPlank'`, `'wall'`
  - **Architectural & Outdoor:** `'brick'` (`createBrickWallTexture`), `'concrete'` (`createConcreteTexture`), `'asphalt'` (`createAsphaltRoadTexture`, `markings: 'dashed'|'doubleYellow'|'none'`), `'cobblestone'` (`createCobblestoneTexture`), `'grass'` (`createGrassTexture`, `flowers: true`), `'bark'` (`createTreeBarkTexture`, `moss: true`), `'foliage'` (`createFoliageTexture`, `blossoms: true`)
  - **Interiors, Props & Materials:** `'woodGrain'` (`createWoodGrainTexture`), `'marble'` (`createMarbleTexture`), `'brushedMetal'` (`createBrushedMetalTexture`, `rivets: true`), `'denim'` (`createDenimTexture`, `stitching: true`), `'cardboard'` (`createCardboardTexture`, `tape: true`), `'checkerboard'` (`createCheckerboardTexture`), `'sciFiPanel'` (`createSciFiPanelTexture`), `'carpet'` (`createCarpetTexture`), `'rug'` (`createRugTexture`, `style: 'geometric'|'striped'|'minimal'`)
- Usage:
  ```js
  import { createTexture } from '../core/TextureFactory.js';
  import { createToonMaterial } from '../core/ToonStyle.js';

  const wallMat = createToonMaterial('#ffffff', { map: createTexture('brick', { repeatX: 2, repeatY: 2 }) });
  const counterMat = createToonMaterial('#ffffff', { map: createTexture('marble') });
  ```

## 14. Real-Leaves Procedural 3D Trees (`engine/world/TreeBuilder.js`)
- Builds full multi-level tapered trunks, flared roots, and branching boughs/twigs in **1 merged `BufferGeometry` draw call** (`createTreeBarkTexture`) topped with **1 `InstancedMesh` draw call** of 460–520 crossed 2-plane alpha-cutout botanical leaf-sprig cards (`alphaTest: 0.42`, `leavesMesh.userData.noInk = true` with crisp hand-inked comic outlines baked directly around every individual leaf, petal, or needle so `ComicInkPass` never outlines invisible quad edges).
- Supports per-instance sunlit-to-shaded vertical crown color gradients, dappled shadow casting, and deterministic `onBeforeCompile` vertex wind flutter (`tree.update(t)`).
- **Presets (`TREE_PRESETS`):** `'oak'` (broadleaf dome + moss bark), `'sakura'` (cherry blossom wide crown), `'autumn'` (maple red/orange/gold dome), `'pine'` (conical conifer + needle fronds).
- Usage:
  ```js
  import { createRealTree } from '../world/TreeBuilder.js';

  const tree = createRealTree({ preset: 'sakura', position: [-1.8, 0, -2.5], scale: 1.0, seed: 42 });
  engine.scene.add(tree);
  // In update(t): tree.update(t); // Deterministic wind flutter
  ```
- **Falling Petals & Leaves (`createFallingLeaves(options)` or `fallingLeaves: true` on `createRealTree`):**
  - 1-draw-call `InstancedMesh` of hand-inked single sakura petals, 3-lobed maple leaves, broadleaf oak leaves, or pine sprigs with deterministic wind drift, aerodynamic flutter, smooth ground settling, and static ground-carpet scatter (`groundCount`).
  - Usage:
    ```js
    import { createRealTree, createFallingLeaves } from '../world/TreeBuilder.js';

    const sakura = createRealTree({ preset: 'sakura', position: [-3.1, 0, -2.1], fallingLeaves: true });
    // Or standalone breeze emitter:
    const petals = createFallingLeaves({ preset: 'autumn', count: 90, groundCount: 60, windX: 0.7 });
    // In update(t): sakura.update(t); petals.update(t);
    ```

## 15. Procedural Comic 3D Houses (`engine/world/HouseBuilder.js`)
- Builds multi-part architectural 3D houses with real beveled trim, procedural roof-shingle/scallop/slate and horizontal siding textures, mullioned windows with shutters & flower boxes, porches with columns/railings/steps, paneled doors with brass knobs & porch lanterns, brick chimneys, and instant day/night window-glow toggling.
- **Presets (`HOUSE_PRESETS`):** `'suburban'` (2-story siding home + covered porch + chimney), `'cottage'` (brick + Tudor timber-framed storybook cottage), `'modern'` (2-story cantilevered white stucco + cedar wood cladding + glass balcony), `'townhouse'` (3-story urban rowhouse + mansard roof).
- **Anchors & Helpers:** `house.setWindowGlow(0..1)` toggles daytime sky-sheen vs. warm amber night windows; `house.chimneyTop` (`Vector3`) lets you snap `createRealSmoke` onto the chimney; `house.doorPos` (`Vector3`) marks the front doorstep.
- Usage:
  ```js
  import { createComicHouse } from '../world/HouseBuilder.js';

  const house = createComicHouse({ preset: 'suburban', position: [0, 0, -4], windowGlow: 0 });
  engine.scene.add(house);
  // Switch to cozy night lighting: house.setWindowGlow(1.0);
  ```

## 16. Working Procedural Comic 3D Vehicles (`engine/world/VehicleBuilder.js`)
- Builds sculpted `ExtrudeGeometry` beveled comic vehicles with sloped windshields, diagonal comic-sheen glass, spoked wheels, side mirrors, grilles, chrome bumpers, and full working mechanics.
- **Presets (`VEHICLE_PRESETS`):** `'sedan'`, `'pickup'`, `'van'`, `'scooter'`.
- **Working Driving & Interactive APIs:**
  - `vehicle.driveAlong(curve, t, { duration, loop, easeStop, roadY })`: 100% deterministic spline driving — automatically positions, orients, **auto-steers** front wheels (or scooter fork/handlebars) into turns, spins wheels by exact arc-length traveled, rolls chassis in corners, pitches nose-down on braking, and activates brake lights.
  - `vehicle.setDoorOpen('left'|'right', 0..1)`: swings hinged side doors open/closed (sedan, pickup, van).
  - `vehicle.setHeadlights(on)`: toggles headlights + soft additive Layer-2 volumetric headlight beam cones.
  - `vehicle.setBraking(on)` & `vehicle.setBlinker('left'|'right'|'hazard'|null, t)`: bright brake lights & flashing amber turn signals.
  - `exhaustSmoke: true` option: auto-attaches and updates `createRealSmoke({ preset: 'exhaust' })` on `vehicle.exhaustPos`.
  - `vehicle.driverSeatPos` (`Vector3`): local anchor for seating a `MixamoComicActor`.
- Usage:
  ```js
  import { createComicVehicle } from '../world/VehicleBuilder.js';

  const car = createComicVehicle({ preset: 'sedan', headlights: true, exhaustSmoke: true });
  engine.scene.add(car);
  // In update(t):
  car.driveAlong(roadCurve, t, { duration: 3.3, easeStop: true });
  car.setBlinker(t < 3.3 ? 'right' : null, t);
  car.setDoorOpen('left', THREE.MathUtils.clamp((t - 3.5) / 0.8, 0, 1));
  ```

# Build-Up / Formation Playbook (thermos_nihanvp + drone_buildup_nihanvp)

How the two "assemble it step by step" Shorts were planned, built, transitioned, effected and QA'd. Reference episodes:
`episodes/thermos_nihanvp.js` (23.5 s, cutaway explainer) and `episodes/drone_buildup_nihanvp.js` (31 s, part-by-part build-up).

## 1. Workflow (in order)
1. **Plan on paper first**: hook (0-3.4 s) -> N stages of 3.4-4.4 s -> payoff. One title + one <=38-char caption per stage, one callout plate per stage, one new part per stage.
2. **Gate 0**: read style + mistakes docs, view sheet1..5.
3. **Author the episode** as one file in `assets/engine/episodes/<id>_nihanvp.js` (work in a copy; never pollute the skill dir).
4. **Gate 1/2 QA**: `python3 scripts/qa_sheet.py --episode <id> --times t1,t2,...` (12-15 frames, native 1080x1920, 5 columns). Fix, re-run until clean.
5. **Gate 3**: render in resumable chunks, encode, `-xerror` verify, copy with fsync, sha256 compare, 6-frame strip from the destination file.

## 2. Episode skeleton (deterministic, pure function of t)
```js
export const episodeMeta = { id, title, fps: 30, durationSec, width: 1080, height: 1920 };
export function createEpisode(engine) {
  // 1 build every object ONCE (scene.add), 2 hideAll(), 3 update(t) re-enables only what this beat needs
  function update(t) { hideAll(); if (t < S[1]) {...; return;} if (t < S[2]) {...; return;} ... }
  function getOverlay(t) { return { rich: true, kineticTitle: {...}, subtitle, subtitleYPct: 77 }; }
  return { update, getOverlay, qaShots, qaCameras: [], readyPromise: Promise.resolve() };
}
```
- `const S = [0, 3.4, 7.6, 11.6, 15.4, 19.8, 23.2, 26.6, 31.0]` (stage boundaries). Local time `lc = t - S[k]`.
- **No Math.random / Date / accumulated state.** Every animation is `f(t)` so `seekFrame(n)` and resumable chunk rendering are exact.
- `hideAll()` resets visibility, scale, rotation, plates, beads, shadows, blur discs every frame, so no beat can leak into another.
- **State restoration pattern (formation):** earlier stages' finished parts must be re-applied in every later stage. Wrap them in tiny helpers (`staticFrame()` = `revealFrame(99)`, ESC placement loop, `stack.visible = true`) and call them at the top of each later branch.

## 3. Formation (how parts "build up")
| Technique | Code idea | Used for |
|---|---|---|
| Pop-in | `scale = easeOutBack(smoothstep(t0,t1,lc))`, clamp min 0.0001 | motors, ESCs, plates, feet, props |
| Drop-in | `y = rest + (1 - easeOutBack(k)) * height` | FC stack (0.6 up), battery (0.7 up), ESCs (0.5 up), props (0.35 up) |
| Grow from origin | arm mesh offset `x = L/2` inside a group at the center; animate `group.scale.x` 0->1 | X arms reaching out to motors |
| Stagger | `smoothstep(0.35 + i*0.28, 0.95 + i*0.28, lc)` | each of 4 motors/ESCs/props arrives 0.1-0.3 s after the last |
| Remove the scaffold | scale cardboard 1->0 while spinning `rotation.y` ~0.8 rad in 0.7 s, THEN grow arms (arms start at lc 0.5) | cardboard square disappears, frame takes its place |
| Part swap for cutaway | shrink the 4 solid motors (`1 - swap`) while the big extruded hatched section pops in at `1.25 x` | motor cutaway (magnets + copper coils) |
| Layer in Z | section pieces extruded 0.07 deep, placed at z = 0, .01, .02, .03, .04, .05 (vacuum < coffee < walls < rim < stopper < cap) | no z-fighting between hatch faces |

Drone geometry facts: motors at (+-0.5, 0.10, +-0.5), `SPIN=[1,-1,1,-1]` (diagonals share a direction), arm length `L = sqrt(2)*0.5`, arm group `rotation.y = -atan2(sz, sx)`, ESC at 0.36 along each arm, center plate 0.54 square (extrude depth 0.04, `rotation.x=-PI/2` maps extrusion +z to +y), FC stack on plate at y 0.14, battery at y 0.30 with two strap boxes, cardboard 1.62 x 0.10 x 1.62 with `createTexture('cardboard', {tape:true})`.

Thermos geometry facts: exterior = `LatheGeometry` (steel + red cup + brass band); section = `uShape()` extruded walls (outer 0.46/0.42, vacuum 0.42/0.26, inner 0.26/0.22), coffee rect, rim rects, copper-hatched stopper, red cup; gap deliberately exaggerated (0.16) so arrows fit.

## 4. Transitions
- **Hook = camera pull-back reveal** (drone 0-3.0 s): camera starts at (0.95, 0.62, 1.55) next to one spinning motor, `easeInOut` to the wide high shot (0, 3.9, 5.4) while the 4 motors pop in with 0.05 s stagger. Title 1 "CAN THIS FLY?" (0.25 s) then "LET'S BUILD IT" (2.0 s) = question hook then promise.
- **Stage cut cadence:** hard cut on the stage boundary with the new title typing in at `S[k]+0.1`; the *object* carries continuity (same drone, same camera family), the *title color* changes per stage (gold, orange, blue, green, yellow, cyan).
- **Camera per stage:** each stage lerps camera pos/target with `smoothstep(0, stageLen, lc)` (slow 0.2-0.5 unit drift) so no frame is static. fov 32-34 only.
- **Environment swaps:** bench (honey oak) for hook/frame/ESC/power/props/finale, mint lab for the "brain" stage, so the one abstract beat gets a clean background. Swap only on stage boundaries via `setEnv()`.
- **Intra-stage transitions:** solid -> cutaway = shrink-swap (section 3); exterior -> cutaway on the thermos = spin 1.2 rad + scale to 0 over 0.5 s while the section pops in with a 0.9 rad yaw that unwinds.
- **Finale:** props are already motion-blurred; `lift = easeInOut((lc-0.6)/2.2) * 1.5`, hover bob only after lift settles (`smoothstep(2.6,3.4,lc)`), slight pitch/roll sines scaled by `lift`, camera orbits (`orb = lc*0.12`) and pulls back while target follows `0.6 * height`; contact shadow `syncTo(x, height, z)` shrinks/fades with altitude.

Easing helpers used everywhere: `smoothstep`, `easeOutBack` (c1=1.70158), `easeInOut`, `easeOut`, `lerp` (clamped).

## 5. VFX and motion effects actually used
- **Real GLSL steam** `createRealSmoke({preset:'steam', position})`, `.scale.setScalar(0.55)`, `.update(t)`, added to scene; visible only in hook + finale (set `visible=false` in `hideAll`).
- **Motion-blur props:** blades are two extruded tapered shapes; angle `dir*(2.0*lc + 22*max(0,lc-1.5)^2)` (spin-up ramp). When `smoothstep(2.0,2.6,lc) > 0.5` hide blades and show a `CircleGeometry(0.31)` disc (`MeshBasicMaterial`, transparent, opacity 0.32, `userData.noInk=true`, `depthWrite:false`) tinted CW cyan / CCW red. Avoids 30 fps wagon-wheel aliasing.
- **Signal pulses (FC -> motors):** 16 small `MeshBasicMaterial` spheres, `u = (t*0.7 + j*0.25) % 1`, position along each arm direction from r=0.12 to L, `noInk`.
- **3D heat arrows (thermos):** toon cylinder + cone, centered on origin so `rotation.y=PI` flips direction. Conduction: tail slides to the inner wall then jitters (`sin(stuck*38)`) and shrinks = "blocked". Reflection: forward 0.5 of the cycle, flip, return. Convection: up arrow reverses to down at the stopper.
- **Mirror-coating glints:** thin white `BoxGeometry` strips on the gap faces, scale.y reveals 0->1.
- **CAD cutaways:** `createExtrudedCADPart` + `createCADHatchMaterial('steel'|'darkSteel'|'copper'|custom)` for walls, stator, coils; plain `MeshBasicMaterial` faces for coffee/magnets. Section group tilted toward the camera with `rotation.x = -0.58` (camera elevation ~33 deg).
- **Callout plates** `createCalloutPlate` (billboard planes, `noInk`) with pop-in scale `0.78*easeOutBack`.
- **Contact shadow** `createDynamicShadow`, `syncTo(x, height, z)`.
- Not used in these two: fire, electric, glass, water, granular (all still available; see engine-v2-api.md).

## 6. Lessons / gotchas (new failures from these builds)
1. **Plate text overflow:** the pill canvas holds ~12 characters at the 66 px font. "1 ESC PER MOTOR" and "THRUST > WEIGHT" clipped. Keep plate text <= 12 chars ("4 ESCs", "LIFTOFF!").
2. **Plate position vs titles:** plates placed at z 0.9 looked 30 % bigger and ran off-screen; use z 0.3 and a `0.78` scale multiplier. Park plates where they cannot hit the title (y ~14 %) or caption (y ~77 %): over the red cap, or just above the part, never at the frame top.
3. **Aura needs a real silhouette:** a placeholder box as aura source renders as a yellow slab. Build the aura source from the actual hero meshes (thermos lathe worked) or skip it.
4. **Exaggerate for readability:** gap/arrow/arm dimensions are not to scale; thin arrows (radius 0.02) read as sticks, use shaft 0.034 / head 0.085 x 0.2.
5. **Cutaway scale:** 1.7x filled the whole frame and cropped plates; 1.25x at z 0.6 keeps the 60 % center band.
6. **Props alias at 30 fps** unless replaced by a blur disc once speed is high.
7. Scaled-down hidden parts must still be `visible=false`; ink pass otherwise leaves 1 px outlines.
8. Never rely on object state surviving between frames (resumable render re-seeks arbitrary frames).

## 7. Sandbox/runtime notes
- Browser: Playwright Chromium at `/opt/pw-browsers` (SwiftShader GL). three.js: `cd assets/engine && npm install three@0.160.0` (the server maps `/node_modules/` to `assets/engine/node_modules`, override with `THREE_ROOT`).
- Speed: ~0.8-1.8 frames/s on 1 CPU at 1080x1920. A bash call dies at 300 s, so loop `timeout 285 python3 scripts/render_episode.py --episode <id> --audio a.wav --out /tmp/x.mp4 --duration <s> --workers 1 --resume` until all frames exist; the last run encodes. A 31 s Short = ~930 frames = 4 chunks.
- Frames go to `/tmp/<episode>_frames` (`--frame-dir` to override).
- No TTS here: make a silent 48 kHz stereo WAV (`ffmpeg -f lavfi -i anullsrc=r=48000:cl=stereo -t <dur> a.wav`) and mux a real voiceover later. Say so to the user.
- Sandbox encoder may run x264 `veryfast crf15`; still verify with `ffmpeg -v error -xerror`.

## 8. Reusable build-up recipe
1. Pick a scaffold (cardboard, tray, blueprint) with the first parts already on it.
2. Order stages by what you can SEE being added: structure -> actuators -> controllers -> brain -> power -> output -> payoff.
3. One stage = one new part + one title + one caption + one plate + one camera drift, 3.4-4.4 s.
4. Put a CAD cutaway in the stage whose inner working matters (motor, vacuum wall), nowhere else.
5. Close with the thing doing its job (lift-off / stays hot) and a one-line recap caption.

## 9. Universal kit: `core/BuildupKit.js` (use this for ANY subject)
Write a new build-up video as DATA: copy `episodes/buildup_template_nihanvp.js` (a desk fan, ~170 lines), rename `episodeMeta.id`, replace the parts and the `stages` array.

| Need | Kit function |
|---|---|
| Easing | `smoothstep`, `easeOutBack`, `easeInOut`, `easeOut`, `lerp`, `clamp01` |
| Part arrives | `pop(t0,t1,lc)` (scale), `dropIn(t0,t1,lc,height)` (y offset), `reveal(obj,t0,t1,lc)`, `stagger(i,t0,dur,gap,lc)` |
| Arm/pipe/leg grows outward | `growFromOrigin(group,t0,t1,lc)` (mesh at x=L/2 inside a group) |
| Scaffold leaves | `removeScaffold(obj,t0,t1,lc)` |
| Solid -> cutaway | `swapToCutaway(t0,t1,lc)` returns `{solidScale, cutScale, visible}` |
| Anything that rotates fast | `createSpinner({radius, blades, color})` then `spinner.set(angle, blurK)`; `spinUpAngle(lc, dir, base, accel, t0)` |
| Engineered detail | `createScrew`, `createStandoff`, `createStrap`, `createWire(points)` + `createPulse`/`placeOnWire(bead, wire, u)`, `createLabelPlane(text)` |
| Loops (pulses, arrows) | `phase(t, speed, offset)` |
| Callout plate (safe defaults) | `showPlate(plate,t0,t1,lc,x,y)` (z 0.3, 0.78 scale; auto-registered for the layout checker) |
| Whole timeline | `createStageRunner(engine,{stages,hideAll,setEnv})` -> `update`, `getOverlay`, `qaTimes()` |

Stage object: `{ id, start, end, env, titles:[{from,text,color,sizePx}], captions:[{from,text}], camera:{from:[px,py,pz,tx,ty,tz], to:[...], fov}, update(lc,t) }`.
The runner does `hideAll()` -> `setEnv()` -> camera drift -> your `update(lc,t)` every frame, builds the typed titles and captions, and returns QA times (start+0.8, midpoint, end-0.3 per stage).

### Layout checker (run before every full render)
`python3 scripts/check_layout.py --episode <id> --duration <s> [--step 0.4]`
Flags plates off-screen or inside the title band (6-22 % of height) or caption band (72-84 %), captions over 38 chars, titles likely wider than 960 px, and JS errors. Exit code 1 if anything is found. Plates are only checked when shown through `showPlate`. On the template it caught a plate in the title zone, then a plate off-screen after the first fix; both were fixed and the template and the drone episode now report CLEAN.

### Hook formulas (first 3 seconds)
1. **Question + pull-back:** close-up on a moving part, camera pulls back to the whole scaffold; title asks a yes/no ("CAN THIS FLY?"), then promises ("LET'S BUILD IT").
2. **Claim + proof:** bold counter-intuitive title ("EARPHONES DON'T BLOCK SOUND") over the object, first stage explains it.
3. **Before / after split:** show the finished object for 1 s, hard cut to the bare scaffold, "from this to this".
Always pair the hook title with a caption that states the scope ("six steps from scrap to flight").

### Approval gate
Show the QA contact sheet to the user and wait for approval before a full render when they are available; the full render of a 30 s Short costs about 10 minutes in the sandbox.

### Not yet built (ideas, not features)
Sound-effect set tied to stage timings (use `scripts/build_foley_mix.py` for mixing), flying spec-label flyouts. Do not claim these exist.

## 10. Payoff effects menu: `core/PayoffFX.js`
One-liners for the finale or any emphasis beat. All are closed-form functions of `dt` (seconds since trigger), so seeking and chunked renders stay exact.
```js
const fx = createPayoff(scene, 'dust', { position: [0, 0.05, 0.1], scale: 0.85 });
// in a stage:  triggers: [{ fx, at: 1.0 }]      (and pass payoffs: [fx, ...] to createStageRunner)
// manual:      fx.play(lc - 1.0)   /   fx.hide()
```
| type | look | defaults | notes |
|---|---|---|---|
| `dust` | real GLSL ring burst of dust that settles on the floor | 2.1 s | `position[1]` is the floor height; `scale` widens it |
| `sparkle` | real GLSL sparkle dust | 2.2 s | good for "finished/clean" payoffs |
| `steam` | real GLSL steam puff | 2.4 s | hot things, engines, kettles |
| `sparks` | 22 flat comic stars flying out with gravity | 1.1 s | impacts, power-on, parts snapping together (`count`, `colors`, `seed`) |
| `confetti` | 64 tumbling coloured paper pieces | 2.6 s | celebration finale (`count`, `colors`, `seed`) |
| `glowRing` | 3 expanding rings + white flash | 1.0 s | power connects, signal sent (`radius`, `color`, `orient:'floor'`) |
`cameraShake(engine, dt, {amp:0.05, dur:0.6, freq:26})` or stage field `shake:{at, amp, dur}` (decaying, deterministic; call after the camera is placed).
Tip: one big effect per video (dust or confetti), small ones (sparks, ring) on each stage's "part lands" beat.

## 11. Look presets: `core/LookKit.js` (lighting + depth of field)
Per stage: `look: { lighting: 'warmKey' | {from:'neutral', to:'goldenHour'}, dof: { focus:[x,y,z] | distance, range, blurPx } }`.
- **Lighting presets:** `neutral` (exactly the engine defaults, so untouched episodes are unchanged), `warmKey` (warm key + cool blue rim), `goldenHour`, `coolLab`, `dramatic`. Moves intensity, colour and light direction; `{from,to}` blends across the stage.
- **Depth of field:** an opt-in blur inside `ComicInkPass` (`uBlurPx = 0` = off, output byte-identical to before; verified on the drone episode). Pixels outside `focus +- range` are blurred and their ink lines fade (85 %), so backgrounds go soft and the hero stays crisp. Typical: `range 1.1-1.6`, `blurPx 8-12`; use `range 0.5, blurPx 12` for macro close-ups. Call after the camera is placed (the runner does).
- Direct API: `applyLighting(engine, preset|{from,to,k})`, `setDepthOfField(engine, cfg|null)`.

## 12. State-leak test (the most important new gate)
Bug class: a stage animates an object (position, scale, rotation) that `hideAll()` never resets, so a frame looks different depending on which frame was rendered before it. Sequential renders hide it; resumed chunks, QA seeks and re-renders expose it.
- `scripts/check_layout.py` now evaluates `update(t)` every 0.1 s after unrelated frames (no rendering, ~10 s) and fingerprints everything that is *visible*; any mismatch is reported as `STATE LEAK at t=...`. It caught a deliberate leak and fixed real ones (template spinner position, drone cardboard/stack/battery/props).
- Rule: **every property a stage writes must be reset in `hideAll()`**. Hidden-object noise is ignored by the test.
- `index.html` exposes `window.__EPISODE__ = { ep, engine }` for this test.

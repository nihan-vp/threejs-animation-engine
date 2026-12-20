---
name: threejs-biomechanical-rig-studio
description: Build deterministic, @nihanvp-branded 2-tone vector cel-shaded 9:16 3D explainer Shorts in pure Three.js with Depth+Normal Sobel ink outlines (`ComicInkPass`), Starlight-Casebook-style contextual environments (`StoryEnvironments`, `AncEnvironments`) alongside `WorkshopStudio`, +45° hatched ExtrudeGeometry CAD cutaways, living secondary motion, 3D callout plates, animated wave ribbons, Mixamo comic actors (`MixamoComicActor`), declarative beat sequencing (`StoryDirector`), real GLSL VFX (smoke, water, electric, fire, glass, dust), stroked captions (`ComicOverlay`), Fenrir studio voiceover, 4-gate 1080x1920 QA sheets, resumable Playwright rendering, and `-xerror` verified FFmpeg export. Use whenever the user asks to create a 3D Short, procedural Three.js animation, cel-shaded 3D scene, or viral 3D explainer video.
---
# Three.js Biomechanical Rig Studio (@nihanvp Comic Ink Edition)

Build lightweight, zero-build Vanilla ES Module 3D Shorts in **pure Three.js** calibrated directly to the approved `@nihanvp` benchmarks (`anc_earphone_nihanvp.js`, `not_a_silencer_nihanvp.js`, `not_a_bullet_nihanvp.js` / `references/gold-standard/sheet1..5*.jpg`).

> **Mandatory Pre-Flight Visual Gate (Gate 0):** Before designing, authoring, QA-ing, or exporting ANY episode, you MUST read `references/style-and-quality-gold-standard.md` + `references/mistakes-and-fixes.md` AND visually inspect `references/gold-standard/sheet1_intro_tools_aura.jpg`, `sheet2_vfx_chamber_psi.jpg`, `sheet3_rifling_pistol_outro.jpg`, `sheet4_anc_starlight_environments.jpg`, and `sheet5_silencer_multi_env.jpg` via `view_file`. Never design from memory, and **never** suggest switching to Blender when a Three.js build looks weak—fix the stage, CAD geometry, palette, framing, and VFX inside this Three.js pipeline.

## When to Use

- The user asks to create a vertical (9:16) 3D explainer Short, everyday-tech or mechanical cutaway explainer, viral comedy diorama, or procedural 3D animation in pure Three.js.
- The user wants a **build-up / formation video** (parts assembling step by step, e.g. a drone from 4 motors on cardboard) or a cutaway explainer: read `references/buildup-and-transitions-playbook.md` FIRST (stage plan, formation, transitions, VFX, gotchas).
- The scene requires the crisp `@nihanvp` 2D-in-3D vector-cel look: uniform Sobel ink outlines, lived-in Starlight-Casebook-style contextual environments (or `WorkshopStudio`), `+45°` hatched CAD cutaways, living secondary motion, real GLSL volumetric VFX, Fenrir voiceover, and verified 1080×1920 MP4 export.

## Interactive Kickoff (When Topic/Length Are Not Yet Given)

When the user invokes this skill **without** already giving a specific topic/script and length, ask 2 fast questions (`ask_question` when available):
1. **Topic / script:** Offer 3 punchy, high-retention everyday-tech/engineering explainer ideas + `Custom script — I'll type or paste my own`.
2. **Length:** `15–20s (Ultra-punchy hook)`, `30–40s (Classic viral Short — Recommended)`, or `50–60s (Deep explainer)`.

Skip kickoff immediately if the user already provided a topic, reference video, or script.

## Non-Negotiable Visual & Pipeline Rules (@nihanvp Gold Standard)

Every single Short built with this skill MUST obey all 10 rules—zero exceptions:

1. **Contextual Story-Driven Cel-Shaded Environments (NEVER Constant Repetitive Pegboards or Giant Dark Cubes):**
   - Match the environment to the real-world story instead of repeating a constant pegboard table across every beat. Use bright, lived-in **Starlight-Casebook-style** cel-shaded sets from **`StoryEnvironments.js`** and **`AncEnvironments.js`**—warm honey-oak planked tables (`#DCA674`), sage-mint plaster walls (`#CBE0C9`), sunlit windows with potted plants, airplane cabins with drifting clouds and jet engines, garage bays, street scenes, and luminous mint-sky macro lab backdrops (`createAcousticLabEnv`) for clean X-ray physics beats. Keep **`WorkshopStudio.js`** for classic tool/ballistics bench beats when appropriate.
   - **60% Center-Band Silhouette Rule:** Frame hero objects cleanly inside the center vertical band (`y: 28%–68%`) with generous left/right/top/bottom breathing room using a tight telephoto lens (`fov: 28–36`). **NEVER** let a giant box or prop eat 80–90% of the frame or collide with titles (`yPct: 12–18`) or subtitles (`yPct: 74–78`).
2. **True `ExtrudeGeometry` CAD Cutaways + `+45°` Hatching (ZERO Primitive-Box Cutaways):**
   - **NEVER** build a cutaway by punching a flat rectangle into a `BoxGeometry` or pasting flat colored `PlaneGeometry` sheets on top of a box (e.g., flat cyan sheet for glass, floating sticks for bolts/drills).
   - Author every sliced wall, housing, earbud shell, lock, and mechanical part from **beveled `ExtrudeGeometry` CAD profiles** (`createExtrudedCADPart`) with **bright flat-lit `+45°` CAD cutaway hatching** (`createCADHatchTexture`) and `DoubleSide` normals in `ComicInkPass`.
3. **High-Contrast Graphic-Novel Palette, Rich Detailing & `@nihanvp` Branding:**
   - Use bright, readable illustrated colors: CAD steel (`#BCC9D8`), warm copper (`#DF6A38`), bright brass (`#F4C444`), olive (`#8DA758`), sage-mint (`#CBE0C9`), honey-oak (`#DCA674`), bold red force/noise waves (`#FF4B2B`), cyan anti-noise/coolant (`#29B6F6`), and `#FFD43B` / `#4DA6FF` callouts. Avoid gloomy dark-navy/charcoal slabs that swallow ink lines.
   - Brand every caliper LCD, gauge dial, microchip (`@nihanvp DSP`), nameplate, and studio watermark **`@nihanvp`** (never `@codebruh`).
   - Enrich technical beats with real **visual explainer props, 3D on-object callouts & analogies**: crisp 3D floating rounded pills (`createCalloutPlate` in `AncProps.js`), animated physics ribbons (`createAnimatedWaveTrack`), `@nihanvp` digital caliper, metric scale, pressure/dB gauges (`createDecibelGauge`), 3D force arrows, and real-world cutaway analogies (`createCarMufflerCAD`, `createJackhammerCAD`).
4. **Living Secondary Motion & Dynamic Camera Variety (ZERO Static Stiff Frames):**
   - Every beat must feel **fluid and alive**—never freeze a prop on a dead background. Animate continuous secondary motion tied to `t`: drifting window clouds, vibrating jet wing/engine, rising coffee-cup steam (`AncEnvironments.js`), zipping electrical DSP signal pulses along PCB traces, actively pumping speaker diaphragms, lagging anti-noise chase waves that cancel into flatlines, glowing status LEDs, and subtle float/tilt micro-motion.
   - Vary camera framing dynamically across beats: sweeping 3/4 establishing shots, overhead macro tilts, dive-in cross-section close-ups, and clean orbital pulls—never lock every beat to the same front-on tripod angle.
5. **Hard-Edged Vector-Cel Shading & External Silhouette Aura:**
   - Use `ToonStyle.js` hard-edged 2-tone cel shading with restrained tight speculars (`specThreshold: 0.965–0.968`, `specStrength: 0.55–0.62`) and `ComicInkPass` (`normalThreshold: 0.45`, `DoubleSide` normals).
   - Use 2-layer external golden `createSilhouetteAura` (`setReveal(0..1)`, `userData.noInk = true`) for hero glows—never fuzzy bloom or inner emissive washes.
6. **Real GLSL Volumetric VFX Only (ZERO Primitive Spheres/Cones/Planes):**
   - Always use `VolumetricFX.js` (smoke, explosions, powder, analytical rewind `play(revAge, 0)`), `FireFX.js` (flames, blowtorch, embers + floor `PointLight`—always call `.setIntensity(0)` when hidden!), `ElectricFX.js` (`createElectricSparks`, returning `group` with `.play(t, tStart)`), `WaterFX.js`, `GlassFX.js` (Voronoi shatter), `ImpactDustFX.js`, and `GranularFX.js` composited on `ComicInkPass` `POST_INK_LAYER` (`userData.noInk = true`).
7. **Broadcast-Grade Audio (`Fenrir` Preferred, ZERO Cheap Synthetic SFX):**
   - Generate clean, crisp TTS voiceover first using **`Fenrir`** (default preferred punchy viral-Shorts narrator; `Charon` as alternate documentary voice), 165–179 WPM, normalized 48 kHz stereo WAV, and segment clauses by 20ms RMS silence to lock beat timing.
   - **NEVER** layer cheap synthesized beeps, white-noise bursts, or robotic procedural SFX. Deliver **pure, clean voiceover** by default unless real recorded Foley samples are explicitly requested and verified.
8. **9:16 Safe Typography (`ComicOverlay.js`):**
   - Bold `Baloo` ALL-CAPS kinetic titles/counters at `yPct: 12–18`; crisp stroked `DM Sans` subtitles (`<= 38 chars` per line) at `yPct: 74–78`. Zero overlap with props or frame edges. Always QA text at native **`1080×1920`** (never `540×960`).
9. **Zero Clipping, Zero Floating Parts & Async Ready Gate:**
   - Compute exact world-space contact offsets (`ContactGuard.placeOn`, `groundActor`, `setJawGap`)—never eyeball.
   - Return `readyPromise` from `createEpisode(engine)`. Playwright scripts MUST `await window.__READY__;`, call `window.__ENGINE__.prepareExport()`, and seek deterministically via `window.__ENGINE__.seekFrame(frame)`.
10. **Keep Temporary Episode Files Out of the Core Skill Directory:**
    - Build one-off user episodes in a workspace working copy of `engine/` so temporary scratch files never pollute the saved skill package.

## Mandatory 4-Gate Staged Production Pipeline

Never jump straight to a multi-thousand-frame render. Advance strictly gate by gate:

- **Gate 0 — Benchmark Calibration:** Read `references/style-and-quality-gold-standard.md` + `references/mistakes-and-fixes.md` and inspect `references/gold-standard/sheet1..5*.jpg` via `view_file`.
- **Gate 1 — Hero Prop & Environment Look-Dev QA (`1080×1920`):**
  - Build the contextual environment and hero CAD cutaway props first.
  - Render a 4–6 panel close-up/hero sheet at native `1080×1920` and inspect it side-by-side against `sheet1..5*.jpg`.
  - **Fail & Redesign immediately** if any prop looks like a dark primitive box, lacks beveled `ExtrudeGeometry` / `+45°` hatching, feels flat/static, clips/floats, or eats the caption margins.
- **Gate 2 — Full-Beat Deep Audit (`1080×1920`) + User Visual Sign-Off:**
  - Generate `Fenrir` VO, RMS-lock beats, and author the declarative episode file with full living secondary motion.
  - Render a 12–20 panel contact sheet at native `1080×1920` covering *every* beat and mid-beat transition.
  - Visually inspect every panel for clipping, floating parts, caption collisions, `PointLight` leaks, living motion clarity, and real GLSL VFX quality.
  - **Present the 1080×1920 QA sheet to the user for approval BEFORE launching a full render.**
- **Gate 3 — Resumable Parallel Render + Strict `-xerror` Encode & Verify Gate:**
  - Render frames via `scripts/render_episode.py --resume` into `/tmp` (supports surgical single-beat re-renders by deleting only that beat's frame range).
  - **NEVER encode `-movflags +faststart` directly to a FUSE/mounted output directory.** Always encode locally in `/tmp`:
    ```bash
    ffmpeg -y -v warning -framerate 30 -i /tmp/<frames>/frame_%05d.jpg -i /tmp/<vo>.wav \
      -c:v libx264 -preset medium -crf 18 -profile:v high -level 4.1 -pix_fmt yuv420p \
      -c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart -shortest /tmp/<name>.mp4
    ```
  - **Strict Local Decode Check (`-xerror` mandatory):** Run `ffmpeg -v error -xerror -i /tmp/<name>.mp4 -f null -` (MUST exit `0` with zero stderr; without `-xerror`, FFmpeg can hide corrupt H.264 NAL units!).
  - **Safe Buffered Copy + Destination Re-Verification:** Copy to `artifacts/file_generation/ttl=63d/output/<name>.mp4` via Python `shutil.copyfileobj` + `flush()` + `os.fsync()`, verify identical `sha256sum`, `sync`, re-run `ffmpeg -v error -xerror -i <dest> -f null -` + `ffprobe`, and visually inspect a 6-frame verification strip extracted directly from `<dest>` via `view_file` before presenting to the user.

## Core Engine Modules Reference

- **Contextual Environments (`engine/world/`):**
  - `StoryEnvironments.js` (Starlight-Casebook-style `createWorkbenchEnv`, `createGarageBayEnv`, `createStreetConstructionEnv`).
  - `AncEnvironments.js` (living `createAirplaneCabinEnv` with `update(t)` drifting clouds, vibrating wing/turbofan, rising coffee steam + `createAcousticLabEnv` luminous mint-sky macro grid).
  - `WorkshopStudio.js` (classic tiled floor + pegboard + `createDynamicShadow`).
  - `DioramaBuilder.js`, `HouseBuilder.js`, `TreeBuilder.js`, `VehicleBuilder.js`.
- **CAD Props, Callouts & Cutaways (`engine/world/`):**
  - `AncProps.js` (`createAncEarbudHero` with `+45°` cutaway/PCB/DSP/pumping diaphragm/aura, `createChargingCase`, `createCalloutPlate` 3D floating pills, `createAnimatedWaveTrack` sine/inverted/flatline/erratic speech waves).
  - `SuppressorProps.js` (`createExtrudedCADPart`, `createSuppressorHero`, `createDecibelGauge`, `createCarMufflerCAD`, `createJackhammerCAD`, `createSoundWaveArcs`, `createGasSwirlArc`).
  - `BallisticsProps.js`, `Gate3Props.js`, `PistolCutaway.js`, `PropFactory.js`, `ComicPropLoader.js`.
- **Gold-Standard Benchmark Episodes (`engine/episodes/`):**
  - `anc_earphone_nihanvp.js` (37s fully living everyday-tech explainer with Starlight environments + Fenrir VO — **reference `sheet4_anc_starlight_environments.jpg`**).
  - `not_a_silencer_nihanvp.js` (15.2s multi-environment mechanical explainer — **reference `sheet5_silencer_multi_env.jpg`**).
  - `not_a_bullet_nihanvp.js` (classic WorkshopStudio ballistics benchmark — **reference `sheet1..3*.jpg`**).
  - `drone_buildup_nihanvp.js` (31s build-up/formation Short: hook pull-back, 6 stages — motors+cutaway, frame, ESCs, flight-controller brain, battery, props — then lift-off; 930 frames, silent track; **template for any assemble-it video**).
  - `thermos_nihanvp.js` (23.5s cutaway explainer: lathe exterior, hatched extruded section, 3D heat arrows for conduction/radiation/convection, steam, finale aura).
  - `buildup_template_nihanvp.js` (17.5s desk-fan TEMPLATE written only with `core/BuildupKit.js`; also demonstrates warmKey/goldenHour lighting, depth of field, sparks, glow ring, dust, confetti and camera shake; copy it to make any new build-up video).
  - Both new episodes follow the deterministic `hideAll()` + `update(t)` stage pattern documented in `references/buildup-and-transitions-playbook.md`.
- **Universal build-up kit (`engine/core/BuildupKit.js`):** pop/dropIn/stagger/growFromOrigin/removeScaffold/swapToCutaway, `createSpinner` (blur-disc swap for fast rotation), screws/standoffs/wires/pulses/labels, `showPlate`, and `createStageRunner` (stage list -> titles, captions, camera drift, QA times). API table in `references/buildup-and-transitions-playbook.md` section 9.
- **Payoff effects + look presets (`engine/core/`):** `PayoffFX.js` (`createPayoff`: dust, sparkle, steam, sparks, confetti, glowRing; `cameraShake`) and `LookKit.js` (`applyLighting` presets neutral/warmKey/goldenHour/coolLab/dramatic, `setDepthOfField` opt-in blur in `ComicInkPass`). Both plug into `createStageRunner` stage fields `look`, `triggers`, `shake`. Docs: playbook sections 10-12.
- **Core Shading, Ink & Direction (`engine/core/`):** `Engine.js`, `ToonStyle.js`, `ComicInkPass.js`, `ComicOverlay.js`, `StoryDirector.js`, `CameraDirector.js`, `TransformFX.js`, `ContactGuard.js`, `TextureFactory.js`, `DetailBuilder.js`.
- **Real GLSL VFX (`engine/core/`):** `VolumetricFX.js`, `FireFX.js`, `WaterFX.js`, `ElectricFX.js`, `GlassFX.js`, `ImpactDustFX.js`, `GranularFX.js`, `ComicFX.js`.
- **Rigs (`engine/rigs/`):** `MixamoComicActor.js` (see `references/mixamo-actor-api.md`), `BaseRig.js`, `HumanRig.js`, `QuadrupedRig.js`, `BirdRig.js`.
- **Scripts (`scripts/`):** `render_episode.py` (portable: three.js from `node_modules` or `$THREE_ROOT`, `--frame-dir`, resumable), `qa_sheet.py` (native-res contact sheet of key frames + page error log), `check_layout.py` (automatic plate/title/caption/overflow/console checks AND a ~10 s state-leak test; run before every full render; fix every STATE LEAK by resetting that property in `hideAll()`), `run_qa.py`, `build_foley_mix.py`.
- **Setup (once per environment):** `npm install`; Playwright Chromium must be installed. Renders in 300 s-limited shells: loop `timeout 285 python3 scripts/render_episode.py --episode <id> --audio <wav> --out <mp4> --duration <s> --workers 1 --resume` until frames are complete (last run encodes). Without TTS access, mux a silent WAV and tell the user.
- **Build-up playbook:** `references/buildup-and-transitions-playbook.md` (formation techniques, transitions, VFX recipes, plate/aura/cutaway gotchas, sandbox timing).

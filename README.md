<div align="center">

# Three.js Animation Engine

### Biomechanical Rig Studio — Comic Ink Edition

**Deterministic, 2-tone cel-shaded 3D explainer Shorts in pure Three.js — no Blender, no build step.**

[![Three.js](https://img.shields.io/badge/Three.js-0.160.0-000000)](https://threejs.org/)
[![Node](https://img.shields.io/badge/Node-%3E%3D18-339933)](https://nodejs.org/)
[![Python](https://img.shields.io/badge/Python-3-3776AB)](https://www.python.org/)
[![Format](https://img.shields.io/badge/Output-1080%C3%971920%20%7C%209%3A16-FF4B2B)](#)
[![License](https://img.shields.io/badge/License-MIT-yellow)](LICENSE)

</div>

A complete 3D animation engine built on [Three.js](https://threejs.org/), optimized for
AI-assisted production, and designed as a lightweight alternative to Blender for
vertical explainer videos. Every frame is a **pure, deterministic function of time** —
so any frame can be re-rendered, re-seeked, and QA'd exactly, forever.

---

## Table of Contents

- [Overview](#overview)
- [Highlights](#highlights)
- [Gold-Standard Reference Frames](#gold-standard-reference-frames)
- [Quick Start](#quick-start)
- [Episode Catalog](#episode-catalog)
- [Creating an Episode](#creating-an-episode)
- [Architecture](#architecture)
- [Production Pipeline (4 Gates)](#production-pipeline-4-gates)
- [Scripts](#scripts)
- [References](#references)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

This repository is a **zero-build Vanilla ES Module** engine that renders
broadcast-ready 9:16 (1080×1920) cel-shaded 3D Shorts directly in the browser via
Playwright, then encodes them to H.264/AAC MP4 with FFmpeg.

It ships with:

- A **core engine** (`engine/core/`) — ink outlining, toon shading, camera/story
  direction, procedural textures, and real GLSL volumetric VFX.
- **World builders** (`engine/world/`) — contextual story environments, CAD cutaway
  props, houses, trees, vehicles, and dioramas.
- **Character rigs** (`engine/rigs/`) — degree-based semantic rigs, including a
  Mixamo comic actor with 2-bone IK grabbing.
- **23 episodes** (`engine/episodes/`) — gold-standard benchmarks, a reusable
  build-up template, demos, and QA scenes.
- **Production tooling** (`scripts/`) — resumable parallel rendering, native-res QA
  contact sheets, automatic layout/state-leak checks, and strict export verification.
- **Production references** (`references/`) — the style gold standard, mistake
  playbook, build-up playbook, and full API docs.

> **Agent skill:** [`SKILL.md`](SKILL.md) is the machine-readable skill definition
> for this engine (visual rules, pipeline gates, module map). AI assistants should
> read it — plus [`references/style-and-quality-gold-standard.md`](references/style-and-quality-gold-standard.md)
> and [`references/mistakes-and-fixes.md`](references/mistakes-and-fixes.md) — before
> authoring any episode.

---

## Highlights

### Look — 2D-in-3D vector cel
- **Hard-edged 2-tone toon shading** (`ToonStyle.js`) with restrained, tight speculars.
- **Depth + Normal Sobel ink outlines** (`ComicInkPass.js`) with `DoubleSide` normals,
  so exterior silhouettes *and* interior cutaway walls get crisp ink lines.
- **True `ExtrudeGeometry` CAD cutaways** with bright flat-lit **+45° hatching** —
  never flat planes pasted on boxes.
- **External golden silhouette aura** (`createSilhouetteAura`) for hero reveals —
  no fuzzy bloom, no inner emissive washes.
- **60% center-band framing rule** with a tight telephoto lens (`fov 28–36`), keeping
  heroes clear of titles (`yPct 12–18`) and subtitles (`yPct 74–78`).

### Real GLSL VFX (zero primitive spheres)
- **Volumetric smoke & powder** — domain-warped FBM, ballistic grains, analytical
  reverse-time rewind (`VolumetricFX.js`).
- **Fire** with blackbody flames, embers, and floor light bounce (`FireFX.js`).
- **Electricity** — fractal arcs, auras, and spark showers (`ElectricFX.js`).
- **Water** — Beer-Lambert depth absorption, splashes, pouring streams (`WaterFX.js`).
- **Glass** — Fresnel glass, spiderweb cracks, Voronoi shatter (`GlassFX.js`).
- **Impact dust & granular FX** (`ImpactDustFX.js`, `GranularFX.js`), comic popups,
  smoke poofs, and screen FX (`ComicFX.js`).
- All VFX composite on the ink pass's `POST_INK_LAYER` with scene-depth occlusion.

### Rigs & direction
- **MixamoComicActor** — degree-based semantic poses, expressions, 2-bone arm IK,
  hand grips, prop grabbing/transfer, and look-at ([API](references/mixamo-actor-api.md)).
- **Procedural rigs** — human, quadruped, and bird (`engine/rigs/`).
- **StoryDirector** — declarative beat sequencing (pose, expression, camera, caption, mood).
- **CameraDirector** — cuts, follows, glides, whip pans, dolly zooms, shake, breathing.
- **TransformFX** — squash & stretch, pop-in/out, throw arcs, spring impulses, walk paths.
- **BuildupKit** — the universal build-up kit: pop/drop-in/stagger formation,
  scaffold removal, cutaway swaps, spinners, screws, wires, pulses, callout plates,
  and a stage runner ([playbook](references/buildup-and-transitions-playbook.md)).

### Worlds & props
- **Story environments** — Starlight-Casebook-style workbenches, garage bays, street
  construction, airplane cabins with drifting clouds, and mint-sky acoustic labs.
- **Procedural builders** — houses with day/night window glow, real-leaf trees with
  falling petals, working vehicles (spline driving, doors, headlights, blinkers),
  dioramas, and a beveled prop factory.
- **Explainer props** — 3D callout plates, animated wave ribbons, digital calipers,
  pressure/dB gauges, force arrows, and cutaway analogies.

### Determinism & QA
- **Pure function of `t`** — no `Math.random`, no accumulated state. `seekFrame(n)`
  is exact, so renders are resumable and single-beat fixes are surgical.
- **Automatic layout QA** — plate/title/caption overflow checks plus a state-leak
  (non-determinism) test before every full render.
- **Native-res QA sheets** — 1080×1920 contact sheets for Gate 1/2 visual sign-off.
- **Strict export verification** — local encode + `ffmpeg -xerror` decode check +
  `sha256sum` destination comparison.

---

## Gold-Standard Reference Frames

These five QA sheets (extracted from the approved `not_a_bullet_nihanvp` and
`anc_earphone_nihanvp` Shorts) define the non-negotiable visual quality floor.
Inspect them before building any episode — see
[`references/style-and-quality-gold-standard.md`](references/style-and-quality-gold-standard.md).

| Sheet | Reference |
|---|---|
| Intro tools & aura | ![Sheet 1 — Intro tools & aura](references/gold-standard/sheet1_intro_tools_aura.jpg) |
| VFX chamber & PSI | ![Sheet 2 — VFX chamber & PSI](references/gold-standard/sheet2_vfx_chamber_psi.jpg) |
| Rifling & pistol outro | ![Sheet 3 — Rifling & pistol outro](references/gold-standard/sheet3_rifling_pistol_outro.jpg) |
| ANC Starlight environments | ![Sheet 4 — ANC Starlight environments](references/gold-standard/sheet4_anc_starlight_environments.jpg) |
| Silencer multi-environment | ![Sheet 5 — Silencer multi-environment](references/gold-standard/sheet5_silencer_multi_env.jpg) |

---

## Quick Start

### Prerequisites

- **Node.js ≥ 18** and **npm**
- **Python 3** with `pip install playwright pillow numpy`
- **FFmpeg** (with `libx264`) on `PATH`
- **Playwright Chromium**: `npx playwright install chromium`

### 1. Install

```bash
git clone https://github.com/nihan-vp/threejs-animation-engine.git
cd threejs-animation-engine
npm install            # installs three@0.160.0 + playwright
npx playwright install chromium
```

### 2. Preview an episode in the browser

```bash
npm run dev            # serves the repo root on http://localhost:4173
```

Then open an episode, e.g.
`http://localhost:4173/engine/index.html?episode=buildup_template_nihanvp`.

### 3. QA before you render

```bash
# Headless determinism check — every frame must be seek-order independent
npm run smoke padlock_nihanvp

# Native 1080x1920 contact sheet of key frames
python3 scripts/qa_sheet.py --episode buildup_template_nihanvp \
  --times 1.0,4.0,8.0,12.0,16.0 --out /tmp/qa_sheet.jpg

# Automatic layout + state-leak checks (run before every full render)
python3 scripts/check_layout.py --episode buildup_template_nihanvp --duration 17.5
```

### 4. Render to MP4

```bash
python3 scripts/render_episode.py \
  --episode buildup_template_nihanvp \
  --audio voiceover.wav \
  --out out/buildup_template.mp4 \
  --duration 17.5 --fps 30 --workers 1 --resume

# Strict decode verification (must exit 0 with zero stderr)
ffmpeg -v error -xerror -i out/buildup_template.mp4 -f null -
```

> **Long renders:** rendering runs at roughly 0.8–1.8 frames/sec per CPU at
> 1080×1920. In time-limited shells, loop the render command with
> `timeout 285 ... --resume` until all frames exist — the final run encodes.
> Without a voiceover track, mux a silent 48 kHz stereo WAV
> (`ffmpeg -f lavfi -i anullsrc=r=48000:cl=stereo -t <dur> silent.wav`) and add
> narration later.

---

## Episode Catalog

All episodes live in [`engine/episodes/`](engine/episodes/) and are selected with
`?episode=<id>`. Benchmarks are 1080×1920 @ 30 fps unless noted.

### Gold-standard benchmarks

| Episode | Duration | What it proves |
|---|---|---|
| `not_a_bullet_nihanvp` | 77.6 s | The flagship mechanical explainer — CAD cutaways, volumetric explosions, gauges, rifling. Reference: sheets 1–3. |
| `anc_earphone_nihanvp` | 37.0 s | Everyday-tech explainer with living Starlight environments, wave ribbons, and pumping diaphragms. Reference: sheet 4. |
| `not_a_silencer_nihanvp` | 15.2 s | Multi-environment mechanical explainer. Reference: sheet 5. |
| `padlock_nihanvp` | 20.0 s | **New** — pin-tumbler cutaway explainer: hatched CAD section, pins that ride the key profile so shear-line alignment is emergent, wrong-key jam beat, plug-tail cam → catch → shackle release, finale aura. Determinism-verified; pending Gate 1/2 visual sign-off. |
| `drone_buildup_nihanvp` | 31.0 s | Part-by-part build-up: hook pull-back, 6 formation stages, cutaway swap, lift-off. Template for any assemble-it video. |
| `thermos_nihanvp` | 23.5 s | Cutaway explainer: lathe exterior, hatched extruded section, 3D heat arrows (conduction / radiation / convection), steam, finale aura. |

### Template

| Episode | Duration | What it is |
|---|---|---|
| `buildup_template_nihanvp` | 17.5 s | **Start new build-up videos here.** A desk fan built *only* with `core/BuildupKit.js` — copy the file, rename `episodeMeta.id`, replace the parts and the `stages` array. Also demonstrates lighting presets, depth of field, sparks, glow ring, dust, confetti, and camera shake. |

### Demos & showcases

| Episode | Notes |
|---|---|
| `all_elements_walkthrough` | 15 s @ 24 fps — continuous walkthrough of engine elements. |
| `how_to_create_diamond` | 65.5 s @ 24 fps — long-form procedural explainer. |
| `sandbox_demo` | 12 s @ 24 fps — rig & detail studio sandbox. |
| `codebruh_showcase` | 6 s @ 24 fps — comic ink showcase. |
| `engine_v2_showcase` | 6 s @ 24 fps — Engine v2 feature showcase. |
| `mixamo_actor_demo` | 6 s @ 24 fps — Mixamo actor semantic-pose showcase. |
| `neighborhood_street_demo` | 5 s @ 24 fps, 720×1280 — street diorama with houses/vehicles. |
| `outdoor_trees_demo` | 5 s @ 24 fps, 720×1280 — real-leaf trees in a breeze. |
| `working_vehicles_demo` | 5 s @ 24 fps, 720×1280 — working comic vehicles. |

### QA scenes (Gate 1–4 look-dev)

`gate1_workshop_qa`, `gate2_props_physics_qa`, `gate3_chamber_analogy_qa`,
`gate4_pistol_qa`, `grab_anticlip_qa`, `prop_factory_qa`, `smoke_powder_qa` —
short 6 s scenes used with `scripts/run_qa.py` to verify hero props, physics
contacts, cutaways, IK grabbing, the prop factory, and volumetric smoke/powder
against the gold standard.

---

## Creating an Episode

Episodes are deterministic: build every object **once**, hide everything in
`hideAll()`, and re-enable only what the current beat needs inside `update(t)`.
Every animation is `f(t)` — no `Math.random`, no `Date`, no accumulated state.

```js
import * as THREE from 'three';
import { createWorkshopStudio, createDynamicShadow } from '../world/WorkshopStudio.js';
import { createToonMaterial } from '../core/ToonStyle.js';
import { pop, smoothstep, createStageRunner } from '../core/BuildupKit.js';

export const episodeMeta = {
  id: 'my_episode_nihanvp',
  title: 'My Explainer (@nihanvp)',
  fps: 30,
  durationSec: 20.0,
  width: 1080,
  height: 1920
};

export function createEpisode(engine) {
  const scene = engine.scene;

  // 1. Build every object ONCE and add it to the scene.
  const studio = createWorkshopStudio(engine);
  const hero = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.5, 0.5),
    createToonMaterial('#DF6A38')
  );
  hero.position.y = 0.25;
  scene.add(hero);

  // 2. hideAll() resets visibility/scale/rotation every frame (no state leaks).
  function hideAll() {
    hero.visible = false;
  }

  // 3. update(t) is a pure function of time.
  function update(t) {
    hideAll();
    hero.visible = true;
    hero.scale.setScalar(Math.max(0.0001, pop(t, 0.5, 1.2)));
    hero.rotation.y = t * 0.4;
  }

  function getOverlay(t) {
    return {
      rich: true,
      kineticTitle: { text: 'MY EXPLAINER', color: '#FFD43B', yPct: 15 },
      subtitle: 'every frame is f(t)',
      subtitleYPct: 77
    };
  }

  return {
    update,
    getOverlay,
    qaShots: [],          // optional: [{ name, frame, pos, target }]
    qaCameras: [],
    readyPromise: Promise.resolve()
  };
}
```

For build-up / formation videos, don't hand-roll the stage logic — copy
[`engine/episodes/buildup_template_nihanvp.js`](engine/episodes/buildup_template_nihanvp.js)
and follow [`references/buildup-and-transitions-playbook.md`](references/buildup-and-transitions-playbook.md).

**Non-negotiable rules** (full list in [`SKILL.md`](SKILL.md)):

1. Contextual story environments — never a constant pegboard or giant dark cube.
2. True `ExtrudeGeometry` CAD cutaways with +45° hatching — never flat-plane fakes.
3. High-contrast graphic-novel palette + `@nihanvp` branding on every prop/screen.
4. Living secondary motion in every beat — no static stiff frames.
5. Hard-edged vector-cel shading + external silhouette aura — no bloom.
6. Real GLSL VFX only — never primitive spheres/cones/planes for fire, smoke, etc.
7. Clean voiceover by default — no cheap synthesized SFX.
8. 9:16-safe typography — titles `yPct 12–18`, subtitles `≤ 38 chars` at `yPct 74–78`.
9. Zero clipping / zero floating parts — compute contacts with `ContactGuard`.
10. Keep one-off episodes out of the core skill directory; work in a copy.

---

## Architecture

```
threejs-animation-engine/
├── SKILL.md                  # Agent skill definition (rules, gates, module map)
├── package.json              # three@0.160.0 + playwright; dev/qa/render scripts
├── engine/
│   ├── index.html            # Browser entry — loads ?episode=<id>, exposes automation hooks
│   ├── core/                 # 21 modules: engine, ink, toon, VFX, directors, kits
│   ├── world/                # 14 modules: environments, props, houses, trees, vehicles
│   ├── rigs/                 # 5 rigs: Mixamo actor + procedural human/quadruped/bird
│   └── episodes/             # 23 episodes: benchmarks, template, demos, QA scenes
├── references/
│   ├── style-and-quality-gold-standard.md
│   ├── mistakes-and-fixes.md
│   ├── buildup-and-transitions-playbook.md
│   ├── engine-v2-api.md
│   ├── mixamo-actor-api.md
│   ├── detailing-and-qa-spec.md
│   └── gold-standard/        # 5 reference QA sheets (quality floor)
└── scripts/                  # Render / QA / layout-check tooling
```

### Core modules (`engine/core/`)

| Module | Purpose |
|---|---|
| `Engine.js` | Renderer, scene, camera, lights, deterministic `seekFrame`, automation hooks (`window.__ENGINE__`). |
| `ComicInkPass.js` | Depth+Normal Sobel ink outlines + `POST_INK_LAYER` VFX compositing with scene-depth occlusion. |
| `ToonStyle.js` | Hard-edged 2-tone cel materials with restrained speculars. |
| `ComicOverlay.js` | Kinetic titles + stroked subtitles (9:16-safe). |
| `BuildupKit.js` | Formation kit: pop/drop-in/stagger, scaffold removal, cutaway swaps, spinners, screws, wires, pulses, plates, stage runner. |
| `StoryDirector.js` / `CameraDirector.js` | Declarative beat sequencing; camera cuts, follows, glides, whip pans, dolly zooms, shake. |
| `TransformFX.js` | Squash & stretch, pop-in/out, throw arcs, spring impulses, walk paths. |
| `ContactGuard.js` | Exact contact placement (`placeOn`, `groundActor`, collision resolve) — zero clipping/floating. |
| `TextureFactory.js` | Seeded procedural textures: brick, marble, wood, grass, asphalt, fabric, sci-fi panels, and more. |
| `LookKit.js` / `PayoffFX.js` | Lighting presets + depth of field; payoff effects (dust, sparkle, steam, sparks, confetti, glow ring) + camera shake. |
| `VolumetricFX.js` | Real smoke & powder (FBM + ballistic grains, reverse-time rewind). |
| `FireFX.js` / `ElectricFX.js` / `WaterFX.js` / `GlassFX.js` | Fire & embers; arcs/auras/sparks; water/splashes/streams; Fresnel glass & Voronoi shatter. |
| `ImpactDustFX.js` / `GranularFX.js` / `ComicFX.js` | Impact dust; granular particles; comic popups, smoke poofs, screen FX, scene moods. |
| `DetailBuilder.js` | Silhouette & crease detailing helpers. |

### World modules (`engine/world/`)

| Module | Purpose |
|---|---|
| `StoryEnvironments.js` / `AncEnvironments.js` | Starlight-Casebook sets: workbench, garage bay, street construction, airplane cabin, acoustic lab. |
| `WorkshopStudio.js` | Classic tiled floor + pegboard bench with dynamic contact shadows. |
| `AncProps.js` / `SuppressorProps.js` | CAD heroes, callout plates, wave ribbons, gauges, cutaway analogies, extruded CAD parts. |
| `BallisticsProps.js` / `Gate3Props.js` / `PistolCutaway.js` | Ballistics & pistol cutaway props. |
| `PropFactory.js` / `ComicPropLoader.js` | Beveled built-in props; external `.glb` loader with comic posterization. |
| `HouseBuilder.js` / `TreeBuilder.js` / `VehicleBuilder.js` | Procedural houses, real-leaf trees, working vehicles. |
| `DioramaBuilder.js` | Room dioramas with trim, glass, and contact shadows. |

### Rigs (`engine/rigs/`)

| Module | Purpose |
|---|---|
| `MixamoComicActor.js` | Mixamo `.fbx` → flat comic actor: semantic poses, expressions, 2-bone IK, grips, grab/transfer, look-at. |
| `BaseRig.js` / `HumanRig.js` / `QuadrupedRig.js` / `BirdRig.js` | Procedural rigs with detailing (hair, cuffs, muzzles, plumage). |

Full API details: [`references/engine-v2-api.md`](references/engine-v2-api.md) and
[`references/mixamo-actor-api.md`](references/mixamo-actor-api.md).

---

## Production Pipeline (4 Gates)

Never jump straight to a multi-thousand-frame render. Advance gate by gate:

| Gate | What happens | Tool |
|---|---|---|
| **Gate 0 — Calibration** | Read the style gold standard + mistakes doc; visually inspect `sheet1–5*.jpg`. | `view_file` on `references/gold-standard/` |
| **Gate 1 — Look-dev QA** | Build the environment + hero CAD props; render a close-up QA sheet at native 1080×1920 and compare against the gold standard. Fail & redesign immediately on any primitive-box look, missing hatching, clipping, or caption collision. | `scripts/qa_sheet.py` / `scripts/run_qa.py` |
| **Gate 2 — Full-beat audit** | Generate voiceover, lock beats, author the episode; render a 12–20 panel sheet covering *every* beat and transition. **Get user sign-off before rendering.** | `scripts/qa_sheet.py`, `scripts/check_layout.py` |
| **Gate 3 — Render & verify** | Resumable parallel render → local H.264/AAC encode → `ffmpeg -xerror` decode check → buffered copy with `sha256sum` match → re-verify destination + 6-frame visual strip. | `scripts/render_episode.py` |

---

## Scripts

| Script | Purpose |
|---|---|
| `scripts/render_episode.py` | **Primary renderer.** Resumable parallel Playwright frame rendering + FFmpeg H.264 MP4 export. Supports `--resume`, `--frame-dir`, `--workers`. |
| `scripts/qa_sheet.py` | Gate 1/2 QA: native-res key frames tiled into one contact sheet + console/page error log. |
| `scripts/check_layout.py` | Automatic layout QA: plate/title/caption overflow, console errors, and a ~10 s state-leak (non-determinism) test. Run before every full render. |
| `scripts/run_qa.py` | QA contact sheets from an episode's `qaShots`/`qaCameras` (Pillow stitching). |
| `scripts/smoke_test.mjs` | **Headless determinism QA** (`npm run smoke [episodeId]`): renders every frame forward on one episode instance and backward on a fresh instance and requires byte-identical scene state — the definitive seek-order/state-leak check, no browser needed. |
| `scripts/qa.js` | Node QA panel capture (`npm run qa`). |
| `scripts/render.js` | Node chunked renderer (`npm run render`). |
| `scripts/build_foley_mix.py` | Episode-specific Foley SFX synthesizer/mixer example (edit the hardcoded paths for your episode). |

The Python renderers serve `engine/` over HTTP and map `/node_modules/` to the
repo-root `node_modules` (override with `$THREE_ROOT`).

---

## References

| Document | Contents |
|---|---|
| [`SKILL.md`](SKILL.md) | Skill definition: 10 non-negotiable visual/pipeline rules, 4-gate pipeline, module map. |
| [`references/style-and-quality-gold-standard.md`](references/style-and-quality-gold-standard.md) | The `@nihanvp` visual quality floor: stage, framing, palette, cutaways, VFX, typography, delivery bar. |
| [`references/mistakes-and-fixes.md`](references/mistakes-and-fixes.md) | 10 real production failures and their verified fixes (primitive VFX, NAL corruption, state leaks, …). |
| [`references/buildup-and-transitions-playbook.md`](references/buildup-and-transitions-playbook.md) | Build-up/formation playbook: stage planning, formation techniques, transitions, VFX recipes, gotchas. |
| [`references/engine-v2-api.md`](references/engine-v2-api.md) | Camera, TransformFX, ComicFX, StoryDirector, ContactGuard/IK, and every VFX/world builder API. |
| [`references/mixamo-actor-api.md`](references/mixamo-actor-api.md) | MixamoComicActor semantic rig API (poses, IK, grips, grab/transfer, look-at). |
| [`references/detailing-and-qa-spec.md`](references/detailing-and-qa-spec.md) | Procedural detailing checklist + two-gate visual verification spec. |

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| `404 /node_modules/three/...` in the browser | Run `npm install` at the repo root. The dev server (`npm run dev`) serves the repo root so `/node_modules/` resolves. |
| Page hangs / `window.__READY__` never resolves | Check the console for shader/import errors (`qa_sheet.py` prints them). Episodes must return `readyPromise` from `createEpisode`. |
| `check_layout.py` reports a **STATE LEAK** | A stage animates something `hideAll()` doesn't reset. Reset that property (visibility, scale, rotation, plate, shadow, blur disc) in `hideAll()`. |
| Callout plate text is clipped | Plate text must be **≤ 12 chars**; keep plates at `z ≈ 0.3` with a `0.78` scale multiplier, away from title/caption zones. |
| Props alias / wagon-wheel at 30 fps | Swap fast-spinning blades for a translucent blur disc once angular speed is high (see `BuildupKit.createSpinner`). |
| Fire light leaks into other beats | Call `fire.setIntensity(0)` inside `hideAll()` when hiding any `createRealFire` instance. |
| Scaled-down hidden parts still show 1 px ink outlines | Set `visible = false` — the ink pass outlines even zero-scale meshes. |
| Render is slow / shell times out | Loop `timeout 285 python3 scripts/render_episode.py ... --resume` until frames complete; the last run encodes. |
| `ffmpeg` decode check passes but the file is corrupt | Always verify with `ffmpeg -v error -xerror -i <file> -f null -` (without `-xerror`, corrupt H.264 NAL units are silently masked). Encode locally in `/tmp`, never directly to a mounted output dir. |
| No TTS / voiceover available | Mux a silent 48 kHz stereo WAV and add narration later — say so to the user. |

---

## Contributing

1. **Read the gold standard first** — `SKILL.md`, `references/style-and-quality-gold-standard.md`,
   and `references/mistakes-and-fixes.md`, plus the five reference sheets.
2. **Work in a copy** — build one-off episodes outside the core skill directory so
   scratch files never pollute the engine.
3. **Keep determinism** — every animation must be a pure function of `t`; `hideAll()`
   must reset everything a beat touches.
4. **QA before rendering** — run `check_layout.py` and a native-res `qa_sheet.py`
   for every new episode; never QA overlay text below 1080×1920.
5. **No primitive VFX, no flat-plane cutaways** — use the GLSL modules and
   `ExtrudeGeometry` CAD parts.
6. **Brand `@nihanvp`** on props, gauges, screens, and watermarks (unless the user
   specifies a different handle).

---

## License

MIT — see [`LICENSE`](LICENSE).

---

<div align="center">

Built with Three.js · Rendered with Playwright · Encoded with FFmpeg

**@nihanvp** — Three.js Animation Engine

</div>

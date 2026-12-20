# Style & Quality Gold Standard (`@nihanvp` Benchmark)

The 18 frames in `references/gold-standard/` (extracted directly from the approved `not_a_bullet_nihanvp.mp4` Short) define the **exact user expectation and non-negotiable visual quality floor** for every `@nihanvp` 3D explainer Short. Visually inspect them via `view_file` at Gate 0 before building any new episode:

- `references/gold-standard/sheet1_intro_tools_aura.jpg` — Intro hook (`BULLET` red `X`), `@nihanvp` digital caliper (`9 mm`), end-stop metric scale (`CASING / 19 mm`), 2-layer golden silhouette aura (`CARTRIDGE`), cutaway powder pour (`GUNPOWDER`), and volumetric explosion fireball + shockwave ring.
- `references/gold-standard/sheet2_vfx_chamber_psi.jpg` — Volumetric billowing explosion smoke, racing volumetric deflagration flame + trailing smoke (`DEFLAGRATION`), cartoon fuse gag (`?`), CAD cutaway breech + firing pin + primer spark (`PRIMER`), `@nihanvp` pressure gauge (`34,000 PSI`), and smooth-bore football analogy (`SMOOTH BORE`).
- `references/gold-standard/sheet3_rifling_pistol_outro.jpg` — Helical rifling (`90,000 RPM`), `< 1 ms` blinking eyes + stopwatch spacing, obturation (`0.05 mm` + cork-pop analogy), full cutaway 9mm pistol (`UNLOCK` & `EJECTOR`), and closing hero (`READY`).

---

## 1. Stage, Framing & Camera Discipline (Why the Bullet Short Works)
- **Default Neutral Workshop Stage (`WorkshopStudio.js`):** Warm beige tiled floor + pegboard wall + grounded soft contact shadows (`createDynamicShadow`). Never replace this with cluttered low-poly rooms (crooked stairs, bare shelves, murky walls) on mechanical/engineering explainers unless the user explicitly asks for a room diorama.
- **60% Center-Band Silhouette Rule:** Every hero object, cutaway, or mechanism MUST sit cleanly in the middle band (`y: 28%–68%` of 9:16 height) with clean left/right/top/bottom margins. **NEVER** let a giant box or prop fill 80–90% of the screen or collide with captions.
- **Tight Telephoto Lens (`fov: 28–36`):** Keep mechanical and cutaway framing clean and diagram-sharp with minimal perspective distortion.
- **Pure Three.js Mastery:** Never suggest switching to Blender when a Three.js scene looks weak—fix the stage, CAD geometry, palette, lighting, and VFX directly inside this Three.js pipeline.

## 2. Visual Style, CAD Cutaways & Color Hierarchy
- **2D-in-3D Vector-Cel Look:** Hard-edged 2-tone cel shading (`ToonStyle.js`) — never blurry, airbrushed, or plastic 3D gradients.
- **Restrained Tight Speculars:** Keep specular highlights crisp and narrow (`specThreshold: 0.965–0.968`, `specStrength: 0.55–0.62`).
- **Uniform Comic Ink Outlines:** `ComicInkPass.js` (`normalThreshold: 0.45`) with `DoubleSide` normal pass enabled so both exterior silhouettes and interior cutaway walls receive crisp black ink lines. Mark non-inked VFX (shockwave rings, silhouette auras, volumetric layers) with `userData.noInk = true`.
- **True `ExtrudeGeometry` CAD Cutaways (`+45°` Hatching):** Never cut a flat hole in a `BoxGeometry` or paste flat colored `PlaneGeometry` panels on top of a cube. Build sliced walls, housings, locks, and layers from clean beveled `ExtrudeGeometry` CAD profiles (`createExtrudedCADPart`) with bright flat-lit `+45°` CAD cutaway hatching (`createCADHatchTexture`).
- **High-Contrast Hero Palette:** Warm copper/orange (`#DF6A38`), bright brass (`#F4C444`), bright CAD steel (`#BCC9D8`), tactical olive (`#8DA758`), bold red arrows/warnings (`#FF4B2B`), `#FFD43B` gold titles, and `#4DA6FF` blue mechanical callouts. Avoid dark-navy/charcoal monoliths that swallow outlines.
- **External Silhouette Glow Highlight:** Use the 2-layer external golden silhouette aura (`createSilhouetteAura`) with smooth `setReveal(0..1)` for hero reveals — never fuzzy bloom or inner emissive tinting.
- **Explainer Props & Branding:** Pair mechanical beats with `@nihanvp` digital calipers, metric scales, pressure/temperature gauges, 3D force arrows, and visual analogies. Brand every screen, gauge, badge, and watermark **`@nihanvp`**.

## 3. Volumetric VFX & Physical Motion Bar
- **Zero Primitive VFX:** Explosions, fire, blowtorches, smoke, sparks, water, electricity, and shattering glass MUST use the engine's real GLSL modules (`VolumetricFX.js`, `FireFX.js`, `ElectricFX.js`, `WaterFX.js`, `GlassFX.js`, `ImpactDustFX.js`, `GranularFX.js`) composited on `ComicInkPass` Layer 2 (`POST_INK_LAYER`).
- **Layered Impact Polish:** Pair fire/explosions with incandescent core, rising embers, warm `PointLight` floor bounce (zeroed via `.setIntensity(0)` when hidden), expanding `noInk` shockwave rings, deterministic camera shake, and analytical reverse-time rewind (`play(revAge, 0)`).
- **Physical Contact & Weight:** Every drop or floor bounce triggers ink-outlined 3D impact dust (`ImpactDustFX.js`). Every tool, jaw, hand, bolt, or prop contact must be mathematically flush — zero clipping, zero floating air-gaps.

## 4. Typography, Audio & 4-Gate Delivery Bar
- **Typography (`ComicOverlay.js`):** Bold `Baloo` ALL-CAPS kinetic titles/counters at `yPct: 12–18` and crisp stroked `DM Sans` subtitles (`<= 38 chars` per line) at `yPct: 74–78`. Always QA at native `1080×1920`.
- **Clean Voiceover Default (Zero Cheap Synthetic SFX):** Sync beats and subtitles to 20ms RMS-segmented TTS narration (`165–179 WPM`, 48 kHz WAV). **Never** add harsh homemade/procedural synthesized SFX; keep pure clean VO unless real recorded Foley is explicitly requested.
- **Mandatory 4-Gate QA & `-xerror` Delivery:** Gate 0 (inspect `sheet1..3*.jpg`) → Gate 1 (Hero CAD Look-Dev 1080×1920 QA) → Gate 2 (Full-Beat 1080×1920 Deep Audit + User Approval) → Gate 3 (Resumable `/tmp` render, local `/tmp` H.264/AAC encode, `ffmpeg -v error -xerror -i <file> -f null -` on both `/tmp` and destination, `sha256sum` match, and 6-frame visual strip inspection from the destination MP4).

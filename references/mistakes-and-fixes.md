# Production Mistakes & Verified Fixes (`threejs-biomechanical-rig-studio`)

Read this file before authoring, QA-ing, or exporting any episode. Every entry below is a real production failure that happened on a live Short, why it happened, and the exact fix that prevents it from ever happening again.

---

## 1. Primitive Spheres / Flat Shapes for Explosions & Fire ("The Parachute Explosion")
- **Mistake:** Built an explosion out of 6 `SphereGeometry` meshes with `MeshBasicMaterial` and a racing flame out of a flat 2D triangle + 4 grey spheres, ignoring the engine's built-in volumetric GLSL shaders.
- **Fix:** **NEVER** build explosions, fire, blowtorches, smoke, dust, water, electricity, or shattering glass out of primitive spheres, cones, or flat triangles.
  - **Explosions:** Combine `createRealSmoke({ preset: 'explosion', hotCore: 1.0, floorY: 0.04, scale: 0.66 })` + `createRealFire({ preset: 'campfire', celMix: 0.20, scale: 0.68, emberCount: 84 })` + an expanding ground shockwave `RingGeometry` (`userData.noInk = true`) + deterministic sinusoidal camera impact shake.
  - **Rewind Gags (`<<`):** Feed `VolumetricFX` reverse age (`explosionSmoke.play(revAge, 0.0)`) so the smoke and fireball physically suck back into the origin.
  - **PointLight Leak Guard:** Always call `fire.setIntensity(0)` inside `hideAll()` when hiding any `createRealFire` instance, otherwise its internal `PointLight` stays lit in other beats.

## 2. Blurry 3D Gradients & Overblown Specular Reflections
- **Mistake:** Soft multi-stop toon ramps and wide specular bands made metallic props look airbrushed/plastic instead of crisp 2D-in-3D vector cel art.
- **Fix:** Use hard-edged vector-cel shading in `ToonStyle.js` with tightly restrained speculars (`specThreshold: 0.965–0.968`, `specStrength: 0.55–0.62`). For mechanical cross-sections, use bright flat-lit `+45°` CAD cutaway hatching (`createCADHatchTexture`) and enable `DoubleSide` in `ComicInkPass.js`'s normal pass so interior cutaway walls receive crisp ink lines.

## 3. Wrong Highlighting / Glow Style
- **Mistake:** Used inner emissive color washes or blurry bloom instead of a clean 2D-style external silhouette highlight.
- **Fix:** Use `createSilhouetteAura` (2-layer expanded silhouette shell with warm golden outer halo and `userData.noInk = true`), animated cleanly via `aura.setReveal(0..1)`.

## 4. Prop & Measurement Tool Clipping or Hovering
- **Mistake:** Measurement scales clipped through the bullet, vernier caliper jaws hovered off the outer diameter, and sledgehammers/drills/bolts floated or clipped through safe walls.
- **Fix:** Compute exact world-space contact dimensions (`setJawGap`, `ContactGuard.placeOn`) and place tool pivots at the true grip/handle butt instead of eyeballing offsets. Always inspect a zoomed-in Gate 1 QA frame of every physical contact before full animation.

## 5. Wrong Channel Branding (`@codebruh` Instead of `@nihanvp`)
- **Mistake:** Left hardcoded `@codebruh` text on the caliper LCD, studio wall watermark, and pressure gauge dial.
- **Fix:** Always brand user episodes **`@nihanvp`** across all props, gauges, nameplates, screens, and studio watermarks unless the user explicitly specifies a different handle.

## 6. Giant Dark Boxy Cubes, Cluttered Custom Rooms & Flat-Plane Cutaways ("The Bad Safe Render")
- **Mistake:** Replaced `WorkshopStudio.js` with a crude low-poly basement, placed a giant dark-navy `BoxGeometry` safe eating 85% of the 9:16 frame (colliding with captions), faked a tempered-glass relocker with a flat cyan rectangle and yellow bar, and faked anchor bolts with floating sticks—producing a flat, amateur result nowhere near the bullet Short.
- **Fix:**
  - **Stage:** Always default mechanical/object explainers to **`WorkshopStudio.js`** (clean warm beige tiled floor + pegboard wall + `createDynamicShadow`).
  - **Framing:** Enforce the **60% Center-Band Silhouette Rule** (`y: 28%–68%`) with telephoto `fov: 28–36` so every hero prop has generous breathing room away from top titles (`yPct: 12–18`) and bottom subtitles (`yPct: 74–78`).
  - **Geometry & Palette:** Build every cutaway from beveled `ExtrudeGeometry` CAD profiles with bright flat-lit `+45°` CAD cutaway hatching and high-contrast illustrated colors (`#BCC9D8`, `#DF6A38`, `#F4C444`, `#8DA758`, `#FF4B2B`). Never paste flat planes onto dark cubes.
  - **Gate 1 + Gate 2 Sign-Off:** Always pass Gate 1 (Hero CAD Look-Dev QA vs `sheet1..3*.jpg`) and get user sign-off on the Gate 2 1080×1920 QA sheet before launching a full multi-thousand-frame render.

## 7. Framing, Subtitle Edge Clipping & Unseen-Beat Overlaps
- **Mistake:** Only inspected a few hero frames and missed mid-beat flaws: clipped gauges, subtitles extending past 9:16 margins, overlapping icons, and off-frame props.
- **Fix:** Always run a **12–20 panel Deep Audit** covering *every* beat and transition at native **`1080×1920`** (never QA overlay text at `540×960`). Keep subtitles `<= 38 chars` per line at `yPct: 74–78` and titles at `yPct: 12–18`.

## 8. Cheap Homemade / Synthesized SFX Ruining Voiceover
- **Mistake:** Layered procedural/synthetic white-noise bursts, sine sweeps, or harsh oscillator SFX under the voiceover, making the Short sound amateur.
- **Fix:** **NEVER** synthesize cheap procedural SFX. Default to **pure, broadcast-grade TTS voiceover** (48 kHz normalized WAV) unless real recorded Foley samples are explicitly requested and verified.

## 9. MP4 H.264 NAL Corruption & Silent Exit-0 Decode Checks
- **Mistake:** Encoded `-movflags +faststart` directly to a mounted output directory (corrupting H.264 NAL units), AND ran `ffmpeg -v error -i <file> -f null -` without `-xerror` (or piped through `head`), which masked decode errors with exit code `0`.
- **Fix:**
  1. **Always encode locally to `/tmp/<name>.mp4`** (`-c:v libx264 -preset medium -crf 18 -profile:v high -level 4.1 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart -shortest`).
  2. Verify locally with **`ffmpeg -v error -xerror -i /tmp/<name>.mp4 -f null -`** (MUST exit `0` with zero stderr; NEVER pipe to `head` without `set -o pipefail`).
  3. Copy to the final output directory via buffered Python `shutil.copyfileobj` + `flush()` + `os.fsync()`, verify identical `sha256sum`, `sync`, and **re-run `ffmpeg -v error -xerror -i <dest> -f null -`** + `ffprobe`.
  4. Extract a 6-frame verification strip directly from `<dest>` and inspect it via `view_file` before presenting to the user.

## 10. Playwright Ready-Gate, Long-Render Timeouts & Bailing Out to Blender
- **Mistake:** Polled `window.__READY__ === true` (it is a Promise), re-rendered full episodes from scratch for single-beat fixes, and suggested switching to Blender when Three.js look-dev fell short.
- **Fix:**
  - Always `await window.__READY__;`, call `window.__ENGINE__.prepareExport();`, and seek via `window.__ENGINE__.seekFrame(frame)`.
  - Use `scripts/render_episode.py --resume` so long renders survive timeouts and single-beat fixes only require deleting that beat's frame range and re-running `--resume`.
  - **Never bail out to Blender** when a Three.js Short looks weak—this Three.js engine already proved its visual bar on `not_a_bullet_nihanvp`; fix the stage, CAD geometry, palette, framing, and VFX inside Three.js.

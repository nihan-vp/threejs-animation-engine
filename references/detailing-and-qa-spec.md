# Procedural Detailing & Staged QA Spec

## 1. Procedural Texture Contrast Guardrails
- Base colors use vibrant graphic-novel hues (`#28A382`, `#F4A261`, `#3A506B`, `#E76F51`).
- Secondary pattern strokes (tabby stripes, fabric weaves, wood grain, brick mortar) are computed via `adjustLuminance(hex, delta)` with `|delta|` clamped between `0.12` and `0.22`.
- Every texture generator accepts a deterministic integer `seed` and caches results in a `Map` keyed by JSON parameters.

## 2. Silhouette & Crease Detailing Checklist
- **Human:** Hair cap or beanie rim, neck collar ring, sleeve/pant cuffs, belt buckle, rounded shoe soles.
- **Dog & Cat:** Contrasting muzzle bridge, pink inner-ear triangles, glossy wet nose, segmented collar + metallic tag, `NoInk` whiskers.
- **Bird:** Scalloped breast plumage, split two-tone beak, eye rings, overlapping primary feather blades on outer wings.
- **Diorama:** World-UV hardwood planks, baseboards, crown moldings, corner trim, translucent glass with `NoInk` highlight streaks.

## 3. Two-Gate Visual Verification
- **Gate 1 (Hero Rigs & Props):** Close-up framing verifying facial expressions, fur/plumage sharpness, ink outline thickness (`1.35px` equivalent), and ground contact.
- **Gate 2 (Cutaway Set & Action Beats):** Wide/medium 9:16 framing verifying headroom, cutaway visibility, and zero prop clipping.

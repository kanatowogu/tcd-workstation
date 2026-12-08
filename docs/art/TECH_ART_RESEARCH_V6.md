# Technical Art Research — TCD v6.0

**Owner:** `@tech-art-researcher`  
**Scope:** Evaluate 5 external technical-art references for license-safe, high-craft procedural techniques applicable to TCD's Three.js/R3F 3D desk (`RetroDeskRenderer.tsx`, `OrganicMutations3D.tsx`), perceptual overlays (`PerceptualAlienationLayer.tsx`), and nested low-fi pixel games (`AllegoryRpgEngine.tsx`, `RulePatchApp.tsx`).

---

## 1. Reference Audit & License Status

| # | Reference | Publicly Verified Focus | License / IP Boundary | Verdict for TCD v6.0 |
|---|---|---|---|---|
| 1 | `zidingz.com/procedural-splat-studio/` (Ziding Zhang) | WebGL2 hand-coded procedural Gaussian splats (e.g. 210k-blob rainy street), CPU-baked point lights & box occluders, low-fi film post-pass (downscale, halation, grain, ordered dither). | Personal showcase (no OSS license). **Do NOT copy code/assets.** Extract general graphics algorithms only. | **Adopt patterns** (CPU-baked crevice/light AO, film halation + LUT pass, parametric scene specs). Skip splat rasterizer. |
| 2 | `github.com/sparkjsdev/spark` (World Labs — `@sparkjsdev/spark`) | Three.js-native 3DGS renderer (`SparkRenderer`, `SplatMesh`), **Dyno** typed JS→GLSL GPU graph, SDF spatial editing, Web Worker/WASM depth sorting, LoD streaming. | **MIT License** (fully compatible). | **Skip for v6.0 core.** Soft ellipsoid splats clash with TCD's crisp depth-outlined PS1 desk and add worker/sort overhead. Borrow **SDF masking** idiom in standard Three.js shaders. |
| 3 | `sparkjs.dev/docs/procedural-splats/` | `constructSplats` / `PackedSplats.pushSplat(pos, scale, quat, opacity, color)` and procedural layout helpers (`constructGrid`, `constructAxes`). | **MIT License** (`@sparkjsdev/spark`). | **Skip runtime dependency**; mirror the clean **builder-callback + instanced buffer** pattern using `THREE.InstancedMesh` for zero-overhead procedural clusters. |
| 4 | `x.com/eddietree/status/2128950412950786085` (Eddie Lee / `eddietree`) | *Note:* Specific X status was not retrievable via public web index (login wall); no tweet-specific claims fabricated. Public `eddietree` craft (Vertex Shader Art / GLSL) centers on pure-math vertex displacement & SDF stylized shading. | General GLSL math idioms only (no code copied). | **Adopt pure-GLSL vertex displacement & SDF shading** for organic pulse/vessels without CPU geometry rebuilds. |
| 5 | `zidingz.com/belltower-beneath-the-archive/` (Ziding Zhang) | Raw WebGL2 procedural-pixel Metroidvania with live inspectable G-buffer passes (keys `1–7`: Albedo, Normals, Depth, Occluders, Light & Shadows, HDR Bloom). | Personal showcase (no OSS license). **Do NOT copy code/art.** Extract 2D deferred-lite lighting pattern only. | **High value for `AllegoryRpgEngine.tsx`** — adapt a lightweight 2D Albedo + Occluder + Dithered Lightmap pipeline for TCD's nested pixel games. |

---

## 2. Honest Artistic-Value Verdict (No Forced Gaussian Splatting)

**Do NOT integrate 3D Gaussian Splatting (`@sparkjsdev/spark`) into TCD v6.0.**
1. **Aesthetic mismatch:** TCD's 3D workstation (`RetroDeskRenderer.tsx`) already achieves a sharp, cohesive PS1/bureaucratic identity via half-float depth-edge ink outlines, 2×2 ordered dithering, and procedural `canvasTextures.ts` PBR maps. Gaussian splats produce fuzzy, soft-edged silhouettes that muddy depth-edge outlines and undermine crisp paper/CRT/organic contrast.
2. **Performance & complexity risk:** Splats require per-frame camera-space depth sorting (Web Worker/WASM) and heavy overdraw alpha blending. TCD targets `>= 55 FPS` while simultaneously rendering a 3D desk, CRT OS DOM/Canvas, and perceptual overlays.
3. **Better native fit:** Standard Three.js `InstancedMesh`, vertex-color AO baking, custom `onBeforeCompile` / `ShaderMaterial` SDF masks, and a low-res 2D Canvas/WebGL2 deferred-lite compositor for nested pixel games deliver **higher visual craft at < 1 ms GPU cost**.

---

## 3. Top 5 Reusable Procedural-Art Recipes for TCD v6.0

### Recipe A — CPU-Baked Crevice AO & Subsurface Tint on Procedural 3D Props
*Inspired by Procedural Splat Studio's baked-in-code lighting (zero per-frame light loops).*
- **Target:** `src/components/OrganicMutations3D.tsx`, `src/utils/deskGeometry.ts`
- **Technique:** When constructing procedural organic clusters or hero props (flesh blooms, tendrils, eyeballs), compute a `color` `BufferAttribute` once at build time:
  - **Contact AO:** Darken vertices near desk/wall contact planes (`smoothstep(0.0, 0.08, y - deskY)`) to ground props and eliminate floating/seam artifacts.
  - **Crevice AO:** Darken inward-facing vertices relative to cluster centroid (`dot(normal, normalize(pos - clusterCenter))`).
  - **Subsurface/Rim Warmth:** Bake subtle venous magenta/amber tint into thin tips so `vertexColors: true` enriches PBR materials at **0 ms/frame**.
- **Anti-repetition:** Pair with seeded per-instance scale/twist/hue jitter via `InstancedMesh.setColorAt()` for secondary micro-clusters while reserving 1–2 larger, hand-anchored hero structures in the flanks/background.

### Recipe B — 1D Palette-Ramp LUT + Thresholded Halation + 4×4 Bayer in `RetroDeskRenderer.tsx`
*Inspired by Procedural Splat Studio's film post-pass; extends TCD's existing half-float shader.*
- **Target:** `src/components/RetroDeskRenderer.tsx`
- **Current state:** Uses hardcoded `clinic` / `dream` tint math + 2×2 Bayer dither + 8 FPS grain.
- **Upgrade (low-cost, high-impact):**
  1. **1D Color-Ramp LUT (`DataTexture`, 64×1 RGBA, `LinearFilter`):** Define distinct authored tonal ramps per stage/route (`S1_FLUORESCENT`, `S2_DAMP_ARCHIVE`, `S3A_CLINIC_BLEACH`, `S3B_FEVER_BLOOM`) and blend smoothly via a `uLutMix` uniform rather than abrupt integer `uGrade` switches.
  2. **Cheap 5-Tap Emissive Halation:** Sample 4 diagonal neighbors at `2.0 * texel` around pixels exceeding luma `> 0.78` (CRT glow, desk lamp, fever blooms) and add warm/phosphor bleed (`0.08–0.14` weight). No extra render target needed.
  3. **4×4 Ordered Bayer Matrix:** Replace the 2×2 dither formula in midtones/shadows with a 4×4 Bayer threshold for richer retro tonal transitions without harsh checkerboard banding.

### Recipe C — Analytic 3D SDF Masks & Pure-Shader Organic Pulse
*Distilled from Spark Dyno's SDF spatial modifiers & vertex-shader art idioms.*
- **Target:** `src/components/OrganicMutations3D.tsx`, `src/components/PerceptualAlienationLayer.tsx`
- **Technique:**
  - **3D Organic Pulse & Creep (`onBeforeCompile`):** Pass `uTime` and `uCreepRadius` into organic materials; displace vertices along normals using low-frequency 3D sin/simplex waves weighted by `smoothstep(r + 0.15, r - 0.15, length(worldPos - origin))`. Lets organic growths breathe and spread smoothly across stages without rebuilding geometry.
  - **Viewport-Safe Boundary Framing:** Combine explicit camera-frustum anchor bounds (fixing clipped edge props) with subtle shader-driven rim attenuation on background flank growths so nothing terminates as a hard, flat polygon slice against the screen edge.
  - **Anatomical Scleral Vessels (`PerceptualAlienationLayer.tsx`):** Generate branching, tortuous conjunctival/episcleral arcades procedurally via recursive/L-system Bezier polylines originating from the **outer viewport periphery** (tapering width `2.6px → 0.4px`, irregular bifurcations, subtle `sin(uTime)` pulse + micro-drift), rendered to an offscreen cached canvas or lightweight SVG/WebGL layer—never uniform straight corner twigs.

### Recipe D — 2D Deferred-Lite Pixel Lighting Pipeline for Nested Games
*Distilled from The Belltower Beneath the Archive's G-buffer pixel architecture.*
- **Target:** `src/games/AllegoryRpgEngine.tsx` (all 4 fables, especially *The Basement Meter Reader* and *The First Primer: Going Home*)
- **Internal Resolution:** Render at crisp low-res (`320×180` or `480×270`), upscale with `imageSmoothingEnabled = false` / `image-rendering: pixelated`.
- **3-Pass Compositor (pure Canvas2D or tiny WebGL2 quad, >60 FPS):**
  1. **Albedo + Sprite/Collage Pass:** Draw per-fable authored tiles/collage sprites (no flat programmer rectangles).
  2. **2D Occluder & Lightmap Pass (half-res `160×90`):** Maintain a compact wall-segment / grid occluder array. Cast 2D visibility fan or short DDA shadow rays from the player's flashlight cone (*Basement Meter Reader*) or pulsing doorway/bloom lights (*Going Home*) to paint a colored lightmap.
  3. **Dithered Shadow & Palette-LUT Composite:** Multiply albedo by lightmap, applying a **4×4 Bayer dither threshold** on the light falloff curve so flashlight cones and shadows step cleanly into crunchy, *Corpse Party* / *FAITH*-style pixel bands instead of blurry smooth alpha gradients. Add optional subtle bloom around emissive pixels (lanterns, glowing eyes, CRT text).
- **Dev Inspector Hook:** Expose a `DevMenu` / debug toggle (`Albedo | Occluders | Lightmap | Final`) so `@art-director` and `@qa-critic` can verify lighting readability immediately.

### Recipe E — Parametric Scene & Fable Spec Format (LLM/Codex-Friendly)
*Distilled from Procedural Splat Studio's code-first spec workflow.*
- **Target:** `src/data/v6NestedGames.ts` + `src/games/AllegoryRpgEngine.tsx`
- **Pattern:** Keep every nested game's visual identity data-driven via a compact typed visual preset:
  ```ts
  export interface FableVisualSpec {
    internalRes: [number, number];       // e.g. [320, 180]
    paletteLut: string[];                // 8–16 authored hex stops
    lightingMode: 'warm-domestic' | 'flashlight-cone' | 'stark-corridor' | 'surreal-bloom';
    ditherStrength: number;              // 0.0–1.0 (4x4 Bayer)
    bloomThreshold: number;              // luma cutoff for emissive halation
    grainOpacity: number;                // subtle animated film/CRT grain
  }
  ```
- Lets `@art-director` tune mood per fable without touching engine code, and keeps Codex's implementation modular and deterministic.

---

## 4. Performance Guardrails (TCD v6.0)
- **Target:** `>= 55 FPS` in Chrome WebGL2 with 3D desk + CRT OS + nested game active.
- **Rules:**
  - Bake static organic AO/tint once on mount (`useMemo`), never per-frame on CPU.
  - Keep `RetroDeskRenderer` single-pass (5-tap halation inline; no multi-pass Gaussian blur chain).
  - Run `AllegoryRpgEngine` lightmap at half internal resolution (`<= 160×90`) and pause 3D shadow-map updates while the player is focused inside a CRT nested game.
  - Dispose all `DataTexture` LUTs and offscreen canvases on unmount.

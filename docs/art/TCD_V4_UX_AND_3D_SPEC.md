# TCD v4.0 — 3D Organic Horror, Stage Mutations & Desk/CRT UX Specification

> **Owner:** `@art-director`  
> **For:** `@codex-lead` (3D/UX/Shader/Texture implementation), `@narrative` (S1–S4 prop sync), `@qa-critic` (visual & ergonomics verification)  
> **Asset Pipeline:** Procedural Three.js + `CanvasTexture` + GPT Image 2.6 (`scripts/image26.mjs`) ONLY. **Never use Nano Banana.**

---

## 1. Research Synthesis: Concrete Design Techniques (No Cheap Tropes)

| Reference | Technique Extracted for TCD v4.0 | Anti-Pattern Explicitly Banned |
|---|---|---|
| **PS1 Horror** (*Buckshot Roulette*, *Squirrel Stapler*, *Iron Lung*) | **Flat-shaded architecture vs. Smooth-shaded low-poly flesh**: keep steel, wood, and paper crisp & faceted (`flatShading: true`), but shade organic horror meshes (maggots, flesh, fleshy blooms, living lamp neck) with **low-poly smooth shading (`flatShading: false`)** + low-res `64×64`/`128×128` `NearestFilter` textures + subtle vertex wobble. That shading mismatch creates an unmistakable "inflated/clay/wet" body-horror uncanniness without high-poly gore. | No fullscreen red tint spam, no VHS/chromatic-aberration filter crutches, no cheap jumpscare popups. |
| ***Saya no Uta*** | **Perceptual Inversion (S3-B "恶心美丽" / Disgustingly Beautiful)**: Horror and euphoria rise *simultaneously*. The same physical mass that is rot/organs in S3-A is rendered in S3-B as warm, fragrant, sunlit fleshy flora, butterflies, and affectionate living furniture welcoming the clerk home—yet close inspection reveals pulsing veins under petals, tooth-like stamens, and breathing wood. | Never make S3-B goofy, cartoon-pastel, or generic "flower power". It must feel *biologically wet, tender, and deeply wrong*. |
| ***DDLC*** | **Normality-First Contrast**: S1 must be **99% grounded 1980s–90s clerical realism**. Anomalies enter as quiet physical intrusions in S2 before full spatial transformation in S3. | Zero premature blood, zero glitchy UI text, zero horror lighting in S1. |
| ***Papers, Please* & *The Room*** | **Tactile Diegetic Ergonomics**: Every paper drag, chisel-marker stroke, padlock dial detent, and pneumatic submission must feel weighted, smooth, and unambiguous—zero teleport-snapping, zero accidental clipping, zero text-button clutter. | No non-diegetic tutorial banners, no stiff instant-Y teleports, no tiny frustrating hitboxes. |

---

## 2. Real 3D Stage & Route Mutations (PS1 Low-Poly Organic Horror)

All stage/route mutations are **real 3D meshes, materials, and animations in world space**—never 2D screen overlays.

### 2.1 Shading & Texture Contract
- **Hard Props (Desk, Cabinet, CRT, Metal, Paper):** `flatShading: true`, low-segment primitives (`6–12` sides), `128×128`–`256×256` `THREE.NearestFilter` textures.
- **Organic Horror & S3-B Living Flora/Fauna:** **Low-poly (`80–350` tris per cluster) with `flatShading: false` (smooth-shaded)**, `64×64` or `128×128` `THREE.NearestFilter` wet/veined/chitin textures, `roughness: 0.28–0.42` (damp specular sheen), and subtle `useFrame` vertex/scale breathing (`sin(t * freq + phase)`).
- **Performance Budget:** Use `THREE.InstancedMesh` (or small fixed object pools ≤ 24 instances) for crawling bugs, maggots, and flying insects/butterflies. Zero `castShadow` on tiny insects/maggots. Zero `setState` in `useFrame`.

### 2.2 Stage & Route Atmosphere Matrix

| Stage / Route | Room & Lighting | Real 3D Biological / Spatial Mutations |
|---|---|---|
| **S1 (Baseline)** | Cool fluorescent `#d8e4d4` + warm desk lamp `#ffe0a8`. Clean basement concrete `#151816`. **99% mundane.** | **None.** Zero bugs, zero flesh, zero blooms. Pure late-night municipal clerical shift. |
| **S2 (Intrusion)** | Fluorescent slightly colder (`#cad6c6`), subtle 12–18s micro-flicker. | **Quiet physical intrusion**: 2–3 tiny dark low-poly beetles (`InstancedMesh`) occasionally scuttling along the cabinet edge / desk back rim and vanishing under the blotter; 1–2 faint wet stain decals near cabinet base; potted plant leaves curl slightly darker. |
| **S3-A (Clinical Rot & Visceral Infestation)** | Harsh sterile sickly-green overhead (`#b8ccb4`) + dim amber desk lamp (`#d9a566`), deeper shadow contrast (`#141213` bg). | **Active 3D infestation & tissue growth**:<br>1. **Live Maggots** (10–14 segmented smooth-shaded pale-ivory capsules, sinusoidal inchworm crawl) emerging from cabinet seams, lunchbox gap, and under the coaster.<br>2. **Crawling Roaches / Beetles** (6–10 glossy dark-chitin low-poly bugs with twitching antennae) patrolling desk edges & cabinet top.<br>3. **Flying Flies/Gnats** (6–8 erratic figure-8 orbiting insects near overhead lamp & mug with rapid wing-blur quads).<br>4. **Writhing Flesh & Organ Tissue** (smooth-shaded low-poly lobular clusters with wet crimson-plum `128×128` veined texture, slow asynchronous breathing `0.6–1.1 Hz`) bulging from behind the frosted partition, cabinet plinth seam, and right desk corner. |
| **S3-B ("恶心美丽" / Disgustingly Beautiful)** | Warm golden-honey overhead (`#ffd89c`) + rose-amber lamp (`#ffbf9e`), soft warm-plum basement fog (`#26181f`). **Remove the old spinning disco ball** (replace with living biological warmth!). | **Euphoric organic assimilation (Saya no Uta inversion)**:<br>1. **Writhing Fleshy Flowers** (smooth-shaded low-poly layered petals in bruised-peach `#f2a29b`, ivory-cream `#f5e6d3`, and wet-crimson throats `#8c1d35` with swaying pistils) sprouting from desk corners, cabinet seams, and partition frame.<br>2. **Flying Butterflies** (8–10 low-poly hinged-wing butterflies with iridescent cream/rose/veined-eye wing textures) drifting lazily across the lamp beam and around the CRT.<br>3. **Blooming Coffee Mug**: Coffee surface swells into a glossy living calyx; 5–7 smooth-shaded fleshy petals unfurl slowly over the ceramic rim with a softly pulsing stamen.<br>4. **Living Desk Lamp**: Articulated arm joints soften/wrap in subtle organic tendrils; the lamp head **slowly breathes and gently tracks the player's cursor** like an affectionate, curious pet; bulb emits a warm heartbeat-pulsing honey glow.<br>5. **Living Furniture**: Cabinet top & walnut desk edge subtly breathe (`scaleY` micro-oscillation `±0.4%`) with blooming moss/vein seams; potted plant explodes into lush, swaying meat-orchid vines. |

### 2.3 Same-Prop Diff Table Across S1 → S2 → S3-A / S3-B

| Prop | S1 (Mundane) | S2 (Subtle Shift) | S3-A (Clinical / Rot) | S3-B (Disgustingly Beautiful) |
|---|---|---|---|---|
| **Coffee Mug** *(detached from coaster!)* | Clean off-white ceramic, dark coffee. | Faint dried ring on rim. | Dark coagulated sludge, hairline crack, 1–2 tiny maggots on inner rim (keep optional badge cue if narrative uses it). | **Blooming Mug**: smooth-shaded fleshy rose-ivory petals unfurling from liquid, gentle pulsing stamen, warm sweet-amber glow. |
| **Coaster** *(independent stationary mesh)* | Cork/paper square + brown coffee ring. | Ring slightly darker/wider. | Damp dark-crimson seepage stain, 1 maggot crawling out from beneath edge. | Velvet moss-velour & tiny pale buds sprouting along cork border. |
| **Mint Tin (NEW 3D Prop)** | Rectangular brushed-tin hinged mint box (`Sea Breeze Mints`, clean crisp 1990s typography, matte teal-white enamel). Rests on desk left-front near blotter (`[-0.58, 0.766, 0.44]`). | Tin lid slightly scuffed; subtle smudge over ingredient line. | **Garbled Pseudo-Medication**: rusted/stained clinical tin, scratched/redacted dosage label (`MG/██`), lid slightly cracked showing chalky tooth-like/gray pellets inside. | **Euphoric Pseudo-Medication**: pearlescent pastel-enamel tin with garbled tender glyphs (`SWEET · STAY`), iridescent veined sheen, translucent dew-like pearls inside. |
| **Desk Lamp** | Faceted olive-green vintage lamp, steady warm cone. | Occasional 1-frame warm dip. | Tarnished/sputtering dim amber bulb, 2 flies orbiting shade. | **Living Lamp**: smooth-shaded organic collar/tendrils on arm, gentle breathing & subtle cursor-tracking head tilt, warm rose-gold pulse. |
| **Lunchbox** | Clean brushed aluminum, slightly ajar (`-0.16 rad`), warm sticky note. | Note ink slightly smeared. | Corroded dark tin, lid propped open (`-0.52 rad`), wet organic tissue chunk + crawling maggots inside. | Open tin overflowing with soft pulsing fleshy petals & mossy velvet lining; warm handwritten note. |
| **Potted Plant** | Withered dry office plant in terracotta pot. | Soil damp, stems droop lower. | Blackened skeletal stems, wet moldy soil, beetle crawling on rim. | Lush swaying fleshy-orchid blossoms (`flatShading: false`) with gently opening/closing petals and drifting pollen motes. |
| **Filing Cabinet** | Clean institutional olive steel. | Faint condensation/rust at plinth. | Seeping dark seam along drawer gaps, crawling roaches on side wall, small flesh bulge at plinth. | Soft fleshy-floral vines climbing left edge, warm breathing micro-pulse on cabinet body. |
| **Frosted Partition** | Clean warm lamp silhouette of Desk #209. | Silhouette subtly off-proportion. | Dark wet organic mass pressed against glass from behind, slowly pulsing. | Warm sunlit floral silhouettes & drifting butterfly shadows behind frosted glass. |

---

## 3. Desk & CRT Interaction Redesign (Exact Code Diagnosis & Fixes)

### 3.1 Separate Coffee Mug from Coaster (`InteractableProp.tsx`, `DeskScene.tsx`)
- **Current Flaw:** `CoffeeMugMesh` (`InteractableProp.tsx:363-423`) bundles the square coaster + stain ring + mug inside one `<group>` inside `<InteractableProp>`. Picking up the mug lifts the coaster into mid-air glued to its base.
- **Fix:**
  1. Extract `MugCoasterMesh` as a **stationary desk prop** at `[0.96, 0.76, 0.48]` (with its own S1/S2/S3-A/S3-B visual diffs).
  2. Keep `CoffeeMugMesh` as the independent `<InteractableProp>` resting cleanly on top of the coaster at `[0.96, 0.769, 0.48]` (starting `MUG_PROFILE` at `y = 0` instead of `0.01`).
  3. Audit all other `<InteractableProp>` children (Lunchbox, Stamp, new Mint Tin) to guarantee zero base-surface meshes are welded to liftable props.

### 3.2 Enlarge CRT Monitor (`DeskScene.tsx`, `deskGeometry.ts`)
- **Current Flaw:** `SCREEN_W = 0.78`, `SCREEN_H = 0.46` (`DeskScene.tsx:132-133`) feels undersized in seated view, making the live-projected `TCD-OS` cramped.
- **Fix:**
  - Scale CRT screen to **`SCREEN_W = 0.96`**, **`SCREEN_H = 0.566`** (+23% linear / +51% area, preserving exact `1024:604` virtual aspect ratio).
  - Adjust `MONITOR_GROUP_POS` to `[0, 0.76, -0.22]` and `SCREEN_LOCAL_Y` to `0.50` (keep `createCrtHousingGeometry(SCREEN_W, SCREEN_H, SCREEN_LOCAL_Y)` dynamically wrapping it, and scale nameplate/knobs proportionally to bottom bezel).
  - Shift `DeskCalendarMesh` to `[0.66, 0.76, -0.10]` and `VintageDeskLampMesh` to `[-0.78, 0.76, -0.34]` so nothing clips the wider bezel.
  - In `CameraController` (`focusTarget === 'monitor'`), tighten framing to `distV = SCREEN_H / 0.88 / (2 * halfTan)` and `distH = SCREEN_W / 0.90 / (2 * halfTan * aspect)` so the CRT fills ~88% of the player's viewport cleanly when focused.

### 3.3 Natural Paper Dragging, Redaction, Filing & Pneumatic Submission (`DeskWorkbench3D.tsx`, `DeskScene.tsx`)
- **Diagnosed Flaws:**
  1. **Stiff Y-teleport snapping (`DeskWorkbench3D.tsx:1054-1056`):** `group.position.y = targetY` snaps instantaneously on grab/drop.
  2. **Hard biscuit-pack collision teleport (`1244-1247`):** Dragging a sheet near the bottom-left biscuit pack causes abrupt rectangular edge-snapping.
  3. **Right-edge rubber-band snap (`1267-1269`):** Dragging a dossier near the right edge without hitting `CHUTE_RADIUS` snaps it back stiffly (`returnX = matRight`).
  4. **Submission teleport (`1263-1266`):** Dropping on the pneumatic chute teleports `item.x`/`item.z` instead of feeding it smoothly into the open bore.
  5. **Floating loose tag cards (`1030-1032`):** Loose tags sit at `DESK_TOP_Y + 0.030`, floating ~2cm above the desk mat and clipping/casting detached shadows.
  6. **Overhead readability (`DeskScene.tsx:251-252`):** `desiredSpanX = 1.72, desiredSpanZ = 0.82` makes `0.304m` dossiers smaller than needed.
- **Concrete Redesign:**
  1. **Spring-Lerped Paper Lift & Micro-Tilt:** Lerp `group.position.y` smoothly (`1 - Math.exp(-dt * 18)`) between `item.targetY` and `HAND_HEIGHT` (`DESK_TOP_Y + 0.026`, lower & grounded). Add a subtle velocity-driven micro-tilt (`rotation.z = clamp(-vx * 0.4, -0.05, 0.05)`) while dragging, settling back to `0` on release.
  2. **Free Desk Bounds & Soft Avoidance:** Remove the hard biscuit-pack bounding-box wall (`1241-1247`); instead, simply park the biscuit pack cleanly at the outer left-front corner (`[-0.56, 0.52]`) outside the primary paper drag zone, and allow papers to slide freely across `x ∈ [-0.56 + w/2, 0.72 - w/2]` without rubber-banding unless overlapping the chute.
  3. **Tactile Pneumatic Submission:** Expand `CHUTE_RADIUS` slightly (`0.24`), highlight the brass collar softly when a submittable dossier hovers over it, and on drop play a **220ms smooth slide + scale-down animation** (`lerp` toward `PNEUMATIC_POS` + `scale` `1 → 0.35`) into the open hatch before calling `onSubmitDossier(key)`.
  4. **Grounded Tag Cards:** Lower loose tag cards to `DESK_TOP_Y + 0.004 + looseIndex * 0.0022` (resting flush on the right blotter edge) so they never float above dossiers.
  5. **Crisp Overhead Framing:** Tighten `desk_docs` camera span to `desiredSpanX = 1.50, desiredSpanZ = 0.72` and enlarge `DOSSIER_3D_W/H` & `REF_3D_W/H` to `0.336 × 0.446` (+10.5% larger text on screen, zero clipping with right pneumatic station).
  6. **Marker Ergonomics:** Keep chisel-tip marker mode effortless: clicking the parked marker OR holding `Alt` draws smoothly; right-click exits marker mode first before exiting `desk_docs`; show subtle translucent nib footprint on pending dossiers only.

### 3.4 Crisp Padlock Dial & Prop Inspection Ergonomics (`InteractableProp.tsx`, `DeskScene.tsx`)
- **Diagnosed Flaws:**
  1. Padlock `scale={0.56}` (`InteractableProp.tsx:2360`) makes each dial wheel only `8.4mm` tall—hard to click accurately, with dead gaps between wheels.
  2. Lock-focus camera (`DeskScene.tsx:234-239`) is not aligned perpendicular to the cabinet's `0.08 rad` Y-rotation and sits too close to `near: 0.05`.
  3. `PadlockDialWheel` lacks pointer capture and keyboard/step-click affordances.
- **Concrete Redesign:**
  1. **Chunkier Padlock:** Scale `HangingPadlockLockMesh` from `0.56 → 0.72` and add a crisp recessed brass/iron alignment pointer notch on the left & right housing cheeks so the active row of 4 digits is unmistakably framed.
  2. **Gapless Wheel Hitboxes & Pointer Capture:** Give each `PadlockDialWheel` a slightly taller invisible hit cylinder (`height = 0.0178`, `radius = 0.025`) so there are **zero dead click gaps** between adjacent wheels. Capture pointer on `pointerdown`, support **horizontal drag** (tuned to `0.022 rad/px` with immediate tactile detent click), **single click** (advances +1), **mouse wheel** (±1), and **keyboard** (`↑/↓` select wheel, `←/→` turn digit) when `isFocused`.
  3. **Orthogonal Lock Camera:** Position `lock_drawer_1` / `lock_drawer_2` camera along the cabinet's exact local `+Z` normal (`sin(0.08), cos(0.08)`) at `0.175m` distance so the 4 wheels sit centered, square, and crystal clear with warm raking metallic rim light.
  4. **Smooth Prop Inspection:** In `InteractableProp`, keep `INSPECT_CAM_ORIGIN` synced with the actual seated camera (`[0, 1.48, 2.28]`), add subtle inertial damping on 360° drag release, and ensure zero background raycast leaks while inspecting.

---

## 4. GPT Image 2.6 Texture Briefs (For `@codex-lead` via `scripts/image26.mjs`)

Generate these low-res-friendly textures via `node scripts/image26.mjs`, then downscale/sample with `THREE.NearestFilter` in Three.js for authentic PS1 tactile grain:

1. **`public/textures/v4/organic_flesh_s3a.png`** (`1024x1024`, downscaled/sampled crisp at runtime)
   - *Prompt:* `Seamless tileable low-resolution PS1 era horror texture, wet glistening dark crimson and bruised plum organic tissue with subtle pale fibrous veins and glossy specular pockets, painterly 1990s retro 3D game texture aesthetic, moody dark recesses, no text, no watermark, flat top-down diffuse map.`
2. **`public/textures/v4/fleshy_petal_s3b.png`** (`1024x1024`)
   - *Prompt:* `Seamless tileable PS1 retro 3D game texture of surreal disgustingly beautiful fleshy flower petals, warm bruised peach and ivory cream botanical skin with delicate translucent rose-crimson capillary veins and soft dew sheen, Saya no Uta aesthetic, unsettlingly organic yet tender and luminous, flat diffuse texture, no text.`
3. **`public/textures/v4/butterfly_wing_s3b.png`** (`1024x1024`, `--background transparent`)
   - *Prompt:* `Single symmetrical pair of surreal moth-butterfly wings laid flat top-down on transparent background, PS1 low-res hand-painted game sprite texture, iridescent warm cream and blush-gold scales with subtle anatomical eye-spots and delicate dark crimson veins, hauntingly beautiful, crisp edges, no text.`
4. **`public/textures/v4/mint_tin_s1.png`** (`1024x1024`)
   - *Prompt:* `Flat orthographic top lid artwork for a 1990s vintage rectangular metal pocket mint tin, muted seafoam teal and cream enamel, clean institutional retro typography reading "SEA BREEZE MINTS — EXTRA COOL", subtle worn metal rim patina, crisp 1990s graphic design, no 3D perspective.`
5. **`public/textures/v4/mint_tin_s3a.png`** (`1024x1024`)
   - *Prompt:* `Flat orthographic top lid artwork for a corroded 1990s metal pocket tin, scratched faded seafoam enamel with dark rust spots, garbled smeared clinical dosage stamp with black ink redaction bars obscuring half the letters, unsettling sterile institutional decay, no 3D perspective.`
6. **`public/textures/v4/mint_tin_s3b.png`** (`1024x1024`)
   - *Prompt:* `Flat orthographic top lid artwork for a surreal pearlescent pastel enamel pocket tin, warm blush-ivory and soft mint glaze with delicate organic botanical veins creeping from the edges, slightly garbled tender embossed lettering reading "SWEET BREEZE · STAY", hauntingly pretty retro texture, no 3D perspective.`

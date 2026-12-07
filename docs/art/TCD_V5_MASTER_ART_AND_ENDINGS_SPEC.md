# TCD v5.0 — Master Art & Endings Spec (Route Grading, Spatial Horror, Eyes, Ending A/B Visuals)

> Owner: `@art-director` · For: `@codex-lead` (build), `@narrative` (copy), `@qa-critic` (veto) · Preserve Batch 1–3 work. No Nano Banana.
> Hard rule: nothing in this spec may cover the CRT screen, blotter/papers, padlocks, mint tin, mug, or any clickable prop. All new structures sit in periphery and must be removed from raycasts (`raycast={() => null}`).

## 0. Research → decisions

| Source | Principle | Decision for TCD |
|---|---|---|
| Silent Hill 2/3, Signalis, Scorn (grading research) | Shadows are tinted, not black. Shadow floor sits at ~1–3% luma with a teal/mold hue. Lift hue at the toe, do not add a milky global lift. Warm sodium light is the anchor, and the "wrong" colour is a thin cold or crimson slash. Grain goes after the grade. | Route A gets a toe-lift split-tone in the final pass, not brighter ambient light. |
| FAITH: The Unholy Trinity | 1-bit/duotone dither, tiny grid, one accent colour. Jarring "different medium" interludes. | Ending interludes use 1-bit + one accent (Route A: crimson, Route B: pearl-gold). |
| Pony Island / IMSCARED / DDLC | The interface turns on the player. Long safe stretch, then a mechanical breakdown. | Ending B acts 1–2: the UI itself corrects the player's input. |

## 1. Root cause of Route A "死黑" (crushed blacks)

Verified in code, not guessed:
1. `RetroDeskRenderer.tsx` L39–40: `band = floor(lum*18 + 0.5 + dither)/18`, then `mix(rgb, rgb + (band-lum)*0.78)`. Any texel with luminance below ~1/36 (≈0.028) snaps to **exactly 0**. The dither term is multiplied by `smoothstep(0.05, 0.23, lum)`, so it is 0 in the dark region and does nothing to hide the cut-off. S3-A ambient is also lowered to `0.30` in `DeskScene.tsx` L546, which pushes the whole backdrop under the cut-off.
2. `<color attach="background">` is `#151816` and fog `#241619` (`DeskScene.tsx` L1100–1110), both effectively black after the shader.
3. Outline `mix(... min(rgb, vec3(0.051,0.059,0.055)))` (L41) forces dark-grey edges, which further flattens silhouettes at the dark end.

### 1.1 Shader fix (`RetroDeskRenderer.tsx`), new uniforms `uGrade` (0 none, 1 route A, 2 route B) and `uTime`
Insert after tone-mapping/colorspace and **before** banding:
```glsl
// 1. Toe split-tone: shadows get a hue, never a flat 0.
vec3 shadowTint = uGrade == 1 ? vec3(0.043,0.067,0.082)   // #0b1115 cold clinic teal-slate
               : uGrade == 2 ? vec3(0.110,0.063,0.075)    // #1c1013 warm plum
               : vec3(0.0);
float lum0 = dot(c, vec3(0.2126,0.7152,0.0722));
float toe = 1.0 - smoothstep(0.0, 0.14, lum0);              // bottom ~14% only
c = max(c, shadowTint * (0.55 + 0.45*toe));                  // floor, hue-shifted
c = mix(c, c + shadowTint*0.35, toe);                        // toe push, not global lift
// 2. Highlight counter-tint (teal/orange separation, keeps depth)
vec3 hi = uGrade == 1 ? vec3(1.04,0.97,0.82) : uGrade == 2 ? vec3(1.05,0.98,0.93) : vec3(1.0);
c *= mix(vec3(1.0), hi, smoothstep(0.45, 0.9, lum0));
// 3. Desaturate A by ~18%, B by 0 (B stays lush)
float g = dot(c, vec3(0.2126,0.7152,0.0722));
c = mix(vec3(g), c, uGrade == 1 ? 0.82 : 1.0);
```
Then quantise with a **dark-safe dither**: change the dither mask to `smoothstep(0.0, 0.23, luminance)` (was `0.05`), and clamp quantised output to `max(band, shadowTint.g*0.9)` so no texel reaches 0 in grades 1/2. Bayer dither amplitude in the toe is 0.10. Add 1-texel film grain after grading (±0.012, 8 fps, `uTime` stepped) to kill banding in the teal.
Outline colour: replace the fixed `vec3(0.051,0.059,0.055)` with `shadowTint*1.6` in grades 1/2.
Target readout: sampling the screenshot's darkest wall region must give RGB ≥ `(9,14,18)` in Route A and never `(0,0,0)`. QA pixel-sample this.

### 1.2 Scene lighting for S3-A (`DeskScene.tsx`)
Do not raise overall brightness. Add **separation lights** so dark space has *form*:
| Light | Position | Colour | Intensity | Purpose |
|---|---|---|---|---|
| Background wall wash (point, no shadow) | `[0.1, 2.0, -1.5]` | `#2a4a52` | 0.9, distance 4, decay 1.6 | Teal slate wall behind partition, reveals ribs/eyes |
| Sodium rim, left (point) | `[-1.7, 1.4, 0.2]` | `#c98a3c` | 0.7, distance 3.2 | Warm edge on cabinet and flank structures |
| Bruised crimson underlight (point) | `[0.3, 0.15, 0.4]` | `#6a1f2c` | 0.55, distance 2.2 | Lights beneath-desk void organs from below |
| Ceiling bounce (hemisphere override) | n/a | sky `#1f3a40`, ground `#2a1a14` | 0.28 | Replaces current hemisphere `#a4ba9e` |

Background `<color>`: A `#0b1115`; fog A `#0b1115` density 0.07 (was 0.085–0.095, which swallows everything). B: background `#1c1013`, fog `#2a1620`, density 0.06. S1/S2 unchanged.
Route A ambient stays 0.30 but colour becomes `#7f9ea6` (cool); the overhead spot stays `#b8ccb4` for the clinical read.

### 1.3 Route B grade
Warm golden-rose dream haze: toe tint plum `#1c1013`, highlights ×`(1.05,0.98,0.93)`, saturation intact, plus a **soft bloom-lite**: in the shader, add `smoothstep(0.7,1.0,lum) * vec3(1.0,0.82,0.7) * 0.06` to bright pixels (no blur, so no `backdrop-filter`/perf hit). Pollen/petal bokeh is handled in the DOM layer (§2).

## 2. `PerceptualAlienationLayer.tsx` — replace rough veins

Current: two static SVG `<path>` bundles of jagged `Q/T` red lines in corners (L76–83). They read as scratches. Replace with a **canvas-drawn, anatomically tapered capillary tree**:

- One 2D canvas, full-viewport, `pointer-events:none`, redrawn only when stage, route, mint-eased or size changes (not per frame); breathing is a CSS opacity animation on the canvas element (`0.55 ↔ 0.8`, 5.5 s).
- Generation (seeded, deterministic): from each lower and upper screen corner, grow 3–4 trunks with a recursive branch function: `width = parentWidth * 0.68`, branch angle ±(18–34°), length `×0.72`, depth ≤ 5, curvature via a quadratic offset from a low-frequency noise. Stroke tapers by drawing each segment as a **filled tapered quad** (w0→w1), not a constant-width line. Trunk 3.2 px → tip 0.4 px at 1080p. Add a faint 1 px darker core line on trunks only.
- **Colour per route** (alpha ≤ 0.5 on trunks, ≤ 0.22 on tips): S3-A `#7a2430` → `#4a1520` with a sodium-ochre haze (radial gradient from corners, `rgba(201,138,60,0.10)`); S3-B `#d98a8a` → `#f0b9a0` with a warm gold-rose radial haze `rgba(255,190,150,0.12)`.
- **Vitreous floaters**: 4–6 translucent 6–22 px curved, thin ring/strand shapes drifting slowly (≤ 8 px/s) and **lagging behind the cursor** by 120–250 ms (the eye-drift cue). 1 px wide, alpha 0.18. Redrawn by transforming DOM children (not canvas) so no per-frame canvas cost.
- **Mint-eased**: capillaries shrink to 40% length, floaters fade, over 1.2 s; they re-grow over 30 s (existing timing).
- **S3-B pollen/petal bokeh**: 10–14 absolutely positioned soft circles (radial-gradient, no blur filter), 14–40 px, alpha 0.12–0.22, slow upward drift and sideways sway, plus a 7 s breathing scale `1 → 1.012` on the layer (not on the 3D canvas).
- S2: capillaries only at 30% length, no haze. S1: none.

## 3. Spatial horror: large periphery structures and eyes (`OrganicMutations3D.tsx`)

Design principle: the dark flanks, wall behind the partition, ceiling overhang and under-desk void become the *architecture of the creature*. Everything below is read from the seated camera at `[0,1.50,2.34]`, FOV 42, and must be silhouetted by the §1.2 separation lights.

### 3.1 Exclusion zones (raycast + visual)
Never occupy: CRT screen box `x∈[-0.55,0.55], y∈[0.95,1.6], z>-0.3`; blotter `x∈[-0.54,0.64], z∈[0.08,0.54], y<0.9`; cabinet padlock fronts; mint tin / mug / lamp head spheres of radius 0.18; the whole bottom-centre subtitle band (camera-space y < -0.78 NDC). Set `raycast = () => null` on all structures.

### 3.2 S3-A large structures (calcified Scorn ribs, drooping fascia, organ-sacs)
| Element | Placement (world) | Form (PS1 low-poly, `flatShading:false`, ≤ 300 tris each) | Animation |
|---|---|---|---|
| Rib arches ×5 behind partition | Wall `z=-1.7`, `x = -1.8…1.8` spaced 0.9, rise 0.4→2.6 | Tapered half-torus (`TorusGeometry` r 1.1, tube 0.07→0.14 via vertex scaling, 8×10 segments), ochre-ivory `#b8a98a`, roughness 0.9, crimson seam in the groove | None (static scale); 0.4% breathing scale-Y out of phase |
| Fascia curtains ×2 at upper corners | `[-1.9,2.6,-0.6]`, `[1.9,2.6,-0.6]` | Draped plane strips (PlaneGeometry 6×12 segs) displaced by sin noise, plum-crimson `#4a1822` with pale veined texture, drooping to y=1.6 | Slow sway, 6–8 s period, 3° amplitude |
| Organ-sacs ×4 behind frosted glass | Behind partition `z=-1.05` | 8×6 sphere, scaled ellipsoid 0.3–0.55, translucent (opacity 0.85) wet crimson `#7a1f2c`, emissive `#3a0a10` | Pulse at 0.5–0.9 Hz, one slowly "pressing" the glass (z oscillation 0.04) |
| Under-desk void organs ×3 | Below desk `y 0.05–0.5`, `z` 0.3–0.5, visible only as lit forms | Lobular masses, lit by the crimson underlight (§1.2) | Peristaltic slow scale ripple |
| Ceiling overhang sinew ×6 | Hang from `y=2.9` toward `y=2.2`, `x = ±0.4…1.8` | Thin tapered cylinders (TubeGeometry) | Sag-and-recover drip motion; one occasional wet "drop" particle (single instanced sphere) |
Colour discipline: all S3-A mass sits at luma ≥ 4% because of the §1 grade; the shape is distinguished by rim and wash, not by lightening materials.

### 3.3 S3-B large structures (translucent floral canopy, luminous root-pillars)
| Element | Placement | Form | Animation |
|---|---|---|---|
| Canopy over partition | `y 2.3–2.9`, `z -0.9…-1.7`, span 3.6 | 5 layered petal-membrane fans (curved PlaneGeometry 8×6 segs, double-sided), translucent ivory-peach `#f2c9b8`, opacity 0.55, emissive `#ffb39a` 0.35, visible capillary texture | Open/close 12 s, per-fan phase |
| Backlit petal arches ×4 behind partition | wall `z=-1.7` | Pointed-arch petal rims in pearl `#f5e6d3` with warm interior glow plane `#ffcf9a` | Glow pulses with heartbeat 1.0 Hz |
| Root-pillars ×4 flanking | `x=±1.75, ±1.35`, floor to ceiling | Thick tapered twisted tubes (TubeGeometry), living bark `#8f5b52` with luminous cream veins, emissive veins 0.4 | Slow spiral breathing (scaleXZ ±1.5%), veins pulse travelling upward at 0.3 Hz |
| Giant moths/butterflies ×3 | Orbit radius 1.6–2.4 around `[0,1.9,-1.2]`, depth behind CRT | Wing planes 0.5–0.9 m span, translucent `#f5d3c0` with eyespot texture | Slow flap 0.7 Hz, 25 s orbits |

### 3.4 Watching eyes
One reusable `WatchingEye` component. **Low-poly smooth-shaded** sclera sphere (10×8) + iris disc + pupil disc + upper/lower lid half-spheres, set into an organic socket ring (torus, wet-lip material). Cap: **9 eyes S3-A, 9 eyes S3-B**, S2: 2 eyes, far, dim, only in partition darkness (first uncanny hint). S1: none.

| | S3-A | S3-B |
|---|---|---|
| Sclera | `#d9c9b4`, red capillary texture (reuse tapered generator at 64 px, NearestFilter) | pearl `#f3e9dc`, rose-gold veins |
| Iris | `#6b4a2a` bloodshot ring, **dilated pupil (55% of iris)** | luminous amber `#ffb347` with **2–3 concentric floral iris rings**; some eyes have 2 pupils |
| Surround | calcified socket + crimson lip | petal-lid ring |
| Emissive | none (lit by rim) | iris emissive 0.6 |

Placement (never on exclusion zones): 3 in partition cavities (`z -1.05…-1.7`), 2 on rib/canopy structures high-left and high-right, 2 on flank pillars at `y 1.2–1.9`, 2 under the desk void (`y 0.2–0.45`, only the lids and glint visible).
Behaviour (all in `useFrame`, ref-based, zero `setState`):
- **Cursor tracking**: iris/pupil offset toward the pointer ray, max 18° rotation, eased with lag 0.18 s. Pupil dilation lerps 55%↔75% on approach.
- **Async blinking**: per-eye random interval 3–9 s, 140 ms close, 220 ms open (S3-B 280 ms, slow, soft).
- **P.T./World of Horror vanish rule**: if the pointer ray passes within 12° of an eye for > 0.6 s, that eye closes and **fades/clips out over 0.5 s**, then reappears at a different socket after 20–40 s (preserves existing peripheral-event logic and perceptual layer; use `horrorEventEngine` timestamps so eyes and the DOM apparition never spawn within 6 s of each other).
- Never track when `focusTarget !== 'none'` (so eyes don't stare through inspection). While `focusTarget==='monitor'`, structures dim by 35% rather than disappear.
- Perf: eyes share geometries/materials; ≤ 24 draw calls total for all structures; no `castShadow`; cull everything when `pause3DLoop`.

## 4. Ending B — *The Blooming Desk* (Pixel Theatre, 4 acts, `PixelTheatre.tsx` / `WorkstationReveal.tsx`)
Canvas stays 480×270, integer-scaled, nearest-neighbour. Palette discipline per act, with hard cuts between acts (FAITH medium-break).

**Act 1 — False Warmth (≈ 70 s, interactive).** Buttercream `#fff8e2`, plum `#24142c` outlines, coral `#f08a6c`, sky `#5cb8e4`. Player stamps happy records (click a stamp, then a paper; each stamp "ka-chunk" squashes the paper 0.88/1.14 over 180 ms) and places gold stars on a sunlit classroom board. 8–10 interactions. Soft marimba. The Imp host bounces 4 fps idle; spring-rig per `BRANCH_B_THEATER_SPEC.md`. Zero wrongness except one wink: a star placed by itself, once, at the end.

**Act 2 — Curdling (≈ 60 s).** The same scene, with the corrections:
1. Your input is *lovingly corrected*: you place a star, it slides to the "right" spot with a gentle hand-shaped ease. Stamp text is rewritten mid-stamp.
2. Sprites gain **extra joints/petals/eyes**, one per 8 s: Imp gets a third wing, Nora's cardigan buttons become small eyes, cherubs' halos become flower rings. Add via spriteLayer overlays (16×16 px) drawn on top of actor frames, not new sprite sheets.
3. Wallpaper peels in 16×16 px tiles to **blooming meat** (tile set generated through `image26.mjs`; see §7). Peel starts at the top-right, is sped up by cursor proximity.
4. The dodging button (existing) now sidesteps with *tenderness* (slow hand-pat), the 3rd click lands on the player: a sticker reads the corrected line.
5. Fake `SHIFT COMPLETE / GO HOME` fanfare: the 3-note fanfare stops **mid-note** (hard audio cut), the trophy card cracks along a horizontal line (shear ±6 px), and the card text begins to be crossed out by black chisel bars, ruler-straight, in reading order.
Palette migrates: buttercream → bruised peach `#f2a29b`, plum → `#1c1013`, adding wet crimson `#8c1d35` accents.

**Act 3 — Stark Interlude (≈ 45 s, non-interactive except gaze).** Cut to **1-bit + pearl-gold** (`#050505` / `#e8dcc0`), 192×160 grid (nearest scaled to the stage, FAITH's res), 8 fps stepped, Bayer 8×8 dither. Dead silence (no hum). Cards fade in on a bottom-centred strip, hold 3.2 s, **linger 1.4 s after fade-out as a ghost line**:
- A. `WHO IS HOLDING THE PEN?` over a dithered close-up of a fused hand, marker upright; the hand is *still*, and a 1 px shift occurs on the third second only.
- B. `LOOK ACROSS THE DESK` over an empty swivel chair, dithered, a **cursor-tracking pinpoint pair** hidden in the dark of the chair back.
- C. Pure black 1.5 s. A single relay click. (Copy by `@narrative`; art only fixes timing.)

**Act 4 — Upgraded Reverse Workstation (≈ 40 s + lingering end).**
- *Build-up (8 s):* 320×180 plate, **fade-in by dither threshold sweep** (Bayer cells appear in order over 4 s, not alpha), fluorescent starter tick ×3, chair creak.
- *Static plate:* Route B palette `#050a07 / #2a1d22 / #b98a7a / #f5e3cc` (warmer than the existing green, the Route B signature). Route A palette in §5.
- *Living details:* two 2×1 px glints strictly inside the upper bar, tracking the cursor (limit ±3 px); lower bar parts a 1 px slit every 16 ticks, on a **breathing ramp** that tightens on cursor approach (2 px slit at 12 ticks); chest settle 1 px / 2 s.
- *Route B bloom layer:* 6–10 petal sprites (5×7 px, 3 tones) drifting from the lamp pool, 2–3 butterflies (7×5 px, 2 frames at 4 fps) crossing once, 1 petal lands on the open dossier on the final beat. Vein tendrils (1 px) creep up the desk legs in 4 steps across the act.
- *Photo peel sync:* `photoPeelAt` is set when the final subtitle starts; the 3D desk peel (1.8 s) must be visible in the **last frame of the shot**: crossfade (150 ms of dither) from the CG to a 3D camera shot at the desk, lingering **3 s** on `family_2582`, then fade to black over 2 s. No credits sting.
- Zero REC / FPS / CCTV chrome.

## 5. Ending A — *The Sentence of Ink* (tactile self-erasure → crimson 1-bit flash → 23:00 snap-back)
**Visual state**: desk view, overhead camera. Lights fall to the S3-A grade + extra −15% overhead. CRT displays the final record `PENITENT 83-302A` as a high-res 3D paper (reusing `desk_docs` marker mechanics, 2 papers on blotter: the record and a name card).

**Interaction beats** (3 escalating erasures, each requires a drag stroke of ≥ 60% coverage of the target box, measured on the stroke canvas, never a fixed click):
1. *Record body*: erase the entries. Between strokes a flat clinical voice subtitle congratulates ("Compliance recorded"), supplied by `@narrative`. Marker resistance rises: stroke width shrinks 20→14 px, ink sound deepens (lower the filter).
2. *Own name* (`M. HALE · 302-47`): the paper's ink pools **wetter**; chisel bars bleed 2 px past the box edges (ink-spread shader/offset, existing `inkSpread()` can be reused).
3. *Family trace*: `family_2582` is dragged onto the blotter *by the game* (a spring-lerped slide, 400 ms) and the player must mark the faces. The paper feels lighter, and the lamp dims 20% per beat (3 steps).
Every stroke feeds the 3D scene: the S3-A structures (§3.2) **recoil/close** 8% per beat (curtains pull up, eyes close, one at a time).

**Crimson flash (≈ 2.4 s)**: on the last stroke's release, a hard cut (no fade) to a **1-bit crimson plate** (`#0b0204` / `#c41e3a`, Bayer 4×4, 320×180), 6 fps, 0.5 s, then jump-cut variants: (a) 302-47 pressing the fused marker onto paper, fly-ridden, veined; (b) the same plate shifted 4 px, eyes now both open (as upper bar slides up 2 px), 0.3 s; (c) pure `#c41e3a` flat for 2 frames. Audio: a single dry paper stamp, and the CRT 60 Hz hum **inverts** (cuts out, then is replaced by faint wet breathing at 0.3 Hz for 1.2 s).
**Snap-back**: black 0.6 s → warm lamp snaps on (`#ffe2b0`, intensity 1.0 within 80 ms, relay click) on a **clean S1-looking desk** (all mutations hidden, grade 0) → flip-clock on desk reads `23:00`, rolling one digit-flap at a time, 1.2 s → gentle cassette tick, subtitle "Shift #1,096" (by `@narrative`) → hold 4 s → loop to title/new game. The mundane desk must be **perfect** (zero residual horror) so the loop trap reads as the horror itself.

New 3D prop for snap-back: `FlipClockMesh`, a small desk prop, low-poly boxy (0.11×0.07×0.07), two digit-flap pairs (4 PlaneGeometry flaps, canvas digit texture 64×64, NearestFilter), placed `[ -0.40, 0.766, -0.12 ]` clear of exclusion zones; present only in the ending, S1–S4 otherwise hidden.

## 6. DevMenu requirements (`@codex-lead`)
1-click: Ending B Act 1 / 2 / 3 / 4(B) / Reverse B; Ending A erase-1 / erase-2 / erase-3 / crimson flash / snap-back; S3-A grade preview, S3-B grade preview, Eyes ON/OFF toggle, Structures ON/OFF toggle (so QA can A/B for exclusion zones).

## 7. GPT Image 2.6 briefs (`scripts/image26.mjs`, or Codex's built-in imagegen if present; never Nano Banana)
Run each with `--size 1024x1024` (tiles) and nearest-neighbour downscale after. Visually inspect every output before use; reject any with text, borders or soft gradients.
1. `public/assets/branch_b/act2_wall_meat_tiles.png` — *"Seamless 4×4 tile sheet of 16-bit pixel art wallpaper tiles in a hand-drawn storybook style, transitioning from buttercream cream wallpaper with small flower print to wet peach-and-crimson fleshy tissue with fine veins, each tile clearly separated on a grid, flat colour, hard pixel edges, no text, no characters."*
2. `public/assets/branch_b/act2_overlay_eyes_petals.png` — *"2×4 sprite sheet on transparent background of tiny 16×16 pixel-art overlay details: small cartoon eyes, small flower-petal crowns, an extra bat wing, a pearl button eye, drawn in storybook plum-outlined style, crisp pixels, no text."* (`--background transparent`)
3. `public/assets/branch_b/act3_dither_hand.png` — *"Pure 1-bit black and pale parchment ordered-dither illustration, 192×160 pixel grid look, a hunched anonymous office worker's fused ink-blackened hand gripping a fat black chisel-tip marker upright over paper, dramatic single lamp from above-right, no text, no colour."*
4. `public/assets/branch_b/act3_dither_chair.png` — *"Pure 1-bit black and pale parchment ordered-dither illustration, 192×160 pixel grid look, an empty 1990s office swivel chair seen from the front across a desk, two tiny pale pin-glints hidden in the dark of the chair back, no text, no colour."*
5. `public/assets/branch_b/reveal_b_bloom_plate.png` — extends the existing reveal asset; same composition as `reveal_302_47_true_form.png` but *"warm 4-tone dithered palette #050a07 #2a1d22 #b98a7a #f5e3cc, desk lamp on the right, smooth pale featureless head with two horizontal black redaction bars, petals and tendril veins creeping up the desk legs, no text"* — keep bar coordinates matched to the existing `sprite_manifest.json`; regenerate manifest after inspection.
6. `public/assets/ending_a/reveal_a_crimson_plate.png` — *"1-bit ordered-dither illustration in only deep blood-black and a single saturated crimson, 320×180, a pale smooth featureless figure with two black horizontal bars across the face seated at an office desk, hunched, fused hand pressing a marker onto paper, flies orbiting the lamp, veins across the walls, no text."*
7. `public/textures/v5/eye_sclera_a.png`, `eye_iris_b.png` (512 → downscale to 64): bloodshot sclera with tapered capillaries; luminous amber iris with concentric floral rings. Seamless, flat top-down, no text.

## 8. Acceptance criteria for review
1. **Route A blacks**: pixel-sample three dark regions (top-left wall, beneath-desk, right flank) in S3-A seated view: each ≥ `(9,14,18)`; no texel exactly `(0,0,0)`; ribs/eyes discernible against the wall wash at 100% display brightness without raising the in-game brightness slider.
2. **A vs B instantly distinct** with UI hidden: A cold teal-slate with sodium and crimson accents; B warm plum with golden-rose haze.
3. **Capillaries** visibly tapered, branching, no straight jagged segments; floaters lag the cursor; mint eases them.
4. **Eyes**: blink async, track within the 18° limit, vanish when stared at, never overlap exclusion zones; ≥ 55 FPS with all structures on.
5. **Exclusion**: clicking the CRT, papers, padlocks and mint tin still works with structures ON (raycast-null check).
6. **Ending B**: four acts distinct in medium and palette; Act 3 silent and 1-bit; Act 4 has buildup, working eye/mouth animation, bloom layer, and ends on `family_2582` peel.
7. **Ending A**: erasures require real coverage; crimson flash is a hard cut, not a fade; snap-back desk is spotless S1; clock reads `23:00`.

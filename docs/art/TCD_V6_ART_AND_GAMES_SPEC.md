# TCD v6.0 — Auteur Nested Games, 3D Spatial Polish & Real Scleral Vessel Spec

> **Owner:** `@art-director`  
> **For:** `@codex-lead` (implementation), `@narrative` (fable sync), `@qa-critic` (visual veto)  
> **Preserves:** All Batch 1–3 & v5.0 wins (Scorn×Silent Hill organification, Route A lifted teal-slate LUT, Route B golden-rose LUT, Poly Friendly OS, 4-layer CRT glass, dual endings). **NO Nano Banana.**

---

## 1. 3D Scene Spatial Polish: Edge-Clipping Fix & Scale Hierarchy (`OrganicMutations3D.tsx`)

### 1.1 Exact Fixes for Viewport-Edge Truncation (Audited from `v5_01` & `v5_02`)
In `v5_01_s3a_spatial.png` and `v5_02_s3b_spatial.png`, objects near the horizontal frustum border get sliced in half by the screen edge (notably the bottom-left floating eye in `v5_02`, the bottom-left red flesh lobe in `v5_01`, and the bottom-right flower cluster in `v5_02`).

- **Seated Frustum Safe Envelope** (camera `[0, 1.50, 2.34]`, FOV `42°`):
  - Foreground (`z >= 0`): `|x| <= 1.15`, `y ∈ [0.16, 2.15]`
  - Midground (`-1.0 < z < 0`): `|x| <= 1.38`, `y ∈ [0.16, 2.25]`
  - Background (`z <= -1.0`): `|x| <= 1.52`, `y ∈ [0.18, 2.35]`
- **Exact Coordinate Re-Anchoring (`OrganicMutations3D.tsx`)**:
  1. **`eyeSockets[7..8]` (L1892–1893)**: Move from `[-1.54, 0.40, 0.33]` / `[1.34, 0.43, 0.39]` (sliced on outer screen edges) into the **center under-desk knee-well** between the wooden pedestals (`x = -0.64` and `x = +0.86`):
     - `eyeSockets[7]`: `position: [-0.36, 0.34, 0.10]`, `alternate: [-0.24, 0.28, 0.14]`, `radius: 0.064`
     - `eyeSockets[8]`: `position: [0.34, 0.30, 0.12]`, `alternate: [0.22, 0.36, 0.08]`, `radius: 0.068`
     *(Peering straight out from beneath the desk blotter in the knee-well — 10× creepier and 100% unclipped!)*
  2. **S3-A Under-Desk Organ Colonies (`makeRotPeriphery` L1738)**: Move from `colony === 0 ? -1.62 : 1.21` (sliced at bottom-left/right) into `x ∈ [-0.42, 0.38], y ∈ [0.12, 0.36], z ∈ [-0.08, 0.14]` inside the knee-well shadow, plus one cohesive right-flank mass pulled inward to `[1.12, 0.56, -0.35]`.
  3. **S3-B Desk-Edge & Upper-Flank Flowers**: Pull any bottom-right flower cluster inside `x <= 1.12` (anchored around the mug/coaster at `[0.96, 0.77, 0.48]` rather than overhanging off-screen), and cap top-bezel/canopy buds at `y <= 2.28` so none are cropped by the top edge.

### 1.2 Macro-vs-Micro Scale Hierarchy & Anti-Repetition
- **Eliminate Cloned Mid-Size Repetition**: Trim repetitive mid-size flowers/nodules along the top partition rim and desk lip by ~35–40%.
- **Establish 3-Tier Scale Hierarchy (Macro Hero → Meso Cluster → Micro Detail)**:
  - **S3-A Hero Anchors**:
    1. One monumental asymmetric **calcified Scorn rib-spine arch** (`scale 1.38×`, sweeping from upper-left behind the partition toward top-center, `z = -1.65`) with deeper crimson interior tendon seams.
    2. One thick pulsing **visceral conduit trunk** descending along the right partition flank (`x = 1.28, z = -1.18`, safely inside frustum) feeding smaller micro-nodules along the desk back rim.
  - **S3-B Hero Anchors**:
    1. One sculptural **backlit translucent cathedral-petal canopy** (`scale 1.32×`) arching asymmetrically from upper-left behind the CRT (`[-0.55, 2.22, -1.42]`), with layered ivory/peach/rose depth.
    2. One twisted **luminous root-column** anchored on the right flank (`[1.32, 0, -1.12]`) with upward-pulsing cream veins, replacing scattered small edge clones.
- Keep `raycast={() => null}` on all periphery/hero structures and preserve `>= 55 FPS`.

---

## 2. Real Human Scleral & Conjunctival Blood Vessel Layer (`PerceptualAlienationLayer.tsx`)

Replace the current straight-branching corner twigs with an **anatomically grounded two-layer ocular vascular canvas** originating strictly from the outer fornices (screen borders) and curving inward toward an **avascular central optical clear zone** (the cornea/limbus — never crossing the CRT center!):

| Layer | Real Anatomy Basis | Visual Rendering Spec (Seeded Canvas2D) |
|---|---|---|
| **1. Deep Episcleral Layer** | Deeper, fixed to sclera; coarser, straighter, radially oriented toward limbus. | Drawn first at low alpha (`0.20–0.32`), violaceous-crimson (`S3-A: #541422`, `S3-B: #a8566a`), width `2.8px → 0.8px`, gently curved radial paths extending only `14–18%` inward from screen edges. **Stationary** (zero cursor drift). |
| **2. Superficial Bulbar Conjunctival Layer** | Loose, mobile over sclera; fine, vivid, **highly tortuous & reticular** with anastomosing micro-loops. | Drawn on a second lightweight canvas (or DOM-translated group) at alpha `0.36–0.52`, scarlet/rose (`S3-A: #941b2e`, `S3-B: #e08488`). Every vessel segment uses **organic sinusoidal tortuosity** (`angle += sin(step * 0.65 + seed) * 0.42`) + **branching arcades that curve and occasionally reconnect into capillary loops** (tapered filled quads `2.2px → 0.35px`). **Subtle 2–3px parallax lag** following pointer movement (mimicking mobile conjunctiva over fixed episclera!). |
| **3. Cardiac Pulse & Mint Easing** | Living ocular hyperemia + optical relief. | Subtle `0.85 Hz` systolic opacity pulse (`±0.05`). On Mint Tin use, both layers retract smoothly outward toward the fornices over `1.2s` (re-expanding over `30s`). S2: superficial tips only at `25%` reach. S1: completely off. |

Keep the lagging vitreous floaters and S3-B warm golden-rose bokeh/haze intact.

---

## 3. Distinct Auteur Art Languages for Nested Pixel-RPG Fables & `RULE_PATCH.EXE`

> **Strict Anti-Programmer-Art Mandate:** ZERO flat colored rectangles for characters/furniture, ZERO generic green-grass RPG Maker tiles. Every fable runs on `src/games/AllegoryRpgEngine.tsx` (`480 × 270` integer-scaled Canvas2D, `imageSmoothingEnabled = false`, crisp pixel sprites + tile patterns + custom per-fable lighting/shader pass) with its own unmistakable visual identity:

### 3.1 Fable 1 — *A Good Clerk's Morning* (S1/S2)
- **Auteur Inspiration:** *OMORI* (Headspace hand-drawn pastel notebook).
- **Palette:** Warm sketchbook paper `#fbf4e4`, soft plum-ink outlines `#3a2b4c` (never `#000000`), buttercup `#f5d076`, cerulean `#8cc8e8`, soft coral `#e88c7d`.
- **Signature Visual Craft:**
  - **4 fps "Boiling Line" Hand-Drawn Wobble**: Draw room outlines, furniture, and chibi character frames with 2–3 pre-jittered pixel passes (`±1px` hand-drawn boil) over subtle warm paper-tooth texture.
  - **Spatial Warping Cue**: As the player loops from Bedroom → Kitchen → Hallway, saturation steps down `100% → 72% → 42% → 18%` and pastel notebook lines straighten into rigid institutional archival grids until the doorway opens onto Desk #302 (`ATTENDANCE: 100%`).

### 3.2 Fable 2 — *The Basement Meter Reader* (S2 — Replaces Oscilloscope Calibration)
- **Auteur Inspiration:** *Corpse Party* (PC-98 / PSP dithered flashlight horror).
- **Palette:** Abyssal cellar `#06090e`, damp brick/concrete `#232c38` / `#384452`, warm flashlight cone `#e8daaa`, tarnished brass meters `#b8944c`, dried-rust accent `#9e242c`.
- **Signature Visual Craft:**
  - **Real 2D Directional Flashlight Cone with Ordered Bayer 4×4 Dithered Penumbra**: Render room tiles/sprites normally, then composite an offscreen darkness buffer punched out by a **stepped 3-band dithered beam** pointing in the player's facing direction (plus tiny ambient glow around the player's boots). Never use a blurry CSS/canvas radial gradient!
  - **Atmospheric Details**: Dripping water-puddle pixel ripples, flickering brass pressure gauges on the West-4 bulkhead, and a brief shadowy figure standing at the outer dithered edge of the beam that vanishes when you turn directly toward it.

### 3.3 Fable 3 — *Arthur's Last Handover* (S2/S3 Optional Hidden Reel)
- **Auteur Inspiration:** *FAITH* × Stark Liminal Institutional Phosphor.
- **Palette:** 4-tone cold olive-phosphor (`#080c0a`, `#1c2922`, `#688872`, `#d8e6d4`) + **single accent crimson** `#c43238` (Arthur's Cat Brand coffee tin & exit sign).
- **Signature Visual Craft:**
  - Long horizontal scrolling corridor with **travelling overhead fluorescent light bands** (flickering 8fps dithered pools on tiled floor), numbered doors (`B-300`, `B-301`, `B-301½`, `B-302` receding slightly as you walk), and expressive 4-frame pixel walk cycle for Arthur clutching the bright red tin.

### 3.4 Fable 4 — *The First Primer: Going Home* (S4-B Ending B Act 1–2 Upgrade)
- **Auteur Inspiration:** *Middens* / *Gingiva* (John Clowder surreal collage) × *Saya no Uta*.
- **Palette:** Storybook buttercream `#fff4d6` & sky `#7cc6e8` colliding with bruised rose-flesh `#d97882`, wet crimson `#8c1d35`, velvet plum `#220e20`, and iridescent pearl-mint `#94f0d8`.
- **Signature Visual Craft:**
  - **Surreal Collage Clash**: Crisp 16-bit pixel clerk/Imp/Nora/Clara sprites walking inside a playable blooming house whose **wallpaper, floorboards, and furniture mutate via high-contrast dithered botanical-anatomical collage tiles** (breathing armchairs, veined floral curtains, clock-key/paper-cutout portraits, floor tiles peeling 16×16 into lush pulsing meat-petals as the player walks!).
  - **Playable Curdling**: Player walks freely to perform Act 1's cozy tasks, then in Act 2 the room physically shifts tiles behind the player, extra petal-eyes sprout on props, and the fake `SHIFT COMPLETE!` fanfare shatters mid-note into Act 3's stark 1-bit *FAITH* dread interlude.

### 3.5 `RULE_PATCH.EXE` (S2 *Pony Island*-Style Terminal Puzzle)
- **Viewport:** Docked cleanly inside `1024 × 568` CRT window (or maximized inside CRT).
- **Palette:** Deep phosphor green/amber logic board (`#09120d`, `#4de07c`, `#ffd166`, `#ff5266`) violently contrasted by **Poly's cheerful pastel-cream Win95 sticker popups** (`#fff8e2`, `#5cb8e4`, `#24142c` 2px borders).
- **Visual Craft:**
  - Fixed 4–5 row horizontal circuit-rail instruction flow (`INPUT 80-404 → [GATE 1] → [GATE 2] → [GATE 3] → OUTPUT: SEAL / LEAK`).
  - Visible glowing **logic-pulse packet** travelling step-by-step across the rows so the player immediately *sees* how swapping/rerouting tokens changes the path.
  - When the player routes toward `LEAK (Route B)`, Poly's smiling pixel helper slides onto the rail and physically slaps a cute `"ALL FIXED! :)"` tape patch over a gate — the player must playfully peel/reroute around Poly's interference to win!

---

## 4. Optional GPT Image 2.6 Asset Briefs (For `@codex-lead` if API Key / Codex `imagegen` Available)

*(Zero Nano Banana. Procedural pixel/collage Canvas2D generators are required as crisp, self-contained primary/fallback art so zero broken images ever occur.)*
1. `public/assets/v6/fable4_collage_tiles.png` (`1024×1024`, downscaled to `128×128` tile atlas): *"4x4 seamless surreal collage tile sheet inspired by Middens and Gingiva: vintage 19th-century dithered botanical engravings fused with warm fleshy rose petals, veined velvet wallpaper, and ornate brass keyholes, high contrast crisp pixel dithering, no text."*
2. `public/assets/v6/fable2_cellar_atlas.png` (`1024×1024`, downscaled to `128×128` tile atlas): *"4x4 top-down 16-bit horror pixel art tile sheet inspired by Corpse Party: damp dark slate cellar bricks, rusted iron pipes, brass pressure meter dial, cracked concrete floor with puddle, muted navy-charcoal palette, crisp pixel edges, no text."*

---

## 5. v6.0 Artistic Review & Veto Criteria
1. **Zero Viewport-Edge Slicing**: In S3-A & S3-B seated views, zero eyeballs, flesh blobs, or flowers are truncated by the screen edges; under-desk knee-well eyes read cleanly between pedestals.
2. **Hero Scale Hierarchy**: Clear macro hero arch/canopy vs meso clusters vs micro details; noticeably less mid-size edge clutter.
3. **Anatomical Scleral Vessels**: Clearly two-layered (static deeper episcleral + tortuous reticular looping superficial conjunctival with subtle cursor drift), strictly peripheral around an avascular center.
4. **Zero Programmer Art in Nested Games**: All 4 pixel-RPG fables + `RULE_PATCH.EXE` have unmistakably distinct palettes, sprite/tile craft, and lighting (*OMORI* boiling pastel, *Corpse Party* Bayer-dithered flashlight cone, *FAITH* phosphor corridor, *Middens* surreal collage blooming house, *Pony Island* circuit rails + Poly stickers).

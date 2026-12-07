# The Correction Department (TCD) — Visual Direction & Branch B Pixel Theater Specification

> **Document Owner:** Art Director (`@artdirector`)
> **Target Audience:** Codex (3D / Shader / UI / Canvas Systems Engineer) & Antigravity Narrative Team
> **Alignment:** `tcd12.7.md` v3.0 · Locked Cast: Clerk #302-47 (Martin Hale), Arthur Vance, Nora, Clara · Game Date: `Nov 13, 2583`

---

## Part A: PS1 / 3D Workstation & Global UI Art-Direction Directives (For Codex)

The target visual identity is **modern art-directed late-1990s / early-2000s PS1-era cassette-futurist realism**—deliberate, tactile, and readable—never a slick modern webpage with a noisy pixel filter slapped over it, and never raw unpolished placeholder geometry.

### A.1 3D Workstation (`DeskScene.tsx`, `InteractableProp.tsx`, `DeskWorkbench3D.tsx`, `canvasTextures.ts`)

1. **Unified Geometric & Texel Density**
   - Every visible desk prop (CRT housing, articulated desk lamp, chisel-tip marker, brass-rimmed magnifying glass, pneumatic chute canister & tube, cassette deck & rack, desk calendar, aluminum lunchbox, ceramic mug, biscuit sleeves, mint blister pack, Cat Brand coffee tin, filing cabinet & padlocks) must share one coherent **chunky faceted PS1 proportion standard** (`flatShading`, 6–12 segment cylinders, beveled silhouettes, readable thickness).
   - **Audit Fix (Dec 6 Screenshot):** Eliminate the jarring mix where some props look like crisp detailed meshes while adjacent items (tag dispenser, paper stacks, small desk props) read as flat untextured boxes. Give thin items (folders, blotter pad, calendar base, biscuits, marker cap) explicit bevel/rim geometry or painted pixel-edge depth.
   - **Texel Density:** Keep procedural `CanvasTexture` surfaces at authentic low-res tiers (`128×128` to `256×256` for desk wood, concrete, cabinet enamel, lamp shade, tins; `512×512` max for hero readable props like calendar/cassette labels) with `THREE.NearestFilter` magnification (`magFilter = THREE.NearestFilter`) and purposeful block-shaded pixel grain—**never** random high-frequency static noise.

2. **PS1 Lighting, Quantized Shading & Crisp 1px Binary Outlines**
   - **Stage 1 Palette & Atmosphere (99% Warm Mundane Night Shift):** Cool institutional overhead fluorescent fill (`#d8e4d4`) balanced by a **warm localized desk-lamp cone** (`#ffe2b0`) pooling over the dark-green archival leather desk mat. Zero premature horror reds, zero dark-crimson fog, zero chromatic aberration in Stage 1.
   - **Discrete Shading & Outlines:** Implement a lightweight, tasteful PS1 look on the 3D scene:
     - Quantized/stepped lighting bands (e.g., 4–6 tonal steps with subtle ordered Bayer dithering in shadow falloff) rather than muddy smooth PBR gradients.
     - **Crisp 1px binary black silhouette outlines** (`#0d0f0e`) driven by depth/normal discontinuity or selective inverted-hull meshes on major desk props and furniture silhouettes—serving spatial separation and readability, never turning fine internal details into messy black scribble.
   - **Adaptive Crispness Rule (CRITICAL):** Never apply low-res downsampling or aggressive outline shaders to **2D overhead readable documents** or the **live-projected CRT screen**. Seated view can carry full PS1 crispness; overhead document focus (`focusTarget === 'desk_docs'`) and CRT focus (`focusTarget === 'monitor'`) must guarantee effortless text legibility.
   - **No Cheap Crutches:** Ban global dirty-film noise overlays, soft modern bloom, heavy lens vignette, and arbitrary RGB chromatic aberration.

3. **Overhead Desk Readability & Paper Typography (`DeskWorkbench3D.tsx`, `OverheadDeskView.tsx`, `canvasTextures.ts`)**
   - **Audit Fix (Dec 6 Screenshot):** Center dossier text was too small and soft; tools and paper layout lacked visual hierarchy.
   - **Composition Anchor:** Frame **one active Reference Bulletin** and **one active Working Ledger/Dossier** cleanly side-by-side (squarely horizontal/vertical, zero awkward steep tilt) as the clear visual center of the green blotter, scaled up **+20–30%** so every figure, date, and name is readable at normal viewing distance without squinting.
   - **Authentic Institutional Print Design:** Render paper sheets like **1990s mimeographed/typeset archival forms**—warm aged stock (`#e8e0c9` / `#e2d8be`), ruled double-line headers, distinct typographic hierarchy (bold serif/slab institutional masthead + crisp monospace ledger columns + genuine red/navy rubber-stamp impressions), and physical paper tooth. **Do not force `Zpix` onto printed paper documents** when crisp archival serif/typewriter canvas fonts read cleaner; use authentic high-contrast archival serif/monospace for EN and crisp Songti/Fangsong-style or clean high-legibility pixel-book typography for ZH.
   - **Diegetic Tools Only:** Remove `ALT + mouse` / `pen-shortcut-badge` text overlays (`OverheadDeskView.tsx` L961–963). Communicate marker state purely through the physical lifted chisel-tip silhouette, ink cursor, and subtle mechanical click.

4. **Family Photos & Staged Anomaly Gating (`PhysicalFamilyPhoto.tsx`, `PicturesApp.tsx`, `DeskWorkbench3D.tsx`)**
   - Retain all 4 genuine 35mm photographs (`park_2579.png`, `birthday_2580.png`, `seaside_2581.png`, `family_2582.png`) with the `"25"` birthday cake always clearly legible.
   - **Stage 1 Cleanliness (MANDATORY):** In Stage 1, `PicturesApp.tsx` must NOT show `Photographer: ████████` (show clean mundane metadata like `35mm Print — Domestic Archive`), and `family_2582.png` must NOT display aggressive black-ink bars or erratic flicker during the opening mundane shift.
   - **Stage 2–3 Progression:** Unlock the glossy black carbon-lacquer bars across *only* Martin's eyes and mouth on `family_2582.png` (matched by CRT digital black blocks on `PicturesApp`) and the subtle cursor-evading peripheral softness on Nora & Clara strictly once Stage 2 anomalies begin.
   - **Ending B Photo Peel (`photoPeelAt`):** When the CRT reverse reveal begins, flake/peel the black lacquer cleanly off `family_2582.png` to expose the **intact, calm, pre-2580 spliced human face** underneath—maximizing the devastating contrast with 302-47's actual two-bar face staring back on the monitor.

---

### A.2 Global UI Design System Overhaul (Dismantling the Uniform `pixelUi.css` Template)

> **Root Cause Identified:** `src/components/pixelUi.css` currently forces `--pixel-panel: #111728`, `--pixel-border: 3px solid #fff9e9`, and `Zpix` globally onto `.tcd-win`, `.tcd-start-menu`, `.manual-book-panel`, `.evidence-sheet`, `.avg-dialogue-frame`, and `.desk-utility-popover`—erasing `tcdOs.css`'s authentic Win 3.1/95 desktop chrome and making every UI layer look like the exact same blue RPG box.

**Directive for Codex:** Refactor `pixelUi.css`, `avgHud.css`, and `campaignEnding.css` into **six distinct, era-compatible sub-styles** sharing one strict 1990s pixel-grid craft grammar (`border-radius: 0`, zero glassmorphism/blur, zero modern thin gold hairlines, crisp integer borders, instant default text display with no slow typewriter lag):

| UI Layer | Visual Sub-Style | Palette & Chrome | Typography |
|---|---|---|---|
| **1. TCD-OS CRT Desktop** (`tcdOs.css`) | Authentic 1990s Win 3.1 / Win 95 institutional OS | `#008080` teal wallpaper (Act 1), raised 2px beveled `#c0c0c0` putty chrome (`#ffffff` top-left / `#404040` bottom-right), `#000080` active titlebar, crisp 16×16 `PixelAppIcon`s. **Stop `pixelUi.css` from overriding `.tcd-win`!** | Crisp bitmap/pixel sans & monospace (`Zpix` for ZH, clean crisp pixel/bitmap monospace for EN at integer sizes `12px`/`14px`/`16px`). |
| **2. Physical Paper & Evidence** (`DeskWorkbench3D`, `.evidence-sheet`, `.manual-book-panel`) | Tactile mimeograph paper & hardcover cloth binder | Warm paper `#e8dfc7`, charcoal ink `#1c1a17`, institutional green/crimson stamps (`#234732` / `#8f1f24`), hardcover olive-buckram spine for the Manual. **Never dark navy `#111728`!** Also strip internal thoughts (`onInspectSubtitles`) out of `.evidence-sheet` into `SubtitleHUD`. | Archival typewriter monospace + bold institutional serif headings; generous readable line-height (`1.5`). |
| **3. AVG Subtitles & Hover Pill** (`avgHud.css`, `SubtitleHUD.tsx`) | Restrained underground archival plaque | Deep basement charcoal-olive `#131715` fill, double stepped frame (`2px solid #8a9486` outer + `inset 0 0 0 2px #070908`), warm cream-paper text `#eee8d8`, muted brass/olive speaker nameplate (`#28312b`) only for external voices (`Arthur` / `CASSETTE`). | High-legibility `18px–20px` crisp pixel/bitmap font; zero neon blue, zero debug prefixes. |
| **4. Utility Gear Menu & Pocket Bar** (`PocketBar.tsx`, `.desk-utility-popover`) | Institutional steel hardware panel | Brushed dark gunmetal `#1d2220`, beveled 2px steel border (`#58635e` / `#0c0f0e`), compact icon-first slots matching the filing cabinet & tape deck. | Compact `12px–14px` crisp monospace; zero web-slider default chrome. |
| **5. Branch B Pixel Theater** (`CampaignEnding.tsx` + new `BranchBPrimerTheater.tsx`) | Bright 16-bit SNES / RPG Maker 2000 storybook reader | Warm buttercream parchment dialogue box `#fff8e2`, thick dark-plum pixel border (`3px solid #24142c`), soft coral/sky highlight tabs (`#f08a6c` / `#5cb8e4`), warm storybook drop shadow. | Crisp `16px–20px` rounded/storybook pixel legibility; zero `!` creepypasta glitch spam. |
| **6. Ending B Reverse Reveal** (`WorkstationReveal.tsx`) | Stark 1-bit / 2-bit monochrome phosphor dither | Deep phosphor black `#050a07`, dark olive-emerald `#1a3522`, mid phosphor `#5e9668`, pale bone highlight `#cbe8cb` (4-level ordered Bayer dither). **Pure reverse-perspective frame—strip `● REC`, `B-02`, `8 FPS`, and telemetry chrome completely!** | Minimal quiet bottom caption in `#cbe8cb` on pure `#050a07` void; no window chrome. |

---

## Part B: Branch B Multi-Act Interactive Pixel Theater Storyboard & Animation Architecture

### B.1 Code-Driven Feiyu-Style Pixel Animation Engine (Zero Extra Frameworks)

To deliver expressive, bouncy, crystal-clear pixel animation ("Feiyu-style" crisp sprites + elastic motion) with zero heavyweight dependencies (no Spine, no Remotion, no external engine):

- **Internal Stage Canvas:** Fixed **`480 × 270`** HTML5 `<canvas>` (clean 16:9 integer scaling to `960×540` / `1440×810` / `1920×1080`).
  - CSS: `image-rendering: pixelated; image-rendering: crisp-edges;`
  - Canvas2D: `ctx.imageSmoothingEnabled = false;` every frame.
- **Layered Elastic Rigging (Pure TypeScript, ~80 lines):**
  - Each actor is drawn as an **integer-snapped (`Math.round`) sprite** driven by a 60fps Hooke's-law spring-damper (`stiffness`, `damping`, `scaleX`, `scaleY`, `offsetY`, `tilt`):
    - **Volume-Conserving Squash & Stretch:** Whenever an actor speaks, hops, or reacts, trigger an impulse (`scaleX = 1.14, scaleY = 0.88` or `0.88 / 1.14`) that settles back to `(1.0, 1.0)` over 180–240ms.
    - **Secondary Spring Motion:** The Imp's wings/paper halo, Clara's high ponytail, and Father's taped paper-cutout face track parent displacement with slight spring lag—creating lively, adorable, hand-animated warmth in Acts I–II.
    - **The Uncanny Freeze Mechanic (Key Horror Beat):** Beginning late Act II and peaking in Act III, when the player repeatedly refuses or hovers over forbidden options, **spring physics abruptly clamp to zero** (`stiffness = 0`, idle bounce halts dead mid-breath) while **only the actors' 2×2px dark pupils snap smoothly toward the player's mouse cursor** inside the canvas!
- **Stepped Frame Cadence + Smooth Motion Contrast:**
  - Ambient sprites (candle flames, smiling sun rays, Imp wing flaps, blinking eyes) tick on a crisp **4–6 fps** stepped timer, layered inside the **60 fps** spring-physics loop—giving classic 16-bit charm with ultra-responsive tactile bounce.

---

### B.2 Cast Manifest (Visual Continuity with the 4 Real Photos & *Heaven Conqueror*)

| Actor | Role in *The Good Clerk's First Primer (Sunny Edition)* | Visual Grounding & Signature Details |
|---|---|---|
| **The Primer Imp** (`primer_sprite_imp_host.png`) | Resurrected crimson winged imp from *Heaven Conqueror* (`PonyStgApp`), now acting as the polite, doting lesson host | Round crimson pixel imp, tiny gold horns, little bat wings, **crooked yellow paper halo held above its horns with tiny white tape**, clutching a fat black chisel-tip marker like a schoolteacher's pointer. 4 poses: *Welcome*, *Offer Mint*, *Polite Still Smile*, *Deadpan Fallen Halo*. |
| **Sunny Arthur** (`primer_sprite_clerks.png` — Left) | Cheerful coworker model in Act I | Tidy light-grey short-sleeve shirt, dark tie, warm tousled brown hair, holding a red Cat Brand coffee tin with a bright storybook smile. |
| **Cutout Father / Buddy-302** (`primer_sprite_clerks.png` — Right) | Stand-in for Martin in Acts I & II | Charcoal-grey crewneck sweater (exact match to `family_2582.png`), holding a chisel-tip black marker; **a flat white paper-cutout smiling human face is visibly taped with two small tape tabs over a smooth pale blank head**. On player refusal, the top tape loosens and the paper smile tilts slightly sideways on a tiny spring, exposing dark space beneath. |
| **Pixel-Nora** (`primer_sprite_nora_daughter.png` — Left) | Mother in Act II & silent waver in Act III | Exact 16-bit storybook match to `birthday_2580` / `family_2582`: warm brown skin, shoulder-length dark curls, tiny gold hoop earrings, chunky oatmeal wooden-button cardigan over white tee, serene gentle smile. |
| **Pixel-Clara** (`primer_sprite_nora_daughter.png` — Right) | 4-year-old daughter in Act II & Act III | Exact 16-bit match to `seaside_2581` / `family_2582`: warm brown skin, curly dark-brown high ponytail in a cream scrunchie, pastel floral dress with wide white Peter Pan collar, round rosy cheeks, small hand raised in a gentle wave. |
| **Marker-Cherubs** (`primer_sprite_marker_cherub.png`) | Ceremonial choir from *Heaven Conqueror* in Act III | Chubby winged 16-bit pixel cherubs in white robes and golden curls, serenely cradling **oversized fat black chisel-tip markers** across their arms instead of harps, with calm unblinking dot eyes. |

---

### B.3 Multi-Act Storyboard & Interactive Choreography (Branch B)

> **Tone Guardrail:** Zero exclamation-mark creepypasta hysteria (`"I AM SO HAPPY!"` is retired). The Primer speaks in a **calm, gentle, patient, picture-book cadence**—the horror emerges from serene, tender insistence colliding with impossible facts.

#### Beat B-0: Terminal Hijack (Transition from Refusing Final Redaction)
- **Visual:** Upon refusing to ink out `d302`, the CRT desktop strips down cleanly to a cold monochrome archive log (`TCD-OS 2.3 — RECORD VARIANCE UNRESOLVED`). Two crisp beats of dry clerical system lines appear.
- **Audio:** Low 60Hz fluorescent hum drops out; single soft chime (the *Heaven Conqueror* startup triad, pitched slightly warmer).
- **Transition:** A bright sky-blue retro title window — **`THE GOOD CLERK'S FIRST PRIMER (Sunny Edition)`** — bounces open with elastic squash-and-stretch and expands to fill the `480×270` stage.

#### Beat B-1: Act I — *Lesson 1: What Good Hands Do*
- **Backdrop:** `primer_bg_classroom.png` (sunlit buttercream classroom, oak desk, chalkboard with marker/mint/smiley icons, bright window with smiling golden sun and gently bobbing pixel clouds).
- **Actors & Motion:**
  - **Primer Imp** hops in from the right (`scaleX: 1.18, scaleY: 0.84` landing squash), waving its black marker pointer.
  - **Sunny Arthur** bounces gently on the left holding his Cat Brand tin; **Cutout Father (Buddy-302)** stands politely center-right.
  - Soft, warm music-box / 16-bit marimba loop plays gently.
- **Narrative & Interaction:**
  - The Primer teaches calmly: one hand holds the black marker, the other holds the Sea Breeze mint; tidy hands keep the evening quiet.
  - **Choices:** `[ Agree / Keep the Page Neat ]` vs. `[ Put Down the Marker ]`.
  - **Interactive Interference #1 (Polite Dodge):** Hovering `[ Put Down the Marker ]` makes the button **elastically sidestep** 1–2 times with a cheerful tiny hop sound while the Imp tilts its head gently. Clicking either button after the dodges causes the Imp to glide calmly over the choice bar and stamp a tidy cream-and-gold sticker over your answer (calmly rewritten to *"My hands are steady."* / *"我的手很稳。"*) before smoothly turning the page.

#### Beat B-2: Act II — *Lesson 2: How a Family Fits Inside a Frame*
- **Backdrop:** `primer_bg_livingroom.png` (hyper-cozy 16-bit wood-paneled living room mirroring `birthday_2580.png` + `family_2582.png`: plaid armchair, brass pleated-shade lamp, olive chair with zigzag throw, round wooden table with the **white buttercream `"25"` birthday cake** and 2 flickering striped candles, bright blue cardboard-sky window).
- **Actors & Motion:**
  - **Pixel-Nora** and **Pixel-Clara** stand warmly behind the `"25"` cake with gentle 4fps breathing and swaying ponytail.
  - **Cutout Father** slides into the empty space on the left—with a tiny visual **paper-slip animation** as if pasted into the frame with glue.
  - **Subtle Visual Contradictions:**
    1. The candle flames flicker, yet the wax never shortens (`"25"` stays pristine).
    2. When the player hovers the refuse choice (`[ This photo only had two people ]` / `[ Turn the page ]`), the **clouds outside the window freeze dead**, **Nora and Clara's spring bounce stiffens completely**, and **Cutout Father's taped paper-cutout smile peels slightly at the top-right corner**, tilting 6° to reveal a sliver of smooth pale emptiness beneath.
    3. Only Nora's and Clara's tiny dark pixel pupils shift smoothly to follow the player's cursor.
- **Audio:** The gentle music-box loop drops a single half-step on every third bar, softly looping like a worn tape.

#### Beat B-3: Act III — *Lesson 3: The Gift of No Mirrors*
- **Backdrop:** `primer_bg_award_stage.png` (sunny ceremonial stage, red-and-gold velvet curtains, golden sunburst rays, giant star emblem).
- **Actors & Motion:**
  - Two **Marker-Cherubs** float gently on sine waves left and right, cradling oversized black chisel-tip markers.
  - **Pixel-Nora** and **Pixel-Clara** stand downstage right, waving in a perfectly synchronized, unnervingly smooth mechanical rhythm—no blinking, eyes tracking the cursor.
  - **Primer Imp** stands center-left in its *Polite Still Smile* pose; its wings no longer flap.
  - **Live Canvas Escalation:** Each time the player attempts to reject the lesson (`[ Look behind the desk ]` / `[ I do not want the mint ]`), the Canvas renderer draws **thick, ruler-straight jet-black chisel-marker bars** across the sky—neatly crossing out first the clouds, then the golden sunburst rays, then the smiling sun itself, until the bright sky is banded in neat bureaucratic redactions while the characters remain calmly smiling in the foreground.

#### Beat B-4: Fake Shift-End Award & World Tear
- **Fake Settlement Card:** A blindingly cheerful golden 16-bit trophy card snaps onto the canvas:
  - Header: **`GOLD STAR · SHIFT COMPLETE`** (ZH: **`金星嘉奖 · 值班圆满结束`**)
  - Polite fake tallies (clean 1990s clerk phrasing, zero SCP jargon—supplied by `@novelist` / `@mythos`): *Records Consistent · Dosage Nominal · Family Waiting Upstairs*.
  - Single bright button: **`[ Go Home ]`** / **`[ 回家 ]`**.
- **The Tear (on clicking `[ Go Home ]`):**
  1. **0–450ms:** Crisp audio snap (cassette tape snag + CRT horizontal sync whine). The `480×270` canvas splits into **6–8 horizontal scan-shears** shifting left/right by integer pixel offsets (`±8px` to `±24px`).
  2. **450–1200ms:** The painted window sky and golden curtains peel away in rectangular blocks, exposing flat dark basement concrete (`#181c19`) behind the stage. Furniture and the cake are stamped over with solid `#080909` black redaction rectangles. The **Primer Imp** snaps to Pose 4 (*Deadpan Fallen Halo*—taped paper halo slumped over one horn) for one silent half-second.
  3. **1200–2400ms:** Two brief, dry clerical containment fault lines appear on bare grey newsprint/terminal stock (exact copy from `campaignScript.ts`), then the entire CRT collapses horizontally into a bright phosphor pin-dot and snaps **hard black**.

#### Beat B-5: 1.2s Blackout → Pure Reverse-Angle Workstation Reveal (`WorkstationReveal.tsx`)
- **1.2s Silence:** Total pitch black (`#000000`). Only a faint mechanical relay click and slow fluorescent starter hum.
- **The Perspective Inversion (`320 × 180` Ordered-Dither Monochrome):**
  - **Zero CCTV UI:** Remove `● REC`, `302-47 / B-02`, `8 FPS`, and signal telemetry headers completely. This is **not** a security camera feed—it is the **point of view itself turning 180° across Desk #302**.
  - **Asset:** `reveal_302_47_true_form.png` processed live in `WorkstationReveal.tsx` through a **4-tone Bayer 4×4 ordered-dither pipeline** at **8 fps** (`125ms` tick):
    - Palette: `#050a07` (ink black) → `#1a3522` (deep shadow) → `#5e9668` (midtone) → `#cbe8cb` (pale bone/lamp highlight).
  - **Visual Landmarks Proving "That Is You":**
    - The articulated desk lamp stands on the **right** side of the frame (mirrored from your seated view).
    - Directly in front of the figure on the blotter lie the open un-redacted `d302` dossier, the ceramic mug, and **`family_2582.png`**.
    - Sitting hunched in the swivel chair in the rumpled grey clerk shirt + `302-47` lanyard is **Clerk #302-47's true form**: smooth dry-paper-pale featureless head bearing **two stark horizontal jet-black carbon-ink redaction bars** across eyes and mouth, its ink-blackened fused hand (viewer's right, directly beneath the lamp pool) gripping the fat chisel-tip marker upright over the dossier.
  - **Subtle 8fps Living Motion (Restrained, Unforgettable):**
    1. **Cursor-Tracking Pinpoints Inside the Upper Black Bar:** Two tiny `1×1px` / `2×1px` pale bone glints (`#cbe8cb`) shift slowly horizontally/vertically **strictly inside the bounds of the upper eye redaction bar** to follow the player's mouse pointer (measured dynamically against the exact bar coordinates of the generated asset!).
    2. **Micro-Breathing & Lower Bar Parting:** Every 16 ticks (~2 seconds), a subtle 1px vertical chest/shoulder settle occurs, and a razor-thin `1px` pale striated slit momentarily parts inside the lower mouth bar before closing again.
    3. **Quiet Climax Beat (Final Subtitle):** On the final beat, the ink-blackened fused hand twitches down 2px (marker coming to rest flat on the blotter), the desk lamp dims 25%, and simultaneously `onReveal()` triggers the 3D desk's `photoPeelAt` so the black lacquer flakes off `family_2582.png` to expose Martin's lost human smile.
  - **Clean Ending Closure:** Quiet bottom captions (supplied by `@novelist` / `@mythos`) fade calmly into minimal credits with zero jump-scare shriek.

---

## Part C: Original Asset Manifest (`public/assets/branch_b/`)

### C.1 Legacy Assets to Retire
- `public/assets/branch_b/rpg_happy_room.png` — **RETIRE** (generic isometric room, unlayered, disconnected from the 4 real family photos).
- `public/assets/branch_b/entity_desk_reveal.png` — **RETIRE** (cliché green Cthulhu/tentacle-frog creature violating `tcd12.7.md`).

### C.2 New Original Assets (Generated via Image 2.6 + Visually Verified & Post-Processed)

| Filename (`public/assets/branch_b/`) | Role | Target Runtime Size | Format / Post-Processing |
|---|---|---|---|
| `primer_bg_classroom.png` | Act I backdrop (*Lesson 1: What Good Hands Do*) | `480 × 270` | Crisp 16:9 pixel art, nearest-neighbor downscale if needed, zero characters/text. |
| `primer_bg_livingroom.png` | Act II backdrop (*Lesson 2: How a Family Fits Inside a Frame* — echoing `birthday_2580`/`family_2582` + `"25"` cake) | `480 × 270` | Crisp 16:9 pixel art, nearest-neighbor downscale if needed, zero characters. |
| `primer_bg_award_stage.png` | Act III backdrop (*Lesson 3: The Gift of No Mirrors*) | `480 × 270` | Crisp 16:9 pixel art, sunburst + red curtains + clouds; canvas draws live black marker bars over sky. |
| `primer_sprite_imp_host.png` | *Heaven Conqueror* Little Red Imp host (4 poses in 2×2 grid: Welcome, Offer Mint, Polite Still Smile, Deadpan Fallen Halo) | `256 × 256` RGBA (`128×128` per cell) | Transparent alpha cutout (chroma-keyed & edge-defringed), crisp pixel alignment, zero halo artifacts. |
| `primer_sprite_nora_daughter.png` | Pixel-Nora (left) & Pixel-Clara (right) standing sprites matching real photos | `256 × 160` RGBA (`128×160` per actor) | Transparent alpha cutout, matched scale so Nora is visibly adult height and Clara is 4yo child height. |
| `primer_sprite_clerks.png` | Sunny Arthur (left) & Paper-Cutout-Face Father / Buddy-302 (right) | `256 × 160` RGBA (`128×160` per actor) | Transparent alpha cutout, matching height/line-weight with Nora. |
| `primer_sprite_marker_cherub.png` | *Heaven Conqueror* Marker-Cherub holding oversized black chisel-tip marker | `128 × 128` RGBA | Transparent alpha cutout, mirrored horizontally in Canvas for left/right choir pair. |
| `reveal_302_47_true_form.png` | Ending B Reverse-Angle Workstation Reveal (Living Redaction 302-47 seated across Desk #302) | `320 × 180` (also keep crisp high-res source or exact 640×360 plate) | High-contrast monochrome/olive plate visually inspected; exact upper/lower redaction-bar pixel coordinates documented in `sprite_manifest.json` for `WorkstationReveal.tsx` eye-tracking & mouth-slit animation! |
| `sprite_manifest.json` | Machine-readable bounding boxes, pivot points, eye-bar coordinates, and scale metadata for Codex | JSON | Generated after visual inspection of final post-processed PNGs so Codex never hardcodes blind coordinates. |

### C.3 Technical Handoff Checklist for Codex
1. Dismantle `pixelUi.css`'s global dark-navy/white-border override on `.tcd-win`, `.manual-book-panel`, and `.evidence-sheet`; apply the 6 sub-styles in Section A.2.
2. Remove `ALT + mouse` badge in `OverheadDeskView.tsx`, gate `PicturesApp.tsx` `Photographer: ████████` to Stage ≥ 2, and remove internal thoughts from `.evidence-sheet`.
3. Replace `EndingB`'s static `.rpg-room` div in `src/components/CampaignEnding.tsx` with a dedicated `BranchBPrimerTheater` (`480×270` `<canvas>` + spring rig consuming `public/assets/branch_b/primer_*.png` + `sprite_manifest.json`).
4. Update `src/games/WorkstationReveal.tsx` to load `reveal_302_47_true_form.png`, read eye-bar & mouth-bar coordinates from `sprite_manifest.json`, render pure 4-tone Bayer ordered dither at 8fps, and remove all `● REC` / `8 FPS` / CCTV chrome.
5. Keep `npm run build` green and all fonts/assets 100% offline.

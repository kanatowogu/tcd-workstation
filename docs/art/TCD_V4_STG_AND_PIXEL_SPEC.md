# TCD v4.0 — STG (`《天堂征服者》`) & Pixel Theatre Evolution Specification

> **Owner:** `@art-director`  
> **For:** `@codex-lead` (`TcdOsDesktop.tsx`, `RetroWindow.tsx`, `PonyStgApp.tsx`, `PixelTheatre.tsx`, `WorkstationReveal.tsx`) & `@qa-critic`  
> **Asset Pipeline:** Crisp Canvas2D + GPT Image 2.6 (`scripts/image26.mjs`) ONLY. **Never use Nano Banana.**

---

## 1. STG Windowing, Drag & Full-CRT-Internal Sizing Fixes (P0)

### 1.1 Diagnosed Bugs in Current Code
1. **Tiny Default Window (`TcdOsDesktop.tsx:145-155`):** `pony` opens at `616 × 516` (`x: 204, y: 22`) with `isMaximized` unset—leaving nearly half of the `1024 × 604` virtual CRT empty while squeezing the `384 × 468` playfield and sidebar.
2. **Broken Perspective Dragging (`RetroWindow.tsx:71-113`):** `getScale()` divides `el.getBoundingClientRect().width / VIRTUAL_CRT_W`. Because `.crt-overlay-portal` uses a 3D CSS `matrix3d(...)` homography, `getBoundingClientRect()` returns the perspective-warped AABB, causing pointer drift, jumping, and broken drag/resize feel—especially when toggling maximize/restore. Also lacks `pointercancel` / `blur` cleanup.
3. **Confusing Browser Fullscreen vs. CRT-Internal Fullscreen:** STG should **never** hijack browser fullscreen (`requestFullscreen`). Instead, its default state fills **100% of the in-world CRT desktop area** (`1024 × (604 - TASKBAR_H)` = `1024 × 568`, or full `1024 × 604` borderless-in-CRT if desired with the window titlebar cleanly docked at top).

### 1.2 Concrete Fix Spec
- **Default Launch State (`TcdOsDesktop.tsx`):**
  - Initialize `pony` with `isMaximized: true` and `restoreRect: { x: 82, y: 12, width: 860, height: 544 }` so launching *Heaven Conqueror* immediately fills the entire effective in-world CRT display area (`left: 0, top: 0, width: 1024, height: 604 - TASKBAR_H`).
  - Clicking the window's Restore/Maximize button (`❐` / `□`) cleanly toggles between full-CRT-internal (`1024 × 568`) and a generous draggable window (`860 × 544`) without losing STG game state or canvas resolution.
- **Exact Perspective-Correct Window Dragging (`RetroWindow.tsx`):**
  - Compute virtual CRT pointer coordinates by inverting the `.tcd-desktop` element's actual transform (or using `DOMPoint` with `getComputedStyle(container).transform` → `new DOMMatrix(transform).inverse().transformPoint(new DOMPoint(clientX - originX, clientY - originY))`), falling back cleanly to `offsetWidth` scaling when un-transformed.
  - Capture pointer / bind `pointercancel` + `window.blur` cleanup so windows never get stuck to the cursor.
  - Ensure dragging a maximized window's titlebar either stays locked cleanly (no jitter) or smoothly restores before dragging—never teleports off-screen.
- **Full-CRT Internal STG Layout (`PonyStgApp.tsx` + `tcdOs.css`):**
  - Keep internal simulation coordinates at `FIELD_W = 384, FIELD_H = 468` (or widen cleanly to `448 × 528` if desired—keeping `FIELD_W = 384, FIELD_H = 468` scaled smoothly with `height: 100%; aspect-ratio: 384 / 468; image-rendering: pixelated;` preserves all bullet timings and hitboxes 100%!).
  - Center the crisp playfield inside the `1024 × 538` window body with a **symmetrical arcade cabinet bezel / gothic side-panel frame** (left: lore/stage emblem + control legend; center: full-height playfield ~`440 × 536` px on virtual CRT; right: Score, Imp Life, Hellfire, Malice, Graze, Time HUD). This makes the game look like a genuine full-CRT 1990s PC-98 / arcade release!

---

## 2. STG Perceptual Evolution Across S1 → S2 → S3-A / S3-B

> **Core Artistic Concept:** *《天堂征服者》 (Heaven Conqueror)* is not just an isolated minigame—it is a **mirror of Clerk #302-47's perceptual lens**. As the clerk's cognition mutates across stages and routes, the STG's visuals, palette, enemies, bullets, and stage titles mutate in lockstep—without breaking playability or readability!

Add `actStage: ActStage` and `routeBias: 'neutral' | 'A' | 'B'` props to `PonyStgApp.tsx` (with DevMenu able to preview any stage/route directly).

### 2.1 Visual & Thematic Mutation Matrix

| Stage / Route | Stage Title & Tone | Scrolling Backdrop & Palette | Enemies & Boss Visuals | Player Imp & Bullet Palette |
|---|---|---|---|---|
| **S1 (Baseline)** | `STAGE I · PEARLY GATES` / `第一重天 · 珍珠圣门`<br>100% genuine 16-bit dark-celestial arcade STG. | Deep midnight-cobalt `#070c1e → #203666`, golden celestial avenue, distant Pearly Gate radiance, crisp stars. | Classic winged pixel cherubs, golden ring-eyed ophanim, six-winged Seraphim boss with rose-window halo. | Crisp crimson pixel imp; classic high-contrast red/cyan/gold/magenta/blue bullets. |
| **S2 (Subtle Alienation)** | `STAGE I · PEARLY GATES` (occasionally flickers for 0.3s on banner to `CORRIDOR 302`). | Cobalt sky slightly desaturated (`#0c1424`), distant horizon pillars faintly echo tall olive filing cabinets; subtle grid ticks along the avenue. | Cherubs' eyes stay unblinking; ophanim rings occasionally flash a tiny horizontal black bar across their center iris. | Player imp's focus hitbox (`Shift`) renders as a crisp tiny **black redaction rectangle** instead of a glowing dot. |
| **S3-A (Clinical / Fleshy / Hostile)** | `STAGE III · CONTAINMENT ARCHIVE` / `第三重天 · 检疫回廊`<br>Cold, visceral, surgical dread. | Dark visceral corridor `#14090c → #261016` with pulsing dark-crimson rib-arches scrolling overhead and wet pale-veined floor channels (smooth-shaded/dithered organic tiles). | Cherubs mutate into pale **wingless/flesh-winged specimen pods**; ophanim become **bloodshot wet-tissue eye rings**; Boss Seraphim becomes a **bone-and-sinew clinical mandala** flanked by stark black redaction bars. | Bullets shift to sickly bile-amber `#d4b84a`, venous crimson `#c41e3a`, and cold scalpel-white shards (`rice` shape). Imp glows pale clinical bone-red. |
| **S3-B ("恶心美丽" / Euphoric / Welcoming)** | `STAGE III · GARDEN OF HOMECOMING` / `第三重天 · 归家花庭`<br>*Saya no Uta* perceptual inversion—euphoric, lush, tenderly horrifying. | Warm sunlit peach-gold sky `#4d2334 → #c96b6e → #f5c396` with scrolling **fleshy blooming petal arches**, drifting iridescent butterflies, and softly pulsing warm-veined cathedral vines. | Cherubs become **smiling floral-crowned cherubs** with pulsing fleshy petals instead of feathers; ophanim become **blooming golden-veined rose-wreaths**; Boss becomes a **radiant weeping-flower Seraph** whose halo blooms open with delicate capillary veins. | Bullets become luminous **pollen-gold orbs, blush-rose petals, and pearlescent dew-stars**—high contrast against warm-plum midtones so dodging remains readable, yet the patterns feel like a gentle, hypnotic celebration welcoming the imp home. |

### 2.2 Playability & Readability Guardrails
- **Bullet Contrast Rule:** Regardless of S3-A dark flesh or S3-B warm-bloom backdrops, every enemy bullet retains a **pure `#ffffff` inner core** and a crisp dark or saturated outer rim so bullet-hell readability never drops.
- **No Cheap Screen-Shake/Glitch Spam:** Keep 60fps fixed-step simulation rock-solid. S3-A uses restrained cold-pulse heartbeat modulation; S3-B uses gentle hypnotic sway and drifting petal/butterfly ambient particles drawn behind bullets (`z-order: backdrop → ambient petals/spores → enemies → player → bullets → sparks`).

---

## 3. Pixel Theatre (`PixelTheatre.tsx`) & S4 Dual Monster Endings

Retain and elevate the existing `480 × 270` integer-scaled elastic spring-rigged Pixel Theatre (`docs/art/BRANCH_B_THEATER_SPEC.md`) and `320 × 180` 4-tone Bayer ordered-dither `WorkstationReveal.tsx` (`#050a07`, `#1a3522`, `#5e9668`, `#cbe8cb`, zero CCTV telemetry chrome):
- **S4-A (Monster Ending A — Clinical Acceptance / Erasure):** Stark monochrome-olive archival plate + slow mechanical redaction-bar descent; reverse perspective reveals Clerk #302-47's true monstrous form calmly filing its own humanity away inside the cold, infested basement.
- **S4-B (Monster Ending B — Euphoric Assimilation / "Home"):** Transitions from the bright, gently freezing storybook Primer (`PixelTheatre.tsx`) → sudden scan-shear world tear → silent 1.2s blackout → `WorkstationReveal.tsx` reverse-angle reveal proving **both endings reveal the same anomalous monstrous reality**, with S4-B's horror sharpened by the tragic warmth of the blooming illusion peeling away (`photoPeelAt` revealing Martin's lost pre-2580 human smile).

---

## 4. GPT Image 2.6 Asset Briefs for STG Mutations (`scripts/image26.mjs`)

For `@codex-lead` to generate via `node scripts/image26.mjs` (pixel-art crisp, nearest-neighbor scaled in Canvas2D):

1. **`public/assets/stg_v4/bg_s3a_flesh_corridor.png`** (`1024x1536`, downscaled cleanly to `384x468` vertical tile)
   - *Prompt:* `Vertical scrolling 16-bit PC-98 dark horror shoot-em-up background, top-down perspective looking down a dark subterranean biological meat corridor with rib-like bone arches and wet dark crimson veined walls, stark clinical shadows, deep maroon and charcoal palette so bright bullets stand out clearly, crisp pixel art, no characters, no UI, no text.`
2. **`public/assets/stg_v4/bg_s3b_fleshy_garden.png`** (`1024x1536`, downscaled cleanly to `384x468` vertical tile)
   - *Prompt:* `Vertical scrolling 16-bit PC-98 surreal shoot-em-up background, top-down perspective flying over a hauntingly beautiful fleshy botanical cathedral garden, deep warm plum shadows framing glowing peach-ivory fleshy petals, delicate crimson veins, and sunlit golden pollen paths, Saya no Uta disgustingly beautiful aesthetic, dark enough contrast for bright bullets, crisp pixel art, no characters, no UI, no text.`
3. **`public/assets/stg_v4/sprites_s3_enemies.png`** (`1024x1024`, `--background transparent`)
   - *Prompt:* `2x2 sprite sheet on transparent background for a 16-bit retro vertical shoot-em-up, crisp pixel art with dark outlines: top-left pale fleshy winged specimen cherub with dark eye sockets (clinical horror); top-right wet crimson veined floating eye-ring ophanim (clinical horror); bottom-left smiling floral-crowned cherub with warm peach fleshy petals and glowing stamen (disgustingly beautiful); bottom-right radiant blooming rose-wreath angel halo with delicate veins and butterfly wings (disgustingly beautiful). Symmetrical front-facing sprites, evenly spaced in 2x2 grid, no text.`

---

## 5. Artistic Review & Sign-Off Criteria
Before approving `@codex-lead`'s implementation:
1. **Seated View:** CRT is noticeably larger and heroic; coffee mug lifts cleanly off a stationary coaster; Mint Tin sits naturally on the desk; S1 looks 99% mundane.
2. **Overhead Desk:** Paper dragging has smooth spring lift/drop, zero biscuit-wall teleporting, smooth chute intake animation, grounded tag cards, effortless ledger text legibility.
3. **Padlock:** Larger `0.72` scale, perpendicular camera framing, zero dead gaps between wheels, smooth drag/click/scroll/keyboard turning.
4. **S3-A vs S3-B 3D Mutations:** Clearly distinct **real 3D** low-poly smooth-shaded organic models (bugs, maggots, flies, pulsing flesh in S3-A; fleshy flowers, butterflies, blooming mug, living cursor-tracking lamp in S3-B)—zero cheap red-screen or glitch-filter crutches.
5. **STG:** Opens filling the full in-world CRT area (`1024 × 568`), drag/maximize works accurately under `matrix3d` perspective, and S1 → S2 → S3-A / S3-B visual mutations are unmistakable while maintaining crisp bullet readability.

# TCD Workstation #302 — Technical Development & Verification Log (Dec 14–16 Sprint)

- **Active Development Branch**: `feat/desk-overhaul-dec16` (branched from `b4713be` / `origin/main`, preserving Lothric's `6c12951` S1 desk & magnifier readability commit and keeping `main` / public playtest untouched until final merge).
- **Backup Snapshot**: `backup/astra-wip-dec14` (`f2208ba`) preserves all pre-overhaul exploratory work cleanly.
- **Collaboration Model**: Neon (Creative Direction, Art/Framing Judgment, Final Integration & QA) + GPT-6.3 Astra Low (Independent Design/Narrative Critique, 3D Modeling, Engineering, Offline DSP Audio Synthesis).

---

## 1. Core Architectural & Visual Overhauls Delivered

### 1.1 Single Unified 3D Desk & 2× Enlarged Reading Framing
- **Eliminated Split-Space Regression**: Removed the isolated `x=100` pseudo-2D `ReadingPress` / `PressParts` / garbled `DeskGesture` detour; restored true single-space 3D continuity inside `DeskScene.tsx` + `DeskWorkbench3D.tsx`.
- **Tightened Ergonomic Framing (`desiredSpanX = 1.34`, `desiredSpanZ = 0.61`)**: Excluded non-essential seated clutter (coffee mug, lunchbox, calendar) from the overhead reading camera, enlarging side-by-side documents (`0.336m × 0.446m`) to ~65% viewport height for effortless reading.
- **Zero Occlusion Across Aspect Ratios**: Hid overhead ceiling fixture and CRT upper housing during `desk_docs`, eliminating the top-half black cutoff previously seen on squarer viewports (`980×920`).
- **Soft Snap-Grid & Reading Rulers (`src/utils/deskGridSnap.ts`)**: Free-drag paper placement with subtle ~110ms side-by-side snap (bypassable with `Alt`), monotonic vertical stacking bands (zero z-fighting), and clickable margin reading rulers for cross-sheet comparison.

### 1.2 Retro Pixel `ContainerGrid` & Physical Containers
- **Procedural Pixel Sprites (`src/utils/pixelSprites.ts`)**: Nearest-neighbor cached 32px pixel-art icons (no crude SVGs) in a unified blocky retro container UI (`src/components/ContainerGrid.tsx`, `containerGrid.css`).
- **4 Unified Container Modes**:
  1. **Physical Desk File Rack**: 2×3 paginated storage rack on the back-left blotter; taking/dragging a stored dossier restores the full readable 3D sheet on the desk; dragging a sheet back stores it.
  2. **6-Slot Mint Tin**: Individual recessed slots leaving empty holes on consumption and reflecting Stage 0–3 organic mutations.
  3. **Wafer Biscuit Pack (`ReedBiscuitPackMesh`)**: Rebuilt as a torn-open vintage gusseted paper/foil wrapper exposing layered, ridge-scored golden wafers; opening is free, eating consumes individual slots.
  4. **Pneumatic Carrier (`Carrier`)**: 2-slot mechanical interior (1 Document bay + 1 Tag Card bay) with reversible loading and a diegetic, spoiler-free dispatch status strip in Stage 2/3 (`REDACTED · DISPATCH AS CORRECTED` vs. `UNREDACTED · DISPATCH AS ORIGINAL`) to resolve first-time player uncertainty without breaking immersion.

### 1.3 Real-World Lamson Pneumatic Tube & Single Active Capsule
- **Rebuilt Industrial Hardware**: Replaced the flat yellow disk & shrinking-paper animation with a 1970s Lamson-style vertical brushed-steel/brass riser terminal (bolted circular flange, brass pressure manometer with red needle, arched hinged brass lid, dark recessed hollow bore, machined dispatch lever) and a translucent acrylic + brushed brass + twin wool-felt bumper ring pneumatic carrier.
- **Strict 1-Capsule Rule**: Infinite supply from the dispenser, strictly max 1 active carrier on the desk at a time; dispatches coaxially down the hollow bore at **1:1 scale** (`scale = 1`, zero shrinking into void).

### 1.4 Bound Industrial Operating Manual & Tentacle-Free #302 Startup Diorama
- **Bound Handbook (`EmployeeManualDrawer.tsx`)**: Upgraded to an olive-slate buckram two-page spread hardcover with sewn spine, brass rivets, layered page edges, and 3D perspective page-turning (`prefers-reduced-motion` compliant).
- **3D Startup Diorama (`StartupDiorama3D.tsx`, `GlassEngulfment3D.tsx`)**: Removed awkward rubber tentacles; rebuilt as a grounded sub-basement Corridor #302 frosted-glass alcove & mechanical shift time-clock with physical timecard punch-in transition and ribbed-glass optical shutters.

### 1.5 Audio Design Overhaul (Lothric VCV Adaptation + Physical Foley)
- **Lothric VCV Patch Preservation**: Parsed `final patch.vcv` (Cardinal / VCV Rack 2.4.1, 36 modules, `THE UNFILED — 03 DISTORTION`) and faithfully adapted his exact frequencies (`32.7 + 65.4 Hz` dry sub-pressure, `262 / 291 / 387 Hz` drifting filtered sawtooths), Quantizer pitch set (`C, C#, D#, F#, G`), FM-index envelope motif, and stereo Plateau-inspired reverb into 4 phase-locked, seamless 20-second `.mp3` ambient stems (`bgm_routine`, `bgm_irregular`, `bgm_penance`, `bgm_grace`).
- **16 Offline-Rendered Physical Foley SFX**: Replaced raw oscillator beeps with layered filtered-noise/modal-resonator physical Foley (`scripts/render_tcd_audio.py`, total `public/audio/` footprint ~1.1 MB). Lazy-decoded on first user gesture inside `soundEngine.ts` with ±4% pitch / ±8% gain micro-variation and graceful fallback. See `docs/AUDIO_DESIGN_AND_CREDITS.md`.

### 1.6 Narrative De-AI-Slop Pass
- Applied all 10 concrete copy/bug fixes from `docs/NARRATIVE_AUDIT_ASTRA.md` (`src/data/cassettes.ts`, `chapter01Dossiers.ts`, `campaignScript.ts`), including fixing the inverted English handover tape instruction, resolving the 2580 birthday-age ambiguity, de-spoiling Manual Page 1 & Hall's patrol tape, and making Batch 3 warehouse copy sound human.

---

## 2. Automated Browser Verification Matrix

> **Important Methodological Note**: All verification below represents **internal autonomous agent QA** (Chromium `1280×720` & `980×920` via live Vite server at `http://127.0.0.1:4173/tcd-workstation/`). It validates visual integrity, interaction mechanics, and zero runtime errors, and **does not replace independent blind playtesting with human players**.

| Area | Tested Scenario | Viewport(s) | Result |
| :--- | :--- | :--- | :--- |
| **Startup & Prologue** | #302 alcove, time-clock punch-in, hidden `DEV` button, prologue skip → seated view | `1280×720` | PASS (0 console errors) |
| **Overhead 3D Desk** | 2× enlarged `ref101`/`d101`, +8% perimeter margin, zero ceiling/CRT black cutoff | `1280×720`, `980×920` | PASS (0 console errors) |
| **Containers & Manual** | File Rack 2-line titles + take sheet, Wafer Pack eat + empty slot + no stale banner, Bound Manual 3D page flip | `1280×720` | PASS (0 console errors) |
| **Pneumatic Capsule** | Dispenser eject → Carrier 2-slot load → S2 unredacted dispatch strip → Latch Cap → 1:1 coaxial dispatch → return slip | `1280×720` | PASS (0 console errors) |
| **Route A (Penance)** | Stage 3-A Rot lighting/mutations + `ORIG 80-404A` + Ending A `InkBand` self-erasure progression | `1280×720` | PASS (0 console errors) |
| **Route B (Grace)** | Stage 3-B Bloom lighting/mutations + Ending B Intro + Lesson 1 Pixel Theater + Reverse Reveal CG | `1280×720` | PASS (0 console errors) |
| **Build & Redlines** | `npx tsc --noEmit`, `npm run build`, Anti-Contamination grep across `src/` | CLI | PASS (0 errors, 0 hits) |

---

## 3. Open Narrative Decisions Escalated for Author Review

Preserved untouched for human creative decision (from `docs/NARRATIVE_AUDIT_ASTRA.md`):
1. **Who has authority to declare Arthur fictional?** (`campaignScript.ts:1423` "never stationed" vs. `1496` declaring him fabricated — whether to leave inferential space).
2. **What do the photos prove?** (Distinguishing "survived past 2580" vs. "lived happily afterward").
3. **Explicit cost of Stage 2–3 choices**: Now clarified mechanically via the Carrier dispatch status strip (`REDACTED` vs. `UNREDACTED`); confirm whether any extra in-world dialogue cue is desired.
4. **Bilingual audio evidence parity** (`cassettes.ts:101–102`): EN mentions breathing near the vent grille while ZH emphasizes inside a locked room.

## 2026-12-15 — Evidence, agency and the third lock

The instructor asked, “Does the player know that they have this choice?” S1 teaches redaction. To make the existing choice visible without predicting its consequences, S2 announces the manual revision once per shift or fresh DEV preset. The notice is dismissible. Underlined rules, carrier labels and delivery acknowledgements distinguish untouched records from marked ones. Review, classification, credits and route evaluation remain separate.

The three middle-drawer exhibits stay in place for rereading. Martin’s inspectable note points to the conflict in ARC-80-404. Apartment 304 and one missing person in the original inquiry yield 3041. Nov 14, 2580 remains the closure date. DEV unlock uses the normal stage transition. Replay of SHIFT-01 from S2 adds five optional cues after the original five. Neither inspection, listening nor the code awards points.

**Targeted checks** — Instrumented local Vite build in headless Chrome, using game handlers for state transitions and DOM checks for visible results. S1 manual, middle code 2847, normal and DEV S2 notices, revised English protocol, two inspections per exhibit, drawer reopening, old code rejection, 3041 into both routes without tape, original submission (+2 retention), Chinese delivery messages for both record states, English carrier labels and Chinese marked label were exercised. The marked sample was returned for review. Two physical mouse clicks opened the note in separate inspections. Playback reached all five S1 cues, ten S2 English cues and ten Chinese replay cues, then stopped. TypeScript and an in-memory production build passed.

**Remaining regression checks** — Complete successful marked submissions using only mouse input, verify all special classifications and both final endings, listen for sound defects and inspect layout at additional resolutions. The checks above do not establish full campaign coverage.

### 2026-12-15 · Follow-up on S2 disclosure

This supersedes the combined archive record above. ARC-80-404 now gives only the official zero. Form 80-201 supplies the apartment, and the clipping cites one missing clerk from the initial inquiry. Photo processing dates do not establish when the image was taken. S2 leaves the family’s fate open to preserve Martin’s interpretation in S3-A. Route logic is unchanged.

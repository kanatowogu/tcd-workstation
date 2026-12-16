# The Correction Department (TCD) v4.0 — Playthrough & Demo Guide

> **Estimated Complete Single Playthrough:** 12–15 minutes  
> **Classroom Quick-Jump:** Press **`F9`** (or use the Dev Debug toggle) to jump directly to `S1`, `S2`, `S3-A`, `S3-B`, `S4-A`, `S4-B`, or *Heaven Conqueror* STG with full state initialization.

---

## 1. Stage 1 — Cabinet 1 (Unlocked): The Ordinary Night Shift

1. **Read Arthur's Sticky Note** on the desk blotter and inspect the clean **Family Photos** (`park_2579`, `birthday_2580`, `seaside_2581`, `family_2582`).
2. **Cabinet 1 (Top Drawer)** is unlocked—open it for the Operating Manual, brass magnifier, and spare tag cards.
3. **Process the 3 Routine Dossiers** (redact only the conflicting line with the black chisel marker, clip the matching Correction Tag card, and drop into Pneumatic Line 3):
   - **`d101` (`FORM 83-101`):** Redact **Canned Rations (`240 tins`)** (Supply Bulletin says `180 tins`) → Tag: **`FIGURES`**.
   - **`d102` (`FORM 83-102`):** Redact **Boiler Exhaust Check (`Nov 12, 2583`)** (Facilities Bulletin moved it to `Nov 18`) → Tag: **`DATES`**.
     - *Hidden Route Choice #1 (`s1_d102_arthur`):* **Redact** Arthur's bottom margin note (`A+1`) OR **Retain** it (`B+1`). Both are approved cleanly.
   - **`d103` (`FORM 83-103`):** Check **Archive DB (`ARC-83-103`)** on the CRT (`H. Lindqvist` was reassigned; `M. Hale · 302-47 · Active` is clean). Redact **H. Lindqvist** → Tag: **`PERSONNEL`**.
4. *(Optional break)* Launch ***Heaven Conqueror*** on the CRT desktop (runs maximized inside the in-world CRT monitor; playing STG does not affect your route).
5. **Find Cabinet 2's Password (`2847`):**
   - Play the **`PERSONAL`** cassette tape: *"First two digits are how old she is this year (count from the 25-candle photo in 2580 to 2583 = **28**); last two are my clerk suffix (**47**)."*

---

## 2. Stage 2 — Cabinet 2 (`2847`): Memory Fractures & Route Steering

1. **Unlock Cabinet 2 (Middle Drawer)** with **`2847`**. Dismiss the one-time manual update. Reading the underlined Submission Protocol is optional.
2. **Mint Tin Arrives:** A seafoam metal **Mint Tin** rolls out onto the desk. Taking mints temporarily calms/shifts perceptual distortion and mutates the tin's packaging & 3D look over uses (`0 → 1 → 2 → 3+`), **without affecting your A/B route**.
3. **Inspect Cabinet 2 Evidence:** All three items remain available after closing inspection or reopening the drawer. Repeated readings award nothing.
   - `RET-80-404` (Building 4 alert stamped by `302-47`).
   - `CLIP-80-11` (Nov 15, 2580 news clipping claiming `M. Hale` vanished in Building 4's sub-tank according to the initial inquiry — the margin questions why his name remains on the roster).
   - `LAB-2582` (June 18, 2582 photo lab note: original negative had only Nora and Clara; male figure composited in).
   - Optional from S2 onward: replay SHIFT-01 through the original handover for a private postscript.
   - Take the dossiers from the rack. Load the record and required classification card. Check “Submit Original Record” or “Submit Redacted Record” before sending. “Original record received.” or “Redacted record received.” confirms delivery. Check the review result separately.
4. **Make Your S2 Route Choices** *(hidden backend counter; zero HUD)*:
   - **To Lock Route A (Pathology / Guilt → `S3-A` → `S4-A`):**
     - **Redact & Submit** `d201` (Apt. 304 closure, tag `EVENTS`) and `d202` (2580 continuity contradiction, tag `PERSONNEL`).
     - On CRT: Choose **Option A** in **Archive DB** (*File as clerical oversight*), **Intranet Notice 83-11B** (*Sign self-audit*), and **PicturesApp** (*Apply digital mask*).
   - **To Lock Route B (Cosmic Belonging → `S3-B` → `S4-B`):**
     - **Retain & Submit Unredacted** `d201` (tag `EVENTS`) and `d202` (tag `PERSONNEL`). The chute returns a non-blocking `RETENTION LOGGED` override slip and advances normally.
     - On CRT: Choose **Option B** in **Archive DB** (*Trace subsurface footnote*), **Intranet Notice 83-11B** (*Decline & ask why walls are warm*), and **PicturesApp** (*Keep raw 2582 negative open*).

---

## 3. Stage 3 — Cabinet 3 (`3041`): Divergent Reality & Stage 4 Dual Monster Endings

Read Martin’s note beside the bottom lock. Compare the official zero in `ARC-80-404` with the initial inquiry quoted in `CLIP-80-11`. Find the apartment in `FORM 80-201`. Use his apartment **304** and the original **1** missing (Martin), despite the official zero. Enter **`3041`**. Unlocking adds no points. Your route locks here:

### Path A — `S3-A` → Ending `S4-A`: *The Sentence of Ink* (`墨刑`)
- **Atmosphere:** Dark sickly lighting, red capillary threads, buzzing flies, crawling bugs/maggots, wet pulsing organic tissue, rusted `B2·██` Mint Tin, crimson penance *Heaven Conqueror*.
- **Dossiers:** Process `d301_a` (`ORIG 80-404A`, tag `EVENTS`) and `d302_a` (`PENITENT 83-302A`, tag `PERSONNEL`) — both accept redaction or unredacted confession without soft-locking.
- **Finale (`S4-A`):** Crimson STG collapse → dark, fly-ridden Reverse Workstation reveal where the monstrous, marker-fused `302-47` presses its black pen down into the blotter as a self-imposed sentence.

### Path B — `S3-B` → Ending `S4-B`: *The Blooming Desk* (`绽放工位`)
- **Atmosphere (*Saya no Uta* Inversion):** Warm golden-rose glow, blooming fleshy-petal coffee mug, living cursor-tracking desk lamp, iridescent veined butterflies, pearlescent `SWEET BREEZE · STAY` Mint Tin, pastel-iridescent *Primer* garden *Heaven Conqueror*.
- **Dossiers:** Process `d301_b` (`SURVEY 80-404B`, tag `EVENTS`) and `d302_b` (`COVENANT 83-302B`, tag `PERSONNEL`) — redaction ink blooms into petals instead of erasing, and retention proceeds smoothly.
- **Finale (`S4-B`):** *Primer* garden STG collapse → warm, blooming, butterfly-lit Reverse Workstation reveal of the **exact same nonhuman `302-47`**, horrifying to human eyes yet serene, fragrant, and finally *home*.

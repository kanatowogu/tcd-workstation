# 《更正部 / The Correction Department (TCD)》Playthrough & Class Demo Guide (v3.0)

- **Presentation Date**: December 9, 2026 (MAD4033 — Instructor: Hannah)
- **Presentation Language**: **English (`en`)** primary (100% pure single-language isolation; `zh` independent literary version also supported)
- **Full Runtime**: ~12–15 minutes | **Class Pitch Fast-Forward**: ~5 minutes (`F9` / `DEV` or `Alt+1..4`)

---

## Playtest URLs

- [Normal playtest](https://kanatowogu.github.io/tcd-workstation/) opens the clean player view without the Dev Menu.
- [Developer / QA debug mode](https://kanatowogu.github.io/tcd-workstation/?dev=1) enables the top-right **DEV** button, **`F9`**, and **`Alt+1..4`**. [Demo mode](https://kanatowogu.github.io/tcd-workstation/?demo=1) enables the same controls.

## Core Controls

- **Left-Click**: Inspect 3D desk props, open drawers, zoom into CRT monitor, zoom into Overhead Desk (`desk_docs`), or zoom into Tape Deck (`tape_deck`).
- **Right-click / `Esc`** holsters the marker first while at the overhead desk. Press either again to step back to the seated view. If the Dev Menu is open, `Esc` closes it first.
- **Overhead desk**. Drag ledgers, reference sheets, Arthur's note, and the family photo to rearrange them. They stay where you drop them. Click a labeled folder tab to bring its sheet to the top.
  - Press **`M`** or click the parked chisel-tip marker to equip it. Hold **`Alt`** for a temporary marker. Click for a dab or drag to redact. **`Ctrl+Z`** undoes the last stroke.
  - Click the **Tag Card Holder** to dispense a larger Correction Tag card. Hover a checkbox to highlight it, click to toggle it, then drag the card onto a pending ledger. A green header shows that the card will clip on release. Drag the ledger into the **Pneumatic Chute** to submit.
- **Brass padlock**. Click the lock or the middle drawer front at any point in Stage 1. Click a dial to advance one digit, drag horizontally to spin it, or scroll either way over it. The correct combination opens the drawer even if the Stage 1 ledgers are still pending.
- **Visual Developer Menu (developer / QA mode)**. Press **`F9`** or click **DEV** beside the gear from any screen. Use it to jump to Stages 1–4, Ending A, or Ending B's intro, three lessons, Gold Star, Tear, and Reverse Reveal. You can also unlock either drawer, grant the magnifier or Personal Tape, add 10 credits, focus a camera, or reset to Stage 1. **`Alt+1..4`** also jumps directly between stages.

---

## Full Walkthrough: Stage 1 → Stage 4 (Both Endings)

### Stage 1 — Routine Night Shift (99% Grounded Normalcy)
1. **Intro (1.5s)**: Black-screen sit-down audio sequence (steel latch, rubber soles, pneumatic chair, lamp click) → desk lamp illuminates the blotter.
2. **Read Arthur's Sticky Note** on the desk: confirms three forms are due tonight and two sleeves of `"Little Reed"` Biscuits are by the corner.
3. **Clear the 3 Stage 1 Ledgers** (zoom into Overhead Desk):
   - **`FORM 83-101` (Ration Form)**: Cross-check with **Supply Bulletin No. 418** (`180 tins`, not `240 tins`). Redact line 2, clip **`Figures`**, drop into Pneumatic Chute → **Approved (+2 Credits)**.
   - **`FORM 83-102` (Shift Form)**: Cross-check with **Facilities Bulletin 19** (`Nov 18`, not `Nov 12`). Redact line 1; Arthur's margin note at the bottom (*radiator clanking / lukewarm coffee*) can be **kept OR redacted** (discretionary). Clip **`Dates`**, dispatch → **Approved (+2 Credits)**.
   - **`FORM 83-103` (Roster Form)**: Zoom into the **CRT Monitor** → open **Archive DB** → read `ARC-83-103` (`H. Lindqvist` reassigned; `A. Vance` active). Redact line 1, clip **`Personnel`**, dispatch → **Approved (+2 Credits)**.
   - *(Demo Tip)*: Submitting an unredacted form shows the handwritten Tier 1 slip: **`Do your job, 302-47.`**
4. **Optional CRT Beat — `Heaven Conqueror`**:
   - Launch `Heaven Conqueror` on the CRT desktop; after a brief run it triggers a clean **BSOD → Reboot → silent icon removal**.
   - Optionally spend credits in **Commissary** for `"Sea Breeze"` Mints or `"Cat Brand"` Coffee.
5. **Deduce the Brass Padlock Code (`2847`)**:
   - Open **Drawer #1** → pick up the **Magnifying Glass** and **Personal Memo Tape** (`PERSONAL`).
   - Zoom into the **Tape Deck** → play `PERSONAL` (recorded in late 2580):
     - First 2 digits: Wife Nora's age in **2583**. Check **Pictures** on CRT (`birthday_2580.png` shows `"25"` on the cake in `2580`) → `25 + 3 = 28`.
     - Last 2 digits: Final two digits of Clerk ID `302-47` penciled on the living-room photo margin → `47`.
   - Click the **Brass Padlock on Drawer #2** → dial **`2 - 8 - 4 - 7`** → Drawer #2 unlocks.

---

### Stage 2 — Anomaly Seepage & The Guilt Shield
1. **Inspect Drawer #2 Evidence** (`RET-80-404`, `RX-83-302`, `LAB-2582`):
   - `RET-80-404`: Reveals Desk `302-47` redacted a Nov 2580 West Sector Building 4 water/fever alert for his own apartment (`Apt. 304`).
   - `RX-83-302`: Reveals `"Sea Breeze"` Mints (`Quiet-Tab 47`) and `"Cat Brand"` Coffee are repackaged heavy sedatives.
   - `LAB-2582`: Reveals the June 2582 living-room print is a genuine negative of Nora and Clara (~3.5yo) with Martin Hale's pre-2580 portrait spliced into Frame 4.
2. **Process Stage 2 Ledgers** (`d201` `FORM 80-201` vs. Bulletin 419 → **`Events`**; `d202` `FORM 83-202` vs. Personnel Supp. 04 → **`Personnel`**).
3. **Cross-Media Bleed**: Black ink spreads on the desk in sync with CRT blocks; `ARC-83-104` masks `Martin Hale` into black bars; magnifier inspection causes Nora and Clara's faces to drift out of focus.

---

### Stage 3 — Confrontation & Non-Blocking Physical Fork
1. **Process `ORIG 80-404` (`d301`)**: Redact line 2 (`Action (23:18)`), clip **`Events`**, dispatch → establishes **Layer 2** (the human guilt shield: *"I got them killed for two credits"*).
2. **Listen to the three-line breakdown**, then open **`SEALED 83-302` (`d302`)** when its tab appears.
   - Exposes that Sector B has held a single occupant (`302-47`) since Nov 14, 2580 (`ceased human residency 2580-11-13`), Arthur has no Sub-Level B assignment, and Nora & Clara survived upstairs.
   - **Your physical action with the black marker decides the ending (zero soft-locks):**
     - **Path A → Ending A (`The Perfect Record`)**: Redact line 3 (`Inspection & Disposition`), clip **`Personnel`**, and **drop `d302` into the Pneumatic Chute**.
     - **Path B → Ending B (`The Last Witness`)**: Send `d302` into the pneumatic tube **unredacted** (undo any ink first if needed).

---

### Stage 4 — Dual Endings

#### Ending A: *The Perfect Record*
- Pneumatic chute returns a soothing `CONSISTENT` slip + fresh `"Sea Breeze"` Mints.
- The hum recedes, desk lamp warms, Arthur's 3rd-floor transfer patch seals the contradiction, Nora & Clara's hallway voices return—and the flip-clock quietly resets to `23:00` for Shift #1,096.

#### Ending B: *The Last Witness*
1. **Act B-1 — *The Good Clerk's First Primer (Sunny Edition)***:
   - `Heaven Conqueror` hijacks the CRT as a calm, overly gentle 16-bit children's primer hosted by the Imp (wearing a taped paper halo), Pixel-Arthur, Pixel-Nora, Pixel-Clara, and Cutout-Father.
   - **Interaction**: Refusal choices elastically dodge your pointer and overwrite into compliant primer lines; persist across all 3 lessons to tear the overlay.
2. **Act B-2 — `SHIFT COMPLETE · GOLD STAR` Tear**:
   - The award card shears apart into stark newsprint logs (`Apt. 304: NO CASUALTIES · RELOCATED`, `Arthur Vance: NO SUB-LEVEL B RECORD`, `SHIFT-01: ARCHIVAL SPLICE`).
3. **Act B-3 — Reverse Workstation Perspective Reveal**:
   - CRT restarts into an 8fps monochrome dithered reverse view across Desk #302 (`tcd_reveal_reverse_302.png`, pure in-game render), revealing 302-47's true form (blackened hand fused to the marker, featureless pale head with two horizontal black redaction bars) as dried black lacquer curls off the desk's `family_2582` print to expose the spliced human smile → Ending B credits.

---

## 5-Minute Live Class Demo Fast-Forward (`F9` / `DEV`, `Alt+1..4`)
1. **`Alt + 1` (1.5 min)**: Show 3D workstation, Arthur's note, 1 ledger redaction (`d101` + `Figures` + pneumatic chute), and `Heaven Conqueror` BSOD.
2. **`Alt + 2` (1 min)**: Open Drawer #2 to inspect `RET-80-404`, `RX-83-302`, `LAB-2582`, and the family photo.
3. **`Alt + 3` (1 min)**: Show `d302` physical fork — demonstrate redacting vs. sending unredacted.
4. **Dev Menu (1.5 min)**. Jump to a Branch B lesson, **Gold Star** or **Tear**, and **Reverse Reveal**. Use **Ending A** to show *The Perfect Record*.

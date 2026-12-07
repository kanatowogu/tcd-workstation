# TCD Offline Assets Directory

All production art and typography in `public/assets/` are stored offline and loaded via `${import.meta.env.BASE_URL}assets/...` with zero external CDN dependencies.

## Offline Fonts (`fonts/`)
- `fonts/zpix.woff2` — Open-source Zpix pixel font (offline-ready; loaded via a relative `@font-face`).

## Branch B — Interactive Pixel Theater & Reverse-Angle Reveal (`branch_b/`)
Full art-direction, animation architecture, and UI overhaul directives live in `docs/art/BRANCH_B_THEATER_SPEC.md`. Machine-readable sprite bounds, anchor pivots, and reveal bar coordinates live in `branch_b/sprite_manifest.json`.

All prior Nano Banana / legacy assets in `branch_b/` have been purged. Original 16-bit Pixel Theater & 1-bit/2-bit Reverse-Angle Reveal assets are produced by Codex (GPT Image 2.6 + `scripts/pixel-actor.py`) under NEON's art direction:
- `branch_b/tcd_primer_classroom.png` — `480×270` 16-bit storybook office-classroom backdrop
- `branch_b/tcd_primer_livingroom.png` — `480×270` 16-bit wood-paneled living room with `"25"` birthday cake
- `branch_b/tcd_primer_award_stage.png` — `480×270` 16-bit ceremonial storybook award stage
- `branch_b/tcd_actor_imp.png` — `64×64`/cell expression sheet for Primer Imp Host
- `branch_b/tcd_actor_arthur.png` — `64×80`/cell expression sheet for Sunny Arthur
- `branch_b/tcd_actor_father.png` — `64×80`/cell expression sheet for Cutout Father / Buddy-302
- `branch_b/tcd_actor_nora.png` — `64×80`/cell expression sheet for Pixel-Nora
- `branch_b/tcd_actor_clara.png` — `48×64`/cell expression sheet for Pixel-Clara
- `branch_b/tcd_actor_cherub.png` — `64×64`/cell expression sheet for Marker-Cherub
- `branch_b/tcd_reveal_reverse_302.png` — `640×360` stark monochrome reverse-angle workstation reveal plate
- `branch_b/sprite_manifest.json` — Runtime scene, actor, and reveal coordinate manifest

## Legacy Evidence Fallbacks
If legacy evidence images (`Photo_Initial.png`, `CCTV_SectorB.png`, `Photo_Truth.png`) are absent, `<EvidenceArtwork />` falls back automatically without blocking builds.

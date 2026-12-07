# TCD v4.0 — Horror Art Direction & Polish Master Spec
> Art Director: Neon | Implementation: Codex (`codex.exe`) | Date: 2026-12-08

## 1. Visual Reference Synthesis (Research → TCD Low-Cost Implementation)
| Reference | Core Principle Extracted | TCD PS1/Three.js Translation |
|---|---|---|
| **Scorn** | Biomechanical fusion: bones/ribbed tendons *are* the architecture; calcified matte ochre/ivory vs wet orifices | Desk walnut, cabinet steel & CRT plastic mutate directly via blended organic `CanvasTexture` + roughness/emissive maps + ribbed `TubeGeometry` sinew cables bridging furniture seams |
| **Silent Hill 2 / 3 / 4** | Wet meat-and-rust Otherworld: wallpaper/paint peels back to pulsing fascia & grid-breaking veins; subtle animated surface peristalsis | Animated emissive/roughness pulse on mutated cabinet/desk/CRT seams; wet low-roughness (`0.14`) crevices vs dry scarred matte (`0.88`) wood/steel; zero pasted clay blobs |
| **Resident Evil 7 / Dead Space** | Asymmetric biological diversity: thin tendrils, alveolar pores, wet membranes, varied crawling pests | 6 distinct procedural S3-A organic forms (spreading fascia, branching tendon cables, porous calcified seam mass, translucent drawer web, CRT-chin ridge, weeping nodules) + 3 insect species with fleeing AI |
| **Saya no Uta** | Uncanny "Disgustingly Beautiful" inversion: impossible to tell where lush flora ends and warm living anatomy begins | S3-B furniture shifts to pearlescent ivory-blush living bark/cartilage; branching root-veins grip CRT/cabinet/lamp; 5 distinct floral-organ species (ribbed petal-membranes, pulsing stamens, pearl buds, translucent veined butterflies) |
| **Pony Island / DDLC / IMSCARED** | Software itself is an overly cheerful, hostile/possessive entity | Restore/upgrade cheerful pastel-Win95 "Friendly Helper" CRT OS mode in S3-B + hostile OS quirks in S2+ (fleeing desktop icons, haunted Recycle Bin, tampered Calculator/Paint, fake "Consistency Restored" popups) |
| **World of Horror / P.T. / Anatomy** | Peripheral eyes/shadows that vanish when looked at; change-blindness; clean 4-layer screen anomaly separation | Peripheral eyes/silhouettes vanish on mouse approach; change-blindness micro-shifts on focus exit; strict separation of CRT Glass (consistent tally marks) vs Phosphor vs OS vs Perception |

## 2. Batch Execution Plan
- **Batch 1 (3D Organification, Macro Insects & Zero Clipping)**:
  - Mutate actual desk, cabinet & CRT materials (`DeskScene.tsx`, `InteractableProp.tsx`, `canvasTextures.ts`) across S1 → S2 → S3-A (Scorn/Silent Hill rot) / S3-B (Saya/Scorn ivory-floral fusion).
  - Completely rebuild `OrganicMutations3D.tsx`: eliminate copy-pasted crimson blobs & stamped flowers; build 6 distinct S3-A anatomical/biomechanical forms, 5 distinct S3-B transitional floral-organ forms + root-tendon networks, macro-textured multi-part PS1 insects (chitin UV, articulated legs/antennae/wings, crawl/pause/turn/cursor-flee), and strict surface-hugging / collision-free paths + drawer-motion sync + inspection-mode mutation parity.
- **Batch 2 (CRT 4-Layer Anomaly, Pony Island OS Horror & Perceptual Alienation)**:
  - Fix CRT glass layer (consistent Western 5-bar etched tally scratches, zero mixed `正` strokes, plus glass condensation/smudge in S2/S3-A vs warm dew halo in S3-B).
  - Restore & elevate cheerful Poly/Win95-primer "Friendly OS" theme for S3-B + *Pony Island* interactive OS sabotage in S2+ (fleeing icons, Recycle Bin refilling, Calculator tampering, Paint autonomous redaction/eye, fake System Recovery / clingy helper popups).
  - Add `PerceptualAlienationLayer.tsx` (peripheral eyes/shadows vanishing on cursor approach, subtle capillary vignette eased by Mint Tin, change-blindness micro-shifts) + `horrorEventEngine.ts` (non-stage-only action triggers across drawers, locks, prop inspection, doc submission, idle gaze, cassettes, STG, CRT windows) + DevMenu test triggers.
- **Batch 3 (Strict Visual Inspection, Rework & Final Deploy)**:
  - Capture real Chrome WebGL screenshots of S1, S2, S3-A, S3-B, CRT OS Horror, Padlock, Inspection, and Perceptual events; inspect every frame as Art Director; send Codex back for ruthless rework on any amateur geometry, clipping, or weak horror impact; final build & push to `origin/main`.

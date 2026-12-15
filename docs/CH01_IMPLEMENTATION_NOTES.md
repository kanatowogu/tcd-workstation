# TCD — Chapter 01 Vertical Slice & V2 Refactor Implementation Notes

> 2026-12-15 · This V2 snapshot ends at the middle lock. The current build continues after 2847 with a dismissible manual update and repeatable evidence. See PLAYTHROUGH_GUIDE.md for later stages.

## 1. Delivered Scope

Complete playable **Chapter 01 Vertical Slice** for *The Correction Department (TCD)* (`s:/CFH/TCD`), spanning from the seated PS1-style 3D workstation through Overhead Desk archival correction, CRT OS investigation, Commissary redemption, `《天堂征服者》` / `Heaven Conqueror` Stage 1 bullet-hell STG anomaly, Drawer I magnifier & cassette inspection, and ending when the Brass Padlock (`2847`) unlocks and opens Drawer II.

### Key Implemented Systems
- **Overhead Desk Workspace (`src/components/OverheadDeskView.tsx`, `src/data/chapter01Dossiers.ts`)**:
  - Strict `0deg` orthogonal layout scaled down (~65–70%) so reference sheets and deliverable dossiers sit side-by-side cleanly on the dark desk mat.
  - Clear visual separation between **Type A Reference/Bulletin Sheets** (1980s newsprint/mimeograph gazette layout, non-redactable/non-deliverable) and **Type B Deliverable Dossiers** (`280×372` official cream/manila filing ledger forms with left filing margin, punch holes, red stamp box, structured table grid, redactable & chute-submittable).
  - Tactile physical props replacing flat UI controls: recessed dark-steel/brass **Pneumatic Chute** (drag-to-submit only, 4-tier return/approval evaluation), wood/metal **Tag Card Tray** spawning physical `CorrectionTagCard` cards (`数值 / 时间 / 人事 / 事件 / 图像 / 其他`), retro foil **Little Reed Biscuits** packet (crimped edges, torn corner, no `6/10` printed on wrapper), vintage high-contrast monochrome **Family Photograph** (`src/components/PhysicalFamilyPhoto.tsx` with glossy black paint over protagonist's face, reactive blur on woman/child faces, discreet `302-47` micro-print), and natural Arthur sticky note with all AI spoilers/hand-holding purged.
  - Dedicated 1:1 HTML5 `<canvas>` (`DossierInkCanvas`) per Deliverable Dossier with dual chisel-tip marker activation (click slim shaded pen toggle OR hold `Alt + LMB`), blocking sheet drag while active, plus `Ctrl+Z` stroke undo.
  - Removed Overhead Desk bottom narration bar, bottom-right control legend, `重置墨迹`, and text submit buttons.
- **Authentic CRT & Retro OS (`src/components/os/TcdOsDesktop.tsx`, `src/components/os/PixelIcons.tsx`, `src/components/os/tcdOs.css`)**:
  - Period CRT rendering with subtle barrel curvature vignette, curved glass glare arc, fine scanlines, and faint RGB phosphor aperture grille.
  - Strict single-language isolation (`zh` default, `en` toggle) across desktop icons, taskbar, windows, BSOD, and reboot screens.
  - 7 core desktop apps with crisp hand-crafted pixel-art SVG icons: `档案检索` (`ArchiveDbApp`), `个人相册` (`PicturesApp`), `后勤配给` (`CommissaryApp`), `天堂征服者` (`PonyStgApp`), `回收站`, `计算器`, `画图` (`PaintApp`).
  - Removed `CR:` and `ESC` from the OS taskbar; replaced `#302` operator badge with digital black-block corruption (`████`).
- **Stage 1 Bullet-Hell STG (`src/components/os/apps/PonyStgApp.tsx`)**:
  - Full 2+ minute Touhou-style vertical STG (`《天堂征服者》` / `Heaven Conqueror`) with sunlit sky, scrolling clouds, golden floating pillars, animated winged imp sprite, Focus/Slow Mode (`Shift`) with glowing hitbox dot & tightened shot spread, Bomb (`X`), Graze sparks, Power/Score drops, 4-phase choreography (cherubs -> halo rings -> Midboss w/ circular HP ring -> Stage 1 Archangel Boss w/ top HP bar), triggering pure-language BSOD -> reboot -> silent icon removal upon breaking Boss Phase 1 or surviving 24s into the boss fight.
- **3D Workstation, Pocket Bar, Drawer I & Drawer II Ending (`src/components/DeskScene.tsx`, `src/components/PocketBar.tsx`, `src/components/OpticalMagnifier.tsx`, `src/components/EmployeeManualDrawer.tsx`, `src/components/InteractableProp.tsx`, `src/components/ChapterCompleteOverlay.tsx`)**:
  - Clickable Dark Matte Desk Pad, 3D desk props, auto-hiding top Pocket Bar with drag-to-world (`WorldDropBridge`), live 2.0x Optical Magnifier, 3-page slide-out Employee Manual, Drawer I containing `prop_magnifier` and `prop_cassette` (4-beat tape playback), and Brass Padlock (`2847`) with 0.58s shackle-open drop animation unlocking Drawer II and presenting the Chapter 01 completion screen.

## 2. Verification Summary

- **Production Build**: `npm run build` (`tsc && vite build`) — **PASSED** (0 TypeScript errors, 92 modules transformed).
- **Headless Chrome E2E Runtime Verification** (`1280×720`, WebGL via SwiftShader, `CONSOLE_ERRORS: []`):
  - Verified UI purge in Overhead Desk (`subtitleHidden: true`, `noResetInkBtn: true`, `noSubmitBtn: true`).
  - Verified dual-mode marker drawing & `Ctrl+Z` undo (`1 -> 0`, `Alt+LMB` stroke count `1`).
  - Verified hitbox alignment on `d101` Row 2 (`军用罐头 240 听`) — chisel stroke sits centered on Row 2 and dragging the tagged dossier into the recessed pneumatic chute approves it (`D101_APPROVED_BY_REAL_ROW2: true`) and awards `2` Commissary credits.
  - Visually inspected Overhead Desk layout, Type A gazette vs Type B filing forms, foil biscuits, monochrome family photo, recessed chute, tag tray, CRT curvature/phosphor grille, 7 pixel-art icons, pure Chinese OS, `《天堂征服者》` STG gameplay, and Chapter 01 completion flow.

## 3. Known Limitations & Notes

- **Dev Server Port on Windows**: Bind Vite explicitly to `127.0.0.1:4173` (`npx vite --host 127.0.0.1 --port 4173`) to avoid Windows `EACCES` on `::1:5173`.
- **Software WebGL (SwiftShader)**: Headless Chrome verification runs under SwiftShader software rendering; `PonyStgApp` uses wall-clock elapsed time (`(now - startTime) / 1000`) so stage choreography progresses accurately regardless of frame rate.
- **Bundle Size**: Production JS bundle (`dist/assets/index-*.js`) is ~1.30 MB (Three.js + React Three Fiber + CRT OS); future chapters can split OS apps via `React.lazy` if needed.

import type { HorrorEvent } from '../utils/horrorEventEngine';
import { useEffect, useRef } from 'react';
import type { ActStage, FocusTarget, OsAppId } from '../types';
import type { EndingAJumpTarget, EndingBJumpTarget } from './CampaignEnding';
import './devMenu.css';

export type DevPresetId = 'S1' | 'S2' | 'S3-A' | 'S3-B' | 'S4-A' | 'S4-B';
export type DevSetpieceId =
  | 'stg'
  | 'rulepatch'
  | 'lore_mydocs'
  | 'fable_morning'
  | 'fable_meter_reader'
  | 'fable_arthur_handover'
  | 'fable_going_home';

const stagePresets: { id: DevPresetId; label: string }[] = [
  { id: 'S1', label: 'S1 (Cab 1)' },
  { id: 'S2', label: 'S2 (Cab 2)' },
  { id: 'S3-A', label: 'S3-A (Rot)' },
  { id: 'S3-B', label: 'S3-B (Bloom)' },
  { id: 'S4-A', label: 'S4-A (End A)' },
  { id: 'S4-B', label: 'S4-B (End B)' },
];

const branchAScenes: { id: string; label: string; target: Omit<EndingAJumpTarget, 'nonce'> }[] = [
  { id: 'a-erasure', label: 'A: 1 Erasure', target: { phase: 'phase1_erasure', sceneIndex: 0 } },
  { id: 'a-crimson', label: 'A: 2 Crimson CG', target: { phase: 'phase2_crimson', sceneIndex: 0 } },
  { id: 'a-loop', label: 'A: 3 3D Loop 23:00', target: { phase: 'phase3_loop', sceneIndex: 0 } },
];

const branchBScenes: { id: string; label: string; target: Omit<EndingBJumpTarget, 'nonce'> }[] = [
  { id: 'b-primer', label: 'B: 1-2 Playable RPG', target: { phase: 'act1_primer', sceneIndex: 0 } },
  { id: 'b-curdle', label: 'B: 2 Playable RPG (Curdle)', target: { phase: 'act2_curdle', sceneIndex: 0 } },
  { id: 'b-dread', label: 'B: 3 1-Bit Dread', target: { phase: 'act3_dread', sceneIndex: 0 } },
  { id: 'b-reveal', label: 'B: 4 Reverse CG', target: { phase: 'act4_reveal', sceneIndex: 0 } },
];

const setpieceButtons: { id: DevSetpieceId; label: string }[] = [
  { id: 'fable_morning', label: 'Fable 1: Morning' },
  { id: 'fable_meter_reader', label: 'Fable 2: Meter' },
  { id: 'fable_arthur_handover', label: 'Fable 3: Arthur' },
  { id: 'fable_going_home', label: 'Fable 4: Home' },
  { id: 'rulepatch', label: 'RULE_PATCH.EXE' },
  { id: 'lore_mydocs', label: 'Optional Lore' },
  { id: 'stg', label: 'Launch STG (CRT)' },
];

const cameraTargets = [
  ['Seated', 'none'],
  ['Desk', 'desk_docs'],
  ['CRT', 'monitor'],
  ['Tape Deck', 'tape_deck'],
  ['Cab 2 Lock', 'lock_drawer_1'],
  ['Cab 3 Lock', 'lock_drawer_2'],
] as const;

interface DevMenuProps {
  open: boolean;
  stage: ActStage;
  routeTag?: string;
  focusTarget: FocusTarget;
  credits: number;
  reducedMotion: boolean;
  onToggle: () => void;
  onClose: () => void;
  onJumpPreset: (preset: DevPresetId) => void;
  onLaunchSetpiece: (setpiece: DevSetpieceId) => void;
  onOpenStartupDiorama: () => void;
  onTestGlassEngulfment: () => void;
  onReplayPrologue: () => void;
  onToggleReducedMotion: () => void;
  onHorrorEvent: (event: HorrorEvent) => void;
  onOpenHorrorApp: (app: OsAppId) => void;
  onEndingA: (target: Omit<EndingAJumpTarget, 'nonce'>) => void;
  onEndingB: (target: Omit<EndingBJumpTarget, 'nonce'>) => void;
  onUnlock: (drawer: 1 | 2) => void;
  onGrantMagnifier: () => void;
  onGrantTape: () => void;
  onGrantCredits: () => void;
  onFocus: (target: FocusTarget) => void;
  onReset: () => void;
}

export function DevMenu({
  open,
  stage,
  routeTag = 'NEUTRAL',
  focusTarget,
  credits,
  reducedMotion,
  onToggle,
  onClose,
  onJumpPreset,
  onLaunchSetpiece,
  onOpenStartupDiorama,
  onTestGlassEngulfment,
  onReplayPrologue,
  onToggleReducedMotion,
  onHorrorEvent,
  onOpenHorrorApp,
  onEndingA,
  onEndingB,
  onUnlock,
  onGrantMagnifier,
  onGrantTape,
  onGrantCredits,
  onFocus,
  onReset,
}: DevMenuProps) {
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) closeRef.current?.focus();
    else if (wasOpen.current) toggleRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  return (
    <div className="dev-menu-root">
      <button
        ref={toggleRef}
        className="dev-menu-toggle"
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls="dev-menu-panel"
        aria-keyshortcuts="F9"
        title="Developer Debug Panel (F9)"
      >
        DEV
      </button>
      {open && (
        <aside className="dev-menu-panel" id="dev-menu-panel" aria-labelledby="dev-menu-title">
          <header>
            <h2 id="dev-menu-title">TCD v9.0 DEBUG <kbd>[F9]</kbd></h2>
            <button
              ref={closeRef}
              type="button"
              className="dev-menu-close"
              onClick={onClose}
              aria-label="Close developer menu"
            >
              ×
            </button>
          </header>
          <p className="dev-menu-status">
            S{stage} · {routeTag} · {focusTarget} · {credits} CR
          </p>
          <section>
            <h3>Stage &amp; Route Jumps</h3>
            <div className="dev-menu-grid">
              {stagePresets.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  data-testid={`dev-jump-${id.toLowerCase()}`}
                  onClick={() => onJumpPreset(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </section>
          <section>
            <h3>v9.0 Intro &amp; Effects</h3>
            <div className="dev-menu-grid">
              <button type="button" data-testid="dev-startup-diorama" onClick={onOpenStartupDiorama}>
                Startup Diorama
              </button>
              <button type="button" data-testid="dev-glass-engulfment" onClick={onTestGlassEngulfment}>
                Test Glass Engulfment
              </button>
              <button type="button" data-testid="dev-replay-prologue" onClick={onReplayPrologue}>
                Replay Prologue
              </button>
              <button type="button" data-testid="dev-reduced-motion" onClick={onToggleReducedMotion}>
                Reduced Motion: {reducedMotion ? 'ON' : 'OFF'}
              </button>
            </div>
          </section>
          <section>
            <h3>v6.0 Fables, Puzzle &amp; Lore</h3>
            <div className="dev-menu-grid">
              {setpieceButtons.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  data-testid={`dev-setpiece-${id}`}
                  onClick={() => onLaunchSetpiece(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </section>
          <section>
            <h3>Ending A (Sentence of Ink)</h3>
            <div className="dev-menu-grid">
              {branchAScenes.map(({ id, label, target }) => (
                <button
                  key={id}
                  type="button"
                  data-testid={`dev-${id}`}
                  onClick={() => onEndingA(target)}
                >
                  {label}
                </button>
              ))}
            </div>
          </section>
          <section>
            <h3>Ending B (Blooming Desk)</h3>
            <div className="dev-menu-grid">
              {branchBScenes.map(({ id, label, target }) => (
                <button
                  key={id}
                  type="button"
                  data-testid={`dev-${id}`}
                  onClick={() => onEndingB(target)}
                >
                  {label}
                </button>
              ))}
            </div>
          </section>
          <section>
            <h3>Horror QA</h3>
            <div className="dev-menu-grid">
              <button type="button" onClick={() => onHorrorEvent('eye')}>Trigger Eye</button>
              <button type="button" onClick={() => onHorrorEvent('knock')}>Trigger Knock</button>
              <button type="button" onClick={() => onHorrorEvent('hijack')}>Trigger OS Hijack</button>
              <button type="button" onClick={() => onOpenHorrorApp('recycle')}>Open Recycle</button>
              <button type="button" onClick={() => onOpenHorrorApp('calc')}>Open Calc</button>
              <button type="button" onClick={() => onOpenHorrorApp('paint')}>Open Paint</button>
            </div>
          </section>
          <section>
            <h3>Unlocks &amp; Grants</h3>
            <div className="dev-menu-grid">
              <button type="button" onClick={() => onUnlock(1)}>Unlock Cab 2</button>
              <button type="button" onClick={() => onUnlock(2)}>Unlock Cab 3</button>
              <button type="button" onClick={onGrantMagnifier}>Grant Magnifier</button>
              <button type="button" onClick={onGrantTape}>Grant Personal Tape</button>
              <button type="button" onClick={onGrantCredits}>+10 Credits</button>
            </div>
          </section>
          <section>
            <h3>Focus Camera</h3>
            <div className="dev-menu-grid">
              {cameraTargets.map(([label, target]) => (
                <button
                  key={target}
                  type="button"
                  aria-pressed={focusTarget === target}
                  onClick={() => onFocus(target)}
                >
                  {label}
                </button>
              ))}
            </div>
          </section>
          <section>
            <h3>Shift</h3>
            <button className="dev-menu-reset" type="button" onClick={onReset}>
              Reset Shift
            </button>
          </section>
        </aside>
      )}
    </div>
  );
}

import type { HorrorEvent } from '../utils/horrorEventEngine';
import { useEffect, useRef } from 'react';
import type { ActStage, FocusTarget, OsAppId } from '../types';
import type { EndingBJumpTarget } from './CampaignEnding';
import './devMenu.css';

export type DevPresetId = 'S1' | 'S2' | 'S3-A' | 'S3-B' | 'S4-A' | 'S4-B';

const stagePresets: { id: DevPresetId; label: string }[] = [
  { id: 'S1', label: 'S1 (Cab 1)' },
  { id: 'S2', label: 'S2 (Cab 2)' },
  { id: 'S3-A', label: 'S3-A (Rot)' },
  { id: 'S3-B', label: 'S3-B (Bloom)' },
  { id: 'S4-A', label: 'S4-A (End A)' },
  { id: 'S4-B', label: 'S4-B (End B)' },
];

const branchBScenes: { label: string; target: Omit<EndingBJumpTarget, 'nonce'> }[] = [
  { label: 'Ending B (Intro)', target: { phase: 'opening' } },
  { label: 'B: Lesson 1', target: { phase: 'rpg', sceneIndex: 0 } },
  { label: 'B: Lesson 2', target: { phase: 'rpg', sceneIndex: 1 } },
  { label: 'B: Lesson 3', target: { phase: 'rpg', sceneIndex: 2 } },
  { label: 'B: Gold Star', target: { phase: 'summary' } },
  { label: 'B: Tear', target: { phase: 'tear', sceneIndex: 0 } },
  { label: 'B: Reverse Reveal', target: { phase: 'reveal', sceneIndex: 0 } },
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
  onToggle: () => void;
  onClose: () => void;
  onJumpPreset: (preset: DevPresetId) => void;
  onLaunchStg: () => void;
  onHorrorEvent: (event: HorrorEvent) => void;
  onOpenHorrorApp: (app: OsAppId) => void;
  onEnding: (target: Omit<EndingBJumpTarget, 'nonce'> | null) => void;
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
  onToggle,
  onClose,
  onJumpPreset,
  onLaunchStg,
  onHorrorEvent,
  onOpenHorrorApp,
  onEnding,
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
            <h2 id="dev-menu-title">TCD v4.0 DEBUG <kbd>[F9]</kbd></h2>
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
            <h3>STG &amp; Key Events</h3>
            <div className="dev-menu-grid">
              <button type="button" data-testid="dev-launch-stg" onClick={onLaunchStg}>
                Launch STG (Full CRT)
              </button>
              <button type="button" onClick={() => onEnding(null)}>Ending A (Direct)</button>
              {branchBScenes.map(({ label, target }) => (
                <button key={label} type="button" onClick={() => onEnding(target)}>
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

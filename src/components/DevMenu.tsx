import { useEffect, useRef } from 'react';
import type { ActStage, FocusTarget } from '../types';
import type { EndingBJumpTarget } from './CampaignEnding';
import './devMenu.css';

const stages = [1, 2, 3, 4] as const;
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
  ['Seated', 'none'], ['Desk', 'desk_docs'], ['CRT', 'monitor'],
  ['Tape Deck', 'tape_deck'], ['Brass Lock', 'lock_drawer_1'],
] as const;

interface DevMenuProps {
  open: boolean;
  stage: ActStage;
  focusTarget: FocusTarget;
  credits: number;
  onToggle: () => void;
  onClose: () => void;
  onStage: (stage: ActStage) => void;
  onEnding: (target: Omit<EndingBJumpTarget, 'nonce'> | null) => void;
  onUnlock: (drawer: 1 | 2) => void;
  onGrantMagnifier: () => void;
  onGrantTape: () => void;
  onGrantCredits: () => void;
  onFocus: (target: FocusTarget) => void;
  onReset: () => void;
}

export function DevMenu({
  open, stage, focusTarget, credits, onToggle, onClose, onStage, onEnding,
  onUnlock, onGrantMagnifier, onGrantTape, onGrantCredits, onFocus, onReset,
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
      <button ref={toggleRef} className="dev-menu-toggle" type="button" onClick={onToggle}
        aria-expanded={open} aria-controls="dev-menu-panel" aria-keyshortcuts="F9" title="Developer menu (F9)">
        DEV
      </button>
      {open && (
        <aside className="dev-menu-panel" id="dev-menu-panel" aria-labelledby="dev-menu-title">
          <header>
            <h2 id="dev-menu-title">TCD DEV MENU <kbd>[F9]</kbd></h2>
            <button ref={closeRef} type="button" className="dev-menu-close" onClick={onClose} aria-label="Close developer menu">×</button>
          </header>
          <p className="dev-menu-status">STG {stage} · {focusTarget} · {credits} CR</p>
          <section>
            <h3>Stages</h3>
            <div className="dev-menu-grid dev-menu-stages">
              {stages.map((value) => (
                <button key={value} type="button" aria-pressed={value === stage} aria-keyshortcuts={`Alt+${value}`} onClick={() => onStage(value)}>Stage {value}</button>
              ))}
            </div>
          </section>
          <section>
            <h3>Endings &amp; Branch B Theater</h3>
            <div className="dev-menu-grid">
              <button type="button" onClick={() => onEnding(null)}>Ending A</button>
              {branchBScenes.map(({ label, target }) => (
                <button key={label} type="button" onClick={() => onEnding(target)}>{label}</button>
              ))}
            </div>
          </section>
          <section>
            <h3>Unlocks &amp; Grants</h3>
            <div className="dev-menu-grid">
              <button type="button" onClick={() => onUnlock(1)}>Unlock Drawer 1</button>
              <button type="button" onClick={() => onUnlock(2)}>Unlock Drawer 2</button>
              <button type="button" onClick={onGrantMagnifier}>Grant Magnifier</button>
              <button type="button" onClick={onGrantTape}>Grant Personal Tape</button>
              <button type="button" onClick={onGrantCredits}>+10 Credits</button>
            </div>
          </section>
          <section>
            <h3>Focus Camera</h3>
            <div className="dev-menu-grid">
              {cameraTargets.map(([label, target]) => (
                <button key={target} type="button" aria-pressed={focusTarget === target} onClick={() => onFocus(target)}>{label}</button>
              ))}
            </div>
          </section>
          <section>
            <h3>Shift</h3>
            <button className="dev-menu-reset" type="button" onClick={onReset}>Reset Shift</button>
          </section>
        </aside>
      )}
    </div>
  );
}

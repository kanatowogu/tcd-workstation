import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Language } from '../types';
import { soundEngine } from '../utils/soundEngine';
import './prologueSequence.css';

export interface PrologueSequenceProps {
  lang: Language;
  reducedMotion?: boolean;
  onComplete: () => void;
}

type PrologueBeat = 'lift_g' | 'lift_b1' | 'lift_b2' | 'corridor' | 'lamp_ready' | 'lamp_on';

export const PrologueSequence: React.FC<PrologueSequenceProps> = ({
  lang,
  reducedMotion = false,
  onComplete,
}) => {
  const [beat, setBeat] = useState<PrologueBeat>('lift_g');
  const [stepPulse, setStepPulse] = useState<number>(0);
  const doneRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onCompleteRef.current();
  }, []);

  useEffect(() => {
    doneRef.current = false;
    const scale = reducedMotion ? 0.5 : 1;
    const timers: number[] = [];

    const at = (ms: number, fn: () => void) => {
      timers.push(window.setTimeout(fn, Math.round(ms * scale)));
    };

    // Beat 1: Elevator descent G -> B1 -> B2
    at(350, () => soundEngine.playPrologueBeat('elevator_tick'));
    at(1500, () => {
      setBeat('lift_b1');
      soundEngine.playPrologueBeat('elevator_tick');
    });
    at(2850, () => {
      setBeat('lift_b2');
      soundEngine.playPrologueBeat('elevator_tick');
    });

    // Beat 2: Archival date/location card + steel door + two concrete footsteps
    at(4250, () => {
      setBeat('corridor');
      soundEngine.playPrologueBeat('steel_door');
    });
    at(5750, () => {
      setStepPulse(1);
      soundEngine.playPrologueBeat('footstep');
    });
    at(6750, () => {
      setStepPulse(2);
      soundEngine.playPrologueBeat('footstep');
    });

    // Beat 3: Hydraulic chair hiss -> brass pull-cord click -> warm lamp iris reveal
    at(8400, () => {
      setBeat('lamp_ready');
      soundEngine.playPrologueBeat('chair_hiss');
    });
    at(10000, () => {
      setBeat('lamp_on');
      soundEngine.playPrologueBeat('lamp_click');
    });
    at(11400, () => {
      finish();
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [reducedMotion, finish]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Escape' || e.code === 'Enter') {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finish]);

  const isZh = lang === 'zh';
  const floorLabel = beat === 'lift_g' ? 'G' : beat === 'lift_b1' ? 'B1' : 'B2';
  const isLift = beat === 'lift_g' || beat === 'lift_b1' || beat === 'lift_b2';

  return (
    <div
      className={`prologue-root ${beat === 'lamp_on' ? 'is-revealing' : ''} ${reducedMotion ? 'is-reduced-motion' : ''}`}
      data-testid="prologue-sequence"
      data-beat={beat}
      onClick={finish}
      role="presentation"
    >
      <div className="prologue-dither-layer" aria-hidden="true" />
      <div className="prologue-scanlines" aria-hidden="true" />

      <div className="prologue-stage">
        {isLift && (
          <div className="prologue-lift-panel">
            <div className="prologue-lift-frame">
              <span className="prologue-lift-arrow" aria-hidden="true">▼</span>
              <span className="prologue-lift-floor" data-testid="prologue-floor">
                {floorLabel}
              </span>
            </div>
            <p className="prologue-caption">
              {isZh ? '地下电梯 · 04 号井道' : 'SUB-LEVEL LIFT · SHAFT 04'}
            </p>
          </div>
        )}

        {beat === 'corridor' && (
          <div className={`prologue-corridor-panel step-${stepPulse}`}>
            <div className="prologue-doorway" aria-hidden="true">
              <div className="prologue-doorway-inner" />
            </div>
            <div className="prologue-date-card">
              <p className="prologue-date-main">
                {isZh ? '2583 年 11 月 13 日 · 22:57' : 'NOV 13, 2583 · 22:57'}
              </p>
              <p className="prologue-date-sub">
                {isZh ? '地下 B 区 · 302 号工位' : 'SUB-LEVEL SECTOR B · WORKSTATION #302'}
              </p>
            </div>
          </div>
        )}

        {(beat === 'lamp_ready' || beat === 'lamp_on') && (
          <div className="prologue-lamp-panel">
            <div className={`prologue-pull-cord ${beat === 'lamp_on' ? 'is-pulled' : ''}`} aria-hidden="true">
              <div className="prologue-cord-line" />
              <div className="prologue-cord-acorn" />
            </div>
            <div className={`prologue-iris-bloom ${beat === 'lamp_on' ? 'is-open' : ''}`} aria-hidden="true" />
          </div>
        )}
      </div>

      <button
        type="button"
        className="prologue-skip-btn"
        data-testid="prologue-skip-btn"
        onClick={(e) => {
          e.stopPropagation();
          finish();
        }}
      >
        {isZh ? '按空格或点击跳过' : 'SPACE / CLICK TO SKIP'}
      </button>
    </div>
  );
};

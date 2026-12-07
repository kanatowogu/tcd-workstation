import { useEffect, useState } from 'react';
import type { CampaignScriptBundle } from '../data/campaignScript';
import type { Language } from '../types';
import { soundEngine } from '../utils/soundEngine';
import { PixelTheatre } from '../games/PixelTheatre';
import { WorkstationReveal } from '../games/WorkstationReveal';
import './campaignEnding.css';

function Credits({ lines, lang, label, onReplay }: { lines: string[]; lang: Language; label: string; onReplay: () => void }) {
  return <section className="ending-credits" data-testid="ending-credits">
    {lines.map((line, index) => <p key={index}>{index === 0 && lang === 'zh' ? line.replace(/\s*\/[^》]*/, '') : line}</p>)}
    <button type="button" onClick={onReplay}>{label}</button>
  </section>;
}

export function EndingA({ script, lang, onReplay }: { script: CampaignScriptBundle['branchA']; lang: Language; onReplay: () => void }) {
  const [step, setStep] = useState(-1);
  const inSequence = step >= 0 && step < script.sequenceLines.length;
  const cue = script.sequenceLines[step];
  useEffect(() => {
    if (step > script.sequenceLines.length) {
      const timer = window.setTimeout(onReplay, 12000);
      return () => window.clearTimeout(timer);
    }
    if (cue?.cue === 'lamp_warm') soundEngine.playConsume('mint');
    if (cue?.cue === 'sunlight_illusion') soundEngine.playEndingMemory();
    const timer = window.setTimeout(() => setStep(step + 1), step < 0 ? 3800 : 3400);
    return () => window.clearTimeout(timer);
  }, [step, cue, script.sequenceLines.length, onReplay]);
  const sunlight = script.sequenceLines.findIndex((line) => line.cue === 'sunlight_illusion');
  return <div className={`campaign-ending ending-a ${sunlight >= 0 && step >= sunlight ? 'ending-a-sunlight' : ''}`} data-testid="ending-a">
    {step < 0 && <section className="ending-a-receipt">
      <h2>{script.pneumaticReturnSlip.header}</h2>
      {script.pneumaticReturnSlip.lines.map((line) => <p key={line}>{line}</p>)}
      <strong>{script.pneumaticReturnSlip.stamp}</strong>
    </section>}
    {inSequence && <section className="ending-dialogue" aria-live="polite">
      {cue.speaker && <strong>{cue.speaker}</strong>}
      <p>{cue.text}</p>
    </section>}
    {step === script.sequenceLines.length && <section className="ending-dialogue"><p>{script.nextShiftNotice}</p><p>{script.closingStatement}</p></section>}
    {step > script.sequenceLines.length && <Credits lines={script.credits} lang={lang} label={script.replayLabel} onReplay={onReplay} />}
  </div>;
}

type Phase = 'opening' | 'rpg' | 'summary' | 'tear' | 'black' | 'reveal' | 'credits';
type Choice = 'accept' | 'refuse';

export interface EndingBJumpTarget {
  phase: Phase;
  sceneIndex?: number;
  nonce: number;
}

export function EndingB({ script, lang, openingLine, onReveal, onReplay, initialJump }: {
  script: CampaignScriptBundle['branchB'];
  lang: Language;
  openingLine?: string;
  initialJump?: EndingBJumpTarget | null;
  onReveal: () => void;
  onReplay: () => void;
}) {
  const [phase, setPhase] = useState<Phase>(initialJump?.phase ?? (openingLine ? 'opening' : 'rpg'));
  const [index, setIndex] = useState(initialJump?.sceneIndex ?? 0);
  const [dodges, setDodges] = useState(0);
  const [choice, setChoice] = useState<Choice | null>(null);
  const { pixelRpg, fakeSummaryTear: summary, perspectiveReveal: reveal } = script;
  const scene = pixelRpg.scenes[index];
  const lastScene = pixelRpg.scenes[pixelRpg.scenes.length - 1];
  const collapse = phase === 'tear';
  const jumpNonce = initialJump?.nonce;
  const jumpPhase = initialJump?.phase;
  const jumpIndex = initialJump?.sceneIndex;

  useEffect(() => {
    if (jumpNonce === undefined || jumpPhase === undefined) return;
    setPhase(jumpPhase);
    setIndex(jumpIndex ?? 0);
    setChoice(null);
    setDodges(0);
  }, [jumpNonce, jumpPhase, jumpIndex]);

  useEffect(() => {
    if (phase !== 'rpg' && phase !== 'summary') return;
    soundEngine.playRetentionPhrase();
    const timer = window.setInterval(() => soundEngine.playRetentionPhrase(), 2460);
    return () => window.clearInterval(timer);
  }, [phase, jumpNonce]);
  useEffect(() => {
    let advance: (() => void) | undefined;
    let delay = 0;
    switch (phase) {
      case 'opening':
        delay = 2800;
        advance = () => setPhase('rpg');
        break;
      case 'rpg':
        if (scene && !choice) break;
        delay = scene ? 1250 : 0;
        advance = () => {
          if (index + 1 >= pixelRpg.scenes.length) { setPhase('summary'); setIndex(0); }
          else setIndex(index + 1);
          setDodges(0);
          setChoice(null);
        };
        break;
      case 'tear':
        delay = 1550;
        advance = () => {
          if (index + 1 >= summary.tearSequence.length) { setPhase('black'); setIndex(0); }
          else setIndex(index + 1);
        };
        break;
      case 'black':
        delay = 1250;
        advance = () => {
          soundEngine.playOsBootBeep();
          if (!reveal.revealSubtitles.length) onReveal();
          setPhase('reveal');
        };
        break;
      case 'reveal':
        delay = 3900;
        advance = () => {
          if (index >= reveal.revealSubtitles.length) setPhase('credits');
          else {
            if (index + 1 === reveal.revealSubtitles.length) onReveal();
            setIndex(index + 1);
          }
        };
        break;
    }
    if (!advance) return;
    const timer = window.setTimeout(advance, delay);
    return () => window.clearTimeout(timer);
  }, [phase, index, choice, scene, pixelRpg.scenes.length, summary.tearSequence.length, reveal.revealSubtitles.length, onReveal, jumpNonce]);

  const choose = (next: Choice) => {
    if (choice) return;
    soundEngine.playKeyClick();
    setChoice(next);
  };

  return <div className={`campaign-ending ending-b ending-b-${phase}`} data-testid={`ending-b-${phase}`}>
    {phase === 'opening' && <section className="ending-terminal" aria-live="polite">
      <p>{openingLine}</p>
    </section>}
    {phase === 'rpg' && scene && <section className={`rpg-room ${choice ? `rpg-room-${choice}` : ''}`}>
      <header>{pixelRpg.windowTitle}</header>
      <PixelTheatre sceneId={scene.id} step={index} backdrop={pixelRpg.backdropAsset} state={choice ?? 'idle'}
        interference={dodges} speaking={!choice} />
      <div className="rpg-dialogue">
        <div className="rpg-location">{scene.location}</div>
        <div className="rpg-speech" aria-live="polite"><strong>{scene.speaker}</strong><p>{scene.text}</p></div>
        <div className="rpg-choices">
          <button type="button" aria-disabled={choice !== null} onClick={() => choose('accept')}>
            {choice ? scene.forcedRewriteText : scene.happyChoice}
          </button>
          <button type="button" className={`rpg-refuse rpg-refuse-${choice ? 0 : dodges}`} aria-disabled={choice !== null}
            onPointerEnter={(event) => {
              if (!choice && event.pointerType === 'mouse') setDodges((previous) => Math.min(previous + 1, 2));
            }} onClick={() => choose('refuse')}>
            {choice ? scene.forcedRewriteText : scene.refuseChoice}
          </button>
        </div>
      </div>
    </section>}
    {(phase === 'summary' || collapse) && lastScene && <div className="rpg-aftermath" aria-hidden="true">
      <PixelTheatre sceneId={lastScene.id} step={pixelRpg.scenes.length - 1} backdrop={pixelRpg.backdropAsset}
        state={collapse ? 'collapse' : 'accept'} />
    </div>}
    {phase === 'summary' && <section className="ending-credits summary-card">
      <h2>{summary.fakeTitle}</h2><strong>{summary.fakeBadge}</strong>
      {summary.fakeStats.map((line, i) => <p key={i}>{line}</p>)}
      <button type="button" onClick={() => { soundEngine.playLensBreak(); setPhase('tear'); }}>{summary.fakeButton}</button>
    </section>}
    {collapse && <section className="ending-credits tear-card" aria-live="polite">
      <p>{pixelRpg.breakthroughLine}</p>
      {summary.tearSequence.slice(0, index + 1).map((line, i) => <p key={i}>{line}</p>)}
    </section>}
    {phase === 'reveal' && <section className="reveal-window">
      <WorkstationReveal src={reveal.revealAsset} closing={index >= reveal.revealSubtitles.length} />
      <p className="reveal-caption" aria-live="polite">{reveal.revealSubtitles[index] ?? reveal.closingStatement}</p>
    </section>}
    {phase === 'credits' && <Credits lines={script.credits} lang={lang} label={script.replayLabel} onReplay={onReplay} />}
  </div>;
}

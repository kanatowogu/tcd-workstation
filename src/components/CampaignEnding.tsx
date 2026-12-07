import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import type { CampaignScriptBundle } from '../data/campaignScript';
import { getV5Script, type V5DreadCard, type V5SelfErasureBeat } from '../data/v5EndingsAndSetpieces';
import type { Language } from '../types';
import { VINTAGE_PHOTOS } from '../data/photoMaskConfig';
import { withBase } from '../utils/withBase';
import { soundEngine } from '../utils/soundEngine';
import { DreadPlate, PixelTheatre, PRIMER_TARGETS } from '../games/PixelTheatre';
import { WorkstationReveal } from '../games/WorkstationReveal';
import './campaignEnding.css';

type APhase = 'opening' | 'phase1_erasure' | 'phase2_crimson' | 'phase3_loop' | 'credits';
type BPhase = 'opening' | 'act1_primer' | 'act2_curdle' | 'act3_dread' | 'act4_reveal' | 'credits';

export interface EndingAJumpTarget {
  phase: APhase;
  sceneIndex?: number;
  nonce: number;
}

export interface EndingBJumpTarget {
  phase: BPhase | 'rpg' | 'summary' | 'tear' | 'black' | 'reveal';
  sceneIndex?: number;
  nonce: number;
}

type EndingAProps = {
  script: CampaignScriptBundle['branchA'];
  lang: Language;
  onReplay: () => void;
  initialJump?: EndingAJumpTarget | null;
};

type EndingBProps = {
  script: CampaignScriptBundle['branchB'];
  lang: Language;
  openingLine?: string;
  initialJump?: EndingBJumpTarget | null;
  onReveal: () => void;
  onReplay: () => void;
};

function boundedIndex(index: number | undefined, count: number) {
  return Math.max(0, Math.min(count - 1, Number.isFinite(index) ? Math.trunc(index!) : 0));
}

function useAfter(delay: number | null, cue: string | number, advance: () => void) {
  const latest = useRef(advance);
  useEffect(() => { latest.current = advance; }, [advance]);
  useEffect(() => {
    if (delay === null) return;
    const timer = window.setTimeout(() => latest.current(), delay);
    return () => window.clearTimeout(timer);
  }, [delay, cue]);
}

function Credits({ lines, label, onReplay }: { lines: string[]; label: string; onReplay: () => void }) {
  return <section className="ending-credits" data-testid="ending-credits">
    {lines.map((line, index) => index === 0 ? <h2 key={index}>{line}</h2> : <p key={index}>{line}</p>)}
    <button type="button" onClick={onReplay}>{label}</button>
  </section>;
}

function DreadSequence({ cards, variant, start, onEnd }: {
  cards: V5DreadCard[]; variant: 'A' | 'B'; start: number; onEnd: () => void;
}) {
  const [index, setIndex] = useState(boundedIndex(start, cards.length));
  const [blackout, setBlackout] = useState(false);
  const card = cards[index];
  const ghost = variant === 'B' ? 1400 : 300;
  const hold = card ? card.holdMs + (variant === 'B' ? 1200 : 0) : 0;
  useAfter(blackout ? 1500 : hold + ghost, index, () => {
    if (blackout || (index + 1 >= cards.length && variant === 'A')) onEnd();
    else if (index + 1 >= cards.length) setBlackout(true);
    else setIndex(index + 1);
  });
  if (blackout) return null;
  return <section className={`ending-dread ending-dread-${variant.toLowerCase()}`}>
    <DreadPlate key={index} variant={variant} index={index} />
    {card && <div key={card.id} className={`dread-type dread-${card.tone}`} style={{
      '--card-hold': `${hold}ms`, '--card-ghost': `${ghost}ms`,
    } as CSSProperties} aria-live="polite">
      <h2>{card.headline}</h2>
      {card.subline && <p>{card.subline}</p>}
    </div>}
  </section>;
}

const BAND_WIDTH = 640;
const BAND_HEIGHT = 76;
const NIB_WIDTH = [25, 22, 18];

function InkBand({ beat, index, onCovered }: { beat: V5SelfErasureBeat; index: number; onCovered: () => void }) {
  const stroke = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const sealed = useRef(false);
  const lastSound = useRef(0);

  const sample = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget;
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) * BAND_WIDTH / bounds.width;
    const y = (event.clientY - bounds.top) * BAND_HEIGHT / bounds.height;
    const previous = stroke.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx || !previous) return;
    const distance = Math.hypot(x - previous.x, y - previous.y);
    if (distance < .5) return;
    const segments = Math.max(1, Math.ceil(distance / 3));
    for (let i = 0; i <= segments; i++) {
      ctx.save();
      ctx.translate(previous.x + (x - previous.x) * i / segments, previous.y + (y - previous.y) * i / segments);
      ctx.rotate(-.25);
      ctx.fillStyle = '#121011';
      ctx.fillRect(-NIB_WIDTH[index] / 2, -7, NIB_WIDTH[index], 14);
      ctx.fillStyle = '#211b1d';
      ctx.fillRect(-NIB_WIDTH[index] / 2, 5, NIB_WIDTH[index], 2);
      ctx.restore();
    }
    previous.x = x;
    previous.y = y;
    previous.moved ||= distance >= .5;
    if (performance.now() - lastSound.current > 125) {
      soundEngine.playMarkerStroke();
      lastSound.current = performance.now();
    }
  };

  return <div className="erasure-band">
    <p>{beat.targetText}</p>
    <canvas width={BAND_WIDTH} height={BAND_HEIGHT} aria-label={beat.instruction}
      data-testid="erasure-band"
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0 || stroke.current || sealed.current) return;
        const rect = event.currentTarget.getBoundingClientRect();
        stroke.current = { id: event.pointerId, x: (event.clientX - rect.left) * BAND_WIDTH / rect.width,
          y: (event.clientY - rect.top) * BAND_HEIGHT / rect.height, moved: false };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (stroke.current?.id === event.pointerId) sample(event);
      }}
      onPointerUp={(event) => {
        if (stroke.current?.id !== event.pointerId) return;
        sample(event);
        const moved = stroke.current.moved;
        stroke.current = null;
        if (!moved) return;
        const ctx = event.currentTarget.getContext('2d', { willReadFrequently: true });
        const rgba = ctx?.getImageData(0, 0, BAND_WIDTH, BAND_HEIGHT).data;
        if (!rgba) return;
        let covered = 0;
        for (let i = 3; i < rgba.length; i += 4) if (rgba[i] >= 224) covered++;
        if (covered / (BAND_WIDTH * BAND_HEIGHT) >= .65) {
          sealed.current = true;
          soundEngine.playStamp();
          onCovered();
        }
      }}
      onLostPointerCapture={() => { stroke.current = null; }}
      onPointerCancel={() => { stroke.current = null; }} />
  </div>;
}

function Erasure({ script, start, onEnd }: {
  script: ReturnType<typeof getV5Script>['endingA']['phase1SelfErasure']; start: number; onEnd: () => void;
}) {
  const [index, setIndex] = useState(boundedIndex(start, script.beats.length));
  const [sealed, setSealed] = useState(false);
  const beat = script.beats[index];
  const vein = sealed ? beat.veinIntensity : (script.beats[index - 1]?.veinIntensity ?? .12);
  useAfter(sealed ? 2600 : null, index, () => {
    if (index + 1 === script.beats.length) onEnd();
    else {
      setIndex(index + 1);
      setSealed(false);
    }
  });
  return <section className="erasure-desk" style={{ '--vein': vein, '--lamp': 1 - index * .2 } as CSSProperties}>
    <svg className="erasure-veins" viewBox="0 0 800 480" preserveAspectRatio="none" aria-hidden="true">
      <g id="ending-a-capillary">
        <path d="M0 3 Q67 40 100 108 Q123 142 182 155 Q203 169 222 221 M0 63 Q48 55 88 88 M101 109 Q147 93 161 49 M139 140 Q141 172 110 198 M178 154 Q214 144 251 154"/>
        <path d="M39 28 Q62 17 72 0 M161 49 Q183 38 185 20 M150 78 Q175 82 194 70 M108 198 Q93 211 91 234 M208 190 Q234 182 249 194 M235 152 Q249 132 272 132" strokeWidth=".6"/>
      </g>
      <use href="#ending-a-capillary" transform="translate(800 480) scale(-1 -1)"/>
    </svg>
    <article className="erasure-paper" key={beat.id}>
      <header><h2>{script.headerTitle}</h2><small>{script.recordCode}</small></header>
      <p>{script.introPrompt}</p>
      <h3>{beat.recordLabel}</h3>
      {beat.id === 'erase_family' && <img className="erasure-photo" src={withBase(VINTAGE_PHOTOS.family_2582.src)} alt="" />}
      <InkBand key={beat.id} beat={beat} index={index} onCovered={() => setSealed(true)} />
      <p className="erasure-instruction" aria-live="polite">{sealed ? beat.complianceVoice : beat.instruction}</p>
    </article>
  </section>;
}

function RevealA({ lines, start, onEnd }: { lines: string[]; start: number; onEnd: () => void }) {
  const [index, setIndex] = useState(boundedIndex(start, lines.length));
  useEffect(() => { soundEngine.playStamp(); }, []);
  useAfter(4500, index, () => index + 1 < lines.length ? setIndex(index + 1) : onEnd());
  return <section className="reveal-window reveal-a">
    <WorkstationReveal variant="A" closing={false} />
    <p className="reveal-caption" aria-live="polite">{lines[index]}</p>
  </section>;
}

function LoopTrap({ script, onEnd }: {
  script: ReturnType<typeof getV5Script>['endingA']['phase3LoopTrap']; onEnd: () => void;
}) {
  const [cue, setCue] = useState(-1);
  const lines = [script.lampClickCue, script.shiftNotice, ...script.loopSubtitles, script.closingStatement];
  useAfter(cue < 0 ? 600 : cue === 0 ? 1750 : 4100, cue, () => {
    if (cue < 0) soundEngine.playPaperclipSnap();
    if (cue === 0) soundEngine.playKeyClick();
    if (cue + 1 === lines.length) onEnd();
    else setCue(cue + 1);
  });
  if (cue < 0) return null;
  return <section className="loop-trap">
    <div className="loop-desk" aria-hidden="true">
      <div className="loop-crt"><i /></div>
      <div className="loop-lamp"><i /></div>
      <div className="loop-clock">
        {[...script.clockDisplay].map((digit, index) => digit === ':' ? <b key={index}>{digit}</b> :
          <span key={index} style={{ '--digit-delay': `${index * 95}ms` } as CSSProperties}>
            {digit}<i>{(Number(digit) + 1) % 10}</i>
          </span>)}
      </div>
      <div className="loop-blotter"><i /><i /><i /></div>
      <div className="loop-biscuits"><i /><i /></div>
      <div className="loop-note"><i /><i /><i /></div>
    </div>
    <p className="reveal-caption" aria-live="polite">{lines[cue]}</p>
    {cue > 0 && <span className="ending-visually-hidden">{script.clockDisplay}</span>}
  </section>;
}

export function EndingA({ lang, onReplay, initialJump }: EndingAProps) {
  return <EndingARun key={`${initialJump?.nonce}:${initialJump?.phase}:${initialJump?.sceneIndex}`}
    lang={lang} onReplay={onReplay} jump={initialJump} />;
}

function EndingARun({ lang, onReplay, jump }: Pick<EndingAProps, 'lang' | 'onReplay'> & { jump?: EndingAJumpTarget | null }) {
  const script = getV5Script(lang).endingA;
  const [phase, setPhase] = useState<APhase>(jump?.phase ?? 'phase1_erasure');
  const [reverse, setReverse] = useState(false);
  useAfter(phase === 'opening' ? 2600 : null, phase, () => setPhase('phase1_erasure'));
  return <div className={`campaign-ending ending-a ending-a-${phase}`} data-testid="ending-a" data-phase={phase}>
    {phase === 'opening' && <section className="ending-title"><small>{script.endingCode}</small><h1>{script.endingTitle}</h1><p>{script.endingSubtitle}</p></section>}
    {phase === 'phase1_erasure' && <Erasure script={script.phase1SelfErasure}
      start={jump?.phase === phase ? jump.sceneIndex ?? 0 : 0} onEnd={() => setPhase('phase2_crimson')} />}
    {phase === 'phase2_crimson' && (reverse
      ? <RevealA lines={script.phase2CrimsonReveal.revealSubtitles} start={0} onEnd={() => setPhase('phase3_loop')} />
      : <DreadSequence cards={script.phase2CrimsonReveal.dreadCards} variant="A"
        start={jump?.phase === phase ? jump.sceneIndex ?? 0 : 0} onEnd={() => setReverse(true)} />)}
    {phase === 'phase3_loop' && <LoopTrap script={script.phase3LoopTrap} onEnd={() => setPhase('credits')} />}
    {phase === 'credits' && <Credits lines={script.phase3LoopTrap.credits} label={script.phase3LoopTrap.replayLabel} onReplay={onReplay} />}
  </div>;
}

type BranchB = ReturnType<typeof getV5Script>['endingB'];

function Primer({ script, start, onEnd }: { script: BranchB['act1Primer']; start: number; onEnd: () => void }) {
  const [lesson, setLesson] = useState(boundedIndex(start, script.tasks.length));
  const [selected, setSelected] = useState<string | null>(null);
  const [placed, setPlaced] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const task = script.tasks[lesson];
  const complete = placed.length === (task.id === 'stamp_stars' ? 3 : task.id === 'set_table' ? 2 : 1);
  useAfter(complete && !done ? 2200 : null, lesson, () => {
    if (lesson + 1 === script.tasks.length) setDone(true);
    else {
      setLesson(lesson + 1);
      setPlaced([]);
      setSelected(null);
    }
  });
  useAfter(done ? 3200 : null, lesson, onEnd);
  const targets = PRIMER_TARGETS[task.id];

  const activate = (id: string) => {
    const target = targets.find((item) => item.id === id);
    if (complete || !target) return;
    if (!target.accepts) {
      setSelected(id);
      soundEngine.playPaperRustle();
      return;
    }
    if (selected !== target.accepts || placed.includes(id)) return;
    setPlaced([...placed, id]);
    if (task.id === 'stamp_stars') soundEngine.playStamp();
    else {
      setSelected(null);
      soundEngine.playManualFlip();
    }
    soundEngine.playCreditChime();
  };

  return <section className="rpg-room primer-room">
    <header>{script.windowTitle}</header>
    <div className="primer-banner">{script.headerBanner}</div>
    <PixelTheatre sceneId={task.id} step={lesson} backdrop="" state={complete ? 'accept' : 'idle'}
      primer={{ task: task.id, placed, selected, wink: done }} speaking={!complete}>
      {targets.map(({ id, x, y, width, height, accepts }) => {
        const available = !complete && (accepts ? selected === accepts && !placed.includes(id) :
          !targets.some((target) => target.accepts === id && placed.includes(target.id)));
        return <button type="button" key={id} className="primer-target"
          aria-label={task.targetLabel} title={task.targetLabel}
          aria-pressed={accepts ? undefined : selected === id} disabled={!available}
          data-target={id} onClick={() => activate(id)} style={{
            left: `${x / 4.8}%`, top: `${y / 2.7}%`, width: `${width / 4.8}%`, height: `${height / 2.7}%`,
          }} />;
      })}
    </PixelTheatre>
    <div className="rpg-dialogue" aria-live="polite">
      <strong>{task.title}</strong>
      <p>{done ? script.allCompleteLine : complete ? task.completedLine : task.instruction}</p>
      {lesson === 0 && !selected && <p>{script.introLine}</p>}
    </div>
  </section>;
}

function Correction({ script, start, onEnd }: { script: BranchB['act2Curdle']; start: number; onEnd: () => void }) {
  const [index, setIndex] = useState(boundedIndex(start, script.beats.length));
  const [attempts, setAttempts] = useState(0);
  const rewritten = attempts >= 3;
  const beat = script.beats[index];
  useAfter(rewritten ? 2800 : null, index, () => {
    if (index + 1 === script.beats.length) onEnd();
    else {
      setIndex(index + 1);
      setAttempts(0);
    }
  });
  return <section className={`rpg-room curdle-room curdle-${index}`}>
    <header>{beat.location}</header>
    <PixelTheatre sceneId="curdle" step={0} backdrop="" state={rewritten ? 'accept' : 'idle'}
      interference={attempts} mutation={beat.visualCue} speaking={!rewritten} />
    <div className="rpg-dialogue">
      <div className="rpg-speech"><strong>{beat.speaker}</strong><p>{beat.text}</p></div>
      <div className="curdle-actions" aria-live="polite">
        <button type="button" className={`curdle-attempt dodge-${attempts}`} aria-disabled={rewritten}
          onClick={() => {
            if (rewritten) return;
            soundEngine.playKeyClick();
            setAttempts(attempts + 1);
          }}>{rewritten ? beat.rewrittenLabel : beat.playerAttemptLabel}</button>
      </div>
    </div>
  </section>;
}

// The third note is still sounding when the fracture cancels this envelope.
function victoryFanfare() {
  try {
    const ctx = new AudioContext();
    void ctx.resume().catch(() => undefined);
    const start = ctx.currentTime;
    const bus = ctx.createGain();
    bus.connect(ctx.destination);
    [523.25, 659.25, 783.99].forEach((pitch, index) => {
      const voice = ctx.createOscillator();
      const gain = ctx.createGain();
      const at = start + index * .18;
      voice.type = 'triangle';
      voice.frequency.value = pitch;
      gain.gain.setValueAtTime(.12, at);
      gain.gain.exponentialRampToValueAtTime(.001, at + (index === 2 ? .9 : .17));
      voice.connect(gain).connect(bus);
      voice.start(at);
      voice.stop(at + (index === 2 ? .92 : .18));
    });
    return () => {
      bus.disconnect();
      void ctx.close().catch(() => undefined);
    };
  } catch {
    return undefined;
  }
}

function FakeVictory({ script, start, onEnd }: { script: BranchB['act2Curdle']['fakeVictory']; start: number | null; onEnd: () => void }) {
  const [armed, setArmed] = useState(false);
  const [fracture, setFracture] = useState(start);
  const stop = useRef<ReturnType<typeof victoryFanfare>>();
  useEffect(() => () => stop.current?.(), []);
  useAfter(armed && fracture === null ? 535 : null, 'fanfare', () => {
    stop.current?.();
    stop.current = undefined;
    setFracture(0);
  });
  useAfter(fracture === null ? null : fracture === script.fractureLines.length - 1 ? 3550 : 2350, fracture ?? -1, () => {
    if (fracture === null) return;
    if (fracture + 1 === script.fractureLines.length) onEnd();
    else setFracture(fracture + 1);
  });
  return <div className="victory-scene">
    <PixelTheatre sceneId="victory" step={2} backdrop="" state={fracture === null ? 'accept' : 'collapse'} mutation="blooming_eyes" />
    <section className={`ending-credits victory-card ${fracture !== null ? 'victory-fractured' : ''}`}>
      <div className="victory-print">
        <h2>{script.banner}</h2><strong>{script.badge}</strong>
        {script.cheerfulLines.map((line) => <p key={line}>{line}</p>)}
      </div>
      {fracture === null ? <button type="button" disabled={armed} onClick={() => {
        stop.current = victoryFanfare();
        setArmed(true);
      }}>{script.goHomeButton}</button> : <div className="fracture-lines" aria-live="polite">
        {script.fractureLines.slice(0, fracture + 1).map((line) => <p key={line}>{line}</p>)}
      </div>}
    </section>
  </div>;
}

function ReverseB({ script, start, onReveal, onEnd }: {
  script: BranchB['act4ReverseReveal']; start: number; onReveal: () => void; onEnd: () => void;
}) {
  const [index, setIndex] = useState(start);
  const photoIndex = script.revealSubtitles.length;
  const peeling = index >= photoIndex;
  const sent = useRef(false);
  useEffect(() => {
    if (!peeling || sent.current) return;
    sent.current = true;
    onReveal();
  }, [peeling, onReveal]);
  useEffect(() => {
    if (start !== -1) return;
    const cues = [620, 1330, 2410, 6400].map((ms, i) => window.setTimeout(
      () => i === 3 ? soundEngine.playDrawerSlide(true) : soundEngine.playKeyClick(), ms));
    return () => cues.forEach(window.clearTimeout);
  }, [start]);
  const delay = index < 0 ? 8000 : index < photoIndex ? 6600 : index === photoIndex ? 4800 : 2000;
  useAfter(delay, index, () => index > photoIndex ? onEnd() : setIndex(index + 1));
  const line = index < 0 ? script.buildupLine : index === photoIndex ? script.photoPeelSubtitle
    : index > photoIndex ? script.closingStatement : script.revealSubtitles[index];
  return <section className={`reveal-window reveal-b ${index > photoIndex ? 'reveal-fade' : ''}`}>
    <WorkstationReveal variant="B" closing={peeling} skipBuildup={start >= 0} />
    <p className="reveal-caption" aria-live="polite">{line}</p>
  </section>;
}

const LEGACY_B_PHASES = { rpg: 'act1_primer', summary: 'act2_curdle', tear: 'act2_curdle',
  black: 'act3_dread', reveal: 'act4_reveal' } as const;

export function EndingB({ lang, openingLine, onReveal, onReplay, initialJump }: EndingBProps) {
  return <EndingBRun key={`${initialJump?.nonce}:${initialJump?.phase}:${initialJump?.sceneIndex}`}
    lang={lang} openingLine={openingLine} onReplay={onReplay} onReveal={onReveal} jump={initialJump} />;
}

function EndingBRun({ lang, openingLine, jump, onReveal, onReplay }: Omit<EndingBProps, 'script' | 'initialJump'> & { jump?: EndingBJumpTarget | null }) {
  const script = getV5Script(lang).endingB;
  const initial = jump?.phase ?? (openingLine ? 'opening' : 'act1_primer');
  const initialPhase = initial in LEGACY_B_PHASES ? LEGACY_B_PHASES[initial as keyof typeof LEGACY_B_PHASES] : initial as BPhase;
  const [phase, setPhase] = useState<BPhase>(initialPhase);
  const [victory, setVictory] = useState(initial === 'summary' || initial === 'tear');
  const sceneIndex = phase === initialPhase ? jump?.sceneIndex : undefined;
  useAfter(phase === 'opening' ? 3000 : null, phase, () => setPhase('act1_primer'));
  useEffect(() => {
    if (phase === 'act3_dread') {
      soundEngine.setRoomTone(0);
      soundEngine.stopCassetteAudio();
    }
  }, [phase]);
  return <div className={`campaign-ending ending-b ending-b-${phase}`} data-testid={`ending-b-${phase}`}>
    {phase === 'opening' && <section className="ending-title"><small>{script.endingCode}</small><h1>{script.endingTitle}</h1><p>{script.endingSubtitle}</p></section>}
    {phase === 'act1_primer' && <Primer script={script.act1Primer} start={sceneIndex ?? 0} onEnd={() => setPhase('act2_curdle')} />}
    {phase === 'act2_curdle' && (victory
      ? <FakeVictory script={script.act2Curdle.fakeVictory} start={initial === 'tear' ?
        boundedIndex(sceneIndex, script.act2Curdle.fakeVictory.fractureLines.length) : null} onEnd={() => setPhase('act3_dread')} />
      : <Correction script={script.act2Curdle} start={sceneIndex ?? 0} onEnd={() => setVictory(true)} />)}
    {phase === 'act3_dread' && <DreadSequence cards={script.act3DreadCards} variant="B" start={sceneIndex ?? 0} onEnd={() => setPhase('act4_reveal')} />}
    {phase === 'act4_reveal' && <ReverseB script={script.act4ReverseReveal}
      start={initial === 'reveal' || sceneIndex !== undefined ? boundedIndex(sceneIndex, script.act4ReverseReveal.revealSubtitles.length + 2) : -1}
      onReveal={onReveal} onEnd={() => setPhase('credits')} />}
    {phase === 'credits' && <Credits lines={script.act4ReverseReveal.credits} label={script.act4ReverseReveal.replayLabel} onReplay={onReplay} />}
  </div>;
}

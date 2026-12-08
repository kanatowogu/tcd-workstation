import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import type { CampaignScriptBundle } from '../data/campaignScript';
import { getV5Script, type V5DreadCard, type V5SelfErasureBeat } from '../data/v5EndingsAndSetpieces';
import type { Language } from '../types';
import { VINTAGE_PHOTOS } from '../data/photoMaskConfig';
import { withBase } from '../utils/withBase';
import { soundEngine } from '../utils/soundEngine';
import { AllegoryRpgEngine } from '../games/AllegoryRpgEngine';
import { DreadPlate } from '../games/PixelTheatre';
import { WorkstationReveal } from '../games/WorkstationReveal';
import { EndingALoop3D } from './EndingALoop3D';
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
  const quiet = variant === 'B';
  const [index, setIndex] = useState(boundedIndex(start, cards.length));
  const [waiting, setWaiting] = useState(quiet);
  const card = cards[index];
  useAfter(waiting ? 1100 : card ? card.holdMs + (quiet ? 1200 : 0) : 1500,
    waiting ? 'silence' : index, () => {
      if (waiting) setWaiting(false);
      else if (!card || (!quiet && index + 1 === cards.length)) onEnd();
      else setIndex(index + 1);
    });
  return <section className={`ending-dread ending-dread-${variant.toLowerCase()}`} aria-live="polite">
    {!waiting && card && <>
      {variant === 'A' && <DreadPlate key={index} variant="A" index={index} />}
      <div key={card.id} className="dread-type">
        <h2>{card.headline}</h2>
        {card.subline && <p>{card.subline}</p>}
      </div>
    </>}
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
      <header><h2>{script.headerTitle}</h2></header>
      <h3>{beat.recordLabel}</h3>
      {beat.id === 'erase_family' && <img className="erasure-photo" src={withBase(VINTAGE_PHOTOS.family_2582.src)} alt="" />}
      <InkBand key={beat.id} beat={beat} index={index} onCovered={() => setSealed(true)} />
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
    {phase === 'phase3_loop' && <EndingALoop3D lang={lang}
      shiftNotice={script.phase3LoopTrap.shiftNotice} closingStatement={script.phase3LoopTrap.closingStatement}
      onComplete={() => setPhase('credits')} />}
    {phase === 'credits' && <Credits lines={script.phase3LoopTrap.credits} label={script.phase3LoopTrap.replayLabel} onReplay={onReplay} />}
  </div>;
}

type BranchB = ReturnType<typeof getV5Script>['endingB'];

function ReverseB({ script, start, onReveal, onEnd }: {
  script: BranchB['act4ReverseReveal']; start: number; onReveal: () => void; onEnd: () => void;
}) {
  const [index, setIndex] = useState(start);
  const [peelStarted, setPeelStarted] = useState(false);
  const [fading, setFading] = useState(false);
  const photoIndex = script.revealSubtitles.length;
  const closing = index > photoIndex;
  const delay = index < 0 ? null : index < photoIndex ? 7200
    : !peelStarted ? null : !closing ? 7600 : fading ? 2400 : 5600;

  useAfter(delay, fading ? 'fade' : index, () => {
    if (!closing) setIndex(index + 1);
    else if (!fading) setFading(true);
    else onEnd();
  });

  useEffect(() => {
    soundEngine.setRoomTone(0);
    const room = window.setTimeout(() => soundEngine.setRoomTone(.012), start < 0 ? 2350 : 360);
    return () => {
      window.clearTimeout(room);
      soundEngine.setRoomTone(0);
    };
  }, [start]);
  useEffect(() => {
    if (fading) soundEngine.setRoomTone(0);
  }, [fading]);

  let line = script.buildupLine;
  if (index >= 0 && index < photoIndex) line = script.revealSubtitles[index];
  else if (peelStarted) line = closing ? script.closingStatement : script.photoPeelSubtitle;
  else if (index >= photoIndex) line = script.revealSubtitles[photoIndex - 1];

  return <section className={`reveal-window reveal-b ${fading ? 'reveal-fade' : ''}`}>
    <WorkstationReveal variant="B" closing={index >= photoIndex} skipBuildup={start >= 0}
      onReady={() => setIndex(current => current < 0 ? 0 : current)}
      onReveal={() => {
        setPeelStarted(true);
        onReveal();
      }} />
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
  const playing = phase === 'act1_primer' || phase === 'act2_curdle';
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
    {playing && <section className="ending-fable">
      <AllegoryRpgEngine fableId="fable_going_home" lang={lang} onComplete={() => setPhase('act3_dread')} />
      <button type="button" className="ending-fable-skip" onClick={() => setPhase('act3_dread')}>
        {lang === 'zh' ? '跳过寓言' : 'Skip fable'}
      </button>
    </section>}
    {phase === 'act3_dread' && <DreadSequence cards={script.act3DreadCards} variant="B" start={sceneIndex ?? 0} onEnd={() => setPhase('act4_reveal')} />}
    {phase === 'act4_reveal' && <ReverseB script={script.act4ReverseReveal}
      start={initial === 'reveal' || sceneIndex !== undefined ? boundedIndex(sceneIndex, script.act4ReverseReveal.revealSubtitles.length + 2) : -1}
      onReveal={onReveal} onEnd={() => setPhase('credits')} />}
    {phase === 'credits' && <Credits lines={script.act4ReverseReveal.credits} label={script.act4ReverseReveal.replayLabel} onReplay={onReplay} />}
  </div>;
}

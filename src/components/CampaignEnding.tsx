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

// Keep the evidence legible around the specific words the clerk must strike.
const subjects = {
  erase_crime: /WEST SECTOR BLDG 4 ALERT|西区 4 栋紧急警报/,
  erase_family: /NORA & CLARA HALE|诺拉与克拉拉·黑尔/,
  erase_self: /MARTIN HALE|马丁·黑尔/,
};

function InkBand({ beat, onCovered }: { beat: V5SelfErasureBeat; onCovered: () => void }) {
  const match = beat.targetText.match(subjects[beat.id]);
  const start = match?.index ?? 0;
  const subject = match?.[0] ?? beat.targetText;
  const stroke = useRef<{ id: number; x: number; y: number } | null>(null);
  const sealed = useRef(false);
  const lastSound = useRef(0);
  // Track ink crossing the type baseline, not the area of blank paper around it.
  const columns = useRef(new Uint8Array(100));

  const sample = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const prev = stroke.current;
    const ctx = canvas.getContext('2d');
    if (!ctx || !prev || sealed.current) return;
    const dx = x - prev.x, dy = y - prev.y;
    const steps = Math.ceil(Math.hypot(dx, dy) / 2);
    ctx.setTransform(canvas.width / rect.width, 0, 0, canvas.height / rect.height, 0, 0);
    const radius = rect.height * .32;
    for (let i = 0; i <= steps; i++) {
      const t = i / (steps || 1);
      const px = prev.x + dx * t, py = prev.y + dy * t;
      if (px < -5 || px > rect.width + 5 || py < -radius || py > rect.height + radius) continue;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(.14);
      ctx.fillStyle = '#141011';
      ctx.fillRect(-5, -radius, 10, 2 * radius);
      ctx.fillStyle = '#31292a';
      ctx.fillRect(-5, radius - 1, 10, 1);
      ctx.restore();
      if (Math.abs(py - rect.height / 2) <= radius) {
        const col = px * 100 / rect.width;
        const half = 500 / rect.width;
        columns.current.fill(1, Math.max(0, Math.floor(col - half)), Math.ceil(col + half));
      }
    }
    prev.x = x;
    prev.y = y;
    const coverage = columns.current.reduce((sum, bit) => sum + bit, 0);
    canvas.style.setProperty('--ink', String(coverage / 100));
    if (coverage >= 76) {
      sealed.current = true;
      stroke.current = null;
      soundEngine.playStamp();
      onCovered();
    } else if (performance.now() - lastSound.current > 125 && x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
      soundEngine.playMarkerStroke();
      lastSound.current = performance.now();
    }
  };

  return <div className="erasure-entry">
    {beat.targetText.slice(0, start)}
    <span className="erasure-band">
      {subject}
      <canvas width={640} height={96} aria-label={beat.instruction}
        data-testid="erasure-band"
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0 || stroke.current || sealed.current) return;
          const canvas = event.currentTarget;
          const rect = canvas.getBoundingClientRect();
          stroke.current = { id: event.pointerId, x: event.clientX - rect.left, y: event.clientY - rect.top };
          canvas.setPointerCapture(event.pointerId);
          sample(event);
        }}
        onPointerMove={(event) => {
          if (stroke.current?.id === event.pointerId) sample(event);
        }}
        onPointerUp={(event) => {
          if (stroke.current?.id !== event.pointerId) return;
          sample(event);
          stroke.current = null;
        }}
        onLostPointerCapture={() => { stroke.current = null; }}
        onPointerCancel={() => { stroke.current = null; }} />
      <span className="erasure-gesture" aria-hidden="true">
        <svg width="48" height="22" viewBox="0 0 48 22">
          <rect x="1" y="1" width="13" height="20" rx="6" fill="none" stroke="currentColor" strokeWidth="2"/>
          <path d="M2 9V7Q2 2 7 2V9Z" fill="currentColor"/>
          <path d="M19 11H45M39 5L45 11L39 17" stroke="currentColor" strokeWidth="2" fill="none"/>
        </svg>
      </span>
    </span>
    {beat.targetText.slice(start + subject.length)}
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
    <article className="erasure-paper" data-sealed={sealed} key={beat.id}>
      <header><h2>{script.headerTitle}</h2></header>
      <h3>{beat.recordLabel}</h3>
      {beat.id === 'erase_family' && <img className="erasure-photo" src={withBase(VINTAGE_PHOTOS.family_2582.src)} alt="" />}
      <InkBand key={beat.id} beat={beat} onCovered={() => setSealed(true)} />
      <div className="erasure-receipt" role="status">{sealed && beat.complianceVoice}</div>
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
  useEffect(() => {
    if (phase === 'phase2_crimson') soundEngine.playInkBleed();
  }, [phase]);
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
    {phase === 'act3_dread' && <DreadSequence cards={script.act3DreadCards} variant="B" start={sceneIndex ?? 0} onEnd={() => { soundEngine.playPaperTear(); setPhase('act4_reveal'); }} />}
    {phase === 'act4_reveal' && <ReverseB script={script.act4ReverseReveal}
      start={initial === 'reveal' || sceneIndex !== undefined ? boundedIndex(sceneIndex, script.act4ReverseReveal.revealSubtitles.length + 2) : -1}
      onReveal={onReveal} onEnd={() => setPhase('credits')} />}
    {phase === 'credits' && <Credits lines={script.act4ReverseReveal.credits} label={script.act4ReverseReveal.replayLabel} onReplay={onReplay} />}
  </div>;
}

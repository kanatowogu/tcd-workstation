import { useEffect, useRef, useState } from 'react';
import { V6_RULE_PATCH } from '../../../data/v6NestedGames';
import type { Language } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';
import './rulePatchApp.css';

type Route = 'A' | 'B';

interface RulePatchAppProps {
  lang: Language;
  resolvedRoute?: Route | null;
  onResolveRoute?: (route: Route, feedback: string) => void;
  onClose?: () => void;
}

const left = 180;
const right = 420;
const gateX = 300;
const pulseDuration = 1800;
const otherLane = (route: Route): Route => route === 'A' ? 'B' : 'A';
const railX = (route: Route) => route === 'A' ? left : right;

function playSound(cue: 'playKeyClick' | 'playOsBootBeep' | 'playGlitch') {
  try {
    soundEngine[cue]();
  } catch {
    // Audio is optional for circuit input.
  }
}

export function RulePatchApp({ lang, resolvedRoute, onResolveRoute, onClose }: RulePatchAppProps) {
  const [intake, setIntake] = useState<Route>('A');
  const [crossed, setCrossed] = useState(false);
  const [peeled, setPeeled] = useState(false);
  const [replaced, setReplaced] = useState(false);
  const [jump, setJump] = useState(false);
  const [polyCue, setPolyCue] = useState<'giggle' | 'replace' | null>(null);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<Route | null>(null);
  const stickerTimer = useRef<number>();
  const runTimer = useRef<number>();
  const t = (en: string, zh: string) => lang === 'zh' ? zh : en;
  const settled = resolvedRoute ?? result;
  const incoming = crossed ? otherLane(intake) : intake;
  const blocked = incoming === 'B' && !jump && !peeled;
  const exit = blocked ? 'A' : incoming;
  const destination = settled ?? exit;
  const busy = running || Boolean(resolvedRoute);
  const restored = resolvedRoute && !result;
  const visualIntake = restored ? 'A' : intake;
  const visualIncoming = restored ? resolvedRoute : incoming;
  const useBridge = restored ? resolvedRoute === 'B' : jump;
  const bridge = `C ${right} 186 466 192 466 225 S ${right} 265 ${right} 278`;
  const pastSticker = destination === 'A' && visualIncoming === 'B'
    ? `L ${right} 219 Q ${right} 239 400 239 H 200 Q ${left} 239 ${left} 259 V 278`
    : useBridge && destination === 'B' ? bridge : `V 278`;
  const path = `M ${gateX} 22 V 49 L ${railX(visualIntake)} 83 V 112
    Q ${railX(visualIntake)} 142 ${gateX} 142 Q ${railX(visualIncoming)} 142 ${railX(visualIncoming)} 172
    V 186 ${pastSticker} V 339`;
  const copy = V6_RULE_PATCH;
  const line = polyCue === 'giggle' ? t('Poly: Hehe!', 'Poly：嘻嘻！')
    : polyCue === 'replace' ? t('Poly: Fresh sticker!', 'Poly：新贴纸！') : '';

  useEffect(() => () => {
    window.clearTimeout(stickerTimer.current);
    window.clearTimeout(runTimer.current);
  }, []);

  useEffect(() => {
    if (resolvedRoute) {
      window.clearTimeout(runTimer.current);
      window.clearTimeout(stickerTimer.current);
      setRunning(false);
    }
  }, [resolvedRoute]);

  function peelSticker() {
    setResult(null);
    setPolyCue(null);
    setPeeled(!peeled);
    playSound('playKeyClick');
    if (peeled) window.clearTimeout(stickerTimer.current);
    if (!peeled && !replaced) {
      setPolyCue('giggle');
      stickerTimer.current = window.setTimeout(() => {
        setPeeled(false);
        setReplaced(true);
        setPolyCue('replace');
        playSound('playKeyClick');
      }, 650);
    }
  }

  function runPulse() {
    const route = exit;
    setResult(null);
    setPolyCue(null);
    setRunning(true);
    playSound('playOsBootBeep');
    runTimer.current = window.setTimeout(() => {
      const feedback = route === 'A'
        ? t(copy.outcomeSealAEn, copy.outcomeSealAZh)
        : t(copy.outcomeLeakBEn, copy.outcomeLeakBZh);
      setRunning(false);
      setResult(route);
      playSound(route === 'A' ? 'playOsBootBeep' : 'playGlitch');
      onResolveRoute?.(route, feedback);
    }, pulseDuration);
  }

  function reset() {
    window.clearTimeout(stickerTimer.current);
    setIntake('A');
    setCrossed(false);
    setPeeled(false);
    setReplaced(false);
    setJump(false);
    setPolyCue(null);
    setResult(null);
    playSound('playKeyClick');
  }

  const arrow = (route: Route) => route === 'A' ? '←' : '→';

  return (
    <section className="rule-patch" data-testid="rule-patch-app" lang={lang} data-route={settled ?? undefined}>
      <div className="rule-patch__board" data-destination={destination} data-running={running} data-settled={Boolean(settled)}>
        <svg className="rule-patch__circuit" viewBox="0 0 600 370" aria-hidden="true">
          <path className="rule-patch__track rule-patch__track--seal" d="M180 83V339" />
          <path className="rule-patch__track rule-patch__track--leak" d="M420 83V339" />
          <path className="rule-patch__wiring" d="M300 22V49L180 83 M300 49L420 83 M180 112Q180 142 300 142Q420 142 420 172 M420 112Q420 142 300 142Q180 142 180 172 M180 239H420" />
          <path className="rule-patch__bridge-rail" d={`M420 186 ${bridge}`} data-jump={useBridge} />
          <path className="rule-patch__preview" d={path} />
          {[83, 172, 278].map(y => (
            <g key={y} className="rule-patch__rivets">
              <circle cx={left} cy={y} r="4" />
              <circle cx={right} cy={y} r="4" />
            </g>
          ))}
          <circle className="rule-patch__socket rule-patch__socket--seal" cx={left} cy="339" r="8" />
          <circle className="rule-patch__socket rule-patch__socket--leak" cx={right} cy="339" r="8" />
          {running ? (
            <circle className="rule-patch__orb" r="7">
              <animateMotion path={path} dur={`${pulseDuration}ms`} fill="freeze" />
            </circle>
          ) : (
            <circle className="rule-patch__orb" r="7" cx={settled ? railX(destination) : gateX} cy={settled ? 339 : 22} />
          )}
        </svg>

        <span className="rule-patch__packet">80-404</span>
        <span className="rule-patch__label rule-patch__label--intake">{t('Intake', '接收')}</span>
        <button className="rule-patch__gate rule-patch__gate--intake" type="button" disabled={busy}
          aria-label={t('Flip intake', '反转接收闸门')} aria-pressed={intake === 'B'} onClick={() => {
            setIntake(otherLane(intake));
            setResult(null);
            playSound('playKeyClick');
          }}>{arrow(visualIntake)}</button>
        <span className="rule-patch__label rule-patch__label--address">{t('Apt. 304', '304 室')}</span>
        <button className="rule-patch__gate rule-patch__gate--address" type="button" disabled={busy}
          aria-label={t('Flip address gate', '反转地址闸门')} aria-pressed={crossed} onClick={() => {
            setCrossed(!crossed);
            setResult(null);
            playSound('playKeyClick');
          }}>{arrow(visualIncoming)}</button>

        <button className="rule-patch__sticker" type="button" disabled={busy}
          aria-label={t('Peel Poly’s sticker', '揭开 Poly 的贴纸')} aria-pressed={peeled}
          data-peeled={peeled} data-fresh={polyCue === 'replace'} onClick={peelSticker}>
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <circle cx="11" cy="11" r="2" /><circle cx="21" cy="11" r="2" />
            <path d="M8 19Q16 28 24 19" fill="none" stroke="currentColor" strokeWidth="2.4" />
          </svg>
        </button>
        <button className="rule-patch__jump" type="button" disabled={busy}
          aria-pressed={useBridge} onClick={() => {
            setJump(!jump);
            setResult(null);
            playSound('playKeyClick');
          }}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 18h4v-5a5 5 0 0 1 10 0v5h4M18 15l3 3-3 3" />
          </svg>
          {t('JUMP', '跳过')}
        </button>
        <span className="rule-patch__poly" role="status">{line}</span>

        <div className="rule-patch__port rule-patch__port--seal" data-selected={destination === 'A'}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5zM12 14v4" /></svg>
          {t('SEAL', '封存')}
        </div>
        <div className="rule-patch__port rule-patch__port--leak" data-selected={destination === 'B'}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12q10-14 20 0Q12 26 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
          {t('LEAK', '外泄')}
        </div>
      </div>
      <footer className="rule-patch__controls">
        <button className="rule-patch__reset" type="button" disabled={busy} aria-label={t('Reset', '重置')} onClick={reset}>↺</button>
        <button className="rule-patch__run" type="button" disabled={resolvedRoute ? !onClose : running || (peeled && !replaced)}
          onClick={resolvedRoute ? onClose : runPulse}>
          {resolvedRoute ? t('CLOSE', '关闭') : running ? t('RUNNING', '运行中') : t('▶ RUN', '▶ 运行')}
        </button>
      </footer>
    </section>
  );
}

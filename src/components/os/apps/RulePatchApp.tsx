import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { V6_RULE_PATCH } from '../../../data/v6NestedGames';
import type { RulePatchSpec } from '../../../data/v6NestedGames';
import type { Language } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';
import './rulePatchApp.css';

type Route = 'A' | 'B';
type Patch = RulePatchSpec['patchTools'][number]['id'];
type Patches = Partial<Record<number, Patch>>;

interface RulePatchAppProps {
  lang: Language;
  resolvedRoute?: Route | null;
  onResolveRoute?: (route: Route, feedback: string) => void;
}

const { rows, patchTools } = V6_RULE_PATCH;
const lockInstruction = rows.findIndex(({ defaultAction }) => defaultAction === 'POLY_LOCK');
// The lock instruction installs the sticker on the following rail.
const stickerRow = lockInstruction + 1;
const pulseDuration = 360;
const blockedPulseDuration = 620;
const lanePosition: Record<Route, string> = { A: '23%', B: '77%' };
const patchGlyphs: Record<Patch, string> = {
  REDIRECT_RIGHT: '»',
  INVERT_GATE: '↔',
  BYPASS_LOCK: '↥',
};

function traceCircuit(patches: Patches) {
  let lane: Route = 'A';

  return rows.map(({ rowIndex, defaultAction }) => {
    const incoming = lane;
    const patch = patches[rowIndex];
    const bypass = rowIndex === stickerRow && patch === 'BYPASS_LOCK';

    if (!bypass) {
      if (patch === 'REDIRECT_RIGHT') lane = 'B';
      else if (defaultAction === 'PASS_LEFT') lane = patch === 'INVERT_GATE' ? 'B' : 'A';
      else if (defaultAction === 'PASS_RIGHT') lane = patch === 'INVERT_GATE' ? 'A' : 'B';
    }

    const blocked = rowIndex === stickerRow && !bypass && (incoming === 'B' || lane === 'B');
    const turn = lane;
    if (rowIndex === stickerRow && !bypass) lane = 'A';

    return { incoming, turn, outgoing: lane, blocked, bypass };
  });
}

function playSound(cue: 'playKeyClick' | 'playOsBootBeep' | 'playGlitch') {
  try {
    soundEngine[cue]();
  } catch {
    // The circuit remains playable if CRT audio is unavailable.
  }
}

export function RulePatchApp({ lang, resolvedRoute, onResolveRoute }: RulePatchAppProps) {
  const [patches, setPatches] = useState<Patches>({});
  const [selected, setSelected] = useState<Patch | null>(null);
  const [step, setStep] = useState<number | null>(null);
  const [previewRoute, setPreviewRoute] = useState<Route | null>(null);
  const [polyLine, setPolyLine] = useState<number | null>(null);

  const copy = V6_RULE_PATCH;
  const localize = <T,>(en: T, zh: T): T => lang === 'zh' ? zh : en;
  const route = resolvedRoute ?? previewRoute;
  const activeStep = resolvedRoute ? null : step;
  const trace = traceCircuit(patches);
  const exit = trace[trace.length - 1].outgoing;
  const sticker = trace[stickerRow];
  const blocked = sticker.blocked && (activeStep ?? (previewRoute ? rows.length : -1)) >= stickerRow;
  const stepDuration = activeStep === stickerRow && sticker.blocked ? blockedPulseDuration : pulseDuration;
  const disabled = Boolean(resolvedRoute) || activeStep !== null;
  const leftPort = localize(copy.leftPortLabelEn, copy.leftPortLabelZh);
  const rightPort = localize(copy.rightPortLabelEn, copy.rightPortLabelZh);
  const outcomeSeal = localize(copy.outcomeSealAEn, copy.outcomeSealAZh);
  const outcomeLeak = localize(copy.outcomeLeakBEn, copy.outcomeLeakBZh);
  const lock = rows[lockInstruction];
  const quip = localize(lock.polyQuipEn, lock.polyQuipZh);
  const interventions = localize(copy.polyInterferenceEn, copy.polyInterferenceZh);

  useEffect(() => {
    if (resolvedRoute) {
      setStep(null);
      return;
    }
    if (step === null) return;

    const timer = window.setTimeout(() => {
      const next = step + 1;
      if (next === rows.length) {
        const feedback = exit === 'A' ? outcomeSeal : outcomeLeak;
        playSound(exit === 'A' ? 'playOsBootBeep' : 'playGlitch');
        setStep(null);
        setPreviewRoute(exit);
        onResolveRoute?.(exit, feedback);
        return;
      }

      playSound(next === stickerRow && (sticker.blocked || sticker.bypass) ? 'playGlitch' : 'playKeyClick');
      if (next === stickerRow && sticker.blocked) setPolyLine(1);
      if (next === stickerRow && sticker.bypass) setPolyLine(2);
      setStep(next);
    }, stepDuration);

    return () => window.clearTimeout(timer);
  }, [step, stepDuration, resolvedRoute, sticker.blocked, sticker.bypass, exit, outcomeSeal, outcomeLeak, onResolveRoute]);

  function editSlot(index: number) {
    playSound('playKeyClick');
    setPatches({ ...patches, [index]: selected === patches[index] ? undefined : selected ?? undefined });
    setSelected(null);
    setPreviewRoute(null);
    setPolyLine(index === 1 ? 0 : null);
  }

  function runPulse() {
    playSound('playKeyClick');
    playSound('playOsBootBeep');
    setSelected(null);
    setPreviewRoute(null);
    setPolyLine(null);
    setStep(0);
  }

  function resetPatches() {
    playSound('playKeyClick');
    setPatches({});
    setSelected(null);
    setPreviewRoute(null);
    setPolyLine(null);
  }

  return (
    <section className="rule-patch" data-testid="rule-patch-app" lang={lang} data-route={route ?? undefined}>
      <header className="rule-patch__header">
        <h2>{localize(copy.windowTitleEn, copy.windowTitleZh)}</h2>
        <p>{localize(copy.headerBannerEn, copy.headerBannerZh)}</p>
      </header>

      <div className="rule-patch__workspace">
        <div className="rule-patch__board">
          <div className="rule-patch__input">{localize(copy.packetLabelEn, copy.packetLabelZh)}</div>

          {rows.map(({ rowIndex, codeEn, codeZh, patchable }) => {
            const code = localize(codeEn, codeZh);
            const patch = patches[rowIndex];
            const tool = patchTools.find(({ id }) => id === patch);
            const slotLabel = tool ? localize(tool.labelEn, tool.labelZh) : code;
            const { incoming, turn, outgoing, bypass } = trace[rowIndex];
            const active = activeStep === rowIndex;
            const visited = activeStep !== null ? activeStep > rowIndex : Boolean(previewRoute) && route === previewRoute;
            const railStyle = {
              '--incoming': lanePosition[incoming],
              '--turn': lanePosition[turn],
              '--outgoing': lanePosition[outgoing],
              '--pulse-duration': `${stepDuration}ms`,
            } as CSSProperties;

            return (
              <div className="rule-patch__row" key={rowIndex} data-active={active} data-visited={visited}>
                <span className="rule-patch__code">{code}</span>
                <div className="rule-patch__rail" style={railStyle} aria-hidden="true">
                  <span className="rule-patch__track rule-patch__track--seal" />
                  <span className="rule-patch__track rule-patch__track--leak" />
                  <span className="rule-patch__branch" />
                  <span className="rule-patch__node" />
                  {rowIndex === stickerRow && (
                    <span className="rule-patch__sticker" data-bypass={bypass || resolvedRoute === 'B'} data-blocking={blocked}>
                      <span className="rule-patch__smile" />
                    </span>
                  )}
                  {active && <span className="rule-patch__pulse" />}
                </div>
                {patchable ? (
                  <button
                    type="button"
                    className="rule-patch__slot"
                    data-filled={Boolean(patch)}
                    data-ready={Boolean(selected)}
                    aria-label={tool ? `${code} · ${slotLabel}` : code}
                    title={tool ? localize(tool.descEn, tool.descZh) : code}
                    disabled={disabled || (!patch && !selected)}
                    onClick={() => editSlot(rowIndex)}
                  >
                    <span aria-hidden="true">{patch ? patchGlyphs[patch] : '+'}</span>
                  </button>
                ) : <span className="rule-patch__terminal" aria-hidden="true">◆</span>}
              </div>
            );
          })}

          <div className="rule-patch__ports">
            <span data-lit={route === 'A'}>{leftPort}</span>
            <span data-lit={route === 'B'}>{rightPort}</span>
          </div>
        </div>

        <div className="rule-patch__palette">
          {patchTools.map(({ id, labelEn, labelZh, descEn, descZh }) => (
            <button
              type="button"
              key={id}
              className="rule-patch__tool"
              aria-pressed={selected === id}
              disabled={disabled}
              onClick={() => {
                playSound('playKeyClick');
                setSelected(selected === id ? null : id);
              }}
            >
              <span className="rule-patch__glyph" aria-hidden="true">{patchGlyphs[id]}</span>
              <span>
                <strong>{localize(labelEn, labelZh)}</strong>
                <small>{localize(descEn, descZh)}</small>
              </span>
            </button>
          ))}
          <div className="rule-patch__controls">
            <button type="button" className="rule-patch__run" disabled={disabled} onClick={runPulse}>
              <span aria-hidden="true">▶</span> {localize('RUN PULSE', '运行脉冲')}
            </button>
            <button
              type="button"
              className="rule-patch__reset"
              aria-label={localize('Reset patches', '重置补丁')}
              title={localize('Reset patches', '重置补丁')}
              disabled={disabled}
              onClick={resetPatches}
            >
              <span aria-hidden="true">↺</span>
            </button>
          </div>
        </div>
      </div>

      <div className="rule-patch__status" role="status" data-outcome={Boolean(route)}>
        {route ? (route === 'A' ? outcomeSeal : outcomeLeak) : (polyLine === null ? quip : interventions[polyLine])}
      </div>
    </section>
  );
}

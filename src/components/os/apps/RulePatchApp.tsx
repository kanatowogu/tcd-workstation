import { useEffect, useRef, useState } from 'react';
import { V6_RULE_PATCH } from '../../../data/v6NestedGames';
import type { Language } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';
import './rulePatchApp.css';

export type Route = 'A' | 'B';
type PatchToolId = 'REDIRECT_RIGHT' | 'INVERT_GATE' | 'BYPASS_LOCK';
type RowPatchTag = 'SHIFT' | 'FLIP' | null;

export interface RulePatchAppProps {
  lang: Language;
  resolvedRoute?: Route | null;
  onResolveRoute?: (route: Route, feedback: string) => void;
  onClose?: () => void;
}

interface TraceStep {
  row: 0 | 1 | 2 | 3 | 4;
  lane: Route;
  deflected?: boolean;
  jumped?: boolean;
  scrubbed?: boolean;
}

const STEP_MS = 320;
const FINALIZE_DELAY_MS = 220;

const flipRoute = (r: Route): Route => (r === 'A' ? 'B' : 'A');

function playSound(cue: 'playKeyClick' | 'playOsBootBeep' | 'playGlitch') {
  try {
    soundEngine[cue]();
  } catch {
    // Audio is optional for patchbay input.
  }
}

export function RulePatchApp({
  lang,
  resolvedRoute,
  onResolveRoute,
  onClose,
}: RulePatchAppProps) {
  const copy = V6_RULE_PATCH;
  const t = (en: string, zh: string) => (lang === 'zh' ? zh : en);

  // Per-row gate states for rows 00, 01, 03 (default: 'A' = SEAL left)
  const [gates, setGates] = useState<Record<0 | 1 | 3, Route>>({
    0: 'A',
    1: 'A',
    3: 'A',
  });
  const [rowTags, setRowTags] = useState<Record<0 | 1 | 3, RowPatchTag>>({
    0: null,
    1: null,
    3: null,
  });
  const [jumpBridged, setJumpBridged] = useState(false);
  const [lockTwitching, setLockTwitching] = useState(false);
  const [lockRelockedFlash, setLockRelockedFlash] = useState(false);

  // Selected patch cartridge tool (optional — direct clicking on rows also works)
  const [selectedTool, setSelectedTool] = useState<PatchToolId | null>(null);

  // Deadpan 1995 Poly compliance toast
  const [polyMessage, setPolyMessage] = useState<string>(() =>
    t(copy.rows[1].polyQuipEn ?? '', copy.rows[1].polyQuipZh ?? '')
  );
  const [polyAlert, setPolyAlert] = useState<'idle' | 'notice' | 'lock' | 'bypass'>('idle');

  // Live trace animation state
  const [running, setRunning] = useState(false);
  const [traceSteps, setTraceSteps] = useState<TraceStep[]>([]);
  const [activeRow, setActiveRow] = useState<number | null>(null);
  const [interceptedAt, setInterceptedAt] = useState<2 | 3 | null>(null);
  const [localResult, setLocalResult] = useState<Route | null>(null);

  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    if (resolvedRoute) {
      clearTimers();
      setRunning(false);
      setLockTwitching(false);
    }
  }, [resolvedRoute]);

  const settled: Route | null = resolvedRoute ?? localResult;
  const isRestored = Boolean(resolvedRoute && !localResult);
  const busy = running || Boolean(resolvedRoute);

  // Visual state when reopening an already-resolved session
  const displayGates: Record<0 | 1 | 3, Route> = isRestored
    ? resolvedRoute === 'B'
      ? { 0: 'A', 1: 'B', 3: 'B' }
      : { 0: 'A', 1: 'A', 3: 'A' }
    : gates;
  const displayJump = isRestored ? resolvedRoute === 'B' : jumpBridged;

  const displayTrace: TraceStep[] = isRestored
    ? resolvedRoute === 'B'
      ? [
          { row: 0, lane: 'A' },
          { row: 1, lane: 'B' },
          { row: 2, lane: 'B', jumped: true },
          { row: 3, lane: 'B' },
          { row: 4, lane: 'B' },
        ]
      : [
          { row: 0, lane: 'A' },
          { row: 1, lane: 'A' },
          { row: 2, lane: 'A' },
          { row: 3, lane: 'A' },
          { row: 4, lane: 'A' },
        ]
    : traceSteps;

  const clearRunFeedback = () => {
    setTraceSteps([]);
    setActiveRow(null);
    setInterceptedAt(null);
    setLocalResult(null);
  };

  function toggleJumpBridge(fromTool = false) {
    if (busy) return;
    clearRunFeedback();
    const next = fromTool ? true : !jumpBridged;
    setJumpBridged(next);
    playSound(next ? 'playOsBootBeep' : 'playKeyClick');
    if (next) {
      setPolyMessage(t(copy.polyInterferenceEn[2], copy.polyInterferenceZh[2]));
      setPolyAlert('bypass');
    } else {
      setPolyMessage(t(copy.rows[2].polyQuipEn ?? '', copy.rows[2].polyQuipZh ?? ''));
      setPolyAlert('idle');
    }
    if (fromTool) {
      setSelectedTool(null);
    }
  }

  function triggerPolyLockSnapback() {
    if (busy || lockTwitching) return;
    clearRunFeedback();
    setLockTwitching(true);
    setLockRelockedFlash(false);
    playSound('playKeyClick');

    schedule(() => {
      setLockTwitching(false);
      setLockRelockedFlash(true);
      playSound('playGlitch');
      setPolyMessage(t(copy.rows[2].polyQuipEn ?? '', copy.rows[2].polyQuipZh ?? ''));
      setPolyAlert('lock');
      schedule(() => setLockRelockedFlash(false), 520);
    }, 360);
  }

  function handlePatchableRowAction(rowIndex: 0 | 1 | 3) {
    if (busy) return;

    // If ^ JUMP is armed and user clicks Row 01, bridge Row 02 (01 -> 03)
    if (selectedTool === 'BYPASS_LOCK' && rowIndex === 1) {
      toggleJumpBridge(true);
      return;
    }

    clearRunFeedback();
    playSound('playKeyClick');

    let nextLane: Route;
    let nextTag: RowPatchTag = rowTags[rowIndex];

    if (selectedTool === 'REDIRECT_RIGHT') {
      nextLane = 'B';
      nextTag = 'SHIFT';
      setSelectedTool(null);
    } else if (selectedTool === 'INVERT_GATE') {
      nextLane = flipRoute(gates[rowIndex]);
      nextTag = 'FLIP';
      setSelectedTool(null);
    } else {
      nextLane = flipRoute(gates[rowIndex]);
      nextTag = nextLane === 'B' ? 'SHIFT' : null;
    }

    setGates((prev) => ({ ...prev, [rowIndex]: nextLane }));
    setRowTags((prev) => ({ ...prev, [rowIndex]: nextTag }));

    if (rowIndex === 1) {
      if (nextLane === 'B') {
        setPolyMessage(t(copy.polyInterferenceEn[0], copy.polyInterferenceZh[0]));
        setPolyAlert('notice');
      } else {
        setPolyMessage(t(copy.rows[1].polyQuipEn ?? '', copy.rows[1].polyQuipZh ?? ''));
        setPolyAlert('idle');
      }
    }
  }

  function handleLockRowClick() {
    if (busy) return;
    if (selectedTool === 'BYPASS_LOCK') {
      toggleJumpBridge(true);
      return;
    }
    triggerPolyLockSnapback();
  }

  function computeTrace(): {
    steps: TraceStep[];
    finalRoute: Route;
    interceptRow: 2 | 3 | null;
  } {
    const steps: TraceStep[] = [];

    // Row 00: INGEST [80-404]
    let lane: Route = gates[0];
    steps.push({ row: 0, lane });

    // Row 01: APT_304 -> SEAL (or LEAK when switched right)
    lane = gates[1];
    steps.push({ row: 1, lane });

    // Row 02: [COMPLIANCE LOCK]
    let interceptRow: 2 | 3 | null = null;
    if (lane === 'B') {
      if (jumpBridged) {
        steps.push({ row: 2, lane: 'B', jumped: true });
      } else {
        lane = 'A';
        interceptRow = 2;
        steps.push({ row: 2, lane: 'A', deflected: true });
      }
    } else {
      steps.push({ row: 2, lane: 'A' });
    }

    // Row 03: SCRUB 80-11-14 -> +2 CR
    // Downstream scrub gate: if packet is on LEAK ('B') and gate is 'A', scrubs it back to SEAL ('A').
    // Cannot conjure LEAK from SEAL if packet was already on SEAL.
    if (lane === 'B' && gates[3] === 'A') {
      lane = 'A';
      interceptRow = 3;
      steps.push({ row: 3, lane: 'A', scrubbed: true });
    } else {
      steps.push({ row: 3, lane });
    }

    // Row 04: EXIT -> [SEAL | LEAK]
    steps.push({ row: 4, lane });

    return { steps, finalRoute: lane, interceptRow };
  }

  function commitRoute(route: Route) {
    const feedback =
      route === 'A'
        ? t(copy.outcomeSealAEn, copy.outcomeSealAZh)
        : t(copy.outcomeLeakBEn, copy.outcomeLeakBZh);
    setLocalResult(route);
    setInterceptedAt(null);
    setPolyMessage(feedback);
    setPolyAlert(route === 'B' ? 'bypass' : 'idle');
    playSound(route === 'A' ? 'playOsBootBeep' : 'playGlitch');
    onResolveRoute?.(route, feedback);
  }

  function handleRun() {
    if (busy) return;
    clearTimers();
    clearRunFeedback();
    setSelectedTool(null);
    setRunning(true);

    const { steps, finalRoute, interceptRow } = computeTrace();

    steps.forEach((step, idx) => {
      schedule(() => {
        setActiveRow(step.row);
        setTraceSteps((prev) => [...prev, step]);

        if (step.row === 0) {
          playSound('playOsBootBeep');
        } else if (step.deflected) {
          playSound('playGlitch');
          setLockRelockedFlash(true);
          setPolyMessage(t(copy.polyInterferenceEn[1], copy.polyInterferenceZh[1]));
          setPolyAlert('lock');
          schedule(() => setLockRelockedFlash(false), 500);
        } else if (step.jumped) {
          playSound('playOsBootBeep');
          setPolyMessage(t(copy.polyInterferenceEn[2], copy.polyInterferenceZh[2]));
          setPolyAlert('bypass');
        } else if (step.scrubbed) {
          playSound('playGlitch');
          setPolyMessage(
            t(
              'Poly: Row 03 scrub gate returned packet to SEAL_VAULT.',
              'Poly：第 03 行抹除闸门已将数据包拨回封存轨道。'
            )
          );
          setPolyAlert('notice');
        } else {
          playSound('playKeyClick');
        }
      }, idx * STEP_MS);
    });

    schedule(() => {
      setRunning(false);
      setActiveRow(null);

      // If player routed right and got deflected at Row 02 or scrubbed at Row 03,
      // show the interception clearly without permanently locking them out of LEAK.
      if (finalRoute === 'A' && interceptRow !== null) {
        setInterceptedAt(interceptRow);
        playSound('playGlitch');
        return;
      }

      commitRoute(finalRoute);
    }, (steps.length - 1) * STEP_MS + FINALIZE_DELAY_MS);
  }

  function handleReset() {
    if (busy) return;
    clearTimers();
    setGates({ 0: 'A', 1: 'A', 3: 'A' });
    setRowTags({ 0: null, 1: null, 3: null });
    setJumpBridged(false);
    setLockTwitching(false);
    setLockRelockedFlash(false);
    setSelectedTool(null);
    clearRunFeedback();
    setPolyMessage(t(copy.rows[1].polyQuipEn ?? '', copy.rows[1].polyQuipZh ?? ''));
    setPolyAlert('idle');
    playSound('playKeyClick');
  }

  const getStepForRow = (rowIndex: number): TraceStep | undefined =>
    displayTrace.find((s) => s.row === rowIndex);

  const exitStep = getStepForRow(4);
  const resolvedBanner =
    settled === 'A'
      ? t(copy.outcomeSealAEn, copy.outcomeSealAZh)
      : settled === 'B'
        ? t(copy.outcomeLeakBEn, copy.outcomeLeakBZh)
        : null;

  const statusText = running
    ? t(
        `TRACING PACKET [80-404] · ROW 0${activeRow ?? 0}`,
        `正在追踪数据包 [80-404] · 第 0${activeRow ?? 0} 行`
      )
    : resolvedBanner ?? polyMessage;

  return (
    <section
      className="rule-patch"
      data-testid="rule-patch-app"
      lang={lang}
      data-route={settled ?? undefined}
      data-running={running}
    >
      {/* Top Hardware Chassis Header + Patch Module Rack */}
      <header className="rp-header">
        <div className="rp-header__id">
          <div className="rp-header__top">
            <span className="rp-packet-badge">80-404</span>
            <span className="rp-packet-title">
              {t(copy.packetLabelEn, copy.packetLabelZh)}
            </span>
          </div>
          <div className="rp-header__sub">
            {t(copy.headerBannerEn, copy.headerBannerZh)}
          </div>
        </div>

        <div
          className="rp-rack"
          role="toolbar"
          aria-label={t('Patch modules', '补丁模块')}
        >
          <span className="rp-rack__label">{t('PATCHES', '跳线模块')}</span>
          {copy.patchTools.map((tool) => {
            const active = selectedTool === tool.id;
            const isJump = tool.id === 'BYPASS_LOCK';
            return (
              <button
                key={tool.id}
                type="button"
                className={`rp-tool ${active ? 'rp-tool--armed' : ''} ${
                  isJump ? 'rp-tool--jump' : ''
                }`}
                disabled={busy}
                aria-pressed={active}
                title={t(tool.descEn, tool.descZh)}
                onClick={() => {
                  playSound('playKeyClick');
                  setSelectedTool((prev) => (prev === tool.id ? null : tool.id));
                }}
              >
                <span className="rp-led" aria-hidden="true" />
                <span className="rp-tool__code">
                  {t(tool.labelEn, tool.labelZh)}
                </span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main 5-Line Institutional CRT Patchbay */}
      <div
        className="rp-board"
        data-tool={selectedTool ?? 'none'}
        data-jump={displayJump}
      >
        {/* Column Header */}
        <div className="rp-board__head" aria-hidden="true">
          <span className="rp-col-label">
            {t('LINE · MACRO INSTRUCTION', '行号 · 路由指令')}
          </span>
          <div className="rp-matrix-head">
            <span className="rp-rail-title rp-rail-title--seal">
              ■ {t('SEAL', '封存')}
            </span>
            <span className="rp-rail-title rp-rail-title--gate">
              {t('GATE / JUMPER', '闸门 / 跳线')}
            </span>
            <span className="rp-rail-title rp-rail-title--leak">
              {t('LEAK', '外泄')} ■
            </span>
          </div>
        </div>

        {/* 5 Patchbay Rows (00..04) */}
        <div className="rp-rows">
          {copy.rows.map((row) => {
            const step = getStepForRow(row.rowIndex);
            const isActive = activeRow === row.rowIndex;
            const isLockRow = row.rowIndex === 2;
            const isExitRow = row.rowIndex === 4;
            const isGateRow =
              row.rowIndex === 0 || row.rowIndex === 1 || row.rowIndex === 3;

            const gateLane: Route | null = isGateRow
              ? displayGates[row.rowIndex as 0 | 1 | 3]
              : isLockRow
                ? 'A'
                : null;

            const rowTag = isGateRow
              ? rowTags[row.rowIndex as 0 | 1 | 3]
              : null;

            const sealLit = step?.lane === 'A';
            const leakLit = step?.lane === 'B';
            const packetOnSeal =
              (isActive && step?.lane === 'A') ||
              (!running && isExitRow && exitStep?.lane === 'A');
            const packetOnLeak =
              (isActive && step?.lane === 'B') ||
              (!running && isExitRow && exitStep?.lane === 'B');

            const isToolTarget =
              !busy &&
              ((selectedTool === 'BYPASS_LOCK' && (isLockRow || row.rowIndex === 1)) ||
                ((selectedTool === 'REDIRECT_RIGHT' ||
                  selectedTool === 'INVERT_GATE') &&
                  isGateRow));

            return (
              <div
                key={row.rowIndex}
                className={[
                  'rp-row',
                  isLockRow ? 'rp-row--lock' : '',
                  isExitRow ? 'rp-row--exit' : '',
                  isActive ? 'rp-row--active' : '',
                  step?.deflected ? 'rp-row--deflected' : '',
                  step?.jumped ? 'rp-row--jumped' : '',
                  isToolTarget ? 'rp-row--target' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                data-row={row.rowIndex}
                onClick={
                  isToolTarget
                    ? () => {
                        if (isLockRow) {
                          handleLockRowClick();
                        } else if (isGateRow) {
                          handlePatchableRowAction(row.rowIndex as 0 | 1 | 3);
                        }
                      }
                    : undefined
                }
              >
                {/* Left: Status LED + Macro Code */}
                <div className="rp-row__code">
                  <span
                    className={[
                      'rp-row__led',
                      sealLit ? 'rp-row__led--seal' : '',
                      leakLit ? 'rp-row__led--leak' : '',
                      step?.deflected ? 'rp-row__led--alert' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    aria-hidden="true"
                  />
                  <span className="rp-row__text">
                    {t(row.codeEn, row.codeZh)}
                  </span>

                  {isGateRow && gateLane === 'B' && (
                    <span className="rp-inline-tag rp-inline-tag--leak">
                      {rowTag === 'FLIP'
                        ? t('<> RIGHT', '<> 右轨')
                        : t('>> RIGHT', '>> 右轨')}
                    </span>
                  )}

                  {isLockRow && displayJump && (
                    <span className="rp-inline-tag rp-inline-tag--jump">
                      {t('^ JUMPED 01→03', '^ 已跨过 01→03')}
                    </span>
                  )}

                  {isLockRow && !displayJump && (lockRelockedFlash || step?.deflected) && (
                    <span className="rp-inline-tag rp-inline-tag--alert">
                      {t('POLY LOCK', 'POLY 锁止')}
                    </span>
                  )}
                </div>

                {/* Right: Two Vertical Bus Rails + Tactile Gate / Jumper Bay */}
                <div className="rp-matrix">
                  {/* LEFT RAIL: SEAL */}
                  <div
                    className={`rp-rail rp-rail--seal ${
                      sealLit ? 'rp-rail--lit' : ''
                    }`}
                  >
                    <span className="rp-rail__line" aria-hidden="true" />
                    <span className="rp-rail__node" aria-hidden="true" />
                    {packetOnSeal && (
                      <span className="rp-packet-dot rp-packet-dot--seal">
                        80-404
                      </span>
                    )}
                  </div>

                  {/* CENTER: GATE SWITCH / LOCK + JUMPER / EXIT PORTS */}
                  <div className="rp-bay">
                    {isGateRow && gateLane && (
                      <div className="rp-gate-wrap" data-lane={gateLane}>
                        <span
                          className={`rp-tap rp-tap--left ${
                            gateLane === 'A' ? 'rp-tap--on' : ''
                          }`}
                          aria-hidden="true"
                        />
                        <button
                          type="button"
                          className={`rp-switch ${
                            gateLane === 'B'
                              ? 'rp-switch--right'
                              : 'rp-switch--left'
                          }`}
                          disabled={busy}
                          aria-pressed={gateLane === 'B'}
                          aria-label={t(
                            `Toggle row 0${row.rowIndex} gate`,
                            `切换第 0${row.rowIndex} 行闸门`
                          )}
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePatchableRowAction(row.rowIndex as 0 | 1 | 3);
                          }}
                        >
                          <span className="rp-switch__dir">
                            {gateLane === 'A' ? '<<' : '>>'}
                          </span>
                          <span className="rp-switch__lbl">
                            {gateLane === 'A'
                              ? t('SEAL', '封存')
                              : t('LEAK', '外泄')}
                          </span>
                        </button>
                        <span
                          className={`rp-tap rp-tap--right ${
                            gateLane === 'B' ? 'rp-tap--on' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                    )}

                    {isLockRow && (
                      <div className="rp-lock-wrap">
                        <span
                          className={`rp-tap rp-tap--left ${
                            !displayJump ? 'rp-tap--on' : ''
                          }`}
                          aria-hidden="true"
                        />
                        <button
                          type="button"
                          className={`rp-lock-btn ${
                            lockTwitching ? 'rp-lock-btn--twitch' : ''
                          } ${lockRelockedFlash ? 'rp-lock-btn--snap' : ''} ${
                            displayJump ? 'rp-lock-btn--bypassed' : ''
                          }`}
                          disabled={busy}
                          aria-label={t(
                            'Compliance lock on row 02',
                            '第 02 行合规宏锁'
                          )}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLockRowClick();
                          }}
                        >
                          {lockTwitching
                            ? '>> ?'
                            : t('LOCK <<', '锁止 <<')}
                        </button>

                        <button
                          type="button"
                          className={`rp-jump-socket ${
                            displayJump ? 'rp-jump-socket--installed' : ''
                          } ${
                            selectedTool === 'BYPASS_LOCK' && !busy
                              ? 'rp-jump-socket--armed'
                              : ''
                          }`}
                          disabled={busy}
                          aria-pressed={displayJump}
                          aria-label={t(
                            'Attach ^ JUMP bridge over row 02',
                            '在第 02 行安装 ^ 越过跳线'
                          )}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleJumpBridge(false);
                          }}
                        >
                          {displayJump
                            ? t('^ JUMP ON', '^ 已跨接')
                            : t('+ ^ JUMP', '+ ^ 越过')}
                        </button>
                        <span
                          className={`rp-tap rp-tap--right ${
                            displayJump ? 'rp-tap--jump' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                    )}

                    {isExitRow && (
                      <div className="rp-exit-ports">
                        <div
                          className={`rp-port rp-port--seal ${
                            exitStep?.lane === 'A' ? 'rp-port--active' : ''
                          }`}
                          data-selected={exitStep?.lane === 'A'}
                        >
                          <span className="rp-port__led" aria-hidden="true" />
                          <span>{t(copy.leftPortLabelEn, copy.leftPortLabelZh)}</span>
                        </div>
                        <div
                          className={`rp-port rp-port--leak ${
                            exitStep?.lane === 'B' ? 'rp-port--active' : ''
                          }`}
                          data-selected={exitStep?.lane === 'B'}
                        >
                          <span className="rp-port__led" aria-hidden="true" />
                          <span>{t(copy.rightPortLabelEn, copy.rightPortLabelZh)}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* RIGHT RAIL: LEAK */}
                  <div
                    className={`rp-rail rp-rail--leak ${
                      leakLit ? 'rp-rail--lit' : ''
                    } ${isLockRow && displayJump ? 'rp-rail--bridged' : ''} ${
                      isLockRow && !displayJump ? 'rp-rail--blocked' : ''
                    }`}
                  >
                    <span className="rp-rail__line" aria-hidden="true" />
                    {isLockRow && displayJump && (
                      <span
                        className={`rp-bridge-arc ${
                          step?.jumped ? 'rp-bridge-arc--lit' : ''
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <span className="rp-rail__node" aria-hidden="true" />
                    {packetOnLeak && (
                      <span className="rp-packet-dot rp-packet-dot--leak">
                        80-404
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Deadpan Poly Compliance Toast + Tactile Controls */}
      <footer className="rp-footer">
        <div
          className={`rp-poly-toast rp-poly-toast--${polyAlert}`}
          role="status"
          aria-live="polite"
        >
          <span className="rp-poly-toast__badge">[MACRO_GUARD · POLY v1.4]</span>
          <span className="rp-poly-toast__msg">{statusText}</span>
        </div>

        <div className="rp-controls">
          <button
            type="button"
            className="rp-btn rp-btn--reset"
            disabled={busy}
            onClick={handleReset}
          >
            {t('↺ RESET', '↺ 重置')}
          </button>

          {interceptedAt !== null && !settled && !running && (
            <button
              type="button"
              className="rp-btn rp-btn--seal"
              onClick={() => commitRoute('A')}
            >
              {t('ACCEPT SEAL', '确认封存')}
            </button>
          )}

          <button
            type="button"
            className={`rp-btn rp-btn--run ${
              settled ? 'rp-btn--close' : ''
            }`}
            disabled={settled ? !onClose : running}
            onClick={settled ? onClose : handleRun}
          >
            {settled
              ? t('CLOSE', '关闭')
              : running
                ? t('TRACING...', '追踪中...')
                : t('▶ RUN', '▶ 运行')}
          </button>
        </div>
      </footer>
    </section>
  );
}

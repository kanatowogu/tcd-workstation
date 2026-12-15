import { useEffect, useRef, useState } from 'react';
import { V6_RULE_PATCH } from '../../../data/v6NestedGames';
import type { Language } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';
import './rulePatchApp.css';
import './rulePatchTrace.css';

export type Route = 'A' | 'B';
type Gate = 1 | 2 | 3;
type Board = Record<Gate, boolean>;
type Step = { lane: Route; event?: 'jump' | 'lock' | 'scrub' };
type Mode = 'edit' | 'trace' | 'review';
type Message = 'standard' | 'modified' | 'locked' | 'bridged' | 'scrub' | 'returned';

export interface RulePatchAppProps {
  lang: Language;
  isActive?: boolean;
  resolvedRoute?: Route | null;
  onResolveRoute?: (route: Route, feedback: string) => void;
  onClose?: () => void;
}

const factory: Board = { 1: false, 2: false, 3: false };
const retained: Board = { 1: true, 2: true, 3: true };
const toolFor = { 1: 'REDIRECT_RIGHT', 2: 'BYPASS_LOCK', 3: 'INVERT_GATE' } as const;
const isGate = (n: number): n is Gate => n === 1 || n === 2 || n === 3;

// 00 is a source, not a gate whose setting is silently overwritten by 01.
// Only 01 can divert the original. Neither a bridge nor a disabled scrubber
// can recover a packet already returned to the left rail.
function trace(board: Board): Step[] {
  const source: Step = { lane: 'A' };
  const branch: Step = { lane: board[1] ? 'B' : source.lane };
  const lock: Step = branch.lane === 'A' ? { lane: 'A' }
    : board[2] ? { lane: 'B', event: 'jump' } : { lane: 'A', event: 'lock' };
  const scrub: Step = lock.lane === 'B' && !board[3]
    ? { lane: 'A', event: 'scrub' } : { lane: lock.lane };
  return [source, branch, lock, scrub, { lane: scrub.lane }];
}

function playSound(cue: 'playKeyClick' | 'playOsBootBeep' | 'playGlitch') {
  try {
    soundEngine[cue]();
  } catch {
    // The circuit also communicates every event visually.
  }
}

function terminalX(lane: Route) { return lane === 'A' ? 20 : 80; }
function rowY(i: number) { return 10 + 20 * i; }

// One wire per instruction. The packet and the afterglow use this exact
// geometry, including the loop around Poly's right-hand fuse.
function wire(i: number, input: Route, output: Route, bridge: boolean): string {
  const a = terminalX(input), b = terminalX(output), y = rowY(i);
  if (!i) return `M${b} 2V${y}`;
  if (bridge) return 'M80 30V34L94 38V47L80 50';
  if (a === b) return `M${a} ${y - 20}V${y}`;
  const bend = a < b ? 5 : -5;
  return `M${a} ${y - 20}V${y - 13}L${a + bend} ${y - 10}H${b - bend}L${b} ${y - 7}V${y}`;
}

function PolySlip({ alert }: { alert: boolean }) {
  // 16 x 16 folded-office-slip icon, drawn on the CRT's own pixel grid.
  return <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#24142c" d="M1 0H11V1H12V2H13V3H14V4H15V16H1Z" />
    <path fill="#fffbe4" d="M2 1H10V5H14V15H2Z" />
    <path fill="#55afd3" d="M11 1V4H14ZM2 12H3V14H13V15H2Z" />
    <path fill="#24142c" d="M4 6H6V9H4ZM10 6H12V9H10Z" />
    <path fill="#ef8666" d="M3 9H5V10H3ZM11 9H13V10H11Z" />
    <path fill="#24142c" d={alert ? 'M5 11H11V12H5Z' : 'M5 10H6V11H10V10H11V12H5Z'} />
  </svg>;
}

export function RulePatchApp({ lang, isActive = true, resolvedRoute, onResolveRoute, onClose }: RulePatchAppProps) {
  const copy = V6_RULE_PATCH;
  const t = (en: string, zh: string) => lang === 'zh' ? zh : en;
  const [board, setBoard] = useState<Board>(factory);
  const [mode, setMode] = useState<Mode>('edit');
  const [row, setRow] = useState(-1);
  const [notice, setNotice] = useState<Message>('standard');
  const [result, setResult] = useState<Route | null>(null);
  const committed = useRef(false);
  const settled = resolvedRoute ?? result;
  const restored = Boolean(resolvedRoute && !result);
  const display = restored ? settled === 'B' ? retained : factory : board;
  const steps = trace(display);
  const output = steps[4].lane;
  const running = !settled && mode === 'trace';
  const review = !settled && mode === 'review';
  const busy = !isActive || running || !!settled;
  const current = settled || review ? 4 : row;
  const fault = steps.findIndex(step => step.event === 'lock' || step.event === 'scrub');
  const stopped = fault > 0 && current >= fault;
  const reviewFault = review && stopped;

  // Store elapsed time outside React so losing CRT focus, opening the Start menu,
  // or switching languages doesn't queue callbacks or skip an instruction.
  const cursor = useRef({ row: -1, ms: 0 });
  const packet = useRef<HTMLSpanElement>(null);
  const lines = useRef<(SVGPathElement | null)[]>([]);
  useEffect(() => {
    if (!running || !isActive) return;
    let frame = 0;
    let last = 0;
    let blurred = false;
    const run = trace(board);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lengths = lines.current.map(path => path?.getTotalLength() ?? 0);
    const playback = cursor.current;
    function tick(now: number) {
      frame = 0;
      if (document.hidden || blurred) return;
      const dt = last ? Math.min(80, Math.max(0, now - last)) : 0;
      last = now;
      if (playback.row === -1) {
        playback.row = 0;
        setRow(0);
        playSound('playOsBootBeep');
      }
      const i = playback.row;
      const event = run[i].event;
      const duration = i === 0 ? 240 : i === 4 ? 350 : event ? 620 : 425;
      playback.ms += dt;
      const fraction = Math.min(1, playback.ms / duration);
      const distance = reduced ? 1 : Math.min(1, fraction / .83);
      const path = lines.current[i];
      if (path && packet.current) {
        const point = path.getPointAtLength(distance * lengths[i]);
        packet.current.style.left = point.x + '%';
        packet.current.style.top = point.y + '%';
        path.style.strokeDashoffset = String(1 - distance);
      }
      if (fraction === 1) {
        if (i === 4) {
          setMode('review');
          playSound('playOsBootBeep');
          return;
        }
        playback.row++;
        playback.ms = 0;
        const next = run[i + 1];
        setRow(i + 1);
        if (next.event === 'lock' || next.event === 'scrub') {
          setNotice(next.event === 'lock' ? 'returned' : 'scrub');
          playSound('playGlitch');
        } else if (next.event === 'jump') {
          setNotice('bridged');
          playSound('playOsBootBeep');
        } else {
          playSound('playKeyClick');
        }
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      if (!document.hidden && !blurred) frame = requestAnimationFrame(tick);
    }
    const blur = () => { blurred = true; sync(); };
    const focus = () => { blurred = false; sync(); };
    sync();
    window.addEventListener('blur', blur);
    window.addEventListener('focus', focus);
    document.addEventListener('visibilitychange', sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('blur', blur);
      window.removeEventListener('focus', focus);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [running, isActive, board]);

  function edit(gate?: Gate) {
    if (busy) return;
    const next = gate ? { ...board, [gate]: !board[gate] } : factory;
    setMode('edit');
    setRow(-1);
    setBoard(next);
    setNotice(gate === 2 ? next[2] ? 'bridged' : 'locked' : next[1] ? 'modified' : 'standard');
    playSound(gate === 2 && next[2] ? 'playOsBootBeep' : 'playKeyClick');
  }

  function preview() {
    if (busy) return;
    cursor.current = { row: -1, ms: 0 };
    setRow(-1);
    setMode('trace');
    setNotice(board[1] ? 'modified' : 'standard');
  }

  function outcome(route: Route) {
    return route === 'A' ? t(copy.outcomeSealAEn, copy.outcomeSealAZh) : t(copy.outcomeLeakBEn, copy.outcomeLeakBZh);
  }

  function commit() {
    if (busy || !review || committed.current) return;
    committed.current = true;
    setResult(output);
    playSound(output === 'A' ? 'playOsBootBeep' : 'playGlitch');
    onResolveRoute?.(output, outcome(output));
  }

  const quip = (i: 1 | 2) => t(copy.rows[i].polyQuipEn ?? '', copy.rows[i].polyQuipZh ?? '');
  const interference = (i: number) => t(copy.polyInterferenceEn[i], copy.polyInterferenceZh[i]);
  const poly = settled ? outcome(settled)
    : notice === 'returned' ? interference(1)
    : notice === 'scrub' ? t('Poly: Row 03 scrub gate returned packet to SEAL_VAULT.', 'Poly：第 03 行抹除闸门已将数据包拨回封存轨道。')
    : notice === 'bridged' && display[1] ? interference(2)
    : notice === 'locked' ? quip(2)
    : notice === 'modified' ? interference(0) : quip(1);
  const heading = [
    t('INGEST', '接收原件'),
    t('APT_304', '304 室'),
    t('POLY LOCK', '合规贴纸锁'),
    t('SCRUB 80-11-14', '抹除 80-11-14'),
    t('EXIT', '出口'),
  ];
  const detail = [
    t('80-404  /  IN', '80-404  /  进线'),
    display[1] ? t('Divert right', '转入右轨') : t('Keep left', '留在左轨'),
    display[2] ? t('Bridge 01 → 03', '跨接 01 → 03') : t('Return leaks to left', '外泄件退回左轨'),
    display[3] ? t('Pass through', '原轨直通') : t('Erase → +2 CR', '抹除 → +2 工分'),
    current < 4 ? t('Awaiting packet', '等待数据包') : output === 'A' ? t('SEAL  /  +2 CR', '封存  /  +2 工分') : t('LEAK  /  KEEP', '外泄  /  保留'),
  ];
  const hint = settled ? t('CONFIRMED', '已确认')
    : running ? t('TEST ONLY', '预演中')
    : reviewFault ? (fault === 2 ? t('02 intercepted · Try JUMP', '02 拦截 · 可尝试越过') : t('03 scrubbed · Try FLIP', '03 抹除 · 可尝试翻转'))
    : review ? t('Edit or confirm once', '可调整 · 确认后锁定')
    : t('Set switches · Test freely', '拨动开关 · 可反复预演');

  return <section className="rule-patch rp-console" data-testid="rule-patch-app" lang={lang}
    data-route={settled ?? undefined} data-running={running} data-mode={settled ? 'filed' : mode}>
    <header className="rpc-case">
      <div>
        <strong>{t(copy.packetLabelEn, copy.packetLabelZh)}</strong>
        <span>{t(copy.headerBannerEn, copy.headerBannerZh)}</span>
      </div>
      <div className="rpc-mode">
        <b>{running ? '0' + Math.max(0, current) : settled ? '✓' : '▶'}</b>
        <strong>{hint}</strong>
      </div>
    </header>

    <div className="rpc-plate">
      <div className="rpc-column-heads">
        <span>{t('LINE / INSTRUCTION', '行号 / 指令')}</span>
        <div className="rpc-rails">
          <span>{t(copy.leftPortLabelEn, copy.leftPortLabelZh)}</span>
          <span>{t(copy.rightPortLabelEn, copy.rightPortLabelZh)}</span>
        </div>
        <span>{t('PATCH', '行内开关')}</span>
      </div>
      <div className="rpc-rows">
        {copy.rows.map(({ rowIndex: i }) => {
          const step = steps[i];
          const seen = current >= i;
          const faulted = stopped && fault === i;
          const tool = isGate(i) ? copy.patchTools.find(p => p.id === toolFor[i]) : undefined;
          const title = tool && t(tool.labelEn, tool.labelZh).replace(/^[<>^ ]+/, '');
          const instruction = <>
            <span className="rpc-instruction">
              <b className="rpc-line">{'0' + i}</b>
              <span><strong>{heading[i]}</strong><small>{detail[i]}</small></span>
            </span>
            <span className="rpc-readout" aria-hidden="true">
              {faulted && <b className="rpc-intercept">{i === 2 ? t('LOCK', '拦截') : t('SCRUB', '抹除')}</b>}
              {seen && step.event === 'jump' && <b className="rpc-jumped">{t('BYPASS', '跨接')}</b>}
              {seen && i === 4 && <b className="rpc-out" data-lane={output}>{output === 'A' ? '◀' : '▶'}</b>}
            </span>
          </>;
          const rowClass = 'rpc-row' + (faulted ? ' rpc-fault' : '')
            + (running && current === i ? ' rpc-active' : '');
          return isGate(i) && tool ? (
            <button type="button" className={rowClass} key={i} data-row={i} data-tool={tool.id}
              data-guide={reviewFault && fault === i || undefined}
              disabled={busy} aria-pressed={display[i]}
              title={t(tool.descEn, tool.descZh)} onClick={() => edit(i)}>
              {instruction}
              <span className="rpc-module">
                <span className="rpc-toggle" aria-hidden="true"><i /></span>
                {title}
              </span>
            </button>
          ) : (
            <div className={rowClass} key={i} data-row={i}>
              {instruction}
              <span className="rpc-fixed">
                {i === 0 ? t('SOURCE', '固定进线')
                  : settled ? t('CONFIRMED', '已确认')
                  : current === 4 ? t('TEST', '预演结果') : '—'}
              </span>
            </div>
          );
        })}

        <div className="rpc-circuit" aria-hidden="true">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
            <g stroke="#365349" strokeWidth=".55" strokeDasharray="1.2 1.45">
              <path d="M20 2V90M80 10V90" />
            </g>
            {/* Dim conductors describe the installed hardware even if the
                packet never reaches the right rail. */}
            <g stroke="#738e7f" strokeWidth=".55">
              <path d={wire(1, 'A', display[1] ? 'B' : 'A', false)} />
              <path d={wire(2, 'B', display[2] ? 'B' : 'A', display[2])} />
              <path d={wire(3, 'B', display[3] ? 'B' : 'A', false)} />
              <path d="M20 30V90M80 70V90" />
            </g>
            {steps.map((step, i) => <path key={i} ref={el => { lines.current[i] = el; }}
              d={wire(i, steps[i - 1]?.lane ?? 'A', step.lane, step.event === 'jump')}
              stroke={step.lane === 'A' ? 'var(--rp-seal)' : 'var(--rp-leak)'}
              strokeWidth="1.15" pathLength={1} strokeDasharray="1 1"
              style={{ strokeDashoffset: current > i || current === i && !running ? 0 : 1 }} />)}
          </svg>
          {steps.map((step, i) => (['A', 'B'] as const).map(lane =>
            <i key={i + lane} className="rpc-terminal"
              data-lit={step.lane === lane && (i < current || !running && i === current) ? lane : undefined}
              style={{ left: terminalX(lane) + '%', top: rowY(i) + '%' }} />))}
          <span className="rpc-fuse" data-open={display[2]}>{display[2] ? '⌒' : '×'}</span>
          {running && <span ref={packet} className="rpc-packet" />}
        </div>
      </div>
    </div>

    <footer className="rpc-footer">
      <div className="rpc-poly" data-warning={reviewFault} role="status" aria-live="polite">
        <PolySlip alert={stopped} />
        <span>{poly}</span>
      </div>
      <div className="rpc-controls">
        {!settled && <>
          <button type="button" className="rp-btn rp-btn--reset" disabled={busy} onClick={() => edit()}>
            {t('↺ RESET', '↺ 重置')}
          </button>
          <button type="button" className="rp-btn rp-btn--run" disabled={busy} onClick={preview}>
            {running ? t('TESTING', '预演中') : review ? t('▶ RETEST', '▶ 重演') : t('▶ TEST', '▶ 预演')}
          </button>
        </>}
        {review && <button type="button" className="rp-btn rpc-commit" data-lane={output}
          disabled={busy} onClick={commit}>
          {output === 'A' ? t('CONFIRM SEAL', '确认封存') : t('CONFIRM LEAK', '确认外泄')}
        </button>}
        {settled && <button type="button" className="rp-btn rp-btn--close" disabled={!isActive || !onClose} onClick={onClose}>
          {t('CLOSE', '关闭')}
        </button>}
      </div>
    </footer>
  </section>;
}

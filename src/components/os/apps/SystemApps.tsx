import React, { useEffect, useRef, useState } from 'react';
import { getCampaignScript } from '../../../data/campaignScript';
import { getV5Script, type V5CalibrationChannel } from '../../../data/v5EndingsAndSetpieces';
import { ActStage, Language } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';

export function RecycleBinApp({ lang, actStage }: { lang: Language; actStage: ActStage }) {
  const [contents, setContents] = useState<'original' | 'empty' | 'returned'>('original');
  useEffect(() => {
    if (contents !== 'empty' || actStage < 2) return;
    const timer = window.setTimeout(() => setContents('returned'), 1750);
    return () => window.clearTimeout(timer);
  }, [contents, actStage]);
  const files = lang === 'zh'
    ? ['诺拉_克拉拉_2582.bak', '双眼已移除.tmp', '值班_1096.log']
    : ['nora_clara_2582.bak', 'eyes_removed.tmp', 'shift_1096.log'];
  const slips = getCampaignScript(lang).pneumaticSlips;
  return <div className="os-recycle">
    <div className="os-recycle-toolbar">
      <span>{lang === 'zh' ? '回收站' : 'Recycle Bin'}</span>
      <button type="button" className="os-retro-btn" onClick={() => { soundEngine.playKeyClick(); setContents('empty'); }}>
        {lang === 'zh' ? '清空' : 'Empty'}
      </button>
    </div>
    {contents === 'original' && actStage >= 2 && <div className="os-doc-pre"><p>{actStage === 2 ? slips.excessive_redaction.stage2AbnormalText : slips.excessive_redaction.stage3ColdText}</p></div>}
    {contents === 'empty' && <p className="os-doc-pre">{lang === 'zh' ? '回收站为空。' : 'Recycle Bin is empty.'}</p>}
    {contents === 'returned' && <ul className="os-doc-pre">{files.map(file => <li key={file}>{file}</li>)}</ul>}
  </div>;
}
const BULKHEAD_HOLD_MS = 12_000;

function playCalibrationSound(audio: AudioContext, output: AudioNode, channel: V5CalibrationChannel) {
  const now = audio.currentTime;
  const tone = (frequency: number, start: number, duration: number, volume: number, type: OscillatorType = 'sine') => {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain).connect(output);
    oscillator.start(start);
    oscillator.stop(start + duration);
  };

  if (channel.mood !== 'dread_spike') {
    tone(channel.targetFreqHz, now, 1.65, 0.11);
    tone(channel.targetFreqHz * 2, now, 1.35, 0.035);
    return;
  }

  const duration = BULKHEAD_HOLD_MS / 1000;
  const buffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const breath = audio.createBufferSource();
  const throat = audio.createBiquadFilter();
  const envelope = audio.createGain();
  breath.buffer = buffer;
  breath.loop = true;
  throat.type = 'bandpass';
  throat.frequency.setValueAtTime(410, now);
  throat.Q.value = 3;
  envelope.gain.setValueAtTime(0, now);
  for (const time of [0, 3.2, 6.4, 9.6]) {
    envelope.gain.linearRampToValueAtTime(0.19, now + time + 0.65);
    envelope.gain.linearRampToValueAtTime(0.03, now + time + 1.25);
    envelope.gain.linearRampToValueAtTime(0.11, now + time + 1.7);
    envelope.gain.linearRampToValueAtTime(0.005, now + time + 2.3);
    throat.frequency.linearRampToValueAtTime(720, now + time + 0.65);
    throat.frequency.linearRampToValueAtTime(260, now + time + 2);
  }
  breath.connect(throat).connect(envelope).connect(output);
  breath.start(now);
  breath.stop(now + duration);
  for (const time of [2.35, 4.75, 5.08, 7.6, 10.45, 10.78, 11.55]) {
    tone(79, now + time, 0.21, 0.18, 'triangle');
    tone(142, now + time, 0.09, 0.06);
  }
  tone(660, now + duration, 0.3, 0.08, 'triangle');
  tone(880, now + duration + 0.11, 0.44, 0.07, 'triangle');
  tone(923, now + duration + 0.12, 0.51, 0.045);
}

function CalibrationPanel({ lang, audible }: { lang: Language; audible: boolean }) {
  const script = getV5Script(lang).setpieces.s2Calibration;
  const [channelIndex, setChannelIndex] = useState(0);
  const [frequencyOffset, setFrequencyOffset] = useState(-9);
  const [phase, setPhase] = useState(60);
  const [status, setStatus] = useState<'tuning' | 'locked' | 'nominal'>('tuning');
  const scopeRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<{ context: AudioContext; output: GainNode } | null>(null);
  const channel = script.channels[channelIndex];
  const aligned = frequencyOffset === 0 && phase === 0;
  const bulkhead = channel.mood === 'dread_spike';

  const enableAudio = () => {
    if (!audible) return;
    try {
      if (!audioRef.current) {
        const context = new AudioContext();
        const output = context.createGain();
        output.connect(context.destination);
        audioRef.current = { context, output };
      }
      if (audioRef.current.context.state === 'suspended') {
        void audioRef.current.context.resume().catch(() => {});
      }
    } catch {
      // Waveform and lock feedback also work with audio unavailable.
    }
  };

  useEffect(() => () => {
    const audio = audioRef.current;
    audioRef.current = null;
    if (audio) void audio.context.close().catch(() => {});
  }, []);

  useEffect(() => {
    if (audioRef.current) audioRef.current.output.gain.value = audible ? 1 : 0;
  }, [audible]);

  useEffect(() => {
    if (status !== 'tuning' || !aligned) return;
    const timer = window.setTimeout(() => {
      setStatus('locked');
      const audio = audioRef.current;
      if (audio?.context.state === 'running') {
        try {
          playCalibrationSound(audio.context, audio.output, channel);
        } catch {
          // Keep the alignment sequence available without audio.
        }
      }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [aligned, channel, status]);

  useEffect(() => {
    if (status !== 'locked') return;
    const timer = window.setTimeout(() => {
      if (bulkhead) {
        setStatus('nominal');
      } else {
        setFrequencyOffset(channelIndex === 0 ? 9 : -7);
        setPhase(channelIndex === 0 ? -60 : 45);
        setChannelIndex(channelIndex + 1);
        setStatus('tuning');
      }
    }, bulkhead ? BULKHEAD_HOLD_MS : 2900);
    return () => window.clearTimeout(timer);
  }, [bulkhead, channelIndex, status]);

  useEffect(() => {
    const canvas = scopeRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { width, height } = canvas;
    const start = performance.now();
    const animate = status === 'locked' && bulkhead && audible &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let lastDraw = -Infinity;
    const draw = (now: number) => {
      if (animate) frame = window.requestAnimationFrame(draw);
      if (now - lastDraw < 32) return;
      lastDraw = now;
      const elapsed = (now - start) / 1000;
      ctx.fillStyle = '#091513';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = '#253e34';
      ctx.beginPath();
      for (let x = 0; x <= width; x += 24) { ctx.moveTo(x, 0); ctx.lineTo(x, height); }
      for (let y = 0; y <= height; y += 16) { ctx.moveTo(0, y); ctx.lineTo(width, y); }
      ctx.stroke();

      const cycles = 1.5 + channel.targetFreqHz / 24;
      const drawTrace = (reference: boolean) => {
        const spike = !reference && bulkhead && status === 'locked';
        ctx.strokeStyle = reference ? '#6c9a8b' : spike ? '#ff927e'
          : status === 'nominal' ? '#94f7a5' : channel.mood === 'false_safety' ? '#ffd486' : '#9ef2ca';
        ctx.lineWidth = reference ? 2 : 2.5;
        ctx.setLineDash(reference ? [4, 4] : []);
        ctx.beginPath();
        for (let x = 0; x <= width; x += 2) {
          const t = x / width;
          const angle = t * (cycles + (reference ? 0 : frequencyOffset / 8)) * Math.PI * 2 +
            (reference ? 0 : phase * Math.PI / 180);
          let wave = Math.sin(angle) * 0.55;
          if (spike) {
            const crest = Math.exp(-Math.pow((t - 0.26 - elapsed * 0.72 % 0.56) * 19, 2));
            wave *= 0.7 + 0.4 * Math.sin(t * 15 - elapsed * 3);
            wave += Math.sin(t * 245) * crest * 0.65;
          }
          const y = height / 2 - wave * height * 0.44;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      };
      drawTrace(true);
      drawTrace(false);
    };
    draw(start);
    return () => window.cancelAnimationFrame(frame);
  }, [audible, bulkhead, channel, frequencyOffset, phase, status]);

  const frequency = channel.targetFreqHz + frequencyOffset;
  return (
    <section className="os-v5-calibration" data-testid="v5-calibration-panel" data-channel={channel.id} data-status={status}>
      <header><strong>{script.appTitle}</strong><span aria-hidden="true">{channelIndex + 1} / {script.channels.length}</span></header>
      <p>{script.subtitle}</p>
      <div className="os-v5-scope">
        <canvas ref={scopeRef} width={480} height={112} aria-hidden="true" />
        {status === 'nominal' && <strong className="os-v5-calibration-stamp">{script.finalStampTitle}</strong>}
      </div>
      <strong>{channel.label}</strong>
      {status === 'tuning' ? (
        <>
          <div className="os-v5-calibration-dials">
            <label>
              <span>{frequency} Hz</span>
              <input type="range" aria-label="Hz" min={Math.max(1, channel.targetFreqHz - 18)}
                max={channel.targetFreqHz + 18} value={frequency}
                onChange={event => { enableAudio(); setFrequencyOffset(event.currentTarget.valueAsNumber - channel.targetFreqHz); }} />
            </label>
            <label>
              <span>φ {phase}°</span>
              <input type="range" aria-label="φ" min={-180} max={180} step={15} value={phase}
                onChange={event => { enableAudio(); setPhase(event.currentTarget.valueAsNumber); }} />
            </label>
            <span className="os-v5-scope-led" data-aligned={aligned} aria-hidden="true" />
          </div>
          <p>{channel.preAlignNote}</p>
        </>
      ) : (
        <div className="os-v5-calibration-feedback" role="status">
          {status === 'locked' ? <p>{channel.lockedFeedback}</p> : <p>{script.finalStampBody}</p>}
          {(!bulkhead || status === 'nominal') && <p>{channel.polyComment}</p>}
        </div>
      )}
    </section>
  );
}

interface SysMonAppProps {
  lang: Language;
  actStage: ActStage;
  sessionSeconds: number;
  complianceScore: number;
  awarenessScore: number;
  drawerLocks: [boolean, boolean, boolean];
  calibrationAudible?: boolean;
  onDiscoverAnomaly: (key: string, subtitle?: string) => void;
}

export const SysMonApp: React.FC<SysMonAppProps> = ({
  lang,
  actStage,
  sessionSeconds,
  complianceScore,
  awarenessScore,
  drawerLocks,
  calibrationAudible = true,
  onDiscoverAnomaly,
}) => {
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  });

  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (actStage >= 4) {
      onDiscoverAnomaly(
        'sysmon_observer_detected',
        lang === 'zh'
          ? `它在监视我的屏幕分辨率（${viewport.w}×${viewport.h}）……它知道我在看它。`
          : `It is reading my exact viewport (${viewport.w}x${viewport.h})... it knows I am watching.`
      );
    }
  }, [actStage, lang, viewport.w, viewport.h, onDiscoverAnomaly]);

  const mins = String(Math.floor(sessionSeconds / 60)).padStart(2, '0');
  const secs = String(sessionSeconds % 60).padStart(2, '0');
  const isSunnyAct3 = actStage === 3;

  return (
    <div className="os-sysmon">
      <div className="os-sysmon-head">
        <span>
          {lang === 'zh'
            ? '系统监视器 · TCD-OS 2.3 内核'
            : 'SYSTEM MONITOR · TCD-OS 2.3 KERNEL'}
        </span>
        <span>
          {isSunnyAct3
            ? lang === 'zh'
              ? '状态：运行极佳 ★'
              : 'STATUS: OPTIMAL ★'
            : lang === 'zh'
            ? `班次阶段：0${actStage}`
            : `SHIFT PHASE: 0${actStage}`}
        </span>
      </div>

      {/* Utilitarian S2 Calibration widget retired in v6.0 in favor of allegorical nested games */}

      {isSunnyAct3 && (
        <div className="os-optimal-banner">
          <strong>
            {lang === 'zh'
              ? '★ 系统运行状态：极佳 — 祝您度过美好愉快的夜班！'
              : '★ ALL SYSTEMS OPTIMAL — HAVE A WONDERFUL SHIFT!'}
          </strong>
        </div>
      )}

      {actStage >= 4 && (
        <div className="os-observer-alert">
          <strong>
            {lang === 'zh'
              ? '[检测到外部观测者]'
              : '[EXTERNAL OBSERVER DETECTED]'}
          </strong>
          <span>
            {lang === 'zh'
              ? '检测到屏幕玻璃外侧存在实时观测会话'
              : 'LIVE VIEWPORT SESSION DETECTED BEYOND CRT GLASS'}
          </span>
        </div>
      )}

      <div className="os-sysmon-grid">
        <div className="os-sysmon-box">
          <div className="os-sysmon-label">
            {lang === 'zh' ? '底层挂载卷' : 'MOUNTED VOLUMES'}
          </div>
          <div className="os-sysmon-line">C:\302 .......... 640K OK</div>
          <div className="os-sysmon-line">
            {lang === 'zh' ? '档案柜' : 'FILING CABINET'} ......{' '}
            {isSunnyAct3 ? 'NEAT & TIDY' : actStage >= 4 ? 'TEMP: 36.8°C' : 'LOCKED'}
          </div>
          <div className="os-sysmon-line">
            DRAWERS .........{' '}
            {drawerLocks
              .map((locked, i) => `D${i + 1}:${locked ? 'LCK' : 'OPN'}`)
              .join(' ')}
          </div>
        </div>

        <div className="os-sysmon-box">
          <div className="os-sysmon-label">
            {isSunnyAct3
              ? lang === 'zh'
                ? '工作站显示参数'
                : 'DISPLAY TELEMETRY'
              : lang === 'zh'
              ? '外部观测遥测'
              : 'OBSERVER TELEMETRY'}
          </div>
          <div className="os-sysmon-line">
            {lang === 'zh' ? '视口分辨率' : 'VIEWPORT'}:{' '}
            <strong>
              {viewport.w} × {viewport.h} PX
            </strong>
          </div>
          <div className="os-sysmon-line">
            {lang === 'zh' ? '本次开机时长' : 'SESSION UPTIME'}:{' '}
            <strong>
              {mins}:{secs}
            </strong>
          </div>
          <div className="os-sysmon-line">
            {lang === 'zh' ? '本地时钟' : 'HOST CLOCK'}:{' '}
            <strong>{new Date().toLocaleTimeString()}</strong>
          </div>
        </div>
      </div>

      <div className="os-sysmon-box">
        <div className="os-sysmon-label">
          {lang === 'zh' ? '内存与磁带缓冲区状态' : 'MEMORY & TAPE BUFFER'}
        </div>
        <div className="os-meter-row">
          <span>{lang === 'zh' ? '基本内存 (640K)' : 'BASE MEM (640K)'}</span>
          <div className="os-meter-track">
            <div className="os-meter-fill" style={{ width: '68%' }} />
          </div>
          <span>68%</span>
        </div>
        <div className="os-meter-row">
          <span>{lang === 'zh' ? '磁带缓存 (CACHE)' : 'TAPE BUFFER'}</span>
          <div className="os-meter-track">
            <div
              className={`os-meter-fill ${actStage >= 4 ? 'awareness' : ''}`}
              style={{ width: actStage >= 4 ? '94%' : '24%' }}
            />
          </div>
          <span>{actStage >= 4 ? 'ERR' : '24%'}</span>
        </div>
      </div>
    </div>
  );
};

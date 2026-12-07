import React, { useEffect, useState } from 'react';
import { getCampaignScript } from '../../../data/campaignScript';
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
interface SysMonAppProps {
  lang: Language;
  actStage: ActStage;
  sessionSeconds: number;
  complianceScore: number;
  awarenessScore: number;
  drawerLocks: [boolean, boolean, boolean];
  onDiscoverAnomaly: (key: string, subtitle?: string) => void;
}

export const SysMonApp: React.FC<SysMonAppProps> = ({
  lang,
  actStage,
  sessionSeconds,
  complianceScore,
  awarenessScore,
  drawerLocks,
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

import React, { useEffect, useRef } from 'react';
import { ActStage, FocusTarget, Language } from '../types';
import { CASSETTE_TAPES } from '../data/cassettes';
import './avgHud.css';

const tapeTitles = new Set(Object.values(CASSETTE_TAPES).flatMap(t => [t.titleZh, t.titleEn]));

interface SubtitleHUDProps {
  lang: Language;
  actStage: ActStage;
  focusTarget: FocusTarget;
  lensBroken: boolean;
  endingARedactedCount: number;
  hoveredPropLabel: string | null;
  innerVoice: string;
  innerVoiceSource: string;
  subtitleLagging: boolean;
  brightness: number;
  onChangeBrightness: (value: number) => void;
  onToggleLang: () => void;
}

/**
 * Only show an understated brass nameplate when an external human or cassette
 * voice is speaking — never render bracketed system/workstation tags.
 */
function resolveSpeakerNameplate(source: string, lang: Language): string | null {
  const s = source.trim();
  if (!s) return null;
  const lower = s.toLowerCase();

  if (
    tapeTitles.has(s) ||
    lower.includes('cassette') ||
    lower.includes('tape') ||
    s.includes('磁带') ||
    s.includes('录音')
  ) {
    return lang === 'zh' ? '磁带录音' : 'CASSETTE';
  }

  if (lower.includes('arthur') || s.includes('亚瑟')) {
    return lang === 'zh' ? '亚瑟' : 'Arthur';
  }

  return null;
}

export const SubtitleHUD: React.FC<SubtitleHUDProps> = ({
  lang,
  focusTarget,
  lensBroken,
  hoveredPropLabel,
  innerVoice,
  innerVoiceSource,
  brightness,
  onChangeBrightness,
  onToggleLang,
}) => {
  const settingsRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      const settings = settingsRef.current;
      if (settings?.open && event.target instanceof Node && !settings.contains(event.target)) {
        settings.open = false;
      }
    };
    window.addEventListener('pointerdown', closeOutside);
    return () => window.removeEventListener('pointerdown', closeOutside);
  }, []);
  const isMonitorFocused = focusTarget === 'monitor';
  const nameplate = resolveSpeakerNameplate(innerVoiceSource, lang);
  const isTapeVoice = nameplate === '磁带录音' || nameplate === 'CASSETTE';
  const showDialogueFrame =
    Boolean(innerVoice && innerVoice.trim().length > 0) &&
    (focusTarget !== 'desk_docs' || isTapeVoice || ['external', 'desk-campaign'].includes(innerVoiceSource.trim().toLowerCase()));

  return (
    <>
      <details
        ref={settingsRef}
        className="hud-corner-gear-wrap"
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !event.currentTarget.open) return;
          event.stopPropagation();
          event.currentTarget.open = false;
          event.currentTarget.querySelector('summary')?.focus();
        }}
        onContextMenu={(event) => {
          if (!event.currentTarget.open) return;
          event.preventDefault();
          event.stopPropagation();
          event.currentTarget.open = false;
        }}
      >
        <summary className="hud-gear-btn" aria-label={lang === 'zh' ? '设置' : 'Settings'}>⚙</summary>
        <div className="hud-gear-popover desk-utility-popover">
          <label>{lang === 'zh' ? '亮度' : 'Brightness'} <input type="range" min={0.6} max={1.6} step={0.05} value={brightness} onChange={(event) => onChangeBrightness(Number(event.target.value))} /></label>
          <button type="button" onClick={onToggleLang}>{lang === 'zh' ? '切换语言' : 'Change language'}</button>
        </div>
      </details>
      {/* Concise Tactile Hover Preview Pill */}
      {!isMonitorFocused && hoveredPropLabel && (
        <div className="avg-hover-pill" aria-live="polite">
          {hoveredPropLabel}
        </div>
      )}

      {/* Retro AVG / SLG Bottom Dialogue Frame (Instant Text, Zero System Prefixes) */}
      {showDialogueFrame && (
        <div
          className={`avg-dialogue-wrap${isMonitorFocused ? ' avg-monitor-mode' : ''}${focusTarget === 'desk_docs' ? ' avg-workbench-mode' : ''}`}
          aria-live="polite"
        >
          {nameplate && (
            <div className="avg-nameplate">
              <span>{nameplate}</span>
            </div>
          )}

          <div
            className={`avg-dialogue-frame ${
              lensBroken ? 'avg-corrupted-frame' : ''
            }`}
          >
            <p className="avg-dialogue-text">{innerVoice}</p>
          </div>
        </div>
      )}
    </>
  );
};

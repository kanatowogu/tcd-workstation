import React, { useState } from 'react';
import { getNarrativeBundle } from '../data/narrativeAssets';
import { ActStage, FocusTarget, Language } from '../types';
import { soundEngine } from '../utils/soundEngine';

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
  onJumpActStage: (stage: ActStage) => void;
}

export const SubtitleHUD: React.FC<SubtitleHUDProps> = ({
  lang,
  focusTarget,
  lensBroken,
  endingARedactedCount,
  hoveredPropLabel,
  innerVoice,
  innerVoiceSource,
  subtitleLagging,
  brightness,
  onChangeBrightness,
  onToggleLang,
}) => {
  const [gearOpen, setGearOpen] = useState<boolean>(false);
  const { ui } = getNarrativeBundle(lang);
  const isMonitorFocused = focusTarget === 'monitor';
  const showCorruptedOperator = lensBroken && endingARedactedCount < 2;

  return (
    <>
      {/* Collapsed Corner Settings Gear (⚙) — HIDDEN while zoomed into CRT monitor */}
      {!isMonitorFocused && (
        <div className="hud-corner-gear-wrap">
          <button
            type="button"
            className={`hud-gear-btn ${gearOpen ? 'open' : ''}`}
            aria-label={lang === 'zh' ? '系统设置' : 'Settings'}
            onClick={() => {
              soundEngine.playKeyClick();
              setGearOpen((v) => !v);
            }}
          >
            ⚙
          </button>

          {gearOpen && (
            <div className="hud-gear-popover">
              <div
                className={`hud-operator-badge ${
                  showCorruptedOperator ? 'operator-corrupted' : ''
                }`}
              >
                {showCorruptedOperator ? ui.operatorCorrupted : ui.operatorActive}
              </div>

              <div className="hud-brightness-control">
                <span className="hud-brightness-label" aria-hidden="true">
                  {lang === 'zh' ? '亮度' : 'LUX'}
                </span>
                <input
                  type="range"
                  className="hud-brightness-slider"
                  min={0.5}
                  max={2.0}
                  step={0.05}
                  value={brightness}
                  aria-label={lang === 'zh' ? '画面亮度' : 'Scene brightness'}
                  onChange={(e) => onChangeBrightness(parseFloat(e.target.value))}
                />
                <button
                  type="button"
                  className="hud-brightness-value"
                  onDoubleClick={() => onChangeBrightness(1.2)}
                >
                  {(Number.isInteger(Math.round(brightness * 100) / 10)
                    ? brightness.toFixed(1)
                    : brightness.toFixed(2)) + 'x'}
                </button>
              </div>

              <button
                type="button"
                className="hud-lang-btn"
                onClick={() => {
                  soundEngine.playKeyClick();
                  onToggleLang();
                }}
              >
                {lang === 'zh' ? '[中文 / EN]' : '[EN / 中文]'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Bottom Hover Preview Label (Concise Prop / Tool Name on Hover) */}
      {!isMonitorFocused && hoveredPropLabel && (
        <div className="bottom-hover-preview-tag" aria-live="polite">
          {hoveredPropLabel}
        </div>
      )}

      {/* Single, Unobtrusive Bottom-Edge Subtitle Line (Hidden in Overhead Desk View) */}
      {focusTarget !== 'desk_docs' && (
        <div
          className={`single-line-subtitle-hud ${
            isMonitorFocused ? 'subtitle-monitor-mode' : ''
          } ${subtitleLagging ? 'subtitle-lag-pulse' : ''}`}
          aria-live="polite"
        >
          <span
            className={`subtitle-speaker-tag ${
              lensBroken ? 'speaker-corrupted' : ''
            }`}
          >
            [{innerVoiceSource}]
          </span>
          <span className="single-line-subtitle-text">{innerVoice}</span>
        </div>
      )}
    </>
  );
};

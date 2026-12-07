import React, { useEffect, useState } from 'react';
import { getCampaignScript } from '../data/campaignScript';
import { Language } from '../types';
import { soundEngine } from '../utils/soundEngine';
import './manualDrawer.css';

interface EmployeeManualDrawerProps {
  lang: Language;
  isOpen: boolean;
  onSetOpen: (open: boolean) => void;
  hideSpineTab?: boolean;
}

type ManualPageIndex = 0 | 1 | 2 | 3;

export const EmployeeManualDrawer: React.FC<EmployeeManualDrawerProps> = ({
  lang,
  isOpen,
  onSetOpen,
  hideSpineTab = false,
}) => {
  const [page, setPage] = useState<ManualPageIndex>(0);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        soundEngine.playManualFlip();
        onSetOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isOpen, onSetOpen]);

  const manual = getCampaignScript(lang).stage1.operatingManual;
  const diagrams = ['compare', 'chute', 'terminal', 'appendix'] as const;
  const pages = manual.sections.map(({ heading, body }, index) => ({
    num: `${index + 1} / ${manual.sections.length}`,
    heading, body: [body], diagram: diagrams[index],
    isAppendix: index === manual.sections.length - 1,
  }));
  const current = pages[page];

  return (
    <>
      {/* Left-edge exposed hardcover spine when closed (optional) */}
      {!isOpen && !hideSpineTab && (
        <button
          type="button"
          className="manual-spine-tab"
          onClick={(e) => {
            e.stopPropagation();
            soundEngine.playManualFlip();
            onSetOpen(true);
          }}
          title={lang === 'zh' ? '翻阅员工手册' : 'Open Employee Manual'}
        >
          <span className="manual-spine-band" />
          <span className="manual-spine-text">
            {lang === 'zh' ? '员工手册' : 'MANUAL'}
          </span>
          <span className="manual-spine-band" />
        </button>
      )}

      {/* Slide-out open hardcover manual */}
      {isOpen && (
        <div
          className="manual-scrim"
          onClick={(e) => {
            e.stopPropagation();
            soundEngine.playManualFlip();
            onSetOpen(false);
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            soundEngine.playManualFlip();
            onSetOpen(false);
          }}
        >
          <div
            className="manual-book-panel manual-hardcover"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="manual-book-header">
              <div>
                <div className="manual-book-code">{manual.edition}</div><div className="manual-book-title">{manual.title}</div>
              </div>
              <button
                type="button"
                className="manual-close-btn"
                onClick={() => {
                  soundEngine.playManualFlip();
                  onSetOpen(false);
                }}
              >
                ×
              </button>
            </div>

            <div className="manual-page-body">
              <div className="manual-page-num">{current.num}</div>
              <h3 className="manual-page-heading">{current.heading}</h3>

              {/* Minimal institutional line-art SVG workflow diagram */}
              <div className="manual-diagram-box">
                {current.diagram === 'compare' && (
                  <svg viewBox="0 0 280 90" width="280" height="90">
                    <rect x="20" y="10" width="84" height="70" fill="none" stroke="#2c261f" strokeWidth="2" />
                    <line x1="30" y1="26" x2="94" y2="26" stroke="#2c261f" strokeWidth="1.5" />
                    <rect x="30" y="38" width="64" height="10" fill="#181613" />
                    <line x1="30" y1="60" x2="88" y2="60" stroke="#2c261f" strokeWidth="1.5" />
                    <path d="M 116 45 L 154 45 M 148 39 L 156 45 L 148 51" fill="none" stroke="#7c2428" strokeWidth="2" />
                    <rect x="170" y="10" width="84" height="70" fill="none" stroke="#2c261f" strokeWidth="2" strokeDasharray="4 2" />
                    <line x1="180" y1="26" x2="244" y2="26" stroke="#2c261f" strokeWidth="1.5" />
                    <line x1="180" y1="43" x2="244" y2="43" stroke="#7c2428" strokeWidth="2" />
                    <line x1="180" y1="60" x2="238" y2="60" stroke="#2c261f" strokeWidth="1.5" />
                  </svg>
                )}
                {current.diagram === 'chute' && (
                  <svg viewBox="0 0 280 90" width="280" height="90">
                    <rect x="24" y="14" width="76" height="64" fill="none" stroke="#2c261f" strokeWidth="2" />
                    <rect x="66" y="8" width="44" height="24" fill="#dfd5bd" stroke="#2c261f" strokeWidth="1.8" />
                    <line x1="72" y1="16" x2="104" y2="16" stroke="#7c2428" strokeWidth="2" />
                    <path d="M 122 46 L 168 46 M 162 40 L 170 46 L 162 52" fill="none" stroke="#2c261f" strokeWidth="2" />
                    <circle cx="218" cy="45" r="26" fill="none" stroke="#2c261f" strokeWidth="2.5" />
                    <circle cx="218" cy="45" r="18" fill="#2c261f" />
                    <circle cx="244" cy="24" r="4" fill="#3a7d4a" />
                  </svg>
                )}
                {current.diagram === 'terminal' && (
                  <svg viewBox="0 0 280 90" width="280" height="90">
                    <rect x="30" y="12" width="90" height="64" fill="none" stroke="#2c261f" strokeWidth="2" />
                    <rect x="38" y="20" width="74" height="44" fill="#18221e" />
                    <line x1="46" y1="32" x2="96" y2="32" stroke="#7ec8a8" strokeWidth="2" />
                    <line x1="46" y1="44" x2="88" y2="44" stroke="#7ec8a8" strokeWidth="2" />
                    <circle cx="204" cy="40" r="22" fill="none" stroke="#2c261f" strokeWidth="2.5" />
                    <line x1="220" y1="56" x2="244" y2="78" stroke="#2c261f" strokeWidth="4" />
                    <text x="204" y="44" textAnchor="middle" fontSize="11" fontFamily="monospace" fill="#2c261f">
                      2.0x
                    </text>
                  </svg>
                )}
                {current.diagram === 'appendix' && (
                  <svg viewBox="0 0 280 90" width="280" height="90">
                    {/* Minimal calm institutional icon trio: frame, calendar 13, closed drawer */}
                    <rect x="26" y="16" width="54" height="58" fill="none" stroke="#3a332b" strokeWidth="1.8" />
                    <line x1="36" y1="40" x2="70" y2="40" stroke="#3a332b" strokeWidth="3" />
                    <rect x="113" y="16" width="54" height="58" fill="none" stroke="#3a332b" strokeWidth="1.8" />
                    <line x1="113" y1="32" x2="167" y2="32" stroke="#6f2226" strokeWidth="2" />
                    <text x="140" y="59" textAnchor="middle" fontSize="18" fontFamily="monospace" fill="#6f2226">
                      13
                    </text>
                    <rect x="200" y="16" width="54" height="58" fill="none" stroke="#3a332b" strokeWidth="1.8" />
                    <line x1="200" y1="35" x2="254" y2="35" stroke="#3a332b" strokeWidth="1.5" />
                    <line x1="200" y1="54" x2="254" y2="54" stroke="#3a332b" strokeWidth="1.5" />
                    <line x1="220" y1="64" x2="234" y2="64" stroke="#6f2226" strokeWidth="2.5" />
                  </svg>
                )}
              </div>

              {current.body.map((p, idx) => (
                <p key={idx} className="manual-paragraph">
                  {p}
                </p>
              ))}

              {current.isAppendix && (
                <div className="manual-rule-appendix-note">
                  {manual.footer}
                </div>
              )}
            </div>

            <div className="manual-book-footer">
              <button
                type="button"
                className="manual-nav-btn"
                disabled={page === 0}
                onClick={() => {
                  soundEngine.playManualFlip();
                  setPage((p) => (p > 0 ? ((p - 1) as ManualPageIndex) : p));
                }}
              >
                {lang === 'zh' ? '← 上一页' : '← Prev'}
              </button>
              <span className="manual-page-dots">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className={`manual-dot ${page === i ? 'active' : ''}`}
                  />
                ))}
              </span>
              <button
                type="button"
                className="manual-nav-btn"
                disabled={page === 3}
                onClick={() => {
                  soundEngine.playManualFlip();
                  setPage((p) => (p < 3 ? ((p + 1) as ManualPageIndex) : p));
                }}
              >
                {lang === 'zh' ? '下一页 →' : 'Next →'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

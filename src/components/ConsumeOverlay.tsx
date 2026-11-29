import React from 'react';
import { ConsumableItemId, Language } from '../types';

interface ConsumeOverlayProps {
  lang: Language;
  item: ConsumableItemId | null;
}

export const ConsumeOverlay: React.FC<ConsumeOverlayProps> = ({ lang, item }) => {
  if (!item) return null;

  const label =
    item === 'item_biscuits'
      ? lang === 'zh'
        ? '咀嚼小芦苇饼干… 微甜的粗粮味。'
        : 'Taking a bite of a Little Reed biscuit...'
      : item === 'item_mints'
      ? lang === 'zh'
        ? '含下一颗海风薄荷糖… 一阵清凉。'
        : 'Popping a Sea Breeze mint...'
      : lang === 'zh'
      ? '喝了一口猫咪罐装黑咖啡… 微苦回甘。'
      : 'Sipping Kitty Canned Coffee...';

  return (
    <div className="consume-overlay-wrap" aria-live="polite">
      <div className="consume-anim-box">
        {item === 'item_biscuits' && (
          <svg viewBox="0 0 80 60" width="80" height="60" className="consume-svg">
            <rect x="14" y="12" width="52" height="36" fill="#d8b278" stroke="#5a3b1c" strokeWidth="2.5" />
            <circle cx="28" cy="24" r="2" fill="#7a5329" />
            <circle cx="42" cy="20" r="2" fill="#7a5329" />
            <circle cx="54" cy="30" r="2" fill="#7a5329" />
            <circle cx="34" cy="36" r="2" fill="#7a5329" />
            <circle cx="62" cy="14" r="8" fill="#080706" />
          </svg>
        )}
        {item === 'item_mints' && (
          <svg viewBox="0 0 80 60" width="80" height="60" className="consume-svg">
            <circle cx="40" cy="30" r="16" fill="#dff8f2" stroke="#3b7a6c" strokeWidth="2.5" />
            <path d="M 32 30 L 48 30 M 40 22 L 40 38" stroke="#7ec8b8" strokeWidth="2.5" />
          </svg>
        )}
        {item === 'item_coffee' && (
          <svg viewBox="0 0 80 60" width="80" height="60" className="consume-svg">
            <g transform="rotate(-18 40 30)">
              <rect x="26" y="10" width="28" height="42" fill="#8c3b2b" stroke="#dfd7c8" strokeWidth="2.5" />
              <rect x="26" y="21" width="28" height="16" fill="#dfd7c8" />
              <circle cx="40" cy="29" r="5" fill="#2b1b10" />
            </g>
          </svg>
        )}
        <div className="consume-caption">{label}</div>
      </div>
    </div>
  );
};

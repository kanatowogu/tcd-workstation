import React from 'react';
import { getCampaignScript } from '../data/campaignScript';
import { ActStage, ConsumableItemId, Language } from '../types';

interface ConsumeOverlayProps {
  lang: Language;
  actStage: ActStage;
  item: ConsumableItemId | null;
}

export const ConsumeOverlay: React.FC<ConsumeOverlayProps> = ({ lang, actStage, item }) => {
  if (!item) return null;

  const { name } = getCampaignScript(lang).snacks[item];
  const spoiled = actStage === 2;

  return (
    <div className="consume-overlay-wrap" aria-live="polite">
      <div className="consume-anim-box">
        {item === 'item_biscuits' && (
          <svg viewBox="0 0 80 60" width="80" height="60" className="consume-svg">
            <rect x="14" y="12" width="52" height="36" fill={spoiled ? '#8a8b5a' : '#d8b278'} stroke="#5a3b1c" strokeWidth="2.5" />
            <circle cx="28" cy="24" r="2" fill="#7a5329" />
            <circle cx="42" cy="20" r="2" fill="#7a5329" />
            <circle cx="54" cy="30" r="2" fill="#7a5329" />
            <circle cx="34" cy="36" r="2" fill="#7a5329" />
            <circle cx="62" cy="14" r="8" fill="#080706" />
          </svg>
        )}
        {item === 'item_mints' && (
          <svg viewBox="0 0 80 60" width="80" height="60" className="consume-svg">
            <circle cx="40" cy="30" r="16" fill={spoiled ? '#b9b27b' : '#dff8f2'} stroke="#3b7a6c" strokeWidth="2.5" />
            <path d="M 32 30 L 48 30 M 40 22 L 40 38" stroke="#7ec8b8" strokeWidth="2.5" />
          </svg>
        )}
        {item === 'item_coffee' && (
          <svg viewBox="0 0 80 60" width="80" height="60" className="consume-svg">
            <g transform="rotate(-18 40 30)">
              <rect x="26" y="10" width="28" height="42" fill="#8c3b2b" stroke="#dfd7c8" strokeWidth="2.5" />
              <rect x="26" y="21" width="28" height="16" fill="#dfd7c8" />
              <circle cx="40" cy="29" r="5" fill="#2b1b10" />
              {spoiled && <path d="M26 12h8v4h5v5h-9v12h-4z M47 37h7v13h-12v-5h5z" fill="#724128" />}
            </g>
          </svg>
        )}
        <div className="consume-caption">{name}</div>
      </div>
    </div>
  );
};

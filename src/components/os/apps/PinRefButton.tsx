import type { Language } from '../../../types';

interface PinRefButtonProps {
  lang: Language;
  pinned: boolean;
  onToggle: () => void;
}

/** Retro toggle button for docking a PC reference item onto the 3D desk edge. */
export function PinRefButton({ lang, pinned, onToggle }: PinRefButtonProps) {
  return (
    <button
      type="button"
      data-testid="pin-ref-btn"
      aria-pressed={pinned}
      className={`os-retro-btn os-retro-btn--pin${pinned ? ' is-pinned' : ''}`}
      onClick={onToggle}
    >
      {pinned
        ? lang === 'zh'
          ? '✓ 已钉选'
          : '✓ Pinned'
        : lang === 'zh'
        ? '📌 钉到桌面'
        : '📌 Pin'}
    </button>
  );
}

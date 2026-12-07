import React from 'react';
import { Language } from '../types';

interface ChapterCompleteOverlayProps {
  lang: Language;
  visible: boolean;
  workCredits: number;
  approvedDossiersCount: number;
  discretionaryChoice: 'undecided' | 'kept' | 'redacted';
  onContinueExploring: () => void;
  onReplayChapter: () => void;
}

export const ChapterCompleteOverlay: React.FC<ChapterCompleteOverlayProps> = ({
  lang,
  visible,
  workCredits,
  approvedDossiersCount,
  discretionaryChoice,
  onContinueExploring,
  onReplayChapter,
}) => {
  if (!visible) return null;

  const remarkStatus =
    discretionaryChoice === 'redacted'
      ? lang === 'zh'
        ? '已涂黑（归档清除）'
        : 'Redacted'
      : discretionaryChoice === 'kept'
      ? lang === 'zh'
        ? '保留原样'
        : 'Retained'
      : lang === 'zh'
      ? '未处理'
      : 'Unfiled';

  return (
    <div
      className="ch01-complete-scrim"
      data-testid="ch01-complete-overlay"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="ch01-complete-card">
        <div className="ch01-complete-tag">
          {lang === 'zh' ? '第一章 · 终' : 'CHAPTER 01 · COMPLETE'}
        </div>
        <h2 className="ch01-complete-title">
          {lang === 'zh'
            ? '第二层抽屉已开启'
            : 'SECOND DRAWER UNLOCKED'}
        </h2>
        <p className="ch01-complete-body">
          {lang === 'zh'
            ? '黄铜密码锁在 2-8-4-7 处清脆弹开。抽屉里静静躺着一叠贴着“302-47”封签的旧档案——那是下一班才会揭晓的记录。'
            : 'The brass padlock clicks open at 2-8-4-7. Inside rests a sealed folder stamped 302-47—records that belong to the next chapter.'}
        </p>

        <div className="ch01-summary-grid">
          <div className="ch01-summary-row">
            <span>{lang === 'zh' ? '已归档卷宗' : 'Dossiers Filed'}</span>
            <strong>{approvedDossiersCount} / 3</strong>
          </div>
          <div className="ch01-summary-row">
            <span>{lang === 'zh' ? '剩余工作积分' : 'Work Credits'}</span>
            <strong>{lang === 'zh' ? `${workCredits} 积分` : `${workCredits} CR`}</strong>
          </div>
          <div className="ch01-summary-row">
            <span>{lang === 'zh' ? '亚瑟备注处置' : 'Arthur Remark'}</span>
            <strong>{remarkStatus}</strong>
          </div>
        </div>

        <div className="ch01-complete-actions">
          <button
            type="button"
            className="os-retro-btn os-btn-primary"
            onClick={onContinueExploring}
          >
            {lang === 'zh' ? '继续查看工位' : 'Continue Exploring'}
          </button>
          <button
            type="button"
            className="os-retro-btn"
            onClick={onReplayChapter}
          >
            {lang === 'zh' ? '重新开始第一章' : 'Replay Chapter 01'}
          </button>
        </div>
      </div>
    </div>
  );
};

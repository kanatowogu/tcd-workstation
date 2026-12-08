import React, { useMemo, useState } from 'react';
import { getArchiveRecordsV4 } from '../../../data/archiveDbData';
import { getCampaignScript } from '../../../data/campaignScript';
import { getOptionalLoreDocs } from '../../../data/v6OptionalLore';
import { ActStage, Language, PinnedPcRef, RouteChoiceKey } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';
import { PinRefButton } from './PinRefButton';

interface ArchiveDbAppProps {
  lang: Language;
  actStage: ActStage;
  lockedRoute?: 'A' | 'B' | null;
  routeDecisions?: Partial<Record<RouteChoiceKey, 'A' | 'B'>>;
  onRecordRouteChoice?: (key: RouteChoiceKey, side: 'A' | 'B', weight: number, feedback: string) => void;
  pinnedRefIds?: string[];
  onPinRef?: (ref: PinnedPcRef) => void;
}

export const ArchiveDbApp: React.FC<ArchiveDbAppProps> = ({
  lang,
  actStage,
  lockedRoute = null,
  routeDecisions,
  onRecordRouteChoice,
  pinnedRefIds = [],
  onPinRef,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');

  const records = useMemo(() => [
    ...getArchiveRecordsV4(actStage, lockedRoute),
    ...getOptionalLoreDocs(actStage, lockedRoute, 'archivedb').map((doc) => ({
      ...doc,
      bodyZh: doc.marginNoteZh ? [...doc.bodyZh, '', doc.marginNoteZh] : doc.bodyZh,
      bodyEn: doc.marginNoteEn ? [...doc.bodyEn, '', doc.marginNoteEn] : doc.bodyEn,
    })),
  ], [actStage, lockedRoute]);
  const [selectedId, setSelectedId] = useState(() => records[0]?.id);
  const categories = new Map(records.map((record) => [
    record.categoryEn,
    lang === 'zh' ? record.categoryZh : record.categoryEn,
  ]));
  const activeCategory = categories.has(category) ? category : '';

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((r) => {
      if (activeCategory && r.categoryEn !== activeCategory) return false;
      if (!q) return true;
      const hay = `${r.id} ${r.codeZh} ${r.codeEn} ${r.titleZh} ${r.titleEn} ${r.categoryZh} ${r.categoryEn} ${r.bodyZh.join(' ')} ${r.bodyEn.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [activeCategory, query, records]);

  const choice = actStage === 2 ? getCampaignScript(lang).v4.pcChoices.pc_choice_archive_s2 : null;
  const picked = routeDecisions?.pc_choice_archive_s2;

  const selected =
    filtered.find((r) => r.id === selectedId) ?? filtered[0];

  return (
    <div className="os-archive-db" data-testid="archive-db-app">
      <div className="os-archive-searchbar">
        <span className="os-archive-prompt">
          {lang === 'zh' ? '检索：' : 'QUERY:'}
        </span>
        <input
          type="text"
          className="os-archive-input"
          aria-label={lang === 'zh' ? '检索' : 'Query'}
          value={query}
          placeholder={
            lang === 'zh'
              ? '输入编号或关键词…'
              : 'Filter record ID or keyword...'
          }
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="os-retro-btn"
          aria-label={lang === 'zh' ? '档案类别' : 'Record category'}
          value={activeCategory}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">{lang === 'zh' ? '全部类别' : 'All categories'}</option>
          {Array.from(categories, ([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        {query && (
          <button
            type="button"
            className="os-retro-btn"
            onClick={() => {
              soundEngine.playKeyClick();
              setQuery('');
            }}
          >
            {lang === 'zh' ? '清除' : 'Clear'}
          </button>
        )}
      </div>

      <div className="os-split-explorer">
        <aside className="os-file-sidebar">
          <div className="os-sidebar-head">
            {lang === 'zh'
              ? `档案目录（${filtered.length}）`
              : `RECORDS (${filtered.length})`}
          </div>
          <div className="os-file-list">
            {filtered.map((rec) => (
              <button
                key={rec.id}
                type="button"
                data-testid={`archive-rec-${rec.id}`}
                className={`os-file-item ${
                  rec.id === selected?.id ? 'selected' : ''
                }`}
                aria-pressed={rec.id === selected?.id}
                onClick={() => {
                  soundEngine.playKeyClick();
                  setSelectedId(rec.id);
                }}
              >
                <span className="os-file-name">
                  {lang === 'zh'
                    ? `${rec.codeZh} · ${rec.titleZh}`
                    : `${rec.codeEn} · ${rec.titleEn}`}
                </span>
                <span className="os-file-meta">
                  {lang === 'zh' ? rec.categoryZh : rec.categoryEn} · {rec.date}
                </span>
              </button>
            ))}
          </div>
        </aside>

        {selected && <div className="os-doc-viewer">
          <div className="os-viewer-toolbar">
            <span>{lang === 'zh' ? selected.codeZh : selected.codeEn}</span>
            <div className="os-viewer-toolbar-meta">
              <span>{selected.date}</span>
              {onPinRef && (
                <PinRefButton
                  lang={lang}
                  pinned={pinnedRefIds.includes(`archivedb-${selected.id}`)}
                  onToggle={() =>
                    onPinRef({
                      id: `archivedb-${selected.id}`,
                      sourceApp: 'archivedb',
                      code: lang === 'zh' ? selected.codeZh : selected.codeEn,
                      titleZh: selected.titleZh,
                      titleEn: selected.titleEn,
                      bodyZh: selected.bodyZh.join('\n'),
                      bodyEn: selected.bodyEn.join('\n'),
                    })
                  }
                />
              )}
            </div>
          </div>
          <pre key={selected.id} className="os-doc-pre" data-testid="archive-doc-body" tabIndex={0}>
            {(lang === 'zh' ? selected.bodyZh : selected.bodyEn).join('\n')}
          </pre>
          {choice && onRecordRouteChoice && (
            <div className="os-v4-choice-box" data-testid="pc-choice-archive-s2">
              <strong>{choice.promptTitle}</strong>
              <p>{choice.promptBody}</p>
              <div className="os-v4-choice-actions">
                <button
                  type="button"
                  className={`os-retro-btn ${picked === 'A' ? 'active' : ''}`}
                  disabled={Boolean(picked)}
                  onClick={() => {
                    soundEngine.playKeyClick();
                    onRecordRouteChoice(choice.id, 'A', choice.weight, choice.optionAFeedback);
                  }}
                >
                  {choice.optionALabel}
                </button>
                <button
                  type="button"
                  className={`os-retro-btn ${picked === 'B' ? 'active' : ''}`}
                  disabled={Boolean(picked)}
                  onClick={() => {
                    soundEngine.playKeyClick();
                    onRecordRouteChoice(choice.id, 'B', choice.weight, choice.optionBFeedback);
                  }}
                >
                  {choice.optionBLabel}
                </button>
              </div>
              {picked && (
                <p className="os-v4-choice-feedback">
                  {picked === 'A' ? choice.optionAFeedback : choice.optionBFeedback}
                </p>
              )}
            </div>
          )}
        </div>}
      </div>
    </div>
  );
};

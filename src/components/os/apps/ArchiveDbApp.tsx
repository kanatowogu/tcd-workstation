import React, { useMemo, useState } from 'react';
import { getArchiveRecords } from '../../../data/archiveDbData';
import { ActStage, Language } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';

interface ArchiveDbAppProps {
  lang: Language;
  actStage: ActStage;
}

export const ArchiveDbApp: React.FC<ArchiveDbAppProps> = ({ lang, actStage }) => {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(() => getArchiveRecords(actStage)[0]?.id);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const records = getArchiveRecords(actStage);
    if (!q) return records;
    return records.filter((r) => {
      const hay = `${r.id} ${r.codeZh} ${r.codeEn} ${r.titleZh} ${r.titleEn} ${r.categoryZh} ${r.categoryEn} ${r.bodyZh.join(' ')} ${r.bodyEn.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [actStage, query]);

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
            <span>{selected.date}</span>
          </div>
          <pre key={selected.id} className="os-doc-pre" data-testid="archive-doc-body" tabIndex={0}>
            {(lang === 'zh' ? selected.bodyZh : selected.bodyEn).join('\n')}
          </pre>
        </div>}
      </div>
    </div>
  );
};

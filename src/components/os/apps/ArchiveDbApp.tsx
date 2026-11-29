import React, { useMemo, useState } from 'react';
import { ARCHIVE_DB_RECORDS } from '../../../data/archiveDbData';
import { Language } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';

interface ArchiveDbAppProps {
  lang: Language;
}

export const ArchiveDbApp: React.FC<ArchiveDbAppProps> = ({ lang }) => {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(ARCHIVE_DB_RECORDS[0].id);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ARCHIVE_DB_RECORDS;
    return ARCHIVE_DB_RECORDS.filter((r) => {
      const hay = `${r.id} ${r.codeZh} ${r.codeEn} ${r.titleZh} ${r.titleEn} ${r.categoryZh} ${r.categoryEn} ${r.bodyZh.join(' ')} ${r.bodyEn.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [query]);

  const selected =
    filtered.find((r) => r.id === selectedId) ??
    filtered[0] ??
    ARCHIVE_DB_RECORDS[0];

  return (
    <div className="os-archive-db" data-testid="archive-db-app">
      <div className="os-archive-searchbar">
        <span className="os-archive-prompt">
          {lang === 'zh' ? '检索：' : 'QUERY:'}
        </span>
        <input
          type="text"
          className="os-archive-input"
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
                  rec.id === selected.id ? 'selected' : ''
                }`}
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

        <div className="os-doc-viewer">
          <div className="os-viewer-toolbar">
            <span>{lang === 'zh' ? selected.codeZh : selected.codeEn}</span>
            <span>{selected.date}</span>
          </div>
          <pre className="os-doc-pre" data-testid="archive-doc-body">
            {(lang === 'zh' ? selected.bodyZh : selected.bodyEn).join('\n')}
          </pre>
        </div>
      </div>
    </div>
  );
};

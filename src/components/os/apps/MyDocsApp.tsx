import { useState } from 'react';
import { getOptionalLoreDocs, getOptionalLoreTitle } from '../../../data/v6OptionalLore';
import type { ActStage, Language } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';
import { getMyDocuments } from '../osData';

export function MyDocsApp({
  lang,
  actStage,
  lockedRoute = null,
}: {
  lang: Language;
  actStage: ActStage;
  lockedRoute?: 'A' | 'B' | null;
}) {
  const files = [
    ...getMyDocuments(actStage, lang),
    ...getOptionalLoreDocs(actStage, lockedRoute, 'mydocs').map((doc) => {
      const { author, body, marginNote } = lang === 'zh'
        ? { author: doc.authorZh, body: doc.bodyZh, marginNote: doc.marginNoteZh }
        : { author: doc.authorEn, body: doc.bodyEn, marginNote: doc.marginNoteEn };
      return {
        id: doc.id,
        title: getOptionalLoreTitle(doc, lang),
        date: doc.date,
        lines: [author, '', ...body, ...(marginNote ? ['', marginNote] : [])],
        sensitive: false,
      };
    }),
  ];
  const [selectedId, setSelectedId] = useState(files[0].id);
  const current = files.find((file) => file.id === selectedId) ?? files[0];
  return <div className="os-split-explorer">
    <aside className="os-file-sidebar">
      <div className="os-sidebar-head">{lang === 'zh' ? '工位文档目录' : 'OFFICE DOCUMENTS'}</div>
      <div className="os-file-list">
        {files.map((file) => <button key={file.id} type="button" className={`os-file-item ${file.id === current.id ? 'selected' : ''}`}
          aria-pressed={file.id === current.id}
          onClick={() => { soundEngine.playKeyClick(); setSelectedId(file.id); }}>
          <span className="os-file-name">{file.title}</span><span className="os-file-meta">{file.date}</span>
        </button>)}
      </div>
    </aside>
    <div className="os-doc-viewer">
      <div className="os-viewer-toolbar"><span>{current.title}</span><span>{lang === 'zh' ? '只读' : 'READ ONLY'}</span></div>
      <div key={current.id} className="os-doc-pre" tabIndex={0}>
        {current.lines.map((line, index) => <div key={index} className={current.sensitive && index === 2 ? 'campaign-digital-ink' : undefined}>{line || '\u00a0'}</div>)}
      </div>
    </div>
  </div>;
}

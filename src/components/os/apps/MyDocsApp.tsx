import { useState } from 'react';
import { getOptionalLoreDocs } from '../../../data/v6OptionalLore';
import type { ActStage, Language, PinnedPcRef } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';
import { getMyDocuments } from '../osData';
import { PinRefButton } from './PinRefButton';

interface BilingualDocEntry {
  id: string;
  date: string;
  titleZh: string;
  titleEn: string;
  linesZh: string[];
  linesEn: string[];
  sensitive: boolean;
}

export function MyDocsApp({
  lang,
  actStage,
  lockedRoute = null,
  pinnedRefIds = [],
  onPinRef,
}: {
  lang: Language;
  actStage: ActStage;
  lockedRoute?: 'A' | 'B' | null;
  pinnedRefIds?: string[];
  onPinRef?: (ref: PinnedPcRef) => void;
}) {
  const docsZh = getMyDocuments(actStage, 'zh', lockedRoute);
  const docsEn = getMyDocuments(actStage, 'en', lockedRoute);
  const loreDocs = getOptionalLoreDocs(actStage, lockedRoute, 'mydocs');

  const files: BilingualDocEntry[] = [
    ...docsZh.map((zhDoc, idx) => {
      const enDoc = docsEn.find((d) => d.id === zhDoc.id) ?? docsEn[idx] ?? zhDoc;
      return {
        id: zhDoc.id,
        date: lang === 'zh' ? zhDoc.date : enDoc.date,
        titleZh: zhDoc.title,
        titleEn: enDoc.title,
        linesZh: zhDoc.lines,
        linesEn: enDoc.lines,
        sensitive: zhDoc.sensitive,
      };
    }),
    ...loreDocs.map((doc) => ({
      id: doc.id,
      date: doc.date,
      titleZh: `${doc.codeZh} · ${doc.titleZh}`,
      titleEn: `${doc.codeEn} · ${doc.titleEn}`,
      linesZh: [doc.authorZh, '', ...doc.bodyZh, ...(doc.marginNoteZh ? ['', doc.marginNoteZh] : [])],
      linesEn: [doc.authorEn, '', ...doc.bodyEn, ...(doc.marginNoteEn ? ['', doc.marginNoteEn] : [])],
      sensitive: false,
    })),
  ];

  const [selectedId, setSelectedId] = useState(files[0].id);
  const current = files.find((file) => file.id === selectedId) ?? files[0];
  const currentTitle = lang === 'zh' ? current.titleZh : current.titleEn;
  const currentLines = lang === 'zh' ? current.linesZh : current.linesEn;
  const pinId = `mydocs-${current.id}`;

  return <div className="os-split-explorer">
    <aside className="os-file-sidebar">
      <div className="os-sidebar-head">{lang === 'zh' ? '工位文档目录' : 'OFFICE DOCUMENTS'}</div>
      <div className="os-file-list">
        {files.map((file) => <button key={file.id} type="button" className={`os-file-item ${file.id === current.id ? 'selected' : ''}`}
          aria-pressed={file.id === current.id}
          onClick={() => { soundEngine.playKeyClick(); setSelectedId(file.id); }}>
          <span className="os-file-name">{lang === 'zh' ? file.titleZh : file.titleEn}</span><span className="os-file-meta">{file.date}</span>
        </button>)}
      </div>
    </aside>
    <div className="os-doc-viewer">
      <div className="os-viewer-toolbar">
        <span>{currentTitle}</span>
        <div className="os-viewer-toolbar-meta">
          <span>{lang === 'zh' ? '只读' : 'READ ONLY'}</span>
          {onPinRef && (
            <PinRefButton
              lang={lang}
              pinned={pinnedRefIds.includes(pinId)}
              onToggle={() =>
                onPinRef({
                  id: pinId,
                  sourceApp: 'mydocs',
                  code: current.date,
                  titleZh: current.titleZh,
                  titleEn: current.titleEn,
                  bodyZh: current.linesZh.join('\n'),
                  bodyEn: current.linesEn.join('\n'),
                })
              }
            />
          )}
        </div>
      </div>
      <div key={current.id} className="os-doc-pre" tabIndex={0}>
        {currentLines.map((line, index) => <div key={index} className={current.sensitive && index === 2 ? 'campaign-digital-ink' : undefined}>{line || '\u00a0'}</div>)}
      </div>
    </div>
  </div>;
}

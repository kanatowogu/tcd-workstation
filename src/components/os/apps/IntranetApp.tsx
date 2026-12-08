import { useId, useState } from 'react';
import { getCampaignScript } from '../../../data/campaignScript';
import { getOptionalLoreDocs, getOptionalLoreTitle } from '../../../data/v6OptionalLore';
import type { ActStage, Language, PinnedPcRef, RouteChoiceKey } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';
import { PinRefButton } from './PinRefButton';

export function IntranetApp({
  lang,
  actStage,
  lockedRoute = null,
  routeDecisions,
  onRecordRouteChoice,
  pinnedRefIds = [],
  onPinRef,
}: {
  lang: Language;
  actStage: ActStage;
  lockedRoute?: 'A' | 'B' | null;
  routeDecisions?: Partial<Record<RouteChoiceKey, 'A' | 'B'>>;
  onRecordRouteChoice?: (key: RouteChoiceKey, side: 'A' | 'B', weight: number, feedback: string) => void;
  pinnedRefIds?: string[];
  onPinRef?: (ref: PinnedPcRef) => void;
}) {
  const script = getCampaignScript(lang);
  const { operatingManual: manual } = script.stage1;
  const bulletin = actStage >= 2 ? script.stage2Bulletins.ref201 : null;
  const choice = actStage === 2 ? script.v4.pcChoices.pc_choice_intranet_s2 : null;
  const picked = routeDecisions?.pc_choice_intranet_s2;
  const notices = getOptionalLoreDocs(actStage, lockedRoute, 'intranet');
  const [selectedNoticeId, setSelectedNoticeId] = useState<string | null>(null);
  const noticeIdPrefix = useId();

  const pinId = bulletin ? 'intranet-s2-bulletin' : 'intranet-s1-manual';
  const isPinned = pinnedRefIds.includes(pinId);

  const handleTogglePin = () => {
    if (!onPinRef) return;
    const zh = getCampaignScript('zh');
    const en = getCampaignScript('en');
    if (actStage >= 2) {
      const bZh = zh.stage2Bulletins.ref201;
      const bEn = en.stage2Bulletins.ref201;
      onPinRef({
        id: 'intranet-s2-bulletin',
        sourceApp: 'intranet',
        code: 'REF-201',
        titleZh: bZh.headline,
        titleEn: bEn.headline,
        bodyZh: [bZh.masthead, bZh.issue, bZh.subhead, '', ...bZh.columns].join('\n'),
        bodyEn: [bEn.masthead, bEn.issue, bEn.subhead, '', ...bEn.columns].join('\n'),
      });
      return;
    }
    const mZh = zh.stage1.operatingManual;
    const mEn = en.stage1.operatingManual;
    onPinRef({
      id: 'intranet-s1-manual',
      sourceApp: 'intranet',
      code: 'TCD-OP',
      titleZh: mZh.title,
      titleEn: mEn.title,
      bodyZh: [
        mZh.edition,
        mZh.creed,
        ...mZh.sections.flatMap((s) => ['', s.heading, s.body]),
      ].join('\n'),
      bodyEn: [
        mEn.edition,
        mEn.creed,
        ...mEn.sections.flatMap((s) => ['', s.heading, s.body]),
      ].join('\n'),
    });
  };

  return (
    <article className="os-doc-pre campaign-intranet">
      {onPinRef && (
        <div className="os-intranet-pin-bar">
          <span className="os-intranet-pin-kicker">
            {bulletin
              ? lang === 'zh'
                ? '本班内网通报'
                : 'SHIFT INTRANET BULLETIN'
              : lang === 'zh'
              ? '值班内网通告'
              : 'SHIFT NOTICE'}
          </span>
          <PinRefButton lang={lang} pinned={isPinned} onToggle={handleTogglePin} />
        </div>
      )}
      <h2>{bulletin?.masthead ?? manual.title}</h2>
      <p>{bulletin?.issue ?? manual.edition}</p>
      <h3>{bulletin?.headline ?? manual.creed}</h3>
      {bulletin ? (
        <>
          <p>{bulletin.subhead}</p>
          {bulletin.columns.map((column) => (
            <p key={column}>{column}</p>
          ))}
        </>
      ) : (
        manual.sections.map((section) => (
          <section key={section.heading}>
            <strong>{section.heading}</strong>
            <p>{section.body}</p>
          </section>
        ))
      )}
      {choice && onRecordRouteChoice && (
        <section className="os-v4-choice-box" data-testid="pc-choice-intranet-s2">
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
        </section>
      )}
      {notices.length > 0 && (
        <section>
          <h3>{lang === 'zh' ? '内部通告与备忘' : 'NOTICES & MEMOS'}</h3>
          {notices.map((doc) => {
            const selected = doc.id === selectedNoticeId;
            const panelId = `${noticeIdPrefix}-${doc.id}`;
            const { code, category, author, body, marginNote } = lang === 'zh'
              ? { code: doc.codeZh, category: doc.categoryZh, author: doc.authorZh, body: doc.bodyZh, marginNote: doc.marginNoteZh }
              : { code: doc.codeEn, category: doc.categoryEn, author: doc.authorEn, body: doc.bodyEn, marginNote: doc.marginNoteEn };

            return (
              <div key={doc.id}>
                <button
                  type="button"
                  className={`os-file-item ${selected ? 'selected' : ''}`}
                  aria-expanded={selected}
                  aria-controls={panelId}
                  onClick={() => {
                    soundEngine.playKeyClick();
                    setSelectedNoticeId(selected ? null : doc.id);
                  }}
                >
                  <span className="os-file-name">{getOptionalLoreTitle(doc, lang)}</span>
                  <span className="os-file-meta">{code} · {category} · {doc.date}</span>
                </button>
                <div id={panelId} hidden={!selected}>
                  <p><strong>{author}</strong></p>
                  {body.map((line, index) => <p key={index}>{line}</p>)}
                  {marginNote && <p><em>{marginNote}</em></p>}
                </div>
              </div>
            );
          })}
        </section>
      )}
    </article>
  );
}

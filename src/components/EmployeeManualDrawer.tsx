import React, { useCallback, useEffect, useState } from 'react';
import { getCampaignScript } from '../data/campaignScript';
import { ActStage, Language } from '../types';
import { soundEngine } from '../utils/soundEngine';
import './manualDrawer.css';

interface EmployeeManualDrawerProps {
  lang: Language;
  stage: ActStage;
  isOpen: boolean;
  onSetOpen: (open: boolean) => void;
  hideSpineTab?: boolean;
}

const plates = [
  <g>
    <path d="M26 9h84v78H26zM170 9h84v78h-84zM35 21h66M179 21h66M35 34h48m-48 28h56m-56 11h44M179 34h48m-48 28h56m-56 11h44"/>
    <path strokeWidth="9" d="M35 48h66"/>
    <path stroke="#85372c" d="M179 44h66v8h-66zM118 48h44m-7-6 7 6-7 6m-30-12-7 6 7 6"/>
  </g>,
  <g>
    <path d="M8 27h98v42H8m0-37h98M8 64h98M174 27h32q14 0 14 14v48m-46-20v20M169 19h10v58h-10zM101 19h10v58h-10z"/>
    <rect x="43" y="36" width="46" height="24" rx="8"/>
    <path strokeWidth="4" d="M53 36v24m26-24v24"/>
    <path stroke="#85372c" d="M118 48h43m-8-7 8 7-8 7M197 59v22m-6-7 6 7 6-7"/>
    <circle cx="248" cy="48" r="14"/><text x="244" y="53" stroke="none" fill="currentColor">3</text>
  </g>,
  <g>
    <path d="M16 9h58v78H16zM16 35h58M16 61h58M36 19h18v5H36zM36 45h18v5H36zM36 71h18v5H36zM94 12h90v62H94zM102 20h61v45h-61zM170 56h7m-7 6h7M106 79h66l10 8H96z"/>
    <path stroke="#85372c" d="M109 29h41m-41 8h29m-29 8h36m-36 8h16"/>
    <circle cx="224" cy="37" r="25"/><circle cx="224" cy="37" r="20"/>
    <path d="M210 37h28m-14-14v28m17 5 5-5 24 25-5 5z"/>
  </g>,
  <g>
    <path d="M44 9h192v78H44zM54 9v78M44 30h192M54 44h182M54 58h182M54 72h182M96 30v57m80-57v57M64 20h65m65 0h31M38 18h12m-12 20h12m-12 20h12m-12 20h12M63 37h24m-24 14h24m-24 14h24m39-28h36m-48 14h48m-23 14h23"/>
    <path stroke="#85372c" d="m197 36 5 5 11-12m-16 21 5 5 11-12m-16 21 5 5 11-12"/>
  </g>,
];

export const EmployeeManualDrawer: React.FC<EmployeeManualDrawerProps> = ({
  lang, stage, isOpen, onSetOpen, hideSpineTab = false,
}) => {
  const [turned, setTurned] = useState(false);
  const manual = getCampaignScript(lang).stage1.operatingManual;
  const zh = lang === 'zh';
  const turn = useCallback((next: boolean) => {
    if (next === turned) return;
    soundEngine.playManualFlip();
    setTurned(next);
  }, [turned]);

  const close = useCallback(() => {
    soundEngine.playManualFlip();
    onSetOpen(false);
  }, [onSetOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (!['Escape', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') close();
      else turn(e.key === 'ArrowRight');
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isOpen, close, turn]);

  const page = (index: number) => {
    const { heading, body } = manual.sections[index];
    const right = index % 2 === 1;
    const movable = index === 1 || index === 2;
    const visible = turned === (index >= 2);
    const label = right ? (zh ? '下一页' : 'Next spread') : (zh ? '上一页' : 'Previous spread');
    return (
      <article className={`hb-page ${right ? 'hb-right' : 'hb-left'}`} aria-hidden={!visible}
        onClick={movable && visible ? () => turn(right) : undefined}>
        <div className="hb-print">
          <div className="hb-running">{right ? manual.edition : manual.title}</div>
          <h3>{heading}</h3>
          <svg viewBox="0 0 280 96" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            {plates[index]}
          </svg>
          {stage >= 2 && index === 1 && (
            <p className="hb-protocol">
              <strong>{zh ? '档案提交协议' : 'Submission Protocol'}</strong><br />
              {zh ? '无论档案是否经过涂黑处理，均可提交。所有提交的档案都将被相应处理并记录。'
                : 'Documents may be submitted with or without redactions. All submitted records will be processed and logged accordingly.'}
            </p>
          )}
          {stage >= 2 && index === 0 ? (
            <p className="hb-protocol">{zh ? '对照简报或档案库核验台账。若选择涂黑，请用粗头马克笔完整覆盖冲突条目，保留其余字迹。'
              : 'Check entries against the bulletins or Archive DB. If redacting, cover the conflicting entry with the marker and leave verified lines legible.'}</p>
          ) : stage >= 2 && index === 1 ? (
            <p className="hb-protocol">{zh ? '请按表上要求夹好分类卡，经三号气动管道投递。收件后仍须审核，核准后自动结算工分。'
              : 'Attach the tag specified on the form and dispatch via Line 3. Receipt is followed by review. Credits post on approval.'}</p>
          ) : <p>{body}</p>}
          {index === 0 && <aside>{manual.creed}</aside>}
          {index === 3 && (
            <aside>
              {zh ? '夜班批注　按住 Shift，双击电脑右下角的时钟。真只是个钟吗？'
                : 'Night shift note — Hold Shift and double-click the clock at the bottom right of the PC screen. Maintenance insists it’s just a clock.'}
            </aside>
          )}
          <div className="hb-folio"><span>P. 0{index + 1}</span>{right && manual.footer}</div>
        </div>
        {movable && visible && (
          <button type="button" className="hb-turn" aria-label={label} />
        )}
      </article>
    );
  };

  return (
    <>
      {!isOpen && !hideSpineTab && (
        <button
          type="button"
          className="manual-spine-tab"
          onClick={(e) => {
            e.stopPropagation();
            soundEngine.playManualFlip();
            onSetOpen(true);
          }}
          title={lang === 'zh' ? '翻阅员工手册' : 'Open Employee Manual'}
        >
          <span className="manual-spine-band" />
          <span className="manual-spine-text">
            {lang === 'zh' ? '员工手册' : 'MANUAL'}
          </span>
          <span className="manual-spine-band" />
        </button>
      )}

      {isOpen && (
        <div className="manual-scrim hb-room" lang={lang} role="dialog" aria-modal="true" aria-label={manual.title}
          onClick={e => { e.stopPropagation(); close(); }}
          onContextMenu={e => { e.preventDefault(); e.stopPropagation(); close(); }}>
          <div className="hb-board" onClick={e => e.stopPropagation()}>
            <button type="button" autoFocus className="hb-close" aria-label={zh ? '合上手册' : 'Close manual'} onClick={close}>×</button>
            <div className="hb-spread">
              {page(0)}
              <div className={`hb-leaf${turned ? ' hb-turned' : ''}`}>
                {page(1)}
                {page(2)}
              </div>
              {page(3)}
              <div className="hb-binding" aria-hidden="true" />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

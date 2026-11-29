import React, { useEffect, useState } from 'react';
import { Language } from '../types';
import { soundEngine } from '../utils/soundEngine';

interface EmployeeManualDrawerProps {
  lang: Language;
  isOpen: boolean;
  onSetOpen: (open: boolean) => void;
}

export const EmployeeManualDrawer: React.FC<EmployeeManualDrawerProps> = ({
  lang,
  isOpen,
  onSetOpen,
}) => {
  const [page, setPage] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        soundEngine.playManualFlip();
        onSetOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isOpen, onSetOpen]);

  const pages =
    lang === 'zh'
      ? [
          {
            num: '第 1 页 / 共 3 页',
            heading: '一、夜间档案更正流程总则',
            body: [
              '1. 核对卷宗与现行参考信息：将待审纸质卷宗与桌面配发的核对单逐行比对；若无纸质核对单，请登录 CRT 终端【档案检索 (ARCHIVE.DB)】查询最新官方记录。',
              '2. 涂黑过期或不一致条目：使用桌面黑色斜头记号笔，将作废数据、过期日期或已离任人员信息彻底涂黑。切勿涂抹仍有效的条目。',
            ],
            diagram: 'compare',
          },
          {
            num: '第 2 页 / 共 3 页',
            heading: '二、更正分类卡与气动投递',
            body: [
              '3. 填写更正分类卡：从右上角卡盒抽取更正分类卡，直接勾选本次涂黑所对应的类别（数字 / 日期 / 人员 / 事件 / 图像 / 其他），并将卡片贴附于卷宗右上角。',
              '4. 气动管道提交：将贴好分类卡的卷宗拖入桌面右侧气动投递口。审核通过后，工作积分（CR）将自动记入工位账户。',
            ],
            diagram: 'chute',
          },
          {
            num: '第 3 页 / 共 3 页',
            heading: '三、终端检索与辅助器具说明',
            body: [
              '5. 查阅 CRT 档案库：当卷宗注明“无纸质对照单”时，请退出俯视桌面，点击中央 CRT 显示器，打开 ARCHIVE.DB 检索对应编号。',
              '6. 光学放大镜与备忘：上层未锁抽屉备有放大镜与交接磁带。放大镜可拖放至任何纸张或相片上方，用于核验微缩印记。',
            ],
            diagram: 'terminal',
          },
        ]
      : [
          {
            num: 'PAGE 1 OF 3',
            heading: '1. Standard Archival Correction Workflow',
            body: [
              '1. Compare the dossier with current reference information: Place the physical reference sheet beside the dossier and verify quantities, dates, and personnel.',
              '2. Redact outdated or inconsistent information: Use the desk chisel-tip marker to black out obsolete entries cleanly. Leave valid records untouched.',
            ],
            diagram: 'compare',
          },
          {
            num: 'PAGE 2 OF 3',
            heading: '2. Correction Tags & Pneumatic Chute',
            body: [
              '3. Complete a correction tag card: Pull a card from the holder, check the matching category (Figures, Dates, Personnel, Events, Images, or Other), and clip it onto the dossier.',
              '4. Submit through the pneumatic chute: Drag the tagged dossier into the right-hand chute opening. Approved work awards Work Credits (CR).',
            ],
            diagram: 'chute',
          },
          {
            num: 'PAGE 3 OF 3',
            heading: '3. CRT Archive Database & Desk Tools',
            body: [
              '5. Consult the CRT archive database when paper references are missing: Step back to the seated workstation, focus the CRT monitor, and open ARCHIVE.DB.',
              '6. Optical Magnifier: Stored in the unlocked top drawer. Drag it across documents or prints to inspect fine-print footnotes.',
            ],
            diagram: 'terminal',
          },
        ];

  const current = pages[page];

  return (
    <>
      {/* Left-edge exposed hardcover spine when closed */}
      {!isOpen && (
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

      {/* Slide-out open hardcover manual */}
      {isOpen && (
        <div
          className="manual-scrim"
          onClick={(e) => {
            e.stopPropagation();
            soundEngine.playManualFlip();
            onSetOpen(false);
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            soundEngine.playManualFlip();
            onSetOpen(false);
          }}
        >
          <div
            className="manual-book-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="manual-book-header">
              <div>
                <div className="manual-book-code">TCD-HB-1984 // #302</div>
                <div className="manual-book-title">
                  {lang === 'zh'
                    ? '市政更正部 · 员工标准作业手册'
                    : 'THE CORRECTION DEPARTMENT · EMPLOYEE MANUAL'}
                </div>
              </div>
              <button
                type="button"
                className="manual-close-btn"
                onClick={() => {
                  soundEngine.playManualFlip();
                  onSetOpen(false);
                }}
              >
                ×
              </button>
            </div>

            <div className="manual-page-body">
              <div className="manual-page-num">{current.num}</div>
              <h3 className="manual-page-heading">{current.heading}</h3>

              {/* Retro line-art SVG diagram */}
              <div className="manual-diagram-box">
                {current.diagram === 'compare' && (
                  <svg viewBox="0 0 280 90" width="280" height="90">
                    <rect x="20" y="10" width="84" height="70" fill="none" stroke="#2c261f" strokeWidth="2" />
                    <line x1="30" y1="26" x2="94" y2="26" stroke="#2c261f" strokeWidth="1.5" />
                    <rect x="30" y="38" width="64" height="10" fill="#181613" />
                    <line x1="30" y1="60" x2="88" y2="60" stroke="#2c261f" strokeWidth="1.5" />
                    <path d="M 116 45 L 154 45 M 148 39 L 156 45 L 148 51" fill="none" stroke="#7c2428" strokeWidth="2" />
                    <rect x="170" y="10" width="84" height="70" fill="none" stroke="#2c261f" strokeWidth="2" strokeDasharray="4 2" />
                    <line x1="180" y1="26" x2="244" y2="26" stroke="#2c261f" strokeWidth="1.5" />
                    <line x1="180" y1="43" x2="244" y2="43" stroke="#7c2428" strokeWidth="2" />
                    <line x1="180" y1="60" x2="238" y2="60" stroke="#2c261f" strokeWidth="1.5" />
                  </svg>
                )}
                {current.diagram === 'chute' && (
                  <svg viewBox="0 0 280 90" width="280" height="90">
                    <rect x="24" y="14" width="76" height="64" fill="none" stroke="#2c261f" strokeWidth="2" />
                    <rect x="66" y="8" width="44" height="24" fill="#dfd5bd" stroke="#2c261f" strokeWidth="1.8" />
                    <line x1="72" y1="16" x2="104" y2="16" stroke="#7c2428" strokeWidth="2" />
                    <path d="M 122 46 L 168 46 M 162 40 L 170 46 L 162 52" fill="none" stroke="#2c261f" strokeWidth="2" />
                    <rect x="186" y="12" width="64" height="66" fill="none" stroke="#2c261f" strokeWidth="2" />
                    <rect x="196" y="24" width="44" height="14" fill="#2c261f" />
                    <text x="218" y="62" textAnchor="middle" fontSize="11" fontFamily="monospace" fill="#2c261f">
                      CR +2
                    </text>
                  </svg>
                )}
                {current.diagram === 'terminal' && (
                  <svg viewBox="0 0 280 90" width="280" height="90">
                    <rect x="30" y="12" width="90" height="64" fill="none" stroke="#2c261f" strokeWidth="2" />
                    <rect x="38" y="20" width="74" height="44" fill="#18221e" />
                    <line x1="46" y1="32" x2="96" y2="32" stroke="#7ec8a8" strokeWidth="2" />
                    <line x1="46" y1="44" x2="88" y2="44" stroke="#7ec8a8" strokeWidth="2" />
                    <circle cx="204" cy="40" r="22" fill="none" stroke="#2c261f" strokeWidth="2.5" />
                    <line x1="220" y1="56" x2="244" y2="78" stroke="#2c261f" strokeWidth="4" />
                    <text x="204" y="44" textAnchor="middle" fontSize="11" fontFamily="monospace" fill="#2c261f">
                      2.0x
                    </text>
                  </svg>
                )}
              </div>

              {current.body.map((p, idx) => (
                <p key={idx} className="manual-paragraph">
                  {p}
                </p>
              ))}
            </div>

            <div className="manual-book-footer">
              <button
                type="button"
                className="manual-nav-btn"
                disabled={page === 0}
                onClick={() => {
                  soundEngine.playManualFlip();
                  setPage((p) => (p > 0 ? ((p - 1) as 0 | 1 | 2) : p));
                }}
              >
                {lang === 'zh' ? '← 上一页' : '← Prev'}
              </button>
              <span className="manual-page-dots">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={`manual-dot ${page === i ? 'active' : ''}`}
                  />
                ))}
              </span>
              <button
                type="button"
                className="manual-nav-btn"
                disabled={page === 2}
                onClick={() => {
                  soundEngine.playManualFlip();
                  setPage((p) => (p < 2 ? ((p + 1) as 0 | 1 | 2) : p));
                }}
              >
                {lang === 'zh' ? '下一页 →' : 'Next →'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

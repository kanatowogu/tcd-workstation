import React, { useState } from 'react';
import type { Language, PinnedPcRef } from '../types';
import { withBase } from '../utils/withBase';
import './pinnedRefDock.css';

interface PinnedRefDockProps {
  lang: Language;
  pinnedRefs: PinnedPcRef[];
  visible: boolean;
  onUnpin: (id: string) => void;
  onFocusMonitor: () => void;
}

const SOURCE_LABELS: Record<PinnedPcRef['sourceApp'], { zh: string; en: string }> = {
  intranet: { zh: '内网', en: 'INTRANET' },
  archivedb: { zh: '档案库', en: 'ARCHIVEDB' },
  mydocs: { zh: '文档', en: 'MYDOCS' },
  pictures: { zh: '相册', en: 'PICTURES' },
};

export const PinnedRefDock: React.FC<PinnedRefDockProps> = ({
  lang,
  pinnedRefs,
  visible,
  onUnpin,
  onFocusMonitor,
}) => {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  if (!visible || pinnedRefs.length === 0) return null;

  const active = pinnedRefs.find((r) => r.id === activeId) ?? pinnedRefs[pinnedRefs.length - 1];
  const title = lang === 'zh' ? active.titleZh : active.titleEn;
  const body = lang === 'zh' ? active.bodyZh : active.bodyEn;
  const sourceTag = SOURCE_LABELS[active.sourceApp][lang];

  return (
    <aside
      className={`pinned-ref-dock${collapsed ? ' is-collapsed' : ''}`}
      data-testid="pinned-ref-dock"
      aria-label={lang === 'zh' ? 'PC 钉选参考窗' : 'Pinned PC Reference'}
    >
      <header className="pinned-ref-dock__bar">
        <span className="pinned-ref-dock__badge">
          CRT · {sourceTag}
          {active.code ? ` · ${active.code}` : ''}
        </span>
        <div className="pinned-ref-dock__actions">
          <button
            type="button"
            className="pinned-ref-dock__btn"
            title={lang === 'zh' ? '切回终端' : 'Switch to CRT'}
            onClick={onFocusMonitor}
          >
            PC
          </button>
          <button
            type="button"
            className="pinned-ref-dock__btn"
            title={collapsed ? (lang === 'zh' ? '展开' : 'Expand') : (lang === 'zh' ? '折叠' : 'Collapse')}
            onClick={() => setCollapsed((c) => !c)}
          >
            {collapsed ? '+' : '−'}
          </button>
          <button
            type="button"
            className="pinned-ref-dock__btn pinned-ref-dock__btn--close"
            title={lang === 'zh' ? '取消钉选' : 'Unpin'}
            onClick={() => onUnpin(active.id)}
          >
            ×
          </button>
        </div>
      </header>

      {pinnedRefs.length > 1 && (
        <nav className="pinned-ref-dock__tabs" aria-label={lang === 'zh' ? '已钉选参考' : 'Pinned References'}>
          {pinnedRefs.map((ref, idx) => (
            <button
              key={ref.id}
              type="button"
              className={`pinned-ref-dock__tab${ref.id === active.id ? ' is-active' : ''}`}
              onClick={() => {
                setActiveId(ref.id);
                setCollapsed(false);
              }}
            >
              {String(idx + 1).padStart(2, '0')} · {(lang === 'zh' ? ref.titleZh : ref.titleEn).slice(0, 10)}
            </button>
          ))}
        </nav>
      )}

      {!collapsed && (
        <div className="pinned-ref-dock__body">
          <h4 className="pinned-ref-dock__title">{title}</h4>
          {active.imageSrc && (
            <div className="pinned-ref-dock__img-wrap">
              <img src={withBase(active.imageSrc)} alt={title} />
            </div>
          )}
          <pre className="pinned-ref-dock__text">{body}</pre>
        </div>
      )}
    </aside>
  );
};

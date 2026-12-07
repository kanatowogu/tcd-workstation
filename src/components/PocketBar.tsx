import React, { useEffect, useRef, useState } from 'react';
import { TRANSFERABLE_ITEMS_CATALOG } from '../data/bureaucraticDocs';
import { Language, PocketInventoryEntry, PocketItemId } from '../types';

export type PocketContextAction =
  | 'play_cassette'
  | 'place_magnifier'
  | 'consume';

interface PocketBarProps {
  lang: Language;
  items: PocketInventoryEntry[];
  hasAcquiredPocketItem: boolean;
  onDropItemToWorld: (itemId: PocketItemId, clientX: number, clientY: number) => void;
  onUseItem: (itemId: PocketItemId, action: PocketContextAction) => void;
  onHoverLabel?: (label: string | null) => void;
}

function renderPocketIcon(itemId: PocketItemId, size = 32) {
  switch (itemId) {
    case 'prop_cassette':
      return (
        <svg viewBox="0 0 36 24" width={size} height={Math.round(size * 0.67)} aria-hidden="true">
          <rect x="1" y="1" width="34" height="22" fill="#2b2e31" stroke="#8a8272" strokeWidth="1.5" />
          <rect x="4" y="4" width="28" height="10" fill="#dfd7c8" />
          <circle cx="12" cy="9" r="2.2" fill="#1c1915" />
          <circle cx="24" cy="9" r="2.2" fill="#1c1915" />
        </svg>
      );
    case 'prop_magnifier':
      return (
        <svg viewBox="0 0 28 28" width={size - 4} height={size - 4} aria-hidden="true">
          <circle cx="11" cy="11" r="7" fill="rgba(180,224,220,0.3)" stroke="#c8a85a" strokeWidth="2.4" />
          <line x1="16" y1="16" x2="25" y2="25" stroke="#5a3b24" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );
    case 'item_biscuits':
      return (
        <svg viewBox="0 0 32 26" width={size} height={Math.round(size * 0.8)} aria-hidden="true">
          <rect x="2" y="3" width="28" height="20" fill="#d8c398" stroke="#6c5230" strokeWidth="1.5" />
          <rect x="2" y="3" width="28" height="6" fill="#2b425c" />
          <rect x="8" y="12" width="16" height="7" fill="#c29558" />
        </svg>
      );
    case 'item_mints':
      return (
        <svg viewBox="0 0 32 26" width={size} height={Math.round(size * 0.8)} aria-hidden="true">
          <rect x="4" y="4" width="24" height="18" fill="#bfe2d8" stroke="#3b7a6c" strokeWidth="1.5" />
          <circle cx="11" cy="13" r="3" fill="#ffffff" />
          <circle cx="21" cy="13" r="3" fill="#ffffff" />
        </svg>
      );
    case 'item_coffee':
      return (
        <svg viewBox="0 0 28 30" width={size - 4} height={size - 2} aria-hidden="true">
          <rect x="7" y="4" width="14" height="22" fill="#8c3b2b" stroke="#d8c4a6" strokeWidth="1.5" />
          <rect x="7" y="10" width="14" height="9" fill="#dfd7c8" />
          <circle cx="14" cy="14.5" r="2.5" fill="#2b1b10" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true">
          <rect x="3" y="2" width="22" height="24" fill="#d8cdb6" stroke="#8a8272" strokeWidth="1.5" />
          <rect x="6" y="5" width="16" height="13" fill="#3b3128" />
        </svg>
      );
  }
}

export const PocketBar: React.FC<PocketBarProps> = ({
  lang,
  items,
  hasAcquiredPocketItem,
  onDropItemToWorld,
  onUseItem,
  onHoverLabel,
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [draggingItem, setDraggingItem] = useState<{
    id: PocketItemId;
    x: number;
    y: number;
  } | null>(null);
  const [hoveredMeta, setHoveredMeta] = useState<{
    title: string;
    desc: string;
  } | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    itemId: PocketItemId;
    x: number;
    y: number;
  } | null>(null);

  const prevCountRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);
  const contextOpenRef = useRef<boolean>(false);
  contextOpenRef.current = contextMenu !== null;

  // Top-edge 36px hot-zone auto-hide listener
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (isDraggingRef.current || contextOpenRef.current) return;
      if (e.clientY <= 36) {
        setIsOpen(true);
      } else if (e.clientY > 110) {
        setIsOpen(false);
        setHoveredMeta(null);
      }
    };
    window.addEventListener('pointermove', onPointerMove);
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  // Dismiss context menu on outside click or Escape
  useEffect(() => {
    if (!contextMenu) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('.pocket-context-menu')) {
        setContextMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setContextMenu(null);
      }
    };
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [contextMenu]);

  // Brief peek when acquiring an item
  useEffect(() => {
    const total = items.reduce((s, it) => s + it.count, 0);
    if (total > prevCountRef.current) {
      setIsOpen(true);
      const t = window.setTimeout(() => {
        if (!isDraggingRef.current && !contextOpenRef.current) {
          setIsOpen(false);
        }
      }, 1500);
      prevCountRef.current = total;
      return () => window.clearTimeout(t);
    }
    prevCountRef.current = total;
  }, [items]);

  const startDragItem = (
    itemId: PocketItemId,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    setContextMenu(null);

    isDraggingRef.current = true;
    const startX = e.clientX;
    const startY = e.clientY;
    const pointerId = e.pointerId;
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      if (!moved && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) {
        return;
      }
      moved = true;
      document.body.style.cursor = 'grabbing';
      setDraggingItem({ id: itemId, x: ev.clientX, y: ev.clientY });
    };

    const endDrag = () => {
      isDraggingRef.current = false;
      setDraggingItem(null);
      document.body.style.cursor = 'default';
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('blur', endDrag);
    };

    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      endDrag();
      if (ev.clientY > 110) {
        setIsOpen(false);
      }
      if (moved) {
        onDropItemToWorld(itemId, ev.clientX, ev.clientY);
      }
    };

    const onCancel = (ev: PointerEvent) => {
      if (ev.pointerId === pointerId) endDrag();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('blur', endDrag);
  };

  const getContextAction = (itemId: PocketItemId): { action: PocketContextAction; label: string } | null => {
    if (itemId === 'prop_cassette') {
      return {
        action: 'play_cassette',
        label: lang === 'zh' ? '放入录音机播放' : 'Play on Tape Deck',
      };
    }
    if (itemId === 'prop_magnifier') {
      return {
        action: 'place_magnifier',
        label: lang === 'zh' ? '放到桌面上' : 'Place on Desk',
      };
    }
    if (itemId === 'item_biscuits') {
      return {
        action: 'consume',
        label: lang === 'zh' ? '吃一块「小芦苇」饼干' : 'Eat 1 "Little Reed" Biscuit',
      };
    }
    if (itemId === 'item_mints') {
      return {
        action: 'consume',
        label: lang === 'zh' ? '含一颗「海风」薄荷糖' : 'Take 1 "Sea Breeze" Mint',
      };
    }
    if (itemId === 'item_coffee') {
      return {
        action: 'consume',
        label: lang === 'zh' ? '喝一口「猫猫牌」罐装咖啡' : 'Drink "Cat Brand" Coffee',
      };
    }
    return null;
  };

  return (
    <>
      {/* Subtle translucent animated downward triangle after first acquired item */}
      {hasAcquiredPocketItem && !isOpen && (
        <button
          type="button"
          className="pocket-top-triangle"
          aria-label={lang === 'zh' ? '打开随身口袋' : 'Open Pocket'}
          onMouseEnter={() => setIsOpen(true)}
          onClick={() => setIsOpen(true)}
        >
          ▼
        </button>
      )}

      <div className={`pocket-bar-shell ${isOpen ? 'open' : ''}`}>
        <div className="pocket-bar-slots">
          {items.length === 0 ? (
            <div className="pocket-empty-dot" aria-hidden="true" />
          ) : (
            items.map((entry) => {
              const meta = TRANSFERABLE_ITEMS_CATALOG[entry.id];
              const title = lang === 'zh' ? meta.titleZh : meta.titleEn;
              const desc = lang === 'zh' ? meta.descZh : meta.descEn;
              return (
                <button
                  key={entry.id}
                  type="button"
                  className="pocket-slot-btn"
                  data-pocket-item={entry.id}
                  aria-label={title}
                  tabIndex={isOpen ? 0 : -1}
                  onMouseEnter={() => {
                    onHoverLabel?.(title);
                    setHoveredMeta({ title, desc });
                  }}
                  onMouseLeave={() => {
                    onHoverLabel?.(null);
                    setHoveredMeta(null);
                  }}
                  onPointerDown={(e) => startDragItem(entry.id, e)}
                  onClick={(event) => {
                    if (event.detail !== 0 || !getContextAction(entry.id)) return;
                    const rect = event.currentTarget.getBoundingClientRect();
                    setContextMenu({ itemId: entry.id, x: rect.left, y: rect.bottom + 5 });
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const act = getContextAction(entry.id);
                    if (!act) return;
                    setContextMenu({
                      itemId: entry.id,
                      x: Math.min(window.innerWidth - 190, e.clientX),
                      y: e.clientY + 6,
                    });
                  }}
                >
                  {renderPocketIcon(entry.id, 32)}
                  {entry.count > 1 && (
                    <span className="pocket-count-badge">{entry.count}</span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {isOpen && hoveredMeta && (
          <div className="pocket-tooltip">
            <strong>{hoveredMeta.title}</strong>
            <span>{hoveredMeta.desc}</span>
          </div>
        )}
      </div>

      {/* Context-sensitive right-click menu */}
      {contextMenu && (() => {
        const act = getContextAction(contextMenu.itemId);
        if (!act) return null;
        return (
          <div
            className="pocket-context-menu"
            style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            <button
              type="button"
              className="pocket-context-item"
              onClick={(e) => {
                e.stopPropagation();
                onUseItem(contextMenu.itemId, act.action);
                setContextMenu(null);
                setIsOpen(false);
              }}
            >
              {act.label}
            </button>
          </div>
        );
      })()}

      {/* Drag Ghost Icon */}
      {draggingItem && (
        <div
          className="pocket-drag-ghost"
          style={{
            left: `${draggingItem.x - 18}px`,
            top: `${draggingItem.y - 14}px`,
          }}
        >
          {renderPocketIcon(draggingItem.id, 36)}
        </div>
      )}
    </>
  );
};

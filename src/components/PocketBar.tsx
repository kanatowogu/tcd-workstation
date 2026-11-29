import React, { useEffect, useRef, useState } from 'react';
import { TRANSFERABLE_ITEMS_CATALOG } from '../data/bureaucraticDocs';
import { Language, PocketItemId } from '../types';

interface PocketBarProps {
  lang: Language;
  items: PocketItemId[];
  onDropItemToWorld: (itemId: PocketItemId, clientX: number, clientY: number) => void;
  onHoverLabel?: (label: string | null) => void;
}

export const PocketBar: React.FC<PocketBarProps> = ({
  lang,
  items,
  onDropItemToWorld,
  onHoverLabel,
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [showFirstHint, setShowFirstHint] = useState<boolean>(false);
  const [draggingItem, setDraggingItem] = useState<{
    id: PocketItemId;
    x: number;
    y: number;
  } | null>(null);

  const hasShownFirstHintRef = useRef<boolean>(false);
  const prevCountRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);

  // Top-edge 36px hot-zone auto-hide listener
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (isDraggingRef.current) return;
      if (e.clientY <= 36) {
        setIsOpen(true);
      } else if (e.clientY > 96) {
        setIsOpen(false);
      }
    };
    window.addEventListener('pointermove', onPointerMove);
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  // First-time acquisition peek (~1.5s) with icon-only micro-badge
  useEffect(() => {
    if (
      items.length > 0 &&
      prevCountRef.current === 0 &&
      !hasShownFirstHintRef.current
    ) {
      hasShownFirstHintRef.current = true;
      setIsOpen(true);
      setShowFirstHint(true);
      const t = window.setTimeout(() => {
        setShowFirstHint(false);
        if (!isDraggingRef.current) {
          setIsOpen(false);
        }
      }, 1500);
      prevCountRef.current = items.length;
      return () => window.clearTimeout(t);
    }
    prevCountRef.current = items.length;
  }, [items.length]);

  const startDragItem = (
    itemId: PocketItemId,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    isDraggingRef.current = true;
    setShowFirstHint(false);
    setDraggingItem({ id: itemId, x: e.clientX, y: e.clientY });
    document.body.style.cursor = 'grabbing';

    const onMove = (ev: PointerEvent) => {
      setDraggingItem({ id: itemId, x: ev.clientX, y: ev.clientY });
    };

    const onUp = (ev: PointerEvent) => {
      isDraggingRef.current = false;
      setDraggingItem(null);
      document.body.style.cursor = 'default';
      if (ev.clientY > 96) {
        setIsOpen(false);
      }
      onDropItemToWorld(itemId, ev.clientX, ev.clientY);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <>
      <div className={`pocket-bar-shell ${isOpen ? 'open' : ''}`}>
        <div className="pocket-bar-slots">
          {items.length === 0 ? (
            <div className="pocket-empty-dot" aria-hidden="true" />
          ) : (
            items.map((itemId) => {
              const meta = TRANSFERABLE_ITEMS_CATALOG[itemId];
              return (
                <button
                  key={itemId}
                  type="button"
                  className="pocket-slot-btn"
                  onMouseEnter={() =>
                    onHoverLabel?.(lang === 'zh' ? meta.titleZh : meta.titleEn)
                  }
                  onMouseLeave={() => onHoverLabel?.(null)}
                  onPointerDown={(e) => startDragItem(itemId, e)}
                >
                  {itemId === 'prop_cassette' ? (
                    <svg viewBox="0 0 36 24" width="34" height="22" aria-hidden="true">
                      <rect
                        x="1"
                        y="1"
                        width="34"
                        height="22"
                        fill="#2b2e31"
                        stroke="#8a8272"
                        strokeWidth="1.5"
                      />
                      <rect x="4" y="4" width="28" height="10" fill="#dfd7c8" />
                      <circle cx="12" cy="9" r="2.2" fill="#1c1915" />
                      <circle cx="24" cy="9" r="2.2" fill="#1c1915" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 28 28" width="26" height="26" aria-hidden="true">
                      <rect
                        x="3"
                        y="2"
                        width="22"
                        height="24"
                        fill="#d8cdb6"
                        stroke="#8a8272"
                        strokeWidth="1.5"
                      />
                      <rect x="6" y="5" width="16" height="13" fill="#3b3128" />
                    </svg>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* First-Time Acquisition Icon-Only Signpost (Zero Text) */}
        {showFirstHint && (
          <div className="pocket-first-hint-badge" aria-hidden="true">
            <svg viewBox="0 0 42 22" width="42" height="22">
              <line
                x1="4"
                y1="3"
                x2="38"
                y2="3"
                stroke="#dfd7c8"
                strokeWidth="2"
              />
              <polygon points="14,15 14,7 19,11" fill="#e8c86b" />
              <line
                x1="28"
                y1="6"
                x2="28"
                y2="16"
                stroke="#dfd7c8"
                strokeWidth="2"
              />
              <polyline
                points="24,13 28,17 32,13"
                fill="none"
                stroke="#dfd7c8"
                strokeWidth="2"
              />
            </svg>
          </div>
        )}
      </div>

      {/* Drag Ghost Icon */}
      {draggingItem && (
        <div
          className="pocket-drag-ghost"
          style={{
            left: `${draggingItem.x - 18}px`,
            top: `${draggingItem.y - 14}px`,
          }}
        >
          {draggingItem.id === 'prop_cassette' ? (
            <svg viewBox="0 0 36 24" width="36" height="24" aria-hidden="true">
              <rect
                x="1"
                y="1"
                width="34"
                height="22"
                fill="#2b2e31"
                stroke="#ffe8a8"
                strokeWidth="2"
              />
              <rect x="4" y="4" width="28" height="10" fill="#dfd7c8" />
            </svg>
          ) : (
            <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
              <rect
                x="3"
                y="2"
                width="22"
                height="24"
                fill="#d8cdb6"
                stroke="#ffe8a8"
                strokeWidth="2"
              />
            </svg>
          )}
        </div>
      )}
    </>
  );
};

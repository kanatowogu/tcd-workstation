import React, { useRef } from 'react';
import { soundEngine } from '../../utils/soundEngine';
import { TASKBAR_H, VIRTUAL_CRT_H, VIRTUAL_CRT_W } from './osTypes';

interface RetroWindowProps {
  id: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
  zIndex: number;
  isActive: boolean;
  isMaximized?: boolean;
  isCorrupted?: boolean;
  isFairyTale?: boolean;
  closable?: boolean;
  peelClass?: string;
  containerRef: React.RefObject<HTMLDivElement>;
  onFocus: () => void;
  onClose: () => void;
  onToggleMaximize: () => void;
  onDragEnd?: () => void;
  onMove: (x: number, y: number) => void;
  onResize: (width: number, height: number) => void;
  children: React.ReactNode;
}

export const RetroWindow: React.FC<RetroWindowProps> = ({
  id,
  title,
  x,
  y,
  width,
  height,
  minWidth,
  minHeight,
  zIndex,
  isActive,
  isMaximized = false,
  isCorrupted = false,
  isFairyTale = false,
  closable = true,
  peelClass = '',
  containerRef,
  onFocus,
  onClose,
  onToggleMaximize,
  onMove,
  onDragEnd,
  onResize,
  children,
}) => {
  const dragStartRef = useRef<{
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    scale: number;
  } | null>(null);

  const resizeStartRef = useRef<{
    startClientX: number;
    startClientY: number;
    origW: number;
    origH: number;
    scale: number;
    axis: 'e' | 's' | 'se';
  } | null>(null);

  const getScale = (): { sx: number; sy: number } => {
    const el = containerRef.current;
    if (!el) return { sx: 1, sy: 1 };
    const rect = el.getBoundingClientRect();
    return {
      sx: rect.width > 0 ? rect.width / VIRTUAL_CRT_W : 1,
      sy: rect.height > 0 ? rect.height / VIRTUAL_CRT_H : 1,
    };
  };

  const handleTitlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    onFocus();

    const { sx, sy } = getScale();
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    let restoredFromMax = !isMaximized;
    let origX = x;
    let origY = y;
    let activeW = width;

    dragStartRef.current = {
      startClientX,
      startClientY,
      origX,
      origY,
      scale: sx,
    };

    let moved = false;
    const handleMove = (moveEvent: PointerEvent) => {
      if (!dragStartRef.current) return;
      const rawDx = moveEvent.clientX - startClientX;
      const rawDy = moveEvent.clientY - startClientY;

      if (!restoredFromMax) {
        if (Math.hypot(rawDx, rawDy) < 8) return;
        restoredFromMax = true;
        onToggleMaximize();
        const el = containerRef.current;
        if (el) {
          const rect = el.getBoundingClientRect();
          const cursorVirtualX = (moveEvent.clientX - rect.left) / sx;
          origX = Math.max(4, Math.min(VIRTUAL_CRT_W - activeW - 4, cursorVirtualX - activeW * 0.5));
          origY = 8;
          dragStartRef.current = {
            startClientX: moveEvent.clientX,
            startClientY: moveEvent.clientY,
            origX,
            origY,
            scale: sx,
          };
          onMove(Math.round(origX), Math.round(origY));
          return;
        }
      }

      const dx = (moveEvent.clientX - dragStartRef.current.startClientX) / sx;
      const dy = (moveEvent.clientY - dragStartRef.current.startClientY) / sy;
      const maxX = Math.max(4, VIRTUAL_CRT_W - activeW - 4);
      const maxY = Math.max(4, VIRTUAL_CRT_H - TASKBAR_H - 36);
      const nextX = Math.min(Math.max(4, dragStartRef.current.origX + dx), maxX);
      const nextY = Math.min(Math.max(4, dragStartRef.current.origY + dy), maxY);
      moved ||= Math.abs(dx) + Math.abs(dy) > 5;
      onMove(Math.round(nextX), Math.round(nextY));
    };

    const handleUp = () => {
      if (moved) onDragEnd?.();
      dragStartRef.current = null;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
      window.removeEventListener('blur', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    window.addEventListener('blur', handleUp);
  };

  const startResize = (
    e: React.PointerEvent<HTMLDivElement>,
    axis: 'e' | 's' | 'se'
  ) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    onFocus();
    if (isMaximized) return;

    const { sx, sy } = getScale();
    resizeStartRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      origW: width,
      origH: height,
      scale: sx,
      axis,
    };

    const handleMove = (moveEvent: PointerEvent) => {
      if (!resizeStartRef.current) return;
      const { startClientX, startClientY, origW, origH, axis: a } =
        resizeStartRef.current;
      const dx = (moveEvent.clientX - startClientX) / sx;
      const dy = (moveEvent.clientY - startClientY) / sy;

      const maxW = Math.max(minWidth, VIRTUAL_CRT_W - x - 4);
      const maxH = Math.max(minHeight, VIRTUAL_CRT_H - TASKBAR_H - y - 4);

      const nextW =
        a === 'e' || a === 'se'
          ? Math.min(Math.max(minWidth, origW + dx), maxW)
          : origW;
      const nextH =
        a === 's' || a === 'se'
          ? Math.min(Math.max(minHeight, origH + dy), maxH)
          : origH;

      onResize(Math.round(nextW), Math.round(nextH));
    };

    const handleUp = () => {
      resizeStartRef.current = null;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
      window.removeEventListener('blur', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    window.addEventListener('blur', handleUp);
  };

  return (
    <section
      className={`tcd-win ${isActive ? 'tcd-win-active' : ''} ${
        isCorrupted ? 'tcd-win-corrupted' : ''
      } ${isMaximized ? 'tcd-win-maximized' : ''} ${peelClass}`}
      data-win-id={id}
      style={{
        left: `${isMaximized ? 0 : x}px`,
        top: `${isMaximized ? 0 : y}px`,
        width: `${isMaximized ? VIRTUAL_CRT_W : width}px`,
        height: `${isMaximized ? VIRTUAL_CRT_H - TASKBAR_H : height}px`,
        zIndex,
      }}
      onPointerDown={onFocus}
    >
      <header
        className="tcd-win-titlebar"
        onPointerDown={handleTitlePointerDown}
        onDoubleClick={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          soundEngine.playKeyClick();
          onToggleMaximize();
        }}
      >
        <span className="tcd-win-title-icon" aria-hidden="true">
          {isFairyTale ? '☺' : '▪'}
        </span>
        <span className="tcd-win-title">{title}</span>
        <div className="tcd-win-controls">
          <button
            type="button"
            className="tcd-win-ctrl-btn"
            aria-label={isMaximized ? 'Restore' : 'Maximize'}
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.playKeyClick();
              onToggleMaximize();
            }}
            title={isMaximized ? 'Restore' : 'Maximize'}
          >
            {isMaximized ? '❐' : '□'}
          </button>
          <button
            type="button"
            className="tcd-win-ctrl-btn tcd-win-close"
            aria-label="Close"
            onClick={(e) => {
              e.stopPropagation();
              if (closable) {
                soundEngine.playKeyClick();
                onClose();
              } else {
                soundEngine.playGlitch();
              }
            }}
            title={closable ? 'Close' : 'LOCKED'}
          >
            {closable ? '×' : '!'}
          </button>
        </div>
      </header>

      <div className="tcd-win-body">{children}</div>

      {/* Drag-to-resize handles (Right edge, Bottom edge, Bottom-Right corner grip) */}
      {!isMaximized && (
        <>
          <div
            className="tcd-resize-e"
            onPointerDown={(e) => startResize(e, 'e')}
            aria-hidden="true"
          />
          <div
            className="tcd-resize-s"
            onPointerDown={(e) => startResize(e, 's')}
            aria-hidden="true"
          />
          <div
            className="tcd-resize-se"
            onPointerDown={(e) => startResize(e, 'se')}
            title="Drag to resize"
            aria-hidden="true"
          />
        </>
      )}
    </section>
  );
};

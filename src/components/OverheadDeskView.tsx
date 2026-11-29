import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CH01_DOSSIERS,
  CH01_REFS,
  DOSSIER_H,
  DOSSIER_W,
  TAG_CATEGORY_LABELS,
} from '../data/chapter01Dossiers';
import {
  ActiveChuteOp,
  Ch01DocId,
  Ch01RefId,
  CorrectionTagCard,
  CorrectionTagCategory,
  DeskItemPos,
  DeskSurfaceItemId,
  DossierRuntimeState,
  Language,
  RedactionStroke,
} from '../types';
import { soundEngine } from '../utils/soundEngine';
import { EmployeeManualDrawer } from './EmployeeManualDrawer';
import { OpticalMagnifier, MAG_LENS_RADIUS } from './OpticalMagnifier';
import { PhysicalFamilyPhoto } from './PhysicalFamilyPhoto';

interface OverheadDeskViewProps {
  lang: Language;
  deskLayout: Record<DeskSurfaceItemId, DeskItemPos>;
  redactionHistory: Record<Ch01DocId, RedactionStroke[]>;
  tagCards: CorrectionTagCard[];
  dossiers: Record<Ch01DocId, DossierRuntimeState>;
  magnifierOnDesk: boolean;
  magnifierDeskPos: { x: number; y: number };
  deskBiscuitsCount: number;
  activeChuteOp: ActiveChuteOp;
  markerMode: boolean;
  onToggleMarkerMode: () => void;
  onMoveDeskItem: (id: DeskSurfaceItemId, x: number, y: number) => void;
  onBringDeskItemToFront: (id: DeskSurfaceItemId) => void;
  onAddRedactionStroke: (docId: Ch01DocId, stroke: RedactionStroke) => void;
  onUndoRedaction: () => void;
  onResetDossierInk: (docId: Ch01DocId) => void;
  onDispenseTagCard: () => void;
  onToggleTagCategory: (cardId: string, cat: CorrectionTagCategory) => void;
  onMoveTagCard: (
    cardId: string,
    x: number,
    y: number,
    attachedDocId: Ch01DocId | null
  ) => void;
  onDetachTagCard: (cardId: string) => void;
  onSubmitDossier: (docId: Ch01DocId) => void;
  onMoveMagnifier: (x: number, y: number) => void;
  onEatDeskBiscuit: () => void;
  onPocketDeskBiscuits: () => void;
  onExit: () => void;
}

const STAGE_W = 1280;
const STAGE_H = 720;
const CHUTE_RECT = { x: 1094, y: 186, w: 144, h: 164 };

const ALL_CATEGORIES: CorrectionTagCategory[] = [
  'figures',
  'dates',
  'personnel',
  'events',
  'images',
  'other',
];

function drawChiselSegment(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(dist / 2));
  ctx.fillStyle = '#12100e';
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = x1 + dx * t;
    const py = y1 + dy * t;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.22);
    ctx.fillRect(-5, -11, 10, 22);
    ctx.restore();
  }
}

const DossierInkCanvas: React.FC<{
  docId: Ch01DocId;
  strokes: RedactionStroke[];
  livePoints: Array<{ x: number; y: number }> | null;
  interactive: boolean;
  isMirror: boolean;
  onStartStroke?: (e: React.PointerEvent<HTMLCanvasElement>) => void;
}> = ({ docId, strokes, livePoints, interactive, isMirror, onStartStroke }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, DOSSIER_W * 2, DOSSIER_H * 2);
    ctx.save();
    ctx.scale(2, 2);

    const renderList = livePoints
      ? [...strokes, { id: 'live', points: livePoints, width: 20 }]
      : strokes;

    for (const s of renderList) {
      const pts = s.points;
      if (pts.length === 0) continue;
      if (pts.length === 1) {
        drawChiselSegment(ctx, pts[0].x, pts[0].y, pts[0].x + 1, pts[0].y);
      } else {
        for (let i = 1; i < pts.length; i++) {
          drawChiselSegment(ctx, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
        }
      }
    }
    ctx.restore();
  }, [strokes, livePoints]);

  return (
    <canvas
      ref={canvasRef}
      width={DOSSIER_W * 2}
      height={DOSSIER_H * 2}
      className={`dossier-ink-canvas ${interactive ? 'interactive' : ''}`}
      data-testid={isMirror ? undefined : `ink-canvas-${docId}`}
      data-stroke-count={isMirror ? undefined : strokes.length}
      onPointerDown={interactive && !isMirror ? onStartStroke : undefined}
    />
  );
};

export const OverheadDeskView: React.FC<OverheadDeskViewProps> = ({
  lang,
  deskLayout,
  redactionHistory,
  tagCards,
  dossiers,
  magnifierOnDesk,
  magnifierDeskPos,
  deskBiscuitsCount,
  activeChuteOp,
  markerMode,
  onToggleMarkerMode,
  onMoveDeskItem,
  onBringDeskItemToFront,
  onAddRedactionStroke,
  onUndoRedaction,
  onDispenseTagCard,
  onToggleTagCategory,
  onMoveTagCard,
  onDetachTagCard,
  onSubmitDossier,
  onMoveMagnifier,
  onEatDeskBiscuit,
  onPocketDeskBiscuits,
  onExit,
}) => {
  const [manualOpen, setManualOpen] = useState(false);
  const [altHeld, setAltHeld] = useState(false);
  const [penBadgeVisible, setPenBadgeVisible] = useState(false);
  const [chuteHovered, setChuteHovered] = useState(false);
  const [biscuitMenuOpen, setBiscuitMenuOpen] = useState(false);
  const [scale, setScale] = useState(1);
  const [obsSignal, setObsSignal] = useState({ x: 0, y: 0, tick: 0 });
  const [liveStroke, setLiveStroke] = useState<{
    docId: Ch01DocId;
    points: Array<{ x: number; y: number }>;
  } | null>(null);

  const penTimerRef = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateScale = () => {
      const s = Math.min(
        window.innerWidth / STAGE_W,
        window.innerHeight / STAGE_H
      );
      setScale(Math.max(0.5, s));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  // Track Alt key + Ctrl+Z undo + Escape exit
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Alt') {
        setAltHeld(true);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        e.stopPropagation();
        onUndoRedaction();
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (biscuitMenuOpen) {
          setBiscuitMenuOpen(false);
          return;
        }
        if (manualOpen) {
          setManualOpen(false);
          return;
        }
        if (markerMode) {
          onToggleMarkerMode();
          return;
        }
        onExit();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt') setAltHeld(false);
    };
    const onBlur = () => setAltHeld(false);

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [biscuitMenuOpen, manualOpen, markerMode, onExit, onToggleMarkerMode, onUndoRedaction]);

  const toStageCoords = useCallback((clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: clientX, y: clientY };
    return {
      x: ((clientX - rect.left) / rect.width) * STAGE_W,
      y: ((clientY - rect.top) / rect.height) * STAGE_H,
    };
  }, []);

  const bumpPhotoObs = useCallback(
    (stageX: number, stageY: number) => {
      const photoPos = deskLayout.family_photo;
      const dx = (stageX - (photoPos.x + 92)) / 220;
      const dy = (stageY - (photoPos.y + 84)) / 220;
      setObsSignal((prev) => ({
        x: Math.max(-1, Math.min(1, dx)),
        y: Math.max(-1, Math.min(1, dy)),
        tick: prev.tick + 1,
      }));
    },
    [deskLayout.family_photo]
  );

  // Drag any desk surface item (strictly blocked when marker/Alt is active on a deliverable dossier)
  const startDragSurfaceItem = (
    id: DeskSurfaceItemId,
    e: React.PointerEvent<HTMLDivElement>,
    allowChuteDrop = false
  ) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, input, .tag-detach-btn')) {
      return;
    }
    const isDossier = id === 'd101' || id === 'd102' || id === 'd103';
    if (isDossier && (markerMode || altHeld || e.altKey)) {
      return;
    }

    e.stopPropagation();
    onBringDeskItemToFront(id);

    const startStage = toStageCoords(e.clientX, e.clientY);
    const orig = deskLayout[id];
    soundEngine.playPaperRustle();
    document.body.style.cursor = 'grabbing';

    const onMove = (ev: PointerEvent) => {
      const cur = toStageCoords(ev.clientX, ev.clientY);
      const nx = Math.max(46, Math.min(STAGE_W - 180, orig.x + cur.x - startStage.x));
      const ny = Math.max(20, Math.min(STAGE_H - 140, orig.y + cur.y - startStage.y));
      onMoveDeskItem(id, nx, ny);
      if (id === 'family_photo') {
        bumpPhotoObs(nx + 92, ny + 84);
      }
      if (allowChuteDrop) {
        const overChute =
          cur.x >= CHUTE_RECT.x - 16 &&
          cur.x <= CHUTE_RECT.x + CHUTE_RECT.w + 16 &&
          cur.y >= CHUTE_RECT.y - 16 &&
          cur.y <= CHUTE_RECT.y + CHUTE_RECT.h + 16;
        setChuteHovered(overChute);
      }
    };

    const onUp = (ev: PointerEvent) => {
      document.body.style.cursor = 'default';
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (allowChuteDrop) {
        const cur = toStageCoords(ev.clientX, ev.clientY);
        const overChute =
          cur.x >= CHUTE_RECT.x - 16 &&
          cur.x <= CHUTE_RECT.x + CHUTE_RECT.w + 16 &&
          cur.y >= CHUTE_RECT.y - 16 &&
          cur.y <= CHUTE_RECT.y + CHUTE_RECT.h + 16;
        setChuteHovered(false);
        if (overChute && isDossier) {
          onSubmitDossier(id);
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Start drawing a flat chisel-tip stroke on a Deliverable Dossier's dedicated HTML5 <canvas>
  const startRedactionStroke = (
    docId: Ch01DocId,
    e: React.PointerEvent<HTMLCanvasElement>
  ) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    onBringDeskItemToFront(docId);

    const canvasEl = e.currentTarget;
    const toLocalCanvas = (clientX: number, clientY: number) => {
      const rect = canvasEl.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(DOSSIER_W, ((clientX - rect.left) / rect.width) * DOSSIER_W)),
        y: Math.max(0, Math.min(DOSSIER_H, ((clientY - rect.top) / rect.height) * DOSSIER_H)),
      };
    };

    const first = toLocalCanvas(e.clientX, e.clientY);
    const points: Array<{ x: number; y: number }> = [first];
    setLiveStroke({ docId, points: [...points] });
    soundEngine.playMarkerStroke();
    let lastSound = performance.now();

    const onMove = (ev: PointerEvent) => {
      const pt = toLocalCanvas(ev.clientX, ev.clientY);
      const prev = points[points.length - 1];
      if (Math.hypot(pt.x - prev.x, pt.y - prev.y) < 2) return;
      points.push(pt);
      setLiveStroke({ docId, points: [...points] });

      const now = performance.now();
      if (now - lastSound > 130) {
        lastSound = now;
        soundEngine.playMarkerStroke();
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setLiveStroke(null);
      if (points.length >= 1) {
        onAddRedactionStroke(docId, {
          id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          points,
          width: 20,
        });
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Drag a Correction Tag Card across the desk & clip onto a dossier
  const startDragTagCard = (
    card: CorrectionTagCard,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, input, label')) return;
    e.stopPropagation();

    const startStage = toStageCoords(e.clientX, e.clientY);
    const origX = card.attachedDocId
      ? deskLayout[card.attachedDocId].x + DOSSIER_W - 76
      : card.x;
    const origY = card.attachedDocId
      ? deskLayout[card.attachedDocId].y - 10
      : card.y;

    document.body.style.cursor = 'grabbing';
    let lastX = origX;
    let lastY = origY;

    const onMove = (ev: PointerEvent) => {
      const cur = toStageCoords(ev.clientX, ev.clientY);
      lastX = Math.max(50, Math.min(STAGE_W - 190, origX + cur.x - startStage.x));
      lastY = Math.max(20, Math.min(STAGE_H - 130, origY + cur.y - startStage.y));
      onMoveTagCard(card.id, lastX, lastY, null);
    };

    const onUp = () => {
      document.body.style.cursor = 'default';
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);

      const cardCx = lastX + 78;
      const cardCy = lastY + 52;
      let matchedDoc: Ch01DocId | null = null;
      let topZ = -1;
      (['d101', 'd102', 'd103'] as Ch01DocId[]).forEach((docId) => {
        if (dossiers[docId].status === 'approved') return;
        const p = deskLayout[docId];
        if (
          cardCx >= p.x - 12 &&
          cardCx <= p.x + DOSSIER_W + 12 &&
          cardCy >= p.y - 16 &&
          cardCy <= p.y + DOSSIER_H + 12
        ) {
          if (p.zIndex > topZ) {
            topZ = p.zIndex;
            matchedDoc = docId;
          }
        }
      });

      if (matchedDoc) {
        soundEngine.playKeyClick();
        onMoveTagCard(card.id, lastX, lastY, matchedDoc);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Drag the Optical Magnifier
  const startDragMagnifier = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const startStage = toStageCoords(e.clientX, e.clientY);
    const orig = magnifierDeskPos;
    document.body.style.cursor = 'grabbing';

    const onMove = (ev: PointerEvent) => {
      const cur = toStageCoords(ev.clientX, ev.clientY);
      const nx = Math.max(20, Math.min(STAGE_W - 190, orig.x + cur.x - startStage.x));
      const ny = Math.max(20, Math.min(STAGE_H - 190, orig.y + cur.y - startStage.y));
      onMoveMagnifier(nx, ny);
      bumpPhotoObs(nx + MAG_LENS_RADIUS, ny + MAG_LENS_RADIUS);
    };

    const onUp = () => {
      document.body.style.cursor = 'default';
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const isChiselActive = markerMode || altHeld;

  const renderDeskSurfaceItems = (isMirror: boolean) => (
    <div className="desk-surface-items-layer">
      {/* 1. Arthur's Yellow Sticky Note (strict 0deg, natural coworker note) */}
      <div
        className="desk-arthur-note"
        data-testid={isMirror ? undefined : 'arthur-sticky-note'}
        style={{
          left: `${deskLayout.arthur_note.x}px`,
          top: `${deskLayout.arthur_note.y}px`,
          zIndex: deskLayout.arthur_note.zIndex,
        }}
        onPointerDown={
          isMirror ? undefined : (e) => startDragSurfaceItem('arthur_note', e)
        }
      >
        <div className="arthur-note-strip" />
        <div className="arthur-note-body">
          {lang === 'zh' ? (
            <>
              <p>今晚临时被抽调去西区，这几份配给单麻烦替我审完归档。桌角咖啡凉了别喝。</p>
              <div className="arthur-note-sign">——Arthur</div>
            </>
          ) : (
            <>
              <p>Pulled over to West Wing last minute. Mind finishing these ration &amp; shift forms for me? Coffee on the corner&apos;s cold—don&apos;t drink it.</p>
              <div className="arthur-note-sign">—Arthur</div>
            </>
          )}
        </div>
      </div>

      {/* 2. Little Reed Biscuits (retro foil/paper packet, crimped edges, NO 6/10 printed on wrapper) */}
      {deskBiscuitsCount > 0 && (
        <div
          className="desk-biscuits-pack"
          data-testid={isMirror ? undefined : 'desk-biscuits-pack'}
          title={
            lang === 'zh'
              ? `小芦苇饼干（余 ${deskBiscuitsCount} 块）`
              : `Little Reed Biscuits (${deskBiscuitsCount} left)`
          }
          style={{
            left: `${deskLayout.desk_biscuits.x}px`,
            top: `${deskLayout.desk_biscuits.y}px`,
            zIndex: deskLayout.desk_biscuits.zIndex,
          }}
          onPointerDown={
            isMirror ? undefined : (e) => startDragSurfaceItem('desk_biscuits', e)
          }
          onClick={
            isMirror
              ? undefined
              : (e) => {
                  e.stopPropagation();
                  setBiscuitMenuOpen((v) => !v);
                }
          }
          onContextMenu={
            isMirror
              ? undefined
              : (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setBiscuitMenuOpen(true);
                }
          }
        >
          <div className="biscuit-crimp-left" aria-hidden="true" />
          <div className="biscuit-crimp-right" aria-hidden="true" />
          <div className="biscuit-torn-corner" aria-hidden="true" />
          <div className="biscuit-foil-body">
            <div className="biscuit-pack-band">
              {lang === 'zh' ? '小芦苇牌' : 'LITTLE REED'}
            </div>
            <div className="biscuit-pack-emblem" aria-hidden="true" />
            <div className="biscuit-pack-title">
              {lang === 'zh' ? '粗粮茶饼' : 'OAT BISCUITS'}
            </div>
          </div>
          {!isMirror && biscuitMenuOpen && (
            <div
              className="desk-biscuit-actions"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  setBiscuitMenuOpen(false);
                  onEatDeskBiscuit();
                }}
              >
                {lang === 'zh' ? '吃一块' : 'Eat 1'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setBiscuitMenuOpen(false);
                  onPocketDeskBiscuits();
                }}
              >
                {lang === 'zh' ? '收入随身袋' : 'Pocket'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 3. Physical Family Photograph (strict 0deg) */}
      <div
        className="desk-photo-wrapper"
        style={{
          left: `${deskLayout.family_photo.x}px`,
          top: `${deskLayout.family_photo.y}px`,
          zIndex: deskLayout.family_photo.zIndex,
        }}
        onPointerDown={
          isMirror ? undefined : (e) => startDragSurfaceItem('family_photo', e)
        }
      >
        <PhysicalFamilyPhoto lang={lang} observationSignal={obsSignal} />
      </div>

      {/* 4. TYPE A — Reference / Bulletin Sheets (Newspaper / Mimeograph Gazette Style, non-redactable) */}
      {(['ref101', 'ref102'] as Ch01RefId[]).map((refId) => {
        const refSpec = CH01_REFS[refId];
        const pos = deskLayout[refId];
        return (
          <div
            key={refId}
            className="desk-newsprint-sheet"
            data-testid={isMirror ? undefined : `ref-${refId}`}
            style={{
              left: `${pos.x}px`,
              top: `${pos.y}px`,
              zIndex: pos.zIndex,
            }}
            onPointerDown={
              isMirror ? undefined : (e) => startDragSurfaceItem(refId, e)
            }
          >
            <div className="news-masthead">
              <div className="news-masthead-title">
                {lang === 'zh' ? refSpec.mastheadZh : refSpec.mastheadEn}
              </div>
              <div className="news-masthead-issue">
                {lang === 'zh' ? refSpec.issueZh : refSpec.issueEn}
              </div>
            </div>
            <div className="news-headline">
              {lang === 'zh' ? refSpec.headlineZh : refSpec.headlineEn}
            </div>
            <div className="news-subhead">
              {lang === 'zh' ? refSpec.subheadZh : refSpec.subheadEn}
            </div>
            <div className="news-columns">
              <p>{lang === 'zh' ? refSpec.columnsZh[0] : refSpec.columnsEn[0]}</p>
              <p>{lang === 'zh' ? refSpec.columnsZh[1] : refSpec.columnsEn[1]}</p>
            </div>
            <div className="news-summary-box">
              <div className="news-summary-head">
                {lang === 'zh' ? refSpec.boxTitleZh : refSpec.boxTitleEn}
              </div>
              {refSpec.boxRows.map((r, i) => (
                <div key={i} className="news-summary-row">
                  <span>{lang === 'zh' ? r.labelZh : r.labelEn}</span>
                  <strong>{lang === 'zh' ? r.valZh : r.valEn}</strong>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {/* 5. TYPE B — Deliverable Dossiers (Official Institutional Filing Forms, redactable & chute-submittable) */}
      {(['d101', 'd102', 'd103'] as Ch01DocId[]).map((docId) => {
        const docState = dossiers[docId];
        if (docState.status === 'approved') return null;

        const spec = CH01_DOSSIERS[docId];
        const pos = deskLayout[docId];
        const strokes = redactionHistory[docId] ?? [];
        const attachedTags = tagCards.filter((c) => c.attachedDocId === docId);

        return (
          <div
            key={docId}
            className={`desk-dossier-sheet ${
              isChiselActive ? 'chisel-cursor' : ''
            } ${docState.status === 'processing' ? 'is-processing' : ''}`}
            data-testid={isMirror ? undefined : `dossier-${docId}`}
            style={{
              left: `${pos.x}px`,
              top: `${pos.y}px`,
              zIndex: pos.zIndex,
            }}
            onPointerDown={
              isMirror
                ? undefined
                : (e) => {
                    if (markerMode || altHeld || e.altKey) return;
                    startDragSurfaceItem(docId, e, true);
                  }
            }
          >
            {/* Subtle left filing margin rule */}
            <div className="dossier-filing-margin" aria-hidden="true">
              <span className="filing-punch" />
              <span className="filing-punch" />
            </div>

            {/* Returned Feedback Slip */}
            {docState.feedbackSlip && (
              <div
                className={`dossier-feedback-slip ${
                  docState.feedbackSlip.handwritten ? 'slip-handwritten' : ''
                }`}
                data-testid={isMirror ? undefined : `feedback-slip-${docId}`}
              >
                <div>
                  {lang === 'zh'
                    ? docState.feedbackSlip.textZh
                    : docState.feedbackSlip.textEn}
                </div>
                {docState.feedbackSlip.surveillanceNoteZh && (
                  <div className="slip-surveillance-note">
                    {lang === 'zh'
                      ? docState.feedbackSlip.surveillanceNoteZh
                      : docState.feedbackSlip.surveillanceNoteEn}
                  </div>
                )}
              </div>
            )}

            {/* Official Form Header */}
            <div className="form-header-row">
              <span className="form-code-box">{spec.code}</span>
              <span className="form-stamp-box">
                {lang === 'zh' ? spec.stampZh : spec.stampEn}
              </span>
            </div>
            <h4 className="form-title">
              {lang === 'zh' ? spec.titleZh : spec.titleEn}
            </h4>
            <div className="form-submeta">
              <span>{lang === 'zh' ? spec.departmentZh : spec.departmentEn}</span>
              <span>{lang === 'zh' ? spec.dateZh : spec.dateEn}</span>
            </div>

            {/* Structured Institutional Table Grid */}
            <div className="form-table-grid">
              {spec.lines.map((line) => (
                <div
                  key={line.id}
                  className={`form-table-row ${
                    line.isDiscretionary ? 'discretionary-row' : ''
                  }`}
                >
                  <div className="form-cell-label">
                    {lang === 'zh' ? line.labelZh : line.labelEn}
                  </div>
                  <div className="form-cell-value">
                    {lang === 'zh' ? line.valueZh : line.valueEn}
                  </div>
                </div>
              ))}
            </div>

            <div className="form-footnote">
              {lang === 'zh' ? spec.footnoteZh : spec.footnoteEn}
            </div>

            {/* Dedicated 1:1 HTML5 Canvas Overlay for Chisel-Tip Marker */}
            <DossierInkCanvas
              docId={docId}
              strokes={strokes}
              livePoints={
                liveStroke && liveStroke.docId === docId ? liveStroke.points : null
              }
              interactive={isChiselActive}
              isMirror={isMirror}
              onStartStroke={(e) => startRedactionStroke(docId, e)}
            />

            {/* Clipped Tag Cards attached to this dossier */}
            {attachedTags.map((card, cIdx) => (
              <div
                key={card.id}
                className="correction-tag-card attached"
                data-testid={isMirror ? undefined : `attached-tag-${docId}`}
                style={{
                  right: `${-14 - cIdx * 6}px`,
                  top: `${12 + cIdx * 10}px`,
                }}
                onPointerDown={
                  isMirror ? undefined : (e) => startDragTagCard(card, e)
                }
              >
                <div className="tag-card-head">
                  <span>{spec.code}</span>
                  {!isMirror && (
                    <button
                      type="button"
                      className="tag-detach-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDetachTagCard(card.id);
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>
                <div className="tag-cat-grid">
                  {ALL_CATEGORIES.map((cat) => {
                    const checked = card.categories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        className={`tag-cat-chip ${checked ? 'checked' : ''}`}
                        onClick={
                          isMirror
                            ? undefined
                            : (e) => {
                                e.stopPropagation();
                                soundEngine.playKeyClick();
                                onToggleTagCategory(card.id, cat);
                              }
                        }
                      >
                        <span className="tag-check-box">{checked ? '✓' : ''}</span>
                        <span>{TAG_CATEGORY_LABELS[cat][lang]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        );
      })}

      {/* 6. Loose Physical Correction Tag Cards on Desk */}
      {tagCards
        .filter((c) => c.attachedDocId === null)
        .map((card) => (
          <div
            key={card.id}
            className="correction-tag-card"
            data-testid={isMirror ? undefined : `tag-card-${card.id}`}
            style={{
              left: `${card.x}px`,
              top: `${card.y}px`,
              zIndex: card.zIndex,
            }}
            onPointerDown={
              isMirror ? undefined : (e) => startDragTagCard(card, e)
            }
          >
            <div className="tag-card-head">
              <span>{lang === 'zh' ? '更正卡' : 'TAG CARD'}</span>
            </div>
            <div className="tag-cat-grid">
              {ALL_CATEGORIES.map((cat) => {
                const checked = card.categories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`tag-cat-chip ${checked ? 'checked' : ''}`}
                    onClick={
                      isMirror
                        ? undefined
                        : (e) => {
                            e.stopPropagation();
                            soundEngine.playKeyClick();
                            onToggleTagCategory(card.id, cat);
                          }
                    }
                  >
                    <span className="tag-check-box">{checked ? '✓' : ''}</span>
                    <span>{TAG_CATEGORY_LABELS[cat][lang]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
    </div>
  );

  return (
    <div
      className={`overhead-desk-backdrop ${
        isChiselActive ? 'chisel-cursor-global' : ''
      }`}
      data-testid="overhead-desk-view"
      onPointerMove={(e) => {
        const pt = toStageCoords(e.clientX, e.clientY);
        bumpPhotoObs(pt.x, pt.y);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (biscuitMenuOpen) {
          setBiscuitMenuOpen(false);
          return;
        }
        if (manualOpen) {
          setManualOpen(false);
          return;
        }
        if (markerMode) {
          onToggleMarkerMode();
          return;
        }
        onExit();
      }}
    >
      <div
        ref={stageRef}
        className="overhead-desk-stage"
        style={{ transform: `scale(${scale})` }}
      >
        {/* Dark Matte Desk Pad */}
        <div className="overhead-desk-mat" />

        {/* Left-Edge Slide-Out Employee Manual */}
        <EmployeeManualDrawer
          lang={lang}
          isOpen={manualOpen}
          onSetOpen={setManualOpen}
        />

        {/* Physical Top-Down Wood/Metal Business-Card Tag Tray (Top-Right) */}
        <div
          className="tag-tray-prop"
          data-testid="tag-holder-prop"
          role="button"
          tabIndex={0}
          title={lang === 'zh' ? '抽取一张更正卡' : 'Pull a Tag Card'}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.stopPropagation();
            soundEngine.playPaperRustle();
            onDispenseTagCard();
          }}
        >
          <div className="tag-tray-well">
            <div className="tag-tray-card-stack-3" />
            <div className="tag-tray-card-stack-2" />
            <div className="tag-tray-card-top">
              <span className="tray-card-line short" />
              <span className="tray-card-line" />
              <span className="tray-card-line" />
            </div>
          </div>
        </div>

        {/* Physical Recessed Dark-Steel & Brass Pneumatic Chute Slot (Drag-to-Submit ONLY) */}
        <div
          className={`pneumatic-chute-physical ${chuteHovered ? 'drag-hover' : ''} ${
            activeChuteOp ? 'is-busy' : ''
          }`}
          data-testid="pneumatic-chute-slot"
        >
          <div className="chute-housing-plate">
            <span className="chute-rivet tl" />
            <span className="chute-rivet tr" />
            <span className="chute-rivet bl" />
            <span className="chute-rivet br" />
            <div className="chute-brass-collar">
              <div className="chute-recessed-slot" />
            </div>
            <span
              className={`chute-pilot-light ${activeChuteOp ? 'amber' : 'green'}`}
            />
          </div>
        </div>

        {/* Realistic Slim Shaded Chisel-Tip Marker Pen (Right Edge) */}
        <div className="desk-marker-dock">
          {penBadgeVisible && !markerMode && (
            <div className="pen-shortcut-badge desk-pen-badge" aria-hidden="true">
              <span className="pixel-keycap">ALT</span>
              <span className="badge-plus">+</span>
              <svg className="pixel-mouse-icon" viewBox="0 0 14 18" width="14" height="18">
                <rect x="1" y="1" width="12" height="16" rx="4" fill="#1f1c18" stroke="#dfd7c8" strokeWidth="1.5" />
                <rect x="2" y="2" width="4.5" height="6" rx="2" fill="#e8c86b" />
                <line x1="7" y1="2" x2="7" y2="8.5" stroke="#dfd7c8" strokeWidth="1" />
                <line x1="1.5" y1="8.5" x2="12.5" y2="8.5" stroke="#dfd7c8" strokeWidth="1" />
              </svg>
            </div>
          )}

          <button
            type="button"
            className={`desk-marker-pen ${markerMode ? 'active' : ''}`}
            data-testid="desk-marker-pen"
            aria-label={lang === 'zh' ? '斜头记号笔' : 'Chisel-Tip Marker'}
            onMouseEnter={() => {
              penTimerRef.current = window.setTimeout(
                () => setPenBadgeVisible(true),
                150
              );
            }}
            onMouseLeave={() => {
              if (penTimerRef.current) window.clearTimeout(penTimerRef.current);
              setPenBadgeVisible(false);
            }}
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.playKeyClick();
              onToggleMarkerMode();
            }}
          >
            <div className="marker-chisel-nib" />
            <div className="marker-collar" />
            <div className="marker-barrel">
              <div className="marker-clip" />
            </div>
          </button>
        </div>

        {/* All Orthogonal Papers, Note, Biscuits, Photo, and Tag Cards */}
        {renderDeskSurfaceItems(false)}

        {/* Live 2.0x Optical Magnifier */}
        {magnifierOnDesk && (
          <OpticalMagnifier
            x={magnifierDeskPos.x}
            y={magnifierDeskPos.y}
            onPointerDown={startDragMagnifier}
            renderDeskMirror={() => renderDeskSurfaceItems(true)}
          />
        )}
      </div>
    </div>
  );
};

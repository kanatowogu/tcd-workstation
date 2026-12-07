import { withBase } from '../../../utils/withBase';
import React, { useEffect, useRef, useState } from 'react';
import {
  AlbumPhotoId,
  NormalizedFaceOval,
  NormalizedRect,
  VINTAGE_PHOTO_ORDER,
  VINTAGE_PHOTOS,
  VintagePhotoConfig,
} from '../../../data/photoMaskConfig';
import { ActStage, Language, RouteChoiceKey } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';
import { getCampaignScript } from '../../../data/campaignScript';
import { inkSpread } from '../../../utils/campaignDesk';

interface PicturesAppProps {
  lang: Language;
  actStage: ActStage;
  routeDecisions?: Partial<Record<RouteChoiceKey, 'A' | 'B'>>;
  onRecordRouteChoice?: (key: RouteChoiceKey, side: 'A' | 'B', weight: number, feedback: string) => void;
  onDiscoverAnomaly: (key: string, subtitle?: string) => void;
}

const CANVAS_W = 720;
const CANVAS_H = 540;

interface BlurLayers {
  soft: HTMLCanvasElement;
  deep: HTMLCanvasElement;
  drawX: number;
  drawY: number;
  drawW: number;
  drawH: number;
}

function buildBlurLayers(img: HTMLImageElement): BlurLayers {
  const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const canvasAspect = CANVAS_W / CANVAS_H;

  let drawW = CANVAS_W;
  let drawH = CANVAS_H;
  let drawX = 0;
  let drawY = 0;

  if (imgAspect > canvasAspect) {
    drawH = CANVAS_H;
    drawW = drawH * imgAspect;
    drawX = (CANVAS_W - drawW) * 0.5;
  } else {
    drawW = CANVAS_W;
    drawH = drawW / imgAspect;
    drawY = (CANVAS_H - drawH) * 0.5;
  }

  // Create two blurred offscreen versions using downscale+filter for smooth optical defocus
  const makeBlur = (scale: number, filterPx: number): HTMLCanvasElement => {
    const tmp = document.createElement('canvas');
    tmp.width = Math.max(32, Math.round(CANVAS_W * scale));
    tmp.height = Math.max(24, Math.round(CANVAS_H * scale));
    const tctx = tmp.getContext('2d')!;
    tctx.imageSmoothingEnabled = true;
    tctx.imageSmoothingQuality = 'high';
    tctx.drawImage(
      img,
      drawX * scale,
      drawY * scale,
      drawW * scale,
      drawH * scale
    );

    const out = document.createElement('canvas');
    out.width = CANVAS_W;
    out.height = CANVAS_H;
    const octx = out.getContext('2d')!;
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    try {
      octx.filter = `blur(${filterPx}px)`;
    } catch {
      // Fallback relies on downscale/upscale smoothness
    }
    octx.drawImage(tmp, 0, 0, CANVAS_W, CANVAS_H);
    octx.filter = 'none';
    return out;
  };

  return {
    soft: makeBlur(0.18, 6),
    deep: makeBlur(0.11, 11),
    drawX,
    drawY,
    drawW,
    drawH,
  };
}

/**
 * Crisp digital black-block corruption covering ONLY the protagonist's eyes and mouth.
 * Leaves hair, nose bridge, chin, and grey knit sweater completely clear.
 */
function drawDigitalRedactionBlock(
  ctx: CanvasRenderingContext2D,
  rect: NormalizedRect,
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number,
  seed: number,
  spread: number
) {
  const pw = Math.max(8, Math.round(rect.w * drawW * (1 + spread * 0.12)));
  const ph = Math.max(6, Math.round(rect.h * drawH * (1 + spread * 0.2)));
  const px = Math.round(drawX + (rect.x + rect.w / 2) * drawW - pw / 2);
  const py = Math.round(drawY + (rect.y + rect.h / 2) * drawH - ph / 2);
  const cell = 4;

  ctx.save();
  // Core solid corrupted black block
  ctx.fillStyle = '#050506';
  ctx.fillRect(px, py, pw, ph);

  // Subtle horizontal digital scanline bands inside the corrupted block
  ctx.fillStyle = '#121518';
  for (let sy = py + 2; sy < py + ph - 1; sy += 4) {
    ctx.fillRect(px + 1, sy, Math.max(2, pw - 2), 1);
  }

  // Sharp stepped mosaic edge pixels (strictly 1-cell border, never spilling onto nose/hair)
  const fringeOffsets = [
    [-cell, 0, cell, cell],
    [pw, cell, cell, cell],
    [Math.round(pw * 0.25), -2, cell * 2, 2],
    [Math.round(pw * 0.55), ph, cell * 2, 2],
  ];
  fringeOffsets.forEach(([ox, oy, ow, oh], idx) => {
    ctx.fillStyle = (idx + seed) % 2 === 0 ? '#060608' : '#1b2024';
    ctx.fillRect(px + ox, py + oy, ow, oh);
  });

  // Faint dark phosphor seam
  ctx.strokeStyle = 'rgba(18, 24, 28, 0.85)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
  ctx.restore();
}

interface FaceRuntimeState {
  offsetX: number;
  offsetY: number;
  evadeIntensity: number;
  shadowFlash: number; // 0..1 decaying over ~150ms when cursor sweeps rapidly across face
}

export const PicturesApp: React.FC<PicturesAppProps> = ({
  lang,
  actStage,
  routeDecisions,
  onRecordRouteChoice,
  onDiscoverAnomaly,
}) => {
  const photoChoice = actStage === 2 ? getCampaignScript(lang).v4.pcChoices.pc_choice_photo_s2 : null;
  const pickedPhotoChoice = routeDecisions?.pc_choice_photo_s2;
  const [selectedId, setSelectedId] = useState<AlbumPhotoId>(
    VINTAGE_PHOTO_ORDER[0]
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadFailed, setLoadFailed] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef<{
    x: number;
    y: number;
    prevX: number;
    prevY: number;
    inside: boolean;
    speed: number;
  }>({
    x: -1,
    y: -1,
    prevX: -1,
    prevY: -1,
    inside: false,
    speed: 0,
  });

  const photo: VintagePhotoConfig = VINTAGE_PHOTOS[selectedId];

  const handleSelect = (id: AlbumPhotoId) => {
    soundEngine.playKeyClick();
    setSelectedId(id);
    if (id === 'family_2582' && actStage >= 2) {
      onDiscoverAnomaly('album_family_2582', getCampaignScript(lang).stage2SyncAnomalies.photoContradictionSubtitle);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    let rafId = 0;

    setIsLoading(true);
    setLoadFailed(false);

    const img = new Image();
    img.decoding = 'async';

    // Reusable offscreen patch canvas for smoothly feathered facial oval blur
    const patchCanvas = document.createElement('canvas');
    patchCanvas.width = 240;
    patchCanvas.height = 240;
    const pctx = patchCanvas.getContext('2d')!;

    const faceStates: FaceRuntimeState[] = photo.evadingFaces.map(() => ({
      offsetX: 0,
      offsetY: 0,
      evadeIntensity: 0,
      shadowFlash: 0,
    }));

    const renderFrame = (
      layers: BlurLayers,
      dt: number,
      elapsed: number
    ) => {
      const { drawX, drawY, drawW, drawH, soft, deep } = layers;

      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.fillStyle = '#12100e';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // 1. Crisp original vintage photograph (hair, clothes, background, cake "25" stay razor-sharp!)
      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      // 2. Wife & Daughter gaze/cursor-evading soft defocus masks
      const ptr = pointerRef.current;
      // Decay tracked pointer speed smoothly
      ptr.speed *= Math.max(0, 1 - dt * 10);

      if (actStage >= 2) photo.evadingFaces.forEach((face: NormalizedFaceOval, idx: number) => {
        const st = faceStates[idx];
        const cx = drawX + face.cx * drawW;
        const cy = drawY + face.cy * drawH;
        const rx = face.rx * drawW;
        const ry = face.ry * drawH;
        const rot = face.rotRad ?? 0;

        let targetOx = Math.sin(elapsed * 0.9 + idx * 2.1) * 1.6;
        let targetOy = Math.cos(elapsed * 0.75 + idx * 1.7) * 1.4;
        let targetEvade = 0;

        if (ptr.inside) {
          const dx = cx - ptr.x;
          const dy = cy - ptr.y;
          const dist = Math.hypot(dx, dy);
          const triggerRadius = Math.max(rx, ry) * 2.4;

          if (dist < triggerRadius) {
            const proximity = 1 - dist / triggerRadius;
            targetEvade = Math.min(1, proximity * (actStage >= 2 ? 1.75 : 1.25));
            const nx = dist > 0.5 ? dx / dist : 0;
            const ny = dist > 0.5 ? dy / dist : -1;
            const shiftMag = 4 + proximity * (actStage >= 2 ? 17 : 10);
            targetOx += nx * shiftMag;
            targetOy += ny * shiftMag;

            // Rapid cursor sweep across the face triggers a fleeting ~150ms unsettling dark-shadow hint
            if (actStage >= 2 && dist < Math.max(rx, ry) * 1.15 && ptr.speed > 780) {
              st.shadowFlash = 1.0;
            }
          }
        }

        const lerp = Math.min(1, dt * 9);
        st.offsetX += (targetOx - st.offsetX) * lerp;
        st.offsetY += (targetOy - st.offsetY) * lerp;
        st.evadeIntensity += (targetEvade - st.evadeIntensity) * lerp;
        if (st.shadowFlash > 0) {
          st.shadowFlash = Math.max(0, st.shadowFlash - dt / 0.15);
        }

        // Render feathered localized blur patch onto patchCanvas
        const pw = Math.ceil(rx * 2.6);
        const ph = Math.ceil(ry * 2.6);
        if (patchCanvas.width < pw) patchCanvas.width = pw;
        if (patchCanvas.height < ph) patchCanvas.height = ph;

        pctx.clearRect(0, 0, pw, ph);
        pctx.save();
        pctx.globalCompositeOperation = 'source-over';

        // Source patch from soft blur shifted gently away from gaze
        const srcX = cx - pw * 0.5 - st.offsetX;
        const srcY = cy - ph * 0.5 - st.offsetY;
        pctx.drawImage(soft, srcX, srcY, pw, ph, 0, 0, pw, ph);

        // Blend deeper optical defocus as cursor moves closer
        if (st.evadeIntensity > 0.02) {
          pctx.globalAlpha = Math.min(0.95, 0.35 + st.evadeIntensity * 0.6);
          pctx.drawImage(
            deep,
            srcX - st.offsetX * 0.45,
            srcY - st.offsetY * 0.45,
            pw,
            ph,
            0,
            0,
            pw,
            ph
          );
          pctx.globalAlpha = 1;
        }

        // Subtle warm-sepia emulsion haze so features refuse to focus
        pctx.fillStyle = `rgba(38, 31, 25, ${0.12 + st.evadeIntensity * 0.16})`;
        pctx.fillRect(0, 0, pw, ph);

        // Fleeting ~150ms unsettling dark-shadow hint on rapid cursor sweep
        if (st.shadowFlash > 0.01) {
          const sa = st.shadowFlash;
          pctx.fillStyle = `rgba(10, 7, 7, ${sa * 0.42})`;
          pctx.fillRect(0, 0, pw, ph);
          pctx.fillStyle = `rgba(4, 3, 3, ${sa * 0.55})`;
          pctx.beginPath();
          pctx.ellipse(
            pw * 0.5 - rx * 0.28,
            ph * 0.5 - ry * 0.1,
            rx * 0.18,
            ry * 0.11,
            0,
            0,
            Math.PI * 2
          );
          pctx.ellipse(
            pw * 0.5 + rx * 0.28,
            ph * 0.5 - ry * 0.1,
            rx * 0.18,
            ry * 0.11,
            0,
            0,
            Math.PI * 2
          );
          pctx.fill();
        }

        // Feather ellipse mask tightly to facial oval so hair & surroundings remain razor-sharp
        pctx.globalCompositeOperation = 'destination-in';
        pctx.translate(pw * 0.5, ph * 0.5);
        pctx.rotate(rot);
        pctx.scale(rx, ry);
        const maskGrad = pctx.createRadialGradient(0, 0, 0.28, 0, 0, 1.0);
        maskGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
        maskGrad.addColorStop(0.68, 'rgba(0, 0, 0, 0.94)');
        maskGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        pctx.fillStyle = maskGrad;
        pctx.beginPath();
        pctx.arc(0, 0, 1, 0, Math.PI * 2);
        pctx.fill();
        pctx.restore();

        // Composite feathered facial blur patch cleanly onto main canvas
        ctx.drawImage(
          patchCanvas,
          0,
          0,
          pw,
          ph,
          cx - pw * 0.5,
          cy - ph * 0.5,
          pw,
          ph
        );
      });

      // 3. Protagonist's Face (family_2582.png): crisp digital black-block corruption ONLY on eyes & mouth
      if (actStage >= 2 && photo.protagonistRedactions) {
        const spread = inkSpread(actStage, performance.now());
        drawDigitalRedactionBlock(
          ctx,
          photo.protagonistRedactions.leftEye,
          drawX,
          drawY,
          drawW,
          drawH,
          1, spread
        );
        drawDigitalRedactionBlock(
          ctx,
          photo.protagonistRedactions.rightEye,
          drawX,
          drawY,
          drawW,
          drawH,
          2, spread
        );
        drawDigitalRedactionBlock(
          ctx,
          photo.protagonistRedactions.mouth,
          drawX,
          drawY,
          drawW,
          drawH,
          3, spread
        );
      }

      // Subtle vintage film border vignette
      ctx.strokeStyle = 'rgba(220, 206, 182, 0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, CANVAS_W - 2, CANVAS_H - 2);
    };

    img.onload = () => {
      if (cancelled) return;
      setIsLoading(false);
      const layers = buildBlurLayers(img);
      let lastTs = performance.now();
      let elapsed = 0;

      const tick = (now: number) => {
        if (cancelled) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;
        elapsed += dt;
        renderFrame(layers, dt, elapsed);
        rafId = window.requestAnimationFrame(tick);
      };

      renderFrame(layers, 0.016, 0);
      rafId = window.requestAnimationFrame(tick);
    };

    img.onerror = () => {
      if (cancelled) return;
      setIsLoading(false);
      setLoadFailed(true);
    };

    img.src = withBase(photo.src);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [actStage, photo]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const ny = ((e.clientY - rect.top) / rect.height) * CANVAS_H;

    const ptr = pointerRef.current;
    if (ptr.inside) {
      const dist = Math.hypot(nx - ptr.x, ny - ptr.y);
      ptr.speed = Math.max(ptr.speed * 0.6, dist * 60);
    }
    ptr.prevX = ptr.x;
    ptr.prevY = ptr.y;
    ptr.x = nx;
    ptr.y = ny;
    ptr.inside = true;
  };

  const handlePointerLeave = () => {
    pointerRef.current.inside = false;
    pointerRef.current.speed = 0;
  };

  return (
    <div className="os-split-explorer" data-testid="photo-album-app">
      <aside className="os-file-sidebar">
        <div className="os-sidebar-head">
          {lang === 'zh' ? '个人相册' : 'PHOTO ALBUM'}
        </div>
        <div className="os-file-list">
          {VINTAGE_PHOTO_ORDER.map((id) => {
            const item = VINTAGE_PHOTOS[id];
            return (
              <button
                key={id}
                type="button"
                data-testid={`album-item-${id}`}
                className={`os-file-item ${
                  id === selectedId ? 'selected' : ''
                }`}
                onClick={() => handleSelect(id)}
              >
                <span className="os-file-name">
                  {lang === 'zh' ? item.titleZh : item.titleEn}
                </span>
                <span className="os-file-meta">{item.dateCode}</span>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="os-pic-viewer" data-testid="album-viewer">
        <div className="os-photo-stage">
          <div className="os-photo-canvas-frame">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="os-photo-canvas"
              data-testid="album-photo-canvas"
              onPointerMove={handlePointerMove}
              onPointerLeave={handlePointerLeave}
            />
            {isLoading && (
              <div className="os-photo-status-overlay">
                {lang === 'zh' ? '正在读取底片影像…' : 'Loading photograph...'}
              </div>
            )}
            {loadFailed && (
              <div className="os-photo-status-overlay">
                {lang === 'zh' ? '影像扇区读取失败' : 'Unable to read image sector'}
              </div>
            )}
          </div>

          <div className="os-photo-meta-bar">
            <div className="os-photo-caption">
              {lang === 'zh' ? photo.captionZh : photo.captionEn}
            </div>
            <div className="os-photo-submeta">
              <span>
                {actStage >= 2 && photo.protagonistRedactions && (
                  lang === 'zh' ? '拍摄人：████████ · ' : 'Photographer: ████████ · '
                )}
                {lang === 'zh' ? `地点：${photo.locationZh}` : `Location: ${photo.locationEn}`}
              </span>
              {actStage >= 2 && photo.protagonistRedactions && (
                <span className="os-photo-anomaly-tag">
                  {lang === 'zh' ? '图像扇区异常' : 'Image Sector Fault'}
                </span>
              )}
            </div>
          </div>
          {photoChoice && onRecordRouteChoice && selectedId === 'family_2582' && (
            <div className="os-v4-choice-box" data-testid="pc-choice-photo-s2">
              <strong>{photoChoice.promptTitle}</strong>
              <p>{photoChoice.promptBody}</p>
              <div className="os-v4-choice-actions">
                <button
                  type="button"
                  className={`os-retro-btn ${pickedPhotoChoice === 'A' ? 'active' : ''}`}
                  disabled={Boolean(pickedPhotoChoice)}
                  onClick={() => {
                    soundEngine.playKeyClick();
                    onRecordRouteChoice(photoChoice.id, 'A', photoChoice.weight, photoChoice.optionAFeedback);
                  }}
                >
                  {photoChoice.optionALabel}
                </button>
                <button
                  type="button"
                  className={`os-retro-btn ${pickedPhotoChoice === 'B' ? 'active' : ''}`}
                  disabled={Boolean(pickedPhotoChoice)}
                  onClick={() => {
                    soundEngine.playKeyClick();
                    onRecordRouteChoice(photoChoice.id, 'B', photoChoice.weight, photoChoice.optionBFeedback);
                  }}
                >
                  {photoChoice.optionBLabel}
                </button>
              </div>
              {pickedPhotoChoice && (
                <p className="os-v4-choice-feedback">
                  {pickedPhotoChoice === 'A' ? photoChoice.optionAFeedback : photoChoice.optionBFeedback}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

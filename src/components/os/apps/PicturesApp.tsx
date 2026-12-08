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
import { ActStage, Language, PinnedPcRef, RouteChoiceKey } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';
import { getCampaignScript } from '../../../data/campaignScript';
import { getV5Script } from '../../../data/v5EndingsAndSetpieces';
import { inkSpread } from '../../../utils/campaignDesk';
import { PinRefButton } from './PinRefButton';

interface PicturesAppProps {
  lang: Language;
  actStage: ActStage;
  lockedRoute?: 'A' | 'B' | null;
  routeDecisions?: Partial<Record<RouteChoiceKey, 'A' | 'B'>>;
  onRecordRouteChoice?: (key: RouteChoiceKey, side: 'A' | 'B', weight: number, feedback: string) => void;
  onDiscoverAnomaly: (key: string, subtitle?: string) => void;
  pinnedRefIds?: string[];
  onPinRef?: (ref: PinnedPcRef) => void;
}

const CANVAS_W = 720;
const CANVAS_H = 540;
const PEEL_TILE = 36;
const PEEL_RADIUS = 49;
const PEEL_COVERAGE = 86;

const COMPOSITE_EDGE = [
  [0.34, 0.015], [0.46, 0.005], [0.51, 0.08], [0.49, 0.19],
  [0.47, 0.26], [0.49, 0.36], [0.51, 0.49], [0.49, 0.58],
  [0.43, 0.59], [0.39, 0.66], [0.38, 0.78], [0.43, 0.88],
  [0.37, 0.95], [0.34, 1], [0.24, 1], [0.24, 0.89],
  [0.19, 0.83], [0.14, 0.67], [0.13, 0.49], [0.17, 0.38],
  [0.23, 0.31], [0.33, 0.26], [0.35, 0.20], [0.33, 0.11],
] as const;

function drawDarkroomPlate(canvas: HTMLCanvasElement, photo: HTMLImageElement, layer: number, route: 'A' | 'B' | null) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.filter = layer === 3 && route === 'A' ? 'saturate(0.65) brightness(0.81)'
    : layer === 3 ? 'saturate(1.22) brightness(1.15) sepia(0.16)' : 'sepia(0.12)';
  ctx.drawImage(photo, 0, 0, CANVAS_W, CANVAS_H);
  ctx.filter = 'none';

  if (layer === 2 || (layer === 3 && route === 'B')) {
    ctx.beginPath();
    COMPOSITE_EDGE.forEach(([x, y], index) => {
      if (index === 0) ctx.moveTo(x * CANVAS_W, y * CANVAS_H);
      else ctx.lineTo(x * CANVAS_W, y * CANVAS_H);
    });
    ctx.closePath();
    if (layer === 2) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#bb392e';
      ctx.setLineDash([12, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.save();
      ctx.clip();
      // Reuse the print's wood grain to fill the excised composite silhouette.
      ctx.drawImage(photo, photo.naturalWidth * 0.11, 0, photo.naturalWidth * 0.057,
        photo.naturalHeight * 0.59, 85, 0, 290, CANVAS_H);
      const light = ctx.createRadialGradient(245, 220, 5, 245, 220, 245);
      light.addColorStop(0, '#ffe1a7b0');
      light.addColorStop(1, '#c78b3538');
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffe0a4c9';
      ctx.shadowColor = '#ffc66f';
      ctx.shadowBlur = 12;
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.moveTo(270, CANVAS_H);
        ctx.bezierCurveTo(88 + i * 37, 410, 260 - i * 18, 218, 138 + i * 31, 112 - i * 8);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  if (layer === 3 && route === 'A') {
    ctx.save();
    ctx.fillStyle = '#0f090bbd';
    ctx.shadowBlur = 13;
    ctx.shadowColor = '#0b0508';
    ctx.beginPath();
    ctx.ellipse(555, 129, 16, 28, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(556, 207, 39, 58, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function DarkroomPeel({ lang, photo, lockedRoute }: {
  lang: Language;
  photo: VintagePhotoConfig;
  lockedRoute: 'A' | 'B' | null;
}) {
  const script = getV5Script(lang).setpieces.s2DarkroomPeel;
  const finalLayer = lockedRoute === 'A' ? script.routeALayer3 : lockedRoute === 'B' ? script.routeBLayer3 : null;
  const layers = [...script.sharedLayers, finalLayer];
  const [removed, setRemoved] = useState(0);
  const [coated, setCoated] = useState(true);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const plateRef = useRef<HTMLCanvasElement>(null);
  const filmRef = useRef<HTMLCanvasElement>(null);
  const wipedTiles = useRef(new Set<number>());
  const keyboardPass = useRef(0);
  const stroke = useRef<{ id: number; x: number; y: number } | null>(null);
  const revealing = coated ? layers[removed] : null;
  const revealed = layers[removed - 1];
  const displayed = revealing ?? revealed;

  useEffect(() => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => setImage(img);
    img.src = withBase(photo.src);
    return () => { img.onload = null; };
  }, [photo.src]);

  React.useLayoutEffect(() => {
    if (plateRef.current && image && displayed) {
      drawDarkroomPlate(plateRef.current, image, displayed.layerIndex, lockedRoute);
    }
  }, [displayed, image, lockedRoute]);

  React.useLayoutEffect(() => {
    const ctx = filmRef.current?.getContext('2d');
    if (!ctx || !revealing) return;
    wipedTiles.current.clear();
    keyboardPass.current = 0;
    stroke.current = null;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    const film = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
    film.addColorStop(0, revealing.layerIndex === 1 ? '#48332a' : '#423a39');
    film.addColorStop(0.52, '#817367');
    film.addColorStop(1, '#282123');
    ctx.fillStyle = film;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#e0d2b328';
    for (let y = 2; y < CANVAS_H; y += 8) {
      ctx.fillRect((y * 71) % CANVAS_W, y, 100 + (y * 11) % 140, 1);
    }
  }, [revealing?.layerIndex]);

  const canvasPoint = (event: React.PointerEvent<HTMLCanvasElement>) => ({
    x: event.nativeEvent.offsetX * CANVAS_W / event.currentTarget.clientWidth,
    y: event.nativeEvent.offsetY * CANVAS_H / event.currentTarget.clientHeight,
  });

  const wipe = (ctx: CanvasRenderingContext2D, from: { x: number; y: number }, to: { x: number; y: number }) => {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = PEEL_RADIUS * 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x + 0.01, to.y);
    ctx.stroke();
    ctx.restore();

    const segments = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (PEEL_TILE / 2));
    const columns = CANVAS_W / PEEL_TILE;
    const rows = CANVAS_H / PEEL_TILE;
    for (let i = 0; i <= segments; i++) {
      const t = i / Math.max(1, segments);
      const x = from.x + (to.x - from.x) * t;
      const y = from.y + (to.y - from.y) * t;
      const col = Math.floor(x / PEEL_TILE);
      const row = Math.floor(y / PEEL_TILE);
      for (let cy = Math.max(0, row - 2); cy <= Math.min(rows - 1, row + 2); cy++) {
        for (let cx = Math.max(0, col - 2); cx <= Math.min(columns - 1, col + 2); cx++) {
          if (Math.hypot((cx + 0.5) * PEEL_TILE - x, (cy + 0.5) * PEEL_TILE - y) <= PEEL_RADIUS) {
            wipedTiles.current.add(cy * columns + cx);
          }
        }
      }
    }
  };

  const revealLayer = () => {
    soundEngine.playPaperRustle();
    setRemoved(removed + 1);
    setCoated(false);
  };

  return (
    <section className="os-v5-darkroom" data-testid="v5-darkroom-peel" data-layer={displayed?.layerIndex} data-revealed={removed}>
      <header><strong>{script.appTitle}</strong><p>{script.subtitle}</p></header>
      <div className="os-photo-canvas-frame os-v5-plate">
        <canvas ref={plateRef} width={CANVAS_W} height={CANVAS_H} className="os-photo-canvas" data-testid="album-photo-canvas" />
        {displayed?.stampedOverlayText && (
          <strong className="os-v5-photo-stamp" data-route={displayed.layerIndex === 3 ? lockedRoute : undefined}>
            {displayed.stampedOverlayText}
          </strong>
        )}
        {revealing && (
          <canvas ref={filmRef} width={CANVAS_W} height={CANVAS_H}
            className="os-v5-emulsion" data-testid="v5-emulsion-film"
            tabIndex={0} aria-label={revealing.wipePrompt}
            onKeyDown={event => {
              if (!image || (event.key !== 'Enter' && event.key !== ' ')) return;
              event.preventDefault();
              if (event.repeat) return;
              const ctx = event.currentTarget.getContext('2d');
              if (!ctx) return;
              const y = PEEL_RADIUS + keyboardPass.current * PEEL_RADIUS * 2;
              keyboardPass.current++;
              wipe(ctx, { x: 0, y }, { x: CANVAS_W, y });
              if (wipedTiles.current.size >= PEEL_COVERAGE) revealLayer();
            }}
            onPointerDown={event => {
              if (!image || event.button !== 0 || stroke.current) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              stroke.current = { id: event.pointerId, ...canvasPoint(event) };
            }}
            onPointerMove={event => {
              const previous = stroke.current;
              if (previous?.id !== event.pointerId) return;
              const ctx = event.currentTarget.getContext('2d');
              if (!ctx) return;
              const point = canvasPoint(event);
              wipe(ctx, previous, point);
              stroke.current = { id: event.pointerId, ...point };
            }}
            onPointerUp={event => {
              if (stroke.current?.id !== event.pointerId) return;
              stroke.current = null;
              if (wipedTiles.current.size >= PEEL_COVERAGE) revealLayer();
            }}
            onLostPointerCapture={event => {
              if (stroke.current?.id === event.pointerId) stroke.current = null;
            }}
          />
        )}
      </div>
      <div className="os-v5-plate-caption" aria-live="polite">
        <strong>{displayed?.title}</strong>
        <p>{revealing ? revealing.wipePrompt : revealed?.revealCaption}</p>
      </div>
      {!coated && layers[removed] && (
        <button type="button" className="os-retro-btn" onClick={() => setCoated(true)}>
          {layers[removed]?.wipePrompt}
        </button>
      )}
    </section>
  );
}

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
  lockedRoute = null,
  routeDecisions,
  onRecordRouteChoice,
  onDiscoverAnomaly,
  pinnedRefIds = [],
  onPinRef,
}) => {
  const photoChoice = actStage === 2 ? getCampaignScript(lang).v4.pcChoices.pc_choice_photo_s2 : null;
  const pickedPhotoChoice = routeDecisions?.pc_choice_photo_s2;
  const [selectedId, setSelectedId] = useState<AlbumPhotoId>(() =>
    actStage >= 2 ? 'family_2582' : VINTAGE_PHOTO_ORDER[0]
  );

  useEffect(() => {
    if (actStage >= 2) setSelectedId('family_2582');
  }, [actStage]);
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
  // Utilitarian S2 Darkroom Emulsion Peel retired in v6.0; clean gaze-evading viewer & S2 choice preserved
  const showDarkroom = false;

  const handleSelect = (id: AlbumPhotoId) => {
    soundEngine.playKeyClick();
    setSelectedId(id);
    if (id === 'family_2582' && actStage >= 2) {
      onDiscoverAnomaly('album_family_2582');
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
  }, [actStage, photo, showDarkroom]);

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

      <div className={`os-pic-viewer${showDarkroom ? ' os-pic-viewer-darkroom' : ''}`} data-testid="album-viewer">
        <div className="os-photo-stage">
          {showDarkroom ? <DarkroomPeel lang={lang} photo={photo} lockedRoute={lockedRoute} /> : <>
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
            <div className="os-photo-meta-head">
              <div className="os-photo-caption">
                {lang === 'zh' ? photo.captionZh : photo.captionEn}
              </div>
              {onPinRef && (
                <PinRefButton
                  lang={lang}
                  pinned={pinnedRefIds.includes(`pictures-${photo.id}`)}
                  onToggle={() =>
                    onPinRef({
                      id: `pictures-${photo.id}`,
                      sourceApp: 'pictures',
                      code: photo.dateCode,
                      titleZh: photo.titleZh,
                      titleEn: photo.titleEn,
                      bodyZh: `${photo.captionZh}\n${
                        actStage >= 2 && photo.protagonistRedactions ? '拍摄人：████████ · ' : ''
                      }地点：${photo.locationZh}`,
                      bodyEn: `${photo.captionEn}\n${
                        actStage >= 2 && photo.protagonistRedactions ? 'Photographer: ████████ · ' : ''
                      }Location: ${photo.locationEn}`,
                      imageSrc: photo.src,
                    })
                  }
                />
              )}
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
          </>}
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

import { useEffect, useRef } from 'react';
import { withBase } from '../utils/withBase';
import { VINTAGE_PHOTOS } from '../data/photoMaskConfig';
import { loadBranchBManifest, type RevealRect } from './PixelTheatre';

const WIDTH = 320;
const HEIGHT = 180;
const MATRIX = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const WARM = [[5, 10, 7], [42, 29, 34], [185, 138, 122], [245, 227, 204]];
const CRIMSON = [[11, 2, 4], [196, 30, 58]];
const DEFAULT_PLATE = 'assets/branch_b/tcd_reveal_reverse_302.png';
const PHOTO = VINTAGE_PHOTOS.family_2582;
const EYE_BAR: RevealRect = { x: 94, y: 41, width: 36, height: 8 };
const MOUTH_BAR: RevealRect = { x: 103, y: 60, width: 15, height: 5 };
const PHOTO_FRAME: RevealRect = { x: 276, y: 115, width: 37, height: 42 };

function surface() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  return canvas;
}

function paintPhoto(ctx: CanvasRenderingContext2D, image: HTMLImageElement, inkMs: number, closeup: boolean) {
  if (!image.naturalWidth) return;
  const x = closeup ? 0 : 2;
  const y = closeup ? 0 : 2;
  const w = closeup ? 144 : 31;
  const h = closeup ? 108 : 35;
  ctx.fillStyle = '#201217';
  ctx.fillRect(x - 5, y - 5, w + 10, h + 10);
  ctx.fillStyle = '#b98a7a';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.drawImage(image, x, y, w, h);
  if (inkMs >= 1800) return;
  for (const [index, rect] of Object.values(PHOTO.protagonistRedactions ?? {}).entries()) {
    const progress = Math.max(0, Math.min(1, (inkMs - index * 160) / 1480));
    const inkX = Math.round(x + rect.x * w);
    const inkY = Math.round(y + rect.y * h);
    const inkW = Math.ceil(rect.w * w * (1 - progress));
    const inkH = Math.max(1, Math.ceil(rect.h * h));
    ctx.fillStyle = '#09060a';
    ctx.fillRect(inkX, inkY, inkW, inkH);
    if (progress > 0 && progress < 1) {
      ctx.fillStyle = '#22151a';
      ctx.fillRect(inkX + inkW, inkY - Math.round(progress * 7), inkH, Math.max(1, inkW / 2));
    }
  }
}

function drawBloom(ctx: CanvasRenderingContext2D, tick: number, elapsed: number) {
  for (let i = 0; i < 8; i++) {
    const age = (tick + i * 11) % 110;
    const x = Math.round(255 - age * .61 + Math.sin(age / 10 + i) * 11 + (i % 3) * 12);
    const y = Math.round(48 + age * .72 + (i % 4) * 7);
    ctx.fillStyle = '#815057';
    ctx.fillRect(x, y + 2, 5, 3);
    ctx.fillStyle = '#c68d82';
    ctx.fillRect(x + 1, y + 1, 3, 6);
    ctx.fillStyle = '#f5e3cc';
    ctx.fillRect(x + 1, y + 2, 2, 3);
  }
  for (let i = 0; i < 3; i++) {
    const age = tick - (20 + i * 78);
    if (age < 0 || age > 142) continue;
    const x = Math.round(310 - age * 1.95);
    const y = Math.round(50 + i * 17 + Math.sin(age * .14) * 9);
    const spread = Math.floor(tick / 2) % 2 === 0;
    ctx.fillStyle = '#f5e3cc';
    ctx.fillRect(x - (spread ? 3 : 2), y - 2, spread ? 3 : 2, 3);
    ctx.fillRect(x + 1, y - 2, spread ? 3 : 2, 3);
    ctx.fillStyle = '#b98a7a';
    ctx.fillRect(x, y - 1, 1, 4);
  }
  for (let i = 0; i < Math.min(4, Math.floor(elapsed / 5600)); i++) {
    ctx.fillStyle = '#b97770';
    ctx.fillRect(152 - i * 3, 178 - i * 3, 5, 1);
    ctx.fillRect(271 + i * 2, 177 - i * 4, 1, 6);
  }
  if (elapsed > 24000) {
    ctx.fillStyle = '#f5e3cc';
    ctx.fillRect(119, 155, 5, 2);
    ctx.fillStyle = '#c68d82';
    ctx.fillRect(121, 154, 3, 4);
  }
}

function drawCrimson(ctx: CanvasRenderingContext2D, plate: HTMLCanvasElement, tick: number) {
  const press = Math.floor(tick / 4) % 3;
  ctx.drawImage(plate, 162, 101, 67, 53, 162 - press, 101 + press, 67, 53);
  ctx.fillStyle = '#0b0204';
  for (let i = 0; i < 9; i++) {
    const angle = tick * (.43 + i * .038) + i * 2.4;
    const x = Math.round(260 + Math.cos(angle) * (17 + i % 3 * 7));
    const y = Math.round(40 + Math.sin(angle) * (13 + i % 3 * 7));
    ctx.fillRect(x, y, 3, 1);
    ctx.fillRect(x + 1, y - 1, 1, 3);
  }
  ctx.fillStyle = '#c41e3a';
  for (let i = 0; i < 32; i++) {
    const y = Math.floor(i * 1.7);
    const x = Math.floor(318 - i * 1.3 + Math.sin(i * .43) * 4);
    ctx.fillRect(x, y, 2, 1);
    if (i % 7 < 3) ctx.fillRect(x - 4 + (i % 7), y - 4, 2, 1);
  }
}

export function WorkstationReveal({ src = DEFAULT_PLATE, closing, variant = 'B', skipBuildup = false }: {
  src?: string; closing: boolean; variant?: 'A' | 'B'; skipBuildup?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gaze = useRef({ x: 0, y: 0 });
  const peelAt = useRef<number | null>(null);
  useEffect(() => { peelAt.current = closing ? performance.now() : null; }, [closing]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    const plate = surface();
    const base = plate.getContext('2d', { willReadFrequently: true });
    const camera = surface();
    const shot = camera.getContext('2d');
    if (!ctx || !base || !shot) return;
    ctx.imageSmoothingEnabled = base.imageSmoothingEnabled = shot.imageSmoothingEnabled = false;
    const img = new Image();
    const portrait = new Image();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const crimson = variant === 'A';
    const palette = crimson ? CRIMSON : WARM;
    const darkness = crimson ? '#0b0204' : '#050a07';
    const start = performance.now();
    let active = true;
    let eye = EYE_BAR;
    let mouth = MOUTH_BAR;
    let photo = PHOTO_FRAME;
    let pins = [{ x: 104, y: 45 }, { x: 120, y: 45 }];
    let glintX = 0;
    let glintY = 0;

    const prepare = () => {
      base.drawImage(img, 0, 0, WIDTH, HEIGHT);
      const pixels = base.getImageData(0, 0, WIDTH, HEIGHT);
      for (let y = 0; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) {
          const pos = (y * WIDTH + x) * 4;
          const luma = (pixels.data[pos] * .24 + pixels.data[pos + 1] * .63 + pixels.data[pos + 2] * .13) / 255;
          const threshold = (MATRIX[(y % 4) * 4 + x % 4] + .5) / 16;
          const level = crimson ? Number(luma * 1.16 > threshold + .13) :
            Math.min(3, Math.floor(Math.pow(luma, .85) * 3.12 + 1 - threshold));
          pixels.data.set(palette[level], pos);
          pixels.data[pos + 3] = 255;
        }
      }
      base.putImageData(pixels, 0, 0);
    };

    const draw = () => {
      const now = performance.now();
      const elapsed = now - start;
      const tick = reduced ? 0 : Math.floor(elapsed / (crimson ? 167 : 125));
      const peel = peelAt.current === null ? -1 : now - peelAt.current;
      ctx.fillStyle = darkness;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      if (!img.naturalWidth) return;

      // Flash and displaced plate use whole pixels, with a reduced-motion still.
      if (crimson && !reduced && tick === 5) {
        ctx.fillStyle = '#c41e3a';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        return;
      }
      const shift = crimson && tick >= 3 && tick <= 4 ? 4 : 0;
      const chest = !reduced && Math.floor(tick / 16) % 2 && !crimson;
      ctx.drawImage(plate, shift, 0);
      ctx.save();
      ctx.translate(shift, 0);
      if (chest) ctx.drawImage(plate, 88, 79, 67, 49, 88, 80, 67, 49);
      if (crimson) drawCrimson(ctx, plate, tick);
      else {
        ctx.save();
        ctx.translate(photo.x + 5, photo.y + 1);
        ctx.transform(.99, 0, -.16, 1, 0, 0);
        paintPhoto(ctx, portrait, Math.max(0, peel), false);
        ctx.restore();
        drawBloom(ctx, tick, elapsed);
      }

      glintX += (gaze.current.x - glintX) * .45;
      glintY += (gaze.current.y - glintY) * .45;
      ctx.fillStyle = crimson ? '#0b0204' : '#050a07';
      ctx.fillRect(eye.x, eye.y, eye.width, eye.height);
      ctx.fillRect(mouth.x, mouth.y, mouth.width, mouth.height);
      ctx.fillStyle = crimson ? '#c41e3a' : '#f5e3cc';
      if ((tick % 39 !== 26 && tick % 39 !== 27) || reduced) {
        for (const pin of pins) {
          const x = Math.max(eye.x, Math.min(eye.x + eye.width - 2, pin.x + Math.round(glintX * 3)));
          const y = Math.max(eye.y, Math.min(eye.y + eye.height - 1, pin.y + Math.round(glintY * 2)));
          ctx.fillRect(x, y, 2, 1);
        }
      }
      const close = gaze.current.x < -.05 && gaze.current.x > -.65 && gaze.current.y < -.15 && gaze.current.y > -.8;
      const ramp = (Math.sin((tick % (close ? 12 : 16)) / (close ? 12 : 16) * Math.PI * 2 - Math.PI / 2) + 1) / 2;
      if (!reduced && ramp > .75) {
        ctx.fillRect(mouth.x + 3, mouth.y + Math.floor(mouth.height / 2), Math.max(1, mouth.width - 6), close && ramp > .92 ? 2 : 1);
      }
      ctx.restore();

      if (peel >= 0 && !crimson && portrait.naturalWidth) {
        shot.drawImage(plate, 204, 108, 114, 64, 0, 0, WIDTH, HEIGHT);
        shot.fillStyle = '#12090f9c';
        shot.fillRect(0, 0, WIDTH, HEIGHT);
        shot.save();
        shot.transform(1, -.055, -.14, .97, 96, 37);
        paintPhoto(shot, portrait, reduced ? 1800 : peel, true);
        shot.restore();
        if (reduced || peel >= 150) ctx.drawImage(camera, 0, 0);
        else drawOrderedTiles(ctx, peel / 150, (x, y, w, h) => ctx.drawImage(camera, x, y, w, h, x, y, w, h));
      } else if (!crimson && !skipBuildup && !reduced && elapsed < 4350) {
        ctx.fillStyle = darkness;
        drawOrderedTiles(ctx, 1 - Math.max(0, (elapsed - 350) / 4000), (x, y, w, h) => ctx.fillRect(x, y, w, h));
      }
    };

    img.onload = () => { prepare(); draw(); };
    img.src = withBase(src);
    if (!crimson) portrait.src = withBase(PHOTO.src);
    loadBranchBManifest().then(({ reveal }) => {
      if (!active || !reveal) return;
      if (withBase(reveal.asset ?? DEFAULT_PLATE) !== withBase(src)) return;
      // The manifest is authored against the 640x360 reverse plate.
      const scaled = ({ x, y, width, height }: RevealRect) => ({
        x: Math.round(x / 2), y: Math.round(y / 2), width: Math.round(width / 2), height: Math.round(height / 2),
      });
      if (reveal.eyeBar) eye = scaled(reveal.eyeBar);
      if (reveal.mouthBar) mouth = scaled(reveal.mouthBar);
      if (reveal.deskPhotoRect) photo = scaled(reveal.deskPhotoRect);
      if (reveal.pinpoints?.length) pins = reveal.pinpoints.map(({ x, y }) => ({ x: Math.round(x / 2), y: Math.round(y / 2) }));
    });
    draw();
    const timer = window.setInterval(draw, 42);
    return () => {
      active = false;
      img.onload = null;
      window.clearInterval(timer);
    };
  }, [src, variant, skipBuildup]);

  return <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} data-testid="workstation-reveal" data-variant={variant}
    aria-hidden="true" onPointerMove={(event) => {
      const rect = event.currentTarget.getBoundingClientRect();
      gaze.current = { x: 2 * (event.clientX - rect.left) / rect.width - 1, y: 2 * (event.clientY - rect.top) / rect.height - 1 };
    }} onPointerLeave={() => { gaze.current = { x: 0, y: 0 }; }} />;
}

function drawOrderedTiles(ctx: CanvasRenderingContext2D, progress: number,
  tile: (x: number, y: number, width: number, height: number) => void) {
  for (let y = 0; y < ctx.canvas.height; y += 2) {
    for (let x = 0; x < ctx.canvas.width; x += 2) {
      if (MATRIX[((y / 2) % 4) * 4 + (x / 2) % 4] < progress * 16) tile(x, y, 2, 2);
    }
  }
}

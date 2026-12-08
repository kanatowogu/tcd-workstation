import { useEffect, useRef } from 'react';
import { withBase } from '../utils/withBase';
import { VINTAGE_PHOTOS } from '../data/photoMaskConfig';
import { loadBranchBManifest, type RevealRect } from './PixelTheatre';

const WIDTH = 320;
const HEIGHT = 180;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const WARM = [[11, 8, 10], [65, 45, 40], [168, 127, 97], [246, 222, 187]];
const CRIMSON = [[11, 2, 4], [196, 30, 58]];
const DEFAULT_PLATE = 'assets/branch_b/tcd_reveal_reverse_302.png';
const PHOTO = VINTAGE_PHOTOS.family_2582;
const EYE_BAR: RevealRect = { x: 94, y: 41, width: 36, height: 8 };
const MOUTH_BAR: RevealRect = { x: 103, y: 60, width: 15, height: 5 };
const PHOTO_FRAME: RevealRect = { x: 276, y: 115, width: 37, height: 42 };
const POWER_DOWN_MS = 1700;
const BOOT_START_MS = 2300;
const BOOT_END_MS = 6500;
const CAMERA_MS = 1250;
const PEEL_MS = 2550;

type Context = CanvasRenderingContext2D;

const unit = (n: number) => Math.min(1, Math.max(0, n));
function ease(n: number) {
  const t = unit(n);
  return t * t * (3 - 2 * t);
}

function surface(width = WIDTH, height = HEIGHT) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function preparePlate(ctx: Context, image: HTMLImageElement, crimson: boolean) {
  ctx.drawImage(image, 0, 0, WIDTH, HEIGHT);
  const frame = ctx.getImageData(0, 0, WIDTH, HEIGHT);
  const palette = crimson ? CRIMSON : WARM;
  for (let y = 0, offset = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++, offset += 4) {
      const { data } = frame;
      const luma = (data[offset] * .24 + data[offset + 1] * .63 + data[offset + 2] * .13) / 255;
      const threshold = (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16;
      const lamp = Math.max(0, 1 - Math.hypot((x - 254) / 146, (y - 55) / 136));
      const lit = unit((luma - .035) * (1.16 + lamp * .22));
      const level = crimson ? Number(luma > .35 + (threshold - .5) * .4)
        : Math.min(3, Math.floor(lit * 3 + threshold));
      data.set(palette[level], offset);
      data[offset + 3] = 255;
    }
  }
  ctx.putImageData(frame, 0, 0);
}

function drawInk(ctx: Context, x: number, y: number, w: number, h: number, ms: number) {
  for (const [index, rect] of Object.values(PHOTO.protagonistRedactions ?? {}).entries()) {
    const progress = ease((ms - index * 210) / (PEEL_MS - 420));
    if (progress >= 1) continue;
    const left = x + rect.x * w;
    const top = y + rect.y * h;
    const width = rect.w * w;
    const height = Math.max(1, rect.h * h);
    const edge = left + width * (1 - progress);
    ctx.fillStyle = '#100a0b';
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(edge, top);
    ctx.lineTo(Math.max(left, edge - height * progress * .5), top + height);
    ctx.lineTo(left, top + height);
    ctx.fill();
    if (progress === 0) continue;

    const curl = Math.sin(progress * Math.PI) * height;
    ctx.beginPath();
    ctx.moveTo(edge, top + height);
    ctx.quadraticCurveTo(edge + curl * 2, top + height * .6, edge + curl, top - curl * 1.6);
    ctx.quadraticCurveTo(edge - curl, top - curl, edge - curl * .8, top + height * .65);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#78534a';
    ctx.lineWidth = .65;
    ctx.beginPath();
    ctx.moveTo(edge, top + height * .65);
    ctx.quadraticCurveTo(edge + curl * 1.5, top, edge + curl, top - curl * 1.6);
    ctx.stroke();
  }
}

function drawPhoto(ctx: Context, image: HTMLImageElement, w: number, h: number, inkMs: number) {
  ctx.fillStyle = '#211514';
  ctx.fillRect(-4, -4, w + 8, h + 8);
  ctx.fillStyle = '#b39271';
  ctx.fillRect(-2, -2, w + 4, h + 4);
  ctx.drawImage(image, 0, 0, w, h);
  drawInk(ctx, 0, 0, w, h, inkMs);
}

function drawBloom(ctx: Context, seconds: number) {
  for (let i = 0; i < 10; i++) {
    const age = (seconds * (3.1 + i % 4 * .4) + i * 16.7) % 130;
    const x = Math.round(255 - age * .72 + Math.sin(age * .083 + i) * 9 + (i % 3) * 13);
    const y = Math.round(44 + age * .83 + i % 4 * 8);
    const narrow = Math.cos(age * .12 + i) < .32;
    ctx.globalAlpha = Math.min(1, age / 15, (130 - age) / 15) * .72;
    ctx.fillStyle = '#a3745e';
    ctx.fillRect(x, y + 2, narrow ? 2 : 5, 2);
    ctx.fillStyle = '#f6debb';
    ctx.fillRect(x + 1, y, narrow ? 1 : 3, narrow ? 4 : 5);
  }

  for (let i = 0; i < 3; i++) {
    const age = (seconds * (8 + i) + i * 63 + 18) % 230;
    const x = Math.round(301 - age + Math.sin(age * .055) * 9);
    const y = Math.round(44 + i * 18 + Math.sin(age * .095 + i) * 10);
    const wing = 2 + Math.round(Math.abs(Math.sin(seconds * 5 + i * 2)) * 3);
    ctx.globalAlpha = Math.min(1, age / 24, (230 - age) / 28) * .86;
    ctx.fillStyle = '#0b080a';
    ctx.fillRect(x - wing, y - 2, wing * 2 + 1, 2);
    ctx.fillRect(x - wing + 1, y, wing * 2 - 1, 2);
    ctx.fillRect(x, y - 2, 1, 5);
    ctx.fillStyle = '#a77f61';
    ctx.fillRect(x - wing + 1, y - 2, 1, 1);
    ctx.fillRect(x + wing - 1, y - 2, 1, 1);
  }
  ctx.globalAlpha = 1;
}

function drawFlies(ctx: Context, seconds: number) {
  for (let i = 0; i < 7; i++) {
    const angle = seconds * (1.05 + i * .13) + i * 2.4;
    const x = Math.round(255 + Math.cos(angle) * (11 + i % 3 * 10) + Math.sin(angle * 3) * 3);
    const y = Math.round(40 + Math.sin(angle) * (8 + i % 3 * 6));
    ctx.fillStyle = '#c41e3a';
    ctx.fillRect(x - 1, y, 4, 1);
    ctx.fillStyle = '#0b0204';
    ctx.fillRect(x, y - 1, 2, 3);
  }
}

function createBayerMasks(ctx: Context) {
  const masks = [];
  for (let step = 1; step < 16; step++) {
    const tile = surface(8, 8);
    const stamp = tile.getContext('2d')!;
    for (let i = 0; i < BAYER.length; i++) {
      if (BAYER[i] >= step) stamp.fillRect((i % 4) * 2, Math.floor(i / 4) * 2, 2, 2);
    }
    masks.push(ctx.createPattern(tile, 'repeat'));
  }
  return masks;
}

function obscure(ctx: Context, masks: (CanvasPattern | null)[], progress: number) {
  const step = Math.round(unit(progress) * 16);
  if (step === 0) ctx.clearRect(0, 0, WIDTH, HEIGHT);
  const mask = masks[step - 1];
  if (!mask) return;
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.globalCompositeOperation = 'source-over';
}

function powerDown(ctx: Context, elapsed: number) {
  const life = 1 - ease(elapsed / POWER_DOWN_MS);
  const halfHeight = Math.ceil(HEIGHT / 2 * life ** 2);
  const halfWidth = Math.ceil(WIDTH / 2 * life ** .43);
  const left = WIDTH / 2 - halfWidth;
  const top = HEIGHT / 2 - halfHeight;
  ctx.fillStyle = `rgb(154 117 77 / ${.24 * life})`;
  for (let y = top; y < top + halfHeight * 2; y += 3) ctx.fillRect(left, y, halfWidth * 2, 1);
  ctx.fillStyle = `rgb(246 222 187 / ${Math.sin(life * Math.PI) * .5})`;
  ctx.fillRect(left, HEIGHT / 2, halfWidth * 2, 1);
}

function scanlines(ctx: Context, progress: number) {
  ctx.fillStyle = `rgb(11 8 10 / ${.12 + (1 - progress) * .24})`;
  for (let y = 1; y < HEIGHT; y += 3) ctx.fillRect(0, y, WIDTH, 1);
  if (progress < 1) {
    const y = Math.floor(progress * HEIGHT);
    ctx.fillStyle = `rgb(246 222 187 / ${(1 - progress) * .14})`;
    ctx.fillRect(0, y, WIDTH, 2);
  }
}

export function WorkstationReveal({ src = DEFAULT_PLATE, closing, variant = 'B', skipBuildup = false, onReady, onReveal }: {
  src?: string;
  closing: boolean;
  variant?: 'A' | 'B';
  skipBuildup?: boolean;
  onReady?: () => void;
  onReveal?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gaze = useRef({ x: 0, y: 0 });
  const cues = useRef({ closing, onReady, onReveal });

  useEffect(() => { cues.current = { closing, onReady, onReveal }; }, [closing, onReady, onReveal]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    const plate = surface();
    const base = plate.getContext('2d', { willReadFrequently: true });
    if (!ctx || !base) return;
    ctx.imageSmoothingEnabled = base.imageSmoothingEnabled = false;
    const image = new Image();
    const portrait = new Image();
    const crimson = variant === 'A';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const boot = !crimson && !skipBuildup && !reduced;
    const masks = boot ? createBayerMasks(ctx) : [];
    const startedAt = performance.now();
    const dark = crimson ? '#0b0204' : '#0b080a';
    const light = crimson ? '#c41e3a' : '#f6debb';
    let active = true;
    let frame = 0;
    let previous = startedAt;
    let plateReady = false;
    let assetsSettled = false;
    let readySent = false;
    let portraitFailed = crimson;
    let peelRequestedAt: number | null = null;
    let cameraAt: number | null = null;
    let peelAt: number | null = null;
    let eye = EYE_BAR;
    let mouth = MOUTH_BAR;
    let photo = PHOTO_FRAME;
    let pins = [{ x: 104, y: 45 }, { x: 120, y: 45 }];
    let slitX = 110;
    let slitY = 63;
    let glintX = 0;
    let glintY = 0;

    function drawScene(output: Context, seconds: number, follow: number) {
      output.drawImage(plate, 0, 0);
      if (crimson) drawFlies(output, seconds);
      else {
        if (portrait.naturalWidth) {
          output.save();
          output.transform(1, .06, -.23, 1, photo.x + 7, photo.y + 1);
          drawPhoto(output, portrait, photo.width - 8, photo.height - 3, 0);
          output.restore();
        }
        drawBloom(output, seconds);
      }

      glintX += (gaze.current.x - glintX) * follow;
      glintY += (gaze.current.y - glintY) * follow;
      output.fillStyle = dark;
      output.fillRect(eye.x, eye.y, eye.width, eye.height);
      output.fillRect(mouth.x, mouth.y, mouth.width, mouth.height);
      output.fillStyle = light;
      for (const pin of pins) {
        const x = Math.max(eye.x, Math.min(eye.x + eye.width - 2, pin.x + glintX * 3.8));
        const y = Math.max(eye.y, Math.min(eye.y + eye.height - 1, pin.y + glintY * 2.1));
        output.fillRect(crimson ? Math.round(x) : x, crimson ? Math.round(y) : y, 2, 1);
      }
      const breath = (1 - Math.cos(seconds * 1.45)) / 2;
      const width = 1 + Math.round(breath * 4);
      output.fillRect(slitX - Math.floor(width / 2), slitY, width, 1);
    }

    function drawCloseup(output: Context, fraction: number, inkMs: number) {
      const zoom = ease(fraction);
      const cropWidth = WIDTH - 128 * zoom;
      const cropHeight = HEIGHT - 72 * zoom;
      output.drawImage(plate, WIDTH - cropWidth, HEIGHT - cropHeight, cropWidth, cropHeight, 0, 0, WIDTH, HEIGHT);
      output.fillStyle = `rgb(11 8 10 / ${zoom * .73})`;
      output.fillRect(0, 0, WIDTH, HEIGHT);
      const w = 29 + zoom * 147;
      const h = 39 + zoom * 93;
      const x = photo.x + 7 + (80 - photo.x - 7) * zoom;
      const y = photo.y + 1 + (27 - photo.y - 1) * zoom;
      output.save();
      output.transform(1, .06 - .12 * zoom, -.23 + .12 * zoom, 1, x, y);
      drawPhoto(output, portrait, w, h, inkMs);
      output.restore();
    }

    function draw(output: Context, now: number) {
      const elapsed = now - startedAt;
      const dt = Math.min(60, now - previous);
      previous = now;
      const progress = boot ? unit((elapsed - BOOT_START_MS) / (BOOT_END_MS - BOOT_START_MS)) : 1;
      output.clearRect(0, 0, WIDTH, HEIGHT);
      if (!readySent && progress === 1 && (assetsSettled || elapsed >= 9000)) {
        readySent = true;
        cues.current.onReady?.();
      }
      if (boot && elapsed < BOOT_START_MS) {
        if (elapsed < POWER_DOWN_MS) powerDown(output, elapsed);
        return;
      }

      const canPeel = !crimson && readySent && cues.current.closing;
      if (!canPeel) {
        peelRequestedAt = null;
        cameraAt = null;
        peelAt = null;
      } else {
        peelRequestedAt ??= now;
        if (portrait.naturalWidth && !portraitFailed) cameraAt ??= now;
        if (cameraAt === null && now - peelRequestedAt >= 4000) portraitFailed = true;
        const arrived = cameraAt !== null && (reduced || now - cameraAt >= CAMERA_MS);
        if (peelAt === null && (arrived || portraitFailed)) {
          peelAt = now;
          cues.current.onReveal?.();
        }
      }

      if (cameraAt !== null && portrait.naturalWidth) {
        const fraction = reduced ? 1 : (now - cameraAt) / CAMERA_MS;
        const inkMs = peelAt === null ? 0 : reduced ? PEEL_MS : now - peelAt;
        drawCloseup(output, fraction, inkMs);
      } else if (plateReady) {
        const follow = reduced ? 0 : 1 - Math.exp(-dt / 100);
        drawScene(output, reduced ? 0 : elapsed / 1000, follow);
      }

      if (!crimson) {
        if (!reduced) scanlines(output, progress);
        if (progress < 1) obscure(output, masks, ease(progress));
      }
    }

    image.onload = () => {
      preparePlate(base, image, crimson);
      plateReady = assetsSettled = true;
    };
    image.onerror = () => { assetsSettled = true; };
    portrait.onerror = () => { portraitFailed = true; };
    image.src = withBase(src);
    if (!crimson) portrait.src = withBase(PHOTO.src);

    loadBranchBManifest().then(({ reveal }) => {
      if (!active || !reveal || withBase(reveal.asset ?? DEFAULT_PLATE) !== withBase(src)) return;
      // Reveal coordinates are authored at 640 × 360.
      const scale = ({ x, y, width, height }: RevealRect) => ({
        x: Math.round(x / 2), y: Math.round(y / 2), width: Math.round(width / 2), height: Math.round(height / 2),
      });
      if (reveal.eyeBar) eye = scale(reveal.eyeBar);
      if (reveal.mouthBar) mouth = scale(reveal.mouthBar);
      if (reveal.deskPhotoRect) photo = scale(reveal.deskPhotoRect);
      if (reveal.slit) {
        slitX = Math.round((reveal.slit.x + reveal.slit.width / 2) / 2);
        slitY = Math.round(reveal.slit.y / 2);
      }
      if (reveal.pinpoints?.length) pins = reveal.pinpoints.map(({ x, y }) => ({ x: x / 2, y: y / 2 }));
    });

    const tick = (now: number) => {
      draw(ctx, now);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      active = false;
      image.onload = image.onerror = portrait.onerror = null;
      cancelAnimationFrame(frame);
    };
  }, [src, variant, skipBuildup]);

  return <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} data-testid="workstation-reveal" data-variant={variant}
    aria-hidden="true" onPointerMove={(event) => {
      if (event.pointerType !== 'mouse') return;
      const rect = event.currentTarget.getBoundingClientRect();
      gaze.current = {
        x: 2 * unit((event.clientX - rect.left) / rect.width) - 1,
        y: 2 * unit((event.clientY - rect.top) / rect.height) - 1,
      };
    }} onPointerLeave={() => { gaze.current = { x: 0, y: 0 }; }} />;
}

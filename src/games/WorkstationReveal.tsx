import { useEffect, useRef } from 'react';
import { withBase } from '../utils/withBase';
import { VINTAGE_PHOTOS } from '../data/photoMaskConfig';
import { loadBranchBManifest, type RevealRect } from './PixelTheatre';

const WIDTH = 320;
const HEIGHT = 180;
const MATRIX = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const PALETTE = [[5, 10, 7], [26, 53, 34], [94, 150, 104], [203, 232, 203]];
const EYE_BAR: RevealRect = { x: 104, y: 36, width: 21, height: 3 };
const MOUTH_BAR: RevealRect = { x: 107, y: 52, width: 12, height: 3 };
const PHOTO = VINTAGE_PHOTOS.family_2582;
const PHOTO_WIDTH = 36;
const PHOTO_HEIGHT = 27;

export function WorkstationReveal({ src, closing }: { src: string; closing: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gaze = useRef({ x: 0, y: 0 });
  const closingCue = useRef(closing);
  useEffect(() => { closingCue.current = closing; }, [closing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const plate = document.createElement('canvas');
    plate.width = WIDTH;
    plate.height = HEIGHT;
    const base = plate.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx || !base) return;
    const img = new Image();
    const portrait = new Image();
    const out = ctx.createImageData(WIDTH, HEIGHT);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let active = true;
    let finalFrame = 0;
    let eyeX = 0;
    let eyeY = 0;
    let eyeBar = EYE_BAR;
    let mouthBar = MOUTH_BAR;
    let pins = [{ x: 110, y: 37 }, { x: 120, y: 38 }];
    let gazeLimit = { x: 2, y: 1 };
    let slit: RevealRect | undefined;
    let nativePlate = false;
    let deskPhotoRect: RevealRect | undefined;
    let deskPhotoInk: RevealRect[] = [];

    const paintPortrait = () => {
      if (!portrait.complete || !portrait.naturalWidth) return;
      base.save();
      base.transform(.83, -.26, .88, .43, 207, 164);
      base.drawImage(portrait, 0, 0, PHOTO_WIDTH, PHOTO_HEIGHT);
      if (PHOTO.protagonistRedactions && finalFrame < 16 && !(reduced && closingCue.current)) {
        base.fillStyle = '#020501';
        for (const [index, rect] of Object.values(PHOTO.protagonistRedactions).entries()) {
          const progress = Math.max(0, Math.min(1, (finalFrame - index * 2) / 8));
          const x = Math.round(rect.x * PHOTO_WIDTH);
          const y = Math.round(rect.y * PHOTO_HEIGHT);
          base.fillRect(x, y, Math.ceil(rect.w * PHOTO_WIDTH * (1 - progress)), Math.max(1, Math.ceil(rect.h * PHOTO_HEIGHT)));
          if (progress > 0 && progress < 1) base.fillRect(x + Math.round(3 * progress), y + Math.round(6 * progress), 1, 1);
        }
      }
      base.restore();
    };

    const draw = () => {
      if (!img.complete || !img.naturalWidth) return;
      if (closingCue.current) finalFrame++;
      const dim = finalFrame ? 1 - .25 * Math.min(1, finalFrame / 8) : 1;
      if (nativePlate) {
        if (canvas.width !== img.naturalWidth || canvas.height !== img.naturalHeight) {
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
        }
        ctx.drawImage(img, 0, 0);
        if (deskPhotoRect && finalFrame < 16 && !(reduced && closingCue.current)) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(deskPhotoRect.x, deskPhotoRect.y, deskPhotoRect.width, deskPhotoRect.height);
          ctx.clip();
          ctx.fillStyle = '#080707';
          for (const [index, ink] of deskPhotoInk.entries()) {
            const progress = Math.max(0, Math.min(1, (finalFrame - index * 2) / 8));
            ctx.fillRect(ink.x, ink.y, Math.ceil(ink.width * (1 - progress)), ink.height);
          }
          ctx.restore();
        }
        if (dim < 1) {
          ctx.fillStyle = `rgba(0, 0, 0, ${1 - dim})`;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else if (!reduced) {
          const pulse = 0.025 * (0.5 + 0.5 * Math.sin(frame * 0.42));
          ctx.fillStyle = `rgba(0, 0, 0, ${pulse.toFixed(4)})`;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
      } else {
        if (canvas.width !== WIDTH || canvas.height !== HEIGHT) {
          canvas.width = WIDTH;
          canvas.height = HEIGHT;
        }
        base.imageSmoothingEnabled = false;
        base.drawImage(img, 0, 0, WIDTH, HEIGHT);
        paintPortrait();
        const source = base.getImageData(0, 0, WIDTH, HEIGHT).data;
        const breathing = reduced ? 0 : Math.round(Math.sin(frame * .37) * 7);
        for (let y = 0; y < HEIGHT; y++) {
          for (let x = 0; x < WIDTH; x++) {
            const i = (y * WIDTH + x) * 4;
            const tone = source[i + 1] * dim + (x > 64 && x < 140 && y > 74 && y < 119 ? breathing : 0);
            const dither = MATRIX[(y % 4) * 4 + x % 4] * 4;
            const level = Math.min(3, Math.max(0, Math.floor((tone + dither - 22) / 70)));
            const [red, green, blue] = PALETTE[level];
            out.data[i] = red;
            out.data[i + 1] = green;
            out.data[i + 2] = blue;
            out.data[i + 3] = 255;
          }
        }
        ctx.putImageData(out, 0, 0);
      }
      if (!reduced) {
        eyeX += (gaze.current.x - eyeX) * .45;
        eyeY += (gaze.current.y - eyeY) * .45;
      }
      ctx.fillStyle = nativePlate ? '#e4d9c2' : '#cbe8cb';
      const pinSize = nativePlate ? 2 : 1;
      for (const pin of pins) {
        if (reduced || frame % 28 !== 18) {
          const x = Math.max(eyeBar.x, Math.min(eyeBar.x + eyeBar.width - pinSize, pin.x + Math.round(eyeX * gazeLimit.x)));
          const y = Math.max(eyeBar.y, Math.min(eyeBar.y + eyeBar.height - pinSize, pin.y + Math.round(eyeY * gazeLimit.y)));
          ctx.fillRect(x, y, pinSize, pinSize);
        }
      }
      if (!reduced && frame % 16 === 0 && (slit || !nativePlate)) {
        const slitY = (slit?.y ?? mouthBar.y + Math.floor(mouthBar.height / 2)) + ((frame / 16) % 2 === 0 ? 0 : -1);
        ctx.fillRect(slit?.x ?? mouthBar.x + 2, slitY,
          slit?.width ?? Math.max(1, mouthBar.width - 4), 1);
      }
      frame++;
    };

    if (src) img.src = withBase(src);
    portrait.src = withBase(PHOTO.src);
    loadBranchBManifest().then(({ reveal }) => {
      if (!active || !reveal) return;
      if (reveal.asset) {
        nativePlate = Boolean(reveal.deskPhotoRect);
        img.src = withBase(reveal.asset);
      }
      eyeBar = reveal.eyeBar ?? eyeBar;
      mouthBar = reveal.mouthBar ?? mouthBar;
      if (reveal.pinpoints?.length) pins = reveal.pinpoints;
      gazeLimit = reveal.gazeLimit ?? gazeLimit;
      slit = reveal.slit;
      deskPhotoRect = reveal.deskPhotoRect;
      deskPhotoInk = reveal.deskPhotoInk ?? [];
    });
    draw();
    const timer = window.setInterval(draw, 125);
    return () => { active = false; window.clearInterval(timer); };
  }, [src]);

  return <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} data-testid="workstation-reveal"
    aria-hidden="true"
    onPointerMove={(event) => {
      const rect = event.currentTarget.getBoundingClientRect();
      gaze.current = { x: 2 * (event.clientX - rect.left) / rect.width - 1, y: 2 * (event.clientY - rect.top) / rect.height - 1 };
    }} onPointerLeave={() => { gaze.current = { x: 0, y: 0 }; }} />;
}

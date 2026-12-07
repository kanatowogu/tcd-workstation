import { withBase } from '../utils/withBase';
import React, { useEffect, useRef } from 'react';
import { VINTAGE_PHOTOS } from '../data/photoMaskConfig';
import { Language } from '../types';
import {
  compositeFamilyPhotoCanvas,
  createBlurredPhotoOffscreen,
  FAMILY_PHOTO_H,
  FAMILY_PHOTO_W,
} from '../utils/canvasTextures';

interface PhysicalFamilyPhotoProps {
  lang: Language;
  observationSignal: { x: number; y: number; tick: number };
}

/**
 * Vintage Physical Family Photograph (family_2582.png):
 * - Protagonist: realistic glossy black paint strokes covering ONLY his eyes & mouth.
 * - Wife & Daughter: dynamic gaze/cursor-evading blur mask (NO black ink), with
 *   fleeting ~160ms dark-shadow hint on rapid sweeps.
 * - Discreet `302-47` micro-print in lower-right white margin.
 */
export const PhysicalFamilyPhoto: React.FC<PhysicalFamilyPhotoProps> = ({
  observationSignal,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const blurredRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
  });
  const rapidUntilRef = useRef<number>(0);
  const lastObsRef = useRef<{ x: number; y: number; tick: number }>({
    x: 0,
    y: 0,
    tick: 0,
  });

  useEffect(() => {
    const dx = observationSignal.x - lastObsRef.current.x;
    const dy = observationSignal.y - lastObsRef.current.y;
    const speed = Math.hypot(dx, dy);
    if (speed > 0.22 || (observationSignal.tick !== lastObsRef.current.tick && observationSignal.tick % 14 === 0)) {
      rapidUntilRef.current = performance.now() + 160;
    }
    lastObsRef.current = observationSignal;
    pointerRef.current = {
      x: Math.max(0, Math.min(1, observationSignal.x * 0.5 + 0.5)),
      y: Math.max(0, Math.min(1, observationSignal.y * 0.5 + 0.5)),
      active: observationSignal.tick > 0,
    };
  }, [observationSignal]);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = withBase(VINTAGE_PHOTOS.family_2582.src);
    img.onload = () => {
      imgRef.current = img;
      blurredRef.current = createBlurredPhotoOffscreen(img);
      const c = canvasRef.current;
      if (c) {
        compositeFamilyPhotoCanvas(c, img, blurredRef.current, pointerRef.current, 0, 0);
      }
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    let lastDraw = 0;

    const tick = (now: number) => {
      raf = window.requestAnimationFrame(tick);
      if (now - lastDraw < 40) return; // ~25fps throttle
      lastDraw = now;
      const c = canvasRef.current;
      if (!c) return;
      const rapid =
        now < rapidUntilRef.current
          ? Math.max(0, (rapidUntilRef.current - now) / 160)
          : 0;
      compositeFamilyPhotoCanvas(
        c,
        imgRef.current,
        blurredRef.current,
        pointerRef.current,
        rapid,
        now * 0.001
      );
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      className="phys-photo-card"
      data-testid="physical-family-photo"
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
        const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
        const speed = Math.hypot(nx - pointerRef.current.x, ny - pointerRef.current.y);
        if (speed > 0.14) {
          rapidUntilRef.current = performance.now() + 160;
        }
        pointerRef.current = { x: nx, y: ny, active: true };
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
    >
      <canvas
        ref={canvasRef}
        width={FAMILY_PHOTO_W}
        height={FAMILY_PHOTO_H}
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
      <span className="phys-photo-microprint" data-testid="photo-microprint" style={{ opacity: 0, pointerEvents: 'none' }}>
        302-47
      </span>
    </div>
  );
};

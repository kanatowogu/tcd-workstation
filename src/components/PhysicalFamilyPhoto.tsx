import React, { useEffect, useRef } from 'react';
import { Language } from '../types';

interface PhysicalFamilyPhotoProps {
  lang: Language;
  observationSignal: { x: number; y: number; tick: number };
}

/**
 * Vintage High-Contrast Monochrome Family Photograph:
 * - Protagonist (left): realistic shoulder/collar silhouette, face covered in glossy black acrylic paint.
 * - Woman (center) & Child (right): monochrome silhouettes with unnatural reactive blur over faces.
 * - Discreet micro-print `302-47` tucked into the lower-right paper margin (requires 2x magnifier).
 */
export const PhysicalFamilyPhoto: React.FC<PhysicalFamilyPhotoProps> = ({
  observationSignal,
}) => {
  const blurCanvasRef = useRef<HTMLCanvasElement>(null);
  const glimpseUntilRef = useRef<number>(0);
  const lastTickRef = useRef<number>(0);

  useEffect(() => {
    if (observationSignal.tick !== lastTickRef.current) {
      lastTickRef.current = observationSignal.tick;
      if (observationSignal.tick % 9 === 0) {
        glimpseUntilRef.current = performance.now() + 180;
      }
    }
  }, [observationSignal]);

  useEffect(() => {
    const canvas = blurCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const draw = () => {
      const now = performance.now();
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const ox = observationSignal.x * 3.2;
      const oy = observationSignal.y * 2.4;
      const t = now * 0.0022;
      const showHollowGlimpse = now < glimpseUntilRef.current;

      // Blurred facial regions: Woman (center) & Child (right)
      const faces = [
        { cx: 88 + ox * 0.5, cy: 50 + oy * 0.5, rx: 13, ry: 16 },
        { cx: 129 + ox * 0.7, cy: 68 + oy * 0.7, rx: 10, ry: 13 },
      ];

      faces.forEach((f, idx) => {
        for (let r = 0; r < 6; r++) {
          const jx = Math.sin(t * (1.7 + idx * 0.4) + r) * (1.8 + r * 0.35);
          const jy = Math.cos(t * (1.3 + idx * 0.3) + r * 1.1) * 1.3;
          const grad = ctx.createRadialGradient(
            f.cx + jx,
            f.cy + jy,
            1,
            f.cx + jx,
            f.cy + jy,
            f.rx + 7 - r
          );
          grad.addColorStop(
            0,
            showHollowGlimpse ? 'rgba(14, 12, 12, 0.9)' : 'rgba(178, 174, 166, 0.52)'
          );
          grad.addColorStop(0.58, 'rgba(98, 94, 88, 0.3)');
          grad.addColorStop(1, 'rgba(32, 30, 28, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(f.cx + jx, f.cy + jy, f.rx + 5, f.ry + 5, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        if (showHollowGlimpse) {
          ctx.fillStyle = 'rgba(8, 8, 8, 0.88)';
          ctx.beginPath();
          ctx.ellipse(f.cx - 4, f.cy - 2, 2.6, 3.4, 0, 0, Math.PI * 2);
          ctx.ellipse(f.cx + 4, f.cy - 2, 2.6, 3.4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, [observationSignal.x, observationSignal.y]);

  return (
    <div className="phys-photo-card" data-testid="physical-family-photo">
      <div className="phys-photo-frame">
        {/* Vintage high-contrast monochrome portrait */}
        <svg viewBox="0 0 168 136" width="168" height="136" className="phys-photo-svg">
          <defs>
            <linearGradient id="monoBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#52504b" />
              <stop offset="65%" stopColor="#2c2b28" />
              <stop offset="100%" stopColor="#191816" />
            </linearGradient>
            <radialGradient id="monoVig" cx="50%" cy="45%" r="65%">
              <stop offset="55%" stopColor="rgba(0,0,0,0)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0.58)" />
            </radialGradient>
          </defs>
          <rect width="168" height="136" fill="url(#monoBg)" />
          {/* Soft architectural backdrop */}
          <rect x="0" y="92" width="168" height="44" fill="#21201d" />
          <line x1="12" y1="14" x2="12" y2="92" stroke="#3a3834" strokeWidth="3" />
          <line x1="156" y1="14" x2="156" y2="92" stroke="#3a3834" strokeWidth="3" />

          {/* Protagonist (Left): structured coat & collar silhouette */}
          <path d="M 14 136 L 19 82 Q 30 74 44 74 Q 58 74 68 82 L 73 136 Z" fill="#181817" />
          <polygon points="36,75 44,96 52,75" fill="#d4d0c7" />
          <polygon points="42,80 44,98 46,80" fill="#2a2926" />
          <ellipse cx="44" cy="54" rx="14" ry="18" fill="#bdb8ae" />
          <path d="M 30 50 Q 32 34 44 34 Q 56 34 58 50 Q 52 40 44 41 Q 36 40 30 50 Z" fill="#1d1c1a" />

          {/* Woman (Center): dark bob hair + cardigan silhouette */}
          <path d="M 65 136 L 70 76 Q 79 69 88 69 Q 98 69 107 76 L 112 136 Z" fill="#3a3834" />
          <path d="M 81 70 Q 88 80 95 70" fill="none" stroke="#c8c3b8" strokeWidth="2.5" />
          <path d="M 73 64 Q 72 34 88 32 Q 104 34 103 64 Q 98 70 94 64 L 82 64 Q 78 70 73 64 Z" fill="#23221f" />
          <ellipse cx="88" cy="50" rx="11.5" ry="14.5" fill="#c7c2b7" />

          {/* Child (Right): sweater silhouette */}
          <path d="M 108 136 L 112 90 Q 120 84 129 84 Q 138 84 146 90 L 150 136 Z" fill="#4c4a45" />
          <path d="M 118 68 Q 118 52 129 52 Q 140 52 140 68 Z" fill="#292825" />
          <ellipse cx="129" cy="68" rx="9.5" ry="12" fill="#cecac0" />

          <rect width="168" height="136" fill="url(#monoVig)" />
        </svg>

        {/* Reactive unnatural blur over woman & child faces */}
        <canvas
          ref={blurCanvasRef}
          width={168}
          height={136}
          className="phys-photo-blur-canvas"
        />

        {/* Glossy thick black physical paint over protagonist's face */}
        <div className="phys-photo-glossy-paint" aria-hidden="true">
          <div className="phys-paint-sheen" />
        </div>
      </div>

      {/* Discreet micro-print tucked in lower-right paper margin (requires 2x magnifier) */}
      <div className="phys-photo-microprint" data-testid="photo-microprint">
        302-47
      </div>
    </div>
  );
};

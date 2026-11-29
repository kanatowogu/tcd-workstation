import React, { useRef, useState } from 'react';
import { Language } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';

interface PaintAppProps {
  lang: Language;
}

const PALETTE = ['#141210', '#7c2428', '#2a4d6e', '#e8e2d5'];

export const PaintApp: React.FC<PaintAppProps> = ({ lang }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState(PALETTE[0]);

  const paintAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x) - 3, Math.floor(y) - 3, 6, 6);
  };

  return (
    <div className="os-paint" data-testid="paint-app">
      <div className="os-paint-bar">
        <div className="os-paint-swatches">
          {PALETTE.map((c) => (
            <button
              key={c}
              type="button"
              className={`os-paint-swatch ${color === c ? 'active' : ''}`}
              style={{ background: c }}
              onClick={() => {
                soundEngine.playKeyClick();
                setColor(c);
              }}
            />
          ))}
        </div>
        <button
          type="button"
          className="os-retro-btn"
          onClick={() => {
            soundEngine.playKeyClick();
            const c = canvasRef.current;
            const ctx = c?.getContext('2d');
            if (c && ctx) {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, c.width, c.height);
            }
          }}
        >
          {lang === 'zh' ? '清空' : 'Clear'}
        </button>
      </div>
      <canvas
        ref={canvasRef}
        width={420}
        height={280}
        className="os-paint-canvas"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          paintAt(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1) paintAt(e);
        }}
      />
    </div>
  );
};

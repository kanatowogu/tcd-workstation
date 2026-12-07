import React, { useEffect, useRef, useState } from 'react';
import { ActStage, Language } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';

interface PaintAppProps {
  lang: Language;
  actStage: ActStage;
}

const PALETTE = ['#141210', '#7c2428', '#2a4d6e', '#e8e2d5'];

export const PaintApp: React.FC<PaintAppProps> = ({ lang, actStage }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState(PALETTE[0]);

  const nextMark = useRef(0);
  const lastMark = useRef(-Infinity);
  const drawing = useRef(false);
  const drawAnomaly = () => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx || drawing.current) return;
    lastMark.current = performance.now();
    const x = 65 + Math.random() * 235;
    const y = 42 + Math.random() * 185;
    ctx.save();
    if (Math.random() < .5) {
      ctx.fillStyle = '#20171b55';
      ctx.fillRect(x, y, 73, 8);
    } else {
      ctx.strokeStyle = '#9b666c80';
      ctx.fillStyle = '#ecdcdc90';
      ctx.beginPath();
      ctx.moveTo(x - 18, y);
      ctx.quadraticCurveTo(x, y - 16, x + 18, y);
      ctx.quadraticCurveTo(x, y + 14, x - 18, y);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  };
  useEffect(() => {
    if (actStage < 2) return;
    const idle = window.setInterval(() => {
      if (performance.now() - lastMark.current > 8000) drawAnomaly();
    }, 11500);
    return () => { window.clearInterval(idle); window.clearTimeout(nextMark.current); };
  }, [actStage]);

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
            window.clearTimeout(nextMark.current);
            lastMark.current = performance.now();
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
          drawing.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          paintAt(e);
        }}
        onPointerUp={() => {
          drawing.current = false;
          if (actStage >= 2 && performance.now() - lastMark.current > 5500 &&
              (lastMark.current === -Infinity || Math.random() < .36)) {
            window.clearTimeout(nextMark.current);
            nextMark.current = window.setTimeout(drawAnomaly, 420);
          }
        }}
        onLostPointerCapture={() => { drawing.current = false; }}
        onPointerMove={(e) => {
          if (e.buttons === 1) paintAt(e);
        }}
      />
    </div>
  );
};

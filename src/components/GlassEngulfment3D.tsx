import React, { useEffect, useRef } from 'react';
import './startupDiorama.css';

export type GlassEngulfmentVariant = 'rot' | 'bloom' | 'mixed';

export interface GlassEngulfment3DProps {
  active: boolean;
  reducedMotion?: boolean;
  variant?: GlassEngulfmentVariant;
  onComplete?: () => void;
}

export const GlassEngulfment3D: React.FC<GlassEngulfment3DProps> = ({
  active, reducedMotion = false, variant = 'mixed', onComplete,
}) => {
  const callback = useRef(onComplete);
  callback.current = onComplete;
  const duration = reducedMotion ? 220 : 780;
  const done = useRef(false);

  useEffect(() => {
    if (!active) {
      done.current = false;
      return;
    }
    // Keep navigation independent of animation events and WebGL availability.
    const timer = window.setTimeout(() => {
      if (done.current) return;
      done.current = true;
      callback.current?.();
    }, duration);
    return () => window.clearTimeout(timer);
  }, [active, duration]);

  if (!active) return null;
  return (
    <div className="tcd-shutter" data-testid="glass-engulfment-overlay" aria-hidden
      data-variant={variant} style={{ animationDuration: duration + 'ms' }}>
      {!reducedMotion && <>{Array.from({length:12},(_,i)=><i key={i} style={{rotate: i*30+"deg", animationDelay: (i%3)*32+"ms"}} />)}</>}
    </div>
  );
};

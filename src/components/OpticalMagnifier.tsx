import React from 'react';

export const MAG_LENS_DIAMETER = 156;
export const MAG_LENS_RADIUS = MAG_LENS_DIAMETER / 2;

interface OpticalMagnifierProps {
  /** Top-left coordinates of the circular lens box inside the 1280x720 desk stage */
  x: number;
  y: number;
  onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  /** Renders the exact desk surface layer (without the magnifier) for live 2.0x magnification */
  renderDeskMirror: () => React.ReactNode;
}

export const OpticalMagnifier: React.FC<OpticalMagnifierProps> = ({
  x,
  y,
  onPointerDown,
  renderDeskMirror,
}) => {
  const lensCenterX = x + MAG_LENS_RADIUS;
  const lensCenterY = y + MAG_LENS_RADIUS;

  // Map desk stage coordinate (lensCenterX, lensCenterY) to center of the 156x156 lens at 2.0x scale
  const tx = MAG_LENS_RADIUS - 2 * lensCenterX;
  const ty = MAG_LENS_RADIUS - 2 * lensCenterY;

  return (
    <div
      className="optical-magnifier-root"
      data-testid="optical-magnifier"
      style={{
        left: `${x}px`,
        top: `${y}px`,
      }}
      onPointerDown={onPointerDown}
    >
      {/* Coherent Handle Assembly (ferrule + walnut grip + brass butt cap) */}
      <div className="magnifier-handle-assembly">
        <div className="magnifier-ferrule" />
        <div className="magnifier-walnut-grip" />
        <div className="magnifier-butt-cap" />
      </div>

      {/* Brass Rim + Live 2.0x Optical Lens */}
      <div className="magnifier-brass-rim">
        <div className="magnifier-lens-clip">
          <div
            className="magnifier-lens-mirror"
            style={{
              transform: `translate(${tx}px, ${ty}px) scale(2)`,
              transformOrigin: '0 0',
            }}
          >
            {renderDeskMirror()}
          </div>
          <div className="magnifier-glass-glint" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
};

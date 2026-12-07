import { useEffect, useRef } from 'react';
import type { ActStage } from '../types';
import { horrorEventEngine } from '../utils/horrorEventEngine';
import './perceptualAlienation.css';

const sightings = [[0.06, 0.32], [0.94, 0.29], [0.89, 0.09], [0.07, 0.10]];

export function PerceptualAlienationLayer({ stage, route }: { stage: ActStage; route: 'A' | 'B' | null }) {
  const layer = useRef<HTMLDivElement>(null);
  const apparition = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = layer.current;
    const ghost = apparition.current;
    if (!root || !ghost) return;
    let pointer = [innerWidth / 2, innerHeight / 2];
    let current: number[] | undefined;
    let idle = 0;
    let fade = 0;
    let mint = 0;
    let sightingsSeen = 0;
    let idleSighting = false;
    const distance = ([x, y]: number[]) => Math.hypot(pointer[0] - x * innerWidth, pointer[1] - y * innerHeight);
    const hide = () => {
      ghost.removeAttribute('data-visible');
      current = undefined;
      idleSighting = false;
      window.clearTimeout(fade);
    };
    const restartIdle = () => {
      window.clearTimeout(idle);
      if (stage >= 2) idle = window.setTimeout(() => {
        idleSighting = horrorEventEngine.trigger('eye', stage);
      }, 22300);
    };
    const move = (event: PointerEvent) => {
      pointer = [event.clientX, event.clientY];
      if (current && (idleSighting || distance(current) < 260)) hide();
      restartIdle();
    };
    const onResize = () => { if (current && distance(current) < 260) hide(); };
    const unsubscribe = horrorEventEngine.subscribe(event => {
      if (event === 'mint') {
        root.dataset.eased = 'true';
        window.clearTimeout(mint);
        mint = window.setTimeout(() => root.removeAttribute('data-eased'), 30000);
      }
      if (event !== 'eye') return;
      hide();
      current = sightings.filter(point => distance(point) >= 260).sort((a, b) => distance(b) - distance(a))[0];
      if (!current) return;
      ghost.style.left = `${current[0] * 100}%`;
      ghost.style.top = `${current[1] * 100}%`;
      ghost.dataset.visible = ++sightingsSeen % 3 === 0 ? 'shadow' : 'eyes';
      fade = window.setTimeout(hide, 4400);
    });
    restartIdle();
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', move, { passive: true });
    window.addEventListener('keydown', restartIdle);
    window.addEventListener('resize', onResize);
    return () => {
      unsubscribe();
      hide();
      root.removeAttribute('data-eased');
      window.clearTimeout(idle);
      window.clearTimeout(mint);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', move);
      window.removeEventListener('keydown', restartIdle);
      window.removeEventListener('resize', onResize);
    };
  }, [stage, route]);

  return <div ref={layer} className="perceptual-layer" data-tone={stage >= 3 ? route : undefined} aria-hidden="true">
    <svg className="perceptual-veins" width="136" height="116" viewBox="0 0 136 116">
      <defs><g id="peripheral-capillaries" fill="none" stroke="currentColor">
        <path d="M0 1Q18 13 25 32T63 52Q79 60 80 75M0 19Q21 28 25 32M28 37Q32 52 18 68M41 48Q60 36 81 38T105 30M66 53Q79 48 92 54M2 44Q14 49 18 68T16 96M19 75Q27 78 32 88M0 72Q11 72 19 75M81 38Q91 31 93 18" />
        <path opacity=".48" d="M24 30Q29 23 41 22M50 48Q47 58 55 66M78 66Q88 65 94 72M12 55Q8 61 5 61M19 85Q20 99 27 110M94 53Q103 55 111 51M100 33Q109 36 119 31M30 85Q40 83 43 89" />
      </g></defs>
      <use href="#peripheral-capillaries" />
    </svg>
    <svg className="perceptual-veins opposite" width="136" height="116" viewBox="0 0 136 116"><use href="#peripheral-capillaries" /></svg>
    <div className="perceptual-apparition" ref={apparition}><i /><i /></div>
  </div>;
}

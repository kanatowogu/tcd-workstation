import { useEffect, useLayoutEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import type { ActStage } from '../types';
import { horrorEventEngine } from '../utils/horrorEventEngine';
import './perceptualAlienation.css';

const sightings = [[0.06, 0.32], [0.94, 0.29], [0.89, 0.09], [0.07, 0.10]];

function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function drawCapillaries(canvas: HTMLCanvasElement, stage: ActStage, route: 'A' | 'B' | null) {
  const context = canvas.getContext('2d');
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!context || !width || !height) return;

  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.scale(canvas.width / width, canvas.height / height);

  const random = seededRandom(302);
  const dream = stage >= 3 && route === 'B';
  const reach = Math.min(width * 0.25, height * 0.33) * (stage === 2 || !route ? 0.30 : 1);
  const trunkWidth = 3.2 * height / 1080;
  const rootColor = dream ? [217, 138, 138] : [122, 36, 48];
  const tipColor = dream ? [240, 185, 160] : [74, 21, 32];
  const colors = Array.from({ length: 6 }, (_, depth) => {
    const tint = depth / 5;
    const rgb = rootColor.map((channel, i) => Math.round(channel + (tipColor[i] - channel) * tint));
    return `rgba(${rgb.join(',')},${0.40 - 0.18 * Math.min(depth / 4, 1)})`;
  });

  const branch = (x: number, y: number, angle: number, length: number, widthStart: number, depth: number, bend: number): void => {
    const widthEnd = widthStart * 0.68;
    const endX = x + Math.cos(angle) * length;
    const endY = y + Math.sin(angle) * length;
    const controlX = (x + endX) / 2 - Math.sin(angle) * bend * length;
    const controlY = (y + endY) / 2 + Math.cos(angle) * bend * length;
    const sides: [number, number][][] = [[], []];

    // Join tapered quads into one fill so adjacent segments share clean edges.
    for (let step = 0; step <= 8; step++) {
      const t = step / 8;
      const u = 1 - t;
      const curveX = u * u * x + 2 * u * t * controlX + t * t * endX;
      const curveY = u * u * y + 2 * u * t * controlY + t * t * endY;
      const tangentX = u * (controlX - x) + t * (endX - controlX);
      const tangentY = u * (controlY - y) + t * (endY - controlY);
      const halfWidth = (u * widthStart + t * widthEnd) / 2;
      const normalScale = halfWidth / Math.hypot(tangentX, tangentY);
      sides[0].push([curveX - tangentY * normalScale, curveY + tangentX * normalScale]);
      sides[1].push([curveX + tangentY * normalScale, curveY - tangentX * normalScale]);
    }

    const ink = context.createLinearGradient(x, y, endX, endY);
    ink.addColorStop(0, colors[depth]);
    ink.addColorStop(1, colors[depth + 1]);
    context.fillStyle = ink;
    context.beginPath();
    context.moveTo(...sides[0][0]);
    for (const point of sides[0].slice(1)) context.lineTo(...point);
    for (const point of sides[1].reverse()) context.lineTo(...point);
    context.closePath();
    context.fill();

    if (depth === 0) {
      context.strokeStyle = dream ? 'rgba(112,47,63,0.13)' : 'rgba(53,12,23,0.16)';
      context.lineWidth = Math.min(1, trunkWidth * 0.32);
      context.beginPath();
      context.moveTo(x, y);
      context.quadraticCurveTo(controlX, controlY, endX, endY);
      context.stroke();
    }

    if (depth === 4) return;
    const exitAngle = Math.atan2(endY - controlY, endX - controlX);
    for (const side of [-1, 1]) {
      const turn = (18 + random() * 16) * Math.PI / 180;
      const nextBend = bend * 0.55 + (random() - 0.5) * 0.18;
      branch(endX, endY, exitAngle + side * turn, length * 0.72, widthEnd, depth + 1, nextBend);
    }
  };

  for (const [right, bottom] of [[false, false], [true, false], [false, true], [true, true]]) {
    context.save();
    context.translate(right ? width : 0, bottom ? height : 0);
    context.scale(right ? -1 : 1, bottom ? -1 : 1);
    const trunks = 3 + Math.floor(random() * 2);
    for (let i = 0; i < trunks; i++) {
      const angle = 0.10 + 1.36 * (i + random() * 0.65) / trunks;
      const x = i < trunks / 2 ? 0 : reach * random() * 0.06;
      const y = i < trunks / 2 ? reach * random() * 0.06 : 0;
      branch(x, y, angle, reach * (0.30 + random() * 0.04), trunkWidth, 0, (random() - 0.5) * 0.28);
    }
    context.restore();
  }
}

const floaterStyles = Array.from({ length: 5 }, (_, index) => ({
  left: `${14 + index * 18}%`,
  top: `${[34, 68, 43, 26, 57][index]}%`,
  width: `${[9, 16, 6, 22, 12][index]}px`,
  '--drift-time': `${9 + index * 1.8}s`,
  '--drift-delay': `-${index * 2.1}s`,
  '--tilt': `${index * 39 - 31}deg`,
}) as CSSProperties);

const pollenRandom = seededRandom(2582);
const pollenStyles = Array.from({ length: 12 }, () => ({
  left: `${5 + pollenRandom() * 90}%`,
  top: `${9 + pollenRandom() * 88}%`,
  width: `${14 + pollenRandom() * 26}px`,
  '--bokeh-alpha': 0.12 + pollenRandom() * 0.10,
  '--drift-time': `${12 + pollenRandom() * 12}s`,
  '--drift-delay': `-${pollenRandom() * 16}s`,
  '--sway': `${(pollenRandom() - 0.5) * 60}px`,
}) as CSSProperties);

export function PerceptualAlienationLayer({ stage, route }: { stage: ActStage; route: 'A' | 'B' | null }) {
  const layer = useRef<HTMLDivElement>(null);
  const apparition = useRef<HTMLDivElement>(null);
  const capillaries = useRef<HTMLCanvasElement>(null);
  const floaters = useRef<HTMLDivElement>(null);
  const tone = stage >= 3 ? route : null;

  useLayoutEffect(() => {
    const canvas = capillaries.current;
    if (!canvas) return;
    const redraw = () => drawCapillaries(canvas, stage, route);
    redraw();
    window.addEventListener('resize', redraw);
    return () => window.removeEventListener('resize', redraw);
  }, [stage, route]);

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
    let floaterFrame = 0;
    const floaterLayer = floaters.current;
    const pointerHistory: { time: number; x: number; y: number }[] = [];
    const followGaze = (now: number) => {
      floaterFrame = 0;
      const gazeTime = now - 175;
      let delayedPointer;
      while (pointerHistory.length && pointerHistory[0].time <= gazeTime) {
        delayedPointer = pointerHistory.shift();
      }
      if (floaterLayer && delayedPointer) {
        const x = (delayedPointer.x / innerWidth - 0.5) * 44;
        const y = (delayedPointer.y / innerHeight - 0.5) * 32;
        floaterLayer.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }
      if (pointerHistory.length) floaterFrame = requestAnimationFrame(followGaze);
    };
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
      if (floaterLayer) {
        pointerHistory.push({ time: performance.now(), x: event.clientX, y: event.clientY });
        if (!floaterFrame) floaterFrame = requestAnimationFrame(followGaze);
      }
      if (current && (idleSighting || distance(current) < 260)) hide();
      restartIdle();
    };
    const onResize = () => { if (current && distance(current) < 260) hide(); };
    const unsubscribe = horrorEventEngine.subscribe(event => {
      if (event === 'mint') {
        root.dataset.eased = 'true';
        window.clearTimeout(mint);
        mint = window.setTimeout(() => root.removeAttribute('data-eased'), 1200);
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
      cancelAnimationFrame(floaterFrame);
      floaterLayer?.style.removeProperty('transform');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', move);
      window.removeEventListener('keydown', restartIdle);
      window.removeEventListener('resize', onResize);
    };
  }, [stage, route]);

  return <div ref={layer} className="perceptual-layer" data-tone={tone} aria-hidden="true">
    {tone && <div className="perceptual-haze">
      {tone === 'B' && pollenStyles.map((style, index) => <i className="perceptual-pollen" key={index} style={style} />)}
    </div>}
    {stage >= 2 && <canvas className="perceptual-capillaries" ref={capillaries} />}
    {tone && <div className="perceptual-floater-field">
      <div className="perceptual-floater-track" ref={floaters}>
        {floaterStyles.map((style, index) => <i className="perceptual-floater" key={index} style={style} />)}
      </div>
    </div>}
    <div className="perceptual-apparition" ref={apparition}><i /><i /></div>
  </div>;
}

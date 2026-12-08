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

const vesselEdges = ['top', 'right', 'bottom', 'left'] as const;
type VesselEdge = typeof vesselEdges[number];
type Point = [number, number];

// Uneven groups leave gaps between the vascular beds and concentrate larger beds on the flanks.
const fornices: Record<VesselEdge, number[]> = {
  top: [.06, .13, .33, .39, .68, .80, .91],
  right: [.09, .22, .29, .47, .55, .72, .81, .94],
  bottom: [.09, .19, .27, .51, .70, .75, .88, .96],
  left: [.07, .16, .36, .43, .51, .66, .86, .93],
};

function fillVessel(context: CanvasRenderingContext2D, points: Point[], startWidth: number, endWidth: number) {
  const sides: [Point[], Point[]] = [[], []];
  points.forEach(([x, y], i) => {
    const before = points[Math.max(0, i - 1)];
    const after = points[Math.min(points.length - 1, i + 1)];
    const dx = after[0] - before[0];
    const dy = after[1] - before[1];
    const fraction = i / (points.length - 1);
    const width = endWidth + (startWidth - endWidth) * Math.pow(1 - fraction, 1.4);
    const normal = width / (2 * Math.hypot(dx, dy));
    sides[0].push([x - dy * normal, y + dx * normal]);
    sides[1].push([x + dy * normal, y - dx * normal]);
  });

  context.beginPath();
  context.moveTo(...sides[0][0]);
  for (const point of sides[0].slice(1)) context.lineTo(...point);
  for (const point of sides[1].reverse()) context.lineTo(...point);
  context.closePath();
  context.fill();
}

function drawVascularBed(canvas: HTMLCanvasElement, edge: VesselEdge, deep: boolean, stage: ActStage, dream: boolean) {
  const context = canvas.getContext('2d');
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!context || !width || !height) return;

  const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.scale(canvas.width / width, canvas.height / height);

  // Work in edge-local coordinates: X follows the fornix and Y points toward the limbus.
  if (edge === 'bottom') context.transform(1, 0, 0, -1, 0, height);
  if (edge === 'left') context.transform(0, 1, 1, 0, 0, 0);
  if (edge === 'right') context.transform(0, 1, -1, 0, width, 0);

  const horizontal = edge === 'top' || edge === 'bottom';
  const span = horizontal ? width : height;
  const depth = horizontal ? height : width;
  const random = seededRandom(302 + vesselEdges.indexOf(edge) * 187 + (deep ? 412 : 0));
  const early = stage === 2;
  context.fillStyle = deep ? (dream ? '#a8566a' : '#541422') : (dream ? '#e08488' : '#941b2e');

  for (const root of fornices[edge]) {
    const x = (root + (random() - 0.5) * 0.042) * span;
    const reach = deep ? depth * (0.79 + random() * 0.18) : depth * (0.53 + random() * 0.42);
    const bearing = (0.5 - root) * 0.85 + (random() - 0.5) * 0.64;
    const phase = random() * Math.PI * 2;
    const steps = 24;
    const trunk: Point[] = [[x, 0]];
    let lateral = x;
    let angle = bearing;
    for (let step = 1; step <= steps; step++) {
      if (deep) {
        angle = bearing + 0.16 * Math.sin(phase + step / steps * Math.PI);
      } else {
        angle += Math.sin(step * 0.65 + phase) * 0.42;
        angle += (bearing - angle) * 0.23;
      }
      lateral += Math.tan(angle) * reach / steps;
      trunk.push([lateral, step * reach / steps]);
    }

    const caliber = (deep ? 2.8 : early ? 1.05 : 2.2) * (0.65 + random() * 0.35);
    fillVessel(context, trunk, caliber, deep ? 0.8 : 0.35);
    if (deep) continue;

    // A branch leaves a feeder and rejoins it downstream. Smaller collaterals
    // extend from these arcades toward the clear zone and end in fine tips.
    const firstSide = random() < 0.5 ? -1 : 1;
    for (let branch = 0; branch < (early ? 1 : 3); branch++) {
      const start = 3 + branch * 5 + Math.floor(random() * 3);
      const end = Math.min(steps - 1, start + 5 + Math.floor(random() * 5));
      const side = branch === 1 ? -firstSide : firstSide;
      const spread = reach * (0.08 + random() * 0.17) * (1 - branch * 0.17);
      const arcade = trunk.slice(start, end + 1).map(([px, py], index): Point => {
        const t = index / (end - start);
        const bow = Math.sin(t * Math.PI) * spread;
        return [px + side * bow * (1 + 0.27 * Math.sin(index * 1.2 + phase)), py];
      });
      fillVessel(context, arcade, caliber * (0.65 - branch * 0.13), 0.35);

      const [tipX, tipY] = arcade[Math.floor(arcade.length / 2)];
      const tipReach = Math.min(depth * 0.96 - tipY, reach * (0.12 + random() * 0.23));
      const sweep = spread * (0.35 + random() * 0.85) * side;
      const collateral = Array.from({ length: 12 }, (_, index): Point => {
        const t = index / 11;
        return [
          tipX + sweep * Math.sin(t * 2.1) + spread * 0.20 * Math.sin(t * 8 + phase) * t,
          tipY + tipReach * t,
        ];
      });
      fillVessel(context, collateral, caliber * (0.48 - branch * 0.08), 0.35);
    }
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
  const conjunctival = useRef<HTMLDivElement>(null);
  const floaters = useRef<HTMLDivElement>(null);
  const tone = stage >= 3 ? route : null;

  useLayoutEffect(() => {
    if (stage < 2 || !layer.current) return;
    const canvases = layer.current.querySelectorAll<HTMLCanvasElement>('canvas[data-vessel-edge]');
    const redraw = () => {
      canvases.forEach((canvas) => {
        const edge = canvas.dataset.vesselEdge as VesselEdge;
        const deep = canvas.parentElement?.classList.contains('perceptual-episcleral') ?? false;
        drawVascularBed(canvas, edge, deep, stage, stage >= 3 && route === 'B');
      });
    };
    redraw();
    window.addEventListener('resize', redraw);
    return () => {
      window.removeEventListener('resize', redraw);
      canvases.forEach((canvas) => { canvas.width = canvas.height = 0; });
    };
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
    const mobileVessels = conjunctival.current;
    const pointerHistory: { time: number; x: number; y: number }[] = [];
    const followGaze = (now: number) => {
      floaterFrame = 0;
      const gazeTime = now - 175;
      let delayedPointer;
      while (pointerHistory.length && pointerHistory[0].time <= gazeTime) {
        delayedPointer = pointerHistory.shift();
      }
      if (delayedPointer) {
        const x = delayedPointer.x / innerWidth - 0.5;
        const y = delayedPointer.y / innerHeight - 0.5;
        if (floaterLayer) floaterLayer.style.transform = `translate3d(${x * 44}px, ${y * 32}px, 0)`;
        mobileVessels?.style.setProperty('--vessel-drift', `${x * 4}px ${y * 4}px`);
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
      if (floaterLayer || mobileVessels) {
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
      mobileVessels?.style.removeProperty('--vessel-drift');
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
    {stage >= 3 && <div className="perceptual-episcleral">
      {vesselEdges.map((edge) => <canvas key={edge} className="perceptual-vessel-bed" data-vessel-edge={edge} />)}
    </div>}
    {stage >= 2 && <div className="perceptual-conjunctival" data-early={stage === 2 || undefined} ref={conjunctival}>
      {vesselEdges.map((edge) => <canvas key={edge} className="perceptual-vessel-bed" data-vessel-edge={edge} />)}
    </div>}
    {tone && <div className="perceptual-floater-field">
      <div className="perceptual-floater-track" ref={floaters}>
        {floaterStyles.map((style, index) => <i className="perceptual-floater" key={index} style={style} />)}
      </div>
    </div>}
    <div className="perceptual-apparition" ref={apparition}><i /><i /></div>
  </div>;
}

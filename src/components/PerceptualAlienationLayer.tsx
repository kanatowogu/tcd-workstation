import { useEffect, useLayoutEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import type { ActStage } from '../types';
import { horrorEventEngine } from '../utils/horrorEventEngine';
import './perceptualAlienation.css';

const sightings: [number, number][] = [[.06, .32], [.94, .29], [.89, .09], [.07, .10], [.07, .74], [.93, .76]];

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

function fillVessel(context: CanvasRenderingContext2D, points: Point[], startWidth: number, endWidth: number, phase: number) {
  const sides: [Point[], Point[]] = [[], []];
  points.forEach(([x, y], i) => {
    const before = points[Math.max(0, i - 1)];
    const after = points[Math.min(points.length - 1, i + 1)];
    const dx = after[0] - before[0];
    const dy = after[1] - before[1];
    const fraction = i / (points.length - 1);
    const taper = (1 - fraction) ** 1.25;
    const caliber = 1 + .12 * Math.sin(fraction * 17 + phase) + .055 * Math.sin(fraction * 44 - phase);
    const width = endWidth + (startWidth - endWidth) * taper * caliber;
    const normal = width / (2 * Math.max(.001, Math.hypot(dx, dy)));
    sides[0].push([x - dy * normal, y + dx * normal]);
    sides[1].push([x + dy * normal, y - dx * normal]);
  });

  context.beginPath();
  context.moveTo(...sides[0][0]);
  for (const side of [sides[0], sides[1].reverse()]) {
    context.lineTo(...side[0]);
    for (let i = 1; i < side.length - 1; i++) {
      const [x, y] = side[i];
      context.quadraticCurveTo(x, y, (x + side[i + 1][0]) * .5, (y + side[i + 1][1]) * .5);
    }
    context.lineTo(...side[side.length - 1]);
  }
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
  const ink = deep ? (dream ? '141,78,104' : '86,26,42') : (dream ? '204,126,137' : '157,32,52');
  const limbalFalloff = context.createLinearGradient(0, 0, 0, depth);
  limbalFalloff.addColorStop(0, `rgba(${ink},.93)`);
  limbalFalloff.addColorStop(.56, `rgba(${ink},.74)`);
  limbalFalloff.addColorStop(.88, `rgba(${ink},.34)`);
  limbalFalloff.addColorStop(1, `rgba(${ink},0)`);
  context.fillStyle = limbalFalloff;

  for (const root of fornices[edge]) {
    const x = (root + (random() - 0.5) * 0.042) * span;
    const reach = deep ? depth * (.64 + random() * .30) : depth * (.47 + random() * .47);
    const bearing = (0.5 - root) * 0.85 + (random() - 0.5) * 0.64;
    const phase = random() * Math.PI * 2;
    const steps = 30;
    const trunk: Point[] = [[x, 0]];
    let lateral = x;
    let angle = bearing;
    for (let step = 1; step <= steps; step++) {
      if (deep) {
        angle = bearing + .23 * Math.sin(phase + step / steps * 5.4) + .08 * Math.sin(step * .44 - phase);
      } else {
        angle = bearing + .39 * Math.sin(step * .30 + phase) + .17 * Math.sin(step * .83 + phase * 2)
          + .064 * Math.sin(step * 1.6 - phase);
      }
      lateral += Math.tan(angle) * reach / steps;
      trunk.push([lateral, step * reach / steps]);
    }

    const caliber = (deep ? 2.85 : early ? 1.13 : 2.25) * (.52 + random() * .48);
    fillVessel(context, trunk, caliber, deep ? .22 : .07, phase);

    // A branch leaves a feeder and rejoins it downstream. Smaller collaterals
    // extend from these arcades toward the clear zone and end in fine tips.
    const firstSide = random() < 0.5 ? -1 : 1;
    for (let branch = 0; branch < (early || deep ? 1 : 3); branch++) {
      const start = 3 + branch * 6 + Math.floor(random() * 5);
      const end = Math.min(steps - 1, start + 7 + Math.floor(random() * 6));
      const side = branch === 1 ? -firstSide : firstSide;
      const spread = reach * (.065 + random() * .16) * (1 - branch * .18);
      const arcade = trunk.slice(start, end + 1).map(([px, py], index): Point => {
        const t = index / (end - start);
        const bow = Math.sin(Math.PI * t ** 1.24) * spread;
        return [px + side * bow * (1 + .21 * Math.sin(index * .82 + phase)), py];
      });
      fillVessel(context, arcade, caliber * (.62 - branch * .13), .17, phase + branch);
      if (deep) continue;

      const [tipX, tipY] = arcade[Math.floor(arcade.length * (.34 + random() * .34))];
      const tipReach = Math.min(depth * .97 - tipY, reach * (.15 + random() * .28));
      const sweep = spread * (.47 + random() * 1.12) * side;
      const collateral = Array.from({ length: 12 }, (_, index): Point => {
        const t = index / 11;
        return [
          tipX + sweep * Math.sin(t * 1.75) + spread * .23 * Math.sin(t * 10 + phase) * t,
          tipY + tipReach * t,
        ];
      });
      fillVessel(context, collateral, caliber * (.53 - branch * .09), .06, phase);
      if (early) continue;

      const forkAt = 4 + Math.floor(random() * 4);
      const [forkX, forkY] = collateral[forkAt];
      const forkReach = Math.min(depth * .98 - forkY, tipReach * (.38 + random() * .54));
      const fork = Array.from({ length: 8 }, (_, index): Point => {
        const t = index / 7;
        return [forkX - sweep * .61 * t ** 1.4 + spread * .10 * Math.sin(t * 8) * t, forkY + forkReach * t];
      });
      fillVessel(context, fork, caliber * (.29 - branch * .04), .035, -phase);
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
    let pointer: Point | undefined = [innerWidth / 2, innerHeight / 2];
    let current: Point | undefined;
    let retreat: { from: Point; delay: number } | undefined;
    let reappear = 0;
    let triggeringIdle = false;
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
    const distance = ([x, y]: Point) => pointer
      ? Math.hypot(pointer[0] - x * innerWidth, pointer[1] - y * innerHeight)
      : Infinity;
    const approachRadius = () => Math.min(260, Math.hypot(innerWidth, innerHeight) * .29);
    const hide = () => {
      ghost.removeAttribute('data-visible');
      current = undefined;
      idleSighting = false;
      window.clearTimeout(fade);
    };
    const show = (from?: Point) => {
      let spot: Point | undefined;
      let farthest = approachRadius() * 1.07;
      for (const point of sightings) {
        const gap = distance(point);
        if (point !== from && gap > farthest) {
          spot = point;
          farthest = gap;
        }
      }
      if (!spot) return false;
      hide();
      current = spot;
      ghost.style.left = `${spot[0] * 100}%`;
      ghost.style.top = `${spot[1] * 100}%`;
      ghost.dataset.visible = ++sightingsSeen % 3 === 0 ? 'shadow' : 'eyes';
      fade = window.setTimeout(hide, 4400);
      return true;
    };
    const scheduleReturn = () => {
      if (!retreat) return;
      if (distance(retreat.from) < approachRadius() * 1.07) {
        window.clearTimeout(reappear);
        reappear = 0;
      } else if (!reappear) {
        reappear = window.setTimeout(() => {
          reappear = 0;
          if (retreat && distance(retreat.from) >= approachRadius() * 1.07 && show(retreat.from)) {
            retreat = undefined;
          }
        }, retreat.delay);
      }
    };
    const reactToPointer = (dismissIdle = false) => {
      if (current && ((dismissIdle && idleSighting) || distance(current) < approachRadius())) {
        retreat = { from: current, delay: 2200 + Math.random() * 2300 };
        hide();
      }
      scheduleReturn();
    };
    const restartIdle = () => {
      window.clearTimeout(idle);
      if (stage >= 2) idle = window.setTimeout(() => {
        if (retreat) return;
        triggeringIdle = true;
        horrorEventEngine.trigger('eye', stage);
        triggeringIdle = false;
      }, 22300);
    };
    const move = (event: PointerEvent) => {
      pointer = [event.clientX, event.clientY];
      if (floaterLayer || mobileVessels) {
        pointerHistory.push({ time: performance.now(), x: event.clientX, y: event.clientY });
        if (!floaterFrame) floaterFrame = requestAnimationFrame(followGaze);
      }
      reactToPointer(true);
      restartIdle();
    };
    const onResize = () => reactToPointer();
    const leave = (event: PointerEvent) => {
      if (event.relatedTarget) return;
      pointer = undefined;
      scheduleReturn();
    };
    const unsubscribe = horrorEventEngine.subscribe(event => {
      if (event === 'mint') {
        root.dataset.eased = 'true';
        window.clearTimeout(mint);
        mint = window.setTimeout(() => root.removeAttribute('data-eased'), 1200);
      }
      if (event === 'eye' && !retreat && show()) idleSighting = triggeringIdle;
    });
    restartIdle();
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', move, { passive: true });
    window.addEventListener('pointerout', leave);
    window.addEventListener('keydown', restartIdle);
    window.addEventListener('resize', onResize);
    return () => {
      unsubscribe();
      hide();
      root.removeAttribute('data-eased');
      window.clearTimeout(idle);
      window.clearTimeout(mint);
      window.clearTimeout(reappear);
      cancelAnimationFrame(floaterFrame);
      floaterLayer?.style.removeProperty('transform');
      mobileVessels?.style.removeProperty('--vessel-drift');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', move);
      window.removeEventListener('pointerout', leave);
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

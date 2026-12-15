import type { RedactionStroke } from '../types';

// Display and submission must agree, including angled tips and curved drags.
export function drawChiselStrokePath(
  ctx: CanvasRenderingContext2D,
  strokes: RedactionStroke[],
  livePoints?: RedactionStroke['points'] | null,
  gold = false
) {
  const all = livePoints?.length
    ? [...strokes, { id: '_live', points: livePoints, width: 20 }]
    : strokes;
  const angle = -Math.PI / 12;
  const axisX = -Math.sin(angle);
  const axisY = Math.cos(angle);

  // Grace keeps the handwriting visible. The audit mask always uses solid ink.
  ctx.fillStyle = gold ? 'rgba(205, 136, 24, 0.52)' : 'rgba(16, 14, 12, 0.95)';
  for (const stroke of all) {
    const points = stroke.points;
    if (!points.length) continue;
    const first = points[0];
    const last = points[points.length - 1];
    const half = points.length === 1 ? 7 : Math.max(1, stroke.width || 20) / 2;
    const nx = axisX * half;
    const ny = axisY * half;

    ctx.beginPath();
    const cap = ({ x, y }: RedactionStroke['points'][number]) => {
      ctx.moveTo(x + nx, y + ny);
      ctx.ellipse(x, y, half, 2.6, angle + Math.PI / 2, 0, 2 * Math.PI);
    };
    const connect = (from: typeof first, to: typeof first) => {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 0.001) return;
      const normalX = -dy / distance;
      const normalY = dx / distance;
      const major = half * (normalX * axisX + normalY * axisY);
      const minor = 2.6 * (-normalX * axisY + normalY * axisX);
      const support = Math.hypot(major, minor);
      const offsetX = (axisX * half * major - axisY * 2.6 * minor) / support;
      const offsetY = (axisY * half * major + axisX * 2.6 * minor) / support;
      ctx.moveTo(from.x - offsetX, from.y - offsetY);
      ctx.lineTo(to.x - offsetX, to.y - offsetY);
      ctx.lineTo(to.x + offsetX, to.y + offsetY);
      ctx.lineTo(from.x + offsetX, from.y + offsetY);
      ctx.closePath();
    };

    cap(first);
    let previous = first;
    for (let i = 1; i < points.length - 1; i++) {
      const point = points[i];
      const next = points[i + 1];
      const start = { x: (points[i - 1].x + point.x) / 2, y: (points[i - 1].y + point.y) / 2 };
      const end = { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 };
      connect(previous, start);
      previous = start;
      for (const t of [1 / 3, 2 / 3, 1]) {
        const u = 1 - t;
        const sample = {
          x: u * u * start.x + 2 * u * t * point.x + t * t * end.x,
          y: u * u * start.y + 2 * u * t * point.y + t * t * end.y,
        };
        connect(previous, sample);
        previous = sample;
      }
    }
    if (points.length > 1) {
      connect(previous, last);
      cap(last);
    }
    ctx.fill();
    if (gold && stroke.id !== '_live') {
      ctx.save();
      ctx.fillStyle = '#fff2a1';
      // Sparse paired flecks at the edges of a dried stroke.
      let spacing = 12;
      for (let i = 1; i < points.length; i++) {
        const a = points[i-1], b = points[i];
        const len = Math.hypot(b.x-a.x, b.y-a.y);
        while (spacing <= len && len > 0) {
          const x = a.x + (b.x-a.x) * spacing / len;
          const y = a.y + (b.y-a.y) * spacing / len + Math.sin(x*.45) * half*.84;
          ctx.beginPath();
          ctx.ellipse(x,y,3,1.3,-.74,0,Math.PI*2);
          ctx.ellipse(x-3.5,y,2,1.1,.7,0,Math.PI*2);
          ctx.fill();
          spacing += 19;
        }
        spacing -= len;
      }
      ctx.restore();
    }
  }
}

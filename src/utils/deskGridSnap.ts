type Point = { x:number; z:number };
type Sheet = Point & { w:number; h:number };
export const W = .326;
export const H = .433;
export const slotZ = .224;
export const zones = [-.35, 0, .35];
export const rack = { x: -.665, z: .092 };
export const saddle = { x: .65, z: .34 };
export const mouth = { x: .635, z: .16 };
export const rackHit = ({x,z}:Point) => Math.abs(x-rack.x)<.112 && Math.abs(z-rack.z)<.054;
export const saddleHit = ({x,z}:Point) => Math.abs(x-saddle.x)<.109 && Math.abs(z-saddle.z)<.05;

export function boundPaper({x,z,w,h}:Sheet): Point {
  return {
    x: Math.max(-.538+w/2, Math.min(.538-w/2,x)),
    z: Math.max(h/2, Math.min(.637-h/2,z)),
  };
}

export function snapPaper(p:Sheet, others:Sheet[], held?:Point) {
  const step = W/24;
  const legal = (q:Point) => {
    const b = boundPaper({...p,...q});
    return b.x === q.x && b.z === q.z && others.every(o =>
      Math.abs(o.x-q.x) >= (o.w+p.w)/2 || Math.abs(o.z-q.z) >= (o.h+p.h)/2);
  };
  const distance = (q:Point) => Math.hypot(q.x-p.x,q.z-p.z);
  if (held && distance(held)<.08*W && legal(held)) return held;
  return [
    ...zones.map(x=>({x,z:slotZ})),
    ...others.map(o=>({x:p.x,z:o.z+(p.h-o.h)/2})),
    {x:Math.round(p.x/step)*step,z:Math.round(p.z/step)*step}
  ].find(q=>distance(q)<.05*W && legal(q));
}

type Point = { x:number; z:number };
type Sheet = Point & { w:number; h:number };
export const W = .336;
export const zones = [-.175, .185];
export const rackHit = ({x,z}:Point) => Math.abs(x+.48)<.1 && Math.abs(z-.13)<.06;
export const saddleHit = ({x,z}:Point) => Math.abs(x-.51)<.116 && Math.abs(z-.34)<.065;

export function boundPaper({x,z,w,h}:Sheet): Point {
  // Continuous clear lane between the rack and the terminal, saddle and tag holder.
  z = Math.max(.025+h/2, Math.min(.575-h/2,z));
  const left = z-h/2 < .19 || z+h/2 > .473 ? -.38 : -.55;
  return {
    x: Math.max(left+w/2, Math.min(.372-w/2,x)),
    z,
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
    ...zones.map(x=>({x,z:.305})),
    ...others.map(o=>({x:p.x,z:o.z+(p.h-o.h)/2})),
    {x:Math.round(p.x/step)*step,z:Math.round(p.z/step)*step}
  ].find(q=>distance(q)<.05*W && legal(q));
}

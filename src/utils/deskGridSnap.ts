type Point = { x:number; z:number };
type Sheet = Point & { w:number; h:number };
export const W = .304;
export const zones = [-1,1].map(side => side * W * 19/36);
export const rackHit = ({x,z}:Point) => Math.abs(x+.44)<.119 && Math.abs(z-.074)<.059;
export const saddleHit = ({x,z}:Point) => Math.abs(x-.515)<.059 && Math.abs(z-.31)<.182;

export function boundPaper({x,z,w,h}:Sheet): Point {
  const half = w/2;
  const depth = h/2;
  z = Math.max(.02+depth,Math.min(.58-depth,z));
  x = Math.max(-.56+half,Math.min(.45-half,x));
  if (x-half < -.32 && z-depth < .135) {
    if (-.32+half-x < .135+depth-z) x = -.32+half;
    else z = .135+depth;
  }
  return {x,z};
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
    ...zones.map(x=>({x,z:.30})),
    ...others.map(o=>({x:p.x,z:o.z+(p.h-o.h)/2})),
    {x:Math.round(p.x/step)*step,z:Math.round(p.z/step)*step}
  ].find(q=>distance(q)<.05*W && legal(q));
}

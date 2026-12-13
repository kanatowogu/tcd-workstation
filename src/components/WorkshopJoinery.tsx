import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Millimetres in the workshop. Merge trim per moving part, so a drawer can have
// its own rolled edges and fasteners without a draw call for every fitting.
type XYZ = [number, number, number];
const dark = '#292824', brass = '#bd995e', patina = '#776449', ivory = '#e0cfac',
  olive = '#536753', alloy = '#aaab9e', steel = '#555c55', copper = '#a9693e';

function fabrication(draw: (shop: {
  box: (p: XYZ, size: XYZ, tint: string, bevel?: number, spin?: XYZ) => void;
  rod: (a: XYZ, b: XYZ, radius: number, tint: string, n?: number) => void;
  wire: (control: XYZ[], radius: number, tint: string, n?: number) => void;
  screw: (x: number, y: number, z: number, radius?: number) => void;
}) => void) {
  const parts: T.BufferGeometry[] = [];
  function part(geometry: T.BufferGeometry, tint: string) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const c = new T.Color(tint);
    const {position, normal} = g.attributes;
    const colors = new Float32Array(position.count * 3);
    for (let i=0; i<position.count; i++) {
      // Slight value break on rolled edges and downward planes, retained in dim light.
      const k = .94 + .16 * normal.getY(i) + .09 * Math.abs(normal.getX(i));
      colors.set([c.r*k,c.g*k,c.b*k],i*3);
    }
    g.setAttribute('color', new T.BufferAttribute(colors,3));
    parts.push(g);
  }
  function box(p: XYZ, size: XYZ, tint: string, bevel = 0, spin?: XYZ) {
    const g = bevel ? new RoundedBoxGeometry(...size, 1, bevel) : new T.BoxGeometry(...size);
    if (spin) g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...spin)));
    part(g.translate(...p),tint);
  }
  function rod(a: XYZ, b: XYZ, radius: number, tint: string, n = 8) {
    const v = new T.Vector3(...a), dir = new T.Vector3(...b).sub(v);
    const g = new T.CylinderGeometry(radius,radius,dir.length(),n);
    v.addScaledVector(dir,.5);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
    part(g.translate(v.x,v.y,v.z),tint);
  }
  function wire(control: XYZ[], radius: number, tint: string, n = 18) {
    const curve = new T.CatmullRomCurve3(control.map(p => new T.Vector3(...p)));
    part(new T.TubeGeometry(curve,n,radius,6),tint);
  }
  function screw(x: number,y: number,z: number,r = 3) {
    rod([x,y,z-1],[x,y,z+1],r,alloy);
    box([x,y,z+1.05],[r*1.6,r*.35,.25],dark,0,[0,0,(x+y)%3]);
  }
  draw({box,rod,wire,screw});
  const g = mergeGeometries(parts);
  g.scale(.001,.001,.001);
  parts.forEach(p => p.dispose());
  return function Fittings() {
    return <mesh geometry={g} receiveShadow raycast={() => null}>
      <meshStandardMaterial vertexColors metalness={.3} roughness={.48} />
    </mesh>;
  };
}

export const WorkshopJoinery = fabrication(({box,rod,screw,wire}) => {
  // Walnut edge moulding, bronze corner shoes and a shallow typewriter shelf.
  box([140,708,650],[1958,12,16],'#432c20',3);
  box([140,714,656],[1950,3,4],patina);
  box([140,746,654],[1950,3,3],'#b08556');
  for(const s of [-1,1]) {
    const x = 140 + s*955;
    box([x,727,656],[49,59,7],patina,3);
    box([x+22*s,727,622],[8,59,74],patina,4);
    for(const dy of [-18,18]) screw(x-9*s,727+dy,660);
  }
  box([100,639,494],[1046,94,164],'#35271f',6);
  box([100,655,578],[1036,59,15],'#68442d',4);
  box([100,632,586],[1020,5,4],'#a98151');
  for(const x of [-226,426]) {
    box([x,656,588],[130,18,4],dark,2);
    wire([[x-56,656,588],[x-51,656,606],[x,656,608],[x+51,656,606],[x+56,656,588]],5,patina);
  }
  for(const x of [-640,860]) {
    for(const s of [-1,1]) {
      box([x+198*s,345,593],[15,675,23],'#51301e',5);
      box([x+198*s,345,605],[3,652,3],'#9c7248');
    }
    for(const y of [200,480]) {
      for(const s of [-1,1]) {
        box([x+174*s,y,610],[5,220,4],'#694127');
        box([x,y+109*s,610],[350,5,4],'#694127');
        box([x+56*s,y+64,619],[20,35,18],patina,3);
        screw(x+56*s,y+64,629);
      }
      box([x,y+69,643],[111,4,4],brass);
      rod([x,y+15,608],[x,y+15,613],14,patina,12);
      rod([x,y+15,613],[x,y+15,615],9,brass);
      box([x,y+15,615],[3,12,2],dark);
    }
  }
  // Armoured service loop enters the rear of the terminal.
  wire([[-354,887,-343],[-435,825,-393],[-514,772,-378],[-530,767,-558],[-540,645,-610]],6,dark);
});

export const CabinetFrame = fabrication(({box,rod,screw}) => {
  for (const s of [-1,1]) {
    box([s*237,647,279],[24,1206,20],olive,6);
    box([s*227,645,289],[4,1190,4],'#85977c');
    for (const y of [75,440,840,1200]) screw(s*238,y,290,4);
    for (const z of [-214,212]) {
      box([s*251,646,z],[6,1120,13],olive,3);
      box([s*253,646,z+6],[4,1113,3],'#344339');
    }
  }
  for(const y of [44,440,840,1237]) {
    box([0,y,283],[453,23,20],'#344236',4);
    box([0,y+7,293],[442,3,3],'#788471');
  }
  box([0,1255,279],[506,28,30],olive,6);
  rod([-244,1266,294],[244,1266,294],3,'#9b9d80');
});

export const DrawerBeading = fabrication(({box,screw}) => {
  for(const s of [-1,1]) {
    box([0,s*149,15],[400,6,6],'#36483b',2);
    box([0,s*149+3,17],[394,2,2],'#96a288');
    box([s*198,0,15],[6,297,6],'#36483b',2);
    box([s*82,95,18],[15,69,7],patina,2);
    screw(s*82,95,22,4);
    box([0,95+s*31,21],[151,5,4],brass);
    for (let i=0;i<5;i++) {
      const x = s*(131+i*9);
      box([x,94,14.4],[4,34,2],'#2d392e');
      box([x+1,94,15],[1.5,31,2],'#778469');
    }
  }
});

export const ArchivePull = fabrication(({box,rod,screw,wire}) => {
  box([0,8,15],[202,60,5],'#314037',3);
  for (const s of [-1,1]) {
    box([s*83,12,19],[26,51,7],patina,3);
    for(const dy of [-18,18]) screw(s*83,12+dy,23);
  }
  wire([[-83,12,20],[-80,13,39],[-65,13,53],[65,13,53],[80,13,39],[83,12,20]],9,brass);
  rod([-56,13,55],[56,13,55],12,dark,12);
  for (let i=-5;i<=5;i++) rod([i*10-1,13,55],[i*10+1,13,55],12.6,'#554637',12);
  for(const s of [-1,1]) rod([54*s,13,55],[60*s,13,55],13,patina);
});

export const LampMechanics = fabrication(({rod,wire}) => {
  rod([0,37,-23],[0,59,-23],32,steel,16);
  rod([0,43,-23],[0,49,-23],33,brass,16);
  for (const [x,y,z] of [[0,58,-23],[-56,396,-126],[82,533,186]]) {
    for(const s of [-1,1]) {
      rod([x+s*23,y,z],[x+s*27,y,z],13,dark);
      rod([x+s*27,y,z],[x+s*33,y,z],9,brass,6);
    }
  }
  for(const s of [-1,1]) {
    const spring: XYZ[] = [];
    for(let i=0;i<=104;i++){
      const t=i/104, angle=t*26*Math.PI;
      spring.push([-71+30*(s+1)/2+11*t+6*Math.cos(angle),375-148*t,-118+46*t+6*Math.sin(angle)]);
    }
    rod([s*12-33,214,-70],spring[spring.length-1],2,steel);
    wire(spring,1.8,alloy,104);
  }
  wire([[12,47,-46],[13,184,-109],[-47,389,-171],[-26,443,-111],[68,521,128],[89,556,197]],4,dark);
});
export const LampCap = fabrication(({rod,box}) => {
  rod([0,53,0],[0,77,0],34,steel,14);
  rod([0,56,0],[0,61,0],38,brass,14);
  rod([0,77,0],[0,85,0],25,dark,14);
  for(let i=0;i<14;i++){
    const a=2*Math.PI*i/14;
    box([34*Math.sin(a),68,34*Math.cos(a)],[6,10,2],dark,0,[0,a,0]);
  }
});

export const LunchClips = fabrication(({rod,box,screw})=>{
  for(const s of [-1,1]) {
    box([s*110,43,85],[8,53,3],steel,1);
    for(const y of [19,67]) screw(s*110,y,87,2);
    box([s*129,40,0],[4,30,88],alloy,2);
    for (let i=-3;i<=3;i++) box([s*131,40,i*11],[3,20,3],steel);
    rod([s*56,77,-85],[s*102,77,-85],6,steel);
    screw(s*14,49,94,2);
  }
  rod([-18,70,97],[18,70,97],3,alloy);
  rod([-125,13,85],[125,13,85],2,alloy);
});

export const RecorderTrim = fabrication(({box,rod,screw})=>{
  box([0,40,98],[274,39,4],steel,2);
  box([0,42,100],[270,30,2],'#282822');
  for (let i=0;i<33;i++) box([-121+i*4,42,101],[2,22,1],alloy);
  for (const x of [44,91]){
    rod([x,42,101],[x,42,105],14,alloy,16);
    rod([x,42,105],[x,42,113],12,dark,16);
    box([x-3,49,113],[2,8,1],ivory,0,[0,0,.4]);
  }
  for(const s of [-1,1]) {
    for(const z of [-82,83]) {
      rod([s*121,0,z],[s*121,5,z],9,dark);
      rod([s*126,72,z],[s*126,74,z],3,alloy);
      box([s*126,74,z],[4,.3,1],dark);
    }
    screw(126*s,43,102);
    box([s*136,71,0],[3,3,184],alloy);
  }
  for (let i=0;i<16;i++) {
    const x = -76+i*4;
    box([x,73.6,12],[2,1,37],dark);
  }
  box([58,74,-59],[61,2,10],dark);
  for(let i=0;i<12;i++) box([33+i*4.5,75,-59],[2,1,5],i>9?copper:ivory);
});
export const TapeSpindle = fabrication(({box,rod})=>{
  rod([0,1.3,0],[0,1.7,0],9,ivory,16);
  rod([0,1.7,0],[0,1.9,0],6.6,dark,12);
  for(let i=0;i<6;i++) {
    const a=i*Math.PI/3;
    box([Math.sin(a)*5.7,2,Math.cos(a)*5.7],[1.7,.6,3],alloy,0,[0,a,0]);
  }
});
export const MakerSeal = fabrication(({rod,box,wire})=>{
  // A stamped three-reed crest, repeated on the mug and the lunch tin.
  rod([0,47,45],[0,47,48],16,'#e5d7af',20);
  rod([0,47,48],[0,47,48.5],14.5,'#345651',20);
  for (const i of [-1,0,1]) {
    const x = i * 6;
    wire([[0,38,49],[x*.7,44,49],[x,50,49]],.65,ivory);
    box([x,52-i*i*1.5,49],[2.5,6,1],ivory,.4,[0,0,-.17*i]);
  }
  box([0,40,49],[14,1.3,1],brass);
});
export const TinLatch = fabrication(({rod,box})=>{
  for (const s of [-1,1]) {
    box([s*57,12,0],[4,4,58],alloy,2);
    box([0,11,s*37],[98,3,2],alloy,1);
    rod([s*12,26,-37.5],[s*31,26,-37.5],3.7,patina);
  }
  box([0,20,39],[25,10,3],steel,1);
  box([0,21,41],[22,9,2],brass,1);
  for(let i=-3;i<=3;i++) box([i*2.7,21,42],[1,6,1],patina);
});
export const MintPress = fabrication(({wire})=>{
  for (const y of [-1,1]) {
    wire([[-5,3.8,-1.7*y],[-2,3.8,-1.7*y-1],[2,3.8,-1.7*y+1],[5,3.8,-1.7*y]],.58,'#6da099',9);
  }
});
export const TinLidLining = fabrication(({box,rod,wire})=>{
  for (const s of [-1,1]){
    box([s*51,-5.2,37],[2,1.5,55],alloy,1);
    box([0,-5.2,37+28*s],[101,1.5,2],alloy,1);
  }
  rod([0,-5,37],[0,-5.6,37],19,steel,24);
  rod([0,-5.6,37],[0,-5.8,37],17,alloy,24);
  for(const z of [-5,0,5]) wire([[-11,-6,37+z],[-4,-6,35+z],[4,-6,39+z],[11,-6,37+z]],.86,steel);
});
export const FileBoxTrim = fabrication(({box,rod})=>{
  for (const s of [-1,1]){
    box([91*s,74,112],[6,137,3],ivory);
    box([91*s,144,0],[6,5,229],ivory);
    box([91*s,143,118],[6,20,3],ivory);
    box([115*s,129,111],[12,17,4],patina);
    rod([115*s,128,112],[115*s,128,115],2.2,alloy);
  }
  box([-42,70,113],[11,35,2],copper);
  for (let i=0;i<5;i++) box([-1,56+i*7,113],[65-i*3,i===4?4:2,2],steel);
});
export const PlanterBase = fabrication(({rod})=>{
  rod([0,2,0],[0,9,0],74,'#713c2c',14);
  rod([0,9,0],[0,13,0],75,'#ad6140',14);
  rod([0,13,0],[0,14,0],70,'#623726',14);
  rod([0,93,0],[0,99,0],71,'#79482f',14);
  for(let i=0;i<25;i++){
    const angle=i*2.39, r=10+Math.sqrt(i)*10;
    const x=r*Math.cos(angle),z=r*Math.sin(angle);
    rod([x,119,z],[x+2,122+i%4,z],2+i%4,['#725542','#563f27','#8c6954'][i%3],5);
  }
});

const blade = new T.BufferGeometry();
const ribs = [[0,0,1],[10,10,9],[26,13,14],[42,8,12],[56,-5,7],[64,-23,1]];
const triangles: number[] = [];
for(let i=0;i<ribs.length-1;i++){
  const p=i*3;
  for(let j=p;j<p+2;j++) triangles.push(j,j+1,j+3,j+3,j+1,j+4);
}
blade.setAttribute('position',new T.Float32BufferAttribute(ribs.flatMap(([x,y,w])=>
  [x,y-w*.4,-w,x,y,0,x+1,y-w*.23,w]),3));
blade.setIndex(triangles);
blade.scale(.001,.001,.001);
blade.computeVertexNormals();
export function FoldedLeaf({bloom,index}:{bloom:boolean;index:number}) {
  return <mesh geometry={blade}>
    <meshStandardMaterial color={bloom ? '#a64c63' : ['#82723e','#8d743c','#736d3d'][index%3]}
      roughness={bloom ? .35 : .83} flatShading side={T.DoubleSide}/>
  </mesh>;
}

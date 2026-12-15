import { useMemo, useEffect } from 'react';
import * as T from 'three';

// Station 302 shares a utility chase with the desk behind the partition.
export function ServiceBay({warm}:{warm:boolean}) {
  const fittings=useMemo(()=>{
    const paint='#50584e', rail='#272e2e', copper='#95704b', hardware='#a29878';
    const box=new T.BoxGeometry(), pipe=new T.CylinderGeometry(.5,.5,1,12);
    const batches=new Map<string,T.Matrix4[]>();
    const pose=new T.Object3D();
    function part(m:string,x:number,y:number,z:number,w:number,h:number,d:number,round=false,rz=0,rx=0){
      const id=(round?'p':'b')+m;
      if(!batches.has(id)) batches.set(id,[]);
      pose.rotation.set(rx,0,rz);pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.updateMatrix();
      batches.get(id)!.push(pose.matrix.clone());
    }
    for(const s of [-1,1]){
      part(paint,s*1.155,.56,-1.757,2.31,1.12,.032);
      for(const h of [.09,1.12]) part(rail,s*1.155,h,-1.72,2.31,.048,.045);
      for(let i=0;i<7;i++) part(rail,s*(.16+i*.33),.56,-1.735,.012,1.09,.025);
      // The glass partition used to hang in space.
      const x=.08+s*1.07;
      part(rail,x,.625,-.82,.049,1.25,.056);
      part(copper,x,1.203,-.82,.063,.029,.067);
      part(rail,x,.117,-.82,.095,.234,.09);
    }
    for(const [x,r,col] of [[1.35,.116,paint],[1.51,.045,copper],[-1.59,.094,paint]] as const){
      part(col,x,1.69,-1.51,r,3.38,r,true);
      for(const y of [.48,1.07,1.82,2.57]){
        part(rail,x,y,-1.51,r+.026,.068,r+.026,true);
        part(hardware,x,y+.018,-1.51,r+.031,.009,r+.031,true);
        part(rail,x,y,-1.62,.054,.04,.22);
      }
    }
    // Deep fins, cast header and floor feet of the hot-water radiator.
    for(const y of [.21,.856])part(rail,1.45,y,-1.24,.088,1.19,.088,true,Math.PI/2);
    for(let i=0;i<13;i++){
      const x=.942+i*.085;
      part(paint,x,.536,-1.24,.062,.76,.177);
      part(paint,x,.537,-1.24,.04,.79,.134);
      part(rail,x,.533,-1.149,.025,.61,.009);
      if(i===1||i===11)part(rail,x,.086,-1.24,.06,.172,.12);
    }
    // Folded sheet-steel cable duct with screwed access cover.
    part(rail,1.825,1.55,-1.648,.412,.646,.182);
    part(paint,1.825,1.55,-1.55,.389,.609,.017);
    for(let i=0;i<5;i++)part(rail,1.825,1.303+i*.033,-1.539,.26,.013,.012);
    for(const x of [1.672,1.978]) for(const y of [1.276,1.823])part(hardware,x,y,-1.532,.018,.012,.018,true,0,Math.PI/2);
    const root=new T.Group();
    for(const [id,ms] of batches){
      const mat=new T.MeshStandardMaterial({color:id.slice(1),roughness:.68,metalness:.2,flatShading:true});
      const mesh=new T.InstancedMesh(id[0]==='p'?pipe:box,mat,ms.length);
      ms.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.receiveShadow=true;mesh.raycast=()=>{};root.add(mesh);
    }
    return {root,dispose(){box.dispose();pipe.dispose();root.children.forEach(o=>{const m=o as T.InstancedMesh;m.dispose();(m.material as T.Material).dispose()})}};
  },[]);
  useEffect(()=>()=>fittings.dispose(),[fittings]);
  return <>
    <primitive object={fittings.root}/>
    <pointLight position={[1.06,1.53,-.42]} color={warm?'#f9b388':'#95b8bf'} intensity={.84} distance={2.6} decay={1.5}/>
  </>;
}

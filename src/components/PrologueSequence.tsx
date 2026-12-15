import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Language } from '../types';
import { soundEngine } from '../utils/soundEngine';
import './prologueSequence.css';

export interface PrologueSequenceProps {
  lang: Language;
  reducedMotion?: boolean;
  onComplete: () => void;
}

const ease=(a:number,b:number,t:number)=>{
  const u=THREE.MathUtils.clamp((t-a)/(b-a),0,1);
  return u*u*(3-2*u);
};

function buildRide(){
  const scene=new THREE.Group();
  const iron='#343937', edge='#858579', brass='#ce9953', dark='#171b19', paint='#737961';
  const cube=new THREE.BoxGeometry(), round=new THREE.CylinderGeometry(.5,.5,1,12);
  const materials=new Map<string,THREE.Material>();
  const maps:THREE.Texture[]=[];
  function surface(name:string,base:string,draw?:(c:CanvasRenderingContext2D)=>void,lit=false){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=256;
    const c=canvas.getContext('2d')!;
    c.fillStyle=base;c.fillRect(0,0,256,256);
    let seed=42;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    for(let i=0;i< (name.length<=5 && name!=='steel' && name!=='wood' ? 1700 : 5100);i++){
      c.fillStyle=random()<.5?'#10090024':'#fffedf15';
      c.fillRect(random()*256,random()*256,2,name==='wood'?23:2);
    }
    if (name==='steel'||name==='enamel'||name==='wall') {
      // Rolled edges catch light. Water tracks run down from the top seam.
      const band=c.createLinearGradient(0,0,256,0);
      for(const [x,a] of [[0,.5],[.025,.18],[.16,0],[.7,0],[.96,.14],[1,.44]])
        band.addColorStop(x,'rgba(24,18,14,'+a+')');
      c.fillStyle=band;c.fillRect(0,0,256,256);
      for(let i=0;i<135;i++) {
        const x=random()*256;
        c.fillStyle=i%4?'#28140b15':'#f3dbac11';
        c.fillRect(x,0,1+random()*3,3+random()**3*105);
        c.fillRect(x,256,random()*4,-(random()**4)*61);
      }
    }
    draw?.(c);
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    map.magFilter=map.minFilter=THREE.NearestFilter;map.generateMipmaps=false;
    maps.push(map);
    const mat=lit?new THREE.MeshBasicMaterial({map}):new THREE.MeshPhongMaterial({map,shininess:9});
    materials.set(name,mat);
  }
  surface('escutcheon','#877047',c=>{
    const g=c.createLinearGradient(0,0,256,128);
    ['#544637','#b8925e','#857055','#bca579','#705436'].forEach((col,i)=>g.addColorStop(i/4,col));
    c.fillStyle=g;c.fillRect(0,0,256,256);
    for(let i=0;i<256;i++){c.fillStyle=i%3?'#290b0014':'#eecfa219';c.fillRect(0,i,256,1)}
    c.strokeStyle='#49341d';c.lineWidth=3;c.strokeRect(7,4,242,248);
  });
  surface('wood','#583623');
  surface('wall','#b1ae94');
  surface('steel','#535b57');
  surface('enamel',paint);
  surface('tile','#716e61',c=>{
    c.strokeStyle='#36352f';c.lineWidth=5;c.strokeRect(0,0,256,256);
  });
  surface('mesh','#ffd38b',c=>{
    c.strokeStyle='#634728';c.lineWidth=3;
    for(let i=-256;i<512;i+=42)for(const d of [-1,1]){
      c.beginPath();c.moveTo(i,0);c.lineTo(i+d*252,256);c.stroke();
    }
  },true);
  surface('opal','#ffcc7a',c=>{
    c.fillStyle='#fff2ba55';
    for(let i=0;i<256;i+=4)c.fillRect(i,0,2,256);
  },true);
  function label(value:string){
    if(!materials.has(value))surface(value,'#c89c58',c=>{
      c.fillStyle='#221e16';c.textAlign='center';c.textBaseline='middle';
      c.font='bold '+Math.min(184,423/value.length)+'px sans-serif';
      c.fillText(value,128,134);
    });
    return value;
  }
  function group(parent:THREE.Object3D,x=0,y=0,z=0){
    const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  const batches=new Map<THREE.Group,Map<string,THREE.Matrix4[]>>();
  const temp=new THREE.Object3D();
  function part(parent:THREE.Group,key:string,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,rx=0,cylinder=false){
    if(!materials.has(key))materials.set(key,key.startsWith('!')?new THREE.MeshBasicMaterial({color:key.slice(1)}):
      new THREE.MeshPhongMaterial({color:key,flatShading:true,shininess:key===brass?45:14}));
    if(!batches.has(parent))batches.set(parent,new Map());
    const batch=batches.get(parent)!,id=(cylinder?'o':'b')+key;
    if(!batch.has(id))batch.set(id,[]);
    temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(rx,0,rz);temp.updateMatrix();
    batch.get(id)!.push(temp.matrix.clone());
  }
  function disc(p:THREE.Group,k:string,x:number,y:number,z:number,r:number,h=.014){
    part(p,k,x,y,z,r,h,r,0,Math.PI/2,true);
  }
  function pull(p:THREE.Group,x:number,y:number,z:number){
    part(p,brass,x,y,z+.07,.032,.28,.032,0,0,true);
    for(const s of [-1,1]){
      disc(p,brass,x,y+s*.18,z,.063);
      part(p,brass,x,y+s*.16,z+.035,.032,.088,.032,0,-s*1.05,true);
    }
  }
  function light(p:THREE.Group,color:string,power:number,x:number,y:number,z:number,range:number){
    const l=new THREE.PointLight(color,power,range);l.position.set(x,y,z);p.add(l);return l;
  }
  scene.position.z=6.75; // Cabin sill, facing the office along -Z.
  const cab=group(scene);
  const signs=[-1,1];
  part(cab,'steel',0,2.76,1.1,2.84,.1,2.2);
  part(cab,iron,0,-.06,1.1,2.84,.12,2.2);
  for(const s of signs){
    const side=group(cab,s*1.4,0,0);side.scale.x=2.2/3;side.rotation.y=-s*Math.PI/2;
    for(let i=0;i<5;i++){
      part(side,'steel',i*.6+.3,1.84,0,.595,1.83,.06);
      for(let j=0;j<7;j++)disc(side,edge,i*.6+.025,1+j*.26,.034,.021);
    }
    for(let i=0;i<38;i++)part(side,'wood',i*.08,.49,0,.076,.98,.09);
    part(side,brass,1.5,.99,.05,3,.038,.04);
    part(side,brass,1.5,.88,.14,.047,3,.047,Math.PI/2,0,true);
    for(const x of [.22,1.45,2.7])disc(side,brass,x,.88,.09,.035,.13);
    part(cab,'steel',s*1.1,1.36,0,.6,2.72,.15);
    part(cab,iron,s*.795,1.13,.07,.085,2.26,.13);
    for(let i=0;i<9;i++)disc(cab,edge,s*.795,.12+i*.25,.14,.024);
    for(let i=0;i<7;i++)part(cab,'wood',s*(.87+i*.08),.47,.091,.075,.94,.04);
  }
  part(cab,'steel',0,1.36,2.2,2.84,2.72,.07);
  part(cab,iron,0,2.46,0,1.62,.52,.16);
  for(const y of [.018,2.18]){
    part(cab,dark,0,y,0,1.65,.045,.35);
    for(const z of [-.14,-.065,.062,.14])part(cab,edge,0,y,z,1.65,.056,.021);
  }
  part(cab,'steel',0,2.244,.07,1.64,.08,.12);
  const dial=group(cab,0,2.305,.112);
  // Recessed fan gauge and pressed-metal bezel.
  for(const s of signs){
    part(cab,iron,s*.635,2.47,.085,.29,.315,.026);
    for(let i=0;i<6;i++) {
      part(cab,dark,s*.635,2.37+.039*i,.104,.206,.018,.01);
      part(cab,edge,s*.635,2.38+.039*i,.112,.206,.006,.008);
    }
    for(const y of [2.335,2.605])disc(cab,brass,s*.755,y,.11,.015);
  }
  part(dial,dark,0,.006,.011,.686,.054,.041);
  part(dial,brass,0,-.013,.036,.69,.01,.015);
  for(let i=-16;i<=16;i++){
    const a=i*Math.PI/32;
    part(dial,dark,.285*Math.sin(a),.285*Math.cos(a),.007,.034,.062,.025,-a);
  }
  for(let i=0;i<=36;i++){
    const a=(i-18)*Math.PI/36;
    part(dial,brass,.322*Math.sin(a),.322*Math.cos(a),0,.032,.027,.042,-a);
    part(dial,edge,.29*Math.sin(a),.29*Math.cos(a),.024,.006,i%3?.014:.032,.01,-a);
  }
  ['G','B1','B2'].forEach((v,i)=>{
    const a=(i-1)*1.09;
    part(dial,label(v),.217*Math.sin(a),.217*Math.cos(a),.035,.108,.076,.012);
  });
  const needle=group(dial);
  part(needle,'!#ff7034',0,.139,.048,.014,.278,.012);
  disc(dial,brass,0,0,.065,.071);
  disc(dial,iron,0,0,.079,.044);
  disc(dial,edge,0,0,.088,.017);
  const panel=group(cab,1.067,1.38,.102);
  part(panel,dark,0,0,0,.28,.76,.06);
  part(panel,'escutcheon',0,0,.029,.246,.72,.015);
  for(const s of signs)for(const d of signs)disc(panel,iron,s*.104,d*.339,.04,.013);
  ['G','B1','B2','ALARM'].forEach((v,i)=>{
    const y=.24-i*.16;
    part(panel,label(v),-.052,y,.042,.112,.074,.009);
    disc(panel,iron,.057,y,.048,.118);
    disc(panel,edge,.057,y,.057,.105);
    disc(panel,dark,.057,y,.063,.089);
    disc(panel,i===2?'!#ffad32':i===3?'#ad2116':dark,.057,y,.072,.073,.043);
  });
  for(const s of signs){
    const x=s*1.07;
    for(const dx of [-.235,.235])part(cab,edge,x+dx,1.58,.079,.008,1.16,.012);
    part(cab,iron,x,1.94,.09,.38,.085,.028);
    for(let j=0;j<3;j++)part(cab,dark,x,1.918+.021*j,.106,.315,.01,.009);
  }
  part(cab,iron,0,2.68,.72,.75,.07,.34);
  part(cab,'opal',0,2.61,.72,.64,.093,.24);
  for(let i=-4;i<=4;i++)part(cab,iron,i*.071,2.61,.72,.012,.122,.26);
  for(const s of signs)part(cab,iron,0,2.55,.72+s*.085,.69,.012,.012);
  light(cab,'#ffcf88',5,0,2.39,.85,4);
  const pickets=Array.from({length:10},(_,i)=>{
    const p=group(cab);
    part(p,iron,0,1.075,0,i===9?.056:.029,2.08,.043);
    part(p,edge,-.01,1.075,.023,.005,2.08,.004);
    disc(p,brass,0,2.119,.025,.055);
    disc(p,dark,0,2.119,.037,.017);
    if(i===9)pull(p,0,1.19,.034);
    return p;
  });
  // Equal-length links run between adjacent posts. End pins travel in vertical slots.
  const length=.355;
  const links=pickets.slice(1).flatMap((_,i)=>signs.map(s=>{
    const g=group(cab);
    for(const y of [.48,1.06,1.64]){
      const bar=group(g,0,y,s*.014+.04);
      part(bar,iron,0,0,0,.026,length,.012);
      part(bar,edge,-.011,0,.007,.004,length,.003);
      for(const j of [-1,0,1])disc(bar,brass,0,j*length/2,.012,.022);
    }
    return {g,i,s};
  }));
  const leaf=group(scene,0,0,-.22);
  // Build around a real opening so the sight glass stays recessed.
  for(const s of signs){
    part(leaf,'enamel',s*.465,1.1,0,.71,2.2,.085);
    part(leaf,iron,s*.121,1.47,.046,.025,.78,.037);
    part(leaf,iron,0,1.47+s*.384,.046,.266,.026,.037);
    part(leaf,iron,s*.743,1.1,.05,.052,2.2,.025);
    for(let i=0;i<10;i++)disc(leaf,edge,s*.743,.1+i*.22,.068,.021);
  }
  part(leaf,'enamel',0,.54,0,.22,1.08,.085);
  part(leaf,'enamel',0,2.03,0,.22,.34,.085);
  for(let i=0;i<4;i++)part(leaf,'mesh',0,1.185+i*.19,.017,.22,.19,.012);
  pull(leaf,-.59,1.15,.046);
  const hall=group(scene);
  for(let i=-2;i<=2;i++)for(let j=0;j<5;j++)
    part(hall,'tile',i*.6,-.055,-.32-j*.64,.6,.11,.64);
  for(let j=0;j<6;j++){
    part(hall,iron,0,2.693,-j*.6,.1+2.86,.037,.023);
  }
  part(hall,'wall',0,2.78,-1.6,3,.14,3.2);
  for(const s of signs){
    part(hall,'wall',s*1.5,1.91,-1.6,.11,1.58,3.2);
    part(hall,'enamel',s*1.49,.56,-1.6,.12,1.12,3.2);
    for(const y of [.08,1.12])part(hall,iron,s*1.42,y,-1.6,.04,y===.08?.16:.04,3.2);
    for(const x of [.93,1.12]){
      part(hall,iron,s*x,2.49,-1.6,.093,3.2,.093,0,Math.PI/2,true);
      for(const z of [-.45,-1.45,-2.45,-3.08]){
        disc(hall,edge,s*x,2.49,z,.12,.064);
        part(hall,iron,s*x,2.60,z,.027,.207,.042);
      }
      disc(hall,dark,s*x,2.49,-3.121,.158,.044);
    }
  }
  const z=-1.55;
  part(hall,iron,0,2.64,z,1.36,.12,.34);
  for(const s of signs){
    part(hall,'!#faffc6',0,2.54,z+s*.07,.055,1.23,.055,Math.PI/2,0,true);
    part(hall,iron,0,2.52,z+s*.16,1.31,.025,.022);
  }
  for(let i=-6;i<=6;i++)part(hall,iron,i*.1,2.5,z,.014,.018,.36);
  light(hall,'#e5efc7',5,0,2.34,z,2.6);

  // Office rear wall at world Z 3.55. Bridge the existing floor and side returns.
  const rear=group(scene,0,0,-3.2);
  part(rear,iron,0,-.025,-.025,1.05,.05,.05);
  for(const x of [-2.25,2.35]){
    const sign=Math.sign(x), width=Math.abs(x)-.525;
    part(rear,'wall',x,1.725,-.175,.05,3.45,.35);
    part(rear,'wall',x-sign*width/2,1.725,0,width,3.45,.12);
    part(rear,'enamel',x-sign*width/2,.56,.065,width,1.12,.025);
    part(rear,iron,sign*.57,1.32,0,.09,2.64,.21);
    part(rear,iron,sign*.26,2.42,.045,.024,.35,.03);
  }
  part(rear,'wall',0,3.045,0,1.05,.81,.12);
  for(const y of [2.23,2.61])part(rear,iron,0,y,0,1.14,.06,.21);
  part(rear,'opal',0,2.42,0,1.05,.32,.05);
  const door=group(rear,-.525,0,-.06);
  part(door,'steel',.525,1.1,0,1.04,2.19,.075);
  for(const x of [.05,1])part(door,iron,x,1.1,.045,.045,2.18,.02);
  part(door,iron,.525,1.54,.058,.42,.207,.035);
  part(door,label('302'),.525,1.54,.08,.382,.178,.017);
  part(door,brass,.91,1.02,.057,.099,.28,.02);
  disc(door,brass,.91,1.06,.107,.074,.084);
  disc(door,dark,.91,.962,.074,.035);
  part(door,dark,.91,.94,.073,.014,.042,.016);
  disc(door,edge,.91,1.06,.142,.058);
  part(door,brass,.84,1.06,.148,.164,.035,.035,Math.PI/2,0,true);
  part(door,dark,.791,1.06,.148,.037,.108,.037,Math.PI/2,0,true);
  disc(door,brass,.732,1.06,.148,.037,.038);
  for(const y of [.23,1.09,1.97])part(door,iron,.012,y,.053,.034,.14,.034,0,0,true);
  for(const x of [.115,.525,.93])for(const y of [.075,.247])disc(door,iron,x,y,.059,.014);
  part(door,edge,.525,.16,.047,.88,.223,.012);
  const instances:THREE.InstancedMesh[]=[];
  for(const [parent,batch] of batches)for(const [id,matrices] of batch){
    const mesh=new THREE.InstancedMesh(id[0]==='o'?round:cube,materials.get(id.slice(1)),matrices.length);
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
    parent.add(mesh);instances.push(mesh);
  }
  const glass=materials.get('mesh') as THREE.MeshBasicMaterial;

  function update(t:number,camera:THREE.Camera){
    const gate=ease(3,3.99,t),pitch=(1.49-1.11*gate)/9;
    pickets.forEach((p,i)=>p.position.x=-.745+i*pitch);
    for(const {g,i,s} of links){
      g.position.x=-.745+(i+.5)*pitch;
      for(const bar of g.children)bar.rotation.z=s*Math.asin(pitch/length);
    }
    leaf.position.x=1.69*ease(4,4.8,t);
    door.rotation.y=Math.PI/2*ease(6.05,7.26,t);
    needle.rotation.z=1.09*(1-ease(.16,1.38,t)-ease(1.47,2.91,t));
    glass.color.setScalar(.91+.045*Math.sin(t*38)-.78*(ease(.45,.55,t)-ease(1.26,1.36,t)+ease(1.61,1.72,t)-ease(2.52,2.66,t)));
    const settle=Math.max(0,t-2.78);
    const shake=(1-ease(3.1,3.5,t))*(.003*Math.sin(53*t)*(1-ease(2.4,3,t))+.036*Math.sin(22*settle)*Math.exp(-7*settle));
    // Hermite segments share a 1.65 m/s threshold velocity.
    const u=THREE.MathUtils.clamp((t-4.8)/2.6,0,1);
    const v=THREE.MathUtils.clamp((t-7.4)/1.1,0,1);
    const z=8.2-4.8*ease(4.8,7.4,t)+2.6*1.65*u*u*(1-u)
      -1.06*ease(7.4,8.5,t)-1.1*1.65*v*(1-v)**2;
    const stride=(8.2-z)*Math.PI/.7;
    const bob=ease(4.8,5.3,t)*(1-ease(7.25,8.3,t));
    const sit=ease(6.85,8.5,t);
    camera.position.set(.027*Math.sin(stride)*bob,1.53+shake-.03*sit+.018*Math.cos(2*stride)*bob,z);
    camera.lookAt(-.12*sit,2.05-.52*ease(2.2,3.85,t)-.63*sit,z-2.49);
    if(camera instanceof THREE.PerspectiveCamera){
      camera.fov=62-20*ease(6.6,8.5,t);
      camera.updateProjectionMatrix();
    }
  }
  return {scene,update,dispose(){
    instances.forEach(m=>m.dispose());cube.dispose();round.dispose();
    maps.forEach(m=>m.dispose());materials.forEach(m=>m.dispose());
  }};
}

export function ElevatorCorridorRig({onPrologueComplete}:{onPrologueComplete?:()=>void}){
  const ride=useMemo(buildRide,[]);
  const camera=useThree(state=>state.camera);
  const elapsed=useRef(0);
  const lastStep=useRef(0);
  React.useLayoutEffect(()=>{
    ride.update(0,camera);
    return ()=>{
      // Skips and natural completion release the camera at the same pose.
      ride.update(8.5,camera);
      ride.dispose();
    };
  },[ride,camera]);
  useFrame((_,dt)=>{
    const prev=elapsed.current;
    if(prev>=8.5)return;
    const t=elapsed.current=Math.min(8.5,prev+dt);
    ride.update(t,camera);
    for(const cue of [.2,1.4,2.86,3.05,4,4.78,6.08]){
      if(prev<cue&&t>=cue){
        if(cue===6.08) soundEngine.playMetalLatch();
        else soundEngine.playPrologueBeat(cue<3?'elevator_tick':'steel_door');
      }
    }
    const step=Math.floor((8.2-camera.position.z)/.7+.5);
    if(step>lastStep.current)soundEngine.playPrologueBeat('footstep');
    lastStep.current=step;
    if(t>=8.5)onPrologueComplete?.();
  });
  return <primitive object={ride.scene}/>;
}

export const PrologueSequence: React.FC<PrologueSequenceProps> = ({lang,reducedMotion=false,onComplete})=>{
  const done=useRef(false), callback=useRef(onComplete);
  callback.current=onComplete;
  const finish=useCallback(()=>{
    if(done.current)return;
    done.current=true;
    callback.current();
  },[]);
  useEffect(()=>{
    if(reducedMotion){finish();return}
    // Low motor harmonics coast down before the door relay clicks.
    let motor:AudioContext | undefined;
    try {
      motor=new AudioContext();
      const gain=motor.createGain();
      gain.connect(motor.destination);
      gain.gain.setValueAtTime(0,motor.currentTime);
      gain.gain.linearRampToValueAtTime(.028,motor.currentTime+.38);
      gain.gain.linearRampToValueAtTime(.022,motor.currentTime+2.71);
      gain.gain.linearRampToValueAtTime(0,motor.currentTime+3.36);
      for(const hz of [51,102.6,153]){
        const tone=motor.createOscillator();
        tone.frequency.setValueAtTime(hz,motor.currentTime);
        tone.frequency.setValueAtTime(hz,motor.currentTime+2.62);
        tone.frequency.exponentialRampToValueAtTime(hz*.48,motor.currentTime+3.36);
        tone.connect(gain);
        tone.start();
        tone.stop(motor.currentTime+3.4);
      }
    } catch { /* Keep the ride skippable when audio is unavailable. */ }
    const key=(e:KeyboardEvent)=>{
      if(!e.repeat&&['Space','Escape','Enter'].includes(e.code)){e.preventDefault();e.stopPropagation();finish()}
    };
    window.addEventListener('keydown',key,true);
    window.addEventListener('click',finish,true);
    return ()=>{
      window.removeEventListener('keydown',key,true);
      window.removeEventListener('click',finish,true);
      soundEngine.endLiftRide();
      void motor?.close();
    };
  },[finish,reducedMotion]);
  if(reducedMotion)return null;
  return <div className="prologue-root" data-testid="prologue-sequence">
    <button className="prologue-skip-btn" data-testid="prologue-skip-btn" onClick={finish}>
      {lang==='zh'?'空格或点击跳过':'SPACE / CLICK TO SKIP'}
    </button>
  </div>;
};

import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Language } from '../types';
import { soundEngine } from '../utils/soundEngine';
import './prologueSequence.css';

export interface PrologueSequenceProps {
  lang: Language;
  reducedMotion?: boolean;
  onComplete: () => void;
}

type Point = [number,number,number];
const brass='#cf9958', steel='#828b88', ink='#191915';
const sides=[-1,1], floors=['G','B1','B2'];
const {PI,sin,cos}=Math;
function slab(at:Point,size:Point,color:string,map?:THREE.Texture,metal=.45){
  return <mesh position={at}>
    <boxGeometry args={size}/>
    <meshStandardMaterial color={color} metalness={metal} roughness={.44} map={map}
      bumpMap={map} bumpScale={.002}/>
  </mesh>;
}

function texture(kind:string){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const c=canvas.getContext('2d')!;
  if(kind==='wood'||kind==='steel'){
    const wood=kind==='wood';
    const pixels=c.createImageData(512,512);
    for(let y=0;y<512;y++)for(let x=0;x<512;x++){
      const grain=x+5*sin(y*.013+x*.02)+3*sin(x*.11+y*.025);
      const value=wood?160+24*sin(grain*.21)+13*sin(grain*1.81)+16*sin(grain*.046):
        182+14*sin(y*32)+22*cos(x*.018)+6*sin(y*7);
      const shade=value+Math.random()*33;
      pixels.data.set([shade,shade,shade,255],(y*512+x)*4);
    }
    c.putImageData(pixels,0,0);
  }else{
    c.fillStyle=kind==='dial'?'#e3cd99':'#251d16';
    c.fillRect(0,0,512,512);
    c.fillStyle=kind==='dial'?'#241b11':'#ffdf9e';
    c.textAlign='center'; c.textBaseline='middle';
    if(kind==='dial'){
      c.font='bold 57px Georgia';
      floors.forEach((label,i)=>c.fillText(label,256+180*sin(i-1),290-180*cos(i-1)));
      for(let i=-10;i<=10;i++){
        c.save(); c.translate(256,290); c.rotate(i*.1);
        c.fillRect(-3,-134,6,i%5?13:29); c.restore();
      }
    }else{
      c.font='bold 207px Georgia';
      c.fillText(kind,256,256);
    }
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  return map;
}

function disc(at:Point,r:number,color:string,map?:THREE.Texture,lit=false){
  return <mesh position={at} rotation-x={PI/2}>
    <cylinderGeometry args={[r,r,.026,48]}/>
    <meshStandardMaterial color={color} map={map} metalness={map?0:.48}
      roughness={.34} emissive={lit?'#ec801b':'#000'} emissiveIntensity={.54} emissiveMap={map}/>
  </mesh>;
}

function smooth(t:number){
  const x=THREE.MathUtils.clamp(t,0,1);
  return x*x*(3-2*x);
}

function Cabin({finish}:{finish:()=>void}){
  const [wood,brush,dial,room,...labels]=useMemo(()=>['wood','steel','dial','302',...floors].map(texture),[]);
  useEffect(()=>()=>[wood,brush,dial,room,...labels].forEach(m=>m.dispose()),[wood]);
  const needle=useRef<THREE.Group>(null!);
  const doors=useRef<THREE.Group[]>([]);
  const lamp=useRef<THREE.Group>(null!);
  const elapsed=useRef(0);
  useFrame(({camera,size,gl},dt)=>{
    const prev=elapsed.current;
    const t=elapsed.current+=Math.min(dt,.15);
    for(const cue of [.14,1.55,3.05,3.55,5.36,6.27]){
      if(prev<cue&&cue<=t) soundEngine.playPrologueBeat(cue<3.5?'elevator_tick':cue<5?'steel_door':'footstep');
    }
    const stop=Math.max(0,t-3.05);
    const vibration=1-smooth(stop/.48);
    needle.current.rotation.z=1-smooth((t-.18)/1.37)-smooth((t-1.66)/1.39)
      -.068*sin(stop*24)*Math.exp(-stop*6);
    lamp.current.rotation.z=.026*sin(t*4)*vibration;
    doors.current.forEach((door,i)=>door.position.x=sides[i]*(.433+.93*smooth((t-3.55)/1.62)));
    const walk=smooth((t-4.65)/2.95);
    const distance=Math.max(3.25,3.17*size.height/size.width);
    camera.position.set(.026*sin(t*2)*vibration,
      1.52+.004*sin(t*41)*vibration+.046*sin(stop*14)*Math.exp(-stop*4)-.06*walk,
      distance-(distance+2.48)*walk);
    camera.rotation.x=-.045*walk;
    gl.domElement.style.opacity=String(smooth(t/.32)*(1-smooth((t-6.92)/.65)));
    if(t>=7.58)finish();
  });
  return <>
    <color attach="background" args={['#0a0c0d']}/>
    <hemisphereLight color="#b8d3eb" groundColor="#897257" intensity={.65}/>
    <pointLight position={[0,2.69,1.15]} color="#ffcf90" intensity={8} distance={5}/>
    <pointLight position={[-1.5,1.25,2]} color="#a6d7ff" intensity={2}/>
    <group ref={lamp} position={[0,2.94,.43]}>
      {slab([0,0,0],[1.21,.07,.38],ink)}
      <mesh position-y={-.09}><boxGeometry args={[1.1,.13,.27]}/><meshBasicMaterial color="#ffe2ac"/></mesh>
      {Array.from({length:11},(_,i)=><group key={i}>
        {slab([(i-5)*.11,-.085,0],[.012,.18,.3],ink)}
      </group>)}
      {slab([0,-.108,.16],[1.19,.014,.02],brass)}
    </group>
    {slab([0,3.03,2],[4.3,.12,4.6],'#736954',brush)}
    {slab([0,-.06,0],[5,.12,10],'#504b43',brush)}
    {slab([0,.01,0],[2,.025,.34],steel,brush)}
    {slab([0,2.66,-.04],[4.2,.75,.1],'#764124',wood,.08)}
    {slab([0,2.29,.11],[2.05,.115,.29],steel,brush)}
    {sides.map((s,i)=><group key={s}>
      {slab([s*1.54,1.14,.07],[1.18,2.32,.16],'#804224',wood,.06)}
      {[1.02,1.67,2].map(x=><group key={x}>{slab([s*x,1.48,.17],[.024,2.96,.033],brass)}</group>)}
      {slab([s*.935,1.12,.095],[.122,2.26,.32],steel,brush)}
      {slab([s*2.1,1.5,2],[.15,3,4],'#71391f',wood,.09)}
      {slab([s*1.99,.76,2],[.08,.24,4],ink)}
      <mesh position={[s*1.88,.83,2]} rotation-x={PI/2}>
        <cylinderGeometry args={[.043,.043,3.7,24]}/><meshStandardMaterial color="#c2c6be" metalness={.6} roughness={.25}/>
      </mesh>
      {[.38,1.6,2.83].map(z=><group key={z}>{slab([s*1.96,.81,z],[.18,.05,.05],brass)}</group>)}
      <group ref={g=>{if(g)doors.current[i]=g}} position-x={s*.433}>
        {slab([0,1.13,-.085],[.864,2.26,.11],steel,brush)}
        {slab([-s*.41,1.13,-.023],[.032,2.26,.018],ink)}
        {Array.from({length:9},(_,j)=><group key={j}>
          {slab([(j-4)*.084,1.13,-.026],[.019,2.24,.027],'#727978',brush)}
        </group>)}
      </group>
      {slab([s*1.37,1.53,-2.55],[.16,3.12,4.75],'#495852',brush,.03)}
      {slab([s*1.25,.89,-2.55],[.13,.065,4.75],ink)}
      {slab([s*1.03,1.5,-4.61],[.96,3,.2],'#53605a',brush,.08)}
      {slab([s*.555,1.08,-4.47],[.09,2.16,.16],'#623c24',wood)}
    </group>)}
    <group position={[0,2.59,.09]}>
      {disc([0,0,0],.319,brass)}
      {disc([0,0,.027],.285,'white',dial)}
      {slab([0,-.147,.056],[.548,.194,.036],ink)}
      <group ref={needle} position={[0,-.038,.087]}>
        {slab([0,.078,0],[.022,.217,.018],'#a56325')}
      </group>
      {disc([0,-.038,.11],.033,brass)}
    </group>
    <group position={[1.32,1.33,.2]}>
      {slab([0,0,0],[.33,.89,.065],brass,brush)}
      {labels.map((label,i)=><group key={i} position-y={(1-i)*.244}>
        {disc([0,0,.047],.099,i===2?'#ffac3b':ink,undefined,i===2)}
        {disc([0,0,.077],.078,'white',label,i===2)}
      </group>)}
      {sides.flatMap(x=>sides.map(y=><group key={x+','+y}>{disc([x*.127,y*.404,.038],.013,steel)}</group>))}
    </group>
    {slab([0,2.96,-2.7],[3,.13,5.2],'#4b5555')}
    {slab([0,2.59,-4.6],[1.18,.96,.2],'#525c54')}
    {slab([0,2.13,-4.43],[1.21,.09,.19],'#533622',wood)}
    <mesh position={[0,2.37,-4.47]}><planeGeometry args={[.63,.34]}/><meshBasicMaterial map={room}/></mesh>
    <group position={[-.52,0,-4.6]} rotation-y={.58}>
      {slab([.514,1.04,0],[1.028,2.08,.068],'#825131',wood,.09)}
      {disc([.91,1,.061],.045,brass)}
    </group>
    <mesh position={[0,1,-5.55]}><planeGeometry args={[3,3]}/><meshBasicMaterial color="#ffce87"/></mesh>
    <pointLight position={[.54,1.67,-4.12]} intensity={5} color="#ffaf50" distance={4}/>
    <pointLight position={[-.8,2.3,-1.9]} intensity={2.3} color="#8ec7da" distance={4}/>
  </>;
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
      if(!e.repeat&&['Space','Escape','Enter'].includes(e.code)){e.preventDefault();finish()}
    };
    window.addEventListener('keydown',key);
    const fallback=window.setTimeout(finish,8700);
    return ()=>{window.removeEventListener('keydown',key);window.clearTimeout(fallback);void motor?.close()};
  },[finish,reducedMotion]);
  if(reducedMotion)return null;
  return <div className="prologue-root" data-testid="prologue-sequence" onClick={finish}>
    <Canvas dpr={[1, 1.5]} camera={{position:[0,1.52,3.25],fov:54}}>
      <Cabin finish={finish}/>
    </Canvas>
    <button className="prologue-skip-btn" data-testid="prologue-skip-btn" onClick={finish}>
      {lang==='zh'?'空格或点击跳过':'SPACE / CLICK TO SKIP'}
    </button>
  </div>;
};

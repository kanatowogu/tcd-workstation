import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Language } from '../types';
import { soundEngine } from '../utils/soundEngine';
import { GlassEngulfment3D } from './GlassEngulfment3D';
import './startupDiorama.css';

export interface StartupDiorama3DProps {
  lang: Language;
  reducedMotion: boolean;
  interactivePreview?: boolean;
  onToggleLang: () => void;
  onToggleReducedMotion: () => void;
  onComplete: () => void;
}

type XYZ = [number, number, number];
import { useFBO } from '@react-three/drei';

const limbs: XYZ[][] = [
  [[4.6,-1,-.9],[3.1,-.48,-.54],[2.58,.65,-.45],[1.8,1.26,-.49],[.89,1.04,-.3],[.53,.53,-.21],[.73,.23,-.19],[1,.36,-.22]],
  [[1.4,2.7,-.65],[1.77,1.68,-.61],[2.7,1.08,-.87],[3,.18,-.72],[2.45,-.52,-.34],[1.64,-.73,-.21],[1.32,-.45,-.16],[1.56,-.24,-.19]],
  [[3.9,-2.6,-.68],[2.62,-1.26,-.48],[1.44,-1.14,-.36],[.37,-1.55,-.35],[-.55,-1.34,-.22],[-.79,-.93,-.16],[-.59,-.73,-.14]],
  [[-.92,2.7,-.53],[-.4,1.67,-.41],[.52,1.46,-.35],[1.43,1.82,-.31],[2.16,1.68,-.25],[2.46,1.32,-.2],[2.3,1.18,-.13]],
  [[-4.5,-1,-.53],[-3.16,-1.58,-.48],[-2,-1.89,-.36],[-1,-1.72,-.23],[-.13,-1.97,-.17],[.7,-1.88,-.12]],
  [[.62,-2.8,-.56],[.91,-1.83,-.45],[.48,-.86,-.59],[.81,-.35,-.45],[1.63,-.15,-.26],[2,.21,-.22],[1.9,.49,-.18],[1.69,.46,-.12]],
];
const rings = 144, sides = 32;
const {sin,cos,PI} = Math;

function sculpt(path: XYZ[], id: number) {
  const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)));
  const geo = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array((rings+1)*sides*3),3);
  const colors = new THREE.BufferAttribute(new Float32Array(pos.array.length),3);
  const indices: number[] = [];
  const pad = new THREE.InstancedMesh(new THREE.TorusGeometry(1,.32,7,14),
    new THREE.MeshStandardMaterial({color:'#88463c', roughness:.34}), 23);
  const joint = new THREE.Object3D();
  const point = new THREE.Vector3(), tangent = new THREE.Vector3();
  const color = new THREE.Color();
  for(let i=0;i<=rings;i++) for(let j=0;j<sides;j++){
    const a=i*sides+j,b=i*sides+(j+1)%sides;
    if(i<rings) indices.push(a,b,a+sides,b,b+sides,a+sides);
    const vein = sin(i*.27 + sin(j*PI/8)*2 + id);
    color.set('#341c20').lerp(new THREE.Color('#984039'),
      .43+.22*vein+.15*sin(j*PI/4+i*.06)+.13*sin(i*1.8+j*.3));
    colors.setXYZ(a,color.r,color.g,color.b);
  }
  geo.setIndex(indices);
  geo.setAttribute('position',pos);
  geo.setAttribute('color',colors);
  function update(time:number, rush:number) {
    curve.points.forEach((v,i)=>{
      const [x,y,z]=path[i], phase=time*.62+id*3-i*.78;
      const weight=i/(path.length-1);
      v.set(x+weight*(.16*sin(phase)-rush*x*.32),
        y+weight*(.12*cos(phase*1.32)-rush*y*.43),z+.055*sin(phase));
    });
    for(let i=0;i<=rings;i++){
      const u=i/rings, wave=u*14-time*1.15+id;
      curve.getPoint(u,point);
      curve.getTangent(u,tangent);
      const len=Math.hypot(tangent.x,tangent.y)||1;
      const nx=-tangent.y/len, ny=tangent.x/len;
      const radius=[.49,.38,.44,.32,.41,.32][id]*Math.pow(1-u,.68)*
        (1+.105*sin(wave)+.05*cos(23*u+id))+.002;
      const depth=Math.min(point.z,-radius*.8-.035);
      for(let j=0;j<sides;j++){
        const angle=j*2*PI/sides;
        const rib=sin(i*1.63+.9*cos(angle*3)+.6*sin(wave));
        const r=radius*(1+.038*rib+.025*sin(angle*7+u*20)+.017*cos(i*3+j*PI/4));
        const offset=r*cos(angle);
        pos.setXYZ(i*sides+j,point.x+nx*offset,point.y+ny*offset,
          depth+r*.85*sin(angle));
      }
      if(i%6===0 && i>0 && i<rings){
        const twist=.74*sin(wave*.45)+.38;
        joint.position.set(point.x+nx*radius*sin(twist),point.y+ny*radius*sin(twist),
          depth+.85*radius*cos(twist));
        joint.rotation.set(0,0,Math.atan2(ny,nx));
        joint.rotateY(twist);
        joint.scale.set(.21,.155,.13).multiplyScalar(Math.min(.31,radius));
        joint.updateMatrix();
        pad.setMatrixAt(i/6-1,joint.matrix);
      }
    }
    pad.instanceMatrix.needsUpdate=true;
    pos.needsUpdate=true;
    geo.computeVertexNormals();
  }
  update(0,0);
  return {geo,pad,update};
}

// Sample the scene behind the pane. Flutes bend the image, condensation scatters it.
const frost = `
uniform sampler2D plate;
uniform float closeLid;
varying vec2 p;
void main(){
  float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  float flute=sin(p.x*540.);
  float film=.44+.32*sin(p.x*32.+sin(p.y*9.))+.2*cos(p.y*18.);
  vec2 uv=p+vec2(flute*.0018,.0)+(grain-.5)*film*.007;
  vec3 c=texture2D(plate,uv).rgb;
  c+=vec3(.06,.12,.14)*(.015+pow(max(flute,0.),8.)*.09+grain*.07)*film;
  // The pane becomes a lid, preserving the original refraction and scenery.
  vec2 q = p-.5;
  float seam = q.y+.055*q.x+.018*sin(q.x*10.);
  float aperture = mix(.87,-.05,smoothstep(.08,1.,closeLid));
  float d = aperture - abs(seam) - .93*q.x*q.x + film*.017 + (grain-.5)*.009;
  float fold = (1.-smoothstep(.0,.028,abs(d)))*(.6+.4*sin(82.*p.x+film));
  vec3 rim = vec3(.19,.052,.025)*fold + vec3(.28,.31,.32)*step(.89,grain)*fold;
  c = mix(vec3(.002,.001,.001),c,smoothstep(-.006,.001,d))+rim;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// Polar pigment filaments, a dark limbus, and two reflections of the office strip.
const iris = `varying vec2 v;
void main(){
  vec2 q = (v-.5)*2.;
  float r = length(q);
  float a = atan(q.y,q.x);
  float ray = .5+.27*sin(a*37.+sin(13.*a)+r*4.)+.18*sin(a*77.-r*7.);
  vec3 c = mix(vec3(.095,.023,.009),vec3(.85,.46,.085),ray);
  c *= (.6+.44*smoothstep(.52,.56,r))*(1.-smoothstep(.7,.98,r));
  c = mix(vec3(.003,.002,.001),c,smoothstep(.39,.425,length(q*vec2(1.33,.82))));
  c += vec3(.88,.9,.72)*(1.-smoothstep(.85,1.,length((q-vec2(-.21,.34))*vec2(5.,14.))));
  c += vec3(.55,.65,.6)*(1.-smoothstep(.03,.065,length(q-vec2(.09,.32))));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function WindowScene({reduced,busy}:{reduced:boolean;busy:boolean}){
  const bodies=useMemo(()=>limbs.map(sculpt),[]);
  const plate=useFBO({samples:0});
  const paneUniforms=useMemo(()=>({plate:{value:plate.texture},closeLid:{value:0}}),[plate.texture]);
  const pupil=useRef<THREE.Mesh>(null!);
  const pane=useRef<THREE.Mesh>(null!);
  const room=useRef<THREE.Group>(null!);
  const eye=useRef<THREE.Group>(null!);
  const time=useRef(0), surge=useRef(0);
  useEffect(()=>()=>bodies.forEach(({geo,pad})=>{
    geo.dispose(); pad.dispose(); pad.geometry.dispose();
    (pad.material as THREE.Material).dispose();
  }),[bodies]);
  useFrame(({gl,scene,camera,viewport,pointer},dt)=>{
    if(!reduced) time.current+=Math.min(.06,dt);
    const t=time.current;
    room.current.scale.x=viewport.aspect/1.78;
    if(!reduced){
      if(busy) surge.current=Math.min(1,surge.current+dt*1.59);
      const lunge=THREE.MathUtils.smoothstep(surge.current,0,1);
      paneUniforms.closeLid.value=lunge;
      room.current.position.set(-.56*lunge*room.current.scale.x,-.16*lunge,.78*lunge);
      pupil.current.position.x=THREE.MathUtils.damp(pupil.current.position.x,
        THREE.MathUtils.clamp((pointer.x-.34)*.29,-.29,.29)*(1-lunge),6,dt);
      pupil.current.position.y=THREE.MathUtils.damp(pupil.current.position.y,
        THREE.MathUtils.clamp((pointer.y-.21)*.19,-.18,.18)*(1-lunge),6,dt);
      bodies.forEach(b=>b.update(t,surge.current**2));
      eye.current.scale.y=.115*(1-.91*Math.pow(Math.max(0,sin(t*.61-1)),90));
    }
    pane.current.visible=false;
    gl.setRenderTarget(plate);
    gl.render(scene,camera);
    gl.setRenderTarget(null);
    pane.current.visible=true;
    room.current.visible=false;
    gl.render(scene,camera);
    room.current.visible=true;
  },1);
  return <>
    <color attach="background" args={['#020507']}/>
    <hemisphereLight intensity={.48} color="#bcdbe5" groundColor="#76443c"/>
    <group ref={room}>
      <pointLight position={[.5,1.96,.72]} color="#86dbff" intensity={11}/>
      <pointLight position={[3,-1.5,.32]} color="#98e2ff" intensity={5}/>
      <pointLight position={[1.8,.32,-1.25]} color="#ff803f" intensity={10}/>
      <mesh position={[0,0,-2]}><boxGeometry args={[13,8,.2]}/><meshStandardMaterial color="#533628"/></mesh>
      <mesh position={[1.6,.52,-1]} scale={[1.22,1.25,.56]}>
        <sphereGeometry args={[1,48,32]}/><meshStandardMaterial color="#261519" roughness={.36}/>
      </mesh>
      <group position={[1.47,.51,-.405]}>
        <mesh scale={[.33,.19,.11]}><sphereGeometry/><meshStandardMaterial color="#401b19" roughness={.3}/></mesh>
        <group ref={eye} scale={[.225,.115,.105]} position-z={.047}>
          <mesh><sphereGeometry/><meshStandardMaterial color="#b89060" roughness={.19}/></mesh>
          <mesh ref={pupil} scale={[.435,.85,1]} position-z={1.015}>
            <circleGeometry args={[1,24]}/>
            <shaderMaterial vertexShader="varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}" fragmentShader={iris}/>
          </mesh>
        </group>
      </group>
      {bodies.map(({geo,pad},i)=><group key={i}>
        <mesh geometry={geo} frustumCulled={false}><meshStandardMaterial vertexColors roughness={.29}/></mesh>
        <primitive object={pad} frustumCulled={false}/>
      </group>)}
      {[-1,1].flatMap(sign=>[false,true].map(vertical=>
        <group key={sign+String(vertical)} position={vertical?[sign*3.62,0,.11]:[0,sign*2.02,.11]} rotation-z={vertical?PI/2:0}>
          <mesh><boxGeometry args={[vertical?4:8,.4,.23]}/><meshStandardMaterial color="#384348" metalness={.54}/></mesh>
          {[-1,1].map(s=><mesh key={s} position={[0,s*.172,.12]}>
            <boxGeometry args={[vertical?4:8,.035,.05]}/><meshStandardMaterial color="#677373" metalness={.55}/>
          </mesh>)}
          {Array.from({length:vertical?5:11},(_,i)=><mesh key={i} position={[(i-(vertical?2:5))*.68,0,.25]} rotation-x={PI/2}>
            <cylinderGeometry args={[.057,.07,.055,6]}/><meshStandardMaterial color="#77817d" metalness={.62}/>
          </mesh>)}
        </group>))}
    </group>
    <mesh ref={pane} frustumCulled={false} renderOrder={10}>
      <planeGeometry args={[2,2]}/>
      <shaderMaterial depthTest={false} depthWrite={false} uniforms={paneUniforms}
        vertexShader="varying vec2 p; void main(){p=uv; gl_Position=vec4(position.xy,0.,1.);}" fragmentShader={frost}/>
    </mesh>
  </>;
}

export const StartupDiorama3D: React.FC<StartupDiorama3DProps> = ({
  lang,reducedMotion,interactivePreview=false,onToggleLang,onToggleReducedMotion,onComplete,
})=>{
  const zh=lang==='zh';
  const [busy,setBusy]=useState(false);
  const enter=React.useCallback(()=>{
    if(busy)return;
    soundEngine.playKeyClick();
    soundEngine.playGlassEngulfment(reducedMotion);
    setBusy(true);
  },[busy,reducedMotion]);
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.repeat||e.defaultPrevented||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||
        e.target instanceof HTMLButtonElement||!['Enter',' '].includes(e.key))return;
      e.preventDefault();
      enter();
    };
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[enter]);
  return <div className="startup-diorama-root" lang={lang} data-testid="startup-diorama"
    data-phase={busy?'awakening':'warning'} data-interactive={interactivePreview}>
    <Canvas dpr={[1, 1.5]} camera={{position:[0,0,6],fov:42}} frameloop={reducedMotion?'demand':'always'}>
      <WindowScene reduced={reducedMotion} busy={busy}/>
    </Canvas>
    <main data-testid={interactivePreview?'startup-preview-bar':undefined}>
      {!interactivePreview&&<h1>{zh?'更正部':<>THE<br/>CORRECTION<br/>DEPARTMENT</>}</h1>}
      <button disabled={busy} data-testid="startup-enter-btn" onClick={enter}>{zh?'打卡上岗':'ENTER'}</button>
      <footer>
        <button disabled={busy} data-testid="startup-lang-toggle" onClick={onToggleLang}>
          <b aria-current={zh}>ZH</b> / <b aria-current={!zh}>EN</b>
        </button>
        <button disabled={busy} data-testid="startup-reduced-motion-toggle" aria-pressed={reducedMotion} onClick={onToggleReducedMotion}>
          {zh?'减弱动态':'REDUCED MOTION'} {reducedMotion?'●':'○'}
        </button>
      </footer>
    </main>
    <GlassEngulfment3D active={busy} reducedMotion={reducedMotion} onComplete={onComplete}/>
  </div>;
};

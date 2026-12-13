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
const iron = '#242d29', brass = '#b38a50';

function Block({ at, size, color = iron, map }: {
  at: XYZ; size: XYZ; color?: string; map?: THREE.Texture;
}) {
  return <mesh position={at}>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} map={map} roughness={0.72} />
  </mesh>;
}

function paint(draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d')!;
  draw(c);
  const pixels = c.getImageData(0, 0, 512, 512);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const grain = (Math.random() - 0.5) * 32;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += grain;
  }
  c.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function surfaces() {
  const concrete = paint(c => {
    c.fillStyle = '#73796b';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4500; i++) {
      c.fillStyle = 'rgba(12,19,15,0.09)';
      c.fillRect(Math.random()*512, Math.random()*512, Math.random()*7, Math.random()**8*88+1);
    }
    c.fillStyle = '#343f3b';
    c.fillRect(0, 322, 512, 190);
    c.fillStyle = '#998359';
    c.fillRect(0, 309, 512, 5);
    c.strokeStyle = '#232d29';
    c.lineWidth = 4;
    c.strokeRect(0, 0, 512, 512);
  });
  const dial = paint(c => {
    c.fillStyle = '#ecdcb5';
    c.fillRect(0,0,512,512);
    c.translate(256,256);
    c.fillStyle = '#27231e';
    c.textAlign = 'center';
    c.font = 'bold 52px monospace';
    for (let i=0; i<60; i++) {
      c.fillRect(-3,-244,6,i%5 ? 12 : 28);
      if (!(i%5)) {
        c.save();
        c.translate(0,-175);
        c.rotate(-i*Math.PI/30);
        c.fillText(String(i/5 || 12),0,17);
        c.restore();
      }
      c.rotate(Math.PI/30);
    }
  });
  const card = paint(c => {
    c.fillStyle = '#ffedbf';
    c.fillRect(0,0,512,512);
    c.fillStyle = '#88391e';
    c.font = 'bold 78px monospace';
    c.fillText('302',36,88);
    for(let i=0;i<36;i++) c.fillRect(246+i*6,32,i%3+2,56);
    for(let y=112;y<500;y+=45) c.fillRect(32,y,448,3);
    for(let x=32;x<500;x+=112) c.fillRect(x,112,3,360);
  });
  const number = paint(c => {
    c.fillStyle = '#20241e';
    c.fillRect(0,0,512,512);
    c.fillStyle = '#f5ddac';
    c.scale(1,2);
    c.font = '900 218px monospace';
    c.fillText('302',58,205);
  });
  const glass = paint(c => {
    const light = c.createRadialGradient(190,150,20,240,200,385);
    light.addColorStop(0,'#fff3be');
    light.addColorStop(0.55,'#e79644');
    light.addColorStop(1,'#593422');
    c.fillStyle = light;
    c.fillRect(0,0,512,512);
    c.filter = 'blur(15px)';
    c.fillStyle = '#361b0db0';
    c.fillRect(355,0,38,512);
    c.fillRect(0,355,512,160);
    c.filter = 'none';
    for(let x=0;x<512;x+=16) {
      c.fillStyle = '#441d0755';
      c.fillRect(x,0,5,512);
      c.fillStyle = '#fffbd343';
      c.fillRect(x+6,0,3,512);
    }
  });
  const shadow = paint(c => {
    c.filter = 'blur(34px)';
    c.fillStyle = '#190f09';
    c.beginPath();
    c.ellipse(256,206,72,98,0,0,Math.PI*2);
    c.fill();
    c.fillRect(100,292,312,270);
  });
  const spill = paint(c => {
    const g = c.createRadialGradient(300,256,0,300,256,248);
    g.addColorStop(0,'#ffc369ab');
    g.addColorStop(1,'#ff982000');
    c.fillStyle = g;
    c.transform(1,-0.26,0,1,0,80);
    for(let y=0;y<600;y+=39) c.fillRect(0,y,512,26);
  });
  return { concrete, dial, card, number, glass, shadow, spill };
}

function Alcove({ start, reduced, preview }: { start: number | null; reduced: boolean; preview: boolean }) {
  const maps = useMemo(surfaces, []);
  useEffect(() => () => Object.values(maps).forEach(t => t.dispose()), [maps]);
  const hand = useRef<THREE.Group>(null!);
  const paper = useRef<THREE.Mesh>(null!);
  const figure = useRef<THREE.Mesh>(null!);
  const dust = useRef<THREE.Points>(null!);
  const particles = useMemo(() => Float32Array.from({length: 360}, (_, i) =>
    Math.random()*[5,5,3][i%3] - [1,2.5,0][i%3]), []);

  useFrame(({ camera, clock, size, pointer }) => {
    const t = reduced ? 0 : clock.elapsedTime;
    const elapsed = start === null || reduced ? 0 : performance.now()-start;
    const push = THREE.MathUtils.smootherstep(elapsed,0,1250);
    const aspect = size.width/size.height;
    const narrow = aspect <= 1.1;
    const x = narrow ? 1.58 : Math.min(0.21, 1.8 - Math.min(aspect,2)*1.02);
    const sway = preview && !reduced ? 0.19*(1-push) : 0;
    camera.position.set(THREE.MathUtils.lerp(x,1.3,push)+pointer.x*sway,
      (narrow ? -0.95 : 0)*(1-push)+pointer.y*sway, 6-3.2*push);
    camera.lookAt(camera.position.x+0.12, camera.position.y, 0);
    hand.current.rotation.z = -Math.floor(t+36)*Math.PI/30;
    paper.current.scale.y = 1-THREE.MathUtils.smoothstep(elapsed,220,460);
    paper.current.visible = elapsed < 460;
    paper.current.position.y = -0.77+0.255*paper.current.scale.y;
    figure.current.position.x = 2.94+Math.sin(t*0.43)*0.24;
    dust.current.position.y = Math.sin(t*0.23)*0.26;
    dust.current.rotation.z = Math.sin(t*0.19)*0.09;
  });

  return <>
    <hemisphereLight intensity={0.68} color="#c0d5dd" groundColor="#565044" />
    <directionalLight position={[-4,5,3]} intensity={1.05} color="#bfd6df" />
    <pointLight position={[2.32,0.76,1.05]} intensity={5} color="#ffb655" />
    {[-2,-1,0,1,2].map(i => <Block key={i} at={[i*4,0,-0.15]} size={[4,6,0.28]} color="white" map={maps.concrete} />)}
    <mesh position={[0.25,0.24,0]}>
      <planeGeometry args={[5,3]} />
      <meshBasicMaterial map={maps.spill} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
    {[0.12,0.27,1.32].map(x => <group key={x} position={[x,0,0.08]}>
      <mesh><cylinderGeometry args={[0.052,0.052,6,10]} /><meshStandardMaterial color="#47504b" /></mesh>
      {[-1.55,1.62].map(y => <Block key={y} at={[0,y,0]} size={[0.15,0.1,0.15]} />)}
    </group>)}
    <group position={[3.03,0,0]}>
      <Block at={[0,-0.35,0.08]} size={[2.38,5.5,0.21]} />
      <Block at={[0,-0.4,0.2]} size={[2.14,5.32,0.1]} color="#404c45" />
      <Block at={[0,0.39,0.28]} size={[1.74,1.96,0.13]} />
      <mesh position={[0,0.39,0.35]}>
        <planeGeometry args={[1.55,1.76]} />
        <meshBasicMaterial map={maps.glass} />
      </mesh>
      <Block at={[0,1.74,0.31]} size={[1.06,0.51,0.12]} color={brass} />
      <Block at={[0,1.74,0.38]} size={[1,0.45,0.03]} color="white" map={maps.number} />
      <Block at={[-0.83,-1,0.34]} size={[0.19,0.54,0.17]} />
      <Block at={[-0.61,-0.94,0.48]} size={[0.56,0.08,0.12]} color={brass} />
      {Array.from({length:7},(_,i) => <Block key={i} at={[0,-1.52-i*0.09,0.29]} size={[1.28,0.055,0.08]} />)}
    </group>
    <mesh ref={figure} position={[3,0.39,0.36]}>
      <planeGeometry args={[1,1.75]} />
      <meshBasicMaterial map={maps.shadow} transparent opacity={0.18} />
    </mesh>
    <group position={[1.16,0,0]}>
      <Block at={[-0.05,-0.05,0.04]} size={[1.21,2.26,0.08]} color="#111613" />
      <Block at={[0,0,0.25]} size={[1.12,2.12,0.4]} />
      <Block at={[0,0,0.46]} size={[1.04,2.04,0.05]} color="#485043" />
      {[-0.46,0.46].flatMap(x => [-0.95,0.95].map(y =>
        <Block key={x+','+y} at={[x,y,0.495]} size={[0.05,0.05,0.025]} color={brass} />))}
      <group position={[0,0.42,0.5]}>
        <mesh rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[0.47,0.49,0.12,32]} /><meshStandardMaterial color={brass} /></mesh>
        <mesh position={[0,0,0.065]}><circleGeometry args={[0.41,48]} /><meshStandardMaterial map={maps.dial} /></mesh>
        <group rotation-z={0.92}><Block at={[0,0.1,0.08]} size={[0.04,0.23,0.012]} /></group>
        <group rotation-z={-1.04}><Block at={[0,0.15,0.09]} size={[0.025,0.32,0.012]} /></group>
        <group ref={hand}><Block at={[0,0.14,0.1]} size={[0.012,0.43,0.01]} color="#ad3617" /></group>
        <mesh position={[0,0,0.12]}><circleGeometry args={[0.034,12]} /><meshBasicMaterial color={iron} /></mesh>
      </group>
      <Block at={[0,-0.16,0.51]} size={[0.8,0.13,0.08]} />
      <mesh position={[0,-0.16,0.56]}><sphereGeometry args={[0.057,12,8]} /><meshBasicMaterial color="#ffe38a" /></mesh>
      <pointLight position={[0,-0.16,0.7]} intensity={0.19} color="#ff890c" distance={0.65} />
      <Block at={[0,-0.83,0.6]} size={[0.93,0.2,0.3]} color={brass} />
      <Block at={[0,-0.74,0.63]} size={[0.77,0.045,0.18]} color="#090c0b" />
      <mesh ref={paper} position={[0,-0.515,0.63]} rotation-x={0.13}>
        <planeGeometry args={[0.57,0.51]} /><meshStandardMaterial map={maps.card} />
      </mesh>
    </group>
    <points ref={dust}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[particles,3]} /></bufferGeometry>
      <pointsMaterial color="#ffdfa1" size={0.013} transparent opacity={0.39} depthWrite={false} />
    </points>
  </>;
}

export const StartupDiorama3D: React.FC<StartupDiorama3DProps> = ({
  lang, reducedMotion, interactivePreview = false, onToggleLang, onToggleReducedMotion, onComplete,
}) => {
  const zh = lang === 'zh';
  const [preview, setPreview] = useState(interactivePreview);
  const [exit, setExit] = useState(false);
  const [start, setStart] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const busy = start !== null;
  useEffect(() => setPreview(interactivePreview), [interactivePreview]);

  const enter = React.useCallback(() => {
    if (busy || exit) return;
    soundEngine.playKeyClick();
    setStart(performance.now());
  }, [busy, exit]);

  useEffect(() => {
    if (start === null) return;
    const elapsed = performance.now()-start;
    const stamp = window.setTimeout(() => soundEngine.playStamp(), (reducedMotion ? 0 : 460)-elapsed);
    const seal = window.setTimeout(() => setClosing(true), (reducedMotion ? 60 : 760)-elapsed);
    return () => { window.clearTimeout(stamp); window.clearTimeout(seal); };
  }, [start, reducedMotion]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.isComposing ||
        (e.key !== 'Enter' && e.key !== ' ') || e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      enter();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [enter]);

  if (exit) return <div className="startup-diorama-root" data-testid="startup-exit-screen">
    <main><p>{zh ? '已离开工位' : 'SESSION TERMINATED'}</p>
      <button data-testid="startup-return-btn" onClick={() => setExit(false)}>{zh ? '返回' : 'RETURN'}</button>
    </main>
  </div>;

  return <div className="startup-diorama-root" lang={zh ? 'zh' : 'en'} data-testid="startup-diorama"
    data-phase={busy ? 'awakening' : 'warning'} data-interactive={preview}>
    <div className="alcove-view" aria-hidden>
      <Canvas dpr={[1, 1.5]} camera={{ position: [0,0,6], fov: 42 }} gl={{ antialias: false }}
        frameloop={reducedMotion ? 'demand' : 'always'}>
        <Alcove start={start} reduced={reducedMotion} preview={preview} />
      </Canvas>
    </div>
    <main role="dialog" aria-modal="true" aria-label={zh ? '更正部' : 'The Correction Department'}
      data-testid={preview ? 'startup-preview-bar' : undefined}>
      {!preview && <>
        <div className="alcove-id">{zh ? '地下二层　/　夜班' : 'B2   /   NIGHT SHIFT'}　 2583.11.13</div>
        <h1>{zh ? '更正部' : <>THE<br/>CORRECTION<br/>DEPARTMENT</>}</h1>
        <p>{zh ? '含频闪画面、身体恐怖与昆虫意象。光敏感者请谨慎游玩。' :
          'Contains flashing lights, body horror and insect imagery. Caution if photosensitive.'}</p>
      </>}
      <nav>
        <button disabled={busy} data-testid="startup-enter-btn" onClick={enter}>{zh ? '打卡上岗' : 'CLOCK IN'}　↵</button>
        {preview ? <button disabled={busy} onClick={() => setPreview(false)}>{zh ? '返回标题' : 'TITLE'}</button> :
          <button disabled={busy} data-testid="startup-exit-btn" onClick={() => setExit(true)}>{zh ? '离开' : 'EXIT'}</button>}
      </nav>
      <footer>
        <button disabled={busy} data-testid="startup-lang-toggle" onClick={onToggleLang}>
          <b aria-current={zh}>ZH</b> / <b aria-current={!zh}>EN</b>
        </button>
        <button disabled={busy} data-testid="startup-reduced-motion-toggle" aria-pressed={reducedMotion} onClick={onToggleReducedMotion}>
          {reducedMotion ? '☒ ' : '☐ '}{zh ? '减弱动态效果' : 'REDUCED MOTION'}
        </button>
      </footer>
    </main>
    <GlassEngulfment3D active={closing} reducedMotion={reducedMotion} onComplete={onComplete} />
  </div>;
};

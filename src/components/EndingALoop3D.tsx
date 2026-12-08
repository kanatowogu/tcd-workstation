import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Language } from '../types';
import {
  createArthurNoteTexture,
  createBiscuitPackTexture,
  createDeskMatTexture,
  createMoldedFinishTexture,
  createWalnutDeskTexture,
} from '../utils/canvasTextures';
import { soundEngine } from '../utils/soundEngine';
import { CoffeeCoasterMesh, CoffeeMugMesh, VintageDeskLampMesh } from './InteractableProp';

export interface EndingALoop3DProps {
  lang: Language;
  shiftNotice: string;
  closingStatement: string;
  onComplete: () => void;
}

const LAMP_CLICK = 850;
const CLOCK_CLACK = 1800;
const CLOCK_STAGGER = 48;
const FLIP_DURATION = 280;
const SHIFT_CAPTION = 3400;
const CONTINUE_AVAILABLE = 5000;
const CLOSING_CAPTION = 5600;
const CAPTION_OUT = 10500;
const AUTO_END = 28000;
const DESK_SURFACE = 0.76;
const MAT_TOP = 0.766;
const CAMERA = { fov: 38, position: [0.04, 1.24, 1.48] as [number, number, number] };
const CARD_WIDTH = 0.064;
const HALF_CARD_HEIGHT = 0.043;
const HINGE_GAP = 0.0014;
const DISPLAY_Z = 0.089;
const DIGIT_X = [-0.116, -0.046, 0.046, 0.116];
const noop = () => {};

function useOwnedTexture(factory: () => THREE.CanvasTexture) {
  const texture = useMemo(factory, [factory]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function makeCardFace(digit: string, lowerHalf: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = 48;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = lowerHalf ? '#22231f' : '#2b2c26';
  ctx.fillRect(0, 0, 48, 32);
  ctx.fillStyle = '#e8e0c8';
  ctx.font = 'bold 57px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // Both canvases use the same glyph position in a virtual 48 × 64 card.
  ctx.fillText(digit, 24, lowerHalf ? 21 : 53);
  ctx.fillStyle = lowerHalf ? '#171914' : '#3a3b33';
  ctx.fillRect(0, lowerHalf ? 31 : 0, 48, 1);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

function CardFace({ map, y, z, reverse = false }: {
  map: THREE.CanvasTexture;
  y: number;
  z: number;
  reverse?: boolean;
}) {
  return (
    <mesh position={[0, y, z]} rotation={[reverse ? Math.PI : 0, 0, 0]}>
      <planeGeometry args={[CARD_WIDTH, HALF_CARD_HEIGHT]} />
      <meshStandardMaterial map={map} roughness={0.86} />
    </mesh>
  );
}

function SplitFlapDigit({ before, after, index, elapsed }: {
  before: string;
  after: string;
  index: number;
  elapsed: () => number;
}) {
  const flap = useRef<THREE.Group>(null);
  const lower = useRef<THREE.Group>(null);
  const landed = useRef(false);
  const oldTop = useOwnedTexture(useCallback(() => makeCardFace(before, false), [before]));
  const oldBottom = useOwnedTexture(useCallback(() => makeCardFace(before, true), [before]));
  const newTop = useOwnedTexture(useCallback(() => makeCardFace(after, false), [after]));
  const newBottom = useOwnedTexture(useCallback(() => makeCardFace(after, true), [after]));
  const center = HINGE_GAP + HALF_CARD_HEIGHT / 2;

  useFrame(() => {
    if (landed.current || !flap.current || !lower.current) return;
    const time = elapsed() - CLOCK_CLACK - index * CLOCK_STAGGER;
    if (time < 0) return;
    const progress = Math.min(time / FLIP_DURATION, 1);
    flap.current.rotation.x = Math.PI * Math.pow(progress, 1.65);
    if (progress === 1) {
      lower.current.visible = false;
      landed.current = true;
    }
  });

  return (
    <group position={[DIGIT_X[index], 0, DISPLAY_Z]}>
      <CardFace map={newTop} y={center} z={0} />
      <group ref={lower}>
        <CardFace map={oldBottom} y={-center} z={0} />
      </group>
      <group ref={flap} position={[0, 0, 0.0015]}>
        <mesh position={[0, center, 0]}>
          <boxGeometry args={[CARD_WIDTH, HALF_CARD_HEIGHT, 0.0012]} />
          <meshStandardMaterial color="#1a1b16" roughness={0.86} />
        </mesh>
        <CardFace map={oldTop} y={center} z={0.0007} />
        <CardFace map={newBottom} y={center} z={-0.0007} reverse />
      </group>
      <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0, 0.0016]}>
        <cylinderGeometry args={[0.00135, 0.00135, CARD_WIDTH + 0.003, 6]} />
        <meshStandardMaterial color="#4b493b" metalness={0.4} roughness={0.62} />
      </mesh>
    </group>
  );
}

const clockProfile = new THREE.Shape();
clockProfile.moveTo(-0.18, -0.066);
clockProfile.lineTo(0.18, -0.066);
clockProfile.lineTo(0.18, 0.058);
clockProfile.lineTo(0.165, 0.074);
clockProfile.lineTo(-0.165, 0.074);
clockProfile.lineTo(-0.18, 0.058);
clockProfile.closePath();

const casingExtrusion = {
  depth: 0.156,
  bevelEnabled: true,
  bevelSegments: 1,
  bevelSize: 0.006,
  bevelThickness: 0.006,
};

function FlipClock({ elapsed }: { elapsed: () => number }) {
  const finish = useOwnedTexture(createMoldedFinishTexture);
  return (
    <group position={[0.024, MAT_TOP, 0.185]} rotation={[0, -0.06, 0]}>
      {[-0.128, 0.128].map((x) => (
        <mesh key={x} position={[x, 0.023, 0]}>
          <boxGeometry args={[0.061, 0.046, 0.142]} />
          <meshStandardMaterial color="#1a1c17" roughness={0.92} />
        </mesh>
      ))}
      <group position={[0, 0.106, 0]} rotation={[-0.15, 0, 0]}>
        <mesh position={[0, 0, -0.083]} castShadow>
          <extrudeGeometry args={[clockProfile, casingExtrusion]} />
          <meshStandardMaterial color="#444938" map={finish} roughness={0.55} flatShading />
        </mesh>
        <mesh position={[0, 0, 0.079]}>
          <boxGeometry args={[0.331, 0.105, 0.009]} />
          <meshStandardMaterial color="#a88c54" metalness={0.42} roughness={0.39} flatShading />
        </mesh>
        <mesh position={[0, 0, 0.084]}>
          <boxGeometry args={[0.317, 0.093, 0.003]} />
          <meshStandardMaterial color="#121410" roughness={0.83} />
        </mesh>
        {DIGIT_X.map((x, index) => (
          <SplitFlapDigit key={x} before={'0659'[index]} after={'2300'[index]} index={index} elapsed={elapsed} />
        ))}
        {[-0.017, 0.017].map((y) => (
          <mesh key={y} position={[0, y, DISPLAY_Z]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.0037, 0.0037, 0.0018, 6]} />
            <meshStandardMaterial color="#c4b794" roughness={0.73} />
          </mesh>
        ))}
        <mesh position={[0.187, 0.003, -0.037]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.019, 0.019, 0.012, 10]} />
          <meshStandardMaterial color="#31332a" roughness={0.64} flatShading />
        </mesh>
      </group>
    </group>
  );
}

function FinaleDesk({ lang, lampOn, elapsed }: { lang: Language; lampOn: boolean; elapsed: () => number }) {
  const walnut = useOwnedTexture(createWalnutDeskTexture);
  const mat = useOwnedTexture(createDeskMatTexture);
  const note = useOwnedTexture(useCallback(() => createArthurNoteTexture(lang), [lang]));
  const biscuits = useOwnedTexture(useCallback(() => createBiscuitPackTexture(lang), [lang]));
  const target = useMemo(() => new THREE.Object3D(), []);
  const cord = useRef<THREE.Group>(null);
  const clacked = useRef(false);

  useFrame(({ camera, size }) => {
    const time = elapsed();
    const settle = THREE.MathUtils.smoothstep(time, SHIFT_CAPTION, CAPTION_OUT);
    camera.position.set(0.04 - 0.014 * settle, 1.24 - 0.018 * settle, 1.48 - 0.045 * settle);
    camera.lookAt(-0.015, 0.985 - 0.012 * settle, 0.195);
    if (camera instanceof THREE.PerspectiveCamera) {
      const zoom = Math.min(1, size.width / (size.height * 0.85));
      if (zoom > 0 && zoom !== camera.zoom) {
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
      }
    }
    if (cord.current && time < LAMP_CLICK + 355) {
      const tug = THREE.MathUtils.smoothstep(time, LAMP_CLICK - 130, LAMP_CLICK)
        * (1 - THREE.MathUtils.smoothstep(time, LAMP_CLICK, LAMP_CLICK + 210));
      cord.current.scale.y = 1 + 0.16 * tug;
      cord.current.rotation.x = 0.09 * tug;
    } else if (cord.current) {
      cord.current.scale.y = 1;
      cord.current.rotation.x = 0;
    }
    if (!clacked.current && time >= CLOCK_CLACK) {
      clacked.current = true;
      soundEngine.playKeyClick();
    }
  });

  return (
    <>
      <color attach="background" args={['#080908']} />
      <hemisphereLight args={['#e2dbc6', '#5b4329', lampOn ? 0.83 : 0.011]} />
      <directionalLight color="#f7e3bc" position={[0.24, 1.15, 1.15]} intensity={lampOn ? 0.58 : 0} />
      <primitive object={target} position={[0.06, MAT_TOP, 0.34]} />
      <spotLight
        position={[-0.282, 1.175, 0.285]}
        target={target}
        color="#ffe0a8"
        intensity={lampOn ? 2.65 : 0}
        angle={0.92}
        distance={1.55}
        decay={2}
        penumbra={0.73}
        castShadow={lampOn}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.08}
        shadow-normalBias={0.004}
      />
      <mesh position={[0.14, 0.725, 0.05]} receiveShadow>
        <boxGeometry args={[1.96, 0.07, 1.2]} />
        <meshStandardMaterial map={walnut} roughness={0.62} metalness={0.08} flatShading />
      </mesh>
      <mesh position={[0.14, 0.733, 0.65]} receiveShadow>
        <boxGeometry args={[1.96, 0.034, 0.008]} />
        <meshStandardMaterial map={walnut} color="#bfa388" roughness={0.67} />
      </mesh>
      <mesh position={[0.08, 0.7615, 0.29]} receiveShadow>
        <boxGeometry args={[1.213, 0.003, 0.633]} />
        <meshStandardMaterial color="#161d17" roughness={0.91} />
      </mesh>
      <mesh position={[0.08, 0.763, 0.29]} receiveShadow>
        <boxGeometry args={[1.2, 0.006, 0.62]} />
        <meshStandardMaterial map={mat} roughness={0.82} />
      </mesh>
      <VintageDeskLampMesh
        position={[-0.42, DESK_SURFACE, 0.025]}
        rotation={[0, 0.1, 0]}
        isOn={lampOn}
        isOverheadDocs={false}
        lang={lang}
        interactionEnabled={false}
        onToggle={noop}
      />
      <group ref={cord} position={[-0.345, 1.203, 0.267]}>
        <mesh position={[0, -0.058, 0]}>
          <cylinderGeometry args={[0.0009, 0.0009, 0.116, 5]} />
          <meshStandardMaterial color="#807760" roughness={0.87} />
        </mesh>
        <mesh position={[0, -0.118, 0]}>
          <cylinderGeometry args={[0.0036, 0.003, 0.012, 6]} />
          <meshStandardMaterial color="#a38a59" metalness={0.32} roughness={0.53} />
        </mesh>
      </group>
      <FlipClock elapsed={elapsed} />
      {lampOn && (
        <CoffeeCoasterMesh lensBroken={false} position={[0.344, MAT_TOP, 0.314]} rotation={[0, -0.45, 0]} />
      )}
      <group position={[0.344, MAT_TOP + 0.0092, 0.314]} rotation={[0, -0.45, 0]}>
        <CoffeeMugMesh lensBroken={false} />
      </group>
      <group position={[0.226, MAT_TOP, 0.481]} rotation={[0, -0.15, 0]}>
        <mesh position={[0, 0.009, 0]}>
          <boxGeometry args={[0.147, 0.018, 0.089]} />
          <meshStandardMaterial color="#bca378" roughness={0.68} flatShading />
        </mesh>
        {[-0.079, 0.079].map((x) => (
          <mesh key={x} position={[x, 0.009, 0]}>
            <boxGeometry args={[0.016, 0.004, 0.089]} />
            <meshStandardMaterial color="#c5ae80" roughness={0.72} flatShading />
          </mesh>
        ))}
        <mesh position={[0, 0.0182, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[0.147, 0.089]} />
          <meshStandardMaterial map={biscuits} roughness={0.71} />
        </mesh>
      </group>
      <mesh position={[-0.213, MAT_TOP + 0.0006, 0.453]} rotation={[-Math.PI / 2, 0, 0.12]} receiveShadow>
        <planeGeometry args={[0.104, 0.104]} />
        <meshStandardMaterial map={note} roughness={0.86} />
      </mesh>
    </>
  );
}

export function EndingALoop3D({ lang, shiftNotice, closingStatement, onComplete }: EndingALoop3DProps) {
  const [canvasReady, setCanvasReady] = useState(false);
  const [lampOn, setLampOn] = useState(false);
  const [caption, setCaption] = useState<'shift' | 'closing' | null>(null);
  const [canContinue, setCanContinue] = useState(false);
  const start = useRef<number | null>(null);
  const completed = useRef(false);
  const completion = useRef(onComplete);
  useEffect(() => { completion.current = onComplete; }, [onComplete]);

  // Fallback in case WebGL context creation is delayed
  useEffect(() => {
    if (canvasReady) return;
    const fallback = window.setTimeout(() => setCanvasReady(true), 1200);
    return () => window.clearTimeout(fallback);
  }, [canvasReady]);

  const elapsed = useCallback(() => start.current === null ? 0 : performance.now() - start.current, []);
  const complete = useCallback(() => {
    if (completed.current) return;
    completed.current = true;
    setCaption(null);
    setCanContinue(false);
    completion.current();
  }, []);

  useEffect(() => {
    if (!canvasReady) return;
    completed.current = false;
    start.current = performance.now();
    const timers = [
      window.setTimeout(() => {
        soundEngine.playKeyClick();
        setLampOn(true);
      }, LAMP_CLICK),
      window.setTimeout(() => setCaption('shift'), SHIFT_CAPTION),
      window.setTimeout(() => setCanContinue(true), CONTINUE_AVAILABLE),
      window.setTimeout(() => { if (!completed.current) setCaption('closing'); }, CLOSING_CAPTION),
      window.setTimeout(() => setCaption(null), CAPTION_OUT),
      window.setTimeout(complete, AUTO_END),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [canvasReady, complete]);

  return (
    <div
      data-testid="ending-a-loop-3d"
      data-lamp-on={lampOn ? 'true' : 'false'}
      lang={lang}
      style={{ position: 'fixed', inset: 0, zIndex: 9200, background: '#080908', overflow: 'hidden' }}
    >
      <Canvas
        dpr={[1, 1.5]}
        shadows
        camera={CAMERA}
        onCreated={() => setCanvasReady(true)}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <FinaleDesk lang={lang} lampOn={lampOn} elapsed={elapsed} />
      </Canvas>
      <div
        aria-live="polite"
        style={{
          position: 'absolute',
          bottom: 'calc(env(safe-area-inset-bottom, 0px) + 3.25rem)',
          left: '6%',
          right: '6%',
          color: '#ece3ce',
          textAlign: 'center',
          textShadow: '0 1px 4px #080908, 0 0 12px #080908',
          whiteSpace: 'pre-line',
          font: '400 clamp(0.875rem, 1.35vw, 1rem)/1.55 var(--font-serif-doc, Georgia, serif)',
          pointerEvents: 'none',
        }}
      >
        {caption === 'shift' ? shiftNotice : caption === 'closing' ? closingStatement : null}
      </div>
      {canContinue && (
        <button
          type="button"
          onClick={complete}
          style={{
            position: 'absolute',
            right: 'max(1rem, env(safe-area-inset-right, 0px))',
            bottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.75rem)',
            padding: '0.45rem 0.7rem',
            color: '#d5c9b2',
            background: 'rgba(13, 14, 11, 0.76)',
            border: '1px solid #655e50',
            borderRadius: 0,
            font: '400 0.75rem/1.2 var(--font-mono, monospace)',
            cursor: 'pointer',
          }}
        >
          {lang === 'zh' ? '继续' : 'Continue'}
        </button>
      )}
    </div>
  );
}

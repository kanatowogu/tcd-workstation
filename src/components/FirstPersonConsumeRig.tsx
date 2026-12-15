import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Group, MathUtils } from 'three';
import type { ActStage, ConsumableItemId } from '../types';
import { soundEngine } from '../utils/soundEngine';
import { CoffeeMugMesh, ReedBiscuitPackMesh, ReedWaferMesh, SeaBreezeTinMesh } from './InteractableProp';
import './firstPersonConsume.css';

export interface FirstPersonConsumeProps {
  item: ConsumableItemId;
  actStage: ActStage;
  route: 'neutral' | 'A' | 'B';
  lensBroken: boolean;
  mintUseCount: number;
  remaining: number;
  mintPick?: {index:number;slots:readonly boolean[]};
  label: string;
  onConsume: () => void;
  onDismiss: () => void;
}

function ConsumeSceneLighting({ actStage, route }: { actStage: ActStage; route: 'neutral' | 'A' | 'B' }) {
  const isS3A = actStage >= 3 && route === 'A';
  const isS3B = actStage >= 3 && route === 'B';

  return (
    <>
      {/* Cool basement ambient fill matching DeskScene OfficeAndDiscoLighting */}
      <ambientLight
        intensity={isS3A ? 0.3 : 0.36}
        color={isS3B ? '#ffd9a8' : isS3A ? '#7f9ea6' : '#cfd8cc'}
      />
      <hemisphereLight
        args={[
          isS3A ? '#1f3a40' : isS3B ? '#e8c4b4' : '#c6d2c4',
          isS3A ? '#2a1a14' : '#2a221b',
          isS3A ? 0.34 : 0.36,
        ]}
      />
      {/* Warm localized desk lamp key light from upper-left with crisp PCF shadows */}
      <directionalLight
        position={[-0.75, 0.95, 0.85]}
        color={isS3A ? '#d9b582' : isS3B ? '#ffd5a3' : '#f2ca86'}
        intensity={isS3B ? 1.55 : isS3A ? 1.25 : 1.48}
        castShadow
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-bias={-0.0005}
        shadow-normalBias={0.003}
        shadow-camera-near={0.1}
        shadow-camera-far={3}
        shadow-camera-left={-0.14}
        shadow-camera-right={0.14}
        shadow-camera-top={0.14}
        shadow-camera-bottom={-0.14}
      />
      {/* Cool overhead basement fluorescent rim/fill from upper-right */}
      <directionalLight
        position={[0.8, 1.1, -0.55]}
        color={isS3B ? '#ffbf9e' : isS3A ? '#6698a3' : '#c8dad0'}
        intensity={isS3A ? 0.78 : 0.72}
      />
      {/* Soft low warm bounce from walnut desktop so undersides hold subtle detail */}
      <pointLight
        position={[0.14, -0.24, 0.32]}
        color={isS3A ? '#5a3a32' : '#967c5c'}
        intensity={0.28}
        distance={1.1}
        decay={1.6}
      />
    </>
  );
}

function HeldSupply({
  item,
  actStage,
  route,
  lensBroken,
  mintUseCount,
  mintPick,
  remaining,
  beat,
  lidOpen,
}: FirstPersonConsumeProps & { beat: number; lidOpen: boolean }) {
  const object = useRef<Group>(null);
  const pulledWafer = useRef<Group>(null);
  const lastBeat = useRef(0);
  const kick = useRef(0);
  const biscuit = item === 'item_biscuits';
  const mint = item === 'item_mints';
  const coffee = item === 'item_coffee';

  useFrame((state, dt) => {
    if (!object.current) return;
    if (lastBeat.current !== beat) {
      lastBeat.current = beat;
      kick.current = 1;
    }
    kick.current = MathUtils.damp(kick.current, 0, 8.5, dt);
    const sway = Math.sin(state.clock.elapsedTime * 2.1) * 0.003;

    if (biscuit) {
      if (beat === 0) {
        // Holding open biscuit pack angled toward viewer so remaining wafers are unmistakable
        object.current.rotation.set(0.76, -0.3, -0.06);
        object.current.position.set(0, -0.012 + sway, 0);
      } else {
        // Holding single pulled wafer centered for 3 crisp bites
        object.current.rotation.set(0.68 + kick.current * 0.22, -0.34, -0.1 - kick.current * 0.08);
        object.current.position.set(0, 0.002 + kick.current * 0.02 + sway, 0);
      }
      if (pulledWafer.current) {
        const targetY = beat === 0 ? 0.048 + Math.sin(state.clock.elapsedTime * 2) * 0.0015 : 0.085;
        pulledWafer.current.position.y = MathUtils.damp(pulledWafer.current.position.y, targetY, 9, dt);
      }
    } else if (mint) {
      // Hold mint tin tilted cleanly so all 6 dark-teal wells & remaining mints are crystal clear
      object.current.rotation.set(0.88 + kick.current * 0.12, -0.22, -0.05);
      object.current.position.set(0, -0.038 + kick.current * 0.014 + sway, 0);
    } else {
      // Coffee mug angled so viewer sees inside to the liquid level, tilting forward on sip
      object.current.rotation.set(0.56 + kick.current * 0.62, -0.38, -0.08);
      object.current.position.set(0, -0.006 + kick.current * 0.02 + sway, 0);
    }
  });

  if (biscuit) {
    if (beat === 0) {
      return (
        <group ref={object} rotation={[0.76, -0.3, -0.06]} position={[0, -0.012, 0]}>
          <group scale={0.94}>
            <ReedBiscuitPackMesh remaining={Math.max(0, remaining - 1)} peelOpen />
            <group ref={pulledWafer} position={[0.057, 0.048, 0.016]} scale={[.52,.88,.94]} rotation={[0.025, Math.PI / 2 - .07, .03]}>
              <ReedWaferMesh bites={0} />
            </group>
          </group>
        </group>
      );
    }
    // beat 1 = 1 bite, beat 2 = 2 bites, beat 3 = finished (3 bites)
    return (
      <group ref={object} rotation={[0.68, -0.34, -0.1]} position={[0, 0.002, 0]}>
        <group scale={[.81,1.35,1.46]}>
          <ReedWaferMesh bites={Math.min(3, beat)} />
        </group>
      </group>
    );
  }

  if (coffee) {
    const fillLevel = Math.max(0, (remaining - (beat > 0 ? 1 : 0)) / 3);
    return (
      <group ref={object} rotation={[0.56, -0.38, -0.08]} position={[0, -0.006, 0]}>
        <group position={[0, -0.052, 0]}>
          <CoffeeMugMesh
            lensBroken={lensBroken}
            actStage={actStage}
            route={route}
            fillLevel={fillLevel}
          />
        </group>
      </group>
    );
  }

  // Mint tin: beat 0 = open showing exact remaining mints; beat 1 = lifting 1 mint out; beat 2 = taken & swallowed
  return (
    <group ref={object} rotation={[0.88, -0.22, -0.05]} position={[0, -0.038, 0]}>
      <group scale={.96}>
        <SeaBreezeTinMesh
          actStage={actStage}
          route={route}
          mintUseCount={mintUseCount}
          remaining={remaining}
          open={lidOpen}
          slots={mintPick?.slots}
          selected={mintPick?.index}
          lifting={beat === 1}
          taken={beat >= 2}
          empty={remaining <= 0}
        />
      </group>
    </group>
  );
}

// Rotate around the item's centre independently of its breathing and bite animations.
function InspectSupply({ orientation, children }: { orientation: THREE.Quaternion; children: React.ReactNode }) {
  const pivot = useRef<Group>(null);
  useFrame(({size}, dt) => {
    if (!pivot.current) return;
    pivot.current.quaternion.slerp(orientation, 1 - Math.exp(-22 * dt));
    // Keep the handle and hinged lid in frame even when turned upright on a narrow display.
    pivot.current.scale.setScalar(.91 * Math.min(1, size.width / size.height));
  });
  return <group ref={pivot}>{children}</group>;
}

export function FirstPersonConsumeRig(props: FirstPersonConsumeProps) {
  const { item, label, onConsume, onDismiss } = props;
  const biscuit = item === 'item_biscuits';
  const mint = item === 'item_mints';
  const coffee = item === 'item_coffee';
  // Biscuits: 0 (pack open & pull) -> 1 (bite 1) -> 2 (bite 2) -> 3 (bite 3 done)
  // Mints: 0 (lid open showing exact count) -> 1 (lift 1 mint out) -> 2 (swallow & relief)
  // Coffee: 0 (hold steaming mug) -> 1 (sip & liquid drops)
  const lastBeat = biscuit ? 3 : mint ? 2 : 1;
  const [beat, setBeat] = useState(0);
  const [lidOpen, setLidOpen] = useState(false);
  const beatRef = useRef(0);
  const committedRef = useRef(false);
  const readyAt = useRef(performance.now() + (mint ? 360 : 240));
  const initialMintUseCount = useRef(props.mintUseCount);
  const initialRemaining = useRef(props.remaining);
  const controls = useRef({ onConsume, onDismiss });
  controls.current = { onConsume, onDismiss };
  const button = useRef<HTMLButtonElement>(null);
  const drag = useRef({ id: -1, x: 0, y: 0, moved: false });
  const orientation = useRef(new THREE.Quaternion());
  const rotation = useRef(new THREE.Quaternion());
  const delta = useRef(new THREE.Euler());

  const advance = () => {
    if (beatRef.current >= lastBeat || performance.now() < readyAt.current) return;
    orientation.current.identity();
    readyAt.current = performance.now() + 190;
    const next = ++beatRef.current;

    if (biscuit) {
      if (next === 1 && !committedRef.current) {
        committedRef.current = true;
        controls.current.onConsume();
      }
      soundEngine.playBiscuitCrunch();
    } else if (mint) {
      if (next === 1) {
        soundEngine.playMintRattle();
      } else if (next === 2) {
        if (!committedRef.current) {
          committedRef.current = true;
          controls.current.onConsume();
        }
        soundEngine.playKeyClick();
      }
    } else {
      if (next === 1 && !committedRef.current) {
        committedRef.current = true;
        controls.current.onConsume();
      }
      soundEngine.playSip();
    }
    setBeat(next);
  };
  const advanceRef = useRef(advance);
  advanceRef.current = advance;

  useEffect(() => {
    const previousFocus = document.activeElement;
    button.current?.focus({ preventScroll: true });
    if (biscuit) soundEngine.playWrapperLift();
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        event.preventDefault();
        button.current?.focus({ preventScroll: true });
        return;
      }
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      controls.current.onDismiss();
    };
    window.addEventListener('keydown', escape, true);
    const lid = mint ? window.setTimeout(() => {
      setLidOpen(true);
      soundEngine.playTinSlide();
    }, 220) : undefined;
    return () => {
      window.clearTimeout(lid);
      window.removeEventListener('keydown', escape, true);
      if (previousFocus instanceof HTMLElement && previousFocus !== document.body) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [mint, biscuit]);

  useEffect(() => {
    // Taking an item off the desk is reversible. Only a deliberate click starts consumption.
    if (beat === 0) return;
    const done = beat === lastBeat;
    const wait = done || mint ? 620 : 540;
    const timer = window.setTimeout(() => {
      if (done) controls.current.onDismiss();
      else advanceRef.current();
    }, wait);
    return () => window.clearTimeout(timer);
  }, [beat, lastBeat, mint]);

  const coffeeHasSteam = coffee && (beat === 0 ? initialRemaining.current > 0 : initialRemaining.current - 1 > 0);

  return (
    <div
      className="fp-consume"
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onDismiss();
      }}
    >
      {mint && beat >= 2 && <div className="fp-consume-relief" />}
      <button
        ref={button}
        type="button"
        aria-label={label}
        className={`fp-consume-use fp-consume-${item}${beat === lastBeat ? ' is-lowering' : ''}`}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0 || beat > 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
        }}
        onPointerMove={(event) => {
          const d = drag.current;
          if (d.id !== event.pointerId || beat > 0) return;
          const dx = event.clientX - d.x, dy = event.clientY - d.y;
          if (!d.moved && dx * dx + dy * dy < 25) return;
          d.x = event.clientX;
          d.y = event.clientY;
          d.moved = true;
          event.currentTarget.classList.add('is-inspecting');
          const speed = Math.PI / (event.currentTarget.clientHeight * 0.63);
          rotation.current.setFromEuler(delta.current.set(dy * speed, dx * speed, 0));
          orientation.current.premultiply(rotation.current).normalize();
        }}
        onLostPointerCapture={(event) => {
          if (drag.current.id === event.pointerId) drag.current.id = -1;
        }}
        onClick={(event) => {
          if (event.detail !== 0 && drag.current.moved) return;
          event.currentTarget.classList.remove('is-inspecting');
          advance();
        }}
      >
        <Canvas
          shadows={{ type: THREE.PCFShadowMap }}
          dpr={1}
          camera={{ fov: 32, position: [0, 0.032, 0.34], near: 0.01, far: 4 }}
          gl={{
            antialias: false,
            alpha: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 0.98,
          }}
        >
          <ConsumeSceneLighting actStage={props.actStage} route={props.route} />
          <InspectSupply orientation={orientation.current}>
            <HeldSupply
              {...props}
              mintUseCount={initialMintUseCount.current}
              remaining={initialRemaining.current}
              beat={beat}
              lidOpen={lidOpen}
            />
          </InspectSupply>
        </Canvas>
        {beat === 0 && <svg className="fp-inspect-gesture" aria-hidden="true" viewBox="0 0 74 28" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M22 14H6l5-5m-5 5 5 5m41-5h16l-5-5m5 5-5 5" />
          <g>
            <rect x="29" y="3" width="16" height="22" rx="8" />
            <path d="M29 12h16M37 3v9" />
            <path fill="currentColor" d="M31 11q0-5 5-6v6z" />
          </g>
        </svg>}
        {beat === 0 && <span className="fp-inspect-click" aria-hidden="true">
          <svg width="18" height="24" viewBox="0 0 18 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="2" y="1" width="14" height="22" rx="7"/><path d="M2 10H16M9 1V10"/><path fill="currentColor" d="M4 8Q4 4 7 3V8Z"/>
          </svg>
          {label}
        </span>}
        {biscuit && beat > 0 && (
          <span key={beat} className="fp-consume-crumbs" aria-hidden="true">
            {Array.from({ length: 14 }, (_, index) => (
              <i
                key={index}
                style={{
                  '--crumb-x': `${(index - 6.5) * 14}px`,
                  '--crumb-y': `${26 + (index % 4) * 20}px`,
                } as React.CSSProperties}
              />
            ))}
          </span>
        )}
        {coffeeHasSteam && (
          <span className="fp-consume-steam" aria-hidden="true"><i /><i /><i /></span>
        )}
      </button>
    </div>
  );
}

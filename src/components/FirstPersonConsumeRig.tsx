import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Group, MathUtils } from 'three';
import type { ActStage, ConsumableItemId } from '../types';
import { soundEngine } from '../utils/soundEngine';
import { CoffeeMugMesh, ReedWaferMesh, SeaBreezeTinMesh } from './InteractableProp';
import './firstPersonConsume.css';

export interface FirstPersonConsumeProps {
  item: ConsumableItemId;
  actStage: ActStage;
  route: 'neutral' | 'A' | 'B';
  lensBroken: boolean;
  mintUseCount: number;
  label: string;
  onConsume: () => void;
  onDismiss: () => void;
}

function HeldSupply({ item, actStage, route, lensBroken, mintUseCount, beat, lidOpen }: FirstPersonConsumeProps & { beat: number; lidOpen: boolean }) {
  const object = useRef<Group>(null);
  const lastBeat = useRef(0);
  const kick = useRef(0);
  const biscuit = item === 'item_biscuits';
  const coffee = item === 'item_coffee';

  useFrame((_, dt) => {
    if (!object.current) return;
    if (lastBeat.current !== beat) {
      lastBeat.current = beat;
      kick.current = 1;
    }
    kick.current = MathUtils.damp(kick.current, 0, 9, dt);
    object.current.rotation.x = (coffee ? 0.47 : 0.78) + kick.current * (coffee ? 0.72 : 0.19);
    object.current.position.y = kick.current * 0.022;
  });

  return (
    <group ref={object} rotation={[coffee ? 0.47 : 0.78, -0.4, -0.13]} position={[0, -0.009, 0]}>
      {biscuit ? <ReedWaferMesh bites={beat} /> : coffee
        ? <group position={[0, -0.045, 0]}><CoffeeMugMesh lensBroken={lensBroken} actStage={actStage} route={route} /></group>
        : <SeaBreezeTinMesh actStage={actStage} route={route} mintUseCount={mintUseCount} open={lidOpen} taken={beat > 0} />}
    </group>
  );
}

export function FirstPersonConsumeRig(props: FirstPersonConsumeProps) {
  const { item, label, onConsume, onDismiss } = props;
  const biscuit = item === 'item_biscuits';
  const mint = item === 'item_mints';
  const lastBeat = biscuit ? 3 : 1;
  const [beat, setBeat] = useState(0);
  const [lidOpen, setLidOpen] = useState(false);
  const beatRef = useRef(0);
  const readyAt = useRef(performance.now() + (mint ? 420 : 250));
  const initialMintUseCount = useRef(props.mintUseCount);
  const controls = useRef({ onConsume, onDismiss });
  controls.current = { onConsume, onDismiss };
  const button = useRef<HTMLButtonElement>(null);

  const advance = () => {
    if (beatRef.current >= lastBeat || performance.now() < readyAt.current) return;
    readyAt.current = performance.now() + 170;
    const next = ++beatRef.current;
    if (next === 1) controls.current.onConsume();
    if (biscuit) soundEngine.playBiscuitCrunch();
    else if (mint) soundEngine.playMintRattle();
    else soundEngine.playSip();
    setBeat(next);
  };
  const advanceRef = useRef(advance);
  advanceRef.current = advance;

  useEffect(() => {
    const previousFocus = document.activeElement;
    button.current?.focus({ preventScroll: true });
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
    }, 260) : undefined;
    return () => {
      window.clearTimeout(lid);
      window.removeEventListener('keydown', escape, true);
      if (previousFocus instanceof HTMLElement && previousFocus !== document.body) previousFocus.focus({ preventScroll: true });
    };
  }, [mint]);

  useEffect(() => {
    const done = beat === lastBeat;
    const wait = done ? 560 : beat === 0 ? 970 : 475;
    const timer = window.setTimeout(() => {
      if (done) controls.current.onDismiss();
      else advanceRef.current();
    }, wait);
    return () => window.clearTimeout(timer);
  }, [beat, lastBeat]);

  return (
    <div className="fp-consume" onContextMenu={(event) => {
      event.preventDefault();
      event.stopPropagation();
      onDismiss();
    }}>
      {mint && beat > 0 && <div className="fp-consume-relief" />}
      <button ref={button} type="button" aria-label={label}
        className={`fp-consume-use fp-consume-${item}${beat === lastBeat ? ' is-lowering' : ''}`}
        onClick={advance}>
        <Canvas orthographic camera={{ position: [0, 0, 0.4], zoom: 2150, near: 0.01, far: 2 }} dpr={[0.65, 1]}>
          <hemisphereLight args={['#e9e6d2', '#553a32', 1.65]} />
          <directionalLight position={[-1, 2, 3]} color="#ffe0ac" intensity={2.1} />
          <HeldSupply {...props} mintUseCount={initialMintUseCount.current} beat={beat} lidOpen={lidOpen} />
        </Canvas>
        {biscuit && beat > 0 && (
          <span key={beat} className="fp-consume-crumbs" aria-hidden="true">
            {Array.from({ length: 12 }, (_, index) => (
              <i key={index} style={{
                '--crumb-x': `${(index - 5.5) * 15}px`,
                '--crumb-y': `${27 + (index % 4) * 21}px`,
              } as React.CSSProperties} />
            ))}
          </span>
        )}
        {item === 'item_coffee' && (
          <span className="fp-consume-steam" aria-hidden="true"><i /><i /><i /></span>
        )}
      </button>
    </div>
  );
}

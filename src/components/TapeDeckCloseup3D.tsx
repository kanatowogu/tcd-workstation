import { RecorderTrim, TapeSpindle } from './WorkshopJoinery';
import { horrorEventEngine } from '../utils/horrorEventEngine';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CASSETTE_TAPES } from '../data/cassettes';
import { CassetteId, Language, TapeDeckTransportState } from '../types';
import {
  createCassetteLabelTexture,
  createTapeDeckFaceTexture,
  createVuMeterScaleTexture,
} from '../utils/canvasTextures';
import { soundEngine } from '../utils/soundEngine';

export interface TapeDeckCloseup3DProps {
  position: [number, number, number];
  rotation: [number, number, number];
  lang: Language;
  lensBroken: boolean;
  isDeskIdle: boolean;
  isFocused: boolean;
  discoveredCassettes: CassetteId[];
  loadedCassetteId: CassetteId | null;
  tapeDeckLidOpen: boolean;
  tapeTransport: TapeDeckTransportState;
  insertAnimTrigger?: number;
  onFocusTapeDeck: () => void;
  onToggleTapeLid: () => void;
  onSelectCassette: (id: CassetteId) => void;
  onSetTapeTransport: (state: TapeDeckTransportState) => void;
  onCassetteInsertComplete?: () => void;
  onHoverLabel?: (label: string | null) => void;
}

const ButtonTopIcon: React.FC<{
  kind: 'play' | 'stop' | 'rew' | 'ff' | 'eject';
}> = ({ kind }) => {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = kind === 'play' ? '#c8ccc6' : kind === 'eject' ? '#b8b3a6' : '#aeb3ad';
    ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = '#404542';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 60, 60);

    ctx.fillStyle = kind === 'play' ? '#7c1c22' : '#1b1d1c';
    ctx.beginPath();
    if (kind === 'play') {
      ctx.moveTo(22, 16);
      ctx.lineTo(48, 32);
      ctx.lineTo(22, 48);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'stop') {
      ctx.fillRect(19, 19, 26, 26);
    } else if (kind === 'rew') {
      ctx.moveTo(31, 18);
      ctx.lineTo(14, 32);
      ctx.lineTo(31, 46);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(49, 18);
      ctx.lineTo(32, 32);
      ctx.lineTo(49, 46);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'ff') {
      ctx.moveTo(15, 18);
      ctx.lineTo(32, 32);
      ctx.lineTo(15, 46);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(33, 18);
      ctx.lineTo(50, 32);
      ctx.lineTo(33, 46);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'eject') {
      ctx.moveTo(18, 34);
      ctx.lineTo(32, 16);
      ctx.lineTo(46, 34);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(18, 40, 28, 7);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    return t;
  }, [kind]);

  useEffect(() => () => tex.dispose(), [tex]);

  return (
    <mesh position={[0, 0.0095, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.026, 0.024]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
};

const RackCassetteItem: React.FC<{
  cassetteId: CassetteId;
  slotIndex: number;
  lang: Language;
  isLoaded: boolean;
  isFocused: boolean;
  onSelect: () => void;
  onHoverLabel?: (label: string | null) => void;
}> = ({
  cassetteId,
  slotIndex,
  lang,
  isLoaded,
  isFocused,
  onSelect,
  onHoverLabel,
}) => {
  const [hovered, setHovered] = useState(false);
  const spec = CASSETTE_TAPES[cassetteId];
  const labelTex = useMemo(
    () =>
      createCassetteLabelTexture({
        lang,
        code: lang === 'zh' ? spec.codeZh : spec.codeEn,
        title: lang === 'zh' ? spec.titleZh : spec.titleEn,
        accent: spec.labelAccent,
        subtitle: lang === 'zh' ? 'A 面 · 2583' : 'SIDE A · 2583',
      }),
    [lang, spec.codeZh, spec.codeEn, spec.titleZh, spec.titleEn, spec.labelAccent]
  );
  useEffect(() => () => labelTex.dispose(), [labelTex]);

  if (isLoaded) return null;

  const zOffset = -0.044 + slotIndex * 0.044;
  const liftY = hovered && isFocused ? 0.018 : 0;

  return (
    <group
      position={[0, 0.045 + liftY, zOffset]}
      rotation={[0.22, 0, 0]}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        if (!isFocused) return;
        e.stopPropagation();
        setHovered(true);
        onHoverLabel?.(
          lang === 'zh'
            ? `${spec.codeZh} · ${spec.titleZh}`
            : `${spec.codeEn} · ${spec.titleEn}`
        );
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        if (!isFocused) return;
        e.stopPropagation();
        setHovered(false);
        onHoverLabel?.(null);
        document.body.style.cursor = 'default';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (!isFocused) return;
        e.stopPropagation();
        setHovered(false);
        onHoverLabel?.(null);
        onSelect();
      }}
    >
      {/* Cassette Shell Standing Upright in Rack */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.102, 0.065, 0.014]} />
        <meshStandardMaterial
          color={hovered && isFocused ? '#555b58' : spec.shellColor}
          roughness={0.58}
          flatShading
        />
      </mesh>
      {/* Top Spine Color Accent Stripe */}
      <mesh position={[0, 0.033, 0]}>
        <boxGeometry args={[0.098, 0.002, 0.011]} />
        <meshStandardMaterial color={spec.labelAccent} roughness={0.6} flatShading />
      </mesh>
      {/* Front Printed Label */}
      <mesh position={[0, 0.004, 0.0078]}>
        <planeGeometry args={[0.09, 0.044]} />
        <meshStandardMaterial map={labelTex} roughness={0.78} />
      </mesh>
      {/* Tiny Spool Hubs Visible on Front */}
      <mesh position={[-0.02, -0.002, 0.0085]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.002, 6]} />
        <meshStandardMaterial color="#dfd7c8" roughness={0.5} flatShading />
      </mesh>
      <mesh position={[0.02, -0.002, 0.0085]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.002, 6]} />
        <meshStandardMaterial color="#dfd7c8" roughness={0.5} flatShading />
      </mesh>
    </group>
  );
};

export const TapeDeckCloseup3D: React.FC<TapeDeckCloseup3DProps> = ({
  position,
  rotation,
  lang,
  lensBroken,
  isDeskIdle,
  isFocused,
  discoveredCassettes,
  loadedCassetteId,
  tapeDeckLidOpen,
  tapeTransport,
  insertAnimTrigger = 0,
  onFocusTapeDeck,
  onToggleTapeLid,
  onSelectCassette,
  onSetTapeTransport,
  onCassetteInsertComplete,
  onHoverLabel,
}) => {
  const [deckHovered, setDeckHovered] = useState(false);

  const leftReelRef = useRef<THREE.Mesh>(null);
  const rightReelRef = useRef<THREE.Mesh>(null);
  const lidGroupRef = useRef<THREE.Group>(null);
  const loadedCassetteRef = useRef<THREE.Group>(null);
  const vuNeedleRef = useRef<THREE.Group>(null);

  const playBtnRef = useRef<THREE.Group>(null);
  const stopBtnRef = useRef<THREE.Group>(null);
  const rewBtnRef = useRef<THREE.Group>(null);
  const ffBtnRef = useRef<THREE.Group>(null);
  const ejectBtnRef = useRef<THREE.Group>(null);

  const swapAnimRef = useRef<{
    active: boolean;
    elapsed: number;
    didCloseSound: boolean;
    didComplete: boolean;
    fromDrop: boolean;
  }>({
    active: false,
    elapsed: 0,
    didCloseSound: false,
    didComplete: false,
    fromDrop: false,
  });

  const stopPressTimerRef = useRef<number>(0);

  const isPlaying = tapeTransport === 'playing';
  const isRew = tapeTransport === 'rewinding';
  const isFf = tapeTransport === 'fast_forwarding';
  const isMoving = isPlaying || isRew || isFf;

  const faceTex = useMemo(
    () => createTapeDeckFaceTexture(isPlaying, tapeTransport),
    [isPlaying, tapeTransport]
  );
  const vuTex = useMemo(() => createVuMeterScaleTexture(), []);
  useEffect(() => () => faceTex.dispose(), [faceTex]);
  useEffect(() => () => vuTex.dispose(), [vuTex]);

  const loadedSpec = loadedCassetteId ? CASSETTE_TAPES[loadedCassetteId] : null;
  const loadedLabelTex = useMemo(() => {
    if (!loadedSpec) return null;
    return createCassetteLabelTexture({
      lang,
      code: lang === 'zh' ? loadedSpec.codeZh : loadedSpec.codeEn,
      title: lang === 'zh' ? loadedSpec.titleZh : loadedSpec.titleEn,
      accent: loadedSpec.labelAccent,
      subtitle: lang === 'zh' ? 'A 面 · 2583' : 'SIDE A · 2583',
    });
  }, [lang, loadedSpec]);
  useEffect(() => () => loadedLabelTex?.dispose(), [loadedLabelTex]);

  useEffect(() => {
    if (insertAnimTrigger > 0) {
      swapAnimRef.current = {
        active: true,
        elapsed: 0,
        didCloseSound: false,
        didComplete: false,
        fromDrop: true,
      };
      soundEngine.playTapeEject(true);
    }
  }, [insertAnimTrigger]);

  // Trigger subtle drop-in animation whenever loadedCassetteId changes via side rack (stay stopped until Play clicked)
  const prevLoadedRef = useRef<CassetteId | null>(loadedCassetteId);
  useEffect(() => {
    if (loadedCassetteId && loadedCassetteId !== prevLoadedRef.current && !swapAnimRef.current.fromDrop) {
      swapAnimRef.current = {
        active: true,
        elapsed: 0.25,
        didCloseSound: false,
        didComplete: false,
        fromDrop: false,
      };
    }
    prevLoadedRef.current = loadedCassetteId;
  }, [loadedCassetteId]);

  const wowStarted = useRef(-Infinity);
  useEffect(() => horrorEventEngine.subscribe(event => {
    if (event === 'tape') wowStarted.current = performance.now();
  }), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // 1. Hinged acrylic lid + cassette drop animation
    let desiredLidRot = tapeDeckLidOpen ? -0.96 : 0;
    let desiredCassY = 0.002;

    if (swapAnimRef.current.active) {
      swapAnimRef.current.elapsed += dt;
      const e = swapAnimRef.current.elapsed;
      if (e < 0.3) {
        desiredLidRot = -0.96 * (e / 0.3);
        desiredCassY = 0.068;
      } else if (e < 0.65) {
        const p = (e - 0.3) / 0.35;
        desiredLidRot = -0.96;
        desiredCassY = 0.068 * (1 - p) + 0.002 * p;
      } else if (e < 0.92) {
        const p = (e - 0.65) / 0.27;
        desiredLidRot = -0.96 * (1 - p);
        desiredCassY = 0.002;
        if (!swapAnimRef.current.didCloseSound) {
          swapAnimRef.current.didCloseSound = true;
          soundEngine.playTapeEject(false);
        }
      } else {
        const wasFromDrop = swapAnimRef.current.fromDrop;
        swapAnimRef.current.active = false;
        swapAnimRef.current.fromDrop = false;
        if (wasFromDrop && !swapAnimRef.current.didComplete) {
          swapAnimRef.current.didComplete = true;
          onCassetteInsertComplete?.();
        }
      }
    }

    if (lidGroupRef.current) {
      lidGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        lidGroupRef.current.rotation.x,
        desiredLidRot,
        Math.min(1, dt * 14)
      );
    }
    if (loadedCassetteRef.current) {
      loadedCassetteRef.current.position.y = THREE.MathUtils.lerp(
        loadedCassetteRef.current.position.y,
        desiredCassY,
        Math.min(1, dt * 16)
      );
    }

    // 2. Dual tape reel rotation (authentic forward / FF / REW speed)
    if (isMoving && loadedCassetteId && !tapeDeckLidOpen) {
      const spinRate = isPlaying ? -3.8 : isFf ? -16.0 : 16.0;
      if (leftReelRef.current) leftReelRef.current.rotation.y += dt * spinRate;
      if (rightReelRef.current) rightReelRef.current.rotation.y += dt * spinRate * 1.06;
    }

    // 3. Mini analog VU meter needle bounce
    if (vuNeedleRef.current) {
      let targetAngle = 0.56; // Resting left (-20 dB)
      if (isPlaying && loadedCassetteId && !tapeDeckLidOpen) {
        // Organic voice/tape signal modulation
        const wave =
          Math.sin(t * 7.4) * 0.22 +
          Math.sin(t * 17.3) * 0.14 +
          Math.cos(t * 29.1) * 0.08;
        const wow = (performance.now() - wowStarted.current) / 460;
        const dip = wow < 1 ? .23 * Math.sin(wow * Math.PI) : 0;
        targetAngle = THREE.MathUtils.clamp(-0.08 + wave + dip, -0.52, 0.48);
      } else if ((isFf || isRew) && loadedCassetteId && !tapeDeckLidOpen) {
        targetAngle = 0.28 + Math.sin(t * 42) * 0.12;
      }
      vuNeedleRef.current.rotation.z = THREE.MathUtils.lerp(
        vuNeedleRef.current.rotation.z,
        targetAngle,
        Math.min(1, dt * 16)
      );
    }

    // 4. Physical transport button depression
    if (stopPressTimerRef.current > 0) {
      stopPressTimerRef.current = Math.max(0, stopPressTimerRef.current - dt);
    }
    const lerpBtn = (ref: React.RefObject<THREE.Group>, pressed: boolean) => {
      if (!ref.current) return;
      const targetY = pressed ? 0.058 : 0.068;
      ref.current.position.y = THREE.MathUtils.lerp(
        ref.current.position.y,
        targetY,
        Math.min(1, dt * 18)
      );
    };
    lerpBtn(playBtnRef, isPlaying);
    lerpBtn(stopBtnRef, stopPressTimerRef.current > 0);
    lerpBtn(rewBtnRef, isRew);
    lerpBtn(ffBtnRef, isFf);
    lerpBtn(ejectBtnRef, tapeDeckLidOpen);
  });

  const handleTransportClick = (
    kind: 'play' | 'stop' | 'rew' | 'ff' | 'eject',
    e: ThreeEvent<MouseEvent>
  ) => {
    if (!isFocused) return;
    e.stopPropagation();

    if (kind === 'eject') {
      onToggleTapeLid();
      return;
    }

    if (kind === 'stop') {
      stopPressTimerRef.current = 0.14;
      onSetTapeTransport('stopped');
      return;
    }

    if (kind === 'play') {
      if (!loadedCassetteId) {
        soundEngine.playLockRattle();
        return;
      }
      onSetTapeTransport('playing');
      return;
    }

    if (kind === 'rew') {
      if (!loadedCassetteId) {
        soundEngine.playLockRattle();
        return;
      }
      onSetTapeTransport(isRew ? 'stopped' : 'rewinding');
      return;
    }

    if (kind === 'ff') {
      if (!loadedCassetteId) {
        soundEngine.playLockRattle();
        return;
      }
      onSetTapeTransport(isFf ? 'stopped' : 'fast_forwarding');
    }
  };

  return (
    <group
      position={position}
      rotation={rotation}
      userData={{ dropTarget: 'tape_deck' }}
    >
      {/* ===================== CASSETTE DECK MAIN UNIT ===================== */}
      <group
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          if (!isDeskIdle) return;
          e.stopPropagation();
          setDeckHovered(true);
          onHoverLabel?.(lang === 'zh' ? '磁带录音机' : 'Cassette Tape Deck');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          if (!isDeskIdle) return;
          e.stopPropagation();
          setDeckHovered(false);
          onHoverLabel?.(null);
          document.body.style.cursor = 'default';
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!isDeskIdle) return;
          e.stopPropagation();
          setDeckHovered(false);
          onHoverLabel?.(null);
          soundEngine.playKeyClick();
          onFocusTapeDeck();
        }}
      >
        <RecorderTrim />
        <mesh position={[0, 0.036, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 0.072, 0.195]} />
          <meshStandardMaterial
            color={deckHovered && isDeskIdle ? '#3f454a' : '#2a2e31'}
            roughness={0.6}
            metalness={0.28}
            flatShading
          />
        </mesh>

        {/* Side Walnut Trim Cheeks (1980s/90s Cassette-Futurism Accent) */}
        <mesh position={[-0.144, 0.036, 0]}>
          <boxGeometry args={[0.008, 0.07, 0.192]} />
          <meshStandardMaterial color="#3c2a1e" roughness={0.72} flatShading />
        </mesh>
        <mesh position={[0.144, 0.036, 0]}>
          <boxGeometry args={[0.008, 0.07, 0.192]} />
          <meshStandardMaterial color="#3c2a1e" roughness={0.72} flatShading />
        </mesh>

        {/* Top Brushed-Aluminum Fascia Plate */}
        <mesh position={[0, 0.073, -0.012]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.262, 0.15]} />
          <meshStandardMaterial
            map={faceTex}
            roughness={0.48}
            metalness={0.34}
            flatShading
          />
        </mesh>

        {/* Mini Analog VU Meter Assembly (Upper Left-Center) */}
        <group position={[-0.068, 0.0745, -0.056]}>
          <mesh>
            <boxGeometry args={[0.064, 0.004, 0.034]} />
            <meshStandardMaterial color="#181a1a" roughness={0.65} flatShading />
          </mesh>
          <mesh position={[0, 0.0026, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.056, 0.026]} />
            <meshStandardMaterial
              map={vuTex}
              emissive="#f0c878"
              emissiveIntensity={isMoving ? 0.35 : 0.1}
              roughness={0.5}
            />
          </mesh>
          {/* Pivoting VU Needle */}
          <group
            ref={vuNeedleRef}
            position={[0, 0.0038, 0.012]}
            rotation={[Math.PI / 2, 0, 0.56]}
          >
            <mesh position={[0, 0.011, 0]}>
              <boxGeometry args={[0.0018, 0.022, 0.001]} />
              <meshBasicMaterial color="#9e1b22" />
            </mesh>
          </group>
        </group>

        {/* Cassette Well & Hinged Tinted Acrylic Lid */}
        <group position={[0.058, 0.074, -0.012]}>
          {/* Dark Recessed Well Floor */}
          <mesh position={[0, -0.002, 0]}>
            <boxGeometry args={[0.118, 0.006, 0.076]} />
            <meshStandardMaterial color="#131517" roughness={0.85} flatShading />
          </mesh>
          {/* Well Drive Spindles (Visible when empty) */}
          <mesh position={[-0.024, 0.001, 0]}>
            <cylinderGeometry args={[0.005, 0.006, 0.006, 6]} />
            <meshStandardMaterial color="#8c918e" metalness={0.7} roughness={0.35} flatShading />
          </mesh>
          <mesh position={[0.024, 0.001, 0]}>
            <cylinderGeometry args={[0.005, 0.006, 0.006, 6]} />
            <meshStandardMaterial color="#8c918e" metalness={0.7} roughness={0.35} flatShading />
          </mesh>

          {/* Loaded Physical Cassette inside Well */}
          {loadedSpec && (
            <group ref={loadedCassetteRef} position={[0, 0.002, 0]}>
              <mesh>
                <boxGeometry args={[0.102, 0.01, 0.064]} />
                <meshStandardMaterial
                  color={loadedSpec.shellColor}
                  roughness={0.62}
                  flatShading
                />
              </mesh>
              {loadedLabelTex && (
                <mesh position={[0, 0.0056, -0.002]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[0.088, 0.044]} />
                  <meshStandardMaterial map={loadedLabelTex} roughness={0.8} />
                </mesh>
              )}
              {/* Dual Spinning Tape Reels */}
              <mesh ref={leftReelRef} position={[-0.024, 0.0068, 0]}>
                <TapeSpindle />
                <cylinderGeometry args={[0.013, 0.013, 0.003, 16]} />
                <meshStandardMaterial color="#23211d" roughness={0.5} flatShading />
              </mesh>
              <mesh ref={rightReelRef} position={[0.024, 0.0068, 0]}>
                <TapeSpindle />
                <cylinderGeometry args={[0.013, 0.013, 0.003, 16]} />
                <meshStandardMaterial color="#23211d" roughness={0.5} flatShading />
              </mesh>
            </group>
          )}

          {/* Hinged Tinted Translucent Acrylic Lid (clickable when open/closed in close-up) */}
          <group
            ref={lidGroupRef}
            position={[0, 0.013, -0.036]}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              if (!isFocused) return;
              e.stopPropagation();
              soundEngine.playTapeEject(!tapeDeckLidOpen);
              onToggleTapeLid();
            }}
          >
            {/* Outer Lid Frame */}
            <mesh position={[0, 0, 0.036]}>
              <boxGeometry args={[0.112, 0.0035, 0.072]} />
              <meshStandardMaterial
                color="#1c272c"
                transparent
                opacity={0.42}
                roughness={0.18}
                metalness={0.15}
                flatShading
              />
            </mesh>
            {/* Front Metal Lip Strip */}
            <mesh position={[0, 0.001, 0.071]}>
              <boxGeometry args={[0.112, 0.004, 0.005]} />
              <meshStandardMaterial color="#737976" metalness={0.6} roughness={0.4} flatShading />
            </mesh>
          </group>
        </group>

        {/* ===================== PHYSICAL TRANSPORT BUTTONS ===================== */}
        {/* 1. PLAY */}
        <group
          ref={playBtnRef}
          position={[-0.098, 0.068, 0.074]}
          onPointerOver={(e) => {
            if (!isFocused) return;
            e.stopPropagation();
            onHoverLabel?.(lang === 'zh' ? '播放' : 'Play');
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            if (!isFocused) return;
            e.stopPropagation();
            onHoverLabel?.(null);
            document.body.style.cursor = 'default';
          }}
          onClick={(e) => handleTransportClick('play', e)}
        >
          <mesh castShadow>
            <boxGeometry args={[0.034, 0.018, 0.03]} />
            <meshStandardMaterial
              color={isPlaying ? '#7ca87e' : '#aeb3ad'}
              roughness={0.5}
              flatShading
            />
          </mesh>
          {isFocused && loadedCassetteId && !isPlaying && !tapeDeckLidOpen &&
            <pointLight position={[0,0.043,0]} intensity={0.005} color="#ffba52" distance={0.09} />}
          <ButtonTopIcon kind="play" />
        </group>

        {/* 2. STOP */}
        <group
          ref={stopBtnRef}
          position={[-0.058, 0.068, 0.074]}
          onPointerOver={(e) => {
            if (!isFocused) return;
            e.stopPropagation();
            onHoverLabel?.(lang === 'zh' ? '停止' : 'Stop');
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            if (!isFocused) return;
            e.stopPropagation();
            onHoverLabel?.(null);
            document.body.style.cursor = 'default';
          }}
          onClick={(e) => handleTransportClick('stop', e)}
        >
          <mesh castShadow>
            <boxGeometry args={[0.034, 0.018, 0.03]} />
            <meshStandardMaterial color="#969c97" roughness={0.52} flatShading />
          </mesh>
          <ButtonTopIcon kind="stop" />
        </group>

        {/* 3. REWIND */}
        <group
          ref={rewBtnRef}
          position={[-0.018, 0.068, 0.074]}
          onPointerOver={(e) => {
            if (!isFocused) return;
            e.stopPropagation();
            onHoverLabel?.(lang === 'zh' ? '倒带' : 'Rewind');
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            if (!isFocused) return;
            e.stopPropagation();
            onHoverLabel?.(null);
            document.body.style.cursor = 'default';
          }}
          onClick={(e) => handleTransportClick('rew', e)}
        >
          <mesh castShadow>
            <boxGeometry args={[0.034, 0.018, 0.03]} />
            <meshStandardMaterial
              color={isRew ? '#c7aa68' : '#8f9490'}
              roughness={0.52}
              flatShading
            />
          </mesh>
          <ButtonTopIcon kind="rew" />
        </group>

        {/* 4. FAST-FORWARD */}
        <group
          ref={ffBtnRef}
          position={[0.022, 0.068, 0.074]}
          onPointerOver={(e) => {
            if (!isFocused) return;
            e.stopPropagation();
            onHoverLabel?.(lang === 'zh' ? '快进' : 'Fast-Forward');
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            if (!isFocused) return;
            e.stopPropagation();
            onHoverLabel?.(null);
            document.body.style.cursor = 'default';
          }}
          onClick={(e) => handleTransportClick('ff', e)}
        >
          <mesh castShadow>
            <boxGeometry args={[0.034, 0.018, 0.03]} />
            <meshStandardMaterial
              color={isFf ? '#c7aa68' : '#8f9490'}
              roughness={0.52}
              flatShading
            />
          </mesh>
          <ButtonTopIcon kind="ff" />
        </group>

        {/* 5. EJECT */}
        <group
          ref={ejectBtnRef}
          position={[0.064, 0.068, 0.074]}
          onPointerOver={(e) => {
            if (!isFocused) return;
            e.stopPropagation();
            onHoverLabel?.(
              tapeDeckLidOpen
                ? lang === 'zh'
                  ? '合上仓盖'
                  : 'Close Lid'
                : lang === 'zh'
                ? '弹出仓盖'
                : 'Eject'
            );
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            if (!isFocused) return;
            e.stopPropagation();
            onHoverLabel?.(null);
            document.body.style.cursor = 'default';
          }}
          onClick={(e) => handleTransportClick('eject', e)}
        >
          <mesh castShadow>
            <boxGeometry args={[0.036, 0.018, 0.03]} />
            <meshStandardMaterial
              color={tapeDeckLidOpen ? '#c8a66e' : '#a8a090'}
              roughness={0.5}
              flatShading
            />
          </mesh>
          <ButtonTopIcon kind="eject" />
        </group>

        {/* Red PLAY/REC Indicator LED */}
        <mesh position={[0.112, 0.076, 0.07]}>
          <boxGeometry args={[0.016, 0.007, 0.012]} />
          <meshBasicMaterial
            color={
              isPlaying
                ? lensBroken
                  ? '#ff5ca8'
                  : '#ef4444'
                : isFf || isRew
                ? '#f5b841'
                : '#3a2222'
            }
          />
        </mesh>
        {isMoving && (
          <pointLight
            position={[0.112, 0.09, 0.07]}
            intensity={0.35}
            distance={0.28}
            color={isPlaying ? '#ff4d4d' : '#f5b841'}
          />
        )}
      </group>

      {/* ===================== SIDE WOODEN/METAL CASSETTE RACK ===================== */}
      <group position={[-0.215, 0, 0.012]} rotation={[0, 0.14, 0]}>
        {/* Wooden Base Tray */}
        <mesh position={[0, 0.008, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.125, 0.016, 0.155]} />
          <meshStandardMaterial color="#3c2b1e" roughness={0.76} flatShading />
        </mesh>
        {/* Left & Right Metal Guide Side-Rails */}
        <mesh position={[-0.058, 0.028, 0]}>
          <boxGeometry args={[0.008, 0.034, 0.152]} />
          <meshStandardMaterial color="#4a504d" metalness={0.55} roughness={0.45} flatShading />
        </mesh>
        <mesh position={[0.058, 0.028, 0]}>
          <boxGeometry args={[0.008, 0.034, 0.152]} />
          <meshStandardMaterial color="#4a504d" metalness={0.55} roughness={0.45} flatShading />
        </mesh>
        {/* Internal Slot Divider Ribs */}
        {[-0.022, 0.022].map((dz, i) => (
          <mesh key={i} position={[0, 0.02, dz]}>
            <boxGeometry args={[0.112, 0.014, 0.006]} />
            <meshStandardMaterial color="#2a2018" roughness={0.8} flatShading />
          </mesh>
        ))}

        {/* Physical Cassettes Resting in Rack */}
        {discoveredCassettes.map((cid, idx) => (
          <RackCassetteItem
            key={cid}
            cassetteId={cid}
            slotIndex={idx}
            lang={lang}
            isLoaded={loadedCassetteId === cid}
            isFocused={isFocused}
            onSelect={() => {
              soundEngine.playKeyClick();
              onSelectCassette(cid);
            }}
            onHoverLabel={onHoverLabel}
          />
        ))}
      </group>
    </group>
  );
};
